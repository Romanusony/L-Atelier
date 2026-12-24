export type Bin={box:string,drawer:string,slot:string}
export type Location=Bin&{id:number}
export type Category={name:string,custom:boolean,image:string}
export type Filters={query?:string,category?:string,mounting?:string,location?:number|null,sort?:string,min?:string,max?:string,excludeMin?:boolean,excludeMax?:boolean,footprint?:string,tolerance?:string,color?:string,voltage?:string,available?:boolean,low?:boolean}
export const mountings:Record<string,string>
export function canonical(name:string):string
export function formFields(category:string):{name:string,mpn:string,extra:string[]}
export function place(p:Bin):string
export function locationsFor(rows:Location[],q?:string):Location[]
export function inventory<T extends Bin & {name:string,category:string,mounting:string,location:number|null,qty:number}>(parts:T[],filters:Filters):T[]
import type {Unit} from './units.mjs'
export type Draft={name?:string,category?:string,value?:string|null,attributes?:Record<string,string>,mpn?:string,footprint?:string,mounting?:string}
export function identify(draft:Draft):{name:string,si:number|null,dimension:Unit|null}
export function equivalents<T extends Draft>(parts:T[],draft:Draft):T[]
export function displayValue(p:Draft&{si:number|null,dimension:Unit|null}):string
