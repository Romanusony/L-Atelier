import {date,requireValid as check} from './catalog.mjs'
import {ongoing} from './capacity.mjs'

export function statistics(db,data,from='',to=''){
 date(from);date(to)
 check(!from||!to||from<=to,'Dates incohérentes')
 const inRange=when=>when&&(!from||when.slice(0,10)>=from)&&(!to||when.slice(0,10)<=to)
 const value=new Map(),spending=new Map(),categories=new Map(),used=new Map(),stock=new Map()
 const add=(map,key,n)=>map.set(key,(map.get(key)??(typeof n==='bigint'?0n:0))+n)
 let missing=0,incoming=0,outgoing=0,balance=0,boards=0,unknown=0
 for(const part of data.parts){
  if(part.unit_micros==null){if(part.qty)unknown++;continue}
  add(value,part.currency,BigInt(part.qty)*BigInt(part.unit_micros))
 }
 for(const p of data.projects){
  boards+=p.batch?p.costs.boards:p.built
  for(const i of p.invoices){
   if(inRange(i.issued))add(spending,i.issued.slice(0,7)+' · '+i.currency,BigInt(i.amount))
  }
 }
 for(const o of data.orders){
  if(!inRange(o.received_at))continue
  add(categories,o.category,o.qty)
  if(o.price==null)missing++
  else add(spending,o.received_at.slice(0,7)+' · '+o.currency,BigInt(o.qty)*BigInt(o.price))
 }
 const records=db.prepare(`SELECT m.*,n.name,k.kit_id,original.id reversed FROM movement m
  JOIN movement_label n ON m.id=n.movement_id LEFT JOIN kit_use k ON k.movement_id=m.id
  LEFT JOIN movement original ON original.reverses=m.id ORDER BY m.id`)
 for(const m of records.iterate()){
  if(/^Transfert (vers|depuis) /.test(m.reason))continue
  balance+=m.delta
  if(!inRange(m.created_at))continue
  if(m.delta>0)incoming+=m.delta
  else outgoing-=m.delta
  stock.set(m.created_at.slice(0,7),balance)
  if(m.delta<0&&!m.reversed&&(m.project_id||m.kit_id))add(used,m.name+' #'+m.part_id,-m.delta)
 }
 return {value:[...value],spending:[...spending].sort(),categories:[...categories],used:[...used],stock:[...stock],
  incoming,outgoing,unknown,missing,boards,active:data.projects.filter(ongoing).length,
  unused:data.parts.filter(p=>p.level==='Inutilisé').map(p=>p.name)}
}
