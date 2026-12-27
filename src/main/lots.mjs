import {randomUUID} from 'node:crypto'
import {amount,requireValid as check} from './catalog.mjs'
import {transfer} from './parts.mjs'

export function withdraw(db,part,qty,reason,project=null,key=randomUUID()){
 const bins=db.prepare(`SELECT s.location_id,s.qty FROM bin_stock s JOIN primary_bin b USING(part_id)
  WHERE s.part_id=? ORDER BY s.location_id=b.location_id DESC,s.location_id`).all(part)
 const write=db.prepare('INSERT INTO movement(part_id,location_id,delta,reason,project_id,operation_key) VALUES(?,?,?,?,?,?)')
 const ids=[]
 for(const bin of bins){
  const n=Math.min(qty,bin.qty)
  ids.push(write.run(part,bin.location_id,-n,reason,project,key+':'+bin.location_id).lastInsertRowid)
  qty-=n
  if(!qty)break
 }
 check(!qty,'Stock insuffisant')
 return ids
}
export function reverse(db,m,reason){
 const current=db.prepare('SELECT location_id FROM primary_bin JOIN stock ON stock.id=part_id WHERE part_id=?').get(m.part_id)
 check(current,'Restaurez d’abord la référence dans l’inventaire')
 db.prepare('INSERT INTO movement(part_id,location_id,delta,reason,project_id,operation_key,reverses) VALUES(?,?,?,?,?,?,?)')
  .run(m.part_id,m.location_id,-m.delta,reason,m.project_id,randomUUID(),m.id)
 transfer(db,m.part_id,m.location_id,current.location_id,-m.delta)
}
export function lots(db,id){
 return db.prepare('SELECT * FROM lot WHERE project_id=? ORDER BY id DESC').all(id).map(l=>({...l,
  items:db.prepare(`SELECT m.part_id,m.location_id,-m.delta qty,n.name,i.price,i.currency
   FROM lot_item i JOIN movement m ON m.id=i.movement_id JOIN movement_label n ON n.movement_id=m.id
   WHERE i.lot_id=? ORDER BY m.id`).all(l.id)}))
}
export function lotAction(db,a,p,lines){
 check(a.confirmed===true&&!p.archived&&!p.batch&&p.status!=='Terminé','Confirmation requise ou projet fermé')
 if(a.type==='lot-cancel'){
  const lot=db.prepare('SELECT * FROM lot WHERE id=? AND project_id=? AND cancelled_at IS NULL').get(amount(a.lot),p.id)
  check(lot,'Lot déjà annulé ou introuvable')
  for(const m of db.prepare('SELECT m.* FROM lot_item i JOIN movement m ON m.id=i.movement_id WHERE i.lot_id=?').all(lot.id))
   reverse(db,m,'Annulation du lot '+lot.id)
  db.prepare('UPDATE lot SET cancelled_at=CURRENT_TIMESTAMP WHERE id=?').run(lot.id)
  db.prepare('UPDATE project SET built=built-? WHERE id=?').run(lot.boards,p.id)
  return p.id
 }
 const boards=amount(a.boards),manual=lines.filter(l=>l.assembly==='manuel')
 check(manual.length&&boards+p.built<=JSON.parse(p.costs).boards,'Nombre de cartes ou nomenclature incorrect')
 const lot=db.prepare('INSERT INTO lot(project_id,boards) VALUES(?,?)').run(p.id,boards).lastInsertRowid
 for(const l of manual){
  check(l.per_card&&l.part_id,'Associez les composants et confirmez les quantités par carte')
  const qty=amount(l.per_card*boards)
  check(l.free+l.reserved>=qty,'Stock insuffisant ou réservé')
  db.prepare('UPDATE bom SET reserved=max(0,reserved-?) WHERE id=?').run(qty,l.id)
  for(const movement of withdraw(db,l.part_id,qty,'Assemblage du lot '+lot,p.id))
   db.prepare('INSERT INTO lot_item VALUES(?,?,?,?)').run(lot,movement,l.price,l.currency)
 }
 db.prepare("UPDATE project SET built=built+?,status='En cours' WHERE id=?").run(boards,p.id)
 return p.id
}
