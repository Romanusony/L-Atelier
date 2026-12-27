import {randomUUID} from 'node:crypto'
import {clean,requireValid} from './catalog.mjs'
import {canonical,standard,mountings,formFields} from './components.mjs'

export function resolveBin(db,a){
 const loc=['box','drawer','slot'].map(k=>clean(a[k]??''))
 db.prepare('INSERT OR IGNORE INTO location(box,drawer,slot) VALUES(?,?,?)').run(...loc)
 return db.prepare('SELECT id FROM location WHERE box=? AND drawer=? AND slot=?').get(...loc).id
}

// Dans la transaction appelante, créditer avant de débiter pour maintenir les réservations.
export function transfer(db,id,from,to,qty){
 if(from===to||!qty)return
 const write=db.prepare('INSERT INTO movement(part_id,location_id,delta,reason,operation_key) VALUES(?,?,?,?,?)')
 const label=bin=>{
  const {box,drawer,slot}=db.prepare('SELECT * FROM location WHERE id=?').get(bin)
  return [box,drawer,slot].filter(Boolean).join(' · ')||'Non rangé'
 }
 write.run(id,to,qty,'Transfert depuis '+label(from),randomUUID())
 write.run(id,from,-qty,'Transfert vers '+label(to),randomUUID())
}
export function image(value){
 if(!value)return ''
 requireValid(typeof value==='string'&&value.length<=1400000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value),'Image locale invalide')
 const bytes=Buffer.from(value.split(',')[1],'base64')
 const type=bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':
  bytes.subarray(0,3).toString('hex')==='ffd8ff'?'jpeg':
  bytes.toString('latin1',0,4)==='RIFF'&&bytes.toString('latin1',8,12)==='WEBP'?'webp':null
 requireValid(type&&value.startsWith('data:image/'+type+';')&&bytes.length<=1048576,'Image invalide ou trop lourde')
 return value
}
export function extras(db,id,a,old={}){
 const mounting=a.mounting??old.mounting??''
 requireValid(typeof mounting==='string'&&Object.hasOwn(mountings,mounting),'Montage invalide')
 const category=clean(a.category,150,true)
 if(!standard.includes(canonical(category)))db.prepare('INSERT OR IGNORE INTO custom_category(name) VALUES(?)').run(category)
 let attributes=old.attributes??'{}'
 if(a.attributes!==undefined){
  requireValid(a.attributes&&typeof a.attributes==='object'&&!Array.isArray(a.attributes))
  const allowed=formFields(category).extra
  const entries=Object.entries(a.attributes).map(([k,v])=>{
   requireValid(allowed.includes(k),'Caractéristique inconnue')
   const value=clean(v)
   if(category==='Stripboard'&&k.endsWith('(mm)')&&value){
    requireValid(/^\d+([.,]\d+)?$/.test(value)&&Number(value.replace(',','.'))>0,
     k+' doit être un nombre positif, par exemple 2,54.')
   }
   return [k,value]
  })
  attributes=JSON.stringify(Object.fromEntries(entries))
 }
 db.prepare('UPDATE part SET mounting=?,attributes=?,notes=?,photo=?,edit_version=edit_version+1 WHERE id=?')
  .run(mounting,attributes,clean(a.notes??old.notes??'',2000),a.photo===undefined?old.photo??null:image(a.photo),id)
}
export function categories(db){
 return [...standard.map(name=>({name,custom:false,image:''})),...db.prepare('SELECT * FROM custom_category ORDER BY name').all()
  .filter(c=>!standard.includes(canonical(c.name))).map(c=>({...c,custom:true}))]
}
export function categoryAction(db,a){
 const create=a.type==='category-add',remove=a.type==='category-remove'
 const old=create?null:categories(db).find(c=>c.custom&&c.name===a.previous)
 requireValid(create||old,'Catégorie inconnue ou protégée')
 const name=remove?'Autres':clean(a.name,150,true)
 if(!remove){
  requireValid(!standard.includes(canonical(name))&&!categories(db).some(c=>c.name!==old?.name&&c.name.localeCompare(name,'fr',{sensitivity:'base'})===0),'Catégorie déjà présente')
  const photo=a.image===undefined?old?.image??'':image(a.image)
  if(create)db.prepare('INSERT INTO custom_category VALUES(?,?)').run(name,photo)
  else db.prepare('UPDATE custom_category SET name=?,image=? WHERE name=?').run(name,photo,old.name)
 }else db.prepare('DELETE FROM custom_category WHERE name=?').run(old.name)
 if(old)db.prepare('UPDATE part SET category=?,edit_version=edit_version+1 WHERE category=?').run(name,old.name)
 return 0
}
