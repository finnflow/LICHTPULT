// A brushed metal cube over a dark, reflective stage. Pixel centres are
// camera rays. Only the faces visible from the pinhole can intercept them.
function chrom42(u){
 const {abs,sin,cos,exp,min,max,floor,ceil,PI}=Math
 const a=2*PI*(u-floor(u)),S=4,W=64*S,H=16*S
 const sat=t=>min(1,max(0,t)),g=t=>exp(-t*t)
 const mix=(l,r,t)=>l+(r-l)*t
 const rgb=(r,v,b)=>(min(255,r+.5)<<16)|(min(255,v+.5)<<8)|min(255,b+.5)
 const buf=new Uint32Array(W*H),img=new Uint8ClampedArray(3072)
 const yaw=.71+2*a-.048*sin(16*a)+.065*sin(4*a)
 const tilt=.41+.125*sin(2*a+.38),bank=.18*sin(3*a+.26)+.092*sin(a-.8)
 const c=cos(yaw),s=sin(yaw),ct=cos(tilt),st=sin(tilt),cr=cos(bank),sr=sin(bank)
 const axis=[[c,0,-s],[0,1,0],[s,0,c]].map(([x,y,z])=>{
  const yy=ct*y+st*z
  return [x*cr-yy*sr,x*sr+yy*cr,ct*z-st*y]
 })
 const D=8.9
 const X=1.98*sin(a),Y=-.047*cos(8*a)+.06*sin(2*a)
 let ymin=0,ymax=0
 for(const sign of [-1,1])for(const side of [-1,1])for(const up of [-1,1]){
  const y=Y+sign*axis[0][1]+side*axis[1][1]+up*axis[2][1]
  const z=sign*axis[0][2]+side*axis[1][2]+up*axis[2][2]
  ymin=min(ymin,y/(D-z));ymax=max(ymax,y/(D-z))
 }
 const F=min(34.15+1.4*sin(2*a)+.6*cos(16*a),11.73/(ymax-ymin))
 const cx=32+F*X/D,cy=6.25-.5*F*(ymin+ymax)
 const beat=.5+.5*cos(16*a)
 // Two continuous light guides on the walls converge on the cube.
 for(let j=0;j<H;j++){
  const y=(j+.5)/S
  for(let i=0;i<W;i++){
   const x=(i+.5)/S,d=abs(x-32),dx=x-cx,side=x<32?-1:1
   const glow=g(dx/10)*g((y-6.1)/5)
   const floorLight=g((y-11.93)/.52)*(.4+.6*g(dx/14))
   const sweep=(.5+.5*cos(.32*d+4*a+.38*side))**5
   const wing=sat((d-6)/17),level=10.14-.013*d*d*.53
   const rail=g((y-level)/.49)*(.42+.74*sweep)*wing
   const flare=g((y-level-.3)/1.8)*sweep*wing
   const foot=wing*g((y-10.2-d*d*.003)/.47)*(.3+.45*sweep)
   const line=g((y-12.84-.068*abs(dx))/.32)*g(dx/17)
   const stage=.2*glow+.31*floorLight+.33*line+.56*rail+.16*flare+.35*foot
   const cold=side<0
   buf[j*W+i]=cold?
    rgb(2+27*stage,3+150*stage+8*glow,10+246*stage+21*glow):
    rgb(5+255*stage+10*glow,2+106*stage,10+23*stage+14*glow)
  }
 }
 // Two soft azimuth lights trail across the back wall.
 for(const side of [1,-1]){
  for(let n=92;n>=0;n--){
   const p=2*a+.38-n*.012,d=1-n/93
   const x=32+side*24*cos(p),y=5.56+side*(4.15*sin(p)-1.4*cos(p))
   const radius=.20+.34*d+.43*g(n/5)
   for(let j=max(0,floor((y-2)*S));j<min(H,ceil((y+2)*S));j++){
    for(let i=max(0,floor((x-2)*S));i<min(W,ceil((x+2)*S));i++){
     const r2=((i+.5)/S-x)**2+((j+.5)/S-y)**2
     const b=(.57*d+.43*g(n/9))*exp(-r2/(radius*radius))
     const z=buf[W*j+i]
     buf[W*j+i]=rgb(max(z>>16,(side>0?255:154)*b),max(z>>8&255,(side>0?159:231)*b),max(z&255,(side>0?62:255)*b))
    }
   }
  }
 }
 // Reflect the vertices in a horizontal plane, then compress the mirror
 // vertically. Small ripples split the reflected light on the last rows.
 for(const mirror of [true,false]){
  for(let f=0;f<3;f++)for(const sign of [-1,1]){
   const p=axis[f].map(t=>t*sign),top=f===1
   const h=top?axis[0]:axis[f===0?2:0],v=top?axis[2]:axis[1]
   const [nx,ny,nz]=p
   const eyeX=-X,eyeY=mirror?3.54-Y:-Y
   const dot=dir=>dir[0]*eyeX+dir[1]*eyeY+dir[2]*D
   const dist=dot(p)-1
   if(dist<=0)continue
   const hu=dot(h),hv=dot(v)
   const hue=sat(.5+1.13*nx),rim=.25+.75*beat
   const ideal=.93*sin(3*a+.4)+nx*.9
   const bottom=mirror&&sign===1&&top
   for(let j=mirror?12*S:0;j<(mirror?H:13*S);j++){
    const py=(j+.5)/S,dy=py-12
    const y=mirror?-(12+dy*2.88-cy)/F:(py-cy)/F
    const shift=mirror ? .48*sin(dy*5+4*a)+.16*sin(dy*8-2*a) : 0
    const strength=mirror?(.81-.083*dy)*(.89+.11*sin(7*dy-4*a)):1
    for(let i=max(0,floor((cx-9)*S));i<min(W,ceil((cx+9)*S));i++){
     const px=(i+.5)/S,x=(px-32+shift)/F
     const k=nz-nx*x-ny*y
     if(k<=0)continue
     const t=dist/k
     const U=hu+t*(x*h[0]+y*h[1]-h[2])
     if(abs(U)>1)continue
     const V=hv+t*(x*v[0]+y*v[1]-v[2])
     if(abs(V)>1)continue
     const edge=1-max(abs(U),abs(V))
     const seam=sat((.233-edge)*11)
     const corners=sat(1.7*min(abs(V),abs(U))-.83)
     const light=g((U+.29*V-ideal)/.44)
     const sky=top ? .82+.21*V : .28+.25*sat(.5-.9*V)
     const chrome=.22*g((V+.49+.14*U)/.26)+.13*g((V-.81)/.26)
     const l=(sky+.34*light+chrome)*(1-.27*g((edge-.3)/.1))
     const white=top&&!bottom ? .54 : .04
     const glint=g((px-cx+py*.52-3.1-6*sin(3*a+.75))/1.76)
     const shine=seam*(.45+.32*corners+.43*glint+.13*rim)+.09*light+.13*glint
     const r=l*mix(40,255,hue),b=l*mix(255,24,hue),green=l*mix(184,115,hue)
     const e=255*shine
     buf[j*W+i]=rgb(
      strength*(mix(r,235*l,white)+e*(.79+.21*hue)),
      strength*(mix(green,250*l,white)+e),
      strength*(mix(b,255*l,white)+e*(1-.44*hue))
     )
    }
   }
  }
 }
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
