import {useEffect,useState} from 'react'
import {money} from '../main/budget.mjs'
type Series=[string,number][]
export type Report={value:[string,bigint][],spending:[string,bigint][],categories:Series,used:Series,stock:Series,incoming:number,outgoing:number,unknown:number,missing:number,boards:number,active:number,unused:string[]}
function Chart({title,rows}:{title:string,rows:[string,number|bigint][]}){
 const max=rows.reduce((n,[,v])=>Math.max(n,Number(v)),1)
 return <section><h2>{title}</h2>
 {!rows.length&&<p>Aucune donnée.</p>}
 {rows.map(([k,v])=><div key={k} className="meter"><span>{k}<b>{typeof v==='bigint'?money(v):v.toLocaleString('fr')}</b></span>
 <progress aria-label={k} max={max} value={Number(v)}/></div>)}</section>
}
export function Statistics(){
 const [report,set]=useState<Report>(),[error,fail]=useState('')
 function load(from='',to=''){
 window.atelier.statistics(from,to).then(v=>{set(v);fail('')}).catch(()=>fail('Vérifiez la période.'))
 }
 useEffect(()=>load(),[])
 return <>
 {report&&<><div className="stats">
 <section><small>Valeur actuelle</small>{!report.value.length&&<p>{report.unknown?'Non chiffrée':'Stock vide'}</p>}{report.value.map(([k,v])=><h2 key={k}>{money(v)} {k}</h2>)}<p>{report.unknown} référence(s) sans prix</p></section>
 <section><h2>{report.active}</h2>Projets en cours</section><section><h2>{report.boards}</h2>Cartes fabriquées</section>
 <section><details><summary>{report.unused.length} références inutilisées</summary>{report.unused.map((s,i)=><p key={i}>{s}</p>)}</details></section>
 </div></>}
 <form className="tools" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);load(String(f.get('from')),String(f.get('to')))}}><label>Du<input name="from" type="date"/></label><label>Au<input name="to" type="date"/></label><button>Filtrer les mouvements et dépenses</button></form>
 {error&&<p role="alert">{error}</p>}
 {report&&<>
 <p>Dépenses sur factures datées et réceptions chiffrées, hors estimations. {report.missing} réception(s) sans prix. Journal en UTC, stock physique incluant la corbeille. Les consommations excluent les lots et kits restitués.</p>
 <div className="grid"><Chart title="Dépenses par mois" rows={report.spending}/><Chart title="Pièces reçues par catégorie" rows={report.categories}/>
 <Chart title="Stock en fin de mois avec mouvement" rows={report.stock}/><Chart title="Mouvements hors transferts" rows={[[ 'Entrées',report.incoming],['Sorties',report.outgoing]]}/>
 <Chart title="Pièces consommées" rows={report.used}/></div></>}
 </>
}
