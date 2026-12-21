'use strict'
// First dance. One sixteen-beat figure, from promenade to underarm turn and bow.
function wedding29(t){
 const {sin,cos,hypot,floor,ceil,min,max,sqrt,PI}=Math
 const fract=x=>x-floor(x),clamp=x=>max(0,min(1,x))
 t=fract(t)
 const p=2*PI*t
 const ease=(a,b)=>.5-.5*cos(PI*clamp((t-a)/(b-a)))
 const open=ease(.03,.24)-ease(.55,.74),spin=ease(.27,.58),twirl=sin(PI*spin)
 const lift=ease(.19,.39)-ease(.49,.65),bow=ease(.67,.81)-ease(.845,.98)
 const turn=2*PI*spin,step=sin(4*p)
 // Work in thirds of a pixel so the hands and the folds move smoothly.
 const s=3,w=64*s,h=16*s,canvas=new Uint32Array(w*h)
 function stroke(x,y,X,Y,r,c){
  const u=X-x,v=Y-y,d=u*u+v*v||1
  const l=max(0,ceil(s*(min(x,X)-r)-.5)),a=max(0,ceil(s*(min(y,Y)-r)-.5))
  const b=min(h,floor(s*(max(y,Y)+r)-.5)+1),q=min(w,floor(s*(max(x,X)+r)-.5)+1)
  for(let j=a;j<b;j++)for(let i=l;i<q;i++){
   const k=(i+.5)/s-x,m=(j+.5)/s-y,z=clamp((k*u+m*v)/d)
   if((k-z*u)**2+(m-z*v)**2<=r*r)canvas[j*w+i]=c
  }
 }
 const dot=(x,y,r,c)=>stroke(x,y,x,y,r,c)
 const ivory=0xfffad8,pearl=0xfffdff,gold=0xffc971,skin=0xffbc92,velvet=0x77263b,lapel=0x719bf8
 function wink(x,y,k){
  const c=k>.65?ivory:0xcf7b3b
  dot(x,y,.45+.21*k,c)
  stroke(x-1.42*k,y,x+1.42*k,y,.22,c)
  stroke(x,y-1.68*k,x,y+1.68*k,.22,c)
 }
 // Looped strings of tiny tungsten bulbs, and petals drifting downstage.
 for(const side of [-1,1]){
  const X=d=>32+d*side
  function arch(x){return 12.6-15.15*sqrt(max(0,1-(x/17.6)**2))}
  for(let i=0;i<44;i++){
   const x=i*.4
   stroke(X(x),arch(x),X(x+.4),arch(x+.4),.365,0x985424)
  }
  for(let i=0;i<10;i++){
   const a=PI*.5*(i+.55)/10,x=X(17.6*sin(a)),y=12.6-15.15*cos(a)
   const k=(.5+.5*cos(p*2-i*.93+side))**7
   dot(x,y,.48+.28*k,k>.3?ivory:0xf49741)
  }
  for(let i=0;i<17;i++){
   const Y=u=>1+4*sin(u*PI/17)-.12*u
   stroke(X(16+i),Y(i),X(17+i),Y(i+1),.26,0x784321)
   if(!(i%3)){
    const k=(.5+.5*cos(p*2+i*.55+side))**4
    dot(X(16+i),Y(i)+1,.45+.32*k,k>.5?ivory:0xe98e36)
   }
  }
  for(let i=0;i<10;i++){
   const u=fract(t+.618*i),x=X(14.5+16.8*fract(i*.73+.18)+sin(2*p+i*.9)),y=16*u
   const k=(.5+.5*sin(p*2+3*i+side))**3
   if(i%5===0)wink(x,y,k)
   else dot(x,y,.36+.24*k,i%3?0xe85161:0xffbe5b)
  }
  // Slow moving pools of light on the dance floor.
  const gleam=(.5+.5*cos(p*2+side*1.6))**4
  wink(X(24.2+1.4*sin(p+side)),8.95+.52*sin(2*p+side),.57+1.15*gleam)
  for(let i=0;i<3;i++){
   const x=X(6+10*i+.95*sin(2*p+side+i))
   stroke(x-3.1,15,x+3.1,15,.3,0x713620)
   stroke(x-1.25,15,x+1.25,15,.3,0xe28c44)
  }
 }
 const sway=1.45*sin(p*2-.5)
 const g=28.65+sway-2.47*open+1.68*lift,b=35.08+sway+2.25*open-3.12*lift+.65*sin(turn)-1.03*bow
 const gx=g+.89-.53*open+1.64*bow,gy=5.61+.23*step+.78*bow
 const bx=b-.8+1.05*open-.23*lift+2.83*bow,by=5.91+.26*step+.73*bow
 const gh=gx+.4+.5*bow,gyh=gy-2.98+.88*bow,bh=bx-.5*cos(turn)+1.52*bow,byh=by-2.57+1.79*bow
 // The free hand draws out the veil. The hem carries on turning after the shoulders.
 const spinDir=cos(turn-.48*twirl),ribbonX=bh+1.12*spinDir
 for(let i=0;i<20;i++){
  const u=i/20
  function tail(z){
   return [ribbonX+z*(6.55*spinDir+3.85*twirl+2.5*bow)+2.25*z*z,
    byh-.26+(6.5-2.14*twirl-3.6*bow)*z+.88*z*sin(6*z+4*p)]
  }
  stroke(...tail(u),...tail(u+.05),.48+.65*u,0x957ac4)
  stroke(...tail(u),...tail(u+.05),.29,0xffefd6)
 }
 // Leading step and jacket with an ivory shirt front and a lapel flower.
 for(const side of [-1,1]){
  const x=g+side*(1.15+.81*open+.65*bow)+.48*step,y=14.1-.46*max(0,step*side)
  const kx=.5*(g+x)+.39*side+.61*bow
  stroke(g+.55*side,8.75,kx,11.38,.73,lapel)
  stroke(kx,11.38,x,y,.69,lapel)
  stroke(x,y,x+.83*side,y,.53,0x90b5d8)
  stroke(g+.55*side,8.75,kx,11.38,.37,0x2d528f)
  stroke(kx,11.38,x,y,.33,0x2d528f)
 }
 const ge=gx-2.1-.67*open
 stroke(gx,gy+.15,ge,gy+1.91,.62,lapel)
 stroke(ge,gy+1.91,g-.76,8.47,.54,lapel)
 stroke(g,8.9,gx,gy+.71,1.76,lapel)
 stroke(g,8.8,gx,gy+.71,1.37,0x1e376b)
 stroke(gx,gy+.33,g+.45,7.6,.65,pearl)
 dot(gx,gy+.63,.53,0xff503e)
 dot(gx-.89,gy+1.23,.42,gold)
 stroke(gx,gy-.15,gh,gyh,.55,skin)
 dot(gh,gyh,1.5,skin)
 stroke(gh-.81,gyh-.7,gh+.42,gyh-1.11,.82,0x852d1f)
 dot(gh-1.05,gyh-.16,.64,0x682424)
 stroke(gh-.88,gyh-.84,gh+.4,gyh-1.22,.23,gold)
 // The far arm opens during the turn, reaching back for the bow.
 const free=3.41*open*cos(turn)
 const elx=bx+1.73*cos(turn)+.51*bow,ely=by+1.67-.79*open
 stroke(bx,by+.12,elx,ely,.54,skin)
 stroke(elx,ely,b+1.76+free+3.96*bow,8.6-1.13*open+bow,.49,skin)
 // A full silk skirt. Each pleat reflects a different band of footlights.
 const waist=8.27+.23*step+.31*bow
 for(let j=floor(s*waist);j<15*s;j++){
  const y=(j+.5)/s,u=clamp((y-waist)/(14.52-waist)),easeOut=u*u*(2-u)
  const cx=b+easeOut*(.95+1.08*sin(turn-.62*twirl)+1.25*bow)
  const radius=1.16+easeOut*(3.92+2.71*twirl+.51*step)
  for(let i=floor((cx-radius)*s);i<(cx+radius)*s;i++){
   const v=((i+.5)/s-cx)/radius
   const hem=14.5-(.23+1.53*twirl)*v*v+.23*sin(8*v+p*3)
   if(y>hem)continue
   const wave=.5+.5*cos(10*v+2*turn+.65*u+.68*sin(p*3))
   const l=wave-.13*v
   canvas[j*w+i]=hem-y<.55?pearl:l>.73?ivory:l>.25?0xffd5bd:0xc48fad
  }
 }
 stroke(b,waist,bx,by+.48,1.12,ivory)
 dot(bx,by+.51,1.35,pearl)
 stroke(bx,by+.13,bh,byh,.55,skin)
 dot(bh,byh,1.48,skin)
 stroke(bh-.39*cos(turn),byh-1.06,bh+1.14*cos(turn),byh-.57,.63,velvet)
 dot(bh+1.23*cos(turn),byh-.73,.74,0xcf7742)
 dot(ribbonX,byh-1,.48,pearl)
 stroke(b-.9,waist,b+.97,waist,.37,gold)
 // Meet palms on the upstroke. Bend both elbows about the shared hand.
 const hx=(gx+bx)/2+lift*1.49,hy=6.98-6.15*lift+1.01*bow
 function arm(x,y,dir,r,c){
  const dx=hx-x,dy=hy-y,len=hypot(dx,dy)
  const bend=dir*min(1.47,sqrt(max(0,7.46-.25*len*len))*.6)
  const ex=x+.5*dx-dy*bend/len,ey=y+.5*dy+dx*bend/len
  stroke(x,y,ex,ey,r,c)
  stroke(ex,ey,hx,hy,.9*r,c)
 }
 arm(gx+.89,gy+.24,1,.65,0x84a4dc)
 arm(bx-.67,by+.17,-1,.54,skin)
 dot(hx,hy,.69,ivory)
 // The LED lenses soften outlines. Keep a distinct dark boundary, and
 // reserve the brightest shades for the gown and the strings of lights.
 const out=new Uint8ClampedArray(3072)
 const warm=[0,0x522414,0x99501a,0xe78b3c,0xffbb70,0xffce97]
 const blush=[0,0x622128,0x9a4751,0xe07d83,0xff936f,0xffbe94]
 const lace=[0,0x603646,0xa35f71,0xd9909e,0xffd3be,0xfff9ee]
 const suit=[0,0x142447,0x314f94,0x537cca,0x8ec2ff,0xd1ebff]
 const silk=[0,0x3e2943,0x865b8f,0xb496cb,0xe6ccf6,0xfef5ff]
 function put(x,y,c){
  const k=3*(64*y+x)
  out[k]=c>>16;out[k+1]=(c>>8)&255;out[k+2]=c&255
 }
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  let r=0,g=0,b=0
  for(let j=0;j<s;j++)for(let i=0;i<s;i++){
   const c=canvas[(s*y+j)*w+s*x+i]
   r+=c>>16;g+=(c>>8)&255;b+=c&255
  }
  const palette=b>r*1.07?(g>r*1.12?suit:silk):b>r*.7?lace:g<r*.41?blush:warm
  const k=max(r,g,b)/9
  put(x,y,palette[k<46?0:k<89?1:k<136?2:k<179?3:k<227?4:5])
 }
 // A rose heart only after the dancers have parted.
 const heart=ease(.136,.179)-ease(.222,.258)
 if(heart>.02){
  const center=33
  for(let i=0;i<4;i++)for(let j=-2;j<=2;j++){
   if(Math.abs(j)>[2,2,1,0][i]||(!i&&!j))continue
   const c=!i&&j<0?0xff94aa:i>=2?0xd92350:0xff4161
   const v=3*(64*(1+i)+center+j)
   for(let d=0;d<3;d++)out[v+d]=((c>>(16-8*d))&255)*heart
  }
 }
 return out
}
