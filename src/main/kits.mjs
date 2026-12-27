import {amount,clean,requireValid as check} from './catalog.mjs'
import {reverse,withdraw} from './lots.mjs'

export function kits(db){
 const list=db.prepare(`SELECT i.*,p.name,p.category,p.mpn,a.qty-a.held free FROM kit_item i
 JOIN part p ON i.part_id=p.id LEFT JOIN available a ON a.id=p.id WHERE i.kit_id=?`)
 const projects=db.prepare('SELECT project_id FROM kit_project WHERE kit_id=?')
 return db.prepare('SELECT * FROM kit ORDER BY id DESC').all().map(k=>({...k,
  projects:projects.all(k.id).map(r=>r.project_id),
  items:list.all(k.id).map(i=>({...i,missing:k.state==='Disponible'?Math.max(0,i.needed-(i.free??0)):0}))
 }))
}
export function kitAction(db,a){
 const {action}=a
 const get=id=>db.prepare('SELECT * FROM kit WHERE id=?').get(amount(id))
 const k=action==='Créer'?null:get(a.id)
 check(!k&&action==='Créer'||k&&k.revision===a.revision,'Kit modifié ou indisponible')
 if(action==='Créer'||action==='Dupliquer'){
  const source=k?kits(db).find(r=>r.id===k.id):a
  const {margin,items,projects}=source
  check(Number.isInteger(margin)&&margin>=0&&margin<=100,'Marge incorrecte')
  check(Array.isArray(items)&&items.length&&items.length<=5000&&Array.isArray(projects),'Ajoutez des composants')
  const id=db.prepare('INSERT INTO kit(name,description,category,margin) VALUES(?,?,?,?)')
   .run(clean(a.name,150,true),clean(source.description,3000),clean(source.category),margin).lastInsertRowid
  for(const item of items){
   const part=amount(item.part_id),qty=amount(item.qty)
   check(db.prepare('SELECT 1 FROM stock WHERE id=?').get(part),'Composant indisponible')
   db.prepare('INSERT INTO kit_item VALUES(?,?,?,?)').run(id,part,qty,amount(Math.ceil(qty*(100+margin)/100)))
  }
  for(const project of projects)db.prepare('INSERT INTO kit_project VALUES(?,?)').run(id,amount(project))
  return id
 }
 check(a.confirmed===true,'Confirmation requise')
 const set=state=>db.prepare('UPDATE kit SET state=?,revision=revision+1 WHERE id=?').run(state,k.id)
 const items=kits(db).find(r=>r.id===k.id).items
 if(action==='Préparer'){
  check(k.state==='Disponible'&&items.every(i=>!i.missing),'Kit indisponible ou stock insuffisant')
  set('Préparé')
 }else if(action==='Consommer'){
  check(k.state==='Préparé','Préparez le kit')
  set('Consommé')
  for(const i of items){
   for(const id of withdraw(db,i.part_id,i.needed,'Kit · '+k.name))
    db.prepare('INSERT INTO kit_use VALUES(?,?)').run(k.id,id)
  }
 }else{
  check(action==='Restituer'&&k.state!=='Disponible','Aucun kit à restituer')
  if(k.state==='Consommé'){
   const moves=db.prepare(`SELECT m.* FROM kit_use u JOIN movement m ON m.id=u.movement_id
    WHERE u.kit_id=? AND NOT EXISTS(SELECT 1 FROM movement r WHERE r.reverses=m.id)`).all(k.id)
   for(const m of moves)reverse(db,m,'Retour du kit · '+k.name)
  }
  set('Disponible')
 }
 return k.id
}
