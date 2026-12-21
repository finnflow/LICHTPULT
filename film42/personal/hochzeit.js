// A continuous 32-second dance of light. Every chapter is already playing
// under the outgoing one, including the cut back to the engagement rings.
function hochzeit45(b){
 const {PI,abs,sin,cos,hypot,floor,ceil,exp,min,max,atan2}=Math
 const tau=2*PI,frac=x=>x-floor(x),mix=(a,z,u)=>a+(z-a)*u
 const sat=x=>max(0,min(1,x)),g=x=>exp(-x*x)
 const s=x=>(x=sat(x),x*x*(3-2*x))
 const hash=i=>frac(9315.677*sin(i*157.13+13.17)),wave=x=>.5+.5*cos(x)
 const gold=[255,154,16],champagne=[255,210,92],cream=[255,242,173]
 const blush=[255,113,84],rose=[255,35,66]
 // One palette throughout. Separately quantized GIFs otherwise shift
 // the pearl and rose tones at the boundary, even during a clean wipe.
 function enamels(frame){
  const rgb=[0,0x461e0c,0x85401d,0xc5782d,0xee9a32,0xffba57,0xffdb8a,0xffefa8,
    0xfff8d7,0x7d242b,0xb13537,0xf33a49,0xff6863,0xff9877,0xffc7aa,0xeaf0ff,
    0xa05931,0xcb7464,0xe89c7f,0x431022,0x672b15,0x8c4c45,0xff783b,0xffdcb4,0xffebcc]
   .map(c=>[c>>16,c>>8&255,c&255])
  for(let k=0;k<3072;k+=3){
   const r=frame[k],g=frame[k+1],b=frame[k+2]
   if(!(r|g|b))continue
   let win=0,best=Infinity
   for(let j=0;j<rgb.length;j++){
    const c=rgb[j],d=(r-c[0])**2+1.23*(g-c[1])**2+.83*(b-c[2])**2
    if(d<best){win=j;best=d}
   }
   frame.set(rgb[win],k)
  }
  return frame
 }
 function paint(which,t){
  const p=t*tau,{pixels,light,finish}=stage44(t)
  const ramp=(a,z)=>s((t-a)/(z-a))
  function sparkle(x,y,k,r=2,col=cream){
   if(k<.02)return
   light(x,y,col,1.3*k,.83)
   for(let j=1;j<=r;j++)for(const d of [-1,1]){
    const a=k*(1-j/(r+1))
    light(x+d*j,y,col,a,.67);light(x,y+d*j,col,.9*a,.69)
   }
  }
  function petals(x0,x1,n,speed,gain){
   for(let i=1;i<=n;i++){
    const u=frac(hash(i)+speed*t),phi=p*2+i*4.41,side=i%2?1:-1
    const x=31.5+side*(mix(x0,x1,hash(i+23))+1.9*sin(phi+u*3))
    const y=u*20-2,k=(.47+.48*wave(3*p+i*3.27)**2)*gain
    light(x,y,i%3?rose:gold,k,.75)
    light(x+sin(phi),y+.69*cos(phi),i%3?blush:cream,k*.68,.66)
   }
  }
  if(which===0){
   // Opposing tilts and the order of the two intersections make the
   // polished bands interlock. A travelling softbox lights the bevels.
   const join=ramp(.12,.48),spread=6.65+9.3*(1-join)+.39*cos(2*p)
   const shift=1.07*sin(p-.8)
   let gemX,gemY
   for(const side of [-1,1]){
    const q=p+side*.66,theta=-side*(.19+.11*(1-join)+.058*cos(q))
    const ca=cos(theta),sa=sin(theta)
    const x0=31.5+side*spread+shift,y0=7.97+.19*sin(q)
    const a=10.16+.42*sin(q*2),h=4.58+.42*sin(2*q)
    if(side===1){gemX=x0+h*sa+.75;gemY=y0-h*ca}
    for(let y=0;y<16;y++)for(let x=max(0,floor(x0-a-2));x<=min(63,x0+a+2);x++){
     const u=((x-x0)*ca+(y-y0)*sa)/a,v=(-(x-x0)*sa+(y-y0)*ca)/h
     const r=hypot(u,v)
     if(r<.46||r>1.55)continue
     const d=(r-1)*r/hypot(u/a,v/h)
     if(abs(d)>2.43)continue
     const at=atan2(v,u),i=3*(64*y+x),behind=side>0&&y<8
     if(behind&&pixels[i]>26)continue
     const shine=wave(3*at-side*2*p+.82*d)
     const rim=g((d+.56*sin(at+.48*d))/.35)
     const flash=shine**8,face=.30+.42*shine+.075*cos(5*at+p)
     const red=155+142*face+88*rim+95*flash
     const green=side<0?48+160*face+96*rim+130*flash:27+108*face+116*rim+138*flash
     const blue=side<0?6+19*face+28*rim+116*flash:45+37*face+33*rim+76*flash
     const edge=sat(1.69-abs(d)),dark=sat(abs(d)-1.44)
     pixels[i]=pixels[i]*dark+red*edge
     pixels[i+1]=pixels[i+1]*dark+green*edge
     pixels[i+2]=pixels[i+2]*dark+blue*edge
    }
    const a0=(side===1 ? .37 : .56)*PI+.45*sin(q)
    sparkle(x0+a*ca*cos(a0)-h*sa*sin(a0),y0+a*sa*cos(a0)+h*ca*sin(a0),wave(2*p+side*1.8)**6,2)
   }
   // Cut crystal. The crown and shoulder facets catch the light in turn.
   const dx=gemX+.4,dy=max(.08,gemY-3.04)
   for(let y=0;y<4;y++)for(let x=-3;x<=3;x++){
    if(abs(x)>[2,3,2,1][y])continue
    const facet=(abs(x)+y)%3,k=facet===0 ? .27 : .64+.36*wave(p*4+x+y)
    light(dx+x,dy+y,[133+137*k,164+102*k,248],k*1.18,.63)
   }
   sparkle(dx+1.91,dy+.96,.24+wave(3*p+.34)**7,3)
   sparkle(31.5+shift,6.6,1.08*g((t-.447)/.056),3)
   petals(spread+11.1,31,20,.78,.85)
   for(const side of [-1,1]){
    const q=p+side*1.67,x=31.5+side*(spread+12.4+1.05*cos(q))
    sparkle(x,7.6+3.45*sin(q),.58+.68*wave(2*p+side)**4,2)
   }
  }else if(which===1){
   // Keep the original articulated promenade, turn and dip. A burgundy
   // suit trim, peach lanterns and a pearl veil share the warmer light.
   const original=wedding29(t)
   for(let i=0;i<3072;i+=3){
    const r=original[i],h=original[i+1],z=original[i+2]
    if(z>r*1.07){
     const jacket=h>r*1.12
     pixels[i]=jacket?z*.84:r*1.27;pixels[i+1]=jacket?h*.56:h;pixels[i+2]=jacket?z*.41:z*.68
    }else{
     pixels[i]=r*1.1;pixels[i+1]=h*1.02;pixels[i+2]=z*(z>=r*.73 ? .93 : .61)
    }
   }
   for(const side of [-1,1]){
    const k=wave(2*p+side*1.24)**3
    for(let i=0;i<9;i++){
     const a=PI*.5*(i+.55)/10,x=31.5+side*17.6*sin(a),y=12.1-15.15*cos(a)
     light(x,y,champagne,.22+.58*wave(2*p-i*.93+side)**5,.77)
    }
    sparkle(31.5+side*(24.2+1.4*sin(p+side)),8.48+.52*sin(2*p+side),.3+.64*k,2)
   }
   petals(19,31,12,.72,.72)
   // Follow the tiny rose above their clasped hands with a point of light.
   sparkle(31.5,1.42,.84*g((t-.186)/.032),1,blush)
  }else if(which===2){
   // Two swans. The shared silhouette between the curved necks traces
   // a heart. Each bird settles with its own weight into the ripples.
   const meet=ramp(.09,.43)-.34*ramp(.81,1),spread=7.6*(1-meet)
   const S=4,W=64*S,H=16*S,ink=new Uint32Array(W*H)
   for(const side of [-1,1]){
    const q=p+.45*side,lift=sin(q*2),bob=.24*lift
    const anchor=32+side*spread+.47*sin(p)
    const ivory=side<0?0xffe592:0xffc7a6,shadow=side<0?0xb75c18:0xb34227
    function pen(x,y,X,Y,r,col){
     x=anchor+x*side;X=anchor+X*side;y+=bob;Y+=bob
     const u=X-x,v=Y-y,d=u*u+v*v||1
     for(let j=max(0,floor(S*(min(y,Y)-r)));j<min(H,ceil(S*(max(y,Y)+r)));j++)
      for(let i=max(0,floor(S*(min(x,X)-r)));i<min(W,ceil(S*(max(x,X)+r)));i++){
       const dx=(i+.5)/S-x,dy=(j+.5)/S-y,h=sat((dx*u+dy*v)/d)
       if((dx-h*u)**2+(dy-h*v)**2<=r*r)ink[j*W+i]=col
      }
    }
    function curve(x,y,h,k,X,Y,r,R,c){
     let a=x,b=y
     for(let i=1;i<=13;i++){
      const u=i/13,v=1-u,A=x*v*v+2*h*v*u+X*u*u,B=y*v*v+2*k*v*u+Y*u*u
      pen(a,b,A,B,mix(r,R,u),c);a=A;b=B
     }
    }
    // A soft pointed tail, overlapping primaries and a warm waterline.
    const tip=5.23-1.55*lift
    curve(4.5,10,12,11,20.86,7.08-.8*lift,1.94,.45,shadow)
    curve(5,9.94,15,12.6,20.51,6.28-.7*lift,2.24,.42,ivory)
    for(let k=0;k<3;k++){
     const end=19.67-1.47*k,h=tip+k*.63
     curve(6.53,9.83,13.4,8.35+k*.69,end,h,1.79,.55,shadow)
     curve(6.77,9.42,12.84,8+k*.49,end,h-.28,1.32,.36,k===1?0xffb630:ivory)
    }
    curve(6,9.74,9.15,5.25-lift*.22,16.56,tip-.22,1.61,.44,0xfff1bf)
    curve(7,9.77,11.67,6.77,14.61,7.14-.68*lift,.37,.23,shadow)
    // Taper the neck from the breast to the nape, then turn the beaks in.
    const chin=3.28+.17*lift-.26*meet,head=2.94+.54*(1-meet)
    curve(5.43,10.36,-.65,11.18,5.79,7.05,1.87,.96,ivory)
    curve(5.79,7.05,10.21,2.15,6.09,1.89,.96,.92,ivory)
    curve(6.09,1.89,4.19,1.39,head,chin,.91,1.48,ivory)
    pen(head-.76,chin+.36,.18,4.68-bob,.65,0xff6617)
    pen(head-.75,chin+.09,head-1.03,chin+.86,.43,0x52241a)
    pen(head+.22,chin-.43,head+.24,chin-.36,.72,0x040209)
   }
   for(let y=0;y<13;y++)for(let x=0;x<64;x++){
    const i=3*(x+64*y)
    for(let j=0;j<S;j++)for(let k=0;k<S;k++){
     const c=ink[(y*S+j)*W+x*S+k]
     pixels[i]+=(c>>16)/16;pixels[i+1]+=((c>>8)&255)/16;pixels[i+2]+=(c&255)/16
    }
   }
   for(let y=13;y<16;y++)for(let x=0;x<64;x++){
    const k=y-13,u=x+.21*y,sourceX=floor(x+(k+1)*1.13*sin(x*.38+3*p+y))
    if(sourceX<0||sourceX>63)continue
    const a=(.13+.56*wave(.84*u+4*p+1.53*k)**2)*(1-.16*k)
    const target=3*(x+y*64),origin=3*(sourceX+(11-k)*64)
    for(let v=0;v<3;v++)pixels[target+v]=pixels[origin+v]*a
   }
   for(let i=0;i<19;i++){
    const x=64*frac(hash(i)+t*(i%2 ? .1 : -.1)),y=12.48+hash(i+55)*3
    light(x,y,i%2?champagne:blush,.81*wave(p*3+i)**3,.71)
   }
   petals(22+spread,31,13,.56,.87)
   for(const side of [-1,1]){
    const x=31.5+side*(17.18+spread+2*sin(p+side))
    const y=2.25+.9*sin(p*2+side)
    sparkle(x,y,.23+.56*wave(2*p+side*2)**6,1)
    sparkle(31.5+side*(22.6+spread),12.54,.95*wave(3*p+side*1.1)**7,2,champagne)
   }
   sparkle(31.5+.47*sin(p),4.21,g((t-.452)/.063),2)
  }else{
   // A rose heart traced in sparks, flanked by soft, staggered shell bursts.
   const beat=wave(p*4)**4,scale=.99+.043*beat
   for(const side of [-1,1]){
    for(let i=0;i<67;i++){
     const u=i/66,q=u*PI,x=31.5+side*9.34*scale*sin(q)**3
     const y=6.46-.418*scale*(13*cos(q)-5*cos(2*q)-2*cos(3*q)-cos(4*q))
     const pulse=g((frac(2*t-u+.24)-.24)/.126),edge=.35+.65*sin(q)**.55
     light(x,y,rose,(.47+.08*beat)*edge,.79)
     light(x,y,cream,.61*pulse*edge,.69)
    }
   }
   const bursts=[.03,.163,.27,.39,.527,.655,.798,.818]
   for(let i=0;i<8;i++){
    const side=i%2?1:-1,age=t-bursts[i]
    if(age<-.12||age>.305)continue
    const x=31.5+side*(20.43+4.62*hash(i+46)),y=4.62+2.35*hash(i+71)
    const c=i%4===0||i>=6?champagne:blush
    if(age<0){
     for(let j=0;j<11;j++){
      const h=-(age-.006*j)/.12
      light(x+side*3.1*h,y+(16-y)*h*h,c,1.17*exp(-.31*j),.78)
     }
    }else{
     const u=age/.305,a=1-s((u-.35)/.65)
     sparkle(x,y,1.14*g(u/.16),2)
     for(let j=0;j<18;j++){
      const r=(j%2?7.1:12.3)*(.89+.28*hash(j*7+i))*(i>=6?1.12:1),q=tau*(j+.35*hash(j+i))/18+i*2.08
      const gain=a*(.81+.44*wave(p*5+4*j+i))
      for(let k=0;k<7;k++){
       const z=u-.031*k
       if(z<0)break
       const d=r*(1-exp(-2.87*z)),h=gain*exp(-.37*k)*s((z+.012)/.138)
       light(x+cos(q)*d,y+.84*sin(q)*d+11.7*z*z,k?c:j%3?c:cream,h,.78)
      }
     }
    }
   }
  }
  return finish()
 }
 const chapter=floor(b/16)%4,age=b%16,fade=1.99,span=16+fade
 const now=paint(chapter,(age+fade)/span)
 if(age<16-fade)return enamels(now)
 const u=(age-16+fade)/fade,sec=paint((chapter+1)%4,(age-16+fade)/span)
 const rise=sin(u*PI),front=1.36*s(u)-.18
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  const d=chapter===0?hypot(x-38,y-3)/41:chapter===1?(15-y+.29*abs(x-31.5))/25:
   chapter===2?abs(x-31.5)/32:(x+.45*y)/71
  const w=s(.5+3.45*(front-d)),rim=rise*g((front-d)/.062)
  for(let j=0;j<3;j++){
   const k=3*(y*64+x)+j
   now[k]=mix(now[k],sec[k],w)+champagne[j]*rim*.35
  }
 }
 return enamels(now)
}
