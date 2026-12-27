import {requireValid as check,clean} from './catalog.mjs'
import {manualGroups} from './capacity.mjs'
import {lotAction} from './lots.mjs'

export function guided(db,id){
 const g=db.prepare('SELECT * FROM guide WHERE project_id=?').get(id)
 return {guide:g?{...g,placed:JSON.parse(g.placed)}:null,
  guideLog:db.prepare('SELECT * FROM guide_log WHERE project_id=? ORDER BY id DESC').all(id)}
}
export function guideAction(db,a,p,lines){
 const steps=manualGroups(lines)
 const {guide:g}=guided(db,p.id)
 const log=(action,step='',note='')=>db.prepare('INSERT INTO guide_log(project_id,card,step,action,note) VALUES(?,?,?,?,?)')
  .run(p.id,p.built+1,step,action,note)
 check(!p.archived&&!p.batch&&p.status!=='Terminé','Projet fermé')
 if(a.action==='Démarrer'){
  check(!g&&p.built<JSON.parse(p.costs).boards&&steps.length,'Montage indisponible')
  check(steps.every(l=>l.part_id&&l.per_card&&l.free+l.reserved>=l.per_card),'Pièces manquantes ou lignes à associer')
  db.prepare("INSERT INTO guide VALUES(?,?,0,'[]')").run(p.id,p.built+1)
  log(a.action)
  return p.id
 }
 check(g&&a.cursor===g.cursor&&a.card===g.card,'Étape modifiée, rouvrez la fiche')
 if(a.action==='Confirmer'||a.action==='Abandonner'){
  check(a.confirmed===true,'Confirmation requise')
  if(a.action==='Confirmer'){
   check(steps.every(l=>g.placed.includes(l.id)),'Reprenez les pièces ignorées')
   lotAction(db,{...a,boards:1},p,lines)
  }
  log(a.action)
  db.prepare('DELETE FROM guide WHERE project_id=?').run(p.id)
  return p.id
 }
 const l=steps[g.cursor]
 check(l&&['Posé','Ignorer','Suivant','Précédent','Problème'].includes(a.action))
 const note=a.action==='Problème'?clean(a.note,1000,true):''
 log(a.action,l.label+' · '+(l.designators??''),note)
 const placed=new Set(g.placed)
 if(a.action==='Posé')placed.add(l.id)
 if(['Ignorer','Problème'].includes(a.action))placed.delete(l.id)
 const d=a.action==='Précédent'?-1:a.action==='Problème'?0:1
 let cursor=(g.cursor+d+steps.length)%steps.length
 if(d===1&&a.action!=='Suivant'&&placed.size<steps.length){
  while(placed.has(steps[cursor].id))cursor=(cursor+1)%steps.length
 }
 db.prepare('UPDATE guide SET cursor=?,placed=? WHERE project_id=?').run(cursor,JSON.stringify([...placed]),p.id)
 return p.id
}
