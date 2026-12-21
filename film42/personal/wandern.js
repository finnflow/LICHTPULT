function wandern45(u){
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
 // Forty-eight trail pixels, six strides. The camera decelerates while
 // they watch a bird of prey glide past the high ridge.
 const travel=48*(u-floor(u))+.25*48/P*sin(a),pan=travel-2.23*sin(a+.7)
 const terrain=x=>14.82-.24*sin(P*x/48)
 const snow=0xfffdf0,sun=57.8
 for(let j=0;j<H;j++){
  const y=(j+.5)/S,k=sat((y+.4)/7.6)
  for(let i=0;i<W;i++){
   const x=(i+.5)/S,light=g((x-sun)/7.54)*g((y-3.1)/6)
   buf[j*W+i]=rgb(25+81*k+203*light,79+59*k+32*light,177+32*k-132*light)
  }
 }
 oval(sun,3.48,2.62,2.62,0xff9f23)
 oval(sun,3.48,2.12,2.12,0xffec6a)
 // Wispy high clouds behind two separate rock faces.
 const drift=1.36*sin(a)
 path([[0,2.3],[5+drift,2],[9+drift,1.15],[12+drift,1.25],[14+drift,2],
  [23+drift,2.4],[9+drift,2.8]],0x7eabcc)
 const offset=.34*cos(a-.81)
 const ridge=(pts,color)=>path(pts.map(([x,y])=>[x+offset,y]),color)
 ridge([[-2,4.8],[5,3.1],[12,7],[20,4.5],[24,5.1],[32,2.7],[38,5.6],
  [42,4.3],[48,6.6],[52,4.4],[56,7.4],[61,3.5],[67,5.1],[66,12],[-2,12]],0x314675)
 ridge([[25,5.1],[32,2.7],[36,4.7],[33,4.3],[32.6,4.9],[31,3.97],[27.5,5.3]],0x2a5592)
 ridge([[56,7.4],[61,3.5],[66,4.8],[62,4.9],[60.4,6.1],[60.7,5.4]],0x75b9f1)
 ridge([[-2,9],[3,4.73],[5,5.55],[8.2,3.1],[18,7.7],[29,7.1],[36,4.68],
  [38,5.2],[44.7,.58],[46.9,2.85],[48.3,3.1],[52,6.82],[56,8.75],[62,6.9],
  [66,8.34],[66,11.86],[-2,11.86]],0x132866)
 ridge([[8.2,3.1],[18,7.7],[12,7.06],[10.4,5.83],[9.5,7.5],[6.3,8.56]],0x314878)
 ridge([[5,5.55],[8.2,3.1],[13.6,5.67],[10,5.35],[8.45,4.29],[7.32,5.61],[7,5]],0x789dd4)
 ridge([[29,7.1],[36,4.68],[38,5.2],[41.4,9.8],[36.4,7.02],[34.66,6.63]],0x173377)
 ridge([[44.7,.58],[46.9,2.85],[48.3,3.1],[52,6.82],[56,8.75],[49,8.23],
  [46.9,5.67],[47.6,8.32],[43.9,6.29],[40.6,8.7],[43.4,4.9]],0x387dbe)
 ridge([[38,5.2],[44.7,.58],[44.03,3.6],[42.85,3.12],[40.83,5.23],
  [41.38,4.14],[38.8,5.96]],0x91d9ff)
 ridge([[44.7,.58],[46.9,2.85],[48.3,3.1],[52,6.82],[48.72,4.72],[47.85,5.3],
  [45.66,3.7],[46.1,5.76],[44.35,4.47],[43.2,5.4]],snow)
 // The near foothills drift more slowly than the tree line. All repeating
 // layers are integer divisors of the path travelled in one loop.
 for(let i=0;i<W;i++){
  const x=(i+.5)/S
  const p=x+pan/3,q=x+pan/2
  const foot=8.81+.61*sin(P*p/16)+.28*sin(P*p/8+.92)+.49*cos(x*.21)
  const edgeY=10.19+.39*cos(P*q/24+1.6)
  const trail=terrain(x+pan)
  for(let j=edge(foot,H);j<H;j++){
   const y=(j+.5)/S
   buf[j*W+i]=y<edgeY?0x2f8494:y<edgeY+.68?0xb6db4c:y<trail-1.26?
    0x58ab37:y<trail-.88?0x878930:y<trail+.44?0xffdf84:0x195d31
  }
 }
 function fir(x,b,h,w,c){
  if(x+w<0||x-w>64)return
  path([[x,b-h],[x+.67*w,b-h*.53],[x+.37*w,b-h*.61],[x+.85*w,b-h*.27],
   [x+.51*w,b-h*.36],[x+w,b],[x-w,b],[x-.51*w,b-h*.36],[x-.85*w,b-h*.27],
   [x-.37*w,b-h*.61],[x-.67*w,b-h*.53]],c)
 }
 for(let n=-1;n<=4;n++){
  const x=n*24-pan*.5
  for(const [at,h,w] of [[0,2.55,1.32],[2,4.1,1.36],[4.2,2.98,1.31],[8.2,1.89,1.04],[17.7,2.1,1.3],[21.5,3.25,1.48]]){
   const b=10.58+.39*cos(P*at/24+1.6)
   fir(x+at,b,h,w,0x0b4345)
  }
 }
 // The eagle briefly catches the light. It leaves the frame above the peaks.
 if(t<6.45){
  const x=68-6.14*t,y=2.22+.32*sin(2.74*t)-4.5*sat((t-4.45)/1.45)**2
  const lift=.58*sin(5.88*t)*(.44+.56*cos(t*2.7)**2)
  path([[x-3.82,y-.92-lift],[x-1.62,y-.73],[x-.22,y-.01],
   [x+1.75,y-.91],[x+3.8,y-.97-lift],[x+1.43,y+.22],[x+.16,y+1.02],
   [x-.7,y+.29],[x-1.79,y+.08]],0x0b0b1c)
 }
 for(let n=-1;n<4;n++){
  const start=n*48-pan
  for(const q of [4,7,17,18.5,28,33,36,37.5,43]){
   const x=start+q,y=12.4+.46*sin(q*2.7)
   if(x< -3||x>67)continue
   const c=q%3>1?0xfffaf0:0xff6713
   limb([x,y+.91],[x+.28*sin(3*a+q),y],.21,.17,0x297426)
   oval(x+.28*sin(3*a+q),y,.72,.69,c)
  }
  for(const [q,dy,w] of [[.27,.81,.76],[7,1.23,.54],[13,1.09,.36],[21,1,.59],[36,.77,.71],[42,.72,.44]]){
   const x=start+q,y=terrain(x+pan)-dy
   if(x< -3||x>67)continue
   oval(x,y,w,.48,0x545e5d)
   oval(x-.13,y-.24,w*.8,.18,0xedc695)
  }
 }
 function walker(w,dad){
  const x=w-pan,phase=w/8+(dad ? .11 : .43),z=P*phase
  const look=smooth((t-(dad?2.54:2.86))/.51)*smooth(((dad?5.27:5.54)-t)/.62)
  const swing=cos(z),hip=terrain(w)-4.69+.23*cos(2*z)
  const lean=.54+.14*sin(z)-.23*look,shoulder=hip-3.91-.15*look
  const px=(s,y)=>[x+s,y],form=(v,c)=>path(v.map(q=>px(...q)),c)
  const ink=0x0a0a18,navy=0x112450,skin=0xffad59,warm=0xb8583f,hand=0xffd79c
  const shirt=dad?0x00f6ff:0xff2111,rim=dad?0x86ffff:0xff975e,fold=dad?0x11548e:0x8e1335
  const hair=dad?0xf3fbff:0x200f14
  const pack=dad?0xff7307:0x0879ed,top=dad?0xffd64b:0x9fecff
  const root=terrain(w)
  oval(x,root+.13,3.26,.42,0x775935)
  // The foot rolls from heel to toe, remains fixed relative to the earth
  // for 56 percent of each stride and then steps over the uneven trail.
  function leg(near){
   const f=phase+(near?0:.5),q=f-floor(f),s=sat((q-.56)/.44)
   const tip=2.24-8*q+8*smooth(s),lift=sin(PI*s)
   const heel=terrain(w+tip)-.58-1.14*lift
   const fx=near ? .26 : -.26,dx=tip-fx,dy=heel-hip
   const L=hypot(dx,dy),bend=sqrt(max(.05,5.33-.25*L*L))
   const knee=px(fx+dx*.5+dy*bend/L,hip+dy*.5-dx*bend/L)
   const ankle=px(tip,heel)
   limb(px(fx,hip),knee,.84,.64,near?navy:ink)
   limb(knee,ankle,.63,.45,near?0x17223e:ink)
   limb(ankle,px(tip+.84,heel+.16+.16*sin(P*s)),.55,.39,0x44202b)
   stroke(px(tip-.28,heel+.49),px(tip+1.05,heel+.54),.15,.16,ink)
  }
  leg(false);leg(true)
  // One arm points out the bird while the other carries the pole.
  const point=look*(dad?1:0)
  const other=px(mix(1.11-swing,3.13,point),shoulder+1.79-2.4*point)
  const fingers=px(mix(1.74-1.47*swing,5.69,point),shoulder+2.6-4.45*point)
  limb(px(lean,shoulder+.14),other,.68,.55,dad?rim:fold)
  limb(other,fingers,.62,.53,hand)
  oval(...fingers,.58,.49,0xffde9d)
  // Luggage sits behind the shoulders and rocks just after each footfall.
  const y=shoulder-.37+.23*sin(2*z-.7)
  form([[-3.97,y+.32],[-3.45,y-.31],[-.81,y-.27],[-.29,y+2.87],[-1.28,y+4.4],[-4.23,y+4.04]],ink)
  form([[-3.7,y+.47],[-1.24,y+.46],[-1.13,y+3.6],[-3.87,y+3.42]],pack)
  limb(px(-3.58,y),px(-1.1,y),.66,.71,top)
  box(x-4.14,y+1.8,x-3.02,y+3.22,top)
  box(x-2.67,y+.63,x-2.11,y+3.61,ink)
  // Windbreakers, contrasting straps, short hair and a sunlit profile.
  form([[-1.43,hip+.05],[lean-1.52,shoulder+.05],[lean,shoulder-.46],
   [lean+1.44,shoulder+.17],[1.41,hip+.26]],shirt)
  form([[-1.42,hip+.12],[lean-1.57,shoulder+.09],[lean-.92,shoulder-.11],[-.64,hip+.21]],fold)
  limb(px(lean-1,shoulder+.12),px(lean+.17,shoulder-.11),.38,.29,rim)
  stroke(px(lean-.76,shoulder),px(-.49,hip-.18),.16,.19,ink)
  const hx=lean+.74,hy=shoulder-1.86-.21*look
  limb(px(lean+.1,shoulder-.14),px(hx,hy+.54),.54,.56,warm)
  oval(...px(hx,hy),1.51,1.66,ink)
  oval(...px(hx+.27,hy+.09),1.23,1.35,skin)
  oval(...px(hx+1.26,hy+.13-.42*look),.51,.49,hand)
  oval(...px(hx-.14,hy-.72),1.32,.93,hair)
  oval(...px(hx-.83,hy-.14),.62,.84,hair)
  oval(...px(hx+.73,hy-.01-.32*look),.38,.33,ink)
  // The tip of a planted stick is a fixed world point. The wrist follows
  // the top end of a rigid shaft of constant length.
  const q=phase+.44-floor(phase+.44),turn=sat((q-.44)/.56)
  const tipX=6.27-8*q+8*smooth(turn)
  const tipY=terrain(w+tipX)-.87*sin(PI*turn)
  const gripX=3.97+.61*cos(P*q+.45)
  const gripY=tipY-sqrt(7.16**2-(tipX-gripX)**2)
  const tip=px(tipX,tipY),grip=px(gripX,gripY)
  limb(tip,grip,.42,.49,ink)
  limb(grip,px(gripX+(gripX-tipX)*.12,gripY-.84),.36,.41,0x482234)
  limb(grip,px(gripX+(tipX-gripX)*.27,gripY+(tipY-gripY)*.27),.28,.19,0xffd26c)
  const elbow=px(1.99+.51*cos(P*q+.15),shoulder+1.97)
  limb(px(lean+.31,shoulder+.27),elbow,.67,.49,rim)
  limb(elbow,grip,.52,.45,skin)
  oval(...grip,.59,.56,hand)
 }
 walker(13.44+travel+.86*sin(a-1),false)
 walker(28.47+travel,true)
 // Alpine wildflowers slide past the hikers in the closest layer.
 for(let n=-1;n<4;n++){
  const start=n*48-pan
  for(const q of [1,3.6,8.1,15.2,21.8,34,41.3]){
   const x=start+q
   if(x<-2||x>66)continue
   const h=.89+1.14*(.5+.5*sin(q*3.1)),s=.28*sin(a*3+q)
   path([[x-1,16],[x-.92+s,16-h*.7],[x,15.6],[x+.86+s,16-h],[x+.81,16]],0x538130)
   oval(x+s,16-h,.5,.58,q%3>1?0xffec34:0xfff7f8)
  }
 }
 for(let j=0,k=0;j<16;j++)for(let i=0;i<64;i++){
  let r=0,v=0,b=0
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   const z=buf[(S*j+y)*W+S*i+x]
   r+=z>>16;v+=z>>8&255;b+=z&255
  }
  const balance=.08*(r+v+b)/(3*S*S)+6
  img[k++]=1.15*r/(S*S)-balance;img[k++]=1.15*v/(S*S)-balance;img[k++]=1.15*b/(S*S)-balance
 }
 return img
}
