'use strict'
// node --test tests/test-kamera.cjs
// Nur die beiden Quelldateien werden gelesen. Kein Port, Browser, Sensor oder Aufnahmeordner.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const html=fs.readFileSync(path.join(__dirname,'../dist/kamera.html'),'utf8')
const script=html.match(/<script>([\s\S]+?)<\/script>/)[1]
const code=fs.readFileSync(path.join(__dirname,'../server/kamera/empfang.cjs'),'utf8')
const RGB=128*32*3
const settle=()=>new Promise(resolve=>setImmediate(resolve))

function receiver(studio=false){
 const scriptFile=studio?fs.readFileSync(path.join(__dirname,'../server/kamera/studio/empfang.cjs'),'utf8'):code
 const files=new Map(),reports=[]
 const mem={
  existsSync:p=>p.endsWith('/kamera.html')||files.has(p),
  readFileSync:p=>p.endsWith('/kamera.html')?html:files.get(p),
  mkdirSync(){},
  writeFileSync(p,body){files.set(p,p.endsWith('.rgb')?[]:body)},
  appendFileSync(p,data){files.get(p).push(data)},
  renameSync(p,d){files.set(d,files.get(p));files.delete(p)},
  truncateSync(p,n){files.set(p,[Buffer.concat(files.get(p)).subarray(0,n)])},
  unlinkSync(p){files.delete(p)},
  rmSync(p){for(const k of files.keys())if(k===p||k.startsWith(p+'/'))files.delete(k)}
 }
 let nonce=0
 const mock={
  'node:zlib':require('node:zlib'), 'node:http':Object.freeze({}), 'node:fs':mem, 'node:path':path,
  'node:os':{networkInterfaces:()=>({en0:[{address:'192.168.10.8',family:'IPv4'}]})},
  'node:crypto':{createHash,randomBytes:n=>Buffer.alloc(n,++nonce)},
  'node:child_process':{execFile(exe,args,opt,cb){reports.push(args);cb(null,'# Testbericht')}}
 }
 // Vor den listen()-Aufrufen abschneiden. Selbst bei Änderungen gibt es kein echtes HTTP-Modul.
 const cut=scriptFile.indexOf('const servers=')
 assert.ok(cut>0)
 const keys=studio?"lan:'http://'+ip+':'+port,online:site+'/kamera.html#'+ip+'/'+token+'/studio',control":"lan,online,fallback"
 const r=vm.runInNewContext(scriptFile.slice(0,cut)+'\n;({'+keys+',prefix,sessions,app:handler(false),loop:handler(true)})',{
  __dirname:'/memory',process:{env:{},execPath:'/memory/bin/node'},Buffer,
  require(name){
   if(name.endsWith('/vendor/QRCode'))return class QR{addData(){} make(){} getModuleCount(){return 0}}
   if(!Object.hasOwn(mock,name))throw Error('Unerwartetes Modul '+name)
   return mock[name]
  }
 },{filename:'empfang.cjs'})
 async function dispatch({url,origin,method='POST',data=Buffer.alloc(0),loop=false}){
  const u=new URL(url)
  const headers={host:u.host,origin,'content-length':String(data.length)}
  const req={method,headers,url:u.pathname,socket:{remoteAddress:loop?'127.0.0.1':'192.168.10.9'},
   async *[Symbol.asyncIterator](){
    // TCP trennt ggf. mitten in einem Float64.
    if(data.length){yield data.subarray(0,5);yield data.subarray(5)}
   }}
  const response={headers:{},setHeader(k,v){this.headers[k]=v},writeHead(s){this.status=s;this.headersSent=true},end(b){this.body=b}}
  await (loop?r.loop:r.app)(req,response)
  return response
 }
 async function status(){
  const raw=await dispatch({url:'http://127.0.0.1:'+(studio?8745:8741)+'/status',loop:true,method:'GET'})
  assert.equal(raw.status,200)
  return JSON.parse(raw.body)
 }
 return {...r,dispatch,status,files,reports}
}

function camera({studio=false,file=false,raf=false,changeHash,before,after,playError=false,pingError=false,denied=false}={}){
 const mac=receiver(studio),location=new URL(file?mac.fallback:mac.online)
 if(changeHash)location.hash=changeHash
 const calls=[],timers=new Map(),callbacks=new Map(),events={},classes=new Set(),revoked=[],sent=[]
 const controls={},videoFrames=new Set(),writes=[]
 let counter=0,opens=0,released=0,read=0,draws=0,wakes=0,constraints
 const pixels=new Uint8ClampedArray(128*32*4)
 for(let i=0;i<pixels.length;i+=4)pixels.set([23,42,99,255],i)
 const ctx={fillRect(){},drawImage(v,...args){this.rect=args;draws++},
  getImageData(){pixels[0]=++read%256;return {data:pixels}}}
 for(const [tag,id] of html.matchAll(/<[^>]+?\bid="([^"]+)"[^>]*>/g)){
  controls[id]={style:{},hidden:tag.includes(' hidden'),value:tag.match(/value="(\d+)"/)?.[1],getContext:()=>ctx,
   getBoundingClientRect:()=>({width:640,height:360,left:0,top:0}),setPointerCapture(){}}
 }
 const listen=(k,f)=>{(events[k]??=[]).push(f)}
 const document={hidden:false,getElementById:id=>controls[id],querySelector:()=>video,addEventListener:listen,
  body:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}}}
 function postFrame(fn,isVideo=false){
  callbacks.set(++counter,fn)
  if(isVideo)videoFrames.add(counter)
  return counter
 }
 function cancelFrame(handle,isVideo=false){
  if(callbacks.has(handle))assert.equal(videoFrames.has(handle),isVideo,'Falsche API zum Abmelden der Vorschau')
  callbacks.delete(handle);videoFrames.delete(handle)
 }
 const track={stopped:false,stop(){this.stopped=true}}
 const video={videoWidth:1280,videoHeight:720,readyState:2,currentTime:0,
  set src(x){queueMicrotask(()=>this.onloadeddata?.())},
  pause(){},load(){},removeAttribute(){},async play(){if(playError)throw Error('Wiedergabe verweigert')},
  ...(!raf&&{requestVideoFrameCallback:fn=>postFrame(fn,true),cancelVideoFrameCallback:id=>cancelFrame(id,true)})}
 const navigator={
  mediaDevices:file?undefined:{async getUserMedia(opts){
   opens++;assert.equal(opts.audio,false);constraints=opts.video
   if(denied)throw Error('Keine Freigabe')
   track.stopped=false
   return {getTracks:()=>[track],getVideoTracks:()=>[track]}
  }},
  wakeLock:{async request(){wakes++;return {async release(){released++}}}}
 }
 async function fetch(url,options){
  const u=new URL(url),action=u.pathname.slice(mac.prefix.length)
  const data=Buffer.from(options.body??[])
  const call={action,length:data.length}
  calls.push(call)
  assert.equal(u.origin,mac.lan)
  assert.ok(u.pathname.startsWith(mac.prefix))
  assert.equal(options.method,'POST')
  assert.equal(options.credentials,'omit')
  assert.equal(options.referrerPolicy,location.origin===mac.lan?'same-origin':'no-referrer')
  if(pingError&&action==='ping')throw Error('Offline')
  await before?.(call)
  const res=await mac.dispatch({url,origin:location.origin,data})
  call.status=res.status
  if(res.headers['Access-Control-Allow-Origin']!==location.origin)throw Error('CORS')
  await after?.(call)
  sent.push(action)
  return {ok:res.status===200,status:res.status,text:async()=>res.body}
 }
 const source=script+'\n;({get mode(){return mode},get area(){return area},openSource})'
 const ui=vm.runInNewContext(source,{window:{addEventListener:listen},document,location,navigator,fetch,innerHeight:900,
  URL:{createObjectURL:()=> 'blob:fake',revokeObjectURL:u=>revoked.push(u)},AbortSignal:{timeout:ms=>({ms})},
  localStorage:{getItem(){return null},setItem(key,value){writes.push([key,value])}},
  requestAnimationFrame:postFrame,cancelAnimationFrame:cancelFrame,
  setTimeout(fn,ms){timers.set(++counter,{fn,ms});return counter},clearTimeout:id=>timers.delete(id)
 },{filename:'kamera.html'})
 function tick(ms){
  video.currentTime=ms/1000
  const batch=[...callbacks.values()];callbacks.clear();videoFrames.clear()
  for(const fn of batch)fn(123456,{mediaTime:video.currentTime})
 }
 function hide(){document.hidden=true;for(const f of events.visibilitychange)f()}
 const preview=()=>file?ui.openSource({}):studio?controls.long.onclick():controls.cam.onclick()
 async function start(){await preview();await controls.start.onclick();assert.equal(ui.mode,'record')}
 return {mac,controls,ui,track,video,classes,calls,timers,callbacks,videoFrames,revoked,ctx,sent,preview,start,tick,hide,writes,
  get draws(){return draws},get pixelReads(){return read},get wakes(){return wakes},
  get released(){return released},get opens(){return opens},get constraints(){return constraints}}
}
test('Vorschau zählt nur neue Kamerabilder pro Medienzeit und bleibt nach dem Ping vollständig lokal',async()=>{
 for(const studio of [true,false]){
  const c=camera({studio}),{hd,previewRate,previewHint,label,msg}=c.controls
  hd.checked=true
  c.video.videoWidth=1920;c.video.videoHeight=1080
  await c.preview()
  assert.match(msg.textContent,/1920 × 1080/)
  assert.equal(previewRate.hidden,false)
  assert.match(previewRate.textContent,/gemessen/)
  assert.equal(c.constraints.frameRate.ideal,60)
  const initial=c.draws
  c.video.readyState=1;c.tick(0);c.video.readyState=2
  for(let n=0;n<=25;n++){
   const ms=5000+n*80
   c.tick(ms);c.tick(ms);c.tick(NaN);c.tick(ms-1)
  }
  assert.equal(c.draws-initial,26)
  assert.match(previewRate.textContent,/Vorschau 12,5 Bilder\/s/)
  assert.equal(previewHint.hidden,false)
  assert.match(previewHint.textContent,/ohne Full HD/)
  assert.equal(hd.checked,true)
  assert.equal(c.videoFrames.size,1)
  assert.equal(c.callbacks.size,1)
  for(let n=1;n<=40;n++)c.tick(7000+50*n)
  assert.match(previewRate.textContent,/20,0 Bilder\/s/)
  assert.equal(previewHint.hidden,true)
  for(let n=1;n<=60;n++)c.tick(9000+1000*n/30)
  assert.match(previewRate.textContent,/30,0 Bilder\/s/)
  for(let n=1;n<=40;n++)c.tick(11000+n*50.1)
  assert.match(previewRate.textContent,/< 20 Bilder\/s/)
  assert.equal(previewHint.hidden,false)
  assert.match(label.textContent,/Mac · 128 × 32 Pixel .*64 × 16 LEDs/)
  assert.deepEqual(c.calls.map(call=>call.action),['ping'])
  assert.equal(c.opens,1)
  assert.equal(c.wakes+c.pixelReads+c.writes.length+c.mac.sessions.size,0)
  assert.equal(c.timers.size,1)
  c.controls.cancel.onclick()
  assert.equal(c.callbacks.size+c.timers.size,0)
  assert.equal(c.track.onended,null)
  assert.equal(previewRate.hidden,true)
  assert.equal(previewRate.textContent,'')
 }
})

test('Beim Drehen, Umschalten und Neuöffnen beeinflussen alte Rückrufe die neue Vorschau nicht',async()=>{
 const c=camera({studio:true}),{previewRate,previewHint,cancel,hd,msg}=c.controls
 hd.checked=true
 await c.preview()
 for(let i=0;i<=20;i++)c.tick(i*100)
 assert.match(previewRate.textContent,/10,0 Bilder/)
 const [stale]=c.callbacks.values(),[oldTimer]=c.timers.values(),ended=c.track.onended
 c.video.videoWidth=720;c.video.videoHeight=1280;c.video.onresize()
 assert.match(msg.textContent,/720 × 1280/)
 assert.match(previewRate.textContent,/gemessen/)
 assert.equal(previewHint.hidden,true)
 assert.equal(c.callbacks.size,1)
 assert.equal(c.timers.size,0)
 for(let i=0;i<=50;i++)c.tick(i*40)
 assert.match(previewRate.textContent,/25,0 Bilder/)
 c.video.videoWidth=1280;c.video.videoHeight=720;c.tick(2040)
 assert.match(msg.textContent,/1280 × 720/)
 assert.match(previewRate.textContent,/gemessen/)
 cancel.onclick()
 hd.checked=false
 await c.preview()
 for(let i=0;i<=20;i++)c.tick(i*100)
 const draws=c.draws
 stale(0,{mediaTime:20});oldTimer.fn();ended()
 assert.equal(c.ui.mode,'preview')
 assert.equal(c.draws,draws)
 assert.equal(c.callbacks.size,1)
 assert.match(previewRate.textContent,/10,0 Bilder/)
 assert.doesNotMatch(previewHint.textContent,/Full HD/)
 assert.equal(c.opens,2)
 const [[id,alarm]]=c.timers
 c.timers.delete(id);alarm.fn()
 assert.match(previewRate.textContent,/Warte/)
 assert.equal(previewHint.hidden,true)
 for(let i=0;i<=50;i++)c.tick(10000+i*40)
 assert.match(previewRate.textContent,/25,0 Bilder/)
 c.track.onended()
 assert.equal(c.ui.mode,'idle')
 assert.equal(c.videoFrames.size+c.callbacks.size+c.timers.size,0)
 assert.equal(previewRate.hidden,true)
 assert.deepEqual(c.sent,['ping','ping'])
})

test('Beim Start und bei Mac-Freigabe endet die lokale Schleife vor der ersten Antwort',async()=>{
 for(const studio of [false,true]){
  const c=camera({studio}),{previewRate,previewHint,start,arm}=c.controls
  await c.preview()
  for(let i=0;i<=25;i++)c.tick(i*80)
  const [stale]=c.callbacks.values()
  const pending=(studio?arm:start).onclick()
  assert.equal(c.timers.size+c.callbacks.size,0)
  assert.equal(previewRate.hidden,true)
  assert.equal(previewHint.hidden,true)
  await pending;await settle()
  if(studio){
   assert.equal(c.ui.mode,'standby')
   assert.equal(c.videoFrames.size,0)
   assert.equal(c.callbacks.size,1)
   assert.doesNotMatch(c.controls.sample.textContent,/Bilder\/s/)
   assert.equal(c.mac.control('/control/start/10'),200)
   await nextStudio(c)
  }
  assert.equal(c.ui.mode,'record')
  stale(0,{mediaTime:30})
  assert.equal(c.callbacks.size,1)
  assert.equal(c.videoFrames.size,1)
  c.tick(0);c.tick(50)
  assert.equal(c.pixelReads,2)
  if(studio)c.controls.revoke.onclick()
  else await c.controls.stop.onclick()
  await settle()
  assert.equal((await c.mac.status()).frames,2)
  assert.equal(c.callbacks.size+c.timers.size,0)
 }
})

test('Eine Datei oder reine Bildschirmaktualisierungen liefern keine vorgetäuschte Kamerarate',async()=>{
 for(const file of [false,true]){
  const c=camera({file,raf:true})
  await c.preview()
  for(let i=0;i<180;i++)c.tick(i*17)
  assert.equal(c.callbacks.size,file?0:1)
  assert.equal(c.controls.previewRate.hidden,file)
  if(!file)assert.match(c.controls.previewRate.textContent,/nicht verfügbar/)
  assert.equal(c.timers.size+c.writes.length+c.pixelReads,0)
  assert.deepEqual(c.sent,['ping'])
  c.hide()
  assert.equal(c.callbacks.size,0)
  assert.equal(c.controls.previewRate.hidden,true)
 }
})

test('Kamera meldet dem lokalen Mac die tatsächliche Auflösung erst nach Freigabe und vergisst sie beim Widerruf',async()=>{
 for(const [hd,w,h] of [[false,1280,720],[true,1280,720],[true,1920,1080],[true,1080,1920]]){
  const c=camera({studio:true})
  c.controls.hd.checked=hd
  c.video.videoWidth=w;c.video.videoHeight=h
  await c.preview()
  assert.equal(c.constraints.width.ideal,hd?1920:1280)
  assert.match(c.controls.label.textContent,/Mac · 128 × 32 Pixel .*64 × 16 LEDs/)
  assert.equal(c.constraints.height.ideal,hd?1080:720)
  assert.equal((await c.mac.status()).format,null)
  assert.ok(c.controls.msg.textContent.includes(w+' × '+h))
  const [,,cw,ch]=c.ui.area
  await c.controls.arm.onclick();await settle();await nextStudio(c);await nextStudio(c)
  assert.deepEqual((await c.mac.status()).format,{width:w,height:h,cropWidth:Math.round(cw),cropHeight:Math.round(ch),hd})
  assert.equal(c.controls.sample.hidden,false)
  assert.ok(c.controls.sample.textContent.includes(w+' × '+h))
  assert.equal(c.controls.sample.textContent.includes('Full HD nicht erreicht'),hd&&w===1280)
  assert.equal(c.calls.filter(x=>x.action==='poll41'&&x.length>0).length,1)
  assert.equal((await c.mac.status()).frames,0)
  await c.controls.revoke.onclick();await settle()
  assert.equal((await c.mac.status()).format,null)
  assert.equal(c.controls.sample.hidden,true)
 }
})

test('Bereitschaft zeigt Tempo der letzten Messung und warnt bei langsamer Kamera ohne die Kamera umzuschalten',async()=>{
 const c=camera({studio:true})
 c.controls.hd.checked=true
 c.video.videoWidth=1920;c.video.videoHeight=1080
 await c.preview();await c.controls.arm.onclick();await settle()
 for(const [delta,rate] of [[80,'12,5'],[40,'25,0']]){
  assert.equal(c.mac.control('/control/start/10'),200)
  await nextStudio(c)
  assert.equal(c.controls.sample.hidden,false)
  assert.match(c.controls.sample.textContent,/Full HD · 1920 × 1080/)
  assert.match(c.controls.label.textContent,/Mac · 128 × 32 Pixel/)
  for(let n=0;n*delta<=2400;n++)c.tick(n*delta)
  await settle()
  assert.equal(c.mac.control('/control/pause'),200)
  await nextStudio(c)
  assert.equal(c.ui.mode,'standby')
  assert.equal(c.controls.sample.hidden,false)
  assert.ok(c.controls.sample.textContent.includes('Full HD · 1920 × 1080'))
  assert.ok(c.controls.sample.textContent.includes('Zuletzt '+rate+' Bilder/s'))
  assert.equal(c.controls.sample.textContent.includes('Bewegungsschritte'),delta===80)
  assert.equal(c.track.stopped,false)
 }
 await c.controls.revoke.onclick();await settle()
})

test('Formatwechsel in der Vorschau aktualisiert die Auflösung und den Ausschnitt vor der Freigabe',async()=>{
 const c=camera({studio:true})
 c.controls.hd.checked=true
 await c.preview()
 assert.match(c.controls.msg.textContent,/1280 × 720/)
 c.video.videoWidth=1920;c.video.videoHeight=1080;c.video.onresize()
 assert.match(c.controls.msg.textContent,/1920 × 1080/)
 assert.match(c.controls.sample.textContent,/1498 × 374/)
 assert.equal((await c.mac.status()).format,null)
 await c.controls.arm.onclick();await settle();await nextStudio(c)
 assert.deepEqual((await c.mac.status()).format,{width:1920,height:1080,cropWidth:1498,cropHeight:374,hd:true})
 c.controls.revoke.onclick();await settle()
})
test('Ohne gültige private Kopplung keine Freigabe und kein Datenaustausch',()=>{
 for(const ip of ['203.0.113.1','172.32.0.0','192.168.01.4','192.168.0.256','127.0.0.1']){
  const c=camera({changeHash:ip+'/'+'0'.repeat(32)})
  assert.ok(c.controls.source.hidden)
  assert.equal(c.calls.length+c.opens,0)
 }
})
test('Vorschau öffnet nur nach Ping, Ausschnitt bleibt lokal und wird begrenzt',async()=>{
 const c=camera()
 assert.equal(c.calls.length+c.opens,0)
 await c.preview();assert.equal(c.ui.mode,'preview')
 c.controls.screen.onpointerdown({currentTarget:c.controls.screen,clientX:-400,clientY:1000})
 c.tick(0)
 const [x,y,w,h,dx,dy,dw,dh]=c.ctx.rect
 assert.ok(x>=0&&y>=0&&x+w<=1280&&y+h<=720)
 assert.deepEqual([dx,dy,dw,dh],[0,0,128,32])
 assert.deepEqual(c.sent,['ping'])
 c.controls.cancel.onclick()
 assert.ok(c.track.stopped)
 assert.equal(c.callbacks.size,0)
 assert.equal((await c.mac.status()).started,false)
})
test('WLAN nicht erreichbar oder Kamera verweigert',async()=>{
 for(const pingError of [false,true]){
  const c=camera({pingError,denied:true})
  await c.preview()
  assert.equal(c.opens,pingError?0:1)
  assert.equal(c.ui.mode,'idle')
  assert.equal(c.controls.fallback.hidden,!pingError)
  assert.deepEqual(c.calls.map(q=>q.action),['ping'])
 }
})
test('90 Sekunden bei 60 Hz mit Medienzeit, RGB, Restblock und genau einer Auswertung',async()=>{
 const c=camera()
 await c.start()
 await c.controls.start.onclick()
 c.tick(NaN);c.tick(5000);c.tick(5000);c.tick(4999)
 for(let i=1;i<=5400;i++){
  c.tick(5000+i*1000/60)
  if(i%60===0)await settle()
 }
 await settle()
 assert.equal(c.ui.mode,'idle')
 assert.equal(c.timers.size+c.callbacks.size,0)
 assert.equal(c.released,1)
 assert.equal(c.track.stopped,true)
 const status=await c.mac.status()
 assert.equal(status.frames,5401);assert.equal(status.duration,90000)
 assert.equal(status.bytes,5401*(RGB+8));assert.equal(status.saved,1)
 assert.equal(status.report,'Testbericht\nTestbericht');assert.equal(c.mac.reports.length,2)
 assert.equal(c.calls.length,184)
 assert.equal(c.calls.at(-2).length,RGB+8)
 const [session]=c.mac.sessions.values()
 const times=JSON.parse(c.mac.files.get(session.path+'/timestamps.json'))
 const chunks=c.mac.files.get(session.file)
 assert.equal(chunks.length,181)
 for(let i=0;i<times.length;i++){
  assert.ok(Math.abs(times[i]-i*1000/60)<1e-6)
  const block=chunks[Math.floor(i/30)],pos=(i%30)*RGB
  assert.deepEqual([...block.subarray(pos,pos+6)],[(i+1)%256,42,99,23,42,99])
 }
 assert.match(c.controls.msg.textContent,/5401 von 5401.*90\.0 s/)
})
test('Lokale Datei, RAF ohne Video-Callbacks, Ende vor Zeitlimit',async()=>{
 const c=camera({file:true,raf:true})
 await c.start()
 for(const ms of [33,33,66,100,133])c.tick(ms)
 await c.video.onended();await settle()
 assert.equal(c.opens,0)
 assert.equal((await c.mac.status()).frames,4)
 assert.deepEqual(c.revoked,['blob:fake'])
 assert.equal(c.callbacks.size,0)
})
test('Fehlende Quittung für Datenblock wird wiederholt, ohne doppelte Bilder',async()=>{
 let lost=false
 const c=camera({after({action}){if(!lost&&action.endsWith('/0')){lost=true;throw Error('Antwort verloren')}}})
 await c.start()
 for(let n=0;n<63;n++)c.tick(n*33)
 await c.controls.stop.onclick()
 assert.deepEqual(c.calls.map(q=>q.action.split('/').pop()),['ping','start','0','0','1','2','ende'])
 assert.equal((await c.mac.status()).frames,63)
 assert.equal(c.mac.reports.length,2)
})
test('Stopp, Tabwechsel, Formatwechsel, Zeitlimit und Kameraende schließen Quelle und Warteschlange',async()=>{
 for(const stop of [c=>c.controls.stop.onclick(),c=>c.hide(),c=>{c.video.videoHeight=640;c.video.onresize()},c=>[...c.timers.values()][0].fn(),c=>c.track.onended()]){
  const c=camera()
  await c.start()
  assert.equal([...c.timers.values()][0].ms,97000)
  c.tick(10);c.tick(60)
  stop(c);c.tick(100);c.controls.stop.onclick();await settle()
  assert.equal(c.ui.mode,'idle')
  assert.ok(c.track.stopped)
  assert.equal(c.callbacks.size+c.timers.size,0)
  assert.equal(c.released,1)
  const status=await c.mac.status()
  assert.equal(status.frames,2);assert.equal(status.saved,1)
 }
})
test('Tabwechsel in der Vorschau gibt Kamera frei',async()=>{
 const c=camera()
 await c.preview();c.hide();await settle()
 assert.equal(c.track.stopped,true)
 assert.equal(c.callbacks.size,0)
})
test('Fehlgeschlagener Dateistart lässt keine wartende Aufnahme am Mac',async()=>{
 const c=camera({file:true,playError:true})
 await c.preview();await c.controls.start.onclick();await settle()
 assert.equal(c.ui.mode,'idle')
 const status=await c.mac.status()
 assert.ok(!status.started||status.done,JSON.stringify(status))
})
test('Stopp vor erstem Bild meldet keine negative Dauer',async()=>{
 const c=camera()
 await c.start();await c.controls.stop.onclick()
 assert.doesNotMatch(c.controls.msg.textContent,/-0[.,]0 s/)
})
test('Bei Formatwechsel während der Startantwort kein alter Ausschnitt im neuen Bild',async()=>{
 const c=camera({after({action}){
  if(action==='start'){c.video.videoWidth=720;c.video.videoHeight=1280;c.video.onresize()}
 }})
 await c.preview();await c.controls.start.onclick();c.tick(0)
 if(c.ui.mode==='record'){
  const [x,y,w,h]=c.ctx.rect
  await c.controls.stop.onclick()
  assert.ok(x+w<=720&&y+h<=1280,'Ausschnitt '+[x,y,w,h]+' bei 720 × 1280')
 }
})
test('Ein Bild im neuen Format wird auch vor dem resize-Ereignis verworfen',async()=>{
 for(const studio of [true,false]){
  const c=camera({studio})
  if(studio){
   await c.preview();await c.controls.arm.onclick();await settle()
   assert.equal(c.mac.control('/control/start/10'),200)
   await nextStudio(c)
  }else await c.start()
  c.tick(0);c.tick(33)
  const lastDraw=c.ctx.rect
  c.video.videoWidth=720;c.video.videoHeight=1280
  c.tick(66);c.video.onresize();await settle()
  assert.equal(c.ctx.rect,lastDraw)
  assert.equal((await c.mac.status()).frames,2)
  assert.equal(c.ui.mode,'idle')
  assert.equal(c.track.stopped,true)
  assert.equal(c.callbacks.size+c.timers.size,0)
 }
})
test('Verlorene Antwort auf /ende wird ohne doppelte Auswertung wiederholt',async()=>{
 let lost=false
 const c=camera({after({action}){if(!lost&&action.endsWith('/ende')){lost=true;throw Error('Keine Quittung')}}})
 await c.start()
 for(let i=0;i<12;i++)c.tick(i*33)
 await c.controls.stop.onclick()
 assert.equal(c.mac.reports.length,2)
 assert.doesNotMatch(c.controls.msg.textContent,/Unvollständig/)
})
test('Aufnahme bleibt bei Kamerafreigabe im Hintergrund aus',async()=>{
 const c=camera()
 const opening=c.preview()
 c.hide()
 await opening
 assert.ok(!c.opens||c.track.stopped)
 assert.equal(c.ui.mode,'idle')
 assert.equal(c.callbacks.size,0)
})
test('Verbindungsausfall im zweiten Paket stoppt und meldet Teilmenge',async()=>{
 const c=camera({before({action}){if(action.endsWith('/1'))throw Error('offline')}})
 await c.start()
 for(let n=0;n<91;n++)c.tick(n*33)
 await settle()
 assert.equal(c.ui.mode,'idle')
 assert.ok(c.track.stopped)
 assert.deepEqual(c.calls.map(q=>q.action.split('/').pop()),['ping','start','0','1','1','ende'])
 assert.equal((await c.mac.status()).frames,30)
 assert.match(c.controls.msg.textContent,/Unvollständig.*30 von 91/)
})
test('Langsames WLAN begrenzt die Warteschlange und reiht das Ende hinter die Bilddaten',async()=>{
 const barrier=Promise.withResolvers()
 const c=camera({before({action}){if(action.endsWith('/0'))return barrier.promise}})
 await c.start()
 for(let n=0;n<1220;n++)c.tick(n*33)
 await settle()
 assert.equal(c.ui.mode,'stopping')
 assert.ok(c.track.stopped)
 assert.equal(c.calls.length,3)
 assert.equal((await c.mac.status()).frames,0)
 barrier.resolve()
 await settle()
 assert.equal(c.ui.mode,'idle')
 assert.equal((await c.mac.status()).frames,1201)
 assert.match(c.controls.msg.textContent,/WLAN zu langsam/)
 assert.ok(c.calls.at(-1).action.endsWith('/ende'))
})
test('WLAN-Seite, CORS-Vorprüfung und erneuter Start nach erstem Stopp',async()=>{
 const c=camera()
 const page=await c.mac.dispatch({url:c.mac.fallback,method:'GET'})
 assert.equal(page.body,html)
 const preflight=await c.mac.dispatch({url:c.mac.lan+c.mac.prefix+'start',method:'OPTIONS',origin:new URL(c.mac.online).origin})
 assert.equal(preflight.status,200)
 assert.equal(preflight.headers['Access-Control-Allow-Private-Network'],'true')
 assert.equal((await c.mac.status()).started,false)
 for(let run=1;run<=2;run++){
  await c.start()
  for(let n=0;n<run*10;n++)c.tick(n*33)
  await c.controls.stop.onclick()
  assert.equal((await c.mac.status()).frames,run*10)
  assert.equal((await c.mac.status()).saved,run)
 }
 assert.equal(c.mac.reports.length,4)
})
test('Startfehler vor der Sitzung stoppt die Kamera und überträgt keine Bilder',async()=>{
 const c=camera({before({action}){if(action==='start')throw Error('offline')}})
 await c.preview();await c.controls.start.onclick()
 assert.equal(c.ui.mode,'idle')
 assert.ok(c.track.stopped)
 assert.equal(c.callbacks.size+c.timers.size,0)
 assert.equal((await c.mac.status()).started,false)
})
test('Tab während der Startquittung verlassen, keine Aufnahme im Hintergrund',async()=>{
 const c=camera({after({action}){if(action==='start')c.hide()}})
 await c.preview();await c.controls.start.onclick();await settle()
 assert.equal(c.ui.mode,'idle')
 assert.ok(c.track.stopped)
 assert.equal(c.callbacks.size+c.timers.size,0)
 assert.equal((await c.mac.status()).frames,0)
})
test('Empfänger übernimmt bei doppelten oder ungültigen Zeiten keinen Teil des Blocks',async()=>{
 const mac=receiver()
 const post=async(action,data)=>mac.dispatch({url:mac.lan+mac.prefix+action,origin:new URL(mac.online).origin,data})
 const {body:id}=await post('start')
 const frame=t=>{const b=Buffer.alloc(RGB+8);b.writeDoubleLE(t);return b}
 assert.equal((await post(id+'/0',frame(0))).status,200)
 for(const t of [NaN,Infinity,-1,10,9]){
  assert.equal((await post(id+'/1',Buffer.concat([frame(10),frame(t)]))).status,422)
  assert.equal((await mac.status()).frames,1)
 }
 assert.equal((await post(id+'/1',Buffer.concat([frame(10),frame(20)]))).status,200)
 assert.equal((await mac.status()).duration,20)
 assert.equal(mac.files.get(mac.sessions.get(id).file).reduce((n,b)=>n+b.length,0),3*RGB)
})

async function nextStudio(c){
 const timer=[...c.timers].find(([key,t])=>t.ms===850)
 assert.ok(timer)
 c.timers.delete(timer[0])
 await timer[1].fn();await settle()
}
test('Steuerung nur am Mac nach Freigabe am Handy, Pause, Folgeaufnahme und Widerruf',async()=>{
 const c=camera({studio:true})
 await c.preview()
 assert.equal(c.controls.arm.hidden,false)
 assert.equal(c.controls.start.hidden,true)
 assert.equal(c.mac.control('/control/start/90'),403)
 await c.controls.arm.onclick();await settle()
 assert.equal(c.ui.mode,'standby')
 assert.equal(c.mac.control('/control/start/10'),200)
 await nextStudio(c)
 assert.equal(c.ui.mode,'record')
 for(let j=0;j<93;j++)c.tick(j*33)
 assert.equal(c.mac.control('/control/pause'),200)
 await nextStudio(c)
 assert.equal(c.ui.mode,'standby')
 assert.equal(c.track.stopped,false)
 assert.equal((await c.mac.status()).frames,93)
 assert.equal(c.mac.control('/control/start/5'),200)
 await nextStudio(c)
 assert.equal(c.ui.mode,'record')
 for(let j=0;j<180;j++){c.tick(10000+j*33);if(j%30===0)await settle()}
 await settle()
 assert.equal(c.ui.mode,'standby')
 assert.equal((await c.mac.status()).saved,2)
 await nextStudio(c)
 assert.equal(c.ui.mode,'standby')
 assert.equal(c.mac.control('/control/end'),200)
 await nextStudio(c)
 assert.equal(c.ui.mode,'idle')
 assert.equal(c.track.stopped,true)
 assert.equal(c.mac.control('/control/start/90'),403)
})
test('Steuerung endet beim Tabwechsel, Widerruf oder Bildformatwechsel',async()=>{
 for(const end of [c=>c.hide(),c=>c.controls.revoke.onclick(),c=>{c.video.videoWidth=640;c.video.onresize()}]){
  const c=camera({studio:true})
  await c.preview();await c.controls.arm.onclick();await settle()
  c.mac.control('/control/start/10')
  await nextStudio(c)
  for(let n=0;n<40;n++)c.tick(n*33)
  end(c);await settle()
  assert.equal(c.ui.mode,'idle');assert.equal(c.track.stopped,true)
  assert.equal((await c.mac.status()).armed,false)
  assert.equal((await c.mac.status()).frames,40)
  assert.equal(c.timers.size+c.callbacks.size,0)
 }
})

test('Mac kann die Kamera trotz blockiertem Restpaket beenden',async()=>{
 const barrier=Promise.withResolvers()
 const c=camera({studio:true,before({action}){if(action.endsWith('/0'))return barrier.promise}})
 await c.preview();await c.controls.arm.onclick();await settle()
 assert.equal(c.mac.control('/control/start/10'),200)
 await nextStudio(c)
 for(let n=0;n<12;n++)c.tick(n*33)
 assert.equal(c.mac.control('/control/pause'),200)
 await nextStudio(c)
 assert.equal(c.ui.mode,'stopping')
 assert.equal(c.mac.control('/control/end'),200)
 await nextStudio(c)
 assert.equal(c.track.stopped,true)
 assert.equal(c.callbacks.size,0)
 assert.equal(c.ui.mode,'stopping')
 barrier.resolve();await settle()
 assert.equal(c.ui.mode,'idle')
 assert.equal((await c.mac.status()).frames,12)
 assert.equal((await c.mac.status()).reason,'revoked')
 assert.equal(c.timers.size,0)
})

test('Unmittelbare Pause vor der Startantwort erhält die Freigabe und wartet auf neuen Start',async()=>{
 let cancel=true
 const c=camera({studio:true,before({action}){
  if(action==='start'&&cancel){cancel=false;assert.equal(c.mac.control('/control/pause'),200)}
 }})
 await c.preview();await c.controls.arm.onclick();await settle()
 assert.equal(c.mac.control('/control/start/10'),200)
 await nextStudio(c);await nextStudio(c)
 assert.equal(c.ui.mode,'standby')
 assert.equal(c.track.stopped,false)
 assert.equal((await c.mac.status()).armed,true)
 assert.equal(c.mac.control('/control/start/10'),200)
 await nextStudio(c)
 assert.equal(c.ui.mode,'record')
 c.controls.revoke.onclick();await settle()
 assert.equal(c.track.stopped,true)
})

test('Mac stoppt nach Annahme des Starts, aber vor Eintreffen der Startantwort am Handy',async()=>{
 for(const stop of ['pause','end']){
  let first=true
  const c=camera({studio:true,after({action}){
   if(first&&action==='start'){first=false;assert.equal(c.mac.control('/control/'+stop),200)}
  }})
  await c.preview();await c.controls.arm.onclick();await settle()
  assert.equal(c.mac.control('/control/start/15'),200)
  await nextStudio(c)
  for(let i=0;i<20;i++)c.tick(i*33)
  await settle()
  const status=await c.mac.status()
  assert.equal(status.done,true)
  assert.equal(status.frames,0)
  assert.equal(status.expectedFrames,0)
  assert.equal(status.reason,stop==='end'?'revoked':'paused')
  assert.equal(status.armed,stop==='pause')
  assert.equal(c.track.stopped,stop==='end')
  assert.equal(c.ui.mode,stop==='pause'?'standby':'idle')
  assert.ok(!c.sent.some(path=>path.endsWith('/0')))
  if(stop==='pause'){
   assert.equal(c.mac.control('/control/start/10'),200)
   await nextStudio(c)
   assert.equal(c.ui.mode,'record')
   c.controls.revoke.onclick();await settle()
  }
  assert.equal(c.callbacks.size+c.timers.size,0)
 }
})
test('Ohne bestätigten Start oder nach Widerruf während der Rückfrage bleibt das erste Bild gesperrt',async()=>{
 for(const offline of [false,true]){
  let accepted=false
  const c=camera({studio:true,after({action}){
   if(action==='start')accepted=true
   if(accepted&&action==='poll41'){
    if(offline)throw Error('Keine Antwort vom Mac')
    c.controls.revoke.onclick()
   }
  }})
  await c.preview();await c.controls.arm.onclick();await settle()
  assert.equal(c.mac.control('/control/start/10'),200)
  await nextStudio(c);c.tick(0);await settle()
  const status=await c.mac.status()
  assert.equal(status.armed,false)
  assert.equal(status.done,true)
  assert.equal(status.frames,0)
  assert.equal(status.reason,'revoked')
  assert.equal(c.track.stopped,true)
  assert.equal(c.ui.mode,'idle')
  assert.equal(c.callbacks.size+c.timers.size,0)
 }
})
test('Abgelehnte zweite Freigabe beendet nicht die erste',async()=>{
 const c=camera({studio:true})
 const r=await c.mac.dispatch({url:c.mac.lan+c.mac.prefix+'arm',origin:new URL(c.mac.online).origin})
 assert.equal(r.status,200)
 await c.preview();await c.controls.arm.onclick();await settle()
 assert.equal(c.ui.mode,'idle')
 assert.ok(!c.sent.includes('disarm'))
 assert.ok(c.track.stopped)
 assert.equal((await c.mac.status()).armed,true)
})

test('Rückstau und Teilmenge werden auch auf dem Mac als unvollständig erkannt',async()=>{
 const c=camera({studio:true,before({action}){if(action.endsWith('/1'))throw Object.assign(Error('Paket zu groß'),{status:413})}})
 await c.preview();await c.controls.arm.onclick();await settle()
 c.mac.control('/control/start/10');await nextStudio(c)
 for(let n=0;n<95;n++)c.tick(n*33)
 await settle()
 assert.equal(c.ui.mode,'idle')
 assert.equal(c.calls.filter(call=>call.action.endsWith('/1')).length,1)
 const status=await c.mac.status()
 assert.equal(status.frames,30)
 assert.equal(status.incomplete,true)
 assert.equal(status.expectedFrames,95)
 assert.equal(status.reason,'error')
 assert.equal(c.track.stopped,true)
})

test('Einzelmessung bleibt nach fehlender Mac-Steuerung auswählbar',async()=>{
 const c=camera()
 await c.controls.long.onclick()
 assert.equal(c.ui.mode,'idle')
 assert.equal(c.controls.cam.hidden,false)
 await c.controls.cam.onclick()
 assert.equal(c.ui.mode,'preview')
 assert.match(c.controls.sample.textContent,/Quellbild/)
 c.controls.cancel.onclick()
 assert.equal(c.controls.sample.hidden,true)
})
test('Messreihe braucht einen neuen Tab mit Reihensteuerung und lässt sich am Handy stoppen',async()=>{
 for(const during of [true,false]){
  const c=camera({studio:true})
  await c.preview();await c.controls.arm.onclick();await settle()
  assert.equal(c.controls.series.hidden,true)
  assert.notEqual(c.mac.control('/control/series'),200)
  await nextStudio(c)
  assert.equal(c.sent.at(-1),'poll41')
  assert.equal(c.mac.control('/control/series'),200)
  await nextStudio(c)
  assert.equal(c.ui.mode,'record')
  assert.equal(c.controls.series.hidden,false)
  assert.ok(c.controls.stop.textContent.includes('Reihe'))
  for(let i=0;i<32;i++)c.tick(i*33)
  await settle()
  if(during)await c.controls.stop.onclick()
  else{
   c.tick(45030);await settle();await nextStudio(c)
   assert.equal(c.ui.mode,'standby')
   assert.equal(c.controls.stopSeries.hidden,false)
   assert.match(c.controls.series.textContent,/Noch 2/)
   await c.controls.stopSeries.onclick()
  }
  await settle()
  assert.equal((await c.mac.status()).series,null)
  assert.equal(c.controls.series.hidden,true)
  assert.equal(c.controls.stopSeries.hidden,true)
  assert.equal(c.ui.mode,'standby')
  assert.equal(c.track.stopped,false)
  assert.equal(c.mac.control('/control/start/10'),200)
  await nextStudio(c)
  assert.equal(c.ui.mode,'record')
  assert.equal(c.controls.stop.textContent,'Messung pausieren')
  c.controls.revoke.onclick();await settle()
  assert.equal(c.track.stopped,true)
 }
})
