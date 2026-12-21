function volley45(u){
 const {sin,cos,PI,exp,abs,sqrt,max,min,ceil,floor,hypot}=Math
 const sat=t=>min(1,max(0,t)),mix=(x,y,k)=>x+(y-x)*k
 const smooth=t=>(t=sat(t),t*t*(3-2*t)),g=t=>exp(-t*t)
 const P=2*PI,a=P*(u-floor(u)),t=8*(u-floor(u))
 const S=5,W=S*64,H=S*16,buf=new Uint32Array(W*H),img=new Uint8ClampedArray(3072)
 const rgb=(r,v,b)=>min(255,r+.5)<<16|min(255,v+.5)<<8|min(255,b+.5)
 const edge=(x,n)=>max(0,min(n,ceil(x*S-.5)))
 function span(j,l,r,color){
  const first=edge(l,W),last=edge(r,W)
  if(last>first)buf.fill(color,j*W+first,j*W+last)
 }
 function oval(cx,cy,rx,ry,color){
  const hi=edge(cy+ry,H)
  for(let j=edge(cy-ry,H);j<hi;j++){
   const y=((j+.5)/S-cy)/ry,w=rx*sqrt(max(0,1-y*y))
   span(j,cx-w,cx+w,color)
  }
 }
 function path(poly,color){
  let first=H,last=0
  for(const z of poly){const y=edge(z[1],H);first=min(first,y);last=max(last,y)}
  let cuts=[]
  for(let j=first;j<last;j++){
   const y=(j+.5)/S
   cuts.length=0
   let m=poly[poly.length-1]
   for(const n of poly){
    if((n[1]>y)!==(m[1]>y))cuts.push(m[0]+(n[0]-m[0])*(y-m[1])/(n[1]-m[1]))
    m=n
   }
   cuts.sort((x,y)=>x-y)
   for(let i=0;i<cuts.length;i+=2)span(j,cuts[i],cuts[i+1],color)
  }
 }
 function stroke(a,b,r,s,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1
  const p=(pt,d)=>[pt[0]+dy*d/l,pt[1]-dx*d/l]
  path([p(a,r),p(b,s),p(b,-s),p(a,-r)],color)
 }

 function limb(p,q,r,z,c){
  stroke(p,q,r,z,c)
  oval(p[0],p[1],r,r,c)
  oval(q[0],q[1],z,z,c)
 }
 function box(x0,y0,x1,y1,color){
  for(let j=edge(y0,H),hi=edge(y1,H);j<hi;j++)span(j,x0,x1,color)
 }
 // A low sun and a narrow band of water set the scale of the beach.
 const sun=38.2
 for(let j=0;j<H;j++){
  const y=(j+.5)/S
  for(let i=0;i<W;i++){
   const x=(i+.5)/S
   let c
   if(y<8.6){
    const sky=sat((y-.5)/8.1),glow=g((x-sun)/8.6)*g((y-7.75)/5.5)
    c=rgb(24+155*sky+128*glow,15+34*sky+82*glow,88-20*sky+2*glow)
   }else if(y<12.3){
    const wave=sin(y*3.58+1.12*sin(x*.85+3*a)+.46*cos(x*.55-3*a)-3*a)
    const glint=max(0,wave)**3
    const stripe=g((x-sun)/(2.9+.54*cos(y*6)))*(.53+.47*wave)
    c=rgb(6+233*stripe+13*glint,45+111*stripe+84*glint,85+83*glint-21*stripe)
   }else{
    c=y<12.82+.14*sin(x*.36-3*a)?0xffce8e:y<14.65?0xe2905d:0x9d4544
   }
   buf[j*W+i]=c
  }
 }
 oval(sun,7.56,2.62,2.62,0xff9638)
 oval(sun,7.56,2.34,2.34,0xffed80)
 box(35,8.5,41,9.1,0xf3924b)
 box(35,9.1,41,9.91,0x23568a)
 box(37,9.1,39,9.45,0xffcb58)
 path([[0,6.2],[3,6.7],[5,7.6],[9,7.3],[15,8.7],[0,8.7]],0x4a2458)
 path([[64,5.9],[57,8.2],[52,8],[49,8.7],[64,8.7]],0x462454)
 // Palm leaves bend outwards from a single crown in the breeze.
 function palm(x,y,side,h){
  const pt=(p,q)=>[x+p*side*h,y+q*h],c=0x190f32
  path([pt(-2.2,10),pt(-.63,3.8),pt(0,0),pt(.43,0),pt(.27,4),pt(-.69,10)],c)
  for(const [w,z] of [[-4,.9],[-3.4,3.7],[4.5,1.3],[3.1,3.8],[1.6,-1.7],[-2.2,-1.8]]){
   const f=.28*sin(2*a+w)
   path([pt(0,0),pt(w*.3,z*.35-.86),pt(w*.78,z*.65-.72+f),pt(w,z+f),
    pt(w*.63,z*.67+.11),pt(w*.38,z*.48+.36)],c)
  }
 }
 palm(1.7,3.5,1,1)
 palm(63,4.7,-1,.89)
 // Foreshortened posts keep the net visible in a side-on view.
 for(let k=0;k<=3;k++){
  const x=29.3+k*1.77,y=5.9-.11*k
  stroke([x,y],[x,y+5.23],.19,.19,0xa37e96)
 }
 for(let k=0;k<=3;k++)stroke([29.3,5.9+k*1.74],[34.61,5.57+k*1.74],.21,.21,0x917591)
 for(const [x,y,b] of [[29.3,5.1,14.64],[34.61,4.8,13.52]]){
  limb([x,y],[x,b],.52,.51,0x171233)
  box(x-.49,y,x+.5,y+.81,0xfb4041)
 }
 stroke([29.3,5.9],[34.61,5.57],.51,.49,0xfff4dd)
 stroke([29.3,11.12],[34.61,10.79],.21,.21,0xffbc8b)
 // [time, ball X, ball Y, jumping hit]. All contacts coincide with
 // a frame at 20 fps. Every flight obeys the same constant acceleration.
 const plays=[
  [0,14.3,8.7,0],[1.1,50.5,8.7,0],[2,23.4,4.15,1],[2.9,48.5,8.65,0],
  [4,12.4,8.65,0],[4.9,43.15,4.15,1],[5.8,15.2,8.65,0],[6.9,52.7,8.65,0]]
 let f=plays.findLastIndex(p=>p[0]<=t)
 const A=plays[f],B=plays[(f+1)%8]
 const duration=B[0]-A[0]+(f===7?8:0),p=(t-A[0])/duration
 const bx=mix(A[1],B[1],p),by=mix(A[2],B[2],p)-22.25*duration*duration*p*(1-p)
 function athlete(n){
  const face=n?-1:1,ink=0x180d24
  const skin=0xffb570,shadow=0xb74839,lit=0xffde95
  const shirt=n?0xff241a:0x00efff,bright=n?0xff6a4f:0x70ffff,fold=n?0xa4133a:0x07408f
  const hair=n?0x210f1b:0xd3ddd8
  // Distances are local to the hip. The player plants both feet before
  // contact, bends to load the jump, then absorbs the landing.
  let prev=null,next=null
  for(let j=n;j<8;j+=2){
   const [time,x,y,high]=plays[j]
   const elapsed=(t-time+8)%8
   const root=x-face*(high?4.8:5.06)
   if(!prev||elapsed<prev.d)prev={d:elapsed,root,y,high}
   if(!next||8-elapsed<next.d)next={d:8-elapsed,root,y,high}
  }
  const act=prev.d<next.d?prev:next,d=act===prev?prev.d:-next.d
  const slide=sat((prev.d-.39)/(prev.d+next.d-.83))
  const track=q=>mix(prev.root,next.root,smooth(q))
  const x=track(slide),move=smooth(slide/.16)*smooth((1-slide)/.16)
  const reach=act.high?0:smooth((d+.44)/.34)*smooth((.47-d)/.28)
  const jump=act.high?max(0,2.03-22.25*d*d):0
  const airborne=jump/2.03,action=act.high?smooth((d+.46)/.22)*smooth((.39-d)/.21):0
  const brace=act.high ? .94*(g((d+.35)/.09)+g((d-.35)/.10)):0
  const pump=reach*(.54*g((d+.13)/.13)-.47*g((d-.19)/.15))
  const hip=10.72+.35*reach+.21*(act.y-8.7)*reach+pump+brace-jump-.29*move*sin(slide*4*PI)**2
  const lean=.46+.64*reach+.32*move+.28*brace-.17*airborne
  const shoulder=hip-(2.96-.3*reach-.17*brace)
  const pt=(s,y)=>[x+face*s,y]
  const cut=(v,c)=>path(v.map(q=>pt(...q)),c)
  oval(x,14.9,4.22-1.42*airborne,.45,0x783034)
  // Two-link legs. During each stance the heel is pinned to one piece of sand.
  function leg(front){
   const side=front?1:-1,z=slide*2+(front?0:.5),step=floor(z),phase=z-step
   const start=(step-(front?0:.5)+.22)/2
   const stride=smooth((phase-.5)*2)
   const planted=q=>track(q<.12?0:q>.85?1:q)
   const centre=mix(planted(start),planted(start+.5),stride)
   const foot=face*(centre-x)+side*(1.73+.66*reach)+airborne*(front?-.52:-1.04)
   const lift=move*.86*sin(PI*stride)+(front ? .28 : .83)*airborne
   const y=14.32-jump-lift
   const hx=side*.51,dx=foot-hx,dy=y-hip,L=hypot(dx,dy)
   const bend=sqrt(max(.085,4.74-.25*L*L))*(front?1:.66)
   const knee=pt(hx+.5*dx+dy/L*bend,hip+.5*dy-dx/L*bend)
   const ankle=pt(foot,y)
   limb(pt(hx,hip),knee,.78,.57,front?0x35203e:ink)
   limb(knee,ankle,.5,.38,front?0x7d2633:0x260d26)
   limb(ankle,pt(foot+.72,y+.19),.38,.29,front?0x672132:0x341029)
  }
  leg(false);leg(true)
  // Keep the forearm platform under the centre of the ball. On the high
  // volley the striking hand sweeps over the shoulder and follows through.
  function arm(close){
   const hand=close?1:-1
   const swing=move*sin(4*PI*slide)*hand
   const base=pt(lean+.17*hand,shoulder+.2)
   let px=2.94+.72*swing,py=shoulder+.67+.53*swing
   px=mix(px,4.53+.16*hand,reach)
   py=mix(py,act.y+1.65-1.02*Math.tanh(7*d)+.09*hand,reach)
   if(action){
    if(close){
     const phi=-.31-2.37*smooth(-d/.245)+1.55*smooth(d/.245)
     px=mix(px,lean+.17+2.94*cos(phi),action)
     py=mix(py,shoulder+.2+2.94*sin(phi),action)
    }else{
     px=mix(px,-2.07+.35*sin(d*8),action)
     py=mix(py,shoulder+1.33+.53*cos(d*8),action)
    }
   }
   const wrist=pt(px,py)
   const elbow=[mix(base[0],wrist[0],.49)-face*(.72-.64*reach-.59*action),
    mix(base[1],wrist[1],.5)+1.35-1.11*reach-.86*action]
   limb(base,elbow,.64,.51,close?skin:shadow)
   limb(elbow,wrist,.53,.42,close?lit:skin)
   oval(...wrist,.51,.5,close?lit:skin)
  }
  arm(false)
  cut([[-1.38,hip+.45],[lean-1.49,shoulder+.09],[lean,shoulder-.37],
   [lean+1.39,shoulder+.13],[1.14,hip+.26]],shirt)
  cut([[-1.38,hip+.45],[lean-1.47,shoulder+.13],[lean-1.04,shoulder-.07],[-.87,hip+.25]],fold)
  cut([[-1.2,hip+.04],[1.06,hip-.18],[1.44,hip+.82],[-1.18,hip+1.03]],ink)
  limb(pt(lean-.72,shoulder-.02),pt(lean+.59,shoulder-.06),.32,.37,bright)
  const hx=lean+.36,hy=shoulder-1.59-.13*reach
  limb(pt(lean,shoulder-.13),pt(hx,hy+.54),.52,.61,shadow)
  oval(...pt(hx,hy),1.25,1.32,ink)
  oval(...pt(hx+.21,hy+.07),1.06,1.17,skin)
  oval(...pt(hx+.96,hy),.51,.53,lit)
  oval(...pt(hx-.13,hy-.67),1.24,.79,hair)
  oval(...pt(hx-.87,hy-.16),.49,.77,hair)
  arm(true)
  // A small fan of sand marks the two jump landings.
  if(act.high&&d>.29&&d<.67){
   const age=(d-.29)/.38
   for(const side of [-1,1])for(let n=0;n<3;n++){
    const sx=side*(1.71+age*(2+n))
    const y=14.51-(1.26+.54*n)*4*age*(1-age)
    oval(...pt(sx,y),.34*(1-age),.37*(1-age),lit)
   }
  }
 }
 athlete(0);athlete(1)
 // The ball has a dark edge, a revolving blue panel and a white highlight.
 oval(bx,by,1.75,1.75,0x150721)
 oval(bx,by,1.46,1.46,0xfff82c)
 oval(bx-.13,by-.11,1.26,1.26,0xffffff)
 const spin=6*a
 const seam=(x,y)=>[bx+cos(spin)*x-sin(spin)*y,by+sin(spin)*x+cos(spin)*y]
 path([seam(-1,.23),seam(-.15,.42),seam(.58,.8),seam(.7,1),seam(.09,1.17),seam(-1,.77)],0x56b5ed)
 for(let j=0,k=0;j<16;j++)for(let i=0;i<64;i++){
  let r=0,v=0,b=0
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   const z=buf[(S*j+y)*W+S*i+x]
   r+=z>>16;v+=z>>8&255;b+=z&255
  }
  img[k++]=r/(S*S);img[k++]=v/(S*S);img[k++]=b/(S*S)
 }
 return img
}
