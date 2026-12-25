const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('atelier',{
  hints:data=>ipcRenderer.invoke('invoice-hints',data),
  openInvoice:id=>ipcRenderer.invoke('open-invoice',id),
  preview:(type,text)=>ipcRenderer.invoke('preview',type,text),
  catalogFile:()=>ipcRenderer.invoke('catalog-file'),
  attachment:id=>ipcRenderer.invoke('attachment',id),
  fabrication:id=>ipcRenderer.invoke('fabrication',id),
  exportInventory:()=>ipcRenderer.invoke('export-inventory'),
  exportBom:(id,jlc)=>ipcRenderer.invoke('export-bom',id,jlc),
  official:url=>ipcRenderer.invoke('official',url),
  update:(action,confirmed)=>ipcRenderer.invoke('update',action,confirmed),
  onUpdate:callback=>{
    const handler=(_,state)=>callback(state)
    ipcRenderer.on('update-state',handler)
    return ()=>ipcRenderer.removeListener('update-state',handler)
  },
  read:()=>ipcRenderer.invoke('read'),
  save:action=>ipcRenderer.invoke('save',action)
  ,backup:()=>ipcRenderer.invoke('backup'),restore:()=>ipcRenderer.invoke('restore')
})
