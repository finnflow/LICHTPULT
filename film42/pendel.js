// Five identical spheres. At the bottom of the swing momentum passes to
// the opposite end. The middle three stay in contact in this ideal cradle.
function pendel42(u){
 const {floor,round,abs,hypot,sqrt,min,max,sin,cos,asin,exp,PI}=Math
 const phase=u-floor(u),a=2*PI*phase
 const sat=t=>min(1,max(0,t)),g=t=>exp(-t*t)
 // Finite-amplitude pendulum. Substituting sin(theta/2)=k*sin(phi)
 // removes the singularity at the turning point. Invert the travel time
 // over a quarter of the two-second period by Newton iteration.
 const k=sin(57*PI/360),quarter=phase*16
 const leg=floor(quarter)%4,progress=quarter-floor(quarter)
 const elapsed=leg%2?progress:1-progress
 const weight=x=>1/sqrt(1-(k*sin(x))**2)
 function travel(x){
  let sum=weight(0)+weight(x)
  for(let n=1;n<24;n++)sum+=(n%2?4:2)*weight(n*x/24)
  return x*sum/72
 }
 const time=travel(PI*.5)*elapsed
 let phi=elapsed*PI*.5
 for(let j=0;j<4;j++)phi-=(travel(phi)-time)/weight(phi)
 const angle=2*asin(k*sin(phi))*(leg===0||leg===3?-1:1)
 const pal=[0x000000,0x030619,0x081634,0x1c3455,0x3f6886,0x77b5c6,
  0x401c20,0x702817,0xa1440c,0xcc6c0c,0xf29914,0xffbb29,0xffd657,0xffef9c,0xfffee1,0x231522]
 const ink=new Uint8Array(1024),img=new Uint8ClampedArray(3072)
 const dot=(x,y,c)=>{if(x>=0&&x<64&&y>=0&&y<16)ink[64*y+x]=c}
 function line(y,l,r,c){for(let x=l;x<=r;x++)dot(x,y,c)}
 ink.fill(1)
 // Cool-toned cradle and polished plinth.
 for(let y=1;y<14;y++){
  dot(1,y,3);dot(2,y,4);dot(61,y,4);dot(62,y,3)
 }
 line(0,3,60,3);line(1,3,60,2)
 line(0,9,54,4)
 const shine=round(31+19*sin(a+.45))
 line(0,shine-2,shine+2,5)
 for(let side=0;side<2;side++){
  const sx=x=>side?63-x:x
  for(let j=0;j<4;j++){
   dot(sx(2+j),1,j<2?5:3);dot(sx(1+j),13,j<2?4:3)
  }
 }
 line(14,0,63,2);line(15,1,62,3)
 const R=4,L=9.01
 for(let n=0;n<5;n++){
  const px=16+n*8,py=.99
  const theta=n===(angle<0?0:4)?angle:0
  const cx=px+L*sin(theta),cy=py+L*cos(theta)
  dot(px-1,0,5);dot(px,0,4);dot(px-1,1,3);dot(px,1,3)
  // Four shades of blue make one fine suspension cable without stair steps.
  for(let y=1;y<7;y++)for(let x=px-6;x<=px+6;x++){
   const dx=x+.5-px,dy=y+.5-py
   const along=dx*sin(theta)+dy*cos(theta)
   if(along>L-R+.6)continue
   const distance=abs(dx*cos(theta)-dy*sin(theta)+.23)
   const value=round(4*sat(1-distance))
   if(value)dot(x,y,1+value)
  }
  // A dim broken reflection travels below each sphere.
  const drop=L*(1-cos(theta))
  for(let x=floor(cx-4);x<cx+4;x++){
   const local=x+.5-cx,d=abs(local)
   dot(x,14,drop>2?2:d<1.65?6:d<3?15:2)
   const reflected=round((3.45-1.6*drop)*g(local/2))
   dot(x,15,reflected<0?3:reflected===0?15:6+reflected)
  }
  for(let y=floor(cy-R);y<=cy+R;y++)for(let x=floor(cx-R);x<=cx+R;x++){
   const dx=x+.5-cx,dy=y+.5-cy
   const coverage=sat(R+.5-hypot(dx,dy))
   if(coverage<=.02)continue
   const U=dx/R,V=dy/R,Z=sqrt(max(0,1-U*U-V*V))
   const key=sat(-.52*U-.68*V+.54*Z)
   const gleam=g((U+.37-.18*sin(a+n*.73))/.25)*g((V+.46)/.29)
   const bounce=g((V-.68+.15*U)/.18)
   const rim=g((U-.66)/.14)*g((V+.11)/.56)
   const horizon=g((V-.24-.07*U)/.17)
   const edge=sat((.58-Z)/.38)+.32*sat((abs(U)-.71)/.16)
   const metal=1.4+4.94*key+4.55*gleam+2.77*bounce+2.32*rim-.87*horizon-2.95*edge
   const tone=round((metal+1.6)*coverage-1.6)
   dot(x,y,tone<0?15:6+min(8,tone))
  }
 }
 for(let i=0;i<1024;i++){
  const c=pal[ink[i]]
  img[3*i]=c>>16;img[3*i+1]=c>>8&255;img[3*i+2]=c&255
 }
 return img
}
