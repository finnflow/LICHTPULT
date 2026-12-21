'use strict'
// Lights and foil on black. All trajectories repeat without a random seed reset.
function toast26(t){
 const {abs,sin,cos,min,max,exp,PI,hypot,round,floor,sqrt}=Math
 const tau=PI*2,p=t*tau,frac=x=>x-floor(x),rnd=n=>frac(8731.71*sin(n*71.37+3.1)),sat=x=>min(1,max(0,x))
 const ease=x=>sat(x)**2*(3-2*sat(x)),bell=x=>exp(-x*x)
 const f=new Uint8ClampedArray(3072)
 const white=[255,251,218],gold=[255,181,61],copper=[245,90,25],pink=[255,61,111],pearl=[194,229,255],blue=[78,138,248]
 function put(x,y,c,v=1){
  if(x<0||x>=64||y<0||y>=16||v<.04)return
  const i=3*(64*y+x)
  for(let k=0;k<3;k++)f[i+k]=max(f[i+k],c[k]*v)
 }
 function dot(x,y,c,v=1,r=.58){
  for(let j=floor(y-r);j<=y+r+1;j++)for(let i=floor(x-r);i<=x+r+1;i++)put(i,j,c,v*sat(r+.57-hypot(i-x,j-y)))
 }
 function line(x,y,x1,y1,c,r=.49,v=1){
  const n=1+Math.ceil(hypot(x1-x,y1-y)*2)
  for(let j=0;j<=n;j++)dot(x+(x1-x)*j/n,y+(y1-y)*j/n,c,v,r)
 }
 function glint(x,y,h,v){
  line(x-h,y,x+h,y,gold,.3,v*.72)
  line(x,y-h,x,y+h,white,.33,v)
  dot(x,y,white,v,.92)
 }
  // Champagne coupes. The rims meet at the apex of a damped rotation,
  // while the liquid surface stays almost horizontal in world space.
  const approach=ease((t-.05)/.29)*(1-ease((t-.55)/.4)),hit=.355
  const u=t-hit
  for(let i=0;i<54;i++){
   const h=frac(t+rnd(i)),x=rnd(59+i)*64+sin(2*p+i)*.67
   dot(x,16-17*h,i%3?gold:pearl,.67*sin(h*PI),.34+.42*rnd(38+i))
  }
  for(const s of [-1,1]){
   const tilt=.06+.38*approach-(u>0?.15*sin(u*39)*exp(-9*u):0)
   const a=cos(tilt),b=sin(tilt)
   const cx=31.5+s*(13.9-9.16*approach),cy=3.3-.68*approach
   const pt=(x,y)=>[cx+s*(x*a+y*b),cy+y*a-x*b]
   const edge=(x,y,q,w,c,r,v)=>line(...pt(x,y),...pt(q,w),c,r,v)
   const surface=cy+1.85+(u>0?1.12*exp(-6*u)*sin(28*u):0)
   for(let y=0;y<16;y++)for(let x=0;x<64;x++){
    const dx=(x-cx)*s,dy=y-cy,X=dx*a-dy*b,Y=dy*a+dx*b
    const width=4.7*sqrt(sat(1-(Y/5.8)**2))
    if(Y<.4||Y>5.8||abs(X)>.88*width)continue
    const level=surface+.16*X*(u>0?sin(24*u)*exp(-4*u):.1)
    if(y>=level-.2)put(x,y,y-level<.82?white:X>1.3?copper:gold)
   }
   for(let j=0;j<36;j++){
    const theta=PI*j/35
    dot(...pt(4.85*cos(theta),6*sin(theta)),j<10||j>24?pearl:white,.92,.57)
   }
   edge(-4.85,0,4.85,0,white,.51,1);edge(0,6,0,11.3,pearl,.6,1)
   edge(-3.1,11.3,3.1,11.3,white,.55,1)
   for(let j=0;j<6;j++){
    const z=frac(3*t+rnd(j))
    dot(...pt((j%3-1)*1.6,4.85-z*3.1),white,.94,.46)
   }
  }
  if(u>0&&u<.55){
   for(let i=0;i<52;i++){
    const z=sat(u/(.34+.21*rnd(i))),d=rnd(90+i)
    const x=31.5+(i%2?1:-1)*z*(8+29*d),y=4-24*z*(rnd(i+44)+.13)+z*z*23
    dot(x,y,i%3?gold:white,(1-z*z),.71)
   }
   glint(31.5,4,4*exp(-10*u),exp(-7*u))
  }
 return f
}
