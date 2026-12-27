import {useState} from 'react'
import {ask} from './ask'
import {download,type Panel} from './Register'
import {purchaseCsv} from '../main/sheets.mjs'
import {money} from '../main/budget.mjs'
import {simulate,ongoing,type Receipt} from '../main/capacity.mjs'
import type {Data} from './main'

export type PurchasesData={
 orders:{id:number,name:string,status:string,part_id:number,category:string,qty:number,estimate:number|null,price:number|null,currency:string,created_at:string,received_at:string|null}[]
 purchases:{key:string|number,part_id:number|null,label:string,need:number,held:number,prior:number,free:number,pending:number,qty:number,price:number|null,currency:string,projects:string[],gains:string[]}[]
}
const price=(v:number|null)=>v==null?'':money(BigInt(v))
export function projection(data:Data){
 const receipts:Receipt[]=[]
 const parts=new Set(data.parts.map(p=>p.id))
 return data.orders.filter(o=>o.status==='Commandé'&&parts.has(o.part_id)).reverse().map(o=>{
  receipts.push(o)
  return {order:o,results:simulate(data,receipts)}
 })
}
export function Purchases({data,save,navigate}:Panel){
 const {orders,purchases}=data
 const [all,show]=useState(false)
 const rows=purchases.filter(r=>all||r.qty||r.pending)
 return <>
 <div className="tools"><label>Marge de sécurité (%)<input type="number" min="0" max="100" defaultValue={data.preferences.margin??0} onBlur={e=>{if(e.target.validity.valid)save({type:'preference',key:'margin',value:Number(e.target.value)})}}/></label>
 <label><input type="checkbox" checked={all} onChange={e=>show(e.target.checked)}/> Inclure les besoins couverts</label>
 <button onClick={()=>download('achats.csv',purchaseCsv(rows))}>Exporter CSV</button></div>
 <section><h2>Besoins des projets en cours</h2><p>Suivi local uniquement. Les commandes et préparations en cours sont déjà déduites. Les gains sont simulés par référence, achats en suivi inclus.</p>
 {!rows.length?<p>Aucun besoin à couvrir.</p>:<div className="scroll"><table><thead><tr>{['Référence et projets','Besoin','Réservé','Libre','En suivi','À commander','Prix estimé','Gain en cartes'].map(c=><th key={c}>{c}</th>)}</tr></thead>
 <tbody>{rows.map(r=><tr key={r.key}><td>{r.label}<small>{r.projects.join(', ')}</small>{r.prior>0&&<small>+ {r.prior} à réserver avant ces projets</small>}</td>
 <td>{r.need}</td><td>{r.held}</td><td>{r.free}</td><td>{r.pending}</td><td><b>{r.qty}</b></td><td>{price(r.price)||'—'} {r.currency}</td>
 <td>{r.gains.join(', ')||'—'}
 {r.part_id?r.qty>0&&<button onClick={async()=>{
 const qty=await ask('Quantité à préparer pour '+r.label,String(r.qty))
 if(!qty)return
 const value=await ask('Prix unitaire en '+r.currency+' (facultatif)',price(r.price))
 if(value!==null)save({type:'purchase',part:r.part_id,qty,price:value,currency:r.currency,confirmed:true})
 }}>Préparer l’achat</button>:<button onClick={()=>navigate(3)}>Associer dans la BOM</button>}</td></tr>)}</tbody></table></div>}
 </section>
 <section><h2>Commandes et historique</h2>
 {orders.map(o=>{
 const update=async(status:string)=>{
 const value=status==='Reçu'?await ask('Prix réel par pièce en '+o.currency+' (vide si inconnu)',price(o.estimate)):''
 if(value!==null&&confirm(o.name+' × '+o.qty+' · '+status+(status==='Reçu'?' · Ajouter au stock et actualiser le prix connu ?':' ?')))
 save({type:'purchase-state',id:o.id,status,price:value,confirmed:true})
 }
 return <div key={o.id} className="row"><span>{o.name} × {o.qty} · {o.status}<small>{o.received_at??o.created_at} UTC · Prévu {price(o.estimate)||'—'} {o.currency}{o.received_at&&' · Réel '+(price(o.price)||'—')+' '+o.currency}</small></span>
 {['À commander','Commandé'].includes(o.status)&&<div className="icons"><button onClick={()=>update('Annulé')}>Annuler</button><button className="primary" onClick={()=>update(o.status==='Commandé'?'Reçu':'Commandé')}>{o.status==='Commandé'?'Confirmer la réception':'Marquer commandé'}</button></div>}</div>
 })}
 {projection(data).map(({order,results})=><p key={order.id}>Après réception de {order.name} · {results.filter((r,i)=>ongoing(data.projects[i])).map(r=>r.name+' '+r.now+'/'+r.left).join(' · ')}</p>)}
 </section></>
}
