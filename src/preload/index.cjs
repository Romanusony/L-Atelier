const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('atelier',{
  statistics:(from,to)=>ipcRenderer.invoke('statistics',from,to),
  readingPhoto:id=>ipcRenderer.invoke('reading-photo',id),
  hints:data=>ipcRenderer.invoke('invoice-hints',data),
  openInvoice:id=>ipcRenderer.invoke('open-invoice',id),
  preview:(type,text)=>ipcRenderer.invoke('preview',type,text),
  catalogFile:()=>ipcRenderer.invoke('catalog-file'),
  attachment:(id,technical)=>ipcRenderer.invoke('attachment',id,technical),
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
  backupStatus:()=>ipcRenderer.invoke('backup-status'),
  onBackup:callback=>{
    const handler=(_,state)=>callback(state)
    ipcRenderer.on('backup-done',handler)
    return ()=>ipcRenderer.removeListener('backup-done',handler)
  },
  read:()=>ipcRenderer.invoke('read'),
  save:action=>ipcRenderer.invoke('save',action)
  ,backup:()=>ipcRenderer.invoke('backup'),restore:()=>ipcRenderer.invoke('restore')
})
