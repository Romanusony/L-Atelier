import {useEffect,useState,type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {Trash2,Undo2,LayoutDashboard,Boxes,History,Plus,Search,ArrowRight,Cpu,PackageOpen,TriangleAlert,MapPin,HardDrive,X,SlidersHorizontal} from 'lucide-react'
import {Folders,BookOpen,Settings,Pencil} from 'lucide-react'
import {Workshop,type Offer,type Project} from './Workshop'
import {Updates,type Update} from './Updates'
import './style.css'

export type Part={unit_micros:number|null,currency:string,value:string|null,specs:string|null,held:number,id:number,name:string,category:string,mpn:string,lcsc:string,footprint:string,maker:string,qty:number,threshold:number,box:string,drawer:string,slot:string}
type Removed=Pick<Part,'id'|'name'|'qty'|'box'|'drawer'|'slot'>
export type Data={offers:Offer[],projects:Project[],demo:boolean,parts:Part[],trash:Removed[],history:{id:number,name:string,delta:number,reason:string,created_at:string}[]}
declare global { interface Window {atelier:{
 preview(type:string,text:string):Promise<{rows:Offer[],error?:string}>
 exportBom(id:number):Promise<string>
 catalogFile():Promise<Offer[]|null>
 official(link:string):Promise<void>
 update(action:string,confirmed?:boolean):Promise<Update>
 updateAccess(action:'save'|'forget',value:string|boolean):Promise<string>
 onUpdate(cb:(s:Update)=>void):()=>void
 read():Promise<Data>,save(action:unknown):Promise<{id:number,error?:string}>}} }
const place=(p:Removed)=>[p.box,p.drawer,p.slot].filter(Boolean).join(' · ')
const low=(p:Part)=>p.qty<=p.threshold
const pages=['Tableau de bord','Inventaire','Journal','Projets','Catalogue composants','Paramètres']
const labels={name:'Nom du composant',category:'Catégorie',maker:'Fabricant',footprint:'Boîtier',mpn:'Référence fabricant',lcsc:'Référence LCSC',box:'Boîte',drawer:'Tiroir',slot:'Compartiment',threshold:'Seuil d’alerte',qty:'Stock initial'}
const editable={name:labels.name,category:labels.category,maker:labels.maker,mpn:labels.mpn,lcsc:labels.lcsc,footprint:labels.footprint,threshold:labels.threshold,value:'Valeur',price:'Prix unitaire',currency:'Devise',specs:'Caractéristiques'}
function App(){
 const [data,set]=useState<Data>(),[page,go]=useState(0),[filter,search]=useState(''),[alerts,toggle]=useState(false)
 const [selected,select]=useState(0),[modal,open]=useState(''),[error,fail]=useState(''),[busy,lock]=useState(false)
 useEffect(()=>{window.atelier.read().then(set).catch(()=>fail('Impossible de lire la base locale.'))},[])
 useEffect(()=>{window.scrollTo(0,0)},[page])
 if(!data)return <main>{error||'Ouverture de l’atelier…'}</main>
 const {parts,history,demo,trash}=data
 const warnings=parts.filter(low)
 const categories=new Map<string,number>()
 let total=0
 for(const p of parts){
  categories.set(p.category,(categories.get(p.category)??0)+p.qty)
  total+=p.qty
 }
 const list=(alerts?warnings:parts).filter(p=>[p.name,p.maker,p.category,p.mpn,p.lcsc,p.footprint,p.value,p.specs,place(p)].join(' ').toLowerCase().includes(filter.trim().toLowerCase()))
 const current=list.find(p=>p.id===selected)??list[0]
 function navigate(n:number,id=0){fail('');go(n);select(id);search('');toggle(false)}
 async function recycle(item:Removed,type:'remove'|'restore'){
  if(busy)return
  lock(true);fail('')
  try{
   const result=await window.atelier.save({type,id:item.id,qty:item.qty})
   const next=await window.atelier.read()
   open('');set(next)
   if(result.error){fail(result.error);return}
   if(type==='restore')navigate(1,item.id)
   else {
    const index=list.indexOf(current)
    select(list[index+1]?.id??list[index-1]?.id??0)
   }
  }catch{fail('Impossible de vérifier l’état de la fiche.')}finally{lock(false)}
 }
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(busy)return
  lock(true);fail('')
  const form=Object.fromEntries(new FormData(e.currentTarget))
  try{
   const result=await window.atelier.save(modal==='edit'?{...form,type:'edit',id:current.id,previous:current,threshold:Number(form.threshold)}:modal==='add'?{...form,type:'add',qty:Number(form.qty),threshold:Number(form.threshold)}:
    {type:'move',id:current.id,delta:Number(form.sign)*Number(form.amount),reason:form.reason})
   if(result.error){fail(result.error);return}
   open('');navigate(1,result.id)
   set(await window.atelier.read())
  }catch{fail('Vérifiez le journal avant de réessayer.')}finally{lock(false)}
 }
 const journal=<section><h2>Derniers mouvements {page===0&&<button onClick={()=>navigate(2)}>Journal <ArrowRight/></button>}</h2>
 {history.slice(0,page===0?5:50).map(m=><div className="row" key={m.id}><span>{m.name}<small>{m.reason} · {new Date(m.created_at.replace(' ','T')+'Z').toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}</small></span><b className={m.delta<0?'alert':''}>{m.delta>0?'+':''}{m.delta}</b></div>)}
 {!history.length&&<p>Les entrées et sorties apparaîtront ici.</p>}</section>
 return <>
 <header><nav><strong><img src="./atelier.svg" width="40" height="40" alt=""/> L’Atelier</strong>{[LayoutDashboard,Boxes,History,Folders,BookOpen,Settings].map((Icon,j)=><button key={j} className={j===page?'active':''} onClick={()=>navigate(j)}><Icon/>{pages[j]}</button>)}<span><HardDrive/>{demo?'Démo temporaire':'Stock local'}</span></nav></header>
 <main>
 <div className="heading"><h1>{pages[page]}</h1>{page<3&&<button className="primary" onClick={()=>open('add')}><Plus/> Ajouter un composant</button>}</div>
 <Updates settings={page===5}/>
 {(page===3||page===4)&&<Workshop key={page} data={data} catalog={page===4} refresh={set} navigate={navigate}/>}
 {error&&!modal&&<p role="alert">{error}</p>}
 {page===0&&<>
 <div className="stats">{[PackageOpen,Cpu,MapPin,TriangleAlert].map((Icon,j)=><button key={j} onClick={()=>{navigate(1);toggle(j===3)}}>
 <span><Icon/>{['Pièces en stock','Références','Emplacements','Stocks faibles'][j]}</span>
 <strong>{[total,parts.length,new Set(parts.map(place)).size,warnings.length][j].toLocaleString('fr-FR')}</strong></button>)}</div>
 <div className="grid"><div><section><h2>Stock par catégorie</h2>
 {Array.from(categories).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([c,n])=><div className="meter" key={c}><span>{c}<b>{n}</b></span><progress max={Math.max(1,total)} value={n}/></div>)}
 {!parts.length&&<p>Ajoutez votre première référence pour commencer.</p>}</section>
 <section><h2>À réapprovisionner <button onClick={()=>{navigate(1);toggle(true)}}>Tout voir <ArrowRight/></button></h2>
 {warnings.slice(0,3).map(p=><button key={p.id} className="row" onClick={()=>navigate(1,p.id)}>{p.name}<b className="alert">{p.qty} / {p.threshold} min.</b></button>)}
 {!warnings.length&&<p>Aucun seuil atteint.</p>}</section></div>{journal}</div></>}
 {page===2&&journal}
 {page===1&&<>
 <div className="filters"><label><Search/><input placeholder="Nom, catégorie, boîtier, référence ou tiroir…" value={filter} onChange={e=>search(e.target.value)}/></label>
 <button aria-pressed={alerts} onClick={()=>toggle(!alerts)}><TriangleAlert/> Stock faible · {warnings.length}</button>
 <button onClick={()=>{fail('');open('trash')}}><Trash2/> Corbeille · {trash.length}</button></div>
 <div className="grid inventory"><section className="table"><div className="line"><span>Composant</span><span>Boîtier</span><span>Tiroir</span><span>Stock</span><span>Seuil</span></div>
 {list.map(p=><button className="line" aria-pressed={current===p} key={p.id} onClick={()=>select(p.id)}><span>{p.name}</span><span>{p.footprint||'—'}</span><span>{place(p)}</span><b className={low(p)?'alert':''}>{low(p)&&'! '}{p.qty}</b><span>{p.threshold}</span></button>)}
 {!list.length&&<p>Aucun composant à afficher.</p>}</section>
 {current&&<section className="detail"><div className="illustration"><Cpu/></div><h2>{current.name}</h2><p>{current.category}</p>
 {(['maker','mpn','lcsc','footprint'] as const).map(k=><div className="row" key={k}>{labels[k]}<b>{current[k]||'—'}</b></div>)}
 {current.value&&<div className="row">Valeur<b>{current.value}</b></div>}
 {current.specs&&<div className="row">Caractéristiques<b>{current.specs}</b></div>}
 {current.unit_micros!=null&&<div className="row">Prix unitaire<b>{(current.unit_micros/1e6).toLocaleString('fr-FR',{maximumFractionDigits:6})} {current.currency}</b></div>}
 <div className="row">Emplacement<b>{place(current)}</b></div><div className="row">Stock personnel<b>{current.qty} pièces</b></div>
 <div className="row">Réservé aux projets<b>{current.held} pièces</b></div>
 <button className="primary" onClick={()=>open('move')}><SlidersHorizontal/> Ajuster le stock</button>
 <button onClick={()=>{fail('');open('edit')}}><Pencil/> Modifier la fiche</button>
 <button className="remove" onClick={()=>{fail('');open('remove')}}><Trash2/> Supprimer la fiche</button></section>}</div></>}
 </main>
 {modal&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={e=>{e.preventDefault();if(!busy){open('');fail('')}}}>
 {modal==='trash'?<>
 <h2>Corbeille<button aria-label="Fermer" disabled={busy} onClick={()=>open('')}><X/></button></h2>
 {!trash.length&&<p>La corbeille est vide.</p>}
 {trash.map(p=><div key={p.id} className="row"><span>{p.name}<small>{place(p)} · Quantité {p.qty}</small></span>
 <button disabled={busy} onClick={()=>recycle(p,'restore')}><Undo2/> Restaurer</button></div>)}
 </>:modal==='remove'?<>
 <h2>Supprimer cette fiche ?</h2>
 <strong>{current.name} · {place(current)}</strong>
 <p>La fiche et son stock ({current.qty} unités) quitteront l’inventaire. Vous pourrez les restaurer depuis la corbeille. Le journal sera conservé.</p>{current.held>0&&<p role="alert">Libérez les réservations avant suppression.</p>}
 <div className="actions"><button disabled={busy} onClick={()=>open('')}>Annuler</button>
 <button className="primary" disabled={busy||current.held>0} onClick={()=>recycle(current,'remove')}><Trash2/> Supprimer</button></div>
 </>:<form onSubmit={save}><h2>{modal==='add'?'Nouvelle référence':modal==='edit'?'Modifier la fiche':current.name}<button type="button" aria-label="Fermer" disabled={busy} onClick={()=>{open('');fail('')}}><X/></button></h2>
 {modal==='edit'&&<p>Le stock et l’emplacement restent inchangés. Le prix sert aux nouvelles lignes de BOM sans tarif catalogue.</p>}
 <div className="fields">{modal==='edit'?Object.entries(editable).map(([k,label])=>{
 const initial=k==='price'?(current.unit_micros==null?'':current.unit_micros/1e6):current[k as keyof Part]??''
 const required=['name','category','threshold','currency'].includes(k)
 return <label key={k} className={k==='specs'?'wide':''}>{label}{required?' *':''}
 <input name={k} required={required} defaultValue={initial} maxLength={k==='specs'?1000:k==='currency'?3:150} type={k==='threshold'?'number':'text'} min="0" max="1000000000"/></label>
 }):modal==='add'?Object.entries(labels).map(([k,v])=>{
 const numeric=['threshold','qty'].includes(k),required=numeric||['name','category','box','drawer'].includes(k)
 return <label key={k}>{v}{required?' *':''}<input name={k} required={required} maxLength={150} type={numeric?'number':'text'} defaultValue={numeric?0:''} min="0" max="1000000000"/></label>}):
 <><label>Mouvement<select name="sign"><option value="1">Entrée</option><option value="-1">Sortie</option></select></label><label>Quantité<input type="number" min="1" defaultValue="1" name="amount" required/></label><label>Motif<input name="reason" maxLength={150} required/></label></>}</div>
 {error&&<p role="alert">{error}</p>}<button disabled={busy} className="primary">Confirmer</button></form>}</dialog>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)
