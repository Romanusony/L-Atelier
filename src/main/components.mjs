import {parseSI,trySI,formatSI} from './units.mjs'
export const mountings={'':'Non renseigné',tht:'Traversant (THT)',smd:'CMS (SMD)',both:'Les deux',na:'Sans objet'}
export const fields={
 'Résistances':['Valeur (Ω)','Tolérance','Puissance','Bandes','Coefficient (ppm/K)','Marquage CMS'],
 'Condensateurs':['Capacité','Tension maximale','Tolérance','Technologie','Polarité'],
 'Microcontrôleurs':['Mémoire','Fréquence'],
 'Devkits / cartes de développement':['Microcontrôleur utilisé','Connexion USB','Tension d’alimentation','Interfaces disponibles'],
 'Écrans':['Technologie','Résolution','Diagonale','Interface','Couleur'],
 'Diodes':['Tension inverse','Courant direct','Type'],
 LED:['Diamètre (mm)','Couleur','Tension directe','Courant direct'],
 'Transistors':['Type','Polarité','Tension maximale','Courant maximal'],
 'Circuits intégrés':['Fonction','Tension d’alimentation','Nombre de broches'],
 'Capteurs':['Grandeur mesurée','Plage de mesure','Interface'],
 'Connecteurs':['Série JST','Pas','Nombre de contacts','Genre'],
 'Inductances':['Inductance','Courant maximal','Tolérance'],
 'Boutons et interrupteurs':['Type de contact','Courant maximal','Positions'],
 'Modules électroniques':['Fonction','Alimentation','Interface'],
 'Relais':['Tension de bobine','Contacts','Courant maximal'],
 'Régulateurs de tension':['Tension d’entrée','Tension de sortie','Courant maximal'],
 'Fusibles':['Calibre','Tension maximale','Temporisation'],
 'Câbles et fils':['Section','Longueur','Couleur'],
 'Stripboard':['Longueur (mm)','Largeur (mm)','Pas des trous (mm)','Type de pistes'],
 'Potentiomètres':['Valeur (Ω)','Tolérance','Puissance','Courbe'],
 'Batteries':['Tension nominale','Capacité (mAh)','Technologie'],
 'Autres':[]
}
export const standard=Object.keys(fields)
const normalize=s=>s.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu,'')
const known=new Map(standard.map(c=>[normalize(c),c]))
known.set('module','Modules électroniques')
known.set('regulateur','Régulateurs de tension')
export function canonical(name){
 const key=normalize(name)
 return known.get(key)??known.get(key+'s')??name
}
export function formFields(category){
 const c=canonical(category)
 return {name:c===standard[3]||c==='Stripboard'?'Nom de la carte':'Nom du composant',mpn:c===standard[2]?'Référence de la puce':'Référence fabricant',
  footprint:'Boîtier',extra:Object.hasOwn(fields,c)?fields[c]:[]}
}
export const place=p=>[p.box,p.drawer,p.slot].filter(Boolean).join(' · ')||'Non rangé'
function matches(text,words){
 const index=normalize(text)
 return words.every(w=>index.includes(w))
}
export function locationsFor(rows,q=''){
 const words=normalize(q.trim()).split(/\s+/)
 return rows.filter(l=>{
  if(!l.box&&!l.drawer&&!l.slot)return false
  const label=normalize(place(l))
  return words.every(w=>w.length===1?label.split(/\s+/).some(t=>t.startsWith(w)):label.includes(w))
 }).sort((a,b)=>place(a).localeCompare(place(b),'fr',{numeric:true}))
}
const primary=new Map([
 ['Résistances',['Ω','Valeur (Ω)','Résistance']],['Potentiomètres',['Ω','Valeur (Ω)','Potentiomètre']],
 ['Condensateurs',['F','Capacité','Condensateur']],['Inductances',['H','Inductance','Inductance']]
])
export function identify(p,legacy=false){
 const category=canonical(p.category),attrs=p.attributes??{}
 const [unit,key,title]=primary.get(category)??[]
 const named=unit&&p.name?.startsWith(title+' ')?p.name.slice(title.length+1):''
 const raw=(attrs[key]||p.value||'').trim()
 const measure=unit&&raw?(legacy?trySI:parseSI)(raw,unit):named?trySI(named,unit):null
 const electrical={}
 for(const [k,v] of Object.entries(attrs)){
  const dim=k.startsWith('Tension')?'V':k.startsWith('Courant')?'A':k==='Puissance'?'W':k==='Fréquence'?'Hz':null
  if(!dim||!v)continue
  const parsed=trySI(v,dim)??trySI(v+dim,dim)
  if(parsed)electrical[k]=parsed.value
 }
 const diameter=attrs['Diamètre (mm)']?.trim().replace(/\s*mm$/i,'')
 const led=category==='LED'?[attrs.Couleur?.trim().toLowerCase(),diameter&&diameter+' mm'].filter(Boolean).join(' '):''
 const jst=category==='Connecteurs'&&attrs['Série JST']?['JST',attrs['Série JST'],attrs['Nombre de contacts']&&attrs['Nombre de contacts']+' broches',attrs.Genre].filter(Boolean).join(' '):''
 const detail=measure?.label||led||jst||p.mpn?.trim()||p.lcsc?.trim()||(!unit&&raw)
 const name=p.name?.trim()||(detail&&((title||category)+' '+detail))
 if(!name&&!legacy)throw new RangeError('Indiquez une valeur, une référence, une couleur ou un nom.')
 return {name,si:measure?.value??null,dimension:measure?.unit??null,electrical}
}
export const displayValue=p=>p.si!=null?formatSI(p.si,p.dimension):p.value||(p.attributes?.['Diamètre (mm)']?p.attributes['Diamètre (mm)'].replace(/\s*mm$/i,'')+' mm':'')||p.attributes?.Résolution||p.attributes?.Type||p.attributes?.Fonction||p.attributes?.['Tension nominale']||''
export function equivalents(parts,draft){
 const next={...draft,...identify(draft)}
 const signature=p=>{
  const cat=canonical(p.category),key=primary.get(cat)?.[1]
  const attrs=Object.entries(p.attributes??{}).filter(([k,v])=>k!==key&&v).sort()
  return JSON.stringify([cat,p.si??p.value??'',...['maker','mpn','lcsc','footprint','mounting','specs'].map(k=>p[k]?.trim()||''),attrs,p.si==null?p.name:''])
 }
 const target=signature(next)
 return parts.filter(p=>signature(p)===target)
}
const collator=new Intl.Collator('fr',{numeric:true,sensitivity:'base'})
export function inventory(parts,{query='',category,mounting,location,sort,min,max,excludeMin,excludeMax,footprint,tolerance,color,voltage,available,low}={}){
 const cat=category&&canonical(category),unit=primary.get(cat)?.[0]
 if((min||max)&&!unit)throw new RangeError('Sélectionnez une catégorie avec une unité.')
 const from=min?parseSI(min,unit).value:0,to=max?parseSI(max,unit).value:Infinity
 if(from>to)throw new RangeError('Minimum supérieur au maximum.')
 const exact=query.trim()?['Ω','F','H'].map(u=>trySI(query,u)).filter(Boolean):[]
 const words=normalize(query.trim()).split(/\s+/)
 const volts=voltage?parseSI(/^\d+([.,]\d+)?$/.test(voltage)?voltage+'V':voltage,'V').value:null
 const same=(field,q)=>!q||normalize(field??'')===normalize(q)
 const rows=parts.filter(p=>(!cat||canonical(p.category)===cat)&&
  (mounting===undefined||mounting===p.mounting)&&(location===undefined||location===p.location||p.bins?.some(b=>b.id===location))&&
  (!(min||max)||(p.dimension===unit&&p.si!=null&&(min&&excludeMin?p.si>from:p.si>=from)&&(max&&excludeMax?p.si<to:p.si<=to)))&&
  same(p.footprint,footprint)&&same(p.attributes?.Tolérance,tolerance)&&same(p.attributes?.Couleur,color)&&
  (volts===null||p.electrical?.['Tension maximale']===volts)&&
  (!available||p.qty-p.held>0)&&(!low||p.alert)&&
  (!query.trim()|| (exact.length?(exact.some(m=>m.unit===p.dimension&&m.value===p.si)||[p.mpn,p.lcsc,p.footprint,p.name].some(v=>v&&v.trim()===query.trim())):
  matches([p.name,p.mpn,p.lcsc,p.category,p.maker,p.value,p.specs,p.footprint,p.notes,...Object.values(p.attributes??{}),place(p)].join(' '),words))))
 if(!sort)return rows
 const direction=sort.startsWith('-')?-1:1,key=sort.replace(/^-/,'')
 const field=p=>key==='tol'?Number(p.attributes?.Tolérance?.replace('%','').replace(',','.'))||0:key==='volts'?p.electrical?.['Tension maximale']??0:key==='location'?place(p):['category','mpn','added','modified','footprint','mounting'].includes(key)?p[key]??'':p.name
 return rows.sort((a,b)=>{
  if(key==='value'){
   if(a.si==null||b.si==null)return Number(a.si==null)-Number(b.si==null)
   return collator.compare(a.dimension,b.dimension)||direction*(a.si-b.si)
  }
  return direction*(key==='price'?(a.unit_micros??-1)-(b.unit_micros??-1):key==='qty'?a.qty-b.qty:['volts','tol'].includes(key)?field(a)-field(b):collator.compare(field(a),field(b)))||collator.compare(a.name,b.name)
 })
}
