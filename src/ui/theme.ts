import {applyBrandPalette} from './brand-palette';
/** Shared midnight surfaces and the approved Shengge brand colors. */
export function applyAppearance(root:HTMLElement,documentTheme=false){
 applyBrandPalette(root);
 root.dataset.theme='dark';
 if(documentTheme){
  document.documentElement.dataset.theme='dark';
  document.documentElement.style.colorScheme='dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content','#0d121d');
 }
}
