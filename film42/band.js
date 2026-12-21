function band42(u){
 const {PI,abs,sin,cos,min,max,sqrt,floor,atan2}=Math
 const frac=x=>x-floor(x),sat=x=>min(1,max(0,x)),tau=2*PI
 u=frac(u)
 const inks=[
  [0,0,0],[11,14,23],[30,39,49],[62,76,87],
  [109,127,137],[166,180,180],[219,225,209],[255,253,237],
  [56,20,13],[126,49,21],[199,94,33],[252,159,46],
  [255,201,101],[255,235,159],[255,51,19],[38,249,193]
 ]
 const frame=new Uint8ClampedArray(3072)
 // Four bars. The fast attack and long release carry one beat into the next.
 const peak=[.85,.54,.88,.49,.79,.64,.98,.18,.51,.73,.47,.86,.97,.36,.78,.28]
 const step=floor(16*u),phase=frac(16*u)
 const ease=t=>t*t*(3-2*t)
 const v=phase<.38
    ?.43*peak[(step+15)%16]+(peak[step]-.43*peak[(step+15)%16])*ease(phase/.38)
    :peak[step]*(1-.57*ease((phase-.38)/.62))
 const turn=-1.05+2.10*v+.025*sin(47*tau*u),sa=sin(turn),ca=cos(turn)
 // The unequal tape packs run at the same linear speed. Four and five
 // blade passages close the loop without resetting either visible reel.
 const rate=u+.0012*sin(tau*u)
 const turnL=-4*tau*rate/3-.13,turnR=-5*tau*rate/3+.59
 const travel=tau*4/3*5.1*rate
 function segment(x,y,A,B,X,Y){
  const dx=X-A,dy=Y-B,t=sat(((x-A)*dx+(y-B)*dy)/(dx*dx+dy*dy))
  return (x-A-t*dx)**2+(y-B-t*dy)**2
 }
 function metal(x,y,r){
  const k=(-x*.53-y*.86)/r
  return k>.77?7:k>.31?6:k>-.08?5:k>-.67?4:3
 }
 function reel(x,y,left){
  const r=sqrt(x*x+y*y),alpha=atan2(y,x)
  const k=metal(x,y,r)
  if(r>6.5)return 0
  if(r>5.86)return k>4?7:5
  if(r>5.51)return k>4?6:5
  if(r>5.23)return 3
  if(r<.86)return 1
  if(r<1.60)return min(7,k+1)
  if(r<1.92)return 1
  const phi=(alpha-(left?turnL:turnR))*3
  const delta=atan2(sin(phi),cos(phi))/3
  const edge=(.765-abs(delta))*r
  // Three rounded openings expose the brown tape below a brushed flange.
  const inside=min(r-1.98,5.38-r,edge,edge*.67+(.85-abs(r-3.72))*.74)
  if(inside>0)return r<(left?5.1:4.08)?(r>4.5?8:0):2
  if(inside>-.29)return y<0?4:7
  const facet=cos(alpha*2+1.01)
  return facet>.57?7:facet>-.55?6:5
 }
 function paint(x,y){
  const left=x<32,q=left?x:64-x
  const dx=q-14.5,dy=y-7.5
  const d=dx*dx+dy*dy
  if(d<6.85**2)return reel(left?dx:-dx,dy,left)
  const m=x-32
  if(q<3){
   if(q>1&&q<2&&(y>1&&y<2||y>14&&y<15))return 4
   return q<1?8:q<2?10:9
  }
  if(y<.62||y>15.48)return 1
  if(q<7.6){
   const X=q-5.5,Y=y-(y<8?4.5:11.5)
   const r=sqrt(X*X+Y*Y)
   if(r<1.35)return abs(X+Y*.52)<.5&&Y<.23?0:3
   if(r<1.99)return min(7,metal(X,Y,r)+1)
   if(r<2.1)return 0
   return 2
  }
  if(q>=21&&y<10){
   if(q<22||y<1||y>9)return 3
   if(q<23||y<2||y>9)return 0
   const dy=8.5-y,R=sqrt(dy*dy+m*m)
   const d=floor(q),b=floor(y)
   if(R<1.26)return 1
   if((d===25&&b===5)||(d===27&&b===4)||(d===29&&b===3)||(d===31&&b===3)){
    return !left&&d<29?14:8
   }
   if((b===6&&d>=25&&d<27)||(b===5&&d>=27&&d<29)||(b===4&&d>=29&&d<32))return !left&&d<29?10:11
   return R<6.43?13:R<8.63?12:11
  }
  // Bakelite keys, play lamp and case.
  if(q>=23&&y<13.32){
   const row=floor((x-23)/3),h=x-23-3*row
   if(h>2||y>13)return 1
   if(row===0)return 14
   if(row===2)return 15
   return y<11?6:y<12?4:3
  }
  const X=q-21.51,Y=y-12.72,R=sqrt(X*X+Y*Y)
  if(R<.66)return 0
  if(R<1.43)return metal(X,Y,R)
  if(q>21.5&&abs(y-14.48)<.51){
   const z=frac((x-travel)/(tau*5.1/3))
   return z<.16?13:10
  }
  if(q<21.5&&segment(q,y,14.4,left?12.63:11.65,21.5,14.48)<.27)return 10
  return q>20.6||y>13.7?1:2
 }
 // Subpixel sampling, projected back onto sixteen intentional colours.
 const N=4
 let offset=0
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  let R=0,G=0,B=0
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const c=inks[paint(x+(i+.5)/N,y+(j+.5)/N)]
   R+=c[0]**2;G+=c[1]**2;B+=c[2]**2
  }
  R=sqrt(R)/N;G=sqrt(G)/N;B=sqrt(B)/N
  let best=Infinity,index=0
  for(let i=0;i<16;i++){
   const c=inks[i],cost=(R-c[0])**2+(G-c[1])**2+(B-c[2])**2
   if(cost<best){best=cost;index=i}
  }
  if(x>=23&&x<=40&&y>=2&&y<=8){
   // A narrow needle must survive a head-on crossing between two LEDs.
   const m=x-31.5,v=8-y,d=abs(m*ca-v*sa),r=m*m+v*v
   if(r<39.4){
    if(d<.38)index=0
    else if(d<.54&&index>8)index=8
    else if(d<.74&&index>9)index=9
    else if(d<.91&&index>10)index=10
   }
  }
  frame.set(inks[index],offset);offset+=3
 }
 return frame
}
