import {ask} from './ask'
import {useState} from 'react'
import {inventory,place,type Location} from '../main/components.mjs'
import {PrintLabels,Label} from './Scanner'
import type {Panel} from './Register'
import type {Part} from './main'

export function StorageMap({data,save,navigate,filter}:Panel){
 const [q,set]=useState(''),[moving,move]=useState(0),[source,pick]=useState(0)
 const chosen=data.parts.find(p=>p.id===moving)
 const matches=new Set(inventory(data.parts,{query:q}).map(p=>p.id))
 const from=chosen?.bins.find(l=>l.id===source)??chosen?.bins[0]
 const groups=new Map<string,Location[]>()
 const locations=new Map<number,{part:Part,qty:number}[]>()
 for(const p of data.parts){
  const bins=p.bins.length?p.bins:[{id:p.location,qty:0}]
  for(const b of bins)if(b.id){
   if(!locations.has(b.id))locations.set(b.id,[])
   locations.get(b.id)!.push({part:p,qty:b.qty})
  }
 }
 for(const l of data.locations){
  const title=[l.box,l.drawer].filter(Boolean).join(' · ')||'Cases'
  if(!groups.has(title))groups.set(title,[])
  groups.get(title)!.push(l)
 }
 const highlight=(l:Location)=>place(l).toLowerCase().includes(q.trim().toLowerCase())||locations.get(l.id)?.some(r=>matches.has(r.part.id))
 async function click(l:Location){
  const list=locations.get(l.id)
  if(!chosen){
   if(list?.length===1)navigate(1,list[0].part.id)
   else {navigate(1);filter({location:l.id})}
   return
  }
  if(!from){
   if(confirm('Affecter la case '+place(l)+' ?')&&await save({type:'edit',id:chosen.id,previous:chosen,box:l.box,drawer:l.drawer,slot:l.slot}))move(0)
   return
  }
  const qty=await ask('Déplacer '+chosen.name+' de '+place(from)+' vers '+place(l)+' · Quantité sur '+from.qty,String(from.qty))
  if(qty&&await save({type:'relocate',id:chosen.id,from:from.id,to:l.id,previous:from.qty,qty:Number(qty),confirmed:true}))move(0)
 }
 return <>
 <div className="tools noPrint"><label>Rechercher une référence ou une case<input type="search" value={q} onChange={e=>set(e.target.value)}/></label>
 <label>Déplacer une référence<select value={moving} onChange={e=>{move(Number(e.target.value));pick(0)}}><option value="0">Choisir un composant…</option>{data.parts.map(p=><option key={p.id} value={p.id}>{p.name} · {place(p)}</option>)}</select></label>
 {chosen&&from&&<label>Depuis<select value={from.id} onChange={e=>pick(Number(e.target.value))}>{chosen.bins.map(b=><option key={b.id} value={b.id}>{place(b)} × {b.qty}</option>)}</select></label>}
 <PrintLabels title="Imprimer les étiquettes" data={data} items={data.locations.filter(highlight).map(l=>({code:'ATE'+l.id,name:place(l)}))}/></div>
 {chosen&&<p className="noPrint">Cliquez sur la case de destination pour choisir la quantité à déplacer.</p>}
 {q&&!data.locations.some(highlight)&&<p>Aucune case correspondante.</p>}
 {[...groups].map(([title,bins])=><div key={title}><h2>{title}<small>{data.storage.find(s=>s.name===bins[0].box)?.kind}</small></h2>
 <div className="cells">{bins.map(l=>{
 const rows=locations.get(l.id)??[]
 const level=!rows.length?'Libre':rows.every(r=>!r.qty)?'Vide':rows.some(r=>r.part.alert)?'À réapprovisionner':'En stock'
 return <button key={l.id} data-level={level} aria-pressed={!!q&&!!highlight(l)} disabled={from?.id===l.id} onClick={()=>click(l)}>
 <Label code={'ATE'+l.id} name={place(l)}/><small>{level}</small>
 {rows.map(r=><small key={r.part.id}>{r.part.name} × {r.qty}</small>)}</button>
 })}</div></div>)}</>
}
