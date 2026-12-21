'use strict'
const http=require('node:http'),path=require('node:path'),os=require('node:os')
const fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib')
const {execFile}=require('node:child_process')
let QR
try{QR=require('qrcode-terminal/vendor/QRCode')}
catch{QR=require(path.resolve(path.dirname(process.execPath),'../lib/node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode'))}
const ip=os.networkInterfaces()[process.env.LICHTPULT_INTERFACE||'en0']?.find(i=>!i.internal&&i.family==='IPv4'&&/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(i.address))?.address
const local='127.0.0.1',port=8745,site='https://malodic.finnjona.chatgpt.site'
if(!ip)throw Error('Das lokale WLAN ist nicht aktiv.')
// One private pairing file per installation, never served over HTTP.
// Removing this file while the receiver is stopped invalidates old QR links.
const keyFile=path.join(__dirname,'kopplung.json')
if(!fs.existsSync(keyFile))fs.writeFileSync(keyFile,JSON.stringify([crypto.randomBytes(16).toString('hex')]),{flag:'wx',mode:0o600})
const keys=JSON.parse(fs.readFileSync(keyFile,'utf8'))
if(!Array.isArray(keys)||!keys.length||keys.length>4||!keys.every(k=>/^[0-9a-f]{32}$/.test(k)))throw Error('Kopplung ungültig')
const token=keys[0],prefix='/'+token+'/',prefixes=keys.map(k=>'/'+k+'/')
const dir=path.join(__dirname,'aufnahmen'),expires=Date.now()+180*60000
const RGB=128*32*3,frame=RGB+8,limit=120*frame,total=2000000000
const sessions=new Map()
let used=0,ping=0,active=null,inflight=0
let until=0,lastPoll=0,action='pause',version=0,seconds=15,stopAt=0
function command(next){
 action=next;version++;stopAt=0
 if(next==='end'){until=0;lastPoll=0}
}
function refresh(){
 const now=Date.now()
 if(until&&(now>=until||now-lastPoll>12000))command('end')
 else if(stopAt&&now>=stopAt)command('pause')
}
function state(){
 refresh()
 return {action,version,remaining:Math.max(0,Math.ceil((until-Date.now())/1000)),seconds}
}
function status(){
 const t=active?.times||[]
 return {...state(),armed:!!until,report:active?.report||'',folder:active?.id||'',contact:!!ping,
  started:!!active,done:!!active?.done,frames:t.length,duration:t.length?t.at(-1)-t[0]:0,
  bytes:active?.bytes||0,left:Math.max(0,Math.ceil((expires-Date.now())/1000)),
  saved:[...sessions.values()].filter(s=>s.done&&s.times.length).length}
}
function control(url){
 refresh()
 if(url==='/control/end'){if(action!=='end')command('end');return 200}
 if(!until)return 403
 if(url==='/control/pause'){if(action!=='pause')command('pause');return 200}
 const m=/^\/control\/start\/([1-9][0-9]?)$/.exec(url)
 if(!m)return 404
 const duration=Number(m[1])
 if(duration<5||duration>90)return 400
 if(action==='start'||active&&!active.done&&active.grant===grant)return 409
 if(until-Date.now()<(duration+1)*1000||expires-Date.now()<(duration+15)*1000)return 409
 if(sessions.size>=96||used>=total)return 429
 seconds=duration;command('start');return 200
}
let grant=0,controller=null
function makeCode(url){
 const q=new QR(-1,0);q.addData(url);q.make()
 const n=q.getModuleCount(),scale=12,side=(n+8)*scale
 const pixels=Buffer.alloc((side+1)*side,255)
 for(let y=0;y<side;y++){
  const row=y*(side+1)
  pixels[row]=0
  const j=Math.floor(y/scale)-4
  if(j<0||j>=n)continue
  for(let i=0;i<n;i++)if(q.isDark(j,i))pixels.fill(0,row+1+(4+i)*scale,row+1+(5+i)*scale)
 }
 function chunk(type,data){
  const b=Buffer.alloc(12+data.length)
  b.writeUInt32BE(data.length);b.write(type,4);data.copy(b,8)
  b.writeUInt32BE(zlib.crc32(b.subarray(4,-4)),b.length-4)
  return b
 }
 const header=Buffer.alloc(13)
 header.writeUInt32BE(side);header.writeUInt32BE(side,4);header[8]=8
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))])
}
const code=makeCode(site+'/kamera.html#'+ip+'/'+token+'/studio')
function writeCode(){
 const tmp=path.join(__dirname,'.code-'+crypto.randomBytes(8).toString('hex'))
 fs.writeFileSync(tmp,code,{flag:'wx',mode:0o600})
 fs.renameSync(tmp,path.join(__dirname,'code.png'))
}
const dashboard=`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Lichtpult · Kamerastudio</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101315;color:#faf7ed;font:17px/1.5 -apple-system,system-ui,sans-serif}
main{width:min(980px,94%);margin:5vh auto}small{font-size:13px;font-weight:650;letter-spacing:2px;color:#edc080}
h1{font-size:clamp(32px,5vw,56px);letter-spacing:-.045em;line-height:1.04;margin:12px 0 30px}
section{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start}
img{display:block;width:100%;border-radius:16px}ol{margin:0 0 18px;padding-left:22px}li{margin:0 0 10px;padding-left:4px}
aside{background:#1b2225;border:1px solid #384245;border-radius:20px;padding:20px}strong{font-size:21px;color:#94ebc7}
p{margin:6px 0;color:#c0c8ca}footer{margin-top:20px;color:#9da9b0;font-size:14px}
nav{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:18px 0}
button{border:1px solid #45545a;padding:13px 10px;border-radius:11px;font:inherit;font-weight:600;background:#273135;color:white;cursor:pointer}
button[data-cmd^="start"]{background:#94ebc7;color:#101315}button[data-cmd=end]{color:#ffb6a8}button:disabled{opacity:.42;cursor:default}
article{white-space:pre-wrap;max-width:70ch;margin:30px 0}#error{color:#ffb6a8}
@media(max-width:680px){section{grid-template-columns:1fr;gap:18px}}
</style><main><small>LICHTPULT · 64 × 16</small><h1>Kamera am Mac steuern</h1>
<section><img src="/code.png" alt="QR-Code zum Koppeln des Handys">
<div><ol><li>Handy im selben WLAN mit Chrome über den QR-Code verbinden.</li>
<li>Kamera auf das Schild ausrichten und die Steuerung am Handy für 2 Stunden freigeben.</li>
<li>Diese Seite am Handy geöffnet und sichtbar lassen. Du kannst die Freigabe jederzeit am Handy beenden.</li></ol>
<aside aria-live="polite"><strong id="state">Warte auf dein Handy</strong><p id="count"></p><p id="time"></p></aside>
<nav><button data-cmd="start/15" disabled>15 s messen</button><button data-cmd="start/90" disabled>90 s messen</button>
<button data-cmd="pause" disabled>Pause</button><button data-cmd="end" disabled>Kamera schließen</button></nav>
<p id="error" role="alert"></p></div></section>
<footer>Der Mac speichert RGB-Raster mit 128 × 32 Pixeln und Zeitstempel im Projektordner. Nach mehr als 12 Sekunden ohne Rückmeldung erlischt die Freigabe.</footer><article id="report"></article></main>
<script>
const el=id=>document.getElementById(id),buttons=[...document.querySelectorAll('button')]
const duration=s=>Math.floor(s/60)+' min '+s%60+' s'
let busy=false
async function poll(){
 try{
  const res=await fetch('/status',{cache:'no-store'});if(!res.ok)throw Error()
  const s=await res.json()
  el('state').textContent=!s.armed?s.action==='end'?'Freigabe beendet':'Warte auf Freigabe':s.action==='start'?'Messung angefordert · '+s.seconds+' s':'Pause · Kamera freigegeben'
  el('report').textContent=s.report
  el('count').textContent=s.frames?(s.done?'Gespeichert · ':'Empfangen · ')+s.frames.toLocaleString('de-DE')+' Bilder · '+(s.duration/1000).toFixed(1)+' s':'Noch keine Bilder empfangen'
  el('time').textContent=(s.armed?'Freigabe noch '+duration(s.remaining):'Empfang noch '+duration(s.left))+' · '+s.saved+' gespeichert'
  for(const b of buttons){
   const cmd=b.dataset.cmd
   b.disabled=busy||!s.armed||(cmd.startsWith('start')&&(s.action==='start'||s.remaining<=Number(cmd.split('/')[1])))||(cmd==='pause'&&s.action!=='start')
  }
 }catch{el('state').textContent='Empfang beendet';el('time').textContent='';for(const b of buttons)b.disabled=true}
}
for(const b of buttons)b.onclick=async()=>{
 if(busy)return
 busy=true;el('error').textContent=''
 try{
  const r=await fetch('/control/'+b.dataset.cmd,{method:'POST',headers:{'X-Lichtpult':'1'}})
  if(!r.ok)el('error').textContent='Befehl nicht möglich. Prüfe Freigabe und Restzeit oder warte auf den Abschluss der laufenden Übertragung.'
 }catch{el('error').textContent='Verbindung unterbrochen.'}
 finally{busy=false;poll()}
}
poll();setInterval(poll,1000)
</script></html>`
function save(s,seq,body){
 if(!body.length||body.length%frame)return 400
 const digest=crypto.createHash('sha256').update(body).digest('hex')
 if(seq===s.next-1)return digest===s.last?200:409
 if(s.done||seq!==s.next)return 409
 if(s.bytes+body.length>100000000||used+body.length>total)return 413
 const times=s.times.slice(),rgb=Buffer.allocUnsafe(body.length/frame*RGB)
 for(let pos=0,i=0;pos<body.length;pos+=frame,i+=RGB){
  const t=body.readDoubleLE(pos)
  if(!Number.isFinite(t)||t<0||(times.length&&t<=times.at(-1)))return 422
  times.push(t);body.copy(rgb,i,pos+8,pos+frame)
 }
 const tmp=path.join(s.path,'timestamps.tmp'),dst=path.join(s.path,'timestamps.json')
 fs.writeFileSync(tmp,JSON.stringify(times),{mode:0o600})
 try{fs.appendFileSync(s.file,rgb);fs.renameSync(tmp,dst)}
 catch(e){fs.truncateSync(s.file,s.times.length*RGB);throw e}
 s.times=times;s.next++;s.last=digest;s.bytes+=body.length;used+=body.length
 return 200
}
function analyse(s){
 s.report='Messung wird ausgewertet …'
 execFile(process.execPath,[path.join(__dirname,'auswerten.cjs'),s.path],{timeout:90000},(error,out)=>{
  s.report=error?'Diese Aufnahme ließ sich nicht auswerten.':out.trim()
 })
}
function handler(loop){
 return async(req,res)=>{
  const reply=(code=200,value=code===200?'ok':'Fehler',mime='text/plain; charset=utf-8')=>{
   res.writeHead(code,{'Content-Type':mime});res.end(value)
  }
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  try{
   if(Date.now()>=expires)return reply(410)
   const host=(loop?local:ip)+':'+port
   if(req.headers.host!==host||loop&&req.socket.remoteAddress!==local)return reply(403)
   const origin=req.headers.origin
   if(loop){
    if(origin&&origin!=='http://'+host)return reply(403)
    if(req.method==='POST'){
     if(req.headers['x-lichtpult']!=='1')return reply(403)
     if(req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0)return reply(400)
     return reply(control(req.url))
    }
    if(req.method!=='GET')return reply(405)
    if(req.url==='/')return reply(200,dashboard,'text/html; charset=utf-8')
    if(req.url==='/code.png')return reply(200,code,'image/png')
    if(req.url==='/status')return reply(200,JSON.stringify(status()),'application/json')
    return reply(404)
   }
   if(origin!==site)return reply(403)
   if(!prefixes.some(p=>req.url.startsWith(p)))return reply(404)
   const verb=req.url.slice(prefix.length),m=/^([0-9a-f]{16})\/(ende|0|[1-9][0-9]{0,5})$/.exec(verb)
   if(!m&&!['ping','start','arm','poll','disarm'].includes(verb))return reply(404)
   res.setHeader('Access-Control-Allow-Origin',origin)
   res.setHeader('Vary','Origin')
   res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
   res.setHeader('Access-Control-Allow-Headers','Content-Type')
   res.setHeader('Access-Control-Allow-Private-Network','true')
   res.setHeader('Access-Control-Max-Age','120')
   if(req.method==='OPTIONS')return reply()
   if(req.method!=='POST')return reply(405)
   const max=m&&m[2]!=='ende'?limit:0
   if(Number(req.headers['content-length']||0)>max||req.headers['content-encoding'])return reply(413)
   if(inflight>=4)return reply(429)
   const chunks=[];let size=0
   inflight++
   try{
    for await(const chunk of req){
     if((size+=chunk.length)>max)return reply(413)
     chunks.push(chunk)
    }
   }finally{inflight--}
   if(Date.now()>=expires)return reply(410)
   ping=Date.now()
   refresh()
   if(verb==='ping')return reply()
   if(verb==='arm'){
    if(until&&controller!==req.url.split('/')[1])return reply(409)
    controller=req.url.split('/')[1]
    until=Math.min(expires,ping+120*60000);lastPoll=ping;grant++;command('pause')
    return reply()
   }
   if(controller!==req.url.split('/')[1])return reply(403)
   if(verb==='disarm'){if(action!=='end')command('end');return reply()}
   if(verb==='poll'){
    if(until)lastPoll=ping
    return reply(200,JSON.stringify(state()),'application/json')
   }
   if(verb==='start'){
    if(!until||action!=='start')return reply(403)
    if(active?.version===version)return reply(200,active.id)
    if(sessions.size>=96||used>=total)return reply(429)
    const id=crypto.randomBytes(8).toString('hex'),folder=path.join(dir,id),file=path.join(folder,'capture.rgb')
    fs.mkdirSync(dir,{recursive:true,mode:0o700});fs.mkdirSync(folder,{mode:0o700})
    fs.writeFileSync(file,'',{flag:'wx',mode:0o600})
    fs.writeFileSync(path.join(folder,'timestamps.json'),'[]',{flag:'wx',mode:0o600})
    active={id,grant,version,path:folder,file,times:[],next:0,bytes:0,done:false}
    sessions.set(id,active)
    stopAt=Date.now()+seconds*1000
    return reply(200,id)
   }
   const s=sessions.get(m[1])
   if(!s)return reply(404)
   if(m[2]==='ende'){
    if(!s.done){
     s.done=true
     if(action==='start'&&s.version===version)command('pause')
     analyse(s)
    }
    return reply()
   }
   return reply(save(s,Number(m[2]),Buffer.concat(chunks,size)))
  }catch{if(!res.headersSent)reply(500)}
 }
}
let ready=0
const servers=[local,ip].map(address=>{
 const server=http.createServer({requestTimeout:30000,headersTimeout:10000},handler(address===local))
 server.maxConnections=16
 server.on('error',()=>{console.error('Empfang konnte nicht gestartet werden.');process.exit(1)})
 server.listen(port,address,()=>{
  if(++ready!==2)return
  try{writeCode();console.log('Empfang bereit.')}
  catch{console.error('Kopplungscode konnte nicht gespeichert werden.');process.exit(1)}
 })
 return server
})
setTimeout(()=>{for(const srv of servers){srv.close();srv.closeAllConnections()}},Math.max(0,expires-Date.now()))
