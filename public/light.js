// One softly lit surface. The small buffer only holds diffuse colour, while
// typography, icons and controls stay at the screen's native resolution.
;(()=>{
'use strict'
const table=Float32Array.from({length:4097},(_,i)=>Math.exp(-(i*i)/1048576))
const bell=v=>table[Math.min(4096,Math.abs(v)*1024|0)]
const clamp=v=>Math.max(0,Math.min(1,v))
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
function lightField(canvas,width,height) {
 const ctx=canvas.getContext('2d',{alpha:false})
 if(!ctx)return
 const w=canvas.width=Math.round(Math.min(394,Math.max(130,width/4.1)))
 const h=canvas.height=Math.round(Math.min(240,Math.max(100,height/4.1)))
 const pixels=ctx.createImageData(w,h),data=pixels.data
 const tall=smooth((height/width-.62)/1.3)
 const aspect=Math.max(1,width/1720),scale=1-.24*tall
 const rows=new Float32Array(h),fade=new Float32Array(h)
 for(let j=0;j<h;j++){
  const y=rows[j]=(j+.5)/h
  fade[j]=smooth(y/.235)*smooth((1-y)/.22)
 }
 // The soft light expands and contracts as the two reflections drift past
 // one another. All positions are relative to the available space.
 return seconds=>{
  const tau=2*Math.PI
  const t=seconds*tau/24
  const {sin,cos}=Math
  const breath=.5-.5*cos(t*3+1.74)
  const blueX=.38*cos(t*2+.76),dayX=-.41+.31*sin(t*2-.3)
  const hazeX=.52*sin(t+.25),glowX=-.40*cos(t*2+2.18)
  const strength=.73+.27*breath
  for(let i=0;i<w;i++){
   const x=((i+.5)*2/w-1)*aspect*scale
   const fading=bell(x*.86)*smooth((1.38-Math.abs(x))/.68)
   const bend=sin(x*3.12-t*2+.36),drift=cos(x*2.7+t*2+1.5)
   const center=.593+.084*bend+.049*drift+.012*sin(t*3+x*5.42)
   const below=.68+.05*sin(x*3-t*2.0-1.62)
   const rim=center+.033*sin(x*5.1+t*2+.21)
   const breadth=.105+.052*breath+.026*cos(x*3-t*2)
   const attenuation=.74+.32*bell((x-blueX)*2.55)
   const silver=bell((x-hazeX)*1.08)
   const blue=bell((x-blueX)*1.82)
   const shell=bell((x-.46-.4*sin(t*2))*1.59)
   const sun=bell((x-dayX)*2.9)
   const glint=bell((x-glowX)*2.57)
   const warmY=center+.085*cos(x*3.2+t*2-.4)+.008
   const hazeY=.39+.092*sin(2.37*x-t+.75)
   const blueY=.42+.1*sin(3*x+t*2)
   const shineY=center-.075+.041*sin(2*x-t*2+.4)
   for(let j=0,k=i*4;j<h;j++,k+=w*4){
    const y=rows[j]
    const air=7.2*silver*bell((y-hazeY)*3.63)
    const frost=5.3*shell*bell((y-blueY)*5.1)
    const reflected=glint*bell((y-shineY)/.083)
    const fog=10.2*attenuation*bell((y-center)/(.229+.023*breath))
    const lower=6.8*bell((y-below)*6.4)
    const tint=(12+10*blue)*bell((y-center)/breadth)+(1.5+5.6*blue)*bell((y-rim)/(.066+.012*breath))
    const gold=(.82+.18*cos(t*3+.58))*sun*bell((y-warmY)/(.121+.02*breath))
    const light=(lower+fog+tint)*strength
    const opacity=fading*fade[j]*(1-.56*reflected)
    const cool=opacity*(1-.94*gold)
    const warm=opacity*gold
    // The white page only catches a faint reflection of the product's cyan.
    // Avoid stacking the warm spot on top of the cool highlight.
    const r=255-cool*(air+.77*frost+.73*light)-warm*1.8
    const g=255-cool*(.48*air+frost+.253*light)-warm*10
    const b=255-cool*(.40*air+.14*frost+.20*light)-warm*22
    data[k]=r;data[k+1]=g;data[k+2]=b;data[k+3]=255
   }
  }
  ctx.putImageData(pixels,0,0)
 }
}
// Xiaoguang in monospace. Each row of ink follows the two swept-back tufts.
// A thin luminous base joins the characters at small display sizes.
const sprite=[
 '   +****+',
 '     *###X*',
 '      +*%##+',
 ' +****  +##X*',
 '*X##XX***#%%#+',
 '   *X###X#%##X',
 '     X#X%#X#X%*',
 '    +###XX%###X+',
 '   +%XX%#X##X%#X+',
 '  +##%##XX#%###%#*',
 ' +%##XX#%#X#%XX##X+',
 ' *X#XX%##%#%%##X%#X',
 ' X#X##X%#XXX##%###X',
 ' *%#%#XX#%##X#%###*',
 '  *##X#%X#%##XX#X*',
 '   +*##X%##%##X*+',
 '      +******+'
]
const hat=[
 '        rrrrrr',
 '      rrrrrrrrrr',
 '     rrhhrrrrrrrr',
 '    rrhrrrrrrrddrr',
 '   rrhrrrrrrrdd  rooo',
 '  rrrrrrrrrrdd   owwwo',
 '  rrrrrrrrrrd    owwwo',
 ' odddddddddddo    ooo',
 'owwwwwwwwwwwwwo',
 'owwwwwwwwwwwwwo',
 ' ossssssssssso',
 '  ooooooooooo'
]
const palette={r:'#e33629',d:'#bf261f',h:'#ff6a53',o:'#44424b',w:'#fff',s:'#e4e8f1'}
const PI=Math.PI
function char(ctx,label,x,y,size,color,opacity=1,weight=500){
 ctx.font=weight+' '+size+'px "SFMono-Regular",Menlo,Consolas,"Liberation Mono",monospace'
 ctx.textBaseline='middle';ctx.textAlign='center'
 ctx.fillStyle=color;ctx.globalAlpha=opacity;ctx.fillText(label,x,y)
}
function bodyLayer(c){
 c.save()
 c.translate(-21.8,-21.1)
 const cell=2.27,row=2.26
 const start=c.createLinearGradient(6,0,33,40)
 start.addColorStop(0,'#caf1ee');start.addColorStop(.54,'#abe0df');start.addColorStop(1,'#7bc6c8')
 const ink=c.createLinearGradient(4,2,36,34)
 ink.addColorStop(0,'#a1e1df');ink.addColorStop(.48,'#80cdcf');ink.addColorStop(1,'#58b1b8')
 for(let r=0;r<sprite.length;r++){
  const line=sprite[r],y=r*row
  c.fillStyle=start
  for(const block of line.matchAll(/[^ ]+/g))c.fillRect(block.index*cell,y,block[0].length*cell,row+.46)
 }
 for(let r=0;r<sprite.length;r++){
  const line=sprite[r]
  for(let j=0;j<line.length;j++){
   if(line[j]===' '||(r>=10&&r<14&&j>=7&&j<=13))continue
   char(c,line[j],(j+.5)*cell,(r+.54)*row,2.98,ink,.67,600)
  }
 }
 c.restore()
}
function capLayer(c){
 const a=1.55
 for(let y=0;y<hat.length;y++)for(let x=0;x<hat[y].length;x++){
  const tone=palette[hat[y][x]]
  if(!tone)continue
  c.fillStyle=tone;c.fillRect((x-7)*a,(y-10.5)*a,a+.42,a+.42)
 }
}

// Pixel accessories share the same body and eyes as the sleigh sprite.
// The small squares are painted once, at the original scale of the mark.
const costumes=['santa','reindeer','tree','snowman','gift']
const wool={...palette,a:'#763f2b',b:'#ad5731',c:'#dd8d48',p:'#ffd1a1',
 g:'#168457',e:'#0d654e',m:'#52bf79',y:'#ffbf32',l:'#ffed8a',k:'#2b3d4a',n:'#486275'}
function outfit(c,name){
 function pixels(x,y,rows,unit=2){
  rows.forEach((row,j)=>{
   for(let i=0;i<row.length;i++){
    const fill=wool[row[i]]
    if(!fill)continue
    c.fillStyle=fill
    c.fillRect(x+i*unit,y+j*unit,unit+.2,unit+.2)
   }
  })
 }
 if(name==='reindeer'){
  for(const sign of [-1,1]){
   c.save()
   c.scale(sign,1)
   pixels(2,-24,[
    '    bc   ',
    ' bc bc   ',
    ' bc bc bc',
    ' bccbc ba',
    '  abbccba',
    '    bba  ',
    '   bba   ',
    '  bba    ',
    ' bba  bbbbc',
    ' ba  bcppba',
    ' aa bpppba',
    '    abbaa'
   ])
   c.restore()
  }
  pixels(-4,15,[' rr ','hrrd','drrd',' dd '],1.9)
 }else if(name==='tree'){
  pixels(-18,-26,[
   '        y',
   '      yllly',
   '       yly',
   '       yyy',
   '       mg',
   '      mggge',
   '     mggyrge',
   '    mggyeegee',
   '      gggge',
   '     mrrggge',
   '    mggrggyge',
   '   mggggygggee',
   '     geyggge',
   '    mlygggrge',
   '   mmggggrrgge',
   '  mgggrrggggyge',
   ' ggeeeeeeeeeegee'
  ])
 }else if(name==='snowman'){
  pixels(-14,-22,[
   '  kkkkkkkkkk',
   '  knnkkkkkkk',
   '  knnkkkkkkk',
   '  knkkkkkkkk',
   '  knkkkkkkkk  g',
   '  knkkkkkkkk gm',
   '  hrrrrrrrrrgmg',
   '  rrrrdddddrrgg',
   'kkkkkkkkkkkkkk',
   'nnkkkkkkkkkkkk'
  ])
  pixels(-22,18,[
   '     hhwwrrwwrrwwrrr',
   '   hrrrwwrrwwrrwwrrd',
   '  rswwddddddddddddd',
   ' rrwwd',
   'rrrd'
  ])
 }else if(name==='gift'){
  pixels(-18,-20,[
   ' hrrrr      hrrrr',
   'hrhhrrr    hrhhrrr',
   'rr   rrr  hr    rd',
   'rr    ryyyrr    rd',
   'drrrddrylyrrrddrrd',
   ' dddrrryyyrdddddd',
   '   hrrr   rrrr',
   '  hrrd     rrrd',
   '  rd         dd'
  ])
  pixels(-20,17,[
   'hhhhhhhhyyylhhhhhhhh',
   'rrrrrrrryyylrrrrrrrr',
   'ddddddddyyyldddddddd',
   ' rrrrrrryyylrrrrrrd',
   ' dddddddyyyddddddd'
  ])
 }
}

// Draw the character texture only once per size. Keep the animated eyes crisp.
function paperCut(surface,paint){
 const canvas=surface.ownerDocument?.createElement('canvas')
 if(!canvas)return paint
 canvas.width=canvas.height=168
 const c=canvas.getContext('2d')
 c.scale(3,3);c.translate(28,28);paint(c)
 return target=>target.drawImage(canvas,-28,-28,56,56)
}
function drawSpirit(c,t,blink,layers,tilt=.028*Math.sin(t*2.9)){
 layers.body(c)
 c.save()
 c.translate(-21.8,-21.1)
 c.globalAlpha=1
 c.fillStyle='#223e41'
 // At navigation size keep a short, readable dash at full closure.
 const spread=layers.small ? .82*blink : 0
 const eyes=5.5*(1-.82*blink)+.24*spread
 for(const x of [18.3,26.1]){
  c.beginPath();c.roundRect(x-spread,26.5+.45*spread-eyes/2,2.45+spread*2,eyes,1.15);c.fill()
 }
 c.restore()
 c.save()
 if(layers.outfit){
  c.translate(1.3,-7)
  c.rotate(layers.angle+tilt*.5)
  layers.outfit(c)
 }else{
  c.translate(9.5,-14.1)
  c.rotate(.157+tilt)
  layers.cap(c)
 }
 c.restore()
}
// A quick hello just after the entrance, then irregular pauses and an
// occasional double blink. Seconds are local to this appearance of the logo.
const blinks=[.56,4.23,8.82,9.16,13.64,17.32]
function logoBlink(t){
 const phase=t%21.2
 for(const start of blinks){
  const dt=phase-start
  if(dt<0)break
  if(dt<.246)return smooth(dt/.076)*(1-smooth((dt-.127)/.119))
 }
 return 0
}
function paintHolidayLogo(canvas){
 canvas.width=canvas.height=204
 const c=canvas.getContext('2d')
 if(!c)return false
 const layers={body:paperCut(canvas,bodyLayer),cap:paperCut(canvas,capLayer),small:true}
 const cache=new Map()
 function draw(t,name='santa'){
  const original=name==='santa'
  if(!original&&!cache.has(name))cache.set(name,paperCut(canvas,ctx=>outfit(ctx,name)))
  layers.outfit=cache.get(name)
  layers.angle=name==='snowman' ? -.115 : name==='tree' ? .065 : 0
  // A short inhale followed by a longer exhale. The hat settles a little
  // later. Everything moves inside the original, fixed-size mark.
  const phase=(t%3.9)/3.9
  const air=smooth(phase<.41?phase/.41:(1-phase)/.59)
  const tilt=.036*Math.sin(t*2*PI/3.9)
  c.clearRect(0,0,204,204)
  c.save()
  const scale=original?3.48:3.31
  c.translate(original?80:98,124-7.7*air)
  c.scale(scale*(1+.014*air),scale*(1+.026*air))
  drawSpirit(c,t,logoBlink(t),layers,tilt)
  c.restore()
 }
 draw(0)
 return draw
}
function setupLogo(link){
 if(!link)return
 const mark=link.ownerDocument.createElement('canvas')
 const draw=paintHolidayLogo(mark)
 if(!draw)return
 mark.className='holiday-mark'
 mark.setAttribute('aria-hidden','true')
 link.append(mark)
 let age=0,index=-1,mode=''
 function rest(){
  age=0
  link.classList.remove('logo-enter')
  if(mode)draw(0,costumes[index])
 }
 function show(source){
  mode=source
  index=(index+1)%costumes.length
  link.dataset.costume=costumes[index]
  link.classList.add('has-spirit')
  rest()
  if(canMove())link.classList.add('logo-enter')
  sync()
 }
 function hide(){
  if(!mode)return
  mode=''
  delete link.dataset.costume
  link.classList.remove('has-spirit','logo-enter')
  sync()
 }
 // Keep the actual link and its accessible home label unchanged. Touch
 // pointers also emit an enter/leave pair, so only handle their release.
 link.addEventListener('pointerenter',e=>{
  if(e.pointerType!=='touch'&&mode!=='hover')show('hover')
 })
 link.addEventListener('pointerleave',e=>{
  if(e.pointerType!=='touch'&&mode==='hover')hide()
 })
 link.addEventListener('pointerup',e=>{
  if(e.pointerType==='touch'&&e.isPrimary!==false)show('touch')
 })
 link.addEventListener('pointercancel',hide)
 link.addEventListener('focus',()=>{
  if(!mode&&link.matches(':focus-visible'))show('keyboard')
 })
 link.addEventListener('blur',()=>{if(mode==='keyboard')hide()})
 document.addEventListener('pointerdown',e=>{
  if(mode==='touch'&&!link.contains(e.target))hide()
 })
 window.addEventListener('pagehide',hide)
 return {
  get enabled(){return !!mode},
  step(ms){age+=ms;draw(age/1000,costumes[index])},
  rest
 }
}
function sleigh(c,t,speed,wink,layers,runway){
 const red='#df392b',gold='#e39710'
 const {sin,cos}=Math
 // Stars step down a line of the terminal as they fade.
 const phase=(t*6.2)%1
 for(let i=0;i<20;i++){
  const distance=i+phase
  const x=-51-distance*10.8
  const y=20+Math.round((6*sin(distance*.25-t*1.8)+.8*distance)/7)*7
  const glow=Math.max(0,1-distance/runway)**1.22
  const mark=distance<.46*runway?'*':distance<.7*runway?'+':'.'
  char(c,mark,x,y,mark==='*'?14:12,gold,Math.min(1,glow*(.87+.16*sin(i*1.72-t*1.26)+speed)),600)
 }
 const blink=Math.max(wink,1-Math.min(1,Math.abs(t%4.6-3.05)*10))
 c.save();c.globalAlpha=1;c.translate(0,.85*sin(t*3.2+.24)-speed*1.6)
 drawSpirit(c,t,blink,layers)
 c.restore()
 // The sled is entirely monospace punctuation.
 char(c,'\\',-37,16,16,red,1,600)
 char(c,'/',37,16,16,red,1,600)
 char(c,"'",-34,28,12,red,1,600)
 char(c,"'",34,28,12,red,1,600)
 for(let i=-3;i<=3;i++)char(c,'-',i*8.55,29,13,red,1,600)
 char(c,'-',48,16,13,red,.96,600)
 char(c,'-',59,16,13,'#313643',.75,600)
 char(c,'-',70,16,13,'#313643',.58,600)
 c.globalAlpha=1
}
// Pixel ribbon, stepped bow, and a different monospace token on each box.
function parcel(c,i){
 const [fill,edge,ribbon,ink,token]=[
  ['#f35b48','#cb3428','#ffcf62','#fff','[]'],
  ['#88dfea','#3ba8cb','#ed493b','#133348','{}'],
  ['#ffcd65','#df8e1a','#eb4939','#813522','</>']
 ][i]
 c.save()
 const rect=(x,y,w,h,tone)=>{c.fillStyle=tone;c.fillRect(x,y,w,h)}
 rect(-15,-4,30,22,edge)
 rect(-15,-4,28,20,fill)
 rect(-17,-9,34,7,edge)
 rect(-17,-10,34,6,fill)
 rect(-17,-10,34,1.5,'#fff8')
 rect(-3,-10,6,6,ribbon)
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  rect(1,-14,3,4,ribbon);rect(4,-17,3,4,ribbon)
  rect(6,-19,5,3,ribbon);rect(10,-17,3,5,ribbon)
  rect(4,-13,7,3,ribbon)
  c.restore()
 }
 rect(-2,-14,4,4,ribbon)
 char(c,token,-1,7,i===2?12:15,ink,1,700)
 c.restore()
}
function winterScene(canvas,w,h,density=1){
 const ctx=canvas?.getContext('2d')
 if(!ctx||!h||!w)return
 const ratio=Math.max(1,Math.min(3,density))
 const scale=Math.min(1.06,(h-14)/72,w/378)
 // Extra transparent space above the existing lane leaves the headline fixed.
 const sky=Math.ceil(Math.min(56,h*.6))
 canvas.width=Math.round(w*ratio);canvas.height=Math.round((h+sky)*ratio)
 if(canvas.style){canvas.style.top=-sky+'px';canvas.style.height=(h+sky)+'px'}
 const layers={body:paperCut(canvas,bodyLayer),cap:paperCut(canvas,capLayer)}
 const bound=w/2+280*scale
 const climb=p=>Math.min(48,h*.5)*smooth((p-.065)/.145)*(1-smooth((p-.37)/.155))
 const sway=t=>(6*Math.sin(1.08*t-.42)+10*Math.sin(.51*t))*scale
 const outward=(origin,p)=>origin-16*scale+(bound-origin+16*scale)*((p-.12)/.41)**2
 const releases=[.185,.27,.345].map((p,i)=>({p,draw:paperCut(canvas,c=>parcel(c,i))}))
 function gifts(t,flight){
  releases.forEach(({p,draw},i)=>{
   const dt=(flight-p)*2.9
   // Hold the three tokens together for a beat before the leftmost one
   // bursts, leaving a clear path for the sleigh's return.
   const burst=flight*2.9-(1.88+i*.17)
   if(dt<0||burst>.43)return
   // Reconstruct the position at release so variable frame rates and resizing
   // cannot detach a gift from the moving sleigh.
   const birth=t-dt
   const sx=w/2+outward(sway(birth),p)-27*scale
   const sy=h*.5+(Math.sin(birth*2.15)*2.7-6*Math.sin(p*PI*3)+8)*scale-climb(p)
   const ex=w/2+(i-1)*Math.min(118,w*.223)
   const ey=h-22*scale
   const fall=.5+.025*i,f=clamp(dt/fall),land=dt-fall
   const hop=(start,duration,height)=>{
    const a=clamp((land-start)/duration)
    return 4*height*a*(1-a)
   }
   const x=sx+(ex-sx)*(1-(1-f)**1.55)
   const y=sy+(ey-sy)*f*f-(46*f*(1-f)+hop(0,.22,10)+hop(.22,.145,3))*scale
   const pop=smooth(burst/.16)
   const size=scale*(.28+.72*smooth(dt/.115))*(1-pop)
   const squish=.15*Math.max(0,1-Math.abs(land)/.06)
   ctx.save()
   ctx.translate(x,y+18*squish*scale)
   ctx.rotate((i===1?-.23:.32)*Math.sin(PI*f)*(i===2?-1:1))
   ctx.scale(size*(1+squish),size*(1-squish))
   ctx.globalAlpha=1
   if(size>0)draw(ctx)
   ctx.restore()
   if(burst<0)return
   const k=clamp(burst/.43)
   for(let j=0;j<7;j++){
    const angle=PI*(1+j/6)
    const radius=scale*(9+37*(1-(1-k)**2))
    char(ctx,['+','*','.','*','+','*','.'][j],x+Math.cos(angle)*radius,
     y+Math.sin(angle)*radius+scale*(7*k*k-9*k),13*scale,
     ['#dd392b','#eb9c1b','#48b4d1'][(i+j)%3],1-smooth(k),600)
   }
  })
 }
 const flakes=[[-.38,.27,'+',13],[-.273,.62,'.',17],[-.20,.15,'*',12],[-.095,.33,'.',13],[.132,.45,'+',12],[.19,.22,'*',14],[.302,.72,'+',13],[.42,.48,'.',16]]
 return (t,flight=-1,wink=0)=>{
  const ease=x=>x*x*(3-2*x),sin=Math.sin
  const rest=sway(t)
  let dx=rest,speed=0,lift=0
  if(flight>=0&&flight<1){
   if(flight<.12){
    dx-=16*scale*ease(flight/.12)
   }else if(flight<.53){
    const q=(flight-.12)/.41
    dx=outward(rest,flight)
    speed=q
   }else{
    const q=(flight-.53)/.47
    dx=rest-(bound+rest)*(1-q)**2
    speed=1-q
   }
   lift=-6*sin(flight*PI*3)
  }
  const cx=w/2+dx,cy=h*.5+(sin(t*2.15)*2.7+lift)*scale-climb(flight)
  ctx.setTransform(ratio,0,0,ratio,0,sky*ratio)
  ctx.clearRect(0,-sky,w,h+sky)
  for(const [i,[x,y,mark,px]] of flakes.entries()){
   if(w<610&&Math.abs(x)<.27)continue
   const tone=i%3===0?'#78b9bd':'#e49a1b'
   char(ctx,mark,w/2+x*Math.min(w,1230),y*h+sin(t*1.22+i)*4,px,tone,.36+.22*sin(t*1.9+i*2.72))
  }
  ctx.save()
  ctx.globalAlpha=1
  ctx.translate(cx,cy)
  ctx.scale(scale,scale)
  ctx.rotate(.008*sin(t*1.6)-speed*.045)
  sleigh(ctx,t,speed,wink,layers,Math.max(8,Math.min(20,(w*.5/scale-71)/10.8)))
  ctx.restore()
  if(flight>=0&&flight<1)gifts(t,flight)
  return {x:cx,y:cy}
 }
}
if(typeof document==='undefined'){
 if(typeof module!=='undefined')module.exports={lightField,winterScene,paintHolidayLogo,logoBlink,sprite,costumes}
 return
}
const en=document.documentElement.lang==='en'
const hero=document.querySelector('.hero')
const canvas=hero?.querySelector('.daylight')
const lane=hero?.querySelector('.winter')
const festive=lane?.querySelector('canvas')
const mascot=lane?.querySelector('.send-light')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let light,holiday,layout='',visible=false,elapsed=0,last=0,id=0
let fly=-Infinity,blink=-Infinity
const canMove=()=>!document.hidden&&!reduced.matches&&!document.querySelector('dialog[open]')
const logo=setupLogo(document.querySelector('.site-header .brand-home,header .brand'))
const active=()=>light&&visible&&canMove()
const running=()=>((light&&visible)||logo?.enabled)&&canMove()
function paint(){
 const t=elapsed/1000
 light?.(t)
 if(!holiday)return
 const trip=(elapsed-fly)/2900
 const wink=Math.max(0,1-Math.abs(elapsed-blink-105)/100)
 holiday(t,trip,wink)
 if(trip>=1&&mascot.hasAttribute('aria-busy'))mascot.removeAttribute('aria-busy')
}
function sync(){
 if(running()){
  if(!id)id=requestAnimationFrame(tick)
 }else{
  if(id)cancelAnimationFrame(id)
  id=last=0
 }
}
function tick(now){
 id=0
 if(!running()){last=0;return}
 if(!last||now-last>=32){
  const dt=last?Math.min(90,now-last):0
  last=now
  // Share the animation clock, without repainting the hero below the fold.
  if(light&&visible){elapsed+=dt;paint()}
  if(logo?.enabled)logo.step(dt)
 }
 id=requestAnimationFrame(tick)
}
function refresh(){
 if(reduced.matches)logo?.rest()
 if(!mascot){sync();return}
 mascot.hidden=!holiday||!light
 mascot.disabled=reduced.matches
 if(mascot.disabled&&elapsed-fly<2900){fly=-Infinity;blink=-Infinity;paint()}
 sync()
}
function size(){
 const box=hero.getBoundingClientRect(),rect=lane.getBoundingClientRect()
 const width=Math.round(box.width),height=Math.round(box.height)
 const density=window.devicePixelRatio||1
 const shape=[width,height,rect.width,rect.height,density].join('/')
 if(!width||!height||layout===shape)return
 layout=shape
 light=lightField(canvas,width,height)
 holiday=winterScene(festive,rect.width,rect.height,density)
 canvas.hidden=!light
 paint()
 refresh()
}
reduced.addEventListener('change',refresh)
document.addEventListener('visibilitychange',sync)
window.addEventListener('pageshow',sync)
window.addEventListener('pagehide',()=>{cancelAnimationFrame(id);id=last=0})
document.querySelectorAll('dialog').forEach(dialog=>{
 dialog.addEventListener('close',sync)
 dialog.addEventListener('toggle',sync)
})
// The history page shares the same mark but has no landing-page hero.
if(!canvas||!festive||!mascot)return
mascot.title=en?'Send Xiaoguang flying and drop code gifts':'让小光乘雪橇飞一圈，撒下代码礼盒'
mascot.setAttribute('aria-label',mascot.title)
mascot.addEventListener('pointerenter',()=>{
 if(active()&&elapsed-fly>3100&&elapsed-blink>1200)blink=elapsed
})
mascot.addEventListener('click',()=>{
 if(!active()||elapsed-fly<2900)return
 mascot.setAttribute('aria-busy','true')
 blink=fly=elapsed
})
const observer=new ResizeObserver(size)
observer.observe(hero);observer.observe(lane)
window.addEventListener('resize',size,{passive:true})
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(hero)
size()
})()
