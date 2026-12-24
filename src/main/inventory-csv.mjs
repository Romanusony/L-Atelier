import {csv,requireValid} from './catalog.mjs'
import {identify} from './components.mjs'
const columns={nom:'name',categorie:'category',valeur:'value',quantite:'qty',seuil:'threshold',montage:'mounting',boitier:'footprint',fabricant:'maker',reference:'mpn',lcsc:'lcsc',boite:'box',tiroir:'drawer',case:'slot',attributs:'attributes',notes:'notes',caracteristiques:'specs'}
const protect=value=>'"'+String(value??'').replace(/^(?='|[=+@\-\t\r])/,"'").replaceAll('"','""')+'"'
export function exportInventory(parts){
 return '\uFEFF'+Object.keys(columns).join(';')+'\r\n'+parts.map(p=>Object.values(columns).map(key=>protect(key==='attributes'?JSON.stringify(p.attributes):p[key])).join(';')).join('\r\n')
}
export function importInventory(text){
 return csv(text,Object.keys(columns)).map((row,i)=>{
  try{
   const draft=Object.fromEntries(Object.entries(row).map(([k,v])=>[columns[k],v.replace(/^'(?='|[=+@\-])/,'')]))
   for(const k of ['qty','threshold']){
    requireValid(/^\d{1,10}$/.test(draft[k]||'0')&&Number(draft[k]||0)<=1e9)
    draft[k]=Number(draft[k]||0)
   }
   draft.attributes=JSON.parse(draft.attributes||'{}')
   requireValid(draft.category&&draft.attributes&&typeof draft.attributes==='object'&&!Array.isArray(draft.attributes))
   return {...draft,name:identify(draft).name}
  }catch{throw new RangeError('Inventaire invalide à la ligne '+(i+2))}
 })
}
