import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync,rmSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {openStore} from '../src/main/store.mjs'
import {inventory,equivalents,displayValue} from '../src/main/components.mjs'
import {backupDatabase,restoreDatabase} from '../src/main/backup.mjs'

const category='Résistances'
const resistor={type:'add',category,qty:30,value:'4k7',footprint:'Axial'}
test('Ajout, recherche, plage, tri, doublons et dimensions',t=>{
 const db=openStore(':memory:')
 t.after(()=>db.close())
 for(const value of ['1M','4k7','220','10k','1k'])db.change({...resistor,value})
 db.change({type:'add',category:'Condensateurs',attributes:{Capacité:'0.1uF','Tension maximale':'16 V'},qty:20})
 db.change({type:'add',category:'LED',attributes:{Couleur:'Rouge','Diamètre (mm)':'3'}})
 assert.throws(()=>db.change({type:'add',category:'Condensateurs',value:'104'}))
 const {parts}=db.snapshot()
 assert.equal(parts[0].name,'LED rouge 3 mm')
 assert.equal(inventory(parts,{query:'100n',voltage:'16V'})[0].name,'Condensateur 100 nF')
 const [p]=inventory(parts,{category,query:'4700'})
 assert.deepEqual([p.name,p.location,p.si,p.qty,displayValue(p)],['Résistance 4,7 kΩ',null,4700,30,'4,7 kΩ'])
 assert.equal(equivalents(parts,{...resistor,value:'4700 Ω'}).length,1)
 assert.equal(equivalents(parts,{...resistor,footprint:'0805'}).length,0)
 for(const query of ['1000','1k','1 kΩ','1000 ohms'])assert.equal(inventory(parts,{query,category}).length,1)
 assert.deepEqual(inventory(parts,{category,min:'1k',max:'10k',sort:'value'}).map(p=>p.si),[1000,4700,10000])
 assert.deepEqual(inventory(parts,{category,sort:'-value'}).map(p=>p.si),[1e6,10000,4700,1000,220])
 assert.throws(()=>inventory(parts,{category,min:'100n'}))
 assert.deepEqual(inventory(parts,{category,max:'1k',excludeMax:true}).map(p=>p.si),[220])
 assert.equal(inventory([{name:'Horloge 1kHz',category:'Autres',value:'1kHz'}],{query:'1k'}).length,0)
 db.change({type:'edit',id:p.id,previous:p,value:'2k2'})
 assert.equal(db.snapshot().parts.find(row=>row.id===p.id).name,'Résistance 2,2 kΩ')
})
function directory(t){
 const dir=mkdtempSync(join(process.cwd(),'.tmp-v1-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 return dir
}
test('006 vers 007, copie, sauvegarde et restauration après fermeture',async t=>{
 const dir=directory(t),file=join(dir,'atelier.sqlite'),archive=join(dir,'essai.tar.gz')
 const old=new DatabaseSync(file)
 for(let i=1;i<=6;i++)old.exec(readFileSync('src/main/db/00'+i+'.sql','utf8'))
 old.exec("INSERT INTO part(name,category,value) VALUES('Ancienne','Résistances','1k'),('Inconnue','Condensateurs','104')")
 old.close()
 let db=openStore(file)
 db.change(resistor)
 db.close()
 assert.ok(readdirSync(dir).some(f=>f.includes('avant-v9')))
 await backupDatabase(dir,archive)
 db=openStore(file)
 db.change(resistor)
 db.close()
 await restoreDatabase(dir,archive)
 const restored=new DatabaseSync(file)
 try{
  assert.deepEqual(restored.prepare('SELECT si,value FROM part ORDER BY id').all().map(r=>[r.si,r.value]),[[1000,'1k'],[null,'104'],[4700,'4k7']])
 }finally{restored.close()}
})

test('Cases et préférences conservées à la réouverture',t=>{
 const file=join(directory(t),'local.sqlite')
 let db=openStore(file)
 db.change({type:'storage',name:'Test',kind:'Casier',cells:12})
 db.change({type:'preference',key:'view',value:'cards'})
 db.change(resistor)
 db.close()
 db=openStore(file)
 try{
  const {locations,parts,preferences}=db.snapshot()
  assert.deepEqual([locations.length,preferences.view,parts[0].si,parts[0].qty],[12,'cards',4700,30])
 }finally{db.close()}
})

import {exportInventory} from '../src/main/inventory-csv.mjs'
import {globalSearch,dashboard} from '../src/main/overview.mjs'
test('CSV protégé, annulation atomique et recherche sur 5 000 fiches fictives',t=>{
 const db=openStore(':memory:')
 t.after(()=>db.close())
 db.change({...resistor,notes:'=Test; fictif',box:'Boîte 1'})
 const text=exportInventory(db.snapshot().parts)
 assert.ok(text.includes("'=Test"))
 db.change({type:'inventory-import',confirmed:true,text})
 const data=db.snapshot()
 assert.equal(data.parts[0].notes,'=Test; fictif')
 assert.equal(dashboard(data).total,60)
 assert.equal(globalSearch(data,'boite').locations.length,1)
 assert.equal(globalSearch(data,'fictif').notes.length,2)
 const many={...data,parts:Array.from({length:5000},(_,i)=>({...data.parts[0],id:i}))}
 assert.equal(globalSearch(many,'4700').components.length,5000)
 const invalid='categorie;valeur;montage\nRésistances;1k;smd\nRésistances;4k7;invalide'
 assert.throws(()=>db.change({type:'inventory-import',confirmed:true,text:invalid}))
 assert.equal(db.snapshot().parts.length,2)
})

test('Une archive incorrecte laisse la base intacte',async t=>{
 const dir=directory(t),file=join(dir,'atelier.sqlite')
 const db=openStore(file)
 db.change(resistor)
 db.close()
 const before=readFileSync(file)
 await assert.rejects(restoreDatabase(dir,file))
 assert.deepEqual(readFileSync(file),before)
})

test('008 vers 009, anciens totaux de lot préservés avant conversion explicite',t=>{
 const file=join(directory(t),'atelier.sqlite')
 const old=new DatabaseSync(file)
 for(let n=1;n<=8;n++)old.exec(readFileSync('src/main/db/00'+n+'.sql','utf8'))
 old.exec(`INSERT INTO project(name,kind,status,costs) VALUES('Lot fictif','Essai','Prévu','{"boards":3,"currency":"EUR"}');
 INSERT INTO bom(project_id,label,qty,price) VALUES(1,'Fictif',4,250000)`)
 old.close()
 const db=openStore(file)
 try{
 const line=()=>db.snapshot().projects[0].lines[0]
 assert.equal(line().qty,4)
 assert.equal(line().per_card,null)
 assert.throws(()=>db.change({type:'boards',id:1,revision:0,boards:5}))
 db.change({type:'boards',id:1,revision:0,boards:3,convert:true})
 assert.equal(line().qty,12)
 db.change({type:'boards',id:1,revision:1,boards:2})
 assert.equal(line().qty,8)
 }finally{db.close()}
})
