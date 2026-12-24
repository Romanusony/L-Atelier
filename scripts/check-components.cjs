const {app,BrowserWindow}=require('electron')
const {mkdtempSync,readFileSync,writeFileSync}=require('node:fs')
const {join}=require('node:path')
const assert=require('node:assert/strict')
app.setPath('userData',mkdtempSync(join(app.getPath('temp'),'atelier-images-')))
async function check(){
 const win=new BrowserWindow({show:false,width:1360,height:940,webPreferences:{sandbox:true,backgroundThrottling:false}})
 const web=win.webContents
 web.on('console-message',e=>console.log(e.message))
 await win.loadFile(join(process.cwd(),'docs/maquettes/composants.html'))
 const run=code=>web.executeJavaScript(code)
 for(let i=0;i<3;i++){
  await run(`tabs[${i}].click();Promise.all([...document.images].map(img=>img.decode()))`)
  assert.equal(await run('document.querySelectorAll("button.line,.card").length'),8)
  if(process.argv.includes('--captures')){
   await new Promise(resolve=>setTimeout(resolve,240))
   writeFileSync('docs/maquettes/composants-'+['A','B','C'][i]+'.png',(await web.capturePage()).toPNG())
  }
 }
 assert.equal(await run("document.getElementById('loc').value='0';render();document.querySelectorAll('button.line').length"),2)
 await run('openForm();Promise.all([...document.images].map(img=>img.decode()))')
 assert.equal(await run("document.querySelectorAll('.choices button').length"),19)
 assert.ok(await run("document.querySelectorAll('.choices button')[4].click();document.getElementById('specific').innerText.includes('Résolution')"))
 const source=readFileSync('src/renderer/photo.mjs','utf8').replace('export ','')
 const photos=await run(`(async()=>{
  ${source}
  const out=[]
  for(const category of standard){
   const img=new Image()
   img.src=illustration(category,'smd')
   await img.decode()
  }
  for(const color of ['red','blue']){
   const canvas=document.createElement('canvas')
   canvas.width=1200
   const ctx=canvas.getContext('2d')
   ctx.fillStyle=color
   ctx.fillRect(0,0,1200,150)
   const file=new File([await new Promise(r=>canvas.toBlob(r))],'essai.png',{type:'image/png'})
   const img=new Image()
   img.src=await importPhoto(file)
   await img.decode()
   if(img.naturalWidth!==768)throw Error('Dimension incorrecte')
   out.push(img.src)
  }
  return out
 })()`)
 assert.notEqual(...photos)
 const {openStore}=await import('../src/main/store.mjs')
 const path=join(app.getPath('userData'),'essai.sqlite')
 let db=openStore(path)
 const id=db.change({type:'add',name:'Test',photo:photos[0]})
 const previous=db.snapshot().parts[0]
 assert.equal(previous.photo,photos[0])
 db.change({type:'edit',id,previous,photo:photos[1]})
 db.close()
 db=openStore(path)
 assert.equal(db.snapshot().parts[0].photo,photos[1])
 db.close()
 console.log('Maquettes, illustrations et photos validées')
}
app.whenReady().then(check).then(()=>app.exit(0)).catch(e=>{console.error(e);app.exit(1)})
