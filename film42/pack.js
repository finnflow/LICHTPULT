'use strict'
// Index 0 is always opaque. During playback only the
// last entry of the palette can be transparent, never in the first frame.
// Every native programme starts with its own image and decoder state.
function packShow42(f,name,settings){
 if(!Array.isArray(f)||![160,192,200,240,320].includes(f.length)||f.some(x=>x?.length!==3072))
  throw Error('Ein Kapitel braucht eine gültige Anzahl Bilder mit 64 × 16 Punkten.')
 const pixels=1024,fr=f.length,keys=new Uint16Array(fr*pixels),bins=new Array(32768)
 for(let i=0,k=0;i<fr;i++){
  const a=f[i]
  for(let j=0;j<a.length;j+=3){
   const r=a[j],g=a[j+1],b=a[j+2]
   const key=(r>>3)*1024+(g>>3)*32+(b>>3)
   keys[k++]=key
   const c=bins[key]||(bins[key]={key,r:0,g:0,b:0,n:0})
   c.r+=r;c.g+=g;c.b+=b;c.n++
  }
 }
 const points=bins.filter(Boolean)
 for(const q of points){q.r/=q.n;q.g/=q.n;q.b/=q.n;q.w=Math.pow(q.n,.72)}
 const axes=['r','g','b']
 function cluster(items){
  let w=0,r=0,g=0,b=0
  for(const q of items){w+=q.w;r+=q.r*q.w;g+=q.g*q.w;b+=q.b*q.w}
  r/=w;g/=w;b/=w
  const varc=[0,0,0]
  for(const q of items){
   varc[0]+=(q.r-r)**2*q.w
   varc[1]+=(q.g-g)**2*q.w*1.24
   varc[2]+=(q.b-b)**2*q.w*.83
  }
  const axis=axes[varc.indexOf(Math.max(...varc))]
  return {r,g,b,w,items,axis,cost:items.length===1?0:varc[0]+varc[1]+varc[2]}
 }
 function train(levels){
  let centers=[cluster(points)]
  while(centers.length<levels-1&&centers.length<points.length){
   let id=0
   for(let i=1;i<centers.length;i++)if(centers[i].cost>centers[id].cost)id=i
   const {items,axis,w}=centers[id]
   items.sort((a,b)=>a[axis]-b[axis])
   let sum=0,k=0
   do sum+=items[k++].w;while(sum<w/2&&k<items.length-1)
   centers[id]=cluster(items.slice(0,k));centers.push(cluster(items.slice(k)))
  }
  const idx=new Uint8Array(32768)
  for(let pass=0;pass<5;pass++){
   const list=centers.map(()=>[])
   for(const q of points){
    let best=Infinity,at=0
    for(let i=0;i<centers.length;i++){
     const c=centers[i]
     const loss=(c.r-q.r)**2+1.24*(c.g-q.g)**2+.83*(c.b-q.b)**2
     if(loss<best){best=loss;at=i}
    }
    idx[q.key]=at;list[at].push(q)
   }
   if(pass<4)centers=centers.map((c,i)=>list[i].length?cluster(list[i]):c)
  }
  const palette=centers.map(c=>Math.round(c.r)*65536+Math.round(c.g)*256+Math.round(c.b))
  while(palette.length<levels||(palette.length&(palette.length-1)))palette.push(0)
  return {idx,palette}
 }
 const buffer=new Uint8Array(81024)
 const dict=new Int32Array(65536*8)
 let stamp=0
 function price(a){
  let next=256,x=a[0]
  stamp+=2048
  for(let j=1;j<1024;j++){
   const k=x*256+a[j],v=dict[k]-stamp
   if(v<0){dict[k]=stamp+(next++);x=a[j]}else x=v
  }
  return next
 }
 const banks=new Map()
 for(const [levels,epsilon] of settings){
  if(!banks.has(levels))banks.set(levels,train(levels))
  const {idx,palette}=banks.get(levels),skip=palette.length-1
  const writer=new GifWriter(buffer,64,16,{loop:0,palette})
  const previous=new Uint8Array(1024)
  const stored=new Uint8Array(fr*pixels)
  let overflow=false
  for(let i=0;i<fr;i++){
   const a=f[i],cur=stored.subarray(i*1024,(i+1)*1024),del=new Uint8Array(1024)
   for(let k=0;k<1024;k++){
    let ix=idx[keys[i*1024+k]]
    if(i&&ix!==previous[k]&&epsilon){
     const x=palette[ix],y=palette[previous[k]]
     const r=a[3*k],g=a[3*k+1],b=a[3*k+2]
     const d=(r-(y>>16))**2+(g-(y>>8&255))**2+(b-(y&255))**2
     const e=(r-(x>>16))**2+(g-(x>>8&255))**2+(b-(x&255))**2
     if(d<e+epsilon*epsilon)ix=previous[k]
    }
    cur[k]=ix
    del[k]=ix===previous[k]?skip:ix
   }
   let best=cur
   if(i){
    let min=price(cur)
    for(const run of [1,3,7,15]){
     if(run>1)for(let k=0;k<1024;){
      if(del[k]!==skip){k++;continue}
      const start=k++
      while(k<1024&&del[k]===skip)k++
      if(k-start<run)for(let j=start;j<k;j++)del[j]=cur[j]
     }
     const size=price(del)
     if(size<min){min=size;best=del.slice()}
    }
   }
   const opts={delay:5,disposal:1}
   if(best!==cur)opts.transparent=skip
   if(writer.addFrame(0,0,64,16,best,opts)>79963){overflow=true;break}
   previous.set(cur)
  }
  if(overflow)continue
  const n=writer.end()
  if(n>79964)continue
  const gif=buffer.slice(0,n),decoded=new GifReader(gif),rgba=new Uint8ClampedArray(4096)
  if(decoded.numFrames()!==fr||decoded.frameInfo(0).transparent_index!==null)
   throw Error('Unvollständiger Filmteil.')
  for(let i=0;i<fr;i++){
   if(decoded.frameInfo(i).delay!==5)throw Error('Falscher Bildtakt.')
   decoded.decodeAndBlitFrameRGBA(i,rgba)
   for(let k=0;k<1024;k++){
    const c=rgba[4*k]*65536+rgba[4*k+1]*256+rgba[4*k+2]
    if(rgba[4*k+3]!==255||c!==palette[stored[i*1024+k]])throw Error('Farbabweichung beim Dekodieren.')
   }
  }
  const bytes=nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif])
  return {shot:{name,manual:true,cycle:fr*50},f,d:Array(fr).fill(50),
   data:{bytes,gif,frames:fr,duration:fr*50,colors:levels-1,epsilon,delta:false,lossy:true,transparent36:true,show42:true}}
 }
 throw Error('Kapitel zu groß. Es wurde nichts gesendet.')
}
