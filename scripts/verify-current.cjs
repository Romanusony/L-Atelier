// Reprise depuis le code livré en 1.2.1, sans lancement du profil installé.
const {app}=require('electron')
const {DatabaseSync}=require('node:sqlite')
const {mkdtempSync,mkdirSync,readdirSync}=require('node:fs')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const root=resolve('.tmp')
mkdirSync(root,{recursive:true})
const dir=mkdtempSync(join(root,'migration-009-'))
app.setPath('userData',dir)
const file=join(dir,'atelier.sqlite')
function snapshot(path,version,columns){
 const db=new DatabaseSync(path,{readOnly:true})
 try{
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,version)
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  const fields=columns??Object.fromEntries(db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(({name})=>{
   assert(/^[a-z_]+$/.test(name))
   return [name,db.prepare('PRAGMA table_info('+name+')').all().map(c=>c.name).join(',')]
  }))
  const rows=Object.fromEntries(Object.entries(fields).map(([name,cols])=>[name,db.prepare('SELECT '+cols+' FROM '+name+' ORDER BY rowid').all()]))
  return {fields,rows}
 }finally{db.close()}
}
const source=version=>pathToFileURL(resolve('release/v'+version+'/win-unpacked/resources/app.asar/src/main/store.mjs')).href
async function run(){
 const old=(await import(source('1.2.1'))).openStore(file)
 try{
  old.change({type:'add',category:'Résistances',value:'4k7',qty:5,threshold:3,price:'0,10',box:'Casier fictif'})
  const id=old.change({type:'project',name:'Balise fictive',kind:'Essai',status:'En cours',description:'',priority:'Normale',notes:'',start:'',due:'',image:''})
  old.change({type:'boards',id,revision:0,boards:3})
  old.change({type:'line',id,revision:1,part:1,qty:2,designators:'R1 R2'})
  old.change({type:'task',id,revision:2,title:'Essai'})
  old.change({type:'attachment-add',id,revision:3,confirmed:true,name:'plan.kicad_pcb',data:Buffer.from('Fictif').toString('base64')})
  old.change({type:'preference',key:'theme',value:'dark'})
 }finally{old.close()}
 const before=snapshot(file,9)
 const next=await import(process.argv.includes('--archive')?source(require('../package.json').version):'../src/main/store.mjs')
 for(let i=0;i<2;i++){
  const db=next.openStore(file)
  try{
   const data=db.snapshot()
   assert.deepEqual([data.parts[0].qty,data.parts[0].held,data.purchases[0].qty,data.preferences.theme],[5,5,1,'dark'])
  }finally{db.close()}
  assert.deepEqual(snapshot(file,10,before.fields),before)
 }
 const copies=readdirSync(dir).filter(f=>f.includes('avant-v10-'))
 assert.equal(copies.length,1)
 assert.deepEqual(snapshot(join(dir,copies[0]),9),before)
 console.log('Migration 009 → 010, copie identique, réouverture et intégrité validées sur',Object.keys(before.rows).length,'tables')
}
app.whenReady().then(run).then(()=>app.exit(0)).catch(e=>{console.error(e);app.exit(1)})
