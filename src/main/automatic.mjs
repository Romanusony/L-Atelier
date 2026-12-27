import {mkdir,readdir,rename,rm,writeFile} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {backupDatabase} from './backup.mjs'

export function validBackup(v){
 return !!v&&typeof v.start==='boolean'&&typeof v.close==='boolean'&&
  Number.isInteger(v.minutes)&&v.minutes>=0&&v.minutes<=43200&&
  Number.isInteger(v.keep)&&v.keep>=1&&v.keep<=100
}
export function automatic(profile,preferences,notify=()=>{}){
 const dir=join(profile,'sauvegardes'),statusFile=join(profile,'derniere-archive.json')
 let last=null,error='',timer,chain=Promise.resolve()
 try{last=JSON.parse(readFileSync(statusFile,'utf8'))}catch{/* Première utilisation */}
 function status(){return {last,error}}
 function enqueue(task){
  const next=chain.then(task)
  chain=next.catch(()=>{})
  return next
 }
 async function create(destination){
  const info=await backupDatabase(profile,destination)
  last={date:new Date().toISOString(),name:info.name,sha256:info.sha256}
  await writeFile(statusFile,JSON.stringify(last))
  error=''
  notify(status())
  return info
 }
 function run(when){
  return enqueue(async()=>{
   const options=preferences()
   if(!validBackup(options)||!options[when])return
   await mkdir(dir,{recursive:true})
   const name='auto-'+Date.now()+'-'+randomUUID()+'.tar.gz'
   const temporary=join(dir,'.'+name)
   try{
    const info=await backupDatabase(profile,temporary)
    await rename(temporary,join(dir,name))
    last={date:new Date().toISOString(),name,sha256:info.sha256}
    await writeFile(statusFile,JSON.stringify(last))
    const previous=(await readdir(dir)).filter(n=>n!==name&&/^auto-\d{13}-[a-f0-9-]{36}\.tar\.gz$/.test(n)).sort().reverse()
    for(const n of previous.slice(options.keep-1))await rm(join(dir,n))
    error=''
   }finally{await rm(temporary,{force:true})}
  }).catch(()=>{error='Échec de la sauvegarde automatique ou de la rotation. Vérifiez le disque.'}).finally(()=>notify(status()))
 }
 function schedule(){
  clearInterval(timer)
  const options=preferences()
  if(validBackup(options)&&options.minutes)timer=setInterval(()=>run('minutes'),options.minutes*60000)
  timer?.unref()
 }
 return {status,enqueue,manual:path=>enqueue(()=>create(path)),run,schedule,stop:()=>clearInterval(timer)}
}
