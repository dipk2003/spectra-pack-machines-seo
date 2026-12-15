const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
function createAlarms({BrowserWindow,ipcMain,icon,onOpen,validate,setTimer=setTimeout,clearTimer=clearTimeout}){
  let popup=null,epoch=0;
  const queue=new Map(),snoozed=new Map(),automatic=new Map();
  const url=pathToFileURL(join(__dirname,'alarm.html')).href;
  function payload(){return {items:[...queue.values()].map(e=>({id:e.id,followUp:e.followUp,ring:e.ring||0}))};}
  ipcMain.handle('alarm:ready',event=>popup&&!popup.isDestroyed()&&event.sender===popup.webContents&&event.senderFrame===popup.webContents.mainFrame&&event.senderFrame.url===url?payload():null);
  function state(){if(popup&&!popup.isDestroyed())popup.webContents.send('alarm:state',payload());}
  function render(){
    if(!queue.size){if(popup&&!popup.isDestroyed())popup.close();return;}
    if(!popup||popup.isDestroyed()){
      popup=new BrowserWindow({title:'Spectra CRM follow-up alarm',width:440,height:360,resizable:false,alwaysOnTop:true,autoHideMenuBar:true,icon,show:false,webPreferences:{preload:join(__dirname,'alarm-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,autoplayPolicy:'no-user-gesture-required'}});
      popup.webContents.setWindowOpenHandler(()=>({action:'deny'}));
      popup.webContents.on('will-navigate',e=>e.preventDefault());
      popup.once('ready-to-show',()=>{if(popup&&!popup.isDestroyed()){state();popup.showInactive();popup.flashFrame(true);}});
      const window=popup;popup.on('closed',()=>{if(popup===window){popup=null;for(const id of queue.keys()){if(automatic.has(id))clearTimer(automatic.get(id));automatic.delete(id);}queue.clear();}});
      void popup.loadFile(join(__dirname,'alarm.html'));
    }else state();
  }
  function add(event){
    if(!event||typeof event.id!=='string'||queue.has(event.id)||snoozed.has(event.id))return;
    queue.set(event.id,event);render();
    if(event.id.startsWith('due:')&&!event.ring){const generation=epoch;automatic.set(event.id,setTimer(async()=>{automatic.delete(event.id);if(generation!==epoch||!queue.has(event.id))return;try{if(await validate(event)&&generation===epoch&&queue.has(event.id)){queue.set(event.id,{...event,ring:1});state();if(popup&&!popup.isDestroyed()){popup.showInactive();popup.flashFrame(true);}}else if(generation===epoch)dismiss(event.id);}catch{}},15*60*1000));}
  }
  function dismiss(id){if(automatic.has(id))clearTimer(automatic.get(id));automatic.delete(id);queue.delete(id);render();}
  ipcMain.handle('alarm:action',async(event,input)=>{
    if(!popup||popup.isDestroyed()||event.sender!==popup.webContents||event.senderFrame!==popup.webContents.mainFrame||event.senderFrame.url!==url||!input||!['open','dismiss','snooze'].includes(input.action))return false;
    const alarm=queue.get(input.id);if(!alarm)return false;
    if(input.action==='snooze'){
      const generation=epoch;const timer=setTimer(async()=>{snoozed.delete(alarm.id);if(generation!==epoch)return;try{if(await validate(alarm)&&generation===epoch)add({...alarm,ring:(alarm.ring||0)+1});}catch{}},15*60*1000);
      snoozed.set(alarm.id,timer);
    }else if(input.action==='open')onOpen(alarm);
    dismiss(alarm.id);return true;
  });
  return {add,reconcile(valid){let changed=false;for(const [id,event] of queue)if(!valid(event)){queue.delete(id);if(automatic.has(id))clearTimer(automatic.get(id));automatic.delete(id);changed=true;}if(changed)render();},clear(){epoch++;queue.clear();for(const timer of [...snoozed.values(),...automatic.values()])clearTimer(timer);snoozed.clear();automatic.clear();if(popup&&!popup.isDestroyed())popup.close();}};
}
module.exports={createAlarms};
