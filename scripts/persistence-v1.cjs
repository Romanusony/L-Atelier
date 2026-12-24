const {join,resolve}=require('node:path')
const {mkdtempSync,mkdirSync,readFileSync}=require('node:fs')
const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
const root=resolve('.tmp')
if(!process.versions.electron){
 mkdirSync(root,{recursive:true})
 const profile=mkdtempSync(join(root,'v1-electron-'))
 for(const phase of ['initial','reprise']){
  const result=spawnSync(require('electron'),[__filename,profile,phase],{stdio:'inherit',timeout:45000,windowsHide:true})
  assert.equal(result.status,0,result.error?.message)
 }
}else{
 const {app,dialog,BrowserWindow}=require('electron')
 const profile=resolve(process.argv[2])
 assert.ok(profile.startsWith(join(root,'v1-electron-')))
 app.setPath('userData',profile)
 const archive=join(profile,'test.tar.gz')
 dialog.showSaveDialog=async()=>({filePath:archive})
 dialog.showOpenDialog=async(_,opts)=>({filePaths:[opts.properties.includes('openDirectory')?profile:archive]})
 import('../src/main/app.mjs').then(async()=>{
  const win=BrowserWindow.getAllWindows()[0]
  const invoke=code=>win.webContents.executeJavaScript('window.atelier.'+code)
  if(process.argv[3]==='initial'){
   assert.equal((await invoke('read()')).parts.length,0)
   for(const action of [
    {type:'add',category:'Résistances',value:'4k7',qty:50},
    {type:'add',category:'Condensateurs',value:'0.1uF',qty:20},
    {type:'preference',key:'view',value:'cards'},
    {type:'project',name:'Projet fictif',kind:'Test',description:'',notes:'',start:'',due:'',image:'',priority:'Normale',status:'Prévu'},
    {type:'pcb',id:1,revision:0,reference:'FICT-001'},
    ...['gerber','placement','bom'].map((role,i)=>({type:'attachment-add',id:1,revision:i+1,role,confirmed:true,name:['face.gbr','pose.pos','liste.csv'][i],data:Buffer.from('Fictif').toString('base64')}))
   ])assert.equal((await invoke('save('+JSON.stringify(action)+')')).error,undefined)
   assert.ok((await invoke('exportInventory()')).includes('4,7 kΩ'))
   assert.ok((await invoke('backup()')).size)
   assert.equal((await invoke("save({type:'move',id:1,delta:1,reason:'Essai'})")).id,1)
   assert.equal((await invoke('read()')).parts[1].qty,51)
   assert.ok((await invoke('restore()')).backup)
  }
  const {parts,preferences}=await invoke('read()')
  assert.deepEqual(parts.map(p=>[p.name,p.si,p.qty,p.location]),[['Condensateur 100 nF',1e-7,20,null],['Résistance 4,7 kΩ',4700,50,null]])
  assert.equal(preferences.view,'cards')
  const dir=await invoke('fabrication(1)')
  for(const name of ['1-face.gbr','2-pose.pos','3-liste.csv'])assert.equal(readFileSync(join(dir,name),'utf8'),'Fictif')
  if(process.argv[3]==='reprise')assert.equal(readFileSync(await invoke('attachment(1)'),'utf8'),'Fictif')
  console.log('Electron V1',process.argv[3],'validé')
  win.close()
 }).catch(err=>{console.error(err);app.exit(1)})
}
