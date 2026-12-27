// Boîte HTML locale. Electron ne fournit pas de saisie window.prompt.
export function ask(label:string,initial=''){
 return new Promise<string|null>(resolve=>{
  const dialog=document.createElement('dialog')
  const form=document.createElement('form')
  const title=document.createElement('label')
  const input=document.createElement('input')
  const buttons=document.createElement('div')
  const cancel=document.createElement('button'),ok=document.createElement('button')
  title.textContent=label
  input.value=initial
  input.name='answer'
  input.maxLength=1000
  title.append(input)
  buttons.className='actions'
  cancel.type='button'
  cancel.textContent='Annuler'
  cancel.onclick=()=>dialog.close()
  ok.className='primary'
  ok.textContent='Valider'
  buttons.append(cancel,ok)
  form.append(title,buttons)
  form.onsubmit=e=>{e.preventDefault();dialog.close('ok')}
  dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==='ok'?input.value.trim():null)}
  dialog.append(form)
  document.body.append(dialog)
  dialog.showModal()
  input.select()
 })
}
