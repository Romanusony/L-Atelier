import {Closing,type ClosingReport} from './Closing'
import {Measurements} from './Measurements'
import {Guide,type GuideData} from './Guide'
import {Lots,type Lot} from './Lots'
import {Production} from './Production'
import {Legend} from './ComponentPreview'
import {Actions,BoardCount,Expenses,ProjectTotal,type Finance,type Task} from './Planning'
import {Price} from './Price'
import {Csv,decodeFile} from './Csv'
import {partImage} from '../main/illustrations.mjs'
import {budget,money} from '../main/budget.mjs'
import {PartFields,partValues} from './PartFields'
import {place as address} from '../main/components.mjs'
import {useRef,useEffect,useState,type FormEvent} from 'react'
import {CircuitBoard,Archive,ArrowLeft,Plus,Search,FileUp,FileDown,Trash2,Pencil,X,ExternalLink} from 'lucide-react'
import type {Data} from './main'
import {searchOffers} from './search.mjs'

const fields={lcsc:'Référence LCSC',name:'Description',category:'Catégorie',maker:'Fabricant',mpn:'Référence fabricant',footprint:'Boîtier',value:'Valeur',specs:'Caractéristiques',tier:'Gamme',prices:'Paliers · quantité:prix|quantité:prix',currency:'Devise',stock:'Stock fournisseur',datasheet:'Lien vers la fiche technique',url:'Lien fournisseur',source:'Source',date:'Date des prix et du stock'}
export type Offer=Record<keyof typeof fields,string>&{synced:string}
type Line={per_card:number|null,mpn:string,stock:number,consumed:number,missing:number,compatible:number,assembly:string,designators:string,footprint:string,component_value:string,manual_price:number,id:number,part_id:number|null,label:string,code:string,qty:number,reserved:number,free:number,price:number|null,currency:string,box:string,drawer:string,slot:string}
export type Project=Finance&GuideData&{built:number,reports:ClosingReport[],lots:Lot[],created:string|null,progress:number,tasks:Task[],pcb?:{reference:string,fabrication:string},id:number,revision:number,name:string,kind:string,status:string,priority:string,start:string,due:string,notes:string,image:string,description:string,archived:number,active:number,completed_at:string,batch:string|null,attachments:{id:number,name:string,mime:string,size:number,sha256:string,kind:string}[],lines:Line[],movements:Data['history']}
const statuses=['Prévu','En cours','En pause','Terminé']
const titles:Record<string,string>={project:'Fiche projet',line:'Composant de la BOM',archive:'Archivage et restauration',activate:'Activer ce projet ?',finish:'Terminer ce projet ?',drop:'Retirer cette ligne ?',assemble:'Confirmer la sortie de stock ?',undo:'Annuler cet assemblage ?',offer:'Nouvelle offre locale',offers:'Importer le catalogue ?',stock:'Ajouter au stock personnel',attach:'Ajouter à une BOM'}
const options=(list:string[])=>list.map(s=><option key={s}>{s}</option>)
const place=(l:Line)=>l.part_id?address(l):'À associer'
function ProjectCard({project:p,open}:{project:Project,open:()=>void}){
 const status=p.batch?'Assemblé':p.status
 return <button className="projectCard" onClick={open}>
 <span className="projectHeader">
 {p.image?<img src={p.image} alt=""/>:<CircuitBoard aria-hidden="true"/>}
 <span><b>{p.name}</b><small>{p.kind} · {p.costs.boards} carte{p.costs.boards>1?'s':''} · {p.lines.length} ligne{p.lines.length===1?'':'s'}</small></span>
 <span className="projectStatus" data-status={status}>{status}</span>
 </span>
 <span className="projectMeta">Priorité {p.priority.toLowerCase()}{p.due&&' · Échéance '+p.due.split('-').reverse().join('/')}
 {p.tasks.length>0&&<span><progress max="100" value={p.progress}/> {p.progress} %</span>}</span>
 <ProjectTotal report={budget(p)} compact/>
 </button>
}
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
 const [rows,preview]=useState<Offer[]>([]),[limit,more]=useState(60)
 useEffect(()=>{const t=setTimeout(()=>tell(''),3500);return ()=>clearTimeout(t)},[notice])
 const {projects,offers,parts}=data
 const found=searchOffers(offers,query).filter(o=>!kind||o.category===kind)
 const o=found.find(r=>r.lcsc===code)??found[0]
 const p=projects.find(r=>r.id===selected)
 const [draft,setDraft]=useState<{line:Line,price:number}>()
 const priced=p?.lines.map(l=>draft?.line===l?{...l,price:draft.price}:l)
 const report=p&&priced?budget({...p,lines:priced}):undefined
 const [checked,mark]=useState<number[]>([]),[ref,pick]=useState('')
 const selectedPart=parts.find(r=>'p:'+r.id===ref)
 const queue=useRef(Promise.resolve())
 function save(action:object){
  if(!p)return Promise.resolve(false)
  const project=p.id
  const result=queue.current.then(async()=>{
   // Les validations de stock doivent viser exactement la révision affichée.
   const exact='type' in action&&['lot','lot-cancel','guide','close-project','reopen'].includes(String(action.type))
   const current=exact?p:(await window.atelier.read()).projects.find(r=>r.id===project)
   const result=await window.atelier.save({...action,id:project,revision:current?.revision})
   if(result.error){fail(result.error);return false}
   fail('');refresh(await window.atelier.read());return true
  }).catch(()=>{fail('Enregistrement impossible.');return false})
  queue.current=result.then(()=>{})
  return result
 }
 const editable=(r:Project)=>!r.archived&&!r.batch&&!r.built&&!r.guide
 const targets=projects.filter(editable)
 const list=projects.filter(r=>Boolean(r.archived)===archived&&(!kind||kind===r.kind)&&(!status||status===r.status)&&[r.name,r.kind,r.description,r.notes].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 function modal(name:string,item?:Line){fail('');pick(item?.part_id?'p:'+item.part_id:'');edit(item);open(name)}
 async function load(file?:File){
  fail('')
  try{
   if(!file){
    const imported=await window.atelier.catalogFile()
    if(imported){preview(imported);modal('offers')}
    return
   }
   if(file.size>2e6){fail('Le CSV dépasse 2 Mo.');return}
   const value=await decodeFile(file)
   const result=await window.atelier.preview('catalog',value)
   if(result.error){fail(result.error);return}
   preview(result.rows);modal('offers')
  }catch{fail('Fichier invalide ou trop volumineux. Vérifiez le format et l’encodage.')}
 }
 async function download(jlc=false){
  const url=URL.createObjectURL(new Blob([await window.atelier.exportBom(selected,jlc)],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download=(jlc?'BOM-JLCPCB-':'BOM-')+selected+'.csv';a.click()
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
   let action:unknown=mode==='finish'?{...base,...f}:base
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
    action={...base,...f,part:type==='p'?id:null,code:type==='c'?id:type==='keep'?line?.code:'',mpn:type==='keep'?line?.mpn:undefined,label:line?.label}
   }
   if(mode==='offer'||mode==='offers')action={...base,type:'offers',rows:mode==='offer'?[f]:rows}
   const result=await window.atelier.save(action)
   if(result.error){fail(result.error);return}
   refresh(await window.atelier.read())
   open('');tell('Enregistrement effectué')
   if(mode==='project'){select(result.id);archive(false)}
   if(mode==='archive'){mark([]);select(0)}
   if(mode==='drop')mark(checked.filter(id=>id!==line?.id))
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
 <div className="projectGrid">{list.map(r=><ProjectCard key={r.id} project={r} open={()=>select(r.id)}/>)}
 {!list.length&&<p>{projects.length?'Aucun projet pour ces filtres.':'Créez un projet pour préparer votre première nomenclature.'}</p>}</div></>
 :<><div className="tools"><button onClick={()=>{mark([]);select(0)}}><ArrowLeft/> Tous les projets</button>
 {!p.archived&&btn('project','Modifier')}{!p.archived&&!p.active&&!p.batch&&!p.built&&!p.guide&&btn('activate','Activer le projet',true)}{!!p.active&&!p.built&&!p.guide&&btn('finish','Terminer le projet',true)}{!p.active&&btn('archive',p.archived?'Restaurer':'Archiver')}</div>
 <section className="summary">{p.image&&<img src={p.image} alt={p.name}/>}<div><h2>{p.name} · {p.costs.boards} carte(s)</h2>
 <strong>{p.kind} · {p.status} · Priorité {p.priority.toLowerCase()} {p.active&&' · Actif'} {p.batch&&' · Assemblé'}</strong>
 <small>Début {p.start||'—'} · Échéance {p.due||'—'}</small><p className="notes">{p.description}</p><p className="notes">{p.notes}</p></div>{report&&<ProjectTotal report={report}/>}</section>
 {!p.archived&&!p.batch&&<Production key={'production-'+p.id} data={data} p={p} save={save}/>}
 {!!p.archived&&!!p.guideLog.length&&<Guide data={data} p={p} save={save} now={0}/>}
 {!!p.archived&&!!p.lots.length&&<section><Lots data={data} p={p} save={save} now={0}/></section>}
 <section><h2>Actions · {p.progress} %<button onClick={()=>navigate(7,p.id)}>PCB et fabrication</button></h2>
 <small>Création · {p.created||'Date inconnue'}</small><progress max="100" value={p.progress}/>
 <Actions key={p.id} p={p} save={save}/></section>
 <section><Measurements data={data} p={p} save={save}/></section>
 <section><h2>Fichiers du projet</h2>{!p.archived&&<label className="file"><FileUp/> Ajouter un fichier KiCad, STL, BOM ou document<input type="file" accept=".kicad_pro,.kicad_pcb,.kicad_sch,.stl,.step,.csv,.pdf,.png,.jpg,.jpeg" onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;if(file.size>10*1024*1024){fail('Fichier limité à 10 Mo.');return}const result=await window.atelier.save({type:'attachment-add',id:p.id,revision:p.revision,confirmed:true,name:file.name,mime:file.type,data:await fileData(file)});if(result.error)fail(result.error);else refresh(await window.atelier.read())}}/></label>}
 {!p.attachments?.length&&<p>Aucun fichier associé.</p>}{p.attachments?.filter(a=>a.kind!=='invoice').map(a=><div className="row" key={a.id}><span>{a.name}<small>{a.mime} · {(a.size/1024).toFixed(1)} Ko · {a.sha256.slice(0,12)}</small></span><button onClick={async()=>{try{if(await window.atelier.attachment(a.id))tell('Copie enregistrée.')}catch{fail('Fichier indisponible ou déjà présent dans ce dossier.')}}}>Enregistrer une copie</button></div>)}</section>
 <section><h2>Nomenclature (BOM)<span>Mes composants · {estimate((priced??p.lines).filter(l=>l.assembly==='manuel'))}</span></h2>
 <BoardCount key={p.id} p={p} save={save}/>
 <p>Indiquez les quantités pour une carte. Le total inclut les pièces à monter, même si elles manquent en stock.</p>
 <div className="tools">{editable(p)&&<>{btn('line','Ajouter une ligne',true)}<Csv type="bom" label="Importer CSV" save={text=>save({type:'import',text,confirmed:true})}/></>}
 {!!p.lines.length&&<button onClick={()=>download()}><FileDown/> Exporter CSV {p.lines.some(l=>l.per_card==null)?'':'par carte'}</button>}{p.lines.some(l=>l.assembly==='jlc')&&<button onClick={()=>download(true)}>Exporter BOM JLCPCB</button>}</div>
 {editable(p)&&!!p.lines.length&&<div className="tools">
 <button onClick={()=>mark(p.lines.filter(l=>l.compatible).map(l=>l.id))}>Sélectionner tous les compatibles</button>
 <button onClick={()=>mark([])}>Tout désélectionner</button>
 {([['manuel','Montage manuel'],['jlc','Confier à JLCPCB'],['absent','Non monté']]).map(([mode,label])=><button key={mode} disabled={!checked.length} onClick={async()=>{if(await save({type:'assembly',lines:checked,mode}))mark([])}}>{label} ({checked.length})</button>)}</div>}
 {p.lines.map(l=>{
 const part=parts.find(r=>r.id===l.part_id)
 const change=(a:object)=>save({type:'assembly',lines:[l.id],...a})
 return <div key={l.id} className="bomLine">
 <div>{editable(p)&&<input type="checkbox" aria-label={'Sélectionner '+l.label} checked={checked.includes(l.id)} onChange={e=>mark(e.target.checked?[...checked,l.id]:checked.filter(id=>id!==l.id))}/>}
 {part&&<img className="mini" src={partImage(part,data.categories)}/>}<strong>{l.label}</strong>{part&&<Legend part={part}/>}
 <small>{[l.designators,l.code,part?.attributes.Couleur,part?.attributes.Tolérance,part?.attributes['Valeur (Ω)']||part?.value||l.component_value,part?.footprint||l.footprint,place(l)].filter(Boolean).join(' · ')}</small></div>
 <div><strong>{l.per_card==null?'Lot historique':l.per_card+' × '+p.costs.boards+' carte(s)'} = {l.qty}</strong><small>Stock {l.stock??'—'} · Disponible {l.free}</small>
 <small>Réservé ici {l.reserved} · Consommé {l.consumed}</small>
 {!p.batch&&l.missing>0&&<b className="alert">Manque {l.missing}</b>}</div>
 <div><select className={l.assembly==='jlc'?'selectedMode':''} disabled={!editable(p)} value={l.assembly} onChange={e=>change({mode:e.target.value})}>
 <option value="manuel">Assemblé manuellement</option><option disabled={!l.compatible} value="jlc">Assemblé par JLCPCB</option><option value="absent">Non monté</option></select>
 <label><input disabled={!editable(p)} type="checkbox" checked={!!l.compatible} onChange={e=>change({compatible:e.target.checked,mode:e.target.checked?l.assembly:'manuel'})}/> Compatibilité confirmée</label></div>
 <div><small>Prix unitaire · {l.currency}</small><Price key={String(l.price)+l.manual_price} value={l.price} qty={l.assembly==='absent'?0:l.qty} currency={l.currency} disabled={!editable(p)} preview={price=>setDraft(price==null?undefined:{line:l,price})} save={price=>save({type:'price',line:l.id,price})}/>
 {!!l.manual_price&&!!part&&editable(p)&&<button onClick={()=>save({type:'price',line:l.id,price:''})}>Prix inventaire</button>}</div>
 {editable(p)&&<div className="icons"><button aria-label="Modifier la ligne" onClick={()=>modal('line',l)}><Pencil/></button><button aria-label="Retirer la ligne" onClick={()=>modal('drop',l)}><Trash2/></button></div>}</div>})}
 {!p.lines.length&&<p>Ajoutez des composants depuis le stock ou le catalogue. Le stock reste inchangé.</p>}
 {!p.archived&&!p.built&&!p.guide&&!!p.lines.length&&<div className="tools">{p.batch?btn('undo','Annuler l’assemblage'):<>{!p.active&&p.lines.some(l=>l.assembly==='manuel')&&btn('assemble','Assembler',true)}</>}</div>}</section>
 {report&&<Expenses key={'expenses-'+p.id} p={p} save={save} report={report}/>}
 <Closing key={'closing-'+p.id} data={data} p={p} save={save}/>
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
 {mode==='line'&&<><label>Composant{selectedPart&&<img className="mini" src={partImage(selectedPart,data.categories)}/>}<select onChange={e=>pick(e.target.value)} name="ref" required defaultValue={line?.part_id?'p:'+line.part_id:line?'keep:':''}>
 <option value="">Choisir un composant</option>{line&&!line.part_id&&<option value="keep:">{line.label} · {line.code}</option>}
 <optgroup label="Inventaire">{parts.map(r=><option key={r.id} value={'p:'+r.id}>{r.name} · {r.attributes.Couleur} {r.attributes.Tolérance} {r.lcsc} · {address(r)}</option>)}</optgroup>
 <optgroup label="Catalogue">{offers.map(r=><option key={r.lcsc} value={'c:'+r.lcsc}>{r.lcsc} · {r.name}</option>)}</optgroup></select></label>
 <label>Repères PCB<input name="designators" defaultValue={line?.designators||''} placeholder="R1, R2…"/></label><div className="fields"><label>Prix unitaire du projet<input name="price" placeholder="Inventaire ou catalogue" defaultValue={line?.manual_price&&line.price!=null?line.price/1e6:''}/></label><label>Devise<input name="currency" defaultValue={line?.currency||'EUR'}/></label></div></>}
 {['line','attach'].includes(mode)&&<label>Quantité par carte{line?.per_card===null&&<small>Ancien total du lot · {line.qty}. Indiquez la quantité pour une seule carte.</small>}<input name="qty" type="number" min="1" required defaultValue={line?.per_card===null?'':line?.per_card??1}/></label>}
 {mode==='offers'&&<><p>{rows.length} lignes · Aperçu des cinq premières</p>
 {rows.slice(0,5).map((r,i)=><small key={i}>{Object.values(r).filter(Boolean).join(' · ')}</small>)}
 <p>Confirmez vos droits d’utilisation. Les références identiques seront actualisées.</p></>}
 {mode==='archive'&&<p>{p?.archived?'Restaurer':'Archiver'} le projet « {p?.name} » ?</p>}
 {mode==='drop'&&<p>{line?.label} · {line?.qty} unités</p>}
 {mode==='finish'&&<><label>Coût réel total facultatif<input name="cost" inputMode="decimal"/></label>
 <label>Devise<input name="currency" defaultValue={p?.costs.currency} pattern="[A-Z]{3}" required/></label>
 <label>Bilan<textarea name="notes" maxLength={4000}/></label>
 <p>Pour conserver les pièces inutilisées sans débit, utilisez la section Fin de projet.</p></>}
 {['activate','finish','assemble','undo'].includes(mode)&&<>
 <p>{mode==='activate'?'Le projet devient actif et les composants sont réservés.':mode==='finish'?'Les composants utilisés seront déduits et le projet classé dans Projets terminés.':mode==='assemble'?'Les quantités suivantes seront déduites du stock.':mode==='undo'?'Les quantités seront réintégrées avec une contre-écriture.':'Le stock physique restera inchangé.'}</p>
 {p?.lines.filter(l=>l.assembly==='manuel').map(l=><div key={l.id} className="row">{l.label} · {place(l)}<b>× {l.qty}</b></div>)}</>}
 {error&&<p role="alert">{error}</p>}
 <div className="actions"><button type="button" disabled={busy} onClick={()=>modal('')}>Annuler</button><button className="primary" disabled={busy}>Confirmer</button></div>
 </form></dialog>}
 </>
}
