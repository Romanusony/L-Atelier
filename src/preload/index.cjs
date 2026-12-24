const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('atelier',{
  read:()=>ipcRenderer.invoke('read'),
  save:action=>ipcRenderer.invoke('save',action)
})
