'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x)).map(read).join('\n;')
const {uxPrepare,packUX,compileCinema30,master30,manual26}=
 Function('exports','module',source+';return {uxPrepare,packUX,compileCinema30,master30,manual26}')()

function counts(packets,width){
 return [packets.length,packets.reduce((n,p)=>n+p.length,0),packets.reduce((n,p)=>n+Math.ceil(p.length/width),0)]
}
// Check the actual framed stream, including the final short block.
function check(prepared,packed,width=244,ratio=Infinity){
 const [header,...packets]=prepared.plan(4096,0,width,ratio)
 assert.deepEqual(header,prepared.start)
 assert.equal(packets.length,Math.ceil(packed.length/4096))
 let step,offset=0
 for(const [j,p] of packets.entries()){
  assert.equal(p[0],1)
  assert.equal(p.at(-1),3)
  const raw=[]
  for(let i=1;i<p.length-1;i++)raw.push(p[i]===2?p[++i]^4:p[i])
  const b=Buffer.from(raw),size=b.readUInt16BE(10)
  assert.equal(b.readUInt16BE(0),b.length-2)
  assert.equal(b.readUInt16BE(2),0x0300)
  assert.equal(b.readUInt32BE(4),packed.length)
  assert.equal(b.readUInt16BE(8),j)
  assert.equal(size,b.length-13)
  assert.equal(b.subarray(3).reduce((a,v)=>a^v,0),0)
  step??=size
  assert.ok(size>0&&size<=4096)
  assert.equal(size,Math.min(step,packed.length-offset))
  assert.deepEqual(b.subarray(12,-1),packed.subarray(offset,offset+size))
  offset+=size
 }
 assert.equal(offset,packed.length)
 return packets
}

test('Premiere preserves the compressed bytes and 175 ACKs in 3002 writes',()=>{
 const film=compileCinema30(master30(32,.85,120))
 assert.equal(film.length,9)
 assert.equal(film.reduce((n,c)=>n+c.data.bytes.length,0),668512)
 const packets=film.flatMap(({data},i)=>{
  const prep=uxPrepare(data.bytes,true,i,9)
  const blocks=check(prep,Buffer.from(packUX(data.bytes)))
  assert.deepEqual(prep.plan(4096,0,244,.5).slice(1),blocks)
  return blocks
 })
 assert.deepEqual(counts(packets,244),[175,719607,3002])
})

test('The 4096 limit applies to compressed data, including at the one-block boundary',()=>{
 for(const [seed,length,expected] of [[1,3640,4095],[3,3642,4096],[1,3641,4097]]){
  let x=seed
  const input=Uint8Array.from({length},()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x>>>24})
  const packed=Buffer.from(packUX(input))
  assert.equal(packed.length,expected)
  check(uxPrepare(input),packed)
 }
})

test('Escaped lengths and checksums choose the fewest writes among fixed steps with two ACKs',()=>{
 const input=Uint8Array.from({length:6560},(_,i)=>(i*3+i%13)&7)
 const prep=uxPrepare(input,false)
 const packed=Buffer.from(Array.from({length:input.length/8},(_,i)=>[255,...input.subarray(i*8,i*8+8)]).flat())
 // Compare the old fixed 4096 result with every smaller legal two-block step.
 for(const [width,original] of [[180,56],[244,42]]){
  let min=original
  for(let step=Math.ceil(packed.length/2);step<4096;step++){
   const packets=prep.plan(step,0,width).slice(1)
   min=Math.min(min,counts(packets,width)[2])
  }
  const blocks=check(prep,packed,width,0)
  assert.ok(min<original)
  assert.equal(counts(blocks,width)[2],min)
 }
})

test('A retry keeps the original 1024 planner and single-write fallback',()=>{
 const prep=uxPrepare(manual26(20,.85,120).data.bytes)
 prep.plan(4096,0,244,.5)
 assert.deepEqual(counts(prep.plan(1024,0,244).slice(1),244),[66,70565,328])
 assert.deepEqual(counts(prep.plan(1024,0,244,.5).slice(1),244),[74,70847,296])
 assert.deepEqual(counts(prep.plan(1024,0,180).slice(1),180),[66,70630,402])
 const fallback=prep.plan(164,180,180).slice(1)
 assert.deepEqual(counts(fallback,180),[457,77418,457])
})
