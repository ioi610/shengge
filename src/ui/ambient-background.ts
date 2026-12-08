/** Decorative media stays in its own shadow tree, outside source-video discovery. */
export function mountAmbientBackground(parent:HTMLElement|ShadowRoot){
 const host=document.createElement('div');host.dataset.sgAmbient='';host.setAttribute('aria-hidden','true');
 const root=host.attachShadow({mode:'open'});
 const style=document.createElement('style');style.textContent=`
 :host{position:fixed;inset:0;display:block;pointer-events:none;z-index:0;background:#0b0f18;overflow:hidden}
 video{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
 `;
 const video=document.createElement('video');video.dataset.sgAmbient='';video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;video.preload='metadata';video.tabIndex=-1;
 video.poster=chrome.runtime.getURL('ambient/ambient.png');
 video.src=chrome.runtime.getURL('ambient/ambient.mp4');
 root.append(style,video);parent.prepend(host);
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let suspended=false,disposed=false;
 const sync=()=>{
  if(disposed)return;
  if(suspended||document.hidden||motion.matches){video.pause();}
  else void video.play().then(()=>{if(disposed||suspended||document.hidden||motion.matches)video.pause();}).catch(()=>{});
 };
 document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);
 window.addEventListener('pageshow',sync);const pause=()=>video.pause();window.addEventListener('pagehide',pause);
 sync();
 return {host,setSuspended(value:boolean){suspended=value;host.style.display=value?'none':'';sync();},dispose(){disposed=true;video.pause();video.removeAttribute('src');video.load();host.remove();document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',sync);window.removeEventListener('pageshow',sync);window.removeEventListener('pagehide',pause);}};
}
