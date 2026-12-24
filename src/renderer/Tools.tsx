import {useState} from 'react'
import {led,circuit,divider,network,encodeBands,decodeBands} from '../main/calculators.mjs'
import {parseSI,formatSI,type Unit} from '../main/units.mjs'
const colors:Record<string,string>={noir:'#151515',marron:'#884120',rouge:'#cf3424',orange:'#f58323',jaune:'#ffe14b',vert:'#199752',bleu:'#265ecf',violet:'#9146bb',gris:'#959595',blanc:'#fff',or:'#c49724',argent:'#ccc'}
const entries=[
 ['Alimentation (V)','Tension directe (V)','Courant (A)'],
 ['Tension (V)','Courant (A)','Résistance (Ω)','Puissance (W)'],
 ['Entrée (V)','R1 (Ω)','R2 (Ω)'],
 ['Résistances séparées par ;'],['Capacités séparées par ;'],
 ['Valeur (Ω)','Tolérance (%)'],['Bandes séparées par des espaces'],['Valeur avec unité']
]
const samples=[['5','2','10mA'],['5V','','1k',''],['5','1k','1k'],['1k ; 4k7'],['100n ; 1µF'],['4k7','5'],['jaune violet rouge or'],['100nF']]
const titles=['Résistance pour LED','Loi d’Ohm et puissance','Pont diviseur','Résistances en série et parallèle','Condensateurs en série et parallèle','Valeur vers anneaux','Anneaux vers valeur','Convertisseur']
const explicit=(s:string,u:Unit)=>/^\d+([.,]\d+)?$/.test(s)?s+u:s
function calculate(k:number,input:string[],unit:Unit){
 const [a,b,c,d]=input.map(s=>s.trim())
 const out=formatSI
 if(k===0){
 const r=led(explicit(a,'V'),explicit(b,'V'),explicit(c,'A'))
 return 'Calcul · '+out(r.resistance,'Ω')+' et '+out(r.power,'W')+'\nSérie E12 · '+out(r.standard,'Ω')+' et '+out(r.standardPower,'W')
 }
 if(k===1){
 const r=circuit({voltage:explicit(a,'V'),current:explicit(b,'A'),resistance:c,power:explicit(d,'W')})
 return [out(r.voltage,'V'),out(r.current,'A'),out(r.resistance,'Ω'),out(r.power,'W')].join(' · ')
 }
 if(k===2)return 'Sortie à vide · '+out(divider(explicit(a,'V'),b,c),'V')
 if(k===3||k===4){
 const dim=k===3?'Ω':'F'
 const values=a.split(';').map(s=>s.trim())
 return 'Série · '+out(network(values,dim,false),dim)+'\nParallèle · '+out(network(values,dim,true),dim)
 }
 if(k===5||k===6){
 const bands=k===5?encodeBands(a,Number(b.replace(',','.'))):a.toLowerCase().split(/\s+/)
 const r=decodeBands(bands)
 return <><div className="bands">{bands.map((s,i)=><i key={i} style={{background:colors[s]}}/>)}</div>{bands.join(' · ')}<br/>{out(r.resistance,'Ω')} ± {r.tolerance} %</>
 }
 const n=parseSI(a,unit).value
 return ['p','n','µ','m','','k','M','G'].flatMap(p=>{try{return [out(n,unit,p)]}catch{return []}}).join('\n')
}
export function Tools(){
 const [k,select]=useState(0),[result,set]=useState<React.ReactNode>()
 return <div className="grid"><section>{titles.map((s,i)=><button className="row" key={s} aria-pressed={i===k} onClick={()=>{select(i);set(null)}}>{s}</button>)}</section>
 <section key={k}><h2>{titles[k]}</h2><p>{k===1?'Remplissez deux champs et laissez les deux autres vides.':'Les notations 4k7, 100n ou 10mA sont acceptées selon la grandeur.'}</p>
 <form onChange={()=>set(null)} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);try{set(calculate(k,f.getAll('x') as string[],f.get('unit') as Unit))}catch(e){set((e as Error).message)}}}>
 {entries[k].map((s,i)=><label key={s}>{s}<input name="x" required={k!==1} placeholder={samples[k][i]}/></label>)}
 {k===7&&<label>Grandeur<select name="unit">{['F','Ω','H','V','A','W','Hz'].map(u=><option key={u}>{u}</option>)}</select></label>}
 <button className="primary">Calculer</button></form>{result&&<div className="recognized" aria-live="polite">{result}</div>}</section></div>
}
