// Profil isolé, sans réseau, sans boîte de dialogue système ni installation.
const {app,BrowserWindow,session}=require('electron')
const {join,resolve}=require('node:path')
const {mkdtempSync,mkdirSync,writeFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const root=resolve('.tmp/checks')
mkdirSync(root,{recursive:true})
app.setPath('userData',mkdtempSync(join(root,'atelier-demo-')))
app.disableHardwareAcceleration()
process.argv.push('--demo')
async function run(){
 await app.whenReady()
 const requests=[],errors=[]
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,done)=>{
  requests.push(details.url);done({cancel:true})
 })
 const entry=process.argv.includes('--archive')?'../release/v'+require('../package.json').version+'/win-unpacked/resources/app.asar/src/main/app.mjs':'../src/main/app.mjs'
 await import(entry)
 const win=BrowserWindow.getAllWindows()[0]
 const wc=win.webContents
 wc.on('console-message',d=>{if(d.level==='error')errors.push(d.message)})
 const js=s=>wc.executeJavaScript(s).catch(e=>{throw Error(s+' · '+e.message)})
 const pause=()=>new Promise(r=>setTimeout(r,350))
 async function ready(expr){
  const limit=Date.now()+15000
  while(!await js(expr)){
   if(Date.now()>limit)throw Error('État absent · '+expr+' · '+await js('document.body.innerText.slice(0,600)'))
   await pause()
  }
 }
 async function click(label){
  const get='[...document.querySelectorAll("button")].find(el=>el.textContent.trim()==='+JSON.stringify(label)+')'
  await ready('!!'+get)
  await js(get+'.click()')
  await pause()
 }
 async function capture(name){
  await pause()
  if(!name.startsWith('montage'))assert(!await js('document.body.innerText.includes("Factures et dépenses")'),name+' affiche une ancienne fiche')
  const page=await wc.capturePage()
  assert(!page.isEmpty())
  writeFileSync(join(root,name+'.png'),page.resize({width:1060}).toPNG())
  assert(await js('document.body.scrollWidth<=innerWidth'),name+' dépasse la fenêtre')
 }
 await ready('!!document.querySelector(".quick")')
 await js('window.confirm=()=>true;void 0')
 const act=async a=>{
  const result=await js('window.atelier.save('+JSON.stringify(a)+')')
  assert(!result.error,result.error)
  return result.id
 }
 const id=await act({type:'project',name:'Balise Atlas fictive',kind:'Essai',status:'En cours',description:'Prototype de test',priority:'Normale',notes:'',start:'',due:'',image:''})
 await act({type:'boards',id,revision:0,boards:3})
 await act({type:'line',id,revision:1,part:7,qty:2,designators:'R1, R2'})
 await act({type:'line',id,revision:2,part:6,qty:2,designators:'D1, D2'})
 await act({type:'purchase',part:6,qty:2,price:'0,30',currency:'EUR',confirmed:true})
 await act({type:'storage',name:'Casier fictif',kind:'Tiroir',cells:4})
 await act({type:'kit',action:'Créer',name:'Kit fictif',category:'Test',description:'Essai',margin:0,projects:[id],items:[{part_id:4,qty:2}]})
 const reload=()=>new Promise(r=>{wc.once('did-finish-load',r);wc.reload()})
 for(const theme of ['light','dark']){
  await act({type:'preference',key:'theme',value:theme})
  await reload()
  await ready('document.documentElement.dataset.theme==="'+theme+'"')
  await capture('accueil-'+theme)
  await click('Inventaire')
  await capture('inventaire-'+theme)
  if(theme==='dark'){
   await js(`const scan=document.querySelector('[name=scan]');scan.closest('details').open=true;scan.value='ATP7';scan.form.requestSubmit()`)
   await ready('document.querySelector(".partDetail h2")?.textContent.includes("10 kΩ")')
  }
  await click('Achats')
  await capture('achats-'+theme)
  if(theme==='dark'){
   await js('window.confirm=()=>true;void 0')
   await click('Marquer commandé')
   await click('Confirmer la réception')
   await ready('!!document.querySelector("dialog [name=answer]")')
   await js('document.querySelector("dialog [name=answer]").value="0,25"')
   await click('Valider')
   await ready('(async()=> (await window.atelier.read()).orders[0].status==="Reçu")()')
  }
  await click('Projets')
  await js('document.querySelector(".projectCard").click()')
  await ready('!!document.querySelector(".bench")')
  await js("window.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,key:'g'}))")
  await ready('!!document.querySelector(".bench figure")')
  await js('document.querySelector(".production").scrollIntoView()')
  await capture('montage-'+theme)
  await js('window.confirm=()=>true;void 0')
  if(theme==='dark'){
   for(const key of ['ArrowRight','ArrowLeft']){
    await js("window.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,key:'"+key+"'}))")
    await pause()
   }
   await ready('(async()=> (await window.atelier.read()).projects[0].guideLog[0].action==="Précédent")()')
   await click('Posé');await click('Posé')
   await click('Valider la carte et le stock')
   await ready('(async()=> (await window.atelier.read()).projects[0].built===1)()')
  }else await click('Abandonner cette carte')
  await click('PCB')
  await js(`const mode=document.querySelector("section.wide select");mode.value="animé";mode.dispatchEvent(new Event('change',{bubbles:true}));mode.scrollIntoView()`)
  await ready('!!document.querySelector(".circuit animate")')
  await capture('circuit-'+theme)
  await click('Kits')
  await capture('kits-'+theme)
  await click('Statistiques')
  await ready('!!document.querySelector(".meter")')
  await capture('stats-'+theme)
  await click('Rangements')
  await capture('plan-'+theme)
  if(theme==='dark'){
   await js("window.print=()=>{};void 0")
   await click('Imprimer les étiquettes')
   await ready('document.querySelectorAll(".printLabels .qrLabel svg").length===6')
   assert(await js("document.querySelector('.printLabels>div').style.width==='60mm'"))
   const pdf=await wc.printToPDF({pageSize:'A4',printBackground:true})
   assert.equal(pdf.subarray(0,5).toString(),'%PDF-')
   writeFileSync(join(root,'etiquettes-qr.pdf'),pdf)
   await js("window.dispatchEvent(new Event('afterprint'))")
   win.setSize(1000,700)
   await click('Accueil')
   await capture('compact')
  }
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(requests,[])
 console.log('Parcours Atelier hors ligne réussi, thèmes clair et sombre, 17 captures et impression virtuelle')
 win.close()
}
run().catch(e=>{console.error(e);app.exit(1)})
