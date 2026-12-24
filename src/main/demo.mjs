export function seed(db){
  const rows=[
    ['ESP32-WROOM-32','Module','SMD','Espressif',8,3],
    ['BME280','Capteur','LGA-8','Bosch',2,5],
    ['Résistance 10 kΩ','Résistance','0603','Yageo',240,50],
    ['LED rouge','Diode','5 mm','Kingbright',4,10],
    ['AMS1117-3.3','Régulateur','SOT-223','AMS',16,5],
    ['100 nF · X7R','Condensateur','0805','Murata',82,20],
    ['2N2222A','Transistor','TO-92','ST',0,4],
    ['USB type C','Connecteur','16 pins','GCT',12,4],
    ['NE555P','Minuteur','DIP-8','TI',7,2]
  ]
  rows.reverse().forEach(([name,category,footprint,maker,qty,threshold],j)=>
    db.change({type:'add',name,category,footprint,maker,qty,threshold,box:'ABC'[j%3],drawer:'0'+(j+1),slot:'',mpn:'',lcsc:''}))
  db.change({type:'move',id:9,delta:-1,reason:'Station météo'})
}
