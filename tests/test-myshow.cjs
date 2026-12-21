'use strict'
// Run with node tests/test-myshow.cjs. Use the actual gift renderer,
// GIF codec and show controller, replacing only the clock and BLE transport.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(__dirname,'../dist')
const read=name=>fs.readFileSync(path.join(dist,name),'utf8')
const sources=[...read('index.html').matchAll(/<script src="([^"]+\.js)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['post.js','app.js','panel.js'].includes(x))
const program=sources.map(read).join('\n;')+'\n;return {createShow26,motifs,previewFrames}'
const order=[20,14,11]
const cycles={20:4000,14:8000,11:15000}
function harness(){
 const e={now:new Date(2027,3,7,17,0).getTime(),sent:[],attempts:0,pickers:0,parallel:false}
 let timer=null
 const globals={
  Date:class extends Date{static now(){return e.now}},
  window:{addEventListener(){}},document:{hidden:false,addEventListener(){}},navigator:{},
  setTimeout(fn,delay){
   assert(!timer,'more than one timer')
   assert(Number.isFinite(delay)&&delay>0)
   return timer={fn,at:e.now+delay}
  },
  clearTimeout(ref){if(ref===timer)timer=null}
 }
 const api=Function(...Object.keys(globals),program)(...Object.values(globals))
 assert.equal(api.motifs[20]?.name,'Warp','Load Warp in the gift app first')
 const panel={
  busy:false,selected:false,connected:false,
  async connect(){e.pickers++;this.selected=this.connected=true},
  async send(clip){
   e.attempts++
   if(this.busy)e.parallel=true
   assert(this.selected&&!this.busy)
   this.busy=true
   try{
    assert.notEqual(clip.beforeStart?.(),false)
    if(e.waitForUpload)await e.waitForUpload
    const {pick,clock}=clip.shot
    e.sent.push({pick,clock,now:e.now})
    return {durationMs:1500,cached:false}
   }finally{this.busy=false}
  }
 }
 const app=api.createShow26(panel,s=>{e.state=s})
 e.app=app
 e.start=async({clock=0,demo=false,picks=[...order],seconds=30}={})=>{
  await app.start('playlist',{playlist:{picks,seconds,clock},clock:!!clock,demo,bpm:120,power:.85})
  assert(app.active,e.state?.message||'Playlist did not start')
  assert.equal(e.state.modeId,'playlist')
 }
 e.advance=async ms=>{
  const end=e.now+ms
  while(timer&&timer.at<=end){
   const pending=timer
   e.now=pending.at
   timer=null
   await pending.fn()
   assert(app.active&&!e.state.error,e.state.message)
  }
  e.now=end
 }
 e.check=(id,target=30000)=>{
  const {clip,demo,hold}=e.state
  const {shot,data}=clip
  assert.equal(shot.pick,id)
  assert.equal(shot.name,api.motifs[id].name)
  assert.equal(shot.cycle,cycles[id])
  assert.equal(data.duration,shot.cycle)
  assert.equal(clip.d.reduce((a,b)=>a+b,0),shot.cycle)
  assert.equal(clip.f.length,80)
  assert(data.bytes.length<=80000)
  assert.equal(api.previewFrames(clip).length,80)
  if(demo)assert(hold>0&&hold<target)
  else{
   assert.equal(hold,shot.hold)
   assert(hold>=shot.cycle&&hold%shot.cycle===0)
   assert(Math.abs(hold-target)<shot.cycle,'playlist interval is outside one full loop')
  }
 }
 e.stop=async()=>{
  await app.stop()
  assert(!app.active&&!e.state.error&&!timer&&!panel.busy&&!e.parallel)
  assert.equal(e.attempts,e.sent.length)
 }
 return e
}
async function main(){
 {
  const e=harness()
  await e.start()
  for(const id of [...order,20]){
   e.check(id)
   const n=e.sent.length
   await e.advance(e.state.hold-1)
   assert.equal(e.sent.length,n,'premature transition')
   await e.advance(1)
   assert.equal(e.sent.length,n+1)
  }
  e.check(14)
  await e.app.next()
  e.check(11)
  assert.deepEqual(e.sent.map(x=>x.pick),[20,14,11,20,14,11])
  assert.equal(e.pickers,1)
  await e.stop()
  await e.start({picks:[14,20],seconds:60})
  e.check(14,60000)
  await e.advance(e.state.hold)
  e.check(20,60000)
  await e.stop()
  console.log('Playlist order, loops, dwell times, next, stop and reordered restart OK')
 }
 {
  const e=harness()
  await e.start({demo:true})
  for(const id of [...order,20]){
   e.check(id)
   await e.advance(e.state.hold)
  }
  await e.stop()
  assert.equal(e.attempts+e.pickers,0)
  console.log('Accelerated preview without BLE OK')
 }
 {
  const e=harness()
  await e.start()
  let release
  e.waitForUpload=new Promise(resolve=>{release=resolve})
  const first=e.app.next()
  assert.equal(e.attempts,2)
  const other=e.app.next(),stop=e.app.stop()
  assert(e.state.stopping)
  release()
  await Promise.all([first,other,stop])
  await e.stop()
  assert.deepEqual(e.sent.map(x=>x.pick),[20,14])
  console.log('Overlapping requests during an upload OK')
 }
 for(const seconds of [30,15]){
  const e=harness()
  const sequence=seconds===15?[11,12]:order
  await e.start({clock:5,picks:sequence,seconds})
  await e.advance(340000)
  const clocks=e.sent.filter(c=>c.clock)
  assert.deepEqual(clocks.map(c=>c.clock),['17:05'],seconds+'s playlist should insert exactly one clock at the five-minute mark')
  for(const c of clocks)assert.equal(c.clock,new Date(c.now).toTimeString().slice(0,5))
  const picks=e.sent.filter(c=>!c.clock).map(c=>c.pick)
  assert.deepEqual(picks,picks.map((_,i)=>sequence[i%sequence.length]))
  assert(!e.state.clip.shot.clock,'clock did not return to the playlist')
  await e.stop()
  console.log(seconds+'s playlist clock and return to uninterrupted playlist order OK')
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
