'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
 .map(read).join('\n;')
const {compileScore32,pixelMaster31,compileCinema30,preview30,still30}=Function('exports','module',
 source+';return {compileScore32,pixelMaster31,compileCinema30,preview30,still30}')()

const solids=beats=>Array.from({length:9},(_,i)=>({
 format:'lichtpult-1',name:'Licht '+(i+1),beats,light:'1',
 palette:['#000000','#'+(25*(i+1)).toString(16)+'FFFF']
}))
function film(scenes,bpm){
 const score=compileScore32({format:'lichtpult-show-1',name:'Schnitte',transition:'cut',scenes,bpm})
 return pixelMaster31(score,1,bpm,true)
}

test('Nine equal scenes occupy one programme each at every supported tempo',()=>{
 for(const beats of [8,16]){
  const master=film(solids(beats),120)
  for(let bpm=96;bpm<=150;bpm++){
   const spec={...master,bpm},preview=preview30(spec),clips=compileCinema30(spec)
   assert.equal(clips.length,9)
   let first=0
   for(const [i,c] of clips.entries()){
    const end=Math.ceil((i+1)*preview.f.length/9)
    const duration=preview.d.slice(first,end).reduce((sum,d)=>sum+d,0)
    const label=beats+' beats at '+bpm+' BPM, programme '+(i+1)
    assert.equal(c.f.length,1,label)
    assert.equal(c.f[0][0],25*(i+1),label)
    assert.equal(c.data.duration,duration,label)
    assert.deepEqual(c.f[0],still30(preview,first),label)
    assert.deepEqual(c.f[0],still30(preview,end-1),label)
    first=end
   }
  }
 }
})

test('Editing one title changes one programme, plus the predecessor only for a blend',()=>{
 function render(text,transition){
  const scenes=solids(8)
  scenes[3].transition=transition
  scenes[4]={text,colors:['#FFEEC3','#8CDDDD'],effect:'stars',beats:8}
  return compileCinema30(film(scenes,121)).map(c=>Buffer.from(c.data.bytes))
 }
 for(const transition of ['cut','fade']){
  const a=render('MALODIC',transition),b=render('MALODIK',transition)
  const changed=a.flatMap((bytes,i)=>bytes.equals(b[i])?[]:[i+1])
  assert.deepEqual(changed,transition==='cut'?[5]:[4,5])
 }
})

test('Moving boundaries preserves the preview samples and all absolute GIF ticks',()=>{
 const master=film(solids(8),121)
 master.draw=t=>{
  const frame=new Uint8ClampedArray(3072),id=Math.round(t*65535)
  frame[0]=id>>8;frame[1]=id&255
  return frame
 }
 const preview=preview30(master),clips=compileCinema30(master)
 assert.deepEqual(clips.flatMap(c=>c.d),preview.d)
 clips.flatMap(c=>c.f).forEach((frame,i)=>assert.deepEqual(frame,still30(preview,i)))
})

test('Uneven scores, fewer chapters and non-score films keep nearest-frame splits',()=>{
 const scenes=solids(8)
 const other=[film([{...scenes[0],beats:16},...scenes.slice(1)],121),
  film(scenes.slice(1),121),{...film(scenes,121),score:false}]
 for(const spec of other){
  const preview=preview30(spec)
  let first=0
  for(const [i,c] of compileCinema30(spec).entries()){
   const end=Math.round((i+1)*preview.f.length/9)
   assert.equal(c.data.duration,preview.d.slice(first,end).reduce((sum,d)=>sum+d,0))
   first=end
  }
 }
})
