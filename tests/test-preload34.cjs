'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js','instance.js','preload34.js'].includes(x))
 .map(read).concat(read('preload34.js')).join('\n;')
const init=Function('window','exports','module',source+';return {master30,preload34,prepare34,compileCinema30}')

test('Idle rendering and foreground takeover preserve all nine original programs byte for byte',async()=>{
 const pending=[],messages=[]
 const {master30,preload34,prepare34,compileCinema30}=init({requestIdleCallback:f=>pending.push(f)})
 const master=master30(32,.85,120)
 preload34(master)
 preload34(master30(32,.85,120))
 assert.equal(pending.length,1)
 for(let i=0;i<3;i++)pending.shift()()
 const sending=prepare34(master30(32,.85,120),m=>messages.push(m))
 pending.shift()() // A queued idle callback cannot race the sender.
 assert.equal(pending.length,0)
 const clips=await sending
 assert.deepEqual(messages,Array.from({length:6},(_,i)=>'Film wird berechnet · '+(i+4)+' von 9'))
 const expected=compileCinema30(master)
 assert.equal(clips.length,9)
 for(const [i,clip] of clips.entries()){
  assert.deepEqual(clip.data.bytes,expected[i].data.bytes)
  assert.deepEqual(clip.d,expected[i].d)
  assert.deepEqual(clip.shot,expected[i].shot)
 }
 clips.reverse().pop()
 const replay=await prepare34(master,()=>assert.fail('re-rendered the original'))
 assert.equal(replay.length,9)
 assert.deepEqual(replay[0].data.bytes,expected[0].data.bytes)
})

// Count work independently of encoder speed.
function fixture(window){
 const log=[]
 const api=Function('window','log',`
  function* cinemaParts30(master){
   for(let i=0;i<master.slots;i++){
    log.push(i)
    if(master.fail)throw Error('encoder stopped')
    yield {i}
   }
  }
  ${read('preload34.js')}
  return {preload34,prepare34}`)(window,log)
 return {...api,log}
}
const original={pick:32,feature:true,power:.85,bpm:120,slots:9,fps:20,beats:144}
test('Only the unchanged Premiere is warmed or reused',async()=>{
 const pending=[]
 const {log,preload34,prepare34}=fixture({requestIdleCallback:f=>pending.push(f)})
 preload34(original)
 assert.equal(log.length,0)
 while(pending.length)pending.shift()()
 assert.equal(log.length,9)
 assert.equal((await prepare34(original)).length,9)
 assert.equal(log.length,9)
 for(const change of [{pick:0},{feature:false},{score:true},{power:.84},{bpm:121},{fps:21},{beats:143},{slots:8}]){
  const master={...original,...change},before=log.length
  preload34(master)
  assert.equal(pending.length,0)
  await prepare34(master)
  await prepare34(master)
  assert.equal(log.length,before+2*master.slots)
 }
})
test('Without idle support the foreground send still works and two callers share the encoder',async()=>{
 const {log,preload34,prepare34}=fixture()
 preload34(original)
 assert.equal(log.length,0)
 const [a,b]=await Promise.all([prepare34(original),prepare34(original)])
 assert.deepEqual(a,b)
 assert.equal(log.length,9)
})
test('An interrupted preload or failed send leaves no poisoned cache',async()=>{
 const pending=[]
 const {preload34,prepare34}=fixture({requestIdleCallback:f=>pending.push(f)})
 const bad={...original,fail:true}
 preload34(bad)
 pending.shift()()
 await assert.rejects(prepare34(bad),/encoder stopped/)
 assert.equal((await prepare34(original)).length,9)
})
