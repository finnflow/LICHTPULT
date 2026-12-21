'use strict'
// Node 22. Uses the real renderer and show scheduler with a virtual clock
// and a fake, single-connection sign. No browser, hardware or network.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const test=require('node:test')
const dir=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dir,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','panel.js','show26.js'].includes(x)).map(read).join('\n;')
const controller=process.env.LICHTPULT_SHOW?fs.readFileSync(process.env.LICHTPULT_SHOW,'utf8'):read('show26.js')
const init=Function('window','document','navigator','Date','Math','setTimeout','clearTimeout',source+'\n;'+controller+'\n;return createShow26')
const fault=()=>Object.assign(Error('offline'),{retryable:true})
function rig(){
 const e={now:new Date(2026,5,21,17,0).getTime(),events:[],sends:[],connections:0,pickers:0}
 const handlers={}
 const doc={hidden:false,addEventListener(k,f){handlers[k]=f}}
 const create=init({addEventListener(k,f){handlers[k]=f}},doc,{},
  class extends Date{static now(){return e.now}},Object.assign(Object.create(Math),{random:()=>.38}),
  (fn,ms)=>{assert(!e.timer,'parallel timers');return e.timer={fn,at:e.now+ms}},
  timer=>{if(timer===e.timer)e.timer=null})
 const panel=e.panel={
  selected:false,connected:false,busy:false,
  async connect(){
   assert(!this.busy,'overlapping connection')
   this.busy=true
   try{
    if(!this.selected)e.pickers++
    this.selected=true;e.connections++
    if(e.waitConnect)await e.waitConnect
    if(e.offline)throw fault()
    this.connected=true
   }finally{this.busy=false}
  },
  async send(clip){
   assert(this.selected&&!this.busy,'overlapping transfer or missing user selection')
   this.busy=true
   try{
    if(e.offline)throw fault()
    this.connected=true
    if(!clip.beforeStart())throw Object.assign(Error('skipped'),{skipped:true})
    if(e.waitSend)await e.waitSend
    e.sends.push({at:e.now,pick:clip.shot.pick,clock:clip.shot.clock})
    return {durationMs:1500,cached:false}
   }finally{this.busy=false}
  }
 }
 e.show=create(panel,s=>{e.state=s;e.events.push(s)})
 e.advance=async ms=>{
  const end=e.now+ms
  while(e.timer&&e.timer.at<=end){
   const {fn,at}=e.timer;e.now=at;e.timer=null
   await fn()
  }
  e.now=Math.max(e.now,end)
 }
 e.drop=()=>{panel.connected=false}
 e.start=()=>e.show.start('hochzeit',{clock:false})
 e.stop=async()=>{await e.show.stop();assert(!e.timer&&!panel.busy&&!e.show.active)}
 return e
}

test('A drop during a wedding does not advance the program or shorten the current motif',async()=>{
 const e=rig()
 await e.start()
 const {hold,clip}=e.state,due=e.now+hold
 assert(hold>10000)
 e.drop()
 await e.advance(6000)
 assert.equal(e.sends.length,1,'unexpected new motif during recovery')
 assert.equal(e.connections,2)
 assert.equal(e.pickers,1)
 assert.equal(e.state.retrying,false)
 assert.equal(e.state.clip,clip)
 assert.equal(e.state.hold,hold)
 assert.equal(e.state.remaining,due-e.now)
 await e.advance(due-e.now-1);assert.equal(e.sends.length,1)
 await e.advance(1);assert.equal(e.sends.length,2)
 await e.show.next();assert.equal(e.sends.length,3)
 await e.stop()
})

test('Retry countdown preserves program state across failures and disables Next',async()=>{
 const e=rig()
 await e.start()
 const due=e.now+e.state.hold
 e.drop();e.offline=true
 await e.advance(1000)
 assert.equal(e.state.retrying,true);assert.equal(e.state.remaining,5000)
 await e.advance(5000)
 assert.equal(e.state.retrying,true);assert.equal(e.state.remaining,15000)
 await e.show.next()
 assert.equal(e.connections,2)
 e.offline=false
 await e.advance(15000)
 assert.equal(e.state.retrying,false);assert.equal(e.state.remaining,due-e.now)
 assert.equal(e.sends.length,1);assert.equal(e.pickers,1)
 await e.stop()
})

test('Stop during reconnect waits for it, sends nothing else and clears timers',async()=>{
 const e=rig()
 await e.start()
 let release
 e.waitConnect=new Promise(resolve=>release=resolve)
 e.drop()
 await e.advance(5000)
 const connecting=e.advance(1000)
 assert(e.state.writing&&e.state.retrying)
 const another=e.show.next(),stop=e.show.stop()
 release()
 await Promise.all([connecting,another,stop])
 assert.equal(e.sends.length,1)
 assert(!e.state.active&&!e.timer&&!e.panel.busy)
})

test('A clock that expired offline is replaced and never sent again',async()=>{
 const e=rig()
 await e.show.start('party',{clock:true})
 await e.advance(68000)
 assert.equal(e.state.clip.shot.clock,'17:01')
 e.drop()
 await e.advance(6000)
 assert(!e.state.clip.shot.clock)
 assert.equal(e.sends.filter(x=>x.clock).length,1)
 assert.equal(e.pickers,1)
 await e.stop()
})

test('No picker on lost selection. No parallel transfers on stop during upload',async()=>{
 const e=rig()
 await e.start()
 e.panel.selected=false;e.drop()
 await e.advance(1000)
 assert(!e.show.active&&e.state.error)
 assert.equal(e.pickers,1)
 const b=rig()
 await b.start()
 let release
 b.waitSend=new Promise(resolve=>release=resolve)
 const upload=b.show.next(),extra=b.show.next(),stop=b.show.stop()
 release()
 await Promise.all([upload,extra,stop])
 assert.equal(b.sends.length,2)
 assert(!b.show.active&&!b.timer)
})

test('Stop during backoff cancels the retry, exhausted retries never replace the artwork',async()=>{
 const e=rig()
 await e.start()
 e.drop()
 await e.advance(2000)
 await e.stop()
 await e.advance(70000)
 assert.equal(e.connections,1)
 const b=rig()
 await b.start()
 b.drop();b.offline=true
 await b.advance(66000)
 assert(!b.show.active&&b.state.error&&!b.timer&&!b.state.retrying)
 assert.equal(b.sends.length,1);assert.equal(b.connections,4);assert.equal(b.pickers,1)
})

test('A requested Next survives a dropped connection exactly once',async()=>{
 const e=rig()
 await e.start()
 e.drop()
 await e.show.next()
 assert(e.state.retrying)
 await e.show.next()
 await e.advance(5000)
 assert.equal(e.sends.length,2)
 assert.equal(e.pickers,1)
 assert(!e.state.retrying)
 await e.stop()
})

test('A connection attempt crossing the original deadline cannot overlap the next upload',async()=>{
 const e=rig()
 await e.start()
 const due=e.now+e.state.hold
 await e.advance(e.state.hold-7000)
 let release
 e.waitConnect=new Promise(resolve=>release=resolve)
 e.drop()
 await e.advance(5000)
 const connecting=e.advance(1000)
 assert(e.state.writing&&e.state.retrying)
 await e.advance(2000)
 assert(e.now>due)
 assert.equal(e.sends.length,1)
 release()
 await connecting
 await e.advance(1000)
 assert.equal(e.sends.length,2)
 assert(!e.state.error)
 await e.stop()
})

test('Holding a motif freezes the show timeline and clock without a new upload',async()=>{
 const e=rig()
 await e.show.start('hochzeit',{clock:true})
 const initial=e.state.clip
 await e.advance(5000)
 e.show.toggleHold()
 const left=e.state.remaining
 assert.equal(e.state.frozen,true)
 await e.advance(90*60000)
 assert.equal(e.sends.length,1)
 assert.equal(e.state.clip,initial)
 assert.equal(e.state.remaining,left)
 await e.show.next()
 assert.equal(e.sends.length,1)
 e.show.toggleHold()
 assert.equal(e.state.frozen,false)
 assert.equal(e.state.remaining,left)
 await e.advance(1500)
 assert.equal(e.sends.length,1,'no overdue clock on resume')
 await e.show.next()
 assert.equal(e.sends.length,2)
 assert.equal(e.state.clip.shot.phase,'Empfang')
 await e.stop()
})

test('Holding works in preview. Stopping cancels the hold. A clock cannot be held.',async()=>{
 const e=rig()
 await e.show.start('party',{clock:true,demo:true})
 e.show.toggleHold()
 await e.advance(15000)
 assert.equal(e.state.count,1)
 assert.equal(e.sends.length,0)
 await e.stop()
 await e.show.start('party',{clock:true,demo:true})
 await e.advance(12000)
 assert(e.state.clip.shot.clock)
 e.show.toggleHold()
 assert.equal(e.state.frozen,false)
 await e.advance(3600)
 assert(!e.state.clip.shot.clock)
 await e.stop()
})

test('Resume after a disconnect while held reconnects without a new picker',async()=>{
 const e=rig()
 await e.start()
 e.show.toggleHold()
 e.drop()
 await e.advance(60000)
 assert.equal(e.sends.length,1)
 e.show.toggleHold()
 await e.advance(7000)
 assert.equal(e.pickers,1)
 assert.equal(e.connections,2)
 assert.equal(e.sends.length,1)
 await e.stop()
})

test('The accelerated MALODIC preview shows the entire Premiere without touching the panel',async()=>{
 const e=rig()
 await e.show.start('malodic',{demo:true,bpm:120,clock:false})
 assert.equal(e.state.clip.shot.pick,0)
 await e.advance(6000)
 assert.equal(e.state.clip.shot.pick,32)
 assert.equal(e.state.hold,18000)
 await e.advance(17999);assert.equal(e.state.clip.shot.pick,32)
 await e.advance(1);assert.equal(e.state.clip.shot.pick,10)
 assert.equal(e.sends.length,0);assert.equal(e.pickers,0)
 await e.stop()
})

test('Offline preview plays an entire simple sequence in program order, loops, and never opens Bluetooth',async()=>{
 const e=rig()
 await e.show.start('malodic',{demo:true,offline:true,bpm:120,clock:true})
 const expected=[0,32,10,18,7,17,4,34,35],start=e.now
 for(const [index,pick] of expected.entries()){
  const {clip,hold,offline}=e.state
  assert(offline)
  assert.equal(clip.shot.pick,pick)
  assert.equal(clip.shot.phase,'Motiv '+(index+1)+' von 9')
  assert.equal(hold,clip.data.duration)
  await e.advance(hold)
 }
 assert.equal(e.now-start,66000)
 assert.equal(e.state.clip.shot.pick,0)
 assert.equal(e.sends.length,0);assert.equal(e.pickers,0)
 await e.stop()
})
