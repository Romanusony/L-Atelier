import test from 'node:test'
import assert from 'node:assert/strict'
import {openStore} from '../src/main/store.mjs'
import {seed} from '../src/main/demo.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('Une sortie excessive et une fiche invalide ne modifient pas les données', t=>{
 const db=openStore(':memory:')
 t.after(()=>db.close())
 seed(db)
 const before=db.snapshot()
 assert.equal(before.parts[0].qty,7)
 assert.throws(()=>db.change({type:'move',id:9,delta:-8,reason:'Essai'}),/insuffisant/)
 assert.throws(()=>db.change({...before.parts[0],type:'add',qty:-1}),/invalide/)
 assert.deepEqual(db.snapshot(),before)
})
test('Persistance des références sans stock et des entrées après réouverture',t=>{
 const dir=mkdtempSync(join(tmpdir(),'atelier-test-'))
 const file=join(dir,'test.sqlite')
 let db=openStore(file)
 t.after(()=>{db.close();rmSync(dir,{recursive:true})})
 const id=db.change({type:'add',name:'R1',category:'Résistance',mpn:'',lcsc:'',maker:'',footprint:'',box:'A',drawer:'1',slot:'',qty:0,threshold:3})
 assert.equal(db.snapshot().parts[0].qty,0)
 db.change({type:'move',id,delta:4,reason:'Réception'})
 db.close()
 db=openStore(file)
 assert.equal(db.snapshot().parts[0].qty,4)
 assert.equal(db.snapshot().history.length,1)
 db.change({type:'remove',id,qty:4})
 db.close()
 db=openStore(file)
 assert.equal(db.snapshot().parts.length,0)
 assert.equal(db.snapshot().trash[0].qty,4)
 db.change({type:'restore',id})
 assert.equal(db.snapshot().parts[0].qty,4)
})
test('La corbeille préserve le journal et interdit les mouvements sur les fiches retirées',t=>{
 const db=openStore(':memory:')
 t.after(()=>db.close())
 seed(db)
 const before=db.snapshot()
 for(const {id,qty} of before.parts){
  assert.throws(()=>db.change({type:'remove',id,qty:qty+1}))
  db.change({type:'remove',id,qty})
  assert.throws(()=>db.change({type:'move',id,delta:1,reason:'Essai'}),/corbeille/)
 }
 assert.equal(db.snapshot().parts.length,0)
 assert.deepEqual(db.snapshot().history,before.history)
 for(const {id} of before.parts) db.change({type:'restore',id})
 assert.deepEqual(db.snapshot(),before)
})
