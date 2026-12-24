import {adapters,official} from './catalog.mjs'
import {importBom,exportBom} from './projects.mjs'
import {updates} from './updates.mjs'
import {app,BrowserWindow,ipcMain,dialog,shell} from 'electron'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {openStore} from './store.mjs'
import {seed} from './demo.mjs'
import {backupDatabase,restoreDatabase} from './backup.mjs'

delete process.env.ATELIER_GITHUB_TOKEN
const demo=process.argv.includes('--demo')
app.setName('L’Atelier')
if(process.platform==='win32') app.setAppUserModelId('fr.atelier.electronique')
await app.whenReady()
const db=openStore(demo?':memory:':join(app.getPath('userData'),'atelier.sqlite'))
if(demo) seed(db)
const win=new BrowserWindow({width:1320,height:875,minWidth:1000,minHeight:700,
  icon:fileURLToPath(new URL('../../dist/atelier.ico',import.meta.url)),
  backgroundColor:'#f6f3eb',autoHideMenuBar:true,
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,
    preload:fileURLToPath(new URL('../preload/index.cjs',import.meta.url))}})
win.removeMenu()
win.webContents.on('will-navigate',e=>e.preventDefault())
win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
function check(e){
  if(e.sender!==win.webContents || !e.senderFrame || e.senderFrame!==win.webContents.mainFrame) throw Error('Accès refusé')
}
ipcMain.handle('read',e=>{check(e);return {...db.snapshot(),demo}})
ipcMain.handle('save',(e,action)=>{
  check(e)
  try{return {id:db.change(action)}}
  catch(err){return {error:err instanceof RangeError && !err.code?err.message:err.message.includes('Stock réservé')?'Stock réservé par un projet.':err.message.includes('Stock insuffisant')?'Stock insuffisant pour cette sortie.':'Enregistrement impossible. Vérifiez les champs.'}}
})
ipcMain.handle('catalog-file',async e=>{
  check(e)
  const result=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Catalogue local',extensions:['sqlite','db']}]})
  if(result.canceled)return null
  return adapters.sqlite(result.filePaths[0])
})
ipcMain.handle('preview',(e,type,text)=>{
  check(e)
  try{return {rows:type==='bom'?importBom(text):adapters.csv(text)}}
  catch(err){return {error:err instanceof RangeError?err.message:'CSV invalide. Vérifiez les guillemets et les colonnes.'}}
})
ipcMain.handle('export-bom',(e,id)=>{
 check(e)
 const p=db.snapshot().projects.find(p=>p.id===id)
 return exportBom(p.lines)
})
ipcMain.handle('official',(e,url)=>{
 check(e)
 return shell.openExternal(official(url))
})
ipcMain.handle('backup',async e=>{check(e);const result=await dialog.showSaveDialog(win,{defaultPath:join(app.getPath('userData'),'atelier-sauvegarde.tar.gz'),filters:[{name:'Archive L’Atelier',extensions:['gz','tgz']} ]});if(result.canceled)return null;return backupDatabase(app.getPath('userData'),result.filePath)})
ipcMain.handle('restore',async e=>{check(e);const result=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Archive L’Atelier',extensions:['gz','tgz']} ]});if(result.canceled)return null;return restoreDatabase(app.getPath('userData'),result.filePaths[0])})
const installed=app.isPackaged&&process.platform==='win32'&&!demo
const updater=installed?(await import('electron-updater')).default:null
const update=updates(updater?.autoUpdater,app.getVersion(),state=>{
 if(!win.isDestroyed())win.webContents.send('update-state',state)
},installed?app.getPath('userData'):undefined)
ipcMain.handle('update',(e,action,confirmed)=>{
 check(e)
 if(!['state','check','download','install','automatic'].includes(action))throw Error('Action inconnue')
 return update(action,confirmed)
})
if(installed){
 win.webContents.once('did-finish-load',()=>update('scheduled'))
 setInterval(()=>update('scheduled'),12*3600_000).unref()
}
app.on('window-all-closed',async()=>{
 await update('closing')
 app.quit()
})
app.on('will-quit',()=>db.close())
await win.loadFile(fileURLToPath(new URL('../../dist/index.html',import.meta.url)))
