import {PartFields,partValues} from './PartFields'
import {place as address} from '../main/components.mjs'
import {useEffect,useState,type FormEvent} from 'react'
import {Archive,ArrowLeft,Plus,Search,FileUp,FileDown,Trash2,Pencil,X,ExternalLink} from 'lucide-react'
import type {Data} from './main'
import {searchOffers} from './search.mjs'

const fields={lcsc:'Référence LCSC',name:'Description',category:'Catégorie',maker:'Fabricant',mpn:'Référence fabricant',footprint:'Boîtier',value:'Valeur',specs:'Caractéristiques',tier:'Gamme',prices:'Paliers · quantité:prix|quantité:prix',currency:'Devise',stock:'Stock fournisseur',datasheet:'Lien vers la fiche technique',url:'Lien fournisseur',source:'Source',date:'Date des prix et du stock'}
export type Offer=Record<keyof typeof fields,string>&{synced:string}
type Line={manual_price:number,id:number,part_id:number|null,label:string,code:string,qty:number,reserved:number,free:number,price:number|null,currency:string,box:string,drawer:string,slot:string}
export type Project={created:string|null,progress:number,tasks:{id:number,title:string,done:number}[],pcb?:{reference:string,fabrication:string},id:number,revision:number,name:string,kind:string,status:string,priority:string,start:string,due:string,notes:string,image:string,description:string,archived:number,active:number,completed_at:string,batch:string|null,attachments:{id:number,name:string,mime:string,size:number,sha256:string,kind:string}[],lines:Line[],movements:Data['history']}
const statuses=['Prévu','En cours','En pause','Terminé']
const titles:Record<string,string>={project:'Fiche projet',line:'Composant de la BOM',archive:'Archivage et restauration',activate:'Activer ce projet ?',finish:'Terminer ce projet ?',drop:'Retirer cette ligne ?',reserve:'Réserver les composants ?',release:'Libérer les réservations ?',assemble:'Confirmer la sortie de stock ?',undo:'Annuler cet assemblage ?',offer:'Nouvelle offre locale',offers:'Importer le catalogue ?',import:'Importer les lignes de BOM ?',stock:'Ajouter au stock personnel',attach:'Ajouter à une BOM'}
const options=(list:string[])=>list.map(s=><option key={s}>{s}</option>)
const place=(l:Line)=>l.part_id?address(l):'À associer'
const money=(n:bigint)=>String(n/1000000n)+','+String(n%1000000n).padStart(6,'0').replace(/(?<=\d\d)0+$/,'')
function estimate(lines:Line[]){
 const totals=new Map<string,bigint>()
 let unknown=0
 for(const l of lines){
  if(l.price==null)unknown++
  else totals.set(l.currency,(totals.get(l.currency)??0n)+BigInt(l.qty)*BigInt(l.price))
 }
 return [...Array.from(totals,([k,v])=>money(v)+' '+k),...(unknown?[unknown+' prix inconnus']:[])].join(' · ')||'—'
}
function imageData(file:File){
 return new Promise<string>((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(String(reader.result))
  reader.onerror=reject
  reader.readAsDataURL(file)
 })
}
function fileData(file:File){
 return new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');reader.onerror=reject;reader.readAsDataURL(file)})
}
type Props={initial:number,data:Data,catalog:boolean,refresh:(d:Data)=>void,navigate:(page:number,id?:number)=>void}
export function Workshop({initial,data,catalog,refresh,navigate}:Props){
 const [query,search]=useState(''),[kind,category]=useState(''),[status,filter]=useState(''),[archived,archive]=useState(false)
 const [selected,select]=useState(initial),[code,choose]=useState(''),[mode,open]=useState(''),[line,edit]=useState<Line>()
 const [error,fail]=useState(''),[notice,tell]=useState(''),[busy,lock]=useState(false)
 const [rows,preview]=useState<Offer[]>([]),[text,source]=useState(''),[limit,more]=useState(60)
 useEffect(()=>{const t=setTimeout(()=>tell(''),3500);return ()=>clearTimeout(t)},[notice])
 const {projects,offers,parts}=data
 const found=searchOffers(offers,query).filter(o=>!kind||o.category===kind)
 const o=found.find(r=>r.lcsc===code)??found[0]
 const p=projects.find(r=>r.id===selected)
 const held=p?.lines.some(l=>l.reserved)
 const editable=(r:Project)=>!r.archived&&!r.batch&&!r.lines.some(l=>l.reserved)
 const targets=projects.filter(editable)
 const list=projects.filter(r=>Boolean(r.archived)===archived&&(!kind||kind===r.kind)&&(!status||status===r.status)&&[r.name,r.kind,r.description,r.notes].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 function modal(name:string,item?:Line){fail('');edit(item);open(name)}
 async function load(file?:File){
  fail('')
  try{
   if(!file){
    const imported=await window.atelier.catalogFile()
    if(imported){preview(imported);modal('offers')}
    return
   }
   if(file.size>2e6){fail('Le CSV dépasse 2 Mo.');return}
   const value=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
   const result=await window.atelier.preview(catalog?'catalog':'bom',value)
   if(result.error){fail(result.error);return}
   preview(result.rows);source(value);modal(catalog?'offers':'import')
  }catch{fail('Fichier invalide ou trop volumineux. Vérifiez le format et l’encodage.')}
 }
 async function download(){
  const url=URL.createObjectURL(new Blob([await window.atelier.exportBom(selected)],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download='BOM-'+selected+'.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
 }
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(busy)return
  lock(true);fail('')
  const form=new FormData(e.currentTarget)
  const f=Object.fromEntries(form) as Record<string,string>
  const target=mode==='attach'?targets.find(t=>t.id===Number(f.project)):p
  const base={id:target?.id,revision:target?.revision,type:mode,confirmed:true,line:line?.id}
  try{
   let action:unknown=base
   if(mode==='project'){
    const file=form.get('photo') as File
    if(file.size>1e6){fail('Image limitée à 1 Mo.');return}
    const image=file.size?await imageData(file):f.clear?'':p?.image??''
    const {photo,...rest}=f
    action={...base,...rest,image}
   }
   if(mode==='stock')action={...o,...partValues(form),type:'add'}
   if(mode==='attach')action={...base,type:'line',code:o.lcsc,qty:f.qty}
   if(mode==='line'){
    const [type,id]=f.ref.split(':')
    action={...base,...f,part:type==='p'?id:null,code:type==='c'?id:'',label:line?.label}
   }
   if(mode==='offer'||mode==='offers')action={...base,type:'offers',rows:mode==='offer'?[f]:rows}
   if(mode==='import')action={...base,text}
   const result=await window.atelier.save(action)
   if(result.error){fail(result.error);return}
   refresh(await window.atelier.read())
   open('');tell('Enregistrement effectué')
   if(mode==='project'){select(result.id);archive(false)}
   if(mode==='archive')select(0)
   if(mode==='stock')navigate(1,result.id)
   if(mode==='offer'){choose(f.lcsc);search('');category('')}
  }catch{fail('Vérifiez les données avant de réessayer.')}finally{lock(false)}
 }
 const csv=<label className="file"><FileUp/> Importer CSV<input type="file" accept=".csv" onChange={e=>{if(e.target.files?.[0])load(e.target.files[0]);e.target.value=''}}/></label>
 const searchBar=<div className="filters">
 <label><Search/><input placeholder={catalog?'LCSC, MPN, fabricant, valeur, boîtier…':'Rechercher un projet…'} value={query} onChange={e=>search(e.target.value)}/></label>
 <select aria-label="Catégorie" value={kind} onChange={e=>category(e.target.value)}><option value="">Toutes catégories</option>{options([...new Set(catalog?offers.map(r=>r.category):projects.map(r=>r.kind))].sort())}</select>
 {!catalog&&<><select aria-label="Statut" value={status} onChange={e=>filter(e.target.value)}><option value="">Tous les statuts</option>{options(statuses)}</select>
 <button aria-pressed={archived} onClick={()=>archive(!archived)}><Archive/> Archives</button></>}
 </div>
 const btn=(name:string,label:string,primary=false)=><button className={primary?'primary':''} onClick={()=>modal(name)}>{label}</button>
 const link=(url:string,label:string)=><button onClick={()=>window.atelier.official(url).catch(()=>fail('Lien indisponible.'))}><ExternalLink/>{label}</button>
 return <>
 {notice&&<div role="status">{notice}</div>}{error&&!mode&&<p role="alert">{error}</p>}
 {catalog?<><div className="tools">{btn('offer','Saisie manuelle',true)}{csv}<button onClick={()=>load()}>Importer SQLite</button><small>Sources autorisées uniquement · Consultation hors ligne</small></div>
 {searchBar}
 <div className="grid catalog"><section className="table">
 <div className="line"><span>Référence · {found.length}</span><span>Fabricant</span><span>Boîtier</span></div>
 {found.slice(0,limit).map(r=><button className="line" key={r.lcsc} aria-pressed={r===o} onClick={()=>choose(r.lcsc)}><span>{r.name}<small>{r.lcsc} · {r.mpn}</small></span><span>{r.maker}</span><span>{r.footprint}</span></button>)}
 {found.length>limit&&<button onClick={()=>more(limit+60)}>Afficher la suite</button>}
 {!found.length&&<p>{offers.length?'Aucun résultat. Modifiez la recherche.':'Saisissez une référence ou importez un catalogue autorisé.'}</p>}</section>
 {o&&<section className="detail"><h2>{o.name}</h2><p>{o.lcsc} · {o.mpn} · {o.tier}</p>
 {(['maker','category','value','footprint','specs','stock'] as const).map(k=><div className="row" key={k}>{fields[k]}<b>{o[k]||'—'}</b></div>)}
 {!o.prices&&<p>Prix non renseigné</p>}
 {o.prices?.split('|').map(s=><div key={s} className="row">Dès {s.split(':')[0]} unités<b>{s.split(':')[1]} {o.currency} / u.</b></div>)}
 <p>Prix et stock indicatifs du {o.date} · {o.source}<small>Importé le {o.synced} UTC</small></p>
 {btn('stock','Ajouter au stock personnel',true)}
 {targets.length?btn('attach','Ajouter à une BOM'):<button onClick={()=>navigate(3)}>Ouvrir les projets pour préparer une BOM</button>}
 {link(o.url||'https://www.lcsc.com/search?q='+o.lcsc,o.url?'Ouvrir la fiche fournisseur':'Rechercher chez LCSC')}{o.datasheet&&link(o.datasheet,'Fiche technique')}</section>}</div></>
 :!p?<><div className="tools"><button className="primary" onClick={()=>modal('project')}><Plus/> Nouveau projet</button></div>{searchBar}
 <section>{list.map(r=><button key={r.id} className="row" onClick={()=>select(r.id)}><span>{r.name}<small>{r.kind} · {r.lines.length} lignes · Priorité {r.priority.toLowerCase()}</small></span><span>{r.batch?'Assemblé':r.status}<small>{r.due}</small></span></button>)}
 {!list.length&&<p>{projects.length?'Aucun projet pour ces filtres.':'Créez un projet pour préparer votre première nomenclature.'}</p>}</section></>
 :<><div className="tools"><button onClick={()=>select(0)}><ArrowLeft/> Tous les projets</button>
 {!p.archived&&btn('project','Modifier')}{!p.archived&&!p.active&&!p.batch&&btn('activate','Activer le projet',true)}{p.active&&btn('finish','Terminer le projet',true)}{!held&&!p.active&&btn('archive',p.archived?'Restaurer':'Archiver')}</div>
 <section className="summary">{p.image&&<img src={p.image} alt={p.name}/>}<div><h2>{p.name}</h2>
 <strong>{p.kind} · {p.status} · Priorité {p.priority.toLowerCase()} {p.active&&' · Actif'} {p.batch&&' · Terminé'}</strong>
 <small>Début {p.start||'—'} · Échéance {p.due||'—'}</small><p className="notes">{p.description}</p><p className="notes">{p.notes}</p></div></section>
 <section><h2>Tâches · {p.progress} %<button onClick={()=>navigate(7,p.id)}>PCB et fabrication</button></h2>
 <small>Création · {p.created||'Date inconnue'}</small><progress max="100" value={p.progress}/>
 {p.tasks.map(t=><div key={t.id} className="row"><label><input type="checkbox" checked={!!t.done} disabled={!!p.archived} onChange={async()=>{const r=await window.atelier.save({type:'task',id:p.id,revision:p.revision,task:t.id,done:!t.done});if(r.error)fail(r.error);else refresh(await window.atelier.read())}}/> {t.title}</label></div>)}
 {!p.archived&&<form className="tools" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const r=await window.atelier.save({type:'task',id:p.id,revision:p.revision,title:new FormData(form).get('title')});if(r.error)fail(r.error);else{form.reset();refresh(await window.atelier.read())}}}><label><input required name="title" placeholder="Nouvelle tâche" maxLength={250}/></label><button>Ajouter la tâche</button></form>}</section>
 <section><h2>Fichiers du projet</h2><label className="file"><FileUp/> Ajouter un fichier KiCad, STL, BOM ou document<input type="file" accept=".kicad_pro,.kicad_pcb,.kicad_sch,.stl,.step,.csv,.pdf,.png,.jpg,.jpeg" onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;if(file.size>10*1024*1024){fail('Fichier limité à 10 Mo.');return}const result=await window.atelier.save({type:'attachment-add',id:p.id,revision:p.revision,confirmed:true,name:file.name,mime:file.type,data:await fileData(file)});if(result.error)fail(result.error);else refresh(await window.atelier.read())}}/></label>
 {!p.attachments?.length&&<p>Aucun fichier associé.</p>}{p.attachments?.map(a=><div className="row" key={a.id}><span>{a.name}<small>{a.mime} · {(a.size/1024).toFixed(1)} Ko · {a.sha256.slice(0,12)}</small></span><button onClick={async()=>{try{if(await window.atelier.attachment(a.id))tell('Copie enregistrée.')}catch{fail('Fichier indisponible ou déjà présent dans ce dossier.')}}}>Enregistrer une copie</button></div>)}</section>
 <section><h2>Nomenclature (BOM)<span>Estimation · {estimate(p.lines)}</span></h2>
 <div className="tools">{editable(p)&&<>{btn('line','Ajouter une ligne',true)}{csv}</>}
 {!!p.lines.length&&<button onClick={download}><FileDown/> Exporter CSV</button>}</div>
 <div className="bom"><b>Composant · case</b><b>Besoin</b><b>Libre</b><b>Réservé ici</b><b>Manque</b><b>Prix / u.</b></div>
 {p.lines.map(l=><div key={l.id} className="bom"><span>{l.label}<small>{l.code} {place(l)}</small></span>
 <span>{l.qty}</span><span>{l.free}</span><span>{l.reserved}</span><span className="alert">{p.batch?'—':Math.max(0,l.qty-l.free-l.reserved)}</span><span>{l.price==null?'—':l.price/1e6+' '+l.currency}</span>
 {editable(p)&&<div className="icons"><button aria-label="Modifier la ligne" onClick={()=>modal('line',l)}><Pencil/></button><button aria-label="Retirer la ligne" onClick={()=>modal('drop',l)}><Trash2/></button></div>}</div>)}
 {!p.lines.length&&<p>Ajoutez des composants depuis le stock ou le catalogue. Le stock reste inchangé.</p>}
 {!p.archived&&!!p.lines.length&&<div className="tools">{p.batch?btn('undo','Annuler l’assemblage'):<>{held?btn('release','Libérer les réservations'):btn('reserve','Réserver')}{!p.active&&btn('assemble','Assembler',true)}</>}</div>}</section>
 <section><h2>Mouvements du projet</h2>{p.movements.map(m=><div key={m.id} className="row">{m.name} · {m.reason} · {m.created_at} UTC<b>{m.delta}</b></div>)}{!p.movements.length&&<p>Aucun mouvement de stock pour ce projet.</p>}</section></>}

 {mode&&<dialog className={mode==='stock'?'partDialog':''} ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={e=>{e.preventDefault();if(!busy)modal('')}}>
 <form onSubmit={submit}><h2>{titles[mode]}<button type="button" aria-label="Fermer" disabled={busy} onClick={()=>modal('')}><X/></button></h2>
 {mode==='project'&&<div className="fields">
 <label>Nom *<input name="name" required maxLength={150} defaultValue={p?.name}/></label>
 <label>Catégorie *<input name="kind" required maxLength={150} defaultValue={p?.kind??'Électronique'}/></label>
 <label>Statut<select name="status" defaultValue={p?.status}>{options(statuses)}</select></label>
 <label>Priorité<select name="priority" defaultValue={p?.priority??'Normale'}>{options(['Basse','Normale','Haute'])}</select></label>
 <label>Début<input type="date" name="start" defaultValue={p?.start}/></label><label>Échéance<input type="date" name="due" defaultValue={p?.due}/></label>
 <label className="wide">Description<textarea name="description" maxLength={5000} defaultValue={p?.description??''}/></label>
 <label className="wide">Notes<textarea name="notes" maxLength={10000} defaultValue={p?.notes}/></label>
 <label className="wide">Image locale · 1 Mo maximum<input type="file" name="photo" accept="image/png,image/jpeg,image/webp"/></label>
 {p?.image&&<label><input type="checkbox" name="clear"/> Retirer l’image</label>}</div>}
 {mode==='offer'&&<><div className="fields">{(Object.keys(fields) as (keyof typeof fields)[]).map(k=>{
 const required=['name','lcsc','category','source','date'].includes(k)
 return <label key={k}>{fields[k]}{required?' *':''}{k==='tier'?<select name={k}><option value="">Inconnue</option>{options(['Basic','Extended'])}</select>:<input name={k} required={required} type={k==='date'?'date':'text'} placeholder={k==='prices'?'1:0,12|100:0,08':undefined} defaultValue={k==='currency'?'EUR':''}/>}</label>
 })}</div><p>Une référence LCSC déjà présente sera actualisée.</p></>}
 {mode==='stock'&&<PartFields data={data} offer={o}/>}
 {mode==='attach'&&<label>Projet<select name="project" required>{targets.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
 {mode==='line'&&<><label>Composant<select name="ref" required defaultValue={line?.part_id?'p:'+line.part_id:line?.code?'c:'+line.code:''}>
 <option value="">Choisir un composant</option>
 <optgroup label="Inventaire">{parts.map(r=><option key={r.id} value={'p:'+r.id}>{r.name} · {r.lcsc} · {address(r)}</option>)}</optgroup>
 <optgroup label="Catalogue">{offers.map(r=><option key={r.lcsc} value={'c:'+r.lcsc}>{r.lcsc} · {r.name}</option>)}</optgroup></select></label>
 <div className="fields"><label>Prix unitaire facultatif<input name="price" placeholder="Palier automatique" defaultValue={line?.manual_price&&line.price!=null?line.price/1e6:''}/></label><label>Devise<input name="currency" defaultValue={line?.currency||'EUR'}/></label></div></>}
 {['line','attach'].includes(mode)&&<label>Quantité nécessaire<input name="qty" type="number" min="1" required defaultValue={line?.qty??1}/></label>}
 {['import','offers'].includes(mode)&&<><p>{rows.length} lignes · Aperçu des cinq premières</p>
 {rows.slice(0,5).map((r,i)=><small key={i}>{Object.values(r).filter(Boolean).join(' · ')}</small>)}
 <p>{mode==='offers'?'Confirmez vos droits d’utilisation. Les références identiques seront actualisées.':'Les lignes seront ajoutées sans déduction de stock. Les doublons bloquent l’import.'}</p></>}
 {mode==='archive'&&<p>{p?.archived?'Restaurer':'Archiver'} le projet « {p?.name} » ?</p>}
 {mode==='drop'&&<p>{line?.label} · {line?.qty} unités</p>}
 {['activate','finish','reserve','release','assemble','undo'].includes(mode)&&<>
 <p>{mode==='activate'?'Le projet devient actif et les composants sont réservés.':mode==='finish'?'Les composants utilisés seront déduits et le projet classé dans Projets terminés.':mode==='assemble'?'Les quantités suivantes seront déduites du stock.':mode==='undo'?'Les quantités seront réintégrées avec une contre-écriture.':'Le stock physique restera inchangé.'}</p>
 {p?.lines.map(l=><div key={l.id} className="row">{l.label} · {place(l)}<b>× {l.qty}</b></div>)}</>}
 {error&&<p role="alert">{error}</p>}
 <div className="actions"><button type="button" disabled={busy} onClick={()=>modal('')}>Annuler</button><button className="primary" disabled={busy}>Confirmer</button></div>
 </form></dialog>}
 </>
}
