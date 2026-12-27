import {amount,requireValid as check} from './catalog.mjs'
import {transfer} from './parts.mjs'
export function distribution(db){
 const byPart=new Map()
 for(const {part_id,...bin} of db.prepare(`SELECT s.part_id,s.qty,l.* FROM bin_stock s JOIN location l ON l.id=s.location_id
   JOIN primary_bin b ON b.part_id=s.part_id ORDER BY l.id=b.location_id DESC,l.id`).all()){
  if(!byPart.has(part_id))byPart.set(part_id,[])
  byPart.get(part_id).push(bin)
 }
 return byPart
}
export function relocate(db,a){
 const {id,from,to}=a,qty=amount(a.qty)
 const source=db.prepare('SELECT qty FROM bin_stock WHERE part_id=? AND location_id=?').get(amount(id),amount(from))
 check(a.confirmed===true&&source&&source.qty===a.previous&&qty<=source.qty,'Vérifiez la quantité de départ')
 check(from!==to&&db.prepare('SELECT id FROM location WHERE id=?').get(amount(to)),'Destination incorrecte')
 transfer(db,id,from,to,qty)
 if(qty===source.qty)db.prepare('UPDATE primary_bin SET location_id=? WHERE part_id=? AND location_id=?').run(to,id,from)
 db.prepare('UPDATE part SET edit_version=edit_version+1,modified=CURRENT_TIMESTAMP WHERE id=?').run(id)
 return id
}
