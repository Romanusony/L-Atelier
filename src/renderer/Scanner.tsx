import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {qr,scan} from '../main/qr.mjs'
import {place} from '../main/components.mjs'
import type {Panel} from './Register'
import type {Data} from './main'

export function Label({code,name}:{code:string,name:string}){
 let path=''
 try{path=qr(code).flatMap((row,y)=>row.map((v,x)=>v?'M'+(x+4)+' '+(y+4)+'h1v1h-1z':'')).join('')}catch{/* Code texte toujours disponible */}
 return <div className="qrLabel">
 {path&&<svg viewBox="0 0 29 29" shapeRendering="crispEdges" aria-label={'QR '+code} role="img"><path d={path}/></svg>}
 <span><b>{code}</b><br/>{name}</span></div>
}
type LabelInfo={code:string,name:string}
export function PrintLabels({items,data,title}:{items:LabelInfo[],data:Data,title:string}){
 const [print,set]=useState(false)
 const [w,h]=(data.preferences.format??'60x30').split('x')
 useEffect(()=>{
  if(!print)return
  const finish=()=>set(false)
  window.addEventListener('afterprint',finish)
  const frame=requestAnimationFrame(()=>window.print())
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('afterprint',finish)}
 },[print])
 return <><button disabled={!items.length} onClick={()=>set(true)}>{title}</button>
 {print&&createPortal(<div className="printLabels">{items.map(i=><div key={i.code} style={{width:w+'mm',height:h+'mm'}}><Label {...i}/></div>)}</div>,document.body)}</>
}
export function Scanner({data,navigate,filter,save}:Panel){
 const [mode,choose]=useState('Fiche'),[message,tell]=useState(''),input=useRef<HTMLInputElement>(null)
 return <details className="noPrint"><summary>Douchette USB · Inventaire physique et étiquettes</summary>
 <form className="tools" onSubmit={async e=>{
 e.preventDefault()
 const form=new FormData(e.currentTarget)
 try{
 const code=scan(String(form.get('scan')))
 if(!code.part){
 if(!data.locations.some(l=>l.id===code.id))throw Error('Emplacement inconnu')
 navigate(1);filter({location:code.id});tell('Case sélectionnée');return
 }
 const p=data.parts.find(r=>r.id===code.id)
 if(!p)throw Error('Référence absente ou dans la corbeille')
 if(mode==='Fiche'){navigate(1,p.id);tell(p.name);return}
 const n=Number(form.get('amount'))
 const count=mode==='Inventaire physique'
 if(count&&n===p.qty){tell(p.name+' · Quantité conforme');return}
 if(confirm(p.name+' · '+mode+' · '+n+' pièce(s) ?')){
 const ok=await save(count?{type:'adjust',id:p.id,previousQty:p.qty,qty:n,confirmed:true}:{type:'move',id:p.id,delta:mode==='Entrée'?n:-n,reason:'Douchette · '+mode})
 tell(ok?p.name+' · Stock mis à jour':'Vérifiez la quantité et les réservations')
 }
 }catch(err){tell((err as Error).message)}
 finally{if(input.current){input.current.value='';input.current.focus()}}
 }}>
 <label>Mode<select value={mode} onChange={e=>choose(e.target.value)}>{['Fiche','Entrée','Sortie','Inventaire physique'].map(s=><option key={s}>{s}</option>)}</select></label>
 {mode!=='Fiche'&&<label>{mode==='Inventaire physique'?'Total compté':'Quantité'}<input name="amount" type="number" defaultValue="1" min={mode==='Inventaire physique'?0:1} required/></label>}
 <label>Code puis Entrée<input name="scan" ref={input} placeholder="ATP1 ou ATE1" required autoComplete="off"/></label><button>Lire</button>
 <label>Étiquette (mm)<select value={data.preferences.format??'60x30'} onChange={e=>save({type:'preference',key:'format',value:e.target.value})}>
 {['40x20','60x30','80x40'].map(f=><option key={f}>{f}</option>)}</select></label>
 </form><p aria-live="polite">{message}</p></details>
}
