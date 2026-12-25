// Pas nominaux des séries JST en mm. Un pas seul ne suffit pas à identifier la série.
export const pitches={XH:'2,50',PH:'2,00',SH:'1,00',GH:'1,25',VH:'3,96',RCY:'2,50'}
export function connector(part){
 const a=part.attributes||{}
 const text=[part.mpn,part.footprint,part.name,part.value,part.specs].filter(Boolean).join(' ').toUpperCase()
 const header=/(?:^|[^A-Z0-9])([BS])(?:M|R)?(\d{1,2})[BP][-_ ]+(XH|PH|SH|GH|VH|SRSS|GHS)/.exec(text)
 const housing=/(?:^|[^A-Z0-9])(XH|PH|SH|GH|VH)R[-_ ]?0?(\d{1,2})(?:V|S|P|$|\b)/.exec(text)
 const family=header?.[3]
 const series=a['Série JST']||({SRSS:'SH',GHS:'GH'})[family]||family||housing?.[1]||/JST[-_ ]*(XH|PH|SH|GH|VH|RCY)/.exec(text)?.[1]||
  (/\b(?:SYR-02T|SYP-02T)/.test(text)?'RCY':'')
 if(!Object.hasOwn(pitches,series))return null
 const count=a['Nombre de contacts']||header?.[2]||/1X0?(\d{1,2})(?!\d)/.exec(text)?.[1]||
  /(?:^|[\s_-])(\d{1,2})\s*(?:PINS?|P|VOIES?|BROCHES?|CONTACTS?)\b/.exec(text)?.[1]||housing?.[2]||(series==='RCY'?2:0)
 const n=Number(String(count).trim().replace(/\s*(?:p|pins?|broches?|contacts?|voies?)$/i,''))
 const female=a.Genre?/femelle|female|boîtier|prise/i.test(a.Genre):!header&&(/(?:XHR|PHR|VHR|GHR|SHR)-|FEMELLE|HOUSING|SYR-/.test(text))
 return {series,pitch:pitches[series],pins:Number.isInteger(n)&&n>0&&n<=40?n:0,female}
}

const box=(x,y,w,h,fill,r=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
export function connectorDrawing({series,pins,female},smd){
 const red=series==='RCY',compact=series==='SH'||series==='GH'
 const shell=red?'#df4538':'#f5f2e7',side=red?'#982828':'#a0a9ac',rim=red?'#f9785c':'#d6d9d4'
 const step=Math.min(70/(pins||3),{SH:10,GH:12,PH:14,XH:17,VH:21,RCY:20}[series])
 const w=Math.max(36,step*(pins||3)+12),x=48-w/2
 const y=compact?23:series==='VH'?12:17,h=compact?22:series==='VH'?37:30
 const metal='#bdc9ce',dark='#34424a'
 let svg='<g stroke="#66747c" stroke-width="1.2">'+box(x,y,w,h+6,side,3)+box(x,y,w,h,shell,3)+'</g>'
 if(!female){
  svg+=box(x+4,y+4,w-8,h-8,side)+box(x+5,y+7,w-10,h-12,'#63737a')
  if(smd)svg+=box(x-5,y+6,6,h-6,metal)+box(x+w-1,y+6,6,h-6,metal)
 }
 const lock=series==='GH'||red||series==='VH'
 const latch=lock?20:series==='XH'?16:12
 svg+=box(48-latch/2,y-(lock?6:3),latch,lock?11:7,side)+box(49-latch/2,y-(lock?5:2),latch-2,lock?7:4,rim)
 if(lock)svg+=box(42,y-3,12,3,dark)
 if(series==='XH'||series==='PH')for(const edge of [x+1,x+w-5])svg+=box(edge,y+3,4,h-6,rim)
 for(let i=0;i<pins;i++){
  const cx=48+(i-(pins-1)/2)*step,d=step*.54
  svg+='<g class="contact">'
  if(female){
   svg+=box(cx-d*.68,y+6,d*1.36,h-10,side)+box(cx-d*.5,y+8,d,h-14,dark)+box(cx-d*.32,y+h-10,d*.64,3,metal)
  }else{
   svg+=box(cx-d*.36,y+h*.38,d*.72,h*.42,dark)+box(cx-d*.28,y+h*.33,d*.56,h*.41,'#f3d288')+box(cx-d*.28,y+h*.33,d*.56,3,'#fff6d8')
   if(!red)svg+=box(cx-d*.22,y+h+6,d*.44,smd?5:11,metal)
  }
  svg+='</g>'
 }
 if(!pins)svg+='<text x="48" y="39" text-anchor="middle" fill="'+(female?dark:shell)+'" font-size="16">?</text>'
 return svg
}
