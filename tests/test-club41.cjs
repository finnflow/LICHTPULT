'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {execFileSync,spawnSync}=require('node:child_process')

// Exercise the same planner as the UI, without opening a browser or a panel.
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
 .map(read).join('\n;')
const {compileCinema30,master30,compact34,prepareCompact41,group41,glanz40,GifReader,
 episodes41,scenePlan41,renderScene41,previewFrames,movieGif,reelSteps41}=Function('exports','module',source+
 ';return {compileCinema30,master30,compact34,prepareCompact41,group41,glanz40,GifReader,'+
 'episodes41,scenePlan41,renderScene41,previewFrames,movieGif,reelSteps41}')()

const decoded=new WeakMap()
function rgba(data){
 if(decoded.has(data))return decoded.get(data)
 const g=new GifReader(data.gif),canvas=Buffer.alloc(4096,111)
 const out=Buffer.alloc(g.numFrames()*4096)
 for(let i=0;i<g.numFrames();i++){
  g.decodeAndBlitFrameRGBA(i,canvas)
  canvas.copy(out,i*4096)
 }
 decoded.set(data,out)
 return out
}
function checkProgram({data,f,d,shot}){
 const bytes=Buffer.from(data.bytes),size=bytes.length
 assert.ok(size<=80000&&size>36,shot.name+' exceeds one programme')
 assert.equal(bytes.readUInt32BE(10),size-10)
 assert.equal(bytes[14],12)
 assert.deepEqual([bytes.readUInt16BE(28),bytes.readUInt16BE(30)],[64,16])
 assert.equal(bytes.readUInt32BE(32),size-36)
 assert.ok(bytes.subarray(36).equals(data.gif))
 const g=new GifReader(bytes.subarray(36)),n=g.numFrames()
 assert.deepEqual([g.width,g.height,g.loopCount()],[64,16,0])
 assert.ok(n>0&&n<=(data.reel41?320:240))
 assert.deepEqual([data.frames,f.length,d.length],[n,n,n])
 assert.equal(data.duration,d.reduce((sum,v)=>sum+v,0))
 assert.equal(shot.cycle,data.duration)
 for(let i=0;i<n;i++){
  const h=g.frameInfo(i)
  assert.deepEqual([h.delay*10,h.x,h.y,h.width,h.height,h.interlaced],[d[i],0,0,64,16,false])
  assert.ok(d[i]>0&&h.disposal<=1)
  assert.equal(data.gif[h.data_offset],Math.max(2,Math.log2(h.palette_size)))
  if(!i||data.group41&&i%80===0)assert.equal(h.transparent_index,null)
  assert.equal(f[i].length,3072)
 }
}
function compareSequence(source,parts,seconds){
 const delays=source.flatMap(c=>c.d)
 assert.deepEqual(parts.flatMap(c=>c.d),delays)
 assert.equal(delays.reduce((sum,v)=>sum+v,0),seconds*1000)
 // A fresh canvas for every slot catches dependence on the previous programme.
 const ref=Buffer.concat(source.map(c=>rgba(c.data)))
 let off=0
 for(const c of parts){
  const frames=rgba(c.data)
  assert.ok(frames.equals(ref.subarray(off,off+frames.length)),'Decoded pixels differ at '+c.shot.name)
  off+=frames.length
 }
 assert.equal(off,delays.length*4096)
}

const plans=[],programs=new Set(),masters=[]
let original,club,scenes,trip,tripSource
test.before(async()=>{
 original=compileCinema30(master30(32,.85,120))
 const calm=original.slice(0,8).concat(glanz40())
 const guests=id=>compact34(id,.85,120)
 club=[20,22,25,23,18,24].map(guests)
 const encores={72:[],88:[0,33].map(guests),96:club}
 for(const seconds of [72,88,96])for(const quiet of [false,true]){
  const source=(quiet?calm:original).concat(encores[seconds])
  const parts=await prepareCompact41(original,seconds,quiet,()=>{})
  plans.push({source,parts,seconds,quiet})
  for(const c of source.concat(parts))programs.add(c)
 }
 scenes=scenePlan41([0,1,2,3]).map(({name,draw})=>{
  const clip=renderScene41(draw,name)
  programs.add(clip)
  // Recreate the RGB source independently of the preview and scene cache.
  const rgb=Array.from({length:160},(_,i)=>draw(i/160).map(v=>Math.round(.85*v)))
  const delays=Array(160).fill(50)
  let master=movieGif(rgb,delays,150000,{crop:false})
  // Some artwork needs the smaller global palette to fit even after repacking.
  if(master.bytes.length>80000&&master.colors!==clip.data.colors)
   master=movieGif(rgb,delays,80000,{crop:false})
  masters.push(master)
  return {name,draw,clip,rgb,master}
 })
 tripSource=calm.concat(scenes.map(s=>s.clip))
 trip=Array.from(reelSteps41(tripSource)).filter(Boolean)
 for(const c of trip)programs.add(c)
})
test('112 seconds use nine slots with the same timing and bounded colour changes',()=>{
 assert.throws(()=>Array.from(reelSteps41(original)))
 assert.deepEqual(trip.map(c=>c.d.length),[288,182,190,172,320,288,320,192,288])
 assert.deepEqual(trip.flatMap(c=>c.d),Array(2240).fill(50))
 const ref=Buffer.concat(tripSource.map(c=>rgba(c.data)))
 const got=Buffer.concat(trip.map(c=>rgba(c.data)))
 assert.equal(got.length,ref.length)
 let sum=0,worst=0
 for(let k=0;k<ref.length;k+=4){
  if(!ref[k]&&!ref[k+1]&&!ref[k+2]&&(got[k]|got[k+1]|got[k+2]))assert.fail('Lit black pixel')
  if(got[k+3]!==255)assert.fail('Invisible pixel')
  for(let j=0;j<3;j++){
   const delta=ref[k+j]-got[k+j]
   worst=Math.max(worst,Math.abs(delta))
   sum+=delta*delta
  }
 }
 assert.ok(worst<=18)
 assert.ok(Math.sqrt(sum/(2240*3072))<2)
})

test('All standalone programmes have valid native dimensions, frame timing and full GIF frames',()=>{
 for(const c of programs)checkProgram(c)
})
test('Both compact endings retain all 1,440 frames and the original timing of every encore',()=>{
 for(const {source,parts,seconds} of plans){
  assert.equal(parts.length,seconds===72?7:9)
  assert.deepEqual(parts.slice(0,7).flatMap(c=>c.d),Array(1440).fill(50))
  compareSequence(source,parts,seconds)
  if(seconds===96){
   assert.deepEqual(parts.slice(7).map(c=>c.d),[Array(240).fill(50),Array(240).fill(50)])
   assert.equal(parts.flatMap(c=>c.d).length,1920)
  }
 }
})
test('Changing the ending replaces only slot seven, even with either encore list',()=>{
 for(const seconds of [72,88,96]){
  const [a,b]=plans.filter(plan=>plan.seconds===seconds)
  const changes=a.parts.flatMap((c,i)=>Buffer.from(c.data.bytes).equals(Buffer.from(b.parts[i].data.bytes))?[]:[i+1])
  assert.deepEqual(changes,[7])
 }
})
test('Reject excess guests and invalid compact durations',async()=>{
 assert.throws(()=>group41(club[0]))
 assert.throws(()=>group41(...club.slice(0,4)))
 assert.throws(()=>group41(original[0],original[1]))
 await assert.rejects(prepareCompact41(original,95,false,()=>{}))
})
test('Four scenes produce five independent 8 s clips matching every source and preview frame',()=>{
 assert.deepEqual(episodes41.map(e=>e.draws.length),[2,1,1,1])
 assert.equal(scenes.length,5)
 assert.equal(new Set(scenes.map(s=>s.draw)).size,5)
 assert.deepEqual(scenes.map(s=>s.draw),episodes41.flatMap(e=>e.draws))
 for(const {name,draw,clip,rgb,master} of scenes){
  assert.equal(clip.shot.name,name)
  assert.deepEqual(clip.d,Array(160).fill(50))
  assert.equal(clip.data.duration,8000)
  assert.ok(renderScene41(draw,name)===clip)
  // Quantization may change RGB values. Repacking the chosen palette may not.
  const pixels=rgba(clip.data)
  assert.ok(pixels.equals(rgba(master)),name+' changed after GIF repacking')
  const preview=previewFrames(clip)
  assert.equal(preview.length,160)
  const frame=Buffer.alloc(3072)
  for(let i=0;i<160;i++){
   assert.deepEqual(clip.f[i],rgb[i],name+' source frame '+i)
   for(let p=0,k=i*4096;p<3072;k+=4){
    frame[p++]=pixels[k];frame[p++]=pixels[k+1];frame[p++]=pixels[k+2]
   }
   assert.ok(frame.equals(Buffer.from(preview[i])),name+' preview frame '+i)
  }
 }
 assert.equal(scenes.reduce((ms,s)=>ms+s.clip.data.duration,0),40000)
})

// Run automatically when FFmpeg is installed. Explicit paths make the
// independent decoder mandatory in a verification job, even outside PATH.
const ffmpeg=process.env.FFMPEG||'ffmpeg'
const ffprobe=process.env.FFPROBE||path.join(path.dirname(ffmpeg),'ffprobe')
const available=bin=>spawnSync(bin,['-version'],{stdio:'ignore'}).status===0
const checkVideo=!!process.env.FFMPEG||available(ffmpeg)
const checkTime=!!process.env.FFPROBE||available(ffprobe)
test('FFmpeg independently decodes every programme and each source master',{skip:!checkVideo&&'FFmpeg unavailable'},()=>{
 for(const data of [...Array.from(programs,c=>c.data),...masters]){
  const bytes=execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-f','gif','-ignore_loop','1','-i','pipe:0',
   '-threads','1','-fps_mode','passthrough','-pix_fmt','rgba','-f','rawvideo','pipe:1'],{input:data.gif,maxBuffer:1600000})
  assert.equal(bytes.length,data.frames*4096)
  assert.ok(bytes.equals(rgba(data)),'Independent GIF decode differs')
 }
})
test('FFprobe confirms every displayed timestamp and duration including variable-length encores',{skip:!checkTime&&'FFprobe unavailable'},()=>{
 for(const {data,d} of programs){
  const lines=execFileSync(ffprobe,['-v','error','-f','gif','-ignore_loop','1','-show_packets',
   '-show_entries','packet=pts_time,duration_time','-of','csv=p=0','pipe:0'],{input:data.gif,encoding:'utf8'}).trim().split('\n')
  assert.equal(lines.length,d.length)
  let ms=0
  lines.forEach((v,i)=>{
   assert.deepEqual(v.split(',').map(Number),[ms/1000,d[i]/1000])
   ms+=d[i]
  })
 }
})
