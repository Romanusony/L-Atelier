import {copyFile,mkdtemp,rename,rm} from 'node:fs/promises'
import {existsSync,createReadStream,createWriteStream} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {join,basename,resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
export async function backupDatabase(userData,target){
 const source=join(userData,'atelier.sqlite')
 if(!existsSync(source))throw Error('Base locale absente')
 if(resolve(target).toLowerCase()===resolve(source).toLowerCase()||!/(\.tar\.gz|\.tgz)$/i.test(target))throw Error('Destination incorrecte')
 const stage=await mkdtemp(join(userData,'.archive-'))
 try{
  const db=new DatabaseSync(source,{readOnly:true})
  try{db.prepare('VACUUM INTO ?').run(join(stage,'atelier.sqlite'))}finally{db.close()}
  const copy=join(stage,'atelier.sqlite')
  integrity(copy)
  await new Promise((resolve,reject)=>{
   const p=spawn('tar',['-a','-c','-f',target,'-C',stage,'atelier.sqlite'],{windowsHide:true})
   p.on('error',reject);p.on('close',code=>code?reject(Error('Archive impossible')):resolve())
  })
  const hash=createHash('sha256')
  for await(const chunk of createReadStream(copy))hash.update(chunk)
  const expected=hash.digest('hex')
  const extracted=createHash('sha256')
  const proc=spawn('tar',['-xOf',target,'atelier.sqlite'],{windowsHide:true,stdio:['ignore','pipe','ignore']})
  await Promise.all([pipeline(proc.stdout,extracted),new Promise((resolve,reject)=>{
   proc.on('error',reject);proc.on('close',code=>code?reject(Error('Archive illisible')):resolve())
  })])
  if(extracted.digest('hex')!==expected)throw Error('Copie non conforme')
 }finally{await rm(stage,{recursive:true,force:true})}
 let size=0
 const digest=createHash('sha256')
 for await(const chunk of createReadStream(target)){size+=chunk.length;digest.update(chunk)}
 return {path:target,name:basename(target),size,sha256:digest.digest('hex')}
}
export async function restoreDatabase(userData,archive){
 const staging=await mkdtemp(join(userData,'.restauration-'))
 try{return await restoreStaged(staging,archive,join(userData,'atelier.sqlite'))}
 finally{await rm(staging,{recursive:true,force:true})}
}
async function restoreStaged(staging,archive,current){
 const restored=join(staging,'atelier.sqlite')
 // Seul le contenu de la base est écrit, sans reprendre les chemins de l’archive.
 const p=spawn('tar',['-xOf',archive,'atelier.sqlite'],{windowsHide:true,stdio:['ignore','pipe','ignore']})
 await Promise.all([
  pipeline(p.stdout,createWriteStream(restored,{flags:'wx'})),
  new Promise((resolve,reject)=>{
   p.on('error',reject);p.on('close',code=>code?reject(Error('Archive invalide')):resolve())
  })
 ])
 integrity(restored)
 const {openStore}=await import('./store.mjs')
 const candidate=openStore(restored)
 try{candidate.snapshot()}finally{candidate.close()}
 const backup=current+'.avant-restauration-'+Date.now()
 if(existsSync(current))await copyFile(current,backup)
 await rename(restored,current)
 return {backup}
}
function integrity(restored){
 const check=new DatabaseSync(restored,{readOnly:true})
 try{
  if(!check.prepare('PRAGMA user_version').get().user_version)throw Error('Archive étrangère à L’Atelier')
  if(check.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Intégrité SQLite incorrecte')
  if(check.prepare('PRAGMA foreign_key_check').all().length)throw Error('Références SQLite incorrectes')
 }finally{check.close()}
}
