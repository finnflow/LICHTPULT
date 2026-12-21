'use strict'
// Standalone VM. No listening socket, real sessions, pairing file or subprocess.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../server/kamera/studio/empfang.cjs'),'utf8')
const cut=source.indexOf('const servers=')
assert.ok(cut>0)
const frame=12296
function block(n,start=0,step=25){
 const buf=Buffer.alloc(frame*n)
 for(let i=0;i<n;i++)buf.writeDoubleLE(start+i*step,frame*i)
 return buf
}
function studio(){
 const files=new Map(),reports=[]
 let now=1e6,space=5000000000,nonce=0,address='192.168.10.11',report='Auswertung',error=null
 const disk={
  existsSync:p=>files.has(p),statfsSync(){if(space===null)throw Error('Disk');return {bavail:space,bsize:1}},
  mkdirSync(){},writeFileSync(p,data){files.set(p,data)},readFileSync:p=>files.get(p),
  appendFileSync(p,data){files.set(p,Number(files.get(p))+data.length)},
  renameSync(p,d){files.set(d,files.get(p));files.delete(p)}
 }
 const mocks={
  'node:http':{},'node:fs':disk,'node:os':{networkInterfaces:()=>({en0:[{address:'192.168.10.8',family:'IPv4'}]})},
  'node:crypto':{createHash:require('node:crypto').createHash,randomBytes:n=>Buffer.alloc(n,++nonce)},
  'node:zlib':require('node:zlib'),'node:path':path,
  'node:child_process':{execFile(exe,args,opt,cb){reports.push(args);cb(error,report)}}
 }
 const r=vm.runInNewContext(source.slice(0,cut)+
  '\n;({dashboard,prefix,site,refresh,closeGrant,local,ip,port,setUsed:x=>used=x,mac:handler(true),phone:handler(false)})',{
  __dirname:'/vm',process:{env:{},execPath:'/vm/node'},Buffer,Date:{now:()=>now},
  require(name){
   if(name.endsWith('/vendor/QRCode'))return class QR{addData(){} make(){} getModuleCount(){return 0}}
   if(!Object.hasOwn(mocks,name))throw Error('Unerwartetes Modul '+name)
   return mocks[name]
  }
 },{filename:'studio/empfang.cjs'})
 async function request(url,body='',method='POST',duringRead,customHeaders){
  const mac=url.startsWith('/'),host=(mac?r.local:r.ip)+':'+r.port
  const data=Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body))
  const headers={host,origin:mac?'http://'+host:r.site,'content-length':String(data.length),'x-lichtpult':'1',...customHeaders}
  const req={method,url:mac?url:r.prefix+url,headers,socket:{remoteAddress:mac?r.local:address},
   async *[Symbol.asyncIterator](){
    yield data.subarray(0,3)
    if(duringRead)await duringRead()
    yield data.subarray(3)
   }}
  const res={headers:{},setHeader(k,v){this.headers[k]=v},writeHead(s){this.status=s;this.headersSent=true},end(b){this.body=b}}
  await (mac?r.mac:r.phone)(req,res)
  return res
 }
 const status=async()=>JSON.parse((await request('/status','','GET')).body)
 const poll=async()=>JSON.parse((await request('poll')).body)
 const poll41=async()=>JSON.parse(await expect(200,'poll41'))
 async function wait(ms){
  while(ms>0){
   const step=Math.min(ms,2500)
   now+=step;ms-=step
   await poll41()
  }
 }
 async function beginSeries(){
  await expect(200,'arm')
  assert.equal((await poll()).supportsSeries,true)
  await poll41()
  await expect(200,'/control/series')
  return claim()
 }
 async function claim(){
  const cmd=await poll41()
  assert.equal(cmd.action,'start');assert.equal(cmd.seconds,45)
  return expect(200,'start',{version:cmd.version})
 }
 async function complete(id,ms=45000,reason='complete',frames=91){
  await wait(ms)
  await expect(200,id+'/0',block(91,0,500))
  await expect(200,id+'/ende',{frames,reason})
 }
 async function expect(code,...args){const res=await request(...args);assert.equal(res.status,code,args[0]);return res.body}
 async function start(seconds=15,legacy=false){
  await expect(200,'/control/start/'+seconds)
  const {version}=await poll()
  return expect(200,'start',legacy?'':{version})
 }
 return {...r,request,status,poll,poll41,wait,beginSeries,claim,complete,expect,start,reports,advance:t=>now+=t,space:x=>space=x,
  address:x=>address=x,output:(text,e)=>{report=text;error=e},
  info:id=>JSON.parse(files.get('/vm/aufnahmen/'+id+'/abschluss.json'))}
}
test('Freigabe ist ausschließlich, Versionsprüfung vor dem Anlegen, CORS und Mac-Grenze bleiben erhalten',async()=>{
 const s=studio()
 const cors=await s.request('start','','OPTIONS')
 assert.equal(cors.headers['Access-Control-Allow-Origin'],s.site)
 assert.equal(cors.headers['Access-Control-Allow-Private-Network'],'true')
 await s.expect(403,'arm','','POST',null,{origin:'https://example.net'})
 await s.expect(403,'/control/start/15','','POST',null,{'x-lichtpult':''})
 await s.expect(200,'arm')
 const cmd=await s.poll()
 assert.equal(cmd.protocol,2)
 await s.expect(409,'arm')
 assert.equal((await s.poll()).version,cmd.version)
 await s.expect(200,'/control/start/15')
 const {version}=await s.poll()
 for(const bad of ['{','null',{},[],{version:-1},{version:1.5},{version,extra:0}])await s.expect(400,'start',bad)
 await s.expect(413,'start',' '.repeat(257))
 await s.expect(409,'start',{version:cmd.version})
 assert.equal((await s.status()).started,false)
 const id=await s.expect(200,'start',{version})
 assert.equal(await s.expect(200,'start',{version}),id)
 assert.equal((await s.status()).remainingSessions,95)
 await s.expect(409,'arm')
 assert.equal((await s.poll()).action,'start')
})
test('Verspäteter Start nach Pause und neuer Anforderung erzeugt keine Sitzung',async()=>{
 const s=studio()
 await s.expect(200,'arm')
 await s.expect(200,'/control/start/5')
 const {version}=await s.poll()
 await s.expect(409,'start',{version},'POST',async()=>{
  await s.expect(200,'/control/pause')
  await s.expect(200,'/control/start/5')
 })
 assert.equal((await s.status()).started,false)
 s.advance(10000)
 assert.equal((await s.poll()).action,'pause')
 await s.start()
})
test('Pause erlaubt Restbilder genau einmal, Fehlmenge bleibt sichtbar, Ende idempotent',async()=>{
 const s=studio()
 await s.expect(200,'arm')
 const id=await s.start()
 await s.expect(200,id+'/0',block(10))
 await s.expect(200,'/control/pause')
 const a=await s.status()
 assert.equal(a.finishing,true);assert.equal(a.finishSeconds,15);assert.equal(a.start15,409)
 await s.expect(409,'/control/start/5')
 await s.expect(200,id+'/1',block(10,250))
 await s.expect(200,id+'/1',block(10,250))
 for(const bad of ['[]',{frames:2.5,reason:'complete'},{frames:-1,reason:'paused'},{frames:22,reason:'unknown'},{}])
  await s.expect(400,id+'/ende',bad)
 const data={frames:23,reason:'paused'}
 await s.expect(200,id+'/ende',data);await s.expect(200,id+'/ende',data)
 await s.expect(409,id+'/ende',{...data,frames:20})
 assert.equal(s.reports.length,1)
 const b=await s.status()
 assert.equal(b.finishing,false);assert.equal(b.start15,200)
 assert.equal(b.incomplete,true);assert.match(b.report,/Unvollständige Aufnahme.*20 von 23.*\n\nAuswertung/)
 assert.deepEqual(s.info(id),{expectedFrames:23,receivedFrames:20,incomplete:true,reason:'paused'})
 const id2=await s.start(5,true)
 await s.expect(409,id+'/2',block(1,600))
 await s.expect(200,id2+'/0',block(6))
 await s.expect(200,id2+'/ende')
 assert.deepEqual(s.info(id2),{expectedFrames:null,receivedFrames:6,incomplete:false,reason:'legacy'})
})
test('Fester Nachlauf ab automatischem Stopp, selbst bei verspäteter Prüfung und offenem Upload',async()=>{
 const s=studio()
 await s.expect(200,'arm')
 const id=await s.start(5)
 await s.expect(200,id+'/0',block(6))
 s.advance(11000);assert.equal((await s.poll()).action,'pause')
 assert.equal((await s.status()).finishSeconds,9)
 await s.expect(200,'/control/pause')
 s.advance(8999)
 await s.expect(410,id+'/1',block(1,175),'POST',()=>s.advance(1))
 await s.expect(410,id+'/ende')
 assert.deepEqual(s.info(id),{expectedFrames:null,receivedFrames:6,incomplete:true,reason:'timeout'})
 assert.equal((await s.status()).start15,200)
 assert.equal(s.reports.length,1)
 assert.notEqual(await s.start(5),id)
})
test('Widerruf schließt die Freigabe sofort, Restpakete sind zeitlich und im Umfang begrenzt',async()=>{
 const s=studio()
 await s.expect(200,'arm')
 const id=await s.start(90)
 await s.expect(200,'disarm')
 const a=await s.status()
 assert.equal(a.armed,false);assert.equal(a.action,'end');assert.equal(a.finishing,true)
 await s.expect(403,'/control/start/5');await s.expect(403,'start');await s.expect(409,'arm')
 await s.expect(422,id+'/0',block(2,0,3501))
 for(let i=0;i<11;i++)await s.expect(200,id+'/'+i,block(120,i*120,1))
 await s.expect(413,id+'/11',block(2,1320,1))
 await s.expect(200,id+'/ende',{frames:1320,reason:'revoked'})
 assert.equal((await s.status()).armed,false)
 await s.expect(200,'arm')
 await s.expect(409,id+'/ende',{frames:1320,reason:'revoked'})
 assert.equal((await s.status()).armed,true)
})
test('Verwaiste Sitzung ohne Bilder endet auch ohne Handy und ohne Mac-Abfrage',async()=>{
 const s=studio()
 await s.expect(200,'arm')
 const id=await s.start(90)
 s.advance(27000);s.refresh()
 assert.deepEqual(s.info(id),{expectedFrames:null,receivedFrames:0,incomplete:true,reason:'timeout'})
 assert.equal(s.reports.length,0)
 await s.expect(403,'/control/start/5')
 await s.expect(200,'arm')
 const ok=await s.start(5)
 await s.expect(200,ok+'/0',block(7))
 await s.expect(200,ok+'/ende',{frames:7,reason:'error'})
 assert.equal(s.info(ok).incomplete,true)
})
test('Freier Platz und Restbudget werden vor Start und beim Empfang erneut geprüft',async()=>{
 const s=studio()
 await s.expect(200,'arm')
 s.space(100000000)
 const a=await s.status()
 assert.equal(a.remainingBytes,2000000000);assert.equal(a.freeBytes,100000000);assert.equal(a.availableBytes,36000000)
 assert.equal(a.start15,200);assert.equal(a.start90,507)
 await s.expect(507,'/control/start/90')
 await s.expect(200,'/control/start/15')
 s.space(null);await s.expect(507,'start')
 assert.equal((await s.status()).action,'pause')
 s.space(500000000)
 s.setUsed(1970000000)
 await s.expect(429,'/control/start/90')
 const id=await s.start()
 s.space(64000000);await s.expect(507,id+'/0',block(12))
 s.space(90000000);await s.expect(200,id+'/0',block(12))
 assert.equal((await s.status()).remainingBytes,30000000-12*frame)
 await s.expect(200,id+'/ende',{frames:12,reason:'complete'})
 assert.equal(s.info(id).incomplete,false)
})
test('Nur ein ausdrücklicher Mac-Befehl startet die Reihe für eine aktuelle Freigabe mit poll41',async()=>{
 const s=studio()
 await s.expect(403,'/control/series')
 await s.expect(200,'arm')
 assert.equal((await s.poll()).supportsSeries,true)
 await s.expect(412,'/control/series')
 await s.wait(605000)
 const a=await s.status()
 assert.equal(a.series,null);assert.equal(a.started,false);assert.equal(a.seriesStart,200)
 await s.expect(409,'/control/series','','POST',null,{'x-lichtpult-version':String(a.version-1)})
 await s.expect(200,'/control/series','','POST',null,{'x-lichtpult-version':String(a.version)})
 await s.expect(409,'/control/series')
 await s.expect(409,'/control/start/15')
 await s.expect(409,'start') // no explicit command version
 assert.equal((await s.status()).series,null)
})
test('Genau drei Termine in 10-Minuten-Abständen, Abschluss kurz vor der Sollzeit und automatische Pause',async()=>{
 const s=studio(),first=await s.beginSeries()
 assert.deepEqual((await s.status()).series,{left:2,nextIn:600})
 await s.complete(first,44990)
 assert.equal((await s.status()).action,'pause')
 assert.deepEqual((await s.poll41()).series,{left:2,nextIn:556})
 await s.expect(409,'/control/start/90')
 await s.wait(555009)
 assert.equal((await s.poll41()).action,'pause')
 await s.wait(1)
 const second=await s.claim()
 assert.deepEqual((await s.status()).series,{left:1,nextIn:600})
 await s.wait(45000)
 const natural=await s.poll41()
 assert.equal(natural.action,'pause');assert.equal(natural.automatic,true)
 await s.complete(second,1400)
 assert.equal((await s.poll41()).automatic,false)
 await s.wait(553600)
 const third=await s.claim()
 assert.deepEqual((await s.status()).series,{left:0,nextIn:null})
 await s.complete(third)
 assert.equal((await s.poll41()).series,null)
 await s.wait(600000)
 const last=await s.status()
 assert.equal(last.saved,3);assert.equal(last.action,'pause');assert.equal(last.series,null)
 assert.equal(last.start15,200);assert.equal(s.reports.length,3)
})
test('Mac und Handy können sowohl einen laufenden Termin als auch die Wartezeit endgültig beenden',async()=>{
 for(const cmd of ['/control/pause','pause','/control/end','disarm']){
  for(const running of [true,false]){
   const s=studio(),id=await s.beginSeries()
   if(!running)await s.complete(id)
   await s.expect(200,cmd)
   assert.equal((await s.status()).series,null)
   if(running)await s.expect(200,id+'/ende',{frames:0,reason:'paused'})
   const released=cmd==='/control/end'||cmd==='disarm'
   assert.equal((await s.status()).armed,!released)
   if(released){
    await s.expect(200,'arm')
    await s.expect(412,'/control/series')
   }
   await s.wait(601000)
   assert.equal((await s.poll41()).action,'pause')
   assert.equal((await s.status()).series,null)
  }
 }
})
test('Veraltete oder ausbleibende Meldungen, falsche Geräte und verpasste Starts lösen keine Ersatzmessung aus',async()=>{
 const s=studio(),id=await s.beginSeries()
 s.address('192.168.10.12')
 await s.expect(403,'poll41')
 await s.expect(403,id+'/0',block(10))
 s.advance(3001);s.refresh()
 assert.equal((await s.status()).series,null)
 s.address('192.168.10.11')
 await s.expect(200,id+'/ende',{frames:0,reason:'paused'})
 await s.poll41()
 await s.expect(200,'/control/series')
 await s.wait(10000) // handset didn't request a session ID
 assert.equal((await s.status()).series,null)
 await s.expect(200,'/control/series')
 assert.equal((await s.poll()).series,null)
 await s.wait(601000)
 assert.equal((await s.status()).action,'pause')
})
test('Bei Abbruch, Datenfehler, fehlendem Ende oder zu kurzer Aufnahme folgt kein weiterer Start',async()=>{
 for(const reason of ['paused','error','missing','legacy','short','mismatch','invalid','analysis']){
  const s=studio(),id=await s.beginSeries()
  await s.wait(45000)
  if(reason==='analysis')s.output('',Error('Auswertung'))
  if(reason==='invalid')await s.expect(422,id+'/0',block(2,0,0))
  else{
   await s.expect(200,id+'/0',block(91,0,reason==='short'?100:500))
   if(reason==='missing')await s.wait(15000)
   else await s.expect(200,id+'/ende',reason==='legacy'?'':{
    frames:reason==='mismatch'?100:91,
    reason:reason==='paused'||reason==='error'?reason:'complete'
   })
  }
  assert.equal((await s.status()).series,null,reason)
  assert.equal((await s.poll41()).action,'pause')
 }
})
test('Budget für alle Termine wird auch während der Wartezeit überprüft',async()=>{
 const s=studio()
 await s.expect(200,'arm');await s.poll41()
 s.space(200000000)
 await s.expect(507,'/control/series')
 s.space(400000000);s.setUsed(1850000000)
 await s.expect(429,'/control/series')
 s.setUsed(0)
 await s.expect(200,'/control/series')
 const id=await s.claim()
 await s.complete(id)
 s.space(150000000)
 assert.equal((await s.status()).series,null)
 s.space(400000000);await s.wait(600000)
 assert.equal((await s.status()).action,'pause')
})
test('Hinweis auf eine Teilaufnahme erscheint auch nach der Auswertung genau einmal',async()=>{
 const s=studio()
 await s.expect(200,'arm')
 const id=await s.start()
 s.output('Unvollständige Aufnahme. Die Auswertung umfasst 7 von 8 Bilder.')
 await s.expect(200,id+'/0',block(7))
 await s.expect(200,id+'/ende',{frames:8,reason:'error'})
 assert.equal((await s.status()).report.match(/Unvollständige Aufnahme/g).length,1)
})
test('Herunterfahren beendet Freigabe und Serie, ein noch offener Upload bleibt als Teilaufnahme erhalten',async()=>{
 const s=studio(),id=await s.beginSeries()
 await s.expect(200,id+'/0',block(14))
 s.closeGrant()
 const a=await s.status()
 assert.equal(a.series,null);assert.equal(a.action,'end');assert.equal(a.armed,false)
 assert.equal(s.info(id).incomplete,true)
 assert.equal(s.info(id).receivedFrames,14)
 await s.expect(403,'/control/series')
})
test('Mac-Bedienung sperrt überlappende Aufnahmen sofort und zeigt den verfügbaren Speicher',async()=>{
 const s=studio()
 const buttons=[...s.dashboard.matchAll(/<button data-cmd="([^"]+)"/g)].map(m=>({dataset:{cmd:m[1]},disabled:true}))
 const controls=Object.fromEntries(buttons.map(b=>[b.dataset.cmd,b])),fields={}
 const settle=()=>new Promise(resolve=>setImmediate(resolve))
 let refresh
 vm.runInNewContext(s.dashboard.match(/<script>([\s\S]+?)<\/script>/)[1],{
  document:{querySelectorAll:()=>buttons,getElementById:id=>fields[id]??={}},
  setInterval(fn){refresh=fn},
  async fetch(url,opt){
   const headers=Object.fromEntries(Object.entries(opt.headers||{}).map(([k,v])=>[k.toLowerCase(),v]))
   const r=await s.request(url,'',opt.method||'GET',null,headers)
   return {ok:r.status===200,status:r.status,json:async()=>JSON.parse(r.body)}
  }
 })
 await settle()
 const disabled=(...names)=>names.map(n=>controls[n].disabled)
 const check=values=>assert.deepEqual(disabled('start/15','start/90','pause','end'),values)
 check([true,true,true,true])
 await s.expect(200,'arm')
 s.space(100000000);await refresh()
 check([false,true,true,false])
 assert.match(fields.space.textContent,/MB Restbudget.*100 MB frei/)
 const first=controls['start/15'].onclick()
 check([true,true,true,true])
 await first;await settle()
 check([true,true,false,false])
 const id=await s.expect(200,'start')
 await controls.pause.onclick();await settle()
 check([true,true,true,false])
 assert.match(fields.state.textContent,/Abschluss/)
 await s.expect(200,id+'/ende',{frames:3,reason:'paused'})
 await refresh()
 assert.match(fields.count.textContent,/Unvollständig.*0 von 3/)
 check([false,true,true,false])
 await controls.end.onclick();await settle()
 check([true,true,true,true])
 s.space(400000000)
 await s.expect(200,'arm')
 await refresh()
 assert.equal(controls.series.disabled,true)
 await s.poll41();await refresh()
 assert.equal(controls.series.disabled,false)
 await controls.series.onclick();await settle()
 const sample=await s.claim()
 await s.complete(sample)
 await refresh()
 assert.match(fields.series.textContent,/2 weitere Messungen.*9 min 15 s/)
 assert.equal(controls.series.disabled,true)
 check([true,true,false,false])
 assert.equal(controls.pause.textContent,'Serie stoppen')
 await controls.pause.onclick();await settle()
 assert.equal(fields.series.textContent,'')
 assert.equal((await s.status()).series,null)
})
