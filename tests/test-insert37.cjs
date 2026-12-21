'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const files=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js','insert37.js'].includes(x))
const source=files.concat('insert37.js').map(read).join('\n;')
const {compileCinema30,master30,compact34,previewFrames,insert37,text26,picture26,motifs,GifReader}=
 Function('exports','module',source+';return {compileCinema30,master30,compact34,previewFrames,insert37,text26,picture26,motifs,GifReader}')()
const original=compileCinema30(master30(32,.85,120))

function verify(base,motif){
 const result=insert37(base,motif),{f,d,data,shot}=result
 const g=new GifReader(data.gif),decoded=previewFrames(result),prior=previewFrames({...base})
 assert.equal(data.duration,8000)
 assert.equal(shot.cycle,8000)
 assert.equal(d.reduce((sum,n)=>sum+n,0),8000)
 assert.equal(g.numFrames(),f.length)
 assert.equal(d.length,f.length)
 assert.equal(data.bytes.length,data.gif.length+36)
 assert.ok(data.bytes.length<=80000)
 assert.equal(data.delta,false)
 for(const i of [0,-1]){
  assert.deepEqual(f.at(i),base.f.at(i))
  assert.deepEqual(decoded.at(i),prior.at(i))
  assert.notEqual(f.at(i),base.f.at(i))
 }
 for(let i=0;i<d.length;i++){
  const m=g.frameInfo(i)
  assert.equal(m.width,64)
  assert.equal(m.height,16)
  assert.equal(m.has_local_palette,false)
  assert.equal(m.transparent_index,null)
  assert.equal(m.delay*10,d[i])
  assert.ok(d[i]>=10)
 }
 const core=f.slice(8,-8)
 assert.ok(core.length===motif.f.length||core.length===2*motif.f.length)
 for(const [i,p] of core.entries()){
  assert.deepEqual(p,motif.f[i%motif.f.length])
  assert.notEqual(p,motif.f[i%motif.f.length])
 }
 return result
}

test('Each original cut survives GIF decoding and the source clips remain untouched',()=>{
 const motif=compact34(0,.85,120),snapshot=structuredClone({original,motif})
 for(const base of original)verify(base,motif)
 assert.deepEqual({original,motif},snapshot)
 assert.deepEqual(insert37(original[2],motif).data.bytes,insert37(original[2],motif).data.bytes)
})

test('Single motifs fit independently, retaining motion where colours permit it',()=>{
 const sizes=[]
 for(const id of motifs.keys()){
  if([11,12,13,32].includes(id))continue
  const r=verify(original[5],compact34(id,.85,120))
  if(id===25)assert.ok(r.f.length>=160)
  sizes.push(r.data.bytes.length)
 }
 console.log(sizes.length,'motifs, median/max programme bytes',sizes.sort((a,b)=>a-b)[Math.floor(sizes.length/2)],sizes.at(-1))
})

test('The full scrolling title, stills and uneven GIF frame times stay inside one slot',()=>{
 const base=original[5]
 const title=text26('NACHT DER LICHTER AM HORIZONT 2026',['#FFEEC3','#8CDDDD'],.85,60,'stars')
 assert.ok(title.data.duration>8000)
 verify(base,title)
 const f=[40,90,140,200].map(c=>new Uint8ClampedArray(3072).fill(c))
 const photo=picture26({name:'Still',f:f.slice(0,1),d:[500]},.85)
 assert.deepEqual(verify(base,photo).d.slice(8,-8),[7200])
 const gif=picture26({name:'Clip',f,d:[30000,10,10,10]},1)
 assert.deepEqual(verify(base,gif).d.slice(8,-8),[7170,10,10,10])
 assert.throws(()=>insert37(photo,title),/achtsekündigen/)
 assert.throws(()=>insert37(base,{f:[],d:[]}),/Einzelmotiv/)
})
