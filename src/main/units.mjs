const powers={p:-12,n:-9,µ:-6,m:-3,'':0,k:3,M:6,G:9}
const prefixes={Ω:['m','','k','M','G'],F:['p','n','µ','m',''],H:['n','µ','m','','k'],V:['µ','m','','k'],A:['n','µ','m','','k'],W:['µ','m','','k','M'],Hz:['','k','M','G']}
const fr=new Intl.NumberFormat('fr',{maximumSignificantDigits:15})
export function formatSI(n,unit,prefix){
 const options=prefixes[unit]
 const p=prefix??(n===0?'':options.findLast(k=>n>=Number('1e'+powers[k]))??options[0])
 if(!options.includes(p)||!Number.isFinite(n)||n<0)throw new RangeError('Valeur ou unité invalide')
 return fr.format(n/Number('1e'+powers[p])).replaceAll('\u202f',' ')+' '+p+unit
}
export function parseSI(input,unit){
 const raw=String(input).trim().replace(/(\d)[ \u00a0\u202f](?=\d{3}(?:\D|$))/g,'$1')
  .replace(/\s+(?=[a-zA-ZµμΩ])/g,'').replace(/ohms?$/i,'Ω').replace(/[μu]/g,'µ').replace('K','k').replace(',','.')
 const suffix=raw.endsWith(unit)
 const s=suffix?raw.slice(0,-unit.length):raw
 const m=/^(?:(\d+)([RrkMGmµnp])(\d+)|(\d+(?:\.\d+)?|\.\d+)([RrkMGmµnp]?))$/.exec(s)
 const symbol=m?.[2]??m?.[5]
 const prefix=unit==='Ω'&&/^[Rr]$/.test(symbol)?'':symbol
 if(!m||!prefixes[unit]?.includes(prefix))throw new RangeError('Valeur incorrecte. Unité attendue en '+unit+'.')
 if(!suffix&&!symbol&&unit!=='Ω')throw new RangeError('Précisez l’unité, par exemple '+(unit==='F'?'100 nF. Les marquages ne sont pas décodés.':'1 '+unit+'.'))
 const digits=m[4]??m[1]+'.'+m[3]
 const value=Number(digits+'e'+powers[prefix])
 if(!Number.isFinite(value)||(!value&&/[1-9]/.test(digits)))throw new RangeError('Valeur hors limites')
 const label=formatSI(value,unit)
 const base=formatSI(value,unit,'')
 return {unit,value,label,preview:unit==='Ω'&&base!==label?label+' · '+base:label}
}
export function trySI(input,unit){
 try{return parseSI(input,unit)}catch{return null}
}
