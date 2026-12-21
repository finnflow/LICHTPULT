'use strict'
// Optional, only after an explicit visual check of the panel's GIF compositor.
// A programme must stand alone after a power cycle. Never carry a predecessor
// across slots or use the pre-quantisation RGB source to infer equal pixels.
function transparent36(clip){
 return repackGif36(clip,80000)
}

// Generated scenes can start with a larger, finer source palette. That
// intermediate never goes to the panel. Keep the final 80 kB limit.
function repackGif36(clip,sourceLimit){
 try{
  const {data,d}=clip,{gif,bytes}=data
  if(data.transparent36||data.delta||!gif||gif.length+36!==bytes.length||
     bytes.length>sourceLimit||bytes[14]!==12||gif[gif.length-1]!==0x3b)return clip
  const source=new GifReader(gif),count=source.numFrames()
  if(source.width!==64||source.height!==16||count<2||count>1000||count!==d.length)return clip
  const first=source.frameInfo(0),start=first.palette_offset,colors=first.palette_size
  if(!start||!colors||colors>256)return clip
  const palette=Array.from({length:colors},(_,i)=>{
   const k=start+i*3
   return gif[k]<<16|gif[k+1]<<8|gif[k+2]
  })
  // Prefer a dark spare entry. A colour is free when it is not required
  // by ANY changed pixel in this frame, including a change back to black.
  const brightness=c=>(c>>16)+(c>>8&255)+(c&255)
  const order=palette.map((_,i)=>i).sort((a,b)=>brightness(palette[a])-brightness(palette[b]))
  const out=new Uint8Array(gif.length+2048),scratch=new Uint8Array(2048)
  const writer=new GifWriter(out,64,16,{loop:source.loopCount(),palette})
  const size=indices=>GifWriterOutputLZWCodeStream(scratch,0,Math.max(2,Math.log2(colors)),indices)
  let prev,changes=0,duration=0
  for(let i=0;i<count;i++){
   const h=source.frameInfo(i)
   if(h.x||h.y||h.width!==64||h.height!==16||h.interlaced||h.has_local_palette||
      h.palette_offset!==start||h.transparent_index!==null||h.disposal>1||
      h.delay<1||h.delay*10!==d[i])return clip
   duration+=d[i]
   const frame=new Uint8Array(1024)
   GifReaderLZWOutputIndexStream(gif,h.data_offset,frame,1024)
   const opts={delay:h.delay,disposal:1}
   let best=frame
   if(prev){
    const used=new Uint8Array(colors)
    for(let k=0;k<1024;k++)if(frame[k]!==prev[k])used[frame[k]]=1
    const skip=order.find(v=>!used[v])
    if(skip!==undefined){
     const delta=frame.slice()
     for(let k=0;k<1024;k++)if(frame[k]===prev[k])delta[k]=skip
     let cost=h.data_length
     // Short runs of unchanged pixels can break useful LZW phrases. Try
     // repainting those runs. A skipped pixel always matches its predecessor.
     for(const min of [1,3,8]){
      if(min>1)for(let k=0;k<1024;){
       if(delta[k]!==skip){k++;continue}
       let end=k+1
       while(delta[end]===skip)end++
       if(end-k<min)for(let j=k;j<end;j++)delta[j]=frame[j]
       k=end
      }
      const n=size(delta)
      if(n<cost){best=delta.slice();cost=n}
     }
     if(best!==frame){opts.transparent=skip;changes++}
    }
   }
   if(writer.addFrame(0,0,64,16,best,opts)>=gif.length)return clip
   prev=frame
  }
  const n=writer.end()
  // Marginal GIF savings can disappear in LZSS and escaping, and changing
  // the programme signature would forfeit an existing panel cache hit.
  if(!changes||duration!==data.duration||n>gif.length*.98||n+36>80000)return clip
  const encoded=out.slice(0,n),decoded=new GifReader(encoded)
  if(decoded.numFrames()!==count||decoded.frameInfo(0).transparent_index!==null)return clip
  // Compare both decoded streams with a fresh canvas per programme. The
  // ordinary preview may have been cached or may still show the raw RGB.
  const a=new Uint8ClampedArray(4096),b=new Uint8ClampedArray(4096)
  for(let i=0;i<count;i++){
   const meta=decoded.frameInfo(i)
   if(meta.delay*10!==d[i]||meta.disposal!==1)return clip
   source.decodeAndBlitFrameRGBA(i,a)
   decoded.decodeAndBlitFrameRGBA(i,b)
   for(let j=0;j<a.length;j++)if(a[j]!==b[j])return clip
  }
  const program=nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...encoded])
  const result={...clip,data:{...data,gif:encoded,bytes:program,transparent36:true}}
  delete result.preview
  return result
 }catch{return clip}
}

// No Bluetooth or implicit send. Gold brackets and ticks must remain steady
// while one cyan square travels back and forth without a coloured trail.
function probeTransparent36(){
 const f=[],d=[]
 for(let i=0;i<64;i++){
  const rgb=new Uint8ClampedArray(3072)
  function pixel(x,y,color){rgb.set(color,(y*64+x)*3)}
  const gold=[210,141,42],cyan=[34,193,201]
  for(let y=1;y<=14;y++)for(const x of [1,2,61,62])pixel(x,y,gold)
  for(let x=1;x<63;x++)if(x<7||x>56||x%4===0){
   pixel(x,1,gold);pixel(x,14,gold)
  }
  const left=6+Math.round(23*(1-Math.cos(2*Math.PI*i/64)))
  for(let x=left;x<left+6;x++)for(let y=5;y<11;y++)pixel(x,y,cyan)
  f.push(rgb);d.push(80)
 }
 const data=movieGif(f,d,80000,{crop:false})
 return transparent36({shot:{name:'Gold und Türkis',manual:true,cycle:data.duration},f,d,data})
}
