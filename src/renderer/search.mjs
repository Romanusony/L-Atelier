const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
export function searchOffers(rows,query){
 const words=normalize(query.trim()).split(/\s+/)
 return rows.filter(o=>{
  const text=normalize([o.lcsc,o.name,o.mpn,o.maker,o.category,o.value,o.footprint,o.specs].join(' '))
  return words.every(w=>text.includes(w))
 })
}
