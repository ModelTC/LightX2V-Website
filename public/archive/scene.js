/* One polar segment per archived commit. Render year textures once, then
   composite them on the camera path. Hit testing uses the inverse transform. */
(() => {
'use strict'
const circle=Math.PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
const mix=(a,b,k)=>a+(b-a)*k
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)}
const random=n=>{const x=Math.sin(n*133.719+11.235)*32889.1567;return x-Math.floor(x)}
const colors=[
 ['#586572','#62c3c5','#394351','#2ea8ad','#40b8b7'],
 ['#3773bc','#7399d0','#214d9b','#5f82c1','#86a8e3'],
 ['#8161aa','#9980bc','#64428f','#aa88ca','#b692d6'],
 ['#cb8150','#dd9e6a','#a95422','#e8ae76','#efa463']
]
const colorNames=['#34363b','#375fa0','#764d9e','#a3501d']
const group=repo=>/lightx2v/i.test(repo)?0:repo==='LightLLM'?1:repo==='LightCompress'?2:3
function arc(ctx,rad,start,end,width,color,alpha){
  ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.strokeStyle=color
  ctx.beginPath();ctx.arc(0,0,rad,start,end);ctx.stroke()
}
function texture(rows,list,index,size,marks,points){
  const bitmap=document.createElement('canvas')
  bitmap.width=bitmap.height=size
  const c=bitmap.getContext('2d'),r=size*.478
  c.translate(size/2,size/2)
  const tracks=[]
  const count=Math.max(1,Math.ceil(list.length/184))
  const width=Math.min(.244,.069+count*.0165)/count
  const per=Math.ceil(list.length/count)
  // The calendar order is fixed within each track.
  for(let t=0;t<count;t++){
    const ids=list.slice(t*per,(t+1)*per)
    const R=(1-width*(t+.5))*r
    const step=circle/ids.length,fill=Math.min(.136,step*.866)
    const offset=(index*2.901+t*.093+Math.sin(t)*.22)%circle
    const thick=width*r*.82
    arc(c,R,0,circle,Math.max(.7,thick*.4),'#4e7799',.085)
    const track={r:R/r,width,ids,step,offset,fill}
    tracks.push(track)
    for(let q=0;q<ids.length;q++){
      const id=ids[q],row=rows[id],mark=!!marks[row[0]]
      const p=group(row[4]),r0=random(id+110),r1=random(id+320)
      const a=offset+q*step
      const light=.45+.55*Math.pow(.5+.5*Math.sin(a*3+.85),2)
      const intensity=clamp(.63*light+.26*r1+Math.log1p(row[5])*.05,.44,1)
      const tone=colors[p][mark?2:Math.floor(r0*colors[p].length)]
      const end=a+fill*(.85+.15*r1)
      arc(c,R,a,end,thick,tone,mark?1:intensity)
      if(thick>3)arc(c,R+thick*.39,a,end,Math.max(.6,thick*.125),'#e1fcff',.15*intensity)
      if(mark){
        arc(c,R,a,end,Math.max(thick+4,8),tone,.28)
        arc(c,R,a,end,Math.max(thick*.25,1.6),'#e7ffff',.95)
      }
      points[id]={track,angle:a,angle2:end,year:index}
    }
  }
  const edge=1-count*width
  for(const radius of [1.011,edge-.014])arc(c,r*radius,0,circle,.82,'#5da8ba',.55)
  for(let i=0;i<144;i++){
    const angle=circle*i/144
    const extra=i%12===0?.021:i%6===0?.012:.005
    const radius=1.014
    c.strokeStyle='#67a3b7';c.lineWidth=i%12===0?1.7:1;c.globalAlpha=i%12===0?.74:.36
    c.beginPath();c.moveTo(Math.cos(angle)*radius*r,Math.sin(angle)*radius*r)
    c.lineTo(Math.cos(angle)*(radius+extra)*r,Math.sin(angle)*(radius+extra)*r);c.stroke()
  }
  c.globalAlpha=1
  return {bitmap,tracks,edge}
}
class CommitSky {
 constructor(canvas,sky,rows,lists,marks){
  this.canvas=canvas;this.sky=sky;this.lists=lists
  this.ctx=canvas.getContext('2d');this.background=sky.getContext('2d')
  this.cells=[];this.points=[]
  this.layers=[];this.segments=[]
  this.rows=rows;this.marks=marks
  this.x=0;this.y=0;this.roll=0;this.shift=0;this.dust=[]
  for(let i=0;i<640;i++)this.dust.push({x:random(2160+i),a:random(i+200)*circle,r:random(i*3+101),v:random(i+433)})
 }
 resize(){
  const box=this.canvas.getBoundingClientRect()
  if(!box.width||!box.height)return
  const compact=matchMedia('(max-width:800px),(max-width:1030px) and (orientation:portrait)').matches
  const dpr=Math.min(window.devicePixelRatio||1,compact?2:1.6,2350/box.width)
  if(this.w===box.width&&this.h===box.height&&this.dpr===dpr&&this.compact===compact)return
  this.compact=compact
  const w=this.w=box.width,h=this.h=box.height
  this.dpr=dpr
  this.canvas.width=this.sky.width=Math.round(w*dpr)
  this.canvas.height=this.sky.height=Math.round(h*dpr)
  const top=document.querySelector('header').offsetHeight
  const foot=document.querySelector('footer').offsetHeight
  const head=document.querySelector('.events').getBoundingClientRect().bottom-box.top
  const end=h-foot-(compact?34:24)
  this.cx=w*(compact?.5:.654)
  this.cy=compact?(head+end)/2:(top+end)/2
  this.radius=compact?Math.max(94,Math.min(w*.455,(end-head)*.443)):Math.max(137,Math.min(w*.268,(end-top)*.47))
  for(const c of [this.ctx,this.background])c.setTransform(dpr,0,0,dpr,0,0)
  const size=compact?660:Math.max(880,Math.min(1440,Math.round(this.radius*2.74)))
  if(!this.layers.length || Math.abs(size-this.size)>240){
    this.size=size
    this.layers=this.lists.map((list,i)=>texture(this.rows,list,i,size,this.marks,this.points))
  }
  this.makeStars()
 }
 makeStars(){
  const c=this.background,w=this.w,h=this.h
  c.clearRect(0,0,w,h)
  const dustCount=Math.round(Math.min(2400,w*h/620))
  for(let i=0;i<dustCount;i++){
    let x=random(i*4)*w,y=random(i*4+1)*h
    const g=random(i*4+2),s=random(i*4+3),halo=g>.982
    let r=halo?1.1+s*.9:g>.89?.55+s*.55:.35+s*.39
    if(this.compact)r*=.8
    if(halo){
      const glow=c.createRadialGradient(x,y,0,x,y,r*7)
      glow.addColorStop(0,'#7ab6cf58');glow.addColorStop(.21,'#6cbbcf20');glow.addColorStop(1,'#3f90bb00')
      c.fillStyle=glow;c.globalAlpha=.9;c.fillRect(x-r*7,y-r*7,r*14,r*14)
      if(s>.68){
        c.fillStyle='#6ab1c3';c.globalAlpha=.45
        c.fillRect(x-r*3.4,y-.4,r*6.8,.8);c.fillRect(x-.4,y-r*3.4,.8,r*6.8)
      }
    }
    c.globalAlpha=g*.32+.04
    c.fillStyle=s>.5?'#80b4c9':'#74b4ce'
    c.beginPath();c.arc(x,y,r,0,circle);c.fill()
  }
  c.globalAlpha=1
 }
 render(pos,intro,hover,selected,panel=false){
  if(!this.w)return
  const c=this.ctx,w=this.w,h=this.h,count=this.layers.length
  const finish=smooth(pos-count),focus=clamp(pos,0,count)
  const off=panel&&!this.compact?Math.min(.175*w,225):0
  const centerX=mix(this.cx,w*.5,finish)-off
  const centerY=mix(this.cy,h*.48,finish)
  const base=this.radius*(1+finish*.63)*(1+1.47*intro)*(panel&&!this.compact?.88:1)
  const spin=pos*.234+this.roll-intro*1.12
  const viewY=this.compact?.965:.955
  c.clearRect(0,0,w,h)
  const halo=c.createRadialGradient(centerX,centerY,4,centerX,centerY,base*1.46)
  halo.addColorStop(0,'#ffffff58');halo.addColorStop(.38,'#e4fcff57');halo.addColorStop(.67,'#9ddde434');halo.addColorStop(.85,'#d7defd27');halo.addColorStop(1,'#faffff00')
  c.fillStyle=halo;c.globalAlpha=1;c.fillRect(0,0,w,h)
  this.segments=[]
  const drawLayer=(year,d,alpha)=>{
    if(d< -1.1||d>7.99||alpha<.015)return
    const layer=this.layers[year]
    const radius=base*Math.pow(.72,d)
    const s=radius/.478
    const ang=spin+year*.038+d*.114
    const shear=this.compact?.01:-.058
    const dx=Math.sin(focus*.97+d*.64)*.038*base
    const dy=Math.cos(focus*.64+d*.86)*.03*base
    const x=centerX+dx+(this.x||0)*d*1.38, y=centerY+dy+(this.y||0)*d*1.1
    const fade=alpha*(1-smooth(-d*.96))*(1-.12*clamp(d,0,7))*(1-.87*finish)
    if(fade<.025)return
    const xf={x,y,radius,ang,sy:viewY,shear,year,fade,layer}
    this.segments.push(xf)
    c.save()
    c.translate(x,y);c.transform(1,shear,0,viewY,0,0);c.rotate(ang)
    c.globalAlpha=clamp(fade)
    c.drawImage(layer.bitmap,-s*.5,-s*.5,s,s)
    if(hover!==null && this.points[hover]?.year===year)this.mark(hover,xf,false)
    if(selected!==null && this.points[selected]?.year===year)this.mark(selected,xf,true)
    c.restore()
  }
  // First resolve the full archive into an ordered flight from 2019 onward.
  if(pos<1)for(let i=0;i<count;i++)drawLayer(i,(count-1-i)-smooth(pos)*1.07,1-smooth(pos*1.32))
  if(pos>0)for(let j=count*2-1;j>=0;j--){
    const d=j+1-focus
    drawLayer(j%count,d,smooth(pos*1.55)*(j>=count?.7:1))
  }
  // Light traces cross the sightline as the camera passes a year.
  const energy=Math.abs(Math.sin(pos*Math.PI))*.38+intro
  c.save();c.translate(centerX,centerY)
  for(const p of this.dust){
    const dist=((p.x+.119*focus-intro*.19+1)%1)
    const r=(.07+dist*1.24)*base
    const angle=p.a+spin*.16
    const dx=Math.cos(angle),dy=Math.sin(angle)*viewY
    const length=Math.max(.8,energy*23*p.r*dist)
    c.globalAlpha=(.1+p.r*.62)*Math.sin(Math.PI*dist)*(1-.9*finish)
    c.strokeStyle=p.v>.53?'#77b8c1':'#8ca7dd'
    c.lineWidth=.65+dist*p.v*1.23
    c.beginPath();c.moveTo(dx*r,dy*r);c.lineTo(dx*(r+length),dy*(r+length));c.stroke()
  }
  c.restore()
  c.globalAlpha=1
 }
 mark(id,xf,selected){
  const c=this.ctx,p=this.points[id],rad=xf.radius*p.track.r
  const thickness=Math.max(3,p.track.width*xf.radius)
  const angle=(p.angle+p.angle2)/2, x=Math.cos(angle)*rad,y=Math.sin(angle)*rad
  c.save();c.shadowBlur=17;c.shadowColor='#5fbece'
  arc(c,rad,p.angle-.006,p.angle2+.006,thickness+4,'#222328',1)
  c.globalAlpha=1;c.beginPath();c.arc(x,y,selected?11:8,0,circle)
  c.lineWidth=1.35;c.strokeStyle='#222328';c.stroke()
  c.restore()
 }
 hit(clientX,clientY,soft=false){
  const rect=this.canvas.getBoundingClientRect()
  let winner=null,score=soft?13:4
  for(const xf of this.segments){
    if(xf.fade<.17||xf.radius<30)continue
    const x=clientX-rect.left-xf.x,y=(clientY-rect.top-xf.y-x*xf.shear)/xf.sy
    const r=Math.hypot(x,y)
    if(r>xf.radius+score||r<xf.radius*xf.layer.edge-score)continue
    const a=Math.atan2(y,x)-xf.ang
    for(const lane of xf.layer.tracks){
      const radial=Math.abs(lane.r*xf.radius-r)
      if(radial>score+lane.width*xf.radius*.5)continue
      const angle=((a-lane.offset)%circle+circle)%circle
      const n=Math.round((angle-lane.fill/2)/lane.step)
      const tangent=Math.max(0,Math.abs(angle-lane.fill/2-lane.step*n)-lane.fill/2)*r
      const distance=Math.hypot(Math.max(0,radial-lane.width*xf.radius*.42),tangent)+radial*.05
      if(distance<score){score=distance;winner=lane.ids[(n+lane.ids.length)%lane.ids.length]}
    }
  }
  return winner
 }
}
window.CommitSky={CommitSky,group,colorNames}
})()
