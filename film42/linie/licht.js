'use strict'
// Lichtschrift. A flying point with a hot core, two trails and a phosphor afterglow.
// All distances along the pen paths are measured in panel pixels.
const inks43=[0x030207,0x65253c,0xcf2850,0xff5564,0xffb594,0x0b336e,0x0f88ba,0x44e0fa,0xb0f9ff,
 0x7d390e,0xf6811e,0xffce63,0xfff8c7,0x732f97,0xce7dff,0]
const colors43=[[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,13,14,8]]
function buildPath43(strokes){
 let s=0,last=null
 const pieces=[]
 for(const [color,...points] of strokes){
  if(last){
   const dx=points[0]-last.x,dy=points[1]-last.y
   const len=.48*Math.hypot(dx,dy)
   if(len>.1){
    pieces.push({...last,dx,dy,len,at:s,lift:true,color})
    s+=len
   }
  }
  last={x:points.at(-2),y:points.at(-1)}
  for(let k=2;k<points.length;k+=2){
   const x=points[k-2],y=points[k-1],dx=points[k]-x,dy=points[k+1]-y
   const len=Math.hypot(dx,dy)
   if(len>.001){
    pieces.push({x,y,dx,dy,len,at:s,color})
    s+=len
   }
  }
 }
 return {pieces,s}
}
function spark43(){
 const val=new Float32Array(1024),ink=new Uint8Array(1024)
 function point(x,y,c,v=1,hot=false){
  const k=Math.floor(x),l=Math.floor(y)
  for(let j=Math.max(l-1,0);j<=Math.min(15,l+2);j++)for(let i=Math.max(0,k-1);i<=Math.min(63,k+2);i++){
   const r=(x-i)**2+(y-j)**2
   const a=v*(hot?2.16/(1+r*2.7):Math.max(0,1.14-r*1.04))
   if(a>val[j*64+i]){val[j*64+i]=a;ink[j*64+i]=c}
  }
 }
 function render(path,t,tail,brightness=1,now){
  const p=t*path.s
  for(const arc of path.pieces){
   const {x,y,dx,dy,len,at,color}=arc
   if(at>p)break
   const m=Math.min(len,p-at)
   if(!arc.lift)for(let j=0;j<=m+.4;j+=.4){
    const l=Math.min(j,m),u=l/len,dist=p-at-l
    const pulse=Math.exp(-(((at+l)/path.s-(now-.644)*4.37)**2)*244)
    const a=brightness*(.49+.41*Math.exp(-dist/12)+.22*Math.pow(Math.sin(dist*.058+now*4),4)+.74*pulse)
    if(dist<tail)point(x+dx*u,y+dy*u,color,a*Math.min(1,(tail-dist)/8))
   }
   if(at+len>=p&&now<.68){
    const u=m/len,px=x+dx*u,py=y+dy*u
    point(px,py,color,brightness,true)
    if(arc.lift)point(px-.16*dx,py-.16*dy,2,.56)
   }
  }
 }
 function finish(){
  const indices=new Uint8Array(1024)
  for(let i=0;i<1024;i++){
   const b=val[i]
   if(b>.18)indices[i]=colors43[ink[i]][b<.38?0:b<.63?1:b<.94?2:3]
  }
  return indices
 }
 return {point,render,finish}
}
function arc43(c,x,y,width,height,from=0,to=Math.PI*2,divs=40){
 const a=[c]
 for(let i=0;i<=divs;i++){
  const t=from+(to-from)*i/divs
  a.push(x+Math.cos(t)*width,y+Math.sin(t)*height)
 }
 return a
}
function heart43(c,x,y,r){
 const a=[c]
 for(let j=0;j<=64;j++){
  const t=Math.PI*(1+j/32)
  a.push(x+r*Math.sin(t)**3,y-r*(13*Math.cos(t)-5*Math.cos(t*2)-2*Math.cos(t*3)-Math.cos(t*4)+2)/16)
 }
 return a
}
function love43(){
 const a=[0],b=[1]
 for(let i=0;i<=100;i++){
  const t=i*Math.PI/50
  a.push(31.5-24*Math.cos(t),7.5+5.9*Math.sin(2*t))
  b.push(31.5+24*Math.cos(t),7.5+5.9*Math.sin(2*t))
 }
 return [
  [[1,0,8,7,8,9,6,11,8,15,8,18,1,20,14,22,6,24,8,30,8],[0,30,8,34,8,36,6,38,8,42,8,45,1,47,14,49,6,51,8,55,8,57,7,59,8,63,8]],
  [heart43(0,22,7.3,7.3),heart43(2,34.8,7.3,7.3),[1,6,13,14,11,48,4,56,2,52,1,56,2,54,5]],
  [a,b],
  [[2,12,10,16,6.6,22,6.6,26,10],arc43(2,19,10,7,2.4,0,Math.PI),
    [1,38,10,42,6.6,48,6.6,52,10],arc43(1,45,10,7,2.4,0,Math.PI),
    heart43(0,32,6.5,6.3),[2,17,3,20,1,23,3,20,6,17,3,23,3],[1,41,3,44,1,47,3,44,6,41,3,47,3]]
 ]
}
function lineMovie43(steps,n=160){
 const parts=steps.map(buildPath43)
 return Array.from({length:parts.length*n},(_,i)=>{
  const panel=spark43(),j=Math.floor(i/n),u=i%n/n
  const path=parts[j]
  const progress=Math.min(1,u/.68)
  const k=1-Math.max(0,(u-.86)/.14)
  panel.render(path,progress,Math.min(path.s+10,k*(path.s+10)),Math.min(1,.65+u*14),u)
  if(u>=.68){
   const tip=path.pieces.at(-1),start=parts[(j+1)%parts.length].pieces[0]
   const v=(u-.68)/.32,t=v*v*(3-2*v)
   const x=tip.x+tip.dx,y=tip.y+tip.dy

   for(let h=7;h>=0;h--){
    const w=Math.max(0,v-h*.027),s=w*w*(3-2*w)
    const px=x+(start.x-x)*s,py=y+(start.y-y)*s+2.6*Math.sin(2*Math.PI*s)
    panel.point(px,py,h===0?2:0,(1-h/8)*Math.min(1,1.3-s*.5),h===0)
   }
  }
  // A pair of warm travelling sparks hand the line from chapter to chapter.
  const phi=(i/(n*4))*Math.PI*2
  for(let c=0;c<2;c++){
   const shift=c*Math.PI
   const a=phi*4+shift
   const x=31.5+30.2*Math.cos(a)
   const y=7.5+6.6*Math.sin(a*2+shift)
   const strength=.30+.42*Math.cos(phi*2)**8
   panel.point(x,y,c?3:2,strength,true)
   panel.point(x+1.4*Math.sin(a),y-.7*Math.cos(a*2+shift),c?3:2,strength*.76)
  }
  return panel.finish()
 })
}
function pen43(name,frames){
 const g=new Uint8Array(200000),writer=new GifWriter(g,64,16,{loop:0,palette:inks43})
 const scratch=new Uint8Array(2000),trial=new GifWriter(scratch,64,16,{loop:0,palette:inks43})
 const opts={delay:5,disposal:1}
 const keep={...opts,transparent:15}
 function cost(a,o){trial.setOutputBufferPosition(0);return trial.addFrame(0,0,64,16,a,o)}
 for(const [i,f] of frames.entries()){
  let best=f
  if(i){
   const del=f.map((ix,k)=>ix===frames[i-1][k]?15:ix)
   if(cost(del,keep)<cost(f,opts))best=del
  }
  writer.addFrame(0,0,64,16,best,best===f?opts:keep)
 }
 const n=writer.end(),gif=g.slice(0,n)
 const d=Array(frames.length).fill(50),cycle=d.length*50
 const bytes=nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif])
 return {shot:{name,manual:true,cycle},d,data:{bytes,gif,frames:d.length,duration:cycle,colors:16,delta:false,transparent36:true}}
}
