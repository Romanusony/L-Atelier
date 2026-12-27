import {Guide} from './Guide'
import {Lots} from './Lots'
import {projection} from './Purchases'
import {useState} from 'react'
import {simulate,ongoing,type Capacity} from '../main/capacity.mjs'
import type {Project} from './Workshop'
import type {Data} from './main'

export function Feasibility({data,navigate}:{data:Data,navigate:(page:number,id:number)=>void}){
 const active=new Set(data.projects.filter(ongoing).map(p=>p.id))
 if(!active.size)return null
 const forecast=projection(data)
 return <section><h2>Cartes réalisables maintenant</h2>
 {simulate(data).filter(r=>active.has(r.id)).map(r=><button key={r.id} className="row" onClick={()=>navigate(3,r.id)}>
 {r.name}<span>{capacityText(r)}
 {r.lines.some(l=>l.missing>0)&&<small>Manques · {r.lines.filter(l=>l.missing>0).map(l=>l.label+' × '+l.missing).join(', ')}</small>}
 {forecast.map(({order,results})=><small key={order.id}>Après {order.name} × {order.qty} · {results.find(c=>c.id===r.id)?.now} carte(s)</small>)}
 </span></button>)}</section>
}
function capacityText(r:Capacity){
 if(!r.lines.length)return 'Aucune pièce à monter manuellement'
 if(r.maximum==null)return 'Quantités par carte à confirmer'
 return r.now+' / '+r.left+' · Maximum '+r.maximum+(r.now<r.left?' · Limité par '+r.blockers.join(', '):'')
}
export type ProductionProps={data:Data,p:Project,save:(a:object)=>Promise<boolean>}
export function Production(props:ProductionProps){
 const {data,p}=props
 const [part,select]=useState(0),[qty,change]=useState(1)
 const current=simulate(data).find(r=>r.id===p.id)!
 const options=current.lines.filter(l=>data.parts.some(x=>x.id===l.part_id))
 const part_id=options.find(l=>l.part_id===part)?.part_id??options[0]?.part_id
 const trial=part_id&&Number.isSafeInteger(qty)&&qty>0&&qty<=1e9?simulate(data,[{part_id,qty}]).find(r=>r.id===p.id):null
 return <div className="production"><section><h2>Cartes réalisables</h2>
 <strong>{capacityText(current)}</strong>
 {['Prévu','En pause'].includes(p.status)&&!p.guide&&<button onClick={()=>props.save({type:'start-planning',confirmed:true})}>Passer en cours et inclure dans les achats</button>}
 <p>Stock libre et réservations de ce projet. Les pièces confiées à JLCPCB et les lignes non montées sont exclues.</p>
 {current.lines.filter(l=>l.missing>0).map((l,i)=><div className="row" key={i}>{l.label}<b>Manque {l.missing}</b></div>)}
 {projection(data).map(({order,results})=><p key={order.id}>Après {order.name} × {order.qty} · {results.find(r=>r.id===p.id)?.now} carte(s)</p>)}
 {!!options.length&&<details><summary>Simuler une réception sans modifier le stock</summary><div className="fields">
 <label>Référence<select value={part_id??''} onChange={e=>select(Number(e.target.value))}>{options.map(l=><option key={l.part_id} value={l.part_id!}>{l.label}</option>)}</select></label>
 <label>Quantité<input type="number" min="1" max="1000000000" value={qty||''} onChange={e=>change(Number(e.target.value))}/></label></div>
 {trial&&<p aria-live="polite">Après répartition entre les projets · {capacityText(trial)}</p>}</details>}
 <Lots {...props} now={current.now}/>
 </section><Guide {...props} now={current.now}/></div>
}
