function bluete42(u){
 const {PI,sin,cos,min,max,pow,sqrt,exp,floor,ceil,abs}=Math
 const frac=x=>x-floor(x),sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
 u=frac(u)
 const TAU=2*PI,a=TAU*u,t=frac(u+.48),phase=u+.021*sin(a*2)
 const bloom=(layer,delay=0)=>smooth((t-.038-.079*layer-delay)/(.392-.021*layer))*
  smooth((.99-.068*layer-t+delay)/(.297-.017*layer))
 const open=bloom(0)
 const tilt=.095+.322*open+.027*sin(a),ct=cos(tilt),st=sin(tilt)
 const axis=32+.76*sin(a+.7)
 const N=4,W=N*64,H=N*16,depth=new Float32Array(W*H).fill(-100)
 const surface=new Float32Array(W*H*3)
 const hash=i=>frac(2743.53*sin(i*157.98+5.73))
 let top=Infinity,bottom=-Infinity
 // Projection of the brass hub and the blades, in a common camera frame.
 function vertex(x,y,z,s,v,light,spec){
  const d=z*ct+y*st,p=74/(74-d),h=(z*st-y*ct)*p
  bottom=max(bottom,h);top=min(top,h)
  return [x*p*1.17,h,d,s,v,light,spec]
 }
 const petals=[]
 // Each petal has an articulated arch, rolled edges and a moving reflection.
 // Indices affect only the initial angle, so every ring closes after k teeth.
 function ring(layer,n,k,length,maxWidth,base,rest,full){
  const direction=k<0?-1:1
  for(let i=0;i<n;i++){
   const angle=TAU*(i+k*phase)/n+.17*layer
   const deployment=bloom(layer,.016*sin(2*angle-a))
   const rise=rest+(full-rest)*deployment+.057*sin(angle+a)
   const bend=.95-.29*deployment
   const points=[]
   let r=base,h=.36*layer
   for(let j=0;j<=12;j++){
    const s=j/12,inc=rise+bend*(s-.46)
    if(j){
     r+=cos(inc-bend/24)*length/12
     h+=sin(inc-bend/24)*length/12
    }
    const leaf=pow(max(0,sin(PI*s)),.67)*(.68+.65*s)
    const w=.06+maxWidth*leaf,th=angle+direction*.198*s*s
    const C=cos(th),S=sin(th),ci=cos(inc),si=sin(inc)
    const row=[]
    for(const v of [-1,-.8,-.52,-.17,0,.28,.66,.86,1]){
     const roll=w*(.24*v*v+direction*.14*v*(s-.3))
     const R=r-si*roll,y=h+ci*roll
     const x=R*C-v*w*S,z=R*S+v*w*C
     const slope=.48*v+direction*.14*(s-.3)
     const nx=-si*C+slope*S,nz=-si*S-slope*C,ny=ci
     const len=sqrt(1+slope*slope)
     const lambert=(nx*(-.59)+ny*.70+nz*.41)/len
     const spec=pow(abs((nx*.74*cos(a-.46)+ny*.672+nz*.74*sin(a-.46))/len),18)
     row.push(vertex(x,y,z,s,v,.29+.69*abs(lambert),spec))
    }
    points.push(row)
   }
   petals.push({layer,points,angle,direction})
  }
 }
 ring(0,8,3,17.4,3.8,1.66,1.24,-.041)
 ring(1,7,-3,12.77,3.03,1.38,1.29,.028)
 ring(2,6,2,8.28,1.97,1.03,1.42,.041)
 const scale=min(1.34,14.46/(bottom-top)),cy=8.02-scale*(top+bottom)/2
 // Dust motes travel on closed paths with a slow fade at the edges.
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const x=(i+.5)/N-axis,y=(j+.5)/N-8,k=(j*W+i)*3
  const glow=exp(-x*x/(75+133*open)-y*y/57)
  surface[k]=4+24*glow
  surface[k+1]=1+3*glow
  surface[k+2]=8+18*glow
 }
 function mote(x,y,r,energy,white){
  const x1=min(W,ceil((x+r)*N)),y1=min(H,ceil((y+r)*N))
  for(let j=max(0,floor((y-r)*N));j<y1;j++)for(let i=max(0,floor((x-r)*N));i<x1;i++){
   const dx=(i+.5)/N-x,dy=(j+.5)/N-y
   const q=energy*max(0,1-(dx*dx+dy*dy)/(r*r)),k=(j*W+i)*3
   surface[k]+=q*467;surface[k+1]+=q*(white?349:172);surface[k+2]+=q*(white?148:32)
  }
 }
 for(let i=0;i<28;i++){
  const life=frac(hash(i*7)+u),bright=sin(PI*life)**2
  const x=32+(i%2?1:-1)*(6+24*hash(i+1)+2.4*sin(a+i))
  mote(x,17-19*life,.4+.53*hash(i+31),bright*(.59+.22*cos(2*a+i)),i%4===0)
 }
 // Twin brass escapements beneath the folding blades.
 for(const side of [-1,1]){
  const X=axis+side*(14.7-2.85*open),Y=10.4-2.45*open
  const size=4.46-.71*open,theta=side*a
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const dx=(i+.5)/N-X,dy=(j+.5)/N-Y
   const radius=sqrt(dx*dx+dy*dy)/size
   const angle=Math.atan2(dy,dx)
   const arc=angle-theta
   const tooth=cos(9*arc)>.07
   const inside=radius<(tooth?1.14:.89)&&radius>.716
   const spoke=abs(sin(2*arc))<.24&&radius<.81
   const pivot=radius<.245
   const rod=side*dx<0&&side*dx>-14&&abs(dy+dx*side*.26)<.34
   if(!inside&&!spoke&&!pivot&&!rod)continue
   const k=(j*W+i)*3
   const shine=.5+.4*cos(angle+2.35)+.16*cos(arc*9)
   const value=(pivot?1.19:inside?.49+.37*shine:rod?.58:.58)*(1-.64*open)
   surface[k]=186*value;surface[k+1]=108*value;surface[k+2]=36*value
  }
 }
 // Perspective depth makes the lower whorl disappear behind the nearer one.
 function triangle(A,B,C,petal){
  const x0=A[0],y0=A[1],x1=B[0]-x0,y1=B[1]-y0,x2=C[0]-x0,y2=C[1]-y0
  const det=x1*y2-x2*y1
  if(abs(det)<1e-8)return
  const xMin=max(0,ceil(min(x0,B[0],C[0])-.5)),xMax=min(W-1,floor(max(x0,B[0],C[0])-.5))
  const yMin=max(0,ceil(min(y0,B[1],C[1])-.5)),yMax=min(H-1,floor(max(y0,B[1],C[1])-.5))
  const {layer,angle,direction}=petal
  for(let j=yMin;j<=yMax;j++)for(let i=xMin;i<=xMax;i++){
   const dx=i+.5-x0,dy=j+.5-y0
   const b=(dx*y2-dy*x2)/det,c=(dy*x1-dx*y1)/det,g=1-b-c
   if(b<0||c<0||g<0)continue
   const p=j*W+i,z=g*A[2]+b*B[2]+c*C[2]
   if(z<=depth[p])continue
   depth[p]=z
   const s=g*A[3]+b*B[3]+c*C[3],v=g*A[4]+b*B[4]+c*C[4]
   const light=g*A[5]+b*B[5]+c*C[5],spec=g*A[6]+b*B[6]+c*C[6]
   const edge=abs(v),crest=direction*v
   const ribbon=.5+.5*cos(angle+TAU*(s-.07*v)-a*2)
   const glint=ribbon**9
   const base=(.56+.60*light)*(.41+.65*s)*(.72+.28*(1-edge))*(crest<0?.45:1)
   let r=(244+layer*23)*base,gold=(3+layer*5)*base,blue=(28-4*layer)*base
   const shine=glint*.39+spec*.56
   r+=149*shine;gold+=59*shine;blue+=32*shine
   if(edge>.943||s<.106){r=26;gold=5;blue=7}
   else if(crest>.767||s>.942||edge<.029&&s>.25&&s<.87){
    const l=(.36+.55*light+.70*ribbon+.66*spec)*(.62+.52*s)
    r=313*l;gold=203*l;blue=76*l+130*spec
   }else if(crest<-.74){r*=.23;gold*=.17;blue*=.22}
   surface[3*p]=r;surface[3*p+1]=gold;surface[3*p+2]=blue
  }
 }
 for(const petal of petals){
  const rows=petal.points
  for(const row of rows)for(const p of row){
   p[0]=(axis+p[0]*scale)*N;p[1]=(cy+p[1]*scale)*N
  }
  for(let j=0;j<rows.length-1;j++){
   const p=rows[j],q=rows[j+1]
   for(let i=0;i<p.length-1;i++){
    triangle(p[i],q[i],p[i+1],petal)
    triangle(q[i],q[i+1],p[i+1],petal)
   }
  }
 }
 // Burnished spheres use the same depth buffer as the petals.
 function pearl(X,Y,Z,r,pin=false){
  const [x,y,z]=vertex(X,Y,Z)
  const center=(axis+x*scale)*N,line=(cy+y*scale)*N,R=scale*N*r*74/(74-z)
  for(let j=max(0,floor(line-R));j<min(H,ceil(line+R));j++)for(let i=max(0,floor(center-R));i<min(W,ceil(center+R));i++){
   const dx=(i+.5-center)/R,dy=(j+.5-line)/R,q=1-dx*dx-dy*dy
   if(q<0)continue
   const dz=sqrt(q),p=j*W+i,d=z+r*dz
   if(d<depth[p])continue
   depth[p]=d
   const spec=max(0,-dx*.48-dy*.61+dz*.63)**9
   const gold=.51+.52*dz-.30*dy+.47*spec+.25*sin(8*dy+1.5*sin(a))
   surface[p*3]=(pin?245:322)*gold
   surface[p*3+1]=(pin?115:231)*gold+115*spec
   surface[p*3+2]=(pin?33:101)*gold+196*spec
  }
 }
 const rise=bloom(2)
 pearl(0,1.06+rise*.19,0,1.41+.55*rise)
 for(let i=0;i<10;i++){
  const angle=(i-2*phase)*TAU/10
  const rad=2.1+.71*rise
  pearl(rad*cos(angle),1.13+.14*rise,rad*sin(angle),.47,true)
 }
 // Fine specks in front of the escapement catch the rotating key light.
 for(let i=0;i<9;i++){
  const t=frac(u+hash(140+i))
  const x=32+(i%2?1:-1)*(13+15*hash(i+23)+2.4*sin(2*PI*t+5*i))
  mote(x,17-19*t,.58+.23*hash(i*.47),sin(PI*t)**2*.81,true)
 }
 const image=new Uint8ClampedArray(3072)
 for(let p=0;p<1024;p++)for(let c=0;c<3;c++){
  const o=(floor(p/64)*N*W+(p%64)*N)*3+c
  let sum=0
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)sum+=min(340,surface[o+(j*W+i)*3])**2
  image[3*p+c]=max(0,sqrt(sum)/N-5)*1.24
 }
 return image
}
