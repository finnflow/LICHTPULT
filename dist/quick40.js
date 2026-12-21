'use strict'
// Each cue is one existing 160-frame programme. The second value is a
// representative frame within that programme, independent of the start time.
const cues40=[
 ['Auftakt',40],['Sternenflug',83],['Beat-Drop',100],
 ['Flügel',71],['Laser',79],['Vinyl',78],
 ['Fanfare',34],['Messing',45],['Platin',48]
]
const extras40=[0,20,33]
let quick40=null

function openQuick40(){
 if(blocked31()||show.active)return
 if(!inPremiere36()||changed36()){selectArt(32);choose('List')}
 const film=preview30(master30(32,.85,120))
 preload34(film.master)
 const q=quick40={pads:[],current:null,still:paused}
 $('chapters40').replaceChildren()
 $('extras40').replaceChildren()
 $('experiment40').open=false
 function add(parent,name,time,poster,duration,frame,index,id){
  const button=item(name,poster,'pad40')
  const label=document.createElement('small')
  label.textContent=time
  button.append(label)
  button.setAttribute('aria-label',name+(id==null?' ab '+time:' · '+time))
  const pad={button,canvas:button.children[0],poster,frame,name,duration,index,id,time}
  q.pads.push(pad)
  button.onclick=()=>{
   if(q!==quick40||blocked31()||show.active)return
   if(q.current)draw(q.current.canvas,q.current.poster)
   q.current=pad
   q.start=performance.now();q.last=-Infinity;q.held=0
   for(const p of q.pads)p.button.setAttribute('aria-pressed',String(p===pad))
   $('rotate40').hidden=id!=null
   say('choice40',name+' · '+(id==null?'Solo oder Film ab '+time+' in Schleife':'Einzelmotiv in Schleife'))
   say('solo40',iOS&&needsGuide()?guideLabel():'Solo senden · '+duration/1000+' s')
   paintQuick40(q.start)
  }
  $(parent).append(button)
 }
 cues40.forEach(([name,pose],i)=>{
  const sec=i*8,time=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
  const frame=ms=>still30(film,160*i+Math.floor(ms/50))
  add('chapters40',name,time,frame(pose*50),8000,frame,i)
 })
 for(const id of extras40){
  const m=motif26(id),duration=motifCycle26(id,120)
  const frame=ms=>m.draw(ms/duration).map(v=>Math.round(.85*v))
  add('extras40',m.name,duration/1000+' s',frame(m.poster*duration),duration,frame,null,id)
 }
 say('pause40',q.still?'Abspielen':'Pause')
 q.pads[0].button.onclick()
 progressQuick40('Wählen zeigt die Vorschau. Senden ersetzt die Anzeige und lädt fehlende Teile nach.')
 openSheet('quick40','Schnellstart')
 $('sheet').scrollTop=0
}

function paintQuick40(now){
 const q=quick40
 if(!q||q.still||now-q.last<48||transfer)return
 q.last=now
 const pad=q.current
 draw(pad.canvas,pad.frame(Math.max(0,now-q.start)%pad.duration))
}

function progressQuick40(text,progress=null,error=false){
 $('progress40').hidden=progress==null
 if(progress!=null)$('progress40').value=progress
 $('result40').classList.toggle('error',error)
 say('result40',text)
}

async function sendQuick40(mode){
 const q=quick40,pad=q?.current
 if(!pad||!$('sheet').open||$('quick40').hidden||blocked31()||show.active)return
 if(mode==='extended'&&!$('experiment40').open||mode==='rotate'&&pad.id!=null)return
 if(needsGuide())return help()
 const start=performance.now(),solo=mode==='solo'
 const name=mode==='extended'?'Testfolge':mode==='original'?'Premiere':solo?pad.name:'Film ab '+pad.time
 const lock=busy=>{
  transfer=busy
  for(const p of q.pads)p.button.disabled=busy
  for(const id of ['solo40','rotate40','original40','extended40'])$(id).disabled=busy
  controls()
 }
 function feedback(text,error=false){
  if(q===quick40)progressQuick40(text,null,error)
  status(text,error)
 }
 lock(true)
 try{
  // Keep the device picker in the explicit click. No BLE activity on open.
  if(!panel.connected)await panel.connect()
  if(!solo&&panel.capacity<9)throw Error('Für den Film braucht das Schild neun Plätze. Nichts gesendet.')
  if(mode==='extended'&&!panel.canReadVersion)
   throw Error('Die Testfolge braucht ein Schild mit 4.096 Byte pro Block. Nichts gesendet.')
  let parts
  if(solo&&pad.id!=null)parts=[compact34(pad.id,.85,120)]
  else{
   // Reuse the original bytes even if compact encoding is active elsewhere.
   const originals=await prepare34(master30(32,.85,120),text=>feedback(text))
   if(solo)parts=[originals[pad.index]]
   else if(mode==='rotate')parts=originals.slice(pad.index).concat(originals.slice(0,pad.index))
   else if(mode==='extended'){
    feedback('Sieben Filmteile und zwei Zugaben werden geprüft …')
    await new Promise(resolve=>setTimeout(resolve,0))
    parts=[...reserve40(originals,2),compact34(0,.85,120),compact34(33,.85,120)]
   }else parts=originals
  }
  if(!panel.selected)throw Error('Schild getrennt.')
  const result=await(solo?panel.send(parts[0]):panel.sendSequence(parts))
  const ms=Math.round(performance.now()-start)
  const hits=(result.items||[result]).filter(item=>item.cached).length
  const missing=parts.length-hits
  feedback(name+' bestätigt · '+ms+' ms ab Klick · '+hits+'/'+parts.length+' Treffer · '+
   (missing?missing+' nachgeladen':'nichts nachgeladen')+'.')
 }catch(error){feedback(error.message,true)}
 finally{lock(false)}
}

function setupQuick40(){
 $('quickOpen40').onclick=()=>{if(!$('quickOpen40').hidden)openQuick40()}
 $('pause40').onclick=()=>{
  const q=quick40
  if(!q)return
  const now=performance.now()
  if(q.still)q.start=now-q.held
  else q.held=now-q.start
  q.still=!q.still
  say('pause40',q.still?'Abspielen':'Pause')
 }
 for(const mode of ['solo','rotate','original','extended'])$(mode+'40').onclick=()=>sendQuick40(mode)
}
