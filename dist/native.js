'use strict'
// Protocol layouts: CoolLEDUX SDK text content and CharlesLennon's GIF format.
// These use separate content types; neither changes the sign's configuration.
function nativeBytes(tag,body){
 const be32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255]
 return [0,0,0,0,0,0,0,0,1,0,...be32(body.length+12),tag,0,0,0,0,0,0,0,...body]
}

// Reduce an imported loop to the frame budget. Preserve first and last poses,
// never synthesize intermediate pixels, keep each removed frame's time nearby.
function fitTimeline(images,delays,limit=40){
 if(!images.length||images.length!==delays.length)throw Error('Keine gültige Bildfolge.')
 const rows=images.map((f,i)=>({f,d:delays[i],cost:0}))
 function score(i){
  if(i<0||i>=rows.length-1)return
  const p=rows[i],q=rows[i+1]
  let e=0
  for(let k=0;k<p.f.length;k++){
   const x=uxLevel(p.f[k])-uxLevel(q.f[k])
   e+=x*x
  }
  p.error=e
 }
 rows.forEach((_,i)=>score(i))
 while(rows.length>1){
  let best=Infinity,at=-1,left=false
  for(let i=0;i<rows.length-1;i++){
   const p=rows[i],q=rows[i+1]
   if(p.d+q.d>60000)continue
   const keepLeft=i===0||(i!==rows.length-2&&p.d>=q.d)
   const cost=p.error*(keepLeft?q.d:p.d)
   if(cost<best){best=cost;at=i;left=keepLeft}
  }
  if(rows.length<=limit&&best!==0)break
  if(at<0)throw Error('GIF zu lang. Bitte in kürzere Abschnitte teilen.')
  const p=rows[at],q=rows[at+1]
  rows.splice(at,2,{f:left?p.f:q.f,d:p.d+q.d})
  score(at-1);score(at)
 }
 return {f:rows.map(r=>r.f),d:rows.map(r=>r.d)}
}
