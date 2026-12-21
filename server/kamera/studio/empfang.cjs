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
const grace=15000,stale=12000,reserve=64000000
const sampleSeconds=45,spacing=600000,fresh=3000,startWindow=10000
const sessions=new Map()
let used=0,ping=0,active=null,inflight=0
let until=0,lastPoll=0,action='pause',version=0,seconds=15,stopAt=0
let grant=0,controller=null,phone=null,lastSeriesPoll=0,series=null,format=null
const open=()=>active&&!active.done
function command(next,now=Date.now(),automatic=false){
 // A pause or revocation always ends permission to record. Only the original
 // ID can drain its bounded upload queue. Neither retries nor a later end
 // command may extend the deadline.
 if(next!=='start'&&open()&&!active.deadline){
  const stop=Math.min(now,active.stop)
  active.deadline=Math.min(expires,stop+grace)
  active.maxCount=Math.min(active.maxCount,active.times.length+1201+120)
  active.maxMs=Math.min(active.maxMs,Math.max(stop-active.begin,active.times.at(-1)||0)+3500)
 }
 if(next!=='start'&&!automatic)series=null
 if(open()&&next!=='start')active.automatic=automatic
 action=next;version++;stopAt=0
 if(next==='end'){until=0;lastPoll=0;lastSeriesPoll=0;format=null}
}
function refresh(){
 const now=Date.now()
 if(until&&(now>=until||now-lastPoll>stale))command('end',Math.min(until,lastPoll+stale))
 // Only a running capture can reach a natural end. An unclaimed command
 // timing out means a missed start, which cancels all remaining samples.
 else if(stopAt&&now>=stopAt)command('pause',stopAt,!!open())
 if(open()&&active.deadline&&now>=active.deadline)finish(active,null,'timeout')
 if(series)advanceSeries(now)
}
function state(){
 refresh()
 const now=Date.now()
 return {action,version,protocol:2,remaining:Math.max(0,Math.ceil((until-now)/1000)),seconds,
  supportsSeries:true,needsFormat:!!until&&!format,automatic:!!(open()&&active.automatic),
  series:series?{left:series.left,nextIn:series.left?Math.max(0,Math.ceil((series.next-now)/1000)):null}:null}
}
function room(){
 // Leave space for the timestamp journal, analysis and other applications.
 let freeBytes=null
 if(fs.statfsSync)try{
  const {bavail,bsize}=fs.statfsSync(fs.existsSync(dir)?dir:__dirname)
  freeBytes=Math.max(0,bavail*bsize)
  if(!Number.isFinite(freeBytes))freeBytes=null
 }catch{}
 const remainingBytes=total-used
 const disk=freeBytes===null?(fs.statfsSync?0:remainingBytes):Math.max(0,freeBytes-reserve)
 return {freeBytes,remainingBytes,availableBytes:Math.min(disk,remainingBytes),remainingSessions:96-sessions.size}
}
// Plan conservatively at up to 120 fps, capped by the Android frame limit.
const needed=duration=>frame*Math.min(7500,(duration+2)*120)
function startCheck(duration,budget,creating=false){
 if(!until)return 403
 if(open()||!creating&&(action==='start'||series))return 409
 const now=Date.now()
 if(until-now<(duration+(creating?0:1))*1000||expires-now<duration*1000+grace)return 409
 if(!budget.remainingSessions||budget.remainingBytes<needed(duration))return 429
 if(budget.availableBytes<needed(duration))return 507
 return 200
}
function seriesCheck(budget){
 const check=startCheck(sampleSeconds,budget)
 if(check!==200)return check
 const now=Date.now()
 if(!phone||!lastSeriesPoll||now<lastSeriesPoll||now-lastSeriesPoll>fresh)return 412
 if(Math.min(until,expires)-now<spacing*2+sampleSeconds*1000+startWindow+grace)return 409
 if(budget.remainingSessions<3||budget.remainingBytes<3*needed(sampleSeconds))return 429
 if(budget.availableBytes<3*needed(sampleSeconds))return 507
 return 200
}
function requestStart(duration,at){
 seconds=duration;command('start')
 stopAt=at+startWindow
}
function advanceSeries(now){
 // Absolute starts, never a catch-up run. Every continuation requires the
 // same live grant, a fresh series-aware poll and room for all remaining data.
 const budget=room(),pending=series.left+(action==='start'&&!open()?1:0)
 const bytes=pending*needed(sampleSeconds)+(open()?Math.max(0,needed(sampleSeconds)-active.bytes):0)
 if(!until||series.grant!==grant||series.controller!==controller||series.phone!==phone||
    now<lastSeriesPoll||now-lastSeriesPoll>fresh||budget.remainingSessions<pending||budget.availableBytes<bytes){
  command('pause')
  return
 }
 if(!series.left||now<series.next)return
 if(now-series.next>fresh||open()||action!=='pause'||until-now<sampleSeconds*1000+grace){
  command('pause')
  return
 }
 requestStart(sampleSeconds,series.next)
 series.left--
 series.next+=spacing
}
function status(){
 const st=state(),budget=room(),now=Date.now()
 const t=active?.times||[]
 const report=active?.report||''
 const warning=report.startsWith('Unvollständige Aufnahme.')?'':active?.warning
 return {...st,...budget,format,armed:!!until,report:[warning,report].filter(Boolean).join('\n\n'),folder:active?.id||'',contact:!!ping,
  started:!!active,done:!!active?.done,frames:t.length,duration:t.length?t.at(-1)-t[0]:0,
  finishing:!!(open()&&active.deadline),finishSeconds:open()&&active.deadline?Math.max(0,Math.ceil((active.deadline-now)/1000)):0,
  starting:action==='start'&&!open(),start15:startCheck(15,budget),start90:startCheck(90,budget),seriesStart:seriesCheck(budget),
  expectedFrames:active?.expectedFrames??null,receivedFrames:t.length,incomplete:!!active?.incomplete,reason:active?.reason||'',
  bytes:active?.bytes||0,left:Math.max(0,Math.ceil((expires-now)/1000)),
  saved:[...sessions.values()].filter(s=>s.done&&s.times.length).length}
}
function control(url,seenVersion){
 refresh()
 if(url==='/control/end'){if(action!=='end')command('end');return 200}
 if(!until)return 403
 if(url==='/control/pause'){if(action!=='pause'||series)command('pause');return 200}
 if(url==='/control/series'){
  if(seenVersion!==undefined&&seenVersion!==String(version))return 409
  const check=seriesCheck(room())
  if(check!==200)return check
  const now=Date.now()
  series={grant,controller,phone,left:2,next:now+spacing}
  requestStart(sampleSeconds,now)
  return 200
 }
 const m=/^\/control\/start\/([1-9][0-9]?)$/.exec(url)
 if(!m)return 404
 const duration=Number(m[1])
 if(duration<5||duration>90)return 400
 const check=startCheck(duration,room())
 if(check!==200)return check
 requestStart(duration,Date.now())
 return 200
}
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
button[data-cmd=series]{grid-column:1/-1;color:#edc080}
article{white-space:pre-wrap;max-width:70ch;margin:30px 0}#error{color:#ffb6a8}
@media(max-width:680px){section{grid-template-columns:1fr;gap:18px}}
</style><main><small>LICHTPULT · 64 × 16</small><h1>Kamera am Mac steuern</h1>
<section><img src="/code.png" alt="QR-Code zum Koppeln des Handys">
<div><ol><li>Handy im selben WLAN mit Chrome über den QR-Code verbinden.</li>
<li>Kamera auf das Schild ausrichten und die Steuerung am Handy für 2 Stunden freigeben.</li>
<li>Diese Seite am Handy geöffnet und sichtbar lassen. Du kannst die Freigabe jederzeit am Handy beenden.</li></ol>
<aside aria-live="polite"><strong id="state">Warte auf dein Handy</strong><p id="source"></p><p id="series"></p><p id="count"></p><p id="time"></p><p id="space"></p></aside>
<nav><button data-cmd="start/15" disabled>15 s messen</button><button data-cmd="start/90" disabled>90 s messen</button>
<button data-cmd="series" disabled>Serie starten · 3 × 45 s im Abstand von 10 min</button>
<button data-cmd="pause" disabled>Pause</button><button data-cmd="end" disabled>Kamera schließen</button></nav>
<p id="error" role="alert"></p></div></section>
<footer>Die Serie beginnt mit dem Klick. Weitere Messungen starten nach 10 und 20 Minuten. Ein Stopp oder über 3 Sekunden ohne Rückmeldung beendet die Serie. Die Freigabe erlischt nach über 12 Sekunden ohne Rückmeldung. Bereits aufgenommene Bilder können noch bis zu 15 Sekunden eintreffen.</footer>
<footer>Der Mac speichert RGB-Raster mit 128 × 32 Pixeln und Zeitstempel im Projektordner. Er plant mit 64 MB Reserve auf der Festplatte.</footer><article id="report"></article></main>
<script>
const el=id=>document.getElementById(id),buttons=[...document.querySelectorAll('button')]
const duration=s=>Math.floor(s/60)+' min '+s%60+' s'
const mb=bytes=>Math.floor(bytes/1000000).toLocaleString('de-DE')+' MB'
let busy=false,request=0,seenVersion
async function poll(){
 const ticket=++request
 try{
  const res=await fetch('/status',{cache:'no-store'});if(!res.ok)throw Error()
  const s=await res.json()
  if(ticket!==request)return
  seenVersion=s.version
  el('state').textContent=s.finishing?(s.armed?'Pause':'Freigabe beendet')+' · Abschluss bis zu '+s.finishSeconds+' s':
   !s.armed?s.action==='end'?'Freigabe beendet':'Warte auf Freigabe':
   s.action==='start'?(s.starting?'Messung angefordert':'Messung läuft')+' · '+s.seconds+' s':'Pause · Kamera freigegeben'
  el('report').textContent=s.report
  const f=s.format
  el('source').textContent=f?'Kamera '+f.width+' × '+f.height+
   (f.hd?' · Full HD angefragt':'')+' · Rahmen '+f.cropWidth+' × '+f.cropHeight+' → 128 × 32':''
  el('series').textContent=s.series?(s.series.left?s.series.left+' weitere '+(s.series.left===1?'Messung':'Messungen')+' · Nächster Start in '+duration(s.series.nextIn):'Letzte Messung der Serie'):
   s.seriesStart===412?'Für Serien die aktuelle Kameraseite am Handy öffnen.':
   s.seriesStart===429||s.seriesStart===507?'Zu wenig Speicher oder Restbudget für die Serie.':''
  el('count').textContent=s.frames||s.incomplete?(s.incomplete?'Unvollständig · ':s.done?'Gespeichert · ':'Empfangen · ')+s.frames.toLocaleString('de-DE')+
   (s.expectedFrames==null?'':' von '+s.expectedFrames.toLocaleString('de-DE'))+' Bilder · '+(s.duration/1000).toFixed(1).replace('.',',')+' s':'Noch keine Bilder empfangen'
  el('time').textContent=(s.armed?'Freigabe noch '+duration(s.remaining):'Empfang noch '+duration(s.left))+' · '+s.saved+' gespeichert'
  el('space').textContent=mb(s.remainingBytes)+' Restbudget · '+(s.freeBytes==null?'Platz unbekannt':mb(s.freeBytes)+' frei am Mac')+' · '+s.remainingSessions+' Plätze übrig'+
   (s.start90===507?' · Freien Speicher prüfen':s.start90===429?' · Restbudget zu klein für 90 s':'')
  for(const b of buttons){
   const cmd=b.dataset.cmd
   const code=cmd==='series'?s.seriesStart:cmd.startsWith('start')?s['start'+cmd.split('/')[1]]:200
   if(cmd==='pause')b.textContent=s.series?'Serie stoppen':'Pause'
   b.disabled=busy||!s.armed||code!==200||(cmd==='pause'&&s.action!=='start'&&!s.series)
   b.title=code===507?'Zu wenig freier Speicher am Mac.':code===429?'Aufnahmebudget reicht nicht.':code===409?'Messung läuft oder Freigabe zu kurz.':''
  }
 }catch{if(ticket===request){el('state').textContent='Empfang beendet';el('time').textContent='';el('space').textContent='';el('series').textContent='';for(const b of buttons)b.disabled=true}}
}
for(const b of buttons)b.onclick=async()=>{
 if(busy||b.disabled)return
 busy=true;request++;el('error').textContent=''
 for(const button of buttons)button.disabled=true
 try{
  const headers={'X-Lichtpult':'1'}
  if(b.dataset.cmd==='series')headers['X-Lichtpult-Version']=String(seenVersion)
  const r=await fetch('/control/'+b.dataset.cmd,{method:'POST',headers})
  if(!r.ok)el('error').textContent=r.status===507?'Prüfe den freien Speicher am Mac.':r.status===429?'Aufnahmebudget reicht nicht.':'Prüfe Freigabe und Restzeit oder warte auf den Abschluss der Übertragung.'
 }catch{el('error').textContent='Verbindung unterbrochen.'}
 finally{busy=false;poll()}
}
poll();setInterval(poll,1000)
</script></html>`
function save(s,seq,body){
 if(!body.length||body.length%frame)return 400
 if(s.done)return 410
 const digest=crypto.createHash('sha256').update(body).digest('hex')
 if(seq===s.next-1)return digest===s.last?200:409
 if(seq!==s.next)return 409
 if(s.times.length+body.length/frame>s.maxCount)return 413
 if(s.bytes+body.length>100000000||used+body.length>total)return 413
 if(body.length>room().availableBytes)return 507
 const times=s.times.slice(),rgb=Buffer.allocUnsafe(body.length/frame*RGB)
 for(let pos=0,i=0;pos<body.length;pos+=frame,i+=RGB){
  const t=body.readDoubleLE(pos)
  if(!Number.isFinite(t)||t<0||t>s.maxMs||(times.length&&t<=times.at(-1)))return 422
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
  if(error&&series&&s.series===series)command('pause')
  s.report=error?'Diese Aufnahme ließ sich nicht auswerten.':out.trim()
 })
}
function finish(s,expectedFrames,reason){
 if(s.done)return s.reason==='timeout'?410:s.expectedFrames===expectedFrames&&s.reason===reason?200:409
 s.done=true
 const receivedFrames=s.times.length
 // Android may report a completed capture just before our wall-clock timer.
 // Require a near-full media interval as well as a positive final receipt.
 // An explicit pause always cancels, even just before the expected end.
 const short=!!s.series&&reason==='complete'&&(receivedFrames<10||s.times.at(-1)-s.times[0]<sampleSeconds*1000-2000)
 const incomplete=short||!receivedFrames||reason==='timeout'||reason==='error'||expectedFrames!==null&&receivedFrames!==expectedFrames
 const follow=series&&s.series===series&&series.left>0&&!incomplete&&reason==='complete'
 if(reason==='revoked'&&action!=='end')command('end')
 else if(action==='start'&&s.version===version)command('pause',Date.now(),!!follow)
 else if(series&&s.series===series&&!follow)command('pause')
 const summary={expectedFrames,receivedFrames,reason,incomplete}
 Object.assign(s,summary)
 s.warning=incomplete?'Unvollständige Aufnahme. '+receivedFrames+(expectedFrames===null?'':' von '+expectedFrames)+' Bilder empfangen.'+
  (reason==='timeout'?' Die Abschlussmeldung fehlt.':short?' Der Messabschnitt ist zu kurz.':''):''
 try{fs.writeFileSync(path.join(s.path,'abschluss.json'),JSON.stringify(summary)+'\n',{mode:0o600})}
 catch{
  s.warning+=' Der Abschluss konnte nicht auf der Festplatte vermerkt werden.'
  if(series&&s.series===series)command('pause')
 }
 if(receivedFrames>=5)analyse(s)
 else s.report='Zu wenige Bilder für eine Auswertung.'
 return 200
}
function metadata(chunks,size,key){
 if(!size)return {}
 try{
  const data=JSON.parse(Buffer.concat(chunks,size).toString('utf8'))
  if(!data||Array.isArray(data)||typeof data!=='object'||!Number.isSafeInteger(data[key])||data[key]<0)return null
  if(key==='version')return Object.keys(data).length===1?data:null
  return Object.keys(data).length===2&&['complete','paused','revoked','error'].includes(data.reason)?data:null
 }catch{return null}
}
function handler(loop){
 return async(req,res)=>{
  let seriesRequest=null
  const reply=(code=200,value=code===200?'ok':'Fehler',mime='text/plain; charset=utf-8')=>{
   if(code>=400&&seriesRequest&&seriesRequest===series)command('pause')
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
     return reply(control(req.url,req.headers['x-lichtpult-version']))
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
   if(!m&&!['ping','start','arm','poll','poll41','pause','disarm'].includes(verb))return reply(404)
   res.setHeader('Access-Control-Allow-Origin',origin)
   res.setHeader('Vary','Origin')
   res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
   res.setHeader('Access-Control-Allow-Headers','Content-Type')
   res.setHeader('Access-Control-Allow-Private-Network','true')
   res.setHeader('Access-Control-Max-Age','120')
   if(req.method==='OPTIONS')return reply()
   if(req.method!=='POST')return reply(405)
   const address=req.socket?.remoteAddress,key=req.url.split('/')[1]
   // A failed request from this controller must not leave the next timer armed.
   // A stale request for a previous session must not affect a replacement.
   if(series&&phone===address&&controller===key&&
      (['poll41','pause','disarm','start'].includes(verb)||m&&open()&&active.id===m[1]))seriesRequest=series
   const max=m&&m[2]!=='ende'?limit:verb==='start'||verb==='poll41'||m?.[2]==='ende'?256:0
   if(Number(req.headers['content-length']||0)>max||req.headers['content-encoding'])return reply(413)
   if(inflight>=4&&verb!=='disarm'&&verb!=='pause')return reply(429)
   const chunks=[],atGrant=grant,atVersion=version;let size=0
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
    if(until||open()||atGrant!==grant||atVersion!==version)return reply(409)
    controller=key;phone=address;lastSeriesPoll=0;format=null
    until=Math.min(expires,ping+120*60000);lastPoll=ping;grant++;command('pause')
    return reply()
   }
   if(controller!==key||phone!==address)return reply(403)
   if(atGrant!==grant)return reply(409)
   if(verb==='disarm'){if(action!=='end')command('end');return reply()}
   if(verb==='pause')return reply(control('/control/pause'))
   if(verb==='poll'||verb==='poll41'){
    if(until){
     if(verb==='poll41'&&size){
      // Only numerical dimensions and the requested preset, for this grant.
      // No device ID, camera name, crop position or saved metadata.
      let payload
      try{payload=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return reply(400)}
      const {width,height,cropWidth,cropHeight,hd}=payload||{}
      if(![width,height,cropWidth,cropHeight].every(n=>Number.isSafeInteger(n)&&n>0&&n<=32768)||
         cropWidth>width||cropHeight>height||typeof hd!=='boolean')return reply(400)
      if(!format)format={width,height,cropWidth,cropHeight,hd}
     }
     lastPoll=ping;lastSeriesPoll=verb==='poll41'?ping:0
     if(series&&verb==='poll')command('pause')
    }
    return reply(200,JSON.stringify(state()),'application/json')
   }
   if(verb==='start'){
    const data=metadata(chunks,size,'version')
    if(!data)return reply(400)
    if(series&&data.version===undefined)return reply(409)
    if((data.version??atVersion)!==version)return reply(409)
    if(!until||action!=='start')return reply(403)
    if(active?.version===version)return reply(200,active.id)
    const check=startCheck(seconds,room(),true)
    if(check!==200){command('pause');return reply(check)}
    const id=crypto.randomBytes(8).toString('hex'),folder=path.join(dir,id),file=path.join(folder,'capture.rgb')
    try{
     fs.mkdirSync(dir,{recursive:true,mode:0o700});fs.mkdirSync(folder,{mode:0o700})
     fs.writeFileSync(file,'',{flag:'wx',mode:0o600})
     fs.writeFileSync(path.join(folder,'timestamps.json'),'[]',{flag:'wx',mode:0o600})
    }catch(e){command('pause');return reply(e.code==='ENOSPC'?507:500)}
    const begin=Date.now()
    stopAt=begin+seconds*1000
    active={id,grant,version,path:folder,file,times:[],next:0,bytes:0,done:false,
     begin,stop:stopAt,maxCount:7500,maxMs:seconds*1000+3500,deadline:0,series}
    sessions.set(id,active)
    return reply(200,id)
   }
   const s=sessions.get(m[1])
   if(!s)return reply(404)
   if(s.grant!==grant||s!==active)return reply(409)
   if(m[2]==='ende'){
    const data=metadata(chunks,size,'frames')
    if(!data)return reply(400)
    return reply(finish(s,data.frames??null,data.reason??'legacy'))
   }
   return reply(save(s,Number(m[2]),Buffer.concat(chunks,size)))
  }catch{if(!res.headersSent)reply(500)}
 }
}
function closeGrant(){
 command('end')
 if(open())finish(active,null,'timeout')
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
// Expire orphaned uploads even if neither phone nor dashboard polls again.
const watchdog=setInterval(refresh,1000)
function shutdown(){
 clearInterval(watchdog);clearTimeout(deadline)
 closeGrant()
 for(const srv of servers){srv.close();srv.closeAllConnections()}
}
const deadline=setTimeout(shutdown,Math.max(0,expires-Date.now()))
process.once('SIGINT',shutdown)
process.once('SIGTERM',shutdown)
