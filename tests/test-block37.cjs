'use strict'
// Offline Web Bluetooth model. Inspect the unescaped data, independently of
// the planner's chosen step and the transfer summary returned by the UI.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js','instance.js'].includes(x)).map(read).join('\n;')
const init=Function('navigator','window','localStorage','performance','setTimeout','clearTimeout','exports','module',
 source+';return {createPanel26,manual26,uxPrepare,packUX}')
const api=init(),warp=api.manual26(20,.85,120),other=api.manual26(19,.85,120)
const mac='Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/133.0'

function rig({agent=mac,capacity=9,tail=[16,0],fault='',faultSlot=0}={}){
 const queue=[],starts=[],cache=new Map(),progress=[],listeners=new Set(),watchers=new Set()
 let now=0,connections=0,pickers=0,writing=false,pending=false,partial=[],widths=[],current
 function schedule(fn,ms){
  const task={fn,at:now+ms}
  queue.push(task)
  queue.sort((a,b)=>a.at-b.at)
  return task
 }
 function cancel(t){const i=queue.indexOf(t);if(i>=0)queue.splice(i,1)}
 async function run(promise){
  let done=false
  const finish=()=>{done=true}
  promise.then(finish,finish)
  while(!done){
   await new Promise(setImmediate)
   if(done)break
   const task=queue.shift()
   assert.ok(task,'stalled transfer')
   now=task.at
   task.fn()
  }
  return promise
 }
 function notify(body){
  const bytes=Uint8Array.from([1,...[0,body.length,...body].flatMap(b=>b>=1&&b<=3?[2,b^4]:[b]),3])
  assert.equal(listeners.size,1)
  for(const f of listeners)f({target:{value:new DataView(bytes.buffer)}})
 }
 function receive(bytes,fragments){
  const body=[]
  assert.equal(bytes[0],1)
  for(let i=1;i<bytes.length-1;i++)body.push(bytes[i]===2?bytes[++i]^4:bytes[i])
  const p=Buffer.from(body.slice(2))
  assert.equal(body[0]*256+body[1],p.length)
  pending=true
  const reply=(payload,commit=()=>{})=>schedule(()=>{pending=false;commit();notify(payload)},27)
  if(p[0]===13)return reply([13,...Array(10).fill(1)])
  if(p[0]===31){
   if(tail===null){pending=false;return}
   return reply([31,1,7,0,1,0,4,0,capacity,1,...Array(9).fill(0),...tail])
  }
  if(p[0]===2){
   const slot=p[9],header=Buffer.from(bytes),hit=cache.get(slot)?.equals(header)??false
   current={slot,count:p[10],header,sizes:[],widths:[],acks:0,data:[],bytes:0,hit}
   starts.push(current)
   return reply([2,hit?1:cache.has(slot)?3:0])
  }
  const s=current,index=p.readUInt16BE(6),size=p.readUInt16BE(8)
  assert.equal(p[0],3)
  assert.ok(s&&!s.hit)
  assert.equal(index,s.acks)
  assert.equal(size,p.length-11)
  assert.equal(p.subarray(1).reduce((a,b)=>a^b,0),0)
  s.sizes.push(size)
  s.widths.push(...fragments)
  s.bytes+=bytes.length
  s.data.push(...p.subarray(10,-1))
  const last=s.data.length===p.readUInt32BE(2)
  const ack=[3,0,index>>8,index&255,0]
  if(connections===1&&s.slot===faultSlot){
   // Interrupt a pending write. An explicit rejection must win the race
   // with the disconnect, even if the browser never resolves that write.
   if(index===1&&fault==='nack')return reply([...ack.slice(0,4),4])
   if(index===1&&fault==='nack-drop'){notify([...ack.slice(0,4),4]);gatt.disconnect();return}
   if(index===1&&fault==='drop'){gatt.disconnect();return}
   if(last&&fault==='lost-final'){cache.set(s.slot,s.header);gatt.disconnect();return}
  }
  if(index===1)schedule(()=>notify([3,0,0,0,0]),3) // Late duplicate of block zero.
  reply(ack,()=>{s.acks++;if(last)cache.set(s.slot,s.header)})
 }
 const characteristic={properties:{writeWithoutResponse:true,notify:true},
  addEventListener(k,f){listeners.add(f)},removeEventListener(k,f){listeners.delete(f)},
  async startNotifications(){return this},
  writeValueWithoutResponse(chunk){
   const overlap=writing||pending||!gatt.connected
   writing=true
   return new Promise(resolve=>schedule(()=>{
    assert.ok(!overlap,'parallel GATT write or next packet sent before its predecessor was acknowledged')
    partial.push(...chunk);widths.push(chunk.length)
    if(chunk.at(-1)===3){
     const bytes=partial,fragments=widths
     partial=[];widths=[]
     receive(bytes,fragments)
    }
    writing=false
    if(gatt.connected)resolve()
   },7.5))
  }}
 const gatt={connected:false,async connect(){connections++;this.connected=true;return this},
  async getPrimaryService(){return {getCharacteristic:async()=>characteristic}},
  disconnect(){this.connected=pending=false;partial=[];widths=[];current=null;for(const f of watchers)f()}}
 const device={id:'mock',name:'CoolLEDUX',gatt,
  addEventListener(k,f){watchers.add(f)},removeEventListener(k,f){watchers.delete(f)}}
 const nav={userAgent:agent,bluetooth:{requestDevice:async()=>{pickers++;return device}}}
 const panel=init(nav,{isSecureContext:true,addEventListener(){}},
  {getItem:()=>null,setItem(){}},{now:()=>now},schedule,cancel).createPanel26(e=>progress.push(e.progress))
 function close(){
  assert.equal(pickers,1)
  assert.equal(panel.busy,false)
  panel.disconnect()
  assert.equal(listeners.size+watchers.size,0)
 }
 return {run,panel,starts,progress,close,lose:()=>gatt.disconnect(),get connections(){return connections},
  idleWithCapacity(slots){now+=50000;capacity=slots}}
}

function verify(s,clip,result,limit){
 assert.deepEqual(s.header,Buffer.from(api.uxPrepare(clip.data.bytes,true,s.slot,s.count).start))
 assert.equal(s.hit,result.cached)
 assert.equal(s.acks,s.sizes.length)
 assert.deepEqual([result.blocks,result.writes,result.bytes],[s.acks,s.widths.length,s.bytes])
 assert.deepEqual(Buffer.from(s.data),s.hit?Buffer.alloc(0):Buffer.from(api.packUX(clip.data.bytes)))
 if(s.hit)return
 const max=Math.max(...s.sizes)
 assert.ok(max<=limit&&max>(limit===4096?3900:850),'unexpected largest data block '+max+' for limit '+limit)
 assert.ok(s.widths.every(n=>n>0&&n<=244))
 if(limit===4096)assert.equal(Math.max(...s.widths),244)
}

test('A 21-byte nine-slot Mac response ending in 10 00 enables 4096-byte blocks and cached replay',async()=>{
 const t=rig(),p=t.panel
 const first=await t.run(p.send(warp))
 verify(t.starts[0],warp,first,4096)
 assert.equal(first.attempts,1)
 const again=await t.run(p.send(warp))
 assert.ok(again.cached)
 verify(t.starts[1],warp,again)
 assert.equal(t.connections,1)
 t.close()
})
test('A status refresh after idle reduces the slot limit before the first programme starts',async()=>{
 const t=rig()
 await t.run(t.panel.connect())
 assert.equal(t.panel.capacity,9)
 t.idleWithCapacity(1)
 await assert.rejects(t.run(t.panel.sendSequence([warp,other])),/zu wenige Programmplätze/)
 assert.equal(t.starts.length,0)
 t.close()
})
test('Absent, short, long, unknown and mobile profiles retain the 1024-byte limit',async()=>{
 for(const options of [{tail:null},{tail:[0,0]},{tail:[4,0]},{tail:[0,16]},{tail:[255,255]},
  {tail:[16]},{tail:[16,0,0]},{capacity:8},{agent:'Android Chrome/133.0'},{agent:'iPhone Mobile Mac OS X'}]){
  const t=rig(options)
  const result=await t.run(t.panel.send(warp))
  verify(t.starts[0],warp,result,1024)
  assert.equal(result.attempts,1)
  t.close()
 }
})
test('Interrupted large block restarts the list once, reuses slot zero and stays at 1024 for this selection',async()=>{
 const t=rig({fault:'drop',faultSlot:1}),p=t.panel
 const result=await t.run(p.sendSequence([warp,other]))
 assert.equal(result.attempts,2)
 assert.deepEqual(t.starts.map(s=>s.slot),[0,1,0,1])
 assert.ok(t.starts[1].sizes[0]>3900)
 assert.equal(t.starts[1].acks,1)
 assert.deepEqual(result.items.map(r=>r.cached),[true,false])
 verify(t.starts[2],warp,result.items[0])
 verify(t.starts[3],other,result.items[1],1024)
 const next=await t.run(p.send(other))
 verify(t.starts[4],other,next,1024)
 assert.equal(t.connections,2)
 t.close()
})
for(const fault of ['nack','nack-drop'])test('A 4096-byte '+fault+' stops the transfer and the next manual send uses at most 1024',async()=>{
 const t=rig({fault}),p=t.panel
 await assert.rejects(t.run(p.send(warp)),/03 00 00 01 04/)
 assert.equal(t.connections,1)
 assert.equal(t.starts.length,1)
 assert.ok(t.starts[0].sizes[0]>3900)
 assert.equal(t.starts[0].acks,1)
 assert.equal(p.confirmed,'')
 assert.ok(!t.progress.includes(1))
 const next=await t.run(p.send(warp))
 verify(t.starts[1],warp,next,1024)
 assert.equal(next.attempts,1)
 t.close()
})
test('Loss of the final ACK can lead to a cache hit on retry, never a full data confirmation',async()=>{
 const t=rig({fault:'lost-final'}),p=t.panel
 const result=await t.run(p.send(warp))
 assert.equal(result.attempts,2)
 assert.ok(t.starts[0].sizes[0]>3900)
 assert.equal(t.starts[0].acks,t.starts[0].sizes.length-1)
 assert.ok(result.cached)
 assert.equal(p.confirmed,'')
 verify(t.starts[1],warp,result)
 t.close()
})

test('Fast Mac recall still asks for all nine parts, including a fresh middle part',async()=>{
 const t=rig(),panel=t.panel,clips=Array(9).fill(warp)
 const first=await t.run(panel.sendSequence(clips))
 assert.equal(first.items.length,9)
 assert.ok(first.waitMs>=400)
 const again=await t.run(panel.sendSequence(clips))
 assert.equal(again.waitMs,2000)
 assert.equal(again.bytes,0)
 const fast=await t.run(panel.sendSequence(clips))
 assert.equal(fast.waitMs,50,'settle across calls, no idle gap inside a confirmed list')
 assert.equal(fast.items.length,9)
 assert.equal(fast.cached,true)
 assert.match(panel.report,/Keine neuen Bilddaten/)
 assert.doesNotMatch(panel.report,/kB\/s/)
 const mix=clips.slice();mix[5]=other
 const swap=await t.run(panel.sendSequence(mix))
 assert.equal(swap.waitMs,100)
 assert.deepEqual(swap.items.map(c=>Number(c.cached)),[1,1,1,1,1,0,1,1,1])
 assert.equal(t.starts.length,36)
 assert.match(panel.report,/kB\/s/)
 assert.equal(panel.setupMs,220+2*34.5)
 t.lose()
 await t.run(panel.connect())
 assert.equal(panel.setupMs,30+2*34.5)
 assert.equal(t.connections,2)
 t.close()
 assert.equal(panel.setupMs,null)
})

test('Unqualified 1024 and mobile links keep both original delays',async()=>{
 for(const profile of [{tail:[4,0]},{agent:'Android Chrome'},{agent:'iPhone Mobile Mac OS X'}]){
  const t=rig(profile),panel=t.panel,clips=[warp,other]
  await t.run(panel.sendSequence(clips))
  const again=await t.run(panel.sendSequence(clips))
  assert.equal(again.waitMs,2050)
  t.lose()
  await t.run(panel.connect())
  assert.equal(panel.setupMs,220+2*34.5)
  t.close()
 }
})
