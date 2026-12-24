import test from 'node:test'
import assert from 'node:assert/strict'
import {openStore} from '../src/main/store.mjs'
import {standard,mountings,inventory,place,locationsFor,formFields} from '../src/main/components.mjs'
import {illustration,partImage} from '../src/main/illustrations.mjs'

function setup(t){
 const db=openStore(':memory:')
 t.after(()=>db.close())
 const read=()=>db.snapshot().parts[0]
 const edit=props=>db.change({type:'edit',id:read().id,previous:read(),...props})
 return {db,read,edit}
}
test('Rangement facultatif, attribution, déplacement, retrait et recherche',t=>{
 const {db,edit,read}=setup(t)
 db.change({type:'add',name:'Zêta',qty:7,mpn:'FX-01'})
 assert.equal(place(read()),'Non rangé')
 assert.equal(db.snapshot().locations.length,0)
 edit({box:'Établi',drawer:'12'})
 const first=read()
 edit({box:'X',drawer:'4'})
 assert.throws(()=>edit({previous:first,box:'Y'}),/modifiée/)
 assert.equal(locationsFor(db.snapshot().locations,'etab 12')[0].id,first.location)
 edit({box:'',drawer:'',slot:''})
 assert.equal(read().qty,7)
 db.change({type:'move',id:1,delta:-6,reason:'Essai'})
 db.change({type:'add',name:'Alpha',box:'X',drawer:'4',mounting:'na',category:'Écrans',qty:3})
 const rows=db.snapshot().parts
 assert.equal(inventory(rows,{location:null,query:'zeta fx-0',mounting:''}).length,1)
 assert.equal(inventory(rows,{location:rows[0].location,category:'Écrans',mounting:'na'}).length,1)
 assert.equal(inventory(rows,{sort:'qty'})[0].name,'Zêta')
 assert.equal(inventory(rows,{sort:'alpha'})[0].name,'Alpha')
 assert.equal(inventory(rows,{sort:'-qty'})[0].qty,3)
})
test('Chaque montage est indépendant de la catégorie et les attributs sont facultatifs',t=>{
 const {db,edit,read}=setup(t)
 assert.equal(standard.length,22)
 assert.equal(new Set(standard.map(c=>illustration(c))).size,22)
 for(const category of standard){
  db.change({type:'add',name:'Essai',category})
  for(const mounting of Object.keys(mountings)){
   edit({mounting})
   assert.equal(read().mounting,mounting)
   assert.equal(read().category,category)
  }
 }
 for(const i of [0,1,2,6])assert.notEqual(illustration(standard[i],'tht'),illustration(standard[i],'smd'))
 edit({category:'Résistances',attributes:{'Valeur (Ω)':'220'}})
 assert.equal(read().attributes['Valeur (Ω)'],'220')
 assert.throws(()=>edit({attributes:{Couleur:'bleu'}}))
 assert.throws(()=>edit({mounting:'DIP'}))
 assert.ok(formFields('Microcontrôleurs').extra.includes('Mémoire'))
 assert.ok(formFields(standard[3]).extra.includes('Connexion USB'))
})
test('Photos locales, catégories personnalisées et conservation en corbeille',t=>{
 const {db,edit,read}=setup(t)
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
 db.change({type:'category-add',name:'Essais',image:png})
 db.change({type:'add',category:'Essais',name:'Prototype',qty:2})
 assert.equal(partImage(read(),db.snapshot().categories),png)
 edit({photo:png})
 assert.throws(()=>edit({photo:'https://example.invalid/test.png'}))
 edit({photo:null})
 assert.ok(!read().photo)
 db.change({type:'category-edit',previous:'Essais',name:'Série',image:''})
 assert.equal(read().category,'Série')
 db.change({type:'remove',id:1,qty:2})
 db.change({type:'category-remove',previous:'Série'})
 db.change({type:'restore',id:1})
 assert.equal(read().category,'Autres')
 assert.equal(read().qty,2)
 assert.throws(()=>db.change({type:'category-remove',previous:'LED'}))
})

test('Une recherche de casier distingue la lettre du nom commun',()=>{
 const rows=['A','B'].map(letter=>({box:'Casier '+letter,drawer:'02',slot:''}))
 assert.deepEqual(locationsFor(rows,'casier a'),[rows[0]])
 assert.deepEqual(locationsFor(rows,'B 02'),[rows[1]])
})

test('Stripboard sans taille puis dimensions en millimètres et pas décimal',t=>{
 const {db,edit,read}=setup(t)
 db.change({type:'add',name:'Plaque de test',category:'Stripboard'})
 assert.deepEqual(read().attributes,{})
 const attributes={'Longueur (mm)':'100','Largeur (mm)':'70,5','Pas des trous (mm)':'2.54','Type de pistes':'Bandes'}
 edit({attributes})
 for(const value of ['0','-1','abc','20 mm'])assert.throws(()=>edit({attributes:{'Largeur (mm)':value}}),/positif/)
 assert.deepEqual(read().attributes,attributes)
})
