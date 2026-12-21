'use strict'
// A film is one continuous RGB function. Edits are specified in musical beats,
// independent of GIF boundaries. Each cut starts with its named subject.
// IDs stay stable for installed libraries and songs shared via the mailbox.
const features30=new Map([
 [0, [[0,24],[35,20],[4,20],[34,20],[0,12]]],
 [32,[[opus30,96],[34,24],[35,24]]],
 [34,[[34,24],[4,16],[0,16],[35,16]]],
 [35,[[35,24],[0,16],[34,16],[4,16]]],
 [14,[[14,24],[31,24],[15,16],[16,16]]],
 [31,[[31,24],[14,16],[15,16],[31,16],[16,16]]],
 [33,[[33,16],[7,8],[6,8],[10,8],[18,8],[17,8],[8,8],[5,8]]],
 [21,[[21,16],[20,12],[11,24],[17,8],[19,12]]],
 [17,[[17,16],[18,8],[19,8],[22,16],[24,8],[17,8]]],
 [18,[[18,16],[22,8],[23,8],[24,8],[17,8],[25,8],[19,8]]]
])
function edit30(chapters){
 let beats=0
 const parts=chapters.map(([source,span])=>{
  const scene=typeof source==='object'?source:motif26(source),start=beats
  beats+=span
  return {scene,span,start,end:beats}
 })
 function draw(t){
  const b=(t-Math.floor(t))*beats
  const i=parts.findIndex(p=>b<p.end),p=parts[i],q=parts[(i+1)%parts.length]
  const x=b-p.start,tail=p.end-b
  const a=p.scene.draw(x/p.span)
  // Platin ends at exactly the same golden wordmark as Aurum.
  if(tail>=2||p.scene===motifs[35]&&q.scene===motifs[0])return a
  const next=q.scene.draw(1-tail/q.span),u=1-tail*.5
  const edge=u*u*(3-2*u),light=Math.sin(Math.PI*u)
  const out=new Uint8ClampedArray(3072)
  for(let k=0;k<1024;k++){
   const h=(k>>6)-7.5,l=k%64
   const shape=i%3===0?(l+.72*h+6)/75:i%3===1?Math.abs(l-31.5)/32:(63-l+.5*h+4)/71
   const d=1.36*edge-.18-shape,z=Math.max(0,Math.min(1,d*3+.5)),mix=z*z*(3-2*z)
   const rim=light*Math.exp(-d*d*280)
   for(let c=0;c<3;c++){
    const j=3*k+c
    out[j]=a[j]+(next[j]-a[j])*mix+rim*(c===0?59:c===1?53:41)
   }
  }
  return out
 }
 return {beats,draw}
}
function pixelMaster31(spec,power,bpm,all=false){
 const slots=all?9:Math.min(9,Math.max(1,Math.ceil(spec.beats/10)))
 const fps=spec.beats>112?20:25
 return {...spec,power,bpm,fps,slots}
}
function master30(id,power,bpm,solo=false,long=false){
 const m=motif26(id)
 if(!m||m.build)return null
 if(m.score)return {...pixelMaster31(m,power,bpm,true),pick:id,feature:true}
 const original=m.builtinId??id
 const feature=!solo&&features30.get(original)
 const movie=film26(id)
 if(movie)bpm=120
 const spec=feature?edit30(feature):{draw:m.draw,beats:movie?(long?120:30):m.beats||beatsOf26(original)}
 return {...pixelMaster31(spec,power,bpm,feature||m.continuous),name:m.name,pick:id,feature:!!feature}
}
function fixedMaster30(mode,power,bpm){
 if(mode.id==='malodic')return master30(32,power,bpm)
 const order=mode.picks||mode.sequence
 if(!order||order.some(id=>motif26(id)?.build))return null
 const chapters=order.map(id=>[id,motifCycle26(id,bpm)*bpm/60000])
 const spec=edit30(chapters)
 return {...spec,power,bpm,fps:spec.beats>112?20:25,slots:9,name:mode.name,pick:order[0]}
}
// Sample the programme clock on demand. A full export is only necessary for
// sending. Opening the catalogue should never render a minute of frames.
function preview30(master){
 const duration=Math.round(6000*master.beats/master.bpm)*10
 const n=Math.max(1,Math.min(master.slots*240,Math.round(duration*master.fps/1000)))
 const tick=i=>Math.round(i*duration/(10*n))
 const d=Array.from({length:n},(_,i)=>(tick(i+1)-tick(i))*10)
 return {master,d,shot:{name:master.name,cycle:duration,pick:master.pick},data:{duration},f:new Array(n)}
}
function still30(clip,index){
 const {master,f}=clip
 if(!f[index]){
  const frame=master.draw(index/f.length),rgb=new Uint8ClampedArray(3072)
  for(let i=0;i<3072;i++)rgb[i]=Math.round(frame[i]*master.power)
  f[index]=rgb
 }
 return f[index]
}
