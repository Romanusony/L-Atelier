import {clean,official} from './catalog.mjs'
import {workspace,projectAction} from './projects.mjs'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

function number(value, min=0) {
  if (!Number.isSafeInteger(value) || value<min || value>1e9) throw Error('Quantité ou identifiant invalide')
  return value
}
function field(value, required=false) {
  if (typeof value !== 'string' || value.length>150 || (required && !value.trim())) throw Error('Champ invalide')
  return value.trim()
}
export function openStore(path) {
  const db=new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys=ON; PRAGMA recursive_triggers=ON')
  const version=db.prepare('PRAGMA user_version').get().user_version
  if(version>3){db.close();throw Error('Version de base plus récente que l’application')}
  if(version && version<3 && path!==':memory:'){
    db.prepare('VACUUM INTO ?').run(path+'.avant-v3-'+Date.now()+'.sqlite')
  }
  if (!db.prepare('PRAGMA user_version').get().user_version)
    db.exec(readFileSync(new URL('./db/001.sql',import.meta.url),'utf8'))
  if (db.prepare('PRAGMA user_version').get().user_version===1)
    db.exec(readFileSync(new URL('./db/002.sql',import.meta.url),'utf8'))
  if(db.prepare('PRAGMA user_version').get().user_version===2)
    db.exec(readFileSync(new URL('./db/003.sql',import.meta.url),'utf8'))
  db.exec(`CREATE TABLE IF NOT EXISTS primary_bin(
    part_id INTEGER PRIMARY KEY REFERENCES part, location_id INTEGER NOT NULL REFERENCES location
  ) STRICT`)
  function snapshot(){
    return {
      ...workspace(db),
      trash: db.prepare(`SELECT p.id,p.name,l.box,l.drawer,l.slot,COALESCE(SUM(m.delta),0) qty
        FROM trash t JOIN part p ON p.id=t.part_id JOIN primary_bin b ON b.part_id=p.id
        JOIN location l ON l.id=b.location_id LEFT JOIN movement m ON m.part_id=p.id
        GROUP BY p.id ORDER BY t.removed_at DESC,p.id DESC`).all(),
      parts: db.prepare(`SELECT p.id,p.name,p.category,p.footprint,p.maker,p.mpn,p.lcsc,p.threshold,s.qty,s.held,l.box,l.drawer,l.slot
        FROM part p JOIN available s USING(id) JOIN primary_bin b ON b.part_id=p.id
        JOIN location l ON l.id=b.location_id ORDER BY p.id DESC`).all(),
      history: db.prepare(`SELECT m.id,p.name,m.delta,m.created_at,m.reason FROM movement m
        JOIN part p ON m.part_id=p.id ORDER BY m.id DESC LIMIT 50`).all()
    }
  }
  function change(action){
    db.exec('BEGIN IMMEDIATE')
    try {
      let id,bin,delta,reason
      if(action.type==='add'){
        const {box,drawer,slot,name,category,footprint,maker,mpn,lcsc,threshold,qty}=action
        const loc=[field(box,true),field(drawer,true),field(slot)]
        db.prepare('INSERT OR IGNORE INTO location(box,drawer,slot) VALUES(?,?,?)').run(...loc)
        bin=db.prepare('SELECT id FROM location WHERE box=? AND drawer=? AND slot=?').get(...loc).id
        id=db.prepare('INSERT INTO part(name,category,footprint,maker,mpn,lcsc,threshold) VALUES(?,?,?,?,?,?,?)')
          .run(field(name,true),field(category,true),field(footprint),field(maker),field(mpn),field(lcsc),number(threshold)).lastInsertRowid
        if(action.specs||action.value||action.datasheet||action.url){
          db.prepare('UPDATE part SET value=?,specs=?,datasheet=?,purchase_url=? WHERE id=?')
            .run(clean(action.value??''),clean(action.specs??'',1000),action.datasheet?official(action.datasheet):'',action.url?official(action.url):'',id)
        }
        db.prepare('INSERT INTO primary_bin VALUES(?,?)').run(id,bin)
        delta=number(qty)
        reason='Stock initial'
      }else if(action.type==='remove'||action.type==='restore'){
        id=number(action.id,1)
        const result=action.type==='remove'
          ? db.prepare('INSERT INTO trash(part_id) SELECT id FROM stock WHERE id=? AND qty=?').run(id,action.qty)
          : db.prepare('DELETE FROM trash WHERE part_id=?').run(id)
        if(!result.changes) throw Error('Fiche modifiée ou introuvable')
      }else if(action.type==='move'){
        id=number(action.id,1)
        bin=db.prepare('SELECT location_id FROM primary_bin WHERE part_id=?').get(id)?.location_id
        if(!bin) throw Error('Référence introuvable')
        delta=number(Math.abs(action.delta),1)*Math.sign(action.delta)
        reason=field(action.reason,true)
      }else id=projectAction(db,action)
      if(delta) db.prepare('INSERT INTO movement(part_id,location_id,delta,reason,operation_key) VALUES(?,?,?,?,?)')
        .run(id,bin,delta,reason,randomUUID())
      db.exec('COMMIT')
      return id
    }catch(error){db.exec('ROLLBACK');throw error}
  }
  return {snapshot,change,close:()=>db.close()}
}
