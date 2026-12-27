import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {openStore} from '../src/main/store.mjs'
import {adapters,official} from '../src/main/catalog.mjs'
import {importBom,exportBom} from '../src/main/projects.mjs'
import {searchOffers} from '../src/renderer/search.mjs'

const project={type:'project',name:'Test',kind:'Fictif',description:'',notes:'',image:'',start:'',due:'',status:'Prévu',priority:'Normale'}
const part={type:'add',name:'Puce factice',category:'Test',footprint:'XY',maker:'',mpn:'FICT-1',lcsc:'C987654',qty:5,box:'X',drawer:'Y',slot:'',threshold:0}
const csv='lcsc;name;category;maker;mpn;footprint;value;source;date;prices;currency;stock\nC987654;"Puce; test";Essai;Fictif;FICT-1;XY;5V;Démo;2026-01-01;1:1,20|4:0,80;EUR;500'
function temp(t){
 const dir=mkdtempSync(join(tmpdir(),'atelier-fiction-'))
 t.after(()=>rmSync(dir,{recursive:true}))
 return dir
}
function setup(t){
 const db=openStore(':memory:')
 t.after(()=>db.close())
 const id=db.change(project)
 db.change(part)
 const get=()=>db.snapshot().projects.find(p=>p.id===id)
 const act=(type,props={})=>db.change({type,id,confirmed:true,revision:get().revision,...props})
 return {db,get,act}
}
test('Modification, dates, archives et restauration sans sortie',t=>{
 const {db,get,act}=setup(t)
 assert.throws(()=>act('project',{...project,start:'2026-02-30'}))
 act('project',{...project,name:'Montage A',notes:'Test'})
 act('archive')
 assert.equal(get().archived,1)
 assert.throws(()=>act('line',{part:1,qty:1}))
 act('archive')
 assert.equal(get().name,'Montage A')
 assert.equal(db.snapshot().parts[0].qty,5)
})
test('Concurrence, réservation protégée, sortie unique et contre-écriture',t=>{
 const {db,get,act}=setup(t)
 act('line',{qty:4,part:1})
 assert.throws(()=>act('reserve',{confirmed:false}))
 act('reserve')
 assert.equal(get().lines[0].free,1)
 assert.throws(()=>db.change({type:'move',id:1,delta:-2,reason:'Essai'}),/réservé/)
 assert.throws(()=>db.change({type:'remove',id:1,qty:5}),/réservé/)
 const id=db.change(project)
 db.change({id,type:'line',revision:0,qty:2,part:1})
 assert.throws(()=>db.change({id,type:'reserve',revision:1,confirmed:true}),/insuffisant/)
 assert.equal(db.snapshot().projects[0].lines[0].reserved,1)
 db.change({id,type:'drop',revision:1,confirmed:true,line:db.snapshot().projects[0].lines[0].id})
 act('release')
 assert.equal(get().lines[0].free,5)
 act('reserve')
 const revision=get().revision
 act('assemble')
 assert.throws(()=>act('assemble',{revision}))
 assert.throws(()=>act('assemble'))
 assert.equal(db.snapshot().parts[0].qty,1)
 act('undo')
 assert.throws(()=>act('undo'))
 assert.equal(db.snapshot().parts[0].qty,5)
 assert.deepEqual(get().movements.map(m=>m.delta),[4,-4])
})
test('CSV, paliers, stock distinct, import atomique et rapprochement',t=>{
 const {act,db,get}=setup(t)
 const rows=adapters.csv(csv)
 db.change({type:'offers',rows})
 assert.equal(searchOffers(db.snapshot().offers,'fictif C987654 fict-1 XY 5v essai').length,1)
 assert.equal(searchOffers(rows,'absent').length,0)
 act('line',{code:'C987654',qty:4})
 assert.equal(get().lines[0].price,800000)
 db.change({type:'edit',previous:db.snapshot().parts[0],id:1,price:'',notes:'Fictif'})
 assert.equal(get().lines[0].price,800000)
 act('price',{line:get().lines[0].id,price:'0,70'})
 act('price',{line:get().lines[0].id,price:''})
 assert.equal(get().lines[0].price,800000)
 assert.equal(get().lines[0].free,1)
 act('line',{line:get().lines[0].id,qty:2,part:1})
 assert.equal(get().lines[0].price,1200000)
 act('line',{line:get().lines[0].id,qty:4,part:1})
 const text=exportBom(get().lines)
 assert.equal(importBom(text)[0].price,800000)
 act('drop',{line:get().lines[0].id})
 act('import',{text})
 assert.equal(get().lines[0].part_id,1)
 const before=db.snapshot()
 for(const text of ['nom,quantite\nx,0','nom,quantite\nx,-1','nom,quantite\nx,1\nx,2','nom,quantite\n"x,1'])assert.throws(()=>act('import',{text}))
 assert.throws(()=>db.change({type:'offers',confirmed:true,rows:[{...rows[0],stock:'999'},{...rows[0],date:'erreur'}]}))
 assert.throws(()=>adapters.csv(csv.replace('C987654','X')))
 assert.throws(()=>official('https://lcsc.com.invalid/'))
 assert.deepEqual(db.snapshot(),before)
 assert.match(exportBom([{label:'=1+2',qty:1}]),/"'=1/)
 act('import',{text:'nom,quantite\nInconnue,2'})
 assert.throws(()=>act('assemble'))
 assert.equal(db.snapshot().parts[0].qty,5)
 assert.equal(get().movements.length,0)
})
test('Migration 002 conservatrice avec copie SQLite lisible',t=>{
 const dir=temp(t),path=join(dir,'essai.sqlite')
 const old=new DatabaseSync(path)
 for(const n of ['001','002'])old.exec(readFileSync('src/main/db/'+n+'.sql','utf8'))
 old.exec("INSERT INTO project(name,kind,status) VALUES('Ancien','Test','Prévu'); INSERT INTO bom(project_id,label,qty) VALUES(1,'Fictif',4)")
 old.close()
 const db=openStore(path)
 assert.equal(db.snapshot().projects[0].lines[0].qty,4)
 db.close()
 const copy=new DatabaseSync(join(dir,readdirSync(dir).find(n=>n.includes('avant-v3-'))),{readOnly:true})
 assert.equal(copy.prepare('PRAGMA user_version').get().user_version,2)
 assert.equal(copy.prepare('SELECT name FROM project').get().name,'Ancien')
 copy.close()
})
test('Lecture seule SQLite et recherche locale après fermeture',t=>{
 const dir=temp(t),path=join(dir,'source.sqlite')
 const source=new DatabaseSync(path)
 const o=adapters.csv(csv)[0]
 source.exec('CREATE TABLE catalogue('+Object.keys(o).join(',')+')')
 source.prepare('INSERT INTO catalogue VALUES('+Object.keys(o).map(()=>'?').join(',')+')').run(...Object.values(o))
 source.close()
 const content=readFileSync(path)
 const db=openStore(join(dir,'cache.sqlite'))
 db.change({type:'offers',rows:adapters.sqlite(path)})
 db.close()
 assert.deepEqual(readFileSync(path),content)
 const offline=openStore(join(dir,'cache.sqlite'))
 assert.equal(searchOffers(offline.snapshot().offers,'puce')[0].stock,'500')
 offline.close()
})

test('Édition sans mouvement, montant exact, fiche périmée et référence liée',t=>{
 const {db,get,act}=setup(t)
 const before=db.snapshot()
 const previous=before.parts[0]
 const edit={...previous,type:'edit',previous,name:'Capteur fictif',threshold:9,price:'1,000001',currency:'EUR',value:'3 V',specs:'Essai'}
 assert.throws(()=>db.change({...edit,price:'-5'}))
 db.change(edit)
 const after=db.snapshot()
 assert.deepEqual(after.history,before.history)
 assert.equal(after.parts[0].qty,5)
 assert.equal(after.parts[0].name,edit.name)
 assert.equal(after.parts[0].threshold,9)
 assert.throws(()=>db.change(edit),/modifiée/)
 act('line',{part:1,qty:3})
 assert.equal(get().lines[0].price,1000001)
 act('reserve')
 assert.throws(()=>db.change({...edit,previous:after.parts[0],lcsc:'C111111'}),/verrouillées/)
 assert.equal(db.snapshot().parts[0].held,3)
})

test('Migration 003 vers 005 et noms historiques après changement de fiche',t=>{
 const dir=temp(t),path=join(dir,'ancien.sqlite')
 const old=new DatabaseSync(path)
 for(const n of ['001','002','003'])old.exec(readFileSync('src/main/db/'+n+'.sql','utf8'))
 old.exec(`CREATE TABLE primary_bin(part_id INTEGER PRIMARY KEY,location_id INTEGER);
 INSERT INTO part(name,category) VALUES('Avant','Essai');
 INSERT INTO location(box,drawer,slot) VALUES('A','1','');
 INSERT INTO primary_bin VALUES(1,1);
 INSERT INTO project(name,kind,status) VALUES('Projet','Test','Prévu');
 INSERT INTO movement(part_id,location_id,delta,reason,operation_key,project_id) VALUES(1,1,2,'Essai','m1',1)`)
 old.close()
 const db=openStore(path)
 try{
  const previous=db.snapshot().parts[0]
  db.change({type:'edit',id:1,previous,name:'Après',value:'',specs:'',price:'',currency:'EUR'})
  db.change({type:'move',id:1,delta:1,reason:'Essai'})
  const result=db.snapshot()
  assert.deepEqual(result.history.map(m=>m.name),['Après','Avant'])
  assert.equal(result.projects[0].movements[0].name,'Avant')
  assert.equal(result.parts[0].qty,3)
  assert(readdirSync(dir).some(f=>f.includes('avant-v9')))
 }finally{db.close()}
})

test('Réservation, transfert puis annulation dans une autre case',t=>{
 const {db,act}=setup(t)
 const relocate=box=>db.change({type:'edit',previous:db.snapshot().parts[0],id:1,box})
 act('line',{part:1,qty:4})
 act('reserve')
 relocate('')
 act('assemble')
 relocate('B')
 act('undo')
 assert.equal(db.snapshot().parts[0].held,4)
 act('drop',{line:db.snapshot().projects[0].lines[0].id})
 db.change({type:'move',id:1,delta:-5,reason:'Essai'})
 assert.equal(db.snapshot().parts[0].qty,0)
})

test('Migration 004 vers 005 avec catégorie libre, photo et emplacement existants',t=>{
 const dir=temp(t),path=join(dir,'ancien.sqlite')
 const old=new DatabaseSync(path)
 for(const n of ['001','002','003','004'])old.exec(readFileSync('src/main/db/'+n+'.sql','utf8'))
 old.exec(`CREATE TABLE primary_bin(part_id INTEGER PRIMARY KEY,location_id INTEGER);
 INSERT INTO part(name,category,photo,specs) VALUES('Essai','Prototype','ancienne-image','Note fictive');
 INSERT INTO location(box,drawer,slot) VALUES('B','2','C');
 INSERT INTO primary_bin VALUES(1,1);
 INSERT INTO movement(part_id,location_id,delta,reason,operation_key) VALUES(1,1,7,'Départ','initial')`)
 old.close()
 const db=openStore(path)
 const {parts:[p],categories,history}=db.snapshot()
 db.close()
 assert.deepEqual([p.qty,p.category,p.mounting,p.photo,p.specs,p.box,p.drawer,p.slot],
  [7,'Prototype','','ancienne-image','Note fictive','B','2','C'])
 assert.ok(categories.some(c=>c.custom&&c.name==='Prototype'))
 assert.equal(history[0].name,'Essai')
 assert.ok(readdirSync(dir).some(f=>f.includes('avant-v9')))
})

test('Activation, finalisation et fichier KiCad local',t=>{
 const {db,act,get}=setup(t)
 act('line',{part:1,qty:2})
 db.change({id:1,type:'activate',revision:get().revision,confirmed:true})
 assert.equal(get().active,1)
 assert.equal(get().lines[0].reserved,2)
 const pcb=Buffer.from('(kicad_pcb (version 20240108))').toString('base64')
 db.change({id:1,type:'attachment-add',revision:get().revision,confirmed:true,name:'station.kicad_pcb',mime:'text/plain',data:pcb})
 assert.equal(get().attachments[0].name,'station.kicad_pcb')
 db.change({id:1,type:'finish',revision:get().revision,confirmed:true})
 assert.equal(get().status,'Terminé')
 assert.equal(get().archived,1)
 assert.equal(db.snapshot().parts[0].qty,3)
})

test('Besoins, tâches, fabrication locale et refus de double consommation',t=>{
 const {db,act,get}=setup(t)
 act('line',{part:1,qty:7})
 assert.equal(get().lines[0].missing,2)
 assert.throws(()=>act('activate'))
 act('task',{title:'Vérifier le plan'})
 act('task',{task:get().tasks[0].id,done:true})
 act('pcb',{reference:'FICT-001',fabrication:'Deux couches'})
 for(const [role,name] of [['gerber','face.gbr'],['placement','pose.pos'],['bom','liste.csv']]){
  act('attachment-add',{role,name,data:Buffer.from(role==='gerber'?'%MOMM*%M02*':role==='bom'?'nom,quantite\nTest,2':'Exemple fictif').toString('base64')})
 }
 assert.equal(get().tasks[0].done,1)
 assert.equal(get().attachments.length,3)
 assert.equal(get().pcb.reference,'FICT-001')
 assert.equal(get().progress,100)
 const pack=db.fabrication(1)
 assert.deepEqual(pack.files.map(f=>f.name),['face.gbr'])
 assert.equal(pack.missing[0].missing,2)
 assert.match(pack.bom,/FICT-1/)
 db.change({type:'adjust',id:1,previousQty:5,qty:15,confirmed:true})
 act('activate')
 assert.throws(()=>act('assemble'))
 act('finish')
 assert.throws(()=>act('finish'))
 assert.equal(db.snapshot().parts[0].qty,8)
})
