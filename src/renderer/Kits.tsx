import {ask} from './ask'
import {useState} from 'react'
import {download,type Panel} from './Register'
import {csvSheet} from '../main/sheets.mjs'
export type Kit={id:number,name:string,category:string,description:string,margin:number,projects:number[],state:string,revision:number,
 items:{part_id:number,name:string,mpn:string,category:string,qty:number,needed:number,missing:number}[]}
export function Kits({data,save}:Panel){
 const [items,set]=useState<{part_id:number,qty:number}[]>([])
 const choices=data.parts.filter(p=>!items.some(i=>i.part_id===p.id))
 const name=(id:number)=>data.parts.find(p=>p.id===id)?.name
 return <div className="grid"><div>
 {!data.kits.length&&<p>Créez un kit pour préparer un ensemble de pièces réutilisable.</p>}
 {data.kits.map(k=>{
 const ready=k.items.every(i=>!i.missing)
 async function act(action:string){
 const name=action==='Dupliquer'?await ask('Nom de la copie',k.name+' · copie'):k.name
 if(name&&(action==='Dupliquer'||confirm(action+' le kit « '+name+' » avec sa marge ?')))save({type:'kit',action,id:k.id,name,revision:k.revision,confirmed:true})
 }
 return <section key={k.id}><h2>{k.name}<small>{!ready?'Incomplet':k.state}</small></h2>
 <p>{k.category} · Marge {k.margin} % · {k.description}</p>
 <p>{data.projects.filter(p=>k.projects.includes(p.id)).map(p=>p.name).join(' · ')}</p>
 {k.items.map(i=><div className="row" key={i.part_id}>{i.name} × {i.qty} · Avec marge {i.needed}{i.missing>0&&<b>Manque {i.missing}</b>}</div>)}
 <div className="tools">
 {k.state!=='Consommé'&&<button disabled={!ready} className="primary" onClick={()=>act(k.state==='Disponible'?'Préparer':'Consommer')}>{k.state==='Disponible'?'Préparer':'Consommer'}</button>}
 {k.state!=='Disponible'&&<button onClick={()=>act('Restituer')}>Remettre en stock</button>}
 <button onClick={()=>act('Dupliquer')}>Dupliquer</button>
 <button onClick={()=>download('kit-'+k.id+'.csv',csvSheet([['Kit','Catégorie','Composant','MPN','Quantité','Avec marge'],...k.items.map(i=>[k.name,k.category,i.name,i.mpn,i.qty,i.needed])]))}>Exporter CSV</button></div></section>
 })}
 </div><section><h2>Nouveau kit</h2><form onSubmit={async e=>{
 e.preventDefault()
 const form=e.currentTarget,f=new FormData(form)
 if(await save({type:'kit',action:'Créer',name:f.get('name'),description:f.get('description'),category:f.get('category'),margin:Number(f.get('margin')),projects:f.getAll('project').map(Number),items})){form.reset();set([])}
 }}>
 <label>Nom<input name="name" required maxLength={150}/></label>
 <label>Description<textarea name="description" maxLength={3000}/></label>
 <div className="fields"><label>Catégorie<input name="category"/></label><label>Marge (%)<input type="number" name="margin" min="0" max="100" defaultValue="0" required/></label></div>
 <label>Ajouter un composant<select value="" onChange={e=>set([...items,{part_id:Number(e.target.value),qty:1}])}>
 <option value="" disabled>Choisir une fiche</option>{choices.map(p=><option key={p.id} value={p.id}>{p.name} · {p.qty-p.held} libres</option>)}</select></label>
 {items.map(i=><div className="row" key={i.part_id}><label>{name(i.part_id)}<input type="number" min="1" required value={i.qty||''} onChange={e=>set(items.map(r=>r===i?{...r,qty:Number(e.target.value)}:r))}/></label>
 <button type="button" onClick={()=>set(items.filter(r=>r!==i))}>Retirer</button></div>)}
 <details><summary>Projets compatibles</summary>{data.projects.map(p=><label key={p.id} className="row"><input type="checkbox" name="project" value={p.id}/>{p.name}</label>)}</details>
 <button className="primary" disabled={!items.length}>Créer le kit</button></form></section></div>
}
