import {reports,closeProject} from './closing.mjs'
import {guided,guideAction} from './guide.mjs'
import {lots,lotAction,withdraw} from './lots.mjs'
import {invoiceKeys} from './budget.mjs'
import {assemblyFiles} from './assembly.mjs'
import {checkGerber,classify,decode,layer,records} from './imports.mjs'
import {taskAction,finances} from './planning.mjs'
import {transfer} from './parts.mjs'
import {randomUUID} from 'node:crypto'
import {createHash} from 'node:crypto'
import {amount,clean,currency,date,micros,quote,requireValid as check,validateOffers} from './catalog.mjs'

const columns=['nom','lcsc','mpn','quantite','prix','devise','reperes','valeur','boitier']
export function importBom(text){
 check(classify(text)==='bom','Choisissez un CSV de nomenclature')
 const rows=records(text).map((r,i)=>{
  try{
   const designators=r.reperes||''
   const label=clean(r.nom||r.valeur||r.reference||r.lcsc||designators,150,true).replace(/^'(?=[=+@-])/,'')
   const code=clean(r.lcsc??'').toUpperCase()
   check(!code||/^C[1-9]\d{0,11}$/.test(code))
   return {label,code,designators,footprint:r.boitier,value:r.valeur,mpn:clean(r.reference??'').replace(/^'(?=[=+@-])/,''),qty:amount(r.quantite||(designators&&designators.split(/[,;\s]+/).filter(Boolean).length)),
    price:r.prix?micros(r.prix):null,currency:currency(r.devise||'EUR')}
  }catch{throw new RangeError('Ligne BOM invalide n° '+(i+2))}
 })
 // Les exports CAO peuvent fournir une ligne par repère pour une même référence.
 const grouped=new Map(),seen=new Set(),result=[]
 for(const row of rows){
  if(!row.designators){result.push(row);continue}
  for(const ref of row.designators.split(/[,;\s]+/).filter(Boolean)){
   check(!seen.has(ref),'Repère déjà présent dans le CSV · '+ref)
   seen.add(ref)
  }
  const key=JSON.stringify([row.code,row.mpn,row.label,row.footprint,row.value,row.price,row.currency])
  const prior=grouped.get(key)
  if(prior){
   prior.designators+=','+row.designators
   prior.qty+=row.qty
  }else{grouped.set(key,row);result.push(row)}
 }
 return result
}
export function exportBom(lines){
 const cell=v=>'"'+String(v??'').replace(/^(?=[=+@\-\t\r])/,"'").replaceAll('"','""')+'"'
 return '\uFEFF'+columns.join(';')+'\r\n'+lines.map(l=>[l.label,l.code||l.lcsc,l.mpn,l.per_card??l.qty,l.price==null?'':l.price/1e6,l.currency,l.designators,l.component_value,l.footprint].map(cell).join(';')).join('\r\n')
}
function lines(db,id){
 return db.prepare(`SELECT b.*,p.unit_micros inventoryPrice,p.currency inventoryCurrency,pr.built,o.payload offer,pr.archived,pr.batch,a.qty stock,coalesce((SELECT -sum(delta) FROM movement WHERE project_id=b.project_id AND part_id=b.part_id),0) consumed,coalesce(nullif(p.mpn,''),b.reference) mpn,p.lcsc,p.name,coalesce(a.qty-a.held,0) free,
  l.box,l.drawer,l.slot FROM bom b JOIN project pr ON pr.id=b.project_id LEFT JOIN offer o ON o.code=b.code LEFT JOIN part p ON p.id=b.part_id
  LEFT JOIN available a ON a.id=p.id LEFT JOIN primary_bin x ON x.part_id=p.id
  LEFT JOIN location l ON l.id=x.location_id WHERE b.project_id=? ORDER BY b.id`).all(id).map(({inventoryPrice,inventoryCurrency,offer,archived,batch,...l})=>{
   if(!archived&&!batch&&!l.manual_price){
    if(inventoryPrice!=null){l.price=inventoryPrice;l.currency=inventoryCurrency}
    else if(l.price==null&&offer){
     const source=JSON.parse(offer)
     l.price=quote(source,l.qty)
     if(l.price!=null)l.currency=source.currency
    }
   }
   return {...l,missing:l.assembly!=='manuel'?0:Math.max(0,l.qty-(l.per_card??0)*l.built-l.reserved-l.free)}
  })
}
function freezePrices(db,rows){
 const update=db.prepare('UPDATE bom SET price=?,currency=? WHERE id=? AND manual_price=0')
 for(const l of rows)update.run(l.price,l.currency,l.id)
}
function taskSummary(db,p){
 const tasks=db.prepare('SELECT * FROM task WHERE project_id=? ORDER BY position,id').all(p.id)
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
 return {pcb,files:assemblyFiles(files,bom),bom:exportBom(bom.filter(l=>l.assembly!=='absent')),missing:bom.filter(l=>l.missing>0)}
}
export function workspace(db){
 return {
  offers:db.prepare('SELECT * FROM offer ORDER BY code').all().map(r=>({...JSON.parse(r.payload),synced:r.synced})),
  projects:db.prepare('SELECT * FROM project ORDER BY id DESC').all().map(p=>({...p,
   ...taskSummary(db,p),...guided(db,p.id),reports:reports(db,p.id),lots:lots(db,p.id),costs:JSON.parse(p.costs),
   invoices:db.prepare('SELECT * FROM invoice WHERE project_id=? ORDER BY issued DESC,id DESC').all(p.id).map(i=>({...i,covers:invoiceKeys(JSON.parse(i.covers))})),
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
 if(a.type==='board-csv'){
  const kind=classify(a.text)
  check(kind!=='placement','Utilisez le bouton Placement des composants pour conserver le fichier original.')
  if(kind==='bom')return projectAction(db,{...a,type:'import'})
  const rows=records(a.text)
  const pcb=one('SELECT * FROM pcb WHERE project_id=?',a.id)
  const details=rows.map(row=>Object.entries(row).map(([k,v])=>k+' · '+v).join(' | ')).join('\n')
  return projectAction(db,{...a,type:'pcb',reference:rows[0].pcb||pcb?.reference,fabrication:[pcb?.fabrication,details].filter(Boolean).join('\n')})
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
  if(status==='Terminé')check(!one('SELECT 1 FROM guide WHERE project_id=?',id),'Terminez le montage guidé')
  if(status==='Terminé')check(!one('SELECT id FROM project WHERE id=? AND built>0',id),'Utilisez le bilan du projet')
  if(status==='Terminé')run('UPDATE bom SET reserved=0 WHERE project_id=?',id)
  check(run('UPDATE project SET name=?,kind=?,description=?,status=?,priority=?,start=?,due=?,notes=?,image=?,revision=revision+1 WHERE id=? AND revision=? AND archived=0',...values,id,a.revision).changes,'Fiche modifiée')
  return id
 }
 const p=one('SELECT * FROM project WHERE id=?',id)
 check(p&&p.revision===a.revision,'Projet modifié, rouvrez la fiche')
 if(one('SELECT 1 FROM guide WHERE project_id=?',id))check(['guide','task','invoice','attachment-add','pcb','price'].includes(a.type),'Terminez ou abandonnez le montage guidé')
 if(a.type==='close-project'||a.type==='reopen'){
  const rows=lines(db,id)
  if(a.type==='close-project')freezePrices(db,rows)
  return closeProject(db,p,rows,a)
 }
 if(p.built)check(!['activate','finish','assemble','reserve','line','drop','import','assembly','price'].includes(a.type),'Des lots existent. Utilisez les commandes de lot ou le bilan.')
 if(a.type==='start-planning'){
  check(!p.archived&&!p.batch&&['Prévu','En pause'].includes(p.status)&&a.confirmed===true)
  run("UPDATE project SET status='En cours',revision=revision+1 WHERE id=?",id)
  return id
 }
 if(a.type==='activate'||a.type==='finish'){
  check(a.confirmed===true&&!p.archived&&!p.batch&&(a.type==='finish'?p.active:!p.active),'Action non confirmée ou projet déjà traité')
  const projectLines=lines(db,id).filter(l=>l.assembly==='manuel')
  check(lines(db,id).length,'BOM vide')
  if(a.type==='activate'){
   for(const l of projectLines){const available=one('SELECT qty-held free FROM available WHERE id=?',l.part_id);check(available&&available.free+l.reserved>=l.qty,'Stock disponible insuffisant ou référence à associer')}
   run("UPDATE bom SET reserved=qty WHERE assembly='manuel' AND project_id=?",id)
   run("UPDATE project SET active=1,status='En cours',revision=revision+1 WHERE id=?",id)
  }else{
   freezePrices(db,lines(db,id))
   const batch=projectLines.length?randomUUID():null
   for(const l of projectLines){const available=one('SELECT qty-held free FROM available WHERE id=?',l.part_id);check(available&&available.free+l.reserved>=l.qty,'Stock disponible insuffisant ou référence à associer');run('UPDATE bom SET reserved=0 WHERE id=?',l.id);withdraw(db,l.part_id,l.qty,'Projet terminé',id,batch+':'+l.id)}
   run('UPDATE project SET batch=? WHERE id=?',batch,id)
   closeProject(db,{...p,batch},lines(db,id),{cost:'',currency:JSON.parse(p.costs).currency,notes:'',...a})
  }
  return id
 }
 if(a.type==='archive'&&p.archived&&one('SELECT id FROM closing WHERE project_id=? AND reopened_at IS NULL',id))
  return closeProject(db,p,lines(db,id),{...a,type:'reopen'})
 run('UPDATE project SET revision=revision+1 WHERE id=?',id)
 const list=lines(db,id)
 if(a.type==='guide')return guideAction(db,a,p,list)
 if(['lot','lot-cancel'].includes(a.type))return lotAction(db,a,p,list)
 const held=list.some(l=>l.reserved)
 if(a.type==='archive'){
  check(a.confirmed===true&&!p.active)
  if(!p.archived)freezePrices(db,list)
  run('UPDATE bom SET reserved=0 WHERE project_id=?',id)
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
 if(a.type==='task'){taskAction(db,a);return id}
 if(a.type==='boards'||a.type==='costs'||a.type==='invoice'&&(a.invoice||a.remove)){finances(db,a);return id}
 if(a.type==='pcb'){
  run('INSERT INTO pcb VALUES(?,?,?) ON CONFLICT(project_id) DO UPDATE SET reference=excluded.reference,fabrication=excluded.fabrication',id,clean(a.reference??''),clean(a.fabrication??'',4000))
  return id
 }
 if(a.type==='attachment-add'||a.type==='invoice'){
  check(a.confirmed===true&&typeof a.name==='string'&&a.name.length<=180&&typeof a.data==='string'&&a.data.length<=20_000_000,'Fichier invalide')
  const role=a.type==='invoice'?'invoice':a.role??'project'
  check(!/[\\/:\x00-\x1f]/.test(a.name)&&/^[A-Za-z0-9+/]+={0,2}$/.test(a.data),'Nom ou contenu incorrect')
  const allowed=role==='invoice'?['.pdf']:role==='gerber'?['.gbr','.gtl','.gbl','.gts','.gbs','.gto','.gbo','.gko','.drl','.zip']:
   role==='placement'?['.csv','.pos','.txt']:role==='bom'?['.csv']:role!=='project'?[]:['.kicad_pro','.kicad_pcb','.kicad_sch','.stl','.step','.csv','.pdf','.png','.jpg','.jpeg']
  const lower=a.name.toLowerCase();check((role==='gerber'&&layer.test(lower))||allowed.some(ext=>lower.endsWith(ext)),'Type de fichier non pris en charge')
  const data=Buffer.from(a.data,'base64');check(data.length&&data.toString('base64')===a.data&&data.length<=10*1024*1024,'Fichier trop volumineux')
  if(role==='gerber')checkGerber(lower,data)
  if((role==='bom'||role==='placement')&&lower.endsWith('.csv')){
   const text=decode(data)
   check(classify(text)===role,'CSV mal classé. Vérifiez le type de fichier.')
  }
  const sha=createHash('sha256').update(data).digest('hex')
  if(role==='invoice'){
   check(data.subarray(0,5).toString()==='%PDF-'&&data.includes('%%EOF'),'PDF invalide')
   check(!one("SELECT 1 FROM attachment WHERE project_id=? AND kind='invoice' AND sha256=?",id,sha),'PDF déjà enregistré')
  }
  const file=run('INSERT INTO attachment(project_id,relative_path,name,mime,size,sha256,kind,data) VALUES(?,?,?,?,?,?,?,?)',id,a.name,a.name,a.mime||'application/octet-stream',data.length,sha,role,data).lastInsertRowid
  if(role==='invoice')finances(db,{...a,file})
  return id
 }
 check(!p.batch,'Assemblage déjà effectué')
 if(['reserve','release','assemble'].includes(a.type)){
  if(a.type==='assemble')freezePrices(db,list)
  check(!(a.type==='assemble'&&p.active),'Utilisez Terminer le projet actif')
  check(a.confirmed===true&&list.some(l=>l.assembly==='manuel'),'Confirmation requise ou BOM vide')
  if(a.type==='release'){
   check(held)
   run('UPDATE bom SET reserved=0 WHERE project_id=?',id)
  }else{
   const batch=randomUUID()
   for(const l of list.filter(l=>l.assembly==='manuel')){
    const available=one('SELECT qty-held free FROM available WHERE id=?',l.part_id)
    check(available&&available.free+l.reserved>=l.qty,'Stock disponible insuffisant ou référence à associer')
    if(a.type==='reserve'){
     // Une nouvelle demande est idempotente.
     run('UPDATE bom SET reserved=qty WHERE id=?',l.id)
    }else{
     run('UPDATE bom SET reserved=0 WHERE id=?',l.id)
     withdraw(db,l.part_id,l.qty,'Assemblage',id,batch+':'+l.id)
    }
   }
   if(a.type==='assemble')run('UPDATE project SET batch=? WHERE id=?',batch,id)
  }
  return id
 }
 if(a.type==='assembly'){
  check(Array.isArray(a.lines)&&a.lines.length)
  for(const key of a.lines){
   const l=list.find(l=>l.id===key)
   check(l)
   const mode=a.mode??l.assembly
   const compatible=Number(a.compatible??l.compatible)
   check(['manuel','jlc','absent'].includes(mode))
   check(mode!=='jlc'||compatible===1,'Confirmez la compatibilité JLCPCB de chaque référence sélectionnée.')
   run("UPDATE bom SET compatible=?,assembly=?,reserved=CASE WHEN ?='manuel' THEN reserved ELSE 0 END WHERE id=?",compatible,mode,mode,key)
  }
  return id
 }
 if(a.type==='price'){
  const l=list.find(l=>l.id===a.line)
  check(l)
  const part=l.part_id&&one('SELECT * FROM part WHERE id=?',l.part_id)
  run('UPDATE bom SET manual_price=?,price=?,currency=? WHERE id=?',Number(!!a.price),a.price?micros(a.price):part?.unit_micros??null,a.price?l.currency:part?.currency||'EUR',l.id)
  return id
 }
 if(a.type==='drop'){
  check(a.confirmed===true&&run('DELETE FROM bom WHERE project_id=? AND id=?',id,a.line).changes)
  return id
 }
 check(['line','import'].includes(a.type))
 const rows=a.type==='import'?importBom(a.text):[a]
 for(const r of rows){
  const perCard=amount(r.qty)
  const qty=amount(perCard*JSON.parse(p.costs).boards)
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
  const cost=price??part?.unit_micros??fromCatalog??null
  const unit=currency(price!=null?r.currency:part?.unit_micros!=null?part.currency:fromCatalog!=null?offer.currency:part?.currency||'EUR')
  const line=a.type==='line'?a.line||0:0
  check(!one('SELECT 1 FROM bom WHERE project_id=? AND id<>? AND (part_id=? OR (code=? AND code<>?) OR (part_id IS NULL AND ? IS NULL AND label=? AND code=? AND footprint=? AND reference=?))',id,line,part?.id??null,code,'',part?.id??null,label,code,r.footprint||'',r.mpn||''),'Composant déjà présent, modifiez sa quantité')
  const args=[part?.id??null,label,qty,perCard,code,cost,unit,clean(r.mpn||part?.mpn||offer?.mpn||''),Number(price!=null),id]
  if(line){
   const old=list.find(l=>l.id===line)
   check(old,'Ligne absente')
   const same=old.part_id===(part?.id??null)&&old.code===code
   if(!same)run("UPDATE bom SET compatible=0,assembly='manuel',reserved=0,footprint=?,component_value=? WHERE id=?",part?.footprint??'',part?.value??'',line)
   if(r.designators!==undefined)run('UPDATE bom SET designators=? WHERE id=?',clean(r.designators,4000),line)
   run("UPDATE bom SET reserved=CASE WHEN part_id IS ? THEN min(reserved,?) ELSE 0 END WHERE id=? AND project_id=?",part?.id??null,qty,line,id)
   check(run('UPDATE bom SET part_id=?,label=?,qty=?,per_card=?,code=?,price=?,currency=?,reference=?,manual_price=? WHERE project_id=? AND id=?',...args,line).changes)}
  else {const added=run('INSERT INTO bom(part_id,label,qty,per_card,code,price,currency,reference,manual_price,project_id) VALUES(?,?,?,?,?,?,?,?,?,?)',...args).lastInsertRowid
   run('UPDATE bom SET designators=?,footprint=?,component_value=? WHERE id=?',clean(r.designators??'',4000),clean(r.footprint??part?.footprint??''),clean(r.value??part?.value??''),added)
  }
 }
 return id
}
