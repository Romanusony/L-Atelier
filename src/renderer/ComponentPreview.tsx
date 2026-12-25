import type {Draft} from '../main/components.mjs'
import {canonical} from '../main/components.mjs'
import {connector,pitches} from '../main/connectors.mjs'
import {visibleBands} from '../main/illustrations.mjs'

export function Series({value,choose}:{value?:string,choose?:(v:string)=>void}){
 return <label>Série JST<select name="attr:Série JST" value={value} onChange={e=>choose?.(e.target.value)}>
 <option value="">Détection par référence</option>
 {Object.entries(pitches).map(([k,p])=><option key={k} value={k}>{k} · {p} mm</option>)}</select></label>
}

export function Legend({part}:{part:Draft}){
 if(canonical(part.category||'')==='Connecteurs'){
  const c=connector(part)
  if(!c)return null
  return <small>JST {c.series} · {c.pitch} mm · {c.pins?c.pins+' contacts':'Nombre de contacts à préciser'} · {c.female?'Boîtier femelle':'Mâle'}</small>
 }
 if(canonical(part.category||'')!=='Résistances'||part.mounting==='smd')return null
 const code=visibleBands(part)
 if(!code.length)return <small>Vérifiez la valeur, la tolérance et le nombre de bandes.</small>
 return <small className="bandLegend">{code.map(c=>c==='?'?'tolérance inconnue':c).join(' · ')}</small>
}
