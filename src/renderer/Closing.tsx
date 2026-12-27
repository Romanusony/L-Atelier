import {money} from '../main/budget.mjs'
import type {ProductionProps} from './Production'
export type ClosingReport={id:number,created_at:string,reopened_at:string|null,summary:{
 name:string,built:number,planned:number,cost:number|null,currency:string,notes:string,files:{name:string}[],
 items:{name:string,consumed:number,released:number,missing:number}[]}}
export function Closing({p,save}:ProductionProps){
 if(p.guide)return null
 return <section><h2>Fin de projet</h2>
 {!p.archived?<details><summary>Clôturer et archiver les documents</summary>
 <p>Les lots validés restent consommés. Remettez les pièces réservées et inutilisées dans leur case. Leurs réservations seront libérées sans mouvement supplémentaire. Pour rendre les pièces d’un lot, annulez ce lot avant la clôture.</p>
 {p.lines.filter(l=>l.assembly==='manuel').map(l=><div key={l.id} className="row">{l.label}<span>Consommé {l.consumed} · À libérer {l.reserved} · Manque {p.batch?0:l.missing}</span></div>)}
 <form onSubmit={e=>{
 e.preventDefault()
 if(confirm('Archiver le projet et ses documents sans consommer d’autres pièces ?'))save({...Object.fromEntries(new FormData(e.currentTarget)),type:'close-project',confirmed:true})
 }}>
 <div className="fields"><label>Coût réel total<input name="cost" inputMode="decimal" placeholder="Facultatif"/></label>
 <label>Devise<input name="currency" defaultValue={p.costs.currency} pattern="[A-Z]{3}" required/></label></div>
 <label>Bilan<textarea name="notes" maxLength={4000}/></label>
 <button className="primary">Libérer les réservations et archiver</button></form></details>
 :p.status==='Terminé'&&<button onClick={()=>{if(confirm('Rouvrir le projet et réserver à nouveau les besoins restants ?'))save({type:'reopen',confirmed:true})}}>Rouvrir le projet</button>}
 {p.reports.map(({id,created_at,reopened_at,summary:s})=><details key={id} open={!reopened_at}>
 <summary>Bilan du {created_at} UTC · {s.built} / {s.planned} fabriquées</summary>
 <p>{s.name} · Coût réel {s.cost==null?'non renseigné':money(BigInt(s.cost))+' '+s.currency}</p>
 <p className="notes">{s.notes}</p>
 <p>Documents archivés · {s.files.map(f=>f.name).join(', ')||'Aucun'}</p>
 {s.items.map((l,i)=><div className="row" key={i}>{l.name}<span>Consommé {l.consumed} · Libéré {l.released} · Manque {l.missing}</span></div>)}
 {reopened_at&&<p>Réouvert le {reopened_at} UTC</p>}</details>)}
 </section>
}
