import type {Category} from './components.mjs'
export function illustration(category:string,mounting?:string,technology?:string):string
export function partImage(part:{category:string,mounting?:string,photo?:string|null,attributes?:Record<string,string>},categories?:Category[]):string
