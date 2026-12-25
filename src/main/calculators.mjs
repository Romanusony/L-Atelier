import {parseSI} from './units.mjs'
function positive(n){
 if(!Number.isFinite(n)||n<=0)throw new RangeError('Une valeur strictement positive est nécessaire.')
 return n
}
// Entrées en unités SI, ou en notation électronique avec unité.
const read=(x,unit)=>positive(typeof x==='number'?x:parseSI(x,unit).value)
export function circuit({voltage,current,resistance,power}){
 const provided=[voltage,current,resistance,power].filter(v=>v!=null&&v!=='')
 if(provided.length!==2)throw new RangeError('Indiquez exactement deux grandeurs.')
 let v=voltage!==''&&voltage!=null?read(voltage,'V'):null
 let i=current!==''&&current!=null?read(current,'A'):null
 const r=resistance!==''&&resistance!=null?read(resistance,'Ω'):null
 const p=power!==''&&power!=null?read(power,'W'):null
 v??=r&&i?r*i:i?p/i:Math.sqrt(p*r)
 i??=r?v/r:p/v
 return {voltage:positive(v),current:positive(i),resistance:positive(v/i),power:positive(v*i)}
}
export function led(supply,forward,current){
 const drop=positive(read(supply,'V')-read(forward,'V'))
 const resistance=positive(drop/read(current,'A'))
 const scale=10**Math.floor(Math.log10(resistance))
 const standard=[1,1.2,1.5,1.8,2.2,2.7,3.3,3.9,4.7,5.6,6.8,8.2,10].map(n=>Number((n*scale).toPrecision(12))).find(n=>n>=resistance)
 return {resistance,standard,power:drop**2/resistance,standardPower:drop**2/standard}
}
export function divider(input,top,bottom){
 const r=read(bottom,'Ω')
 return read(input,'V')*r/(read(top,'Ω')+r)
}
export function network(values,unit,parallel){
 if(!values.length||!['Ω','F'].includes(unit)||typeof parallel!=='boolean')throw new RangeError('Réseau invalide')
 const inverse=parallel===(unit==='Ω')
 const total=values.map(v=>read(v,unit)).reduce((sum,n)=>sum+(inverse?1/n:n),0)
 return positive(inverse?1/total:total)
}
const colors=['noir','marron','rouge','orange','jaune','vert','bleu','violet','gris','blanc','or','argent']
const multipliers=['argent','or',...colors.slice(0,10)]
const tolerances={marron:1,rouge:2,vert:.5,bleu:.25,violet:.1,gris:.05,or:5,argent:10}
export function decodeBands(bands){
 const digits=bands.slice(0,-2).map(c=>colors.indexOf(c))
 const exponent=multipliers.indexOf(bands.at(-2))-2
 const tolerance=Object.hasOwn(tolerances,bands.at(-1))&&tolerances[bands.at(-1)]
 if(![2,3].includes(digits.length)||!digits[0]||digits.some(n=>n<0||n>9)||exponent< -2||!tolerance)throw new RangeError('Bandes incorrectes')
 return {resistance:Number(digits.join('')+'e'+exponent),tolerance}
}
export function encodeBands(value,tolerance=5,count=0,ppm=0){
 const n=read(value,'Ω')
 const tc={250:'noir',100:'marron',50:'rouge',15:'orange',25:'jaune',20:'vert',10:'bleu',5:'violet',1:'gris'}
 if(count===3&&tolerance!==20||count===6&&!tc[ppm]||![0,3,4,5,6].includes(count))throw new RangeError('Caractéristiques incomplètes')
 for(const size of count?[count>=5?3:2]:[2,3]){
  const exp=Math.floor(Math.log10(n))-size+1
  const digits=String(Math.round(n/10**exp))
  const band=Object.keys(tolerances).find(c=>tolerances[c]===tolerance)
  if(digits.length===size&&multipliers[exp+2]&&Number(digits+'e'+exp)===n&&(count===3||band))
   return [...digits.split('').map(d=>colors[d]),multipliers[exp+2],...(count===3?[]:[band]),...(count===6?[tc[ppm]]:[])]
 }
 throw new RangeError('Valeur non représentable avec ces bandes.')
}
