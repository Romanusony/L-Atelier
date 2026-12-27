import {amount,date,clean,requireValid as check} from './catalog.mjs'
import {image} from './parts.mjs'
const units={Tension:['V','mV','µV'],Courant:['A','mA','µA'],Résistance:['Ω','kΩ','MΩ','mΩ'],Température:['°C','K','°F'],Fréquence:['Hz','kHz','MHz','GHz']}
function value(v){
 check(typeof v==='string'&&/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(v)&&v.length<40,'Valeur numérique incorrecte')
 return Number(v.replace(',','.'))
}
export function recordMeasurement(db,a){
 check(Object.hasOwn(units,a.kind)&&units[a.kind].includes(a.unit),'Unité incompatible avec la mesure')
 check(Boolean(a.part)!==Boolean(a.project)&&typeof a.conforms==='boolean'&&date(a.taken),'Cible, date ou statut invalide')
 const part=a.part?amount(a.part):null,project=a.project?amount(a.project):null,card=a.card?amount(a.card):null
 if(part)check(!card&&db.prepare('SELECT 1 FROM stock WHERE id=?').get(part),'Composant indisponible')
 else{
  const p=db.prepare('SELECT costs FROM project WHERE id=? AND archived=0').get(project)
  check(p&&(!card||card<=JSON.parse(p.costs).boards),'Carte ou projet indisponible')
 }
 return db.prepare(`INSERT INTO measurement(part_id,project_id,card,kind,unit,taken,instrument,note,expected,measured,conforms,photo)
  VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(part,project,card,a.kind,a.unit,a.taken,clean(a.instrument,150,true),clean(a.note,3000),
   a.expected===''?null:value(a.expected),value(a.measured),Number(a.conforms),image(a.photo)||null).lastInsertRowid
}
