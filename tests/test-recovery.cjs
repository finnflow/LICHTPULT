'use strict'
// Node-only Web Bluetooth model. No real device, browser, network or credentials.
// Usage: node test-recovery.cjs [path/to/dist]
const {strict:assert}=require('node:assert')
const test=require('node:test')
const fs=require('node:fs'),path=require('node:path')
const dist=process.argv[2]||path.resolve(__dirname,'../dist')
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js'].includes(x)).map(read).join('\n;')
const init=Function('navigator','window','localStorage','performance','setTimeout','clearTimeout','exports','module',source+';return {createPanel26,manual26}')
const frame=raw=>Uint8Array.from([1,...[0,raw.length,...raw].flatMap(b=>b>=1&&b<=3?[2,b^4]:[b]),3])
async function simulate(mode){
 const memory=new Map(), listeners=new Set(), links=new Set()
 let partial=[],time=0,connections=0,pickers=0,logins=0,starts=0,acks=0,interruptions=0
 let second=false,protocolError=null
 function deliver(value){
  const bytes=frame(value)
  for(const f of listeners)f({target:{value:new DataView(bytes.buffer)}})
 }
 const c={properties:{writeWithoutResponse:true,notify:true},startNotifications:async()=>c,
  addEventListener(k,f){listeners.add(f)},removeEventListener(k,f){listeners.delete(f)},
  async writeValueWithoutResponse(chunk){
   time+=7.5
   if(mode==='dead-write'&&second&&!interruptions&&chunk.length>64){
    interruptions++
    queueMicrotask(()=>device.gatt.disconnect())
    return new Promise(()=>{})
   }
   partial.push(...chunk)
   if(chunk.at(-1)!==3)return
   const raw=[]
   for(let i=1;i<partial.length-1;i++)raw.push(partial[i]===2?partial[++i]^4:partial[i])
   partial=[]
   const [cmd,...args]=raw.slice(2)
   if(mode==='stale'&&second&&connections===1)return
   let reply
   if(cmd===13){logins++;reply=[13,1,1,1,1,1,1,1,1,1,1]}
   else if(cmd===31)reply=[31,1,7,0,1,0,4,0,9,1,...Array(11).fill(0)]
   else if(cmd===2){starts++;acks=0;reply=[2,0]}
   else{
    const index=args[5]*256+args[6]
    if(cmd!==3||index!==acks)protocolError='Out of order data'
    if(second&&index===1&&(mode==='duplicate'||mode==='stale-only'||mode==='nack')){
     deliver([3,0,0,0,0]) // Old success ACK repeated before the new reply.
     if(mode==='stale-only')return
    }
    acks++
    reply=[3,0,args[5],args[6],mode==='nack'&&second&&index===1?1:0]
   }
   time+=27
   deliver(reply)
  }}
 const device={id:'mock',name:'CoolLEDUX',
  addEventListener(k,f){links.add(f)},removeEventListener(k,f){links.delete(f)},
  gatt:{connected:false,async connect(){connections++;this.connected=true;return this},
   async getPrimaryService(){return {getCharacteristic:async()=>c}},
   disconnect(){this.connected=false;partial=[];for(const f of links)f()}
  }}
 const api=init({userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/133.0',bluetooth:{requestDevice:async()=>{pickers++;return device}}},
  {isSecureContext:true,addEventListener(){}},{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},{now:()=>time},
  (f,ms)=>setImmediate(()=>{time+=ms;f()}),clearImmediate)
 const panel=api.createPanel26()
 try{
  await panel.send(api.manual26(20,.85,120))
  time+=mode==='stale'?120000:10000
  second=true
  const started=time
  const next=panel.send(api.manual26(21,.85,120))
  if(mode==='stale-only'||mode==='nack'){
   await assert.rejects(next)
   assert.equal(pickers,1);assert(!panel.busy)
   return
  }
  const result=await next
  assert(!protocolError,protocolError)
  assert.equal(acks,result.blocks)
  assert.equal(pickers,1,'never open a second picker in a retry')
  assert.equal(listeners.size,1)
  assert.equal(links.size,1)
  assert(panel.connected&&!panel.busy)
  if(mode==='duplicate'||mode==='clean'){
   assert.equal(logins,1)
   assert.equal(starts,2)
  }
  const excess=time-started-result.dataMs
  console.log(mode,'second upload',time-started,'ms (simulated), overhead',excess,'ms')
  if(mode==='dead-write'||mode==='stale'){
   assert.equal(connections,2)
   assert(excess<3500,'unnecessary wait for a connection that is already dead')
  }
 }finally{
  panel.disconnect()
  assert(!panel.selected&&!panel.connected&&!listeners.size&&!links.size)
 }
}
for(const mode of ['clean','duplicate','stale-only','nack','dead-write','stale'])test(mode,()=>simulate(mode))
