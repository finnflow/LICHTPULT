#!/usr/bin/env node
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {original}=require('./analyse.cjs')
const W=128,H=32,B=W*H*3
function stripe(scan,threshold,gap){
 // Bei fast formatfüllenden Aufnahmen liegen einzelne Kameraspalten
 // zwischen den LEDs. Nur kurze innere Lücken überbrücken, nie die Ränder.
 let start=0,last=-1,a=0,b=0
 for(let k=0;k<scan.length;k++){
  if(scan[k]<threshold)continue
  if(last<0||k-last-1>gap)start=k
  last=k
  if(k+1-start>b-a){a=start;b=k+1}
 }
 return [(a+b-1)/2,b-a]
}
function discover(images){
 const cols=Array(W).fill(0),rows=Array(H).fill(0)
 for(let k=0;k<W*H;k++){
  const ys=images.map(img=>Math.max(img[3*k],img[3*k+1],img[3*k+2])).sort((a,b)=>a-b)
  const d=ys[Math.floor(.9*ys.length)]-ys[Math.floor(.1*ys.length)]
  if(d>=110){cols[k%W]++;rows[k>>7]++}
 }
 const [x,w]=stripe(cols,Math.max(3,Math.max(...cols)*.38),2)
 const [y,h]=stripe(rows,Math.max(10,Math.max(...rows)*.4),1)
 if(w<32||h<8||Math.abs(w/h-4)>1)throw Error('Keine ausreichend große, bewegte 4:1-Fläche gefunden.')
 return [x,y,w,h,0,0]
}
function at(img,x,y,c){
 x=Math.max(0,Math.min(W-1.00001,x));y=Math.max(0,Math.min(H-1.00001,y))
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,k=(i+W*j)*3+c
 return (1-v)*((1-u)*img[k]+u*img[k+3])+v*((1-u)*img[k+384]+u*img[k+387])
}
const mark=original()[30]
const m=Array.from({length:1024},(_,i)=>mark[i*3])
const avg=m.reduce((s,v)=>s+v,0)/1024
const target=m.map(v=>v-avg)
const norm=target.reduce((s,v)=>s+v*v,0)
function fit(img,[cx,cy,w,h,sx,sy]){
 let s=0,q=0,d=0
 for(let k=0;k<1024;k++){
  const u=(k%64-31.5)/64,v=((k>>6)-7.5)/16
  const val=at(img,cx+w*u+sx*v,cy+h*v+sy*u,0)
  s+=val;q+=val*val;d+=val*target[k]
 }
 return d/Math.sqrt(norm*Math.max(1,q-s*s/1024))
}
function optimize(images,r){
 const scored=images.map(img=>[fit(img,r),img]).sort((a,b)=>b[0]-a[0])
 const stack=scored.slice(0,Math.max(1,Math.min(16,Math.floor(images.length/30)))).map(a=>a[1])
 const average=Buffer.alloc(B)
 for(let k=0;k<B;k++)average[k]=Math.round(stack.reduce((s,img)=>s+img[k],0)/stack.length)
 let best=fit(average,r)
 for(const step of [1,.5,.25,.125,.0625]){
  for(let rounds=0;rounds<3;rounds++)for(const p of [0,1,2,3,4,5]){
   const base=r[p]
   for(let delta=-2;delta<=2;delta++){
    const alt=[...r]
    alt[p]=base+delta*step*(p<2?.5:1)
    if(Math.abs(alt[4])>3||Math.abs(alt[5])>3)continue
    const score=fit(average,alt)
    if(score>best){best=score;r=alt}
   }
  }
 }
 if(best<.56)throw Error('Wortmarke nicht sicher genug zugeordnet. Korrelation '+best.toFixed(3))
 return {r,score:+best.toFixed(4)}
}
function draw(img,[cx,cy,w,h,sx,sy]){
 const out=Buffer.alloc(B)
 for(let k=0;k<W*H;k++){
  const u=(k%W-63.5)/W,v=((k>>7)-15.5)/H
  for(let c=0;c<3;c++)out[3*k+c]=Math.round(at(img,cx+u*w+v*sx,cy+u*sy+v*h,c))
 }
 return out
}
function processCapture(dir,{exportFrames=true}={}){
 const times=JSON.parse(fs.readFileSync(path.join(dir,'timestamps.json')))
 const file=path.join(dir,'capture.rgb')
 if(!Array.isArray(times)||times.length<30||times.some((x,i)=>!Number.isFinite(x)||i>0&&x<=times[i-1])||fs.statSync(file).size!==B*times.length)throw Error('Zeitstempel oder Bilddaten unvollständig.')
 const fd=fs.openSync(file,'r'),outdir=path.join(dir,'feld')
 const read=i=>{
  const img=Buffer.alloc(B)
  if(fs.readSync(fd,img,0,B,i*B)!==B)throw Error('Bild unvollständig.')
  return img
 }
 try{
  const step=Math.ceil(times.length/360)
  const samples=Array.from({length:Math.ceil(times.length/step)},(_,i)=>read(i*step))
  const initial=discover(samples)
  const {r,score}=optimize(samples,initial)
  const info={bilder:times.length,dauerMs:Math.round(times.at(-1)-times[0]),initial,feld:r,korrelation:score}
  if(!exportFrames)return info
  fs.mkdirSync(outdir,{recursive:true,mode:0o700})
  const fdout=fs.openSync(path.join(outdir,'capture.rgb'),'w',0o600)
  try{for(let i=0;i<times.length;i++)fs.writeSync(fdout,draw(read(i),r))}
  finally{fs.closeSync(fdout)}
  fs.writeFileSync(path.join(outdir,'timestamps.json'),JSON.stringify(times),{mode:0o600})
  fs.writeFileSync(path.join(outdir,'feld.json'),JSON.stringify(info,null,2)+'\n',{mode:0o600})
  return info
 }finally{fs.closeSync(fd)}
}
module.exports={processCapture,fit,at,draw}
if(require.main===module){
 for(const folder of process.argv.slice(2))console.log(processCapture(folder))
}
