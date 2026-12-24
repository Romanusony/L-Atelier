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
function fixture(t){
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
 engine.quitAndInstall=()=>{engine.installed=true}
 const states=[]
 const run=updates(engine,'0.1.0',s=>states.push(s))
 return {file,run,engine,states}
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

import {privateUpdates,vault} from '../src/main/private-access.mjs'

test('Accès privé facultatif, oubli et absence de secret dans les notifications',async()=>{
 const events=[]
 let saved=null
 const store={read:async()=>saved,save:async v=>{saved=v},forget:async()=>{saved=null}}
 const createEngine=token=>{
  const e=new EventEmitter()
  e.checkForUpdates=async()=>{throw Error(token)}
  return e
 }
 const opts={store,createEngine,current:'0.0.1',notify:s=>events.push(s)}
 const {command,configure}=await privateUpdates(opts)
 assert.equal((await command('state')).access,'empty')
 assert.equal(await configure('save','exemple-inexistant'),'')
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal((await command('state')).phase,'error')
 assert(!JSON.stringify(events).includes('exemple-inexistant'))
 assert(await configure('forget',false))
 assert.equal(await configure('forget',true),'')
 assert.equal(saved,null)
 assert.equal((await command('check')).access,'empty')
 const demo=await privateUpdates({...opts,store:null})
 assert(await demo.configure('save','essai'))
 assert.equal(saved,null)
})
test('Coffre indisponible ou format incorrect, aucun repli en clair',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'atelier-coffre-'))
 t.after(()=>rmSync(dir,{recursive:true}))
 const store=vault(dir,{isAsyncEncryptionAvailable:async()=>false})
 await assert.rejects(store.save('fictif'),/Format/)
 await assert.rejects(store.save('github_'+'pat_'+'test'.repeat(6)),/Protection/)
 assert.equal(await store.read(),null)
})
