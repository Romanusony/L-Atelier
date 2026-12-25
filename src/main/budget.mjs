export const headings={components:'Mes composants',pcb:'Fabrication des PCB',assembly:'Assemblage JLCPCB',shipping:'Livraison',tax:'Taxes',other:'Autres dépenses'}
export const coverage={jlcParts:'Composants posés par JLCPCB uniquement',...Object.fromEntries(Object.entries(headings).slice(1))}

// L’ancienne option « Tous les composants » concerne désormais uniquement la pose JLCPCB.
export const invoiceKeys=keys=>[...new Set(keys.map(k=>k==='components'?'jlcParts':k))]

export function budget({costs,lines,invoices}){
 const totals=new Map(),items=[],parts=new Map()
 const covered=key=>invoices.filter(i=>invoiceKeys(i.covers).includes(key)).map(i=>i.number)
 function item(key,currency,value,number){
  const covers=number?[]:covered(key)
  items.push({key,currency,value,covers,number})
  if(covers.length)return
  const total=totals.get(currency)??{currency,components:0n,jlc:0n,other:0n}
  if(key==='components')total.components+=value
  else if(key==='other')total.other+=value
  else total.jlc+=value
  totals.set(currency,total)
 }

 let missing=0
 for(const l of lines){
  if(l.assembly==='absent')continue
  const key=l.assembly==='jlc'?'jlcParts':'components'
  if(l.price==null){
   if(!covered(key).length)missing++
   continue
  }
  const group=key+l.currency
  const part=parts.get(group)??{key,currency:l.currency,value:0n}
  part.value+=BigInt(l.qty)*BigInt(l.price)
  parts.set(group,part)
 }
 for(const {key,currency,value} of parts.values())item(key,currency,value)
 for(const key of Object.keys(headings).slice(1))item(key,costs.currency,BigInt(costs[key]||0))
 for(const i of invoices)item('invoice',i.currency,BigInt(i.amount),i.number)
 const n=BigInt(costs.boards)
 return {items,missing,totals:Array.from(totals.values(),total=>{
  const value=total.components+total.jlc+total.other
  return {...total,value,each:(value+n/2n)/n}
 }).filter((t,_,all)=>t.value>0n||!all.some(r=>r.value>0n))}
}
export const money=n=>String(n/1000000n)+','+String(n%1000000n).padStart(6,'0').replace(/(?<=\d\d)0+$/,'')
