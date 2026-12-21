'use strict'
// Each cue is one existing 160-frame programme. The second value is a
// representative frame within that programme, independent of the start time.
const cues40=[
 ['Auftakt',40],['Sternenflug',83],['Beat-Drop',100],
 ['Flügel',71],['Laser',79],['Vinyl',78],
 ['Fanfare',34],['Messing',45],['Platin',48]
]
const extras40=[0,20,33]
const sceneModes41=['scene','reel','summit','journey','restore']
const quickModes40=['solo','rotate','original','glanz','extended',...sceneModes41]
const lengths41=[72,88,96]
// Only the two fixed Premiere cuts and two pairs of encores live in RAM.
// Each actual transfer still checks every programme with the panel.
const filmCache41=new WeakMap(),encores41=new Map(),journeyCache41=new WeakMap()
let finale41
const calmFinale41=()=>finale41??=glanz40()
let quick40=null
function chooseLength41(seconds){
 if(!quick40||!lengths41.includes(seconds)||transfer)return
 quick40.seconds=seconds
 for(const n of lengths41)$('length'+n).setAttribute('aria-pressed',String(n===seconds))
 say('space41',seconds===72?'7 von 9 Plätzen · zwei bleiben frei':'9 von 9 Plätzen · Film plus '+(seconds-72)+' s')
 say('guests41',seconds===72?'Die komplette Premiere mit allen 1.440 Bildern.':
  seconds===88?'Danach je acht Sekunden Aurum und Zugabe.':
  'Danach je vier Sekunden Warp, Spiegelkugel, Panther, Groove Crew, Doppelvinyl und Subwoofer.')
 say('extended40','Kompakt senden · '+seconds+' s')
}

function openQuick40(scenes=false){
 if(blocked31()||show.active)return
 if(!inPremiere36()||changed36()){selectArt(32);choose('List')}
 const film=preview30(master30(32,.85,120))
 preload34(film.master)
 const q=quick40={pads:[],current:null,still:paused,scenes:false,selection:0,tiles:[]}
 $('chapters40').replaceChildren()
 $('extras40').replaceChildren()
 $('experiment40').open=false
 $('calm41').checked=false
 chooseLength41(88)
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
 quickPage41(scenes)
 openSheet('quick40','Schnellstart')
 $('sheet').scrollTop=0
}

function drawScene41(q,ms){
 const {draws}=episodes41[q.selection]
 const frame=Math.floor(ms/50)%(draws.length*160)
 if(q.frame===frame)return
 q.frame=frame
 const fn=draws[Math.floor(frame/160)]
 const cached=cacheScene41.get(fn)
 const pixels=cached?previewFrames(cached)[frame%160]:pixelScene41(fn,(frame%160)/160)
 draw($('screen41'),pixels)
 $('time41').value=String(frame)
 const time=(frame/20).toFixed(1).replace('.',',')+' / '+(draws.length*8)+' s'
 say('seconds41',time)
 $('time41').setAttribute('aria-valuetext',time)
}

function chooseScene41(q,index){
 if(q!==quick40||!q.scenes||blocked31()||show.active)return
 q.selection=index;q.start=performance.now();q.held=0;q.last=-Infinity;q.frame=-1
 const {name,draws,description}=episodes41[index],seconds=draws.length*8
 for(const [i,tile] of q.tiles.entries())tile.setAttribute('aria-pressed',String(i===index))
 say('now41',name+' · '+seconds+' s')
 say('about41',description)
 say('scene40',iOS&&needsGuide()?guideLabel():name+' senden · '+seconds+' s')
 $('summit40').hidden=index!==0
 $('time41').max=String(20*seconds-1)
 $('screen41').setAttribute('aria-label','Vorschau · '+name)
 drawScene41(q,0)
}

function quickPage41(scenes){
 const q=quick40
 if(!q||blocked31()||show.active)return
 const named=typeof scenes==='string'&&Object.hasOwn(shows44,scenes)
 q.welt=named||scenes==='welt'||scenes==='linie'
 if(named)q.pen42=scenes
 if(scenes==='linie')q.pen42=true
 if(scenes==='welt')q.pen42=false
 scenes=scenes===true
 q.scenes=scenes
 $('welt42').hidden=!q.welt
 $('spiele42').setAttribute('aria-pressed',String(q.welt))
 $('pause40').disabled=false
 $('scenes41').hidden=!scenes
 $('filmPage41').hidden=scenes||q.welt
 $('premierePage41').setAttribute('aria-pressed',String(!scenes&&!q.welt))
 $('reelPage41').setAttribute('aria-pressed',String(scenes))
 if(q.welt)open42(q)
 else if(scenes){
  if(!q.tiles.length){
   $('gallery41').replaceChildren()
   for(const [i,m] of episodes41.entries()){
    const tile=item(m.name,pixelScene41(m.draws[0],m.poster),'pad40')
    tile.onclick=()=>chooseScene41(q,i)
    tile.setAttribute('aria-label',m.name+' · '+m.draws.length*8+' s')
    $('gallery41').append(tile)
    q.tiles.push(tile)
   }
  }
  chooseScene41(q,q.selection)
 }else{
  say('now41','Premiere · 120 BPM · 85 %')
  q.start=performance.now();q.held=0;q.last=-Infinity
 }
 progressQuick40(q.welt?'Vorschau · Erst Senden wechselt den Film.':scenes?'Vorschau · 85 % · 120 BPM. Erst Senden ersetzt die Anzeige.':
  'Wählen zeigt die Vorschau. Senden ersetzt die Anzeige und lädt fehlende Teile nach.')
 $('sheet').scrollTop=0
}

function paintQuick40(now){
 const q=quick40
 if(!q||q.still||(!q.welt&&now-q.last<48)||transfer)return
 q.last=now
 if(q.welt)return draw42(q,Math.max(0,now-q.start))
 if(q.scenes)return drawScene41(q,Math.max(0,now-q.start))
 const pad=q.current
 draw(pad.canvas,pad.frame(Math.max(0,now-q.start)%pad.duration))
}

function progressQuick40(text,progress=null,error=false){
 $('progress40').hidden=progress==null
 if(progress!=null)$('progress40').value=progress
 $('result40').classList.toggle('error',error)
 say('result40',text)
}

async function prepareCompact41(originals,seconds,calm,progress){
 if(!lengths41.includes(seconds))throw Error('Bitte eine Filmlänge auswählen.')
 const pause=()=>new Promise(resolve=>setTimeout(resolve,0))
 const finale=calm?calmFinale41():originals[8]
 let film=filmCache41.get(finale)
 if(!film){
  const parts=reserveParts41([...originals.slice(0,8),finale])
  film=[]
  for(let i=1;i<=7;i++){
   progress('Kompakt · Filmteil '+i+' von 7 wird geprüft …')
   await pause()
   film.push(parts.next().value)
  }
  filmCache41.set(finale,film)
 }
 if(seconds===72)return film.slice()
 if(!encores41.has(seconds)){
  const items=[]
  for(const ids of seconds===88?[[0],[33]]:[[20,22,25],[23,18,24]]){
   progress('Zugaben · Gruppe '+(items.length+1)+' von 2 wird geprüft …')
   await pause()
   const clips=ids.map(id=>compact34(id,.85,120))
   items.push(ids.length===1?clips[0]:group41(...clips))
  }
  encores41.set(seconds,items)
 }
 return film.concat(encores41.get(seconds))
}

async function prepareJourney41(clips,progress){
 const key=clips[8]
 if(journeyCache41.has(key))return journeyCache41.get(key)
 const parts=[]
 let chapter=0
 for(const part of reelSteps41(clips)){
  if(part)parts.push(part)
  progress(part?'Filmteil '+parts.length+' von 9 geprüft …':'Farben · Kapitel '+(++chapter)+' von 14 …')
  await new Promise(resolve=>setTimeout(resolve,0))
 }
 if(parts.length!==9||parts.reduce((n,c)=>n+c.data.duration,0)!==112000)
  throw Error('Die Filmlänge stimmt nicht. Nichts gesendet.')
 journeyCache41.set(key,parts)
 return parts
}

async function sendQuick40(mode){
 const q=quick40,pad=q?.current
 const stage=mode==='welt'||mode==='zurueck'
 if(!q||q.welt!==stage||stage&&$('welt42').hidden)return
 const order=mode==='welt'?running42(q).slice():null
 if(order&&!order.length)return
 if((!stage&&!quickModes40.includes(mode))||!pad||!$('sheet').open||$('quick40').hidden||blocked31()||show.active)return
 if(q.scenes!==sceneModes41.includes(mode)||mode==='summit'&&q.selection!==0)return
 if(mode==='extended'&&!$('experiment40').open||mode==='rotate'&&pad.id!=null)return
 if(needsGuide())return help()
 const start=performance.now(),solo=mode==='solo'
 const calm=$('calm41').checked,seconds=q.seconds
 const scene=episodes41[q.selection]
 const name=({welt:order?.length===1?catalog42(q)[order[0]][0]:q.welt?info44(q.pen42).name:'Premiere',zurueck:'Premiere',scene:scene.name,reel:'Vier Szenen',summit:'Premiere mit Kilimandscharo',journey:'Premiere mit allen vier Szenen',restore:'Premiere',
  original:'Premiere',glanz:'Premiere mit ruhigem Glanz',solo:pad.name,rotate:'Film ab '+pad.time,
  extended:'Kompakt · '+seconds+' s'+(calm?' mit ruhigem Glanz':'')})[mode]
 const lock=busy=>{
  transfer=busy
  controls42(q,busy)
  for(const p of q.pads)p.button.disabled=busy
  for(const tile of q.tiles)tile.disabled=busy
  for(const id of ['time41','premierePage41','reelPage41'])$(id).disabled=busy
  for(const key of quickModes40)$(key+'40').disabled=busy
  for(const n of lengths41)$('length'+n).disabled=busy
  $('calm41').disabled=busy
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
  const plan=mode==='reel'||mode==='journey'?scenePlan41([0,1,2,3]):mode==='scene'||mode==='summit'?scenePlan41([q.selection]):[]
  const count=order?order.length:solo?1:mode==='scene'||mode==='reel'?plan.length:mode==='extended'&&seconds===72?7:9
  if(panel.capacity<count)throw Error('Für diese Auswahl braucht das Schild '+(count===1?'einen Platz':(count===9?'neun':count)+' Plätze')+'. Nichts gesendet.')
  if((order||mode==='extended'||plan.length)&&!panel.canReadVersion)
   throw Error((order?'Lichtspiele':plan.length?'Diese Szene':'Kompakt')+' braucht ein Schild mit 4.096 Byte pro Block. Nichts gesendet.')
  let parts=[]
  if(order)parts=listReels42(order,q.pen42,tick44(q))
  else if(solo&&pad.id!=null)parts=[compact34(pad.id,.85,120)]
  else if(!plan.length||mode==='summit'||mode==='journey'){
   // Reuse the original bytes even if compact encoding is active elsewhere.
   const originals=await prepare34(master30(32,.85,120),text=>feedback(text))
   if(solo)parts=[originals[pad.index]]
   else if(mode==='rotate')parts=originals.slice(pad.index).concat(originals.slice(0,pad.index))
   else if(mode==='glanz'||mode==='journey')parts=[...originals.slice(0,8),calmFinale41()]
   else if(mode==='extended')parts=await prepareCompact41(originals,seconds,calm,feedback)
   else if(mode==='summit')parts=await prepareCompact41(originals,72,true,feedback)
   else parts=originals
  }
  for(const {draw,name} of plan){
   if(!cacheScene41.has(draw)){
    feedback(name+' wird vorbereitet …')
    await new Promise(resolve=>setTimeout(resolve,0))
   }
   parts.push(renderScene41(draw,name))
  }
  if(mode==='journey')parts=await prepareJourney41(parts,feedback)
  if(!panel.selected)throw Error('Schild getrennt.')
  const result=await(parts.length===1?panel.send(parts[0]):panel.sendSequence(parts))
  const ms=Math.round(performance.now()-start)
  const hits=(result.items||[result]).filter(item=>item.cached).length
  const missing=parts.length-hits
  const retry=result.attempts>1?result.attempts+' Versuche. Im letzten Versuch · ':''
  feedback(name+' bestätigt · '+ms+' ms ab Klick · '+retry+hits+'/'+parts.length+' Treffer · '+
   (missing?missing+' nachgeladen':'nichts nachgeladen')+'.')
 }catch(error){feedback(error.message,true)}
 finally{lock(false)}
}

function setupQuick40(){
 setup42()
 $('premierePage41').onclick=()=>quickPage41(false)
 $('reelPage41').onclick=()=>quickPage41(true)
 $('time41').oninput=()=>{
  const q=quick40
  if(!q?.scenes||transfer)return
  q.held=50*Number($('time41').value)
  q.still=true
  say('pause40','Abspielen')
  drawScene41(q,q.held)
 }
 for(const n of lengths41)$('length'+n).onclick=()=>chooseLength41(n)
 $('quickOpen40').onclick=()=>{if(!$('quickOpen40').hidden)openQuick40('opening')}
 $('pause40').onclick=()=>{
  const q=quick40
  if(!q||transfer||q.welt&&!running42(q).length)return
  const now=performance.now()
  if(q.still)q.start=now-q.held
  else q.held=now-q.start
  q.still=!q.still
  say('pause40',q.still?'Abspielen':'Pause')
 }
 for(const mode of quickModes40)$(mode+'40').onclick=()=>sendQuick40(mode)
}

// The first 64 seconds keep their original native programmes. Change the
// illumination while all letters show their silver side, where the gold
// phase is completely hidden. Preserve the 12 s mechanical clock.
function glanz40(){
 const {PI,abs,sin,cos,min,max,exp,round,floor}=Math
 const unit=v=>max(0,min(1,v)),smooth=v=>{v=unit(v);return v*v*(3-2*v)}
 const glow=v=>exp(-v*v)
 const colors=[0,0x231e48,0x4c5896,0x7dafe2,0xccedff,0xffffff].map(c=>[c>>16,c>>8&255,c&255])
 const shades=Array.from({length:48},(_,i)=>{
  const u=i*5/47,k=min(floor(u),4)
  return colors[k].map((c,j)=>round(c+(colors[k+1][j]-c)*(u-k)))
 })
 const silver=v=>shades[round(47*unit(v))]
 const gold=dinner29[0].draw,mask=new Float32Array(1024)
 for(let j=0;j<12;j++){
  const f=gold(j/12)
  for(let i=0;i<1024;i++)mask[i]=max(mask[i],unit((f[3*i]+f[3*i+1])/454))
 }
 const letters=[[2,10],[12,20],[22,28],[30,38],[40,48],[50,52],[54,62]]
 const master=master30(32,.85,120)
 function draw(t){
  if(t<3/8)return master.draw((8+t)/9)
  // Opus starts at phase 1/2 of Aurum. Its eight-second sweep is already
  // on the returning gold face of every letter, without a second wipe.
  const f=gold(t+.5-floor(t+.5)),b=(1+2*t)*16/3
  if(b>=15.26)return f
  // Keep the bevel warm while the moving softbox is just outside the
  // letterforms. The fully settled face uses the unmodified Aurum palette.
  const key=31.5+41*sin(2*PI*(t+.5)-.46)
  const warmth=.16*(1-smooth((b-15)/.26))
  for(let i=0;i<1024;i++){
   const u=(i%64)+.43*((i>>6)-7.5)
   f[3*i+2]*=1-warmth*smooth((abs(u-key)-8)/7)
  }
  const p=b*PI/8,out=new Uint8ClampedArray(3072)
  for(const [j,[lo,hi]] of letters.entries()){
   const turn=1+smooth((b-9.4-(6-j)*.56)/2.5)
   const angle=PI*turn,flat=abs(cos(angle)),depth=sin(angle)
   const cold=turn<1.5,edge=abs(depth),glint=7.5+8*cos(p*2+j*.25)
   for(let x=lo;x<hi;x++)for(let y=2;y<14;y++){
    const i=x+64*y,weight=mask[i]
    if(!weight)continue
    const bevel=.068*(mask[i+64]-mask[i-64])+.042*(mask[i+1]-mask[i-1])
    const face=silver(weight*(.73+.13*cos(.75*y-.15*x+p)+bevel+.31*glow((y-glint)/1.9)))
    const side=silver(weight*(.32+.34*edge+.24*glow((y-glint)/2.6)))
    const cy=7.5+(y-7.5)*flat,front=cy-depth*1.35
    const a=min(cy+depth*1.35,front),z=max(cy+depth*1.35,front)
    for(let row=max(0,floor(a));row<=min(15,Math.ceil(z));row++){
     const frontArea=unit((1+flat)*.5-abs(row-front))
     const wall=unit(.5+min(row-a,z-row)),k=3*(x+row*64)
     for(let c=0;c<3;c++){
      const value=cold?face[c]:f[3*i+c]
      out[k+c]=max(out[k+c],value*frontArea,side[c]*wall*edge)
     }
    }
   }
  }
  return out
 }
 return compileCinema30({...master,draw,beats:16,slots:1})[0]
}
