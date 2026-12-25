export const headings={components:'Composants',pcb:'Fabrication des PCB',assembly:'Assemblage JLCPCB',shipping:'Livraison',tax:'Taxes',other:'Autres dépenses'}
export const coverage={components:'Tous les composants',jlcParts:'Composants posés par JLCPCB uniquement',...Object.fromEntries(Object.entries(headings).slice(1))}

export function budget({costs,lines,invoices}){
 const totals=new Map(),items=[],parts=new Map()
 const covered=key=>invoices.filter(i=>i.covers.includes(key)).map(i=>i.number)
 function item(key,currency,value,number){
  const covers=number?[]:covered(key)
  if(key==='jlcParts')covers.push(...covered('components'))
  items.push({key,currency,value,covers,number})
  if(covers.length)return
  const total=totals.get(currency)??{currency,components:0n,expenses:0n}
  if(key==='components'||key==='jlcParts')total.components+=value
  else total.expenses+=value
  totals.set(currency,total)
 }

 let missing=0
 const split=covered('jlcParts').length>0
 for(const l of lines){
  if(l.assembly==='absent')continue
  const key=split&&l.assembly==='jlc'?'jlcParts':'components'
  if(l.price==null){
   if(!covered('components').length&&!covered(key).length)missing++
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
  const value=total.components+total.expenses
  return {...total,value,each:(value+n/2n)/n}
 })}
}
export const money=n=>String(n/1000000n)+','+String(n%1000000n).padStart(6,'0').replace(/(?<=\d\d)0+$/,'')
