'use strict'
// Each cue is one existing 160-frame programme. The second value is a
// representative frame within that programme, independent of the start time.
const cues40=[
 ['Auftakt',40],['Sternenflug',83],['Beat-Drop',100],
 ['Flügel',71],['Laser',79],['Vinyl',78],
 ['Fanfare',34],['Messing',45],['Platin',48]
]
const extras40=[0,20,33]
const quickModes40=['solo','rotate','original','glanz','extended']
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
 if(!quickModes40.includes(mode)||!pad||!$('sheet').open||$('quick40').hidden||blocked31()||show.active)return
 if(mode==='extended'&&!$('experiment40').open||mode==='rotate'&&pad.id!=null)return
 if(needsGuide())return help()
 const start=performance.now(),solo=mode==='solo'
 const name=mode==='glanz'?'Premiere mit ruhigem Glanz':mode==='extended'?'Testfolge':mode==='original'?'Premiere':solo?pad.name:'Film ab '+pad.time
 const lock=busy=>{
  transfer=busy
  for(const p of q.pads)p.button.disabled=busy
  for(const key of quickModes40)$(key+'40').disabled=busy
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
   else if(mode==='glanz')parts=[...originals.slice(0,8),glanz40()]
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
