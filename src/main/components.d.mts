export type Bin={box:string,drawer:string,slot:string}
export type Location=Bin&{id:number}
export type Category={name:string,custom:boolean,image:string}
export type Filters={query?:string,category?:string,mounting?:string,location?:number|null,sort?:string}
export const mountings:Record<string,string>
export function canonical(name:string):string
export function formFields(category:string):{name:string,mpn:string,extra:string[]}
export function place(p:Bin):string
export function locationsFor(rows:Location[],q?:string):Location[]
export function inventory<T extends Bin & {name:string,category:string,mounting:string,location:number|null,qty:number}>(parts:T[],filters:Filters):T[]
