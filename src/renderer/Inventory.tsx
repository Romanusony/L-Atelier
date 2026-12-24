import {Boxes,LayoutGrid,MapPin,Search,Trash2,TriangleAlert} from 'lucide-react'
import {canonical,mountings,place,type Filters} from '../main/components.mjs'
import {partImage} from '../main/illustrations.mjs'
import type {Data,Part} from './main'

type Props={
 data:Data,list:Part[],current?:Part,select:(id:number)=>void,open:(modal:string)=>void,
 filters:Filters,filter:(filters:Filters)=>void,alerts:boolean,toggle:(v:boolean)=>void,
 gallery:boolean,switchView:(v:boolean)=>void
}
export function InventoryTools({data,list,filters,filter,alerts,toggle,gallery,switchView,open}:Props){
 const set=(change:Filters)=>filter({...filters,...change})
 return <>
 <div className="tools inventoryTools">
 <div className="switch"><button aria-pressed={!gallery} onClick={()=>switchView(false)}><MapPin/> Par emplacement</button>
 <button aria-pressed={gallery} onClick={()=>switchView(true)}><LayoutGrid/> Galerie</button></div>
 <small>{list.length} / {data.parts.length} références</small>
 <button onClick={()=>open('categories')}><Boxes/> Gérer les catégories</button>
 <button onClick={()=>open('trash')}><Trash2/> Corbeille · {data.trash.length}</button>
 </div>
 <div className="filters inventoryFilters">
 <label><Search/><input type="search" aria-label="Recherche inventaire" placeholder="Nom, référence, boîtier…" value={filters.query??''} onChange={e=>set({query:e.target.value})}/></label>
 <select aria-label="Catégorie" value={filters.category??''} onChange={e=>set({category:e.target.value})}>
 <option value="">Toutes catégories</option>{data.categories.map(c=><option key={c.name}>{c.name}</option>)}</select>
 <select aria-label="Montage" value={filters.mounting??'*'} onChange={e=>set({mounting:e.target.value==='*'?undefined:e.target.value})}>
 <option value="*">Tous montages</option>{Object.entries(mountings).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select>
 <select aria-label="Emplacement" value={filters.location===null?'0':filters.location??''} onChange={e=>set({location:e.target.value===''?undefined:Number(e.target.value)||null})}>
 <option value="">Emplacements</option><option value="0">Non rangés</option>{data.locations.map(l=><option key={l.id} value={l.id}>{place(l)}</option>)}</select>
 <select aria-label="Tri" value={filters.sort??'alpha'} onChange={e=>set({sort:e.target.value})}>
 <option value="alpha">Nom A → Z</option><option value="-qty">Quantité ↓</option><option value="qty">Quantité ↑</option></select>
 <button aria-pressed={alerts} onClick={()=>toggle(!alerts)}><TriangleAlert/> Stock faible</button>
 {(alerts||filters.category||filters.query||filters.location!==undefined||filters.mounting!==undefined)&&<button onClick={()=>{toggle(false);filter({})}}>Réinitialiser</button>}
 </div></>
}

export function PartList({data,list,current,select,gallery}:Props){
 const groups=new Map<number|null,Part[]>()
 for(const p of list){
  if(!groups.has(p.location))groups.set(p.location,[])
  groups.get(p.location)!.push(p)
 }
 const item=(p:Part)=><button className="partItem" key={p.id} aria-pressed={current===p} onClick={()=>select(p.id)}>
 <img loading="lazy" src={partImage(p,data.categories)} alt=""/>
 <span><strong>{p.name}</strong><small>{[p.mpn,p.lcsc,canonical(p.category)].filter(Boolean).join(' · ')}</small></span>
 <span>{mountings[p.mounting]}{p.footprint&&<small>{p.footprint}</small>}</span>
 <span className={p.location?'':'unplaced'}>{place(p)}</span>
 <b className={p.qty<=p.threshold?'alert':''}>{p.qty}</b></button>
 if(!list.length)return <section>Aucun composant à afficher.</section>
 if(gallery)return <div className="gallery">{list.map(item)}</div>
 return <div>{[null,...data.locations.map(l=>l.id)].map(id=>{
  const rows=groups.get(id)
  return rows&&<section className="binGroup" key={id??'empty'}>
  <h2><span>{id?place(rows[0]):'Non rangés'}</span><small>{rows.length} référence{rows.length>1?'s':''}</small></h2>
  {rows.map(item)}</section>
 })}</div>
}
