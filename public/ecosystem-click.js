document.querySelectorAll('.eco-track button').forEach(button=>{button.addEventListener('click',()=>{const selected=button.getAttribute('aria-pressed')!=='true';const label=button.textContent.trim();document.querySelectorAll('.eco-track button').forEach(item=>{if(item.textContent.trim()===label)item.setAttribute('aria-pressed',String(selected))})})});

// Compact ribbons still move automatically on touch devices.
(()=>{
 const wall=document.querySelector('.eco-wall');if(!wall)return;
 const compact=matchMedia('(max-width:650px), (hover:none), (pointer:coarse), (prefers-reduced-motion:reduce)');
 let visible=false,last=0;
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting}).observe(wall);
 const rows=[...wall.querySelectorAll('.eco-window')].map((el,i)=>{
  const row={el,direction:i? -1:1,position:0,hold:0,touch:false,initialized:false};
  el.addEventListener('pointerdown',()=>{row.touch=true});
  const release=()=>{if(row.touch){row.touch=false;row.hold=performance.now()+2500}};
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  el.addEventListener('wheel',()=>{row.hold=performance.now()+2500},{passive:true});
  el.addEventListener('keydown',()=>{row.hold=performance.now()+2500});
  return row;
 });
 function tick(now){
  const dt=Math.min((now-last)/1000,.05);last=now;
  for(const row of rows){
   const max=row.el.scrollWidth-row.el.clientWidth;
   if(!compact.matches||!visible||document.hidden||wall.classList.contains('paused')||row.touch||now<row.hold||max<=0){row.position=row.el.scrollLeft;continue}
   if(!row.initialized){row.position=row.direction<0?max:row.el.scrollLeft;row.initialized=true}
   row.position=Math.max(0,Math.min(max,row.position+row.direction*22*dt));row.el.scrollLeft=row.position;
   if(row.position===0||row.position===max){row.direction*=-1;row.hold=now+800}
  }
  requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
})();
