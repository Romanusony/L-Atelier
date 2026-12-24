import {app,BrowserWindow,ipcMain} from 'electron'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {openStore} from './store.mjs'
import {seed} from './demo.mjs'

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
  catch(err){return {error:err.message.includes('Stock insuffisant')?'Stock insuffisant pour cette sortie.':'Enregistrement impossible. Vérifiez les champs.'}}
})
app.on('window-all-closed',()=>app.quit())
app.on('will-quit',()=>db.close())
await win.loadFile(fileURLToPath(new URL('../../dist/index.html',import.meta.url)))
