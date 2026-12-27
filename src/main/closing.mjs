import {clean,currency,micros,requireValid as check} from './catalog.mjs'
import {remaining} from './capacity.mjs'

export function reports(db,id){
 return db.prepare('SELECT * FROM closing WHERE project_id=? ORDER BY id DESC').all(id)
  .map(r=>({...r,summary:JSON.parse(r.summary)}))
}
export function closeProject(db,p,lines,a){
 check(a.confirmed===true,'Confirmez le bilan')
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 if(a.type==='reopen'){
  check(p.archived&&p.status==='Terminé','Projet déjà ouvert')
  run('UPDATE closing SET reopened_at=CURRENT_TIMESTAMP WHERE project_id=? AND reopened_at IS NULL',p.id)
  run("UPDATE project SET archived=0,active=0,status='En cours',completed_at='',revision=revision+1 WHERE id=?",p.id)
  return p.id
 }
 check(!p.archived,'Projet déjà fermé')
 const summary={
  name:p.name,built:p.batch?JSON.parse(p.costs).boards:p.built,planned:JSON.parse(p.costs).boards,
  cost:a.cost===''?null:micros(a.cost),currency:currency(a.currency),notes:clean(a.notes,4000),
  files:db.prepare('SELECT id,name,sha256 FROM attachment WHERE project_id=?').all(p.id),
  items:lines.filter(l=>l.assembly==='manuel').map(l=>({name:l.label,consumed:l.consumed,
   released:l.reserved,missing:p.batch?0:Math.max(0,remaining(p,l)-l.reserved-l.free)}))
 }
 run('INSERT INTO closing(project_id,summary) VALUES(?,?)',p.id,JSON.stringify(summary))
 run('UPDATE bom SET reserved=0 WHERE project_id=?',p.id)
 run("UPDATE project SET archived=1,status='Terminé',active=0,completed_at=CURRENT_TIMESTAMP,revision=revision+1 WHERE id=?",p.id)
 return p.id
}
