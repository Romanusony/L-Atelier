import {useEffect,useState,type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {Activity,LayoutDashboard,Boxes,History,Plus,Search,ArrowRight,Cpu,PackageOpen,TriangleAlert,MapPin,HardDrive,X,SlidersHorizontal} from 'lucide-react'
import './style.css'

type Part={id:number,name:string,category:string,mpn:string,lcsc:string,footprint:string,maker:string,qty:number,threshold:number,box:string,drawer:string,slot:string}
type Data={demo:boolean,parts:Part[],history:{id:number,name:string,delta:number,reason:string,created_at:string}[]}
declare global { interface Window {atelier:{read():Promise<Data>,save(action:unknown):Promise<{id:number,error?:string}>}} }
const place=(p:Part)=>[p.box,p.drawer,p.slot].filter(Boolean).join(' · ')
const low=(p:Part)=>p.qty<=p.threshold
const pages=['Tableau de bord','Inventaire','Journal']
const labels={name:'Nom du composant',category:'Catégorie',maker:'Fabricant',footprint:'Boîtier',mpn:'Référence fabricant',lcsc:'Référence LCSC',box:'Boîte',drawer:'Tiroir',slot:'Compartiment',threshold:'Seuil d’alerte',qty:'Stock initial'}
function App(){
 const [data,set]=useState<Data>(),[page,go]=useState(0),[filter,search]=useState(''),[alerts,toggle]=useState(false)
 const [selected,select]=useState(0),[modal,open]=useState(''),[error,fail]=useState(''),[busy,lock]=useState(false)
 useEffect(()=>{window.atelier.read().then(set).catch(()=>fail('Impossible de lire la base locale.'))},[])
 useEffect(()=>{window.scrollTo(0,0)},[page])
 if(!data)return <main>{error||'Ouverture de l’atelier…'}</main>
 const {parts,history,demo}=data
 const warnings=parts.filter(low)
 const categories=new Map<string,number>()
 let total=0
 for(const p of parts){
  categories.set(p.category,(categories.get(p.category)??0)+p.qty)
  total+=p.qty
 }
 const list=(alerts?warnings:parts).filter(p=>[p.name,p.maker,p.category,p.mpn,p.lcsc,p.footprint,place(p)].join(' ').toLowerCase().includes(filter.trim().toLowerCase()))
 const current=list.find(p=>p.id===selected)??list[0]
 function navigate(n:number,id=0){go(n);select(id);search('');toggle(false)}
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(busy)return
  lock(true);fail('')
  const form=Object.fromEntries(new FormData(e.currentTarget))
  try{
   const result=await window.atelier.save(modal==='add'?{...form,type:'add',qty:Number(form.qty),threshold:Number(form.threshold)}:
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
 <header><nav><strong><Activity/> L’Atelier</strong>{[LayoutDashboard,Boxes,History].map((Icon,j)=><button key={j} className={j===page?'active':''} onClick={()=>navigate(j)}><Icon/>{pages[j]}</button>)}<span><HardDrive/>{demo?'Démo temporaire':'Stock local'}</span></nav></header>
 <main>
 <div className="heading"><h1>{pages[page]}</h1><button className="primary" onClick={()=>open('add')}><Plus/> Ajouter un composant</button></div>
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
 <button aria-pressed={alerts} onClick={()=>toggle(!alerts)}><TriangleAlert/> Stock faible · {warnings.length}</button></div>
 <div className="grid inventory"><section className="table"><div className="line"><span>Composant</span><span>Boîtier</span><span>Tiroir</span><span>Stock</span><span>Seuil</span></div>
 {list.map(p=><button className="line" aria-pressed={current===p} key={p.id} onClick={()=>select(p.id)}><span>{p.name}</span><span>{p.footprint||'—'}</span><span>{place(p)}</span><b className={low(p)?'alert':''}>{low(p)&&'! '}{p.qty}</b><span>{p.threshold}</span></button>)}
 {!list.length&&<p>Aucun composant à afficher.</p>}</section>
 {current&&<section className="detail"><div className="illustration"><Cpu/></div><h2>{current.name}</h2><p>{current.category}</p>
 {(['maker','mpn','lcsc','footprint'] as const).map(k=><div className="row" key={k}>{labels[k]}<b>{current[k]||'—'}</b></div>)}
 <div className="row">Emplacement<b>{place(current)}</b></div><div className="row">Stock personnel<b>{current.qty} pièces</b></div>
 <button className="primary" onClick={()=>open('move')}><SlidersHorizontal/> Ajuster le stock</button></section>}</div></>}
 </main>
 {modal&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={e=>{e.preventDefault();if(!busy){open('');fail('')}}}>
 <form onSubmit={save}><h2>{modal==='add'?'Nouvelle référence':current.name}<button type="button" aria-label="Fermer" disabled={busy} onClick={()=>{open('');fail('')}}><X/></button></h2>
 <div className="fields">{modal==='add'?Object.entries(labels).map(([k,v])=>{
 const numeric=['threshold','qty'].includes(k),required=numeric||['name','category','box','drawer'].includes(k)
 return <label key={k}>{v}{required?' *':''}<input name={k} required={required} maxLength={150} type={numeric?'number':'text'} defaultValue={numeric?0:''} min="0" max="1000000000"/></label>}):
 <><label>Mouvement<select name="sign"><option value="1">Entrée</option><option value="-1">Sortie</option></select></label><label>Quantité<input type="number" min="1" defaultValue="1" name="amount" required/></label><label>Motif<input name="reason" maxLength={150} required/></label></>}</div>
 {error&&<p role="alert">{error}</p>}<button disabled={busy} className="primary">Confirmer</button></form></dialog>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)
