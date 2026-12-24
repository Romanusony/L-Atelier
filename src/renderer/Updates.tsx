import {useEffect,useState} from 'react'
import {Download,RefreshCw} from 'lucide-react'
export type Update={phase:string,message:string,current:string,version?:string,notes?:string,progress?:number}
export function Updates({settings}:{settings:boolean}){
 const [state,set]=useState<Update>(),[hidden,hide]=useState(''),[prompt,ask]=useState(false)
 useEffect(()=>{
  window.atelier.update('state').then(set)
  return window.atelier.onUpdate(s=>{
   set(s)
   if(s.phase==='checking')hide('')
  })
 },[])
 if(!state)return null
 const {phase,message,version,current,notes,progress}=state
 const key=phase+version
 if(!settings&&(hidden===key||!['available','ready','downloading'].includes(phase)))return null
 return <section className={settings?'':'toast'} aria-live="polite">
 <h2>Mises à jour {version&&' · '+version}</h2>
 <small>Version installée · {current}</small><p>{message}</p>
 {notes&&<p className="notes">{notes}</p>}
 {phase==='downloading'&&<><progress max="100" value={progress}/>{progress} %</>}
 <div className="tools">
 {phase==='available'&&<button className="primary" onClick={()=>window.atelier.update('download')}><Download/> Télécharger</button>}
 {phase==='ready'&&<button className="primary" onClick={()=>ask(true)}>Installer et redémarrer</button>}
 {settings&&!['downloading','installing','ready'].includes(phase)&&<button disabled={phase==='checking'} onClick={()=>window.atelier.update('check')}><RefreshCw/> Vérifier les mises à jour</button>}
 {!settings&&<button onClick={()=>hide(key)}>Plus tard</button>}</div>
 {prompt&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>ask(false)}>
 <h2>Installer la version {version} ?</h2><p>Enregistrez vos modifications avant de fermer et redémarrer L’Atelier.</p>
 <div className="actions"><button onClick={()=>ask(false)}>Annuler</button><button className="primary" onClick={()=>{ask(false);window.atelier.update('install',true)}}>Confirmer</button></div></dialog>}
 </section>
}
