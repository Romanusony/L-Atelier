import {Price} from './Price'
import {useState} from 'react'
import {primary} from './Quick'
import {displayValue} from '../main/components.mjs'
import {Boxes,LayoutGrid,MapPin,Search,Trash2,TriangleAlert} from 'lucide-react'
import {canonical,mountings,place,type Filters} from '../main/components.mjs'
import {partImage} from '../main/illustrations.mjs'
import type {Data,Part} from './main'

type Props={save:(a:object)=>Promise<boolean>,
 data:Data,list:Part[],current?:Part,select:(id:number)=>void,open:(modal:string)=>void,
 filters:Filters,filter:(filters:Filters)=>void,alerts:boolean,toggle:(v:boolean)=>void,
 view:string,switchView:(v:string)=>void
}
export function InventoryTools({data,list,filters,filter,alerts,toggle,view,switchView,open}:Props){
 const set=(change:Filters)=>filter({...filters,...change})
 return <>
 <div className="tools inventoryTools">
 <div className="switch"><button aria-pressed={view==='table'} onClick={()=>switchView('table')}>Tableau</button>
 <button aria-pressed={view==='location'} onClick={()=>switchView('location')}><MapPin/> Par emplacement</button>
 <button aria-pressed={view==='cards'} onClick={()=>switchView('cards')}><LayoutGrid/> Galerie</button></div>
 <small>{list.length} / {data.parts.length} références</small>
 <button onClick={()=>open('categories')}><Boxes/> Gérer les catégories</button>
 <button onClick={()=>open('trash')}><Trash2/> Corbeille · {data.trash.length}</button>
 </div>
 <div className="filters inventoryFilters">
 <label><Search/><input type="search" aria-label="Recherche inventaire" placeholder="Nom, référence, boîtier…" value={filters.query??''} onChange={e=>set({query:e.target.value})}/></label>
 <select aria-label="Catégorie" value={filters.category??''} onChange={e=>set({category:e.target.value,min:undefined,max:undefined,excludeMin:false,excludeMax:false})}>
 <option value="">Toutes catégories</option>{data.categories.map(c=><option key={c.name}>{c.name}</option>)}</select>
 <select aria-label="Montage" value={filters.mounting??'*'} onChange={e=>set({mounting:e.target.value==='*'?undefined:e.target.value})}>
 <option value="*">Tous montages</option>{Object.entries(mountings).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select>
 <select aria-label="Emplacement" value={filters.location===null?'0':filters.location??''} onChange={e=>set({location:e.target.value===''?undefined:Number(e.target.value)||null})}>
 <option value="">Emplacements</option><option value="0">Non rangés</option>{data.locations.map(l=><option key={l.id} value={l.id}>{place(l)}</option>)}</select>
 <select aria-label="Tri" value={filters.sort??'alpha'} onChange={e=>set({sort:e.target.value})}>
 {Object.entries({alpha:'Nom',value:'Valeur',qty:'Quantité',category:'Catégorie',added:'Ajout',modified:'Modification',location:'Emplacement',mpn:'Référence',tol:'Tolérance',volts:'Tension',mounting:'Format',footprint:'Boîtier'}).flatMap(([key,title])=>['','-'].map(sign=><option key={sign+key} value={sign+key}>{title} {sign?'↓':'↑'}</option>))}</select>
 <button aria-pressed={alerts} onClick={()=>toggle(!alerts)}><TriangleAlert/> Stock faible</button>
 {(alerts||Object.keys(filters).length>0)&&<button onClick={()=>{toggle(false);filter({})}}>Réinitialiser</button>}
 </div>
 <details className="extraFilters"><summary>Plage de valeurs et filtres techniques</summary><div className="tools">
 {filters.category&&primary[filters.category]?(['min','max'] as const).map(k=><label key={k}>{k==='min'?'Minimum':'Maximum'}<input aria-label={k==='min'?'Minimum':'Maximum'} value={filters[k]??''} onChange={e=>set({[k]:e.target.value})}/><input type="checkbox" checked={!!filters[k==='min'?'excludeMin':'excludeMax']} onChange={e=>set({[k==='min'?'excludeMin':'excludeMax']:e.target.checked})}/> Borne exclue</label>):<small>Choisissez une catégorie électrique pour filtrer par plage.</small>}
 {(['footprint','tolerance','voltage','color'] as const).map((k,i)=><label key={k}>{['Boîtier','Tolérance','Tension maximale','Couleur'][i]}<input value={filters[k]??''} onChange={e=>set({[k]:e.target.value})}/></label>)}
 <label><input type="checkbox" checked={!!filters.available} onChange={e=>set({available:e.target.checked})}/> Disponible</label></div></details></>
}

export function PartList(props:Props){
 const {data,list,current,select,view,filters,filter}=props
 const [hidden,hide]=useState<string[]>(['footprint'])
 const [page,go]=useState(()=>current?Math.max(0,Math.floor(list.indexOf(current)/60)):0)
 const index=Math.min(page,Math.max(0,Math.ceil(list.length/60)-1))
 const rows=list.slice(index*60,index*60+60)
 const columns=[
  ['alpha','Composant'],['value','Valeur'],['mounting','Format'],['qty','Qté'],...(current?[['price','Prix / total']]:[]),['location','Case'],
  ...(list.some(p=>p.attributes.Tolérance)?[['tol','Tolérance']]:[]),
  ...(list.some(p=>p.attributes['Tension maximale'])?[['volts','Tension']]:[]),['footprint','Boîtier']
 ]
 const visible=columns.filter(([k])=>!hidden.includes(k))
 function turn(next:number){go(next);select(list[next*60].id)}
 function sort(k:string){filter({...filters,sort:filters.sort===k?'-'+k:k});go(0)}
 return <div className="results">
 {view==='table'?<><details><summary>Colonnes</summary><div className="tools">{columns.slice(1).map(([k,label])=><label key={k}><input type="checkbox" checked={!hidden.includes(k)} onChange={e=>hide(e.target.checked?hidden.filter(c=>c!==k):[...hidden,k])}/>{label}</label>)}</div></details>
 <div className="scroll"><table><thead><tr>{visible.map(([k,label])=><th key={k}>{<button onClick={()=>sort(k)}>{label} {(filters.sort??'alpha')===k?'↑':filters.sort==='-'+k?'↓':''}</button>}</th>)}</tr></thead>
 <tbody>{rows.map(p=>{
 const cells:Record<string,React.ReactNode>={
 alpha:<button><img loading="lazy" src={partImage(p,data.categories)} alt=""/><span><strong>{p.name}</strong><small>{[p.mpn||p.lcsc||canonical(p.category),p.attributes.Couleur].filter(Boolean).join(' · ')}</small></span></button>,
 value:<em>{displayValue(p)||'—'}</em>,mounting:({smd:'CMS',tht:'Traversant'} as Record<string,string>)[p.mounting]||mountings[p.mounting],
 qty:<b className={p.qty-p.held<=p.threshold?'alert':''}>{p.qty}{p.held>0&&<small>{p.qty-p.held} libres</small>}</b>,
 price:<Price key={p.edit_version} value={p.unit_micros} currency={p.currency} qty={p.qty} save={price=>props.save({type:'edit',id:p.id,previous:p,price})}/>,
 location:<code>{place(p)}</code>,tol:p.attributes.Tolérance,volts:p.attributes['Tension maximale'],footprint:p.footprint}
 return <tr className="partItem" key={p.id} aria-selected={current===p} onClick={()=>select(p.id)}>{visible.map(([k])=><td key={k}>{cells[k]||'—'}</td>)}</tr>
 })}</tbody></table></div>{!list.length&&<p>Aucun composant à afficher.</p>}</>:<Grouped {...props} list={rows}/>}
 {list.length>60&&<div className="tools"><button disabled={!index} onClick={()=>turn(index-1)}>Précédent</button>{index+1} / {Math.ceil(list.length/60)}<button disabled={(index+1)*60>=list.length} onClick={()=>turn(index+1)}>Suivant</button></div>}</div>
}
function Grouped({data,list,current,select,view}:Props){
 const groups=new Map<number|null,Part[]>()
 for(const p of list){
  if(!groups.has(p.location))groups.set(p.location,[])
  groups.get(p.location)!.push(p)
 }
 const item=(p:Part)=><button className="partItem" key={p.id} aria-pressed={current===p} onClick={()=>select(p.id)}>
 <img loading="lazy" src={partImage(p,data.categories)} alt=""/>
 <span><strong>{p.name}</strong><em>{displayValue(p)}</em><small>{[p.mpn,p.lcsc,p.attributes.Tolérance,p.attributes.Couleur,canonical(p.category)].filter(Boolean).join(' · ')}</small></span>
 <span>{mountings[p.mounting]}{p.footprint&&<small>{p.footprint}</small>}</span>
 <span className={p.location?'':'unplaced'}>{place(p)}</span>
 <b className={p.qty-p.held<=p.threshold?'alert':''}>{p.qty}</b></button>
 if(!list.length)return <section>Aucun composant à afficher.</section>
 if(view==='cards')return <div className="gallery">{list.map(item)}</div>
 return <div>{[null,...data.locations.map(l=>l.id)].map(id=>{
  const rows=groups.get(id)
  return rows&&<section className="binGroup" key={id??'empty'}>
  <h2><span>{id?place(rows[0]):'Non rangés'}</span><small>{rows.length} référence{rows.length>1?'s':''}</small></h2>
  {rows.map(item)}</section>
 })}</div>
}
