'use strict'
// The cuts were chosen offline against both 72 s masters. Decode and
// compare every frame before passing a programme to the sender.
function reserve40(clips,places=2){
 return Array.from(reserveParts41(clips,places))
}
function* reserveParts41(clips,places=2){
 const lengths=[67599,71497,73491,76386,78045,79632,76732,71609,73521]
 if(clips?.[8]?.data?.bytes?.length===72668)lengths[8]=72668
 if(!Array.isArray(clips)||clips.length!==9||![1,2].includes(places)||
    clips.some((c,i)=>c?.data?.bytes?.length!==lengths[i]||c.f.length!==160||
      c.d.length!==160||c.d.some(ms=>ms!==50)))throw Error('Die Original-Premiere mit 72 Sekunden wird benötigt.')
 const cuts=places===2?
   [[196,0],[383,1,2],[568,2,3],[770,3,4],[986,5],[1226,6],[1440,8]]:
   [[160,0],[350,1],[535,2,3],[740,3,4],[960,5],[1120,6],[1280,7],[1440,8]]
 const slots=[]
 function source(i){
  if(slots[i])return slots[i]
  const c=clips[i]
  const {gif}=c.data,original=new GifReader(gif)
  const packed=transparent36(c).data.gif,delta=new GifReader(packed)
  const {palette_size:n,palette_offset:p}=original.frameInfo(0)
  const palette=Array.from({length:n},(_,i)=>gif[p+i*3]<<16|gif[p+i*3+1]<<8|gif[p+i*3+2])
  return slots[i]={original,delta,palette,gif,packed}
 }
 const scratch=new Uint8Array(2048)
 let from=0,part=0
 for(const [to,...bases] of cuts){
  const palette=[...new Set(bases.flatMap(i=>source(i).palette))]
  while(palette.length&(palette.length-1))palette.push(0)
  const buf=new Uint8Array(80000)
  const writer=new GifWriter(buf,64,16,{loop:0,palette}),d=[],f=[]
  for(let n=from;n<to;n++){
   const index=Math.floor(n/160),j=n%160
   const {original,delta,palette:colors,gif,packed}=source(index)
   const h=(n===from?original:delta).frameInfo(j),skip=h.transparent_index
   const pixels=new Uint8Array(1024)
   GifReaderLZWOutputIndexStream(n===from?gif:packed,h.data_offset,pixels,1024)
   // Each changed colour must have a distinct index from the skip marker.
   // Preserve atoms within one palette. A local table can avoid requantising
   // when the next scene would need more than the global 256 entries.
   function attempt(local){
    const map=new Int16Array(256).fill(-1),used=new Uint8Array(256)
    const table=local?[]:palette,opts={delay:h.delay,disposal:1}
    for(const v of pixels)if(map[v]<0&&(local||v!==skip)){
     const w=local?table.push(colors[v])-1:table.indexOf(colors[v])
     if(w<0)return null
     map[v]=w;used[w]=1
    }
    if(local){
     while(table.length<2||table.length&(table.length-1))table.push(0)
     opts.palette=table
    }
    if(skip!==null){
     if(!local){
      const t=used.indexOf(0)
      if(t<0||t>=table.length)return null
      map[skip]=t
     }
     opts.transparent=map[skip]
    }
    const out=pixels.map(v=>map[v])
    const size=(local?3*table.length:0)+GifWriterOutputLZWCodeStream(scratch,0,Math.max(2,Math.log2(table.length)),out)
    return {size,out,opts}
   }
   const global=attempt(false),local=attempt(true)
   const {out,opts}=global&&global.size<=local.size?global:local
   if(writer.addFrame(0,0,64,16,out,opts)>79963)throw Error('Programm zu groß.')
   f.push(clips[index].f[j]);d.push(50)
  }
  const size=writer.end(),encoded=buf.slice(0,size),reader=new GifReader(encoded)
  if(reader.numFrames()!==to-from||to-from>240||reader.loopCount()!==0||
    reader.frameInfo(0).transparent_index!==null)throw Error('Ungültiger Schnitt.')
  const actual=new Uint8ClampedArray(4096),expected=new Uint8ClampedArray(4096)
  for(let n=from;n<to;n++){
   const j=n-from
   reader.decodeAndBlitFrameRGBA(j,actual)
   slots[Math.floor(n/160)].original.decodeAndBlitFrameRGBA(n%160,expected)
   if(reader.frameInfo(j).delay!==5||actual.some((v,i)=>v!==expected[i]))throw Error('Abweichung bei Bild '+n)
  }
  const bytes=nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,size>>>24,size>>>16&255,size>>>8&255,size&255,...encoded])
  const duration=d.length*50
  yield {shot:{name:'Premiere · '+(++part),manual:true,cycle:duration},d,f,
   data:{gif:encoded,bytes,frames:d.length,duration,colors:palette.length,delta:false,lossy:true,transparent36:true,reserve40:true}}
  from=to
 }
}
// Join up to three already quantised clips. This does not quantise either clip again.
// Project each source's skip token onto the shared palette and keep a full
// opaque first frame at each boundary, including the second guest's first frame.
function group41(...incoming){
 if(incoming.length<2||incoming.length>3)throw Error('Zwei oder drei Motive auswählen.')
 const slots=incoming.map(clip=>{
  const c=transparent36(clip),{gif}=c.data,reader=new GifReader(gif)
  const {palette_size:n,palette_offset:p}=reader.frameInfo(0)
  if(!p||reader.width!==64||reader.height!==16||reader.numFrames()!==c.d.length||
     c.f.length!==c.d.length||reader.frameInfo(0).transparent_index!==null)
   throw Error('Vollständige Einzelmotive benötigt.')
  const palette=Array.from({length:n},(_,i)=>gif[p+i*3]<<16|gif[p+i*3+1]<<8|gif[p+i*3+2])
  return {gif,reader,palette,c}
 })
 const palette=[...new Set(slots.flatMap(s=>s.palette))]
 if(palette.length>256||incoming.reduce((sum,c)=>sum+c.d.length,0)>240)throw Error('Die Gruppe überschreitet die Bild- oder Farbgrenze.')
 while(palette.length<2||palette.length&(palette.length-1))palette.push(0)
 const buf=new Uint8Array(80000),writer=new GifWriter(buf,64,16,{loop:0,palette})
 for(const {gif,reader,palette:colors,c} of slots){
  const lut=colors.map(v=>palette.indexOf(v))
  for(let i=0;i<reader.numFrames();i++){
   const h=reader.frameInfo(i),indices=new Uint8Array(1024)
   if(h.interlaced||h.has_local_palette||h.x||h.y||h.width!==64||h.height!==16||h.disposal>1||h.delay*10!==c.d[i])
    throw Error('Ungeeignetes GIF für die Zugabe.')
   GifReaderLZWOutputIndexStream(gif,h.data_offset,indices,1024)
   const opts={delay:h.delay,disposal:1}
   const skip=h.transparent_index
   if(skip!==null){
    const used=new Uint8Array(palette.length)
    for(const v of indices)if(v!==skip)used[lut[v]]=1
    opts.transparent=used.indexOf(0)
    if(opts.transparent<0)throw Error('Kein freier Farbwert für den Bildwechsel.')
   }
   for(let j=0;j<1024;j++)indices[j]=indices[j]===skip?opts.transparent:lut[indices[j]]
   if(writer.addFrame(0,0,64,16,indices,opts)>79963)throw Error('Die Gruppe ist zu groß.')
  }
 }
 const n=writer.end(),gif=buf.slice(0,n),check=new GifReader(gif),img=new Uint8ClampedArray(4096)
 let k=0
 for(const c of incoming){
  const src=new GifReader(c.data.gif),ref=new Uint8ClampedArray(4096)
  if(check.frameInfo(k).transparent_index!==null)throw Error('Ungültiger Wechsel.')
  for(let j=0;j<c.d.length;j++,k++){
   src.decodeAndBlitFrameRGBA(j,ref);check.decodeAndBlitFrameRGBA(k,img)
   if(check.frameInfo(k).delay*10!==c.d[j]||img.some((v,i)=>v!==ref[i]))throw Error('Abweichung in der Zugabe.')
  }
 }
 if(k!==check.numFrames())throw Error('Falsche Anzahl an Bildern.')
 const bytes=nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif])
 const f=incoming.flatMap(c=>c.f),d=incoming.flatMap(c=>c.d),duration=d.reduce((s,t)=>s+t,0)
 return {shot:{name:incoming.map(c=>c.shot.name).join(' · '),manual:true,cycle:duration},f,d,
  data:{gif,bytes,duration,frames:k,colors:palette.length,delta:false,lossy:true,transparent36:true,group41:true}}
}
