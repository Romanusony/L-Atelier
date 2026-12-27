const {app,BrowserWindow}=require('electron')
const {mkdtempSync}=require('node:fs')
const {join}=require('node:path')
app.disableHardwareAcceleration()
require('node:fs').mkdirSync('.tmp',{recursive:true})
app.setPath('userData',mkdtempSync(join(require('node:path').resolve('.tmp'),'atelier-demo-')))
process.argv.push('--demo')
async function scenario(){
 const pause=()=>new Promise(resolve=>setTimeout(resolve,130))
 const click=async text=>{
  const button=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===text)
  if(!button)throw Error(text+' introuvable')
  button.click()
  await pause()
 }
 await pause()
 await click('Inventaire')
 const latest=(await window.atelier.read()).parts[0]
 const card=[...document.querySelectorAll('.partItem')].find(el=>el.querySelector('strong').innerText===latest.name)
 card.click()
 await pause()
 await click('Modifier la fiche')
 document.querySelector('[name=price]').value='1,03'
 document.querySelector('[name=value]').value='Essai fictif'
 await click('Confirmer')
 if((await window.atelier.read()).parts[0].unit_micros!==1030000)throw Error('Édition non enregistrée')
 await click('Projets')
 await click('Nouveau projet')
 document.querySelector('[name=name]').value='Essai fictif'
 await click('Confirmer')
 await click('Ajouter une ligne')
 document.querySelector('[name=ref]').selectedIndex=1
 await click('Confirmer')
 if((await window.atelier.read()).projects[0].lines[0].reserved!==1)throw Error('Réservation automatique absente')
 await click('Assembler')
 await click('Confirmer')
 await click('Annuler l’assemblage')
 await click('Confirmer')
 await click('Catalogue composants')
 await click('Saisie manuelle')
 for(const [k,v] of Object.entries({lcsc:'C987654',category:'Essai',name:'Puce fictive',date:'2026-01-01',source:'Fiction'}))document.querySelector('[name='+k+']').value=v
 await click('Confirmer')
 await click('Ajouter à une BOM')
 await click('Confirmer')
 await click('Paramètres')
 const data=await window.atelier.read()
 if(!data.demo||data.projects[0].lines.length!==2||data.parts[0].qty!==7||!document.body.innerText.includes('Mises à jour'))throw Error('État final incorrect')
 return 'Parcours Electron validé'
}
const entry=process.argv.includes('--archive')?'../release/v'+require('../package.json').version+'/win-unpacked/resources/app.asar/src/main/app.mjs':'../src/main/app.mjs'
import(entry).then(async()=>{
 const win=BrowserWindow.getAllWindows()[0]
 if(process.argv.includes('--v1')){
  const fs=require('node:fs')
  fs.mkdirSync('.tmp',{recursive:true})
  const capture=async name=>{
   await new Promise(resolve=>setTimeout(resolve,300))
   fs.writeFileSync('.tmp/'+name+'.png',(await win.webContents.capturePage()).resize({width:980}).toPNG())
  }
  await capture('home')
  console.log(await win.webContents.executeJavaScript('('+require('./register-scenario.cjs').toString()+')()'))
  await capture('stock')
  win.close()
  return
 }
 console.log(await win.webContents.executeJavaScript('('+scenario.toString()+')()'))
 if(process.argv.includes('--captures')){
  require('node:fs').mkdirSync('.tmp',{recursive:true})
  const run=code=>win.webContents.executeJavaScript(code)
  for(const [name,button] of [['groupes','Inventaire'],['galerie','Galerie'],['formulaire','Ajouter un composant']]){
   await run(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='${button}').click()`)
   await new Promise(resolve=>setTimeout(resolve,300))
   require('node:fs').writeFileSync('.tmp/'+name+'.png',(await win.webContents.capturePage()).resize({width:980}).toPNG())
  }
  await run("document.querySelector('dialog [aria-label=Fermer]').click()")
  await run("document.querySelector('.switch button').click()")
 }
 const inventory=require('./inventory-scenario.cjs')
 console.log(await win.webContents.executeJavaScript('('+inventory.toString()+')()'))
 win.close()
}).catch(err=>{console.error(err);app.exit(1)})
