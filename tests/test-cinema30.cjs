'use strict'
// Node-only round trips through the production encoder and GIF reader.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const source=['gif.js','native.js','codec21.js','dinner29.js','cinema30.js']
 .map(file=>fs.readFileSync(path.join(dist,file),'utf8')).join('\n;')
const {compileCinema30,cinemaParts30,GifReader,dinner29}=Function('exports','module',
 source+';return {compileCinema30,cinemaParts30,GifReader,dinner29}')()

function verify(c){
 const {data,d,f,shot}=c,g=new GifReader(data.gif)
 assert(data.bytes.length<=80000)
 assert.equal(data.delta,false)
 assert.equal(g.width,64)
 assert.equal(g.height,16)
 assert.equal(g.numFrames(),f.length)
 assert.equal(data.duration,shot.cycle)
 assert.equal(d.reduce((a,b)=>a+b),shot.cycle)
 assert(f.length>0&&f.length<=240&&d.length===f.length)
 const out=new Uint8ClampedArray(4096)
 for(let i=0;i<f.length;i++){
  const info=g.frameInfo(i)
  assert(info.width===64&&info.height===16)
  assert.equal(10*info.delay,d[i])
  assert(d[i]>=10)
  g.decodeAndBlitFrameRGBA(i,out)
  if(!data.lossy)for(let k=0;k<1024;k++){
   if(out[4*k]!==f[i][3*k]||out[4*k+1]!==f[i][3*k+1]||out[4*k+2]!==f[i][3*k+2])
    assert.fail('Unexpected pixel change in lossless part')
  }
 }
}

test('Aurum renders one continuous 32-second timeline in nine independently decodable programs',()=>{
 const phases=[]
 const parts=compileCinema30({draw:t=>{phases.push(t);return dinner29[0].draw(t)},beats:64,name:'Aurum',pick:0})
 assert.equal(parts.length,9)
 assert.equal(phases.length,640)
 let duration=0
 for(const [i,c] of parts.entries()){
  verify(c)
  assert.equal(c.shot.name,'Aurum')
  assert.equal(c.shot.pick,0)
  assert.equal(c.shot.manual,true)
  const expected=dinner29[0].draw(Math.round(640*i/9)/640).map(v=>Math.round(.85*v))
  assert.deepEqual(c.f[0],expected)
  duration+=c.shot.cycle
  assert.equal(duration,50*Math.round(640*(i+1)/9))
 }
 assert.equal(duration,32000)
 assert.equal(phases[0],0)
 assert(phases.every((t,i)=>t<1&&(!i||t>phases[i-1])))
})

test('All slot counts use one rounded clock, and a still image only occupies one frame per part',()=>{
 const solid=t=>Array(3072).fill(100)
 for(let slots=1;slots<=9;slots++){
  const parts=compileCinema30({draw:solid,beats:17,bpm:127,power:.4,slots})
  assert.equal(parts.length,slots)
  for(const c of parts){
   verify(c)
   assert.equal(c.f.length,1)
   assert.equal(c.f[0][777],40)
  }
  assert.equal(parts.reduce((n,c)=>n+c.data.duration,0),Math.round(6000*17/127)*10)
 }
})

test('The generator computes only the requested programs and caps even long segments at 240 samples',()=>{
 let called=0
 const it=cinemaParts30({draw:t=>{called++;return new Uint8ClampedArray(3072).fill(255*t)},beats:180,slots:3})
 assert.equal(called,0)
 const c=it.next().value
 assert.equal(called,240)
 assert.equal(c.shot.cycle,30000)
 verify(c)
 it.return()
 assert.equal(called,240)
})

test('Dense animated full-frame colour still fits the program limit and preserves duration',()=>{
 let seed=5
 const noisy=()=>Uint8ClampedArray.from({length:3072},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>24))
 const [c]=compileCinema30({draw:noisy,beats:24,slots:1})
 verify(c)
 assert.equal(c.shot.cycle,12000)
 assert(c.f.length<240&&c.f.length>=120)
})

test('Invalid film options and malformed frames are rejected before transport',()=>{
 for(const bad of [{slots:0},{slots:1.5},{slots:10},{fps:0},{fps:101},{bpm:NaN},{beats:-1},
      {power:1.1},{draw:null},{draw:()=>[1,2,3]}])
  assert.throws(()=>compileCinema30({beats:8,draw:dinner29[0].draw,...bad}))
})
