/* LightX2V local review — progressively enhanced controls for both languages. */
(() => {
'use strict'
const $ = (selector,root=document)=>root.querySelector(selector)
const $$ = (selector,root=document)=>[...root.querySelectorAll(selector)]
const en=document.documentElement.lang==='en', t=(zh,eng)=>en?eng:zh
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const mediaVersions={"assets/media/fl2v-mobile.mp4":"assets/media/fl2v-mobile.mp4?v=1ab9c0aeb4b5","assets/media/fl2v.mp4":"assets/media/fl2v.mp4?v=ffeb18f6a2c1","assets/media/fl2v.webp":"assets/media/fl2v.webp?v=9365ab159fd6","assets/media/glass.webp":"assets/media/glass.webp?v=93ca75f15dc9","assets/media/motion-mobile.mp4":"assets/media/motion-mobile.mp4?v=e952799155a5","assets/media/motion.mp4":"assets/media/motion.mp4?v=b75439c6e636","assets/media/motion.webp":"assets/media/motion.webp?v=b639ecea46f3","assets/media/print.webp":"assets/media/print.webp?v=863c86624121","assets/media/relay-mobile.mp4":"assets/media/relay-mobile.mp4?v=a1cde078c372","assets/media/relay.mp4":"assets/media/relay.mp4?v=26d8ea6e8c25","assets/media/relay.webp":"assets/media/relay.webp?v=d6f7b51f9c4a"}
const mediaPath=path=>window.localMedia?window.localMedia(path):(mediaVersions[path]||path)
const smooth=()=>reduce.matches?'instant':'smooth'
const limit=(x,min=0,max=1)=>Math.min(max,Math.max(min,x))
const icon=(btn,key,title)=>{
  $('use',btn).setAttribute('href','#i-'+key)
  btn.title=title
  btn.setAttribute('aria-label',title)
}
const external='https://huggingface.co/lightx2v/'
const menu=$('#menu-toggle'), navigation=$('#mobile-nav'), header=$('#site-header')
const mobile=matchMedia('(max-width:850px)')
function setMenu(show,focus=false){
  menu.hidden=!mobile.matches
  menu.setAttribute('aria-expanded',String(show))
  navigation.hidden=!show
  icon(menu,show?'close':'menu',show?t('收起菜单','Close navigation'):t('打开菜单','Open navigation'))
  if(focus) menu.focus({preventScroll:true})
}
setMenu(false)
menu.addEventListener('click',()=>setMenu(navigation.hidden))
mobile.addEventListener('change',()=>setMenu(false))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!navigation.hidden)setMenu(false,true)})
document.addEventListener('click',e=>{
  if(!navigation.hidden&&!menu.contains(e.target)&&(e.target.closest('a')||!header.contains(e.target)))setMenu(false)
})
header.addEventListener('focusout',e=>{if(!navigation.hidden && e.relatedTarget && !header.contains(e.relatedTarget))setMenu(false)})
const sections=$$('main section[id]')
// Deep links should land immediately, without animating through earlier sections.
for(const event of ['pointerdown','keydown'])addEventListener(event,()=>{
  document.documentElement.classList.add('browsing')
},{once:true,passive:true})
// Only the divider and the current link change on scroll. Both rows stay
// in normal flow inside one sticky element, even as its width changes.
const masthead=$('.site-masthead')
const sectionLinks=$$('.nav-link[href^="#"]',header)
const groups={ecosystem:'hardware',weights:'projects'}
const labels=sections.map(section=>({
  title:document.getElementById(section.getAttribute('aria-labelledby'))||section,
  hash:'#'+(groups[section.id]||section.id)
}))
let selectedHash,navFrame=0
function markSection(){
  navFrame=0
  const line=masthead.offsetHeight+68
  let hash=''
  for(const label of labels){
    if(label.title.getBoundingClientRect().top>line)break
    hash=label.hash
  }
  masthead.classList.toggle('is-scrolled',scrollY>0)
  if(hash===selectedHash)return
  selectedHash=hash
  for(const link of sectionLinks){
    if(link.hash===hash)link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
}
function queueSection(){
  if(!navFrame)navFrame=requestAnimationFrame(markSection)
}
addEventListener('scroll',queueSection,{passive:true})
const navResize=new ResizeObserver(queueSection)
navResize.observe(masthead)
navResize.observe($('main'))
markSection()
if(document.body.classList.contains('model-catalog'))return

// Covered pixels should not count towards the autoplay threshold. Rebuild the
// observer only when the two rows actually change height at a breakpoint.
function observeContent(elements,threshold,onChange){
  let observer,inset
  function watch(){
    const height=masthead.offsetHeight
    if(inset===height)return
    inset=height
    observer?.disconnect()
    observer=new IntersectionObserver(onChange,{threshold,rootMargin:'-'+height+'px 0px 0px 0px'})
    for(const el of elements)observer.observe(el)
  }
  const resize=new ResizeObserver(watch)
  resize.observe(masthead)
  watch()
  return ()=>{resize.disconnect();observer.disconnect()}
}


const examples=JSON.parse($('#reel-data').textContent)
function timeLabel(seconds){
  const n=Math.max(0,Math.floor(Number.isFinite(seconds)?seconds:0))
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
class LocalPlayer{
  constructor(el){
    this.el=el
    this.video=$('video',el)
    this.poster=$('.media-poster',el)
    this.stage=$('.stage-toggle',el)
    this.playBtn=$('.media-toggle',el)
    this.sound=$('.media-sound',el)
    this.time=$('.time-now',el)
    this.total=$('.time-total',el)
    this.seek=$('.media-seek',el)
    this.hud=$('.player-hud',el)
    this.lens=$('.pixel-lens',el)
    this.status=$('.media-status',el)
    this.requestId=0
    this.touched=false
    this.lockLens=false
    this.video.muted=true
    this.video.loop=!reduce.matches
    this.stage.onclick=e=>{
      if(this.wasDrag&&e.detail){this.wasDrag=false;return}
      if(this.isImage)this.toggleLens(e);else this.toggle()
    }
    this.playBtn.onclick=()=>this.toggle()
    this.stage.addEventListener('pointermove',e=>{
      if(!this.isImage)return
      if(this.touchZoom&&e.pointerId===this.touchZoom.id){
        if(Math.hypot(e.clientX-this.touchZoom.x,e.clientY-this.touchZoom.y)>5){
          this.wasDrag=true;this.zoom(e)
        }
      }else if(e.pointerType==='mouse'&&!this.lockLens)this.zoom(e)
    })
    this.stage.addEventListener('pointerleave',()=>{if(!this.lockLens)this.lens.hidden=true})
    this.stage.addEventListener('pointerdown',e=>{
      this.wasDrag=false
      if(this.isImage&&this.lockLens&&e.pointerType!=='mouse'){
        this.touchZoom={x:e.clientX,y:e.clientY,id:e.pointerId}
        this.stage.setPointerCapture?.(e.pointerId)
      }
    })
    this.stage.addEventListener('pointerup',()=>{
      if(this.touchZoom&&this.wasDrag)this.lockLens=true
      this.touchZoom=null
    })
    this.stage.addEventListener('pointercancel',()=>{this.touchZoom=null;this.lockLens=false;this.lens.hidden=true})
    this.stage.addEventListener('keydown',e=>{if(e.key==='Escape'){this.lockLens=false;this.lens.hidden=true}})
    this.stage.addEventListener('blur',()=>{this.lockLens=false;this.lens.hidden=true})
    this.video.addEventListener('play',()=>this.update())
    this.video.addEventListener('playing',()=>{this.el.classList.remove('is-busy');this.el.classList.add('has-video');this.update()})
    this.video.addEventListener('waiting',()=>{if(!this.video.paused)this.el.classList.add('is-busy')})
    this.video.addEventListener('pause',()=>{this.el.classList.remove('is-busy','quiet');this.update()})
    this.video.addEventListener('ended',()=>{this.el.classList.remove('has-video','quiet','is-busy');this.updateTime();this.update()})
    this.video.addEventListener('loadeddata',()=>{if(this.video.currentTime>0)this.el.classList.add('has-video')})
    this.video.addEventListener('loadedmetadata',()=>{
      if(this.pending!==null){this.video.currentTime=this.pending*this.duration();this.pending=null}
      this.updateTime()
    })
    this.video.addEventListener('seeked',()=>{if(this.video.readyState>=2&&!this.video.ended)this.el.classList.add('has-video')})
    this.video.addEventListener('timeupdate',()=>this.updateTime())
    this.video.addEventListener('error',()=>{
      if(!this.video.getAttribute('src')||this.isImage)return
      if(!this.retry){
        this.retry=true
        const resume=this.playRequested
        this.video.src=mediaPath('assets/media/'+this.key+(this.mobile?'':'-mobile')+'.mp4')
        this.video.load()
        if(resume)this.play()
      }else this.failed()
    })
    this.seek.addEventListener('input',()=>{
      const fraction=Number(this.seek.value)/1000
      this.prepare()
      if(this.video.readyState>=1)this.video.currentTime=fraction*this.duration()
      else this.pending=fraction
      this.updateTime(fraction)
    })
    if(this.sound)this.sound.onclick=()=>{
      this.video.muted=!this.video.muted
      this.updateSound()
    }
    this.video.addEventListener('volumechange',()=>this.updateSound())
    this.el.addEventListener('keydown',e=>{
      if(e.target.matches('input')||this.isImage)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();this.seek.value=String(limit(this.video.currentTime+(e.key==='ArrowRight'?2:-2),0,this.duration())/this.duration()*1000)
        this.seek.dispatchEvent(new Event('input'))
      }
      if(e.key.toLowerCase()==='m'&&!this.meta.silent)this.sound?.click()
    })
    this.el.addEventListener('pointermove',()=>this.wake())
    this.el.addEventListener('pointerleave',()=>{if(!this.video.paused)this.el.classList.add('quiet')})
  }
  set(key,meta){
    this.pause()
    if(this.video.hasAttribute('src')){this.video.removeAttribute('src');this.video.load()}
    this.el.classList.remove('has-video','is-playing','is-busy','quiet')
    this.lockLens=false;this.lens.hidden=true;this.status.hidden=true;this.wasDrag=false;this.touchZoom=null
    this.pending=null;this.retry=false;this.key=key;this.meta=meta;this.isImage=!!meta.image
    this.el.classList.toggle('image-only',this.isImage)
    if(this.isImage)this.playRequested=false
    this.hud.hidden=this.isImage;this.video.hidden=this.isImage
    const url=mediaPath('assets/media/'+key+'.webp')
    this.poster.src=url;this.poster.alt=meta.alt
    this.video.setAttribute('aria-label',meta.alt)
    this.updateTime(0);this.update();this.updateSound()
    if(this.isImage){
      this.lens.style.backgroundImage='url("'+url+'")'
      icon(this.stage,'zoom',t('放大或关闭图片细节','Toggle image magnifier'))
    }
  }
  duration(){return Number.isFinite(this.video.duration)&&this.video.duration>0?this.video.duration:(this.meta?.duration||0)}
  prepare(){
    if(this.video.getAttribute('src'))return
    this.mobile=matchMedia('(max-width: 720px)').matches||!!navigator.connection?.saveData
    this.video.src=mediaPath('assets/media/'+this.key+(this.mobile?'-mobile':'')+'.mp4')
    this.video.preload='auto'
    this.video.load()
  }
  toggle(){if(!this.video.paused||this.playRequested)this.pause();else this.play()}
  async play(automatic=false){
    if(this.isImage)return
    this.status.hidden=true
    this.playRequested=true
    const token=++this.requestId
    if(this.video.error){this.video.removeAttribute('src');this.retry=false}
    this.prepare()
    if(this.video.ended)this.video.currentTime=0
    this.el.classList.add('is-busy')
    try{await this.video.play();if(automatic&&!this.el.matches(':hover,:focus-within'))this.el.classList.add('quiet');else this.wake()}catch(error){
      if(token!==this.requestId||error.name==='AbortError')return
      if(automatic&&error.name==='NotAllowedError'){this.pause();return}
      this.failed()
    }
  }
  failed(){
    this.pause();this.status.hidden=false
    this.status.textContent=t('视频无法加载，请点击重试。','Video unavailable. Press play to retry.')
  }
  pause(){
    this.requestId++;this.playRequested=false;this.video.pause()
    clearTimeout(this.timer)
    this.el.classList.remove('is-busy','quiet')
    this.update()
  }
  update(){
    if(this.isImage)return
    const playing=!this.video.paused&&!this.video.ended
    if(this.video.ended)this.playRequested=false
    this.el.classList.toggle('is-playing',playing)
    const title=playing?t('暂停视频','Pause video'):t('播放视频','Play video')
    const symbol=playing?'pause':'play'
    icon(this.stage,symbol,title);icon(this.playBtn,symbol,title)
  }
  updateSound(){if(this.sound)icon(this.sound,this.video.muted?'mute':'sound',this.video.muted?t('开启声音','Unmute'):t('静音','Mute'))}
  updateTime(frac){
    const dur=this.duration()
    const f=typeof frac==='number'?frac:this.pending!==null?this.pending:limit((this.video.currentTime||0)/(dur||1))
    this.time.textContent=timeLabel(f>=.9995?Math.round(dur):f*dur)
    this.total.textContent=timeLabel(Math.round(dur))
    this.seek.value=String(Math.round(f*1000))
    this.seek.style.setProperty('--done',f*100+'%')
    this.seek.setAttribute('aria-valuetext',this.time.textContent+' / '+this.total.textContent)
  }
  wake(){clearTimeout(this.timer);this.el.classList.remove('quiet');if(!this.video.paused)this.timer=setTimeout(()=>this.el.classList.add('quiet'),2100)}
  zoom(event){
    const r=this.el.getBoundingClientRect(), x=event.clientX?event.clientX-r.left:r.width/2, y=event.clientY?event.clientY-r.top:r.height/2
    this.lens.hidden=false
    const size=this.lens.offsetWidth, zoom=2.55
    const left=limit(x-size/2,0,r.width-size),top=limit(y-size/2,0,r.height-size)
    this.lens.style.transform='translate3d('+left+'px,'+top+'px,0)'
    this.lens.style.backgroundSize=(r.width*zoom)+'px '+(r.height*zoom)+'px'
    this.lens.style.backgroundPosition=limit(size/2-x*zoom,size-r.width*zoom,0)+'px '+limit(size/2-y*zoom,size-r.height*zoom,0)+'px'
  }
  toggleLens(e){
    this.lockLens=!this.lockLens
    if(this.lockLens)this.zoom(e);else this.lens.hidden=true
  }
}
// Match sample modes to the actual bundled graphs. Selection only happens
// when the visitor follows the link, so browsing never replaces a chosen graph.
const setupLink=$('#sample-setup')
function selectSampleFlow(key){
  const graph=examples[key].graph
  setupLink.dataset.graph=graph ? graph+'_workflow.json' : ''
  const option=[...$('#workflow').options].find(o=>o.value===setupLink.dataset.graph)
  setupLink.hidden=!option
  if(option && !window.reviewURL && /^https?:$/.test(location.protocol)){
    const url=new URL(location.href)
    url.hash='comfyui'
    url.searchParams.set('workflow',option.value)
    if(option.dataset.preset===key)url.searchParams.set('preset',key)
    else url.searchParams.delete('preset')
    setupLink.href=url.href
  }
}

// Each tab is a separate documented configuration, not a VRAM calculator.
const deviceTabs=$$('.device-tabs button')
const devicePanels=deviceTabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')))
const profileURL=window.reviewURL||location
const deviceById=id=>devicePanels.findIndex(panel=>panel.id===id)
let deviceIndex=0
function showDevice(i,focus=false){
  if(!devicePanels[i])return
  deviceIndex=i
  deviceTabs.forEach((tab,n)=>{
    tab.setAttribute('aria-selected',String(n===i))
    tab.tabIndex=n===i?0:-1
    devicePanels[n].hidden=n!==i
  })
  if(focus)deviceTabs[i].focus({preventScroll:true})
}
function selectDevice(i,focus){
  showDevice(i,focus)
  if(window.reviewURL||!['#hardware',...devicePanels.map(el=>'#'+el.id)].includes(location.hash))return
  const url=new URL(location.href)
  url.hash='hardware'
  if(i===0)url.searchParams.delete('device')
  else url.searchParams.set('device',devicePanels[i].id)
  try{history.replaceState(history.state,'',url)}catch{}
}
deviceTabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>selectDevice(i,false))
  tab.addEventListener('keydown',event=>{
    const n=deviceTabs.length
    const next={ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1}[event.key]
    if(next===undefined)return
    event.preventDefault()
    selectDevice(next,true)
  })
})
function routeDevice(url){
  const hashIndex=deviceById(url.hash.slice(1))
  const requested=deviceById(new URLSearchParams(url.search).get('device'))
  showDevice(hashIndex>=0?hashIndex:requested>=0?requested:0)
}
routeDevice(profileURL)
$('.device-tabs').hidden=false
addEventListener('hashchange',()=>{
  if(!window.reviewURL&&deviceById(location.hash.slice(1))>=0)routeDevice(location)
})
addEventListener('popstate',()=>{
  if(!window.reviewURL&&location.hash==='#hardware')routeDevice(location)
})
function keepDevice(url){
  if(deviceIndex>0)url.searchParams.set('device',devicePanels[deviceIndex].id)
}
function syncVram(){
  const hd=$('#vram input[value="720"]').checked
  const label=hd?'720p':'480p',gb=hd?'18':'12'
  $('#vram h3').textContent=t(label+' 视频占用 '+gb+' GB 显存',gb+' GB of VRAM at '+label)
}
$('#vram').addEventListener('change',syncVram)
addEventListener('pageshow',syncVram)

// Illustrative prompts for the visible clip. Switching the wording never
// changes the selected workflow, player position or audio state.
function makePrompt(){
  const heading=$('#sample-title'), label=$('.prompt-text',heading)
  const lines=Object.fromEntries(Object.entries(examples).map(([key,item])=>[key,item.phrases]))
  let key='',index=0,timer=0,onScreen=false
  const awake=()=>onScreen && !document.hidden && !reduce.matches
  function after(fn,delay){
    clearTimeout(timer)
    if(awake())timer=setTimeout(fn,delay)
  }
  function erase(){
    if(!awake())return
    label.textContent=label.textContent.slice(0,-1)
    if(label.textContent)after(erase,en?10:21)
    else {
      index=(index+1)%lines[key].length
      after(type,480)
    }
  }
  function type(){
    if(!awake())return
    const line=lines[key][index]
    label.textContent=line.slice(0,label.textContent.length+1)
    if(label.textContent===line)after(erase,3150)
    else after(type,en?35:81)
  }
  function restart(){
    clearTimeout(timer)
    heading.classList.toggle('typing',awake())
    if(!key)return
    label.textContent=lines[key][index]
    if(awake())after(erase,3150)
  }
  observeContent([heading],[0,.4],entries=>{
    const entry=entries.at(-1)
    const visible=entry.isIntersecting&&entry.intersectionRatio>=.4
    if(visible!==onScreen){onScreen=visible;restart()}
  })
  document.addEventListener('visibilitychange',restart)
  reduce.addEventListener('change',restart)
  return next=>{
    const animate=key && awake()
    key=next
    index=0
    if(animate){label.textContent='';after(type,55)}
    else restart()
  }
}
const setPrompt=typeof document==='undefined'?null:makePrompt()

const player=new LocalPlayer($('#screen'))
// Defer the first muted preview until the example itself is in view.
let visible=false,autoTimer=0,manual=false
function maybePreview(){
  clearTimeout(autoTimer)
  if(!visible || !player.video.paused || manual || player.isImage || reduce.matches || navigator.connection?.saveData || document.hidden)return
  autoTimer=setTimeout(()=>{
    if(!visible || manual || player.isImage || document.querySelector('dialog[open]') || document.hidden || !player.video.muted || reduce.matches)return
    player.play(true)
  },400)
}
for(const ev of ['pointerdown','keydown'])player.el.addEventListener(ev,()=>{manual=true;clearTimeout(autoTimer)},{capture:true})
observeContent([player.el],[0,.62],entries=>{
  const entry=entries[0]
  visible=entry.isIntersecting&&entry.intersectionRatio>=.62
  maybePreview()
  if(!entry.isIntersecting)player.pause()
})
reduce.addEventListener('change',()=>{
  player.video.loop=!reduce.matches
  if(reduce.matches&&!manual)player.pause()
  else maybePreview()
})
const carousel=$('#sample'),peekButtons=$$('.gallery-peek',carousel)
const sequence=Object.keys(examples)
let currentKey=''
const readouts=$('#sample-readouts')
function showExample(key,direction=1){
  if(!sequence.includes(key)||key===currentKey)return
  const old=currentKey
  currentKey=key
  const index=sequence.indexOf(key),meta=examples[key]
  carousel.dataset.example=key
  if(old && !window.reviewURL && location.protocol!=='file:'){
    const url=new URL(location.href)
    url.searchParams.delete('at')
    if(index===0)url.searchParams.delete('model')
    else url.searchParams.set('model',key)
    history.replaceState(history.state,'',url)
  }
  player.video.muted=true
  if(player.sound)player.sound.hidden=!!meta.silent
  player.set(key,meta)
  setPrompt(key)
  selectSampleFlow(key)
  manual=false
  maybePreview()
  $('#sample-desc').textContent=meta.caption
  $('#weight-link').href=meta.href
  $('#weight-link').firstChild.textContent=meta.label
  $('#sample-title').setAttribute('aria-label',meta.alt)
  readouts.textContent=meta.title+' · '+meta.mode
  $('.gallery-progress span').style.transform='translateX('+index*100+'%)'
  for(const [n,button] of peekButtons.entries()){
    const next=sequence[(index+n+1)%sequence.length]
    $('img',button).src=mediaPath('assets/media/'+next+'.webp')
    button.setAttribute('aria-label',t('查看','Show ')+examples[next].title+' · '+examples[next].phrases[0])
    button.onclick=()=>showExample(next)
  }
  if(old && !reduce.matches && player.el.animate){
    // Keep the controls and the narrow preview hit areas still while swapping art.
    const front=meta.image?player.poster:player.video
    for(const [i,el] of [front,...peekButtons.map(b=>$('img',b))].entries()){
      el.getAnimations().forEach(a=>{if(!a.animationName)a.cancel()})
      el.animate([{translate:(direction*(i?8:16))+'px 0',opacity:i?.3:.72},{translate:'0 0'}],
          {duration:360+i*55,easing:'cubic-bezier(.22,1,.36,1)'})
    }
  }
}
function changeExample(delta){
  showExample(sequence[(sequence.indexOf(currentKey)+delta+sequence.length)%sequence.length],delta)
}
$('#gallery-prev').onclick=()=>changeExample(-1)
$('#gallery-next').onclick=()=>changeExample(1)
carousel.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.target.closest('input,video'))return
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return
  event.preventDefault()
  changeExample(event.key==='ArrowRight'?1:-1)
})
let swipe
player.stage.addEventListener('pointerdown',event=>{
  // Tapping a still locks its magnifier. Only that locked view uses drags to pan.
  if(!player.lockLens && event.isPrimary && event.pointerType==='touch'){
    swipe=[event.clientX,event.clientY]
    player.stage.setPointerCapture?.(event.pointerId)
  }
})
player.stage.addEventListener('pointercancel',()=>{swipe=null})
player.stage.addEventListener('pointerup',event=>{
  if(!swipe)return
  const dx=event.clientX-swipe[0],dy=event.clientY-swipe[1]
  swipe=null
  if(Math.abs(dx)<40 || Math.abs(dx)<Math.abs(dy)*1.5)return
  changeExample(dx<0?1:-1)
  player.wasDrag=true
  setTimeout(()=>{player.wasDrag=false},300)
})
const requestedModel=new URLSearchParams((window.reviewURL||location).search).get('model')
const alias={qwen:'print',t2v:sequence.find(k=>!examples[k].image&&examples[k].title.startsWith('MiniMax')),ref2v:'motion'}
const firstModel=sequence.includes(requestedModel)?requestedModel:alias[requestedModel]
showExample(sequence.includes(firstModel)?firstModel:sequence[0])

const qrDialog=$('#qr-dialog')
document.addEventListener('visibilitychange',()=>{if(document.hidden)player.pause();else maybePreview()})
addEventListener('pagehide',()=>player.pause())
$$('.qr-card').forEach(b=>b.onclick=()=>{
  const copy=$('.qr-frame',b).cloneNode(true)
  $('img',copy).loading='eager'
  $('#qr-large').replaceChildren(copy)
  qrDialog.setAttribute('aria-label',b.querySelector('.qr-label').textContent)
  qrDialog.showModal()
})
$('#qr-close').onclick=()=>qrDialog.close()
qrDialog.addEventListener('click',e=>{if(e.target===qrDialog)qrDialog.close()})


// Filtered open-source catalogue. All entries stay available without script.
// A diagram owns one set of timers, including its next pass. A tab or setting
// change cancels the old pass before starting a new one.
const demos=$$('[data-demo]')
const scheduled=new WeakMap()
const readingParams=new URLSearchParams((window.reviewURL||location).search)
const renderDemo=$('[data-demo=render]')
function cancelDemo(el){
  for(const timer of scheduled.get(el)||[])clearTimeout(timer)
  scheduled.delete(el)
  el.classList.remove('is-running')
}
function renderMemory(el,index){
  const blocks=$$('.host-slice',el),slots=$$('.gpu-slot',el),packets=$$('.in-flight',el)
  const current=index%2
  const next=index+1
  const letter=i=>'ABCD'[i]
  blocks.forEach((part,i)=>{
    part.classList.toggle('being-used',i===index)
    part.classList.toggle('is-next',i===next)
  })
  $$('.memory-tick',el).forEach((pt,i)=>pt.classList.toggle('passed',i<=index))
  slots.forEach((slot,i)=>{
    const here=i===current
    slot.classList.toggle('computing',here)
    slot.classList.toggle('prefetch',!here && next<blocks.length)
    $('text',slot).textContent=here?letter(index):letter(next)||'–'
    $('text',packets[i]).textContent=letter(next)||''
    packets[i].classList.toggle('moving',!here && next<blocks.length)
  })
  $('.demo-stage',el).textContent=next<blocks.length?
    t('计算 '+letter(index)+'，同时预取 '+letter(next),'Compute '+letter(index)+' while loading '+letter(next)):
    t('计算 D，释放另一个缓冲区','Compute D and free the other buffer')
}
function pipelineLabels(el){
  const panel=el.closest('.quick-path')
  if(panel.id==='pip-start')return [
    t('读取模型权重和推理配置','Read model weights and settings'),
    t('在 GPU 上运行推理','Run inference on the GPU'),
    t('输出图像或视频','Output an image or video')]
  const model=$('[data-input="0"]',el).textContent
  const source=$('[data-input="1"]',el).textContent
  return [
    t('载入'+source+'和模型','Load the model and input'),
    t('通过 Service 运行 '+model,'Run '+model+' via Service'),
    panel.dataset.output==='video'?t('输出视频','Output a video'):t('输出图像','Output an image')]
}
function restDemo(el){
  cancelDemo(el)
  if(el.dataset.demo==='memory')renderMemory(el,0)
  if(el.dataset.demo==='steps')$('.demo-stage',el).textContent=t('两种采样配置，任选其一','Two alternative sampling presets')
  if(el.dataset.demo==='pipeline')$('.demo-stage',el).textContent=pipelineLabels(el)[2]
}
function playDemo(el){
  if(document.hidden||reduce.matches||el.closest('[hidden]'))return restDemo(el)
  if(scheduled.has(el)){
    cancelDemo(el)
    // Commit the reset so the same CSS keyframes can run on the next pass.
    void el.offsetWidth
  }
  const jobs=[]
  scheduled.set(el,jobs)
  const after=(ms,fn)=>jobs.push(setTimeout(fn,ms))
  const status=$('.demo-stage',el)
  el.classList.add('is-running')
  switch(el.dataset.demo){
    case 'memory':
      renderMemory(el,0)
      for(let i=1;i<4;i++)after(i*1340,()=>renderMemory(el,i))
      break
    case 'steps':
      status.textContent=t('输入首帧和尾帧','Start and end frames')
      after(1530,()=>status.textContent=t('生成中间画面和声音','Generate motion and sound'))
      after(3050,()=>status.textContent=t('两种采样配置，任选其一','Two alternative sampling presets'))
      break
    case 'pipeline': {
      const labels=pipelineLabels(el)
      status.textContent=labels[0]
      after(1110,()=>status.textContent=labels[1])
      after(2670,()=>status.textContent=labels[2])
      break
    }
  }
  // Hold the completed picture and caption long enough to read. Neighbouring
  // diagrams share a beat without changing the reader's selected settings.
  const period=el.dataset.demo==='pipeline'||el.dataset.demo==='render'?5600:6400
  after(period,()=>playDemo(el))
}
function restartVisibleDemo(el){
  // Allow the observer to handle an offscreen tab after opening a deep link.
  if(!el)return
  if(el.closest('[hidden]')||document.hidden||reduce.matches)return restDemo(el)
  const r=el.getBoundingClientRect()
  if(!r.height||r.top>innerHeight-.38*r.height||r.bottom<masthead.offsetHeight+.38*r.height)return restDemo(el)
  playDemo(el)
}
function onDemoVisibility(entries){
  for(const entry of entries){
    const el=entry.target
    if(!entry.isIntersecting||!entry.intersectionRatio){
      restDemo(el)
    }else if(entry.intersectionRatio>=.38&&!scheduled.has(el)){
      playDemo(el)
    }
  }
}
let stopWatchingDemos
function configureDemos(){
  stopWatchingDemos?.()
  for(const el of demos)restDemo(el)
  stopWatchingDemos=reduce.matches||document.hidden?null:observeContent(demos,[0,.38],onDemoVisibility)
}
configureDemos()
reduce.addEventListener('change',configureDemos)
document.addEventListener('visibilitychange',configureDemos)
renderDemo.addEventListener('change',()=>restartVisibleDemo(renderDemo))


// Two entry points share the same frame. Direct links also work inside the offline reader.
const setup = $('#quickstart')
const setupTabs = $$('.setup-tabs [role=tab]', setup)
const setupPanels = setupTabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')))
const flowSelect = $('#workflow'), downloadFlow = $('#get-workflow')
const setupURL = window.reviewURL || location
const inference = $('#vram')
const resolution = new URLSearchParams(setupURL.search).get('resolution')
if (resolution==='720') $('input[value="720"]',inference).checked=true
syncVram()
const routedMode = fragment => fragment === '#comfyui' ? 1 : ['#quickstart','#pip-start'].includes(fragment) ? 0 : -1
function setRunMode(index, focus = false) {
  if (index < 0) return
  setupTabs.forEach((tab,i) => {
    tab.tabIndex = i===index ? 0 : -1
    tab.setAttribute('aria-selected',String(i===index))
    setupPanels[i].hidden = i!==index
    if (i!==index) restDemo($('.setup-art',setupPanels[i]))
  })
  if (focus) setupTabs[index].focus({preventScroll:true})
}
function chooseRunMode(index,focus) {
  setRunMode(index,focus)
  restartVisibleDemo($('.setup-art',setupPanels[index]))
  // A mode switch is an in-place interaction. Do not scroll or push a history entry.
  if (!window.reviewURL && routedMode(location.hash)>=0) {
    try { history.replaceState(history.state,'','#'+setupPanels[index].id) } catch {}
  }
}
setupTabs.forEach((tab,i)=>{
  const panel=setupPanels[i]
  panel.setAttribute('role','tabpanel')
  panel.setAttribute('aria-labelledby',tab.id)
  tab.onclick=()=>chooseRunMode(i,false)
  tab.onkeydown=e=>{
    const next={ArrowRight:(i+1)%setupTabs.length,ArrowLeft:(i+setupTabs.length-1)%setupTabs.length,Home:0,End:setupTabs.length-1}[e.key]
    if(next===undefined)return
    e.preventDefault()
    chooseRunMode(next,true)
  }
})
setRunMode(Math.max(0,routedMode(setupURL.hash)))
$('.setup-tabs',setup).hidden=false
document.addEventListener('click',e=>{
  const anchor=e.target.closest('a[href^="#"]')
  if(anchor&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)setRunMode(routedMode(anchor.hash))
},true)
addEventListener('hashchange',()=>{
  const mode=routedMode(location.hash)
  if(mode!==-1 && setupPanels[mode].hidden){
    setRunMode(mode)
    setup.scrollIntoView({block:'start',behavior:smooth()})
  }
})
if(window.reviewURL)addEventListener('message',e=>{
  if(e.source===parent&&e.data?.type==='local-scroll')setRunMode(routedMode('#'+e.data.id))
},true)

// Example links opt into a scene. The ordinary picker still provides each
// unmodified upstream workflow, even after switching back from an example.
function keepFlow(url){
  if(flowSelect.selectedIndex>0)url.searchParams.set('workflow',flowSelect.value)
  else url.searchParams.delete('workflow')
  if(flowSelect.dataset.preset)url.searchParams.set('preset',flowSelect.dataset.preset)
  else url.searchParams.delete('preset')
}
if (flowSelect && downloadFlow) {
  const selectFlow = (preset='') => {
    const option = flowSelect.selectedOptions[0]
    if (!option?.dataset.json) return
    const scene = !!preset && option.dataset.preset===preset && !!option.dataset.presetJson
    flowSelect.dataset.preset = scene ? preset : ''
    for(const item of flowSelect.options)item.removeAttribute('label')
    const model=option.textContent.split(' · ')[0]
    if(scene)option.label=model+' · '+option.dataset.presetTitle
    downloadFlow.href = 'data:application/json;base64,' + (scene?option.dataset.presetJson:option.dataset.json)
    downloadFlow.download = scene?option.value.replace('_workflow.json','_'+preset+'.json'):option.value
    downloadFlow.removeAttribute('target')
    downloadFlow.setAttribute('aria-label', t('下载 JSON 工作流，', 'Download JSON workflow, ') + option.label)
    downloadFlow.title = downloadFlow.download
    const panel=$('#comfyui')
    panel.dataset.input=option.dataset.input
    panel.dataset.output=option.dataset.output
    $('.pipeline [data-input="0"]',panel).textContent=model
    $('.pipeline [data-input="1"]',panel).textContent=option.dataset.label
  }
  const restoreFlow=()=>{
    const query=new URLSearchParams(setupURL.search)
    const selected=query.get('workflow')
    if([...flowSelect.options].some(o=>o.value===selected))flowSelect.value=selected
    selectFlow(setupURL.hash==='#comfyui'?query.get('preset'):'')
  }
  setupLink.addEventListener('click',event=>{
    if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
    flowSelect.value=setupLink.dataset.graph
    setRunMode(1)
    selectFlow(currentKey)
    restartVisibleDemo($('#comfyui .setup-art'))
    // A normal click stays in this page. Modified clicks can open the complete URL.
    if(!window.reviewURL && /^https?:$/.test(location.protocol)){
      event.preventDefault()
      if(location.href!==setupLink.href)history.pushState(null,'',setupLink.href)
      setup.scrollIntoView({block:'start',behavior:smooth()})
      if(!event.detail)flowSelect.focus({preventScroll:true})
    }
  })
  document.addEventListener('click',event=>{
    if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&flowSelect.dataset.preset &&
       event.target.closest('a[href="#quickstart"],a[href="#pip-start"]'))selectFlow()
  })
  flowSelect.addEventListener('change',()=>{
    selectFlow()
    if(!window.reviewURL && location.hash==='#comfyui' && /^https?:$/.test(location.protocol)){
      const url=new URL(location.href)
      keepFlow(url)
      history.replaceState(history.state,'',url)
    }
    restartVisibleDemo($('#comfyui .setup-art'))
  })
  addEventListener('popstate',()=>{
    if(!window.reviewURL && location.hash==='#comfyui' && /^https?:$/.test(location.protocol))restoreFlow()
  })
  addEventListener('pageshow',()=>selectFlow(flowSelect.dataset.preset))
  restoreFlow()
  if(reduce.matches)restDemo($('#comfyui .setup-art'))
}
function keepSetupInView(url) {
  if($('input[value="720"]',inference).checked)url.searchParams.set('resolution','720')
  const bench=inference.getBoundingClientRect()
  if(bench.top<innerHeight*.46 && bench.bottom>innerHeight*.46){
    url.hash=inference.id
    return
  }
  const {top,bottom}=setup.getBoundingClientRect()
  if(top>innerHeight*.53||bottom<innerHeight*.43)return
  url.hash=setupPanels.find(panel=>!panel.hidden).id
  if(url.hash==='#comfyui')keepFlow(url)
}

// No expanding panels: each anchor has a visible title, task and illustration.
const deck=$('#repos'), cards=$$('.repo',deck)
let activeProject=Number(new URLSearchParams(setupURL.search).get('project'))-1
if(!cards[activeProject])activeProject=0
cards.forEach((card,index)=>{
  card.addEventListener('focus',()=>{activeProject=index})
  card.addEventListener('keydown',event=>{
    if(event.altKey||event.metaKey||event.ctrlKey)return
    const cols=getComputedStyle(deck).gridTemplateColumns.split(' ').length
    const next={ArrowRight:index+1,ArrowLeft:index-1,ArrowUp:index-cols,ArrowDown:index+cols,Home:0,End:cards.length-1}[event.key]
    if(!Number.isInteger(next))return
    event.preventDefault()
    if(cards[next])cards[next].focus()
  })
})

function createProjectPainter(c,sprite){
const PI=Math.PI
let t=0,strength=0
// Times are milliseconds from pointer entry. Each pulse has a smooth landing.
function ease(a,b){
 const x=Math.min(1,Math.max(0,(t-a)/(b-a)))
 return x*x*(3-2*x)
}
function pulse(a,peak,b){
 return strength*ease(a,peak)*(1-ease(peak,b))
}
function hold(a,b,c,d){
 return strength*ease(a,b)*(1-ease(c,d))
}
function pose(x,y,dx,dy,sx=1,sy=1,angle=0){
 c.save()
 if(!strength)return
 c.translate(x+dx,y+dy)
 if(angle)c.rotate(angle)
 c.scale(sx,sy)
 c.translate(-x,-y)
}
// A brief push against the floor, a ballistic arc, then a small impact.
function jump(start,airtime){
 const f=(t-start)/airtime
 const lift=f>0&&f<1 ? strength*4*f*(1-f) : 0
 const land=start+airtime
 const press=pulse(start-100,start,start+75)+.72*pulse(land-28,land+55,land+205)
 return {lift,press}
}
function sparkle(x,y,amount,unit=1){
 if(amount<.02)return
 alpha(amount,()=>glowStar(x,y,unit*(.4+1.55*amount),sun))
}
const ink='#30414d',line='#526573',soft='#97aeb9',mist='#dceaf0',white='#ffffff',paper='#f9fcff'
const blue='#8ddde8',light='#c9f1f6',pale='#e7f8fa',sky='#60c8d9',ocean='#3d9fbb',deep='#39778d'
const coral='#ff7559',sun='#ffbd45',gold='#e78b2e',cream='#fff5d6',lemon='#ffe383',red='#cc573c'
function box(x,y,w,h,color){
 c.fillStyle=color
 c.fillRect(x,y,w,h)
}
function group(x,y,z,fn){
 c.save();c.translate(x,y);c.scale(z,z);fn();c.restore()
}
function alpha(v,fn){c.save();c.globalAlpha*=v;fn();c.restore()}
function shape(x,y,w,h,r,fill){
 if(!r){box(x,y,w,h,fill);return}
 box(x,y+r,w,h-2*r,fill)
 let cut=r
 for(let n=0;n<r;n++){
  cut=n===0?r:Math.max(1,r-(n+1))
  box(x+cut,y+n,w-2*cut,1,fill)
  box(x+cut,y+h-1-n,w-2*cut,1,fill)
 }
}
function frame(x,y,w,h,r,fill,edge=ink,d=1){
 shape(x,y,w,h,r,edge)
 shape(x+d,y+d,w-2*d,h-2*d,Math.max(r-d,0),fill)
}
function steps(x,y,x2,y2,tone,thick=1,step=1){
 const dx=x2-x,dy=y2-y,len=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/step)
 for(let n=0;n<=len;n++){
  const px=x+Math.round(dx*n/(len||1)/step)*step,py=y+Math.round(dy*n/(len||1)/step)*step
  box(px,py,Math.max(step,thick),Math.max(step,thick),tone)
 }
}
function pathline(points,color=ink,width=1,step=1){
 for(let i=1;i<points.length;i++)steps(...points[i-1],...points[i],color,width,step)
}
function pix(x,y,z,rows,palette){
 for(const [row,str] of rows.entries()){
  for(let i=0;i<str.length;i++){
   const col=palette[str[i]]
   if(col)box(x+i*z,y+row*z,z,z,col)
  }
 }
}
function oval(x,y,w,h,tone){
 for(let i=0;i<h;i++){
  const a=(i+.5)/h*2-1,half=Math.round(w*.5*Math.sqrt(1-a*a))
  box(x-half,y-Math.floor(h/2)+i,half*2,1,tone)
 }
}
function disc(x,y,r,tone){oval(x,y,r*2,r*2,tone)}
function code(text,x,y,size=6,tone=deep,align='center'){
 c.save();c.textAlign=align;c.textBaseline='middle'
 c.font='bold '+size+'px Menlo,Consolas,monospace';c.fillStyle=tone;c.fillText(text,x,y);c.restore()
}
function glowStar(x,y,size=1,color=sun){
 pix(x-size*3.5,y-size*3.5,size,['   x   ','   x   ','  xxx  ','xxxxxxx','  xxx  ','   x   ','   x   '],{x:color})
}
function plus(x,y,z,tone){box(x-z*2,y,z*5,z,tone);box(x,y-z*2,z,z*5,tone)}
function dotline(x,y,n,gap=3,tone=soft,sz=1){for(let i=0;i<n;i++)box(x+gap*i,y,sz,sz,tone)}
function shadow(cx,cy,w=46){
 oval(cx,cy,w,4,'#d9ebef')
 oval(cx,cy-.5,Math.round(w*.59),2,'#cbe5e8')
}
function backdrop(i){
 const g=c.createLinearGradient(0,0,0,120)
 g.addColorStop(0,'#f6fafc');g.addColorStop(.72,'#eff8fa');g.addColorStop(1,'#f3f9fb')
 box(0,0,160,120,g)
 const p=i%2===0?106:56
 const glow=c.createRadialGradient(p,64,2,p,64,73)
 glow.addColorStop(0,'#fff7dfb5');glow.addColorStop(.6,'#fff8e953');glow.addColorStop(1,'#fff8e900')
 box(0,0,160,120,glow)
 for(let x=5;x<160;x+=10)for(let y=5;y<120;y+=10){
  alpha(.17,()=>box(x,y,.75,.75,'#8eb6c4'))
 }
 const marks=[
  [[21,43],[54,28],[142,70],[129,92],[33,85]],
  [[20,24],[52,22],[131,23],[137,91],[21,91]],
  [[29,29],[50,21],[121,26],[136,84],[30,86]],
  [[21,36],[44,23],[136,31],[130,91],[24,80]],
  [[29,33],[62,25],[142,52],[128,88],[27,82]],
  [[16,44],[50,24],[138,70],[123,88],[29,84]],
  [[24,39],[49,29],[129,26],[140,74],[28,82]],
  [[18,56],[32,31],[124,23],[134,85],[41,94]],
  [[27,52],[40,32],[119,30],[136,71],[33,90]]
 ][i]
 for(const [k,[x,y]] of marks.entries()){
  if(k%2===0)plus(x,y,1,k===2?'#a2dce5':'#a7d5dd')
  else code(k===1?'*':'+',x,y,k===1?8:6,k===1?'#eab265':'#edbb76')
 }
}
// A faint ASCII texture is set into the sprite, like the mascot on the sleigh.
function lightSprite(cx,cy,z=2,look=0,opts={}){
 group(cx-9.5*z,cy-8.5*z,z,()=>{
  const fill=c.createLinearGradient(4,0,12,17)
  fill.addColorStop(0,'#bceef2');fill.addColorStop(.49,'#98e1e9');fill.addColorStop(.85,'#71cedb');fill.addColorStop(1,'#64bfce')
  const on=(row,col)=>sprite[row]?.[col]&&sprite[row][col]!==' '
  for(const [r,s] of sprite.entries())for(let j=0;j<s.length;j++)if(on(r,j)){
    const base=!on(r-1,j)?'#b4edf1':(!on(r+1,j)&&r>10)?'#58b9cc':!on(r,j+1)&&r>6?'#6dc4d2':fill
    box(j,r,1.025,1.025,base)
    if((r<9||r>13||j<6||j>14)&&on(r+1,j)&&on(r-1,j))
     alpha(.28,()=>code(s[j],j+.52,r+.52,1.25,'#378fa6'))
  }
  box(5,9,1,1,'#d5f9fa');box(6,8,1,1,'#d5f9fa')
  const dx=look*.9,dy=opts.up?-.65:0
  for(const eye of [8,11.55]){
   if(opts.blink>.82)box(eye+dx-.91,11.6+dy,1.93,.66,ink)
   else if(opts.happy)pathline([[eye+dx-.6,12],[eye+dx,11.4],[eye+dx+.6,12]],ink,.64,.3)
   else{
    c.fillStyle='#1f3942';c.beginPath();c.roundRect(eye+dx-.6,10.3+dy+(opts.blink||0)*1.2,1.2,2.7-(opts.blink||0)*2.25,.53);c.fill()
   }
  }
  if(opts.cheek){box(5.3+dx,12.7,1.6,.65,'#ffad8e');box(12.8+dx,12.7,1.6,.65,'#ffad8e')}
 })
}
function pointer(x,y,z=1){
 pix(x,y,z,['#             ','##            ','#w#           ','#ww#          ','#www#         ','#wwww#        ','#wwwww#       ','#wwwwww#      ','#wwwwwww#     ','#wwwwwwww#    ','#wwwww#####   ','#ww#w#        ','#w##ww#       ','## #ww#       ','#   #ww#      ','    #ww#      ','     ##       '],{'#':ink,w:white})
}
function arrow(x,y,sign=1,tone=gold){
 c.save();c.translate(x,y);c.scale(sign,1);box(-7,-1,11,2,tone)
 steps(0,-5,4,-1,tone,2);steps(0,3,4,-1,tone,2);c.restore()
}
function shell(x,y,w,h,top=light){
 frame(x+2,y+3,w,h,3,'#c7e1e8','#b1cfd8')
 frame(x,y,w,h,3,white,line)
 shape(x+1,y+1,w-2,8,2,top);box(x+1,y+7,w-2,2,top);box(x+1,y+9,w-2,1,line)
 for(let i=0;i<3;i++)box(x+4+4*i,y+4,2,2,[coral,sun,sky][i])
 box(x+w-9,y+5,5,1,line)
}

function pencil(x,y){
 group(x,y,1,()=>{
  for(let k=0;k<22;k++){
   const u=k,v=-k
   const width=Math.min(5,Math.ceil((k+.5)*.75))
   box(u-width/2,v-width/2,width+1,width+1,ink)
  }
  for(let k=2;k<21;k++){
   const u=k,v=-k,z=Math.min(4,k*.76),color=k<6?'#ffdeb0':k<16?sun:k<18?paper:coral
   box(u-z/2+.5,v-z/2+.5,z,z,color)
  }
  steps(6,-7,14,-15,lemon,1)
  steps(8,-5,16,-13,gold,1)
  steps(14,-17,18,-13,ink)
  steps(16,-19,20,-15,ink)
 })
}
function qwen(){
 const {lift,press}=jump(115,520)
 const draw=hold(55,280,520,760),bloom=pulse(220,490,940)
 shadow(81,91,88-12*lift)
 shell(65,28,63,53)
 // The last few pixels of a flower are still being painted.
 const x=99,y=55
 box(x-1,y+5,2,13,ocean)
 pix(88,63,1,['aaa       ','aaaaa     ',' aabbbb   ','  aaabb   ','     aaab '],{a:sky,b:blue})
 pix(99,63,1,['       bb','    bbaaa','  bbaaaa ','  aaaa   ','aaa     '],{a:sky,b:blue})
 pose(x,y,0,0,1+.17*bloom,1+.17*bloom)
 pix(x-12,y-12,1.5,[
  '      rrrr      ',
  '     raaar      ',
  '  rrrraaarrrr   ',
  ' raaaraaarhaar  ',
  ' rhaaaaoaaahhr  ',
  ' rraaayyyaaaor  ',
  '  oroylllyoro   ',
  ' rooyllhllyoor  ',
  ' raaoylllyoaar  ',
  ' rhaaoyyyoaaar  ',
  '  raaaroraaar   ',
  '  rraaaoaarr    ',
  '    raaaar      ',
  '     rrrr       '
 ],{h:'#fff3c7',a:'#ff9762',r:'#fa7953',o:'#eb6d41',y:sun,l:lemon})
 c.restore()
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const u=x+dx*20,v=57+dy*16
  box(u+(dx>0?-6:0),v,7,1,soft);box(u,v+(dy>0?-5:0),1,6,soft)
  frame(u-1,v-1,3,3,0,white,deep)
 }
 code('</>',104,33,5.5,deep)
 pose(48,82,8*draw,-10*lift,1+.1*press,1-.14*press)
 lightSprite(48,63,2.28,1,{up:true,cheek:true,happy:bloom>.63,blink:pulse(0,84,165)})
 c.restore()
 const dab=pulse(160,320,516)-.64*pulse(500,615,745)
 c.save();c.translate(89+6*draw,57-9*dab);c.rotate(PI+.12*draw-.22*dab);pencil(0,0);c.restore()
 sparkle(111,45,pulse(265,463,715))
 sparkle(82,53,pulse(540,680,1000),.75)
 plus(129,47,1,sky);glowStar(39,36,1.4);glowStar(119,20,.94,sun)
 code('{',20,66,10,'#7ebfce');dotline(23,66,2,2,'#a5d6de');code('}',139,53,10,'#7ebfce')
 dotline(98,96,6,3,'#b5dfe4')
}
function film(){
 const {lift,press}=jump(120,600)
 const rewind=pulse(80,638,1200)
 shadow(78,99,65-13*lift)
 // Perforated film. The side frames are faint traces of the jump.
 const left=17,top=34,width=126
 frame(left+1,top+2,width,50,3,'#c6e1e9','#c6e1e9')
 frame(left,top,width,50,3,'#73c5d5',deep)
 box(left+1,top+6,width-2,38,'#e0f4f7')
 for(const y of [top+2,top+45])for(let i=0;i<20;i++)box(left+4+i*6,y,4,3,white)
 for(const x of [52,105])box(x,top+6,3,38,deep)
 frame(54,top+6,52,38,0,paper,deep)
 const echo1=pulse(0,212,526),echo2=pulse(425,745,1110)
 alpha(.49+.36*echo1,()=>lightSprite(34+3*echo1,64-8*echo1,1.47,1))
 alpha(.68+.27*echo2,()=>lightSprite(125+3*echo2,60-6*echo2,1.48,1))
 for(const [x,y,w] of [[21,50,12],[24,54,10],[113,70,13],[112,73,6],[61,56,8],[58,60,12],[60,64,9]])
   box(x,y,w,1,sky)
 pose(82,70,6*lift-2*press,-12*lift,1+.14*press,1-.18*press)
 lightSprite(82,52,2.07,1,{up:true,happy:lift>.64,blink:pulse(650,754,835)})
 c.restore()
 sparkle(64,24,pulse(170,376,670),.9)
 glowStar(98,28,1.25,sun)
 glowStar(61,47,.8,'#ffc76b')
 box(42,91,76,1,'#aacad4')
 const playhead=41+Math.round(29*rewind)
 box(42,91,playhead,1,sky);shape(39+playhead,89,5,5,1,coral)
 pix(33,88,1,['x    ','xxx  ','xxxxx','xxxxx','xxx  ','x    '],{x:ink})
 box(124,89,1,5,ink);box(127,89,1,5,ink)
 code('[',12,59,9,soft);code(']',148,59,9,soft)
}
function vae(){
 // Wide rows of bits converge on Xiaoguang's narrow middle layer.
 const cx=80
 for(const s of [-1,1]){
  c.save();c.translate(cx,0);c.scale(s,1)
  for(let n=0;n<3;n++){
   for(let j=0;j<7-n*2;j++){
    const size=4-n*.5
    const tx=s<0 ? -pulse(15+n*45,300+22*j,690+15*j) : pulse(320+n*23,630+21*j,1070+9*j)
    const x=54-n*7+Math.round(10*tx),y=57+(j-3+n)*6
    const k=(j*7+n*3+(s===1?4:0))%5
    if(k===1)continue
    box(x,y,size,size,[sky,pale,light,sun,blue][k])
   }
  }
  pathline([[27,36],[31,36],[31,76],[27,76]],line,1.5)
  if(s===-1)arrow(33,57,-1,deep)
  else arrow(34,57,1,deep)
  c.restore()
 }
 code('01',19,31,6,deep);code('10',137,84,6,deep)
 shadow(cx,98,63)
 for(let k=0;k<3;k++){
  const w=37+k*10,y=85-k*7
  frame(cx-w/2,y,w,9,2,[blue,light,white][k],line)
  box(cx-w/2+4,y+3,6,2,sky)
  dotline(cx+w/2-11,y+3,3,3,k===2?gold:deep,1.5)
 }
 const pack=pulse(0,285,517),release=pulse(294,554,927)
 pose(80,65,0,-9*release,1-.34*pack+.08*release,1-.45*pack+.06*release)
 lightSprite(80,47,2.15,0,{blink:pulse(134,298,418),happy:release>.63})
 c.restore()
 glowStar(101,29,1.16,sun);glowStar(55,53,.79,sun)
 // One compact amber latent pixel.
 pose(80,73,0,-4*pack,1+.32*pack,1+.32*pack)
 frame(75,68,10,10,1,sun,gold)
 box(76,69,7,2,lemon);box(76,69,2,6,lemon);box(82,75,2,2,gold)
 c.restore()
 sparkle(63,39,pulse(451,646,903),.82)
}
function voice(x,base,bars,tone){
 for(const [i,h] of bars.entries()){
  const beat=hold(0,120,885,1180)
  const wave=.5+.5*Math.sin(t/60-(x<80?i:-i)*.8)
  const level=Math.round(h+(3+wave*19-h*.7)*beat)
  box(x+i*3,base-Math.floor(level/2),2,level,i%4===2?blue:tone)
 }
}
function dubber(){
 voice(12,60,[2,4,8,4,13,22,11,4,9,13,3,2],sky)
 voice(114,60,[2,9,21,14,7,10,17,9,3,6,2],sky)
 shadow(82,91,80)
 const down=pulse(0,109,256)+pulse(366,502,678)+.42*pulse(792,893,1031)
 const up=pulse(97,294,481)+.86*pulse(528,720,952)
 pose(69,62,1.7*up,3*down-7*up,1,1,.06*down-.08*up)
 lightSprite(69,59,2.4,.6,{cheek:true,happy:hold(142,246,795,919)>.5,blink:pulse(0,78,150)})
 // Headband, padded earpieces and microphone.
 const band=[[44,60],[44,48],[48,48],[48,42],[52,42],[52,38],[58,38],[58,34],[74,34],[74,36],[80,36],[80,39],[85,39],[85,43],[89,43],[89,50],[92,50],[92,60]]
 pathline(band,ink,3)
 pathline(band,'#697e8a',1)
 for(const [x,left] of [[40,true],[89,false]]){
  frame(x,54,11,19,3,ink,ink);frame(x+(left?0:4),57,7,13,2,sun,line)
  box(x+(left?1:8),59,2,8,lemon)
 }
 c.restore()
 frame(105,46,13,22,4,'#ffdfa0',line)
 shape(107,48,9,13,2,sun)
 for(const y of [50,53,56,59])box(106,y,6,1,line)
 pathline([[102,59],[102,67],[105,67],[105,70],[116,70],[116,67],[119,67],[119,59]],ink,2)
 box(110,71,3,14,ink);box(100,84,22,3,ink);box(103,83,16,1,line)
 frame(97,24,24,14,2,white,line)
 box(100,37,6,3,line);box(102,38,2,4,line);box(101,36,4,3,white)
 for(let i=0;i<3;i++){
   const beat=pulse(45+102*i,208+102*i,392+102*i)+pulse(495+93*i,636+93*i,819+93*i)
   box(102+i*5,30-3*beat,2,2,beat>.7?gold:deep)
 }
 code('~',25,42,8,'#93becb');code('*',131,42,8,gold)
}
function train(){
 const unplug=pulse(0,128,286),snap=pulse(114,290,573)
 const {lift,press}=jump(303,514)
 shadow(82,90,91-10*lift)
 // Two pins fit the side of a module. The training curve steps up inside.
 shell(78,32,51,46)
 for(const y of [46,54,62,70])dotline(85,y,11,3.6,'#d4e5eb',.8)
 for(let i=0;i<4;i++){
  const original=[7,12,17,23][i]
  const h=original+Math.round(8*pulse(242+i*83,434+i*83,725+i*98)-.72*original*pulse(9,179+i*31,433+i*80))
  box(88+i*9,72-h,6,h,i===3?sun:blue)
  box(88+i*9,72-h,6,1.5,i===3?gold:sky)
 }
 box(86,72,37,1,soft)
 for(const y of [48,57,66])box(129,y,4,3,soft)
 frame(74,52,6,18,1,pale,line)
 const reach=3*snap-6*unplug
 pose(44,74,reach,-10*lift,1+.11*press,1-.14*press)
 lightSprite(44,57,2.03,1,{up:true,happy:lift>.48,blink:pulse(82,195,293)})
 c.restore()
 const cable=39+Math.round(reach),socket=58+Math.round(reach)
 pathline([[cable,70-10*lift],[cable,79],[cable+3,79],[cable+3,82],[socket-1,82],[socket-1,79],[socket+2,79],[socket+2,72],[socket,72],[socket,63],[socket+3,63]],ink,2)
 pose(64,61,reach,0)
 for(const y of [57,64])box(68,y,6,2,ink)
 frame(60,55,10,13,2,sun,ink)
 box(61,57,7,2,lemon);box(62,65,6,2,gold)
 box(56,59,5,6,line);box(57,60,3,2,soft)
 c.restore()
 glowStar(70,47,1+.94*snap,sun);code('+',114,37,8,deep)
 code('[',17,60,11,deep);code(']',142,64,11,deep)
}
function note(x,y,s=1,col=deep){
 pix(x,y,s,[
  '    ## ','    ###','    # #','    #  ','    #  ','    #  ',' ####  ','#####  ',' ###   '
 ],{'#':col})
}
function music(){
 const bops=pulse(60,268,475)+.92*pulse(460,653,850)+.6*pulse(851,997,1194)
 const lean=hold(0,164,963,1250)*Math.sin(t/130)
 shadow(81,92,88-10*bops)
 // Vinyl on the left, sing-along on the right.
 disc(60,60,26,ink);disc(60,60,24,'#425260')
 for(const [r,col] of [[22,ink],[21,'#475c69'],[19,'#364b5b'],[18,'#435563'],[16,ink],[15,'#455866'],[13,ink],[12,'#394c59']])disc(60,60,r,col)
 // Turn the two reflection bands while the pixel grooves stay sharp.
 const turn=2*PI*ease(0,1260)
 pose(60,60,0,0,1,1,(turn>PI?turn-2*PI:turn)*strength)
 for(let i=0;i<6;i++){
  const yy=40+i*2
  box(48+i,yy,6-i*.5,1.5,'#849da8')
  box(66-i/2,119-yy,6-i*.5,1.5,'#6c8797')
 }
 c.restore()
 disc(60,60,10,cream);disc(60,60,9,sun)
 disc(60,60,7,coral);disc(60,60,3,cream);box(59,59,2,2,ink)
 pose(99,64,3*lean,-9*bops,1,1,-.095*lean)
 lightSprite(99,63,2.36,-1,{happy:true,cheek:true})
 c.restore()
 const high=pulse(175,568,1191),low=pulse(0,381,981)
 note(101+7*low,25-9*low,1.35,deep)
 note(121+4*high,37-11*high,1,sky)
 note(26-3*low,41-10*low,1,coral)
 code('{}',74,25,7,deep)
 glowStar(86,44,1);glowStar(125,60,1.25)
}
function mac(){
 shadow(80,95,102)
 // A compact desktop computer, keyboard, cursor and coiled mouse lead.
 pathline([[82,84],[107,84],[107,79],[110,79],[110,74],[119,74],[119,77],[122,77],[122,84]],line,1.4)
 frame(115,81,14,10,4,white,line);box(121,81,1,5,line);box(116,85,12,1,line)
 frame(57,74,42,10,2,'#aec6cf',line)
 frame(52,22,53,57,4,'#d6e6e9',ink)
 shape(53,23,51,53,3,'#f9fbf6');box(56,24,45,1,white)
 frame(57,27,43,38,3,'#b6d4de',soft)
 frame(58,28,41,35,3,'#384f5c',ink)
 const boot=hold(60,223,844,1154)
 const {lift,press}=jump(241,509)
 pose(78,60,1.9*boot,-4*lift,1+.1*press,1-.17*press-.04*lift)
 lightSprite(78,46,1.62,boot,{happy:boot>.69,cheek:lift>.2,blink:pulse(60,172,275)})
 c.restore()
 code(boot>.72?'>ok':'>_',65,34,5.5,white)
 box(59,69,4,4,boot>.58?sky:sun);box(80,70,17,2,line)
 frame(47,84,61,8,2,'#fffefa',line)
 for(let i=0;i<12;i++)box(50+i*4.5,86,3,1.5,soft)
 for(let i=0;i<3;i++){
  box(50+i*4.5,89,3,1,soft);box(92+i*4.5,89,3,1,soft)
 }
 box(64,89,26,1,soft)
 code('</>',34,55,8+1.65*boot,ocean);glowStar(119,40,1.4+.87*lift,sun)
 if(boot>0)alpha(boot,()=>{
  for(let i=0;i<3;i++){
   const key=pulse(i*125,i*125+112,i*125+280)
   box(54.5+i*18,86,3,1.5,key>.32?gold:soft)
  }
  const checked=hold(214,380,792,979)
  alpha(checked,()=>pathline([[23,68],[27,72],[35,64]],sky,2))
 })
 plus(129,52,1,sky)
}
function windows(){
 shadow(82,94,98)
 shell(34,29,64,47,'#e2eff4')
 box(39,43,14,25,pale)
 for(let r=0;r<4;r++)box(41,46+r*5,8-r%2*2,1,sky)
 for(let i=0;i<2;i++)for(let j=0;j<2;j++)box(42+i*5,50+5*j,4,4,deep)
 const travel=hold(0,238,601,988),click=pulse(112,235,349)
 const {lift,press}=jump(251,547)
 pose(88,63,0,2*click-3*lift,1-.046*click,1-.043*click)
 shell(54,39,68,47)
 // Folder tabs and a tiny terminal, with Xiaoguang peeking out the top.
 box(57,52,62,31,'#f5fbfe')
 pose(87,75,-2*lift,-9*lift,1+.11*press,1-.14*press)
 lightSprite(87,57,2.25,1,{happy:lift>.55,cheek:lift>.3,blink:pulse(100,219,304)})
 c.restore()
 code('>_',66,75,6,deep)
 c.restore()
 const tx=112-10*travel,ty=68-6*travel
 const blink=pulse(230,352,600)
 if(blink)alpha(blink,()=>{
   for(let i=0;i<3;i++){
     const a=PI*(.93+i*.35)
     steps(tx+6*Math.cos(a),ty+6*Math.sin(a),tx+11*Math.cos(a),ty+11*Math.sin(a),sun,1.75)
   }
 })
 pointer(tx,ty,1.48-.28*click)
 frame(26,76,19,12,1,sun,gold)
 frame(26,73,10,5,1,lemon,gold);box(27,76,9,3,lemon);box(28,78,16,2,lemon)
 glowStar(110,32,1.27);code('*',136,59,9,'#7ebbcf');plus(44,22,1,sun)
}
function docs(){
 shadow(80,95,73)
 const peek=hold(12,266,859,1220)
 const glance=pulse(5,214,472)-pulse(631,866,1082)
 const shut=pulse(60,132,214)+pulse(896,979,1070)
 pose(80,55,0,-9*peek)
 lightSprite(80,48,2.32,0)
 // Round spectacles are attached at the same height as the eyes.
 for(const x of [71,89]){
  frame(x-7,47,15,14,4,'#ffffff1a',ink,1.5)
  shape(x-5.5,48.5,12,11,3,'#a0e2eb')
  const eyelid=strength*shut
  box(x-1+glance*2-eyelid,51+2.4*eyelid,2.5+1.6*eyelid,6-4.4*eyelid,ink)
  box(x-4,50,3,1,white)
 }
 box(78,51,5,2,ink)
 box(60,50,5,2,ink);box(96,50,5,2,ink)
 c.restore()
 sparkle(96,38,pulse(178,349,580),.85)
 // Pages fan out from the spine.
 for(const sign of [1,-1]){
  c.save();c.translate(80,0);c.scale(sign,1)
  for(let i=0;i<38;i++){
   const a=Math.floor(5*Math.sin(i*PI/62)),b=6-Math.floor(i/6)
   box(i,65-a,1,29,deep)
   if(i<35){
    box(i,64-a,1,27,soft)
    box(i,65-a,1,25,light)
   }
   if(i<32){
    box(i,61+b,1,26,line);box(i,62+b,1,24,white)
   }
  }
  for(let i=1;i<4;i++){
   steps(6,68+i*5,25-i*2,65+i*5,sign===1?soft:'#9fcad1',1,1)
  }
  box(0,67,1,25,line);box(31,62,1,24,line)
  c.restore()
 }
 box(99,62,4,16,coral);box(99,78,1,2,coral);box(102,78,1,2,coral)
 // Curl a single leaf over the spine as the reader glances left.
 if(t>287&&t<966&&strength){
   const f=ease(287,966),side=f<.5?1:-1
   const width=Math.round(31*Math.abs(Math.cos(f*PI))),curl=Math.sin(PI*f)
   alpha(strength*Math.min(1,12*f,12*(1-f)),()=>{
     c.save();c.translate(80,0);c.scale(side,1)
     for(let i=0;i<=width;i++){
       const u=i/Math.max(1,width)
       const y=67-Math.round((5+curl*11)*u+3*curl*Math.sin(PI*u))
       box(i,y,1,26,i===width?line:soft)
       if(i>0&&i<width){
         box(i,y+1,1,24,side>0?white:pale)
         if(u>.15&&u<.74)for(let n=0;n<3;n++)box(i,y+7+n*5,1,1,side>0?mist:blue)
       }
     }
     c.restore()
   })
 }
 code('{',37,53,13,deep);code('}',123,53,13,deep);glowStar(104,34,1.18)
}

const scenes=[qwen,film,vae,dubber,train,music,mac,windows,docs]
return function paint(index,elapsed=0,weight=0){
 t=elapsed
 strength=weight
 c.save()
 backdrop(index)
 scenes[index]()
 c.restore()
}
}
function attachProjectMotion(cards,makePainter,sprite,reduced){
 const canHover=matchMedia('(any-hover:hover) and (any-pointer:fine)')
 const running=new Map()
 let lastScroll=-Infinity
 function finish(card){
   const run=running.get(card)
   if(!run)return
   cancelAnimationFrame(run.frame)
   run.host.classList.remove('acting')
   run.canvas.remove()
   running.delete(card)
 }
 function leave(card){
   const run=running.get(card)
   if(run&&run.leaving===null)run.leaving=performance.now()
 }
 function start(card,keyboard=false){
   if(reduced.matches||document.hidden||(!keyboard&&!canHover.matches))return
   const host=card.querySelector('.repo-image')
   if(!host||!Number.isInteger(+card.dataset.index))return
   const prior=running.get(card)
   if(prior&&prior.leaving===null)return
   finish(card)
   const canvas=document.createElement('canvas')
   canvas.className='repo-motion'
   canvas.setAttribute('aria-hidden','true')
   canvas.width=640;canvas.height=480
   const ctx=canvas.getContext('2d',{alpha:false})
   if(!ctx||!ctx.roundRect)return
   ctx.scale(4,4)
   const paint=makePainter(ctx,sprite)
   const run={host,canvas,frame:0,leaving:null}
   const startTime=performance.now()
   running.set(card,run)
   let prev=-Infinity
   function tick(now){
     const ms=Math.max(0,now-startTime)
     const fade=run.leaving===null?0:Math.max(0,now-run.leaving)/135
     if(ms>=1280||fade>=1||document.hidden||reduced.matches){
       finish(card)
       return
     }
     // Keep the pixel rhythm even on high refresh rate displays.
     if(now-prev>=30){
       const mix=1-fade*fade*(3-2*fade)
       paint(+card.dataset.index,ms,mix)
       prev=now
     }
     run.frame=requestAnimationFrame(tick)
   }
   tick(startTime)
   host.append(canvas)
   host.classList.add('acting')
 }
 cards.forEach(card=>{
   // A card passing underneath a stationary cursor during a chapter switch
   // should not play. Arm the next visit when the pointer leaves.
   let visited=false
   function enter(e){
     if(visited||e.pointerType==='touch'||e.buttons)return
     if(e.type==='pointerenter'&&performance.now()-lastScroll<100)return
     visited=true
     start(card)
   }
   function exit(){
     visited=false
     leave(card)
   }
   card.addEventListener('pointerenter',enter,{passive:true})
   card.addEventListener('pointermove',enter,{passive:true})
   card.addEventListener('pointerleave',exit,{passive:true})
   card.addEventListener('pointercancel',exit,{passive:true})
   card.addEventListener('focus',()=>{if(card.matches(':focus-visible'))start(card,true)})
   card.addEventListener('blur',()=>leave(card))
 })
 function reset(){
   for(const card of running.keys())finish(card)
 }
 addEventListener('scroll',()=>{lastScroll=performance.now()},{passive:true})
 for(const type of ['blur','pagehide','beforeprint'])addEventListener(type,reset)
 document.addEventListener('visibilitychange',reset)
 reduced.addEventListener('change',reset)
 canHover.addEventListener('change',reset)
}
attachProjectMotion(cards,createProjectPainter,["   +****+","     *###X*","      +*%##+"," +****  +##X*","*X##XX***#%%#+","   *X###X#%##X","     X#X%#X#X%*","    +###XX%###X+","   +%XX%#X##X%#X+","  +##%##XX#%###%#*"," +%##XX#%#X#%XX##X+"," *X#XX%##%#%%##X%#X"," X#X##X%#XXX##%###X"," *%#%#XX#%##X#%###*","  *##X#%X#%##XX#X*","   +*##X%##%##X*+","      +******+"],reduce)
const code=$('#command'), copy=$('#copy'),copyState=$('#copy-state')
let copyTimer
copy.onclick=async()=>{
  const select=()=>{const range=document.createRange();range.selectNodeContents(code);const selection=getSelection();selection.removeAllRanges();selection.addRange(range)}
  try{
    if(!navigator.clipboard)throw new Error('Select code manually')
    await navigator.clipboard.writeText(code.textContent)
  }catch{
    select()
    let success=false
    try{success=document.execCommand('copy')}catch{}
    if(!success){copyState.textContent=t('命令已选中，请手动复制','Selected. Copy manually.');return}
    getSelection().removeAllRanges()
  }
  clearTimeout(copyTimer)
  copyState.textContent=t('已复制','Copied')
  icon(copy,'check',copyState.textContent)
  copyTimer=setTimeout(()=>{copyState.textContent='';icon(copy,'copy',t('复制安装命令','Copy install command'))},2400)
}

const repository='https://github.com/ModelTC/LightX2V'
const eco=$('.ecosystem')
// Duplicate each complete group once so the linear scroll loops seamlessly.
// Only the originals are announced, and neither copy contains controls.
for(const moving of $$('.logo-moving',eco)){
  const clone=moving.firstElementChild.cloneNode(true)
  clone.setAttribute('aria-hidden','true')
  moving.append(clone)
}
new IntersectionObserver(([entry])=>{
  eco.classList.toggle('sleeping',!entry.isIntersecting)
}).observe(eco)

// The curated logos already cover these directories. Show any new backends as
// plain text in both copies of the second row until their artwork is available.
const knownBackends=new Set([
  'amd_rocm','ascend_npu','biren','enflame_gcu','hygon_dcu','iluvatar_cuda',
  'intel_xpu','metax','mlu','mps','mthreads_musa','nvidia','ppu'
])
eco.addEventListener('platforms-ready',({detail:names})=>{
  if(!Array.isArray(names))return
  const extras=new Set(names.filter(name=>!knownBackends.has(name)&&/^[a-z0-9][a-z0-9_-]*$/i.test(name)))
  const rail=$$('.logo-rail',eco).at(-1)
  for(const group of $$('.logo-group',rail)){
    const missing=new Set(extras)
    for(const item of $$('[data-backend]',group)){
      if(!missing.delete(item.dataset.backend))item.remove()
    }
    for(const name of missing){
      const item=document.createElement('span')
      item.className='brand-item'
      item.dataset.backend=name
      item.textContent=name.replaceAll('_',' ')
      group.append(item)
    }
  }
})

const scenes=[
 [t('从一句话开始创作','Create from a prompt'),t('打开 Studio','Open Studio'),$('#scene-link').href],
 [t('在自己的设备上运行','Run on your own device'),t('查看推理文档','Read the docs'),$('#mobile-nav [href*="readthedocs"]').href],
 [t('一起改进 LightX2V','Help shape LightX2V'),t('参与 GitHub 讨论','Browse GitHub issues'),repository+'/issues']
]
const sceneButtons=$$('.scene-tabs button')
sceneButtons.forEach((button,i)=>button.onclick=()=>{
 const [title,label,url]=scenes[i]
 sceneButtons.forEach((btn,idx)=>btn.setAttribute('aria-pressed',String(idx===i)))
 $('.studio-box').dataset.scene=String(i)
 $('#studio-title').textContent=title
 $('#scene-link span').textContent=label
 $('#scene-link').href=url
})


// Changing language keeps the current section, selected model and playback position.
const language=$('.language'),href=language.getAttribute('href')
const params=new URLSearchParams((window.reviewURL||location).search)

if(['1','2'].includes(params.get('scene')))sceneButtons[Number(params.get('scene'))].click()
const startAt=Number(params.get('at'))
if(startAt>0&&!player.isImage&&startAt<player.duration()){
  player.pending=startAt/player.duration()
  player.updateTime()
}
language.addEventListener('click',()=>{
  const url=new URL(href,(window.reviewURL||location).href)
  if(!player.isImage && +player.seek.value>0 && +player.seek.value<1000)
    url.searchParams.set('at',(player.duration()*(+player.seek.value)/1000).toFixed(2))
  if(activeProject>0)url.searchParams.set('project',String(activeProject+1))
  if($('.studio-box').dataset.scene!=='0')url.searchParams.set('scene',$('.studio-box').dataset.scene)
  if(currentKey!==sequence[0])url.searchParams.set('model',currentKey)
  const current=sections.find(s=>s.getBoundingClientRect().top<innerHeight*.46&&s.getBoundingClientRect().bottom>innerHeight*.46)||
    (innerHeight+scrollY>=document.documentElement.scrollHeight-16?$('#community'):null)
  url.hash=current?current.id:''
  keepSetupInView(url)
  keepDevice(url)
  language.href=url.href
})
// Tell the optional, local-only review frame which file is visible.
if(parent!==window){
  parent.postMessage({type:'lightx2v-view',lang:en?'en':'zh',page:'home'},'*')
  if(!window.reviewURL)window.addEventListener('message',ev=>{
    if(ev.source!==parent||ev.origin!==location.origin)return
    if(ev.data?.type==='local-change-language')language.click()
    if(ev.data?.type==='local-escape')document.querySelector('dialog[open]')?.close()
  })
}
})()


// Reveal effects follow the actual scroll position, including native scrollbar drags.
;(()=>{
 'use strict'
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
 const hero=$('.hero'),sign=$('.ink-sign')
 if(!sign)return
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const mobile=matchMedia('(max-width: 860px)')
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x))
 const round=n=>Math.round(n*100)/100
 const plans=new Map(),visible=new Set(),settled=new Set()
 // The moment scrolling stops, finish any partially displayed content.
 // Offscreen chapters never keep a faded state in print or full-page captures.
 const restore=(el,animate=false)=>{
   if(!el.style.opacity)return
   const before={opacity:el.style.opacity,translate:el.style.translate||'none',scale:el.style.scale||'none'}
   el.style.removeProperty('translate');el.style.removeProperty('opacity');el.style.removeProperty('scale')
   if(animate&&!reduce.matches&&el.animate)el.animate([before,{opacity:1,translate:'0px 0px',scale:1}],{duration:240,easing:'cubic-bezier(.25,.65,.3,1)'})
 }
 const observe=(node,write)=>{
   if(node)plans.set(node,write)
 }
 let scheduled=0,lastY=0
 const inside=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
     if(isIntersecting)visible.add(target)
     else{visible.delete(target);settled.delete(target);plans.get(target)({},0,true)}
   }
   queue()
 },{rootMargin:'160px 0px'})
 // Use untransformed parent boxes as the reference for each entrance. A small
 // amount of travel and a short stagger leave all controls available at once.
 const scene=(selector,parts)=>{
   const anchor=$(selector)
   if(!anchor)return
   const stops=parts.flatMap(([key,delay,offset,s])=>[...anchor.querySelectorAll(key)].map((el,i)=>({el,delay:delay+i*(s||0),offset})))
   if(!stops.length)return
   let prev=-1
   observe(anchor,(box,v,reset,complete)=>{
     const t=reset?1:clamp((v+20-box.top)/Math.min(390,Math.max(220,v*.41)))
     if(t===prev&&!reset)return
     prev=t
     for(const {el,delay,offset} of stops){
       const remain=1-ease((t-delay)/(1-delay))
       if(!remain||reset)restore(el,complete)
       else{
         el.style.translate='0 '+round(remain*offset*(mobile.matches?.64:1))+'px'
         el.style.opacity=(1-remain*.72).toFixed(3)
       }
     }
   })
 }
 scene('#sample',[['#example-title',0,18],['.sample-info',.06,27],['.gallery-stack',.04,43],['.gallery-controls',.13,33]])
 scene('#hardware .hardware-heading',[['h2',0,29],['.device-tabs',.12,38]])
 scene('#ecosystem',[[ '.eco-heading',0,24],['.logo-rail',.03,36,.14]])
 scene('#lightweight .section-heading',[['h2',0,30],['p',.12,27]])
 scene('#lightweight .method-pair',[['.inference-card',0,36,.16]])
 scene('#projects .section-heading',[['h2',0,26],['.deck-tools',.1,27]])
 scene('#quickstart',[['.setup-copy',0,26],['.setup-art',.15,41]])
 scene('#weights',[['.weight-intro',0,25],['#weight-rows',.09,36]])
 scene('#research .section-heading',[['h2',0,26],['a',.08,21]])
 scene('#research',[['#news-list',.15,42]])
 scene('#hf-numbers',[['.section-heading',0,24],['.downloads-note',.06,29],['.downloads-stage',.18,41]])
 scene('#studio',[['.studio-box',.09,38]])
 scene('#community .community-head',[['h2',0,25],['p',.07,23],['.community-links',.12,34]])
 scene('#community .join-qr',[['button',0,30,.12]])
 scene('#start .wrap',[['h2',0,28],['p',.08,30],['.closing-actions',.18,34]])
 // Each row of nine project illustrations arrives independently. The card's
 // actual clickable area never moves. Use the grid's columns, not screen width.
 for(const card of all('#repos .repo')){
   const image=card.querySelector('.repo-image')
   if(!image)continue
   let prev=-1
   observe(card,(box,v,reset,complete)=>{
     const phase=reset?1:ease((v-box.top-32-56*box.left/innerWidth)/Math.min(v*.36,340))
     if(phase===prev&&!reset)return
     prev=phase
     if(phase===1){restore(image,complete);return}
     image.style.translate='0 '+round(22*(1-phase))+'px'
     image.style.scale=String(.91+.09*phase)
     image.style.opacity=String(.15+.85*phase)
   })
 }
 // A translucent pen placed underneath the hero copy, above the dark sign.
 // Its length is bounded in pixels AND time, even on a fast trackpad. The
 // surface is small and cleared completely once the last character fades.
 function penFor(area,night){
   const canvas=area?.querySelector('.pen-trail'),ctx=canvas?.getContext('2d')
   if(!ctx)return ()=>{}
   const size=588,ratio=Math.min(devicePixelRatio||1,1.65)
   canvas.width=canvas.height=Math.round(size*ratio)
   canvas.style.width=canvas.style.height=size+'px'
   ctx.scale(ratio,ratio)
   const marks=['</>', '+', '01', '{ }', '*', '=>', '0x', '[ ]', '/', '++', '1', '()', '#', '::']
   const theme=getComputedStyle(area),tint=key=>theme.getPropertyValue('--brand'+key).trim()
   const colors=night?[tint('-primary'),tint(''),tint('-soft')]:[tint('-active'),tint('-primary'),tint('')]
   // Ink spreads away from the tangent in both directions. Alternating
   // distances keep the monospace marks readable, even on a quick turn.
   const spread=[-1,.42,-.57,.89,-.35,.68,-.81,.38,-.48,1,.31,-.73]
   const sizes=[15,18,13,15,19,16,13,14,17,15,13,15,17,14]
   let pts=[],glyphs=[],req=0,id=0,until=0,tip=null,travel=0,inkTimer
   const clean=()=>{
     if(req)cancelAnimationFrame(req)
     if(tip)ctx.clearRect(0,0,size,size)
     req=0;travel=0;pts=[];glyphs=[];tip=null
     if(!night){clearTimeout(inkTimer);area.classList.remove('is-sketching')}
   }
   function frame(now){
     req=0;ctx.clearRect(0,0,size,size)
     if(!tip||now>until||reduce.matches||document.hidden){clean();return}
     const left=Math.round(tip.x-size/2),top=Math.round(tip.y-size/2)
     canvas.style.transform='translate3d('+left+'px,'+top+'px,0)'
     const point=(p,i,weight,off=0)=>{
       const a=pts[Math.max(0,i-1)],b=pts[Math.min(i+1,pts.length-1)]
       const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1
       const u=clamp((p.d-tip.d+90)/90)*clamp(1-(now-p.t)/280)
       const pressure=Math.sin(Math.PI*Math.pow(u,.85))
       const w=pressure*(weight+off)
       return [p.x-dy/len*w,p.y+dx/len*w]
     }
     function wash(radius,shift,color,opacity){
       if(pts.length<2)return
       const edge=pts.map((p,i)=>point(p,i,radius,shift))
       const other=pts.map((p,i)=>point(p,i,-radius,shift)).reverse()
       const path=edge.concat(other)
       ctx.beginPath();ctx.moveTo(...path[0])
       for(let i=1;i<path.length-1;i++){
         const a=path[i],b=path[i+1]
         ctx.quadraticCurveTo(...a,(a[0]+b[0])/2,(a[1]+b[1])/2)
       }
       ctx.closePath()
       ctx.fillStyle=color;ctx.globalAlpha=opacity*(1-ease((now-tip.t)/276));ctx.fill()
     }
     ctx.save();ctx.translate(-left,-top)
     wash(6.2,0,colors[0],.09)
     wash(2.7,-.9,colors[0],.29)
     wash(.6,-2.8,colors[1],.46)
     wash(.58,2.9,colors[2],.51)
     ctx.textAlign='center';ctx.textBaseline='middle'
     for(const g of glyphs){
       const k=clamp((now-g.t)/510)
       if(k===1)continue
       const age=1-(1-k)**3
       const range=tip.d-g.d
       const far=1-ease((range-172)/64)
       const fade=far*(1-ease((k-.23)/.77))
       const distance=(15+29*ease(range/75)+23*age)*g.side
       const x=g.x+g.nx*distance-g.ny*age*7
       const y=g.y+g.ny*distance+g.nx*age*7-9*age
       ctx.font='500 '+g.sz+'px "Geist Mono", monospace'
       ctx.fillStyle=g.c;ctx.globalAlpha=(night?.87:.92)*fade
       ctx.fillText(g.char,x,y)
       ctx.fillStyle=colors[0];ctx.globalAlpha=.52*fade
       ctx.fillRect(x+g.nx*16-2,y+g.ny*16,1.8,1.8)
     }
     ctx.restore()
     req=requestAnimationFrame(frame)
   }
   function move(e){
     if(reduce.matches||document.hidden||e.pointerType==='touch')return
     const rect=area.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,t=performance.now()
     const len=tip?Math.hypot(x-tip.x,y-tip.y):0
     if(tip&&len<1.3)return
     if(!tip||t-tip.t>104||len>172){
       clean();pts=[tip={x,y,t,d:0}];return
     }
     const n=Math.ceil(len/4),dx=x-tip.x,dy=y-tip.y
     for(let k=1;k<=n;k++){
       const point={x:tip.x+dx*k/n,y:tip.y+dy*k/n,t:tip.t+(t-tip.t)*k/n,d:tip.d+len*k/n}
       pts.push(point)
       travel+=len/n
       if(travel>=20 || travel>=10&&t-(glyphs.at(-1)?.t??0)>70){
         travel=0
         const c=colors[id%colors.length]
         glyphs.push({...point,char:marks[id%marks.length],sz:sizes[id%sizes.length],nx:-dy/len,ny:dx/len,side:spread[id%spread.length],c})
         id++
       }
     }
     tip=pts.at(-1)
     pts=pts.filter(p=>p.d>=tip.d-90&&p.t>=t-270)
     glyphs=glyphs.filter(g=>g.d>=tip.d-236&&t-g.t<510).slice(-12)
     until=t+515
     if(!night){
       area.classList.add('is-sketching')
       clearTimeout(inkTimer)
       inkTimer=setTimeout(()=>area.classList.remove('is-sketching'),195)
     }
     if(!req)req=requestAnimationFrame(frame)
   }
   area.addEventListener('pointermove',move,{passive:true})
   area.addEventListener('pointercancel',clean)
   return clean
 }
 // Keep both pieces of the footer in phase, including the rounded corners.
 const footer=sign.closest('.site-footer')
 let footerVisible=false
 const shade=()=>document.body.classList.toggle('footer-in-view',footerVisible&&!document.hidden&&!reduce.matches)
 if(footer)new IntersectionObserver(([entry])=>{
   footerVisible=entry.isIntersecting
   shade()
 },{rootMargin:'48px 0px'}).observe(footer)
 const clearSky=penFor(hero,false),clearSign=penFor(sign,true)
 const clearTrail=()=>{clearSky();clearSign()}
 let windDown
 function finishReading(){
   if(reduce.matches||document.hidden)return
   const v=innerHeight
   const targets=[...visible].map(el=>[el,el.getBoundingClientRect()])
   for(const [el,box] of targets){
     if(settled.has(el)||box.bottom<=0||box.top>=v)continue
     plans.get(el)(box,v,true,true)
     settled.add(el)
   }
 }
 function onScroll(){
   queue()
   if(scrollY===lastY)return
   clearTrail();lastY=scrollY
 }
 function update(){
   scheduled=0
   if(document.hidden||reduce.matches)return
   const v=innerHeight
   const targets=[...visible].map(el=>[el,el.getBoundingClientRect()])
   for(const [el,box] of targets){
     if(box.top>=v||box.bottom<=0){
       settled.delete(el)
       plans.get(el)(box,v,true)
     }else if(!settled.has(el))plans.get(el)(box,v,false)
   }
   clearTimeout(windDown)
   windDown=setTimeout(finishReading,135)
 }
 function queue(){
   if(!scheduled&&!reduce.matches&&!document.hidden)scheduled=requestAnimationFrame(update)
 }
 function reset(){
   shade()
   cancelAnimationFrame(scheduled);scheduled=0
   clearTrail();inside.disconnect();visible.clear()
   clearTimeout(windDown);settled.clear()
   if(reduce.matches||document.hidden){
     for(const [el,fn] of plans)fn(el.getBoundingClientRect(),innerHeight,true)
   }else{
     for(const el of plans.keys())inside.observe(el)
     queue()
   }
 }
 const resize=new ResizeObserver(queue)
 resize.observe(document.querySelector('main'))
 addEventListener('scroll',onScroll,{passive:true})
 addEventListener('resize',queue,{passive:true})
 addEventListener('pageshow',queue)
 reduce.addEventListener('change',reset)
 document.addEventListener('visibilitychange',reset)
 reset()
})()

/* Desktop chapter navigation. Keep the document as the only scroll container.
   The gallery, catalogue, history and modal controls retain their own input. */
;(()=>{
 'use strict'
 const hero=document.querySelector('main > #night')
 if(!hero)return
 const header=document.querySelector('.site-masthead')
 const blocks=[...document.querySelectorAll('main > #night, main > section[id], #footer')]
 const desktop=matchMedia('(min-width:861px) and (min-height:540px) and (prefers-reduced-motion:no-preference)')
 let frame=0,goal=0,gesture=null
 const stop=()=>{
   cancelAnimationFrame(frame)
   frame=0
   gesture=null
 }
 function exempt(e){
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!desktop.matches||document.hidden)return true
   if(document.querySelector('dialog[open],#menu-toggle[aria-expanded="true"]'))return true
   for(let el=e.target;el&&el!==document.body&&el!==document.documentElement;el=el.parentElement){
     if(el.isContentEditable||el.matches?.('input,textarea,select,option,[role="listbox"],[role="slider"]'))return true
     if(el.scrollHeight>el.clientHeight+1&&/^(auto|scroll)$/.test(getComputedStyle(el).overflowY))return true
   }
   return false
 }
 // Measure on a new gesture. Expanded articles and workflow changes can alter
 // the height of any following chapter without a viewport resize.
 function destination(dir,y,step){
   const head=header.offsetHeight,space=innerHeight-head
   const last=document.scrollingElement.scrollHeight-innerHeight
   // Opening a centred article can shift the browser's anchor. If it still
   // fits, treat a small offset within the outer padding as already settled.
   const tolerance=Math.max(25,Math.min(90,.08*space))
   for(let i=dir>0?0:blocks.length-1;i>=0&&i<blocks.length;i+=dir){
     const el=blocks[i],r=el.getBoundingClientRect()
     if(!r.height)continue
     const top=r.top+scrollY-head,extra=r.height-space
     let start=top,end=top+extra
     if(extra<=24){
       // A short card rests on the centre line. Keep the closing curve visible.
       start=end=el===hero?0:el.id==='start'?top:el.id==='footer'?last:top+extra/2
     }
     const entry=dir>0?start:end,exit=dir>0?end:start
     if((entry-y)*dir>tolerance)return Math.round(Math.min(last,Math.max(0,entry)))
     if(end>start&&(exit-y)*dir>2){
       // A tall chapter scrolls normally up to its last line, then aligns.
       const room=Math.abs(exit-y)
       return room>Math.abs(step)+2?null:Math.round(exit)
     }
   }
   return dir>0?last:0
 }
 function slide(to){
   cancelAnimationFrame(frame)
   const from=scrollY,distance=to-from
   goal=to
   if(Math.abs(distance)<2){frame=0;return}
   const duration=Math.min(570,170+Math.min(135,Math.abs(distance)*.6)+Math.abs(distance)*.235)
   const start=performance.now()
   function draw(now){
     const t=Math.min(1,Math.max(0,(now-start)/duration))
     // A short acceleration, followed by a continuous, soft landing.
     const f=t*t*(6-8*t+3*t*t)
     scrollTo({top:from+distance*f,behavior:'instant'})
     frame=t===1?0:requestAnimationFrame(draw)
   }
   frame=requestAnimationFrame(draw)
 }
 function wheel(e){
   if(!e.cancelable||!e.deltaY||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||exempt(e))return
   const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
   const dir=Math.sign(dy),delta=Math.abs(dy),time=performance.now()
   const g=gesture
   // A decreasing trackpad tail belongs to its original swipe, even when the
   // slide finishes first. A fresh push can reverse an in-flight slide.
   const newPush=g&&g.used&&time-g.start>270&&delta>=16&&delta>g.previous*1.85
   const heldWheel=g&&g.used&&time-g.start>510&&delta>=45&&delta===g.previous
   if(!g||dir!==g.dir||time-g.last>155||newPush||heldWheel){
     gesture={dir,start:time,total:0,used:false}
   }
   const current=gesture
   current.last=time
   current.previous=delta
   if(current.used){e.preventDefault();return}
   const y=frame?goal:scrollY
   const target=destination(dir,y,dy)
   if(target===null)return
   if(!frame&&Math.abs(target-y)<2)return
   e.preventDefault()
   current.total+=delta
   if(current.total<18&&e.deltaMode===0)return
   current.used=true
   slide(target)
 }
 function keys(e){
   if(e.key!=='PageDown'&&e.key!=='PageUp'){
     if(['Home','End',' ','Escape','Tab','ArrowUp','ArrowDown'].includes(e.key))stop()
     return
   }
   if(exempt(e))return
   if(e.repeat&&frame){e.preventDefault();return}
   const dir=e.key==='PageDown'?1:-1
   const y=frame?goal:scrollY
   const step=dir*(innerHeight-header.offsetHeight)*.9
   const to=destination(dir,y,step)
   if(to===null&&!frame)return
   e.preventDefault()
   gesture=null
   slide(to??y+step)
 }
 const listen=()=>{
   stop()
   if(desktop.matches){
     addEventListener('wheel',wheel,{passive:false})
     addEventListener('keydown',keys)
   }else{
     removeEventListener('wheel',wheel)
     removeEventListener('keydown',keys)
   }
 }
 desktop.addEventListener('change',listen)
 for(const event of ['pointerdown','touchstart','resize','hashchange','pagehide','blur']){
   addEventListener(event,stop,{passive:true})
 }
 document.addEventListener('visibilitychange',stop)
 listen()
})()
