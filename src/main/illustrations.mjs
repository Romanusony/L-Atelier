import {connector,connectorDrawing} from './connectors.mjs'
import {encodeBands} from './calculators.mjs'
import {standard,canonical} from './components.mjs'

const metal='#b7c8c9',ink='#263b41',gold='#ecb74a',green='#26876f',red='#ed634e',blue='#397ca7'
const rect=(x,y,w,h,fill,r=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const dot=(cx,cy,r,fill)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const leads=n=>repeat(n,i=>rect(46-(n-1)*7+14*i,39,4,27,metal))
const chip=(n,square=false)=>{
 const row=repeat(n,i=>rect(25+i*46/(n-1),4,4,64,metal))
 return row+(square?'<g transform="rotate(90 48 36)">'+row+'</g>':'')+
  rect(23,square?11:18,50,square?50:36,ink,4)+dot(27,26,3,metal)+rect(35,34,26,4,'#60777c')
}
const paint={noir:'#151618',marron:'#803d23',rouge:'#ed352e',orange:'#f8881f',jaune:'#ffdc36',vert:'#11ab65',bleu:'#1768fc',violet:'#9048d9',gris:'#848892',blanc:'#fff',or:'#c49724',argent:'#b7bdc3'}
export function bands(part){
 const a=part.attributes||{}
 const count=Number(a.Bandes||0),ppm=Number(a['Coefficient (ppm/K)'])
 const tolerance=Number((a.Tolérance||'').replace(/[±%\s]/g,'').replace(',','.'))
 if((!tolerance&&count!==3)||a.Bandes&&!count||a['Coefficient (ppm/K)']&&!ppm)return []
 try{return encodeBands(a['Valeur (Ω)']||part.value||part.si,tolerance||20,count|| (ppm?6:tolerance===20?3:0),ppm)}
 catch{return []}
}
export function visibleBands(part){
 const a=part.attributes||{}
 const value=a['Valeur (Ω)']||part.value||part.si||part.name?.replace(/^r[ée]sistance\s+/i,'')
 if(part.mounting==='smd')return []
 const full=bands({...part,value})
 if(full.length||a.Tolérance?.trim()||a['Coefficient (ppm/K)'])return full
 // Seuls les chiffres et le multiplicateur sont connus. Ne pas attribuer une tolérance.
 try{
  const count=Number(a.Bandes||0)
  if(![0,4,5].includes(count))return []
  const digits=encodeBands(value,5,count).slice(0,-1)
  return [...digits,'?']
 }catch{return []}
}
function drawing(i,smd,part){
 const a=part.attributes||{}
 const led=(a.Couleur||part.name?.replace(/^LED\s+/i,'')||'').toLowerCase().split(' ')[0].replace(/^blanche$/,'blanc').replace(/^(bleu|vert|violet)(te|e)$/,'$1')
 const rgb=['rgb','rvb'].includes(led)
 const color=rgb?'url(#rgb)':Object.hasOwn(paint,led)?paint[led]:metal
 const gradient=rgb?'<linearGradient id="rgb"><stop stop-color="#f33"/><stop offset=".5" stop-color="#0e6"/><stop offset="1" stop-color="#16f"/></linearGradient>':''
 const mark=a['Marquage CMS']
 const polarized=!/^non/i.test(a.Polarité||'')&&/^(oui|polarisé|[+-])|tantale|électrolytique/i.test([a.Polarité,a.Technologie].join(' '))

 const body=(color,w=50)=>rect(48-w/2,22,w,28,color,5)
 const axial=rect(2,34,92,4,metal)
 const pad=rect(13,20,70,32,metal,4)
 const board=rect(9,8,78,56,green,5)+repeat(9,j=>dot(16+8*j,14,2,gold)+dot(16+8*j,58,2,gold))
 const tab=rect(32,5,32,28,metal)+dot(48,13,5,ink)
 switch(i){
 case 0:{
  if(smd)return pad+body(ink,48)+(/^[A-Za-z0-9]{1,5}$/.test(mark||'')?'<text x="48" y="41" text-anchor="middle" fill="white" font-size="14">'+mark+'</text>':'')
  const code=visibleBands(part)
  const base=axial+rect(9,19,78,34,'#ebcc97',10)
  const gap=code.length===6?9:code.length===5?11:14
  return base+code.map((c,j)=>{
   const x=17+j*gap+(j>=code.length-(code.length===6?2:1)&&code.length>3?7:0)
   return c==='?'?'<text x="'+(x+4)+'" y="43" text-anchor="middle" font-size="21" font-weight="bold" fill="#534638">?</text>':rect(x,19,8,34,paint[c],1)
  }).join('')
 }
 case 1:return (smd?pad+body('#cf9858',42):leads(2)+rect(29,8,38,44,blue,7)+rect(32,8,32,6,metal))+
  (polarized?rect(53,23,10,26,ink)+rect(54,34,8,3,'white'):'')
 case 2:return chip(8,smd)
 case 3:return board+rect(2,26,20,20,metal)+rect(35,20,31,31,ink)+dot(41,26,2,metal)+rect(70,23,12,25,gold)
 case 4:return board+rect(13,12,70,48,ink)+rect(17,16,62,40,'#81d6d4')+'<path d="M22 40h12l6-14 8 21 6-10h18" stroke="#226572" fill="none" stroke-width="3"/>'
 case 5:return (smd?pad:axial)+body(ink)+rect(58,22,7,28,metal)
 case 6:return gradient+(smd?pad+body('#e1ded1')+dot(48,36,13,ink)+dot(48,36,11,color):leads(rgb?4:2)+
  '<path fill="'+color+'" stroke="#74858a" d="M30 43V25a18 18 0 0 1 36 0v18Z"/>'+rect(26,41,44,6,color)+rect(37,15,5,15,'#ffffffaa',3))
 case 7:return smd?rect(45,9,7,17,metal)+rect(28,38,7,24,metal)+rect(61,38,7,24,metal)+body(ink):
  leads(3)+rect(27,10,42,36,ink,10)+rect(27,31,42,15,'#40535a')
 case 8:return chip(5,smd)
 case 9:return board+dot(48,36,19,metal)+dot(48,36,14,ink)+repeat(3,j=>rect(40,29+j*6,16,2,metal))
 case 10:{
  const jst=connector(part)
  if(jst)return connectorDrawing(jst,smd||(!part.mounting&&['SH','GH'].includes(jst.series)))
  const n=Number(a['Nombre de contacts'])||6
  const pins=Number.isInteger(n)&&n>0&&n<=40?n:6
  return repeat(pins,j=>rect(12+(j+.25)*72/pins,8,36/pins,54,gold))+rect(10,26,76,19,ink)
 }
 case 11:return axial+repeat(7,j=>rect(17+9*j,19,8,34,j%2?'#b86438':'#de8943',4))
 case 12:return leads(2)+body(ink)+rect(28,18,40,14,metal)+rect(36,7,24,16,red,5)
 case 13:return board+rect(18,21,30,30,ink)+dot(67,36,13,gold)+dot(67,36,7,ink)
 case 14:return leads(4)+rect(17,9,62,44,blue,5)+rect(24,18,34,5,'white')+rect(24,28,19,3,metal)
 case 15:return (smd?rect(30,7,36,18,metal):tab)+leads(3)+body(ink)
 case 16:return axial+body('#b6dadd')+rect(20,33,56,5,ink)+rect(14,20,16,32,metal)+rect(66,20,16,32,metal)
 case 17:return [red,blue,gold].map((c,j)=>`<path d="M12 ${22+j*14}q16 -25 36 0t36 0" fill="none" stroke="${c}" stroke-width="7"/>`).join('')
 case 18:return rect(5,6,86,60,'#854426',4)+repeat(6,y=>
  rect(8,9+y*9.5,80,7,'#e49c57')+repeat(9,x=>dot(12+x*9,12.5+y*9.5,2.4,ink)))
 case 19:return leads(3)+dot(48,30,23,blue)+dot(48,30,15,metal)+rect(46,17,4,26,ink)
 case 20:return rect(15,16,63,40,ink)+rect(78,26,6,20,metal)+rect(16,16,19,40,gold)+rect(20,34,11,3,ink)+rect(24,30,3,11,ink)
 case 22:return leads(2)+dot(48,29,23,'#d78436')
 default:return rect(18,22,60,37,'#bc804b')+rect(14,14,68,14,'#e2af6c')+rect(36,34,24,10,'#fff2d6')
 }
}
export function illustration(category,mounting='',technology='',part={}){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72">'+drawing(canonical(category)==='Condensateurs'&&mounting!=='smd'&&/c[eé]ramique/i.test(technology)?22:standard.indexOf(canonical(category)),mounting==='smd',part)+'</svg>'
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
export function partImage(part,categories=[]){
 return part.photo||categories.find(c=>c.name===part.category)?.image||illustration(part.category,part.mounting,part.attributes?.Technologie,part)
}
