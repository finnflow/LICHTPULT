'use strict'
// Exercise the real encoder at different relative ACK / write costs.
const assert=require('node:assert/strict'),test=require('node:test')
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'../dist',file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js','panel.js'].includes(x)).map(read).join('\n;')
const api=Function('exports','module',source+`
 let runs=0
 const original=packUX
 packUX=src=>{runs++;return original(src)}
 return {manual26,motifs,prepare:src=>uxPrepare(src),count:()=>runs}`)()
function payload(packets){
 const data=[]
 for(const p of packets.slice(1)){
  const body=[]
  for(let i=1;i<p.length-1;i++)body.push(p[i]===2?p[++i]^4:p[i])
  assert.equal(body[2],3)
  assert.equal(body.slice(3).reduce((a,b)=>a^b,0),0)
  assert.equal(256*body[10]+body[11],body.length-13)
  data.push(...body.slice(12,-1))
 }
 return Buffer.from(data)
}
test('cache hit skips compression, retry reuses it',()=>{
 const bytes=api.manual26(20,.85,120).data.bytes, before=api.count()
 const prepared=api.prepare(bytes)
 assert(prepared.start.length)
 assert.equal(api.count(),before)
 const a=prepared.plan(1024,0,244),b=prepared.plan(1024,0,128)
 assert.equal(api.count(),before+1)
 assert.deepEqual(payload(a),payload(b))
})
test('adaptive blocks preserve the stream and respect the ACK budget for all motifs',()=>{
 let saved=0
 for(const id of api.motifs.keys()){
  const prepared=api.prepare(api.manual26(id,.85,120).data.bytes)
  for(const width of [128,180,244]){
   const base=prepared.plan(1024,0,width), stream=payload(base)
   for(const ratio of [.5,3.6,10]){
    const tuned=prepared.plan(1024,0,width,ratio)
    const cost=packets=>packets.slice(1).reduce((s,p)=>s+Math.ceil(p.length/width)+ratio,0)
    assert.deepEqual(payload(tuned),stream)
    assert(tuned.length-1<=Math.floor((base.length-1)*1.14))
    assert(cost(tuned)<=cost(base)+1e-6)
    if(width===244&&ratio===.5)saved+=cost(base)-cost(tuned)
   }
  }
 }
 assert(saved>0)
})
