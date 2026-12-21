// Port nacelle to star drive. The mechanical iris and the M gate share
// their clocks with the rest of the original piece.
function flug44(b){
 const {PI,sin,cos,sqrt,floor,round,min,max,exp,abs}=Math
 const tau=PI*2,sat=v=>max(0,min(1,v)),mix=(a,b,t)=>a+(b-a)*t
 const ease=(a,z)=>{let v=sat((b-a)/(z-a));return v*v*(3-2*v)}
 const bell=u=>exp(-u*u)
 const salt=i=>{const v=sin(i*137.423+34)*8415.5;return v-floor(v)}
 if(b<14||b>=26.55)return premiere29.motif.draw((b-8)/36)
 const frame=new Uint8ClampedArray(3072)
 const alphabet={N:[17,25,25,21,19,19,17],C:[15,16,16,16,16,16,15],'-':[0,0,0,31,0,0,0],
  1:[4,12,4,4,4,4,14],7:[31,1,2,4,8,8,8],0:[14,17,19,21,25,17,14]}
 const code=Array.from('NCC-1701',c=>alphabet[c])
 const metal=[0x101725,0x213460,0x496081,0x80a1b1,0xc8d7ba,0xfff0b5]
 const hot=[0xdb1c0c,0xff570c,0xffa41b,0xffed58],ice=[0x0b3188,0x109ca6,0x50cfc6,0xd4ffec]
 const S=4,W=64*S,H=16*S
 const ring=Array.from({length:24},(_,i)=>[cos(i*tau/24),sin(i*tau/24)])
 const pull=ease(16.66,18.94),arc=ease(18.45,22.94),turn=ease(19.45,23.01)
 const charge=ease(22.6,23.97),jump=ease(23.95,24.79)
 const yaw=(.13*arc+.87*turn)*PI*.5,pitch=.225*pull-.185*arc-.15*sin(PI*arc)
 const roll=.054*pull-.04*arc+.022*sin(PI*arc)
 const [cy,sy,cp,sp,cr,sr]=[cos(yaw),sin(yaw),cos(pitch),sin(pitch),cos(roll),sin(roll)]
 // Smooth orbital dolly. Match the sign exactly to the pixel pitch in
 // the close-up, then increase perspective as the camera moves aft.
 const scale=(5.65*Math.pow(1.075/5.65,pull)+.134*arc+.098*charge)*(1-.995*jump)
 const focusX=-13.0365*(1-pull)
 const ox=31.5-focusX*scale+pull*(3.25*sin((b-18.96)*2.1)-1)*(1-turn)+2.95*bell((b-21)/.62)
 const oy=7.5+3.4*(1-pull)*scale+.72*pull-.08*arc-.36*charge
 function project(x,y,z){
  const u=y*cr-z*sr,v=z*cr+y*sr,h=x*sy+u*cy,d=v*sp-h*cp
  const p=scale/(1-d*(pull*.002+arc*.0054))
  return [(ox+p*(x*cy-u*sy)+.5)*S,(oy-p*(v*cp+h*sp)+.5)*S,d]
 }
 const pixels=new Uint32Array(W*H),depth=new Float32Array(W*H).fill(-1000)
 function tri(a,b,c,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],k=dx*ey-dy*ex
  if(abs(k)<.00001)return
  const x0=max(0,floor(min(a[0],b[0],c[0]))),x1=min(W-1,floor(max(a[0],b[0],c[0])))
  const y0=max(0,floor(min(a[1],b[1],c[1]))),y1=min(H-1,floor(max(a[1],b[1],c[1])))
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=((x+.5-a[0])*ey-(y+.5-a[1])*ex)/k,v=((y+.5-a[1])*dx-(x+.5-a[0])*dy)/k
   if(u<-.00001||v<-.00001||u+v>1.00001)continue
   const z=a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v,i=x+y*W
   if(z>depth[i]){pixels[i]=color;depth[i]=z}
  }
 }
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 function lathe(profile,point){
  let prev
  for(const [x,r,col] of profile){
   const row=ring.map(([a,b])=>point(x,r*a,r*b))
   if(prev)for(let i=0;i<row.length;i++){
    const j=(i+1)%row.length
    quad(prev[i],prev[j],row[j],row[i],typeof col==='number'?col:col(i))
   }
   prev=row
  }
 }
 const silver=i=>metal[round(2.4+2.35*sin((i+.5)*tau/24+.11))]
 const glows=[],jets=[]
 function glow(pos,rgb,gain,size,flare=0){
  const [x,y,z]=pos
  if(x<0||x>=W||y<0||y>=H||depth[floor(x)+floor(y)*W]>z+2.1)return
  glows.push([x/S-.5,y/S-.5,rgb,gain,size,flare])
 }
 if(jump<1){
  // The lens-shaped primary hull has a two-storey bridge, a sunlit
  // leading edge and ochre-lit windows alternating with dark banks.
  const saucer=(z,x,y)=>project(12.45+x,y,z+1.02)
  lathe([[-2.08,0],[-1.43,3.8,metal[3]],[-.8,6.1,metal[1]],[-.61,10.06,metal[2]],
   [-.39,10.56,metal[3]],[.16,10.84,i=>i%2?0x261726:0xff9b1c],[.69,10.60,metal[5]],
   [1.01,8.35,metal[4]],[1.44,5.67,metal[3]],[1.68,4.52,metal[2]],[1.78,2.95,metal[5]],
   [2.41,2.18,metal[4]],[2.66,1.32,metal[2]],[2.99,0,metal[5]]],saucer)
  quad(project(-.1,0,-3.6),project(4.6,0,-4),project(13,0,.62),project(7.2,0,1.3),metal[3])
  quad(project(4,0,-4),project(5,0,-4),project(13,0,.62),project(12,0,.8),metal[5])
  lathe([[-13.7,0],[-13.49,1,hot[1]],[-12.6,1.17,metal[2]],[-10.8,1.12,metal[4]],
   [-10,1.13,metal[1]],[-4,1.51,silver],[2,2,silver],[5,1.9,silver],[6,1.73,metal[2]],
   [6.41,1.46,hot[1]],[6.88,1.22,hot[2]],[6.98,0,hot[3]]],(x,y,z)=>project(x,y,-3.39+z))
  for(let i=0;i<20;i++){
   const a=tau*(i+.33)/20
   glow(saucer(-.18,10.92*cos(a),10.92*sin(a)),[250,111,12],.74*pull,.31)
  }
  glow(project(6.7,0,-3.4),[241,105,19],.62,.92)
  glow(project(12,0,4),[253,203,67],.55,.61)
  for(const side of [-1,1]){
   // Expose a real aft face on each pylon. Flat strips turn edge-on
   // just when the nacelles should be visibly attached to the hull.
   const wing=(x,k,z)=>project(x,k*side,z)
   quad(wing(-5,.4,-3.2),wing(-1.5,.4,-3.2),wing(-6.3,9.79,3.37),wing(-8.8,9.79,3.37),metal[2])
   quad(wing(-5,.4,-3.2),wing(-5,.4,-2.03),wing(-8.8,9.79,4.5),wing(-8.8,9.79,3.37),metal[4])
   quad(wing(-5,.4,-2.03),wing(-1.5,.4,-2.03),wing(-6.3,9.79,4.5),wing(-8.8,9.79,4.5),metal[3])
   const engine=(x,y,z)=>project(x,side*10+y,3.4+z)
   const girth=1+.22*turn
   lathe([[-24.39,0],[-24.34,1,ice[3]],[-24.25,1.39,ice[1]],[-24.11,1.68,ice[0]],
    [-23.84,1.79,metal[5]],[-23.23,1.79,metal[2]],[-23.03,1.68,ice[2]],[-22,1.53,metal[1]],
    [-21.61,1.56,metal[4]],[-20.74,1.57,ice[0]],[-20.47,1.57,ice[2]],
    [-18.65,1.54,silver],[-18.28,1.55,metal[1]],[-17.85,1.55,0xd93612],[-8.35,1.55,silver],
    [-7.93,1.55,0xec3815],[-3.72,1.6,silver],[-3.22,1.72,metal[1]],[-2.82,1.74,metal[5]],
    [-2.27,1.8,hot[0]],[-1.48,1.65,hot[1]],[-.87,1.27,hot[2]],[-.53,.61,hot[3]],[-.46,0,hot[2]]],
    (x,y,z)=>engine(x,y*girth,z*girth))
   if(side===-1&&turn<.9){
    // Positive stencil at exactly one LED per glyph pixel. It stays
    // bolted to the port cylinder during the whole camera move.
    const shell=(u,h,r)=>engine(u,-sqrt(r*r-h*h),h)
    const mask=(a,z)=>mix(a,z,ease(17.88,18.55))|0
    const panel=(mask(9,43)<<16)+(mask(20,123)<<8)+mask(38,152)
    const plate=(x,z,w,h,col,r)=>{
     const p=(u,v)=>shell(-13.0365+(u-24)/5.65,(4-v)/5.65,r)
     quad(p(x,z),p(x+w,z),p(x+w,z+h),p(x,z+h),col)
    }
    for(let j=-1;j<9;j++)plate(-3,j,53,1,panel,1.59)
    for(let j=0;j<7;j++)for(let d=0;d<8;d++)for(let i=0;i<5;i++)if(code[d][j]&(16>>i))
     plate(6*d+i,j,1,1,d===3?0xff7c13:0xffedb5,1.625)
    for(let i=0;i<3;i++)plate(43+i*2,8,1,1,0xff571a,1.625)
   }
   const nozzle=engine(-24.4,0,0)
   glow(nozzle,[43,126,180],.29+charge*1.28,.6+charge*1.67,.31*charge)
   if(charge)jets.push([nozzle[0]/S-.5,nozzle[1]/S-.5,side])
   glow(engine(-1.12,0,0),[229,60,6],1.22,2.1)
   glow(project(12,side*10.8,1.3),side===1?[255,27,6]:[14,255,41],1.5,.7)
  }
 }
 // Distant white and amber stars drift past the rotating camera. Their
 // streaks, and both blue ion jets, accelerate into the shared warp.
 const sky=new Float32Array(3072)
 for(let i=1;i<=62;i++){
  const layer=.19+salt(i+217)*.81
  const x=(salt(i)*74+148-(b-14)*(2.2+5.9*layer)-turn*17*layer)%74-5
  const y=salt(i+78)*16-.5-2.8*sin(PI*turn)*layer
  const hot=i%5===0,gain=(i%8===0?225:163)*(.61+layer*.39)
  const width=.64+layer*charge*1.05
  for(let u=max(0,floor(x-width*1.6));u<=min(63,x+width*1.6);u++){
   for(let v=max(0,floor(y-1));v<=min(15,y+1);v++){
    const s=gain*bell((x-u)/width)*bell((y-v)/.65),j=(u+64*v)*3
    sky[j]+=s*(hot?1:.61);sky[j+1]+=s*.78;sky[j+2]+=s*(hot ? .27 : .88)
   }
  }
 }
 const warp=ease(24.07,24.94)
 const entry=(.803-.724)*.89/.276
 const rush=warp?warp26(entry+(b-25)*(.9-entry)/5.2):null
 const spark=bell((b-24.65)/.24),resolve=ease(25.58,26.55)
 const aperture=1-ease(14,15.36),iris=bell((b-14)/.36),cool=ease(13.63,14.37)
 const beamX=31.5+32*sin((b-14)*1.53),sheen=ease(18.5,19)*(1-ease(21.3,22))*.51
 const ship=1-ease(24.49,24.78)
 for(let i=0;i<1024;i++){
  const x=i&63,y=i>>6,k=3*i
  let r=0,g=0,blue=0
  for(let v=0;v<S;v++)for(let u=0;u<S;u++){
   const c=pixels[(y*S+v)*W+x*S+u]
   if(c){r+=c>>16;g+=(c>>8)&255;blue+=c&255}
   else{r+=sky[k];g+=sky[k+1];blue+=sky[k+2]}
  }
  r/=S*S;g/=S*S;blue/=S*S
  for(const [cx,cy,rgb,gain,w,flare] of glows){
   const d=(cx-x)**2+(cy-y)**2
   const h=ship*gain*(exp(-d/w)+flare*exp(-abs(cx-x)*.12-1.6*(cy-y)**2))
   r+=rgb[0]*h;g+=rgb[1]*h;blue+=rgb[2]*h
  }
  // Project a pair of cyan ribbons into the wake, with energy
  // gathering at the exhausts before the ship contracts to a point.
  for(const [cx,cy,side] of jets){
   const u=side*(x-cx)
   if(u<0)continue
   const v=y-cy+u*(.02+.18*jump),length=2+7*charge+15*jump
   const l=charge*charge*bell(u/length)*(1-jump*.55)
   const jet=l*(.75*bell(v/.65)+.39*bell(v/1.26))
   r+=25*jet;g+=137*jet;blue+=193*jet
  }
  const shine=.62*bell((x+1.3*y-101+35*(b-14))/6.45)*(1-pull)
  const gap=(1-aperture)*(8.3+2*abs(x-31.5)/32)
  const slit=sat(gap+.42-abs(y-7.5))
  const halo=(bell((abs(y-7.5)-gap)/.86)*aperture
     +iris*bell((y-7.5)/1.22))*(.56+.68*bell((x-beamX)/9))
  const white=halo*(255-154*cool)
  const flash=spark*(exp(-abs(x-31.5)*.064-.82*(y-7.5)**2)+exp(-((x-31.5)**2+(y-7.5)**2)/14))
  const skim=sheen*bell((x+.73*y-28*(b-18.2))/4.3)
  const gate=slit*(1+shine+skim)*(1-warp)
  const rail=bell((y-13)/.68)*bell((x-55*(b-15.73))/4.3)*(1-pull)*slit
  frame[k]=r*gate+white+flash*141+(rush?rush[k]*warp:0)
  frame[k+1]=g*gate+rail*116+halo*227+flash*230+(rush?rush[k+1]*warp:0)
  frame[k+2]=blue*gate+rail*127+halo*(93+162*cool)+flash*193+(rush?rush[k+2]*warp*(.72+.28*resolve):0)
 }
 return frame
}
