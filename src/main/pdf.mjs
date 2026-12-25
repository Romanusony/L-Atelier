import {inflateSync} from 'node:zlib'
import {micros,date} from './catalog.mjs'

// Aide à la saisie uniquement pour le texte directement lisible.
export function hints(data){
 if(typeof data!=='string'||data.length>15e6)return {}
 const raw=Buffer.from(data,'base64').toString('latin1')
 if(!raw.startsWith('%PDF-'))return {}
 let text='',left=4e6
 for(const m of raw.matchAll(/\bstream\r?\n([\s\S]*?)endstream/g)){
  const s=m[1]
  if((left-=s.length)<=0)break
  let body=s
  if(s[0]==='x'){
   try{body=inflateSync(Buffer.from(s,'latin1'),{maxOutputLength:left}).toString('latin1')}
   catch{continue}
   left-=body.length
  }
  text+=' '+Array.from(body.matchAll(/\(([^()]*)\)/g),x=>x[1]).join(' ')
 }
 const result={}
 const day=/(?:invoice date|date)\s*:?\s*(\d{4})[/-](\d\d)[/-](\d\d)/i.exec(text)
 const sum=/\b(?:grand total|total amount|amount due|total)\s*:?\s*(USD|EUR|GBP|CNY)?\s*[$€]?\s*(\d{1,6}(?:[.,]\d{1,6})?)(?![\d.,])/i.exec(text)
 try{if(day)result.issued=date(day.slice(1).join('-'))}catch{}
 if(sum){
  result.amount=micros(sum[2])
  if(sum[1])result.currency=sum[1].toUpperCase()
 }
 return result
}
