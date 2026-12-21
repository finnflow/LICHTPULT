'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const source=['ux.js','native.js','direct38.js','panel.js'].map(name=>fs.readFileSync(path.join(dist,name),'utf8')).join('\n;')
const init=Function('navigator','window','performance','setTimeout','clearTimeout','Date','module',
 source+';return createPanel26()')
const profile=level=>[31,1,level,0,1,0,4,0,9,1,...Array(9).fill(0),16,0]
const powerProfile=state=>profile(204).with(1,state)
const clip={shot:{name:'Gold'},data:{bytes:[0,1,2,3,7,9,12]}}
const project='TESTPANEL_01_16x00064_SAMPLE1'
const identity=(tag=project,code=30)=>[253,1,code>>8,code&255,tag.length,...Buffer.from(tag)]
// A stalled virtual clock or broken fixture must not satisfy a failure test.
const rejects=promise=>assert.rejects(promise,error=>error instanceof Error&&!(error instanceof assert.AssertionError))

function frame(bytes){
 const payload=[bytes.length>>8,bytes.length&255,...bytes]
 return Buffer.from([1,...payload.flatMap(v=>v>=1&&v<=3?[2,v^4]:[v]),3])
}

// Virtual clock. A completed write, a 04/05 notification and a subsequent
// 1F status are independent events. None requires a real Bluetooth adapter.
function rig({initial=profile(255),ack=null,readback=profile,fail='',clockAck=[9,0],cached=false,versionAck=null}={}){
 let now=0,chosen=0,setting=null,writing=false,staleTail=null
 const queue=[],listeners=new Set(),watchers=new Set(),writes=[]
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
   await new Promise(setImmediate)
   if(done)break
   assert.ok(turn<100&&queue.length,'BLE operation stalled')
   const task=queue.shift()
   now=task.at
   task.fn()
  }
  return promise
 }
 function fragment(part){
  for(const f of listeners)f({target:{value:new DataView(part.buffer,part.byteOffset,part.length)}})
 }
 function notify(payload){
  if(!payload)return
  const bytes=frame(payload),cut=bytes.indexOf(2)+1||1
  fragment(bytes.subarray(0,cut))
  fragment(bytes.subarray(cut))
 }
 function receive(bytes){
  const raw=[]
  for(let i=1;i<bytes.length-1;i++)raw.push(bytes[i]===2?bytes[++i]^4:bytes[i])
  const p=raw.slice(2)
  assert.deepEqual(bytes,frame(p))
  writes.push({p,at:now})
  const reply=payload=>payload&&schedule(()=>notify(payload),4)
  if(p[0]===13)return reply([13,0])
  if(p[0]===253){
   assert.deepEqual(p,[253])
   if(fail==='versionDisconnect')return gatt.disconnect()
   return reply(versionAck==='echo'?p:versionAck)
  }
  if(p[0]===9)return reply(clockAck==='echo'?p:clockAck)
  if(p[0]===2)return reply([2,fail==='start'?4:cached?1:0])
  if(p[0]===3)return reply([3,0,p[6],p[7],0])
  if(p[0]===31){
   if(setting===null)return reply(initial)
   if(staleTail)fragment(staleTail)
   return reply(readback(setting))
  }
  assert.ok([4,5].includes(p[0]))
  setting=p[1]
  if(fail==='disconnect')return gatt.disconnect()
  if(fail==='early')notify(p[0]===5?powerProfile(setting):profile(setting))
  if(fail==='split'){
   const bytes=frame(powerProfile(setting))
   fragment(bytes.subarray(0,8))
   staleTail=bytes.subarray(8)
  }
  if(ack==='echo')return reply(p)
  if(ack==='late')return schedule(()=>notify([5,0]),124)
  if(ack)return reply(ack)
 }
 const characteristic={
  properties:{writeWithoutResponse:true,notify:true},
  addEventListener(k,f){listeners.add(f)},removeEventListener(k,f){listeners.delete(f)},
  async startNotifications(){return this},
  writeValueWithoutResponse(chunk){
   const overlap=writing
   writing=true
   return new Promise((resolve,reject)=>schedule(()=>{
    assert.ok(!overlap&&gatt.connected,'GATT writes must be serialized on an active connection')
    writing=false
    receive(Buffer.from(chunk))
    if(fail==='write'&&[4,5].includes(writes.at(-1).p[0]))return reject(Error('GATT write failed'))
    if(fail==='versionWrite'&&writes.at(-1).p[0]===253)return reject(Error('GATT write failed'))
    if(gatt.connected)resolve()
   },3))
  }
 }
 const gatt={connected:false,
  async connect(){this.connected=true;return this},
  async getPrimaryService(){return {getCharacteristic:async()=>characteristic}},
  disconnect(){this.connected=false;for(const f of watchers)f()}
 }
 const device={name:'CoolLEDUX',gatt,
  addEventListener(k,f){watchers.add(f)},removeEventListener(k,f){watchers.delete(f)}}
 const nav={userAgent:'Macintosh',bluetooth:{requestDevice:async()=>{chosen++;return device}}}
 // Start on a local Sunday. A two-second upload cooldown crosses midnight.
 class WallClock extends Date{
  static now(){return new Date(2026,11,20,23,59,58).getTime()+now}
  constructor(...args){super(...(args.length?args:[WallClock.now()]))}
 }
 const panel=init(nav,{isSecureContext:true,addEventListener(){}},{now:()=>now},schedule,cancel,WallClock)
 return {panel,run,writes,schedule,drop:()=>gatt.disconnect(),get chosen(){return chosen},commands:()=>writes.map(w=>w.p),
  get timers(){return queue.length}}
}

for(const ack of [null,'echo',[5,0],'late'])test('Power is confirmed only by a fresh 1F, 05 reply '+ack,async()=>{
 const t=rig({ack,readback:powerProfile}),p=t.panel
 await t.run(p.send(clip))
 const report=p.report
 assert.equal(p.powerState,1)
 for(const enabled of [false,true]){
  const n=t.writes.length
  const change=p.setDisplayPower(enabled)
  await rejects(p.setDisplayPower(!enabled))
  await rejects(p.setBrightness(100))
  await rejects(p.send(clip))
  assert.equal(await t.run(change),enabled)
  assert.deepEqual(t.commands().slice(n),[[5,Number(enabled)],[31]])
  const gap=t.writes[n+1].at-t.writes[n].at
  assert.ok(gap>=120&&gap<500,'allow settling without waiting for a 05 ACK')
  assert.equal(p.powerState,Number(enabled))
  assert.equal(p.brightness,204)
  assert.equal(p.capacity,9)
  assert.equal(p.confirmed,'Gold')
  assert.equal(p.report,report)
  assert.equal(p.busy,false)
  assert.equal(t.timers,0)
 }
})

test('A connection or programme upload never turns the display on',async()=>{
 const t=rig({initial:powerProfile(0)}),p=t.panel
 assert.equal(p.powerState,null)
 await rejects(p.setDisplayPower(true))
 assert.equal(t.chosen,0)
 await t.run(p.connect())
 assert.equal(p.powerState,0)
 for(const value of [0,1,null,undefined,'true'])await rejects(p.setDisplayPower(value))
 const upload=p.send(clip)
 await rejects(p.setDisplayPower(true))
 await t.run(upload)
 t.drop()
 assert.equal(p.powerState,null)
 await t.run(p.connect())
 assert.equal(p.powerState,0)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,2,3,13,31])
 assert.equal(t.timers,0)
})

test('Unknown switch state or unsupported profile disables power control',async()=>{
 for(const initial of [null,powerProfile(2),powerProfile(0).with(8,8),powerProfile(1).slice(0,-1)]){
  const t=rig({initial}),p=t.panel
  await t.run(p.connect())
  assert.equal(p.powerState,null)
  await rejects(p.setDisplayPower(false))
  assert.deepEqual(t.commands().map(p=>p[0]),[13,31])
  assert.equal(t.timers,0)
 }
})

for(const [fail,status] of [
 ['early',null],['split',null],['missing',null],['mismatch',powerProfile(1)],
 ['invalid',powerProfile(2)],['short',powerProfile(0).slice(0,-1)],['profile',powerProfile(0).with(19,8)]
])test('Unconfirmed switch state closes the link without retry — '+fail,async()=>{
 const t=rig({ack:[5,0],fail,readback:()=>status}),p=t.panel
 await t.run(p.connect())
 await assert.rejects(t.run(p.setDisplayPower(false)),/Schaltzustand nicht bestätigt/)
 assert.deepEqual(t.commands().slice(2),[[5,0],[31]])
 assert.equal(p.connected,false)
 assert.equal(p.powerState,null)
 assert.equal(p.busy,false)
 assert.equal(t.timers,0)
})

for(const fail of ['write','disconnect'])test('Failed power write stops before the query — '+fail,async()=>{
 const t=rig({fail,readback:powerProfile}),p=t.panel
 await t.run(p.connect())
 await assert.rejects(t.run(p.setDisplayPower(false)),/Schaltzustand nicht bestätigt/)
 assert.deepEqual(t.commands().slice(2),[[5,0]])
 assert.equal(p.powerState,null)
 assert.equal(p.busy,false)
 assert.equal(t.timers,0)
})

for(const duringQuery of [false,true])test('Disconnect cancels power confirmation, pending 1F='+duringQuery,async()=>{
 const t=rig({readback:()=>null}),p=t.panel
 await t.run(p.connect())
 const change=p.setDisplayPower(false)
 t.schedule(()=>p.disconnect(),duringQuery?150:60)
 await assert.rejects(t.run(change),/Schaltzustand nicht bestätigt/)
 assert.deepEqual(t.commands().slice(2),duringQuery?[[5,0],[31]]:[[5,0]])
 assert.equal(p.powerState,null)
 assert.equal(p.busy,false)
 assert.equal(t.timers,0)
})

test('Read the project tag only on request, store it on the current link and leave the programme alone',async()=>{
 const t=rig({versionAck:identity()}),p=t.panel
 assert.equal(project.length,29)
 assert.equal(p.version,null)
 assert.equal(p.canReadVersion,false)
 await rejects(t.run(p.readVersion()))
 assert.equal(t.chosen,0)
 await t.run(p.send(clip))
 const report=p.report
 assert.equal(p.version,null)
 assert.equal(p.canReadVersion,true)
 const value=await t.run(p.readVersion())
 assert.deepEqual(value,{tag:project,code:30})
 assert.strictEqual(p.version,value)
 assert.ok(Object.isFrozen(value))
 assert.equal(p.report,report)
 assert.equal(p.confirmed,'Gold')
 assert.equal(p.brightness,255)
 assert.equal(p.canReadVersion,true)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,2,3,253])
 t.drop()
 assert.equal(p.version,null)
 assert.equal(p.canReadVersion,false)
 await rejects(t.run(p.readVersion()))
 await t.run(p.connect())
 assert.equal(p.version,null)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,2,3,253,13,31])
 await t.run(p.readVersion())
 p.disconnect()
 assert.equal(p.version,null)
 assert.equal(p.canReadVersion,false)
 assert.equal(t.chosen,1)
})

test('Version reads require the exact direct profile and never choose a sign',async()=>{
 const valid=profile(255)
 for(const initial of [null,valid.slice(0,-1),[...valid,0],valid.with(8,8),valid.with(8,10),
   valid.with(19,8),valid.with(20,1)]){
  const t=rig({initial,versionAck:identity()}),p=t.panel
  await t.run(p.connect())
  assert.equal(p.canReadVersion,false)
  await rejects(t.run(p.readVersion()))
  assert.equal(p.version,null)
  assert.deepEqual(t.commands().map(p=>p[0]),[13,31])
  assert.equal(t.chosen,1)
  assert.equal(p.busy,false)
 }
})

test('Version and other BLE operations cannot overlap in either direction',async()=>{
 const t=rig({versionAck:identity('LAB-A.1',513)}),p=t.panel
 await t.run(p.connect())
 const upload=p.send(clip)
 await rejects(p.readVersion())
 await t.run(upload)
 const read=p.readVersion()
 assert.equal(p.busy,true)
 assert.equal(p.canReadVersion,false)
 await rejects(p.readVersion())
 await rejects(p.setBrightness(100))
 await rejects(p.send(clip))
 await rejects(p.sendClock(true))
 await rejects(p.connect())
 assert.deepEqual(await t.run(read),{tag:'LAB-A.1',code:513})
 assert.equal(p.busy,false)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,2,3,253])
})

test('Reject incomplete, oversized, unsafe or unrelated version replies without retry or raw diagnostics',async()=>{
 const ok=identity()
 for(const versionAck of [null,'echo',[31,1],[253,1],ok.with(1,0),ok.with(4,28),ok.slice(0,-1),
   [...ok,0],identity(''),identity('A'.repeat(65)),identity('<img>'),ok.with(6,0),
   ok.with(6,10),ok.with(6,127),ok.with(6,255)]){
  const t=rig({versionAck}),p=t.panel
  await t.run(p.connect())
  await assert.rejects(t.run(p.readVersion()),/^Error: Gerätekennung nicht bestätigt\./)
  assert.equal(p.version,null)
  assert.equal(p.connected,true,'an unsupported optional query should leave the link usable')
  assert.equal(p.busy,false)
  assert.equal(p.report,'')
  assert.deepEqual(t.commands().map(p=>p[0]),[13,31,253])
 }
})

test('Disconnect while waiting for the tag discards any delayed reply',async()=>{
 const t=rig({versionAck:identity()}),p=t.panel
 await t.run(p.connect())
 const read=p.readVersion()
 t.schedule(()=>p.disconnect(),4)
 await rejects(t.run(read))
 assert.equal(p.version,null)
 assert.equal(p.busy,false)
 assert.equal(p.canReadVersion,false)
 await t.run(p.connect())
 assert.equal(p.version,null)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,253,13,31])
})

for(const fail of ['versionWrite','versionDisconnect'])test('Reject an interrupted version query — '+fail,async()=>{
 const t=rig({fail,versionAck:identity()}),p=t.panel
 await t.run(p.connect())
 await assert.rejects(t.run(p.readVersion()),/Gerätekennung nicht bestätigt/)
 assert.equal(p.version,null)
 assert.equal(p.busy,false)
 assert.equal(t.chosen,1)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,253])
})

test('A disconnected dimmer never opens the chooser, even after a previous connection',async()=>{
 const t=rig(),p=t.panel
 assert.equal(p.brightness,null)
 await rejects(t.run(p.setBrightness(100)))
 assert.equal(t.chosen,0)
 await t.run(p.connect())
 assert.equal(p.brightness,255)
 p.disconnect()
 assert.equal(p.brightness,null)
 await rejects(t.run(p.setBrightness(100)))
 assert.equal(t.chosen,1)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31])
})

test('Only the complete nine-programme 1F profile enables native brightness',async()=>{
 for(const initial of [null,profile(4),profile(0),profile(255).slice(0,-1),[...profile(255),0],
   profile(255).with(8,8),profile(255).with(8,10),profile(255).with(19,8),profile(255).with(20,1)]){
  const t=rig({initial}),p=t.panel
  await t.run(p.connect())
  assert.equal(p.brightness,null)
  await rejects(t.run(p.setBrightness(100)))
  assert.deepEqual(t.commands().map(p=>p[0]),[13,31])
  assert.equal(p.busy,false)
  p.disconnect()
 }
})

test('Invalid raw levels cannot be truncated, wrapped or coerced into a GATT write',async()=>{
 const t=rig({initial:profile(5)}),p=t.panel
 await t.run(p.connect())
 for(const v of [-1,0,4,5.1,256,NaN,Infinity,'80',null,undefined]){
  await rejects(t.run(p.setBrightness(v)))
  assert.equal(p.brightness,5)
 }
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31])
 assert.equal(p.busy,false)
})

for(const ack of [null,'echo',[4,0]])test('Read back both raw limits without resending the image, 04 reply '+ack,async()=>{
 const t=rig({ack}),p=t.panel,original=structuredClone(clip)
 await t.run(p.send(clip))
 const report=p.report
 assert.ok(report)
 assert.equal(p.confirmed,'Gold')
 for(const level of [5,204,255]){
  const n=t.writes.length
  assert.equal(await t.run(p.setBrightness(level)),level)
  assert.deepEqual(t.commands().slice(n),[[4,level],[31]])
  assert.ok(t.writes[n+1].at-t.writes[n].at>3,'let the panel apply the change before the query')
  assert.equal(p.brightness,level)
  assert.equal(p.report,report)
  assert.equal(p.confirmed,'Gold')
  assert.equal(p.busy,false)
  assert.deepEqual(clip,original)
 }
 assert.equal(t.chosen,1)
})

for(const [name,readback] of [
 ['missing',()=>null],['different level',()=>profile(255)],['short',v=>profile(v).slice(0,10)],
 ['other firmware',v=>profile(v).with(19,8)],['other capacity',v=>profile(v).with(8,8)]
])test('A 04 reply cannot replace a valid 1F readback — '+name,async()=>{
 const t=rig({ack:[4,0],readback}),p=t.panel
 await t.run(p.send(clip))
 const report=p.report
 await rejects(t.run(p.setBrightness(204)))
 assert.deepEqual(t.commands().slice(-2),[[4,204],[31]])
 assert.notEqual(p.brightness,204)
 if(name!=='different level')assert.equal(p.connected,false)
 assert.equal(p.busy,false)
 assert.equal(p.report,report)
})

test('A matching 1F notification before the status request cannot replace its response',async()=>{
 const t=rig({ack:[4,0],fail:'early',readback:()=>null}),p=t.panel
 await t.run(p.connect())
 await rejects(t.run(p.setBrightness(204)))
 assert.deepEqual(t.commands().slice(-2),[[4,204],[31]])
 assert.notEqual(p.brightness,204)
 assert.equal(p.busy,false)
})

for(const fail of ['write','disconnect'])test('Reject a failed brightness command — '+fail,async()=>{
 const t=rig({fail}),p=t.panel
 await t.run(p.connect())
 await rejects(t.run(p.setBrightness(204)))
 assert.notEqual(p.brightness,204)
 if(fail==='disconnect')assert.equal(p.brightness,null)
 assert.equal(t.chosen,1)
 assert.equal(p.busy,false)
})

test('Native brightness and programme uploads share the operation lock',async()=>{
 const t=rig(),p=t.panel
 await t.run(p.connect())
 const upload=p.send(clip)
 await rejects(p.setBrightness(204))
 await t.run(upload)
 assert.equal(p.brightness,255)
 const change=p.setBrightness(204)
 assert.equal(p.busy,true)
 await rejects(p.setBrightness(128))
 await rejects(p.send(clip))
 assert.equal(await t.run(change),204)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,2,3,4,31])
 assert.equal(p.busy,false)
})

test('Ordinary images and the default clock leave the device time untouched',async()=>{
 const t=rig(),p=t.panel
 await t.run(p.send(clip))
 const result=await t.run(p.sendClock())
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,2,3,2,3])
 const [header,data]=t.commands().slice(-2)
 assert.deepEqual(header.slice(5),[0,0,0,242,0,1,1])
 assert.ok(frame(data).length<=244,'the native clock must fit one Mac data write')
 assert.equal(result.writes,1)
 assert.equal(p.busy,false)
})

for(const cached of [false,true])test('Explicit clock sync precedes programme start, cached='+cached,async()=>{
 const t=rig({cached}),p=t.panel
 await t.run(p.connect())
 const result=await t.run(p.sendClock(true))
 assert.deepEqual(t.commands().map(p=>p[0]),cached?[13,31,9,2]:[13,31,9,2,3])
 assert.deepEqual(t.commands()[2],[9,26,12,20,7,23,59,58])
 assert.equal(result.cached,cached)
 assert.equal(result.writes,cached?0:1)
 assert.equal(p.busy,false)
})

for(const clockAck of [null,'echo',[9],[9,1],[9,0,1],[4,0]])
 test('Reject an unconfirmed time adjustment before starting the clock programme — '+clockAck,async()=>{
  const t=rig({clockAck}),p=t.panel
  await t.run(p.connect())
  await rejects(t.run(p.sendClock(true)))
  assert.deepEqual(t.commands().map(p=>p[0]),[13,31,9],'no retry or programme after failed sync')
  assert.equal(p.busy,false)
 })

test('An unsupported profile prevents both clock upload and time adjustment',async()=>{
 const valid=profile(255)
 for(const initial of [null,valid.slice(0,-1),[...valid,0],valid.with(8,8),valid.with(8,10),
   valid.with(19,8),valid.with(20,1)])for(const sync of [false,true]){
  const t=rig({initial}),p=t.panel
  await t.run(p.connect())
  await rejects(t.run(p.sendClock(sync)))
  assert.deepEqual(t.commands().map(p=>p[0]),[13,31])
  assert.equal(p.busy,false)
 }
})

test('Time adjustment and clock upload hold the same lock as images and brightness',async()=>{
 const t=rig(),p=t.panel
 await t.run(p.connect())
 const upload=p.send(clip)
 await rejects(p.sendClock(true))
 await t.run(upload)
 const clock=p.sendClock(true)
 assert.equal(p.busy,true)
 await rejects(p.sendClock())
 await rejects(p.send(clip))
 await rejects(p.setBrightness(100))
 await t.run(clock)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,2,3,9,2,3])
 assert.deepEqual(t.commands()[4],[9,26,12,21,1,0,0,0],'sample local time after the upload cooldown')
 assert.equal(p.busy,false)
})

test('Report a successful clock adjustment even if the display later refuses the programme',async()=>{
 const t=rig({fail:'start'}),p=t.panel
 await assert.rejects(t.run(p.sendClock(true)),/Gerätezeit bestätigt/)
 assert.match(p.report,/Gerätezeit bestätigt/)
 assert.deepEqual(t.commands().map(p=>p[0]),[13,31,9,2])
})
