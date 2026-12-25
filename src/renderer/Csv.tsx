import {useState} from 'react'

type Table={keys:string[],headers:string[],rows:string[][],choices:string[],error?:string}
export async function decodeFile(file:File){
 if(file.size>2e6)throw Error('CSV limité à 2 Mo.')
 const buf=await file.arrayBuffer()
 const [a,b]=new Uint8Array(buf)
 if(a===255&&b===254||a===254&&b===255)return new TextDecoder(a===255?'utf-16le':'utf-16be').decode(buf)
 try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}
 catch{return new TextDecoder('windows-1252').decode(buf)}
}
const labels:Record<string,string>={nom:'Nom',categorie:'Catégorie',quantite:'Quantité',reference:'Référence fabricant',lcsc:'LCSC / JLCPCB',prix:'Prix unitaire',boitier:'Empreinte',reperes:'Repères',tolerance:'Tolérance',epaisseur:'Épaisseur',revision:'Révision',boite:'Boîte',caracteristiques:'Caractéristiques'}
export function Csv({type,save,label}:{type:'inventory'|'bom'|'board',save:(text:string)=>Promise<boolean>,label:string}){
 const [table,set]=useState<Table>(),[error,fail]=useState(''),[busy,lock]=useState(false)
 const close=()=>{set(undefined);fail('')}
 async function submit(){
  if(!table||busy)return
  const {keys,rows}=table
  const used=keys.filter(Boolean)
  if(!used.length||new Set(used).size!==used.length){fail('Sélectionnez des colonnes distinctes.');return}
  const text=[used.join(';'),...rows.map(row=>row.flatMap((s,i)=>keys[i]?['"'+s.replaceAll('"','""')+'"']:[]).join(';'))].join('\n')
  lock(true)
  try{
   if(type!=='board'){
    const result=await window.atelier.preview(type,text)
    if(result.error){fail(result.error);return}
   }
   if(await save(text))close()
   else fail('Import annulé. Vérifiez le type de fichier, les champs et les doublons.')
  }catch{fail('Lecture impossible. Vérifiez les données.')}finally{lock(false)}
 }
 return <><label className="file">{label}<input type="file" accept=".csv" onChange={async e=>{
  const file=e.target.files?.[0];e.target.value=''
  if(!file)return
  close()
  try{
   const result=await window.atelier.preview('columns',await decodeFile(file)) as unknown as Table
   if(result.error)fail(result.error)
   else set(result)
  }catch(e){fail((e as Error).message)}
 }}/></label>
 {!table&&error&&<p role="alert">{error}</p>}
 {table&&<dialog className="partDialog" ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={close}>
 <h2>Aperçu · {table.rows.length} lignes</h2>
 <p>Vérifiez les cinq premières lignes et ajustez la correspondance des colonnes.</p>
 <div className="scroll"><table><thead><tr>{table.headers.map((h,i)=><th key={i}>{h}<select value={table.keys[i]} onChange={e=>set({...table,keys:table.keys.map((k,j)=>i===j?e.target.value:k)})}>
 <option value="">Ignorer</option>{table.choices.map(k=><option key={k} value={k}>{labels[k]||k}</option>)}</select></th>)}</tr></thead>
 <tbody>{table.rows.slice(0,5).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
 {error&&<p role="alert">{error}</p>}
 <div className="actions"><button disabled={busy} onClick={close}>Annuler</button><button disabled={busy} className="primary" onClick={submit}>Valider l’import</button></div>
 </dialog>}</>
}
