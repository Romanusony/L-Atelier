const {app,dialog}=require('electron')
import('./app.mjs').catch(error=>{
  dialog.showErrorBox('L’Atelier', 'Ouverture impossible. '+error.message)
  app.exit(1)
})
