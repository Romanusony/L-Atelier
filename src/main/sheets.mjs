export function csvSheet(rows){
 const cell=v=>'"'+String(v??'').replace(/^(?=\s*[=+@\-\t\r])/,"'").replaceAll('"','""')+'"'
 return '\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n')
}
export function purchaseCsv(rows){
 return csvSheet([['Composant','Code','Besoin','Réservé','Libre','En suivi','À commander','Prix unitaire','Devise','Projets'],
  ...rows.map(r=>[r.label,r.code,r.need,r.held,r.free,r.pending,r.qty,r.price==null?'':r.price/1e6,r.currency,r.projects.join(', ')])])
}
