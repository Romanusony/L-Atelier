import {createHash} from 'node:crypto'
import {amount,clean,requireValid as check} from './catalog.mjs'
import {image} from './parts.mjs'
export function documentAction(db,a){
 check(a.confirmed===true&&db.prepare('SELECT id FROM stock WHERE id=?').get(amount(a.part)),'Fiche indisponible')
 check(['Fiche technique','Image','Note','Brochage','Référence de fiche technique','Fabrication','Empreinte','Symbole'].includes(a.kind))
 const name=clean(a.name,150,true),note=clean(a.note,5000)
 let data=null,sha=null
 if(a.data){
  check(!/[\\/:*?"<>|\x00-\x1f]/.test(name)&&/\.(pdf|png|jpe?g|webp|txt|md|kicad_mod|kicad_sym|kicad_pcb|kicad_sch|gbr|drl|step|stl)$/i.test(name),'Nom ou format refusé')
  check(typeof a.data==='string'&&a.data.length<=14e6,'Document trop volumineux')
  data=Buffer.from(a.data,'base64')
  check(data.length&&data.length<=10485760&&data.toString('base64')===a.data,'Document invalide')
  const ext=name.split('.').at(-1).toLowerCase()
  if(ext==='pdf')check(data.subarray(0,5).toString()==='%PDF-'&&data.includes('%%EOF'),'PDF invalide')
  if(['jpg','jpeg','png','webp'].includes(ext))image('data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+a.data)
  sha=createHash('sha256').update(data).digest('hex')
 }else check(note,'Ajoutez un fichier ou une note')
 return db.prepare('INSERT INTO technical(part_id,kind,name,note,data,sha256) VALUES(?,?,?,?,?,?)')
  .run(a.part,a.kind,name,note,data,sha).lastInsertRowid
}
