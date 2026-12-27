import {canonical} from './components.mjs'

const fold=s=>(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
function signature(p){
 const voltage=Object.entries(p.attributes).filter(([k,v])=>k.startsWith('Tension')&&v)
  .map(([k,v])=>[k,p.electrical?.[k]??v.trim()]).sort()
 return {
  catégorie:fold(canonical(p.category)),valeur:p.si==null?(p.value??'').trim():String(p.si),
  unité:p.dimension,boîtier:fold(p.footprint),fabricant:fold(p.maker),MPN:fold(p.mpn),LCSC:fold(p.lcsc),
  tolérance:p.attributes.Tolérance?.replace(/\s|±/g,'').replace(',','.'),
  tension:voltage.length?JSON.stringify(voltage):'',nom:fold(p.name)
 }
}
export function duplicates(parts,reviews=[],offset=0){
 const groups=new Map(),rows=[]
 const decisions=new Map(reviews.map(r=>[[r.first_id,r.second_id,r.first_version,r.second_version].join('/'),r.decision]))
 for(const p of [...parts].sort((a,b)=>a.id-b.id)){
  const s=signature(p),seen=new Set()
  const keys=[s.MPN&&'m'+s.MPN,s.LCSC&&'l'+s.LCSC,s.nom&&'n'+s.nom,
   s.valeur&&JSON.stringify([s.catégorie,s.unité,s.valeur])].filter(Boolean)
  for(const key of keys){
   const group=groups.get(key)??[]
   for(const [prev,t] of group){
    if(seen.has(prev.id))continue
    seen.add(prev.id)
    if(offset-->0)continue
    const reasons=Object.keys(s).filter(k=>s[k]&&s[k]===t[k])
    const differences=Object.keys(s).filter(k=>s[k]&&t[k]&&s[k]!==t[k])
    const decision=decisions.get([prev.id,p.id,prev.edit_version,p.edit_version].join('/'))
    rows.push({first:prev,second:p,reasons,differences,decision})
    if(rows.length===51)return rows
   }
   group.push([p,s])
   groups.set(key,group)
  }
 }
 return rows
}

import {network} from './calculators.mjs'
import {formatSI} from './units.mjs'
export function suggest(parts,target,percent=5){
 const candidates=parts.filter(p=>p.id!==target.id&&p.qty>p.held&&canonical(p.category)===canonical(target.category))
 const rows=[],s=signature(target)
 const add=(items,value,reason,confidence)=>{
  const error=value==null?0:Math.abs(value-target.si)/target.si*100
  if(!Number.isFinite(error)||error>percent+1e-10)return
  rows.push({items,error,confidence,reason:reason+(value==null?'':' · '+formatSI(value,target.dimension)+' · écart '+error.toLocaleString('fr',{maximumFractionDigits:3})+' %')})
 }
 for(const p of candidates){
  const t=signature(p)
  const sameMPN=s.MPN&&s.MPN===t.MPN
  const exact=s.boîtier&&s.boîtier===t.boîtier
  const comparable=target.si>0&&target.dimension===p.dimension&&p.si>0
  if(target.si!=null&&(!comparable||target.dimension!==p.dimension))continue
  const common=Object.keys(target.attributes).filter(k=>target.attributes[k]&&target.attributes[k]===p.attributes[k])
  if(!comparable&&!sameMPN&&!(exact&&common.length))continue
  const mismatch=['tension','tolérance','boîtier','fabricant'].some(k=>s[k]&&s[k]!==t[k])
  const reason=[sameMPN&&'Même MPN',exact&&'Même boîtier',...common,mismatch&&'Caractéristiques à vérifier'].filter(Boolean).join(', ')
  add([p],comparable?p.si:null,reason||'Valeur proche',mismatch?'faible':sameMPN&&exact?'élevée':exact?'moyenne':'faible')
 }
 if(target.si>0&&['Résistances','Condensateurs'].includes(canonical(target.category))){
  const pool=candidates.filter(p=>p.si>0&&p.dimension===target.dimension).sort((a,b)=>a.si-b.si)
  // Recherche des deux voisins du complément idéal dans le stock trié.
  for(const parallel of [false,true])for(const a of pool){
   const inverse=parallel===(target.dimension==='Ω')
   const ideal=inverse?1/(1/target.si-1/a.si):target.si-a.si
   let lo=0,hi=pool.length
   while(lo<hi){const m=(lo+hi)>>1;if(pool[m].si<ideal)lo=m+1;else hi=m}
   for(const b of pool.slice(Math.max(0,lo-2),lo+2)){
    if(a.id>b.id||a===b&&a.qty-a.held<2)continue
    const total=network([a.si,b.si],target.dimension,parallel)
    add([a,b],total,parallel?'En parallèle':'En série','faible')
   }
  }
 }
 return rows.sort((a,b)=>a.error-b.error||a.items.length-b.items.length).slice(0,30)
}
