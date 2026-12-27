import {useState} from 'react'
import {diagram} from '../main/diagram.mjs'
import {partImage} from '../main/illustrations.mjs'
import type {Project} from './Workshop'
import type {Data} from './main'

export function Circuit({p,data}:{p:Project,data:Data}){
 const [mode,set]=useState('masqué'),[reverse,flip]=useState(false),[intensity,level]=useState(2)
 const d=diagram(p.lines,{mode,reverse,intensity})
 const parts=new Map(data.parts.map(i=>[i.id,i]))
 return <section className="wide"><h2>Circuit et courant</h2>
 <p>{d.notice}</p>
 <div className="tools"><label>Affichage<select value={mode} onChange={e=>set(e.target.value)}>
 <option value="masqué">Désactivé</option><option value="statique">Statique</option><option value="animé">Animé</option></select></label>
 <label>Intensité illustrative<select value={intensity} onChange={e=>level(Number(e.target.value))}>
 <option value="1">Faible · bleu</option><option value="2">Moyenne · jaune</option><option value="3">Forte · corail</option></select></label>
 <button aria-pressed={reverse} onClick={()=>flip(!reverse)}>Inverser le sens</button></div>
 {d.visible&&(!d.components.length?<p>Ajoutez des composants dans la nomenclature.</p>:<>
 <p>Cuivre · pistes. Bleu, jaune ou corail · courant illustré de faible à fort. La flèche indique le sens.</p>
 <svg className="circuit" viewBox={'0 0 760 '+d.height} role="img" aria-label={'Carte illustrative · '+p.name+(reverse?' · sens inverse':' · sens direct')}>
 <defs><marker id="direction" markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="20" refX="10" refY="10" orient="auto"><path d="M0 0L20 10L0 20Z" fill={d.color}/></marker>
 <pattern id="holes" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="1" fill="#699486"/></pattern></defs>
 <rect x="7" y="7" width="746" height={d.height-14} rx="22" fill="#124b40" stroke="#adcdac" strokeWidth="3"/>
 <rect x="10" y="10" width="740" height={d.height-20} fill="url(#holes)"/>
 {[30,730].map(x=><circle key={x} cx={x} cy="28" r="8" fill="#12302c" stroke="#cfb584" strokeWidth="4"/>)}
 <path d={d.path} fill="none" stroke="#bc804a" strokeWidth="14" strokeLinejoin="round"/>
 <path d={d.path} fill="none" stroke={d.color} strokeWidth={d.width} strokeDasharray="9 21" markerEnd="url(#direction)">
 {d.animate&&<animate attributeName="stroke-dashoffset" from="30" to="0" dur={d.duration+'s'} repeatCount="indefinite"/>}</path>
 {d.components.map(c=>{
 const item=parts.get(c.part_id??0)
 return <g key={c.id} transform={'translate('+c.x+' '+c.y+')'}><title>{c.label} · {item?.name}</title>
 <rect x="-45" y="-32" width="90" height="64" fill="#edf1de" rx="8"/>
 {item?<image href={partImage(item,data.categories)} x="-40" y="-30" width="80" height="60"/>:<text textAnchor="middle" y="6">?</text>}
 <text textAnchor="middle" y="-42" fill="#fff">{c.label.slice(0,18)}</text></g>
 })}
 </svg></>)}</section>
}
