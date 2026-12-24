// Banc Windows isolé des deux installateurs. Aucun lancement de l’installateur NSIS.
const fs=require('node:fs')
const {join,resolve,dirname}=require('node:path')
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {spawnSync}=require('node:child_process')
const {setTimeout:pause}=require('node:timers/promises')
const base=resolve(__dirname,'..')
const tmp=join(base,'.tmp')
const archive=n=>join(base,'release','v0.0.'+n)
const installer=n=>'Atelier-0.0.'+n+'-x64.exe'
const hashes=['','8c92f03fb38654b7101e6e62069b04114af7b0084b67cdc25261069d0f3d2178','cf4ba7f9271f9dbc6ffa95ed0ba3af3a3b626c48e94aa94a50cda99eb4300397']
const digest=b=>createHash('sha256').update(b).digest('hex')
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const save=(file,v)=>fs.writeFileSync(file,JSON.stringify(v))
const from=process.argv.includes('--legacy')?1:2
const to=from+1
const root=process.versions.electron?process.env.ATELIER_TEST_ROOT:undefined

if(to===3){
 const file=join(archive(3),installer(3))
 const payload=fs.readFileSync(file)
 const sha=createHash('sha512').update(payload).digest('base64')
 assert(fs.readFileSync(join(archive(3),'latest.yml'),'utf8').includes('sha512: '+sha))
 hashes[3]=digest(payload)
}

function snapshot(path,version){
 const db=new DatabaseSync(path,{readOnly:true})
 try{
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,version)
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  const tables=db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()
  const rows={}
  for(const {name} of tables){
   assert(/^[a-z_]+$/.test(name))
   rows[name]=db.prepare('SELECT * FROM '+name+' ORDER BY rowid').all()
   assert(rows[name].length>0,'Table sans exemple : '+name)
  }
  if(version===4&&from===1){
   assert.equal(rows.movement_label.length,rows.movement.length)
   for(const m of rows.movement)assert.equal(rows.movement_label.find(l=>l.movement_id===m.id).name,rows.part.find(p=>p.id===m.part_id).name)
  }
  return rows
 }finally{db.close()}
}

async function seed(asar,profile){
 const {openStore}=await import(pathToFileURL(join(asar,'src/main/store.mjs')).href)
 const file=join(profile,'atelier.sqlite')
 assert(!fs.existsSync(file))
 const store=openStore(file)
 const add=a=>store.change(a)
 try{
  const offer={lcsc:'C987654',category:'Essai',name:'Capteur fictif',date:'2026-01-02',maker:'Fictif',source:'Exemple',tier:'Basic',currency:'EUR',prices:'1:0,80|4:0,51',stock:'999',mpn:'ESSAI-01',specs:'± 1 %',footprint:'XY',value:'5 V'}
  add({type:'offers',rows:[offer]})
  const part=add({...offer,type:'add',qty:30,threshold:5,box:'X',drawer:'01',slot:'É'})
  const spare=add({...offer,type:'add',name:'Réserve fictive',lcsc:'C987655',qty:7,threshold:8,box:'Y',drawer:'02',slot:'B'})
  if(from===2){
   const previous=store.snapshot().parts.find(p=>p.id===part)
   add({...previous,type:'edit',previous,price:'1,0135',name:'Capteur renommé',currency:'EUR'})
  }
  add({type:'remove',id:spare,qty:7})
  add({type:'move',id:part,delta:-2,reason:'Essai manuel'})
  const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  for(const [name,action,qty] of [['Projet réservé','reserve',6],['Projet assemblé','assemble',4],['Projet archivé','archive',1],['Projet annulé','assemble',2]]){
   const id=add({type:'project',name,description:'Essai à blanc',kind:'Fictif',notes:'Ligne 1\nLigne 2 · µΩ',priority:'Haute',status:'En cours',start:'2026-02-01',due:'2026-03-01',image})
   add({type:'line',id,revision:0,part,qty})
   add({type:action,id,revision:1,confirmed:true})
   if(name==='Projet annulé')add({type:'undo',id,revision:2,confirmed:true})
  }
 }finally{store.close()}
 const db=new DatabaseSync(file)
 db.prepare('INSERT INTO attachment(project_id,relative_path,kind) VALUES(1,?,?)').run('attachments/essai.txt','note')
 db.close()
 fs.mkdirSync(join(profile,'attachments'))
 fs.writeFileSync(join(profile,'attachments','essai.txt'),'Pièce jointe fictive')
 save(join(profile,'preferences-test.json'),{langue:'fr',unité:'Ω'})
}

// Exercer le fournisseur public de l’archive, sans publier de version de test.
async function publicFeed(asar,resources,root,stage){
 const engine=require(join(asar,'node_modules/electron-updater')).autoUpdater
 engine.updateConfigPath=join(resources,'app-update.yml')
 const version=stage==='automatic'?'0.0.4':'0.0.3'
 const tag='v'+version
 const prefix='/Romanusony/L-Atelier/releases'
 const file='Atelier-'+version+'-x64.exe'
 const content=Buffer.from('Mise à jour fictive non exécutable')
 const sha512=createHash('sha512').update(content).digest('base64')
 engine.httpExecutor.request=async opts=>{
  assert(!opts.headers.authorization&&!opts.headers.Authorization)
  assert.equal(opts.hostname,'github.com')
  if(opts.path===prefix+'.atom')return '<feed><entry><link href="https://github.com'+prefix+'/tag/'+tag+'"/></entry></feed>'
  if(opts.path===prefix+'/latest')return JSON.stringify({tag_name:tag})
  assert.equal(opts.path,prefix+'/download/'+tag+'/latest.yml')
  return JSON.stringify({version,releaseNotes:'Essai',files:[{url:file,size:content.length,sha512}]})
 }
 engine.httpExecutor.download=async(url,path,options)=>{
  assert.equal(stage,'automatic')
  assert.equal(url.href,'https://github.com'+prefix+'/download/'+tag+'/'+file)
  assert(!options.headers?.authorization&&!options.headers?.Authorization)
  assert(path.startsWith(root))
  fs.writeFileSync(path,content)
  return path
 }
 engine.doInstall=opts=>{
  assert.equal(stage,'automatic')
  assert.deepEqual(fs.readFileSync(engine.installerPath),content)
  save(join(root,'silent.json'),{silent:opts.isSilent,restart:opts.isForceRunAfter})
  return true
 }
}

async function launch(){
 const {app,BrowserWindow}=require('electron')
 assert(root&&dirname(root)===tmp&&fs.existsSync(join(root,'banc.json')))
 const {stage}=json(join(root,'banc.json'))
 const n=stage==='initial'||stage==='update'?from:to
 const profile=join(root,'profil')
 const resources=join(root,'v'+n,'resources')
 const asar=join(resources,'app.asar')
 const version=json(join(asar,'package.json')).version
 assert.equal(version,'0.0.'+n)
 app.setPath('userData',profile)
 app.setPath('sessionData',profile)
 app.setVersion(version)
 Object.defineProperty(app,'isPackaged',{value:true})
 assert.equal(app.getPath('userData'),profile)
 delete process.env.ATELIER_GITHUB_TOKEN
 app.on('browser-window-created',(_,win)=>win.once('ready-to-show',()=>win.hide()))
 await app.whenReady()
 if(stage==='initial')await seed(asar,profile)
 if(stage==='operations'){
  const {openStore}=await import(pathToFileURL(join(asar,'src/main/store.mjs')).href)
  const copy=join(root,'operations.sqlite')
  fs.copyFileSync(join(profile,'atelier.sqlite'),copy,fs.constants.COPYFILE_EXCL)
  const db=openStore(copy)
  try{
   const act=(id,type)=>db.change({id,type,revision:db.snapshot().projects.find(p=>p.id===id).revision,confirmed:true})
   assert.throws(()=>db.change({type:'move',id:1,delta:-19,reason:'Essai'}),/réservé/)
   assert.throws(()=>act(2,'assemble'),/déjà effectué/)
   assert.throws(()=>act(4,'undo'),/Aucun assemblage/)
   act(2,'undo')
   assert.equal(db.snapshot().parts[0].qty,28)
   act(1,'release')
   assert.equal(db.snapshot().parts[0].held,0)
   act(3,'archive')
   assert.equal(db.snapshot().projects.find(p=>p.id===3).archived,0)
   db.change({type:'restore',id:2})
   assert.equal(db.snapshot().parts.find(p=>p.id===2).qty,7)
   assert.equal(db.snapshot().trash.length,0)
   save(join(root,'operations.json'),{reservation:true,annulation:true,restauration:true,doublonsBloques:true})
  }finally{db.close()}
  app.exit(0)
  return
 }
 const marker=join(root,'installation.json')
 let calls=0,transfers=0,progress=0
 if(stage==='update'){
  const lib=join(asar,'node_modules/electron-updater')
  const engine=require(lib).autoUpdater
  assert.equal(engine.currentVersion.version,version)
  // 0.0.2 construit sa propre instance dès réception de l’accès de test.
  if(from===2){
   const mod=require(join(lib,'out/NsisUpdater.js'))
   mod.NsisUpdater=class {
    constructor(options){
     assert.equal(options.token,token)
     engine.setFeedURL(options)
     return engine
    }
   }
  }
  engine.updateConfigPath=join(resources,'app-update.yml')
  const token='fictif-test-local'
  process.env.ATELIER_GITHUB_TOKEN=token
  engine.doInstall=opts=>{
   assert.equal(opts.isForceRunAfter,true)
   assert(engine.installerPath.startsWith(root))
   assert.equal(digest(fs.readFileSync(engine.installerPath)),hashes[to])
   assert.equal(transfers,1)
   assert(progress>0)
   save(marker,{file:engine.installerPath,calls,transfers,progress})
   return true
  }
  const server=require('node:http').createServer((req,res)=>{
   if(req.url!=='/'+installer(to)){res.writeHead(404).end();return}
   transfers++
   const file=join(archive(to),installer(to))
   res.writeHead(200,{'Content-Length':fs.statSync(file).size,'Content-Type':'application/octet-stream'})
   fs.createReadStream(file).pipe(res)
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const origin='http://127.0.0.1:'+server.address().port
  engine.on('download-progress',p=>{progress=Math.max(progress,p.percent)})
  engine.httpExecutor.request=async opts=>{
   calls++
   assert.equal(opts.headers.authorization,'token '+token)
   if(opts.path==='/repos/Romanusony/L-Atelier/releases/latest'){
    return JSON.stringify({assets:['latest.yml',installer(to)].map(name=>({name,url:origin+'/'+name}))})
   }
   assert.equal(opts.path,'/latest.yml')
   return fs.readFileSync(join(archive(to),'latest.yml'),'utf8')
  }
 }
 if(n===3)await publicFeed(asar,resources,root,stage)
 await import(pathToFileURL(join(asar,'src/main/app.mjs')).href)
 assert.equal(app.getPath('userData'),profile)
 const win=BrowserWindow.getAllWindows()[0]
 win.hide()
 const run=code=>win.webContents.executeJavaScript(code)
 async function until(code){
  for(let i=0;i<200;i++){
   if(await run(code))return
   await pause(100)
  }
  throw Error('Attente expirée : '+code+' · '+JSON.stringify(await run("window.atelier.update('state')")))
 }
 await until('Boolean(window.atelier && document.querySelector("nav"))')
 const data=await run('window.atelier.read()')
 assert.equal(data.demo,false)
 assert.equal(data.parts[0].qty,24)
 assert.equal(data.parts[0].held,6)
 assert.equal(data.trash[0].qty,7)
 assert.equal(data.offers[0].stock,'999')
 assert.equal(data.projects.length,4)
 const shown=join(root,'affichage.json')
 if(stage==='initial')save(shown,data)
 else{
  // Les nouvelles colonnes sont contrôlées directement en SQL.
  const before=json(shown)
  if(n===3){
   assert(data.categories.some(c=>c.name==='Essai'&&c.custom))
   assert.equal(data.locations.length,2)
   delete data.categories
   delete data.locations
  }
  for(const p of data.parts)for(const k of Object.keys(p))if(!(k in before.parts[0]))delete p[k]
  assert.deepEqual(data,before)
 }
 const state=()=>run("window.atelier.update('state')")
 assert.equal((await state()).current,version)
 if(stage!=='update'){
  if(n===1)assert.match((await state()).message,/non configuré/)
  else if(n===2)assert.equal((await state()).access,'empty')
  else{
   const expected=stage==='automatic'?'ready':'current'
   await until("window.atelier.update('state').then(s=>s.phase==='"+expected+"')")
   assert.equal((await state()).automatic,true)
   await run("[...document.querySelectorAll('nav button')].find(b=>b.textContent.trim()==='Paramètres').click()")
   await until("document.body.innerText.includes('Mises à jour automatiques')")
   if(stage==='migration'){
    await run("document.querySelector('main input[type=checkbox]').click()")
    await until("window.atelier.update('state').then(s=>!s.automatic)")
    await run("document.querySelector('main input[type=checkbox]').click()")
    await until("window.atelier.update('state').then(s=>s.automatic&&s.phase==='current')")
   }
  }
  save(join(root,stage+'.json'),{version,phase:(await state()).phase})
  win.close()
  return
 }
 const button=label=>'[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==='+JSON.stringify(label)+')'
 async function click(label){
  await until('Boolean('+button(label)+')')
  await run(button(label)+'.click()')
 }
 await until("document.body.innerText.includes('Nouvelle version disponible')")
 assert.equal((await state()).version,'0.0.'+to)
 assert((await state()).notes.toLowerCase().includes('inventaire'))
 await click('Plus tard')
 await click('Paramètres')
 assert.equal(transfers,0)
 await click('Télécharger')
 await until("document.body.innerText.includes('Installer et redémarrer')")
 await click('Installer et redémarrer')
 await click('Annuler')
 assert(!fs.existsSync(marker))
 assert.equal((await state()).phase,'ready')
 await click('Installer et redémarrer')
 await click('Confirmer')
}


function test(){
 assert.equal(process.platform,'win32')
 fs.mkdirSync(tmp,{recursive:true})
 const dir=fs.mkdtempSync(join(tmp,'migration-'))
 console.log('Essai',dir)
 const profile=join(dir,'profil')
 fs.mkdirSync(profile)
 const cache=join(process.env.LOCALAPPDATA,'electron-builder','Cache','7zip@1.0.0')
 const tool=join(cache,fs.readdirSync(cache).find(s=>s.startsWith('7zip-win-x64-')),'bin','7za.exe')
 function extract(n,file){
  const payload=fs.readFileSync(file)
  assert.equal(digest(payload),hashes[n])
  const start=payload.indexOf(Buffer.from('377abcaf271c','hex'))
  assert(start>0)
  const end=start+32+Number(payload.readBigUInt64LE(start+12)+payload.readBigUInt64LE(start+20))
  assert(end<=payload.length)
  const zip=join(dir,n+'.7z')
  fs.writeFileSync(zip,payload.subarray(start,end))
  const dest=join(dir,'v'+n)
  const result=spawnSync(tool,['x',zip,'-o'+dest,'resources/app.asar','resources/app-update.yml'],{encoding:'utf8',windowsHide:true})
  assert.equal(result.status,0,result.stderr||result.stdout)
  const asar=join(dest,'resources','app.asar')
  assert.equal(digest(fs.readFileSync(asar)),digest(fs.readFileSync(join(archive(n),'win-unpacked','resources','app.asar'))))
  fs.unlinkSync(zip)
 }
 function stage(stage){
  save(join(dir,'banc.json'),{stage})
  const env={...process.env,LOCALAPPDATA:dir,APPDATA:dir,ATELIER_TEST_ROOT:dir}
  delete env.ATELIER_GITHUB_TOKEN
  const result=spawnSync(require('electron'),[__filename,'--user-data-dir='+profile,...(from===1?['--legacy']:[])],{env,stdio:'inherit',windowsHide:true,timeout:60000})
  if(result.error)throw result.error
  assert.equal(result.status,0,stage)
  console.log(stage,json(join(dir,stage==='update'?'installation.json':stage+'.json')))
 }
 extract(from,join(archive(from),installer(from)))
 stage('initial')
 const db=join(profile,'atelier.sqlite')
 const before=snapshot(db,from+2)
 const files=['preferences-test.json','attachments/essai.txt']
 const attachments=()=>files.map(f=>digest(fs.readFileSync(join(profile,f))))
 const expected=attachments()
 stage('update')
 assert.deepEqual(snapshot(db,from+2),before)
 const selected=json(join(dir,'installation.json'))
 assert.equal(selected.calls,2)
 extract(to,selected.file)
 stage('migration')
 const backups=()=>fs.readdirSync(profile).filter(f=>f.startsWith('atelier.sqlite.avant-v'+(to+2)+'-'))
 assert.equal(backups().length,1)
 assert.deepEqual(snapshot(join(profile,backups()[0]),from+2),before)
 const after=snapshot(db,to+2)
 for(const [table,rows] of Object.entries(before)){
  if(to===3&&table==='part'){
   assert.deepEqual(after.part.map(r=>({...r})),rows.map(r=>({...r,mounting:'',attributes:'{}',notes:'',edit_version:0})))
   assert.deepEqual(after.custom_category.map(c=>c.name),['Essai'])
  }else assert.deepEqual(after[table],rows,table)
 }
 assert.deepEqual(attachments(),expected)
 stage('reopen')
 assert.deepEqual(snapshot(db,to+2),after)
 assert.deepEqual(attachments(),expected)
 assert.equal(backups().length,1)
 if(to===3){
  stage('automatic')
  assert.deepEqual(json(join(dir,'silent.json')),{silent:true,restart:false})
  assert.deepEqual(attachments(),expected)
 }
 stage('operations')
 assert.deepEqual(snapshot(db,to+2),after)
 const report={from,to,sha256:hashes[to],automatic:to===3,operations:json(join(dir,'operations.json')),tables:Object.fromEntries(Object.entries(before).map(([k,v])=>[k,v.length])),labels:after.movement_label.length,backup:true,integrity:true,files,nsisExecuted:false}
 console.log(report)
 save(join(dir,'rapport.json'),report)
 // Supprimer seulement les copies volumineuses créées pendant cet essai.
 for(const path of [selected.file,join(dir,'v'+from,'resources','app.asar'),join(dir,'v'+to,'resources','app.asar')]){
  // Le téléchargement automatique suivant remplace le précédent dans pending.
  if(path===selected.file&&!fs.existsSync(path))continue
  assert(fs.realpathSync(path).startsWith(fs.realpathSync(dir)+require('node:path').sep))
  fs.unlinkSync(path)
 }
}
if(process.versions.electron){
 launch().catch(e=>{console.error(e);require('electron').app.exit(1)})
}else test()
