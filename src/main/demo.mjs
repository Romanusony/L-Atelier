export function seed(db){
  const rows=[
    ['Carte Atlas','Devkits / cartes de développement','Carte','Atelier fictif',8,3,'na'],
    ['Capteur météo','Capteurs','LGA-8','Atelier fictif',2,5,'smd'],
    ['Résistance 10 kΩ','Résistances','Axial','Atelier fictif',240,50,'tht'],
    ['LED rouge','LED','5 mm','Atelier fictif',4,10,'tht'],
    ['Régulateur 3 V','Régulateurs de tension','SOT-223','Atelier fictif',16,5,'smd'],
    ['Condensateur 100 nF','Condensateurs','0805','Atelier fictif',82,20,'smd'],
    ['Transistor NPN','Transistors','TO-92','Atelier fictif',0,4,'tht'],
    ['Écran OLED','Écrans','Module','Atelier fictif',12,4,''],
    ['Microcontrôleur','Microcontrôleurs','DIP-8','Atelier fictif',7,2,'tht']
  ]
  rows.reverse().forEach(([name,category,footprint,maker,qty,threshold,mounting],j)=>
    db.change({type:'add',name,category,footprint,maker,qty,threshold,mounting,box:j%3?'Casier '+(j%3===1?'A':'B'):'',drawer:['','02','05'][j%3],slot:'',mpn:'FX-0'+(j+1),lcsc:''}))
  db.change({type:'move',id:9,delta:-1,reason:'Station météo'})
}
