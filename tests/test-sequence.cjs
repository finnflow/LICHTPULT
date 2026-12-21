'use strict'
// Node-only Web Bluetooth fixture. No hardware, browser or network.
// node --test tests/test-sequence.cjs  (optional LICHTPULT_DIST=/path/to/dist)
const fs=require('node:fs'),path=require('node:path')
const test=require('node:test'),assert=require('node:assert/strict')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js','instance.js'].includes(x)).map(read).join('\n;')
const init=Function('navigator','window','localStorage','performance','setTimeout','clearTimeout','exports','module',
 source+';return {createPanel26,manual26,picture26,uxPrepare,packUX}')
const {manual26,picture26,uxPrepare,packUX}=init()
// Real, distinct GIFs via the normal picture importer, small enough for nine slots.
const original=manual26(0,.85,120)
const clips=Array.from({length:10},(_,i)=>picture26({
 name:'Logo '+i,f:original.f.slice(i*6,i*6+5),d:Array(5).fill(100+i*10)
},1))
const streams=new Map(clips.map(c=>[c,Buffer.from(packUX(c.data.bytes))]))
const frame=raw=>Uint8Array.from([1,...[0,raw.length,...raw].flatMap(b=>b>=1&&b<=3?[2,b^4]:[b]),3])
function rig({capacity=9,slotAck=false,fault='',mobile=false}={}){
 let time=0,pickers=0,partial=[],fragments=0,listener,disconnect,current=null,interrupted=false
 let cache=[],sessions=[],failure=null
 function deliver(payload){listener({target:{value:new DataView(frame(payload).buffer)}})}
 function receive(packet,chunks){
  const raw=[]
  for(let i=1;i<packet.length-1;i++)raw.push(packet[i]===2?packet[++i]^4:packet[i])
  const p=Buffer.from(raw).subarray(2)
  time+=27
  if(p[0]===13)return deliver([13,...Array(10).fill(1)])
  if(p[0]===31)return deliver([31,1,7,0,1,0,4,0,capacity,1,...Array(11).fill(0)])
  if(p[0]===2){
   if(current)assert(current.complete,'next item started before previous item finished')
   const slot=p[9],count=p[10]
   assert.equal(p.length,12)
   assert.equal(p[11],1,'show count')
   current={slot,count,start:packet,blocks:0,writes:0,body:[],complete:!!cache[slot]}
   sessions.push(current)
   return deliver([2,current.complete?1:0])
  }
  assert.equal(p[0],3)
  assert(current&&!current.complete,'data without an open program')
  assert.equal(p[1],0,'data header must remain 03 00 in every slot')
  assert.equal(p.readUInt16BE(6),current.blocks,'packet index must restart at zero')
  assert.equal(p.readUInt16BE(8),p.length-11)
  assert.equal(p.subarray(1).reduce((a,b)=>a^b,0),0)
  const slot=current.slot
  if(slot===1&&fault==='drop'&&!interrupted){
   interrupted=true
   gatt.disconnect()
   throw Error('Disconnected during second program')
  }
  current.blocks++;current.writes+=chunks
  current.body.push(...p.subarray(10,-1))
  assert(current.body.length<=p.readUInt32BE(2))
  current.complete=current.body.length===p.readUInt32BE(2)
  const ack=[3,slotAck?slot:0,p[6],p[7],0]
  if(slot===1&&current.complete){
   if(fault==='slot')ack[1]=2
   if(fault==='index')ack[3]++
   if(fault==='nack')ack[4]=1
  }
  deliver(ack)
 }
 const c={properties:{writeWithoutResponse:true,notify:true},startNotifications:async()=>c,
  addEventListener(k,f){listener=f},removeEventListener(){listener=null},
  async writeValueWithoutResponse(chunk){
   time+=7.5
   fragments++;partial.push(...chunk)
   if(chunk.at(-1)!==3)return
   const packet=Uint8Array.from(partial),chunks=fragments
   partial=[];fragments=0
   try{receive(packet,chunks)}catch(e){
    // Surface fixture assertions even when the real transport translates errors.
    if(e instanceof assert.AssertionError)failure=e
    throw e
   }
  }}
 const gatt={connected:false,async connect(){this.connected=true;return this},
  async getPrimaryService(){return {getCharacteristic:async()=>c}},
  disconnect(){this.connected=false;current=null;partial=[];fragments=0;disconnect?.()}}
 const device={id:'fixture',name:'CoolLEDUX',gatt,
  addEventListener(k,f){disconnect=f},removeEventListener(){disconnect=null}}
 const api=init({userAgent:mobile?'Android Mobile':'Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/133.0',
    bluetooth:{requestDevice:async()=>{pickers++;return device}}},
   {isSecureContext:true,addEventListener(){}},{getItem:()=>null,setItem(){}},{now:()=>time},
   (fn,ms)=>setImmediate(()=>{time+=ms;fn()}),clearImmediate)
 const panel=api.createPanel26()
 async function send(list,hits=list.map(()=>false)){
  sessions=[];cache=hits
  const started=time
  let result
  try{result=await panel.sendSequence(list)}
  finally{if(failure)throw failure}
  assert.equal(result.totalMs,time-started)
  assert.equal(result.cached,hits.every(Boolean))
  assert.equal(result.items.length,list.length)
  const sent=interrupted?sessions.slice(2):sessions
  assert.deepEqual(sent.map(s=>s.slot),list.map((_,i)=>i))
  let writes=0,blocks=0
  for(const [i,s] of sent.entries()){
   assert.equal(s.count,list.length)
   assert.deepEqual(s.start,uxPrepare(list[i].data.bytes,true,i,list.length).start)
   assert(s.complete)
   assert.deepEqual(Buffer.from(s.body),hits[i]?Buffer.alloc(0):streams.get(list[i]))
   assert.equal(result.items[i].cached,hits[i])
   assert.equal(result.items[i].blocks,s.blocks)
   assert.equal(result.items[i].writes,s.writes)
   writes+=s.writes;blocks+=s.blocks
  }
  if(!interrupted){assert.equal(result.blocks,blocks);assert.equal(result.writes,writes)}
  assert.equal(pickers,1)
  assert(!panel.busy)
  return result
 }
 return {panel,send,get slots(){return sessions.map(s=>s.slot)},get interrupted(){return interrupted}}
}
for(const slotAck of [false,true])test('Three slots, mixed and complete cache, ACK '+(slotAck?'by slot':'zero'),async()=>{
 const {panel,send}=rig({slotAck})
 const first=[clips[2],clips[0],clips[1]],next=[clips[2],clips[3],clips[1]]
 await panel.connect()
 assert.equal(panel.capacity,9)
 await send(first)
 await send(next,[true,false,true])
 await send(next,[true,true,true])
 panel.disconnect()
})
test('Two and nine slots preserve explicit order',async()=>{
 const {panel,send}=rig({slotAck:true})
 await panel.connect()
 await send(clips.slice(0,2))
 await send(clips.slice(0,9).reverse())
 panel.disconnect()
})
test('A cached replay probes every slot without scheduling a new flash delay',async()=>{
 const {panel,send}=rig()
 const list=clips.slice(0,9),hits=list.map(()=>true)
 await panel.connect()
 const first=await send(list)
 assert.equal(first.waitMs,first.items.slice(0,-1).reduce((ms,item)=>ms+(item.blocks>=8?50:250),0))
 const cached=await send(list,hits)
 assert.equal(cached.waitMs,2000+8*50,'a new write still has its full settlement time')
 const replay=await send(list,hits)
 assert.equal(replay.waitMs,9*50)
 assert.equal(replay.totalMs,9*(50+7.5+27))
 assert.equal(replay.bytes,0)
 assert.equal(replay.dataMs,0)
 assert.match(panel.report,/9 von 9 bereits gespeichert/)
 assert.match(panel.report,/Wartezeit 0,45 s/)
 panel.disconnect()
})
test('Trailing cache hits count towards the last write’s settlement time',async()=>{
 const {panel,send}=rig()
 const list=clips.slice(0,3)
 await panel.connect()
 const mixed=await send(list,[false,true,true])
 assert.equal(mixed.waitMs,(mixed.items[0].blocks>=8?50:250)+50)
 assert.match(panel.report,/2 von 3 bereits gespeichert/)
 assert(panel.report.includes(mixed.bytes+' B'))
 const replay=await send(list,[true,true,true])
 const sinceWrite=mixed.waitMs+mixed.items[1].durationMs+mixed.items[2].durationMs
 assert.equal(replay.waitMs,2000-sinceWrite+2*50)
 panel.disconnect()
})
test('Unsupported lengths and insufficient capacity never start a program',async()=>{
 for(const [capacity,n] of [[9,1],[9,10],[2,3],[1,2]]){
  const t=rig({capacity})
  await t.panel.connect()
  assert.equal(t.panel.capacity,capacity)
  await assert.rejects(t.send(clips.slice(0,n)),e=>!(e instanceof assert.AssertionError))
  assert.deepEqual(t.slots,[])
  assert(!t.panel.busy)
  t.panel.disconnect()
 }
})
for(const fault of ['slot','index','nack'])test('Reject incorrect '+fault+' on final packet of middle program',async()=>{
 const t=rig({fault,slotAck:true})
 await t.panel.connect()
 await assert.rejects(t.send(clips.slice(0,3)),e=>!(e instanceof assert.AssertionError))
 assert.deepEqual(t.slots,[0,1])
 assert(!t.panel.busy)
 t.panel.disconnect()
})
test('Interrupted middle program can only succeed after a complete restart',async()=>{
 const t=rig({fault:'drop',slotAck:true})
 await t.panel.connect()
 try{
  await t.send(clips.slice(0,3))
  assert.deepEqual(t.slots,[0,1,0,1,2])
 }catch(e){
  if(e instanceof assert.AssertionError)throw e
  assert.deepEqual(t.slots,[0,1])
 }
 assert(t.interrupted)
 assert(!t.panel.busy)
 t.panel.disconnect()
})

test('Mobile keeps its conservative inter-slot delay',async()=>{
 const {panel,send}=rig({mobile:true})
 await panel.connect()
 assert.equal((await send(clips.slice(0,9))).waitMs,8*250)
 panel.disconnect()
})
