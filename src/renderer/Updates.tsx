import {useEffect,useState} from 'react'
import {Download,RefreshCw} from 'lucide-react'
export type Update={access:'off'|'external'|'saved'|'empty'|'broken',phase:string,message:string,current:string,version?:string,notes?:string,progress?:number}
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
 const {access,phase,message,version,current,notes,progress}=state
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
 {settings&&['saved','external'].includes(access)&&!['downloading','installing','ready'].includes(phase)&&<button disabled={phase==='checking'} onClick={()=>window.atelier.update('check')}><RefreshCw/> Vérifier les mises à jour</button>}
 {!settings&&<button onClick={()=>hide(key)}>Plus tard</button>}</div>
 {settings&&access==='external'&&<small>Accès fourni au lancement, géré par votre lanceur.</small>}
 {settings&&access!=='external'&&access!=='off'&&<PrivateAccess mode={access} disabled={['checking','downloading','installing'].includes(phase)}/>}
 {prompt&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>ask(false)}>
 <h2>Installer la version {version} ?</h2><p>Enregistrez vos modifications avant de fermer et redémarrer L’Atelier.</p>
 <div className="actions"><button onClick={()=>ask(false)}>Annuler</button><button className="primary" onClick={()=>{ask(false);window.atelier.update('install',true)}}>Confirmer</button></div></dialog>}
 </section>
}

function PrivateAccess({mode,disabled}:{mode:Update['access'],disabled:boolean}){
 const [action,open]=useState<'save'|'forget'>(),[error,fail]=useState(''),[busy,lock]=useState(false)
 const stored=mode==='saved'||mode==='broken'
 const close=()=>{open(undefined);fail('')}
 return <>
 <div className="row"><span>Accès GitHub privé<small>{mode==='saved'?'Protégé par Windows sur ce poste':mode==='broken'?'Accès à renouveler':'Facultatif pour les mises à jour'}</small></span>
 <div className="tools"><button disabled={disabled} onClick={()=>open('save')}>{stored?'Remplacer l’accès':'Configurer l’accès'}</button>
 {stored&&<button disabled={disabled} className="alert" onClick={()=>open('forget')}>Oublier</button>}</div></div>
 {action&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
 <form onSubmit={async e=>{
  e.preventDefault()
  if(busy)return
  const form=e.currentTarget
  const value=action==='save'?String(new FormData(form).get('access')).trim():true
  form.reset()
  lock(true)
  try{
   const msg=await window.atelier.updateAccess(action,value)
   if(msg)fail(msg)
   else close()
  }catch{fail('Modification impossible. Réessayez.')}finally{lock(false)}
 }}>
 <h2>{action==='save'?'Accès aux versions privées':'Oublier cet accès ?'}</h2>
 {action==='save'?<>
 <p>Utilisez un jeton GitHub à granularité fine limité à Romanusony/L-Atelier, avec le contenu en lecture seule. Ce droit donne aussi accès au code.</p>
 <p>Windows protège cette donnée dans votre profil. Une vérification démarrera dès l’enregistrement.</p>
 <label>Jeton personnel<input type="password" name="access" autoComplete="off" spellCheck={false} required maxLength={231}/></label>
 </>:<p>Les vérifications automatiques cesseront sur ce poste. Pour révoquer le jeton, utilisez GitHub.</p>}
 {error&&<p role="alert">{error}</p>}
 <div className="actions"><button type="button" disabled={busy} onClick={close}>Annuler</button>
 <button className="primary" disabled={busy||disabled}>{action==='forget'?'Confirmer la suppression':'Enregistrer et vérifier'}</button></div>
 </form></dialog>}
 </>
}
