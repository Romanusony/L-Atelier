import type {Data,Part} from '../renderer/main'
import type {Project} from '../renderer/Workshop'
export function globalSearch(data:Data,query:string):{components:Part[],projects:Project[],locations:Data['locations'],documents:{id:number,name:string,project:string}[],notes:(Part|Project)[]}
export function dashboard(data:Data):{references:number,total:number,low:Part[],ongoing:Project[],tasks:Project['tasks'],latest:Part[],unplaced:Part[],used:number,pcb:Project[]}
