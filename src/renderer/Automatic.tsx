import {useEffect,useState} from 'react'
import type {Panel} from './Register'
export type ArchiveStatus={last:{date:string,name:string,sha256:string}|null,error:string}
export type BackupSettings={start:boolean,close:boolean,minutes:number,keep:number}
export function Automatic({data,save}:Panel){
 const [status,set]=useState<ArchiveStatus>()
 const [message,tell]=useState('')
 useEffect(()=>{window.atelier.backupStatus().then(set);return window.atelier.onBackup(set)},[])
 const prefs=data.preferences.backup
 return <section><h2>Sauvegardes automatiques locales</h2>
 <p>Dossier « sauvegardes » du profil local. La rotation concerne uniquement les archives automatiques. Mettez 0 minute pour désactiver la périodicité.</p>
 <form onSubmit={async e=>{
 const f=new FormData(e.currentTarget)
 const value={start:f.has('start'),close:f.has('close'),minutes:Number(f.get('minutes')),keep:Number(f.get('keep'))}
 tell(await save({type:'preference',key:'backup',value})?'Préférences enregistrées.':'Vérifiez les options.')
 }}>
 <div className="tools">
 <label><input type="checkbox" name="start" defaultChecked={prefs?.start}/> Au démarrage</label>
 <label><input type="checkbox" name="close" defaultChecked={prefs?.close}/> À la fermeture</label>
 <label>Intervalle en minutes<input type="number" name="minutes" min="0" max="43200" required defaultValue={prefs?.minutes??0}/></label>
 <label>Archives à conserver<input type="number" name="keep" min="1" max="100" required defaultValue={prefs?.keep??7}/></label>
 <button>Enregistrer les préférences</button></div></form>
 <p aria-live="polite">{message}</p>
 {status?.error&&<p role="alert">{status.error}</p>}
 {status?.last?<p>Dernière archive vérifiée le {new Date(status.last.date).toLocaleString('fr')} · {status.last.name}<small>SHA-256 · {status.last.sha256}</small></p>:<p>Aucune archive vérifiée enregistrée.</p>}
 </section>
}
