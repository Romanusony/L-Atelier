// Décoder et réencoder localement pour réduire la taille et retirer les métadonnées.
export async function importPhoto(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)
  throw new RangeError('Choisissez une image PNG, JPEG ou WebP de 12 Mo maximum.')
 const bitmap=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,768/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
  canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/webp',0.82)
 }finally{bitmap.close()}
}
