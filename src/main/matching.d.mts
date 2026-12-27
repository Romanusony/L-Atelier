import type {Part} from '../renderer/main'
export type Review={first_id:number,second_id:number,first_version:number,second_version:number,decision:string}
export function duplicates(parts:Part[],reviews:Review[],offset?:number):{first:Part,second:Part,reasons:string[],differences:string[],decision?:string}[]
export function suggest(parts:Part[],part:Part,percent:number):{items:Part[],reason:string,confidence:string}[]
