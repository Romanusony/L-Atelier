import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,statSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,normalize,relative} from 'node:path'
import assert from 'node:assert/strict'
import asar from '@electron/asar'

const {version}=JSON.parse(readFileSync('package.json'))
const root=join('release','v'+version),archive=join(root,'win-unpacked','resources','app.asar')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const sha=file=>digest(readFileSync(file))
const files=dir=>readdirSync(dir,{recursive:true}).map(f=>join(dir,f)).filter(f=>statSync(f).isFile())
const slash=s=>s.replaceAll('\\','/')
const sources=['src/main','src/preload','dist'].flatMap(files)
const forbidden=/(^|\/)(?:\.env(?:\..*)?|\.git|\.npmrc|\.tmp|atelier\.sqlite.*|[^/]+\.(?:pfx|pem|key|sqlite|sqlite3|db|tar\.gz))$/i
for(const f of sources)assert(!forbidden.test(slash(f)),f)
const expected=new Set(sources.map(slash))
const packed=!process.argv.includes('--sources')
if(packed){
 const names=asar.listPackage(archive).map(s=>slash(s).replace(/^\//,''))
 for(const name of names){
  assert(!forbidden.test(name),name)
  assert(['src','dist','package.json','node_modules'].includes(name.split('/')[0]),name)
  if(name.startsWith('src/')||name.startsWith('dist/')){
   // L’API ASAR attend le séparateur natif, y compris pour ses chemins internes.
   if(!asar.statFile(archive,normalize(name)).files)assert(expected.has(name),name)
  }
 }
 for(const file of sources)assert.equal(digest(asar.extractFile(archive,normalize(file))),sha(file),file)
 assert.equal(JSON.parse(asar.extractFile(archive,'package.json')).version,version)
 console.log('ASAR conforme aux sources et au rendu ·',sources.length,'fichiers')
 if(process.argv.includes('--asar-only'))process.exit(0)
}
const outputs=packed?[join(root,'Atelier-'+version+'-x64.exe'),join(root,'Atelier-'+version+'-x64.exe.blockmap'),join(root,'latest.yml'),archive]:sources
const lines=outputs.map(file=>sha(file)+'  '+slash(packed?relative(root,file):file))
mkdirSync('.tmp/checks',{recursive:true})
const target=packed?join(root,'SHA256SUMS.txt'):'.tmp/checks/sources.sha256'
writeFileSync(target,lines.join('\n')+'\n')
for(const line of readFileSync(target,'utf8').trimEnd().split('\n')){
 const name=line.slice(66)
 assert.equal(sha(packed?join(root,name):name),line.slice(0,64))
}
console.log('SHA-256 relus ·',target,outputs.length)
if(packed)console.log(lines.join('\n'))
