'use strict'
// draw(t) sees one continuous, normalized 0 <= t < 1 over the entire film.
// Slot boundaries are transport details. Round absolute GIF ticks once so
// even a fractional number of beats per slot never shifts a later downbeat.
// Yield between programs to let the UI repaint. Validate all before sending.
function* cinemaParts30({draw,beats,bpm=120,power=.85,slots=9,fps=20,name='Film',pick,score,chapters}={}){
 if(typeof draw!=='function'||!Number.isInteger(slots)||slots<1||slots>9)
  throw Error('Ein Film braucht eine Zeichenfunktion und einen bis neun Plätze.')
 if(![beats,bpm,power,fps].every(Number.isFinite)||beats<=0||bpm<=0||fps<=0||fps>100||power<0||power>1)
  throw Error('Bitte Länge, Tempo, Helligkeit und Bildrate prüfen.')
 const ticks=Math.round(6000*beats/bpm)
 if(!Number.isSafeInteger(ticks)||ticks<slots||ticks>slots*240*65535)
  throw Error('Die Filmlänge passt nicht zu den gewählten Programmplätzen.')
 const frames=Math.max(slots,Math.min(slots*240,ticks,Math.round(ticks*fps/100)))
 // In a nine-scene score of equal lengths, start each programme on the
 // first sample of its chapter, just like jump32. Rounding down would
 // leak the previous scene into the next programme even at a hard cut.
 // Keep the original sampling clock, blends and all other film splits.
 const aligned=score===true&&slots===9&&chapters?.length===slots&&
  chapters.every((c,i)=>c.beats===beats/slots&&c.start===i*c.beats)
 const boundary=i=>aligned?Math.ceil(i*frames/slots):Math.round(i*frames/slots)
 const at=i=>Math.round(i*ticks/frames)
 function same(a,b){
  if(!a)return false
  for(let i=0;i<3072;i++)if(a[i]!==b[i])return false
  return true
 }
 for(let slot=0;slot<slots;slot++){
  const first=boundary(slot),n=boundary(slot+1)-first
  const start=at(first),span=at(first+n)-start
  const shot={pick,name,cycle:span*10,manual:true}
  const images=[]
  for(let i=0;i<n;i++){
   const pixels=draw(frames%slots===0?(slot+i/n)/slots:(first+i)/frames)
   if(pixels?.length!==3072)throw Error('Jedes Bild braucht 64 × 16 RGB-Pixel.')
   const rgb=new Uint8ClampedArray(3072)
   for(let j=0;j<3072;j++){
    if(!Number.isFinite(pixels[j]))throw Error('Ungültiger Farbwert im Film.')
    rgb[j]=Math.round(pixels[j]*power)
   }
   images.push(rgb)
  }
  // Prefer smooth motion. If a complex shot would lose most of its
  // palette, compare a slightly sparser cut before sacrificing colour.
  // Reuse sampled poses and their original times, never synthesize filler.
  const tick=i=>at(first+i)-start
  const target=Math.min(n,Math.max(Math.ceil(span/65535),Math.round(span*.16)))
  // Only for extreme detail: a four-colour fallback can destroy subtle
  // highlights. Give it one more chance at roughly 13 fps.
  const floor=Math.min(target,Math.max(1,Math.round(span*.128)))
  let best
  for(let count=n;;){
   const f=[],d=[]
   for(let j=0;j<count;j++){
    const i=Math.round(j*n/count),next=Math.round((j+1)*n/count)
    const delay=10*(tick(next)-tick(i)),a=images[i]
    if(d.length&&d[d.length-1]+delay<=655350&&same(f[f.length-1],a))d[d.length-1]+=delay
    else{f.push(a);d.push(delay)}
   }
   try{
    const data=movieGif(f,d,80000,{crop:false})
    if(!best||!data.lossy||data.colors>best.data.colors)best={shot,f,d,data}
    if(!data.lossy||data.colors>=16||count<=target&&(data.colors>4||count<=floor))break
   }catch(error){
    if(!error.message.includes('größer als')||count<=Math.ceil(span/65535))throw error
   }
   const next=Math.floor(count*.8)
   count=Math.max(next,count>target?target:count>floor?floor:1)
  }
  yield best
 }
}
function compileCinema30(options){return Array.from(cinemaParts30(options))}
