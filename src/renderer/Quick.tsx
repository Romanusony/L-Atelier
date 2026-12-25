import {pitches} from '../main/connectors.mjs'
import {Series,Legend} from './ComponentPreview'
import {partImage} from '../main/illustrations.mjs'
import {useState,type FormEvent} from 'react'
import {canonical,identify,equivalents,place,type Draft} from '../main/components.mjs'
import {parseSI,type Unit} from '../main/units.mjs'
import type {Data} from './main'

export const primary:Record<string,[string,Unit,string[]]>={
 Résistances:['Valeur (Ω)','Ω',['Ω','kΩ','MΩ','mΩ']],
 Potentiomètres:['Valeur (Ω)','Ω',['Ω','kΩ','MΩ']],
 Condensateurs:['Capacité','F',['pF','nF','µF','mF','F']],
 Inductances:['Inductance','H',['nH','µH','mH','H']]
}
export function Measure({category,initial='',change}:{category:string,initial?:string,change?:(value:string)=>void}){
 const [raw,set]=useState(initial),[suffix,unit]=useState('')
 const [key,dim,options]=primary[category]
 let preview='',error=''
 const input=raw.trim()?raw.trim()+suffix:''
 try{if(input)preview=parseSI(input,dim).preview}
 catch(e){error=(e as Error).message}
 return <div className="measure wide">
 <div className="measureLine"><label>{key}<input autoComplete="off" name={'attr:'+key} value={raw} maxLength={140} placeholder={dim==='Ω'?'4k7':dim==='F'?'100n':'10µH'} onChange={e=>{set(e.target.value);change?.(e.target.value+suffix)}}/></label>
 <label>Unité<select name="unitChoice" value={suffix} onChange={e=>{unit(e.target.value);change?.(raw+e.target.value)}}><option value="">Auto</option>{options.map(s=><option key={s}>{s}</option>)}</select></label></div>
 {error?<small role="alert">{error}</small>:preview&&<div className="recognized" aria-live="polite">✓ Valeur reconnue<strong>{preview}</strong></div>}
 </div>
}
export function withUnit(values:Record<string,string>,attributes:Record<string,string>){
 const key=primary[values.category]?.[0]
 if(key&&attributes[key]&&values.unitChoice)attributes[key]=attributes[key].trim()+values.unitChoice
 delete values.unitChoice
}
export function addAction(data:Data,draft:Draft&{qty:number}){
 const matches=equivalents(data.parts,draft)
 if(draft.qty>0)for(const p of matches){
  if(confirm(p.name+' · '+place(p)+' · '+p.qty+' en stock. Ajouter '+draft.qty+' à cette fiche ? Annuler pour garder une fiche distincte.'))
   return {type:'move',id:p.id,delta:draft.qty,reason:'Complément de stock'}
 }
 return {...draft,type:'add'}
}
export function Quick({data,save,full}:{data:Data,save:(a:object)=>Promise<boolean>,full:()=>void}){
 const [category,choose]=useState('Résistances'),[key,reset]=useState(0),[error,fail]=useState('')
 const [preview,draw]=useState<Draft&{category:string}>()
 const led=category==='LED'
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const v=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
  const attributes=Object.fromEntries(Object.entries(v).filter(([k,s])=>k.startsWith('attr:')&&s.trim()).map(([k,s])=>[k.slice(5),s.trim()]))
  if(attributes['Série JST'])attributes.Pas=pitches[attributes['Série JST']]+' mm'
  withUnit({...v,category},attributes)
  const loc=data.locations.find(l=>l.id===Number(v.bin))
  const draft={category:canonical(category),mounting:v.mounting,qty:Number(v.qty),attributes,box:loc?.box??'',drawer:loc?.drawer??'',slot:loc?.slot??'',mpn:v.mpn||'',name:v.name||'',footprint:v.footprint}
  try{
   const name=identify(draft).name
   const action=addAction(data,draft)
   if(await save(action)){reset(key+1);draw(undefined);fail('✓ '+name+' · Stock enregistré')}
  }catch(e){fail((e as Error).message)}
 }
 return <section className="quick"><h2>Ajout rapide</h2><form key={key+category} onSubmit={submit} onChange={e=>{
 if(e.target instanceof HTMLSelectElement&&!e.target.name)return
 const v=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
 const attributes=Object.fromEntries(Object.entries(v).filter(([k])=>k.startsWith('attr:')).map(([k,t])=>[k.slice(5),t]))
 withUnit({...v,category},attributes)
 draw({category,mounting:v.mounting,mpn:v.mpn,name:v.name,footprint:v.footprint,attributes})
 }}>
 {preview&&<div className="partPreview"><img src={partImage(preview)} alt="Aperçu"/><Legend part={preview}/></div>}<label>Type de composant<select value={category} onChange={e=>{choose(e.target.value);draw(undefined);fail('')}}>{data.categories.map(c=><option key={c.name}>{c.name}</option>)}</select></label>
 {primary[category]?<Measure key={category} category={category}/>:led?<div className="fields"><label>Couleur<input name="attr:Couleur" placeholder="Rouge"/></label><label>Diamètre (mm)<input type="number" step="any" min="0.01" name="attr:Diamètre (mm)"/></label></div>:<label>Référence ou modèle<input name="mpn"/></label>}
 {category==='Connecteurs'&&<><Series/><div className="fields">
 <label>Contacts<input type="number" min="1" max="40" name="attr:Nombre de contacts"/></label>
 <label>Genre<select name="attr:Genre"><option value="">Auto</option><option>Mâle</option><option>Femelle</option></select></label></div></>}
 <div className="fields"><label>Quantité<input type="number" name="qty" defaultValue="1" min="0" required/></label>
 {category==='Condensateurs'?<label>Tension max.<input name="attr:Tension maximale" placeholder="16 V"/></label>:primary[category]?<label>Tolérance<input name="attr:Tolérance" placeholder="Inconnue"/></label>:null}</div>
 <label>Format<select name="mounting"><option value="">Non renseigné</option><option value="tht">Traversant</option><option value="smd">CMS</option></select></label>
 <label>Rangement facultatif<select name="bin"><option value="">Non rangé</option>{data.locations.map(l=><option key={l.id} value={l.id}>{place(l)}</option>)}</select></label>
 <details><summary>Nom et boîtier</summary><label>Nom personnalisé<input name="name"/></label><label>Boîtier<input name="footprint"/></label></details>
 {error&&<small aria-live="polite">{error}</small>}
 <button className="primary">Ajouter au stock</button><button type="button" onClick={full}>Ouvrir la fiche complète</button>
 </form></section>
}
