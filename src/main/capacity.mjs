export function manualGroups(lines){
 const groups=new Map()
 for(const line of lines.filter(l=>l.assembly==='manuel')){
  const key=line.part_id??-line.id
  const group=groups.get(key)
  if(!group)groups.set(key,{...line})
  else{
   group.designators=[group.designators,line.designators].filter(Boolean).join(', ')
   group.reserved+=line.reserved
   group.qty+=line.qty
   group.per_card=group.per_card&&line.per_card?group.per_card+line.per_card:null
  }
 }
 return [...groups.values()]
}
export const ongoing=p=>!p.archived&&!p.batch&&p.status==='En cours'&&p.built<p.costs.boards
export const remaining=(p,l)=>Math.max(0,l.qty-(l.per_card??0)*p.built)

// Même ordre que allocate. Les pièces nouvellement reçues sont réparties une seule fois.
export function simulate({parts,projects},receipts=[]){
 const free=new Map(parts.map(p=>[p.id,p.qty-p.held]))
 const extra=new Map()
 for(const {part_id,qty} of receipts){
  if(!free.has(part_id)||!Number.isSafeInteger(qty)||qty<0)throw new RangeError('Réception simulée invalide')
  free.set(part_id,free.get(part_id)+qty)
 }
 if(receipts.length){
  const lines=projects.filter(p=>!p.archived&&!p.batch&&p.status!=='Terminé')
   .flatMap(p=>p.lines.filter(l=>l.assembly==='manuel').map(l=>({p,l})))
   .sort((a,b)=>a.l.id-b.l.id)
  for(const {p,l} of lines){
   if(!free.has(l.part_id))continue
   const take=Math.min(free.get(l.part_id),Math.max(0,remaining(p,l)-l.reserved))
   extra.set(l.id,take)
   free.set(l.part_id,free.get(l.part_id)-take)
  }
 }
 return projects.map(p=>{
  const groups=new Map()
  const left=p.batch?0:p.costs.boards-p.built
  for(const l of p.lines.filter(l=>l.assembly==='manuel')){
   const key=l.part_id??-l.id
   const row=groups.get(key)??{part_id:l.part_id,label:l.label,each:0,needed:0,available:free.get(l.part_id)??0}
   row.each=l.per_card==null||row.each==null?null:row.each+l.per_card
   row.needed+=p.batch?0:remaining(p,l)
   row.available+=l.reserved+(extra.get(l.id)??0)
   groups.set(key,row)
  }
  const lines=[...groups.values()].map(l=>({...l,missing:Math.max(0,l.needed-l.available),
    capacity:l.each==null?null:Math.floor(l.available/l.each)}))
  const maximum=!lines.length||lines.some(l=>l.capacity==null)?null:Math.min(...lines.map(l=>l.capacity))
  return {id:p.id,name:p.name,left,maximum,now:maximum==null?0:Math.min(left,maximum),
   blockers:lines.filter(l=>l.capacity===maximum).map(l=>l.label),lines}
 })
}
