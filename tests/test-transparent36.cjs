'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const names=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
if(!names.includes('transparent36.js'))names.push('transparent36.js')
const source=names.map(read).join('\n;')
const {compileCinema30,master30,compact34,movieGif,transparent36,probeTransparent36,uxWrap,GifReader,nativeBytes}=
 Function('exports','module',source+';return {compileCinema30,master30,compact34,movieGif,transparent36,probeTransparent36,uxWrap,GifReader,nativeBytes}')()

function checkClip(original,encoded){
 assert.equal(encoded.data.transparent36,true)
 assert.equal(encoded.data.duration,original.data.duration)
 assert.equal(encoded.data.frames,original.data.frames)
 assert.deepEqual(encoded.d,original.d)
 assert.deepEqual(encoded.shot,original.shot)
 assert.ok(encoded.data.bytes.length<original.data.bytes.length)
 const {gif,bytes}=encoded.data,n=gif.length
 assert.deepEqual(bytes,nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif]))
 const input=new GifReader(original.data.gif),g=new GifReader(gif)
 assert.equal(g.width,64)
 assert.equal(g.height,16)
 assert.equal(g.numFrames(),input.numFrames())
 assert.equal(g.loopCount(),input.loopCount())
 assert.equal(g.frameInfo(0).transparent_index,null)
 const actual=new Uint8ClampedArray(4096),expected=new Uint8ClampedArray(4096)
 let transparent=0
 for(let i=0;i<g.numFrames();i++){
  const h=g.frameInfo(i)
  assert.deepEqual([h.x,h.y,h.width,h.height,h.delay,h.disposal],[0,0,64,16,input.frameInfo(i).delay,1])
  if(h.transparent_index!==null)transparent++
  g.decodeAndBlitFrameRGBA(i,actual)
  input.decodeAndBlitFrameRGBA(i,expected)
  assert.deepEqual(actual,expected)
 }
 assert.ok(transparent>0)
 // A second pass starts from the final image, not a cleared screen.
 g.decodeAndBlitFrameRGBA(0,actual)
 input.decodeAndBlitFrameRGBA(0,expected)
 assert.deepEqual(actual,expected)
}

test('Each Premiere slot is independently decodable, with identical RGBA pixels and timing',()=>{
 const source=compileCinema30(master30(32,.85,120))
 const before=source.map(c=>Buffer.from(c.data.bytes))
 const optimized=source.map(transparent36)
 let raw=0,compact=0,frames=0
 const air=clips=>clips.reduce((n,c,i)=>n+uxWrap(c.data.bytes,1024,true,0,244,i,clips.length)
  .slice(1).reduce((s,p)=>s+p.length,0),0)
 for(let i=0;i<source.length;i++){
  const c=source[i],q=optimized[i]
  checkClip(c,q)
  assert.deepEqual(before[i],Buffer.from(c.data.bytes))
  assert.equal(transparent36(q),q)
  frames+=q.d.length;raw+=c.data.bytes.length;compact+=q.data.bytes.length
 }
 assert.equal(frames,1440)
 assert.equal(raw,668512)
 assert.ok(compact<raw*.75)
 const full=air(source),short=air(optimized)
 assert.ok(short<full*.75)
 console.log('Programme',raw,'→',compact,'B, BLE',full,'→',short,'B, no physical playback test')
})

test('Visual diagnostic retains steady gold brackets, one moving square, black erasure and alternating skip indices',()=>{
 const c=probeTransparent36(),g=new GifReader(c.data.gif)
 checkClip({...c,data:movieGif(c.f,c.d,80000,{crop:false})},c)
 assert.equal(c.data.duration,5120)
 const indices=new Set(),poses=new Set()
 const rgba=new Uint8ClampedArray(4096)
 for(let i=0;i<c.f.length;i++){
  const h=g.frameInfo(i)
  if(i)indices.add(h.transparent_index)
  g.decodeAndBlitFrameRGBA(i,rgba)
  let count=0,x=64
  for(let k=0;k<1024;k++){
   const off=k*4
   if(rgba[off+2]===201){count++;x=Math.min(x,k%64)}
   assert.equal(rgba[off+3],255)
  }
  poses.add(x)
  assert.equal(count,36)
  for(const x of [1,62])assert.deepEqual([...rgba.slice((64*7+x)*4,(64*7+x)*4+3)],[210,141,42])
 }
 assert.ok(poses.size>20)
 assert.equal(indices.size,2)
})

test('Varying frame durations survive, an unusable source and a non-saving programme are left untouched',()=>{
 const {f}=probeTransparent36()
 const d=f.map((_,i)=>10*(1+i%15))
 const clip={d,f,shot:{name:'vary'},data:movieGif(f,d,80000,{crop:false}),preview:[1]}
 const result=transparent36(clip)
 assert.equal(result.preview,undefined)
 assert.deepEqual(clip.preview,[1])
 checkClip(clip,result)
 const still=[new Uint8ClampedArray(3072)]
 const single={f:still,d:[120],data:movieGif(still,[120])}
 const together=[still[0],new Uint8ClampedArray(3072).fill(210)]
 const solids={f:together,d:[90,80],data:movieGif(together,[90,80])}
 const {data}=clip
 for(const bad of [single,solids,null,{}, {data}, {...clip,d:d.slice(1)}, {...clip,d:[60,...d.slice(1)]},
  {...clip,data:{...data,duration:7}}, {...clip,data:{...data,delta:true}},
  {...clip,data:{...data,gif:data.gif.slice(0,-1)}},
  {...clip,data:{...data,bytes:new Uint8Array(81000)}}]){
  assert.equal(transparent36(bad),bad)
 }
})

test('A frame requiring every palette entry is repainted in full, even between two deltas',()=>{
 const pixels=offset=>{
  const f=new Uint8ClampedArray(3072)
  for(let x=0;x<1024;x++)f[3*x]=(x+offset)%256
  return f
 }
 const a=pixels(0),b=a.slice(),c=pixels(1),e=c.slice()
 b[0]=255;e[0]=0
 const f=[a,b,c,e],d=[50,60,70,80],clip={f,d,data:movieGif(f,d,80000,{crop:false})}
 const q=transparent36(clip)
 checkClip(clip,q)
 const g=new GifReader(q.data.gif)
 assert.equal(g.frameInfo(2).transparent_index,null)
 assert.notEqual(g.frameInfo(3).transparent_index,null)
})

test('Lichtknoten preserves the original cache key for negligible savings',()=>{
 for(const level of [.5,.85]){
  const clip=compact34(17,level,120)
  assert.equal(transparent36(clip),clip)
 }
})
