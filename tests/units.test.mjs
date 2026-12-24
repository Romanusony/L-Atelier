import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSI} from '../src/main/units.mjs'
test('Notations électroniques, préfixes et équivalences',()=>{
 for(const [text,n] of Object.entries({'1':1,'10':10,'100':100,'1k':1000,'1 kΩ':1000,'1 000 ohms':1000,'4k7':4700,'4.7k':4700,'4,7k':4700,'10k':10000,'100k':100000,'1M':1e6,'2M2':2.2e6,'0R47':.47,'4R7':4.7,'220R':220,'1m':.001}))assert.equal(parseSI(text,'Ω').value,n,text)
 for(const [text,n] of Object.entries({'100p':1e-10,'1n':1e-9,'4n7':4.7e-9,'100n':1e-7,'1000 nF':1e-6,'1u':1e-6,'1µF':1e-6,'1μF':1e-6,'10u':1e-5,'100uF':1e-4,'0.1uF':1e-7,'1mF':.001,'1F':1}))assert.equal(parseSI(text,'F').value,n,text)
 assert.equal(parseSI('4k7','Ω').preview,'4,7 kΩ · 4 700 Ω')
 assert.equal(parseSI('0,1uF','F').label,'100 nF')
 for(const text of ['','104','1kHz','1M','-2n','1..2F','1 2F'])assert.throws(()=>parseSI(text,'F'))
})
