'use strict'
// Two 4/4 bars per pass. The envelope is periodic, with a fast attack
// just before each beat and a longer release into the next subdivision.
function club24(which,t){
 const {abs,PI,sin,cos,floor,min,max,sqrt,hypot,exp,atan2,round}=Math
 const tau=PI*2,p=t*tau,beat=t*8
 const sat=x=>min(1,max(0,x)),frac=x=>x-floor(x),bell=x=>exp(-x*x)
 const thump=x=>bell(frac(x)/.31)+bell((frac(x)-1)/.095)
 const kick=thump(beat),down=thump(beat/4),off=thump(beat+.5)
 const f=new Uint8ClampedArray(3072)
 function ramp(stops){
  return Array.from({length:64},(_,i)=>{
   const u=i/63*(stops.length-1),k=min(stops.length-2,floor(u))
   return mix(stops[k],stops[k+1],u-k)
  })
 }
 function shade(index,pal,value){f.set(pal[round(63*sat(value))],3*index)}
 if(which===0){
  // Kinetic type. A travelling cut shifts individual slices of the
  // wordmark, with offset neon reflections on opposite sides of the cut.
  const mask=lettering('MALODIC',31.5,7.5,1.055,1.23,.94)
  const red=ramp([[0,0,0],[125,0,32],[245,12,35],[255,51,43],[255,142,107],[255,246,204]])
  const ice=ramp([[0,0,0],[41,11,91],[59,43,199],[89,147,255],[118,232,255],[222,248,255]])
  const sample=(x,y)=>{
   if(x<0||x>=63.99||y<0||y>=16)return 0
   const a=floor(x),k=a+64*y
   return mask[k]*(1-x+a)+(a<63?mask[k+1]*(x-a):0)
  }
  for(let y=0;y<16;y++){
   const h=y-7.5,band=bell((h-8*sin(2*p))*.56)
   const burst=.13+.87*down
   const cut=(h<0?-1:1)*(.17*kick+down*1.28)+band*3.25*sin(4*p)*burst
   const offset=.13+2.6*band*burst+off*.36+down*.8
   for(let x=0;x<64;x++){
    const u=(x-31.5)/(1+.037*kick+.027*down)+31.5+cut+h*.047
    const hot=bell((x-32-37*sin(p)+h*.65)/6)
    const v=sample(u,y),r=sample(u-offset,y),b=sample(u+offset,y)
    const l=v*(.66+.055*kick+.09*cos(y*.36+p+.36)+.38*hot+.12*band)
    const line=abs(h)>6.7?bell((abs(x-31.5)-32*frac(beat*.5))/5)*.64:0
    const ghost=b*(.2+.49*burst)*(1-.77*v)
    if(ghost>max(l,r*.42,line))shade(y*64+x,ice,ghost)
    else shade(y*64+x,red,max(l,r*(.2+.24*burst),line))
   }
  }
 }else if(which===1){
  // Moving fan beams viewed nearly along the stage. Projected width
  // depends on depth. Each side has its own moving mirror and colour.
  const sea=ramp([[0,0,0],[7,49,89],[0,153,176],[25,243,210],[195,255,248]])
  const frost=ramp([[0,0,0],[25,34,113],[34,79,249],[67,177,255],[197,246,255]])
  const m=lettering('MALODIC',31.5,7.5,.722,.81,.8)
  const halo=lettering('MALODIC',31.5,7.5,.722,.81,1.96)
  const rays=[]
  for(const side of [-1,1]){
   const x0=31.5+side*(26+3*cos(p*2)),y0=14.85+.29*sin(4*p)
   const sweep=sin(p+side*.4)*.43+.09*cos(4*p)
   for(let k=-3;k<=3;k++){
    const angle=.76+sweep+k*(.143+.075*sin(p*3))+.044*side*kick
    rays.push({x0,y0,dx:-side*sin(angle),dy:-cos(angle),v:.47+.24*cos(k*1.61-p*3)+.19*kick+.12*down,side})
   }
  }
  for(let i=0;i<1024;i++){
   const x=i%64,y=i>>6
   let left=0,right=0
   for(const r of rays){
    const dx=x-r.x0,dy=y-r.y0,d=dx*r.dx+dy*r.dy
    if(d<0)continue
    const z=(dx*r.dy-dy*r.dx)/(.39+.013*d)
    if(abs(z)>3.6)continue
    const w=(bell(z)+.21*bell(z/2.5))*r.v/(1+d*.009)
    if(r.side<0)left+=w;else right+=w
   }
   const v=max(left,right)*(1-.97*halo[i])+.03*off
   if(m[i]>.15)shade(i,sea,m[i]*(.88+.12*kick))
   else shade(i,left>right?sea:frost,v)
  }
 }else{
  // Layered mechanical iris. Radial blades rotate in opposite directions
  // under the moving aperture. A thin amber rim survives each blink.
  const amber=ramp([[0,0,0],[92,28,11],[186,53,4],[252,104,17],[255,176,40],[255,228,147],[255,254,232]])
  const cx=31.5+6.6*Math.tanh(2.7*sin(p)),cy=7.5+.54*cos(3*p)
  const open=1-.93*bell((t-.496)/.028)-.61*bell((t-.921)/.017)
  const pupil=2.65+.74*kick+.28*sin(p*3)
  for(let i=0;i<1024;i++){
   const x=i%64,y=i>>6,u=x-cx,v=y-cy,dx=x-31.5
   const a=atan2(v,u),r=hypot(u,v)
   const eyelid=7.75*open*(1-(abs(dx)/24)**1.55)
   const border=abs(y-7.5)-eyelid
   const blades=.48+.31*cos(a*15-4*p+1.23*r)+.2*cos(a*27+5*p-r)
   const h=bell((r-pupil-.46)/.51)
   let val=0
   if(r<8.6){
    val=(.34+.55*blades+.12*off)*sat(r-pupil+.16)*sat(8.35-r)
    val+=.40*h+.23*bell((r-6.95)/.53)
    val+=.97*bell(hypot(u+2.4,v+2.9)/1.21)+.52*bell(hypot(u-3.1,v-1.6)/.74)
   }else if(abs(dx)<24){
    val=.19*sat((21-abs(dx))/5)*(.5+.5*cos(r*.9-p*3))+.23*bell((r-9.38)/.49)
   }
   val=val*sat(.5-border)+.67*bell(border/.63)*sat((25-abs(dx))/2)
   if(abs(dx)>22){
    const l=abs(dx)-23
    val=max(val,(.44+.25*kick)*bell((abs(y-7.5)-(.64+.46*l))/.56)*(.6+.4*sin(l*1.4-4*p)))
   }
   shade(i,amber,val+.38*down*bell((y-7.5)/.83)*sat((abs(dx)-10)/16))
  }
 }
 return f
}
