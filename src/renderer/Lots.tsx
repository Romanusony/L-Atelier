import type {ProductionProps} from './Production'
export type Lot={id:number,boards:number,created_at:string,cancelled_at:string|null,items:{name:string,qty:number}[]}
export function Lots({p,save,now}:ProductionProps&{now:number}){
 return <><h3>Lots · {p.built} / {p.costs.boards} cartes fabriquées</h3>
 {!p.archived&&!p.batch&&!p.guide&&p.built<p.costs.boards&&<form className="tools" onSubmit={async e=>{
 e.preventDefault()
 const form=e.currentTarget
 const boards=Number(new FormData(form).get('lot'))
 const detail=p.lines.filter(l=>l.assembly==='manuel').map(l=>l.label+' × '+boards*(l.per_card??0)).join('\n')
 if(confirm('Fabriquer '+boards+' carte(s) et débiter ces pièces ?\n'+detail)&&await save({type:'lot',boards,confirmed:true}))form.reset()
 }}>
 <label>Cartes dans ce lot<input name="lot" type="number" defaultValue="1" min="1" max={now} required/></label>
 <button disabled={!now}>Confirmer un lot</button></form>}
 {p.lots.map(l=><div key={l.id} className="row"><span>Lot {l.id} · {l.boards} carte(s) · {l.created_at} UTC
 <small>{l.items.map(i=>i.name+' × '+i.qty).join(', ')}</small>
 {l.cancelled_at&&<small>Annulé le {l.cancelled_at} UTC</small>}</span>
 {!l.cancelled_at&&!p.archived&&!p.guide&&<button onClick={()=>{if(confirm('Rendre au stock les pièces du lot '+l.id+' ?'))save({type:'lot-cancel',lot:l.id,confirmed:true})}}>Annuler le lot</button>}</div>)}
 </>
}
