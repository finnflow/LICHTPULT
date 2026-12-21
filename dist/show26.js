'use strict'
// One timer, one outstanding upload. Replan from local time after sleep.
function createShow26(panel,onUpdate){
 let run=null
 const waits=[5000,15000,45000]
 function report(r,message,error=false){
  if(message!==undefined)r.message=message
  const active=run===r
  onUpdate({active,demo:r.demo,writing:active&&r.writing,stopping:active&&r.stopping,
   clip:r.clip,modeId:r.mode.id,remaining:active?Math.max(0,r.due-Date.now()):0,
   hold:r.hold,count:r.count,message:r.message,wake:!!r.lock,error})
 }
 async function release(lock){try{await lock?.release()}catch{}}
 async function awake(r){
  if(r.demo||r.lock||r.locking||r.stopping||document.hidden||!navigator.wakeLock)return
  r.locking=true
  try{
   const lock=await navigator.wakeLock.request('screen')
   if(run!==r||r.stopping||document.hidden){release(lock);return}
   r.lock=lock
   lock.addEventListener('release',()=>{
    if(run===r&&r.lock===lock){r.lock=null;report(r)}
   })
   report(r)
  }catch{}finally{r.locking=false}
 }
 function finish(r,message,error=false){
  if(run!==r)return
  run=null;clearTimeout(r.timer)
  release(r.lock);r.lock=null
  report(r,message,error)
  r.done()
 }
 function fail(r,error){
  const hint=r.current?.clock?' Bitte die Uhr durch ein Motiv ersetzen.':''
  finish(r,(error?.message||'Show unterbrochen.')+hint,true)
 }
 function schedule(r){
  clearTimeout(r.timer)
  if(run!==r||r.stopping)return
  r.timer=setTimeout(()=>step(r),Math.min(1000,Math.max(120,r.due-Date.now())))
  report(r)
 }
 function retry(r,err){
  if(!panel.selected||r.failures>=waits.length)return fail(r,err)
  r.hold=waits[r.failures++];r.due=Date.now()+r.hold
  r.message='Verbindung verloren · Neuer Versuch '+r.failures+' von '+waits.length
 }
 function fresh(shot,minute){
  if(!shot.clock)return true
  const now=Date.now()
  return !document.hidden&&minute===Math.floor(now/60000)&&
   time25(now)===shot.clock&&new Date(now).getSeconds()<38
 }
 function show(r,clip,now){
  const shot=clip.shot
  r.current=shot;r.clip=clip;r.count++;r.failures=0
  r.hold=r.demo?(shot.clock?3600:6000):shot.hold
  r.due=now+r.hold
  if(shot.clock){
   r.lastClock=Math.floor(now/60000);r.demoClock=r.index
  }else{
   r.lastArt=now;r.lastGood=clip
   r.recent=recent25(r.recent,shot.pick);r.index++
  }
 }
 async function settle(r){
  // The panel loops its last GIF. Avoid leaving a frozen timestamp on stop.
  if(!r.demo&&r.current?.clock&&r.lastGood){
   if(!panel.selected)return fail(r,Error('Schild getrennt.'))
   r.writing=true;report(r,'Letztes Motiv wird wiederhergestellt …')
   try{
    await panel.send({...r.lastGood,beforeStart:()=>run===r})
    r.clip=r.lastGood
   }catch(err){fail(r,err);return}
  }
  finish(r,r.demo?'Vorschau beendet.':r.clip?'Show beendet · Letztes Motiv bleibt auf dem Schild.':'Show beendet.')
 }
 function stop(){
  const r=run
  if(!r)return Promise.resolve()
  if(!r.stopping){
   clearTimeout(r.timer);r.stopping=true
   if(r.writing)report(r,'Show wird beendet …')
   else settle(r)
  }
  return r.stopped
 }
 async function step(r,action='timer'){
  if(run!==r||r.stopping||r.writing)return
  clearTimeout(r.timer)
  const now=Date.now(),first=action==='start'
  if(!r.demo&&!first){
   // A timer may reconnect the previously selected device, never open a picker.
   if(!panel.selected)return fail(r,Error('Schild getrennt. Bitte erneut verbinden.'))
   if(!panel.connected&&!r.failures){
    retry(r,Error('Schild nicht erreichbar.'));schedule(r);return
   }
  }
  if(r.due-now>r.hold+2000)r.due=now
  const clockAllowed=r.clock&&!r.failures&&action==='timer'&&
   (r.demo?now>=r.due:!document.hidden&&!(r.transfer>22000))
  const special=clockAllowed?occasion25(r,now):null
  const expired=!r.demo&&r.current?.clock&&!r.failures&&
   (document.hidden||Math.floor(now/60000)!==r.lastClock)
  if(action==='timer'&&!expired&&!special&&now<r.due){schedule(r);return}
  r.writing=true
  try{
   if(first&&!r.demo&&!panel.selected){
    // Within the user's start gesture, before any asynchronous work.
    const request=panel.connect()
    report(r,'Schild auswählen …')
    await request
    if(run!==r||r.stopping)return
    r.start=Date.now()
   }
   // A previous connection attempt might have failed before the first frame.
   if(!r.count)awake(r)
   report(r,r.demo?'Vorschau im Zeitraffer':'Motiv wird übertragen …')
   const at=Date.now(),minute=Math.floor(at/60000)
   const shot=special||score25(r,at)
   const clip=clip25(shot,r.power)
   if(!r.demo){
    if(!panel.selected)throw Error('Schild getrennt. Bitte erneut verbinden.')
    const result=await panel.send({...clip,beforeStart:()=>run===r&&!r.stopping&&fresh(shot,minute)})
    if(run!==r)return
    if(!shot.clock&&!result.cached&&result.durationMs>0){
     const ms=Math.min(60000,result.durationMs)
     r.transfer=r.transfer ? .65*r.transfer+.35*ms : ms
    }
    r.message=result.cached?'Motiv bereits gespeichert · Anzeige prüfen.':'Motiv übertragen'
   }
   show(r,clip,Date.now())
   if(!r.demo&&!fresh(shot,minute))r.due=Date.now()
  }catch(err){
   if(run!==r)return
   if(err.skipped)r.due=Date.now()
   else if(!r.demo&&!r.stopping&&err.retryable)retry(r,err)
   else fail(r,err)
  }finally{
   r.writing=false
   if(run===r){
    if(r.stopping)await settle(r)
    else schedule(r)
   }
  }
 }
 async function start(modeId,opts={}){
  if(run||panel.busy)return
  const mode=modeId==='playlist'?playlist26(opts.playlist):shows25.find(s=>s.id===modeId)
  if(!mode)return
  const start=Date.now(),r=run={mode,start,due:start,hold:0,index:0,count:0,failures:0,
   lastClock:null,recent:[],seed:Math.random(),clip:null,writing:false,stopping:false,
   power:Math.max(0,Math.min(1,opts.power ?? .85)),bpm:Math.max(96,Math.min(150,opts.bpm||120)),
   demo:!!opts.demo,clock:opts.clock!==false}
  r.stopped=new Promise(resolve=>{r.done=resolve})
  await step(r,'start')
 }
 document.addEventListener('visibilitychange',()=>{
  const r=run
  if(!r||r.stopping)return
  if(!document.hidden)awake(r)
  else {release(r.lock);r.lock=null}
  step(r)
 })
 window.addEventListener('pagehide',()=>{if(run)finish(run,'Show beendet.')})
 return {start,stop,next:async()=>{if(run&&!run.failures)await step(run,'next')},get active(){return !!run}}
}
