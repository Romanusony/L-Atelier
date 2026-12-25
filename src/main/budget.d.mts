import type {Project} from '../renderer/Workshop'
export const headings:Record<string,string>
export const coverage:Record<string,string>
export function money(n:bigint):string
export function budget(p:Project):{items:{key:string,currency:string,value:bigint,covers:string[],number?:string}[],missing:number,totals:{currency:string,value:bigint,each:bigint,components:bigint,jlc:bigint,other:bigint}[]}
