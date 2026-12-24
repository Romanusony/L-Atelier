import {useState} from 'react'
import {dashboard,globalSearch} from '../main/overview.mjs'
import {place,type Filters} from '../main/components.mjs'
import type {Data} from './main'
import {Quick} from './Quick'
import {PartList} from './Inventory'

export type Widget={key:string,visible:boolean,size:number}
export type Panel={data:Data,save:(a:object)=>Promise<boolean>,navigate:(page:number,id?:number)=>void,filter:(f:Filters)=>void}
const labels:Record<string,string>={references:'Références',total:'Composants',ongoing:'Projets en cours',low:'Stocks faibles',tasks:'Tâches à terminer',latest:'Derniers ajouts',unplaced:'Non rangés',used:'Cases utilisées',pcb:'Projets PCB',shortcuts:'Accès rapides'}
export function Home({data,save,navigate,filter,full,props}:{full:()=>void,props:React.ComponentProps<typeof PartList>}&Panel){
 const [edit,show]=useState(false)
 const values=dashboard(data)
 const widgets=data.preferences.widgets??Object.keys(labels).map((key,i)=>({key,visible:i<4,size:2}))
 const update=(value:Widget[])=>save({type:'preference',key:'widgets',value})
 function move(i:number,d:number){
  const next=widgets.slice()
  next.splice(i+d,0,...next.splice(i,1))
  update(next)
 }
 return <div className="register"><div className="metrics">
 {widgets.filter(w=>w.visible).map(({key,size})=>{
 const value=values[key as keyof typeof values]
 const n=Array.isArray(value)?value.length:value
 const target=({ongoing:3,tasks:3,pcb:7,used:6} as Record<string,number>)[key]??1
 return <div key={key} className={'metric size'+size}>
 {key==='shortcuts'?<><button onClick={full}>Nouvelle fiche</button><button onClick={()=>navigate(8)}>Calculateurs</button></>:key==='latest'?<>{labels[key]}{values.latest.map(p=><button key={p.id} onClick={()=>navigate(1,p.id)}>{p.name}</button>)}</>:<button onClick={()=>{navigate(target);if(key==='low')filter({low:true});if(key==='unplaced')filter({location:null})}}>
 <strong>{n?.toLocaleString('fr')}</strong>{labels[key]}</button>}</div>
 })}
 <button onClick={()=>show(true)}>Personnaliser</button>
 {edit&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>show(false)}><h2>Accueil<button onClick={()=>show(false)}>Fermer</button></h2>
 {widgets.map((w,i)=><div className="row" key={w.key}><label><input type="checkbox" checked={w.visible} onChange={()=>update(widgets.map(v=>w===v?{...w,visible:!w.visible}:v))}/> {labels[w.key]}</label>
 <div className="icons"><select aria-label={'Taille '+labels[w.key]} value={w.size} onChange={e=>update(widgets.map(v=>v===w?{...w,size:Number(e.target.value)}:v))}><option value="1">Petit</option><option value="2">Moyen</option><option value="3">Grand</option></select>
 <button disabled={!i} onClick={()=>move(i,-1)}>↑</button><button disabled={i===widgets.length-1} onClick={()=>move(i,1)}>↓</button></div></div>)}</dialog>}
 </div>
 <div className="ledger"><h2>Inventaire<button onClick={()=>navigate(1)}>Tout voir →</button></h2>
 <div className="tools">{['','Résistances','Condensateurs','LED'].map(c=><button key={c} aria-pressed={(props.filters.category||'')===c} onClick={()=>filter({category:c,sort:'value'})}>{c||'Tout le stock'}</button>)}</div>
 <PartList {...props} filters={{sort:'value',...props.filters}} view="table" list={props.list.slice(0,8)} current={undefined} select={id=>navigate(1,id)}/></div>
 <Quick data={data} save={save} full={full}/></div>
}
export function SearchAll({data,navigate,filter,close}:Panel&{close:()=>void}){
 const [q,set]=useState('')
 const results=globalSearch(data,q)
 const go=(page:number,id?:number)=>{close();navigate(page,id)}
 return <dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={close}>
 <h2>Recherche globale<button onClick={close}>Fermer</button></h2>
 <input autoFocus type="search" placeholder="4k7, projet, note, document…" value={q} onChange={e=>set(e.target.value)}/>
 {q.trim()&&<>
 {Object.entries(results).map(([k,rows])=>rows.length>0&&<div key={k}><h3>{{components:'Composants',projects:'Projets',locations:'Rangements',documents:'Documents',notes:'Notes'}[k]}</h3>
 {rows.slice(0,30).map((r:Data['projects'][number]|Data['parts'][number]|Data['locations'][number]|{project:string,name:string,id:number},i)=><button className="row" key={i} onClick={()=>{
 if('project' in r)go(3,data.projects.find(p=>p.attachments.some(a=>a.id===r.id))?.id)
 else if(!('name' in r)){go(1);filter({location:r.id})}
 else go('lines' in r?3:1,r.id)
 }}>{'name' in r?r.name:place(r)}{'project' in r&&<small>{r.project}</small>}</button>)}</div>)}
 {!Object.values(results).some(r=>r.length)&&<p>Aucun résultat</p>}</>}
 </dialog>
}
export function StoragePage({data,save,navigate,filter}:Panel){
 const [q,set]=useState(''),[moving,move]=useState(0)
 const map=new Map<number,Data['parts']>()
 for(const p of data.parts)if(p.location){if(!map.has(p.location))map.set(p.location,[]);map.get(p.location)!.push(p)}
 return <><section className="noPrint"><h2>Nouveau rangement</h2><form className="tools" onSubmit={async e=>{
 e.preventDefault()
 const form=e.currentTarget,v=Object.fromEntries(new FormData(form))
 if(await save({...v,type:'storage',cells:Number(v.cells)}))form.reset()
 }}>
 <label>Type<select name="kind">{['Boîte','Tiroir','Casier','Compartiment','Étagère'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Nom<input name="name" required maxLength={150}/></label>
 <label>Cases<input type="number" defaultValue="12" min="1" max="1000" name="cells" required/></label><button className="primary">Créer le rangement</button></form></section>
 <div className="tools noPrint"><label>Rechercher<input value={q} onChange={e=>set(e.target.value)}/></label><label>Déplacer une fiche vers une case<select value={moving} onChange={e=>move(Number(e.target.value))}><option value="0">Choisir un composant…</option>{data.parts.map(p=><option key={p.id} value={p.id}>{p.name} · {place(p)}</option>)}</select></label>
 <button onClick={()=>window.print()}>Imprimer les étiquettes</button><button onClick={()=>{navigate(1);filter({location:null})}}>Non rangés</button></div>
 <div className="cells">{data.locations.filter(l=>place(l).toLowerCase().includes(q.toLowerCase())).map(l=><button key={l.id} onClick={async()=>{
 const p=data.parts.find(r=>r.id===moving)
 if(!p){navigate(1);filter({location:l.id});return}
 if(confirm('Déplacer '+p.name+' vers '+place(l)+' ?')&&await save({type:'edit',id:p.id,previous:p,box:l.box,drawer:l.drawer,slot:l.slot}))move(0)
 }}><code>{place(l)}</code><small>{data.storage.find(s=>s.name===l.box)?.kind}</small>{map.get(l.id)?.map(p=><small key={p.id}>{p.name} × {p.qty}</small>)??<small>Libre</small>}</button>)}</div></>
}
export function download(name:string,content:BlobPart){
 const url=URL.createObjectURL(new Blob([content]))
 const a=document.createElement('a')
 a.download=name;a.href=url;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}
export function SettingsPanel({data,save}:Panel){
 const [error,fail]=useState('')
 return <section><h2>Affichage et inventaire</h2><div className="tools">
 <label>Thème<select value={data.preferences.theme||'light'} onChange={e=>save({type:'preference',key:'theme',value:e.target.value})}><option value="light">Clair</option><option value="dark">Sombre</option></select></label>
 <button onClick={async()=>download('inventaire.csv',await window.atelier.exportInventory())}>Exporter le stock CSV</button>
 <label className="file">Importer un inventaire CSV<input type="file" accept=".csv" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value=''
 if(!file)return
 try{
 if(file.size>2e6)throw Error('Fichier limité à 2 Mo')
 const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
 const result=await window.atelier.preview('inventory',text)
 if(result.error)throw Error(result.error)
 if(confirm('Ajouter '+result.rows.length+' fiches distinctes ?\n'+result.rows.slice(0,4).map(r=>r.name).join('\n')))await save({type:'inventory-import',text,confirmed:true})
 fail('')
 }catch(e){fail((e as Error).message)}
 }}/></label></div><p>Colonnes minimales suggérées · categorie, valeur, quantite. Import limité à 5 000 lignes par fichier. Utilisez la sauvegarde pour les photos, les projets et le journal.</p>{error&&<p role="alert">{error}</p>}</section>
}
