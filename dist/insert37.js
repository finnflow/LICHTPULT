'use strict'
// A single eight-second programme. Keep the two original cuts intact,
// including their decoded colours. The input clips may be shared by preload34.
function insert37(baseClip,singleClip){
 function valid(c){
  return c?.f?.length>0&&c.f.length===c.d?.length&&c.f.length<=224&&
   c.f.every(p=>p?.length===3072)&&c.d.every(ms=>Number.isSafeInteger(ms)&&ms>0&&ms<=655350)
 }
 if(!valid(baseClip)||baseClip.d.reduce((n,d)=>n+d,0)!==8000||!baseClip.data?.gif)
  throw Error('Bitte einen achtsekündigen Teil der Premiere wählen.')
 if(!valid(singleClip))throw Error('Bitte ein Einzelmotiv mit gültigen Bildern wählen.')
 const {f:source,d:delays}=singleClip,cycle=delays.reduce((n,d)=>n+d,0)
 const original=previewFrames({data:baseClip.data,d:baseClip.d})
 const shot={name:singleClip.shot?.name||'Einspieler',cycle:8000,manual:true}

 // Eight 50 ms samples of the moving original at each end. Reveal the
 // first pose from the centre and close onto the original in reverse.
 // The seam borrows its glow from the two images, including their dimmer.
 function edge(index){
  const into=index<8,j=into?index:159-index
  const ms=50*index
  let k=0,end=baseClip.d[0]
  while(end<=ms)end+=baseClip.d[++k]
  if(j===0)return new Uint8ClampedArray(baseClip.f[into?0:baseClip.f.length-1])
  const a=original[k],b=source[into?0:source.length-1],out=new Uint8ClampedArray(3072)
  const t=j/8,s=t*t*(3-2*t)
  for(let i=0;i<1024;i++){
   const x=(i%64-31.5)/32,y=((i>>6)-7.5)/8
   const dist=1.38*s-.18-Math.abs(x+.065*y)
   const w=Math.min(1,Math.max(0,.5+2.2*dist)),mix=w*w*(3-2*w)
   const rim=.22*Math.sin(Math.PI*t)*Math.exp(-150*dist*dist)
   for(let p=3*i;p<3*i+3;p++)
    out[p]=Math.sqrt(a[p]**2*(1-mix)+b[p]**2*mix)+rim*Math.max(a[p],b[p])
  }
  return out
 }
 const intro=Array.from({length:8},(_,i)=>edge(i))
 const outro=Array.from({length:8},(_,i)=>edge(152+i))

 // Reserve the two cuts in the same global table as the body. Repacking
 // avoids local palettes, cropped frames and dependence on prior slots.
 function anchored(f,d,limit){
  let draft
  try{draft=movieGif(f,d,limit,{crop:false})}
  catch(error){if(error.message.includes('größer als'))return null;throw error}
  const images=previewFrames({data:draft,d})
  images[0]=original[0];images[images.length-1]=original[original.length-1]
  const colors=new Map([[0,0]]),palette=[0]
  const key=(a,k)=>a[k]<<16|a[k+1]<<8|a[k+2]
  // Place the original cuts first. If a rich source and the transitions
  // exceed 256 colours, prefer the body to the short-lived seam.
  function reserve(frame){
   for(let k=0;k<3072;k+=3){
    const c=key(frame,k)
    if(colors.has(c))continue
    if(palette.length<256){colors.set(c,palette.length);palette.push(c);continue}
    let best=Infinity,index=0
    for(let i=0;i<256;i++){
     const q=palette[i]
     const e=(frame[k]-(q>>16))**2+(frame[k+1]-(q>>8&255))**2+(frame[k+2]-(q&255))**2
     if(e<best){best=e;index=i}
    }
    colors.set(c,index)
   }
  }
  reserve(images[0]);reserve(images[images.length-1])
  for(let i=8;i<images.length-8;i++)reserve(images[i])
  images.forEach(reserve)
  const size=palette.length
  while(palette.length<2||palette.length&(palette.length-1))palette.push(0)
  const buf=new Uint8Array(82048),writer=new GifWriter(buf,64,16,{loop:0,palette})
  const pixels=new Uint8Array(1024)
  let error=0
  for(let i=0;i<images.length;i++){
   for(let k=0;k<1024;k++){
    const p=3*k,id=colors.get(key(images[i],p)),q=palette[id]
    pixels[k]=id
    if(i>=8&&i<images.length-8)
     error+=(f[i][p]-(q>>16))**2+(f[i][p+1]-(q>>8&255))**2+(f[i][p+2]-(q&255))**2
   }
   if(writer.addFrame(0,0,64,16,pixels,{delay:d[i]/10})>=79964)return null
  }
  const n=writer.end(),gif=buf.slice(0,n)
  const bytes=nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif])
  const rms=Math.sqrt(error/((images.length-16)*3072))
  return {rms,clip:{shot,f,d,data:{...draft,lossy:true,colors:size,gif,bytes}}}
 }
 // Fit whole passes into 720 ticks. Quantise cumulative times, reserving
 // a tick for every remaining image even for very uneven imported GIFs.
 function compose(passes){
  const f=intro.slice(),d=Array(8).fill(50)
  let tick=0,elapsed=0
  for(let i=0,n=source.length*passes;i<n;i++){
   const j=i%source.length
   elapsed+=delays[j]
   const next=Math.max(tick+1,Math.min(720-(n-i-1),Math.round(720*elapsed/(cycle*passes))))
   f.push(new Uint8ClampedArray(source[j]));d.push(10*(next-tick));tick=next
  }
  f.push(...outro);d.push(...Array(8).fill(50))
  return {f,d}
 }
 // Short 80-frame loops can run twice at about 22 fps. If the decoded
 // colours drift too far, prefer one full pass over a washed-out repeat.
 let best
 for(const passes of cycle<=4400&&source.length===80?[2,1]:[1]){
  const {f,d}=compose(passes)
  for(const limit of [52000,42000,34000,26000,18000]){
   const result=anchored(f,d,limit)
   if(!result)continue
   if(!best||result.rms<best.rms)best=result
   if(result.rms>8){
    if(passes===1&&limit===52000){
     const vivid=anchored(f,d,56000)
     if(vivid&&vivid.rms<best.rms&&vivid.clip.data.bytes.length<=60000)best=vivid
    }
    break
   }
   if(result.clip.data.bytes.length<=60000)return result.clip
  }
 }
 if(!best){
  const {f,d}=compose(1)
  best=anchored(f,d,80000)
 }
 if(best)return best.clip
 throw Error('Dieses Motiv ist zu detailreich. Bitte ein einfacheres Motiv wählen.')
}
