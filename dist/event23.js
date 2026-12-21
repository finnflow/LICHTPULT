'use strict'
// A redshift study for MALODIC. The equatorial plane and the two distorted
// images of the far rim are rendered separately, behind the photon ring.
function event23(t){
 const {sin,cos,abs,min,max,sqrt,pow,exp,PI,floor,round,hypot,atan2}=Math
 const s=6*t,phase=2*PI*t,sat=x=>min(1,max(0,x)),frac=x=>x-floor(x)
 const S=(a,b)=>{const u=sat((s-a)/(b-a));return u*u*(3-2*u)}
 const rnd=n=>frac(4647.23*sin(178.213*n)),gauss=x=>exp(-x*x)
 const a=new Uint8ClampedArray(3072),heat=new Float32Array(1024)
 const fire=[[0,0,0],[127,23,10],[127,23,10],[255,64,14],[255,112,21],[255,172,46],[255,214,129],[255,250,224]]
 const put=(x,y,v)=>{
  x=round(x);y=round(y)
  if(x>=0&&x<64&&y>=0&&y<16)heat[y*64+x]=max(heat[y*64+x],v)
 }
 function ray(x,y,x1,y1,v,h){
  const n=1+floor(max(abs(x1-x),abs(y1-y)))
  for(let i=0;i<=n;i++)put(x+i*(x1-x)/n,y+i*(y1-y)/n,v+(h-v)*i/n)
 }
 const onset=S(.3,1.1),warp=S(2.94,3.8)*S(4.96,4.23)
 const fly=S(3.35,4.5),bend=S(1.13,2.52)
 const cx=31.5+10*sin(phase*2)*bend*(1-fly),cy=7.5+1.6*sin(phase*3)*onset*(1-fly)
 const th=.23*sin(phase*2)+.32*sin(phase*3)*bend+fly*2.35
 const C=cos(th),D=sin(th)
 const main=lettering('MALODIC',31.5,7.5,1.055,1.26,1.02)
 const transition=S(.38,1.26),reveal=S(4.89,5.84)
 const intensity=max(1-transition,reveal)
 const horizon=S(.6,1.4)*S(4.36,3.72)
 const radius=.56+S(1.12,2.03)*4.52+1.45*sin(phase*2)*S(1.33,2.2)+39*fly**3
 // Velocities increase with distance from the optical axis. Keep the sky
 // much fainter under the opening and closing titles.
 for(let i=0;i<59;i++){
  const r=rnd(i+75),phi=rnd(i+223)*PI*2+puff(i)*(.07+warp*.18)+.8*fly
  const depth=frac(r+t*(1+i%3)+3.5*fly)
  const d=1.6+(37+8*rnd(i+20))*depth**1.8
  const v=(.14+.58*r)*(1-.67*intensity)*sat((1-depth)*7)*sat(depth*4)
  const X=cos(phi),Y=sin(phi)*.72
  const L=warp*(.4+d*.47)
  ray(cx+X*(d-L),cy+Y*(d-L),cx+X*d,cy+Y*d,.1*v,v)
 }
 function puff(i){return sin(phase+i)}
 if(horizon>0){
  const width=radius*3+12,inc=.09+.16*sqrt(S(1.15,2.4))+.58*S(2.42,3.36)
  const roll=phase*8
  for(let j=0;j<16;j++)for(let i=0;i<64;i++){
   const X=i-cx,Y=j-cy
   const x=X*C+Y*D,y=Y*C-X*D,d=hypot(x,y),u=d/radius
   const glow=gauss((u-1)*3),theta=atan2(y,x)
   let h=0
   if(u>.84){
    const l=sin(5*theta+roll+u*4)
    h=.26*glow+.84*gauss((d-radius)*1.76)*(.85+.15*l)
    // The upper and lower arcs become a disc as the plane rolls face on.
    const impact=sqrt(max(0,1.17-(x/(radius*1.6))**2))
    const y0=y+(y<0?1.26:-1.04)*impact*radius*(1-inc)
    const r=hypot(x,y0/inc)
    const az=atan2(y0/inc,x),spiral=az*3-roll+1.32*r
    const bands=.6+.24*sin(spiral)+.16*cos(spiral*2.4+sin(r))
    const beam=1+.39*cos(az+.42)+.12*sin(roll)
    const disk=sat(1.08-r/width)*bands*beam
    if(r>radius*.8)h+=disk
    h+=.39*gauss((d-radius*1.29)*1.44)*sat(.55-sin(theta))
   }
   if(y>-.6||u>1){
    const track=y-.05*x*sin(phase*4)
    const v=.65+.22*sin(.8*x-roll)+.13*sin(3*x+roll)
    h+=gauss(track/(.53+inc*1.4))*sat(1-abs(x)/width)*v*(1-inc)
   }
   h+=.72*gauss(y/.69)*sat(1-abs(x)/31)*(1-S(1.18,1.64))
   if(u<1)heat[64*j+i]*=1-horizon
   put(i,j,h*horizon)
  }
 }
 // The glowing rim bursts into parallax trails, then folds into an M.
 if(s>3.64&&s<5.54){
  const v=S(3.68,4.32)*S(5.5,4.87),w=S(4.21,4.82)
  const monogram=lettering('M',31.5,7.5,2.36,1.55,1.35)
  for(let i=0;i<1024;i++){
   const x=i%64,y=i>>6,r=hypot((x-31.5)*.49,y-7.5)
   const arc=gauss((r-(s-3.61)*15)*.79)
   put(x,y,v*(.8*arc+monogram[i]*w*(.74+.26*sin(x*.25+phase*6))))
  }
  for(let j=0;j<2;j++)for(let i=0;i<12;i++){
   const h=(i-5.5)*.88,k=frac(i*.36+s*1.8),x=31.5+(j?1:-1)*(10+26*k)
   ray(x,7.5+h,x+(j?-1:1)*8,7.5+h,.06,v*(1-k)*w*.78)
  }
 }
 if(intensity>0){
  const split=1-intensity,sgn=s<3?1:-1
  for(let i=0;i<1024;i++)if(main[i]){
   const x=i%64,y=i>>6,h=x-31.5,k=y-7.5
   const ph=sgn*split*(.45+h*.012),wave=split*3.4*sin(phase*6+h*.25)
   const X=cx+h*(1-split*.86)+ph*k
   const Y=7.5+k*intensity+wave*intensity
   const light=gauss((x-32-37*sin(phase*3)+.36*k)/6)
   const brightness=(.88+.12*cos(phase*2+h*.127+k*.24))*intensity
   if(Y<15)put(X,Y+1,main[i]*.23*brightness)
   put(X,Y,main[i]*(.82*brightness+.4*light*intensity+.17*sin(y*.47+phase*2)*intensity))
  }
 }
 for(let i=0;i<1024;i++)a.set(fire[min(7,round(heat[i]*7))],3*i)
 return a
}
