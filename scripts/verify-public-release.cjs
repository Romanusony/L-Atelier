// Test explicite après publication. Un seul téléchargement, aucune installation.
const {app}=require('electron')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {join,resolve,sep}=require('node:path')
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const version=require('../package.json').version
const archive=resolve(__dirname,'..','release','v'+version)
const resources=join(archive,'win-unpacked','resources')
const asar=join(resources,'app.asar')
const temp=resolve(__dirname,'..','.tmp')
fs.mkdirSync(temp,{recursive:true})
const profile=fs.mkdtempSync(join(temp,'canal-public-'))
process.env.LOCALAPPDATA=profile
app.setPath('userData',profile)
app.setPath('sessionData',profile)
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')

async function run(){
 await app.whenReady()
 const {updates}=await import(pathToFileURL(join(asar,'src/main/updates.mjs')).href)
 const {NsisUpdater}=require(join(asar,'node_modules/electron-updater'))
 const name='Atelier-'+version+'-x64.exe'
 const expected=digest(join(archive,name))
 function client(current){
  app.setVersion(current)
  const engine=new NsisUpdater()
  engine.updateConfigPath=join(resources,'app-update.yml')
  engine.forceDevUpdateConfig=true
  assert.equal(engine.currentVersion.version,current)
  engine.doInstall=()=>{throw Error('Installation interdite')}
  return engine
 }
 const installed=client(version)
 const check=updates(installed,version,()=>{})
 const state=await check('check')
 assert.equal(state.phase,'current',state.message)
 console.log('Version installée reconnue à jour',version)
 // Utiliser le nouveau client public avec une version courante inférieure.
 const older='0.0.2'
 const engine=client(older)
 let intercepted=false
 engine.doInstall=options=>{
  assert.equal(options.isSilent,true)
  assert.equal(options.isForceRunAfter,false)
  intercepted=true
  return false
 }
 const download=engine.httpExecutor.download.bind(engine.httpExecutor)
 let transfers=0
 engine.httpExecutor.download=(url,path,opts)=>{
  assert.equal(url.href,'https://github.com/Romanusony/L-Atelier/releases/download/v'+version+'/'+name)
  assert(!opts.headers?.authorization&&!opts.headers?.Authorization)
  assert(path.startsWith(profile+sep))
  assert.equal(++transfers,1)
  return download(url,path,opts)
 }
 let previous=''
 const update=updates(engine,older,s=>{
  if(previous!==s.phase)console.log(s.phase,s.version||'',s.message)
  previous=s.phase
 },profile)
 const result=await update('scheduled')
 assert.equal(result.phase,'ready',result.message)
 assert.equal(result.version,version)
 assert.equal(transfers,1)
 const file=engine.installerPath
 assert.equal(digest(file),expected)
 await update('closing')
 assert(intercepted)
 console.log('Téléchargement GitHub validé',fs.statSync(file).size,'octets, SHA-256',expected)
 console.log('Demande silencieuse interceptée sans installation ni redémarrage')
 assert(fs.realpathSync(file).startsWith(fs.realpathSync(profile)+sep))
 fs.unlinkSync(file)
}
run().then(()=>app.exit(0)).catch(e=>{console.error(e.message);app.exit(1)})
