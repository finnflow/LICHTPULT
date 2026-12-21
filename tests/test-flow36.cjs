'use strict'
// Node-only BLE model. GATT completion and notifications run on separate
// turns of a virtual clock. These timings are test inputs, not measurements.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=name=>fs.readFileSync(path.join(dist,name),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js','instance.js'].includes(x)).map(read).join('\n;')
const init=Function('navigator','window','localStorage','performance','setTimeout','clearTimeout','exports','module',
 source+';return {createPanel26,manual26,master30,compileCinema30,blank36,packUX,uxPrepare,GifReader}')
const api=init(),single=api.manual26(20,.85,120),black=api.blank36()

function clock(){
 let now=0
 const queue=[]
 function schedule(fn,ms){
  const task={fn,at:now+ms}
  queue.push(task)
  queue.sort((a,b)=>a.at-b.at)
  return task
 }
 function cancel(task){
  const i=queue.indexOf(task)
  if(i>=0)queue.splice(i,1)
 }
 async function run(promise){
  let done=false
  const finish=()=>{done=true}
  promise.then(finish,finish)
  for(let turn=0;!done;turn++){
   // Exhaust promise continuations before dispatching another radio event.
   await new Promise(setImmediate)
   if(done)break
   assert.ok(turn<30000&&queue.length,'BLE operation stalled')
   const task=queue.shift()
   now=task.at
   task.fn()
  }
  return promise
 }
 return {schedule,cancel,run,now:()=>now}
}
function frame(bytes){
 const length=[bytes.length>>8,bytes.length&255]
 return Buffer.from([1,...[...length,...bytes].flatMap(b=>b>=1&&b<=3?[2,b^4]:[b]),3])
}
function unpack(bytes){
 assert.equal(bytes[0],1)
 const body=[]
 for(let i=1;i<bytes.length-1;i++)body.push(bytes[i]===2?bytes[++i]^4:bytes[i])
 assert.equal(body.length,2+body[0]*256+body[1])
 return Buffer.from(body.slice(2))
}

function rig(depth,{fault='',delay=27,agent='Macintosh',capacity=9}={}){
 const time=clock(),events=[],starts=[],cache=new Map(),listeners=new Set(),watchers=new Set()
 let connections=0,pickers=0,partial=[],chunks=0,current=null,writing=false,overlap=false
 function notify(bytes){
  assert.equal(listeners.size,1)
  // Split inside an escaped field, keeping each DataView's actual offset.
  const cut=bytes.indexOf(2)+1||1
  for(const part of [bytes.subarray(0,cut),bytes.subarray(cut)])
   for(const f of listeners)f({target:{value:new DataView(part.buffer,part.byteOffset,part.length)}})
 }
 function receive(bytes,n){
  const p=unpack(bytes),session=connections
  const later=(ms,fn)=>time.schedule(()=>{
   if(gatt.connected&&session===connections)fn()
  },ms)
  const reply=payload=>later(15,()=>notify(frame(payload)))
  if(p[0]===13)return reply([13,...Array(10).fill(1)])
  if(p[0]===31)return reply([31,1,7,0,1,0,4,0,capacity,1,...Array(11).fill(0)])
  if(p[0]===2){
   assert.ok(!current||current.complete,'next header before previous final ACK')
   const slot=p[9],count=p[10],key=p.toString('hex')
   const state=cache.get(slot)===key?1:cache.has(slot)?3:0
   current={slot,count,key,state,header:bytes,complete:state===1,
    blocks:0,acks:0,maxOpen:0,writes:0,bytes:0,data:[]}
   starts.push(current)
   return reply(fault==='bad-header'?[2,1,9]:[2,state])
  }
  assert.equal(p[0],3)
  const s=current,index=p.readUInt16BE(6)
  assert.ok(s&&!s.complete)
  assert.equal(p[1],0)
  assert.equal(index,s.blocks++)
  assert.equal(p.readUInt16BE(8),p.length-11)
  assert.equal(p.subarray(1).reduce((a,b)=>a^b,0),0)
  s.data.push(...p.subarray(10,-1))
  const last=s.data.length===p.readUInt32BE(2)
  s.writes+=n
  s.bytes+=bytes.length
  s.maxOpen=Math.max(s.maxOpen,s.blocks-s.acks)
  const ack=(i,status=0)=>frame([3,s.slot,i>>8,i&255,status])
  if(fault==='early-nack'&&session===1&&last){
   // The characteristic has received the last fragment. Its write promise
   // is still pending when the sign rejects the block and drops the link.
   notify(ack(index,1))
   gatt.disconnect()
   return
  }
  if(!index)later(1,()=>notify(bytes)) // Echo must never count as a reply.
  if(fault==='silent')return
  if(fault==='gap'&&session===1){
   if(index===1)later(2,()=>notify(ack(index)))
   return
  }
  if(fault==='wrong-slot'&&last)return later(delay,()=>notify(frame([3,s.slot+1,index>>8,index&255,0])))
  if(fault==='drop'&&session===1&&s.slot===1&&!index)return later(3,()=>gatt.disconnect())
  if(fault==='nack-drop'&&session===1&&!index)return later(3,()=>{
   assert.ok(writing,'NACK must race the following write')
   notify(ack(index,1))
   gatt.disconnect()
  })
  if(fault==='stale'&&last)return later(delay,()=>notify(ack(index-1)))
  if(fault==='lost-final'&&last){cache.set(s.slot,s.key);return}
  if(fault==='dup-slot'&&s.slot===1&&last)return
  if(fault==='dup-slot'&&s.slot===0&&last)later(delay+90,()=>notify(ack(index)))
  if(fault==='missing'&&last)return
  if(fault==='nack'&&last)return later(4300,()=>notify(ack(index,1)))
  later(delay,()=>{
   assert.equal(s.acks++,index)
   if(last){s.complete=true;cache.set(s.slot,s.key)}
   // A previous ACK and the real one can share the same notification.
   notify(index%5===1?Buffer.concat([ack(index-1),ack(index)]):ack(index))
  })
 }
 const characteristic={
  properties:{writeWithoutResponse:true,notify:true},
  addEventListener(k,f){listeners.add(f)},removeEventListener(k,f){listeners.delete(f)},
  async startNotifications(){return this},
  writeValueWithoutResponse(chunk){
   // The transport wraps write errors. Check this invariant outside it.
   if(writing||!gatt.connected)overlap=true
   writing=true
   const session=connections
   return new Promise(resolve=>time.schedule(()=>{
    // The browser may leave a write unresolved on disconnect.
    if(!gatt.connected||session!==connections)return
    writing=false
    partial.push(...chunk)
    chunks++
    if(chunk.at(-1)===3){
     const bytes=Buffer.from(partial),n=chunks
     partial=[];chunks=0
     receive(bytes,n)
    }
    if(gatt.connected)resolve()
   },7.5))
  }
 }
 const gatt={connected:false,
  async connect(){connections++;this.connected=true;return this},
  async getPrimaryService(){return {getCharacteristic:async()=>characteristic}},
  disconnect(){
   this.connected=writing=false;partial=[];chunks=0;current=null
   for(const f of watchers)f()
  }}
 const device={name:'CoolLEDUX',id:'local',gatt,
  addEventListener(k,f){watchers.add(f)},removeEventListener(k,f){watchers.delete(f)}}
 const nav={userAgent:agent,bluetooth:{requestDevice:async()=>{pickers++;return device}}}
 const {createPanel26}=init(nav,{isSecureContext:true,addEventListener(){}},
  {getItem:()=>null,setItem(){}},time,time.schedule,time.cancel)
 const panel=createPanel26(e=>events.push(e),depth)
 function close(){
  assert.equal(overlap,false,'overlapping GATT writes or write after disconnect')
  assert.equal(pickers,1)
  assert.equal(panel.busy,false)
  panel.disconnect()
  assert.equal(listeners.size+watchers.size,0)
 }
 return {panel,events,starts,run:time.run,close,get connections(){return connections}}
}
function verify(s,clip,result){
 assert.ok(s.complete)
 assert.deepEqual(s.header,Buffer.from(api.uxPrepare(clip.data.bytes,true,s.slot,s.count).start))
 assert.equal(result.cached,s.state===1)
 assert.equal(result.state,s.state)
 assert.equal(s.acks,s.blocks)
 assert.deepEqual([result.blocks,result.writes,result.bytes],[s.acks,s.writes,s.bytes])
 assert.deepEqual(Buffer.from(s.data),s.state===1?Buffer.alloc(0):Buffer.from(api.packUX(clip.data.bytes)))
}
async function reject(t,operation){
 await assert.rejects(t.run(operation),e=>!(e instanceof assert.AssertionError))
 assert.equal(t.panel.confirmed,'')
 assert.equal(t.events.at(-1).progress,null)
 assert.ok(!t.events.some(e=>e.progress===1),'no 100% signal without final ACK')
 t.close()
}

test('Windows 1, 2 and 4 bound unacknowledged blocks and serialize writes',async()=>{
 const times=[]
 for(const depth of [1,2,4]){
  const t=rig(depth,{delay:139})
  const result=await t.run(t.panel.send(single))
  assert.equal(t.starts.length,1)
  verify(t.starts[0],single,result)
  assert.equal(t.starts[0].maxOpen,depth)
  assert.equal(result.depth,depth)
  assert.equal(t.panel.confirmed,single.shot.name)
  times.push(result.dataMs)
  t.close()
 }
 assert.ok(times[2]<times[1]&&times[1]<times[0])
})
test('Mobile, unknown profiles and unsupported windows stay sequential',async()=>{
 for(const [depth,options] of [[4,{agent:'iPhone Mobile'}],[4,{capacity:2}],[99,{}]]){
  const t=rig(depth,options)
  const result=await t.run(t.panel.send(single))
  assert.equal(t.starts[0].maxOpen,1)
  assert.equal(result.depth,1)
  t.close()
 }
})
for(const depth of [1,2,4])for(const fault of ['silent','stale','nack']){
 test('No false success on '+fault+' replies with window '+depth,async()=>{
  const t=rig(depth,{fault})
  await reject(t,t.panel.send(single))
  // Sequential retries can reduce write width twice on silence. With a
  // stale-only reply the sequential path stops at its first timeout.
  const attempts=depth===1?{nack:1,stale:1,silent:3}:{nack:1,stale:2,silent:2}
  assert.equal(t.connections,attempts[fault])
  assert.ok(t.starts.every(s=>s.maxOpen<=depth))
  if(t.connections===2)assert.equal(t.starts.at(-1).maxOpen,1)
 })
}
test('A negative reply during a pending write survives the GATT disconnect',async()=>{
 const t=rig(4,{fault:'nack-drop'})
 await reject(t,t.panel.send(single))
 assert.equal(t.connections,1)
})
test('An oversized 02 01 notification is not a cache hit',async()=>{
 const t=rig(4,{fault:'bad-header'})
 await reject(t,t.panel.send(single))
 assert.equal(t.starts[0].blocks,0)
})
test('A reply for another slot never completes the program',async()=>{
 const t=rig(4,{fault:'wrong-slot'})
 await reject(t,t.panel.send(single))
})
test('ACK 1 before ACK 0 requires a fresh, fully acknowledged transfer',async()=>{
 const t=rig(4,{fault:'gap'})
 const result=await t.run(t.panel.send(single))
 assert.equal(result.attempts,2)
 assert.equal(t.starts[0].acks,0)
 assert.equal(t.starts[1].maxOpen,1)
 verify(t.starts[1],single,result)
 t.close()
})
test('A cache hit on retry is never reported as a new, fully acknowledged payload',async()=>{
 const t=rig(4,{fault:'lost-final'})
 const result=await t.run(t.panel.send(single))
 assert.equal(result.attempts,2)
 assert.equal(t.starts[0].acks,t.starts[0].blocks-1)
 assert.equal(result.cached,true)
 assert.equal(result.bytes,0)
 assert.equal(t.panel.confirmed,'')
 verify(t.starts[1],single,result)
 t.close()
})
test('Disconnect during an unresolved write restarts at slot zero and falls back to one block',async()=>{
 const t=rig(4,{fault:'drop'})
 const result=await t.run(t.panel.sendSequence([single,single]))
 assert.deepEqual(t.starts.map(s=>s.slot),[0,1,0,1])
 assert.equal(result.attempts,2)
 assert.deepEqual(result.items.map(r=>r.cached),[true,false])
 assert.equal(t.starts.at(-1).maxOpen,1)
 verify(t.starts.at(-1),single,result.items[1])
 t.close()
})
test('Black requires an existing connection and its own ACK',async()=>{
 const t=rig(4,{fault:'missing'})
 await assert.rejects(t.panel.clearDisplay())
 assert.equal(t.connections,0)
 await t.run(t.panel.connect())
 await reject(t,t.panel.clearDisplay())
 assert.ok(t.starts.length>0&&t.starts.every(s=>s.blocks===1&&s.acks===0))
})
test('Black cannot retry a NACK received before the write promise settles',async()=>{
 const t=rig(4,{fault:'early-nack'})
 await t.run(t.panel.connect())
 await reject(t,t.panel.clearDisplay())
 assert.equal(t.connections,1)
 assert.equal(t.starts[0].blocks,1)
 assert.match(t.panel.report,/03 00 00 00 01/)
})
test('Premiere → single → black → Premiere → cached replay probes every slot',async()=>{
 const film=api.compileCinema30(api.master30(32,.85,120))
 const t=rig(4),p=t.panel
 async function premiere(hits){
  const offset=t.starts.length
  const result=await t.run(p.sendSequence(film))
  const sessions=t.starts.slice(offset)
  assert.deepEqual(sessions.map(s=>s.slot),[0,1,2,3,4,5,6,7,8])
  assert.ok(sessions.every(s=>s.count===9))
  assert.equal(result.items.filter(r=>r.cached).length,hits)
  for(const [i,s] of sessions.entries())verify(s,film[i],result.items[i])
  assert.equal(p.confirmed,'')
  return result
 }
 await premiere(0)
 const sent=await t.run(p.send(single))
 verify(t.starts[9],single,sent)
 const cleared=await t.run(p.clearDisplay())
 verify(t.starts[10],black,cleared)
 assert.equal(cleared.blocks,1)
 assert.equal(p.confirmed,black.shot.name)
 const gif=new api.GifReader(black.data.gif),rgba=new Uint8ClampedArray(4096).fill(255)
 assert.deepEqual([gif.width,gif.height,gif.numFrames()],[64,16,1])
 gif.decodeAndBlitFrameRGBA(0,rgba)
 assert.ok(rgba.every((v,i)=>v===(i%4===3?255:0)))
 const restored=await premiere(8)
 assert.equal(restored.items[0].state,3)
 const replay=await premiere(9)
 assert.equal(replay.bytes,0)
 assert.equal(t.connections,1)
 t.close()
})

test('A repeated slot-zero ACK after 90 ms cannot confirm a missing one-block slot',async()=>{
 const t=rig(1,{fault:'dup-slot'})
 await reject(t,t.panel.sendSequence([black,black]))
 assert.ok(t.starts.some(s=>s.slot===1&&!s.complete&&!s.acks))
})
test('Long programmes on a nine-slot Mac use the measured 50 ms gap',async()=>{
 const t=rig(1)
 const result=await t.run(t.panel.sendSequence([single,single]))
 assert.ok(result.items[0].blocks>=8)
 assert.equal(result.waitMs,50)
 t.close()
})
