import {transfer} from './parts.mjs'
import {randomUUID} from 'node:crypto'
import {createHash} from 'node:crypto'
import {amount,clean,csv,currency,date,micros,quote,requireValid as check,validateOffers} from './catalog.mjs'

const columns=['nom','lcsc','mpn','quantite','prix','devise']
export function importBom(text){
 return csv(text,columns).map((r,i)=>{
  try{
   const label=clean(r.nom,150,true).replace(/^'(?=[=+@-])/,'')
   const code=clean(r.lcsc??'')
   check(!code||/^C[1-9]\d{0,11}$/.test(code))
   return {label,code,mpn:clean(r.mpn??'').replace(/^'(?=[=+@-])/,''),qty:amount(r.quantite),
    price:r.prix?micros(r.prix):null,currency:currency(r.devise||'EUR')}
  }catch{throw new RangeError('Ligne BOM invalide n° '+(i+2))}
 })
}
export function exportBom(lines){
 const cell=v=>'"'+String(v??'').replace(/^(?=[=+@\-\t\r])/,"'").replaceAll('"','""')+'"'
 return '\uFEFF'+columns.join(';')+'\r\n'+lines.map(l=>[l.label,l.code||l.lcsc,l.mpn,l.qty,l.price==null?'':l.price/1e6,l.currency].map(cell).join(';')).join('\r\n')
}
function lines(db,id){
 return db.prepare(`SELECT b.*,coalesce(nullif(p.mpn,''),b.reference) mpn,p.lcsc,p.name,coalesce(a.qty-a.held,0) free,
  l.box,l.drawer,l.slot FROM bom b LEFT JOIN part p ON p.id=b.part_id
  LEFT JOIN available a ON a.id=p.id LEFT JOIN primary_bin x ON x.part_id=p.id
  LEFT JOIN location l ON l.id=x.location_id WHERE b.project_id=? ORDER BY b.id`).all(id).map(l=>({...l,missing:Math.max(0,l.qty-l.reserved-l.free)}))
}
function taskSummary(db,p){
 const tasks=db.prepare('SELECT * FROM task WHERE project_id=? ORDER BY id').all(p.id)
 const done=tasks.filter(t=>t.done).length
 const progress=p.status==='Terminé'?100:tasks.length?Math.round(done*100/tasks.length):0
 return {tasks,progress}
}
export function fabrication(db,id){
 const pcb=db.prepare('SELECT * FROM pcb WHERE project_id=?').get(id)
 check(pcb,'Projet PCB introuvable')
 const files=db.prepare("SELECT name,kind,sha256,data FROM attachment WHERE project_id=? AND kind IN ('gerber','placement','bom') ORDER BY id").all(id)
 check(files.some(f=>f.kind==='gerber'),'Ajoutez les Gerber')
 for(const f of files)check(createHash('sha256').update(f.data).digest('hex')===f.sha256,'Fichier endommagé')
 const bom=lines(db,id)
 return {pcb,files,bom:exportBom(bom),missing:bom.filter(l=>l.missing>0)}
}
export function workspace(db){
 return {
  offers:db.prepare('SELECT * FROM offer ORDER BY code').all().map(r=>({...JSON.parse(r.payload),synced:r.synced})),
  projects:db.prepare('SELECT * FROM project ORDER BY id DESC').all().map(p=>({...p,
   ...taskSummary(db,p),
   pcb:db.prepare('SELECT * FROM pcb WHERE project_id=?').get(p.id),
   attachments:db.prepare('SELECT id,name,mime,size,sha256,kind FROM attachment WHERE project_id=? ORDER BY id').all(p.id),lines:lines(db,p.id),
   movements:db.prepare('SELECT m.*,p.name FROM movement m JOIN movement_label p ON p.movement_id=m.id WHERE project_id=? ORDER BY m.id DESC').all(p.id)}))
 }
}
export function projectAction(db,a){
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const one=(sql,...args)=>db.prepare(sql).get(...args)
 if(a.type==='offers'){
  const offers=validateOffers(a.rows)
  for(const o of offers){
   check(a.confirmed===true||!one('SELECT 1 FROM offer WHERE code=?',o.lcsc),'Remplacement à confirmer')
   run(`INSERT INTO offer VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(code) DO UPDATE SET payload=excluded.payload,synced=excluded.synced`,o.lcsc,JSON.stringify(o))
  }
  return offers.length
 }
 const id=a.id
 if(a.type==='project'){
  const {name,kind,description,status,priority,start,due,notes,image}=a
  check(['Prévu','En cours','En pause','Terminé'].includes(status)&&['Basse','Normale','Haute'].includes(priority))
  check(!date(start)||!date(due)||start<=due,'Échéance antérieure au début')
  date(due)
  check(image===''||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(clean(image,1_500_000)),'Image invalide')
  const values=[clean(name,150,true),clean(kind,150,true),clean(description,5000),status,priority,start,due,clean(notes,10000),image]
  if(!id)return run('INSERT INTO project(name,kind,description,status,priority,start,due,notes,image) VALUES(?,?,?,?,?,?,?,?,?)',...values).lastInsertRowid
  check(run('UPDATE project SET name=?,kind=?,description=?,status=?,priority=?,start=?,due=?,notes=?,image=?,revision=revision+1 WHERE id=? AND revision=? AND archived=0',...values,id,a.revision).changes,'Fiche modifiée')
  return id
 }
 const p=one('SELECT * FROM project WHERE id=?',id)
 check(p&&p.revision===a.revision,'Projet modifié, rouvrez la fiche')
 if(a.type==='activate'||a.type==='finish'){
  check(a.confirmed===true&&!p.archived&&!p.batch&&(a.type==='finish'?p.active:!p.active),'Action non confirmée ou projet déjà traité')
  const projectLines=lines(db,id)
  check(projectLines.length,'BOM vide')
  const journal=(part,bin,qty,reason,key)=>run('INSERT INTO movement(part_id,location_id,delta,reason,project_id,operation_key) VALUES(?,?,?,?,?,?)',part,bin,qty,reason,id,key)
  if(a.type==='activate'){
   for(const l of projectLines){const available=one('SELECT qty-held free FROM available WHERE id=?',l.part_id);check(available&&available.free+l.reserved>=l.qty,'Stock disponible insuffisant ou référence à associer')}
   run('UPDATE bom SET reserved=qty WHERE project_id=?',id)
   run("UPDATE project SET active=1,status='En cours',revision=revision+1 WHERE id=?",id)
  }else{
   const batch=randomUUID()
   for(const l of projectLines){const available=one('SELECT qty-held free FROM available WHERE id=?',l.part_id);check(available&&available.free+l.reserved>=l.qty,'Stock disponible insuffisant ou référence à associer');run('UPDATE bom SET reserved=0 WHERE id=?',l.id);journal(l.part_id,one('SELECT location_id FROM primary_bin WHERE part_id=?',l.part_id).location_id,-l.qty,'Projet terminé',batch+':'+l.id)}
   run("UPDATE project SET active=0,status='Terminé',archived=1,batch=?,completed_at=CURRENT_TIMESTAMP,revision=revision+1 WHERE id=?",batch,id)
  }
  return id
 }
 run('UPDATE project SET revision=revision+1 WHERE id=?',id)
 const list=lines(db,id)
 const held=list.some(l=>l.reserved)
 if(a.type==='archive'){
  check(a.confirmed===true&&!held,'Libérez les réservations avant archivage')
  run('UPDATE project SET archived=1-archived WHERE id=?',id)
  return id
 }
 check(!p.archived,'Projet archivé')
 const journal=(part,bin,qty,reason,key,reverse=null)=>run('INSERT INTO movement(part_id,location_id,delta,reason,project_id,operation_key,reverses) VALUES(?,?,?,?,?,?,?)',part,bin,qty,reason,id,key,reverse)
 if(a.type==='undo'){
  check(a.confirmed===true&&p.batch,'Aucun assemblage à annuler')
  const moves=db.prepare("SELECT * FROM movement WHERE project_id=? AND operation_key LIKE ?").all(id,p.batch+':%')
  check(moves.length>0)
  for(const m of moves){
   journal(m.part_id,m.location_id,-m.delta,'Annulation assemblage',randomUUID(),m.id)
   const current=one('SELECT location_id FROM primary_bin WHERE part_id=?',m.part_id)
   transfer(db,m.part_id,m.location_id,current.location_id,-m.delta)
  }
  run('UPDATE project SET batch=NULL WHERE id=?',id)
  return id
 }
 if(a.type==='task'){
  if(a.task)check(typeof a.done==='boolean'&&run('UPDATE task SET done=? WHERE id=? AND project_id=?',Number(a.done),a.task,id).changes)
  else run('INSERT INTO task(project_id,title) VALUES(?,?)',id,clean(a.title,250,true))
  return id
 }
 if(a.type==='pcb'){
  run('INSERT INTO pcb VALUES(?,?,?) ON CONFLICT(project_id) DO UPDATE SET reference=excluded.reference,fabrication=excluded.fabrication',id,clean(a.reference??''),clean(a.fabrication??'',4000))
  return id
 }
 if(a.type==='attachment-add'){
  check(a.confirmed===true&&typeof a.name==='string'&&a.name.length<=180&&typeof a.data==='string'&&a.data.length<=20_000_000,'Fichier invalide')
  const role=a.role??'project'
  check(!/[\\/:\x00-\x1f]/.test(a.name)&&/^[A-Za-z0-9+/]+={0,2}$/.test(a.data),'Nom ou contenu incorrect')
  const allowed=role==='gerber'?['.gbr','.gtl','.gbl','.gts','.gbs','.gto','.gbo','.gko','.drl','.zip']:
   role==='placement'?['.csv','.pos','.txt']:role==='bom'?['.csv']:role!=='project'?[]:['.kicad_pro','.kicad_pcb','.kicad_sch','.stl','.step','.csv','.pdf','.png','.jpg','.jpeg']
  const lower=a.name.toLowerCase();check(allowed.some(ext=>lower.endsWith(ext)),'Type de fichier non pris en charge')
  const data=Buffer.from(a.data,'base64');check(data.length&&data.toString('base64')===a.data&&data.length<=10*1024*1024,'Fichier trop volumineux')
  const sha=createHash('sha256').update(data).digest('hex')
  run('INSERT INTO attachment(project_id,relative_path,name,mime,size,sha256,kind,data) VALUES(?,?,?,?,?,?,?,?)',id,a.name,a.name,a.mime||'application/octet-stream',data.length,sha,role,data)
  return id
 }
 check(!p.batch,'Assemblage déjà effectué')
 if(['reserve','release','assemble'].includes(a.type)){
  check(!(a.type==='assemble'&&p.active),'Utilisez Terminer le projet actif')
  check(a.confirmed===true&&list.length,'Confirmation requise ou BOM vide')
  if(a.type==='release'){
   check(held)
   run('UPDATE bom SET reserved=0 WHERE project_id=?',id)
  }else{
   const batch=randomUUID()
   for(const l of list){
    const available=one('SELECT qty-held free FROM available WHERE id=?',l.part_id)
    check(available&&available.free+l.reserved>=l.qty,'Stock disponible insuffisant ou référence à associer')
    if(a.type==='reserve'){
     check(!held)
     run('UPDATE bom SET reserved=qty WHERE id=?',l.id)
    }else{
     run('UPDATE bom SET reserved=0 WHERE id=?',l.id)
     journal(l.part_id,one('SELECT location_id FROM primary_bin WHERE part_id=?',l.part_id).location_id,-l.qty,'Assemblage',batch+':'+l.id)
    }
   }
   if(a.type==='assemble')run('UPDATE project SET batch=? WHERE id=?',batch,id)
  }
  return id
 }
 check(!held,'Libérez les réservations avant modification')
 if(a.type==='drop'){
  check(a.confirmed===true&&run('DELETE FROM bom WHERE project_id=? AND id=?',id,a.line).changes)
  return id
 }
 check(['line','import'].includes(a.type))
 const rows=a.type==='import'?importBom(a.text):[a]
 for(const r of rows){
  const qty=amount(r.qty)
  let code=clean(r.code??'')
  let part=r.part?one('SELECT p.* FROM part p JOIN stock USING(id) WHERE id=?',amount(r.part)):null
  check(!r.part||part,'Référence indisponible')
  if(!part&&(code||r.mpn)){
   const matches=db.prepare('SELECT p.* FROM part p JOIN stock USING(id) WHERE '+(code?'p.lcsc':'p.mpn')+'=? LIMIT 2').all(code||r.mpn)
   if(matches.length===1)part=matches[0]
  }
  code=part?.lcsc||code
  const offer=JSON.parse(one('SELECT payload FROM offer WHERE code=?',code)?.payload??'null')
  const label=clean(part?.name||offer?.name||r.label,150,true)
  const price=a.type==='import'?r.price:r.price?micros(r.price):null
  const fromCatalog=quote(offer,qty)
  const cost=price??fromCatalog??part?.unit_micros??null
  const unit=currency(price!=null?r.currency:fromCatalog!=null?offer.currency:part?.currency||'EUR')
  const line=a.type==='line'?a.line||0:0
  check(!one('SELECT 1 FROM bom WHERE project_id=? AND id<>? AND (part_id=? OR (code=? AND code<>?) OR (part_id IS NULL AND ? IS NULL AND label=?))',id,line,part?.id??null,code,'',part?.id??null,label),'Composant déjà présent, modifiez sa quantité')
  const args=[part?.id??null,label,qty,code,cost,unit,clean(r.mpn||offer?.mpn||''),Number(price!=null),id]
  if(line)check(run('UPDATE bom SET part_id=?,label=?,qty=?,code=?,price=?,currency=?,reference=?,manual_price=? WHERE project_id=? AND id=?',...args,line).changes)
  else run('INSERT INTO bom(part_id,label,qty,code,price,currency,reference,manual_price,project_id) VALUES(?,?,?,?,?,?,?,?,?)',...args)
 }
 return id
}
