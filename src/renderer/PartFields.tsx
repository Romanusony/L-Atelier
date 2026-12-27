import {Series,Legend} from './ComponentPreview'
import {pitches} from '../main/connectors.mjs'
import {Measure,primary,withUnit} from './Quick'
import {useState,type FormEvent} from 'react'
import {Camera,X} from 'lucide-react'
import {canonical,formFields,locationsFor,mountings,place,type Bin,type Category} from '../main/components.mjs'
import {illustration,partImage} from '../main/illustrations.mjs'
import {importPhoto} from './photo.mjs'
import type {Data,Part} from './main'
import type {Offer} from './Workshop'

export function partValues(form:FormData){
 const values=Object.fromEntries(form) as Record<string,string>
 const attributes:Record<string,string>={}
 for(const key of Object.keys(values)){
  if(key.startsWith('attr:')){
   if(values[key].trim())attributes[key.slice(5)]=values[key]
   delete values[key]
  }
 }
 withUnit(values,attributes)
 if(primary[values.category])values.value=attributes[primary[values.category][0]]||''
 return {...values,attributes,inherit:!values.threshold,threshold:Number(values.threshold),qty:Number(values.qty||0)}
}

function Photo({initial,fallback,field}:{initial?:string|null,fallback:string,field:string}){
 const [photo,set]=useState(initial||''),[loading,wait]=useState(false),[error,fail]=useState('')
 async function load(file:File){
  wait(true);fail('')
  try{set(await importPhoto(file))}
  catch(e){fail(e instanceof RangeError?e.message:'Impossible de lire cette image.')}
  finally{wait(false)}
 }
 return <div className="photo tools">
 <img src={photo||fallback} alt="Aperçu"/>
 {photo!==(initial||'')&&<input type="hidden" name={field} value={photo}/>}
 <label className="file"><Camera/>{loading?'Lecture…':photo?'Remplacer la photo':'Importer une photo'}
 <input type="file" accept="image/png,image/jpeg,image/webp" required={loading} aria-busy={loading} onChange={e=>{
  const file=e.target.files?.[0]
  e.target.value=''
  if(file&&!loading)load(file)
 }}/></label>
 {photo&&<button type="button" disabled={loading} onClick={()=>{set('');fail('')}}>Retirer la photo</button>}
 {error&&<p role="alert">{error}</p>}
 </div>
}
const empty={box:'',drawer:'',slot:''}
function Storage({data,part}:{data:Data,part?:Part}){
 const [bin,set]=useState<Bin>(part?{box:part.box,drawer:part.drawer,slot:part.slot}:empty)
 const [query,search]=useState(''),[show,expand]=useState(false)
 const matches=locationsFor(data.locations,query)
 function choose(b:Bin){set(b);expand(false);search('')}
 return <div className="storage">
 <div className="tools"><strong>Emplacement facultatif</strong><small>{place(bin)}</small>
 {(bin.box||bin.drawer||bin.slot)&&<button type="button" onClick={()=>choose(empty)}>Retirer l’emplacement</button>}</div>
 {!!data.locations.length&&<>
 <input type="search" aria-label="Rechercher un emplacement" placeholder="Rechercher un emplacement existant…" value={query} onFocus={()=>expand(true)} onChange={e=>{search(e.target.value);expand(true)}}/>
 {show&&<div className="suggestions">
 {matches.map(l=><button type="button" key={l.id} onClick={()=>choose(l)}>{place(l)}</button>)}
 {!matches.length&&<small>Nouvel emplacement à saisir ci-dessous.</small>}
 <button type="button" onClick={()=>expand(false)}>Fermer la liste</button>
 </div>}</>}
 <div className="fields">{(['box','drawer','slot'] as const).map((k,i)=><label key={k}>{['Boîte','Tiroir','Compartiment'][i]}
 <input name={k} value={bin[k]} maxLength={150} onFocus={()=>expand(false)} onChange={e=>set({...bin,[k]:e.target.value})}/></label>)}</div>
 </div>
}

export function PartFields({data,part,offer}:{data:Data,part?:Part,offer?:Offer}){
 const initial=part??offer
 const [category,choose]=useState(canonical(initial?.category||'Autres'))
 const [mounting,mount]=useState(part?.mounting??'')
 const [attrs,update]=useState(part?.attributes??{})
 const [identity,describe]=useState({name:initial?.name,mpn:initial?.mpn,footprint:initial?.footprint})
 const preview={...identity,category,mounting,attributes:attrs}
 const f=formFields(category)
 const categories=data.categories.some(c=>c.name===category)?data.categories:[...data.categories,{name:category,image:'',custom:true}]
 const lost=Object.keys(part?.attributes??{}).filter(k=>!f.extra.includes(k))
 return <>
 <input type="hidden" name="category" value={category}/>
 <div className="picker" aria-label="Catégorie">{categories.map(c=>
 <button key={c.name} type="button" aria-pressed={category===c.name} onClick={()=>choose(c.name)}>
 <img alt="" src={c.image||illustration(c.name,mounting)}/>{c.name}</button>)}</div>
 <datalist id="Bandes">{[3,4,5,6].map(n=><option key={n}>{n}</option>)}</datalist>
 <datalist id="Tolérance">{['0,05','0,1','0,25','0,5','1','2','5','10','20'].map(n=><option key={n}>{n} %</option>)}</datalist>
 <datalist id="Couleur">{['Bleue','Rouge','Verte','Jaune','Orange','Blanche','Violette','RGB'].map(n=><option key={n}>{n}</option>)}</datalist>
 {['Résistances','Connecteurs'].includes(category)&&<div className="partPreview"><img alt="Dessin du composant" src={partImage(preview)}/><Legend part={preview}/></div>}
 <datalist id="Genre"><option>Mâle</option><option>Femelle</option></datalist>
 <div className="fields">
 {category==='Connecteurs'&&<Series value={attrs['Série JST']||''} choose={s=>update({...attrs,'Série JST':s,Pas:s?pitches[s]+' mm':attrs.Pas||''})}/>}
 {primary[category]&&<Measure key={category} category={category} change={v=>update({...attrs,[primary[category][0]]:v})} initial={attrs[primary[category][0]]||initial?.value||''}/>}
 <label>{f.name} (facultatif)<input name="name" onChange={e=>describe({...identity,name:e.target.value})} maxLength={150} defaultValue={part?.auto_name?'':initial?.name} placeholder={part?.auto_name?part.name:'Généré automatiquement'}/></label>
 <label>{f.mpn}<input name="mpn" onChange={e=>describe({...identity,mpn:e.target.value})} maxLength={150} defaultValue={initial?.mpn??''}/></label>
 <label>Type de montage<select value={mounting} name="mounting" onChange={e=>mount(e.target.value)}>{Object.entries(mountings).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
 {part?<label>Stock actuel<input readOnly value={part.qty} title="Utilisez Ajuster le stock pour le modifier"/></label>:
 <label>Quantité initiale<input name="qty" type="number" defaultValue="0" min="0" max="1000000000"/></label>}
 <label>Fabricant<input name="maker" defaultValue={initial?.maker??''} maxLength={150}/></label>
 <label>Boîtier<input name="footprint" onChange={e=>describe({...identity,footprint:e.target.value})} defaultValue={initial?.footprint??''} maxLength={150}/></label>
 {category==='Stripboard'&&<small className="wide">Plaque de prototypage à souder · Dimensions facultatives en millimètres.</small>}
 {f.extra.filter(k=>k!=='Série JST'&&k!==primary[category]?.[0]).map(k=><label key={k}>{k}<input list={k} name={'attr:'+k} value={attrs[k]??''} onChange={e=>update({...attrs,[k]:e.target.value})} maxLength={150}
 inputMode={k.endsWith('(mm)')?'decimal':undefined} placeholder={k==='Type de pistes'?'Bandes de cuivre, pastilles isolées…':undefined}/></label>)}
 </div>
 {!!lost.length&&<p className="alert">Ce changement supprimera les caractéristiques suivantes à la confirmation – {lost.join(', ')}.</p>}
 <Storage data={data} part={part}/>
 <Photo field="photo" initial={part?.photo} fallback={partImage(preview,categories)}/>
 <label>Notes<textarea name="notes" maxLength={2000} defaultValue={part?.notes}/></label>
 <details open={!!part}><summary>Référence LCSC, seuil, valeur et caractéristiques · Prix</summary>
 <div className="fields">
 <label>Référence LCSC<input name="lcsc" maxLength={150} defaultValue={initial?.lcsc??''}/></label>
 <label>Seuil d’alerte<input name="threshold" type="number" min="0" max="1000000000" placeholder={'Défaut · '+(data.preferences.threshold??0)} defaultValue={!part||part.inherit_threshold?'':part.threshold}/></label>
 {!primary[category]&&<label>Valeur<input name="value" defaultValue={initial?.value??''} maxLength={150}/></label>}
 <label>Caractéristiques<input name="specs" maxLength={1000} defaultValue={initial?.specs??''}/></label>
 <label>Prix unitaire<input name="price" defaultValue={part?.unit_micros==null?'':part.unit_micros/1e6}/></label>
 <label>Devise<input name="currency" defaultValue={part?.currency||'EUR'} required maxLength={3}/></label>
 </div></details>
 </>
}

export function CategoryManager({data,close,save,busy,error}:{data:Data,close:()=>void,save:(a:object)=>void,busy:boolean,error:string}){
 const [current,select]=useState<Category>(),[remove,confirm]=useState(false)
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const values=Object.fromEntries(new FormData(e.currentTarget))
  save({...values,previous:current?.name,type:remove?'category-remove':current?'category-edit':'category-add'})
 }
 return <form key={current?.name} onSubmit={submit}>
 <h2>Catégories personnalisées<button type="button" aria-label="Fermer" onClick={close} disabled={busy}><X/></button></h2>
 <div className="tools"><button type="button" aria-pressed={!current} onClick={()=>{select(undefined);confirm(false)}}>Nouvelle catégorie</button>
 {data.categories.filter(c=>c.custom).map(c=><button type="button" key={c.name} aria-pressed={current===c} onClick={()=>{select(c);confirm(false)}}>{c.name}</button>)}</div>
 {remove?<p>Supprimer « {current?.name} » ? Les composants seront transférés dans « Autres », y compris dans la corbeille.</p>:<>
 <label>Nom de la catégorie<input required maxLength={150} name="name" defaultValue={current?.name}/></label>
 <Photo field="image" initial={current?.image} fallback={illustration('Autres')}/></>}
 {error&&<p role="alert">{error}</p>}
 {current&&<button type="button" disabled={busy} className="remove" onClick={()=>confirm(!remove)}>{remove?'Annuler':'Supprimer la catégorie'}</button>}
 <button className="primary" disabled={busy}>{remove?'Confirmer la suppression':'Enregistrer la catégorie'}</button>
 </form>
}
