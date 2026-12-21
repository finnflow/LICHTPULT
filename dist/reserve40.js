'use strict'
// Offline experiment for the measured 72 s premiere. No I/O. Use only after
// testing transparency, local colour tables and long GIFs on the target panel.
// The cuts were chosen offline over lossless GIF representations of the source.
function reserve40(clips,places=2){
 const lengths=[67599,71497,73491,76386,78045,79632,76732,71609,73521]
 if(!Array.isArray(clips)||clips.length!==9||![1,2].includes(places)||
    clips.some((c,i)=>c?.data?.bytes?.length!==lengths[i]||c.f.length!==160||
      c.d.length!==160||c.d.some(ms=>ms!==50)))throw Error('Die Original-Premiere mit 72 Sekunden wird benötigt.')
 const cuts=places===2?
   [[196,0],[383,1,2],[568,2,3],[770,3,4],[986,5],[1226,6],[1440,8]]:
   [[160,0],[350,1],[535,2,3],[740,3,4],[960,5],[1120,6],[1280,7],[1440,8]]
 const slots=clips.map(c=>{
  const {gif}=c.data,original=new GifReader(gif)
  const packed=transparent36(c).data.gif,delta=new GifReader(packed)
  const {palette_size:n,palette_offset:p}=original.frameInfo(0)
  const palette=Array.from({length:n},(_,i)=>gif[p+i*3]<<16|gif[p+i*3+1]<<8|gif[p+i*3+2])
  return {original,delta,palette,gif,packed}
 })
 const scratch=new Uint8Array(2048),film=[]
 let from=0
 for(const [to,...bases] of cuts){
  const palette=[...new Set(bases.flatMap(i=>slots[i].palette))]
  while(palette.length&(palette.length-1))palette.push(0)
  const buf=new Uint8Array(80000)
  const writer=new GifWriter(buf,64,16,{loop:0,palette}),d=[],f=[]
  for(let n=from;n<to;n++){
   const index=Math.floor(n/160),j=n%160
   const {original,delta,palette:colors,gif,packed}=slots[index]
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
  film.push({shot:{name:'Premiere · '+(film.length+1),manual:true,cycle:duration},d,f,
   data:{gif:encoded,bytes,frames:d.length,duration,colors:palette.length,delta:false,lossy:true,transparent36:true,reserve40:true}})
  from=to
 }
 return film
}
