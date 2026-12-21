'use strict'
// One timer, one outstanding upload. Replan from local time after sleep.
function createShow26(panel,onUpdate){
 let run=null
 const waits=[5000,15000,45000]
 function report(r,message,error=false){
  if(message!==undefined)r.message=message
  const active=run===r
  const retrying=active&&!r.stopping&&r.failures>0
  onUpdate({active,retrying,frozen:active&&r.frozenAt!=null,demo:r.demo,offline:r.offline,writing:active&&r.writing,stopping:active&&r.stopping,
   clip:r.clip,modeId:r.mode.id,remaining:active?Math.max(0,(retrying?r.retryAt:r.due)-(r.frozenAt??Date.now())):0,
   hold:retrying?waits[r.failures-1]:r.hold,count:r.count,message:r.message,wake:!!r.lock,error})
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
  if(r.frozenAt!=null){report(r);return}
  const deadline=r.failures?r.retryAt:r.due
  r.timer=setTimeout(()=>step(r),Math.min(1000,Math.max(120,deadline-Date.now())))
  report(r)
 }
 function retry(r,err){
  if(!panel.selected||r.failures>=waits.length)return fail(r,err)
  // Keep the current clip's deadline independent of the reconnect timer.
  r.retryAt=Date.now()+waits[r.failures++]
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
  r.hold=r.offline?clip.data.duration:r.demo?(shot.clock?3600:motif26(shot.pick)?.premiere?clip.data.duration:6000):shot.hold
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
 // The sign loops its current program by itself. Freeze both show time and
 // remaining dwell time. A clock must never be left on the sign by this control.
 function toggleHold(){
  const r=run
  if(!r||r.stopping||r.writing||r.failures||!r.current||r.current.clock)return
  const now=Date.now()
  if(r.frozenAt==null){
   clearTimeout(r.timer)
   r.frozenAt=now
   report(r,'Das Motiv läuft weiter. Uhr und Wechsel pausieren.')
  }else{
   const paused=Math.max(0,now-r.frozenAt)
   r.frozenAt=null
   r.due+=paused;r.start+=paused;r.lastArt+=paused
   r.message=r.demo?'Vorschau läuft weiter.':'Show läuft weiter.'
   schedule(r)
  }
 }
 async function step(r,action='timer'){
  if(run!==r||r.stopping||r.writing||r.frozenAt!=null)return
  clearTimeout(r.timer)
  const now=Date.now(),first=action==='start'
  if(action==='next')r.due=now
  if(!r.demo&&!first){
   // A timer may reconnect the previously selected device, never open a picker.
   if(!panel.selected)return fail(r,Error('Schild getrennt. Bitte erneut verbinden.'))
   if(!panel.connected&&!r.failures){
    retry(r,Error('Schild nicht erreichbar.'));schedule(r);return
   }
   if(r.failures&&now<r.retryAt){schedule(r);return}
  }
  if(r.due-now>r.hold+2000)r.due=now
  const clockAllowed=r.clock&&!r.failures&&action==='timer'&&
   (r.demo?now>=r.due:!document.hidden&&!(r.transfer>22000))
  const special=clockAllowed?occasion25(r,now):null
  const expired=!r.demo&&r.current?.clock&&
   (document.hidden||Math.floor(now/60000)!==r.lastClock)
  const holding=action==='timer'&&!expired&&!special&&now<r.due
  if(holding&&!r.failures){schedule(r);return}
  r.writing=true
  try{
   if(holding){
    // The sign keeps looping. Reconnect without advancing the score or sending.
    if(!panel.connected){
     report(r,'Schild wird erneut verbunden …')
     if(run!==r||r.stopping)return
     if(!panel.selected)return fail(r,Error('Schild getrennt. Bitte erneut verbinden.'))
     await panel.connect()
     if(run!==r||r.stopping)return
    }
    r.failures=0
    r.message='Wieder verbunden · Motiv läuft weiter.'
    return
   }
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
   report(r,r.offline?'Folge in Originaldauer':r.demo?'Vorschau im Zeitraffer':'Motiv wird übertragen …')
   const at=Date.now(),minute=Math.floor(at/60000)
   const shot=special||score25(r,at)
   const clip=r.master?preview30(r.master):r.offline?slotClip29(r.mode,r.index%r.order.length,r.power,r.bpm):clip25(shot,r.power)
   if(r.offline)clip.shot={...clip.shot,phase:r.master?'Film mit Übergängen':shot.phase}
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
   if(run!==r||(holding&&r.stopping))return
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
  const order=mode.picks||mode.sequence
  const offline=!!(opts.demo&&opts.offline&&order?.length)
  const start=Date.now(),r=run={mode,start,due:start,hold:0,index:0,count:0,failures:0,retryAt:0,
   lastClock:null,recent:[],seed:Math.random(),clip:null,writing:false,stopping:false,
   power:Math.max(0,Math.min(1,opts.power ?? .85)),bpm:Math.max(96,Math.min(150,opts.bpm||120)),
   demo:!!opts.demo,offline,order,master:offline?opts.master:null,clock:!offline&&opts.clock!==false}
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
 return {start,stop,toggleHold,next:async()=>{if(run&&!run.failures)await step(run,'next')},get active(){return !!run}}
}
