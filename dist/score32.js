'use strict'
// A film is one renderer on a beat clock. Chapters never refer to a hardware
// slot, a local library index, or a program supplied by the author.
function compileScore32(obj){
 const fail=message=>{throw Error(message)}
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
 function fields(item,allowed){
  if(Object.keys(item).some(k=>!allowed.includes(k)))
   fail('Zulässige Felder sind '+allowed.join(', ')+'.')
 }
 function transition(value){
  if(!['fade','wipe','iris','cut'].includes(value))
   fail('Wähle für den Übergang fade, wipe, iris oder cut.')
  return value
 }
 if(!record(obj)||obj.format!=='lichtpult-show-1')fail('Erwarte einen Film im Format „lichtpult-show-1“.')
 fields(obj,['format','name','bpm','transition','scenes'])
 const {bpm,scenes}=obj,name=typeof obj.name==='string'?obj.name.trim():''
 if(!name||name.length>32||/[<>\u0000-\u001f]/.test(name))fail('Gib dem Film einen Namen mit 1 bis 32 Zeichen.')
 if(bpm!==undefined&&(!Number.isInteger(bpm)||bpm<96||bpm>150))
  fail('Das Tempo muss eine ganze Zahl von 96 bis 150 BPM sein.')
 if(!Array.isArray(scenes)||!scenes.length||scenes.length>9)fail('Ein Film braucht 1 bis 9 Szenen.')
 const style=transition(obj.transition===undefined?'fade':obj.transition)
 let size
 try{size=JSON.stringify(obj).length}catch{fail('Bitte nur einfache JSON-Szenen einfügen.')}
 if(size>24000)fail('Der Film darf höchstens 24000 JSON-Zeichen enthalten.')

 function source(scene){
  if(scene.format==='lichtpult-1')return compilePixel26(scene)
  if('motif' in scene){
   fields(scene,['motif','beats'])
   const id=scene.motif
   if(!Number.isInteger(id)||id<0||id>37||!motifs[id])fail('Nutze eine Motivnummer von 0 bis 37.')
   return id===32?opus30:motifs[id]
  }
  if('text' in scene){
   fields(scene,['text','colors','effect','speed','beats'])
   if(scene.speed!==undefined&&(!Number.isInteger(scene.speed)||scene.speed<60||scene.speed>150))
    fail('speed muss eine ganze Zahl von 60 bis 150 sein.')
   if(scene.effect!==undefined&&(typeof scene.effect!=='string'||!Object.prototype.hasOwnProperty.call(effectLabels,scene.effect)))
    fail('Nutze für effect shine, stars, wave oder laser.')
   const {text,colors,speed,effect}=design26(JSON.stringify(scene))
   const textScene=textScene26(text,colors,speed,effect)
   // Fit an integer number of passes. Changing the playback BPM later
   // scales the whole choreography together, without losing the last word.
   const passes=Math.max(1,Math.round(scene.beats*60000/(bpm||120)/textScene.cycle))
   return {name:text,draw:t=>textScene.draw((t*passes)%1)}
  }
  fail('Nutze motif, text mit colors oder ein Motiv im Format „lichtpult-1“.')
 }

 let beats=0
 const parts=Array.from(scenes,(item,index)=>{
  try{
   if(!record(item))fail('Gib ein JSON-Objekt an.')
   const {transition:exit=style,...scene}=item
   const start=beats,span=scene.beats
   if(![8,16,32,48,64,96,128,144].includes(span))
    fail('beats muss 8, 16, 32, 48, 64, 96, 128 oder 144 sein.')
   beats+=span
   if(beats>144)fail('Der Film hat mehr als 144 Schläge. Kürze eine Szene.')
   return {start,beats:span,exit:transition(exit),model:source(scene)}
  }catch(error){fail('Szene '+(index+1)+' · '+error.message)}
 })
 const chapters=parts.map(p=>({name:p.model.name,start:p.start,beats:p.beats}))
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 const masks=new Map()
 function mask(style){
  if(style==='fade')return null
  if(!masks.has(style)){
   const map=new Float32Array(1024)
   for(let i=0;i<1024;i++){
    const x=(i%64-31.5)/31.5,y=((i>>6)-7.5)/7.5
    map[i]=style==='iris'?Math.hypot(x,.62*y)/1.18:.5+.42*x+.08*y
   }
   masks.set(style,map)
  }
  return masks.get(style)
 }
 // Blend the outgoing and incoming poses in approximate linear light.
 // The moving seam picks up the colour of the brighter surface.
 function blend(a,b,style,t){
  const map=mask(style),u=smooth(t),edge=1.28*u-.14,light=.29*Math.sin(Math.PI*t)
  const out=new Uint8ClampedArray(3072)
  for(let i=0;i<1024;i++){
   const d=map?edge-map[i]:0,w=map?smooth(.5+4*d):u
   const gleam=map?light*Math.exp(-840*d*d):0
   for(let k=3*i;k<3*i+3;k++){
    const x=a[k],y=b[k]
    out[k]=Math.sqrt(x*x+(y*y-x*x)*w)+gleam*Math.max(x,y)
   }
  }
  return out
 }
 function draw(t){
  const beat=((t-Math.floor(t))*beats)%beats
  const i=parts.findIndex(p=>beat<p.start+p.beats),p=parts[i],q=parts[(i+1)%parts.length]
  const local=beat-p.start,tail=p.beats-local,a=p.model.draw(local/p.beats)
  if(tail>=2||p.exit==='cut')return a
  // Pre-roll the next loop. Ease into its exact first pose in the last
  // fraction of a beat, even for a formula that is not periodic at t = 1.
  let b=p===q?a:q.model.draw(1-tail/q.beats)
  if(tail<.4){
   q.first??=q.model.draw(0)
   b=blend(b,q.first,'fade',1-tail/.4)
  }
  return p===q?b:blend(a,b,p.exit,1-tail/2)
 }
 return {name,beats,draw,continuous:true,score:true,poster:.15,chapters,preferredBpm:bpm}
}
