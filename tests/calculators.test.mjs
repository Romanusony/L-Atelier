import test from 'node:test'
import assert from 'node:assert/strict'
import {led,circuit,network,divider,encodeBands,decodeBands} from '../src/main/calculators.mjs'
test('Loi d’Ohm, puissance, LED, diviseur, réseaux et anneaux',()=>{
 const expected={voltage:10,current:.5,resistance:20,power:5}
 const keys=Object.keys(expected)
 for(const a of keys)for(const b of keys)if(a!==b)assert.deepEqual(circuit({[a]:expected[a],[b]:expected[b]}),expected)
 assert.equal(led('5V','2V','10mA').standard,330)
 assert.throws(()=>led(2,3,.01))
 assert.equal(divider(5,'1k','1k'),2.5)
 assert.equal(network(['1k','1k'],'Ω',true),500)
 assert.equal(network(['1k','1k'],'Ω',false),2000)
 assert.equal(network(['1u','1u'],'F',false),5e-7)
 assert.equal(network(['1u','1u'],'F',true),2e-6)
 assert.deepEqual(encodeBands('4k7'),['jaune','violet','rouge','or'])
 for(const resistance of [0.47,1,4700,12300])assert.deepEqual(decodeBands(encodeBands(resistance)),{resistance,tolerance:5})
 assert.throws(()=>decodeBands(['or','noir','rouge','or']))
})
