'use strict'
// One two-sided ribbon. The longitudinal coordinate s is material space.
// Rays from two long strip lights follow its changing surface normals.
const silk30=(()=>{
 const {abs,sin,cos,min,max,sqrt,floor,ceil,exp,PI}=Math
 const tau=2*PI,gauss=x=>exp(-x*x)
 const U=104,V=12,S=3,W=64*S,H=16*S
 const stride=V+1,n=(U+1)*stride
 const palette=[[17,48,248],[7,154,255],[6,255,217],[92,223,255],[95,45,255],
  [186,49,255],[252,106,210],[255,180,79],[255,234,180],[97,94,255]]
 function draw(t){
  const p=tau*(t-floor(t))
  const turn=4*p+.56*sin(3*p)+.34*sin(5*p)
  const wind=3*p+.7*sin(2*p-.3)
  const sweep=5*p+.8*sin(3*p)
  const twist=3.7+1.85*cos(2*p-.1)+.46*sin(3*p)
  const flex=.5+.5*cos(p+.4)
  const X=new Float32Array(n),Y=new Float32Array(n),Z=new Float32Array(n)
  const R=new Float32Array(n),G=new Float32Array(n),B=new Float32Array(n)
  // Rotate each cross-section around a moving spine. A curled selvage
  // catches light on both sides. Positive depth faces the viewer.
  let lo=0,hi=0
  for(let i=0;i<=U;i++){
   const s=2*i/U-1,tip=1-s*s
   const wave=3.26*s-wind+.43*cos(4.3*s-3*p)
   const theta=turn+s*twist+.63*sin(wave*1.6+.8*p)+.51*sin(5*s+p)
   const width=(4.5+.96*cos(5.5*s+2*p)+.68*sin(3*s-wind))*(.2+.8*sqrt(tip))
   const cx=28.1*s+tip*3.4*sin(3.2*s-p)
   const cy=(2+1.32*flex)*sin(wave)+1.4*s*cos(2*p)+.71*sin(5*s+4*p)
   const cz=4.5*cos(wave)+2.35*sin(2*s+2*p)
   const a=cos(theta),b=sin(theta),lean=.52*cos(wave)+.31*cos(3*s+p)
   for(let j=0;j<=V;j++){
    const k=i*stride+j,v=j*2/V-1
    const belly=width*(v*v*(.32+.24*sin(4*s+3*p))+.085*sin(v*5+4*s-2*p))
    const y=v*width*a-belly*b,z=v*width*b+belly*a
    const depth=cz+z,scale=96/(96-depth)
    X[k]=(cx-lean*y+.21*z)*scale
    Y[k]=(cy+y)*scale
    Z[k]=depth
    lo=min(lo,Y[k]);hi=max(hi,Y[k])
   }
  }
  // Fit the projection to the strip without clipping the upper folds.
  const scaleY=min(1.34,14.7/(hi-lo)),centre=(hi+lo)/2
  for(let k=0;k<n;k++){
   X[k]=S*(32+X[k])
   Y[k]=S*(8+(Y[k]-centre)*scaleY)
   Z[k]*=S
  }
  const lamp=.18*sin(2*p),hue=5.1-3.1*cos(p)+1.23*sin(2*p)
  for(let i=0;i<=U;i++){
   const s=2*i/U-1,spot=gauss((s-1.1*sin(sweep))/.21)
   for(let j=0;j<=V;j++){
    const k=i*stride+j,v=2*j/V-1
    const l=i?k-stride:k,r=i<U?k+stride:k,u=j?k-1:k,d=j<V?k+1:k
    const ax=X[r]-X[l],ay=Y[r]-Y[l],az=Z[r]-Z[l]
    const bx=X[d]-X[u],by=Y[d]-Y[u],bz=Z[d]-Z[u]
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx
    const inv=1/sqrt(x*x+y*y+z*z+1e-8)
    const rx=2*x*z*inv*inv,ry=2*y*z*inv*inv,front=abs(z)*inv
    const key=gauss((ry+.36*rx-lamp-.42)/.26)
    const silk=gauss((ry-.52*rx+.54)/.38)
    const line=gauss((ry+.36*rx-lamp-.42)/.095)
    const rim=gauss((abs(v)-1)/.13)
    const thread=gauss((v-.62*sin(4*s+3*p))/.18)
    const light=(.19+.51*silk+.56*key+.39*spot+.14*front+.44*rim+.17*thread)
    const shine=28*key+169*line+rim*(96+72*spot)+57*silk*spot+79*thread*spot
    const h=hue+s*1.93+1.18*rx+.57*ry+.45*v+.35*sin(s*4+p)+10
    const idx=floor(h),blend=h-idx,a=palette[idx%10],b=palette[(idx+1)%10]
    R[k]=(a[0]+(b[0]-a[0])*blend)*light+shine
    G[k]=(a[1]+(b[1]-a[1])*blend)*light+shine
    B[k]=(a[2]+(b[2]-a[2])*blend)*light+shine
   }
  }
  const depth=new Float32Array(W*H).fill(-100)
  const red=new Float32Array(W*H),green=new Float32Array(W*H),blue=new Float32Array(W*H)
  function triangle(a,b,c){
   const x0=X[a],y0=Y[a],ux=X[b]-x0,uy=Y[b]-y0,vx=X[c]-x0,vy=Y[c]-y0
   const det=ux*vy-uy*vx
   if(abs(det)<1e-6)return
   const xmin=max(0,ceil(min(x0,X[b],X[c])-.5)),xmax=min(W-1,max(x0,X[b],X[c])-.5)
   const ymin=max(0,ceil(min(y0,Y[b],Y[c])-.5)),ymax=min(H-1,max(y0,Y[b],Y[c])-.5)
   for(let j=ymin;j<=ymax;j++)for(let i=xmin;i<=xmax;i++){
    const x=i+.5-x0,y=j+.5-y0
    const u=(x*vy-y*vx)/det,v=(y*ux-x*uy)/det,w=1-u-v
    if(u<0||v<0||w<0)continue
    const k=j*W+i,z=w*Z[a]+u*Z[b]+v*Z[c]
    if(z<depth[k])continue
    depth[k]=z
    red[k]=w*R[a]+u*R[b]+v*R[c]
    green[k]=w*G[a]+u*G[b]+v*G[c]
    blue[k]=w*B[a]+u*B[b]+v*B[c]
   }
  }
  for(let i=0;i<U;i++)for(let j=0;j<V;j++){
   const a=i*stride+j,b=a+stride
   triangle(a,b,b+1);triangle(a,b+1,a+1)
  }
  const f=new Uint8ClampedArray(3072)
  for(let y=0;y<16;y++)for(let x=0;x<64;x++){
   let r=0,g=0,b=0
   for(let i=0;i<S;i++)for(let j=0;j<S;j++){
    const k=(y*S+i)*W+x*S+j
    r+=red[k];g+=green[k];b+=blue[k]
   }
   const k=3*(y*64+x)
   f[k]=r/8;f[k+1]=g/8;f[k+2]=b/8
  }
  return f
 }
 return {name:'Seidenlicht',poster:.3,beats:64,source:'silk30',
  detail:'Ein schwebendes Band dreht sich im Licht. Auf den Falten wandern Reflexe von Aquamarin über Violett bis Champagner.',draw}
})()
