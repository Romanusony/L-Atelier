import {useState} from 'react'
import {suggest} from '../main/matching.mjs'
import {place} from '../main/components.mjs'
import type {Panel} from './Register'
import type {Part} from './main'
export function Alternatives({data,save,part}:Panel&{part:Part}){
 const [open,set]=useState(false),[range,limit]=useState(5)
 const rows=open?suggest(data.parts,part,range):[]
 return <details onToggle={e=>set(e.currentTarget.open)}><summary>Équivalences en stock</summary>
 <label>Écart maximal (%)<input type="number" min="0" max="50" value={range} onChange={e=>limit(Math.min(50,Math.max(0,Number(e.target.value))))}/></label>
 <p>Vérifiez les brochages, tensions, puissances, tolérances et dimensions. Les associations de deux pièces nécessitent une adaptation manuelle.</p>
 {!rows.length&&<p>Aucune proposition disponible.</p>}
 {rows.map(({items,reason,confidence},i)=><div key={i}>
 <strong>{items.map(p=>p.name+' · '+place(p)).join(' + ')}</strong>
 <p>{reason} · Confiance {confidence}</p>
 {items.length===1&&data.projects.map(p=>{
 const line=p.lines.find(l=>l.part_id===part.id&&l.assembly==='manuel')
 if(!line?.per_card||p.archived||p.batch||p.built||p.guide||p.lines.some(l=>l.part_id===items[0].id))return null
 return <button key={p.id} onClick={()=>{
 if(confirm('Compatibilité vérifiée ? Remplacer '+part.name+' par '+items[0].name+' dans '+p.name+' et recalculer les réservations et le tarif ?'))
 save({type:'line',id:p.id,revision:p.revision,line:line.id,qty:line.per_card,part:items[0].id})
 }}>Remplacer dans {p.name}…</button>
 })}
 </div>)}</details>
}
