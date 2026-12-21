'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')
const files=[...read('dist/index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['post.js','app.js','panel.js','show26.js','instance.js'].includes(x))
const source=files.map(x=>read('dist/'+x)).join('\n;')
const init=Function('exports','module',source+';return {manual26,clip25,score25,playlist26,library26,previewFrames,readRecipe26,compilePixel26,giftImage26,geminiRules26,geminiPrompt}')
const app=init()
assert.equal(read('REGELN.txt').trim(),app.geminiRules26())
const designs=['hochzeit','pixel-nordlicht','pixel-orbit'].map((file,i)=>({
 id:'m-item-'+i,data:app.readRecipe26('~~~json\n'+read('examples/'+file+'.json')+'\n~~~')
}))
const photo=app.manual26(20,1,120)
designs.push({id:'m-image',data:app.giftImage26({name:'Bild',d:photo.d,f:photo.f})})
assert.equal(app.library26(JSON.parse(JSON.stringify(designs))).length,4)
const ids=designs.map(d=>d.id)
const mode=app.playlist26({picks:ids.concat([20,11]),seconds:30,clock:5,name:'Test'})
assert.equal(mode.picks.length,6)
for(const bpm of [96,120,150])for(let index=0;index<mode.picks.length;index++){
 const shot=app.score25({mode,bpm,index,recent:[]},0)
 const manual=app.manual26(shot.pick,.85,bpm)
 const clip=app.clip25(shot,.85)
 assert.deepEqual(manual.data.gif,clip.data.gif)
 assert.equal(shot.cycle,clip.data.duration)
 assert(clip.data.bytes.length<=80000)
 assert.equal(app.previewFrames(clip).length,80)
}
assert.equal(init().playlist26(mode).picks.length,2)
assert.throws(()=>app.readRecipe26('{"unrelated":42}'))
assert.throws(()=>app.readRecipe26(app.geminiRules26()))
console.log('Text, formula, GIF, reload, isolated library, show order and decoded previews OK')

// A received formula can be remixed verbatim, a built-in remains a reference.
const original=designs[2].data
const prompt=app.geminiPrompt('Blau',original)
assert(prompt.includes(JSON.stringify(original))&&prompt.includes('Blau'))
const imported=app.library26([{id:'m-post-demo',received:true,data:{builtin:20,name:'Warp'}}])
assert.equal(imported.length,1)
assert.match(app.geminiPrompt('Blau',imported[0].data),/dist\/beats\.js/)
assert.deepEqual(app.manual26('m-post-demo',.85,120).data.gif,app.manual26(20,.85,120).data.gif)
console.log('Received formula, source link and identical Warp playback OK')
