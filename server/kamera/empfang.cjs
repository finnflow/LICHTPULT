'use strict'
const http=require('node:http'),path=require('node:path'),os=require('node:os')
const fs=require('node:fs'),crypto=require('node:crypto')
let QR
try{QR=require('qrcode-terminal/vendor/QRCode')}
catch{QR=require(path.resolve(path.dirname(process.execPath),'../lib/node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode'))}
const ip=os.networkInterfaces()[process.env.LICHTPULT_INTERFACE||'en0']?.find(i=>!i.internal&&i.family==='IPv4'&&/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(i.address))?.address,local='127.0.0.1',port=8741
if(!ip)throw Error('Das erwartete lokale WLAN ist nicht aktiv.')
const site='https://malodic.finnjona.chatgpt.site',lan='http://'+ip+':'+port
const token=crypto.randomBytes(16).toString('hex'),prefix='/'+token+'/'
const fragment='#'+ip+'/'+token,online=site+'/kamera.html'+fragment,fallback=lan+'/'+fragment
const dir=path.join(__dirname,'aufnahmen'),phone=path.resolve(__dirname,'../../dist/kamera.html')
const RGB=128*32*3,frame=RGB+8,limit=120*frame,expires=Date.now()+30*60000
const sessions=new Map()
let used=0,ping=0,active=null,inflight=0
function qr(url){
 const q=new QR(-1,0);q.addData(url);q.make()
 const n=q.getModuleCount(),side=n+8
 let d=''
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'
 return '<svg viewBox="0 0 '+side+' '+side+'" shape-rendering="crispEdges" aria-label="QR-Code"><rect width="100%" height="100%" fill="white"/><path d="'+d+'"/></svg>'
}
const dashboard=`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Lichtpult · Messung</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101315;color:#faf7ed;font:17px/1.5 -apple-system,system-ui,sans-serif}
main{width:min(980px,94%);margin:5vh auto}small{font-size:13px;font-weight:650;letter-spacing:2px;color:#edc080}
h1{font-size:clamp(32px,5vw,56px);letter-spacing:-.045em;line-height:1.04;margin:12px 0 30px}
section{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start}
svg{display:block;width:100%;border-radius:16px}ol{margin:0 0 18px;padding-left:22px}li{margin:0 0 10px;padding-left:4px}
aside{background:#1b2225;border:1px solid #384245;border-radius:20px;padding:20px}strong{font-size:21px;color:#94ebc7}
p{margin:6px 0;color:#c0c8ca}details{margin-top:22px}summary{cursor:pointer;color:#edc080}details svg{margin:15px 0;width:min(100%,360px)}
footer{margin-top:20px;color:#9da9b0;font-size:14px}@media(max-width:680px){section{grid-template-columns:1fr;gap:18px}}
</style><main><small>LICHTPULT · 64 × 16</small><h1>Das Schild vermessen</h1><section><div>${qr(online)}</div>
<div><ol><li>Handy und Mac im selben WLAN lassen. Den Code mit dem Handy scannen und den Link in Chrome öffnen.</li>
<li>Zugriff auf das lokale Netzwerk erlauben. Kamera öffnen und den goldenen Rahmen genau auf die Leuchtfläche ziehen.</li>
<li>Am Handy die Messung starten und das Bild ruhig halten. Der Stopp erfolgt nach 90 Sekunden. Danach erscheint hier die Auswertung.</li></ol>
<aside aria-live="polite"><strong id="state">Warte auf dein Handy</strong><p id="count">Noch keine Aufnahme</p><p id="time"></p></aside>
<details><summary>Alternativer Code für das lokale Netzwerk</summary><p>Falls die Kamera oder die Verbindung nicht startet, nimm mit der Kamera-App 90 Sekunden Video auf. Scanne diesen zweiten Code. Wähle das Video auf dem Handy und markiere den Ausschnitt.</p>${qr(fallback)}</details></div></section>
<footer>Der Mac speichert RGB-Raster mit 128 × 32 Pixeln und Zeitstempel im Projektordner. Die Codes sind nur für diese Sitzung bestimmt.</footer><article style="white-space:pre-line;max-width:68ch" id="report"></article></main>
<script>
async function poll(){
 try{
  const res=await fetch('/status',{cache:'no-store'});if(!res.ok)throw Error()
  const s=await res.json()
  document.getElementById('state').textContent=s.done?(s.frames?'Aufnahme gespeichert':'Keine Bilder gespeichert'):s.frames?'Messung läuft':s.started?'Bereit für Messdaten':s.contact?'Handy verbunden':'Warte auf dein Handy'
  document.getElementById('report').textContent=s.report||''
  document.getElementById('count').textContent=s.frames?s.frames.toLocaleString('de-DE')+' Bilder · '+(s.duration/1000).toFixed(1)+' s · '+(s.bytes/1e6).toFixed(1)+' MB':'Noch keine Bilder empfangen'
  document.getElementById('time').textContent='Empfang noch '+Math.floor(s.left/60)+' min '+s.left%60+' s · '+s.saved+' gespeichert'
 }catch{document.getElementById('state').textContent='Empfang beendet';document.getElementById('time').textContent=''}
}
poll();setInterval(poll,1000)
</script></html>`
function status(){
 const t=active?.times||[]
 return {report:active?.report,contact:!!ping,started:!!active,done:!!active?.done,frames:t.length,duration:t.length?t.at(-1)-t[0]:0,
  bytes:active?.bytes||0,left:Math.max(0,Math.ceil((expires-Date.now())/1000)),saved:[...sessions.values()].filter(s=>s.done&&s.times.length).length}
}
function save(s,seq,body){
 if(!body.length||body.length%frame)return 400
 const digest=crypto.createHash('sha256').update(body).digest('hex')
 if(seq===s.next-1)return digest===s.last?200:409
 if(s.done||seq!==s.next)return 409
 if(s.bytes+body.length>100000000||used+body.length>250000000)return 413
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
 s.times=times;s.next++;s.last=digest;s.bytes+=body.length;used+=body.length;active=s
 return 200
}
function analyse(s){
 if(s.times.length<10){s.report='Für die Auswertung sind mehr Bilder nötig.';return}
 s.report='Vergleiche Bildfolge mit der Original-Premiere …'
 require('node:child_process').execFile(process.execPath,[path.join(__dirname,'analyse','analyse.cjs'),s.path],{timeout:60000},(error,out)=>{
  if(error){s.report='Diese Aufnahme ließ sich nicht auswerten. Prüfe den Ausschnitt und die Dauer.';return}
  s.report=out.replace(/^# /,'')
  require('node:child_process').execFile(process.execPath,[path.join(__dirname,'analyse','schimmer.cjs'),s.path],{timeout:60000},(error,text)=>{
   if(!error)s.report+='\n'+text.replace(/^# /,'').replace('## Kamera','Goldener Schriftzug in der Aufnahme')
  })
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
    if(req.method!=='GET')return reply(405)
    if(req.url==='/')return reply(200,dashboard,'text/html; charset=utf-8')
    if(req.url==='/status')return reply(200,JSON.stringify(status()),'application/json')
    return reply(404)
   }
   if(req.method==='GET'&&req.url==='/'){
    if(!fs.existsSync(phone))return reply(503,'Die Messseite wird vorbereitet.')
    return reply(200,fs.readFileSync(phone),'text/html; charset=utf-8')
   }
   if(origin!==site&&origin!==lan)return reply(403)
   if(!req.url.startsWith(prefix))return reply(404)
   const action=req.url.slice(prefix.length),m=/^([0-9a-f]{16})\/(ende|0|[1-9][0-9]{0,5})$/.exec(action)
   if(!m&&action!=='ping'&&action!=='start')return reply(404)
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
   if(action==='ping')return reply()
   if(action==='start'){
    if(sessions.size>=32||used>=250000000||expires-Date.now()<115000)return reply(429)
    const id=crypto.randomBytes(8).toString('hex'),folder=path.join(dir,id),file=path.join(folder,'capture.rgb')
    fs.mkdirSync(dir,{recursive:true,mode:0o700});fs.mkdirSync(folder,{mode:0o700})
    fs.writeFileSync(file,'',{flag:'wx',mode:0o600})
    fs.writeFileSync(path.join(folder,'timestamps.json'),'[]',{flag:'wx',mode:0o600})
    active={path:folder,file,times:[],next:0,bytes:0,done:false}
    sessions.set(id,active)
    return reply(200,id)
   }
   const s=sessions.get(m[1])
   if(!s)return reply(404)
   if(m[2]==='ende'){if(!s.done){s.done=true;active=s;analyse(s)}return reply()}
   return reply(save(s,Number(m[2]),Buffer.concat(chunks,size)))
  }catch{if(!res.headersSent)reply(500)}
 }
}
const servers=[local,ip].map(address=>{
 const server=http.createServer({requestTimeout:30000,headersTimeout:10000},handler(address===local))
 server.maxConnections=16
 server.on('error',e=>{console.error('Empfang fehlgeschlagen',e.code);process.exit(1)})
 server.listen(port,address,()=>console.log('Empfang bereit',address,port))
 return server
})
setTimeout(()=>{for(const srv of servers){srv.close();srv.closeAllConnections()}},Math.max(0,expires-Date.now()))
