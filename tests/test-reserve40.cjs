'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const files=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js','reserve40.js'].includes(x))
const source=files.concat('reserve40.js').map(read).join('\n;')
const {compileCinema30,master30,reserve40,GifReader,uxPrepare,graphic39,transparent36}=
 Function('exports','module',source+';return {compileCinema30,master30,reserve40,GifReader,uxPrepare,graphic39,transparent36}')()
const original=compileCinema30(master30(32,.85,120))
const reference=original.map(c=>new GifReader(Buffer.from(c.data.gif)))
const snapshot=structuredClone(original)

// Read the actual start commands, including escaped slot numbers.
function start(bytes,slot,count){
 const packet=uxPrepare(bytes,true,slot,count).start
 assert.equal(packet[0],1)
 assert.equal(packet.at(-1),3)
 const body=[]
 for(let i=1;i<packet.length-1;i++)body.push(packet[i]===2?packet[++i]^4:packet[i])
 const raw=Buffer.from(body)
 assert.equal(raw.length,14)
 assert.equal(raw.readUInt16BE(0),12)
 assert.equal(raw[2],2)
 assert.equal(raw.readUInt32BE(7),bytes.length)
 assert.deepEqual([...raw.subarray(11)],[slot,count,1])
 return raw
}

for(const variant of [
 {places:2,frames:[196,187,185,202,216,240,214],sizes:[49183,79833,79981,79818,76989,72027,79132],sum:516963,local:256,alpha:1322},
 {places:1,frames:[160,190,185,205,220,160,160,160],sizes:[34089,77278,79990,79706,79662,46203,47504,41846],sum:486278,local:101,alpha:1324}
]){
 const {places,frames,sizes,sum,local,alpha}=variant
 test((9-places)+'+'+places+' preserves the complete 72 s Premiere and appends independent programmes',()=>{
  const film=reserve40(original,places)
  assert.equal(film.length,9-places)
  assert.deepEqual(film.map(c=>c.data.bytes.length),sizes)
  assert.equal(film.reduce((n,c)=>n+c.data.bytes.length,0),sum)
  let frame=0,time=0,tables=0,skips=0
  for(const [slot,{shot,data,d,f}] of film.entries()){
   const bytes=Buffer.from(data.bytes),n=frames[slot]
   assert.ok(bytes.length<=80000&&n<=240)
   assert.equal(bytes.readUInt32BE(10),bytes.length-10)
   assert.equal(bytes[14],12)
   assert.equal(bytes.readUInt16BE(28),64)
   assert.equal(bytes.readUInt16BE(30),16)
   assert.equal(bytes.readUInt32BE(32),bytes.length-36)
   assert.deepEqual(bytes.subarray(36),Buffer.from(data.gif))
   assert.equal(data.frames,n)
   assert.equal(data.duration,n*50)
   assert.equal(shot.cycle,n*50)
   assert.equal(d.length,n)
   assert.equal(f.length,n)
   assert.equal(data.transparent36,true)
   assert.equal(data.reserve40,true)
   const g=new GifReader(bytes.subarray(36))
   assert.deepEqual([g.width,g.height,g.numFrames(),g.loopCount()],[64,16,n,0])
   assert.equal(g.frameInfo(0).transparent_index,null)
   // Each part starts with an opaque image. Poison the output canvas so
   // accidental carryover is visible even on an otherwise black background.
   const actual=new Uint8ClampedArray(4096).fill(123),expected=new Uint8ClampedArray(4096)
   for(let j=0;j<n;j++,frame++){
    const s=Math.floor(frame/160),k=frame%160,h=g.frameInfo(j)
    assert.deepEqual([h.x,h.y,h.width,h.height,h.disposal],[0,0,64,16,1])
    assert.equal(h.delay,reference[s].frameInfo(k).delay)
    assert.equal(h.delay*10,50)
    assert.equal(d[j],h.delay*10)
    time+=d[j]
    if(h.has_local_palette)tables++
    if(h.transparent_index!==null)skips++
    g.decodeAndBlitFrameRGBA(j,actual)
    reference[s].decodeAndBlitFrameRGBA(k,expected)
    assert.deepEqual(actual,expected,'RGBA mismatch at frame '+frame)
    assert.deepEqual(f[j],original[s].f[k])
   }
  }
  assert.deepEqual([frame,time,tables,skips],[1440,72000,local,alpha])
  const extras=[graphic39('band','rose',215),graphic39('0','gold',175)].slice(0,places)
  const list=film.concat(extras)
  assert.equal(list.length,9)
  assert.ok(list.reduce((n,c)=>n+c.data.bytes.length,0)<=720000)
  for(const [slot,c] of list.entries()){
   const header=start(c.data.bytes,slot,list.length)
   // The list length is part of the command, not of the programme CRC.
   if(slot<film.length){
    const alone=start(c.data.bytes,slot,film.length)
    assert.deepEqual(header.subarray(3,11),alone.subarray(3,11))
   }else assert.deepEqual(c.data.bytes,extras[slot-film.length].data.bytes)
  }
  assert.throws(()=>uxPrepare(list[0].data.bytes,true,9,10))
  assert.deepEqual(original,snapshot)
 })
}

test('Reservation rejects invalid counts, changed timing and non-reference clips',()=>{
 const first=original[0]
 const replace=clip=>[clip,...original.slice(1)]
 const invalid=[null,[],original.slice(0,8),[...original].reverse(),replace(null),
  replace({...first,f:first.f.slice(1)}),replace({...first,d:first.d.slice(1)}),
  replace({...first,d:[40,60,...first.d.slice(2)]}),replace(transparent36(first)),
  replace({...first,data:{...first.data,bytes:first.data.bytes.slice(1)}})]
 for(const input of invalid)assert.throws(()=>reserve40(input),/Original-Premiere/)
 for(const count of [0,3,-1,1.5,'1',null,NaN])assert.throws(()=>reserve40(original,count),/Original-Premiere/)
 assert.deepEqual(original,snapshot)
})
