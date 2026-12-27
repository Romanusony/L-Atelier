import type {Project} from '../renderer/Workshop'
export function diagram(lines:Project['lines'],options:{reverse:boolean,intensity:number,mode:string}):{
 components:{x:number,y:number,label:string,id:number,part_id:number|null}[],path:string,height:number,
 visible:boolean,animate:boolean,duration:number,width:number,color:string,notice:string
}
