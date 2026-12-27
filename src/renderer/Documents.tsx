import {useState} from 'react'
import {importPhoto} from './photo.mjs'
import type {Panel} from './Register'
export type DocumentInfo={id:number,part_id:number,name:string,kind:string,note:string,sha256:string|null}
export function Documents({data,save,part}:Panel&{part:number}){
 const rows=data.documents.filter(d=>d.part_id===part)
 const [message,tell]=useState('')
 return <details><summary>Documentation locale · {rows.length}</summary>
 {rows.map(d=><div key={d.id}><strong>{d.kind} · {d.name}</strong><p className="notes">{d.note}</p>
 {d.sha256&&<button title={d.sha256} onClick={async()=>{try{if(await window.atelier.attachment(d.id,true))tell('Copie enregistrée.')}catch{tell('Copie impossible. Vérifiez le dossier ou l’intégrité du fichier.')}}}>Enregistrer une copie</button>}</div>)}
 <form onSubmit={async e=>{
 e.preventDefault()
 const form=e.currentTarget,f=new FormData(form),file=f.get('file') as File
 if(file.size>10485760){tell('Fichier limité à 10 Mo.');return}
 try{
 const photo=file.type.startsWith('image/')
 const payload=!file.size?'':photo?await importPhoto(file):await new Promise<string>((resolve,reject)=>{
 const reader=new FileReader()
 reader.onload=()=>resolve(String(reader.result))
 reader.onerror=reject
 reader.readAsDataURL(file)
 })
 const name=file.size?(photo?file.name.replace(/\.[^.]+$/,'')+'.webp':file.name):f.get('title')
 if(await save({type:'technical',confirmed:true,part,kind:f.get('kind'),note:f.get('note'),name,data:payload.split(',')[1]||''})){
 form.reset();tell('Document ajouté.')
 }else tell('Vérifiez le titre et le contenu du document.')
 }catch{tell('Lecture du fichier impossible.')}
 }}>
 <label>Type<select name="kind">{['Fiche technique','Image','Note','Brochage','Référence de fiche technique','Fabrication','Empreinte','Symbole'].map(k=><option key={k}>{k}</option>)}</select></label>
 <label>Titre si aucun fichier<input name="title" maxLength={150}/></label>
 <label>Note ou référence<textarea name="note" maxLength={5000}/></label>
 <label>Fichier local · 10 Mo<input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.kicad_mod,.kicad_sym,.kicad_pcb,.kicad_sch,.gbr,.drl,.step,.stl"/></label>
 <small>Images converties en WebP, 768 pixels maximum.</small>
 <button>Ajouter le document</button></form>
 <p aria-live="polite">{message}</p></details>
}
