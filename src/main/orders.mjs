import {amount,currency,micros,quote,requireValid as check} from './catalog.mjs'
import {ongoing,remaining,simulate} from './capacity.mjs'

export function purchasePlan(data){
 const rows=new Map(),parts=new Map(data.parts.map(p=>[p.id,p]))
 const margin=data.preferences.margin??0
 for(const p of data.projects.filter(ongoing)){
  for(const l of p.lines.filter(l=>l.assembly==='manuel')){
   const part=parts.get(l.part_id)
   const key=part?.id??(l.code?'code:'+l.code:'ligne:'+l.id)
   const row=rows.get(key)??{key,part_id:part?.id??null,label:part?.name??l.label,
    need:0,held:0,free:part?part.qty-part.held:0,projects:[],last:0,
    code:part?.lcsc||l.code,price:part?.unit_micros??l.price,currency:part?.unit_micros!=null?part.currency:l.currency}
   row.need+=remaining(p,l)
   row.held+=l.reserved
   row.projects.push(p.name)
   if(remaining(p,l)>l.reserved)row.last=Math.max(row.last,l.id)
   rows.set(key,row)
  }
 }
 const before=simulate(data)
 return [...rows.values()].map(row=>{
  // Une ligne prévue plus ancienne peut recevoir le réassort avant le projet en cours.
  const prior=!row.part_id?0:data.projects.filter(p=>!ongoing(p)&&!p.archived&&!p.batch&&p.status!=='Terminé')
   .flatMap(p=>p.lines.filter(l=>l.assembly==='manuel'&&l.part_id===row.part_id&&l.id<row.last)
    .map(l=>remaining(p,l)-l.reserved)).reduce((n,v)=>n+v,0)
  const pending=data.orders.filter(o=>o.part_id===row.part_id&&['À commander','Commandé'].includes(o.status)).reduce((n,o)=>n+o.qty,0)
  const qty=Math.max(0,Math.ceil(row.need*(100+margin)/100)+prior-row.free-row.held-pending)
  const offer=data.offers.find(o=>o.lcsc===row.code)
  const current=data.orders.find(o=>o.part_id===row.part_id&&['À commander','Commandé'].includes(o.status)&&o.estimate!=null)
  if(row.price==null&&current){row.price=current.estimate;row.currency=current.currency}
  const cost=quote(offer,qty)
  if(parts.get(row.part_id)?.unit_micros==null&&cost!=null){row.price=cost;row.currency=offer.currency}
  const gains=!row.part_id||!(qty+pending)?[]:simulate(data,[{part_id:row.part_id,qty:qty+pending}])
   .flatMap((r,i)=>r.now>before[i].now&&ongoing(data.projects[i])?[r.name+' · '+before[i].now+' → '+r.now]:[])
  return {...row,prior,pending,qty,gains}
 })
}
export function orderAction(db,a){
 check(a.confirmed===true,'Confirmez cette opération')
 if(a.type==='purchase'){
  const p=db.prepare('SELECT p.* FROM part p JOIN stock USING(id) WHERE id=?').get(amount(a.part))
  check(p,'Restaurez ou associez la référence')
  const estimate=a.price===''?null:micros(a.price)
  return db.prepare(`INSERT INTO purchase(part_id,name,category,qty,estimate,currency,status)
   VALUES(?,?,?,?,?,?,'À commander')`).run(p.id,p.name,p.category,amount(a.qty),estimate,currency(a.currency)).lastInsertRowid
 }
 const o=db.prepare('SELECT * FROM purchase WHERE id=?').get(amount(a.id))
 check(o&&['À commander','Commandé'].includes(o.status),'Achat déjà traité')
 if(a.status==='Annulé')db.prepare("UPDATE purchase SET status='Annulé' WHERE id=?").run(o.id)
 else if(a.status==='Commandé'){
  check(o.status==='À commander')
  db.prepare("UPDATE purchase SET status='Commandé',ordered_at=CURRENT_TIMESTAMP WHERE id=?").run(o.id)
 }else{
  check(a.status==='Reçu'&&o.status==='Commandé','Commande non confirmée')
  const price=a.price===''?null:micros(a.price)
  const loc=db.prepare('SELECT location_id FROM primary_bin JOIN stock ON stock.id=part_id WHERE part_id=?').get(o.part_id)
  check(loc,'Restaurez la fiche avant réception')
  const movement=db.prepare(`INSERT INTO movement(part_id,location_id,delta,reason,operation_key)
   VALUES(?,?,?,'Réception achat',?)`).run(o.part_id,loc.location_id,o.qty,'achat:'+o.id)
  db.prepare("UPDATE purchase SET status='Reçu',received_at=CURRENT_TIMESTAMP,price=?,movement_id=? WHERE id=?")
   .run(price,movement.lastInsertRowid,o.id)
  if(price!=null)db.prepare('UPDATE part SET unit_micros=?,currency=?,edit_version=edit_version+1,modified=CURRENT_TIMESTAMP WHERE id=?').run(price,o.currency,o.part_id)
 }
 return o.id
}
