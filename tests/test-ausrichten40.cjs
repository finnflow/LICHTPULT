'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const {createRequire}=require('node:module')
const file=require.resolve('../server/kamera/analyse/ausrichten.cjs')
const local=createRequire(file)
const mark=local('./analyse.cjs').original()[30]
const bytes=128*32*3

// 30 synthetische Bilder im RAM. Die drei Phasen liefern Bewegung
// und eine klar zuordenbare Wortmarke, mit denselben Lücken in jeder Phase.
function measure({cols=[],rows=[],still=false,logo=true,exportFrames=true}={}){
 const dark=Buffer.alloc(bytes),light=Buffer.alloc(bytes),word=Buffer.alloc(bytes)
 for(let y=3;y<29;y++)for(let x=8;x<120;x++){
  if(cols.includes(x)||rows.includes(y))continue
  const i=3*(128*y+x)
  const u=Math.floor((x-8)*64/112),v=Math.floor((y-3)*16/26)
  light.fill(240,i,i+3)
  mark.copy(word,i,3*(64*v+u),3*(64*v+u+1))
 }
 const phases=still?[word]:[dark,light,logo?word:light]
 let written=0
 const memory={
  readFileSync:()=>JSON.stringify(Array.from({length:30},(_,i)=>i*35)),
  statSync:()=>({size:30*bytes}),
  openSync(){return 1},closeSync(){},mkdirSync(){},writeFileSync(){},
  readSync(fd,dst,offset,len,pos){return phases[pos/bytes%phases.length].copy(dst,offset,0,len)},
  writeSync(fd,data){written+=data.length;return data.length}
 }
 const source=fs.readFileSync(file,'utf8').replace(/^#![^\n]*/,'')
 const mod={exports:{}}
 vm.compileFunction(source,['module','require'],{filename:file})(mod,name=>name==='node:fs'?memory:local(name))
 const info=mod.exports.processCapture('synthetisch',{exportFrames})
 assert.equal(written,exportFrames?30*bytes:0)
 return info
}

test('Bildfeld bleibt bei zwei dunklen Spalten und einer dunklen Zeile vollständig',()=>{
 const clean=measure(),gaps=measure({cols:[55,56,86],rows:[16]})
 assert.deepEqual(clean.initial,[63.5,15.5,112,26,0,0])
 assert.deepEqual(gaps.initial,clean.initial)
 assert.ok(gaps.korrelation>.8)
 for(const [i,p] of gaps.feld.entries())assert.ok(Math.abs(p-clean.feld[i])<1)
})

test('Größere Trennstreifen, Standbild und Fläche ohne Wortmarke werden abgelehnt',()=>{
 for(const bad of [{cols:[62,63,64]},{rows:[15,16]},{still:true}]){
  assert.throws(()=>measure(bad),/bewegte 4:1-Fläche/)
 }
 assert.throws(()=>measure({logo:false}),/Wortmarke/)
})

test('Studio berechnet dasselbe Bildfeld ohne eine zweite RGB-Datei',()=>{
 const sample={cols:[55,56,86],rows:[16]}
 assert.deepEqual(measure(sample),measure({...sample,exportFrames:false}))
})
