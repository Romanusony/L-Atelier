// Exécuter avec Electron. Profil jetable, aucune installation NSIS ni requête réseau.
const {app,BrowserWindow}=require('electron')
const fs=require('node:fs')
const {join,resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const {execFileSync}=require('node:child_process')
const {DatabaseSync}=require('node:sqlite')
const assert=require('node:assert/strict')
const tmp=resolve(__dirname,'../.tmp')
fs.mkdirSync(tmp,{recursive:true})
const root=fs.mkdtempSync(join(tmp,'recette-v1-'))
const profile=join(root,'profil')
fs.mkdirSync(profile)
app.setPath('userData',profile)
const file=join(profile,'atelier.sqlite')
const hash=(bytes,algorithm='sha256',format='hex')=>createHash(algorithm).update(bytes).digest(format)
function extract(version){
 const cache=join(process.env.LOCALAPPDATA,'electron-builder','Cache','7zip@1.0.0')
 const tool=join(cache,fs.readdirSync(cache).find(s=>s.startsWith('7zip-win-x64-')),'bin','7za.exe')
 const dir=resolve(__dirname,'../release/v'+version)
 const bytes=fs.readFileSync(join(dir,'Atelier-'+version+'-x64.exe'))
 assert.ok(fs.readFileSync(join(dir,'latest.yml'),'utf8').includes('sha512: '+hash(bytes,'sha512','base64')))
 const start=bytes.indexOf(Buffer.from('377abcaf271c','hex'))
 assert(start>0)
 const end=start+32+Number(bytes.readBigUInt64LE(start+12)+bytes.readBigUInt64LE(start+20))
 assert(end<=bytes.length)
 const zip=join(root,version+'.7z')
 const dest=join(root,version)
 fs.writeFileSync(zip,bytes.subarray(start,end))
 execFileSync(tool,['x',zip,'-o'+dest,'resources/app.asar'],{windowsHide:true})
 fs.unlinkSync(zip)
 const asar=join(dest,'resources/app.asar')
 assert.equal(require(join(asar,'package.json')).version,version)
 const digest=path=>hash(require('original-fs').readFileSync(path))
 assert.equal(digest(asar),digest(join(dir,'win-unpacked/resources/app.asar')))
 console.log('Installateur et contenu vérifiés',version)
 return name=>import(pathToFileURL(join(asar,'src/main/'+name+'.mjs')).href)
}
function snapshot(path,version,previous){
 const db=new DatabaseSync(path,{readOnly:true})
 try{
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,version)
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  const rows={}
  const names=previous?Object.keys(previous):db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(r=>r.name)
  for(const name of names){
   assert(/^[a-z_]+$/.test(name))
   const columns=previous?Object.keys(previous[name][0]).join(','):'*'
   rows[name]=db.prepare('SELECT '+columns+' FROM '+name+' ORDER BY rowid').all()
   assert(rows[name].length>0,name)
  }
  return rows
 }finally{db.close()}
}
async function main(){
 console.log(root)
 const old=extract('0.0.4'),next=extract(require('../package.json').version)
 const db=(await old('store')).openStore(file)
 const add=a=>db.change(a)
 try{
  const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  add({type:'offers',rows:[{lcsc:'C987654',category:'Essai',name:'Capteur fictif',date:'2026-02-01',source:'Fiction',currency:'EUR'}]})
  const part=add({type:'add',category:'Résistances',name:'Fictive',attributes:{'Valeur (Ω)':'4k7'},qty:50,box:'Banc',slot:'01',photo})
  add({type:'add',category:'Condensateurs',name:'Test',value:'0.1uF',qty:20})
  add({type:'add',category:'Condensateurs',name:'À vérifier',value:'104'})
  const spare=add({type:'add',category:'Test libre',name:'Témoin',qty:2})
  add({type:'remove',id:spare,qty:2})
  const id=add({type:'project',name:'Banc fictif',description:'Essai',kind:'Fictif',notes:'Note µΩ',priority:'Haute',status:'En cours',start:'',due:'',image:photo})
  add({type:'line',id,revision:0,part,qty:6})
  add({type:'reserve',id,revision:1,confirmed:true})
  add({type:'attachment-add',id,revision:2,confirmed:true,name:'test.kicad_pcb',data:Buffer.from('(kicad_pcb)').toString('base64')})
 }finally{db.close()}
 const before=snapshot(file,6)
 const {openStore}=await next('store')
 for(let i=0;i<2;i++){
  const migrated=openStore(file)
  try{
   const {parts}=migrated.snapshot()
   assert.deepEqual(parts.map(p=>[p.si,p.qty,p.held]),[[null,0,0],[1e-7,20,0],[4700,50,6]])
  }finally{migrated.close()}
  assert.deepEqual(snapshot(file,10,before),before)
 }
 const copies=fs.readdirSync(profile).filter(n=>n.includes('avant-v'))
 assert.equal(copies.length,4)
 for(const n of [7,8,9,10]){
  assert.deepEqual(snapshot(join(profile,copies.find(f=>f.includes('avant-v'+n+'-'))),n-1,before),before)
 }
 console.log('Migration, sauvegarde et réouverture',Object.keys(before).length,'tables',Object.values(before).flat().length,'lignes conservées')
 await next('app')
 const win=BrowserWindow.getAllWindows()[0]
 const run=code=>win.webContents.executeJavaScript(code)
 await run("window.atelier.save({type:'storage',name:'Fictif',kind:'Casier',cells:12})")
 await new Promise(resolve=>{win.webContents.once('did-finish-load',resolve);win.reload()})
 await new Promise(r=>setTimeout(r,500))
 await run("[...document.querySelectorAll('nav button')].find(b=>b.textContent==='Rangements').click()")
 await new Promise(r=>setTimeout(r,300))
 assert.equal(await run("document.querySelectorAll('.cells button').length"),13)
 const pdf=await win.webContents.printToPDF({pageSize:'A4',printBackground:true})
 assert.equal(pdf.subarray(0,5).toString(),'%PDF-')
 fs.writeFileSync(join(root,'etiquettes.pdf'),pdf)
 console.log('Impression virtuelle',pdf.length,'octets')
 win.close()
}
main().catch(e=>{console.error(e);app.exit(1)})
