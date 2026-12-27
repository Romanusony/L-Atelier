import type {Data} from '../renderer/main'
import type {Project} from '../renderer/Workshop'
export type Receipt={part_id:number,qty:number}
export type Capacity={id:number,name:string,left:number,maximum:number|null,now:number,blockers:string[],lines:{
 part_id:number|null,label:string,each:number|null,needed:number,available:number,missing:number,capacity:number|null
}[]}
export function simulate(data:Data,receipts?:Receipt[]):Capacity[]
export function ongoing(p:Project):boolean
export function manualGroups(lines:Project['lines']):Project['lines']
