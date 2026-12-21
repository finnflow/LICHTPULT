'use strict'
// Exercise the shipped GIF encoder/decoder and the real packet planner.
// Elapsed times below refer to encoding on this machine, not to Bluetooth.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const scripts=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
if(!scripts.includes('compact34.js'))scripts.push('compact34.js')
const source=scripts.map(read).join('\n;')
const {compact34,manual26,motifs,beatsOf26,previewFrames,GifReader,compilePixel26,artwork26,uxWrap}=
 Function('exports','module',source+';return {compact34,manual26,motifs,beatsOf26,previewFrames,GifReader,compilePixel26,artwork26,uxWrap}')()

function verify(clip,beats,bpm){
 const {data,shot,f,d}=clip,g=new GifReader(data.gif),decoded=previewFrames(clip)
 assert.equal(shot.cycle,Math.round(beats*6000/bpm)*10)
 assert.equal(shot.cycle,data.duration)
 assert.equal(d.reduce((a,b)=>a+b),data.duration)
 assert.equal(data.bytes.length,data.gif.length+36)
 assert(data.bytes.length<=50000)
 assert.equal(data.delta,false)
 assert.equal(g.numFrames(),f.length)
 assert.equal(d.length,f.length)
 assert(f.length>0&&f.length<=192)
 let error=0
 for(let i=0;i<f.length;i++){
  const info=g.frameInfo(i)
  assert(info.width===64&&info.height===16)
  assert.equal(10*info.delay,d[i])
  assert(d[i]>=10)
  assert.equal(decoded[i].length,3072)
  for(let k=0;k<3072;k++)error+=(f[i][k]-decoded[i][k])**2
 }
 if(!data.lossy)assert.equal(error,0)
 return Math.sqrt(error/(f.length*3072))
}

test('Compact catalogue uses one full-frame GIF with bounded colour error',()=>{
 const sizes=[],times=[],writes=[]
 for(const id of motifs.keys()){
  if([11,12,13,32].includes(id))continue
  const bpm=120,t=performance.now(),clip=compact34(id,.85,bpm)
  times.push(performance.now()-t)
  const error=verify(clip,beatsOf26(id),bpm)
  assert(error<8,clip.shot.name+' colour error '+error)
  assert.equal(clip.shot.pick,id)
  assert.equal(clip.shot.name,motifs[id].name)
  assert.equal(clip.f.length,beatsOf26(id)<=8||id===21?80:96)
  sizes.push(clip.data.bytes.length)
  const blocks=uxWrap(clip.data.bytes,1024,true,0,244).slice(1)
  writes.push(blocks.reduce((sum,p)=>sum+Math.ceil(p.length/244),0))
 }
 const range=values=>{
  const v=values.sort((a,b)=>a-b)
  return [v[0],v[Math.floor(v.length/2)],v.at(-1)].map(Math.round).join('/')
 }
 console.log(sizes.length,'loops, min/upper median/max. Bytes',range(sizes),
  'writes at 244 B',range(writes),'local encoding ms',range(times))
})

test('Flight, including a saved copy, keeps exact legacy key times, frames and colours',()=>{
 for(const [power,bpm] of [[.2,96],[.85,120],[1,147]]){
  const legacy=manual26(21,power,bpm)
  const clip=compact34(21,power,bpm)
  verify(clip,12,bpm)
  assert.deepEqual(clip.d,legacy.d)
  assert.deepEqual(clip.data.gif,legacy.data.gif)
  const copy=compact34('copy',power,bpm,artwork26({builtin:21}))
  assert.deepEqual(copy.data.gif,legacy.data.gif)
 }
})

const recipe={format:'lichtpult-1',name:'Orbit',beats:8,palette:['#000000','#ff0000','#00ff00','#0000ff','#ffffff']}
test('Custom formula retains the requested beat count even on a dense long loop',()=>{
 for(const [beats,light,count] of [[8,'t',80],[16,'t',96],[32,'smoothstep(.2,0,abs(r-2-t))',192],
  [144,'fract(sin(99*x+400*y+tau*t)*17)',96],[64,'0.5',1]]){
  const model=compilePixel26({...recipe,beats,light})
  const clip=compact34(undefined,1,127,model)
  verify(clip,beats,127)
  assert.equal(clip.f.length,count)
  assert.equal(clip.shot.name,model.name)
  for(let i=0;i<count;i++)assert.deepEqual(clip.f[i],model.draw(i/count))
 }
})

test('Invalid parameters and malformed RGB are rejected before creating a programme',()=>{
 assert.throws(()=>compact34(0,1,0))
 assert.throws(()=>compact34(0,NaN,120))
 assert.throws(()=>compact34(null,1,120,{beats:8,draw:()=>[1,2,3]}))
 assert.throws(()=>compact34(null,1,120,{beats:8,draw:()=>Array(3072).fill(Infinity)}))
})
