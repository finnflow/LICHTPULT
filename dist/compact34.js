'use strict'
// One complete loop in one programme. Keep the tempo and the full area of
// each frame: the panel cannot reliably composite cropped GIF rectangles.
function compact34(id,power,bpm,model=motif26(id)){
 if(!model||typeof model.draw!=='function'||model.score||model.build||model.premiere)
  throw Error('Ein einzelnes animiertes Motiv auswählen.')
 const beats=model.beats??beatsOf26(model.builtinId??id)
 if(![beats,bpm,power].every(Number.isFinite)||beats<=0||bpm<=0||power<0||power>1)
  throw Error('Bitte Länge, Tempo und Helligkeit prüfen.')
 const cycle=Math.round(beats*6000/bpm)*10
 const shot={pick:id,name:model.name,seed:.12,level:.8,manual:true,cycle,long:false}
 // The flight has 80 hand-timed samples, including the slow close-up.
 const n=(model.phase||beats<=8)?80:beats<=16?96:192
 const phase=model.phase||(i=>i/n)
 const frames=Array.from({length:n},(_,i)=>{
  const source=model.draw(phase(i)),rgb=new Uint8ClampedArray(3072)
  if(source?.length!==rgb.length)throw Error('Jedes Bild braucht 64 × 16 RGB-Pixel.')
  for(let k=0;k<rgb.length;k++){
   if(!Number.isFinite(source[k]))throw Error('Ungültiger Farbwert im Motiv.')
   rgb[k]=Math.round(power*source[k])
  }
  return rgb
 })
 function sample(stride){
  const f=[],d=[]
  let tick=0
  for(let i=0;i<n;i+=stride){
   const rgb=frames[i],prev=f[f.length-1]
   const end=Math.round(phase(i+stride)*cycle/10),ms=10*(end-tick)
   tick=end
   let same=!!prev&&!model.phase
   for(let k=0;same&&k<rgb.length;k++)if(rgb[k]!==prev[k])same=false
   if(same&&d[d.length-1]+ms<=655350)d[d.length-1]+=ms
   else {f.push(rgb);d.push(ms)}
  }
  return limit=>({shot,f,d,data:movieGif(f,d,limit,{crop:false})})
 }
 // Compare against the actual decoded colours. Scale the allowed RMS
 // error with the dimmer so darker scenes do not lose their highlights.
 function faithful(clip){
  if(!clip.data.lossy)return true
  const decoded=previewFrames(clip),{f}=clip
  let remaining=(7*power)**2*f.length*3072
  for(let i=0;i<f.length;i++){
   const a=f[i],b=decoded[i]
   for(let k=0;k<a.length;k++)remaining-=(a[k]-b[k])**2
   if(remaining<0)return false
  }
  return true
 }
 const encode=sample(1)
 if(model.phase)return encode(50000)
 // First reduce the palette, then use more bytes to protect gradients.
 // Only dense long designs need a half-rate pass. Reuse the same pixels
 // at exact even phases, keeping the author's beat count and loop length.
 try{
  const clip=encode(n>96?50000:n===80?33000:36000)
  if(faithful(clip))return clip
 }catch(error){
  if(!error.message.includes('größer als'))throw error
 }
 return n>96?sample(2)(50000):encode(46500)
}
