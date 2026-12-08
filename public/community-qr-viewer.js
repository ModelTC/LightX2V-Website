// Reuse the already loaded QR image so enlarging it requires no new request.
(()=>{
 const dialog=document.createElement('dialog');
 dialog.style.cssText='border:0;border-radius:20px;padding:20px;max-width:92vw;background:#fff';
 const close=document.createElement('button');close.type='button';close.textContent=document.documentElement.lang.startsWith('en')?'Close ×':'关闭 ×';close.style.cssText='display:block;margin:0 0 12px auto;min-height:44px;padding:8px 16px';
 const frame=document.createElement('div');frame.className='community-qr';frame.style.cssText='width:min(70vw,420px);margin:0 auto';
 dialog.append(close,frame);document.body.append(dialog);close.onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 document.querySelectorAll('a.community-qr').forEach(link=>link.addEventListener('click',e=>{
  const source=link.querySelector('img');if(!source?.complete||!source.naturalWidth)return;
  e.preventDefault();frame.className=link.className;const image=source.cloneNode();image.loading='eager';frame.replaceChildren(image);dialog.showModal();
 }));
})();
