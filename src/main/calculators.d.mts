import type {Unit} from './units.mjs'
export function circuit(input:Record<string,string>):Record<'voltage'|'current'|'resistance'|'power',number>
export function led(supply:string,forward:string,current:string):{resistance:number,standard:number,power:number,standardPower:number}
export function divider(input:string,top:string,bottom:string):number
export function network(values:string[],unit:Unit,parallel:boolean):number
export function encodeBands(value:string,tolerance?:number,count?:number,ppm?:number):string[]
export function decodeBands(bands:string[]):{resistance:number,tolerance:number}
