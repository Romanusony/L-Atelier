import type {Draft} from './components.mjs'
export function visibleBands(part:Draft&{si?:number|null}):string[]
export function bands(part:{value?:string|null,si?:number|null,attributes?:Record<string,string>}):string[]
import type {Category} from './components.mjs'
export function illustration(category:string,mounting?:string,technology?:string):string
export function partImage(part:Draft&{category:string,mounting?:string,photo?:string|null,attributes?:Record<string,string>},categories?:Category[]):string
