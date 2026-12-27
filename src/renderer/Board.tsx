import {Circuit} from './Circuit'
import {Csv} from './Csv'
import {useState} from 'react'
import type {Panel} from './Register'
export function Board({data,save,navigate,initial}:Panel&{initial:number}){
 const [id,select]=useState(initial),[msg,tell]=useState('')
 const p=data.projects.find(p=>p.id===id)??data.projects[0]
 if(!p)return <section>Créez un projet pour associer ses fichiers de fabrication.<button onClick={()=>navigate(3)}>Projets</button></section>
 const files={gerber:['Gerber et perçages','.zip,.gbr,.gtl,.gbl,.gts,.gbs,.gto,.gbo,.gko,.drl,.ger,.gml,.gm1,.gtp,.gbp,.g1,.g2,.xln,.pho,.art'],bom:['Joindre une BOM originale','.csv'],placement:['Placement des composants','.pos,.csv,.txt']}
 const base={id:p.id,revision:p.revision}
 return <div key={p.id} className="grid"><section><h2>PCB · JLCPCB</h2>
 <label>Projet électronique<select value={p.id} onChange={e=>{select(Number(e.target.value));tell('')}}>{data.projects.map(r=><option key={r.id} value={r.id}>{r.name}{r.pcb?' · PCB':''}</option>)}</select></label>
 <form key={p.pcb?.fabrication} onSubmit={async e=>{e.preventDefault();if(await save({...base,type:'pcb',...Object.fromEntries(new FormData(e.currentTarget))}))tell('Fiche PCB enregistrée.')}}>
 <label>Référence LCSC ou JLCPCB<input name="reference" defaultValue={p.pcb?.reference} maxLength={150}/></label>
 <label>Fabrication<textarea rows={6} name="fabrication" defaultValue={p.pcb?.fabrication} placeholder="Dimensions, couches, finition, révision…" maxLength={4000}/></label>
 <button className="primary" disabled={!!p.archived}>Enregistrer la fiche PCB</button></form>
 <button onClick={()=>navigate(3,p.id)}>Nomenclature du projet · {p.lines.length} lignes</button></section>
 <section><h2>Dossier de fabrication</h2><p>Fichiers locaux uniquement · 10 Mo par fichier. Aucun envoi au fabricant. Les originaux restent dans le projet. Le dossier contient les Gerber, la nomenclature générale et les fichiers JLCPCB des seules lignes sélectionnées avec repères.</p>
 {!p.archived&&<Csv type="board" label="Importer les données CSV · fabrication ou BOM" save={async text=>{
 const ok=await save({...base,type:'board-csv',text,confirmed:true})
 if(ok)tell('Données importées dans la fiche PCB ou la nomenclature.')
 return ok
 }}/>}
 {!p.archived&&Object.entries(files).map(([role,[label,accept]])=><label key={role} className="file">＋ {label}<input type="file" multiple accept={accept} onChange={async e=>{
 const list=Array.from(e.target.files??[]);e.target.value=''
 let revision=p.revision
 for(const file of list){
 if(!file.size||file.size>10*1024*1024){tell('Fichier vide ou trop volumineux.');return}
 try{
 const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file)})
 if(!await save({...base,revision:revision++,type:'attachment-add',confirmed:true,role,name:file.name,data}))return
 tell('Fichier enregistré.')
 }catch{tell('Lecture impossible.');return}
 }
 }}/></label>)}
 {p.attachments.filter(f=>f.kind!=='project'&&f.kind!=='invoice').map(f=><div className="row" key={f.id}>{f.name}<small>{files[f.kind as keyof typeof files]?.[0]}</small></div>)}
 <button className="primary" disabled={!p.pcb||!p.attachments.some(f=>f.kind==='gerber')} onClick={async()=>{
 try{const dir=await window.atelier.fabrication(p.id);if(dir)tell(typeof dir==='string'?'Dossier créé · '+dir:dir.error)}catch{tell('Impossible de préparer les fichiers. Vérifiez le dossier de destination.')}
 }}>Préparer un dossier local</button>{msg&&<p>{msg}</p>}</section><Circuit p={p} data={data}/></div>
}
