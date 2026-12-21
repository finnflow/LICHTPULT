'use strict'
// 64 × 16 fly-by. Orthographic camera, hull-space markings and a small
// supersampled depth buffer. The camera follows the port nacelle at first.
const voyage27=(()=>{
 const {PI,sin,cos,sqrt,floor,round,min,max,exp,abs}=Math
 const tau=PI*2,sat=v=>max(0,min(1,v)),mix=(a,b,t)=>a+(b-a)*t
 const ease=(t,a,b)=>{let v=sat((t-a)/(b-a));return v*v*(3-2*v)}
 const salt=i=>{const v=sin(i*137.423+34)*8415.5;return v-floor(v)}
 const alphabet={N:[17,25,25,21,19,19,17],C:[15,16,16,16,16,16,15],'-':[0,0,0,31,0,0,0],
  1:[4,12,4,4,4,4,14],7:[31,1,2,4,8,8,8],0:[14,17,19,21,25,17,14]}
 // Digit rows sit on the moving camera-facing side of the engine.
 const code=Array.from('NCC-1701',c=>alphabet[c])
 const metal=[0x132341,0x243b62,0x44658c,0x759bb8,0xaec8d8,0xf5f8ee]
 const hot=[0xf12814,0xff6220,0xffbe55,0xfff0a3],ice=[0x173bfc,0x0aaaff,0x61ecff,0xeaffff]
 const S=3,W=64*S,H=16*S
 const ring=Array.from({length:24},(_,i)=>[cos(i*tau/24),sin(i*tau/24)])
 function render(t){
  t=t-floor(t)
  const frame=new Uint8ClampedArray(3072)
  const pan=ease(t,.005,.089),zoom=ease(t,.205,.405),turn=ease(t,.394,.645)
  const charge=ease(t,.575,.717),jump=ease(t,.70,.774),exit=ease(t,.931,1)
  const fade=ease(t,0,.046)*(1-exit)
  const yaw=turn*PI*.5,pitch=.225*zoom-.225*turn
  const roll=-.067*zoom-.205*sin(PI*turn)+.067*turn
  const [cy,sy,cp,sp,cr,sr]=[cos(yaw),sin(yaw),cos(pitch),sin(pitch),cos(roll),sin(roll)]
  const scale=mix(5.65,1.04,zoom)*(1+.22*turn)*(1-.98*jump)
  const focusX=mix(-11.42,-13.0365,pan)*(1-zoom)
  const ox=31.5-focusX*scale+2.6*sin((t-.38)*10)*zoom*(1-turn)
  const oy=7.5+3.4*(1-zoom)*scale+.37*zoom
  function project(x,y,z){
   const u=y*cr-z*sr,v=z*cr+y*sr,h=x*sy+u*cy
   return [(ox+scale*(x*cy-u*sy)+.5)*S,(oy-scale*(v*cp+h*sp)+.5)*S,v*sp-h*cp]
  }
  const pixels=new Uint32Array(W*H),depth=new Float32Array(W*H).fill(-1000)
  function tri(a,b,c,color){
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],k=dx*ey-dy*ex
   if(abs(k)<.00001)return
   const x0=max(0,floor(min(a[0],b[0],c[0]))),x1=min(W-1,floor(max(a[0],b[0],c[0])))
   const y0=max(0,floor(min(a[1],b[1],c[1]))),y1=min(H-1,floor(max(a[1],b[1],c[1])))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=((x+.5-a[0])*ey-(y+.5-a[1])*ex)/k,v=((y+.5-a[1])*dx-(x+.5-a[0])*dy)/k
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const z=a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v,i=x+y*W
    if(z>depth[i]){pixels[i]=color;depth[i]=z}
   }
  }
  function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
  function lathe(profile,point){
   let prev
   for(const [x,r,col] of profile){
    const row=ring.map(([a,b])=>point(x,r*a,r*b))
    if(prev)for(let i=0;i<row.length;i++){
     const j=(i+1)%row.length
     quad(prev[i],prev[j],row[j],row[i],typeof col==='number'?col:col(i))
    }
    prev=row
   }
  }
  const silver=i=>metal[round(2.5+2.3*sin((i+.5)*tau/24+.22))]
  const windows=i=>i%3===0?0xffdd88:0x263957
  const glows=[]
  function glow(pos,rgb,gain,size){
   const [x,y,z]=pos
   if(x<0||x>=W||y<0||y>=H||depth[floor(x)+floor(y)*W]>z+1.6)return
   glows.push([x/S-.5,y/S-.5,rgb,gain,size])
  }
  if(jump<1){
   // Saucer rim, raised bridge, swept dorsal fin and engineering hull.
   lathe([[-1.95,0],[-1.28,4,metal[2]],[-.62,7,metal[1]],[-.33,10.6,metal[3]],
    [.04,10.9,windows],[.48,10.6,metal[5]],[.78,8.6,metal[3]],[1.33,4.7,metal[4]],[1.5,2.7,metal[2]],[2.25,2.4,metal[5]],[2.55,0,metal[3]]],
    (z,x,y)=>project(12.1+x,y,z+1))
   quad(project(0,0,-3.6),project(5,0,-4),project(13,0,.6),project(7,0,1),metal[3])
   lathe([[-13.4,0],[-12.6,.9,metal[3]],[-5,1.45,silver],[2,2,silver],[5,1.86,silver],[6,1.47,metal[3]],[6.26,1.43,hot[1]],[6.6,0,hot[3]]],
    (x,y,z)=>project(x,y,-3.3+z))
   for(const side of [-1,1]){
    for(const dx of [-.6,.6]){
     quad(project(-4+dx,0,-3),project(-1+dx,0,-3),project(-6+dx,10*side,3.4),project(-8.1+dx,10*side,3.4),dx<0?metal[4]:metal[2])
    }
    quad(project(-4.6,0,-3),project(-3.4,0,-3),project(-7.5,10*side,3.4),project(-8.7,10*side,3.4),metal[4])
    const engine=(x,y,z)=>project(x,side*10+y,3.4+z)
    lathe([[-24,0],[-23.89,1.08,ice[3]],[-23.55,1.32,ice[1]],[-22,1.45,metal[1]],[-21.6,1.52,metal[4]],[-20.8,1.52,ice[0]],[-20.65,1.52,ice[3]],
     [-18.65,1.54,silver],[-18.25,1.55,metal[1]],[-17.85,1.55,0xac2519],[-8.35,1.55,silver],[-8.12,1.55,0xb73228],[-3.4,1.6,silver],
     [-2.7,1.68,metal[1]],[-2.2,1.66,hot[0]],[-1.6,1.46,hot[1]],[-1.14,1.1,hot[2]],[-.9,.55,hot[3]],[-.88,0,hot[2]]],engine)
    if(scale>1.55&&side===-1){
     const shell=(x,z)=>engine(x,-sqrt(1.59**2-z*z),z)
     for(let j=0;j<7;j++){
      const v=.177*(3.5-j)+.0885
      quad(shell(-17.72,v),shell(-8.53,v),shell(-8.53,v-.177),shell(-17.72,v-.177),0xadc7e2)
      for(let d=0;d<8;d++)for(let i=0;i<5;i++)if(code[d][j]&(16>>i)){
       const x=-13.125+(6*d+i-23.5)*.177
       const ink=(u,h)=>engine(u,-sqrt(1.625**2-h*h),h)
       quad(ink(x,v),ink(x+.177,v),ink(x+.177,v-.177),ink(x,v-.177),0x020817)
      }
     }
    }
    glow(engine(-24,0,0),[60,191,255],.75+charge*2.7,1+charge*2.3)
    glow(project(12,side*10.8,1.3),side===1?[255,59,39]:[15,255,158],1.6,.54)
   }
  }
  const jumpPulse=exp(-(((t-.764)/.026)**2)),speed=ease(t,.726,.79)
  const rush=t>=.724?warp26(min(.999,((t-.724)/.276)*.89)):null
  const sky=new Uint8Array(1024)
  for(let i=1;i<=35;i++){
   const x=floor((salt(i)*64+64-28*t)%64),y=floor(salt(i+78)*16)
   sky[x+y*64]=i%6===0?207:i%2?82:119
  }
  for(let i=0;i<1024;i++){
   const x=i&63,y=i>>6
   let r=0,g=0,b=0
   for(let v=0;v<S;v++)for(let u=0;u<S;u++){
    const c=pixels[(y*S+v)*W+x*S+u],s=sky[i]
    if(c){r+=c>>16;g+=(c>>8)&255;b+=c&255}
    else if(s){r+=s*.55;g+=s*.8;b+=s}
   }
   r/=S*S;g/=S*S;b/=S*S
   for(const [cx,cy,rgb,gain,w] of glows){
    const d=(cx-x)**2+(cy-y)**2
    const h=gain*(exp(-d/w)+.22*charge*exp(-abs(cx-x)*.14-1.6*(cy-y)**2))
    r+=rgb[0]*h;g+=rgb[1]*h;b+=rgb[2]*h
   }
   // Specular sweep across the hull while the registration holds.
   if(t<.23){
    const shine=.42*exp(-(((x+2.7*y-105+450*t)/7.6)**2))*ease(t,0,.09)
    r*=1+shine;g*=1+shine;b*=1+shine
   }
   const flare=jumpPulse*(exp(-abs(x-31.5)*.058-.68*(y-7.5)**2)+exp(-((x-31.5)**2+(y-7.5)**2)/14))
   const blend=(v,j)=>fade*(mix(v,rush?rush[3*i+j]:0,speed)+flare*(j===0?185:255))
   frame.set([blend(r,0),blend(g,1),blend(b,2)],3*i)
  }
  return frame
 }
 // More samples per beat as the ship accelerates. The registration
 // can hold longer than a star trail. Stay within the 80-frame profile.
 const keys=[[0,0],[5,.09],[8,.205],[25,.405],[45,.645],[51,.7],[58,.774],[80,1]]
 function phase(i){
  const k=keys.findIndex(([j])=>j>=i)
  if(!k)return 0
  const [a,t]=keys[k-1],[b,u]=keys[k]
  return mix(t,u,(i-a)/(b-a))
 }
 return {name:'Warp · NCC-1701',poster:.41,draw:render,beats:12,phase,source:'voyage27',detail:'Die Kamera löst sich von der Kennung am Triebwerk. Das Schiff dreht ins Heck, lädt die beiden Gondeln und springt in die Sternenspuren.'}
})()
