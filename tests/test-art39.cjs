'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js','instance.js'].includes(x)).map(read).join('\n;')
const {motive39,graphic39,nativeColumns38,uxPrepare,galleryFilm39,previewFrames,GifReader}=
 Function('exports','module',source+';return {motive39,graphic39,nativeColumns38,uxPrepare,galleryFilm39,previewFrames,GifReader}')()
const scenes=motive39()
const gradients={
 gold:'c72 c83 d93 d94 ea4 eb5 fb6 fc6 fc7 fd8 fd9 fda feb fec fec ffd ffd ffe ffe fff fff ffe ffe ffd fed fec feb feb fda fc8 ec7 eb6 ea5 e94 e93 d93 d83 d83 c82 c82',
 ice:'47c 48c 59d 5ad 5ad 5bd 6ce 6de 7de 8ee 9ee aef bff cff dff dff eff eff eff fff fff eff dff bef aee 9ee 8ee 7de 6ce 6bd 6ad 59c 58c 47c 47b 47c 47c 47c 47c 47c',
 rose:'a34 b45 b55 c56 c66 d66 e77 e77 e88 e98 fa9 fb9 fca fdb fdb fec fec fed fed fee ffe fed fdc fcc fcb fba ea9 e99 e98 e88 e78 d67 d67 d56 c46 c46 c46 b45 b45 a45'
}
const speeds=[[175,172,80,110],[215,209,45,65],[235,230,25,40]]

// Programmblöcke direkt aus den Bytes lesen. Die Breite jeder Glyphe
// steht im Datenstrom und ist unabhängig von der Anzahl der Motive.
function decode(clip,expected,theme,[pace,rate,step,light],hold=0){
 const {bytes}=clip.data
 assert.ok(bytes.every(n=>Number.isInteger(n)&&n>=0&&n<=255))
 const p=Buffer.from(bytes),area=[0,0,0,0,0,64,0,16]
 assert.deepEqual([...p.subarray(0,10)],[0,0,0,0,0,0,0,0,theme==='mono'?1:2,0])
 let at=10
 function block(tag){
  const len=p.readUInt32BE(at),b=p.subarray(at,at+len)
  assert.equal(b.length,len)
  assert.deepEqual([...b.subarray(4,12)],[tag,0,0,0,0,0,0,0])
  at+=len
  return b
 }
 let colors=[0xfff]
 if(theme!=='mono'){
  const b=block(5)
  assert.equal(b.length,106)
  assert.deepEqual([...b.subarray(12,26)],[...area,1,rate,0,0,0,80])
  colors=Array.from({length:40},(_,i)=>b.readUInt16BE(26+2*i))
  assert.deepEqual(colors,gradients[theme].split(' ').map(hex=>parseInt(hex,16)))
 }
 const b=block(1),moving=expected.length>1
 assert.equal(at,p.length)
 assert.equal(clip.moving,moving)
 assert.deepEqual([...b.subarray(12,26)],[1,...area,moving?2:1,pace,hold,0,0])
 const count=b.readUInt16BE(26),width=b.readUInt32BE(28)
 assert.equal(width,64*expected.length)
 assert.equal(b.length,32+2*count+2*width)
 const cols=[]
 let pos=32
 for(let i=0;i<count;i++){
  const n=b[pos++]
  assert.ok(n>0)
  assert.equal(b[pos++],0)
  for(let j=0;j<n;j++){cols.push(b.readUInt16BE(pos));pos+=2}
 }
 assert.equal(pos,b.length)
 assert.equal(cols.length,width)
 const rows=Array.from({length:16},(_,y)=>cols.map(c=>!!(c&(0x8000>>y))))
 for(const [i,scene] of expected.entries()){
  assert.deepEqual(rows.map(row=>row.slice(i*64,i*64+64)),scene.mask,scene.name)
 }
 // Die lokale Vorschau verwendet zwei unabhängige Takte für Bild und Farbe.
 const palette=colors.map(c=>17*((c>>8)*65536+((c>>4)&15)*256+(c&15)))
 return ms=>{
  const shift=moving?Math.floor(ms/step):0,phase=Math.floor(ms/light)
  const frame=Buffer.alloc(3072)
  for(let y=0;y<16;y++)for(let x=0;x<64;x++){
   if(rows[y][(x+shift)%width])frame.writeUIntBE(palette[(x+phase)%palette.length],3*(64*y+x),3)
  }
  return frame
 }
}

test('Neun verschiedene Motive und freie Gruppierung der Spalten',()=>{
 assert.equal(scenes.length,9)
 assert.equal(new Set(scenes.map(s=>s.name)).size,9)
 assert.equal(new Set(scenes.map(s=>JSON.stringify(s.mask))).size,9)
 for(const scene of scenes){
  const cols=Array.from({length:64},(_,x)=>parseInt(scene.mask.map(row=>+row[x]).join(''),2))
  assert.ok(cols.some(Boolean))
  for(const glyphs of [[cols],[cols.slice(0,1),cols.slice(1,23),cols.slice(23)]]){
   const clip=nativeColumns38(glyphs,'mono',215,7)
   const render=decode(clip,[scene],'mono',speeds[1],7)
   assert.deepEqual(Buffer.from(clip.preview(1234)),render(1234))
  }
 }
 for(const value of [0,null,'9','01','-1','xyz'])assert.throws(()=>graphic39(value))
})

test('Panorama, Einzelbilder und alle neun Programme stimmen mit den gesendeten Spalten überein',()=>{
 for(const theme of [...Object.keys(gradients),'mono'])for(const speed of speeds){
  const [pace,,step,light]=speed
  const band=graphic39('band',theme,pace),render=decode(band,scenes,theme,speed)
  for(const ms of [0,step-1,step,light-1,light,40*light,575*step,576*step,577*step]){
   assert.deepEqual(Buffer.from(band.preview(ms)),render(ms))
  }
  const series=graphic39('serie',theme,pace)
  assert.equal(series.clips.length,9)
  for(const [i,scene] of scenes.entries()){
   const single=graphic39(String(i),theme,pace),slot=series.clips[i]
   assert.equal(single.shot.name,scene.name)
   assert.equal(slot.shot.name,scene.name)
   const still=decode(single,[scene],theme,speed)
   const held=decode(slot,[scene],theme,speed,4)
   for(const ms of [0,light-1,light,3999]){
    assert.deepEqual(Buffer.from(single.preview(ms)),still(ms))
    assert.deepEqual(Buffer.from(slot.preview(ms)),held(ms))
    assert.deepEqual(Buffer.from(series.preview(i*4000+ms)),held(ms))
   }
  }
  assert.deepEqual(series.preview(36000),series.clips[0].preview(0))
 }
})

// Datenpakete einschließlich Maskierung zählen. Startbefehle separat ausweisen.
function size(clips){
 let raw=0,start=0,data=0,writes=0,blocks=0
 for(const [i,clip] of clips.entries()){
  const {bytes}=clip.data
  const [head,...packets]=uxPrepare(bytes,true,i,clips.length).plan(4096,0,244)
  raw+=bytes.length
  start+=head.length
  for(const packet of packets){
   data+=packet.length
   writes+=Math.ceil(packet.length/244)
   blocks++
  }
 }
 return {programs:clips.length,raw,start,data,writes,blocks}
}

for(const theme of Object.keys(gradients))test(theme+' mit allen 576 Bildern als verlustfreies GIF und als Panorama',t=>{
 const band=graphic39('band',theme,215),render=decode(band,scenes,theme,speeds[1])
 const frames=Array.from({length:576},(_,i)=>{
  const f=band.preview(i*45)
  assert.deepEqual(Buffer.from(f),render(i*45))
  return f
 })
 // Drei gleich lange Abschnitte halten die Grenzen von 200 Bildern und 80 kB ein.
 const clips=galleryFilm39(theme,215)
 let index=0
 for(let k=0;k<3;k++){
  const d=Array(192).fill(45),data=clips[k].data
  assert.equal(data.lossy,false)
  assert.ok(data.bytes.length<=80000)
  const bytes=Buffer.from(data.bytes)
  assert.equal(bytes.readUInt32BE(32),bytes.length-36)
  const gif=bytes.subarray(36)
  assert.deepEqual(gif,Buffer.from(data.gif))
  const reader=new GifReader(gif)
  assert.equal(reader.numFrames(),192)
  const clip={data:{bytes:data.bytes,gif},d}
  for(const [i,f] of previewFrames(clip).entries()){
   assert.equal(reader.frameInfo(i).delay,i%2?4:5)
   assert.deepEqual(Buffer.from(f),Buffer.from(frames[index]),theme+' Bild '+index)
   index++
  }
 }
 assert.equal(index,576)
 const panorama=size([band]),serie=size(graphic39('serie',theme,215).clips),gif=size(clips)
 t.diagnostic(JSON.stringify({theme,panorama,serie,gif}))
 for(const native of [panorama,serie]){
  assert.ok(native.raw<gif.raw)
  assert.ok(native.start+native.data<gif.start+gif.data)
  assert.ok(native.writes<gif.writes)
  assert.ok(native.blocks<gif.blocks)
 }
})

test('All twelve film variants fit three slots and keep the requested timing',()=>{
 for(const theme of [...Object.keys(gradients),'mono'])for(const [pace,,step] of speeds){
  const clips=galleryFilm39(theme,pace),art=graphic39('band',theme,pace)
  assert.equal(clips.length,3)
  for(const [k,{data}] of clips.entries()){
   assert.equal(data.duration,192*step)
   assert.equal(data.frames,192)
   assert.equal(data.lossy,false)
   assert.ok(data.bytes.length<=80000)
   const f=previewFrames({data,d:Array(192).fill(step)})
   for(let i=0;i<192;i++)assert.deepEqual(f[i],art.preview((k*192+i)*step))
  }
 }
})
