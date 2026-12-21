'use strict'
// Invitations and credentials never go into URLs. An incoming parcel is only
// decoded on preview. No mail action calls the Bluetooth or show controllers.
;(()=>{
 const sender=instance26.post==='sender',modal=$('mailbox'),body=$('mailBody')
 if(!instance26.post||location.protocol==='file:')return
 let token=pref('post-token',''),busy=false,parcels=[],cursor=0
 const info=message=>say('mailInfo',message)
 function badge(n){
  $('postCount').hidden=!n
  say('postCount',n?String(n):'')
  $('post').setAttribute('aria-label',sender?'Postfach verwalten':n?'Post von Finn · '+n+' neu':'Post von Finn')
 }
 function element(kind,title,cls='',host=body){
  const el=document.createElement(kind)
  if(title)el.textContent=title
  el.className=cls;host.append(el);return el
 }
 const note=t=>element('p',t,'hint')
 function button(title,fn,primary=false,host=body){
  const b=element('button',title,(primary?'primary':'quiet')+' wide',host)
  b.onclick=()=>run(fn);return b
 }
 function reset(title){
  body.replaceChildren();say('mailTitle',title);info('')
 }
 async function run(fn){
  if(busy)return
  busy=true
  for(const b of body.querySelectorAll('button'))b.disabled=true
  info('Einen Moment …')
  try{await fn()}
  catch(e){info(e.message||'Bitte erneut versuchen.')}
  finally{busy=false;for(const b of body.querySelectorAll('button'))b.disabled=false}
 }
 async function api(action,data={}){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000)
  try{
   const body=JSON.stringify(data)
   let response=await fetch('/post/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Lichtpult':'1'},body,cache:'no-store',signal:controller.signal,redirect:'error'})
   if(sender&&response.ok){
    const {url,stamp,nonce,signature}=await response.json()
    response=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain'},credentials:'omit',
     body:JSON.stringify({stamp,nonce,signature,body}),cache:'no-store',signal:controller.signal,redirect:'error'})
   }
   const result=await response.json()
   if(!response.ok)throw Object.assign(Error(result.error||'Bitte erneut versuchen.'),{status:response.status})
   return result
  }catch(e){if(e.status)throw e;throw Error('Das Postfach ist gerade nicht erreichbar. Prüfe deine Verbindung und versuche es erneut.')}
  finally{clearTimeout(timeout)}
 }
 function disconnect(){
  const more=element('details');element('summary','Verbindung verwalten','',more)
  element('p','Trennen leert das Postfach. Übernommene Motive bleiben in deiner Bibliothek. Für die nächste Verbindung braucht ihr einen neuen Code.','hint',more)
  button('Trennen und Postfach leeren',async()=>{
   await api(sender?'unlink':'leave',sender?{}:{token})
   token='';save('post-token','');badge(0);parcels=[]
   if(sender)setupSender();else setupReceiver()
   info('Verbindung getrennt.')
  },false,more)
 }
 function setupSender(){
  reset('Mit Papa verbinden')
  note('Erstelle einmal einen Code und gib ihn Papa privat. Er öffnet in Lichtpult den Briefumschlag und fügt ihn dort ein.')
  button('Code erstellen',async()=>{
   const invite=await api('invite')
   reset('Dein Verbindungscode')
   note('Einmal gültig für zehn Minuten. Nur an Papa weitergeben.')
   const field=element('input')
   field.type='text';field.readOnly=true;field.value=invite.code.match(/.{4}/g).join(' ')
   field.setAttribute('aria-label','Verbindungscode')
   button('Code kopieren',async()=>{
    try{await navigator.clipboard.writeText(field.value);info('Kopiert. Jetzt privat weitergeben.')}
    catch{field.focus();field.select();info('Markierten Code kopieren.')}
   },true)
   button('Verbindung prüfen',async()=>{
    const s=await api('state')
    if(s.paired)showSender(s)
    else info(Date.now()<invite.until?'Noch nicht verbunden.':'Code abgelaufen. Erstelle einen neuen Code.')
   })
   button('Code zurückziehen',async()=>{
    await api('cancel');setupSender();info('Der Code ist ungültig.')
   })
  },true)
  note('Nur ein Browser kann die Post empfangen. Ein neuer Code ersetzt den vorherigen.')
 }
 function showSender(state){
  if(!state.paired)return setupSender()
  reset('Postfach verbunden')
  note(state.count?'Noch im Postfach · '+state.count:'Papa kann jetzt deine Motive empfangen.')
  if(tab==='List'&&clip){
   const id=pick,record=[...savedArt,...additions].find(r=>r.id===id)
   const base=record?.data||{builtin:id,name:motif26(id).name}
   const art=film26(id)?{...base,long}:base
   element('strong',motif26(id).name)
   preview(art)
   note('Du teilst nur dieses Motiv. Papa entscheidet, ob er es übernimmt.')
   button('An Papa senden',async()=>{
    await api('send',{art})
    reset('Gesendet')
    note('„'+motif26(id).name+'“ liegt jetzt für 30 Tage in Papas Postfach.')
    button('Fertig',()=>modal.close(),true)
   },true)
  }else note('Wähle unter „Motive“ ein Motiv und tippe auf „Mit Papa teilen“.')
  disconnect()
 }
 function setupReceiver(){
  reset('Post von Finn')
  note('Gib einmal den Code von Finn ein. Öffne Lichtpult dafür im selben Browser, mit dem du später dein Schild steuerst. Auf dem iPhone am besten in Bluefy.')
  const field=element('input')
  field.type='text';field.placeholder='Code von Finn';field.autocomplete='off'
  field.autocapitalize='characters';field.spellcheck=false;field.maxLength=40
  field.setAttribute('aria-label','Code von Finn')
  const go=button('Verbinden',async()=>{
   const code=field.value.toUpperCase().replace(/[\s-]/g,'')
   if(!/^[A-HJ-NP-Z2-9]{20}$/.test(code))return info('Bitte den vollständigen Code mit 20 Zeichen eingeben.')
   if(!save('post-token',''))return info('Bitte erlaube das Speichern von Daten für Lichtpult.')
   const answer=await api('pair',{code})
   token=answer.token
   if(!save('post-token',token)){
    await api('leave',{token});token=''
    return info('Der Browser konnte die Verbindung nicht speichern. Bitte Speicher freigeben und einen neuen Code anfordern.')
   }
   await inbox()
  },true)
  field.onkeydown=e=>{if(e.key==='Enter')go.click()}
  note('Die Verbindung gilt nur für diesen Browser. Empfangene Motive landen erst nach deiner Bestätigung in „Meine Motive“.')
 }
 function preview(data){
  const model=artwork26(data),canvas=element('canvas')
  canvas.width=640;canvas.height=160;canvas.setAttribute('aria-label','Vorschau von '+model.name)
  const c=model.build?model.build(1):data.builtin!=null?manual26(data.builtin,1,bpm,data.long===true):null
  const frames=c?previewFrames(c):null,epoch=performance.now(),duration=c?.data.duration||model.beats*60000/(model.preferredBpm||bpm)
  const count=model.score?Math.ceil(duration/40):80
  let last=-1
  function paint(now){
   if(!canvas.isConnected||!modal.open)return
   const elapsed=(now-epoch)%duration
   let i=0,t=elapsed
   if(c){while(i<c.d.length-1&&t>=c.d[i])t-=c.d[i++]}
   else i=Math.floor(elapsed/duration*count)
   if(last!==i){draw(canvas,frames?frames[i]:model.draw(i/count));last=i}
   if(!paused)requestAnimationFrame(paint)
  }
  paint(epoch)
  return model
 }
 async function resolve(item,model){
  const id='m-post-'+item.id.toLowerCase(),newEntry=model&&!savedArt.some(r=>r.id===id)
  const keep=message=>info(message+' Dein Motiv bleibt im Postfach.')
  if(model&&!newEntry&&!currentLibrary(keep))return
  if(newEntry){
   const record={id,data:item.art,received:true}
   if(!saveList('art',[record,...savedArt],keep))return
   savedArt.unshift(record);userArt26.set(id,model);catalog()
   if(tab==='List'&&!activeShow&&!panel.busy&&!transfer&&!loading){selectArt(id);choose('List')}
  }
  try{await api('drop',{token,id:item.id})}
  catch(e){if(model)return info('Schon gespeichert. Tippe erneut auf „Übernehmen“, um die Nachricht zu entfernen.');throw e}
  parcels=parcels.filter(x=>x.id!==item.id)
  badge(parcels.length)
  if(model&&tab==='List'&&pick===id){
   modal.close();status('In „Meine Motive“ gespeichert.'+(item.art.gif?'':' Du kannst mit KI eine Variante gestalten.'))
  }else{showParcel();info(model?'In „Meine Motive“ gespeichert.':'Motiv abgelehnt.')}
 }
 function showParcel(){
  reset('Post von Finn')
  if(parcels.length){
   cursor%=parcels.length
   const item=parcels[cursor]
   note((cursor+1)+' von '+parcels.length+' · '+new Date(item.at).toLocaleDateString('de-DE',{day:'numeric',month:'long'}))
   const name=element('strong')
   try{
    const model=preview(item.art)
    name.textContent=model.name
    note('Übernehmen speichert das Motiv in diesem Browser.'+(item.art.gif?'':' Danach kannst du mit KI eine Variante erstellen.'))
    button('Übernehmen',()=>resolve(item,model),true)
   }catch{note('Dieses Motiv lässt sich nicht anzeigen. Bitte Lichtpult neu laden.')}
   if(parcels.length>1)button('Nächstes Motiv',()=>{cursor++;showParcel()})
   button('Ablehnen',()=>resolve(item,null))
  }else{
   note('Du bist mit Finn verbunden. Neue Motive erscheinen hier für 30 Tage, sobald du Lichtpult öffnest.')
   button('Aktualisieren',inbox)
  }
  disconnect()
 }
 async function read(){
  const key=token
  try{
   const result=await api('read',{token:key})
   if(key===token){parcels=result.items;badge(parcels.length)}
  }catch(e){
   if(e.status!==401||key!==token)throw e
   token='';save('post-token','');parcels=[];badge(0)
  }
 }
 async function inbox(){
  if(token)await read()
  if(!token)return setupReceiver()
  cursor=0;showParcel()
 }
 async function open(){
  if(busy)return
  modal.showModal();reset(sender?'Mit Papa teilen':'Post von Finn')
  await run(async()=>{if(sender)showSender(await api('state'));else await inbox()})
 }
 async function refresh(){
  if(sender||document.hidden||modal.open||busy||activeShow)return
  token=pref('post-token','')
  if(!token)return badge(0)
  try{await read()}catch{/* A network outage must not interrupt a set. */}
 }
 $('post').hidden=false;$('post').onclick=$('shareArt').onclick=open
 $('closeMail').onclick=()=>modal.close()
 modal.onclose=()=>{body.replaceChildren();info('')}
 badge(0)
 if(!sender){
  document.addEventListener('visibilitychange',refresh)
  setInterval(refresh,45000);refresh()
 }
})()
