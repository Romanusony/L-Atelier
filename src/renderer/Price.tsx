import {useState} from 'react'
import {money} from '../main/budget.mjs'

type Props={value:number|null,qty:number,currency:string,save:(v:string)=>Promise<boolean>,disabled?:boolean}
export function Price({value,qty,currency,save,disabled}:Props){
 const initial=value==null?'':money(BigInt(value))
 const [raw,set]=useState(initial)
 const valid=/^\d{1,6}([.,]\d{0,6})?$/.test(raw)
 const [units,fraction='']=raw.split(/[.,]/)
 return <div className="unitPrice" onClick={e=>e.stopPropagation()}>
 <input aria-label="Prix unitaire" disabled={disabled} inputMode="decimal" value={raw} placeholder="—"
 onChange={e=>set(e.target.value)} aria-invalid={!!raw&&!valid}
 onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape')set(initial)}}
 onBlur={async()=>{if(raw!==initial&&((raw&&!valid)||!await save(raw.replace(/[.,]$/,''))))set(initial)}}/>
 <small>{valid?money(BigInt(units+fraction.padEnd(6,'0'))*BigInt(qty))+' '+currency:raw?'Prix incorrect':'—'}</small></div>
}
