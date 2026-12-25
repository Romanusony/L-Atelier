import {inspect,decode} from './imports.mjs'
import {requireValid as check} from './catalog.mjs'

const csv=rows=>'\uFEFF'+rows.map(row=>row.map(s=>'"'+String(s??'').replace(/^(?=[=+@\t\r-])(?!-?\d)/,"'").replaceAll('"','""')+'"').join(',')).join('\r\n')
const refs=l=>(l.designators||'').trim().split(/[,;\s]+/).filter(Boolean)
export function selectedBom(lines){
 const rows=[['Comment','Designator','Footprint','LCSC Part #','Quantity']]
 for(const l of lines.filter(l=>l.assembly==='jlc'&&l.compatible)){
  rows.push([l.component_value||l.label,refs(l).join(','),l.footprint,l.code,l.per_card??l.qty])
 }
 return csv(rows)
}
export function assemblyFiles(files,lines){
 const selected=lines.filter(l=>l.assembly==='jlc'&&l.compatible)
 const keep=files.filter(f=>f.kind==='gerber')
 if(!selected.length)return keep
 const ids=new Set(selected.flatMap(refs))
 check(selected.every(l=>refs(l).length)&&ids.size===selected.flatMap(refs).length,'Vérifiez les repères JLCPCB manquants ou en double.')
 const seen=new Set()
 const rows=[['Designator','Mid X','Mid Y','Layer','Rotation']]
 for(const file of files.filter(f=>f.kind==='placement')){
  const text=decode(file.data)
  if(/\.csv$/i.test(file.name)){
   const t=inspect(text)
   const columns=[t.keys.indexOf('reperes')<0?'reference':'reperes','x','y','face','rotation'].map(k=>t.keys.indexOf(k))
   check(columns.every(i=>i>=0),'Placement incomplet. Vérifiez repère, X, Y, face et rotation.')
   for(const row of t.rows)add(columns.map(i=>row[i]))
  }else{
   for(const line of text.split(/\r?\n/)){
    const fields=line.trim().split(/\s+/)
    if(ids.has(fields[0])&&fields.length>=7){
     const [x,y,rotation,side]=fields.slice(-4)
     add([fields[0],x,y,side,rotation])
    }
   }
  }
 }
 function add(row){
  if(!ids.has(row[0]))return
  check(!seen.has(row[0])&&row.every(Boolean),'Placement en double ou incomplet')
  rows.push(row)
  seen.add(row[0])
 }
 if(files.some(f=>f.kind==='placement')){
  check(ids.size===seen.size,'Repères JLCPCB absents du placement')
  keep.push({name:'CPL-JLCPCB.csv',data:Buffer.from(csv(rows))})
 }
 keep.push({name:'BOM-JLCPCB.csv',data:Buffer.from(selectedBom(selected))})
 return keep
}
