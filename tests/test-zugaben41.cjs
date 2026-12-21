'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),zlib=require('node:zlib')
const file=require.resolve('../server/kamera/analyse/zugaben41.cjs'),folder=path.dirname(file)
const {original}=require('../server/kamera/analyse/analyse.cjs')
const {vorlagen,pack}=require('../server/kamera/analyse/referenz-zugaben41.cjs')
const {measure,report,sample,motive}=require(file)
const frames=vorlagen(),film=original(),extras=frames.slice(0,480),club=film.concat(extras)
const order=['Warp','Spiegelkugel','Panther','Groove Crew','Doppelvinyl','Subwoofer']
test('Kleine Vier-Bit-Vorlagen folgen den dekodierten lokalen GIFs',()=>{
 assert.deepEqual(order,motive)
 assert.equal(frames.length,496)
 const data=fs.readFileSync(path.join(folder,'zugaben41.bin.gz'))
 assert.ok(data.length<40000)
 assert.deepEqual(zlib.gunzipSync(data),pack(frames))
})
// Alle Aufnahmen entstehen im Arbeitsspeicher. Gamma, Bildrauschen, variable
// Helligkeit und eine verschobene Kamera werden vor dem Abgleich simuliert.
function raster(dst,src,dx=0,t=0){
 const gain=.72+.12*Math.sin(t/240),noise=dx?5:0
 let state=17+Math.floor(t)
 for(let n=0;n<4096;n++){
  const p=3*((n>>8)*64+(Math.min(127,Math.max(0,(n%128)+dx))>>1))
  for(let c=0;c<3;c++){
   state=(Math.imul(state,1664525)+1013904223)>>>0
   dst[3*n+c]=Math.round(11+gain*255*(src[p+c]/255)**.83+noise*(state/2**32-.5))
  }
 }
 return dst
}
const buf=Buffer.alloc(12288)
function capture(offset,duration,rate=30,dx=0){
 const rows=[]
 for(let i=0;i<duration*rate/1000;i++){
  const t=i*1000/rate+Math.sin(i)*2,k=Math.floor((offset+t)/50)%club.length
  rows.push(sample(raster(buf,club[k],dx,t),t))
 }
 return rows
}
const rows=capture(71072,26500,30,1)
function series(a,n=1){
 const result=measure(a)
 assert.equal(result.reihen.length,n,report(result))
 return result.reihen[0]
}
test('Alle sechs Motive bei bewegter Belichtung, Bildrauschen, Versatz und unregelmäßigem Takt',()=>{
 const r=series(rows)
 assert.ok(Math.abs(r.warpStartSollMs-928)<25)
 assert.deepEqual(r.ankermotive,['Spiegelkugel','Panther','Groove Crew','Subwoofer'])
 assert.deepEqual(r.motive.map(m=>m.motiv),order)
 assert.ok(r.motive.every(m=>m.erkannt&&m.medianR>.88))
 assert.ok(r.zeitanker>250&&r.ankerP95Ms<=100)
 assert.ok(r.rueckkehr.letzterSubwooferMs<24928&&r.rueckkehr.erstesGoldlogoMs>=24928)
 const text=report(measure(rows))
 assert.match(text,/96 s Sollzeit/)
 assert.match(text,/Subwoofer → Goldlogo/)
})
test('Später Beginn mit 60 fps, nur letzte drei Motive, kein angenommener Umlauftakt',()=>{
 const a=capture(84412,12900,60)
 const r=series(a.concat(a.map(f=>({...f,t:f.t+97200}))),2)
 assert.deepEqual(r.motive.map(m=>m.erkannt),[false,false,false,true,true,true])
 assert.ok(Math.abs(r.warpStartSollMs+12412)<20)
 assert.ok(r.rueckkehr)
})
test('Keine Behauptung über fehlende, eingefrorene oder zeitlich falsche Motive',()=>{
 const black=sample(Buffer.alloc(12288),0)
 const still=rows.find(f=>f.t>6100)
 for(const replacement of [null,black,still]){
  const a=rows.flatMap(f=>f.t>=4925&&f.t<8925?replacement?[{...replacement,t:f.t}]:[]:[f])
  const r=series(a)
  assert.deepEqual(r.motive.map(m=>m.erkannt),[true,false,true,true,true,true])
  assert.ok(r.rueckkehr)
 }
 const shuffled=rows.map(f=>f.t>=4925&&f.t<8925?{...f,t:f.t+4000}:
  f.t>=8925&&f.t<12925?{...f,t:f.t-4000}:f).sort((a,b)=>a.t-b.t)
 assert.deepEqual(series(shuffled).motive.map(m=>m.erkannt),[true,false,false,true,true,true])
})
test('Kein Übergang aus Kameralücke, blauem Logo, fehlendem Nachlauf oder fehlendem Subwoofer',()=>{
 const blue=sample(raster(buf,film[1280]),0)
 assert.equal(blue.gold,false)
 for(const partial of [
  rows.filter(f=>f.t<24830||f.t>25030),
  rows.map(f=>f.t>24928?{...blue,t:f.t}:f),
  rows.filter(f=>f.t<25100),
  rows.filter(f=>f.t<20925||f.t>24928)
 ])assert.equal(series(partial).rueckkehr,null)
})
test('72-s-Premiere, ein einzelnes Motiv in Schleife, Standbild und Rücklauf liefern keine Reihe',()=>{
 const solo=rows.filter(f=>f.t>=4925&&f.t<8925)
 const loop=Array.from({length:6},(_,k)=>solo.map(f=>({...f,t:f.t+4000*k}))).flat()
 const a=capture(0,72000)
 const still=rows.map(f=>({...solo[0],t:f.t}))
 const reverse=rows.map((f,i)=>({...rows.at(-i-1),t:f.t}))
 for(const partial of [a,loop,still,reverse]){
  const result=measure(partial)
  assert.deepEqual(result.reihen,[])
  assert.match(report(result),/Keine belastbare/)
 }
})
test('Dateizugriff rein lesend, Rohdaten mit Feld, fremder Zeitursprung und ungültige Eingaben',()=>{
 const times=Array.from({length:320},(_,i)=>1234567+i*50)
 let field=[63.5,15.5,128,32,0,0],bytes=times.length*12288,reads=0,closes=0
 const memory={
  readFileSync:(p,...args)=>p.endsWith('timestamps.json')?JSON.stringify(times):
   p.endsWith('feld.json')?JSON.stringify({feld:field}):fs.readFileSync(p,...args),
  statSync:()=>({size:bytes}),openSync(p,mode){assert.equal(mode,'r');return 1},
  readSync(fd,dst){raster(dst,club[(1640+reads++)%1920]);return dst.length},
  closeSync(){closes++}
 }
 const source=fs.readFileSync(file,'utf8').replace(/^#![^\n]*/,'')
 const mod={exports:{}}
 vm.compileFunction(source,['module','require','__dirname'],{filename:file})(mod,
  name=>name==='node:fs'?memory:name.startsWith('.')?require(path.join(folder,name)):require(name),folder)
 const {analyse,fromField}=mod.exports
 const r=analyse('synthetisch',fromField('synthetisch'))
 assert.equal(closes,1)
 assert.equal(reads,times.length)
 assert.equal(r.dauerMs,15950)
 assert.ok(Math.abs(r.reihen[0].warpStartSollMs+10000)<=25)
 assert.ok(r.reihen[0].rueckkehr)
 field[2]=0
 assert.throws(()=>fromField('synthetisch'),/Ausrichtung/)
 bytes--
 assert.throws(()=>analyse('synthetisch'),/Bilddaten/)
 bytes++
 times[5]=times[4]
 assert.throws(()=>analyse('synthetisch'),/Zeitstempel/)
})
