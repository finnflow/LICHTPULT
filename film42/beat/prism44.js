// A rotating, five-sided crystal. The moving pulse reaches the
// central facet on every quarter note. Dispersion opens over four bars.
function prism44(t){
 const {PI,sin,cos,sqrt,exp,abs,max,min,floor,ceil,hypot}=Math
 const tau=2*PI,sq=x=>x*x,g=x=>exp(-x*x),unit=x=>max(0,min(1,x))
 const smooth=x=>{x=unit(x);return x*x*(3-2*x)}
 const S=3,W=64*S,H=16*S
 const out=new Uint8ClampedArray(3072)
 const u=t-floor(t),a=t*tau/16
 const punch=g(u/.18)+g((u-1)/.057)
 const build=smooth(t/13.8)*smooth((16-t)/.93)
 const cx=29.2+1.23*sin(a),cy=8
 const yaw=2*a+.13*sin(tau*u)+.25
 const tilt=.17*sin(2*a+.61),bank=.22*cos(a-.77)
 const ct=cos(tilt),st=sin(tilt),cb=cos(bank),sb=sin(bank)
 const base=1+.049*punch
 // Rotate and perspective project. Preserve the depth for facet normals.
 function project(r,h,j){
  const theta=yaw+j*tau/5
  const x=r*sin(theta),z=r*cos(theta)
  const y=ct*h-st*z,Z=ct*z+st*h
  const k=base*34/(34-Z)
  return [cx+(x*cb-y*sb)*k,cy+(x*sb+y*cb)*k,Z]
 }
 const pole=project(0,-7.42,0),tip=project(0,7.36,0)
 const top=[],bottom=[]
 for(let j=0;j<=5;j++){
  top.push(project(8.39,-1.28,j))
  bottom.push(project(7.65,1.24,j+.1))
 }
 const facets=[],front=new Uint8Array(W*H),back=new Uint8Array(W*H)
 const seams=new Float32Array(W*H),reflections=new Float32Array(W*H)
 function facet(A,B,C,kind){
  const [x,y,z]=A,dx=B[0]-x,dy=B[1]-y,dz=B[2]-z,ex=C[0]-x,ey=C[1]-y,ez=C[2]-z
  const area=dx*ey-dy*ex
  if(abs(area)<.001)return
  const l0=abs(area)/hypot(dx-ex,dy-ey),l1=abs(area)/hypot(ex,ey),l2=abs(area)/hypot(dx,dy)
  const nx=dz*ey-dy*ez,ny=dx*ez-dz*ex,nz=-area,L=hypot(nx,ny,nz)
  const spec=unit((-.44*nx-.7*ny+.54*nz)/L)
  const face=unit(nz/L)
  const light=kind===0 ? .14+.82*spec : kind===3 ? .09+.41*spec+.21*(1-face) : .18+.48*face
  const warm=unit((nx*.84+ny*.32+nz*.31)/L)**4
  const id=facets.push({light,warm,face,kind})
  const left=max(0,floor(min(x,B[0],C[0])*S)),right=min(W,ceil(max(x,B[0],C[0])*S))
  const first=max(0,floor(min(y,B[1],C[1])*S)),last=min(H,ceil(max(y,B[1],C[1])*S))
  for(let j=first;j<last;j++)for(let i=left;i<right;i++){
   const px=(i+.5)/S-x,py=(j+.5)/S-y
   const p=(px*ey-py*ex)/area,q=(dx*py-dy*px)/area,r=1-p-q
   if(min(p,q,r)<-1e-8)continue
   const ix=j*W+i
   const edge=min(r*l0,p*l1,q*l2)
   if(area<0){
    front[ix]=id;seams[ix]=g(edge/.33)
   }else{
    back[ix]=id;reflections[ix]=g(edge/.27)
   }
  }
 }
 for(let j=0;j<5;j++){
  facet(pole,top[j],top[j+1],0)
  facet(top[j],bottom[j],bottom[j+1],1)
  facet(top[j],bottom[j+1],top[j+1],2)
  facet(bottom[j],tip,bottom[j+1],3)
 }
 const spectrum=[[255,40,28],[255,163,13],[27,238,140],[10,161,255],[142,66,253]]
 const sourceY=1.98*sin(2*a+.57),spread=1.48+5.33*build+.37*punch
 for(let j=0;j<16;j++)for(let i=0;i<64;i++){
  let R=0,G=0,B=0
  for(let v=0;v<S;v++)for(let q=0;q<S;q++){
   const xx=i*S+q,yy=j*S+v,idx=yy*W+xx
   const x=(xx+.5)/S,y=(yy+.5)/S-cy,d=x-cx
   const phase=u-d/65,wave=g((phase-Math.round(phase))/.089)
   let r=0,h=0,b=0
   if(front[idx]){
    const f=facets[front[idx]-1],far=facets[back[idx]-1]
    const light=f.light
    const tint=.06*(far?.light||0)+.09*reflections[idx]
    const mirror=g((d+.65*y-6*sin(3*a+.4))/.96)*(.28+.68*f.face)
    const glint=seams[idx]*(.55+.35*light+.28*mirror)
    const fire=f.warm*(1.02+.56*punch)
    const glow=g(d/3.5)*g(y/3.4)*punch
    const inner=g((y+.18*d*cos(3*a))/.42)*(.51+.84*wave)
    const white=glint+.48*mirror+.85*inner+.33*glow
    r=12*light+282*fire+161*white+163*glow
    h=135*light+85*tint+99*fire+201*white+64*glow
    b=241*light+163*tint+194*white+54*glow
   }else if(d<0){
    // Narrow collimator rings hang in the dark ahead of the crystal.
    const p=y+sourceY*d/cx
    const edge=unit((x+.4)*.68)
    const laser=(g(p/.61)*(.94+.79*wave)+g(p/1.53)*(.16+.27*wave))*edge
    r=laser*283;h=laser*206;b=laser*115
    for(let n=0;n<3;n++){
     const centre=3.6+n*6.3,rad=6.9-1.42*n
     const ring=hypot((x-centre)/1.52,p/rad)
     const level=(.41+.24*n/3+.71*wave)*g((ring-1)/.29)*unit((abs(p)-1)*.84)
     r+=24*level;h+=176*level;b+=269*level
    }
   }else{
    const pos=unit((d-3.85)/(64-cx-3.85))
    const width=spread*pos
    const centre=.69*sin(2*a)*pos*(1-build)
    const gain=(.91+.64*wave)*(.38+.81*unit(width*.8))
    for(let n=0;n<5;n++){
     const dy=y-centre-(n-2)*.5*width
     const value=g(dy/.58)+.14*g(dy/1.12)
     const s=value*gain
     r+=s*spectrum[n][0];h+=s*spectrum[n][1];b+=s*spectrum[n][2]
    }
   }
   R+=r;G+=h;B+=b
  }
  const k=(j*64+i)*3
  out[k]=R/(S*S);out[k+1]=G/(S*S);out[k+2]=B/(S*S)
 }
 return out
}
