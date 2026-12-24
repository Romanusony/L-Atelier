import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {createHash} from 'node:crypto'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {updates,newer} from '../src/main/updates.mjs'

test('SemVer stable, préversions et métadonnées',()=>{
 assert(newer('0.10.0','0.9.9'))
 assert(!newer('0.10.0-beta.2','0.9.9'))
 assert(!newer('1.0.0+build.2','1.0.0'))
 assert(!newer('0.1.0','0.2.0'))
 assert.throws(()=>newer('1.x','0.1.0'))
})
function fixture(t,automatic=false){
 const dir=mkdtempSync(join(tmpdir(),'atelier-update-'))
 t.after(()=>rmSync(dir,{recursive:true}))
 const file=join(dir,'fictif.bin')
 const sha512=createHash('sha512').update('essai').digest('base64')
 const engine=new EventEmitter()
 engine.checkForUpdates=async()=>({updateInfo:{version:'0.2.0',releaseNotes:'Test local',files:[{url:'atelier.exe',sha512}]}})
 engine.downloadUpdate=async()=>{
  engine.emit('download-progress',{percent:43})
  writeFileSync(file,'essai')
  return [file]
 }
 engine.quitAndInstall=(...args)=>{engine.installed=args}
 const states=[]
 if(automatic)writeFileSync(join(dir,'mises-a-jour-autorisees'),'automatique')
 const run=updates(engine,'0.1.0',s=>states.push(s),automatic?dir:undefined)
 return {file,run,engine,states,dir}
}
test('Erreur réseau sans fuite, nouvelle tentative, progression et installation confirmée',async t=>{
 const {run,engine,states}=fixture(t)
 const check=engine.checkForUpdates
 engine.checkForUpdates=async()=>{throw Error('adresse-fictive')}
 const failure=await run('check')
 assert.equal(failure.phase,'error')
 assert(!failure.message.includes('adresse-fictive'))
 engine.checkForUpdates=check
 assert.equal((await run('check')).notes,'Test local')
 assert.equal(engine.autoDownload,false)
 assert.equal(engine.autoInstallOnAppQuit,false)
 assert.equal((await run('download')).phase,'ready')
 assert(states.some(s=>s.progress===43))
 await run('install')
 assert(!engine.installed)
 await run('install',true)
 assert(engine.installed)
})
test('Fichier modifié après téléchargement, installation bloquée',async t=>{
 const {file,run,engine}=fixture(t)
 await run('check')
 await run('download')
 writeFileSync(file,'altéré')
 assert.equal((await run('install',true)).phase,'error')
 assert(!engine.installed)
})


test('Canal automatique, contrôle puis installation silencieuse à la fermeture',async t=>{
 const {run,engine}=fixture(t,true)
 assert.equal((await run('scheduled')).phase,'ready')
 assert(!engine.installed)
 await run('closing')
 assert.deepEqual(engine.installed,[true,false])
})
test('Le choix manuel persiste et interdit les téléchargements planifiés',async t=>{
 const {run,engine,dir}=fixture(t,true)
 await run('automatic',false)
 const restart=updates(engine,'0.1.0',()=>{},dir)
 assert.equal((await restart('scheduled')).phase,'idle')
 assert.equal((await restart('check')).phase,'available')
 await restart('download')
 await restart('closing')
 assert(!engine.installed)
 await restart('automatic',true)
 assert.equal((await updates(engine,'0.1.0',()=>{},dir)('state')).automatic,true)
})
test('Aucune installation automatique en cas d’altération, de préversion ou de retour arrière',async t=>{
 const {run,engine,file}=fixture(t,true)
 await run('scheduled')
 writeFileSync(file,'altéré')
 assert.equal((await run('closing')).phase,'error')
 for(const version of ['0.0.1','0.1.0','0.2.0-beta.1']){
  engine.checkForUpdates=async()=>({updateInfo:{version}})
  assert.equal((await run('scheduled')).phase,'current')
 }
 assert(!engine.installed)
})

test('Aucune connexion planifiée sans consentement',t=>{
 const {engine,dir}=fixture(t)
 const run=updates(engine,'1.0.0',()=>{},dir)
 assert.equal(run instanceof Function,true)
 return run('scheduled').then(state=>assert.equal(state.phase,'idle'))
})
