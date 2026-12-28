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
// Draw the character texture only once per size. Keep the animated eyes crisp.
function paperCut(surface,paint){
 const canvas=surface.ownerDocument?.createElement('canvas')
 if(!canvas)return paint
 canvas.width=canvas.height=168
 const c=canvas.getContext('2d')
 c.scale(3,3);c.translate(28,28);paint(c)
 return target=>target.drawImage(canvas,-28,-28,56,56)
}
// The header and the hero share Xiaoguang's original character grid.
const costumes=['crown','party','spark']
const colors={g:'#ffb238',h:'#ffe28a',a:'#ed8f27',c:'#51cadb',b:'#2ca8c4',w:'#fff',p:'#ff8e78'}
const accessories={
 crown:[
  '      h      ',
  'h    hgg    h',
  'gg  hgggg  gg',
  'hggggghgggggg',
  ' hgggghggggg ',
  ' gggggcggggg ',
  ' aaaaaaaaaaa ',
  '  hhhhhhhhg  '
 ],
 party:[
  '     g     ',
  '    ghg    ',
  '     g     ',
  '     w     ',
  '    hgg    ',
  '    ggg    ',
  '   wwccg   ',
  '   ccccg   ',
  '  whhhggg  ',
  '  hhhgggg  ',
  ' wcccccccb ',
  ' bbbbbbbbb ',
  'wwwhhhhhggg'
 ],
 spark:[
  '      h      ',
  '     hgg     ',
  '     hgg     ',
  '    hhggg    ',
  'hhhhhhggggggg',
  '  hhggggggg  ',
  '   hggggga   ',
  '   hggggga   ',
  '  hggggggaa  ',
  '  ggg   gaa  ',
  '  a       a  '
 ]
}
function headpiece(c,name){
 const rows=accessories[name],unit=name==='crown'?1.72:1.48
 for(const [i,line] of rows.entries()){
  for(const [j,key] of [...line].entries()){
   if(key===' ')continue
   c.fillStyle=colors[key]
   c.fillRect((j-line.length/2)*unit,(i-rows.length)*unit,unit+.16,unit+.16)
  }
 }
}
function drawSpirit(c,blink,layers,tilt,hop=0){
 layers.body(c)
 c.save()
 c.globalAlpha=1
 const eyeH=5.5-4.4*blink
 c.fillStyle='#193c49'
 for(const x of [-2.3,5.5]){
  c.beginPath()
  c.roundRect(x-1.3-blink*.75,5.4-eyeH*.5-hop,2.6+blink*1.5,eyeH,1.2)
  c.fill()
 }
 c.fillStyle='#ffb8a4'
 for(const x of [-10.5,9.2])c.fillRect(x,8,4,1.9)
 if(hop>0){
  c.fillStyle='#81dbe4'
  for(const side of [-1,1]){
   const dx=side*(17+6*hop)
   c.fillRect(dx-3,9-12*hop,6,6)
   c.fillRect(dx-1.5,7-12*hop,3,9)
  }
 }
 c.translate(8,-13)
 c.rotate(.22+tilt)
 layers.outfit(c)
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
 const layers={body:paperCut(canvas,bodyLayer)}
 const ornaments=new Map()
 function draw(t,name='crown'){
  if(!ornaments.has(name))ornaments.set(name,paperCut(canvas,ctx=>headpiece(ctx,name)))
  layers.outfit=ornaments.get(name)
  const breath=(1-Math.cos(t*2*PI/3.9))*.5
  c.clearRect(0,0,204,204)
  c.save()
  c.translate(100,124-6*breath)
  c.scale(3.44,3.44+.085*breath)
  drawSpirit(c,logoBlink(t),layers,.043*Math.sin(t*2.35))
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
// Draw the greeting in the same grid as the year. No downloaded typeface
// is necessary, including on devices without a Simplified Chinese font.
const greetings={
 '新':[
  '    ##          ##',
  '     ##    #######',
  ' ########  ####   ',
  ' ########  ##     ',
  '  ##  ##   ##     ',
  '  ##  ##   ##     ',
  '########## #######',
  '########## #######',
  '    ##     ##  ## ',
  ' ########  ##  ## ',
  ' ########  ##  ## ',
  '    ##     ##  ## ',
  ' ## ## ##  ##  ## ',
  ' ## ##  ## ##  ## ',
  '##  ##    ##   ## ',
  '    ##    ##   ## ',
  '  ####   ##    ## ',
  '  ###   ##     ## '
 ],
 '年':[
  '    ##            ',
  '   ##             ',
  '   ############## ',
  '  ############### ',
  '  ##      ##      ',
  ' ##       ##      ',
  '##        ##      ',
  '   #############  ',
  '   #############  ',
  '   ##     ##      ',
  '   ##     ##      ',
  '   ##     ##      ',
  '##################',
  '##################',
  '          ##      ',
  '          ##      ',
  '          ##      ',
  '          ##      '
 ],
 '快':[
  '   ##      ##     ',
  '   ##      ##     ',
  '   ##      ##     ',
  '   ##  #########  ',
  ' # ##  #########  ',
  ' # ###     ## ##  ',
  '## ## #    ## ##  ',
  '## ##      ## ##  ',
  '## ##      ## ##  ',
  '   ## ############',
  '   ## ############',
  '   ##     ####    ',
  '   ##    ##  ##   ',
  '   ##    ##  ##   ',
  '   ##   ##    ##  ',
  '   ##  ##      ## ',
  '   ## ##        ##',
  '   ## #          #'
 ],
 '乐':[
  '              ##  ',
  '       ########## ',
  '   ########       ',
  '   ##             ',
  '  ##     ##       ',
  '  ##     ##       ',
  '  ##     ##       ',
  ' ################ ',
  ' ################ ',
  '         ##       ',
  '    ##   ##  ##   ',
  '    ##   ##   ##  ',
  '   ##    ##   ##  ',
  '   ##    ##    ## ',
  '  ##     ##     ##',
  ' ##      ##      #',
  '      #####       ',
  '      ####        '
 ],
 H:'#   #/#   #/#   #/#####/#   #/#   #/#   #'.split('/'),
 A:' ### /#   #/#   #/#####/#   #/#   #/#   #'.split('/'),
 P:'#### /#   #/#   #/#### /#    /#    /#    '.split('/'),
 Y:'#   #/#   #/ # # /  #  /  #  /  #  /  #  '.split('/'),
 2:' ### /#   #/    #/   # /  #  / #   /#####'.split('/'),
 0:' ### /#   #/#   #/#   #/#   #/#   #/ ### '.split('/'),
 7:'#####/    #/   # /  #  /  #  /  #  /  #  '.split('/'),
 '!':'#/#/#/#/#/ /#'.split('/')
}
function greeting(ctx,word,x,y,alpha){
 const latin=word.length>2,cell=latin?3:2,space=latin?3:5
 const rows=[...word].map(ch=>greetings[ch])
 const width=rows.reduce((sum,g)=>sum+g[0].length*cell+space,-space)
 let start=x-width/2
 const top=y-rows[0].length*cell/2
 ctx.save()
 ctx.globalAlpha=alpha
 const ink=ctx.createLinearGradient(0,top,0,top+rows[0].length*cell)
 ink.addColorStop(0,'#55cada')
 ink.addColorStop(1,'#249ebe')
 ctx.fillStyle=ink
 for(const glyph of rows){
  glyph.forEach((row,i)=>{
   for(const run of row.matchAll(/#+/g))ctx.fillRect(start+run.index*cell,top+i*cell,run[0].length*cell,cell+.16)
  })
  start+=glyph[0].length*cell+space
 }
 ctx.restore()
}
// The year uses hand-set pixel glyphs. Keep a hard edge at every display size.
const digits={
 2:['0111110','1111111','1100011','0000011','0000111','0011110','0111000','1100000','1111111','1111111'],
 0:['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
 7:['1111111','1111111','0000011','0000111','0000110','0001100','0001100','0011000','0011000','0011000']
}
const ice=['#9aebef','#78dce7','#58cbdc','#48bfd8','#38aec9','#f0fcff']
const honey=['#ffe49c','#ffda75','#ffbe4c','#ffa448','#ee8730','#fff7cf']
function digit(c,symbol,x,y,warmth,opacity){
 if(opacity<=0)return
 const glyph=digits[symbol],unit=4
 c.save()
 c.translate(Math.round(x)-14,Math.round(y)-20)
 c.globalAlpha=opacity
 for(const [r,line] of glyph.entries()){
  const edge=warmth*11-r
  const tones=edge>=1?honey:ice
  for(let k=0;k<line.length;k++){
   if(line[k]==='0')continue
   const left=k*unit,top=r*unit
   const under=glyph[r+1]?.[k]!=='1'
   c.fillStyle=edge>0&&edge<1?'#fff2bd':tones[Math.floor(r*.36)]
   c.fillRect(left,top,unit+.18,unit+.15)
   if(under){
    c.fillStyle=tones[4]
    c.fillRect(left,top+unit-1,unit+.14,2)
   }
   if(r===0){
    c.fillStyle=tones[5]
    c.fillRect(left,top,unit,1)
   }
  }
 }
 c.restore()
}
const gold='#ffaf37',cyan='#4bc5dc',peach='#ff947a'
function spark(c,x,y,r,tint,alpha=1){
 if(alpha<=0)return
 c.fillStyle=tint;c.globalAlpha=alpha
 const px=Math.max(.75,r/4)
 c.fillRect(x-px/2,y-r,px,2*r)
 c.fillRect(x-r,y-px/2,2*r,px)
 if(r>3)c.fillRect(x-px*1.38,y-px*1.38,px*2.76,px*2.76)
}
function firework(c,x,y,radius,t,tint,phase,strength=1){
 // Rays coast to a stop and curve downwards. No particle state or timers.
 if(t<0||t>=1||strength<=0)return
 const distance=1-(1-t)**3
 const alpha=strength*smooth(t/.082)*(1-smooth((t-.52)/.48))
 const rays=16
 c.save();c.translate(x,y)
 for(let i=0;i<rays;i++){
  const a=PI*2*i/rays+phase
  const dx=Math.cos(a),dy=Math.sin(a)
  const length=radius*(i%2 ? .67 : 1)*(.92+.08*Math.sin(5*i+phase))
  const color=i%5===2?(tint===cyan?gold:peach):tint
  for(let n=0;n<5;n++){
   const d=length*Math.max(0,distance-n*.112)
   const drop=radius*.33*t*t*(1-n*.085)
   const rx=Math.round(dx*d),ry=Math.round(dy*d+drop)
   if(!n&&i%4===1){
    spark(c,rx,ry,3.7,color,alpha)
   }else{
    const dot=n===0?3:n===1?2:1.45
    c.globalAlpha=alpha*(1-n*.182)
    c.fillStyle=color
    c.fillRect(rx-dot/2,ry-dot/2,dot,dot)
   }
  }
 }
 spark(c,0,0,7-4*t,tint,alpha)
 c.restore()
}
const celebrateFor=2.85
function newYearScene(canvas,w,h,density=1,en=false,airAbove=Infinity){
 const ctx=canvas?.getContext('2d')
 if(!ctx||!w||!h)return
 const ratio=Math.max(1,Math.min(3,density))
 const unit=Math.min(1.12,h/81,w/424)
 const headroom=Math.ceil(Math.min(72*unit,Math.max(0,airAbove-3)))
 const extra=Math.ceil(7*unit)
 const height=h+headroom+extra
 const center=h*.54
 const half=w/(2*unit)
 const spread=Math.min(315,Math.max(156,half*.445))
 // A short phone has less room between the navigation and the numbers.
 const high=(headroom+center)/unit-4,low=(h+extra-center)/unit-4
 const rise=Math.min(38,high*.34)
 const jumpHeight=Math.min(24,high-31)
 const radius=Math.min(68,half-spread-4,high-rise-2,(low+rise)/1.28,spread-124)
 const size=Math.min(50,(half-spread)*.74,(spread-112)*.8,high-18,(low+11)/1.28)
 const layers={body:paperCut(canvas,bodyLayer),outfit:paperCut(canvas,c=>headpiece(c,'crown'))}
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(height*ratio)
 if(canvas.style){canvas.style.top=-headroom+'px';canvas.style.height=height+'px'}
 const glints=[
  [-1.64,-20,3,cyan],[-1.39,15,2,gold],[-1.21,-44,4,cyan],[-.79,2,4,gold],
  [-.62,-30,2,cyan],[-.40,16,3,cyan],[.43,-24,4,gold],[.64,18,2,peach],
  [.81,-38,3,cyan],[1.21,5,4,cyan],[1.43,-31,2,peach],[1.66,17,3,gold]
 ]
 return (t,age=Infinity,wink=0,hover=0,still=false)=>{
  const {sin,cos}=Math
  const party=age>=0&&age<celebrateFor
  const reveal=party?smooth((age-.18)/.23)*(1-smooth((age-2.13)/.29)):0
  const jump=party&&!still&&age<.725?sin(PI*clamp((age-.105)/.62)):0
  const dip=party?sin(PI*clamp(age/.14))+.68*sin(PI*clamp((age-.7)/.16)):0
  const end=party?sin(PI*clamp((age-2.24)/.41)):0
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.clearRect(0,0,w,height)
  ctx.translate(w/2,headroom+center)
  ctx.scale(unit,unit)

  // Keep the fireworks in the upper margin, away from the headline.
  for(const [i,[u,v,r,color]] of glints.entries()){
   const x=u*spread
   if(Math.abs(x)>half-7||Math.abs(x)<116+reveal*12||v-5 < -high)continue
   const twinkle=.5+.5*sin(i*4.3+t*1.84)
   spark(ctx,x,v+1.9*sin(t*1.27+i),r+twinkle,color,.2+.55*twinkle)
  }
  const space=Math.max(154,(spread+114)*.5)
  for(const side of [-1,1]){
   const s=side===-1
   const at=s?-16:-11,ink=s?cyan:gold
   const x=side*spread
   if(!party||still||age<.15||age>2.27){
    const beat=(t+(s?1.58:.54))%5.7
    const ambient=still ? .32 : beat/2.8
    const a=still||!party ? 1 : 1-smooth(age/.15)+smooth((age-2.27)/.58)
    firework(ctx,x,at,size,ambient,ink,s ? .13 : .28,a)
    spark(ctx,x,at,3.8+hover*2,ink,a*(.38+.15*cos(t*2+side)))
   }
   if(party&&!still){
    const launch=(age-.13)/.41
    if(launch>0&&launch<1){
     for(let j=0;j<7;j++){
      const q=clamp(launch-j*.053)
      if(q===0)continue
      const px=side*(16+(spread-16)*q)
      const py=-16-(rise-16)*q-Math.min(29,(high-rise)*.72)*sin(PI*q)
      spark(ctx,px,py,j?1.6:4.7,ink,1-j*.136)
     }
    }
    firework(ctx,x,-rise,radius,(age-.5)/1.48,ink,.1*side)
    firework(ctx,side*Math.min(half-37,spread*1.43),-6,33,(age-(s?1.07:1.27))/1.31,s?gold:cyan,.28)
    firework(ctx,side*space,-Math.min(39,high-28),26,(age-(s?1.63:1.46))/1.19,s?peach:gold,.02)
   }
  }

  // Switch the two pairs of numbers into a greeting without shifting the page.
  for(const [i,x] of [-91,-54,54,91].entries()){
   const phase=t*1.8+i*.76
   const y=2+1.3*sin(phase)-hover*(i===1||i===2?3:1)-end*(i===1||i===2?6:3)
   const factor=1-smooth(reveal*1.75)
   const label='2027'[i]
   digit(ctx,label,x,y+8*(1-factor),Math.max(hover,end),factor)
  }
  if(reveal>.3){
   const frame=smooth((reveal-.3)/.7)
   const words=en?['HAPPY','2027!']:['新年','快乐']
   for(const [i,word] of words.entries())greeting(ctx,word,(i?1:-1)*(en?81:77),3-(1-frame)*7,frame)
  }
  const air=.5+.5*sin(2.1*t)
  const lift=still?0:hover*3+air*3+jumpHeight*jump+5*end-3*dip
  ctx.fillStyle='#8cdbe0';ctx.globalAlpha=.24-.14*jump
  ctx.fillRect(-15+4*jump,29,30-8*jump,2)
  ctx.globalAlpha=1
  ctx.save()
  ctx.translate(0,6-lift)
  ctx.rotate(.025*sin(t*2.05)-.09*hover+.14*jump)
  ctx.scale(1.27+.14*dip-.066*jump,1.27-.15*dip+.07*jump)
  drawSpirit(ctx,Math.max(logoBlink(t),wink,dip*.9),layers,.055*sin(t*2.28)-.18*jump,jump)
  ctx.restore()
  for(const side of [-1,1]){
   const x=side*(126+hover*3+reveal*11)
   spark(ctx,x,side*12-3,5+.9*sin(2*t+side)+hover*1.4,side===1?cyan:gold,.92)
   spark(ctx,x+side*9,side*12-14,2,side===1?gold:cyan,.72)
  }
 }
}
if(typeof document==='undefined'){
 if(typeof module!=='undefined')module.exports={lightField,newYearScene,paintHolidayLogo,logoBlink,sprite,costumes}
 return
}
const en=document.documentElement.lang==='en'
const hero=document.querySelector('.hero')
const canvas=hero?.querySelector('.daylight')
const lane=hero?.querySelector('.year-scene')
const festive=lane?.querySelector('canvas')
const mascot=lane?.querySelector('.send-light')
const message=lane?.querySelector('[role=status]')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const fine=matchMedia('(hover: hover) and (pointer: fine)')
const copyright=document.querySelector('.footer-bottom > span')
const updateYear=()=>{
 if(copyright)copyright.textContent='© '+new Date().getFullYear()+' LightX2V'
}
updateYear()
let light,scene,layout='',visible=false,elapsed=0,last=0,id=0
let started=-Infinity,blink=-Infinity,fade=0,pointed=false,focused=false,quietTimer
const canMove=()=>!document.hidden&&!reduced.matches&&!document.querySelector('dialog[open]')
const logo=setupLogo(document.querySelector('.site-header .brand-home,header .brand'))
const running=()=>((scene&&visible)||logo?.enabled)&&canMove()
function finish(){
 clearTimeout(quietTimer)
 started=-Infinity
 mascot?.removeAttribute('aria-busy')
 if(message)message.textContent=''
}
function paint(){
 const time=elapsed/1000
 const age=(elapsed-started)/1000
 const wink=Math.max(0,1-Math.abs(elapsed-blink-105)/100)
 if(age>=celebrateFor&&Number.isFinite(started))finish()
 const still=reduced.matches
 scene?.(still?0:time,still&&Number.isFinite(started)?1.3:age,still?0:wink,still?0:fade,still)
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
  if(scene&&visible){
   elapsed+=dt
   const target=(pointed||focused)&&!Number.isFinite(started)?1:0
   fade+= (target-fade)*(1-Math.exp(-dt/75))
   if(Math.abs(target-fade)<.005)fade=target
   light?.(elapsed/1000)
   paint()
  }
  if(logo?.enabled)logo.step(dt)
 }
 id=requestAnimationFrame(tick)
}
function refresh(){
 if(reduced.matches){logo?.rest();light?.(0)}
 finish()
 fade=0
 paint()
 sync()
}
function size(){
 const box=hero.getBoundingClientRect(),rect=lane.getBoundingClientRect()
 const width=Math.round(box.width),height=Math.round(box.height)
 const density=window.devicePixelRatio||1
 const airAbove=Math.round(rect.top-box.top)
 const shape=[width,height,rect.width,rect.height,density,airAbove].join('/')
 if(!width||!height||layout===shape)return
 layout=shape
 light=lightField(canvas,width,height)
 scene=newYearScene(festive,rect.width,rect.height,density,en,airAbove)
 canvas.hidden=!light
 mascot.hidden=!scene
 lane.classList.toggle('ready',!!scene)
 light?.(elapsed/1000)
 paint()
 sync()
}
reduced.addEventListener('change',refresh)
document.addEventListener('visibilitychange',()=>{updateYear();sync()})
window.addEventListener('pageshow',()=>{updateYear();sync()})
window.addEventListener('pagehide',()=>{cancelAnimationFrame(id);id=last=0})
document.querySelectorAll('dialog').forEach(dialog=>{
 dialog.addEventListener('close',sync)
 dialog.addEventListener('toggle',sync)
})
if(!canvas||!festive||!mascot)return
mascot.addEventListener('pointerenter',e=>{
 if(e.pointerType==='touch'||!fine.matches)return
 pointed=true
 if(elapsed-blink>650)blink=elapsed
})
mascot.addEventListener('pointerleave',()=>{pointed=false})
mascot.addEventListener('pointercancel',()=>{pointed=false})
mascot.addEventListener('focus',()=>{focused=mascot.matches(':focus-visible')})
mascot.addEventListener('blur',()=>{focused=false})
mascot.addEventListener('click',()=>{
 if(!scene||Number.isFinite(started))return
 started=elapsed
 mascot.setAttribute('aria-busy','true')
 if(message)message.textContent=en?'Happy New Year!':'2027，新年快乐！'
 if(reduced.matches){
  paint()
  quietTimer=setTimeout(()=>{finish();paint()},celebrateFor*1000)
 }else sync()
})
const observer=new ResizeObserver(size)
observer.observe(hero);observer.observe(lane)
window.addEventListener('resize',size,{passive:true})
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting
 if(!visible){pointed=false;fade=0;finish();paint()}
 sync()
}).observe(hero)
size()
})()
