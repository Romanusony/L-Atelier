import {useState} from 'react'
import {duplicates} from '../main/matching.mjs'
import {place} from '../main/components.mjs'
import type {Panel} from './Register'
export function Review({data,save,navigate}:Panel){
 const [offset,set]=useState(0)
 const rows=duplicates(data.parts,data.reviews,offset)
 return <section><h2>Doublons possibles</h2><p>Comparez les deux fiches avant de les classer. Aucune fusion automatique. Toute modification des caractéristiques réinitialise la revue.</p>
 {!rows.length&&<p>Aucune paire à examiner sur cette page.</p>}
 {rows.slice(0,50).map(({first,second,reasons,differences,decision})=><div key={first.id+'-'+second.id} className="row">
 <div>{[first,second].map(p=><button key={p.id} onClick={()=>navigate(1,p.id)}>#{p.id} · {p.name} · {p.mpn} {p.footprint} · {place(p)}</button>)}</div>
 <div>En commun · {reasons.join(', ')}{!!differences.length&&<small>Différences · {differences.join(', ')}</small>}</div>
 <label>Décision<select value={decision??'À vérifier'} onChange={e=>save({type:'review',first:first.id,second:second.id,versions:[first.edit_version,second.edit_version],decision:e.target.value})}>
 <option>À vérifier</option><option>Distinctes</option><option>Doublon probable</option></select></label></div>)}
 <div className="tools"><button disabled={!offset} onClick={()=>set(offset-50)}>Précédent</button>Page {1+offset/50}
 <button disabled={rows.length<=50} onClick={()=>set(offset+50)}>Suivant</button></div></section>
}
