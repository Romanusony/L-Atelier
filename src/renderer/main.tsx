import {shortcut,shortcuts} from './shortcuts.mjs'
import {ask} from './ask'
import {Alternatives} from './Alternatives'
import {Review} from './Review'
import type {Review as Decision} from '../main/matching.mjs'
import {Documents,type DocumentInfo} from './Documents'
import {Measurements,type Measurement} from './Measurements'
import {Scanner,Label,PrintLabels} from './Scanner'
import {Automatic,type BackupSettings,type ArchiveStatus} from './Automatic'
import {Purchases,type PurchasesData} from './Purchases'
import {Kits,type Kit} from './Kits'
import {Statistics,type Report} from './Statistics'
import {ShoppingCart,Package,ChartColumn} from 'lucide-react'
import {Feasibility} from './Production'
import {Legend} from './ComponentPreview'
import {Home,StoragePage,SearchAll,SettingsPanel,type Widget} from './Register'
import {addAction} from './Quick'
import {Tools} from './Tools'
import {Board} from './Board'
import {Wrench,CircuitBoard,Grid3x3} from 'lucide-react'
import {InventoryTools,PartList} from './Inventory'
import {PartFields,CategoryManager,partValues} from './PartFields'
import {canonical,inventory,mountings,place,type Filters,type Category,type Location} from '../main/components.mjs'
import {partImage} from '../main/illustrations.mjs'
import {useEffect,useState,type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {Trash2,Undo2,LayoutDashboard,Boxes,History,Plus,Search,ArrowRight,Cpu,PackageOpen,TriangleAlert,MapPin,HardDrive,X,SlidersHorizontal} from 'lucide-react'
import {Folders,BookOpen,Settings,Pencil} from 'lucide-react'
import {Workshop,type Offer,type Project} from './Workshop'
import {Updates,type Update} from './Updates'
import './style.css'
import './register.css'
import './workshop.css'

export type Part={bins:(Location&{qty:number})[],alert:boolean,limit:number,level:string,muted_until:string|null,inherit_threshold:number,auto_name:number,si:number|null,dimension:import('../main/units.mjs').Unit|null,location:number|null,mounting:string,photo:string|null,attributes:Record<string,string>,notes:string,edit_version:number,unit_micros:number|null,currency:string,value:string|null,specs:string|null,held:number,id:number,name:string,category:string,mpn:string,lcsc:string,footprint:string,maker:string,qty:number,threshold:number,box:string,drawer:string,slot:string}
type Removed=Pick<Part,'id'|'name'|'qty'|'box'|'drawer'|'slot'>
export type Data=PurchasesData&{reviews:Decision[],documents:DocumentInfo[],measurements:Measurement[],kits:Kit[],preferences:{format?:string,backup?:BackupSettings,margin?:number,threshold?:number,view?:string,widgets?:Widget[],theme?:string},storage:{id:number,name:string,kind:string,cells:number}[],categories:Category[],locations:Location[],offers:Offer[],projects:Project[],demo:boolean,parts:Part[],trash:Removed[],history:{id:number,name:string,delta:number,reason:string,created_at:string}[]}
declare global { interface Window {atelier:{
 statistics(from:string,to:string):Promise<Report>
 readingPhoto(id:number):Promise<string>
 backupStatus():Promise<ArchiveStatus>
 onBackup(callback:(state:ArchiveStatus)=>void):()=>void
 hints(data:string):Promise<{amount?:number,currency?:string,issued?:string}>
 openInvoice(id:number):Promise<void>
 preview(type:string,text:string):Promise<{rows:Offer[],error?:string}>
 exportInventory():Promise<string>
 attachment(id:number,technical?:boolean):Promise<string|null>
 fabrication(id:number):Promise<string|null|{error:string}>
 exportBom(id:number,jlc?:boolean):Promise<string>
 catalogFile():Promise<Offer[]|null>
 official(link:string):Promise<void>
 update(action:string,confirmed?:boolean):Promise<Update>
 onUpdate(cb:(s:Update)=>void):()=>void
 read():Promise<Data>,save(action:unknown):Promise<{id:number,error?:string}>,backup:()=>Promise<unknown>,restore:()=>Promise<unknown>}} }
const low=(p:Part)=>p.alert
const pages=['Accueil','Inventaire','Journal','Projets','Catalogue composants','Paramètres','Rangements','PCB','Outils','Achats','Kits','Revue des doublons','Statistiques']
const labels={maker:'Fabricant',footprint:'Boîtier',mpn:'Référence fabricant',lcsc:'Référence LCSC'}
function App(){
 const [data,set]=useState<Data>(),[page,go]=useState(0),[filters,filter]=useState<Filters>({}),[alerts,toggle]=useState(false)
 const [selected,select]=useState(0),[modal,open]=useState(''),[error,fail]=useState(''),[busy,lock]=useState(false)
 useEffect(()=>{window.atelier.read().then(set).catch(()=>fail('Impossible de lire la base locale.'))},[])
 useEffect(()=>{window.scrollTo(0,0)},[page])
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(!data||busy)return
   const target=e.target
   const action=shortcut(e,target instanceof HTMLElement&&target.matches('input,textarea,select,[contenteditable]'),!!document.querySelector('dialog[open]'))
   if(!action)return
   e.preventDefault()
   fail('')
   if(['search','add','trash'].includes(action))open(action)
   if(action==='move'){
    if(page===1&&current)open('move')
    else navigate(1)
   }
   if(action==='purchases')navigate(9)
   if(action==='backup')backup()
   if(['guide','next','previous'].includes(action)){
    const button=document.querySelector<HTMLButtonElement>('[data-command="'+action+'"]')
    if(button&&!button.disabled){button.scrollIntoView({block:'center'});button.click()}
    else if(action==='guide')navigate(3)
   }
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 useEffect(()=>{document.documentElement.dataset.theme=data?.preferences.theme||'light'},[data?.preferences.theme])
 if(!data)return <main>{error||'Ouverture de l’atelier…'}</main>
 const {parts,history,demo,trash}=data
 const warnings=parts.filter(low)
 const categories=new Map<string,number>()
 let total=0
 for(const p of parts){
  categories.set(canonical(p.category),(categories.get(canonical(p.category))??0)+p.qty)
  total+=p.qty
 }
 const view=data.preferences.view??'table'
 let list:Part[]=[],invalid=''
 try{list=inventory(alerts?warnings:parts,{sort:page===0?'value':'alpha',...filters})}catch(e){invalid=(e as Error).message}
 if(view==='location'&&page===1){
  const rank=new Map<number|null,number>([[null,0]])
  data.locations.forEach((l,i)=>rank.set(l.id,i+1))
  list.sort((a,b)=>rank.get(a.location)!-rank.get(b.location)!)
 }
 const current=list.find(p=>p.id===selected)??list[0]
 function navigate(n:number,id=0){fail('');go(n);select(id);filter({});toggle(false)}
 async function backup(){
  if(data?.demo){fail('Sauvegarde indisponible en démo temporaire.');return}
  try{if(await window.atelier.backup())fail('Sauvegarde créée.')}catch{fail('Échec de la sauvegarde.')}
 }
 async function commit(action:object){
  if(busy)return false
  lock(true);fail('')
  try{
   const result=await window.atelier.save(action)
   if(result.error){fail(result.error);return false}
   set(await window.atelier.read())
   return true
  }catch{fail('Vérifiez les données locales avant de réessayer.');return false}finally{lock(false)}
 }
 const panel={data,save:commit,navigate,filter}
 const props={save:commit,data,list,current,select,open:(name:string)=>{fail('');open(name)},filters,filter,alerts:alerts||!!filters.low,toggle:(v:boolean)=>{filter({...filters,low:undefined});toggle(v)},view,switchView:(v:string)=>{select(current?.id??0);commit({type:'preference',key:'view',value:v})}}
 async function saveCategory(action:object){
  lock(true);fail('')
  try{
   const result=await window.atelier.save(action)
   if(result.error){fail(result.error);return}
   set(await window.atelier.read());open('');filter({...filters,category:undefined,min:undefined,max:undefined})
  }catch{fail('Impossible de vérifier les catégories.')}finally{lock(false)}
 }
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
  const fields=new FormData(e.currentTarget)
  const form=Object.fromEntries(fields)
  try{
   const result=await window.atelier.save(modal==='edit'?{...partValues(fields),type:'edit',id:current.id,previous:current}:modal==='add'?addAction(data!,partValues(fields)):
    form.sign==='set'?{type:'adjust',id:current.id,qty:Number(form.amount),previousQty:current.qty,confirmed:true}:
    {type:'move',id:current.id,delta:Number(form.sign)*Number(form.amount),reason:form.reason})
   if(result.error){fail(result.error);return}
   open('');navigate(1,result.id)
   set(await window.atelier.read())
  }catch(e){fail(e instanceof RangeError?e.message:'Vérifiez le journal avant de réessayer.')}finally{lock(false)}
 }
 const journal=<section><h2>Derniers mouvements {page===0&&<button onClick={()=>navigate(2)}>Journal <ArrowRight/></button>}</h2>
 {history.slice(0,page===0?5:50).map(m=><div className="row" key={m.id}><span>{m.name}<small>{m.reason} · {new Date(m.created_at.replace(' ','T')+'Z').toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}</small></span><b className={m.delta<0?'alert':''}>{m.delta>0?'+':''}{m.delta}</b></div>)}
 {!history.length&&<p>Les entrées et sorties apparaîtront ici.</p>}</section>
 return <>
 <header><nav><strong><img src="./atelier.svg" width="40" height="40" alt=""/> L’Atelier</strong>{[0,1,6,3,9,10,7,8,12,2,4,5].map(j=>{const Icon=[LayoutDashboard,Boxes,History,Folders,BookOpen,Settings,Grid3x3,CircuitBoard,Wrench,ShoppingCart,Package,ChartColumn,ChartColumn][j];return <button key={j} className={j===page?'active':''} onClick={()=>navigate(j)}><Icon/>{pages[j]}</button>})}<span><HardDrive/>{demo?'Démo temporaire':'Stock local'}</span></nav></header>
 <main>
 <div className="heading"><h1>{page===0?'Le registre de l’atelier':pages[page]}</h1><button className="searchAll" onClick={()=>open('search')}><Search/> Rechercher dans l’atelier　 Ctrl K</button>{page>0&&page<3&&<button className="primary" onClick={()=>open('add')}><Plus/> Ajouter un composant</button>}</div>
 <Updates settings={page===5}/>
 {page===5&&<><SettingsPanel {...panel}/><section><details><summary>Raccourcis clavier</summary>
 {shortcuts.map(([key,,label])=><div key={key} className="row">{label}<kbd>Ctrl + {key==='ArrowLeft'?'←':key==='ArrowRight'?'→':key.toUpperCase()}</kbd></div>)}</details></section></>}
 {page===6&&<StoragePage {...panel}/>}
 {page===7&&<Board {...panel} initial={selected}/>}
 {page===8&&<Tools/>}
 {page===12&&<Statistics/>}
 {page===11&&<Review {...panel}/>}
 {page===10&&<Kits {...panel}/>}
 {page===9&&<Purchases {...panel}/>}
 {page===5&&!demo&&<Automatic {...panel}/>}
 {page===5&&!demo&&<section className="backupPanel"><h2>Sauvegarde des données</h2><p>Archivez la base locale, les photos et les fichiers de projets avant une migration ou une restauration.</p><div className="tools"><button className="primary" onClick={backup}>Sauvegarder maintenant</button><button onClick={async()=>{if(confirm('Remplacer les données locales par cette archive ?')){try{if(await window.atelier.restore())location.reload()}catch{fail('Restauration impossible. Vérifiez l’archive.')}}}}>Restaurer une archive</button></div>{error&&<p role="status">{error}</p>}</section>}
 {(page===3||page===4)&&<Workshop key={page+'-'+selected} initial={selected} data={data} catalog={page===4} refresh={set} navigate={navigate}/>}
 {error&&!modal&&<p role="alert">{error}</p>}
 {page===0&&<><Feasibility {...panel}/><Home {...panel} props={props} full={()=>open('add')}/><details className="more"><summary>Répartition, alertes et mouvements récents</summary>
 <div className="stats">{[PackageOpen,Cpu,TriangleAlert].map((Icon,j)=><button key={j} onClick={()=>{navigate(1);toggle(j===2)}}>
 <span><Icon/>{['Pièces en stock','Références','Stocks faibles'][j]}</span>
 <strong>{[total,parts.length,warnings.length][j].toLocaleString('fr-FR')}</strong></button>)}</div>
 <div className="grid"><div><section><h2>Stock par catégorie</h2>
 {Array.from(categories).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([c,n])=><div className="meter" key={c}><span>{c}<b>{n}</b></span><progress max={Math.max(1,total)} value={n}/></div>)}
 {!parts.length&&<p>Ajoutez votre première référence pour commencer.</p>}</section>
 <section><h2>À réapprovisionner <button onClick={()=>{navigate(1);toggle(true)}}>Tout voir <ArrowRight/></button></h2>
 {warnings.slice(0,3).map(p=><button key={p.id} className="row" onClick={()=>navigate(1,p.id)}>{p.name}<b className="alert">{p.qty-p.held} libres / seuil {p.limit}</b></button>)}
 {!warnings.length&&<p>Aucun seuil atteint.</p>}</section></div>{journal}</div></details></>}
 {page===2&&journal}
 {page===1&&<>
 <button onClick={()=>navigate(11)}>Revoir les doublons</button>
 <Scanner {...panel}/>
 <InventoryTools {...props}/>{invalid&&<p role="alert">{invalid}</p>}
 <div className="grid inventory"><PartList key={JSON.stringify(filters)+view} {...props}/>
 {current&&<section className="detail partDetail" key={current.id}><div className="illustration"><img src={partImage(current,data.categories)} alt={current.name}/></div>
 <h2>{current.name}</h2><Legend part={current}/><p>{canonical(current.category)} · {mountings[current.mounting]}</p>
 <div className="row">Emplacement<b>{place(current)}</b></div>
 {current.bins.length>1&&current.bins.map(b=><small key={b.id}>{place(b)} × {b.qty}</small>)}
 <div className="row">Stock personnel<b>{current.qty} pièces</b></div>
 <div className="row">Disponible<b>{current.qty-current.held}</b></div>
 <div className="row">Seuil {current.inherit_threshold?'par défaut':'personnel'} · {current.limit}<b className={current.alert?'alert':''}>{current.level}</b></div>
 {current.alert?<button onClick={()=>commit({type:'mute',id:current.id,days:7})}>Ignorer pendant 7 jours</button>:current.muted_until&&Date.parse(current.muted_until)>Date.now()&&<button onClick={()=>commit({type:'mute',id:current.id,days:0})}>Réactiver l’alerte · suspendue jusqu’au {new Date(current.muted_until).toLocaleDateString('fr')}</button>}
 <div className="row">Réservé aux projets et kits<b>{current.held} pièces</b></div>
 <button className="primary" onClick={()=>open('move')}><SlidersHorizontal/> Ajuster le stock</button>
 <Alternatives {...panel} part={current}/>
 <Documents {...panel} part={current.id}/>
 <Measurements {...panel} part={current.id}/>
 <details><summary>Étiquette QR</summary><Label name={current.name} code={'ATP'+current.id}/>
 <PrintLabels data={data} title="Imprimer cette référence" items={[{code:'ATP'+current.id,name:current.name}]}/></details>
 <details><summary>Ajouter à un projet</summary>
 {data.projects.filter(p=>!p.archived&&!p.batch&&!p.built&&!p.guide).map(p=><button key={p.id} onClick={async()=>{
 const line=p.lines.find(l=>l.part_id===current.id)
 const qty=await ask('Quantité par carte pour '+p.name,line?.per_card===null?'':String(line?.per_card??1))
 if(qty)await commit({type:'line',id:p.id,revision:p.revision,part:current.id,line:line?.id,qty,price:line?.manual_price&&line.price!=null?String(line.price/1e6):'',currency:line?.currency})
 }}>{p.name} · {p.lines.find(l=>l.part_id===current.id)?.qty??'Ajouter'}</button>)}
 <button onClick={()=>navigate(3)}>Gérer les projets</button></details>
 <button className="editPart" onClick={()=>{fail('');open('edit')}}><Pencil/> Modifier la fiche</button>
 {Object.entries(current.attributes).map(([k,v])=><div className="row" key={k}>{k}<b>{v}</b></div>)}
 {current.notes&&<p className="notes">{current.notes}</p>}
 {(['maker','mpn','lcsc','footprint'] as const).map(k=><div className="row" key={k}>{labels[k]}<b>{current[k]||'—'}</b></div>)}
 {current.value&&<div className="row">Valeur<b>{current.value}</b></div>}
 {current.specs&&<div className="row">Caractéristiques<b>{current.specs}</b></div>}
 {current.unit_micros!=null&&<div className="row">Prix unitaire<b>{(current.unit_micros/1e6).toLocaleString('fr-FR',{maximumFractionDigits:6})} {current.currency}</b></div>}
 <button className="remove" onClick={()=>{fail('');open('remove')}}><Trash2/> Supprimer la fiche</button></section>}</div></>}
 </main>
 {modal==='search'?<SearchAll {...panel} close={()=>open('')}/>:modal&&<dialog className={modal==='add'||modal==='edit'?'partDialog':''} ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={e=>{e.preventDefault();if(!busy){open('');fail('')}}}>
 {modal==='categories'?<CategoryManager data={data} busy={busy} error={error} close={()=>{open('');fail('')}} save={saveCategory}/>:modal==='trash'?<>
 <h2>Corbeille<button aria-label="Fermer" disabled={busy} onClick={()=>open('')}><X/></button></h2>
 {!trash.length&&<p>La corbeille est vide.</p>}
 {trash.map(p=><div key={p.id} className="row"><span>{p.name}<small>{place(p)} · Quantité {p.qty}</small></span>
 <button disabled={busy} onClick={()=>recycle(p,'restore')}><Undo2/> Restaurer</button></div>)}
 </>:modal==='remove'?<>
 <h2>Supprimer cette fiche ?</h2>
 <strong>{current.name} · {place(current)}</strong>
 <p>La fiche et son stock ({current.qty} unités) quitteront l’inventaire. Vous pourrez les restaurer depuis la corbeille. Le journal sera conservé.</p>{current.held>0&&<p role="alert">Retirez ce composant des projets qui le réservent avant suppression.</p>}
 <div className="actions"><button disabled={busy} onClick={()=>open('')}>Annuler</button>
 <button className="primary" disabled={busy||current.held>0} onClick={()=>recycle(current,'remove')}><Trash2/> Supprimer</button></div>
 </>:<form onSubmit={save}><h2>{modal==='add'?'Nouvelle référence':modal==='edit'?'Modifier la fiche':current.name}<button type="button" aria-label="Fermer" disabled={busy} onClick={()=>{open('');fail('')}}><X/></button></h2>
 {modal==='edit'||modal==='add'?<PartFields data={data} part={modal==='edit'?current:undefined}/>:<div className="fields"><label>Mouvement<select name="sign"><option value="1">Entrée</option><option value="-1">Sortie</option><option value="set">Fixer le total</option></select></label><label>Quantité<input type="number" min="0" defaultValue="1" name="amount" required/></label><label>Motif<input name="reason" maxLength={150} defaultValue="Ajustement manuel" required/></label></div>}
 {error&&<p role="alert">{error}</p>}<button disabled={busy} className="primary">Confirmer</button></form>}</dialog>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)
