// Exécution uniquement sur runner GitHub Windows jetable.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {join,dirname}=require('node:path')
const {DatabaseSync}=require('node:sqlite')
const {createHash}=require('node:crypto')
const {execFileSync,spawn}=require('node:child_process')
const {setTimeout:sleep}=require('node:timers/promises')
const env=process.env
assert(env.GITHUB_ACTIONS==='true' && env.RUNNER_ENVIRONMENT==='github-hosted' && process.platform==='win32')
assert(env.GITHUB_REPOSITORY==='Romanusony/L-Atelier' && env.GH_TOKEN)
const repo=env.GITHUB_REPOSITORY
const dir=env.RUNNER_TEMP
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const gh=(...args)=>execFileSync('gh',args,{encoding:'utf8',windowsHide:true}).trim()
const ps=s=>execFileSync('pwsh',['-NoProfile','-NonInteractive','-Command',s],{encoding:'utf8',windowsHide:true}).trim()
async function wait(label,fn,ms=30000){
 const until=Date.now()+ms
 do{const ok=await fn();if(ok)return ok;await sleep(450)}while(Date.now()<until)
 throw Error('Expiration : '+label)
}
function read(file,version){
 const db=new DatabaseSync(file,{readOnly:true})
 try{
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,version)
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  const data={}
  for(const name of ['part','project','location','attachment','movement','bom','primary_bin','trash','offer']){
   data[name]=db.prepare('SELECT * FROM '+name+' ORDER BY rowid').all()
   assert(data[name].length>0,name)
  }
  if(version===4){
   const names=db.prepare('SELECT m.id FROM movement m JOIN movement_label l ON l.movement_id=m.id JOIN part p ON m.part_id=p.id WHERE p.name=l.name').all()
   assert.equal(names.length,data.movement.length)
  }
  return data
 }finally{db.close()}
}
async function connect(){
 const page=await wait('fenêtre Electron de test',async()=>{
  try{return (await (await fetch('http://127.0.0.1:19451/json/list')).json()).find(p=>p.type==='page' && p.url.startsWith('file:') && p.url.endsWith('/dist/index.html'))}catch{return false}
 })
 const socket=new WebSocket(page.webSocketDebuggerUrl)
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=()=>fail(Error('Connexion Electron'))})
 let id=0
 return expression=>new Promise((resolve,reject)=>{
  const seq=++id
  const timer=setTimeout(()=>reject(Error('Pas de réponse du rendu')),10000)
  socket.onmessage=e=>{
   const msg=JSON.parse(e.data)
   if(msg.id!==seq)return
   clearTimeout(timer)
   if(msg.error||msg.result.exceptionDetails)return reject(Error('Erreur du rendu de test'))
   resolve(msg.result.result.value)
  }
  socket.send(JSON.stringify({id:seq,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}))
 })
}
async function seed(evaluate){
 async function add(a){
  const res=await evaluate('window.atelier.save('+JSON.stringify(a)+')')
  if(res.error)throw Error(res.error)
  return res.id
 }
 const o={lcsc:'C987654',category:'Essai',name:'Puce fictive',date:'2026-01-02',maker:'Fictif',source:'Fiction',tier:'Basic',currency:'EUR',prices:'1:0,80|4:0,51',stock:'999',mpn:'ESSAI-01',specs:'± 1 %',footprint:'XY',value:'5 V'}
 await add({type:'offers',rows:[o]})
 const part=await add({...o,type:'add',qty:30,threshold:5,box:'X',drawer:'01',slot:'É'})
 const spare=await add({...o,type:'add',name:'Essai B',lcsc:'C987655',qty:7,threshold:8,box:'Y',drawer:'02',slot:'B'})
 await add({type:'remove',id:spare,qty:7})
 await add({type:'move',id:part,delta:-2,reason:'Essai manuel'})
 const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
 for(const [name,action,qty] of [['Réservé','reserve',6],['Assemblé','assemble',4],['Archivé','archive',1],['Annulé','assemble',2]]){
  const id=await add({type:'project',name,description:'Essai',kind:'Fictif',notes:'Notes µΩ',priority:'Haute',status:'En cours',start:'2026-02-01',due:'2026-03-01',image})
  await add({type:'line',id,revision:0,part,qty})
  await add({type:action,id,revision:1,confirmed:true})
  if(name==='Annulé')await add({type:'undo',id,revision:2,confirmed:true})
 }
}
async function test(){
 assert.equal(gh('repo','view',repo,'--json','visibility','--jq','.visibility'),'PRIVATE')
 assert.equal(gh('release','view','-R',repo,'--json','tagName','--jq','.tagName'),'v0.0.2')
 const old=join(dir,'Atelier-0.0.1-x64.exe')
 gh('release','download','v0.0.1','-R',repo,'-p','Atelier-0.0.1-x64.exe','-D',dir)
 assert.equal(sha(old),'8c92f03fb38654b7101e6e62069b04114af7b0084b67cdc25261069d0f3d2178')
 const token=env.GH_TOKEN
 delete env.GH_TOKEN
 console.log('Téléchargement GitHub et SHA-256 de la 0.0.1 validés')
 execFileSync(old,['/S'],{timeout:90000,stdio:'ignore',windowsHide:true})
 const programs=join(env.LOCALAPPDATA,'Programs')
 const candidates=fs.readdirSync(programs,{recursive:true}).filter(s=>/^L.Atelier\.exe$/i.test(require('node:path').basename(s)))
 assert.equal(candidates.length,1,'Nombre de binaires de test : '+candidates.length)
 const exe=join(programs,candidates[0])
 assert(fs.existsSync(exe))
 env.ATELIER_TEST_EXE=exe
 console.log('Installation NSIS 0.0.1 réussie')
 const child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port=19451'],{env:{...env,ATELIER_GITHUB_TOKEN:token},stdio:'ignore',windowsHide:true})
 child.on('error',()=>console.error('Erreur lancement'))
 child.on('exit',code=>console.log('Sortie du processus initial',code))
 const evaluate=await connect()
 console.log('Fenêtre Electron connectée')
 await wait('initialisation',()=>evaluate('Boolean(window.atelier && document.querySelector("nav"))'))
 const state=()=>evaluate("window.atelier.update('state')")
 const phase=async target=>{
  await wait(target,async()=>{
   const s=await state()
   if(s.phase==='error'||s.phase==='idle'&&s.message.includes('non configuré'))throw Error(s.message)
   return s.phase===target
  },75000)
 }
 await phase('available')
 assert.equal((await state()).current,'0.0.1')
 assert.equal((await state()).version,'0.0.2')
 console.log('Détection automatique via GitHub privé confirmée')
 await seed(evaluate)
 const data=await evaluate('window.atelier.read()')
 assert.equal(data.parts[0].qty,24)
 assert.equal(data.parts[0].held,6)
 const list=()=>fs.readdirSync(env.APPDATA).map(d=>join(env.APPDATA,d,'atelier.sqlite')).filter(f=>fs.existsSync(f))
 assert.equal(list().length,1)
 const file=list()[0],profile=dirname(file)
 const db=new DatabaseSync(file)
 db.prepare("INSERT INTO attachment(project_id,relative_path,kind) VALUES(1,'attachments/essai.txt','note')").run()
 db.close()
 fs.mkdirSync(join(profile,'attachments'),{recursive:true})
 const files=[join(profile,'attachments','essai.txt'),join(profile,'preferences-test.json')]
 for(const f of files)fs.writeFileSync(f,'{"test":"fictif"}')
 const witness=files.map(sha)
 const before=read(file,3)
 console.log('Données fictives créées, lancement du téléchargement via la notification')
 const click=label=>wait('bouton '+label,()=>evaluate('(()=>{const b=[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==='+JSON.stringify(label)+');if(!b)return false;b.click();return true})()'))
 await click('Télécharger')
 await phase('ready')
 const cache=join(env.LOCALAPPDATA,'atelier-electronique-updater','pending')
 console.log('Cache présent',fs.existsSync(cache))
 const received=fs.readdirSync(cache).find(f=>f.endsWith('.exe'))
 assert(received)
 assert.equal(sha(join(cache,received)),'cf4ba7f9271f9dbc6ffa95ed0ba3af3a3b626c48e94aa94a50cda99eb4300397')
 console.log('Téléchargement automatique 0.0.2 et SHA-256 conformes')
 await click('Installer et redémarrer')
 console.log('PID initial : '+child.pid)
 await click('Confirmer')
 await wait('arrêt du premier processus',()=>child.exitCode!==null,30000)
 console.log('Fermeture de la 0.0.1 après confirmation, attente du redémarrage par NSIS')
 const info=()=>ps('Get-Process | Where-Object {$_.Path -eq $env:ATELIER_TEST_EXE -and $_.MainWindowHandle -ne 0} | ForEach-Object {"$($_.Id)|$($_.MainWindowTitle)|$((Get-Item -LiteralPath $_.Path).VersionInfo.ProductVersion)|$($_.Responding)"}')
 let polls=0
 const next=await wait('fenêtre 0.0.2 après redémarrage automatique',async()=>{
  const window=info()
  if(polls++%10===0) console.log('État après installation',window||'Pas de fenêtre',ps('if(Test-Path -LiteralPath $env:ATELIER_TEST_EXE){(Get-Item -LiteralPath $env:ATELIER_TEST_EXE).VersionInfo.ProductVersion}'))
  if(window && window.includes('|0.0.2') && window.endsWith('True') && !window.startsWith(child.pid+'|'))return window
 },90000)
 console.log('Nouvelle fenêtre détectée : '+next)
 assert.equal(sha(join(dirname(exe),'resources','app.asar')),'1bf882fe7f6b5e26d5362f79bdae38dd6f2d5ed143adef86f676f992b704e180')
 assert.deepEqual(list(),[file])
 assert.deepEqual(read(file,4),before)
 const backups=fs.readdirSync(profile).filter(n=>n.startsWith('atelier.sqlite.avant-v4-'))
 assert.equal(backups.length,1)
 assert.deepEqual(read(join(profile,backups[0]),3),before)
 assert.deepEqual(files.map(sha),witness)
 await sleep(2500)
 assert.equal(info(),next,'Fenêtre instable après redémarrage')
 console.log('VALIDÉ : 9 tables, '+Object.values(before).flat().length+' lignes identiques, historique, sauvegarde 003, intégrité 004 et 2 fichiers témoins')
}
test().then(()=>process.exit(0)).catch(e=>{console.error(e.message.slice(0,350),e.stack.split('\n').filter(l=>l.includes('upgrade-windows.cjs:')).slice(-3));process.exit(1)})