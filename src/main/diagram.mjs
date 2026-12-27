export function diagram(lines,{reverse=false,intensity=2,mode='statique'}={}){
 if(![1,2,3].includes(intensity)||!['masqué','statique','animé'].includes(mode))throw new RangeError('Affichage invalide')
 const components=lines.filter(l=>l.assembly!=='absent').map((l,i)=>{
  const row=Math.floor(i/4),col=row%2?3-i%4:i%4
  return {x:110+180*col,y:110+140*row,label:l.designators||l.label,id:l.id,part_id:l.part_id}
 })
 const route=reverse?[...components].reverse():components
 const start=[{x:32,y:110}],end=[{x:route.at(-1)?.x??110,y:components.at(-1)?.y+65||175}]
 const points=reverse?[{x:route[0]?.x??110,y:route[0]?.y+65||175},...route,...start]:[...start,...route,...end]
 return {components,path:points.map(({x,y},i)=>(i?'L':'M')+x+' '+y).join(' '),
  height:(components.at(-1)?.y??110)+100,visible:mode!=='masqué',animate:mode==='animé',duration:1.6/intensity,width:2+intensity*2,
  color:['#7bdcff','#ffe176','#ff917c'][intensity-1],
  notice:'Illustration uniquement. Pistes et positions fictives, sans simulation électrique ni mesure de courant.'}
}
