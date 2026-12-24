import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'

test('Archives indépendantes et maintien de la mise à jour après échec',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'atelier-versions-'))
 t.after(()=>rmSync(cwd,{recursive:true,force:true}))
 const run=(...args)=>spawnSync(process.execPath,[resolve('scripts/check-release.mjs'),...args],{cwd,env:{...process.env,GITHUB_REF_TYPE:''}}).status
 const select=version=>writeFileSync(join(cwd,'package.json'),JSON.stringify({version}))
 function stage(version){
  select(version)
  const dir=join(cwd,'release','v'+version)
  mkdirSync(dir,{recursive:true})
  const name='Atelier-'+version+'-x64.exe'
  const sha=createHash('sha512').update(version).digest('base64')
  writeFileSync(join(dir,name),version)
  writeFileSync(join(dir,name+'.blockmap'),'test')
  writeFileSync(join(dir,'latest.yml'),['version: '+version,'path: '+name,'sha512: '+sha,'files:','  - url: '+name,'    sha512: '+sha,'releaseNotes: Test'].join('\n'))
  return join(dir,name)
 }
 const first=stage('0.1.0')
 assert.equal(run(),0)
 assert.notEqual(run('--before'),0)
 const second=stage('0.2.0')
 assert.equal(run('--archive-only'),0)
 assert.match(readFileSync(join(cwd,'release','mise-a-jour','latest.yml'),'utf8'),/version: 0.1.0/)
 writeFileSync(second,'erreur')
 assert.notEqual(run(),0)
 const current=()=>readFileSync(join(cwd,'release','mise-a-jour','latest.yml'),'utf8')
 assert.match(current(),/version: 0.1.0/)
 writeFileSync(second,'0.2.0')
 assert.equal(run(),0)
 select('0.1.0')
 assert.notEqual(run(),0)
 assert.match(current(),/version: 0.2.0/)
 assert.equal(readFileSync(first,'utf8'),'0.1.0')
})
