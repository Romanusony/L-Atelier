import {useState} from 'react'
import {importPhoto} from './photo.mjs'
import type {Data} from './main'
import type {Project} from './Workshop'

export type Measurement={id:number,part_id:number|null,project_id:number|null,card:number|null,kind:string,unit:string,taken:string,instrument:string,note:string,expected:number|null,measured:number,conforms:number,hasPhoto:number}
const units:Record<string,string[]>={Tension:['V','mV','µV'],Courant:['A','mA','µA'],Résistance:['Ω','kΩ','MΩ','mΩ'],Température:['°C','K','°F'],Fréquence:['Hz','kHz','MHz','GHz']}
function Reading({m}:{m:Measurement}){
 const [photo,show]=useState('')
 return <p>{m.taken} · {m.instrument}{m.card?' · Carte '+m.card:''}<br/>
 <strong>{m.kind} · {m.measured.toLocaleString('fr',{maximumSignificantDigits:15})} {m.unit}</strong>
 {m.expected!=null&&' · Attendu '+m.expected+' '+m.unit}
 <small className={m.conforms?'':'alert'}>{m.conforms?'Conforme':'Non conforme'} · {m.note}</small>
 {!!m.hasPhoto&&<button onClick={async()=>show(photo?'':await window.atelier.readingPhoto(m.id))}>{photo?'Masquer':'Voir la photo'}</button>}
 {photo&&<img src={photo} alt="Photo de la mesure" style={{maxWidth:'100%'}}/>}</p>
}
export function Measurements({data,save,part,p}:{data:Data,save:(a:object)=>Promise<boolean>,part?:number,p?:Project}){
 const [kind,pick]=useState('Tension'),[error,fail]=useState('')
 const rows=data.measurements.filter(m=>part?m.part_id===part:m.project_id===p?.id)
 return <details><summary>Mesures électriques · {rows.length}</summary>
 {rows.map(m=><Reading m={m} key={m.id}/>)}
 {!p?.archived&&<form onSubmit={async e=>{
 e.preventDefault()
 const form=e.currentTarget,f=new FormData(form),file=f.get('photo') as File
 try{
 const photo=file.size?await importPhoto(file):''
 if(await save({...Object.fromEntries(f),type:'measurement',kind,part,project:p?.id,conforms:f.get('status')==='Conforme',photo})){
 form.reset();pick('Tension');fail('')
 }else fail('Vérifiez les données de mesure.')
 }catch{fail('Image invalide ou trop lourde.')}
 }}>
 {p&&<label>Numéro de carte (vide pour le projet)<input type="number" min="1" max={p.costs.boards} name="card"/></label>}
 <div className="fields">
 <label>Grandeur<select value={kind} onChange={e=>pick(e.target.value)}>{Object.keys(units).map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Unité<select key={kind} name="unit">{units[kind].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Attendu<input name="expected" inputMode="decimal"/></label>
 <label>Mesuré<input name="measured" inputMode="decimal" required/></label></div>
 <label>Instrument<input name="instrument" required/></label>
 <label>Date<input type="date" name="taken" required defaultValue={new Date().toLocaleDateString('sv-SE')}/></label>
 <label>Statut<select name="status" required defaultValue=""><option disabled value="">Choisir</option><option>Conforme</option><option>Non conforme</option></select></label>
 <label>Commentaire<textarea name="note"/></label><label>Photo facultative<input name="photo" type="file" accept="image/png,image/jpeg,image/webp"/></label>
 <button>Enregistrer la mesure</button>{error&&<p role="alert">{error}</p>}</form>}
 </details>
}
