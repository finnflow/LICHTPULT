'use strict'
// Mac Chrome model with a monotonic, virtual clock. These are regression
// bounds, not hardware timings. Run from the repository with Node 22.
const {strict:assert}=require('node:assert')
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.resolve(__dirname,'../dist',file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js'].includes(x)).map(read).join('\n;')
const init=Function('navigator','window','localStorage','performance','setTimeout','clearTimeout','exports','module',source+';return {createPanel26,manual26}')
const frame=payload=>Uint8Array.from([1,...[0,payload.length,...payload].flatMap(b=>b>=1&&b<=3?[2,b^4]:[b]),3])
async function test(mode){
 const memory=new Map(mode==='legacy'?[['pult-small-local','1'],['pult-narrow-local','1']]:[])
 let now=0,partial=[],listen,disconnect,logins=0,acks=0,writes=0,starts=0,breaks=0,wide=0,fragments=0
 const c={properties:{writeWithoutResponse:true,notify:true},
  startNotifications:async()=>c,addEventListener(k,f){listen=f},removeEventListener(){listen=null},
  async writeValueWithoutResponse(chunk){
   now+=7.5
   if(chunk.length>180)wide++
   if(mode==='narrow'&&chunk.length>180)throw Error('MTU')
   if(mode==='blocked'&&chunk.at(-1)!==3)throw Error('Fragment rejected')
   if(mode==='transient'&&!breaks&&chunk.at(-1)!==3){breaks++;throw Error('Interrupted')}
   partial.push(...chunk)
   fragments++
   if(chunk.at(-1)!==3)return
   const raw=[]
   for(let i=1;i<partial.length-1;i++)raw.push(partial[i]===2?partial[++i]^4:partial[i])
   partial=[]
   const [cmd,...args]=raw.slice(2)
   if(cmd===3)writes+=fragments
   fragments=0
   let reply
   if(cmd===13){logins++;reply=[13,1,1,1,1,1,1,1,1,1,1]}
   else if(cmd===31){
    if(mode==='absent'||mode==='transient'||mode==='blocked')return
    reply=[31,1,7,0,1,0,4,0,9,1,...Array(11).fill(0)]
   }else if(cmd===2){starts++;reply=[2,mode==='cached'?1:0]}
   else{
    assert.equal(cmd,3)
    acks++
    reply=[3,0,args[5],args[6],0]
   }
   now+=27
   listen({target:{value:new DataView(frame(reply).buffer)}})
  }}
 const gatt={connected:false,async connect(){this.connected=true;return this},
  async getPrimaryService(){return {getCharacteristic:async()=>c}},
  disconnect(){partial=[];this.connected=false;disconnect?.()}}
 const device={id:'local',name:'CoolLEDUX',gatt,addEventListener(k,f){disconnect=f},removeEventListener(){disconnect=null}}
 const api=init({userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/133.0',bluetooth:{requestDevice:async()=>device}},
  {isSecureContext:true,addEventListener(){}},{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},{now:()=>now},
  (f,ms)=>setImmediate(()=>{now+=ms;f()}),clearImmediate)
 const panel=api.createPanel26(),clip=api.manual26(20,.85,120)
 await panel.connect()
 const started=now
 const result=await panel.send(clip)
 const elapsed=now-started
 console.log(mode,acks,'ACK',writes,'writes',elapsed,'simulated ms')
 assert.match(panel.report,/BLE 28/)
 assert(!panel.report.includes(clip.shot.name))
 assert.equal(panel.confirmed,mode==='cached'?'':clip.shot.name)
 if(mode==='cached'){assert(result.cached);assert.equal(acks,0);assert.equal(writes,0);return}
 if(mode==='blocked'){
  assert(!result.bundle&&result.attempts===3&&writes===acks,'bounded single packet recovery')
  assert(acks<460,'fill more of each single-packet write')
  return
 }
 if(mode==='transient'){
  assert(result.bundle&&acks<100&&elapsed<10000,'one failure should not force single packets')
  assert.match(panel.report,/Versuch 1 · Block 1 von 66/)
  assert.equal(starts,2)
  acks=0
  await panel.send(api.manual26(19,.85,120))
  assert(acks<90,'same session should recover after one transient fault')
  console.log('recovered on next upload',acks,'ACK')
  panel.disconnect();assert.equal(panel.confirmed,"")
  await panel.connect();acks=0
  await panel.send(api.manual26(19,.85,120))
  assert(acks<90,'new session must rediscover fast blocks')
  return
 }
 assert(acks<80&&elapsed<8000,'Warp took too long, check for single-packet fallback')
 assert.equal(result.blocks,acks)
 assert.equal(result.writes,writes)
 assert.equal(result.bundle,true)
 assert.equal(result.width,mode==='absent'||mode==='narrow'?180:244)
 assert.equal(result.dataMs,acks*27+writes*7.5)
 assert.equal(result.totalMs,elapsed)
 assert.equal(result.attempts,mode==='narrow'?2:1)
 assert.equal(result.attempts,logins)
 const second=await panel.send(api.manual26(19,.85,120))
 assert.equal(second.waitMs,2000)
 assert(second.totalMs<9000)
 assert.equal(starts,logins+1)
 assert.equal(acks,second.blocks+result.blocks)
 assert.equal(mode==='absent',wide===0)
}
;(async()=>{for(const mode of ['absent','legacy','standard','narrow','cached','transient','blocked'])await test(mode)})().catch(err=>{console.error(err);process.exitCode=1})
