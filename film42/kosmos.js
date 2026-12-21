function kosmos42(u){
 const {PI,sin,cos,min,max,sqrt,abs,floor,ceil,atan2,asin}=Math
 const frac=x=>x-floor(x),sat=x=>min(1,max(0,x))
 u=frac(u)
 const a=2*PI*u,N=4,W=64*N,H=16*N
 const sky=new Uint8Array(W*H),frame=new Uint8ClampedArray(3072)
 const palette=[
  [0,0,0],[4,7,26],[8,23,65],[21,47,114],
  [27,79,170],[7,135,222],[21,195,255],[109,234,255],
  [89,128,172],[157,186,217],[208,231,246],[255,255,250],
  [109,47,27],[235,87,19],[255,174,25],[255,239,148]
 ]
 function line(x,y,X,Y,r,color){
  const A=X-x,B=Y-y,L=max(.0001,A*A+B*B)
  const right=min(W,ceil((max(x,X)+r)*N)),bottom=min(H,ceil((max(y,Y)+r)*N))
  for(let j=max(0,floor((min(y,Y)-r)*N));j<bottom;j++)
   for(let i=max(0,floor((min(x,X)-r)*N));i<right;i++){
    const dx=(i+.5)/N-x,dy=(j+.5)/N-y,h=sat((dx*A+dy*B)/L)
    if((dx-h*A)**2+(dy-h*B)**2<=r*r)sky[j*W+i]=color
   }
 }
 const dot=(x,y,r,k)=>line(x,y,x,y,r,k)
 // A faint angular trail joins the seven main stars of the Plough.
 const dipper=[[42.5,5.5],[46.5,4.5],[49.5,5.5],[52.5,8.5],[59.5,9.5],[61.5,4.5],[53.5,3.5]]
 for(let i=0;i<7;i++)line(...dipper[i],...dipper[i<6?i+1:3],.29,4)
 for(let i=0;i<7;i++){
  const [x,y]=dipper[i],g=.61+.09*cos(a*2+i)
  dot(x,y,g,i?10:15)
  if(i===0||i===5){
   line(x-1.42,y,x+1.42,y,.19,i?8:14)
   line(x,y-1.44,x,y+1.44,.19,i?8:14)
   dot(x,y,g,11)
  }
 }
 for(const [x,y] of [[1,2],[5,1],[18,1],[23,3],[29,2],[36,1],[40,12],[46,14],[49,10],[56,13],[63,7],[62,14],[59,1],[44,1],[22,7],[25,9]]){
  dot(x+.5,y+.5,.4+.09*sin(a*2+x),x%3?3:8)
 }
 // An oblique blue limb. Spherical coordinates bend the cloud belts.
 for(let j=0;j<H;j++)for(let i=0;i<31*N;i++){
  const x=(i+.5)/N,y=(j+.5)/N,dx=(x-7.9)/21.15,dy=(y-23.4)/21.15
  const rr=dx*dx+dy*dy,D=21.15*(1-sqrt(rr))
  if(D< -1.5)continue
  let k=D< -1?2:D<-.53?4:D<-.12?6:7
  if(D>.45){
   const z=sqrt(max(0,1-rr))
   const phi=atan2(dx,z)+.019*sin(a-1.17),lat=asin(.85*dy+.26*dx+.39*z)
   const belt=lat+.048*sin(9*phi+12*lat)+.036*sin(19*phi-6*lat)+.015*sin(35*phi)
   const light=sat(.24-dy*.91-.56*z-.47*dx)
   const clouds=sin(21*belt+1.1*sin(8*phi))+.45*sin(5*phi+17*lat)
   k=light<.21?2:light<.39?3:light<.63?4:5
   if(clouds>.76)k+=1
   if(clouds>1.16&&light>.36)k+=1
   if(D<1.17)k=max(k,6)
  }
  sky[j*W+i]=k
 }
 const X=33.56+3.41*cos(a),Y=8.01+.92*sin(a-.71)
 const angle=.18+.25*cos(a+.51),C=cos(angle),S=sin(angle)
 const pt=(x,y)=>[X+x*C-y*S,Y+x*S+y*C]
 const rod=(x,y,r,k)=>line(...x,...y,r,k)
 const spot=(p,r,k)=>dot(...p,r,k)
 // The line loops up from behind the planet to a socket on the pack.
 const pack=pt(-2.01,.31)
 const slack=[]
 for(let i=0;i<=26;i++){
  const t=i/26,h=1-t
  slack.push([(8.57+3.1*cos(a-.35))*h+pack[0]*t,16.38*h+pack[1]*t+sin(PI*t)*(-.42-2.03*sin(a+.62+4.4*t))])
 }
 for(const [r,k] of [[.83,1],[.46,14]])for(let i=1;i<slack.length;i++)rod(slack[i-1],slack[i],r,k)
 // Independently bent joints preserve the ankle, shoulder and knee lengths.
 function joint(p,length,turn){
  return [p[0]+length*cos(turn),p[1]+length*sin(turn)]
 }
 function sleeve(p,q,width){
  rod(p,q,width+.35,1);rod(p,q,width,9)
  rod([p[0]+.13,p[1]-.14],[q[0]+.13,q[1]-.14],width*.66,11)
 }
 for(const s of [-1,1]){
  const hip=pt(.89*s,1.63)
  const knee=joint(hip,1.87,angle+PI/2-s*(.47+.16*cos(a+s)))
  const ankle=joint(knee,1.54,angle+PI/2-s*.12+.48*sin(a+s*1.1))
  const toe=joint(ankle,.77,angle+PI/2-s*.99)
  sleeve(hip,knee,.82);sleeve(knee,ankle,.72)
  rod(ankle,toe,.84,3);rod(ankle,toe,.58,10);spot(knee,.59,8)
 }
 rod(pt(-1.75,-.75),pt(-1.75,1.17),1.12,3)
 rod(pt(-1.79,-.79),pt(-1.8,1.02),.79,8)
 spot(pack,.57,13)
 for(const s of [-1,1]){
  const shoulder=pt(s*1.52,-.47)
  const elbow=joint(shoulder,1.90,s===1?-.27-.35*cos(a+.41):PI+.15-.81*sin(a))
  const wrist=joint(elbow,1.91,s===1?-.64-.14*cos(a):PI+.91+.37*sin(a+.1))
  sleeve(shoulder,elbow,.76);sleeve(elbow,wrist,.59)
  spot(shoulder,.77,13);spot(wrist,.87,9);spot([wrist[0],wrist[1]-.24],.73,11)
 }
 rod(pt(0,-.49),pt(0,1.45),1.71,9)
 rod(pt(.22,-.48),pt(.22,1.13),1.44,11)
 rod(pt(-1.21,1.72),pt(1.34,1.72),.35,3)
 rod(pt(-.42,.34),pt(.9,.34),.68,3)
 spot(pt(.77,.23),.54,6)
 // Helmet, amber glass, shaded rim and a single sunlit reflection.
 const head=pt(.08,-3.42)
 spot(head,2.88,1);spot(head,2.72,9)
 spot(pt(.08,-3.7),2.52,11)
 rod(pt(-.68,-3.47),pt(1.09,-3.47),1.84,1)
 rod(pt(-.49,-3.51),pt(1.13,-3.51),1.36,12)
 rod(pt(-.24,-3.89),pt(1.15,-3.89),1.04,14)
 rod(pt(.37,-4.24),pt(1.23,-4.24),.4,15)
 spot(pt(-2.38,-3.15),.53,8)
 // Antialias only into the fixed inks, keeping the silent sky compressible.
 let offset=0
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  let R=0,G=0,B=0
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const c=palette[sky[(y*N+j)*W+x*N+i]]
   R+=c[0]**2;G+=c[1]**2;B+=c[2]**2
  }
  R=sqrt(R)/N;G=sqrt(G)/N;B=sqrt(B)/N
  let best=Infinity,index=0
  for(let i=0;i<16;i++){
   const c=palette[i],cost=(R-c[0])**2+(G-c[1])**2+(B-c[2])**2
   if(cost<best){best=cost;index=i}
  }
  frame.set(palette[index],offset);offset+=3
 }
 return frame
}
