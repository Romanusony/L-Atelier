import {copyFileSync,existsSync,mkdtempSync,readFileSync,renameSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import semver from 'semver'

const {version}=JSON.parse(readFileSync('package.json'))
assert(semver.valid(version)===version&&!semver.prerelease(version),'Version stable requise')
if(process.env.GITHUB_REF_TYPE==='tag')assert.equal(process.env.GITHUB_REF_NAME,'v'+version)
const archive=join('release','v'+version)
const channel=join('release','mise-a-jour')
const file='Atelier-'+version+'-x64.exe'
function verify(dir){
 const manifest=readFileSync(join(dir,'latest.yml'),'utf8')
 assert.equal(/^version: (.+)$/m.exec(manifest)?.[1],version)
 assert.equal(/^path: (.+)$/m.exec(manifest)?.[1],file)
 assert(manifest.includes('releaseNotes:'))
 const sha=createHash('sha512').update(readFileSync(join(dir,file))).digest('base64')
 assert.equal(/^sha512: (.+)$/m.exec(manifest)?.[1],sha,'Empreinte incorrecte')
 assert(manifest.includes('url: '+file)&&manifest.includes('    sha512: '+sha))
 assert(statSync(join(dir,file+'.blockmap')).size>0)
}
if(process.argv.includes('--before')){
 assert(!existsSync(archive),'Archive déjà présente. Incrémentez la version ou utilisez npm run release:update.')
}else if(process.argv.includes('--archive-only')){
 verify(archive)
 console.log('Archive locale vérifiée pour v'+version+' sans modifier mise-a-jour')
}else{
 verify(archive)
 const previous=existsSync(channel)
 if(previous){
  const current=/^version: (.+)$/m.exec(readFileSync(join(channel,'latest.yml'),'utf8'))?.[1]
  assert(semver.valid(current)&&semver.gte(version,current),'Retour de version refusé')
 }
 const next=mkdtempSync(join('release','.preparation-'))
 for(const name of [file,file+'.blockmap','latest.yml'])copyFileSync(join(archive,name),join(next,name))
 verify(next)
 // Échanger les dossiers sur le même volume et garder une copie de secours.
 const backup=previous?join(mkdtempSync(join('release','.secours-')),'mise-a-jour'):null
 if(backup)renameSync(channel,backup)
 try{renameSync(next,channel)}
 catch(error){
  if(backup)renameSync(backup,channel)
  throw error
 }
 console.log('Archive vérifiée et dossier mise-a-jour prêt pour v'+version)
}
