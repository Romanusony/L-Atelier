export const headings={components:'Composants',pcb:'Fabrication des PCB',assembly:'Assemblage JLCPCB',shipping:'Livraison',tax:'Taxes',other:'Autres dépenses'}
export function budget({costs,lines,invoices}){
 const totals=new Map(),items=[]
 function item(key,currency,value,number){
  const covers=number?[]:invoices.filter(i=>i.covers.includes(key)).map(i=>i.number)
  items.push({key,currency,value,covers,number})
  if(!covers.length)totals.set(currency,(totals.get(currency)||0n)+value)
 }
 const parts=new Map()
 let missing=0
 for(const l of lines){
  if(l.assembly==='absent')continue
  if(l.price==null){missing++;continue}
  parts.set(l.currency,(parts.get(l.currency)||0n)+BigInt(l.qty)*BigInt(l.price))
 }
 for(const [currency,value] of parts)item('components',currency,value)
 for(const key of Object.keys(headings).slice(1))item(key,costs.currency,BigInt(costs[key]||0))
 for(const i of invoices)item('invoice',i.currency,BigInt(i.amount),i.number)
 const n=BigInt(costs.boards)
 return {items,missing,totals:Array.from(totals,([currency,value])=>({currency,value,each:(value+n/2n)/n}))}
}
export const money=n=>String(n/1000000n)+','+String(n%1000000n).padStart(6,'0').replace(/(?<=\d\d)0+$/,'')
