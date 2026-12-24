const {app,BrowserWindow}=require('electron')
const {join,resolve}=require('node:path')
const {mkdirSync,writeFileSync,mkdtempSync}=require('node:fs')
mkdirSync(resolve('.tmp'),{recursive:true})
app.setPath('userData',mkdtempSync(resolve('.tmp/maquettes-')))
app.whenReady().then(async()=>{
 const dir=resolve('docs/maquettes')
 const {illustration}=await import('../src/main/illustrations.mjs')
 mkdirSync(join(dir,'v1-parts'),{recursive:true})
 ;['Résistances','Résistances','Condensateurs','Condensateurs','LED','Diodes'].forEach((cat,i)=>{
  writeFileSync(join(dir,'v1-parts',i+'.svg'),decodeURIComponent(illustration(cat,[1,2].includes(i)?'smd':'').split(',')[1]))
 })
 const win=new BrowserWindow({width:1360,height:850,useContentSize:true,show:false,webPreferences:{backgroundThrottling:false}})
 await win.loadFile(join(dir,'v1.html'))
 for(const k of 'ABCD'){
  console.log(k,await win.webContents.executeJavaScript(`(async()=>{
   document.querySelector('#switch').hidden=true
   document.querySelector('#switch').style.display='none'
   location.hash='${k}';render()
   await Promise.all([...document.images].map(img=>img.decode()))
   return [...document.querySelectorAll('article,aside,.submit')].map(e=>e.getBoundingClientRect().bottom)
  })()`))
  await new Promise(r=>setTimeout(r,220))
  const img=await win.webContents.capturePage()
  writeFileSync(join(dir,'V1-'+k+'.png'),img.resize({width:1360}).toPNG())
  writeFileSync(resolve('.tmp/'+k+'.png'),img.resize({width:600}).toPNG())
 }
 app.quit()
}).catch(e=>{console.error(e);app.exit(1)})
