import {manualGroups} from '../main/capacity.mjs'
import {ask} from './ask'
import {partImage} from '../main/illustrations.mjs'
import {place,displayValue} from '../main/components.mjs'
import type {ProductionProps} from './Production'
export type GuideData={guide:null|{cursor:number,card:number,placed:number[]},guideLog:{id:number,card:number,step:string,action:string,note:string,created_at:string}[]}
export function Guide({p,data,save,now}:ProductionProps&{now:number}){
 const g=p.guide
 const steps=manualGroups(p.lines)
 const l=g&&steps[g.cursor],part=l&&data.parts.find(i=>i.id===l.part_id)
 const act=(action:string,note='')=>save({type:'guide',action,note,card:g?.card,cursor:g?.cursor,confirmed:action==='Confirmer'||action==='Abandonner'})
 const done=g&&g.placed.length===steps.length
 return <section className="bench"><h2>Montage guidé</h2>
 {!p.archived&&(!g?<><p>Carte {Math.min(p.built+1,p.costs.boards)} sur {p.costs.boards}</p>
 {!now&&<p>{p.built===p.costs.boards?'Toutes les cartes sont fabriquées.':'Vérifiez les manques et les quantités avant de démarrer.'}</p>}
 <button data-command="guide" disabled={!now} className="primary" onClick={()=>act('Démarrer')}>Démarrer le montage</button></>:l&&part&&<>
 <strong>Carte {g.card} sur {p.costs.boards} · {g.placed.length} / {steps.length} groupes posés</strong>
 <progress value={g.placed.length} max={steps.length}/>
 <figure><img alt={part.name} src={partImage(part,data.categories)}/></figure>
 <h2>{l.designators||'Sans repère'} · × {l.per_card}</h2>
 <strong>{part.name} · {displayValue(part)} · {part.footprint||l.footprint}</strong><p>{part.bins.map(b=>place(b)+' × '+b.qty).join(' · ')||place(part)}</p>
 <div className="tools"><button className="primary" disabled={!!done} onClick={()=>act('Posé')}>Posé</button>
 <button data-command="next" onClick={()=>act('Suivant')}>Suivant</button>
 <button onClick={()=>act('Ignorer')}>Ignorer</button><button data-command="previous" onClick={()=>act('Précédent')}>Précédent</button>
 <button onClick={async()=>{const s=await ask('Décrire le problème');if(s)act('Problème',s)}}>Signaler un problème</button></div>
 <small>Reprise automatique à la réouverture. Les groupes ignorés reviennent en fin de parcours.</small>
 {done&&<button className="primary" onClick={()=>{if(confirm('Confirmer la carte et débiter toutes les pièces posées ?'))act('Confirmer')}}>Valider la carte et le stock</button>}
 <button onClick={()=>{if(confirm('Abandonner cette carte sans débit ?'))act('Abandonner')}}>Abandonner cette carte</button>
 </>)}
 {!!p.guideLog.length&&<details><summary>Journal de montage</summary>{p.guideLog.map(e=><p key={e.id}>{e.created_at} UTC · Carte {e.card} · {e.step} {e.action} {e.note}</p>)}</details>}
 </section>
}
