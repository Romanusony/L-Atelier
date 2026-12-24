import semver from 'semver'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'

export function newer(next,current){
 if(!semver.valid(next)||!semver.valid(current))throw Error('Version invalide')
 return !semver.prerelease(next)&&semver.gt(next,current)
}
async function verify(file,expected){
 const hash=createHash('sha512')
 for await(const chunk of createReadStream(file))hash.update(chunk)
 if(hash.digest('base64')!==expected)throw Error('Intégrité incorrecte')
}
export function updates(engine,current,notify,disabled=''){
 let state={current,phase:'idle',message:disabled||'Prêt à vérifier les mises à jour.'}
 let busy=false,file,sha
 function send(changes){
  state={...state,...changes}
  notify(state)
 }
 function error(err){
  const msg=String(err?.code)+' '+String(err?.message)
  const message=/sha|checksum|signature|intégrité/i.test(msg)?'Intégrité ou signature incorrecte. Installation bloquée.':
   /401|403|404|LATEST_VERSION|CHANNEL_FILE/.test(msg)?'Accès à la Release privée refusé ou fichiers absents.':
   'Mise à jour impossible. Vérifiez la connexion et réessayez.'
  send({phase:'error',message})
 }
 if(engine){
  engine.autoDownload=false
  engine.autoInstallOnAppQuit=false
  engine.allowPrerelease=false
  engine.allowDowngrade=false
  engine.disableWebInstaller=true
  engine.disableDifferentialDownload=true
  engine.logger=null
  engine.on('error',error)
  engine.on('download-progress',p=>send({progress:Math.round(p.percent)}))
 }
 return async function command(action,confirmed=false){
  if(!engine||busy||action==='state')return state
  busy=true
  try{
   if(action==='check'&&state.phase!=='ready'){
    send({phase:'checking',message:'Vérification en cours…',version:'',notes:'',progress:0})
    const result=await engine.checkForUpdates()
    const info=result.updateInfo
    if(!newer(info.version,current)||result.isUpdateAvailable===false){
     send({phase:'current',message:'Votre version est à jour.'})
    }else{
     sha=info.files.find(f=>/\.exe$/i.test(f.url))?.sha512
     if(!sha||!/^([A-Za-z0-9+/]{86}==)$/.test(sha))throw Error('SHA-512 absent')
     send({phase:'available',message:'Nouvelle version disponible',version:info.version,notes:typeof info.releaseNotes==='string'?info.releaseNotes:'Aucune note fournie.'})
    }
   }else if(action==='download'&&state.phase==='available'){
    send({phase:'downloading',message:'Téléchargement en cours…'})
    ;[file]=await engine.downloadUpdate()
    await verify(file,sha)
    send({phase:'ready',message:'Mise à jour prête à installer.'})
   }else if(action==='install'&&state.phase==='ready'&&confirmed===true){
    send({phase:'installing',message:'Installation et redémarrage…'})
    await verify(file,sha)
    engine.quitAndInstall(false,true)
   }
  }catch(err){error(err)}
  finally{busy=false}
  return state
 }
}
