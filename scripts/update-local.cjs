const {app}=require('electron')
const {createServer}=require('node:http')
const {createHash}=require('node:crypto')
const {join}=require('node:path')
const {mkdtempSync,writeFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const temp=mkdtempSync(join(app.getPath('temp'),'atelier-test-update-'))
app.setPath('userData',temp)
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
 const engine=new NsisUpdater()
 const config=join(temp,'test.yml')
 writeFileSync(config,JSON.stringify({updaterCacheDirName:'atelier-test-'+Date.now()}))
 engine.updateConfigPath=config
 engine.forceDevUpdateConfig=true
 engine.setFeedURL({provider:'generic',url:'http://127.0.0.1:'+server.address().port+'/'})
 engine.quitAndInstall=()=>{throw Error('Installation interdite pendant les tests')}
 const command=updates(engine,app.getVersion(),s=>console.log(s.message))
 assert.equal((await command('check')).phase,'available')
 assert.equal((await command('download')).phase,'ready')
}
server.listen(0,'127.0.0.1',()=>run().then(()=>app.exit(0)).catch(e=>{console.error(e);app.exit(1)}))
