import {parse} from 'csv-parse/sync'
import {DatabaseSync} from 'node:sqlite'
import {statSync} from 'node:fs'

export function requireValid(ok,message='Champ invalide'){
 if(!ok) throw new RangeError(message)
}
export function clean(s,max=150,required=false){
 requireValid(typeof s==='string' && !s.includes('\0') && s.length<=max && (!required||s.trim()))
 return s.trim()
}
export function date(s){
 if(s==='')return ''
 requireValid(typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s),'Date invalide')
 return s
}
export function amount(n){
 requireValid(/^[1-9]\d{0,8}$/.test(String(n)),'Quantité invalide')
 return Number(n)
}
export function micros(s){
 requireValid(typeof s==='string' && /^\d{1,6}([.,]\d{1,6})?$/.test(s),'Prix invalide')
 return Math.round(Number(s.replace(',','.'))*1e6)
}
export function currency(s){
 requireValid(typeof s==='string' && /^[A-Z]{3}$/.test(s),'Devise invalide')
 return s
}
export function official(link){
 const u=new URL(link)
 requireValid(u.protocol==='https:' && !u.username && !u.password && !u.port && /^(?:[a-z0-9-]+\.)*(lcsc\.com|jlcpcb\.com)$/.test(u.hostname),'Lien fournisseur invalide')
 return u.href
}
export function csv(text,columns){
 clean(text,2_000_000,true)
 const first=text.replace(/^\uFEFF/,'').split(/\r?\n/,1)[0]
 const rows=parse(text,{bom:true,delimiter:first.includes(';')?';':',',trim:true,skip_empty_lines:true,max_record_size:16000,to:5002})
 requireValid(rows.length>1&&rows.length<=5001,'Entre 1 et 5 000 lignes attendues')
 const names=rows.shift()
 requireValid(new Set(names).size===names.length && names.every(k=>columns.includes(k)),'En-tête CSV inconnu ou répété')
 return rows.map(row=>Object.fromEntries(names.map((k,i)=>[k,row[i]])))
}
const keys=['lcsc','name','category','maker','mpn','footprint','value','specs','tier','prices','currency','stock','datasheet','url','source','date']
export function manual(row){
 const o=Object.fromEntries(keys.map(k=>[k,clean(row[k]??'', ['specs','prices','datasheet','url'].includes(k)?1000:150,['lcsc','name','category','source','date'].includes(k))]))
 requireValid(/^C[1-9]\d{0,11}$/.test(o.lcsc) && ['', 'Basic','Extended'].includes(o.tier),'Référence LCSC ou statut invalide')
 date(o.date)
 requireValid(!o.stock||/^\d{1,12}$/.test(o.stock),'Stock fournisseur invalide')
 for(const k of ['url','datasheet'])if(o[k])o[k]=official(o[k])
 let previous=0
 if(o.prices){
  currency(o.currency)
  for(const tier of o.prices.split('|')){
   const [q,p,...rest]=tier.split(':')
   requireValid(!rest.length&&amount(q)>previous,'Paliers non croissants')
   previous=amount(q)
   micros(p)
  }
 }
 return o
}
export function validateOffers(rows){
 requireValid(Array.isArray(rows)&&rows.length>0&&rows.length<=5000,'Catalogue vide ou trop volumineux')
 const codes=new Set()
 return rows.map((row,i)=>{
  try{
   const o=manual(row)
   requireValid(!codes.has(o.lcsc),'Référence en double')
   codes.add(o.lcsc)
   return o
  }catch{throw new RangeError('Offre invalide ou en double, ligne '+(i+1))}
 })
}
export function sqliteCatalog(path){
 requireValid(statSync(path).size<=16_000_000,'Fichier trop volumineux')
 const db=new DatabaseSync(path,{readOnly:true})
 try{
  db.exec('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON')
  requireValid(db.prepare("SELECT 1 FROM sqlite_schema WHERE name='catalogue' AND type='table' AND sql LIKE 'CREATE TABLE%'").get() && db.prepare('PRAGMA integrity_check(1)').get().integrity_check==='ok','Base catalogue invalide')
  return validateOffers(db.prepare('SELECT '+keys.join(',')+' FROM catalogue LIMIT 5001').all())
 }finally{db.close()}
}
export const adapters={
 manual, csv:text=>validateOffers(csv(text,keys)), sqlite:sqliteCatalog,
 jlcpcb:()=>{throw new RangeError('Accès fournisseur non autorisé')}
}
export function quote(offer,qty){
 let price=null
 if(offer?.prices)for(const tier of offer.prices.split('|')){
  const [q,p]=tier.split(':')
  if(Number(q)<=qty)price=micros(p)
 }
 return price
}
