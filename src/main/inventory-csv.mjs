import {records} from './imports.mjs'
import {micros,currency,requireValid} from './catalog.mjs'
import {canonical,identify} from './components.mjs'
const columns={prix:'price',devise:'currency',nom:'name',categorie:'category',valeur:'value',quantite:'qty',seuil:'threshold',montage:'mounting',boitier:'footprint',fabricant:'maker',reference:'mpn',lcsc:'lcsc',boite:'box',tiroir:'drawer',case:'slot',attributs:'attributes',notes:'notes',caracteristiques:'specs'}
const protect=value=>'"'+String(value??'').replace(/^(?='|[=+@\-\t\r])/,"'").replaceAll('"','""')+'"'
export function exportInventory(parts){
 return '\uFEFF'+Object.keys(columns).join(';')+'\r\n'+parts.map(p=>Object.values(columns).map(key=>protect(key==='threshold'&&p.inherit_threshold?'':key==='price'?(p.unit_micros==null?'':p.unit_micros/1e6):key==='attributes'?JSON.stringify(p.attributes):p[key])).join(';')).join('\r\n')
}
export function importInventory(text){
 return records(text).map((row,i)=>{
  try{
   const draft=Object.fromEntries(Object.entries(row).filter(([k])=>columns[k]).map(([k,v])=>[columns[k],v.replace(/^'(?='|[=+@\-])/,'')]))
   draft.inherit=!draft.threshold
   for(const k of ['qty','threshold']){
    requireValid(/^\d{1,10}$/.test(draft[k]||'0')&&Number(draft[k]||0)<=1e9)
    draft[k]=Number(draft[k]||0)
   }
   draft.attributes=JSON.parse(draft.attributes||'{}')
   draft.category=canonical(draft.category||'Autres')
   draft.currency=currency(draft.currency?.toUpperCase()||'EUR')
   if(draft.price)micros(draft.price)
   if(!row.categorie&&row.couleur)draft.category='LED'
   if(!row.categorie&&row.tolerance&&!row.couleur)draft.category='Résistances'
   if(row.couleur)draft.attributes.Couleur=row.couleur
   if(row.tolerance)draft.attributes.Tolérance=row.tolerance
   if(draft.lcsc)draft.lcsc=draft.lcsc.toUpperCase()
   if(draft.mounting)draft.mounting=({cms:'smd',smd:'smd',tht:'tht',traversant:'tht'})[draft.mounting.toLowerCase()]||draft.mounting
   requireValid(draft.category&&draft.attributes&&typeof draft.attributes==='object'&&!Array.isArray(draft.attributes))
   return {...draft,name:identify(draft).name}
  }catch{throw new RangeError('Inventaire invalide à la ligne '+(i+2))}
 })
}
