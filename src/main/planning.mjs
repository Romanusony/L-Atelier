import {coverage} from './budget.mjs'
import {amount,clean,currency,date,micros,quote,requireValid as check} from './catalog.mjs'

// Les réservations existantes restent prioritaires. Seul le reliquat est distribué.
export function allocate(db){
 const needs=db.prepare(`SELECT b.id,b.part_id,b.qty-b.reserved need FROM bom b JOIN project p ON p.id=b.project_id
 WHERE b.part_id IS NOT NULL AND b.qty>b.reserved AND b.assembly='manuel'
 AND p.batch IS NULL AND p.archived=0 AND p.status<>'Terminé' ORDER BY b.id`).all()
 const stock=db.prepare('SELECT qty-held free FROM available WHERE id=?')
 const add=db.prepare('UPDATE bom SET reserved=reserved+? WHERE id=?')
 for(const l of needs){
  const n=Math.min(l.need,stock.get(l.part_id)?.free??0)
  if(n>0)add.run(n,l.id)
 }
}

export function taskAction(db,a){
 const tasks=db.prepare('SELECT * FROM task WHERE project_id=? ORDER BY position,id').all(a.id)
 const task=tasks.find(t=>t.id===a.task)
 check(!a.task||task,'Action introuvable')
 if(a.remove){
  check(task&&a.confirmed)
  db.prepare('DELETE FROM task WHERE id=?').run(task.id)
  return
 }
 const parent=a.parent===undefined?task?.parent??null:a.parent
 check(parent===null||tasks.some(t=>t.id===parent&&!t.parent&&t!==task)&&!tasks.some(t=>t.parent===task?.id),'Action parente incorrecte')
 const siblings=tasks.filter(t=>t.parent===parent&&t!==task)
 const pos=a.position??(task&&task.parent===parent?tasks.filter(t=>t.parent===parent).indexOf(task):siblings.length)
 check(Number.isInteger(pos)&&pos>=0&&pos<=siblings.length)
 const title=clean(a.title??task?.title,250,true),description=clean(a.description??task?.description??'',4000)
 check(a.done===undefined||typeof a.done==='boolean')
 const done=Number(a.done??task?.done??false)
 let id=task?.id
 if(task)db.prepare('UPDATE task SET title=?,description=?,parent=?,done=? WHERE id=?').run(title,description,parent,done,id)
 else id=db.prepare('INSERT INTO task(title,description,parent,done,project_id) VALUES(?,?,?,?,?)').run(title,description,parent,done,a.id).lastInsertRowid
 siblings.splice(pos,0,{id})
 const reorder=db.prepare('UPDATE task SET position=? WHERE id=?')
 siblings.forEach((t,i)=>reorder.run(i,t.id))
}

const keys=['components','pcb','assembly','shipping','tax','other']
export function finances(db,a){
 const id=a.id
 if(a.type==='costs'||a.type==='boards'){
  const project=db.prepare('SELECT costs,batch FROM project WHERE id=?').get(id)
  const costs=JSON.parse(project.costs)
  const boards=amount(a.boards??costs.boards)
  if(boards!==costs.boards||a.convert){
   check(!project.batch,'Annulez l’assemblage avant de changer le nombre de cartes.')
   const rows=db.prepare(`SELECT b.*,p.unit_micros,o.payload FROM bom b
    LEFT JOIN part p ON p.id=b.part_id LEFT JOIN offer o ON o.code=b.code WHERE b.project_id=?`).all(id)
   const update=db.prepare('UPDATE bom SET per_card=?,qty=?,reserved=min(reserved,?),price=?,currency=? WHERE id=?')
   for(const l of rows){
    check(l.per_card!=null||a.convert===true,'Confirmez les quantités par carte de cette ancienne nomenclature.')
    const base=l.per_card??l.qty
    const qty=amount(base*boards)
    const offer=!l.manual_price&&l.unit_micros==null&&l.payload?JSON.parse(l.payload):null
    const price=quote(offer,qty)
    update.run(base,qty,qty,price??l.price,price==null?l.currency:offer.currency,l.id)
   }
   costs.boards=boards
  }
  if(a.type==='costs'){
   costs.currency=currency(a.currency)
   for(const k of keys.slice(1))costs[k]=micros(a[k]||'0')
  }
  db.prepare('UPDATE project SET costs=? WHERE id=?').run(JSON.stringify(costs),id)
  return
 }
 if(a.remove){
  check(a.confirmed&&db.prepare("DELETE FROM attachment WHERE id=? AND project_id=? AND kind='invoice'").run(a.invoice,id).changes)
  return
 }
 const number=clean(a.number,100,true)
 check(!db.prepare('SELECT 1 FROM invoice WHERE project_id=? AND number=? AND id<>?').get(id,number,a.invoice||0),'Numéro déjà enregistré')
 check(Array.isArray(a.covers)&&a.covers.every(k=>Object.hasOwn(coverage,k)),'Poste de facture inconnu')
 check(!(a.covers.includes('components')&&a.covers.includes('jlcParts')),'Choisissez une seule couverture des composants')
 const args=[number,date(a.issued),micros(a.price),currency(a.currency),JSON.stringify(a.covers)]
 if(a.invoice){
  check(db.prepare('UPDATE invoice SET number=?,issued=?,amount=?,currency=?,covers=? WHERE id=? AND project_id=?').run(...args,a.invoice,id).changes)
 }else db.prepare('INSERT INTO invoice VALUES(?,?,?,?,?,?,?)').run(a.file,id,...args)
}
