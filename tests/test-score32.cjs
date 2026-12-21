'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'../dist',file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js','studio32.js','guide31.js'].includes(x))
 .map(read).join('\n;')
const {compileScore32,compileCinema30,previewFrames,motifs,opus30,textScene26}=
 Function('exports','module',source+';return {compileScore32,compileCinema30,previewFrames,motifs,opus30,textScene26}')()
const scene={motif:0,beats:16}
const base={format:'lichtpult-show-1',name:'Test',scenes:[scene]}
const title={text:'DANCE',beats:16,colors:['#EABB70','#CCDDFF']}
const light={format:'lichtpult-1',name:'Licht',beats:8,palette:['#000000','#FFFFFF'],light:'1'}

test('A mixed film spans nine independently decodable programs on one 48-second clock',()=>{
 const film=compileScore32(JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/film32.json'),'utf8')))
 assert.equal(film.name,'Lichtwechsel')
 assert.equal(film.score,true)
 assert.equal(film.continuous,true)
 assert.equal(film.beats,96)
 assert.equal(film.preferredBpm,120)
 assert.deepEqual(film.chapters.map(p=>[p.start,p.beats,p.name]),[
  [0,16,'Goldschnitt'],[16,32,'Polarmeer'],[48,32,'Seidenlicht'],[80,16,'MALODIC']
 ])
 const clips=compileCinema30({...film,bpm:film.preferredBpm,slots:9,power:.85,fps:25})
 assert.equal(clips.length,9)
 assert.equal(clips.reduce((ms,c)=>ms+c.data.duration,0),48000)
 const frames=clips.flatMap(c=>previewFrames(c))
 assert.equal(frames.length,1200)
 assert.ok(frames.every(f=>f.length===3072&&f.some(v=>v>100)))
 let pos=0
 for(const c of clips){
  assert.ok(c.data.bytes.length<=80000)
  assert.ok(c.d.every(ms=>ms===40))
  assert.deepEqual(c.f[0],film.draw(pos/frames.length).map(v=>Math.round(v*.85)))
  pos+=c.f.length
 }
})

test('All catalog IDs render directly and Premiere uses the extended choreography',()=>{
 for(let motif=0;motif<=37;motif++){
  const film=compileScore32({...base,scenes:[{motif,beats:96}]})
  const ref=motif===32?opus30:motifs[motif]
  assert.equal(film.chapters[0].name,ref.name)
  for(const t of [0,.275,.61,.867])assert.deepEqual(film.draw(t),ref.draw(t),ref.name)
  assert.deepEqual(film.draw(1),film.draw(0))
 }
})

test('Fades, wipes and irises wrap into exact first poses, cuts and scene overrides remain explicit',()=>{
 const black={...light,light:'0'},white={...light}
 const value=(transition,overrides={})=>compileScore32({...base,transition,scenes:[{...black,...overrides},white]})
 const red=(frame,x,y=8)=>frame[3*(x+64*y)]
 assert.ok(value('fade').draw(7/16).every(c=>c===180))
 const wipe=value('wipe').draw(7/16)
 assert.ok(red(wipe,2)>250&&red(wipe,61)<5)
 const iris=value('iris').draw(7/16)
 assert.ok(red(iris,32)>250&&red(iris,0)<5&&red(iris,63)<5)
 for(const transition of ['fade','iris','wipe']){
  const film=compileScore32({...base,transition,scenes:[black,{...light,light:'t'}]})
  for(const t of [.5,1])assert.deepEqual(film.draw(t-1e-8),film.draw(t))
  assert.deepEqual(film.draw(-.15),film.draw(.85))
  const cut=value(transition,{transition:'cut'})
  assert.equal(cut.draw(.499)[0],0)
  assert.equal(cut.draw(.5)[0],255)
  assert.equal(cut.draw(.99999)[0],0)
 }
 assert.equal(value('cut').draw(.99999)[0],255)
})

test('Text speed fits complete passes and all supported effects are available',()=>{
 for(const effect of ['shine','laser','stars','wave']){
  const film=speed=>compileScore32({...base,scenes:[{...title,effect,speed}]})
  const text=textScene26(title.text,title.colors,100,effect)
  assert.deepEqual(film(60).draw(.25),text.draw(.25))
  assert.deepEqual(film(100).draw(.25),text.draw(.5))
  assert.deepEqual(film(150).draw(.25),text.draw(.75))
 }
})

test('Single, nine-scene and maximum-length films pass while unsupported recipes identify the problem',()=>{
 const compile=fields=>compileScore32({...base,...fields})
 assert.equal(compile({scenes:[light]}).beats,8)
 assert.equal(compile({scenes:Array(9).fill(scene)}).beats,144)
 for(const beats of [8,16,32,48,64,96,128,144])
  assert.equal(compile({scenes:[{...light,beats}]}).beats,beats)
 for(const fields of [
  {format:'other'},{scenes:[]},{scenes:Array(10).fill(scene)},{scenes:1},
  {name:'<'},{name:'x'.repeat(33)},{name:'  '},{bpm:95},{bpm:96.5},{bpm:151},{bpm:'120'},
  {extra:1},{transition:'spin'},{transition:null}
 ])assert.throws(()=>compile(fields))
 assert.throws(()=>compile({scenes:[{...title,text:'x'.repeat(24000)}]}),/24000/)
 for(const invalid of [
  null,[],{},base,{motif:'0',beats:16},{motif:38,beats:8},{motif:-1,beats:8},
  {...scene,beats:12},{...scene,beats:144},{...scene,transition:'bad'},{...scene,id:'m-personal'},
  {...scene,scenes:[]},{...title,motif:0},{...title,effect:'spin'},{...title,speed:151},
  {...title,speed:64.5},{...title,colors:['#000000','#FFFFFF']},{...light,light:'window.alert(1)'},
  {...light,transition:'iris',vars:{t:'4'}},{...light,script:'x'},{...light,...title},
  JSON.parse('{"motif":0,"beats":16,"__proto__":{}}')
 ])assert.throws(()=>compile({scenes:[scene,invalid]}),/Szene 2/)
})
