import {inventory,place} from './components.mjs'

const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
export function globalSearch(data,query){
 const words=fold(query.trim()).split(/\s+/)
 const match=(...values)=>words.every(w=>fold(values.join(' ')).includes(w))
 return {
  components:inventory(data.parts,{query}),
  projects:data.projects.filter(p=>match(p.name,p.description,p.notes,p.pcb?.reference,p.pcb?.fabrication,...p.tasks.map(t=>t.title))),
  locations:data.locations.filter(l=>match(place(l))),
  documents:data.projects.flatMap(p=>p.attachments.filter(a=>match(a.name)).map(a=>({...a,project:p.name}))),
  notes:[...data.parts,...data.projects].filter(p=>p.notes&&match(p.notes))
 }
}
export function dashboard({parts,projects}){
 const active=projects.filter(p=>!p.archived)
 return {
  references:parts.filter(p=>p.qty>0).length,
  total:parts.reduce((sum,p)=>sum+p.qty,0),
  low:inventory(parts,{low:true}),
  ongoing:active.filter(p=>p.status==='En cours'),
  tasks:active.flatMap(p=>p.tasks.filter(t=>!t.done)),
  latest:parts.slice(0,5),
  unplaced:parts.filter(p=>!p.location),
  used:new Set(parts.map(p=>p.location).filter(Boolean)).size,
  pcb:active.filter(p=>p.pcb)
 }
}
