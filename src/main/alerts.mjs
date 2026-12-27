import {ongoing} from './capacity.mjs'
export function alerts(data,now=Date.now()){
 const used=new Set(data.projects.filter(ongoing).flatMap(p=>p.lines.filter(l=>l.assembly==='manuel').map(l=>l.part_id)))
 for(const p of data.parts){
  const free=p.qty-p.held
  p.limit=p.inherit_threshold?data.preferences.threshold??0:p.threshold
  p.level=!used.has(p.id)?'Inutilisé':!p.qty?'Stock nul':free<=p.limit?'Stock libre faible':'Disponible'
  p.alert=used.has(p.id)&&free<=p.limit&&!(Date.parse(p.muted_until)>now)
 }
 return data
}
