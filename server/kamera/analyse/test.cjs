'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {analyse,report,original}=require('./analyse.cjs')
const ref=original()
function create(dir,{duration=120000,rate=30,gap=false,pause=false,jump=false,blank=false,noise=4,repeat=false,offset=0,jitter=0,shift=0,gamma=.84}={}){
 const times=[],out=fs.openSync(path.join(dir,'capture.rgb'),'w')
 const frame=Buffer.alloc(128*32*3)
 let seed=21
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const lut=Array.from({length:256},(_,i)=>Math.pow(i/255,gamma)*219)
 try{
 for(let n=0;n<duration/1000*rate;n++){
  const t=n*1000/rate+(n?jitter*(random()-.5):0)
  if(gap&&t>=17000&&t<17400)continue
  times.push(t+450)
  const play=offset+t-(pause?Math.min(700,Math.max(0,t-29500)):0)+(jump&&t>=40000?500:0)
  const src=ref[Math.floor((play%72000)/50)]
  const exposure=.94+random()*.07
  if(!(repeat&&t>=32000&&t<32700)){
   for(let y=0,k=0;y<32;y++)for(let x=0;x<128;x++){
    const p=(Math.floor(y/2)*64+Math.max(0,(x-shift)>>1))*3
    for(let c=0;c<3;c++)frame[k++]=Math.max(0,Math.min(255,Math.round((blank?0:lut[src[p+c]])*exposure+10+noise*(random()-.5))))
   }
  }
  fs.writeSync(out,frame)
 }
 }finally{fs.closeSync(out)}
 fs.writeFileSync(path.join(dir,'timestamps.json'),JSON.stringify(times))
}
const basis={duration:120000,rate:30,jitter:2}
const trigger={duration:50000,rate:60,jitter:2,gap:true,pause:true,jump:true,repeat:true}
function run(){
 const tmp=fs.mkdtempSync(path.join(__dirname,'testcapture-'))
 const stamp=path.join(tmp,'timestamps.json')
 try{
  for(const [name,opts] of Object.entries({
   normal:basis,
   defects:trigger,
   misaligned:{...trigger,shift:1,noise:10,gamma:.65},
   long:{...basis,rate:60,offset:19284,jitter:6,gap:true,pause:true},
   other:{duration:2500,blank:true}
  })){
   create(tmp,opts)
   const r=analyse(tmp)
   assert.equal(r.referenzErkannt,!opts.blank)
   assert.equal(r.aufnahmeluecken.length,opts.gap?1:0)
   assert.equal(r.spruenge.length,opts.jump?1:0)
   assert.equal(r.stillstaende.length,Number(!!opts.pause)+Number(!!opts.repeat))
   if(opts.gap){
    assert.ok(Math.abs(r.aufnahmeluecken[0].vonMs-17000)<50)
    assert.ok(Math.abs(r.aufnahmeluecken[0].bisMs-17400)<50)
   }
   if(opts.pause){
    const stall=r.stillstaende[0]
    assert.equal(stall.kategorie,'Stillstandsverdacht')
    assert.equal(stall.teil,opts.offset?7:4)
    assert.ok(Math.abs(stall.vonMs-29500)<120)
    assert.ok(Math.abs(stall.dauerMs-700)<120)
   }
   if(opts.repeat)assert.equal(r.stillstaende[1].kategorie,'identische Aufnahmebilder')
   if(opts.jump){
    assert.ok(Math.abs(r.spruenge[0].beiMs-40000)<50)
    assert.ok(Math.abs(r.spruenge[0].versatzMs-500)<80)
   }
   if(opts.duration===120000)assert.ok(Math.abs(r.umlauf.dauerMs-(opts.pause?72700:72000))<75)
   else assert.equal(r.umlauf,null)
   if(name==='defects'){
    const {execFileSync}=require('node:child_process')
    execFileSync(process.execPath,[path.join(__dirname,'analyse.cjs'),tmp])
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp,'analyse.json'))),r)
    assert.equal(fs.readFileSync(path.join(tmp,'bericht.md'),'utf8'),report(r))
    console.log(report(r))
   }
   console.log('OK',name,r.bilder,'Bilder',r.umlauf||'')
  }
  const stamps=JSON.parse(fs.readFileSync(stamp))
  fs.writeFileSync(stamp,JSON.stringify([...stamps,stamps.at(-1)]))
  assert.throws(()=>analyse(tmp),/steigende/)
  fs.writeFileSync(stamp,JSON.stringify(stamps.slice(1)))
  assert.throws(()=>analyse(tmp),/Byte/)
  console.log('OK Eingabefehler und CLI')
 }finally{
  for(const file of ['timestamps.json','capture.rgb','analyse.json','bericht.md']){
   const p=path.join(tmp,file)
   if(fs.existsSync(p))fs.unlinkSync(p)
  }
  fs.rmdirSync(tmp)
 }
}
if(require.main===module){
 if(process.argv[2]==='--demo'){
  const folder=fs.mkdtempSync(path.join(__dirname,'synthetisch-'))
  create(folder,trigger)
  console.log(folder)
 }else run()
}
module.exports={create}
