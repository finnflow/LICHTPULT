'use strict'
// Two 4/4 bars per turn. Attack and release meet at phase zero.
function beats26(n,t){
 const {abs,sin,cos,min,max,hypot,floor,round,exp,PI,sqrt,atan2}=Math
 const sat=x=>min(1,max(0,x)),frac=x=>x-floor(x),bell=x=>exp(-x*x)
 const tau=2*PI,p=tau*frac(t),beat=8*frac(t)
 const pulse=x=>bell(frac(x)/.32)+bell((frac(x)-1)/.115)
 const kick=pulse(beat),back=pulse(beat+.5),turn=pulse(beat*.25)
 const f=new Uint8ClampedArray(3072)
 // Compact gradients keep full frames in the native GIF budget.
 function palette(...stops){
  return Array.from({length:64},(_,i)=>{
   const u=i/63*(stops.length-1),k=min(stops.length-2,floor(u))
   return stops[k].map((v,c)=>round(v+(stops[k+1][c]-v)*(u-k)))
  })
 }
 function put(x,y,ramp,v){f.set(ramp[round(63*sat(v))],(x+y*64)*3)}
 const black=[0,0,0]
 if(n===0){
  // Lichtknoten. A tilted (2,3) torus knot, with depth-tested tube
  // cross-sections and two specular highlights travelling along the path.
  const path=[]
  let left=Infinity,right=-Infinity
  const incline=.38+.2*cos(2*p)
  for(let i=0;i<420;i++){
   const u=tau*i/420,d=2.24+.88*cos(3*u),a=2*u+p+.16*sin(2*p)
   const x=d*cos(a),z=d*sin(a),h=sin(3*u)
   const y=h*cos(incline)+z*.43*sin(incline)
   left=min(left,x);right=max(right,x)
   path.push([x,y,z*cos(incline)-h*sin(incline),u])
  }
  const depth=new Float32Array(4096).fill(-100),shade=new Float32Array(4096),hue=new Float32Array(4096)
  const span=(53+4*kick)/(right-left)
  for(const [x,y,z,u] of path){
   const hx=64+2*span*(x-(left+right)*.5),hy=16+2*y*(4.03+.63*kick+.22*turn)
   const v=.5+.153*z
   const glint=(.5+.5*cos(2*u-4*p))**12,r=1.6+1.17*v+.38*kick+.56*glint
   const hue0=.5+.5*sin(u+p+.58*cos(2*u-3*p))
   for(let j=max(0,floor(hy-r));j<=min(31,hy+r);j++){
    for(let i=max(0,floor(hx-r));i<=min(127,hx+r);i++){
     const a=(i+.5-hx)/r,b=(j+.5-hy)/r,rr=a*a+b*b
     if(rr>1)continue
     const idx=j*128+i,w=sqrt(1-rr),front=z+w*.52
     if(front<depth[idx])continue
     depth[idx]=front
     hue[idx]=hue0
     shade[idx]=(.56+.44*v)*(.18+.64*w-.15*b+.11*kick+.31*glint)
    }
   }
  }
  for(let y=0;y<16;y++)for(let x=0;x<64;x++){
   let l=0,h=0
   for(const k of [0,1,128,129]){
    const i=256*y+2*x+k;l+=shade[i];h+=hue[i]*shade[i]
   }
   if(!l)continue
   const a=round(14*h/l)/14,b=round(16*sat(l*.25))/16
   f.set([255*(.93*a*a+.14)*b+225*b**5,255*(1.02-a)*b+205*b**5,304*b**.89],(x+64*y)*3)
  }
 }else if(n===1){
  // Doppelvinyl. Counterpoint between the left and right mixer channels.
  const pink=palette(black,[48,13,64],[175,10,101],[250,47,114],[255,154,96],[255,247,189])
  const cyan=palette(black,[14,23,76],[19,80,209],[22,166,247],[43,249,228],[219,255,255])
  const silver=palette(black,[47,48,80],[148,159,192],[247,246,255])
  for(const side of [0,1]){
   const pal=side?cyan:pink,accent=side?back:kick,phase=p+PI*side
   const write=(x,y,c,v)=>put(side?63-x:x,y,c,v)
   // Rotating label, groove reflections and a thin strobe ring.
   const advance=(side?-1:1)*(3*p+.28*sin(8*p)+.33*sin(phase*3))
   for(let y=0;y<16;y++)for(let x=0;x<23;x++){
    const dx=x-13,dy=y-7.5,r=hypot(dx,dy),a=atan2(dy,dx)
    if(r>8)continue
    const sheen=(.5+.5*cos(2*a+.91*sin(phase)-.18*r))**5
    const ring=.64+.17*cos(9*(a-advance/3))+.16*accent
    let l=(.11+.12*cos(5.3*r-advance)+.34*sheen)*sat((7.1-r)*2)
    l+=ring*bell((r-7.18)/.5)
    if(r<3.36)l=(.69+.17*accent+.26*max(0,cos(a-advance))**5)*sat(3.43-r)
    if(r<.85)l=1
    write(x,y,pal,l)
   }
   // The cartridge swings on a fixed pivot. Its tip rides the outer grooves.
   const ax=2,ay=2,bx=7.4+sin(phase)+.25*accent,by=9.4-.75*sin(phase)
   for(let y=0;y<14;y++)for(let x=0;x<11;x++){
    const q=sat(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2))
    const d=hypot(x-ax-q*(bx-ax),y-ay-q*(by-ay)),base=hypot(x-ax,y-ay),tip=hypot(x-bx,y-by)
    if(base<1.7)write(x,y,silver,.57+.4*bell(base/.8))
    else if(tip<1.6)write(x,y,pal,.86+.13*accent)
    else if(d<1.15)write(x,y,silver,.91*sat(1.1-d))
    if(x===2&&y>9)write(x,y,pal,y===11?.83:.25)
   }
   // Peak meters with isolated cap pixels.
   for(let band=0;band<3;band++){
    const x=30-3*band
    const l=pulse(beat+.06*band-.15*side),h=round(3+2.7*band+3*sin(phase*3+band*2)+6*l)
    const height=min(12,max(2,h))
    for(let y=0;y<height;y++)for(const a of [x,x-1])write(a,14-y,pal,.36+.45*y/height+.08*accent)
    for(const a of [x,x-1])write(a,13-height,pal,.93)
   }
  }
 }else{
  // Fluchtpunkt. The camera accelerates through four bevelled portals.
  // Project successive rings of a curved tube, with a different roll at
  // every depth. Match the ring parity as the last portal wraps around.
  const fire=palette(black,[81,14,9],[209,48,12],[255,120,31],[255,192,87],[255,252,205])
  const frost=palette(black,[13,23,77],[36,75,195],[51,158,246],[141,235,255],[240,254,255])
  const origin=31.5+10.2*sin(p)+2.4*sin(3*p),horizon=7.5+1.8*cos(2*p)
  const phase=.5*beat+.16*sin(8*p)/tau
  const energy=new Float32Array(1024),cold=new Uint8Array(1024)
  function beam(x0,y0,x1,y1,r,gain,hue){
   const dx=x1-x0,dy=y1-y0,len=dx*dx+dy*dy||1
   const lo=max(0,floor(min(x0,x1)-r*2)),hi=min(63,max(x0,x1)+r*2)
   for(let y=max(0,floor(min(y0,y1)-r*2));y<=min(15,max(y0,y1)+r*2);y++)
    for(let x=lo;x<=hi;x++){
     const u=sat(((x-x0)*dx+(y-y0)*dy)/len)
     const a=x-x0-u*dx,b=y-y0-u*dy,d=(a*a+b*b)/(r*r)
     if(d>4)continue
     const v=gain*(.84*exp(-1.75*d)+.18*exp(-.59*d)),i=x+64*y
     if(energy[i]<v){energy[i]=v;cold[i]=hue}
    }
  }
  let prev
  const rim=[[-.69,-1],[.69,-1],[1,-.35],[1,.35],[.69,1],[-.69,1],[-1,.35],[-1,-.35]]
  for(let j=-5;j<=4;j++){
   const u=j+frac(phase),r=2**(.89*u),tilt=.42*sin(2*p+u*.44)+.26*sin(p*3-.43*u)
   const d=sat(r*.65),x=origin*(1-d)+31.5*d+1.7*sin(u*.8+2*p),y=horizon*(1-d)+7.5*d
   const w=r*12.7,h=r*6.6,s=sin(tilt),c=cos(tilt)
   const ring=rim.map(([a,b])=>[x+w*(a*c-b*s),y+h*(b*c+a*s)])
   const cool=(j-floor(phase))&1,glow=sat(r*3.1)*sat(2.4-.48*r)
   for(let k=0;k<8;k++){
    const a=ring[k],b=ring[(k+1)%8]
    if(prev)beam(...prev[k],...a,.61+.12*r,.37*glow+.125*kick,!cool)
    beam(...a,...b,.57+.29*r,glow*(.71+.14*(k&1)+.14*kick),cool)
   }
   prev=ring
  }
  for(let i=0;i<1024;i++)put(i&63,i>>6,cold[i]?frost:fire,energy[i])
 }
 return f
}

// Warp. Project stars at successively smaller depths, trailing each head
// back along its own sightline. Each layer moves an integral number of
// star fields over eight beats, so depth and velocity match at the cut.
const warp26=(()=>{
 const {sin,cos,min,max,exp,abs,PI,floor,round}=Math
 const fract=x=>x-floor(x),sat=x=>min(1,max(0,x)),tau=2*PI
 const rand=i=>fract(sin(1.34+i*132.73)*19873.66)
 const ease=x=>{const a=sat(x);return a*a*(3-2*a)}
 const stars=Array.from({length:56},(_,i)=>{
  const side=i<32,sign=i%2?1:-1
  const spread=2*((i>>1)+(rand(i)-.5)*.65+.5-(side?0:16))/(side?16:12)-1
  return {x:32*(side?sign:spread),y:8*(side?spread:sign),offset:rand(i+61),
   mass:.64+rand(i+121)*.48,layer:i%3===0?3:2,hue:rand(i+180)}
 })
 // Map luminance to indigo, electric blue and a white-hot leading edge.
 const palettes=[
  [[0,0,0],[10,23,145],[22,104,255],[77,200,255],[246,255,255]],
  [[0,0,0],[54,8,121],[114,52,252],[206,137,255],[255,243,255]],
  [[0,0,0],[2,55,113],[6,165,240],[62,248,255],[236,255,255]]
 ].map(stops=>Array.from({length:32},(_,i)=>{
  const v=i*4/31,k=min(3,floor(v))
  return stops[k].map((c,j)=>round(c+(stops[k+1][j]-c)*(v-k)))
 }))
 return t=>{
  const f=new Uint8ClampedArray(3072),light=new Float32Array(1024),tint=new Uint8Array(1024)
  const p=t*tau,beat=t*8,jump=ease((beat-.52)/.64)*(1-ease((beat-6.91)/.77))
  const travel=.12*t+.88*ease((beat-.31)/7.32)
  const pulse=(at,width)=>exp(-(((beat-at)/width)**2))
  const surge=pulse(1,.24)+.78*pulse(5,.25)+.62*pulse(7,.21)
  const cx=31.5+4.4*sin(p)*jump,cy=7.5+.81*sin(2*p)*jump
  const kick=(.5+.5*cos(tau*beat))**4
  // Shoot a crest of light from the vanishing point on each downbeat.
  const age=beat<4?beat-1:beat-5
  const radius=1.6+age*(10+6*age)
  const wave=ease((age+.12)/.19)*(1-ease((age-1.22)/.48))
  function deposit(i,g,col){if(g>light[i]){light[i]=g;tint[i]=col}}
  for(const s of stars){
   const u=fract(s.offset+s.layer*travel)
   const z=.06+1.79*u/(2.27-1.27*u)
   const dx=s.x*z,dy=s.y*z,hx=cx+dx,hy=cy+dy
   const l=jump*(.64+.24*s.mass),vx=dx*l,vy=dy*l
   const norm=vx*vx+vy*vy
   const hue=s.hue<.23?1:s.hue<.49?2:0
   const glint=(1-jump)*.42*(.5+.5*cos(p*2+s.offset*tau))**4
   const gain=(1.34+.48*z+.22*kick+glint)*s.mass*ease(8*u)*(1-ease((u-.85)/.15))
   const x0=max(0,floor(min(hx,hx-vx)-1.5)),x1=min(63,max(hx,hx-vx)+1.5)
   for(let y=max(0,floor(min(hy,hy-vy)-1.5));y<=min(15,max(hy,hy-vy)+1.5);y++)
    for(let x=x0;x<=x1;x++){
     const a=hx-x,b=hy-y,w=norm>.06?sat((a*vx+b*vy)/norm):0
     const d=(a-w*vx)**2+(b-w*vy)**2
     if(d>2.6)continue
     const v=gain*(1-.76*w)*(exp(-(2.2+1.15*jump)*d)+.1*exp(-.91*d))
     deposit(x+y*64,v,hue)
    }
  }
  for(let i=0;i<1024;i++){
   const x=(i&63)-cx,y=(i>>6)-cy
   const r=x*x*.47+y*y
   const core=(.3*jump+1.12*surge)*exp(-r/5)
   const flare=1.48*surge*exp(-y*y*.89-abs(x)*.047)
   const distance=Math.sqrt(x*x+y*y*6)
   const crest=wave*exp(-(((distance-radius)/(1.65+.1*radius))**2))
   const v=light[i]*(1+.28*crest)+.34*crest+core+flare
   // Preserve the colours in overlapping trails, reserving pure white
   // for the wave and for the very closest stars.
   const level=v<.66?v:.66+.34*sat((v-.66)/.74)
   f.set(palettes[core+flare+crest>.65?2:tint[i]][round(31*level)],i*3)
  }
  return f
 }
})()
