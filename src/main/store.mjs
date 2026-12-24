import {categories,categoryAction,resolveBin,extras,transfer} from './parts.mjs'
import {locationsFor} from './components.mjs'
import {clean,official,micros,currency} from './catalog.mjs'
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
  const latest=5
  try{
    if(version>latest)throw Error('Version de base plus récente que l’application')
    if(version && version<latest && path!==':memory:'){
      db.prepare('VACUUM INTO ?').run(path+'.avant-v'+latest+'-'+Date.now()+'.sqlite')
    }
    for(let n=version+1;n<=latest;n++){
      const file='./db/'+String(n).padStart(3,'0')+'.sql'
      db.exec(readFileSync(new URL(file,import.meta.url),'utf8'))
    }
  }catch(error){db.close();throw error}
  db.exec(`CREATE TABLE IF NOT EXISTS primary_bin(
    part_id INTEGER PRIMARY KEY REFERENCES part, location_id INTEGER NOT NULL REFERENCES location
  ) STRICT`)
  function snapshot(){
    return {
      ...workspace(db),
      categories:categories(db),
      locations:locationsFor(db.prepare('SELECT * FROM location').all()),
      trash: db.prepare(`SELECT p.id,p.name,l.box,l.drawer,l.slot,COALESCE(SUM(m.delta),0) qty
        FROM trash t JOIN part p ON p.id=t.part_id JOIN primary_bin b ON b.part_id=p.id
        JOIN location l ON l.id=b.location_id LEFT JOIN movement m ON m.part_id=p.id
        GROUP BY p.id ORDER BY t.removed_at DESC,p.id DESC`).all(),
      parts: db.prepare(`SELECT p.id,p.name,p.category,p.photo,p.mounting,p.attributes,p.notes,p.edit_version,CASE WHEN l.box||l.drawer||l.slot='' THEN NULL ELSE l.id END location,p.footprint,p.maker,p.mpn,p.lcsc,p.threshold,p.value,p.specs,p.unit_micros,p.currency,s.qty,s.held,l.box,l.drawer,l.slot
        FROM part p JOIN available s USING(id) JOIN primary_bin b ON b.part_id=p.id
        JOIN location l ON l.id=b.location_id ORDER BY p.id DESC`).all().map(p=>({...p,attributes:JSON.parse(p.attributes)})),
      history: db.prepare(`SELECT m.id,p.name,m.delta,m.created_at,m.reason FROM movement m
        JOIN movement_label p ON m.id=p.movement_id ORDER BY m.id DESC LIMIT 50`).all()
    }
  }
  function change(action){
    db.exec('BEGIN IMMEDIATE')
    try {
      let id,bin,delta,reason
      if(['category-add','category-edit','category-remove'].includes(action.type)){
        id=categoryAction(db,action)
      }else if(action.type==='add'){
        const {name,category='Autres',footprint='',maker='',mpn='',lcsc='',threshold=0,qty=0}=action
        bin=resolveBin(db,action)
        id=db.prepare('INSERT INTO part(name,category,footprint,maker,mpn,lcsc,threshold) VALUES(?,?,?,?,?,?,?)')
          .run(field(name,true),field(category,true),field(footprint),field(maker),field(mpn),field(lcsc),number(threshold)).lastInsertRowid
        if(action.specs||action.value||action.datasheet||action.url){
          db.prepare('UPDATE part SET value=?,specs=?,datasheet=?,purchase_url=? WHERE id=?')
            .run(clean(action.value??''),clean(action.specs??'',1000),action.datasheet?official(action.datasheet):'',action.url?official(action.url):'',id)
        }
        db.prepare('INSERT INTO primary_bin VALUES(?,?)').run(id,bin)
        extras(db,id,{...action,category})
        delta=number(qty)
        reason='Stock initial'
      }else if(action.type==='edit'){
        id=number(action.id,1)
        const old=db.prepare('SELECT p.*,s.qty,b.location_id FROM part p JOIN stock s USING(id) JOIN primary_bin b ON b.part_id=p.id WHERE p.id=?').get(id)
        const keys=['edit_version','name','category','maker','mpn','lcsc','footprint','threshold','value','specs','unit_micros','currency']
        if(!old||keys.some(k=>old[k]!==action.previous?.[k]))throw new RangeError('Fiche modifiée ou indisponible. Rouvrez l’inventaire.')
        action={...old,value:old.value??'',specs:old.specs??'',maker:old.maker??'',mpn:old.mpn??'',footprint:old.footprint??'',lcsc:old.lcsc??'',photo:undefined,attributes:undefined,...action}
        const lcsc=field(action.lcsc),mpn=field(action.mpn)
        if((lcsc!==(old.lcsc??'')||mpn!==(old.mpn??''))&&db.prepare('SELECT 1 FROM bom WHERE part_id=?').get(id))
          throw new RangeError('Références verrouillées tant que la fiche est liée à une BOM.')
        if(lcsc&&lcsc!==old.lcsc&&!/^C[1-9]\d{0,11}$/.test(lcsc))throw new RangeError('Référence LCSC invalide.')
        const price=action.price===undefined?old.unit_micros:action.price===''?null:micros(action.price)
        db.prepare(`UPDATE part SET name=?,category=?,maker=?,mpn=?,lcsc=?,footprint=?,threshold=?,
          value=?,specs=?,unit_micros=?,currency=? WHERE id=?`).run(
          field(action.name,true),field(action.category,true),field(action.maker),mpn,lcsc,field(action.footprint),
          number(action.threshold),field(action.value),clean(action.specs,1000),price,currency(action.currency),id)
        extras(db,id,action,old)
        if(['box','drawer','slot'].some(k=>Object.hasOwn(action,k))){
          bin=resolveBin(db,action)
          transfer(db,id,old.location_id,bin,old.qty)
          db.prepare('UPDATE primary_bin SET location_id=? WHERE part_id=?').run(bin,id)
        }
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
