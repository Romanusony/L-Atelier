// QR version 1-L, mode octets, masque 0. Le contenu est limité aux identifiants locaux.
export function scan(raw){
 const m=/^AT([PE])([1-9]\d{0,9})$/.exec(raw.trim().toUpperCase())
 if(!m||Number(m[2])>1e9)throw new RangeError('Code inconnu. Saisissez ATP ou ATE suivi du numéro.')
 return {part:m[1]==='P',id:Number(m[2])}
}
function product(a,b){
 let v=0
 while(b){
  if(b&1)v^=a
  a=(a<<1)^((a&128)?0x11d:0)
  b>>=1
 }
 return v
}
export function qr(code){
 scan(code)
 if(!/^AT[PE]\d+$/.test(code))throw new RangeError('Identifiant invalide')
 const bytes=[],bits=(n,size)=>n.toString(2).padStart(size,'0')
 const data='0100'+bits(code.length,8)+[...code].map(c=>bits(c.charCodeAt(0),8)).join('')+'0000'
 for(let i=0;i<data.length;i+=8)bytes.push(parseInt(data.slice(i,i+8),2))
 for(let i=0;bytes.length<19;i++)bytes.push(i%2?17:236)
 const ecc=Array(7).fill(0)
 for(const byte of bytes){
  const first=ecc.shift()^byte
  ecc.push(0)
  ;[127,122,154,164,11,68,117].forEach((n,i)=>ecc[i]^=product(first,n))
 }
 const stream=[...bytes,...ecc].map(v=>bits(v,8)).join('')
 const matrix=Array.from({length:21},()=>Array(21).fill(null))
 function set(x,y,b){if(x>=0&&y>=0&&x<21&&y<21)matrix[y][x]=Number(b)}
 for(let i=0;i<21;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const [x,y] of [[3,3],[17,3],[3,17]])
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const d=Math.max(Math.abs(i),Math.abs(j))
   set(x+i,y+j,d!==4&&d!==2)
  }
 for(let i=0;i<15;i++){
  const bit=(0x77c4>>i)&1
  if(i<8)set(8,i<6?i:i+1,bit)
  else set(i===8?7:14-i,8,bit)
  if(i<8)set(20-i,8,bit)
  else set(8,i+6,bit)
 }
 set(8,13,1)
 let pos=0,up=true
 for(let x=20;x>=1;x-=2){
  if(x===6)x--
  for(let j=0;j<21;j++)for(const col of [x,x-1]){
   const y=up?20-j:j
   if(matrix[y][col]===null)set(col,y,Number(stream[pos++])^Number((col+y)%2===0))
  }
  up=!up
 }
 if(pos!==208)throw Error('QR indisponible')
 return matrix
}
