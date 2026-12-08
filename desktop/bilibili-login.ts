/** Dismiss Bilibili's optional login prompt in the desktop player. Keep the
 * site's own close handler, and leave intentionally opened login dialogs alone. */
export function dismissBilibiliLoginPrompts(doc:Document=document,win:Window=window){
 if(!/^(?:www\.|m\.)?bilibili\.com$/.test(win.location.hostname))return ()=>{};
 let disposed=false,frame=0,retry:ReturnType<typeof setTimeout>|undefined,intentUntil=0;
 const manual=new WeakSet<Element>(),attempts=new WeakMap<Element,{count:number;at:number}>();
 const visible=(element:HTMLElement)=>!element.hidden&&element.getClientRects().length>0&&win.getComputedStyle(element).display!=='none'&&win.getComputedStyle(element).visibility!=='hidden';
 const check=()=>{
  frame=0;if(disposed)return;
  const native=doc.querySelector('#shengge-desktop')?.hasAttribute('data-native');
  for(const mask of doc.querySelectorAll<HTMLElement>('.bili-mini-mask')){
   if(!visible(mask)){manual.delete(mask);attempts.delete(mask);continue;}
   if(native||Date.now()<intentUntil){manual.add(mask);continue;}
   if(manual.has(mask))continue;
   const close=mask.querySelector<HTMLElement>('.bili-mini-close-icon');
   const prior=attempts.get(mask),count=prior?.count??0;
   if(!close||!visible(close)||count>=3||prior&&Date.now()-prior.at<250)continue;
   attempts.set(mask,{count:count+1,at:Date.now()});close.click();
   // Some site renders install their close callback after inserting the mask.
   clearTimeout(retry);retry=setTimeout(schedule,300);
  }
 };
 const schedule=()=>{if(!disposed&&!frame)frame=win.requestAnimationFrame(check);};
 const click=(event:MouseEvent)=>{
  if(!event.isTrusted)return;
  const target=event.composedPath().find(node=>node instanceof Element) as Element|undefined;
  if(!target||target.closest('.bili-mini-mask'))return;
  const control=target.closest('button,a,[role="button"],.header-login-entry')??target;
  const label=(control.getAttribute('aria-label')??control.textContent??'').trim();
  if(label.length<=40&&/登录|登入|log\s*in|sign\s*in/i.test(label))intentUntil=Date.now()+10000;
 };
 const observer=new MutationObserver(schedule);
 observer.observe(doc,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden','data-native']});
 doc.addEventListener('click',click,true);schedule();
 const dispose=()=>{disposed=true;observer.disconnect();win.cancelAnimationFrame(frame);clearTimeout(retry);doc.removeEventListener('click',click,true);win.removeEventListener('pagehide',dispose);};
 win.addEventListener('pagehide',dispose,{once:true});return dispose;
}
