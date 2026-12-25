/* Archive with an embedded offline fallback. Commit messages are always text. */
(() => {
'use strict'
/* The history feed covers every ModelTC project. GitHub main-branch counts on
   the home page have a different scope and must not be appended to this set. */
const archiveFeed='https://raw.githubusercontent.com/ModelTC/LightX2V-Website/main/public/history.json'
const archiveKey='lightx2v.history.v1'
function validArchive(list,baseline){
 if(!Array.isArray(list)||list.length<baseline.length||list.length>300000)return false
 let previous=''
 const ids=new Set()
 for(const row of list){
  if(!Array.isArray(row)||row.length!==8)return false
  const [sha,date,author,subject,repo,...totals]=row
  if(typeof sha!=='string'||!/^[0-9a-f]{40}$/.test(sha)||ids.has(sha))return false
  if(typeof date!=='string'||!/^20\d\d-\d\d-\d\d$/.test(date)||date<previous||
     !Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return false
  if(typeof author!=='string'||typeof subject!=='string'||author.length>400||subject.length>5000||
     typeof repo!=='string'||!/^[\w.-]{1,160}$/.test(repo)||repo==='.'||repo==='..'||
     !totals.every(n=>Number.isSafeInteger(n)&&n>=0))return false
  ids.add(sha)
  previous=date
 }
 return previous>=baseline.at(-1)[1] && list[0][1]===baseline[0][1] &&
    baseline.every(row=>ids.has(row[0]))
}
function loadArchive(seed){
 try{
  const saved=JSON.parse(localStorage.getItem(archiveKey))
  if(saved && Number.isFinite(saved.time)&&saved.time<=Date.now()+60000 && validArchive(saved.rows,seed))return saved
 }catch{}
 return {rows:seed,time:0}
}
function followArchive(state,onUpdate){
 let timer,busy=false,failed=0
 function apply(list,stamp){
  if(!validArchive(list,state.rows))throw Error('Incomplete archive')
  if(list.length!==state.rows.length||JSON.stringify(list)!==JSON.stringify(state.rows)){
   state.rows=list
   onUpdate(list)
  }
  state.time=stamp
 }
 async function refreshArchive(){
  clearTimeout(timer)
  if(document.hidden||navigator.onLine===false||typeof fetch!=='function')return
  const midnight=new Date()
  midnight.setHours(24,0,5,0)
  timer=setTimeout(refreshArchive,Math.max(1000,Math.min(midnight-Date.now(),1800000)))
  if(busy || new Date(state.time).toDateString()===new Date().toDateString() || Date.now()-failed<900000)return
  const ctrl=new AbortController(),deadline=setTimeout(()=>ctrl.abort(),20000)
  busy=true
  try{
   const response=await fetch(archiveFeed,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:ctrl.signal})
   if(!response.ok||Number(response.headers.get('content-length'))>30000000)throw Error('Unavailable')
   apply(await response.json(),Date.now())
   try{localStorage.setItem(archiveKey,JSON.stringify(state))}catch{}
  }catch{failed=Date.now()}
  finally{clearTimeout(deadline);busy=false}
 }
 addEventListener('online',()=>{failed=0;refreshArchive()})
 addEventListener('pageshow',refreshArchive)
 addEventListener('storage',event=>{
  if(event.key!==archiveKey||!event.newValue)return
  try{
   const next=JSON.parse(event.newValue)
   if(Number.isFinite(next.time)&&next.time>state.time&&next.time<=Date.now()+60000)apply(next.rows,next.time)
  }catch{}
 })
 document.addEventListener('visibilitychange',refreshArchive)
 refreshArchive()
}


const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const en=document.documentElement.lang==='en'
const t=(cn,english)=>en?english:cn
const {aliases,logins,milestones,enMilestones}=window.commitArchive
const archive=loadArchive(window.commitArchive.rows)
let rows,all,years,lists,last,sky,labels,authorIds,authorTerms,data
const marks=en?enMilestones:milestones
const {CommitSky,group,colorNames}=window.CommitSky
const fmt=n=>n.toLocaleString('en-US')
const normalize=s=>(s||'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[.\s_@-]+/g,'')
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value))
const node=(tag,txt,cls)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el}
const icon=(btn,symbol,label)=>{
 btn.querySelector('use').setAttribute('href','#i-'+symbol)
 btn.title=label;btn.setAttribute('aria-label',label)
}
const canvas=$('#orbit'),time=$('#time'),tooltip=$('#hover-tip'),drawer=$('#drawer')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const params=new URLSearchParams((window.reviewURL||location).search)
const dateText=s=>s.replaceAll('-','.')
const authorName=r=>Object.hasOwn(aliases,r[2])?aliases[r[2]][0]:r[2]
function indexArchive(next){
 rows=next
 window.commitArchive.rows=next
 all=rows.map((_,i)=>i)
 years=Array.from(new Set(rows.map(r=>r[1].slice(0,4)))).sort()
 lists=years.map(y=>all.filter(i=>rows[i][1].startsWith(y)))
 last=years.length+1
 
 const rail=$('.labels')
 const items=[rail.firstElementChild.textContent,...years,rail.lastElementChild.textContent]
 labels=items.map((label,i)=>{
  const button=node('button',label)
  button.type='button';button.dataset.year=String(i)
  button.onclick=()=>go(i)
  return button
 })
 rail.style.setProperty('--intervals',last)
 rail.replaceChildren(...labels)
 time.max=String(last)
 $('.notes span:first-child').textContent='ModelTC · '+dateText(rows[0][1])+' – '+dateText(rows.at(-1)[1])
 sky=new CommitSky(canvas,$('#stars'),rows,lists,marks)
 authorIds=rows.map(r=>normalize(authorName(r)))
 const people=new Map()
 rows.forEach((r,i)=>{
  const name=authorIds[i]
  if(!people.has(name))people.set(name,new Set([r[2],...(Object.hasOwn(aliases,r[2])?aliases[r[2]]:[])]))
  if(logins[r[0]])people.get(name).add(logins[r[0]])
 })
 authorTerms=new Map([...people].map(([name,terms])=>[name,Array.from(terms).map(normalize).join('\n')]))
 data=[all,...lists].map(ids=>{
  const flagged=ids.filter(i=>marks[rows[i][0]])
  const featured=flagged.filter(i=>!/版本标签|version tag/i.test(marks[rows[i][0]])).reverse()
  const tags=flagged.filter(i=>/版本标签|version tag/i.test(marks[rows[i][0]])).reverse()
  const highlights=[]
  const visited=new Set()
  for(const id of [...featured,...tags]){
   const r=rows[id]
   if(visited.has(r[4])&&featured.length<2)continue
   highlights.push(id);visited.add(r[4])
   if(highlights.length>=2)break
  }
  // Years before the first tagged release use the first recorded commit in a repository.
  if(!highlights.length)for(const id of ids){
    const r=rows[id]
    if(visited.has(r[4])||/^merge /i.test(r[3]))continue
    highlights.push(id);visited.add(r[4])
    if(highlights.length>=2)break
  }
  return {count:ids.length,authors:new Set(ids.map(i=>authorIds[i])).size,repos:new Set(ids.map(i=>rows[i][4])).size,highlights}
 })
}
indexArchive(archive.rows)
let target=clamp(Number(params.get('step'))||0,0,last)
let position=target,hover=null,selected=null,playing=false,elapsed=0,previous=0
let lastUI=-1,pending=0,dragging=null,usingTime=false
let intro=reduce.matches||target!==0?0:1
const introAt=performance.now()
function overview(index){
 if(index===lastUI)return
 lastUI=index
 const end=index===last,allYears=index===0
 $('.story').hidden=end
 $('#invite').hidden=!end
 $('#hint').hidden=end
 $('#back').disabled=index===0;$('#forward').disabled=end
 labels.forEach((label,i)=>{
   if(i===index)label.setAttribute('aria-current','step')
   else label.removeAttribute('aria-current')
 })
 time.setAttribute('aria-valuetext',labels[index].textContent)
 if(!end){
  const item=data[index]
  $('#range-name').textContent=allYears?'ModelTC  /  '+years[0]+'–'+years.at(-1):t('ModelTC  /  年度回顾','ModelTC  /  Year in review')
  $('#year-title').textContent=allYears?t('提交历史','Commit history'):years[index-1]
  $('#commit-count').textContent=fmt(item.count)
  $('#author-count').textContent=fmt(item.authors)
  $('#author-count').title=t('按存档中的作者别名合并统计','Author aliases are grouped using the archive.')
  $('#project-count').textContent=fmt(item.repos)
  $('#events').replaceChildren(...item.highlights.map(i=>{
   const r=rows[i],b=node('button')
   const prefix=marks[r[0]]||r[3]
   const message=prefix.toLowerCase().includes(r[4].toLowerCase())?prefix:r[4]+' · '+prefix
   b.append(node('span',dateText(allYears?r[1]:r[1].slice(5))),node('span',message))
   b.title=message;b.onclick=()=>openDetail(i,true)
   return b
  }))
 }
 playState()
}
function playState(){
 icon($('#start'),playing?'pause':'play',playing?t('暂停','Pause'):t('播放开源历程','Play the journey'))
 $('#start').setAttribute('aria-pressed',String(playing))
}
function paint(){
 const p=clamp(position,0,last)
 if(!usingTime)time.value=String(p)
 time.parentElement.style.setProperty('--pct',(p/last*100)+'%')
 overview(Math.round(p))
 sky.render(p,intro,hover,selected,drawer.open)
}
function queue(){if(!pending&&!document.hidden)pending=requestAnimationFrame(tick)}
function tick(now){
 pending=0
 if(document.hidden)return
 const delta=previous?clamp((now-previous)/1000,0,.075):0
 previous=now
 if(intro>0)intro=(1-clamp((now-introAt)/1330))**3
 if(playing){
  elapsed+=delta
  const period=reduce.matches?3.5:3.1
  if(elapsed>=period){
   elapsed=0
   if(target<last){target+=1;tone(target)}
  }
  if(!reduce.matches)sky.roll+=delta*.042
 }
 const speed=1-Math.exp(-delta*(playing?5.2:9.8))
 if(reduce.matches||Math.abs(position-target)<.002)position=target
 else position+=(target-position)*speed
 if(playing&&target===last&&position>last-.11){playing=false;position=last;playState();refreshHistory()}
 paint()
 if(playing||intro>0||Math.abs(position-target)>.0001)queue()
 else previous=0
}
function clearHover(){
 hover=null;tooltip.hidden=true;canvas.style.cursor=''
}
function stop(){
 if(playing){playing=false;elapsed=0;playState()}
 intro=0
}
function go(value,snap=false){
 stop();clearHover();selected=null
 target=clamp(value,0,last)
 if(snap||reduce.matches)position=target
 if(Number.isInteger(target)&&target!==lastUI)tone(target)
 playState();queue()
}
function step(by){go(Math.round(target)+by)}
function play(){
 if(playing){stop();position=target;paint();return}
 clearHover();intro=0;elapsed=0;selected=null
 if(target===0||target>=last){
   if(target>=last)position=0
   target=1
 }else target=Math.round(target)
 tone(target)
 playing=true;playState();queue()
}
function refresh(){sky.resize();queue()}
$('#back').onclick=()=>step(-1)
$('#forward').onclick=()=>step(1)
$('#start').onclick=play;$('#replay').onclick=play

time.onpointerdown=()=>{usingTime=true;stop()}
time.oninput=()=>go(Number(time.value),true)
function snapTime(){usingTime=false;go(Math.round(Number(time.value)))}
time.onchange=snapTime;time.onpointerup=snapTime;time.onpointercancel=snapTime
time.onblur=()=>{if(usingTime)snapTime()}
function handleKeys(e){
 if(drawer.open||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='/'||e.key.toLowerCase()==='s'){e.preventDefault();openSearch();return}
 if(e.target.matches('button,a,select,input:not([type="range"])'))return
 const keys={ArrowLeft:-1,ArrowRight:1,ArrowDown:1,ArrowUp:-1}
 if(Object.hasOwn(keys,e.key)){e.preventDefault();step(keys[e.key])}
 else if(['Home','End'].includes(e.key)){e.preventDefault();go(e.key==='End'?last:0)}
 else if(e.key===' '){e.preventDefault();play()}
 else if(e.key==='Enter'&&e.target===canvas){e.preventDefault();openSearch()}
}
document.addEventListener('keydown',handleKeys)
let wheelStamp=-500,wheel=0
window.addEventListener('wheel',e=>{
 if(drawer.open||e.ctrlKey||document.body.scrollHeight>innerHeight+3)return
 const value=(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode===1?20:1)
 const now=performance.now()
 if(now-wheelStamp<580){wheel=0;return}
 wheel+=value
 if(Math.abs(wheel)>32){step(wheel>0?1:-1);wheelStamp=now;wheel=0}
},{passive:true})
canvas.addEventListener('pointerdown',e=>{
 if((e.pointerType==='mouse'&&e.button!==0)||dragging)return
 stop();clearHover()
 dragging={x:e.clientX,y:e.clientY,start:position,id:e.pointerId,moved:false}
 canvas.setPointerCapture?.(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
 if(dragging){
  if(e.pointerId!==dragging.id)return
  const d=dragging.x-e.clientX
  if(Math.abs(d)>7||dragging.moved){
   dragging.moved=true
   const fraction=d/(sky.compact?Math.max(126,innerWidth*.37):Math.max(210,innerWidth*.19))
   go(clamp(dragging.start+fraction,0,last),true)
  }
  return
 }
 if(drawer.open||lastUI===last||playing||intro>.08||e.pointerType==='touch')return
 const i=sky.hit(e.clientX,e.clientY)
 if(i!==hover){
  hover=i
  if(i===null)clearHover()
  else{
   const r=rows[i]
   canvas.style.cursor='pointer'
   tooltip.replaceChildren(node('b',r[4]+'  ·  '+dateText(r[1])),document.createTextNode(r[2]+'  /  '+r[3]))
   tooltip.hidden=false
  }
  queue()
 }
 if(i!==null){
  tooltip.style.left=clamp(e.clientX+17,8,innerWidth-tooltip.offsetWidth-12)+'px'
  tooltip.style.top=clamp(e.clientY-16-tooltip.offsetHeight,10,innerHeight-tooltip.offsetHeight-10)+'px'
 }
})
canvas.addEventListener('pointerleave',()=>{if(!dragging){clearHover();queue()}})
canvas.addEventListener('pointerup',e=>{
 if(!dragging||dragging.id!==e.pointerId)return
 const drag=dragging;dragging=null
 if(drag.moved){
   const shifted=position-drag.start
   const end=Math.abs(shifted)>.24&&Math.abs(shifted)<.5?Math.round(drag.start)+Math.sign(shifted):Math.round(position)
   go(end)
 }else if(lastUI!==last&&Math.abs(e.clientY-drag.y)<7){
   const id=sky.hit(e.clientX,e.clientY,e.pointerType!=='mouse')
   if(id!==null)openDetail(id,true)
 }
})
canvas.addEventListener('pointercancel',()=>{dragging=null;go(Math.round(position))})


const search=$('#query'),repo=$('#repo'),year=$('#year'),resultList=$('#results'),more=$('#load-more')
let matched=[],shown=0,searchTimer=0,onlyAuthor='',listScroll=0
function filters(){
 const yValue=year.value,rValue=repo.value
 for(const o of [...year.options].slice(1))o.remove()
 for(const o of [...repo.options].filter(o=>o.value&&!o.value.startsWith('g:')))o.remove()
 for(const y of [...years].reverse())year.append(new Option(y,y))
 const repos=Array.from(new Set(rows.map(r=>r[4]))).sort((a,b)=>a==='LightX2V'?-1:b==='LightX2V'?1:a.localeCompare(b))
 for(const name of repos)repo.append(new Option(name,name))
 year.value=yValue
 repo.value=rValue
}
filters()
const lookup=[]
function listMore(){
 const batch=document.createDocumentFragment()
 for(const i of matched.slice(shown,shown+32)){
  const row=rows[i],b=node('button',undefined,'result')
  const meta=node('small')
  meta.append(node('b',row[4]),node('time',dateText(row[1])))
  b.style.setProperty('--key',colorNames[group(row[4])])
  b.append(meta,node('span',row[3]),node('em',row[2]))
  b.type='button';b.onclick=()=>openDetail(i)
  batch.append(b)
  shown++
 }
 resultList.append(batch)
 more.hidden=shown>=matched.length
}
function searchRows(){
 clearTimeout(searchTimer)
 const parts=search.value.trim().split(/\s+/).map(normalize).filter(Boolean)
 const yearKey=year.value,repoKey=repo.value
 matched=[]
 for(let i=rows.length-1;i>=0;i--){
   const row=rows[i]
   if(yearKey&&!row[1].startsWith(yearKey))continue
   if(repoKey&&(repoKey.startsWith('g:')?group(row[4])!==Number(repoKey.slice(2)):row[4]!==repoKey))continue
   if(onlyAuthor&&authorIds[i]!==onlyAuthor)continue
   if(parts.length&&!onlyAuthor){
     if(!lookup[i])lookup[i]=authorTerms.get(authorIds[i])+'\n'+normalize([row[4],row[3],row[0],row[1],marks[row[0]]].join('\n'))
     if(!parts.every(key=>lookup[i].includes(key)))continue
   }
   matched.push(i)
 }
 shown=0
 $('#result-count').textContent=fmt(matched.length)+t(' 次提交',matched.length===1?' commit':' commits')
 resultList.replaceChildren()
 if(!matched.length)resultList.append(node('p',t('没有匹配的提交。试试更短的作者名，或重置年份和仓库。','No matches. Try a shorter name or reset the year and repository.')))
 listMore()
}
function resetFilters(current=false){
 search.value='';onlyAuthor='';repo.value=''
 year.value=(current&&lastUI>0&&lastUI<last)?years[lastUI-1]:''
}
function view(detail){
 const opened=drawer.open
 $('#drawer-title').textContent=detail?t('提交详情','Commit details'):t('查找提交','Find commits')
 $('#search-view').hidden=detail
 $('#detail-view').hidden=!detail
 if(!opened)drawer.showModal()
 drawer.scrollTop=0
 queue()
}
function openSearch(g=null){
 stop();clearHover();selected=null
 resetFilters(false)
 if(g!==null)repo.value='g:'+g
 listScroll=0;view(false);searchRows()
 if(!sky.compact)search.focus({preventScroll:true})
}
function openDetail(id,direct=false){
 stop();clearHover()
 if(direct){resetFilters(true);listScroll=0;searchRows()}
 else listScroll=drawer.scrollTop
 const row=rows[id]
 selected=id
 const yearPosition=years.indexOf(row[1].slice(0,4))+1
 if(!direct||!sky.segments.some(p=>p.year===yearPosition-1&&p.radius>sky.radius*.54))target=yearPosition
 const author=row[2],login=logins[row[0]],label=marks[row[0]]
 $('#author').textContent=author
 $('#avatar').textContent=Array.from(author.trim())[0]?.toUpperCase()||'X'
 $('#avatar').style.background=colorNames[group(row[4])]
 const profile=$('#profile')
 profile.hidden=!login
 if(login){
  profile.href='https://github.com/'+encodeURIComponent(login)
  profile.querySelector('span').textContent='@'+login
 }else profile.removeAttribute('href')
 $('#repository').textContent='ModelTC / '+row[4]
 $('#message').textContent=row[3]||t('提交信息未收录','No commit message')
 $('#date').textContent=dateText(row[1])
 $('#sha').textContent=row[0].slice(0,9);$('#sha').title=row[0]
 $('#added').textContent='+'+fmt(row[5])
 $('#source').href='https://github.com/ModelTC/'+encodeURIComponent(row[4])+'/commit/'+row[0]
 $('#milestone').hidden=!label
 $('#milestone').textContent=label||''
 $('#by-author').onclick=()=>{
  resetFilters()
  search.value=author;onlyAuthor=authorIds[id]
  view(false);searchRows();listScroll=0;selected=null
 }
 view(true);$('#back-to-list').focus({preventScroll:true})
}
$$('#filters button').forEach(b=>{
 const g=+b.dataset.group
 const opt=new Option(b.textContent+' · '+t('项目组','Group'),'g:'+g)
 repo.insertBefore(opt,repo.options[g+1]||null)
 b.onclick=()=>openSearch(g)
})
$('#search-open').onclick=()=>openSearch()
search.oninput=()=>{
 onlyAuthor=''
 clearTimeout(searchTimer);searchTimer=setTimeout(searchRows,80)
}
year.onchange=searchRows;repo.onchange=searchRows
$('#clear').onclick=()=>{resetFilters();searchRows();search.focus()}
more.onclick=listMore
$('#back-to-list').onclick=()=>{
 selected=null;view(false);drawer.scrollTop=listScroll
 if(!sky.compact)search.focus({preventScroll:true})
}
$('#drawer-close').onclick=()=>drawer.close()
drawer.onclose=()=>{clearTimeout(searchTimer);hover=null;queue()}
drawer.addEventListener('click',e=>{if(e.target===drawer)drawer.close()})
// The audio context is created only by the sound control.
let audio=null,soundOn=false
const sound=$('#sound')
function tone(key){
 if(!soundOn||!audio||document.hidden)return
 const start=audio.currentTime,freq=[174.61,196,220,261.63,293.66,329.63,392,440,493.88,523.25][key]||220
 for(const [ratio,volume,tail] of [[.5,.041,.61],[1,.045,1.14],[2.004,.013,1.43]]){
  const gain=audio.createGain(),osc=audio.createOscillator()
  osc.type='sine';osc.frequency.setValueAtTime(freq*ratio*.984,start)
  osc.frequency.exponentialRampToValueAtTime(freq*ratio,start+.08)
  gain.gain.setValueAtTime(.00001,start)
  gain.gain.exponentialRampToValueAtTime(volume,start+.041)
  gain.gain.exponentialRampToValueAtTime(.00001,start+tail)
  osc.connect(gain).connect(audio.destination);osc.start();osc.stop(start+tail+.08)
 }
}
sound.setAttribute('aria-pressed','false')
sound.onclick=async()=>{
 const WebAudio=window.AudioContext||window.webkitAudioContext
 if(!WebAudio){sound.hidden=true;return}
 try{
  if(!audio)audio=new WebAudio()
  soundOn=!soundOn
  if(soundOn){await audio.resume();tone(lastUI)}else await audio.suspend()
  icon(sound,soundOn?'sound':'mute',soundOn?t('关闭穿行音效','Disable travel sounds'):t('开启穿行音效','Enable travel sounds'))
  sound.setAttribute('aria-pressed',String(soundOn))
 }catch{soundOn=false;sound.hidden=true}
}
if(!(window.AudioContext||window.webkitAudioContext))sound.hidden=true
addEventListener('pagehide',()=>{stop();if(audio)audio.suspend().catch(()=>{})})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stop();previous=0}
 else{if(soundOn&&audio)audio.resume().catch(()=>{});refresh()}
})
reduce.addEventListener('change',()=>{stop();position=target;queue()})
const lang=$('.language'),alt=lang.getAttribute('href')
lang.addEventListener('click',()=>{
 const url=new URL(alt,(window.reviewURL||location).href)
 url.searchParams.set('step',String(Math.round(target)))
 lang.href=url.href
})
overview(Math.round(target))
sky.resize();paint();queue()
let incomingRows=null
function refreshHistory(){
 if(!incomingRows||drawer.open||dragging||usingTime||playing||document.hidden)return
 const wasEnd=target===last
 clearTimeout(searchTimer)
 clearHover()
 selected=null
 indexArchive(incomingRows)
 incomingRows=null
 if(wasEnd)target=position=last
 lastUI=-1
 filters()
 lookup.length=0
 overview(Math.round(target))
 refresh()
}
followArchive(archive,next=>{
 incomingRows=next
 refreshHistory()
})
drawer.addEventListener('close',refreshHistory)
document.addEventListener('visibilitychange',refreshHistory)
addEventListener('pointerup',()=>{if(incomingRows)requestAnimationFrame(refreshHistory)})
addEventListener('keyup',refreshHistory)

new ResizeObserver(refresh).observe(canvas)
addEventListener('resize',refresh)
if(parent!==window){
 parent.postMessage({type:'lightx2v-view',lang:en?'en':'zh',page:'history'},'*')
 if(!window.reviewURL)window.addEventListener('message',ev=>{
  if(ev.source===parent&&ev.origin===location.origin&&ev.data?.type==='local-change-language')lang.click()
 })
}
})()
