export type Unit='Ω'|'F'|'H'|'A'|'V'|'W'|'Hz'
type Measure={unit:Unit,value:number,label:string,preview:string}
export function parseSI(input:string,unit:Unit):Measure
export function trySI(input:string,unit:Unit):Measure|null
export function formatSI(n:number,unit:Unit,prefix?:string):string
