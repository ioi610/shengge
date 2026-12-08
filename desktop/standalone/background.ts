import '../../src/extension/background';
chrome.runtime.onConnect.addListener(port=>{
 const id=port.sender?.tab?.id;
 if(port.name!=='desktop-navigation'||id===undefined||port.sender?.id!==chrome.runtime.id||port.sender.frameId!==0)return;
 port.onMessage.addListener(route=>{
  if(route!=='home'&&route!=='records')return;
  void chrome.tabs.update(id,{url:chrome.runtime.getURL(route==='home'?'home.html':'index.html#records')}).catch(()=>{});
 });
});
