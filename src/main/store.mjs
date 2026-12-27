import {withdraw} from './lots.mjs'
import {distribution,relocate} from './bins.mjs'
import {statistics} from './statistics.mjs'
import {documentAction} from './technical.mjs'
import {recordMeasurement} from './measurements.mjs'
import {kits,kitAction} from './kits.mjs'
import {validBackup} from './automatic.mjs'
import {purchasePlan,orderAction} from './orders.mjs'
import {alerts} from './alerts.mjs'
import {allocate} from './planning.mjs'
import {categories,categoryAction,resolveBin,extras,transfer} from './parts.mjs'
import {importInventory} from './inventory-csv.mjs'
import {locationsFor,identify} from './components.mjs'
import {clean,official,micros,currency} from './catalog.mjs'
import {workspace,projectAction,fabrication} from './projects.mjs'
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
  const latest=10
  function saveUnits(id,m){
    db.prepare('UPDATE part SET si=?,dimension=?,electrical=? WHERE id=?').run(m.si,m.dimension,JSON.stringify(m.electrical),id)
  }
  try{
    if(version>latest)throw Error('Version de base plus récente que l’application')
    for(let n=version+1;n<=latest;n++){
      if(version && path!==':memory:'){
        db.prepare('VACUUM INTO ?').run(path+'.avant-v'+n+'-'+Date.now()+'-'+randomUUID()+'.sqlite')
      }
      const file='./db/'+String(n).padStart(3,'0')+'.sql'
      const sql=readFileSync(new URL(file,import.meta.url),'utf8')
      if(n!==7){db.exec(sql);continue}
      db.exec('BEGIN IMMEDIATE')
      db.exec(sql)
      for(const row of db.prepare('SELECT id,name,value,category,attributes FROM part').all()){
        saveUnits(row.id,identify({...row,attributes:JSON.parse(row.attributes)},true))
      }
      db.exec('COMMIT')
    }
  }catch(error){db.close();throw error}
  db.exec(`CREATE TABLE IF NOT EXISTS primary_bin(
    part_id INTEGER PRIMARY KEY REFERENCES part, location_id INTEGER NOT NULL REFERENCES location
  ) STRICT`)
  if(version<8)allocate(db)
  function snapshot(lazy=false){
    const bins=distribution(db)
    const data=alerts({
      ...workspace(db),
      reviews:db.prepare('SELECT * FROM review').all(),
      documents:db.prepare('SELECT id,part_id,kind,name,sha256,note,created_at FROM technical ORDER BY id DESC').all(),
      measurements:db.prepare('SELECT id,part_id,project_id,card,kind,unit,taken,instrument,note,expected,measured,conforms,photo IS NOT NULL hasPhoto FROM measurement ORDER BY taken DESC,id DESC').all(),
      kits:kits(db),
      orders:db.prepare('SELECT * FROM purchase ORDER BY id DESC').all(),
      storage:db.prepare('SELECT * FROM storage ORDER BY name').all(),
      preferences:Object.fromEntries(db.prepare('SELECT * FROM preference').all().map(r=>[r.key,JSON.parse(r.payload)])),
      categories:categories(db),
      locations:locationsFor(db.prepare('SELECT * FROM location').all()),
      trash: db.prepare(`SELECT p.id,p.name,l.box,l.drawer,l.slot,COALESCE(SUM(m.delta),0) qty
        FROM trash t JOIN part p ON p.id=t.part_id JOIN primary_bin b ON b.part_id=p.id
        JOIN location l ON l.id=b.location_id LEFT JOIN movement m ON m.part_id=p.id
        GROUP BY p.id ORDER BY t.removed_at DESC,p.id DESC`).all(),
      parts: db.prepare(`SELECT p.id,p.name,p.si,p.dimension,p.electrical,p.added,p.modified,p.category,p.auto_name,${lazy?"CASE WHEN p.photo IS NOT NULL AND p.photo<>'' THEN 'atelier-photo://local/'||p.id||'/'||p.edit_version END":"p.photo"} photo,p.mounting,p.attributes,p.notes,p.edit_version,CASE WHEN l.box||l.drawer||l.slot='' THEN NULL ELSE l.id END location,p.footprint,p.maker,p.mpn,p.lcsc,p.threshold,p.inherit_threshold,p.muted_until,p.value,p.specs,p.unit_micros,p.currency,s.qty,s.held,l.box,l.drawer,l.slot
        FROM part p JOIN available s USING(id) JOIN primary_bin b ON b.part_id=p.id
        JOIN location l ON l.id=b.location_id ORDER BY p.id DESC`).all().map(p=>({...p,bins:bins.get(p.id)??[],electrical:JSON.parse(p.electrical),attributes:JSON.parse(p.attributes)})),
      history: db.prepare(`SELECT m.id,p.name,m.delta,m.created_at,m.reason FROM movement m
        JOIN movement_label p ON m.id=p.movement_id ORDER BY m.id DESC LIMIT 50`).all()
    })
    return {...data,purchases:purchasePlan(data)}
  }
  function change(action){
    db.exec('BEGIN IMMEDIATE')
    try{
      const id=apply(action)
      const passive=['release','preference','task','invoice','technical','measurement','review','mute','purchase','relocate']
      if(!passive.includes(action.type)&&(action.type!=='guide'||action.action==='Confirmer'))allocate(db)
      db.exec('COMMIT')
      return id
    }catch(error){db.exec('ROLLBACK');throw error}
  }
  function apply(action){
      let id,bin,delta,reason
      if(action.type==='relocate')return relocate(db,action)
      if(action.type==='review'){
        const {first,second,versions,decision}=action
        if(!['À vérifier','Distinctes','Doublon probable'].includes(decision)||number(first,1)>=number(second,1)||
          ![first,second].every((id,i)=>db.prepare('SELECT edit_version FROM part JOIN stock USING(id) WHERE id=?').get(id)?.edit_version===number(versions[i])))
          throw new RangeError('Fiches modifiées ou décision invalide')
        db.prepare(`INSERT INTO review VALUES(?,?,?,?,?) ON CONFLICT(first_id,second_id)
          DO UPDATE SET first_version=excluded.first_version,second_version=excluded.second_version,decision=excluded.decision`)
          .run(first,second,versions[0],versions[1],decision)
        return first
      }
      if(action.type==='technical')return documentAction(db,action)
      if(action.type==='measurement')return recordMeasurement(db,action)
      if(action.type==='kit')return kitAction(db,action)
      if(['purchase','purchase-state'].includes(action.type))return orderAction(db,action)
      if(action.type==='inventory-import'){
        if(action.confirmed!==true)throw new RangeError('Confirmation requise')
        const rows=importInventory(action.text)
        for(const row of rows)apply({...row,type:'add'})
        return rows.length
      }
      if(action.type==='storage'){
        const name=field(action.name,true),kind=field(action.kind,true),cells=number(action.cells,1)
        if(cells>1000||!['Boîte','Tiroir','Casier','Compartiment','Étagère'].includes(kind))throw new RangeError('Rangement invalide')
        id=db.prepare('INSERT INTO storage(name,kind,cells) VALUES(?,?,?)').run(name,kind,cells).lastInsertRowid
        for(let i=1;i<=cells;i++)resolveBin(db,{box:name,slot:String(i)})
        return id
      }
      if(action.type==='preference'){
        const {key,value}=action
        const valid=key==='format'?['40x20','60x30','80x40'].includes(value):key==='backup'?validBackup(value):key==='margin'?number(value)<=100:key==='threshold'?number(value)>=0:key==='view'?['table','cards','location'].includes(value):
          key==='theme'?['light','dark'].includes(value):
          key==='widgets'&&Array.isArray(value)&&value.length<=20&&value.every(w=>typeof w.key==='string'&&w.key.length<50&&typeof w.visible==='boolean'&&[1,2,3].includes(w.size))
        if(!valid)throw new RangeError('Préférence incorrecte')
        db.prepare('INSERT INTO preference VALUES(?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload').run(key,JSON.stringify(value))
        return 0
      }
      if(action.type==='mute'){
        const days=number(action.days)
        if(days>365)throw new RangeError('Durée invalide')
        const until=days?new Date(Date.now()+days*86400000).toISOString():null
        if(!db.prepare('UPDATE part SET muted_until=? WHERE id=?').run(until,number(action.id,1)).changes)throw new RangeError('Fiche absente')
        return action.id
      }
      if(action.type==='adjust'){
        const row=db.prepare('SELECT qty FROM available WHERE id=?').get(action.id)
        if(!action.confirmed||!row||row.qty!==action.previousQty)throw new RangeError('Confirmez le stock actuel')
        action={...action,type:'move',delta:number(action.qty)-row.qty,reason:'Correction de stock'}
      }
      if(['category-add','category-edit','category-remove'].includes(action.type)){
        id=categoryAction(db,action)
      }else if(action.type==='add'){
        const m=identify({category:'Autres',...action})
        const {category='Autres',footprint='',maker='',mpn='',lcsc='',threshold=0,qty=0}=action
        bin=resolveBin(db,action)
        id=db.prepare('INSERT INTO part(name,category,footprint,maker,mpn,lcsc,threshold,auto_name) VALUES(?,?,?,?,?,?,?,?)')
          .run(field(m.name,true),field(category,true),field(footprint),field(maker),field(mpn),field(lcsc),number(threshold),Number(!action.name?.trim())).lastInsertRowid
        if(action.threshold==null||action.inherit===true)db.prepare('UPDATE part SET inherit_threshold=1 WHERE id=?').run(id)
        if(action.specs||action.value||action.datasheet||action.url){
          db.prepare('UPDATE part SET value=?,specs=?,datasheet=?,purchase_url=? WHERE id=?')
            .run(clean(action.value??''),clean(action.specs??'',1000),action.datasheet?official(action.datasheet):'',action.url?official(action.url):'',id)
        }
        db.prepare('INSERT INTO primary_bin VALUES(?,?)').run(id,bin)
        extras(db,id,{...action,category})
        if(action.price)db.prepare('UPDATE part SET unit_micros=?,currency=? WHERE id=?').run(micros(action.price),currency(action.currency||'EUR'),id)
        saveUnits(id,m)
        delta=number(qty)
        reason='Stock initial'
      }else if(action.type==='edit'){
        id=number(action.id,1)
        const old=db.prepare('SELECT p.*,s.qty,b.location_id FROM part p JOIN stock s USING(id) JOIN primary_bin b ON b.part_id=p.id WHERE p.id=?').get(id)
        const keys=['edit_version','name','category','maker','mpn','lcsc','footprint','threshold','value','specs','unit_micros','currency']
        if(!old||keys.some(k=>old[k]!==action.previous?.[k]))throw new RangeError('Fiche modifiée ou indisponible. Rouvrez l’inventaire.')
        if(action.inherit!==undefined||action.threshold!==undefined)
          db.prepare('UPDATE part SET inherit_threshold=? WHERE id=?').run(Number(action.inherit===true),id)
        action={...old,value:old.value??'',specs:old.specs??'',maker:old.maker??'',mpn:old.mpn??'',footprint:old.footprint??'',lcsc:old.lcsc??'',photo:undefined,attributes:undefined,...action}
        const attrs=action.attributes??JSON.parse(old.attributes)
        const unchanged=old.category===action.category&&(old.value??'')===action.value&&JSON.stringify(attrs)===old.attributes
        const autoName=!action.name?.trim()||old.auto_name&&action.name===old.name
        const m=identify({...action,name:autoName?'':action.name,attributes:attrs},unchanged)
        action.name=m.name
        const lcsc=field(action.lcsc),mpn=field(action.mpn)
        if((lcsc!==(old.lcsc??'')||mpn!==(old.mpn??''))&&db.prepare('SELECT 1 FROM bom WHERE part_id=?').get(id))
          throw new RangeError('Références verrouillées tant que la fiche est liée à une BOM.')
        if(lcsc&&lcsc!==old.lcsc&&!/^C[1-9]\d{0,11}$/.test(lcsc))throw new RangeError('Référence LCSC invalide.')
        const price=action.price===undefined?old.unit_micros:action.price===''?null:micros(action.price)
        db.prepare(`UPDATE part SET modified=CURRENT_TIMESTAMP,auto_name=?,name=?,category=?,maker=?,mpn=?,lcsc=?,footprint=?,threshold=?,
          value=?,specs=?,unit_micros=?,currency=? WHERE id=?`).run(
          Number(autoName),field(action.name,true),field(action.category,true),field(action.maker),mpn,lcsc,field(action.footprint),
          number(action.threshold),field(action.value),clean(action.specs,1000),price,currency(action.currency),id)
        extras(db,id,action,old)
        if(price!==old.unit_micros||old.currency!==action.currency)db.prepare('UPDATE bom SET price=?,currency=? WHERE part_id=? AND manual_price=0 AND project_id IN (SELECT id FROM project WHERE batch IS NULL AND archived=0)').run(price,action.currency,id)
        saveUnits(id,m)
        if(['box','drawer','slot'].some(k=>Object.hasOwn(action,k))){
          bin=resolveBin(db,action)
          const balance=db.prepare('SELECT qty FROM bin_stock WHERE part_id=? AND location_id=?').get(id,old.location_id)
          transfer(db,id,old.location_id,bin,balance?.qty??0)
          db.prepare('UPDATE primary_bin SET location_id=? WHERE part_id=?').run(bin,id)
        }
      }else if(action.type==='remove'||action.type==='restore'){
        id=number(action.id,1)
        if(action.type==='remove'&&db.prepare("SELECT 1 FROM bom JOIN guide USING(project_id) WHERE part_id=? AND assembly='manuel'").get(id))throw new RangeError('Montage guidé en cours')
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
      if(delta<0)withdraw(db,id,-delta,reason)
      else if(delta) db.prepare('INSERT INTO movement(part_id,location_id,delta,reason,operation_key) VALUES(?,?,?,?,?)')
        .run(id,bin,delta,reason,randomUUID())
      return id
  }
  return {snapshot,change,
    preference:key=>JSON.parse(db.prepare('SELECT payload FROM preference WHERE key=?').get(key)?.payload??'null'),
    statistics:(from,to)=>statistics(db,snapshot(true),from,to),
    readingPhoto:id=>db.prepare('SELECT photo FROM measurement WHERE id=?').get(number(id,1))?.photo,
    photo:id=>db.prepare('SELECT photo FROM part WHERE id=?').get(number(id,1))?.photo,
    technical:id=>db.prepare('SELECT name,data,sha256 FROM technical WHERE id=?').get(number(id,1)),
    attachment:id=>db.prepare('SELECT name,data,sha256,kind FROM attachment WHERE id=?').get(number(id,1)),
    fabrication:id=>fabrication(db,number(id,1)),close:()=>db.close()}
}
