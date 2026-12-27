import {selectedBom} from './assembly.mjs'
import {hints} from './pdf.mjs'
import {inspect} from './imports.mjs'
import {adapters,official} from './catalog.mjs'
import {importInventory,exportInventory} from './inventory-csv.mjs'
import {importBom,exportBom} from './projects.mjs'
import {updates} from './updates.mjs'
import {createHash} from 'node:crypto'
import {app,protocol,BrowserWindow,ipcMain,dialog,shell} from 'electron'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {rmSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {openStore} from './store.mjs'
import {seed} from './demo.mjs'
import {automatic} from './automatic.mjs'
import {restoreDatabase} from './backup.mjs'

delete process.env.ATELIER_GITHUB_TOKEN
const demo=process.argv.includes('--demo')
app.setName('L’Atelier')
if(process.platform==='win32') app.setAppUserModelId('fr.atelier.electronique')
await app.whenReady()
let db=openStore(demo?':memory:':join(app.getPath('userData'),'atelier.sqlite'))
if(demo) seed(db)
protocol.handle('atelier-photo',request=>{
 const match=/^atelier-photo:\/\/local\/(\d+)\/\d+$/.exec(request.url)
 const photo=match&&db?.photo(Number(match[1]))
 const data=photo&&/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(photo)
 return data?new Response(Buffer.from(data[2],'base64'),{headers:{'Content-Type':data[1],'Cache-Control':'no-store'}}):new Response(null,{status:404})
})
const win=new BrowserWindow({titleBarStyle:'hidden',titleBarOverlay:{color:'#f9f8f2',symbolColor:'#252622',height:32},width:1320,height:875,minWidth:1000,minHeight:700,
  icon:fileURLToPath(new URL('../../dist/atelier.ico',import.meta.url)),
  backgroundColor:'#f6f3eb',autoHideMenuBar:true,
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,
    preload:fileURLToPath(new URL('../preload/index.cjs',import.meta.url))}})
const backups=demo?null:automatic(app.getPath('userData'),()=>db?.preference('backup'),state=>{
 if(!win.isDestroyed())win.webContents.send('backup-done',state)
})
backups?.schedule()
backups?.run('start')
ipcMain.handle('backup-status',e=>{check(e);return backups?.status()})
win.removeMenu()
win.webContents.on('will-navigate',e=>e.preventDefault())
win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
function check(e){
  if(e.sender!==win.webContents || !e.senderFrame || e.senderFrame!==win.webContents.mainFrame) throw Error('Accès refusé')
}
ipcMain.handle('read',e=>{check(e);return {...db.snapshot(true),demo}})
ipcMain.handle('save',(e,action)=>{
  check(e)
  try{
    const id=db.change(action)
    if(action.type==='preference'&&action.key==='backup')backups?.schedule()
    return {id}
  }
  catch(err){return {error:err instanceof RangeError && !err.code?err.message:err.message.includes('Stock réservé')?'Stock réservé par un projet.':err.message.includes('Stock insuffisant')?'Stock insuffisant pour cette sortie.':'Enregistrement impossible. Vérifiez les champs.'}}
})
ipcMain.handle('statistics',(e,from,to)=>{check(e);return db.statistics(from,to)})
ipcMain.handle('reading-photo',(e,id)=>{check(e);return db.readingPhoto(id)})
ipcMain.handle('catalog-file',async e=>{
  check(e)
  const result=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Catalogue local',extensions:['sqlite','db']}]})
  if(result.canceled)return null
  return adapters.sqlite(result.filePaths[0])
})
ipcMain.handle('preview',(e,type,text)=>{
  check(e)
  try{if(type==='columns')return inspect(text)
  return {rows:type==='inventory'?importInventory(text):type==='bom'?importBom(text):adapters.csv(text)}}
  catch(err){return {error:err instanceof RangeError?err.message:'CSV invalide. Vérifiez les guillemets et les colonnes.'}}
})
ipcMain.handle('invoice-hints',(e,data)=>{check(e);return hints(data)})
const temporaryPDFs=[]
app.on('will-quit',()=>{
 for(const path of temporaryPDFs){
  try{rmSync(path,{force:true})}catch{/* Lecteur externe encore ouvert */}
 }
})
ipcMain.handle('open-invoice',async(e,id)=>{
 check(e)
 const file=db.attachment(id)
 if(file?.kind!=='invoice'||createHash('sha256').update(file.data).digest('hex')!==file.sha256)throw Error('Document indisponible')
 const dir=await mkdtemp(join(app.getPath('temp'),'Atelier-'))
 const path=join(dir,'facture.pdf')
 await writeFile(path,file.data,{flag:'wx'})
 temporaryPDFs.push(path)
 if(await shell.openPath(path))throw Error('Lecteur PDF indisponible')
})
ipcMain.handle('attachment',async(e,id,technical)=>{
 check(e)
 const file=technical===true?db.technical(id):db.attachment(id)
 if(!file?.data||createHash('sha256').update(file.data).digest('hex')!==file.sha256)throw Error('Document indisponible')
 const result=await dialog.showOpenDialog(win,{properties:['openDirectory','createDirectory']})
 if(result.canceled)return null
 const path=join(result.filePaths[0],file.name.replace(/[^a-zA-Z0-9._-]/g,'_'))
 await writeFile(path,file.data,{flag:'wx'})
 return path
})
ipcMain.handle('fabrication',async(e,id)=>{
 check(e)
 const result=await dialog.showOpenDialog(win,{properties:['openDirectory','createDirectory']})
 if(result.canceled)return null
 let resultFiles
 try{resultFiles=db.fabrication(id)}catch(err){return {error:err instanceof RangeError?err.message:'Fabrication impossible'}}
 const {files,bom,pcb}=resultFiles
 const dir=await mkdtemp(join(result.filePaths[0],'Atelier-PCB-'))
 for(const [i,file] of files.entries()){
  const name=file.name.replace(/[^a-zA-Z0-9._-]/g,'_')
  await writeFile(join(dir,(i+1)+'-'+name),file.data,{flag:'wx'})
 }
 await writeFile(join(dir,'nomenclature.csv'),bom)
 await writeFile(join(dir,'fabrication.txt'),pcb.reference+'\n'+pcb.fabrication)
 return dir
})
ipcMain.handle('export-inventory',e=>{check(e);return exportInventory(db.snapshot(true).parts)})
ipcMain.handle('export-bom',(e,id,jlc)=>{
 check(e)
 const p=db.snapshot(true).projects.find(p=>p.id===id)
 return jlc?selectedBom(p.lines):exportBom(p.lines)
})
ipcMain.handle('official',(e,url)=>{
 check(e)
 return shell.openExternal(official(url))
})
ipcMain.handle('backup',async e=>{check(e);if(demo)return null;const result=await dialog.showSaveDialog(win,{defaultPath:join(app.getPath('userData'),'atelier-sauvegarde.tar.gz'),filters:[{name:'Archive L’Atelier',extensions:['gz','tgz']} ]});if(result.canceled)return null;return backups.manual(result.filePath)})
ipcMain.handle('restore',async e=>{check(e);if(demo)return null;const result=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Archive L’Atelier',extensions:['gz','tgz']} ]});if(result.canceled)return null;if(!db)throw Error('Restauration en cours')
 return backups.enqueue(async()=>{
 db.close()
 db=null
 try{return await restoreDatabase(app.getPath('userData'),result.filePaths[0])}
 finally{db=openStore(join(app.getPath('userData'),'atelier.sqlite'));backups.schedule()}
 })
})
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
 backups?.stop()
 await backups?.run('close')
 await update('closing')
 app.quit()
})
app.on('will-quit',()=>db?.close())
await win.loadFile(fileURLToPath(new URL('../../dist/index.html',import.meta.url)))
