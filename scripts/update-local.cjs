const {app}=require('electron')
const {createServer}=require('node:http')
const {createHash}=require('node:crypto')
const {join}=require('node:path')
const {mkdtempSync,writeFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const temp=mkdtempSync(join(app.getPath('temp'),'atelier-test-update-'))
app.setPath('userData',temp)
process.env.LOCALAPPDATA=temp
// Consentement explicite uniquement dans ce profil jetable.
writeFileSync(join(temp,'mises-a-jour-autorisees'),'automatique')
const content=Buffer.from('Fichier fictif sans code exécutable')
const sha512=createHash('sha512').update(content).digest('base64')
const manifest={version:'99.0.0',releaseNotes:'Essai local',files:[{url:'essai.exe',sha512,size:content.length}]}
const server=createServer((req,res)=>{
 if(req.url.startsWith('/latest.yml'))return res.end(JSON.stringify(manifest))
 if(req.url==='/essai.exe')return res.end(content)
 res.writeHead(404).end()
})
async function run(){
 await app.whenReady()
 const {NsisUpdater}=require('electron-updater')
 const {updates}=await import('../src/main/updates.mjs')
 if(process.argv.includes('--public')){
  const provider=new NsisUpdater({provider:'github',owner:'Romanusony',repo:'L-Atelier',private:false})
  provider.forceDevUpdateConfig=true
  provider.downloadUpdate=()=>{throw Error('Téléchargement externe interdit dans cet essai')}
  const check=updates(provider,require('../package.json').version,()=>{})
  const state=await check('check')
  assert(['current','available'].includes(state.phase),state.message)
  console.log('Canal public accessible sans jeton, manifeste lu, aucun installateur téléchargé')
 }
 const engine=new NsisUpdater()
 const config=join(temp,'test.yml')
 writeFileSync(config,JSON.stringify({updaterCacheDirName:'atelier-test-'+Date.now()}))
 engine.updateConfigPath=config
 engine.forceDevUpdateConfig=true
 engine.setFeedURL({provider:'generic',url:'http://127.0.0.1:'+server.address().port+'/'})
 engine.quitAndInstall=()=>{throw Error('Installation interdite pendant les tests')}
 const command=updates(engine,app.getVersion(),s=>console.log(s.message),temp)
 assert.equal((await command('scheduled')).phase,'ready')
}
server.listen(0,'127.0.0.1',()=>run().then(()=>app.exit(0)).catch(e=>{console.error(e);app.exit(1)}))
