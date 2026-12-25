import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {deflateRawSync,crc32} from 'node:zlib'
import {openStore} from '../src/main/store.mjs'
import {budget,money} from '../src/main/budget.mjs'
import {bands,partImage} from '../src/main/illustrations.mjs'
import {decode,checkGerber,classify} from '../src/main/imports.mjs'
import {hints} from '../src/main/pdf.mjs'

const project={type:'project',name:'Carte fictive',kind:'Test',description:'',notes:'',image:'',start:'',due:'',status:'Prévu',priority:'Normale'}
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'atelier-essai-')),path=join(dir,'atelier.sqlite')
 let db=openStore(path)
 t.after(()=>{db.close();rmSync(dir,{recursive:true})})
 db.change(project)
 const get=(id=1)=>db.snapshot().projects.find(p=>p.id===id)
 return {dir,get,change:a=>db.change(a),read:()=>db.snapshot(),restart(){db.close();db=openStore(path)},
  act:(type,a={},id=1)=>db.change({type,id,confirmed:true,revision:get(id).revision,...a}),pack:()=>db.fabrication(1)}
}
test('Réservation partielle, modifications, libération, recomplètement et reprise',t=>{
 const {change,read,act,restart,get}=setup(t)
 change({type:'add',name:'A',qty:5})
 change({type:'add',name:'B',qty:3})
 change(project)
 act('line',{part:1,qty:4})
 act('line',{part:1,qty:4},2)
 assert.equal(get(2).lines[0].missing,3)
 act('line',{line:1,part:1,qty:2})
 assert.equal(get(2).lines[0].reserved,3)
 act('line',{line:1,part:1,qty:8})
 assert.equal(get().lines[0].reserved,2)
 act('line',{line:1,part:2,qty:1})
 act('line',{part:1,qty:4})
 restart()
 assert.deepEqual(read().parts.map(p=>[p.qty,p.held]),[[3,1],[5,5]])
 assert.equal(get(2).lines[0].reserved,4)
 act('drop',{line:2},2)
 assert.equal(read().parts[1].held,4)
 act('assemble')
 assert.deepEqual(get().lines.map(l=>l.consumed),[1,4])
 assert.equal(read().parts[1].qty,1)
})
test('Actions et sous-actions, changement de parent et ordre persistants',t=>{
 const {act,get,restart}=setup(t)
 for(const title of ['A','B'])act('task',{title})
 for(const title of ['x','y'])act('task',{title,parent:1})
 act('task',{task:2,position:0,title:'Deux',description:'Plan'})
 act('task',{task:4,position:0})
 assert.deepEqual(get().tasks.filter(r=>r.parent).map(r=>r.title),['y','x'])
 act('task',{task:4,parent:2,title:'Test',description:'Suite',done:true})
 assert.throws(()=>act('task',{task:2,parent:4}))
 restart()
 assert.equal(get().progress,25)
 assert.deepEqual(get().tasks.filter(r=>!r.parent).map(r=>r.title),['Deux','A'])
 assert.equal(get().tasks.find(r=>r.id===4).description,'Suite')
 act('task',{task:2,remove:true})
 assert.deepEqual(get().tasks.map(r=>r.title),['A','x'])
})
test('CSV Windows et UTF-8, BOM, placement, fabrication, sélection JLCPCB',t=>{
 const {act,dir,get,change,read,restart,pack}=setup(t)
 const path=join(dir,'fictif.csv')
 writeFileSync(path,'Nom;Catégorie;Référence;Quantité;Valeur;Empreinte;JLCPCB Part #;Prix unitaire\nEssai;Résistances;FICT;5;10k;0603;C123;0,0123','latin1')
 change({type:'inventory-import',text:decode(readFileSync(path)),confirmed:true})
 assert.deepEqual([read().parts[0].unit_micros,read().parts[0].si],[12300,10000])
 act('import',{text:'Comment,Designator,Footprint,LCSC Part #\n10k,"R1,R2",0603,C123\n100n,C1,0805,C456'})
 assert.equal(get().lines[0].qty,2)
 assert.throws(()=>act('assembly',{lines:[1],mode:'jlc'}))
 act('assembly',{lines:[1],compatible:true,mode:'jlc'})
 act('assembly',{lines:[2],mode:'absent'})
 act('board-csv',{text:'PCB;Layers;Width\nFICT;2;40'})
 assert.match(get().pcb.fabrication,/couches · 2/)
 const placement='Designator,Mid X,Mid Y,Layer,Rotation\nR1,1,1,Top,90\nR2,1,2,Top,0\nC1,2,3,Bottom,45'
 assert.equal(classify(placement),'placement')
 for(const [role,name,text] of [['gerber','cuivre.gtl','%MOMM*%M02*'],['placement','CPL.csv',placement]]){
  act('attachment-add',{role,name,data:Buffer.from(text).toString('base64')})
 }
 restart()
 assert.equal(read().parts[0].held,0)
 assert.deepEqual(get().lines.map(l=>l.assembly),['jlc','absent'])
 const files=pack().files
 assert.equal(files.length,3)
 for(const f of files.slice(1)){
  assert.match(f.data.toString(),/R2/)
  assert.doesNotMatch(f.data.toString(),/"C1"/)
 }
})
test('Prix spécifiques, PDF, devises, dédoublonnage et coût par carte',t=>{
 const {act,get,change,read,restart}=setup(t)
 change({type:'add',name:'Fictif',qty:10,price:'0,0123'})
 act('line',{part:1,qty:5})
 assert.equal(money(budget(get()).totals[0].value),'0,0615')
 act('price',{line:1,price:'0,009'})
 act('costs',{currency:'EUR',boards:2,pcb:'5',assembly:'3',shipping:'2',tax:'1',other:'0,50'})
 const data=Buffer.from('%PDF-1.4\nstream\n(Invoice Date: 2026-03-02) (Grand Total: EUR 9.80)\nendstream\n%%EOF').toString('base64')
 const bill={name:'test.pdf',data,number:'TEST',price:'9,80',currency:'EUR',issued:'2026-03-02',covers:['pcb','assembly','shipping']}
 assert.deepEqual(hints(data),{issued:bill.issued,amount:9800000,currency:'EUR'})
 act('invoice',bill)
 assert.throws(()=>act('invoice',{...bill,number:'Autre'}))
 const other={...bill,data:Buffer.from('%PDF-1.4\n%Fictif\n%%EOF').toString('base64'),currency:'USD',covers:[]}
 assert.throws(()=>act('invoice',other))
 act('invoice',{...other,number:'TEST-2'})
 restart()
 assert.equal(get().lines[0].price,9000)
 assert.equal(read().parts[0].unit_micros,12300)
 assert.deepEqual(budget(get()).totals.map(r=>[money(r.value),money(r.each)]),[['11,39','5,695'],['9,80','4,90']])
 act('invoice',{...bill,invoice:1,price:'10'})
 act('invoice',{invoice:2,remove:true})
 assert.equal(get().attachments.length,1)
 act('price',{line:1,price:''})
 assert.equal(get().lines[0].price,12300)
 assert.equal(money(budget(get()).totals[0].value),'11,623')
})
test('LED, CMS et codes de résistances exacts de trois à six bandes',()=>{
 const led=Couleur=>decodeURIComponent(partImage({category:'LED',attributes:{Couleur}}))
 assert.match(led('Bleue'),/#1768fc/)
 assert.notEqual(led('Rouge'),led('Bleue'))
 assert.match(led('RGB'),/linearGradient/)
 for(const [value,multiplier] of [['100','marron'],['1k','rouge'],['10k','orange'],['100 kΩ','jaune'],['1M','vert']]){
  assert.deepEqual(bands({value,attributes:{Tolérance:'±5 %'}}),['marron','noir',multiplier,'or'])
 }
 assert.equal(bands({value:'4k7',attributes:{Bandes:'3'}}).length,3)
 assert.deepEqual(bands({value:'4k7',attributes:{Bandes:'5',Tolérance:'1%'}}),['jaune','violet','noir','marron','marron'])
 assert.equal(bands({value:'4k7',attributes:{Bandes:'6',Tolérance:'1%','Coefficient (ppm/K)':'50'}}).at(-1),'rouge')
 assert.deepEqual(bands({value:'10k'}),[])
 assert.match(decodeURIComponent(partImage({category:'Résistances',mounting:'smd',attributes:{'Marquage CMS':'103'}})),/>103</)
})
test('Gerber ZIP compressé, CRC, fichier incompatible et archive tronquée',t=>{
 const {dir}=setup(t)
 const name=Buffer.from('test.gbr'),data=Buffer.from('%FSLAX46Y46*%\n%MOMM*%\nM02*')
 const compressed=deflateRawSync(data),local=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22)
 local.writeUInt32LE(0x04034b50);local.writeUInt16LE(8,8);local.writeUInt32LE(crc32(data),14)
 local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(name.length,26)
 central.writeUInt32LE(0x02014b50);local.copy(central,6,4,30)
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10)
 end.writeUInt32LE(central.length+name.length,12);end.writeUInt32LE(local.length+name.length+compressed.length,16)
 const path=join(dir,'carte.zip')
 writeFileSync(path,Buffer.concat([local,name,compressed,central,name,end]))
 const file=readFileSync(path)
 checkGerber(path,file)
 assert.throws(()=>checkGerber(path,file.subarray(0,20)))
 file[local.length+name.length+3]^=8
 assert.throws(()=>checkGerber(path,file))
 assert.throws(()=>checkGerber('test.gbr',Buffer.from('Référence,Quantité')))
})

test('Total du projet avec pièces manuelles, pose JLCPCB et facture partielle',t=>{
 const {act,get,restart}=setup(t)
 act('import',{text:'nom;quantite;prix\nManuel;5;0,0123\nUsine;2;1,20\nOption;8;5'})
 act('assembly',{lines:[2],mode:'jlc',compatible:true})
 act('assembly',{lines:[3],mode:'absent'})
 act('costs',{currency:'EUR',boards:2,pcb:'5',shipping:'2'})
 assert.equal(money(budget(get()).totals[0].value),'11,923')
 const data=Buffer.from('%PDF-1.4\n%Fictif\n%%EOF').toString('base64')
 const bill={name:'test.pdf',data,number:'TEST',price:'8',currency:'EUR',issued:'2026-03-02',covers:['pcb','jlcParts']}
 act('invoice',bill)
 restart()
 const total=budget(get()).totals[0]
 assert.deepEqual([total.components,total.jlc,total.value,total.each],[123000n,10000000n,10123000n,5061500n])
 act('invoice',{...bill,invoice:1,covers:['pcb','components']})
 assert.deepEqual(budget(get()).totals[0],total)
 const legacy=get()
 legacy.invoices[0].covers=['pcb','components']
 assert.deepEqual(budget(legacy).totals[0],total)
 legacy.lines[0].price=null
 assert.equal(budget(legacy).missing,1)
})
test('Les prix absents sont signalés et les tarifs de la fiche ne remplacent pas les dérogations',t=>{
 const {act,get,change,read}=setup(t)
 change({type:'add',name:'Test',qty:3})
 act('line',{part:1,qty:3})
 assert.equal(budget(get()).missing,1)
 const edit=price=>change({type:'edit',id:1,previous:read().parts[0],price})
 edit('0,20')
 assert.equal(budget(get()).totals[0].value,600000n)
 act('price',{line:1,price:'0,10'})
 edit('0,30')
 assert.equal(budget(get()).totals[0].value,300000n)
 act('price',{line:1,price:''})
 assert.equal(budget(get()).totals[0].value,900000n)
 act('archive')
 edit('0,60')
 assert.equal(budget(get()).totals[0].value,900000n)
 act('archive')
 assert.equal(budget(get()).totals[0].value,1800000n)
 act('assemble')
 edit('0,90')
 assert.equal(budget(get()).totals[0].value,1800000n)
})

test('Nombre de cartes, prix avant assemblage et réservation sans cumul',t=>{
 const {change,act,get,read,restart}=setup(t)
 change({type:'add',name:'Pièce fictive',qty:10,price:'0,50'})
 act('line',{part:1,qty:3})
 act('costs',{currency:'EUR',boards:4,shipping:'2'})
 const line=()=>get().lines[0]
 assert.deepEqual([line().per_card,line().qty,line().reserved,line().missing],[3,12,10,2])
 assert.equal(budget(get()).totals[0].value,8000000n)
 assert.equal(read().parts[0].qty,10)
 act('boards',{boards:2})
 act('boards',{boards:2})
 restart()
 assert.deepEqual([line().qty,line().reserved,read().parts[0].held],[6,6,6])
 act('line',{line:1,part:1,qty:2,price:'0,25',currency:'EUR'})
 act('boards',{boards:3})
 assert.equal(line().qty,6)
 assert.equal(budget(get()).totals[0].value,3500000n)
 assert.throws(()=>act('boards',{boards:999999999}))
 act('assemble')
 assert.equal(read().parts[0].qty,4)
 assert.throws(()=>act('boards',{boards:2}))
 assert.equal(budget(get()).totals[0].value,3500000n)
})
test('Import par carte, projection avant montage et réimport sans double multiplication',async t=>{
 const {act,get}=setup(t)
 const {exportBom}=await import('../src/main/projects.mjs')
 act('boards',{boards:3})
 act('import',{text:'nom;quantite;prix\nTest;2;0,35'})
 assert.equal(get().lines[0].qty,6)
 assert.equal(budget(get()).totals[0].value,2100000n)
 const text=exportBom(get().lines)
 act('drop',{line:1})
 act('import',{text})
 assert.equal(get().lines[0].qty,6)
})
