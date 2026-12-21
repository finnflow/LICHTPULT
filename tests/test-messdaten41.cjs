'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {original,cadence,report}=require('../server/kamera/analyse/analyse.cjs')
const spur=require('../server/kamera/analyse/lichtspur.cjs')
const ref=original()
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const names=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
const {glanz40,previewFrames,dinner29}=Function('exports','module',
 names.map(read).join('\n;')+';return {glanz40,previewFrames,dinner29}')()
const quiet=previewFrames(glanz40())

test('Zeitbasis zählt n−1 Abstände und trennt Median, Mittelwert, p95 und >50 ms',()=>{
 const times=[1e6]
 for(const d of [...Array(15).fill(25),50,50,50,70,100])times.push(times.at(-1)+d)
 const expected={kameraFpsMittel:28.78,bildabstandP95Ms:70,abstaendeUeber50Ms:2,anteilUeber50MsProzent:10}
 assert.deepEqual(cadence(times),expected)
 assert.deepEqual(cadence([400,450,500]),{kameraFpsMittel:20,bildabstandP95Ms:50,abstaendeUeber50Ms:0,anteilUeber50MsProzent:0})
 // Exercise the file-reading entry point without writing a capture to disk.
 const file=require.resolve('../server/kamera/analyse/analyse.cjs')
 const memory={
  readFileSync:(p,...args)=>p.endsWith('timestamps.json')?JSON.stringify(times):fs.readFileSync(p,...args),
  statSync:()=>({size:times.length*12288}),openSync:()=>1,closeSync(){},
  readSync(fd,dst,offset,len){dst.fill(0,offset,offset+len);return len}
 }
 const source=fs.readFileSync(file,'utf8').replace(/^#![^\n]*/,'')
 const mod={exports:{}}
 vm.compileFunction(source,['module','require','__dirname'],{filename:file})(mod,name=>name==='node:fs'?memory:require(name),path.dirname(file))
 const data=mod.exports.analyse('synthetisch')
 assert.equal(data.kameraFps,40)
 assert.equal(data.aufnahmeluecken.length,2)
 const legacy={...data}
 for(const [k,v] of Object.entries(expected)){
  assert.equal(data[k],v)
  delete legacy[k]
 }
 const md=report(data)
 assert.match(md,/28,78 Bilder\/s/)
 assert.match(md,/95\. Perzentil der Bildabstände beträgt 70 ms/)
 assert.match(md,/2 von 20 Abständen \(10 %\)/)
 assert.equal(md.replace(/Die Aufnahme enthält im Mittel .*?\n\n/,''),report(legacy))
})

// Simulate a 2× logical raster. Only decoded app frames, no recorded bytes.
function capture(kind,{offset=3000,rate=30,duration=5100,jitter=0,noise=0,cast=false,reverse=false}={}){
 let state=737
 function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296-.5}
 const img=Buffer.alloc(12288),rows=[]
 for(let i=0;i<duration*rate/1000;i++){
  const t=i*1000/rate+(i?jitter*random():0)
  const k=(1440+Math.floor(((reverse?duration-t:t)-offset)/50))%1440
  const src=kind==='ruhig'&&k>=1280?quiet[k-1280]:
   kind==='solo'?ref[k%160]:kind==='gold'?dinner29[0].draw((k/160+.5)%1):kind==='still'?ref[0]:ref[k]
  for(let n=0;n<4096;n++){
   const j=3*((n>>8)*64+((n%128)>>1))
   for(let c=0;c<3;c++){
    const v=src[j+(kind==='mono'?0:c)]*(cast?[.5,.5,1.2][c]:1)+noise*random()
    img[3*n+c]=Math.max(0,Math.min(255,Math.round(v)))
   }
  }
  rows.push(spur.detect(img,t))
 }
 return rows
}
for(const opt of [{rate:30},{rate:60,offset:2709,noise:5,jitter:2},{rate:30,offset:3182,noise:5,jitter:3,cast:true}]){
 test('Beide Logoübergänge bei '+opt.rate+' Bildern/s, '+(opt.cast?'Blaustich':'Gold')+', Versatz '+(opt.offset||3000)+' ms',()=>{
  const results=['original','ruhig'].map(kind=>spur.analyse(capture(kind,opt)))
  for(const [i,result] of results.entries()){
   assert.equal(result.uebergaenge.length,1)
   const v=result.uebergaenge[0]
   assert.equal(v.art,i?'Ruhiger Glanz':'Doppelglanz')
   assert.equal(v.methode,opt.cast?'Blau minus Rot':'Weißlicht')
   assert.ok(Math.abs(v.mitteMs-(opt.offset||3000)-600)<100)
   assert.equal(v.lichtwechsel100Ms.bisMs-v.lichtwechsel100Ms.vonMs,100)
   assert.ok(v.spalten100Ms)
   assert.ok(spur.report(result).includes(v.art))
   assert.doesNotMatch(spur.report(result),/keine Aussage/)
  }
  const [a,b]=results.map(r=>r.uebergaenge[0])
  assert.ok(a.ueberlappung>b.ueberlappung+.15)
  assert.ok(a.lichtwechsel100Ms.aenderung>b.lichtwechsel100Ms.aenderung+.2)
  assert.ok(a.spalten100Ms.aenderung>b.spalten100Ms.aenderung*2)
  // No sudden jump is required to locate the quiet transition.
  assert.deepEqual(results[1].blenden,[])
 })
}
test('Kein Übergang aus einem Goldsolo, dem ersten Kapitel, Standbild, Graustufen oder Rücklauf',()=>{
 for(const kind of ['gold','solo','still','mono','ruckwaerts']){
  const rows=capture(kind,{duration:12500,reverse:kind==='ruckwaerts'})
  const result=spur.analyse(rows)
  assert.deepEqual(result.uebergaenge,[],kind)
  assert.deepEqual(result.blenden,[],kind)
 }
})
test('Kein vollständiger Befund ohne Vorlauf, Nachlauf oder mit Aufnahmelücke über der Blende',()=>{
 const rows=capture('ruhig')
 for(const incomplete of [
  rows.filter(r=>r.t>1750),
  rows.filter(r=>r.t<3650),
  rows.filter(r=>r.t<2550||r.t>2750),
  rows.filter(r=>r.t<3500||r.t>3690)
 ]){
  assert.deepEqual(spur.analyse(incomplete).uebergaenge,[])
 }
})
test('Zwei unabhängige Durchgänge ohne vorgegebene Umlaufzeit',()=>{
 const a=capture('original'),b=capture('ruhig').map(p=>({...p,t:p.t+67500}))
 const r=spur.analyse(a.concat(b)).uebergaenge
 assert.deepEqual(r.map(e=>e.art),['Doppelglanz','Ruhiger Glanz'])
 assert.equal(r[1].mitteMs-r[0].mitteMs,67500)
})
