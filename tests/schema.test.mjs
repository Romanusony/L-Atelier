import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'

function setup(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync(new URL('../src/main/db/001.sql',import.meta.url),'utf8'))
  db.exec(`INSERT INTO part(id,name,category) VALUES(1,'10 kΩ','Résistance');
    INSERT INTO location VALUES(1,'A','1','1'),(2,'A','1','2');
    INSERT INTO project VALUES(1,'Démo','PCB',NULL,'Brouillon');
    INSERT INTO movement(part_id,location_id,delta,reason,operation_key) VALUES(1,1,5,'entrée','a');`)
  return db
}
test('Les lignes du même composant partagent le stock sans le débiter', t => {
  const db=setup(t)
  db.exec("INSERT INTO bom VALUES(1,1,1,'R','R1–R4',4),(2,1,1,'R','R5–R7',3)")
  assert.equal(db.prepare('SELECT missing FROM needs').get().missing,2)
  assert.equal(db.prepare('SELECT qty FROM stock').get().qty,5)
})
test('Sorties limitées par compartiment, journal protégé et correction traçable', t => {
  const db=setup(t)
  const add=db.prepare("INSERT INTO movement(part_id,location_id,delta,reason,operation_key,reverses) VALUES(1,?,?,'test',?,?)")
  assert.throws(()=>add.run(2,-1,'b',null),/insuffisant/)
  assert.throws(()=>add.run(1,1,'a',null),/UNIQUE/)
  assert.throws(()=>db.exec('UPDATE movement SET delta=1'),/immuable/)
  assert.throws(()=>db.exec('DELETE FROM movement'),/immuable/)
  assert.throws(()=>add.run(1,-2,'b',1),/invalide/)
  add.run(1,-5,'b',1)
  assert.equal(db.prepare('SELECT qty FROM stock').get().qty,0)
})
