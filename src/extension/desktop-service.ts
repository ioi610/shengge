/** The virtual endpoint exists only inside the standalone application's session.
 * A per-build token in a non-web-accessible extension resource authenticates it. */
let config:Promise<{token:string}>|undefined;
export async function desktopService(action:string,payload:Record<string,unknown>={}){
 const {token}=await (config??=fetch(chrome.runtime.getURL('desktop-service.json')).then(r=>r.json()));
 const response=await fetch('https://shengge.invalid/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Shengge-Service':token},body:JSON.stringify(payload)});
 const result=await response.json();if(!response.ok||!result.ok)throw Error(result.error??'声格本地服务暂不可用');return result.data;
}
export async function requestDesktopService(action:string,payload:Record<string,unknown>={}){
 const result=await chrome.runtime.sendMessage({type:'DESKTOP_SERVICE',action,payload});
 if(!result?.ok)throw Error(result?.error??'声格本地服务暂不可用');return result.data;
}
