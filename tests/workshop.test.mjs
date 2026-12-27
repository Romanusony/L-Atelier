import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {openStore} from '../src/main/store.mjs'

const project={type:'project',name:'Balise fictive',kind:'Essai',description:'',notes:'',image:'',start:'',due:'',status:'En cours',priority:'Normale'}
function fixture(t){
 const dir=mkdtempSync(join(process.cwd(),'.tmp-atelier-')),file=join(dir,'atelier.sqlite')
 let db
 const restart=()=>{db?.close();db=openStore(file)}
 const read=()=>db.snapshot()
 const get=(id=1)=>read().projects.find(p=>p.id===id)
 const change=a=>db.change(a)
 const act=(type,props={},id=1)=>change({type,id,revision:get(id).revision,confirmed:true,...props})
 t.after(()=>{db?.close();rmSync(dir,{recursive:true,force:true})})
 return {dir,file,restart,read,get,change,act,store:()=>db,close:()=>{db.close();db=null}}
}
test('Migration sur copie fictive avec une sauvegarde par version et réouverture',t=>{
 const {dir,file,restart,get}=fixture(t)
 const old=new DatabaseSync(file)
 try{
  for(let n=1;n<=8;n++)old.exec(readFileSync('src/main/db/00'+n+'.sql','utf8'))
  old.exec("INSERT INTO project(name,kind,status) VALUES('Fictif','Test','En cours')")
 }finally{old.close()}
 restart()
 restart()
 assert.equal(get().built,0)
 const copies=readdirSync(dir).filter(n=>n.includes('avant-v'))
 assert.equal(copies.length,2)
 for(const n of [9,10]){
  const db=new DatabaseSync(join(dir,copies.find(f=>f.includes('avant-v'+n+'-'))),{readOnly:true})
  try{
   assert.equal(db.prepare('PRAGMA user_version').get().user_version,n-1)
   assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
   assert.equal(db.prepare('SELECT name FROM project').get().name,'Fictif')
  }finally{db.close()}
 }
})

import {simulate} from '../src/main/capacity.mjs'
test('Capacité, limite, répartition des achats sans double emploi ni écriture',t=>{
 const {restart,change,act,read}=fixture(t)
 restart()
 change(project)
 change(project)
 change({type:'add',name:'Fictive',qty:5})
 act('boards',{boards:3})
 act('line',{part:1,qty:2})
 act('line',{part:1,qty:2},2)
 const before=read()
 const r=simulate(before).find(r=>r.id===1)
 assert.deepEqual([r.maximum,r.now,r.lines[0].missing,r.blockers],[2,2,1,['Fictive']])
 assert.deepEqual(simulate(before,[{part_id:1,qty:2}]).map(r=>r.now),[0,3])
 assert.deepEqual(simulate(before,[{part_id:1,qty:3}]).map(r=>r.now),[1,3])
 assert.deepEqual(read(),before)
 act('line',{label:'À associer',qty:1})
 assert.equal(simulate(read())[1].now,0)
 act('assembly',{mode:'absent',lines:[3]})
 assert.equal(simulate(read())[1].now,2)
})

import {alerts} from '../src/main/alerts.mjs'
test('Alerte sur stock libre des seules références actives, seuil nul explicite et pause',t=>{
 const {restart,read,change,act}=fixture(t)
 restart()
 change({type:'preference',key:'threshold',value:3})
 change({type:'add',name:'Fictive',qty:4})
 change({type:'add',name:'Inutilisée'})
 change({type:'add',name:'Seuil propre',qty:2,threshold:0})
 change(project)
 for(const part of [1,3])act('line',{part,qty:1})
 assert.deepEqual(read().parts.map(p=>p.alert),[false,false,true])
 change({type:'mute',id:1,days:1})
 assert.equal(read().parts[2].alert,false)
 assert.equal(alerts(read(),Date.now()+2*86400000).parts[2].alert,true)
 change({type:'move',id:1,delta:2,reason:'Essai'})
 act('project',{...project,status:'En pause'})
 assert.equal(read().parts[2].level,'Inutilisé')
 assert.throws(()=>change({type:'preference',key:'threshold',value:-1}))
})

import {purchaseCsv} from '../src/main/sheets.mjs'
test('Achats groupés avec marge, commande, réception unique, historique et CSV protégé',t=>{
 const {restart,read,change,act}=fixture(t)
 restart()
 change(project)
 change(project)
 change({type:'add',name:'=Fictif',qty:5,price:'0,40'})
 act('line',{part:1,qty:4})
 act('line',{part:1,qty:6},2)
 change({type:'preference',key:'margin',value:10})
 const [r]=read().purchases
 assert.deepEqual([r.need,r.held,r.qty,r.gains.length],[10,5,6,1])
 assert.match(purchaseCsv([r]),/"'=Fictif/)
 const buy=()=>change({type:'purchase',part:1,qty:6,price:'0,40',currency:'EUR',confirmed:true})
 const state=(id,status,confirmed=true)=>change({type:'purchase-state',id,status,price:'0,35',confirmed})
 state(buy(),'Annulé')
 const id=buy()
 assert.equal(read().purchases[0].qty,0)
 assert.throws(()=>state(id,'Reçu'))
 state(id,'Commandé')
 assert.throws(()=>state(id,'Reçu',false))
 state(id,'Reçu')
 assert.throws(()=>state(id,'Reçu'))
 restart()
 const {parts:[p],orders:[o]}=read()
 assert.deepEqual([p.qty,p.held,p.unit_micros,o.price,o.estimate],[11,10,350000,350000,400000])
 assert.equal(read().purchases[0].qty,0)
})

import {automatic} from '../src/main/automatic.mjs'
import {restoreDatabase} from '../src/main/backup.mjs'
import {writeFileSync} from 'node:fs'
test('Sauvegardes vérifiées, désactivation, rotation limitée et restauration locale',async t=>{
 const {dir,restart,change,store,close}=fixture(t)
 restart()
 change({type:'add',name:'Essai',qty:5})
 const manager=automatic(dir,()=>store().preference('backup'))
 await manager.run('start')
 assert.equal(manager.status().last,null)
 const value={start:true,close:true,keep:1,minutes:1}
 assert.throws(()=>change({type:'preference',key:'backup',value:{...value,keep:0}}))
 change({type:'preference',key:'backup',value})
 manager.schedule()
 manager.stop()
 await manager.run('start')
 const path=join(dir,'sauvegardes')
 writeFileSync(join(path,'manuel.tar.gz'),'Témoin')
 await manager.run('minutes')
 await manager.run('close')
 const {last,error}=manager.status()
 assert.equal(error,'')
 assert.equal(last.sha256.length,64)
 assert.deepEqual(readdirSync(path).sort(),[last.name,'manuel.tar.gz'])
 change({type:'move',id:1,delta:2,reason:'Essai'})
 close()
 await restoreDatabase(dir,join(path,last.name))
 const restored=openStore(join(dir,'atelier.sqlite'))
 try{assert.equal(restored.snapshot().parts[0].qty,5)}finally{restored.close()}
})

test('Lots partiels, refus du double débit, reprise et annulation ciblée même après transfert',t=>{
 const {restart,read,change,act,get}=fixture(t)
 restart()
 change(project)
 change({type:'add',name:'Fictive',qty:7,box:'A'})
 act('boards',{boards:4})
 act('line',{part:1,qty:2})
 assert.throws(()=>act('lot',{boards:4}))
 act('lot',{boards:2})
 assert.throws(()=>act('assemble'))
 assert.throws(()=>act('boards',{boards:1}))
 assert.throws(()=>act('drop',{line:1}))
 act('lot',{boards:1})
 restart()
 assert.equal(read().purchases[0].need,2)
 assert.equal(get().lines[0].missing,1)
 assert.equal(get().lots[1].items[0].qty,4)
 change({type:'edit',id:1,previous:read().parts[0],box:'B'})
 act('lot-cancel',{lot:1})
 assert.throws(()=>act('lot-cancel',{lot:1}))
 const [p]=read().parts
 assert.deepEqual([p.qty,p.held,get().built,get().lines[0].consumed],[5,5,1,2])
 assert.ok(get().lots[1].cancelled_at)
 act('lot-cancel',{lot:2})
 assert.equal(read().parts[0].qty,7)
})

test('Montage guidé, journal persistant, signalement, reprise et confirmation unique',t=>{
 const {restart,read,change,act,get}=fixture(t)
 restart()
 change(project)
 for(const i of [1,2]){
  change({type:'add',name:'Fictive '+i,qty:i})
  act('line',{part:i,qty:2,designators:'R'+i})
 }
 const step=(action,opts={})=>act('guide',{action,card:1,cursor:get().guide?.cursor,...opts})
 assert.throws(()=>step('Démarrer'))
 change({type:'move',id:1,delta:1,reason:'Essai'})
 step('Démarrer')
 step('Ignorer')
 step('Précédent')
 step('Problème',{note:'Contrôle fictif'})
 step('Posé')
 assert.throws(()=>step('Confirmer'))
 assert.throws(()=>act('lot',{boards:1}))
 restart()
 assert.equal(get().guide.cursor,1)
 step('Posé')
 assert.throws(()=>step('Confirmer',{confirmed:false}))
 assert.deepEqual(read().parts.map(p=>p.qty),[2,2])
 step('Confirmer')
 assert.equal(get().guide,null)
 assert.equal(get().guideLog.length,7)
 assert.deepEqual(read().parts.map(p=>p.qty),[0,0])
 assert.throws(()=>step('Confirmer'))
})

import {scan,qr} from '../src/main/qr.mjs'
test('QR de référence et de case, lecture clavier, décodage du contenu et parité indépendante',()=>{
 for(const code of ['ATP1','ATE1000000000']){
  const matrix=qr(code)
  assert.equal(scan(code.toLowerCase()+'\r').part,code==='ATP1')
  let stream=''
  for(const [i,x] of [20,18,16,14,12,10,8,5,3,1].entries()){
   for(let j=0;j<21;j++){
    const y=i%2?j:20-j
    for(const c of [x,x-1]){
     if(y===6||c<=8&&(y<=8||y>=13)||c>=13&&y<=8)continue
     stream+=matrix[y][c]^Number((c+y)%2===0)
    }
   }
  }
  assert.equal(stream.length,208)
  assert.equal(parseInt(stream.slice(0,4),2),4)
  assert.equal(parseInt(stream.slice(4,12),2),code.length)
  assert.equal(stream.slice(12,12+8*code.length).match(/.{8}/g).map(s=>String.fromCharCode(parseInt(s,2))).join(''),code)
  for(let exponent=0;exponent<7;exponent++){
   let residue=0
   for(const byte of stream.match(/.{8}/g)){
    for(let n=0;n<exponent;n++)residue=residue>=128?(residue*2)^285:residue*2
    residue^=parseInt(byte,2)
   }
   assert.equal(residue,0)
  }
 }
 assert.throws(()=>scan('ATE0'))
 assert.throws(()=>qr('https://exemple.invalid'))
})

test('Kit avec marge, réservation protégée, duplication, consommation et restitution unique',t=>{
 const {restart,read,change}=fixture(t)
 restart()
 change(project)
 change({type:'add',name:'Pièce fictive',qty:5})
 change({type:'kit',action:'Créer',name:'Essai',category:'Tests',description:'Fictif',margin:25,projects:[1],items:[{part_id:1,qty:4}]})
 const act=(action,id=1)=>change({type:'kit',action,id,name:'Copie',confirmed:true,revision:read().kits.find(k=>k.id===id).revision})
 act('Préparer')
 assert.equal(read().parts[0].held,5)
 assert.throws(()=>change({type:'move',id:1,delta:-1,reason:'Essai'}))
 act('Dupliquer')
 assert.deepEqual(read().kits[0].projects,[1])
 assert.throws(()=>act('Préparer',2))
 act('Consommer')
 restart()
 assert.equal(read().parts[0].qty,0)
 act('Restituer')
 assert.throws(()=>act('Restituer'))
 assert.equal(read().parts[0].qty,5)
 act('Préparer')
 act('Restituer')
 assert.equal(read().parts[0].held,0)
})

test('Mesures sur fiche, carte ou projet, photo, unité, numéro et conformité',t=>{
 const {restart,read,change,store}=fixture(t)
 restart()
 change(project)
 change({type:'add',name:'Fictive'})
 const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
 const input={type:'measurement',part:1,kind:'Température',unit:'°C',measured:'-5,2',expected:'-5',conforms:false,instrument:'Fictif',taken:'2026-03-04',note:'Essai',photo}
 const id=change(input)
 change({...input,part:null,project:1,card:1})
 change({...input,part:null,project:1})
 assert.throws(()=>change({...input,unit:'A'}))
 assert.throws(()=>change({...input,part:null,project:1,card:2}))
 restart()
 assert.equal(read().measurements.length,3)
 assert.equal(read().measurements[0].measured,-5.2)
 assert.equal(store().readingPhoto(id),photo)
})

import {backupDatabase} from '../src/main/backup.mjs'
test('Documents multiples, refus de chemin et PDF invalide, restauration des octets',async t=>{
 const {dir,restart,change,store,read,close}=fixture(t)
 restart()
 change({type:'add',name:'Fictive'})
 const content='%PDF-1.4\n%Essai fictif\n%%EOF'
 const doc={type:'technical',part:1,kind:'Fiche technique',name:'fiche.pdf',note:'',data:Buffer.from(content).toString('base64'),confirmed:true}
 const id=change(doc)
 change({...doc,kind:'Brochage',name:'Essai',note:'Numéro fictif',data:''})
 assert.throws(()=>change({...doc,name:'../f.pdf'}))
 assert.throws(()=>change({...doc,data:'QQ=='}))
 const archive=join(dir,'essai.tar.gz')
 await backupDatabase(dir,archive)
 change({...doc,name:'autre.pdf'})
 close()
 await restoreDatabase(dir,archive)
 restart()
 assert.equal(read().documents.length,2)
 assert.equal(Buffer.from(store().technical(id).data).toString(),content)
})

import {duplicates} from '../src/main/matching.mjs'
test('Doublons SI et fabricants, conflits visibles et revue sans fusion',t=>{
 const {restart,read,change}=fixture(t)
 restart()
 for(const value of ['4k7','4700 Ω'])change({type:'add',category:'Résistances',value,maker:'Fictif',mpn:'FX-1',footprint:value==='4k7'?'0603':'0805',attributes:{Tolérance:'5 %'}})
 const list=()=>duplicates(read().parts,read().reviews)
 const [r]=list()
 assert.ok(['valeur','unité','MPN','fabricant','tolérance'].every(k=>r.reasons.includes(k)))
 assert.deepEqual(r.differences,['boîtier'])
 change({type:'review',first:1,second:2,versions:[1,1],decision:'Distinctes'})
 restart()
 assert.equal(list()[0].decision,'Distinctes')
 assert.equal(read().parts.length,2)
 change({type:'edit',id:2,previous:read().parts[0],footprint:'0603'})
 assert.equal(list()[0].decision,undefined)
})

import {suggest} from '../src/main/matching.mjs'
test('Équivalences en stock, série, parallèle, quantité libre et absence de substitution implicite',t=>{
 const {restart,read,change}=fixture(t)
 restart()
 for(const value of ['1k','500','2k','990','4k7'])change({type:'add',category:'Résistances',value,qty:2})
 const before=read()
 const result=suggest(before.parts,before.parts.at(-1))
 assert.ok(result.some(r=>r.reason.startsWith('En série')))
 assert.ok(result.some(r=>r.reason.startsWith('En parallèle')))
 assert.ok(result.some(r=>r.items[0].si===990))
 assert.deepEqual(read(),before)
 const spare=before.parts.find(p=>p.si===500)
 spare.held=1
 assert.ok(!suggest(before.parts,before.parts.at(-1)).some(r=>r.items.includes(spare)))
})

test('Statistiques intégrales, dates, mouvements hors transferts et dépenses en millionièmes',t=>{
 const {restart,read,store,change,act}=fixture(t)
 restart()
 change(project)
 change({type:'add',name:'Pièce fictive',qty:5,price:'1'})
 act('boards',{boards:2})
 act('line',{part:1,qty:2})
 act('lot',{boards:1})
 change({type:'edit',id:1,previous:read().parts[0],box:'B'})
 change({type:'purchase',part:1,qty:3,price:'0,1',currency:'EUR',confirmed:true})
 for(const status of ['Commandé','Reçu'])change({type:'purchase-state',id:1,status,price:'0,1',confirmed:true})
 const r=store().statistics()
 assert.deepEqual([r.boards,r.active,r.incoming,r.outgoing,r.stock[0][1],r.used[0][1]],[1,1,8,2,6,2])
 assert.deepEqual(r.value,[['EUR',600000n]])
 assert.equal(r.spending[0][1],300000n)
 assert.equal(store().statistics('','2000-01-01').spending.length,0)
 act('lot-cancel',{lot:1})
 assert.equal(store().statistics().used.length,0)
})

test('Multi-emplacement, transfert partiel, sorties réparties, historique et annulation',t=>{
 const {restart,read,change,act}=fixture(t)
 restart()
 change({type:'storage',name:'Boîte fictive',cells:2,kind:'Casier'})
 change({type:'add',name:'Témoin',qty:5,box:'Boîte fictive',slot:'1'})
 change(project)
 act('line',{part:1,qty:4})
 const op={type:'relocate',id:1,from:1,to:2,qty:3,previous:5,confirmed:true}
 change(op)
 assert.throws(()=>change(op))
 assert.deepEqual(read().parts[0].bins.map(b=>b.qty),[2,3])
 act('assemble')
 assert.equal(read().parts[0].qty,1)
 act('undo')
 assert.equal(read().parts[0].qty,5)
 assert.equal(read().parts[0].held,4)
 assert.ok(read().history.some(r=>r.reason.startsWith('Transfert vers')))
})

import {diagram} from '../src/main/diagram.mjs'
test('Circuit illustratif, légende, sens, animation facultative et intensité',()=>{
 const lines=[{id:1,label:'R1'},{id:2,label:'R2'},{id:3,assembly:'absent'}]
 const d=diagram(lines)
 assert.equal(d.animate,false)
 assert.match(d.notice,/sans simulation/)
 assert.equal(d.components.length,2)
 const other=diagram(lines,{intensity:3,reverse:true,mode:'animé'})
 assert.equal(other.animate,true)
 assert.notEqual(d.path,other.path)
 assert.ok(other.duration<d.duration&&other.width>d.width)
 assert.equal(diagram(lines,{mode:'masqué'}).visible,false)
})

test('Bilan partiel, pièces non débitées, documents conservés et réouverture sans double mouvement',t=>{
 const {restart,read,change,act,get}=fixture(t)
 restart()
 change(project)
 change({type:'add',name:'Fictive',qty:5})
 act('boards',{boards:3})
 act('line',{part:1,qty:2})
 act('attachment-add',{name:'plan.kicad_pcb',data:Buffer.from('Fictif').toString('base64')})
 act('lot',{boards:1})
 act('close-project',{cost:'9,30',currency:'EUR',notes:'Arrêt fictif'})
 restart()
 assert.equal(read().parts[0].held,0)
 const s=get().reports[0].summary
 assert.deepEqual([s.built,s.cost,s.files[0].name,s.items[0].missing,s.items[0].released,s.items[0].consumed],[1,9300000,'plan.kicad_pcb',1,3,2])
 assert.throws(()=>act('lot',{boards:1}))
 act('reopen')
 assert.equal(read().parts[0].held,3)
 assert.equal(read().parts[0].qty,3)
 assert.ok(get().reports[0].reopened_at)
 assert.throws(()=>act('reopen'))
})

import {shortcut,shortcuts} from '../src/renderer/shortcuts.mjs'
test('Neuf raccourcis distincts sans double action ni interception de saisie',()=>{
 const keys=new Set()
 for(const [key,action] of shortcuts){
  keys.add(key)
  const event={key,ctrlKey:true}
  assert.equal(shortcut(event),action)
  assert.equal(shortcut(event,true),action==='search'?action:undefined)
  assert.equal(shortcut(event,false,true),undefined)
  assert.equal(shortcut({...event,repeat:true}),undefined)
  assert.equal(shortcut({key}),undefined)
 }
 assert.equal(keys.size,9)
})

import {manualGroups} from '../src/main/capacity.mjs'
test('Anciennes lignes séparées regroupées par référence avec repères conservés',()=>{
 const groups=manualGroups(['R1','R2'].map((designators,i)=>({assembly:'manuel',id:i+1,part_id:1,per_card:1,qty:2,reserved:1,designators})))
 assert.deepEqual(groups.map(l=>[l.designators,l.per_card,l.reserved]),[['R1, R2',2,2]])
})
test('Entrée en cours sans stock complet, priorité des réservations et bilan de fin classique',t=>{
 const {restart,read,change,act,get}=fixture(t)
 restart()
 change({...project,status:'Prévu'})
 change({...project,status:'Prévu'})
 change({type:'add',name:'Fictive',qty:1})
 act('line',{part:1,qty:2})
 act('line',{part:1,qty:3},2)
 act('start-planning',{},2)
 assert.equal(read().purchases[0].qty,4)
 change({type:'move',id:1,delta:4,reason:'Essai'})
 act('activate',{},2)
 act('finish',{cost:'1,10'},2)
 assert.equal(get(2).reports[0].summary.cost,1100000)
 act('reopen',{},2)
 assert.equal(read().parts[0].qty,2)
 assert.throws(()=>act('lot',{boards:1},2))
})
test('Un second envoi du même lot au même numéro de révision est refusé',t=>{
 const {restart,change,act,get,read}=fixture(t)
 restart()
 change(project)
 change({type:'add',name:'Fictive',qty:6})
 act('boards',{boards:3})
 act('line',{part:1,qty:2})
 const revision=get().revision
 act('lot',{boards:1,revision})
 assert.throws(()=>act('lot',{boards:1,revision}))
 assert.equal(read().parts[0].qty,4)
})
