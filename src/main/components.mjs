export const mountings={'':'Non renseigné',tht:'Traversant (THT)',smd:'CMS (SMD)',both:'Les deux',na:'Sans objet'}
export const fields={
 'Résistances':['Valeur (Ω)','Tolérance','Puissance'],
 'Condensateurs':['Capacité','Tension maximale','Tolérance','Technologie','Polarité'],
 'Microcontrôleurs':['Mémoire','Fréquence'],
 'Devkits / cartes de développement':['Microcontrôleur utilisé','Connexion USB','Tension d’alimentation','Interfaces disponibles'],
 'Écrans':['Technologie','Résolution','Diagonale','Interface','Couleur'],
 'Diodes':['Tension inverse','Courant direct','Type'],
 LED:['Couleur','Tension directe','Courant direct'],
 'Transistors':['Type','Polarité','Tension maximale','Courant maximal'],
 'Circuits intégrés':['Fonction','Tension d’alimentation','Nombre de broches'],
 'Capteurs':['Grandeur mesurée','Plage de mesure','Interface'],
 'Connecteurs':['Pas','Nombre de contacts','Genre'],
 'Inductances':['Inductance','Courant maximal','Tolérance'],
 'Boutons et interrupteurs':['Type de contact','Courant maximal','Positions'],
 'Modules électroniques':['Fonction','Alimentation','Interface'],
 'Relais':['Tension de bobine','Contacts','Courant maximal'],
 'Régulateurs de tension':['Tension d’entrée','Tension de sortie','Courant maximal'],
 'Fusibles':['Calibre','Tension maximale','Temporisation'],
 'Câbles et fils':['Section','Longueur','Couleur'],
 'Stripboard':['Longueur (mm)','Largeur (mm)','Pas des trous (mm)','Type de pistes'],
 'Autres':[]
}
export const standard=Object.keys(fields)
const normalize=s=>s.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu,'')
export const canonical=name=>standard.find(c=>normalize(c)===normalize(name))??
 (standard.find(c=>normalize(c)===normalize(name)+'s')??(name==='Module'?'Modules électroniques':name==='Régulateur'?'Régulateurs de tension':name))
export function formFields(category){
 const c=canonical(category)
 return {name:c===standard[3]||c==='Stripboard'?'Nom de la carte':'Nom du composant',mpn:c===standard[2]?'Référence de la puce':'Référence fabricant',
  footprint:'Boîtier',extra:Object.hasOwn(fields,c)?fields[c]:[]}
}
export const place=p=>[p.box,p.drawer,p.slot].filter(Boolean).join(' · ')||'Non rangé'
const matches=(text,q)=>normalize(q.trim()).split(/\s+/).every(w=>normalize(text).includes(w))
export function locationsFor(rows,q=''){
 const words=normalize(q.trim()).split(/\s+/)
 return rows.filter(l=>{
  if(!l.box&&!l.drawer&&!l.slot)return false
  const label=normalize(place(l))
  return words.every(w=>w.length===1?label.split(/\s+/).some(t=>t.startsWith(w)):label.includes(w))
 }).sort((a,b)=>place(a).localeCompare(place(b),'fr',{numeric:true}))
}
export function inventory(parts,{query='',category,mounting,location,sort}={}){
 const rows=parts.filter(p=>(!category||canonical(p.category)===canonical(category))&&
  (mounting===undefined||mounting===p.mounting)&&
  (location===undefined||location===p.location)&&
  matches([p.name,p.mpn,p.lcsc,p.category,p.maker,p.value,p.specs,p.footprint,place(p)].join(' '),query))
 const alpha=(a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true})
 return sort?rows.sort((a,b)=>(sort==='qty'?a.qty-b.qty:sort==='-qty'?b.qty-a.qty:0)||alpha(a,b)):rows
}
