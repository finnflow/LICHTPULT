'use strict'
// Exercise real render, playback, playlist & inbox paths without touching Bluetooth.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=x=>fs.readFileSync(path.resolve(__dirname,'../dist',x),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js'].includes(x)).map(read).join('\n;')
const api=Function('exports','module',source+';return {motifs,manual26,score25,shows25,library26,previewFrames,geminiPrompt,uxWrap,clip25}')()
const {motifs,manual26,score25,shows25,library26,previewFrames,geminiPrompt,uxWrap,clip25}=api
for(let id=21;id<=30;id++){
 const m=motifs[id],data={builtin:id,name:m.name},ref='m-catalog-'+id
 assert.deepEqual(m.draw(0),m.draw(1),m.name+' loop')
 assert.equal(library26([{id:ref,data,received:true}]).length,1)
 assert(geminiPrompt('Violett',data).includes('/dist/'+m.source+'.js'))
 assert(read(m.source+'.js'))
 for(const [bpm,power] of [[96,.2],[120,.85],[150,1]]){
  const c=manual26(id,power,bpm),frames=previewFrames(c)
  assert.equal(c.d.length,80)
  assert.equal(frames.length,80)
  assert(c.d.every(ms=>ms>=10&&ms%10===0))
  assert.equal(c.d.reduce((a,b)=>a+b),Math.round(6000*m.beats/bpm)*10)
  assert.equal(c.shot.cycle,c.data.duration)
  assert(c.data.bytes.length<50000)
  assert(frames.every(frame=>frame.length===3072))
  assert.deepEqual(manual26(ref,power,bpm).data.gif,c.data.gif)
  if(bpm===120){
   const unique=new Set(frames.map(f=>Buffer.from(f).toString('base64'))).size
   const blocks=uxWrap(c.data.bytes,1024,true,0,244).length-1
   console.log(id,m.name,c.data.bytes.length,'bytes',blocks,'blocks',unique,'distinct frames')
   assert(unique>=72)
   assert(blocks<50)
   if(id===21){
    // Luminous panel and dark registration during the close-up.
    const plate=frames[6]
    for(const offset of [2,3,4,5,6]){
     const row=plate.subarray(192*(4+offset),192*(5+offset))
     assert(row.some(v=>v>100)&&row.some(v=>v<40))
    }
    assert(c.d[6]>c.d[65])
   }
  }
 }
}
for(const [id,expected] of [['party',[22,23,24,25,21,20]],['weihnachten',[26,29,27,28,30]]]){
 const mode=shows25.find(s=>s.id===id)
 assert.equal(mode.intro,expected[0])
 const story=expected.concat(expected[0])
 for(let i=0;i<story.length;i++){
  const shot=score25({mode,index:i,bpm:120},0)
  assert.equal(shot.pick,story[i]);assert.equal(shot.hold%shot.cycle,0)
  assert.deepEqual(clip25(shot,.85).data.gif,manual26(story[i],.85,120).data.gif)
 }
 console.log(id,'sequence & loop OK')
}
