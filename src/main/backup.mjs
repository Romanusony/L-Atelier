import {copyFile,readFile,mkdir,writeFile,rename} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {join,basename} from 'node:path'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
export async function backupDatabase(userData,target){
 const source=join(userData,'atelier.sqlite')
 if(!existsSync(source))throw Error('Base locale absente')
 await new Promise((resolve,reject)=>{
  const p=spawn('tar',['-a','-c','-f',target,'-C',userData,'atelier.sqlite'],{windowsHide:true})
  p.on('error',reject);p.on('close',code=>code?reject(Error('Archive impossible')):resolve())
 })
 const bytes=await readFile(target)
 return {path:target,name:basename(target),size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
}
export async function restoreDatabase(userData,archive){
 const staging=join(userData,'.restauration-'+Date.now()), current=join(userData,'atelier.sqlite')
 await mkdir(staging,{recursive:true})
 await new Promise((resolve,reject)=>{
  const p=spawn('tar',['-a','-x','-f',archive,'-C',staging],{windowsHide:true})
  p.on('error',reject);p.on('close',code=>code?reject(Error('Archive invalide')):resolve())
 })
 const restored=join(staging,'atelier.sqlite')
 if(!existsSync(restored))throw Error('Archive sans base locale')
 const check=new DatabaseSync(restored,{readOnly:true})
 try{
  if(check.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Intégrité SQLite incorrecte')
  if(check.prepare('PRAGMA foreign_key_check').all().length)throw Error('Références SQLite incorrectes')
 }finally{check.close()}
 const backup=current+'.avant-restauration-'+Date.now()
 if(existsSync(current))await copyFile(current,backup)
 await copyFile(restored,current)
 return {backup}
}
