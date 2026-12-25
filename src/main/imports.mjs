import {parse} from 'csv-parse/sync'
import {inflateRawSync,crc32} from 'node:zlib'
import {requireValid as check,clean} from './catalog.mjs'

const aliases={
 nom:['name','description','composant','component','part'],categorie:['category','type'],quantite:['quantity','qty','qte','stock','nombre'],
 valeur:['value','comment','valeur electrique'],boitier:['package','footprint','empreinte','pattern'],
 reference:['mpn','part number','manufacturer part number','reference fabricant','ref','reference composant'],
 lcsc:['lcsc part number','lcsc part','lcsc number','lcsc id','reference lcsc','jlcpcb','jlcpcb part','jlcpcb part number','reference jlcpcb','jlcpcb parts','lcsc part #','jlcpcb part #','lcsc code','jlcpcb part no','lcsc part no','jlcpcb parts number','lcsc part id'],
 prix:['price','prix unitaire','unit price','unit cost','pu'],devise:['currency'],fabricant:['manufacturer','maker'],
 reperes:['designator','designators','references','refdes'],montage:['mounting'],couleur:['color'],tolerance:[],
 boite:[],tiroir:[],case:[],attributs:[],notes:[],caracteristiques:[],seuil:[],
 x:['mid x','posx','mid x mm','center x','x mm'],y:['mid y','posy','mid y mm','center y','y mm'],rotation:['rot'],face:['layer','side'],
 couches:['layers','layer count'],largeur:['width','width mm'],longueur:['length','height','height mm'],epaisseur:['thickness'],finition:['finish','surface finish'],fabrication:['manufacturing'],revision:[],pcb:['pcb reference']
}
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')
const lookup=new Map(Object.entries(aliases).flatMap(([k,v])=>[k,...v].map(s=>[normalize(s),k])))
export function inspect(text){
 clean(text,2e6,true)
 let rows
 try{
  const header=text.replace(/^\uFEFF/,'').split(/\r?\n/).find(s=>s.trim())||''
  rows=parse(text,{bom:true,delimiter:header.includes(';')?';':header.includes('\t')?'\t':',',trim:true,skip_empty_lines:true,max_record_size:16000,to:5002})
 }catch{throw new RangeError('CSV incohérent. Vérifiez le séparateur, les guillemets et le nombre de colonnes.')}
 check(rows.length>1&&rows.length<=5001,'Entre 1 et 5 000 lignes attendues')
 const headers=rows.shift()
 const keys=headers.map(h=>lookup.get(normalize(h))||'')
 return {headers,keys,rows,choices:Object.keys(aliases)}
}
export function records(text){
 const {keys,rows}=inspect(text)
 const valid=keys.filter(Boolean)
 check(valid.length&&new Set(valid).size===valid.length,'Colonnes absentes ou répétées. Corrigez la correspondance.')
 return rows.map(row=>Object.fromEntries(keys.flatMap((k,i)=>k?[[k,row[i]]]:[])))
}
export function decode(buffer){
 if(buffer[0]===255&&buffer[1]===254)return new TextDecoder('utf-16le').decode(buffer)
 if(buffer[0]===254&&buffer[1]===255)return new TextDecoder('utf-16be').decode(buffer)
 try{return new TextDecoder('utf-8',{fatal:true}).decode(buffer)}
 catch{return new TextDecoder('windows-1252').decode(buffer)}
}
export function classify(text){
 const [first]=records(text)
 if('x' in first&&'y' in first)return 'placement'
 if(['couches','largeur','longueur','epaisseur','finition','fabrication','pcb','revision'].some(k=>k in first))return 'fabrication'
 check(['nom','valeur','reference','lcsc','reperes'].some(k=>k in first),'CSV de fabrication non reconnu')
 return 'bom'
}
export const layer=/\.(gbr|ger|gbrjob|gtl|gbl|gts|gbs|gto|gbo|gko|gtp|gbp|gml|gm\d+|g\d+|gl\d+|drl|xln|pho|art)$/i
function validLayer(data){
 return /(?:%?(?:FS[LT]|MO(?:IN|MM)|ADD\d|TF\.FileFunction)|M48\b|D0?[123]\*|G0?4[ *]|M02\*)/i.test(data.toString('ascii',0,65536))
}
// Lire uniquement les couches en mémoire, sans extraire de chemins du ZIP.
export function checkGerber(name,data){
 if(!/\.zip$/i.test(name)){
  check(layer.test(name)&&validLayer(data),'Couche Gerber ou perçage non reconnu')
  return
 }
 try{
  const end=data.lastIndexOf(Buffer.from('504b0506','hex'))
  check(end>=0)
  const count=data.readUInt16LE(end+10)
  let pos=data.readUInt32LE(end+16),total=0,found=false
  check(count<=512)
  for(let i=0;i<count;i++){
   check(data.readUInt32LE(pos)===0x02014b50)
   const size=data.readUInt32LE(pos+24),length=data.readUInt16LE(pos+28)
   const file=data.toString('utf8',pos+46,pos+46+length)
   total+=size
   check(total<=64*1024*1024&&!/(^[/\\]|(^|[/\\])\.\.([/\\]|$)|:)/.test(file))
   if(layer.test(file)&&!file.endsWith('.gbrjob')){
    const local=data.readUInt32LE(pos+42),method=data.readUInt16LE(pos+10)
    check(data.readUInt32LE(local)===0x04034b50&&[0,8].includes(method)&&!(data[pos+8]&1))
    const start=local+30+data.readUInt16LE(local+26)+data.readUInt16LE(local+28)
    const raw=data.subarray(start,start+data.readUInt32LE(pos+20))
    const content=method?inflateRawSync(raw,{maxOutputLength:size||1}):raw
    check(content.length===size&&crc32(content)===data.readUInt32LE(pos+16)&&validLayer(content))
    found=true
   }
   pos+=46+length+data.readUInt16LE(pos+30)+data.readUInt16LE(pos+32)
  }
  check(found)
 }catch{throw new RangeError('ZIP incompatible, endommagé ou sans couche Gerber lisible.')}
}
