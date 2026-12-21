'use strict'
// Run with node tests/test-posters.cjs. No browser, network or Bluetooth.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(path.resolve(__dirname,'../dist',file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['post.js','app.js','panel.js','show26.js','instance.js'].includes(x))
 .map(read).join('\n;')
const api=Function('exports','module',source+`
 const stats={text:0,decoded:0,encoded:0}
 const renderer=decorate26,Reader=GifReader,encoder=movieGif
 decorate26=(...args)=>{stats.text++;return renderer(...args)}
 GifReader=function(...args){
  const reader=new Reader(...args),decode=reader.decodeAndBlitFrameRGBA
  reader.decodeAndBlitFrameRGBA=(...args)=>{stats.decoded++;return decode.apply(reader,args)}
  return reader
 }
 movieGif=(...args)=>{stats.encoded++;return encoder(...args)}
 return {stats,artwork26,library26,design26,text26,GifWriter,readImage26,picture26}
`)()
function check(data,expected){
 const {stats}=api
 stats.text=stats.decoded=stats.encoded=0
 const art=api.artwork26(data),poster=art.draw(art.poster)
 assert.deepEqual(art.draw(art.poster),poster)
 assert.deepEqual(stats,expected)
 for(const power of [1,.2,.85]){
  // Reference is the full render used by the editor and the old catalogue.
  const reference=data.gif?api.picture26(api.readImage26(data),power):
   ((r)=>api.text26(r.text,r.colors,power,r.speed,r.effect))(api.design26(JSON.stringify(data)))
  const selected=art.build(power)
  if(power===1)assert.deepEqual(poster,reference.f[Math.floor(reference.f.length*.28)])
  assert.equal(art.name,reference.shot.name)
  assert.equal(art.cycle,reference.shot.cycle)
  assert.deepEqual(selected.d,reference.d)
  assert.deepEqual(selected.f,reference.f)
  assert.deepEqual(selected.data.bytes,reference.data.bytes)
 }
}
const colors=['#ffd577','#7766ff']
for(const effect of ['shine','stars','wave','laser']){
 for(const [text,speed] of [['A♥B',60],['MALODIC',100],['12 / 34 / 56 / 78',150]]){
  check({text,colors,speed,effect},{text:1,decoded:0,encoded:0})
 }
}
console.log('Text posters match full rendering for all effects, wide lettering and scrolling text')
function makeGif(kind,n=8){
 const bytes=new Uint8Array(80000)
 const writer=new api.GifWriter(bytes,64,16,{palette:[0,0x63ac97,0xe03059,0x3344ff]})
 const pos=Math.floor(n*.28)
 for(let i=0;i<n;i++){
  const crop=i===pos&&kind==='crop',w=crop?23:64,h=crop?5:16
  const pixels=Uint8Array.from({length:w*h},(_,k)=>(k+i)%4)
  const options={delay:kind==='invalid'&&i===n-1?0:3+i,disposal:1}
  if(kind==='transparent'&&i===pos)options.transparent=0
  writer.addFrame(crop?16:0,crop?4:0,w,h,pixels,options)
 }
 return {name:'Poster '+kind,gif:Buffer.from(bytes.subarray(0,writer.end())).toString('base64')}
}
for(const n of [1,8,80])check(makeGif('full',n),{text:0,decoded:1,encoded:0})
for(const kind of ['crop','transparent'])check(makeGif(kind),{text:0,decoded:8,encoded:1})
assert.throws(()=>api.artwork26(makeGif('invalid')),/Bilddauer/)
const valid={id:'m-ok',data:{text:'OK',colors}}
assert.deepEqual(api.library26([{id:'m-bad',data:makeGif('invalid')},{id:'m-invalid',data:{text:''}},valid,valid]),[valid])
console.log('GIF posters, transparency, cropped frames, colour, dimming, timing and invalid-record fallback OK')
