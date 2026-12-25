// Use the same grouping on the server, in a portable preview, and on a daily refresh.
;(function(){
 'use strict'
 const families=[
  ['h3','MiniMax H3',/^minimax[-_]h3/i],
  ['qwen','Qwen Image',/^qwen[-_]image/i],
  ['sensenova','SenseNova',/^sensenova/i],
  ['hunyuan','HunyuanVideo',/^(hy1\.5|hunyuan)/i],
  ['z-image','Z-Image',/^z[-_]image/i],
  ['relayvsr','RelayVSR',/^relayvsr/i],
  ['lightvae','LightVAE',/^lightvae/i],
  ['self-forcing','Self-Forcing',/^self[-_]forcing/i],
  ['wan','Wan',/^(light)?wan/i],
  ['lingbot','LightLingBot',/^lightlingbot/i],
  ['wam','RealtimeWAM',/^realtimewam/i],
  ['encoders','Encoders',/^(auto)?encoders/i]
 ]
 const group=slug=>families.find(([,name,re])=>re.test(slug))?.[0]||'other'
 const normalize=value=>value.toLowerCase().normalize('NFKC').replace(/[\s._-]/g,'')
 const link=(en,family='')=>(en?'weights-en.html':'weights.html')+(family?'?family='+family:'')
 const number=n=>Number(n).toLocaleString('en-US')
 const pageText=(en,n)=>en?'All '+number(n)+' repositories':'全部 '+number(n)+' 个仓库'
 function render(doc,models){
   const $=s=>doc.querySelector(s),en=doc.documentElement.lang==='en'
   const t=(a,b)=>en?b:a
   const root=$('#catalog-list')
   for(const el of doc.querySelectorAll('.all-repos-label'))el.textContent=pageText(en,models.length)
   const rows=models.map(m=>({...m,family:group(m.slug)}))
   const counts=new Map()
   for(const r of rows)counts.set(r.family,(counts.get(r.family)||0)+1)
   for(const anchor of doc.querySelectorAll('[data-weight-family]'))anchor.hidden=!counts.has(anchor.dataset.weightFamily)
   if(!root)return
   rows.sort((a,b)=>b.month-a.month||a.slug.localeCompare(b.slug,'en'))
   const menu=$('#family-links'),picker=$('#family-select')
   const choices=[['',t('全部系列','All families')],...families,['other',t('其他','Other')]].filter(([id])=>!id||counts.has(id))
   const el=(tag,cls,text)=>{
     const node=doc.createElement(tag)
     if(cls)node.className=cls
     if(text!=null)node.textContent=String(text)
     return node
   }
   const options=[],anchors=[]
   for(const [id,label] of choices){
     const n=id?counts.get(id):models.length
     const option=el('option','',label+'  ('+number(n)+')')
     option.value=id;options.push(option)
     const a=el('a','family-link')
     a.append(el('span','',label),el('span','family-count',number(n)))
     a.setAttribute('href',link(en,id));a.dataset.family=id
     anchors.push(a)
   }
   menu.replaceChildren(...anchors)
   picker.replaceChildren(...options)
   $('#repo-total').textContent=number(models.length)
   const search=$('#weight-search'),empty=$('#catalog-empty')
   let active=''
   const result=$('#catalog-count')
   const links=new Map()
   // Repository names come only from the validated snapshot; none are HTML.
   function row(m){
     if(links.has(m.slug))return links.get(m.slug)
     const a=el('a','catalog-row')
     a.href='https://huggingface.co/lightx2v/'+m.slug
     a.target='_blank';a.rel='noopener noreferrer'
     const label=el('span','catalog-name',m.slug)
     const sub=el('span','catalog-numbers')
     for(const [key,caption] of [['month',t('近 30 天下载','Downloads in 30 days')],['lifetime',t('累计下载','Total downloads')]]){
       const n=el('span','catalog-number',number(m[key]))
       n.setAttribute('aria-label',caption+' '+n.textContent)
       sub.append(n)
     }
     const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg')
     svg.setAttribute('aria-hidden','true');svg.setAttribute('class','icon')
     svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','17');svg.setAttribute('height','17')
     const use=doc.createElementNS(svg.namespaceURI,'use')
     use.setAttribute('href','#i-out');svg.append(use)
     a.append(label,sub,svg);links.set(m.slug,a)
     return a
   }
   function draw(){
     const q=search.value.trim(),terms=q.split(/\s+/).map(normalize).filter(Boolean)
     const list=rows.filter(m=>{
       if(active&&active!==m.family)return false
       const f=choices.find(([key])=>key===m.family)?.[1]||''
       const text=normalize(m.slug+' '+f+' '+m.family)
       return terms.every(term=>text.includes(term))
     })
     picker.value=active
     for(const a of anchors){
       if(a.dataset.family===active)a.setAttribute('aria-current','true')
       else a.removeAttribute('aria-current')
     }
     root.replaceChildren(...list.map(row))
     empty.hidden=!!list.length
     result.textContent=en?number(list.length)+' '+(list.length===1?'repository':'repositories'):'共 '+number(list.length)+' 个仓库'
     const params=new URLSearchParams()
     if(active)params.set('family',active)
     if(q)params.set('q',q)
     const end=params.toString()?'?'+params:''
     $('.language').setAttribute('href',link(!en)+end)
     if(typeof window!=='undefined'&&!window.reviewURL&&/^https?:$/.test(location.protocol)){
       if(location.search!==end)history.replaceState(null,'',location.pathname+end+location.hash)
     }
   }
   if(typeof window==='undefined'){draw();return}
   const params=new URLSearchParams((window.reviewURL||location).search)
   const last=root.catalogState
   const initial=last?.family??params.get('family')
   active=counts.has(initial)?initial:''
   if(!last)search.value=(params.get('q')||'').slice(0,128)
   function update(first=false){
     root.catalogState={family:active}
     draw()
     if(first){
       const top=$('.catalog-panel').getBoundingClientRect().top
       const inset=$('.site-masthead').offsetHeight+24
       if(top<inset)window.scrollBy({top:top-inset,behavior:'instant'})
     }
   }
   const choose=id=>{active=id;update(true)}
   menu.onclick=e=>{
     const a=e.target.closest('a[data-family]')
     if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return
     e.preventDefault();choose(a.dataset.family)
   }
   picker.onchange=()=>choose(picker.value)
   search.oninput=()=>update(true)
   $('#reset-catalog').onclick=()=>{search.value='';choose('');search.focus({preventScroll:true})}
   update()
 }
 if(typeof document==='undefined'){module.exports={render,families,link,group};return}
 const seed=document.getElementById('stats-seed')
 if(!seed)return
 if(document.getElementById('catalog-list')){
   render(document,JSON.parse(seed.textContent).hf.models)
   if(parent!==window){
     parent.postMessage({type:'lightx2v-view',lang:document.documentElement.lang==='en'?'en':'zh',page:'weights'},'*')
     if(!window.reviewURL)addEventListener('message',e=>{
       if(e.source===parent&&e.origin===location.origin&&e.data?.type==='local-change-language')document.querySelector('.language').click()
     })
   }
 }
 document.addEventListener('lightx2v-models',e=>render(document,e.detail))
})()

/* LightX2V public metrics. Pure aggregation also runs when we package the offline edition. */
;(function(){
  'use strict'
  const hf = 'https://huggingface.co/lightx2v'
  const api = 'https://api.github.com/repos/ModelTC/LightX2V'
  const modelFeed = 'https://huggingface.co/api/models?author=lightx2v&expand%5B%5D=downloads&expand%5B%5D=downloadsAllTime&expand%5B%5D=likes&expand%5B%5D=lastModified&expand%5B%5D=private&limit=1000'
  const format = number => number.toLocaleString('en-US')
  const valid = n => Number.isSafeInteger(n) && n>=0
  const dayKey=time=>new Date(time).toDateString()
  const due=(time,now)=>dayKey(time)!==dayKey(now)||now-time>=6*60*60*1000
  function totals(models) {
    if (!Array.isArray(models) || !models.length) throw Error('Missing model counts')
    const seen=new Set(), result={lifetime:0,month:0,models:models.length,likes:0,active:0}
    for (const m of models) {
      if (!m || typeof m.slug!=='string' || !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,160}$/.test(m.slug) ||
          seen.has(m.slug.toLowerCase()) || ![m.lifetime,m.month,m.likes].every(valid) || m.month>m.lifetime) throw Error('Invalid model')
      seen.add(m.slug.toLowerCase())
      result.lifetime+=m.lifetime
      result.month+=m.month
      result.likes+=m.likes
      if(m.month>0) result.active++
    }
    if(!result.lifetime || !Object.values(result).every(valid))throw Error('Invalid totals')
    return result
  }
  function modelSnapshot(feed,time) {
    if (!Array.isArray(feed) || feed.length>=1000) throw Error('Incomplete response')
    const models=feed.filter(item=>item && item.private===false && /^lightx2v\//i.test(item.id))
      .map(item=>({slug:item.id.split('/').slice(1).join('/'), lifetime:item.downloadsAllTime, month:item.downloads, likes:item.likes}))
    totals(models)
    return {models,time}
  }
  function gitSnapshot(info,total,time) {
    if (info?.full_name!=='ModelTC/LightX2V' || info.default_branch!=='main' ||
        ![info.stargazers_count,info.forks_count,total].every(valid) || total<1) throw Error('Invalid GitHub counts')
    return {stars:info.stargazers_count,forks:info.forks_count,commits:total,time}
  }
  function backendSnapshot(entries,time) {
    if (!Array.isArray(entries))throw Error('Invalid platforms')
    const names=entries.filter(e=>e?.type==='dir' && /^[a-z0-9][a-z0-9_-]*$/i.test(e.name) &&
        e.path==='scripts/platforms/'+e.name && !['common','utils','examples','tests'].includes(e.name))
      .map(e=>e.name)
    if(!['nvidia','amd_rocm','mps'].every(name=>names.includes(name)) ||
       names.length<10 || names.length!==new Set(names).size)throw Error('Incomplete platform list')
    return {names,time}
  }
  const names = {
    'Wan2.2-Distill-Loras':'Wan2.2 Distill LoRAs',
    'Qwen-Image-Lightning':'Qwen-Image Lightning',
    'Minimax-h3-Turbo':'MiniMax-H3 Turbo',
    'Qwen-Image-Edit-2511-Lightning':'Qwen-Image-Edit-2511 Lightning',
    'Qwen-Image-2512-Lightning':'Qwen-Image-2512 Lightning',
    'Wan2.2-Distill-Models':'Wan2.2 Distill Models',
    'Qwen-Image-2.1-Lightning':'Qwen-Image-2.1 Lightning',
    'Minimax-H3-Turbo-Fusion':'MiniMax-H3 Turbo Fusion'
  }

  // Keep repo and GitHub counts exact. Use a compact, conservative figure for larger download totals.
  function shortNumber(value, key='', progress=1) {
    const t=Math.max(0,Math.min(progress,1))
    if(!value||!t)return '0'
    if(value<10000 || ['forks','models','stars','commits'].includes(key))return format(Math.round(value*t))
    const [scale,unit]=value>=1e9?[1e9,'B']:value>=1e6?[1e6,'M']:[1e3,'k']
    const ticks=Math.floor(value/(scale/10))
    return (Math.round(ticks*t)/10).toFixed(ticks%10?1:0)+unit+(ticks*scale/10===value?'':'+')
  }
  function drawWeights(doc,snapshot) {
    const en=doc.documentElement.lang==='en'
    const top = [...snapshot.models].sort((a,b)=>b.month-a.month || a.slug.localeCompare(b.slug)).slice(0,3)
    const fragment=doc.createDocumentFragment()
    const high=Math.max(1,...top.map(model=>model.month))
    for(const model of top) {
      const li=doc.createElement('li')
      const a=doc.createElement('a')
      a.href=hf+'/'+model.slug
      a.target='_blank'
      a.rel='noopener noreferrer'
      const label=doc.createElement('span')
      label.className='model-name'
      label.textContent=(Object.hasOwn(names,model.slug)?names[model.slug]:model.slug).replaceAll('-',' ')
      const count=doc.createElement('span')
      count.className='model-count'
      count.dataset.value=model.month
      count.textContent=shortNumber(model.month)
      const unit=doc.createElement('span')
      unit.className='downloads-label'
      unit.textContent=en?'downloads':'下载'
      const out=doc.createElementNS('http://www.w3.org/2000/svg','svg')
      out.setAttribute('class','icon')
      out.setAttribute('viewBox','0 0 24 24')
      out.setAttribute('width','16')
      out.setAttribute('height','16')
      out.setAttribute('aria-hidden','true')
      const use=doc.createElementNS('http://www.w3.org/2000/svg','use')
      use.setAttribute('href','#i-out')
      out.append(use)
      const precise=format(model.month)
      const full=en?precise+' downloads in 30 days':'近 30 天下载 '+precise+' 次'
      a.title=full
      a.setAttribute('aria-label',label.textContent+', '+full)
      const track=doc.createElement('span')
      track.className='weight-track'
      track.setAttribute('aria-hidden','true')
      track.style.setProperty('--fill',(model.month/high*100).toFixed(4)+'%')
      a.append(label,count,unit,out,track)
      li.append(a)
      fragment.append(li)
    }
    doc.getElementById('weight-rows').replaceChildren(fragment)
  }

  if(typeof document==='undefined') {
    if(typeof module!=='undefined')module.exports={modelSnapshot,gitSnapshot,backendSnapshot,totals,drawWeights,format,shortNumber,modelFeed,api,due}
    return
  }
  const doc=document,$=s=>doc.querySelector(s),$$=s=>[...doc.querySelectorAll(s)]
  const catalog=$('#catalog-list')
  if(!catalog&&(!$('#metrics')||!$('#weights')))return
  const seed=JSON.parse($('#stats-seed').textContent)
  const baseline=totals(seed.hf.models)
  const state={...seed}
  const paintWeights=()=>{
    if(!catalog)drawWeights(doc,state.hf)
    doc.dispatchEvent(new CustomEvent('lightx2v-models',{detail:state.hf.models}))
  }
  // Full totals remain available to assistive technology. Only the visible milestone is animated.
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const groups=$$('.count-set')
  const runs=new Map(),visible=new Set()
  function finish(group) {
    const frame=runs.get(group)
    if(frame!==undefined)cancelAnimationFrame(frame)
    runs.delete(group)
    group.classList.remove('counting')
    for(const el of group.querySelectorAll('[data-counter]'))el.firstElementChild.textContent=shortNumber(Number(el.dataset.target),el.dataset.counter)
  }
  function play(group) {
    finish(group)
    if(motion.matches||doc.hidden)return
    const values=[...group.querySelectorAll('[data-counter]')].map(el=>({el:el.firstElementChild,n:Number(el.dataset.target),key:el.dataset.counter}))
    const start=performance.now()
    for(const value of values)value.el.textContent='0'
    // Reset the pre-planned entry once, outside the frame loop.
    void group.offsetWidth
    group.classList.add('counting')
    let last=-Infinity
    function frame(now) {
      if(doc.hidden||motion.matches){finish(group);return}
      const elapsed=now-start
      if(elapsed>=1400+(values.length-1)*85){finish(group);return}
      if(now-last>=1000/40){
        last=now
        values.forEach(({el,n,key},i)=>{
          const t=Math.max(0,Math.min(1,(elapsed-85*i)/1400))
          const next=shortNumber(n,key,1-(1-t)**3)
          if(el.textContent!==next)el.textContent=next
        })
      }
      runs.set(group,requestAnimationFrame(frame))
    }
    runs.set(group,requestAnimationFrame(frame))
  }
  // Count once on entering the viewport. Only the decorative lines loop.
  // Do not replace real totals with intermediate values while they are being read.
  function cycle(group) {
    if(motion.matches || doc.hidden || !visible.has(group))return finish(group)
    if(!group.contains(doc.activeElement))play(group)
  }
  const applyMotion=()=>visible.forEach(cycle)
  motion.addEventListener('change',applyMotion)
  doc.addEventListener('visibilitychange',applyMotion)
  const watch=new IntersectionObserver(entries=>{
    for(const {target,intersectionRatio,isIntersecting} of entries){
      if(!isIntersecting||!intersectionRatio){
        visible.delete(target)
        cycle(target)
      }else if(intersectionRatio>=.38&&!visible.has(target)){
        visible.add(target)
        cycle(target)
      }
    }
  },{threshold:[0,.38],rootMargin:'0px 0px -5% 0px'})
  groups.forEach(group=>watch.observe(group))


  function setCounts(group,values) {
    const elements=[...group.querySelectorAll('[data-counter]')]
    if(runs.has(group) && elements.some(el=>Number(el.dataset.target)!==values[el.dataset.counter]))finish(group)
    for(const el of elements){
      const target=values[el.dataset.counter]
      if(!valid(target))throw Error('Missing count')
      if(Number(el.dataset.target)===target)continue
      el.dataset.target=String(target)
      el.dataset.final=shortNumber(target,el.dataset.counter)
      el.firstElementChild.textContent=el.dataset.final
      el.closest('.metric').title=format(target)
      const label=format(target)+' '+el.closest('.metric').querySelector('.unit').textContent
      el.closest('.metric').setAttribute('aria-label',label)
      const summary=doc.querySelector('[data-figure="'+el.dataset.counter+'"]')
      if(summary){
        summary.title=format(target)
        summary.setAttribute('aria-label',label)
        summary.querySelector('strong').textContent=el.dataset.final
      }
    }
  }
  // Each source is independent. Only complete, validated snapshots replace
  // the cached totals. Both language variants share the same numeric data.
  function apply(key,data) {
    if(!Number.isFinite(data?.time)||data.time<state[key].time||data.time>Date.now()+60000)throw Error('Outdated snapshot')
    if(key==='hf'){
      const counts=totals(data.models)
      if(counts.models<baseline.models*.8 || counts.lifetime<baseline.lifetime*.8)throw Error('Partial model list')
      const same=JSON.stringify(data.models)===JSON.stringify(state.hf.models)
      state.hf=data
      if(!same)paintWeights()
      if(!catalog)setCounts($('#hf-numbers'),counts)
    } else if(key==='git'){
      if(![data.stars,data.forks,data.commits].every(valid)||data.commits<seed.git.commits)throw Error('Malformed GitHub response')
      state.git=data
      setCounts($('#gh-numbers'),data)
    } else {
      const checked=backendSnapshot(data.names.map(name=>({name,type:'dir',path:'scripts/platforms/'+name})),data.time)
      state.backends=checked
      const summary=$('[data-figure="backends"]')
      summary.querySelector('strong').textContent=String(checked.names.length)
      summary.setAttribute('aria-label',checked.names.length+' · '+summary.querySelector('span').textContent)
      const count=$('#backend-total')
      if(count)count.textContent=String(checked.names.length)
      $('#ecosystem')?.dispatchEvent(new CustomEvent('platforms-ready',{detail:checked.names}))
    }
  }
  // A single GitHub quota covers repository metadata, commits and platforms.
  // Respect its reset across tabs and language switches. Hugging Face is independent.
  const cooldownKey='lightx2v.metrics.v2.github-reset'
  let githubResume=0
  function rememberQuota(until) {
    const now=Date.now()
    if(!Number.isFinite(until)||until<=Math.max(now,githubResume)||until>now+86400000)return
    githubResume=until
    try{localStorage.setItem(cooldownKey,String(until))}catch{}
    scheduleCheck()
  }
  async function readJSON(url) {
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),12000)
    try{
      const response=await fetch(url,{method:'GET',cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',redirect:'error',signal:controller.signal})
      if(url.startsWith(api) && [403,429].includes(response.status)){
        const retry=response.headers.get('retry-after')
        const reset=response.headers.get('x-ratelimit-remaining')==='0'?Number(response.headers.get('x-ratelimit-reset'))*1000:0
        const after=retry?(/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry)):0
        rememberQuota(Math.max(reset,after||0)+2500)
      }
      if(!response.ok)throw Error('Public data is unavailable')
      const payload=await response.json()
      return {payload, links:response.headers.get('link')||''}
    }finally{clearTimeout(timer)}
  }
  const sources={
    async hf(){
      const {payload,links}=await readJSON(modelFeed)
      if(links.includes('rel="next"'))throw Error('Incomplete model list')
      return modelSnapshot(payload,Date.now())
    },
    async git(){
      const [meta,latest]=await Promise.all([readJSON(api),readJSON(api+'/commits?sha=main&per_page=1')])
      const lastPage=latest.links.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/)
      if(!lastPage||!latest.payload?.[0]?.sha)throw Error('No public counters')
      return gitSnapshot(meta.payload,Number(lastPage[1]),Date.now())
    },
    async backends(){
      const {payload}=await readJSON(api+'/contents/scripts/platforms?ref=main')
      return backendSnapshot(payload,Date.now())
    }
  }
  const keys=catalog?['hf']:Object.keys(sources),inFlight=new Set(),failed={}
  const storageKey=key=>'lightx2v.metrics.v2.'+key
  function cached(key){
    try{
      const data=JSON.parse(localStorage.getItem(storageKey(key)))
      if(data?.time>state[key].time)apply(key,data)
    }catch{ /* Without storage the embedded values stay visible. */ }
  }
  async function sync(key){
    cached(key)
    const now=Date.now()
    if(inFlight.has(key)||!due(state[key].time,now)||now-(failed[key]||0)<15*60000)return
    if(key!=='hf' && now<githubResume)return
    inFlight.add(key)
    try{
      const data=await sources[key]()
      apply(key,data)
      try{localStorage.setItem(storageKey(key),JSON.stringify(data))}catch{}
    }catch{if(key==='hf'||Date.now()>=githubResume)failed[key]=Date.now()}
    finally{inFlight.delete(key)}
  }
  let timer
  function scheduleCheck(){
    clearTimeout(timer)
    if(doc.hidden || typeof fetch!=='function' || navigator.onLine===false)return
    const now=Date.now()
    const midnight=new Date()
    midnight.setHours(24,0,2,0)
    const remaining=githubResume>now?githubResume-now:Infinity
    timer=setTimeout(update,Math.max(1000,Math.min(15*60000,midnight-now,remaining)))
  }
  function update(){
    scheduleCheck()
    if(!doc.hidden && typeof fetch==='function' && navigator.onLine!==false)keys.forEach(sync)
  }
  try{rememberQuota(Number(localStorage.getItem(cooldownKey)))}catch{}
  keys.forEach(cached)
  doc.addEventListener('visibilitychange',update)
  window.addEventListener('pageshow',update)
  window.addEventListener('online',()=>{keys.forEach(key=>delete failed[key]);update()})
  window.addEventListener('storage',event=>{
    if(event.key===cooldownKey)return rememberQuota(Number(event.newValue))
    const key=keys.find(key=>storageKey(key)===event.key)
    if(key)cached(key)
  })
  update()
})()
