import {compactButton} from '../ui/compact-controls';
import {applyBrandPalette} from '../ui/brand-palette';
const key='shengge-brand-accent-v2';
/** One brand palette on every player; YouTube keeps its optional accent control. */
export function practiceAppearance(root:HTMLElement,videoKey:string){
 applyBrandPalette(root);root.dataset.accent='mint';
 if(!videoKey.startsWith('youtube:'))return null;
 try{if(localStorage.getItem(key)==='coral')root.dataset.accent='coral';}catch{}
 const control=compactButton('palette','使用珊瑚配色',()=>{
  root.dataset.accent=root.dataset.accent==='coral'?'mint':'coral';
  try{localStorage.setItem(key,root.dataset.accent);}catch{}
  update();
 },{class:'button compact-icon dock-palette','data-focus-key':'youtube-accent'});
 const update=()=>{const coral=root.dataset.accent==='coral';const label=coral?'使用青绿配色':'使用珊瑚配色';control.setAttribute('aria-pressed',String(coral));control.setAttribute('aria-label',label);control.setAttribute('data-tooltip',label);};
 update();return control;
}
