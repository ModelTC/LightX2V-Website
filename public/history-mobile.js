(()=>{
 const en=document.documentElement.lang.startsWith('en'),header=document.querySelector('header'),actions=document.querySelector('.actions');
 if(!header||!actions)return;
 actions.id='history-tools';
 const bar=document.createElement('div');bar.className='history-mobile-bar';
 function control(label,id,cls){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls',id);b.onclick=()=>{const open=!document.body.classList.contains(cls);document.body.classList.toggle(cls,open);b.setAttribute('aria-expanded',String(open))};bar.append(b);return b}
 const filters=control(en?'Filters':'筛选与设置','history-tools','history-tools-open');
 const summary=control(en?'Year overview':'年度概览','history-annual','history-summary-open');header.append(bar);
 const closeTools=()=>{document.body.classList.remove('history-tools-open');filters.setAttribute('aria-expanded','false')};
 const sync=()=>{const live=document.querySelector('.tunnel-live');if(live)live.id='history-annual';if(document.querySelector('#detail').textContent){closeTools();document.body.classList.remove('history-summary-open');summary.setAttribute('aria-expanded','false')}};
 new MutationObserver(sync).observe(document.querySelector('#detail'),{childList:true});
 new MutationObserver(()=>{const live=document.querySelector('.tunnel-live');if(live)live.id='history-annual'}).observe(document.body,{childList:true});sync();
 document.querySelector('#project-select').addEventListener('change',closeTools);
 document.querySelector('#play').addEventListener('click',closeTools);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeTools();document.body.classList.remove('history-summary-open');summary.setAttribute('aria-expanded','false')}});
})();
