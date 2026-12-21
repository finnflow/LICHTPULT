'use strict'
// CoolLEDUX transport from Lichtpult v25. Keep the notification link alive
// between programs, and let uxWrap compress, checksum and escape BEFORE slicing.
function blank36(){
 const f=[new Uint8ClampedArray(3072)],d=[1000]
 return {shot:{name:'Schwarzes Bild',manual:true,cycle:1000},f,d,data:movieGif(f,d,80000,{crop:false})}
}
function createPanel26(onChange=()=>{},testWindow=1){
 const hex36=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(' ')
 let limit36=[1,2,3,4,6,8].includes(testWindow)?testWindow:1
 const service='0000fff0-0000-1000-8000-00805f9b34fb'
 const charID='0000fff1-0000-1000-8000-00805f9b34fb'
 const android=/Android/i.test(navigator.userAgent||'')
 const mac=/Macintosh|Mac OS X/.test(navigator.userAgent||'')&&!/iPad|iPhone|Mobile/.test(navigator.userAgent||'')
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const fault=(message,retryable=false)=>Object.assign(Error(message),{retryable})
 const permission=err=>err.name==='SecurityError'||err.name==='NotAllowedError'
 const dropped=()=>fault('Signal verloren. Bitte in der Nähe des Schilds erneut versuchen.',true)
 const cancelled=()=>fault('Verbindung beendet.')
 let device=null,link=null,active=null,watch=null,readyAfter=0
 let knownFast40=false
 let smallBlocks=false,narrow=false,simple=0,reserve=false,slowdowns=0,lastReport='',confirmed=''
 function connected(){return !!(link?.ready&&device?.gatt.connected)}
 function emit(message,progress=null){
  onChange({connected:connected(),selected:!!device,busy:!!active,progress,message,name:device?.name||''})
 }
 function check(op){if(op!==active)throw cancelled()}
 async function deadline(p,ms=10000){
  let timer
  try{return await Promise.race([p,new Promise((_,no)=>timer=setTimeout(()=>no(dropped()),ms))])}
  finally{clearTimeout(timer)}
 }
 function closeLink(){
  const old=link
  link=null
  old?.close()
 }
 function resetChannel(){
  if(watch)device?.removeEventListener('gattserverdisconnected',watch)
  watch=null
  closeLink()
  try{if(device?.gatt.connected)device.gatt.disconnect()}catch{}
 }
 function disconnect(){
  active=null
  resetChannel()
  device=null
  confirmed=''
  emit('Verbindung getrennt.')
 }
 window.addEventListener('pagehide',disconnect)

 // A width downgrade applies to this device only. Never reuse its permission
 // or select a different sign from a timer.
 function narrowProfile(remember=false){
  try{
   if(!device?.id)return false
   const path='pult-narrow-'+device.id
   // A previous connection may have had a transient write error. Do not
   // renew the expiry on ordinary sends, or the narrower profile sticks.
   if(remember)localStorage.setItem(path,String(Date.now()+86400000))
   return Number(localStorage.getItem(path))>Date.now()
  }catch{return false}
 }
 async function choose(op){
  if(!navigator.bluetooth?.requestDevice||!window.isSecureContext)
   throw fault('Öffne Lichtpult auf dem iPhone in Bluefy oder am Computer in Chrome.')
  emit('Dein CoolLEDUX auswählen …')
  const filters=['CoolLEDUX','CoolLedUX','CoolLEDux','COOLLEDUX'].map(namePrefix=>({namePrefix}))
  filters.push({services:[service]})
  let next
  try{next=await navigator.bluetooth.requestDevice({filters,optionalServices:[service]})}
  catch(e){
   if(permission(e))throw e
   throw fault('Kein Schild ausgewählt. Schalte dein CoolLEDUX ein und versuche es erneut.')
  }
  check(op)
  if(!next?.gatt||next.name&&!/^coolledux/i.test(next.name))throw fault('Bitte wähle dein CoolLEDUX aus.')
  device=next
  knownFast40=false
  smallBlocks=false
  narrow=narrowProfile()
  // A past failed attempt is not a permanent capability measurement.
  // Never reuse the old pult-small marker after choosing a device.
  simple=0;slowdowns=0
  reserve=false
  lastReport='';confirmed=''
 }

 function envelope(bytes){
  const out=[1]
  for(const b of [bytes.length>>8,bytes.length&255,...bytes])if(b>=1&&b<=3)out.push(2,b^4);else out.push(b)
  return Uint8Array.from([...out,3])
 }
 function packetBody(p){
  const out=[]
  for(let i=1;i<p.length-1;i++)out.push(p[i]===2?p[++i]^4:p[i])
  return out
 }
 function receiver(c){
  let buf=null,escaped=false,pending=null,closed=false,cancelWrite=null,flight=null
  const write=c.properties.writeWithoutResponse&&c.writeValueWithoutResponse||
   c.properties.write&&c.writeValueWithResponse||c.writeValue
  if(!write||!c.addEventListener||!c.startNotifications)
   throw fault('Dieses Schild unterstützt den benötigten Bluetooth-Kanal nicht.')
  // Bluefy and Chrome deliver both fragmented notifications and echoes. A
  // response must have the right length, operation, slot and block number.
  function onData(e){
   const v=e.target.value
   for(const b of new Uint8Array(v.buffer,v.byteOffset,v.byteLength)){
    if(b===1){buf=[];escaped=false;continue}
    if(!buf)continue
    if(b===3){
     const body=buf;buf=null
     if(escaped||body.length<3||body.length!==2+body[0]*256+body[1])continue
     if(flight){flight.onReply(body.slice(2));continue}
     if(!pending||body[2]!==pending.cmd)continue
     if(body.length===pending.echo.length&&body.every((x,i)=>x===pending.echo[i]))continue
     if(body.length===3&&pending.cmd!==13)continue
     // A repeated ACK for an earlier block must not consume this reply.
     // Accept only the expected ACK below, even if stale traffic continues.
     if(pending.cmd===3&&body.length===7&&(body[3]===0||body[3]===pending.slot)&&body[6]===0&&
        256*body[4]+body[5]<256*pending.echo[8]+pending.echo[9]){
      pending.stale=true
      continue
     }
     const p=pending,reply=body.slice(2)
     pending=null
     // A protocol rejection outranks a subsequent GATT disconnect, even
     // if the write promise still has not returned when the reply arrives.
     if(p.cmd===3&&reply.length===5&&reply[4]!==0||
        p.cmd===2&&!(reply.length===2&&[0,1,3].includes(reply[1]))){
      p.error=fault('Das Schild hat die Übertragung nicht bestätigt. Antwort '+hex36(reply.slice(0,8))+'. Bitte Motiv erneut senden.')
      cancelWrite?.(p.error)
     }
     p.done(reply)
    }else if(b===2)escaped=true
    else{buf.push(escaped?b^4:b);escaped=false;if(buf.length>4096)buf=null}
   }
  }
  c.addEventListener('characteristicvaluechanged',onData)
  return {
   cost:Infinity,prefixTime:0,prefixWrites:0,
   ready:false,bundle:false,width:180,info:false,withoutResponse:write===c.writeValueWithoutResponse,
   close(){
    closed=true;flight?.stop(dropped());cancelWrite?.(dropped());pending?.done(null);pending=null
    c.removeEventListener('characteristicvaluechanged',onData)
   },
   // Serialize all GATT calls, but let the panel process a bounded number
   // of complete data blocks while earlier block replies are in flight.
   // No next slot starts before every reply has been checked.
   async flow(packets,width,slot,windowSize,acknowledged){
    if(closed||pending||flight||!device?.gatt.connected)throw dropped()
    const total=packets.length-1
    let issued=0,accepted=0,error=null,wake=null
    const signal=()=>{wake?.();wake=null}
    const stop=e=>{error??=e;cancelWrite?.(error);signal()}
    flight={
     stop,
     onReply(reply){
      if(error||reply[0]!==3)return
      if(reply.length>5)return // echo of a complete write
      const index=reply[2]*256+reply[3]
      if(reply.length!==5||reply[1]!==0&&reply[1]!==slot||reply[4]!==0||index>=issued||index>accepted){
       stop(fault('Unerwartete Blockantwort '+hex36(reply)+' bei Block '+(accepted+1)+'.',reply.length===5&&reply[4]===0))
       return
      }
      if(index<accepted)return
      accepted++
      acknowledged(accepted)
      signal()
     }
    }
    const checkState=()=>{
     if(error)throw error
     if(closed||!device?.gatt.connected)throw dropped()
    }
    try{
     while(accepted<total){
      checkState()
      if(issued===total||issued-accepted>=windowSize){
       await deadline(new Promise(resolve=>{wake=resolve}),4500)
       checkState()
       continue
      }
      const packet=packets[issued+1]
      for(let offset=0;offset<packet.length;offset+=width){
       checkState()
       if(offset+width>=packet.length)issued++
       try{
        await deadline(new Promise((resolve,reject)=>{
         cancelWrite=reject
         Promise.resolve(write.call(c,packet.subarray(offset,offset+width))).then(resolve,reject)
        }),6000)
       }catch(e){throw error||e}finally{cancelWrite=null}
      }
     }
     checkState()
    }finally{flight=null;wake=null}
   },
   async exchange(packet,cmd,width=packet.length,slot=0){
    if(closed||!device?.gatt.connected)throw dropped()
    // A status frame started before this query cannot confirm a setting,
    // even if its final fragment arrives during the new GATT write.
    if(cmd===31){buf=null;escaped=false}
    const echo=packetBody(packet)
    const request={cmd,echo,slot}
    const response=new Promise(done=>{request.done=done;pending=request})
    try{
     const started=performance.now()
     for(let off=0;off<packet.length;off+=width){
      // Only non-final fragments measure the write cost without a block ACK.
      if(cmd===3&&off&&off+width>=packet.length){
       this.prefixTime+=performance.now()-started
       this.prefixWrites+=off/width
      }
      if(closed||!pending||!device?.gatt.connected)throw dropped()
      // Some platforms leave a write unresolved when a disconnect fires.
      // Keep at most one cancellation callback, and consume late errors.
      try{
       await deadline(new Promise((resolve,reject)=>{
        cancelWrite=reject
        Promise.resolve(write.call(c,packet.subarray(off,off+width))).then(resolve,reject)
       }),cmd===31?750:6000)
      }catch(e){throw request.error||e}finally{cancelWrite=null}
      if(request.error)throw request.error
     }
     // Brightness and power writes can be silent or echoed. Both settings
     // are confirmed by a separate 1F query after the write completes.
     if(cmd===4||cmd===5)return
     const reply=await deadline(response,cmd===31?750:cmd===253?1900:cmd===9?1800:cmd===3?4500:8000).catch(e=>{
      // Silence after a completed optional query can mean unsupported firmware.
      if(cmd===253&&!closed&&device?.gatt.connected)throw fault('Gerätekennung fehlt.')
      if(!closed&&pending?.stale)throw fault('Das Schild hat die Übertragung nicht bestätigt. Bitte Motiv erneut senden.')
      throw e
     })
     if(request.error)throw request.error
     if(!reply||closed||!device?.gatt.connected)throw dropped()
     this.lastSeen=performance.now()
     if(cmd===31||cmd===13||cmd===253)return reply
     if(cmd===9&&reply.length===2&&reply[1]===0)return reply
     if(cmd===2&&reply.length===2&&[0,1,3].includes(reply[1]))return reply[1]
     if(cmd===3&&reply.length===5&&(reply[1]===0||reply[1]===slot)&&reply[2]===echo[8]&&reply[3]===echo[9]&&reply[4]===0)return 0
     throw fault('Das Schild hat die Übertragung nicht bestätigt. Antwort '+hex36(reply.slice(0,8))+'. Bitte Motiv erneut senden.')
    }finally{pending=null}
   }
  }
 }

 // The final uint16 in this exact 21-byte 1F profile advertises the
 // programme block limit. This is independent of the GATT write width.
 function profile37(info){
  return info?.length===21&&info[0]===31&&info[8]===9&&info[19]===16&&info[20]===0
 }
 function level37(info){
  return profile37(info)&&info[2]>=5?info[2]:null
 }
 function updateProfile38(rx,info,initial=false){
  rx.info=info?.length>=10&&info[0]===31
  // This is the program count reported by the sign, not free memory.
  rx.capacity=rx.info&&info.length===21&&info[8]>0?Math.min(info[8],9):1
  // 1F is optional. A named CoolLEDUX on the expected write/notify
  // channel can try 180-byte fragments even if that query times out.
  // Non-matching or unnamed hardware still needs a valid profile.
  const named=/^coolledux(?:-[a-z0-9]+)?$/i.test(device.name||'')
  rx.bundle=rx.withoutResponse&&(rx.info||named)
  // The Mac's 244-byte profile belongs to the reported firmware, not the
  // Bluetooth suffix. Keep the 180-byte bundled default on iOS and Android.
  rx.width=mac&&rx.bundle&&rx.info&&info.length===21&&info[8]===9?244:180
  rx.direct38=profile37(info)
  rx.large=(initial||rx.large)&&rx.direct38&&rx.width===244&&limit36===1
  rx.brightness=level37(info)
  rx.powerState=rx.direct38&&[0,1].includes(info[1])?info[1]:null
 }
 // Only query the current link on request. The two bytes preceding the
 // tag length are opaque and must not select features or transport limits.
 async function readVersion(){
  if(active)throw fault('Bitte warte, bis die Übertragung abgeschlossen ist.')
  if(!connected()||!link.direct38)throw fault('Bitte ein kompatibles Schild verbinden.')
  const op=active={},rx=link
  let message='Gerätekennung nicht bestätigt. Bitte erneut versuchen.'
  rx.version=null
  try{
   emit('Gerätekennung wird gelesen …')
   const reply=await rx.exchange(envelope([253]),253)
   check(op)
   if(!connected()||link!==rx)throw dropped()
   const [cmd,marker,hi,lo,length]=reply
   if(cmd!==253||marker!==1||reply.length!==5+length||length<1||length>64)throw fault(message)
   const tag=String.fromCharCode(...reply.slice(5))
   if(!/^[A-Za-z0-9._-]+$/.test(tag))throw fault(message)
   rx.version=Object.freeze({tag,code:hi*256+lo})
   message='Gerätekennung gelesen.'
   return rx.version
  }catch(e){
   if(active===op&&link===rx&&e.retryable!==false)resetChannel()
   if(!connected())message='Gerätekennung nicht bestätigt. Bitte neu verbinden.'
   throw fault(message)
  }finally{
   if(active===op){active=null;emit(message)}
  }
 }
 async function setDisplayPower(enabled){
  if(typeof enabled!=='boolean')throw fault('Unbekannter Schaltzustand.')
  if(active)throw fault('Warte, bis die Übertragung abgeschlossen ist.')
  if(!connected()||link.powerState==null)throw fault('Kein kompatibles Schild verbunden.')
  const op=active={},rx=link,value=Number(enabled)
  let message='Schaltzustand nicht bestätigt. Bitte neu verbinden.'
  try{
   emit(enabled?'Schalte die Anzeige ein …':'Schalte die Anzeige aus …')
   await rx.exchange(envelope([5,value]),5)
   check(op)
   await sleep(120)
   check(op)
   const status=await rx.exchange(envelope([31]),31)
   check(op)
   if(!connected()||link!==rx)throw dropped()
   updateProfile38(rx,status)
   if(rx.powerState!==value)throw fault(message)
   message=enabled?'Anzeige eingeschaltet · bestätigt':'Anzeige ausgeschaltet · bestätigt'
   return enabled
  }catch(e){
   if(active===op&&link===rx)resetChannel()
   throw fault(message)
  }finally{
   if(active===op){active=null;emit(message)}
  }
 }
 async function setBrightness(level){
  if(active)throw fault('Bitte warte, bis die Übertragung abgeschlossen ist.')
  if(!connected()||link.brightness==null)throw fault('Schild neu verbinden und die Gerätehelligkeit prüfen.')
  if(!Number.isInteger(level)||level<5||level>255)throw fault('Helligkeit außerhalb des gültigen Bereichs.')
  const op=active={},rx=link
  let message='Helligkeit nicht bestätigt. Bitte neu verbinden.'
  try{
   emit('Helligkeit wird eingestellt …')
   await rx.exchange(envelope([4,level]),4)
   check(op)
   await sleep(100)
   check(op)
   const status=await rx.exchange(envelope([31]),31)
   check(op)
   if(!connected()||link!==rx)throw dropped()
   updateProfile38(rx,status)
   if(rx.brightness===null)throw dropped()
   if(rx.brightness!==level)throw fault(message)
   message='Schildhelligkeit bestätigt · '+Math.round(level*100/255)+' %'
   return level
  }catch(e){
   if(active===op&&link===rx&&e.retryable!==false)resetChannel()
   throw fault(message)
  }finally{
   if(active===op){active=null;emit(message)}
  }
 }
 async function establish(op){
  check(op)
  if(connected()){
   const current=link
   // Only on a link that has previously answered the optional status query.
   if(current.info&&performance.now()-current.lastSeen>=45000){
    op.phase='Verbindungsprüfung'
    emit('Verbindung wird geprüft …')
    const updated=await current.exchange(envelope([31]),31)
    updateProfile38(current,updated)
    check(op)
    if(current!==link||!connected())throw dropped()
   }
   return current
  }
  const target=device,setupStart=performance.now()
  // Only a successful profile on this exact user selection can shorten a
  // reconnect. Consume the hint before trying, so any failure retries slowly.
  const warm=knownFast40&&!smallBlocks&&!narrow&&!op.interruptions.length
  knownFast40=false
  emit('Verbindung wird aufgebaut …')
  // Some browsers finish connecting even after a tab has closed. Release an
  // orphaned connection, but never disconnect a new run on the same device.
  const server=await deadline(Promise.resolve(target.gatt.connect()).then(server=>{
   if(op!==active){
    if(!device||!active&&!link||target.id&&target.id!==device.id){
     try{if(target.gatt.connected)target.gatt.disconnect()}catch{}
    }
    throw cancelled()
   }
   return server
  }))
  check(op)
  const svc=await deadline(server.getPrimaryService(service))
  check(op)
  const c=await deadline(svc.getCharacteristic(charID))
  check(op)
  if(!target.gatt.connected)throw dropped()
  if(!c.properties.writeWithoutResponse&&!c.properties.write)throw fault('Dieses Schild kann keine Motive empfangen.')
  watch=()=>{
   if(device!==target||target.gatt.connected)return
   closeLink()
   emit(active?'Verbindung unterbrochen …':'Verbindung verloren. Beim nächsten Senden versuche ich es erneut.')
  }
  target.addEventListener('gattserverdisconnected',watch)
  const rx=link=receiver(c)
  await deadline(c.startNotifications(),5000)
  await sleep(warm&&rx.withoutResponse?30:220)
  check(op)
  op.phase='Anmeldung'
  await rx.exchange(envelope([13,85,85,85,85,85,85,85,0]),13)
  let info
  try{info=await rx.exchange(envelope([31]),31)}
  catch(e){if(permission(e))throw e} // Older firmware may ignore this optional query.
  check(op)
  if(rx!==link||!target.gatt.connected)throw dropped()
  updateProfile38(rx,info,true)
  knownFast40=!!rx.large
  rx.setupMs=performance.now()-setupStart
  rx.ready=true
  return rx
 }

 function settings(rx,op){
  const bundle=rx.bundle&&!simple&&!reserve
  const width=bundle?(op.smaller?128:narrow?180:rx.width):(reserve||narrow||simple||!android?180:244)
  const size=rx.large&&!smallBlocks&&bundle&&width===244?4096:1024
  return {bundle,width,size:bundle?size:reserve?128:width-16}
 }
 function downgrade(op,{bundle,width}){
  // A retry is only extended after two consecutive data-path failures.
  // Never reopen the chooser, retry a permission error or ignore a bad ACK.
  op.reductions=(op.reductions||0)+1
  if(bundle&&width>180){narrow=true;op.learnNarrow=true}
  else if(bundle&&width===180&&op.reductions===1)op.smaller=true
  else if(bundle){
   // Retry bundling on the next motif after a single transient fault.
   // Space retries farther apart if an older device repeatedly rejects it.
   simple=1<<Math.min(4,slowdowns++)
  }
  else reserve=true
 }
 async function transmit(op,rx,clip,slot=0,count=1){
  const progress=value=>emit(count===1?'Motiv wird gesendet …':'Motiv '+(slot+1)+' von '+count+' wird gesendet …',(slot+value)/count)
  const {bundle,width,size}=settings(rx,op)
  const prepared=op.prepared[slot]??=uxPrepare(clip.data.bytes,true,slot,count)
  const waitStart=performance.now(),rest=readyAfter-waitStart
  if(rest>0){
   emit('Das Schild übernimmt das letzte Motiv …');await sleep(rest)
   op.waitMs+=performance.now()-waitStart
  }
  check(op)
  if(rx!==link||!connected())throw dropped()
  if(clip.beforeStart?.()===false)
   throw Object.assign(fault('Wechsel übersprungen.'),{skipped:true})
  // The clock is an independent setting. Only the explicit sync action
  // may send it. Capture local time after any required cooldown and check
  // the exact device reply even if the display program is already cached.
  if(op.syncClock){
   op.phase='Uhr stellen'
   emit('Uhr wird gestellt …')
   try{await rx.exchange(envelope(clockTime38()),9);op.clockSet=true}
   catch{throw fault('Zeitabgleich nicht bestätigt. Bitte die Uhr ohne Zeitabgleich senden oder neu verbinden.')}
   check(op)
   if(rx!==link||!connected())throw dropped()
  }
  const start=performance.now()
  progress(0)
  op.phase='Programmstart · '+clip.data.bytes.length+' B'
  const signature=hex36(packetBody(prepared.start).slice(3,7)).replaceAll(' ','')
  const state=await rx.exchange(prepared.start,2)
  const depth=mac&&bundle&&rx.width===244&&width===244&&!op.sequential?limit36:1
  const details={bundle,width,size,info:rx.info,withoutResponse:rx.withoutResponse,signature,state,depth}
  if(state===1)return {...details,cached:true,blocks:0,writes:0,bytes:0,dataMs:0,durationMs:performance.now()-start}
  // States 0 and 3 both start with block zero. Keep a single unacknowledged
  // block in flight, and give firmware two seconds after a completed program.
  if(reserve)await sleep(80)
  const packets=prepared.plan(size,bundle?0:width,width,rx.cost)
  const total=packets.length-1
  rx.prefixTime=rx.prefixWrites=0
  const dataStart=performance.now()
  let writes=0,bytes=0
  if(depth>1&&total>=2){
   op.phase='Daten · Fenster '+depth
   try{
    await rx.flow(packets,width,slot,depth,j=>{
     op.phase='Block '+j+' von '+total+' bestätigt · Fenster '+depth
     bytes+=packets[j].length
     writes+=Math.ceil(packets[j].length/width)
     if(Math.floor(j*40/total)!==Math.floor((j-1)*40/total))progress(j/total)
    })
    rx.lastSeen=performance.now()
   }catch(e){
    limit36=1;op.sequential=true
    if(!permission(e)&&op===active){
     readyAfter=Math.max(readyAfter,performance.now()+2000)
     if(e.retryable===false)throw e
     throw fault(e.message||'Blockfolge unterbrochen.',true)
    }
    throw e
   }
  }else for(let j=1;j<=total;j++){
   check(op)
   op.phase='Block '+j+' von '+total+' · '+width+' B'
   try{await rx.exchange(packets[j],3,bundle?width:packets[j].length,slot)}
   catch(e){
    // A definite NACK still aborts. Limit subsequent sends for this
    // selection even when the sign dropped GATT before write completion.
    if(op===active&&size===4096){
     smallBlocks=true
     if(e.retryable!==false&&!permission(e))op.reductions=(op.reductions||0)+1
    }else if(op===active&&e.retryable!==false&&!permission(e)&&connected())downgrade(op,{bundle,width})
    throw e
   }
   bytes+=packets[j].length
   writes+=bundle?Math.ceil(packets[j].length/width):1
   if(Math.floor(j*40/total)!==Math.floor((j-1)*40/total))progress(j/total)
   if(reserve&&j<total)await sleep(30)
  }
  check(op)
  const end=performance.now()
  op.payloadReadyAfter=end+2000
  // Only shorten inter-slot pacing on the tested nine-slot Mac profile.
  // Short programmes can repeat the same ACK index as the next slot.
  // Some devices always echo slot zero, so retain their settling margin.
  const gap=mac&&bundle&&width===244&&total>=8&&!op.interruptions.length?50:250
  readyAfter=slot+1<count?end+gap:op.payloadReadyAfter
  if(!connected())throw dropped()
  // Use timings only within this connection. The first upload on a new
  // link stays conservative. Smooth radio jitter across subsequent clips.
  if(bundle&&total>=5&&rx.prefixWrites>=15){
   const perWrite=rx.prefixTime/rx.prefixWrites
   if(perWrite>=.1){
    const sample=Math.min(20,Math.max(.5,((end-dataStart)/perWrite-writes)/total))
    rx.cost=Number.isFinite(rx.cost) ? .6*rx.cost+.4*sample : sample
   }
  }
  if(op.learnNarrow&&bundle&&width===180)narrowProfile(true)
  if(bundle)slowdowns=0
  else if(simple>0)simple--
  // Use last-resort pacing only during recovery, never for the next clip.
  reserve=false
  return {...details,cached:false,blocks:total,bytes,writes,dataMs:end-dataStart,durationMs:end-start}
 }
 // One operation owns the whole list. A retry restarts at index zero,
 // keeping the order and allowing the sign to recognise previously sent data.
 async function sequence(op,rx,clips){
  if(clips.length>rx.capacity)throw fault('Das Schild meldet zu wenige Programmplätze. Bitte weniger Motive wählen oder die Abendshow starten.')
  const items=[]
  for(let slot=0;slot<clips.length;slot++){
   check(op)
   op.slot=slot
   const item=await transmit(op,rx,clips[slot],slot,clips.length)
   check(op)
   items.push(item)
   // The sign just acknowledged the header. No payload to persist on a hit.
   if(item.cached){
    // There is no flash write after 02 01. Continue sequentially, only on
    // this tested profile and only inside the same healthy operation.
    const quick=slot+1<clips.length&&rx.large&&item.size===4096&&
     item.width===244&&item.depth===1&&!op.interruptions.length
    readyAfter=performance.now()+(quick?0:50)
   }
  }
  // Count the two seconds from the last payload ACK, never from a cache
  // hit. Keep the 50 ms boundary between consecutive sequences.
  readyAfter=Math.max(readyAfter,op.payloadReadyAfter||0)
  const sum=key=>items.reduce((n,r)=>n+r[key],0)
  return {items,cached:items.every(item=>item.cached),blocks:sum('blocks'),writes:sum('writes'),
   bytes:sum('bytes'),dataMs:sum('dataMs'),durationMs:sum('durationMs')}
 }
 function seconds(ms){return (ms/1000).toFixed(2).replace('.',',')+' s'}
 function dataRate40(r){
  if(r.cached)return 'Keine neuen Bilddaten im letzten Versuch.'
  return r.dataMs>0?'Datenrate im letzten Versuch · '+(r.bytes/r.dataMs).toFixed(1).replace('.',',')+' kB/s':'Datenrate nicht messbar.'
 }
 function report(result,clip){
  const r=result
  if(r.items)return ['Lichtpult · Programmfolge · '+r.items.length+' Plätze',
   'Übertragung '+seconds(r.totalMs)+' · davon Wartezeit '+seconds(r.waitMs)+' · Versuche '+r.attempts,
   'Letzter Versuch · '+r.items.filter(item=>item.cached).length+' von '+r.items.length+' bereits gespeichert',
   'Datenphase '+seconds(r.dataMs)+' · '+r.bytes+' B · '+r.blocks+' Blöcke · '+r.writes+' Schreibvorgänge für Bilddaten',
   dataRate40(r),...r.interruptions,
   ...r.items.map((item,i)=>'Platz '+(i+1)+' · '+(item.cached?'bereits gespeichert':item.blocks+' Blöcke · '+seconds(item.dataMs))+' · '+item.signature+' · 02 0'+item.state+' · bis '+item.size+' B pro Block · Fenster '+item.depth)].join('\n')
  return ['Lichtpult · BLE 28 · '+(mac?'Mac':android?'Android':'Mobil / PC'),
   (clip.d?.length?clip.d.length+' Bilder · ':'')+clip.data.bytes.length+' B Programm',
   'Übertragung '+seconds(r.totalMs)+' · davon Wartezeit '+seconds(r.waitMs)+' · Versuche '+r.attempts,
   r.cached?'Bereits gespeichert · keine neuen Bilddaten':
    'Datenphase '+seconds(r.dataMs)+' · '+r.bytes+' B · '+r.blocks+' Blöcke · '+r.writes+' Schreibvorgänge für Bilddaten',
   ...(r.cached?[]:[dataRate40(r)]),...r.interruptions,
   'Programm '+r.signature+' · 02 0'+r.state+' · bis '+r.size+' B pro Block · Fenster '+r.depth,
   (r.bundle?'Gebündelt':'Einzelpakete')+' · bis '+r.width+' B · '+(r.withoutResponse?'direkt':'mit Schreibantwort')+' · Geräteinfo '+(r.info?'erhalten':'fehlt')
  ].join('\n')
 }
 async function run(clip,direct=false,syncClock=false){
  if(active)throw fault('Bitte warte, bis die Übertragung abgeschlossen ist.')
  const list=Array.isArray(clip)
  if(list&&(clip.length<2||clip.length>9))throw fault('Wähle zwei bis neun Motive.')
  if(clip&&Array.from(list?clip:[clip]).some(c=>!c?.data?.bytes?.length||c.data.bytes.length>80000))throw fault('Dieses Motiv passt nicht auf das Schild.')
  const op=active={interruptions:[],prepared:[],syncClock}
  let message='Verbunden.',result
  try{
   // Keep requestDevice in the initiating click, ahead of any unrelated await.
   if(!device)await choose(op)
   check(op)
   const started=performance.now()
   op.waitMs=0
   reserve=false
   if(!connected()){resetChannel();simple=0;slowdowns=0}
   for(let attempt=0;attempt<3;attempt++){
    const since=performance.now()
    op.phase='Verbindung'
    try{
     const rx=await establish(op)
     check(op)
     if(!clip)return device.name||'CoolLEDUX'
     if(direct&&!rx.direct38)throw fault('Für die Direktanzeige muss das Schild neun Plätze und 4.096 Byte pro Block melden. Nichts gesendet.')
     result=list?await sequence(op,rx,clip):await transmit(op,rx,clip)
     check(op)
     result.totalMs=performance.now()-started
     result.attempts=attempt+1
     result.waitMs=op.waitMs
     result.interruptions=op.interruptions
     lastReport=report(result,clip)+(syncClock?'\nZeitabgleich bestätigt · 09 00':'')
     confirmed=list||result.cached?'':clip.shot?.name||''
     message=list?'Folge bestätigt. Bitte am Schild prüfen.':result.cached?'Dieses Motiv ist schon gespeichert.':'Motiv übertragen.'
     return result
    }catch(e){
     check(op)
     if(e.skipped)throw e
     if(list&&op.slot!=null){
      readyAfter=Math.max(readyAfter,performance.now()+2000)
      op.phase='Platz '+(op.slot+1)+' · '+op.phase
      op.slot=null
     }
     op.interruptions.push('Versuch '+(attempt+1)+' · '+op.phase+' · '+(e.message||'Fehler')+' · unterbrochen nach '+seconds(performance.now()-since))
     resetChannel()
     if((!attempt||attempt===1&&op.reductions===2)&&e.retryable!==false&&!permission(e)){
      emit('Verbindung wird erneuert …')
      await sleep(750)
      continue
     }
     throw e
    }
   }
  }catch(e){
   if(op!==active)throw cancelled()
   const err=permission(e)?fault('Bitte erlaube dem Browser Bluetooth und versuche es erneut.'):
    e.retryable!==undefined?e:fault('Schließe CoolLED1248 und versuche es nahe am Schild erneut.',true)
   if(op.clockSet)err.message='Gerätezeit bestätigt. Übertragung der Uhr fehlgeschlagen. '+err.message
   message=err.message
   if(clip&&!err.skipped){
    lastReport=['Lichtpult · BLE 28 · '+message,...op.interruptions].join('\n')
    confirmed=''
   }
   throw err
  }finally{
   if(op===active){
    active=null
    emit(message,result?1:null)
   }
  }
 }
 return {
  connect:()=>run(null),disconnect,setBrightness,readVersion,setDisplayPower,
  get powerState(){return connected()?link.powerState:null},
  get canReadVersion(){return !active&&connected()&&link.direct38},
  get version(){return connected()?link.version??null:null},
  sendGraphic:async(choice,theme,pace)=>{
   const art=graphic39(choice,theme,pace)
   return run(art.clips||art,true)
  },
  sendText:async(text,theme,pace)=>run(type38(text,theme,pace),true),
  sendClock:(sync=false)=>run({shot:{name:'Uhr'},data:{bytes:nativeClock38()}},true,sync===true),
  get brightness(){return connected()?link.brightness:null},
  clearDisplay:async()=>{
   if(!connected())throw fault('Bitte zuerst das Schild verbinden.')
   return run(blank36())
  },
  send:clip=>clip?run(clip):Promise.reject(fault('Wähle ein Motiv aus.')),
  sendSequence:clips=>Array.isArray(clips)?run(clips.slice()):Promise.reject(fault('Wähle eine Motivfolge.')),
  get capacity(){return connected()?link.capacity:0},
  get setupMs(){return connected()?link.setupMs:null},
  get connected(){return connected()},
  get selected(){return !!device},
  get report(){return lastReport},
  get confirmed(){return confirmed},
  get busy(){return !!active}
 }
}
