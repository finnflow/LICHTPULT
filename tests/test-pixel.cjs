'use strict'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
// Load the local browser module. No expression text gets passed to the JS runtime.
const compile=vm.runInThisContext(read('../dist/pixel.js')+'\ncompilePixel26')
const base={format:'lichtpult-1',name:'Test',beats:8,palette:['#000000','#ffffff']}
const value=(light,t=0,vars)=>compile({...base,vars,light}).draw(t)
const gray=(s,v,t=0)=>assert.equal(value(s,t)[0],new Uint8ClampedArray([255*v])[0],s)
gray('1+2*3-6',1)
gray('.5^2',.25)
gray('2^3^2/1024',.5)
gray('-2^2+4',0)
gray('-(-2)^2+4',0)
gray('2^-3',.125)
gray('(1.2e-2+3.8E-2)*10',.5)
gray('1/0',0)
gray('sqrt(-1)',0)
gray('log(0)',0)
gray('exp(1000)',0)
gray('sin(tau*t)',1,.25)
gray('cos(pi*t)',.5,1/3)
gray('abs(-.7)',.7)
gray('sqrt(.81)',.9)
gray('pow(2,-1)',.5)
gray('fract(-1.25)',.75)
gray('mod(-1,4)/4',.75)
gray('mix(.2,.8,smoothstep(0,1,.5))',.5)
gray('clamp(2,.1,.9)',.9)
gray('min(max(.3,.4),.8)',.4)
gray('hypot(.3,.4)',.5)
gray('atan2(1,1)/pi',.25)
gray('round(1.5)-floor(1.2)-ceil(.4)',0)
gray('log(exp(.72))',.72)
gray('t',.4,1.4)
assert.equal(value('u',.3,{p:'t*2',u:'p+.1'})[0],178)
assert.deepEqual([...compile({...base,palette:['#000000','#FF0044','#ffffff'],light:'.5'}).draw(0).slice(0,3)],[255,0,68])
const frame=value('(col+64*row)/1023')
for(let i=0;i<1024;i++)assert.equal(frame[3*i],Math.round(i*255/1023))
assert.deepEqual(value('sin(a)*.5+.5'),value('sin(atan2(y,x))*.5+.5'))
assert.deepEqual(value('r/5'),value('hypot((col-31.5)/8,(7.5-row)/8)/5'))
const badFormula=['', 'NaN','undefined','1e400','0xff','window.alert(1)','sqrt','constructor','prototype','x.constructor','this','globalThis','sin(Math.PI)','sin(1,2)','min(1)','sqrt()','unknown','2x','.','1;1','[]','{}','x = 1','x[y]', '1-','()','(1','1)','//','*/','a?1:0','2^','1+2=3','1 '.repeat(400),'1+'.repeat(161)+'1','('.repeat(25)+'1'+')'.repeat(25),'1^'.repeat(90)+'1','-'.repeat(26)+'4','0.5x','2..5','x + ☀']
for(const s of badFormula)assert.throws(()=>value(s),Error,s)
for(const v of [null,[],{},true,false,NaN,Infinity,-Infinity,undefined])assert.throws(()=>value(v))
for(const update of [
 {format:'other'},{name:''},{name:'<script>'},{name:'x'.repeat(33)},
 {beats:4},{beats:12},{beats:'8'},{palette:[]},{palette:['#000000']},{palette:new Array(9).fill('#fff000')},
 {palette:['black','#FFFFFF']},{vars:null},{vars:[]},{vars:{p:'q',q:'p'}},{vars:{v:'v+1'}},
 {vars:{x:'3'}},{vars:{pow:'1'}},{vars:JSON.parse('{"__proto__":"1"}')},{vars:{constructor:'1'}},
 {vars:Object.fromEntries(Array.from({length:13},(_,i)=>['n'+i,'1']))},{script:'hack'}
])assert.throws(()=>compile({...base,light:'0',...update}))
for(const key of ['nordlicht','orbit']){
 const obj=JSON.parse(read('../examples/pixel-'+key+'.json'))
 const anim=compile(obj),start=performance.now()
 const frames=Array.from({length:80},(_,i)=>anim.draw(i/80))
 const elapsed=performance.now()-start
 assert.equal(anim.name,obj.name)
 assert.equal(anim.beats,obj.beats)
 assert.deepEqual(frames[0],anim.draw(1))
 assert.deepEqual(frames[12],anim.draw(12/80))
 assert.equal(new Set(frames.map(f=>Buffer.from(f).toString('base64'))).size,80)
 assert(frames.every(f=>f.length===3072&&f instanceof Uint8ClampedArray&&f.some(v=>v>128)&&f.some(v=>v===0)))
 console.log(key,'80 distinct RGB frames, loop OK,',Math.round(elapsed),'ms')
}
console.log('Coordinates, arithmetic, input limits and rejected expressions OK')
