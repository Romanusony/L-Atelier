import {readFile,writeFile,rename,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {updates} from './updates.mjs'

export function vault(dir,storage){
 const file=join(dir,'acces-releases.bin')
 return {
  async read(){
   let bytes
   try{bytes=await readFile(file)}
   catch(error){if(error.code==='ENOENT')return null;throw error}
   const {result}=await storage.decryptStringAsync(bytes)
   if(!result)throw Error('Accès illisible')
   return result
  },
  async save(value){
   if(typeof value!=='string'||!/^github_pat_[A-Za-z0-9_]{20,220}$/.test(value))throw Error('Format invalide')
   if(!await storage.isAsyncEncryptionAvailable())throw Error('Protection indisponible')
   const encrypted=await storage.encryptStringAsync(value)
   if(!encrypted.length)throw Error('Protection indisponible')
   const tmp=file+'.'+randomUUID()
   await writeFile(tmp,encrypted,{flag:'wx',mode:0o600})
   try{await rename(tmp,file)}
   catch(error){await unlink(tmp);throw error}
  },
  async forget(){
   try{await unlink(file)}catch(error){if(error.code!=='ENOENT')throw error}
  }
 }
}

export async function privateUpdates({current,notify,createEngine,store,external}){
 let mode='off',run,changing=false
 function present(state){return {...state,access:mode}}
 function activate(token,access,message){
  const engine=token?createEngine(token):null
  mode=access
  run=updates(engine,current,state=>notify(present(state)),message)
 }
 if(!store)activate(null,'off','Disponible dans la version Windows installée.')
 else if(external)activate(external,'external')
 else{
  try{
   const token=await store.read()
   if(token)activate(token,'saved')
   else activate(null,'empty','Accès privé non configuré. Le travail hors ligne reste disponible.')
  }catch{activate(null,'broken','Accès local illisible. Remplacez-le ou supprimez-le.')}
 }
 async function command(action,confirmed){
  return present(await run(changing?'state':action,confirmed))
 }
 async function configure(action,value){
  const unavailable='Modification indisponible. Réessayez après la mise à jour.'
  if(changing||!store||external)return unavailable
  changing=true
  try{
   const {phase}=await run('state')
   if(['checking','downloading','installing'].includes(phase))return unavailable
   if(action==='forget'&&value===true){
    await store.forget()
    activate(null,'empty','Accès privé supprimé sur cet appareil.')
   }else if(action==='save'){
    await store.save(value)
    activate(value,'saved')
   }else return 'Action invalide.'
   notify(present(await run('state')))
   if(mode==='saved')void run('check')
   return ''
  }catch{return 'Modification impossible. Vérifiez le jeton à granularité fine et la protection Windows.'}
  finally{changing=false}
 }
 return {command,configure}
}
