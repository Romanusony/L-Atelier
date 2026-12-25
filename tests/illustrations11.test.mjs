import test from 'node:test'
import assert from 'node:assert/strict'
import {partImage,visibleBands} from '../src/main/illustrations.mjs'
import {connector,pitches} from '../src/main/connectors.mjs'
import {openStore} from '../src/main/store.mjs'

test('Anneaux de valeur sans tolérance, saisie rapide et anciennes fiches',()=>{
 const part={category:'Résistances',name:'Résistance 10 kΩ'}
 assert.deepEqual(visibleBands(part),['marron','noir','orange','?'])
 assert.deepEqual(visibleBands({si:4700}),['jaune','violet','rouge','?'])
 assert.deepEqual(visibleBands({value:'10k',attributes:{Tolérance:'5 %'}}),['marron','noir','orange','or'])
 assert.deepEqual(visibleBands({value:'inconnu'}),[])
 assert.deepEqual(visibleBands({...part,mounting:'smd'}),[])
 const svg=decodeURIComponent(partImage(part))
 for(const color of ['#803d23','#151618','#f8881f'])assert.ok(svg.includes(color))
 assert.ok(!svg.includes('#c49724'))
})
test('JST reconnues par référence, boîtier ou nom, contacts et genre',()=>{
 for(const [mpn,series,pins,female] of [['B3B-XH-A','XH',3,false],['PHR-2','PH',2,true],['BM06B-SRSS-TB','SH',6,false],['GHR-04V-S','GH',4,true],['B4P-VH','VH',4,false],['SYR-02T','RCY',2,true]]){
  assert.deepEqual(connector({mpn}),{series,pins,female,pitch:pitches[series]})
  const svg=decodeURIComponent(partImage({category:'Connecteurs',mpn}))
  assert.equal(svg.split('class="contact"').length-1,pins)
 }
 assert.equal(connector({footprint:'JST_XH_1x04_P2.50mm'}).pins,4)
 assert.equal(connector({name:'JST PH 3 broches'}).pins,3)
 assert.equal(connector({attributes:{Pas:'2,5 mm'}}),null)
})
test('Création JST sans nom, mise à jour et conservation de la série',t=>{
 const db=openStore(':memory:')
 t.after(()=>db.close())
 const attributes={'Série JST':'XH','Nombre de contacts':'2',Genre:'Femelle'}
 const id=db.change({type:'add',category:'Connecteurs',attributes})
 const previous=db.snapshot().parts[0]
 assert.match(previous.name,/JST XH 2/)
 db.change({type:'edit',id,previous,attributes:{...attributes,'Nombre de contacts':'5'}})
 const part=db.snapshot().parts[0]
 assert.equal(connector(part).pins,5)
 assert.notEqual(partImage(part),partImage(previous))
})
