'use strict'
// Freeze Math.pow(n, .67) for sparse histogram bins at the values used by
// the original V8 export. A one-ulp difference at n=4 in JavaScriptCore
// rounded 164.5 to a different red value and changed the panel's cache key.
const histogramWeights21=Object.freeze([
 0,1,1.5910729675098374,2.087715139785683,2.5315131879405603,
 2.939746641659326,3.3217071227740216,3.6831184560393226,4.0278222002268755,
 4.358554504890354,4.677351412871983,4.985779861360134,5.285078409030627,
 5.576247557819908,5.860110211540736,6.137353570926292,6.408559020716977,
 6.674223984456392,6.934778250149265,7.190596394311961,7.442007392564555,
 7.689302162297363,7.932739559365054,8.172551201333016,8.408945387778529,
 8.642110317147285,8.872216749390004,9.099420227440683,9.323862944210818,
 9.545675322265627,9.764977358750793,9.981879777093056,10.1964850185541
])

// One global palette prevents per-frame colour flicker and avoids repeated
// colour tables on the 64 x 16 display. The byte limit includes the native
// program and GIF block headers, not only the LZW-compressed image data.
function movieGif(images,times,limit=80000,{crop=true}={}){
 const width=64,height=16,pixels=width*height,overhead=36
 const count=images.length
 if(!count||count>1000||times.length!==count||images.some(f=>!f||f.length!==pixels*3))throw Error('Ungültige Bildfolge für 64 × 16.')
 if(!Number.isSafeInteger(limit)||limit<overhead+64||limit>2000000)throw Error('Ungültiges Größenlimit für den Film.')
 let totalMs=0,lastTick=0
 const delays=Array.from(times,ms=>{
  if(!Number.isFinite(ms)||ms<10||ms>655350)throw Error('Ungültige Bilddauer für GIF.')
  totalMs+=ms
  const tick=Math.round(totalMs/10),delay=tick-lastTick
  lastTick=tick
  return delay
 })
 // As long as they fit, retain exact original colours, including dark
 // shades. For larger sources accumulate bounded histogram statistics.
 const raw=new Map([[0,0]]),bins=new Array(4097),keys=new Uint16Array(count*pixels)
 let simple=true,pos=0
 const original=new Uint8Array(count*pixels)
 for(const frame of images)for(let k=0;k<frame.length;k+=3){
  const r=frame[k],g=frame[k+1],b=frame[k+2],c=(r<<16)|(g<<8)|b
  if(simple){
   if(!raw.has(c)){
    if(raw.size<256)raw.set(c,raw.size)
    else simple=false
   }
   if(simple)original[pos]=raw.get(c)
  }
  // Keep the black background independent from the shadow colours.
  if(c){
   const key=1+((r>>4)<<8)+((g>>4)<<4)+(b>>4)
   const bin=bins[key]||(bins[key]={key,n:0,r:0,g:0,b:0})
   bin.n++;bin.r+=r;bin.g+=g;bin.b+=b;keys[pos]=key
  }
  pos++
 }
 const budget=limit-overhead
 const buffer=new Uint8Array(budget+2048)
 function encode(palette,indices,lossy,partial){
  const colors=palette.length
  while(palette.length<2||(palette.length&(palette.length-1)))palette.push(0)
  const writer=new GifWriter(buffer,width,height,{loop:0,palette})
  let delta=false
  for(let i=0;i<count;i++){
   const off=i*pixels
   let x=0,y=0,w=width,h=height,data=indices.subarray(off,off+pixels)
   if(partial&&i){
    let x1=width,y1=height,x2=-1,y2=-1
    for(let k=0;k<pixels;k++)if(data[k]!==indices[off-pixels+k]){
     const u=k&63,v=k>>6
     if(u<x1)x1=u
     if(u>x2)x2=u
     if(v<y1)y1=v
     y2=v
    }
    // Even an identical image keeps its timing and its frame number.
    if(x2<0)x1=x2=y1=y2=0
    x=x1;y=y1;w=x2-x1+1;h=y2-y1+1
    if(w*h!==pixels){
     delta=true
     data=new Uint8Array(w*h)
     for(let v=0;v<h;v++){
      const row=off+(v+y)*width+x
      data.set(indices.subarray(row,row+w),v*w)
     }
    }
   }
   // Disposal 1 retains the previous frame. Opaque deltas also repaint
   // disappearing pixels in black, so no transparent trails can occur.
   if(writer.addFrame(x,y,w,h,data,{delay:delays[i],disposal:partial?1:0})>=budget)return null
  }
  const n=writer.end()
  if(n>budget)return null
  const gif=buffer.slice(0,n)
  const bytes=nativeBytes(12,[0,0,0,0,0,0,0,width,0,height,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif])
  return {bytes,gif,lossy,colors,delta,frames:count,duration:lastTick*10}
 }
 function trySize(palette,indices,lossy){
  return encode(palette.slice(),indices,lossy,false)||
   (crop&&encode(palette.slice(),indices,lossy,true))
 }
 if(simple){
  const result=trySize([...raw.keys()],original,false)
  if(result)return result
 }
 const points=bins.filter(Boolean)
 for(const a of points){
  a.r/=a.n;a.g/=a.n;a.b/=a.n
  // Rare highlights and small letters should survive a bright background.
  a.weight=histogramWeights21[a.n]??Math.pow(a.n,.67)
 }
 // Variance splitting gives each scene a tailored set of colours.
 // Precompute all smaller palettes while building the largest one.
 function cluster(items){
  let weight=0,r=0,g=0,b=0
  for(const a of items){
   weight+=a.weight;r+=a.r*a.weight;g+=a.g*a.weight;b+=a.b*a.weight
  }
  r/=weight;g/=weight;b/=weight
  let vr=0,vg=0,vb=0
  for(const a of items){
   vr+=(a.r-r)**2*a.weight;vg+=(a.g-g)**2*a.weight;vb+=(a.b-b)**2*a.weight
  }
  const axis=vr>=vg&&vr>=vb?'r':vg>=vb?'g':'b'
  return {items,r,g,b,axis,weight,score:items.length>1?vr+vg+vb:0}
 }
 const groups=points.length?[cluster(points)]:[],recipes=[]
 for(const levels of [4,8,16,32,64,128,256]){
  while(groups.length<levels-1&&groups.length<points.length){
   let id=0
   for(let j=1;j<groups.length;j++)if(groups[j].score>groups[id].score)id=j
   const {items,axis,weight}=groups[id]
   items.sort((a,b)=>a[axis]-b[axis])
   let mid=0,left=0
   do left+=items[mid++].weight
   while(mid<items.length-1&&left<weight/2)
   groups[id]=cluster(items.slice(0,mid));groups.push(cluster(items.slice(mid)))
  }
  recipes.push(groups.slice())
  if(groups.length===points.length)break
 }
 for(const centers of recipes.reverse()){
  const palette=[0,...centers.map(q=>(Math.round(q.r)<<16)|(Math.round(q.g)<<8)|Math.round(q.b))]
  const lookup=new Uint8Array(bins.length)
  for(const a of points){
   let best=a.r*a.r+a.g*a.g+a.b*a.b
   for(let i=0;i<centers.length;i++){
    const q=centers[i],cost=(a.r-q.r)**2+(a.g-q.g)**2+(a.b-q.b)**2
    if(cost<best){best=cost;lookup[a.key]=i+1}
   }
  }
  const indices=new Uint8Array(keys.length)
  for(let i=0;i<keys.length;i++)indices[i]=lookup[keys[i]]
  const result=trySize(palette,indices,true)
  if(result)return result
 }
 throw Error('Auch mit reduzierter Farbpalette ist der Film größer als '+Math.floor(limit/1000)+' kB. Bitte weniger Bilder wählen.')
}
