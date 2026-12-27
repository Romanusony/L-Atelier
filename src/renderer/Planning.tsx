import {useRef,useState} from 'react'
import {budget,money,headings,coverage} from '../main/budget.mjs'
import type {Project} from './Workshop'

export type Task={id:number,parent:number|null,title:string,description:string,done:number}
type Invoice={id:number,issued:string,number:string,amount:number,currency:string,covers:string[]}
export type Finance={costs:{boards:number,currency:string}&Record<string,number|string>,invoices:Invoice[]}
type Props={p:Project,save:(a:object)=>Promise<boolean>}
export function Actions({p,save}:Props){
 const [editing,edit]=useState<number[]>([])
 const toggle=(id:number)=>edit(prev=>prev.includes(id)?prev.filter(n=>n!==id):[...prev,id])
 const roots=p.tasks.filter(t=>!t.parent)
 const forms=useRef(new Map<number,HTMLFormElement>())
 async function finish(id:number){
  const form=forms.current.get(id)
  const title=form?String(new FormData(form).get('title')).trim():''
  if(title&&!(await task({title,parent:id})))return
  toggle(id)
 }
 const task=(a:object)=>save({type:'task',...a})
 function add(parent:number|null){
  return !p.archived&&<form ref={el=>{if(parent){if(el)forms.current.set(parent,el);else forms.current.delete(parent)}}} className="tools" onSubmit={async e=>{
   e.preventDefault()
   const form=e.currentTarget
   const title=String(new FormData(form).get('title')).trim()
   if(title&&await task({title,parent}))form.reset()
  }}><input name="title" placeholder={parent?'Nouvelle sous-action':'Nouvelle action'} maxLength={250} required/>
  <button>{parent?'Ajouter une sous-action':'Ajouter une action'}</button></form>
 }
 function group(parent:number|null):React.ReactNode{
  const rows=p.tasks.filter(t=>t.parent===parent)
  return rows.map((t,index)=>{
   const change=(a:object)=>task({task:t.id,...a})
   const open=editing.includes(t.id)
   const details=open?'Terminer la saisie':parent?'Modifier la sous-action':'Description et sous-actions'
   return <div key={t.id} className={parent?'subtask':'task'}>
    <div className="tools" draggable={!p.archived} onDragStart={e=>e.dataTransfer.setData('text/plain',String(t.id))}
     onDragOver={e=>e.preventDefault()} onDrop={e=>{
      e.preventDefault()
      const from=p.tasks.find(r=>r.id===Number(e.dataTransfer.getData('text/plain')))
      if(from&&!!from.parent===!!parent)task({task:from.id,parent,position:index})
     }}>
     <input type="checkbox" aria-label={'Terminer '+t.title} checked={!!t.done} disabled={!!p.archived} onChange={()=>change({done:!t.done})}/>
     <input className="taskTitle" aria-label="Intitulé" key={t.title} defaultValue={t.title} maxLength={250} readOnly={!!p.archived}
      onBlur={e=>{const el=e.currentTarget;if(!el.value.trim())el.value=t.title;else if(el.value!==t.title)change({title:el.value})}}/>
     {!p.archived&&<>
      <button className="taskToggle" aria-expanded={open} aria-label={details} title={details} onClick={()=>open?finish(t.id):toggle(t.id)}>{open?'Terminer la saisie':parent?'Modifier':'+ Détails'}</button>
      {parent&&open&&<select aria-label="Action parente" value={parent} onChange={e=>change({parent:Number(e.target.value)})}>{roots.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>}
      {open&&<><button disabled={!index} aria-label="Monter" onClick={()=>change({position:index-1})}>↑</button>
      <button disabled={index===rows.length-1} aria-label="Descendre" onClick={()=>change({position:index+1})}>↓</button>
      <button onClick={()=>{if(confirm('Supprimer « '+t.title+' » et ses sous-actions ?'))change({remove:true,confirmed:true}).then(ok=>{if(ok)edit(prev=>prev.filter(id=>id!==t.id&&!p.tasks.some(r=>r.id===id&&r.parent===t.id)))})}}>Supprimer</button></>}</>}
    </div>
    {open?<textarea key={t.description} aria-label="Description" placeholder="Description facultative" rows={2} maxLength={4000} defaultValue={t.description}
     onBlur={e=>{if(e.target.value.trim()!==t.description)change({description:e.target.value})}}/>:
     t.description&&<p className="notes">{t.description}</p>}
    {!parent&&<>{group(t.id)}{open&&add(t.id)}</>}
   </div>
  })
 }
 return <>{group(null)}{add(null)}</>
}

export function BoardCount({p,save}:Props){
 const legacy=p.lines.some(l=>l.per_card==null)
 const locked=!!(p.batch||p.archived||p.built||p.guide)
 return <div className="boardCount">
 <label>Nombre de cartes<input name="boards" type="number" min="1" max="999999999" step="1" disabled={locked||legacy} defaultValue={p.costs.boards}
 onChange={async e=>{
  const input=e.currentTarget
  const boards=input.valueAsNumber
  if(input.validity.valid&&boards>0){
   if(!await save({type:'boards',boards})&&input.valueAsNumber===boards)input.value=String(p.costs.boards)
  }
 }}
 onBlur={e=>{if(!e.target.value||!e.target.validity.valid)e.target.value=String(p.costs.boards)}}/></label>
 {legacy&&!locked&&<div><p>Ancienne nomenclature. Les quantités du lot sont conservées. Corrigez chaque ligne par carte ou confirmez que les anciennes quantités correspondent à une seule carte.</p>
 <button onClick={()=>{if(confirm('Multiplier les anciennes quantités par '+p.costs.boards+' cartes et ajuster les réservations ?'))save({type:'boards',boards:p.costs.boards,convert:true})}}>Utiliser les anciennes quantités par carte</button></div>}
 </div>
}
export function ProjectTotal({report,compact=false}:{report:ReturnType<typeof budget>,compact?:boolean}){
 return <span className="projectTotal" aria-live={compact?undefined:'polite'}>
 {report.totals.map(r=><span className="priceBreakdown" key={r.currency}>
 <span>Mes composants<b className="personalPrice">{money(r.components)} {r.currency}</b></span>
 <span>PCB / JLCPCB<b className="jlcPrice">{money(r.jlc)} {r.currency}</b></span>
 {r.other>0n&&<span>Autres dépenses<b>{money(r.other)} {r.currency}</b></span>}
 <span>{report.missing?'Total partiel':'Total du projet'}<strong>{money(r.value)} {r.currency}</strong>
 {!compact&&<small>{money(r.each)} {r.currency} par carte</small>}</span>
 </span>)}
 {!!report.missing&&<small className="alert">{report.missing} ligne(s) sans prix à compléter dans la nomenclature</small>}
 </span>
}
export function Expenses({p,save,report}:Props&{report:ReturnType<typeof budget>}){
 const [edit,set]=useState<Partial<Invoice>>(),[pdf,file]=useState<{name:string,data:string}>(),[error,fail]=useState('')
 const {costs}=p
 const close=()=>{set(undefined);file(undefined);fail('')}
 return <section><h2>Factures et dépenses</h2>
 {!p.archived&&<label className="file">Ajouter une facture PDF<input type="file" accept=".pdf" onChange={async e=>{
  const f=e.target.files?.[0];e.target.value=''
  if(!f)return
  if(f.size>10485760){fail('PDF limité à 10 Mo');return}
  try{
   const data=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result).split(',')[1])
    reader.onerror=reject
    reader.readAsDataURL(f)
   })
   const hints=await window.atelier.hints(data)
   file({name:f.name,data});set(hints);fail('')
  }catch{fail('Lecture du PDF impossible.')}
 }}/></label>}
 {error&&<p role="alert">{error}</p>}
 {p.invoices.map(i=><div key={i.id} className="row"><span>{i.number} · {i.issued} · {money(BigInt(i.amount))} {i.currency}
 <small>Postes couverts · {i.covers.map(k=>coverage[k]).join(', ')||'Aucun'}</small></span><div className="tools">
 <button onClick={()=>window.atelier.openInvoice(i.id).catch(()=>fail('Impossible d’ouvrir ce PDF.'))}>Consulter</button>
 {!p.archived&&<><button onClick={()=>set(i)}>Modifier la facture</button>
 <button onClick={()=>{if(confirm('Retirer cette facture et son PDF ?'))save({type:'invoice',invoice:i.id,confirmed:true,remove:true})}}>Supprimer</button></>}</div></div>)}
 {edit&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={close}>
 <form onSubmit={async e=>{
  e.preventDefault()
  const form=new FormData(e.currentTarget)
  if(await save({...Object.fromEntries(form),type:'invoice',invoice:edit.id,...pdf,confirmed:true,covers:form.getAll('covers')}))close()
  else fail('Vérifiez le PDF, le montant et les doublons.')
 }}>
 <h2>Facture JLCPCB</h2><p>{pdf?.name} · Vérifiez les informations avant validation.</p>
 <div className="fields"><label>Numéro<input required name="number" defaultValue={edit.number}/></label>
 <label>Date<input type="date" name="issued" defaultValue={edit.issued}/></label>
 <label>Montant<input required inputMode="decimal" name="price" defaultValue={edit.amount==null?'':money(BigInt(edit.amount))}/></label>
 <label>Devise<input required name="currency" pattern="[A-Z]{3}" defaultValue={edit.currency||costs.currency}/></label></div>
 <p>Cochez les postes inclus dans la facture pour remplacer leur estimation dans toutes les devises. Vos composants en montage manuel restent toujours ajoutés au total.</p>
 {Object.entries(coverage).map(([k,v])=><label key={k}><input type="checkbox" name="covers" value={k} defaultChecked={edit.covers?.includes(k)}/>{v}</label>)}
 {error&&<p role="alert">{error}</p>}
 <div className="actions"><button type="button" onClick={close}>Annuler</button><button className="primary">Enregistrer la facture</button></div>
 </form></dialog>}
 <h3>Frais estimés</h3>
 <form onSubmit={e=>{e.preventDefault();save({type:'costs',...Object.fromEntries(new FormData(e.currentTarget))})}}>
 <fieldset disabled={!!p.archived} className="fields">
 <small>Frais du lot de {costs.boards} carte(s), à saisir une seule fois.</small>
 <label>Devise<input required pattern="[A-Z]{3}" name="currency" defaultValue={costs.currency}/></label>
 {Object.entries(headings).slice(1).map(([k,v])=><label key={k}>{v}<input inputMode="decimal" name={k} defaultValue={money(BigInt(costs[k]||0))}/></label>)}
 <button>Enregistrer les frais</button></fieldset></form>
 <h3>Récapitulatif financier</h3>
 <p>Les quantités par carte sont multipliées par le nombre de cartes dès la préparation du projet. Les pièces non montées ou déjà facturées ne sont pas ajoutées.</p>
 {report.items.map((r,j)=><div className="row" key={j}>{r.number?'Facture '+r.number:r.key==='jlcParts'?'Composants JLCPCB':headings[r.key]}
 {r.covers.length?<span>Inclus dans {r.covers.join(', ')} · <s>{money(r.value)} {r.currency}</s></span>:<b>{money(r.value)} {r.currency}</b>}</div>)}
 <ProjectTotal report={report}/>
 {report.totals.length>1&&<p>Devises séparées, sans conversion.</p>}</section>
}
