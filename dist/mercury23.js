'use strict'
// Liquid silver. A shallow relief is lit from a moving pair of studio
// strip lights. The wings fold by changing their projected span and depth.
function mercury23(t){
 const {abs,min,max,round,floor,cos,sin,PI,sqrt,exp,pow,hypot}=Math
 const s=6*t,p=t*PI*2,tau=2*PI,sat=x=>min(1,max(0,x)),frac=x=>x-floor(x),ease=u=>sat(u)**2*(3-2*sat(u))
 const S=(a,b)=>ease((s-a)/(b-a)),bell=x=>exp(-x*x),rnd=n=>frac(43271.34*sin(n*192.2513))
 const water=1-S(.56,1.21)+S(5.15,5.95)
 const sphere=S(.25,.95)*S(2.33,1.57),logo=S(1.46,2.4)*S(3.83,3.17)
 const wings=S(3.54,4.14)*S(5.45,4.83),melting=S(2.94,3.71)*S(4.04,3.79)
 const metal=lettering('MALODIC',31.5,7.5,1.045,1.17,.92)
 const z=new Float32Array(66*18),out=new Uint8ClampedArray(3072)
 const pal=[[0,0,0],[34,50,118],[63,88,196],[93,161,241],[107,234,244],[187,166,255],[222,235,255],[255,254,255]]
 const flip=.35+.65*pow(.5+.5*cos(8*p+.8*sin(p*3)),.78)
 const breath=1+.07*sin(p*7),rot=.16*cos(4*p),ox=2*sin(p*4),oy=1.2*sin(6*p)
 const spread=1-S(.84,1.37)+S(1.39,2.37)
 const light=sin(5*p)*.4,tilt=cos(p*2)*.38
 // Three droplets separate into a necklace above the letters.
 const balls=[]
 for(let i=-3;i<=3;i++){
  const a=i/3,b=abs(i),k=i*1.27+p*3
  const dx=23*a*spread+sin(k*.94)*4*(1-spread)
  const dy=sin(k)*4*(1-.65*spread)
  const r=sphere*(2.5+.66*cos(k)+(4.9-b)*(1-spread))*(1+.07*sin(p*5))
  balls.push([31.5+dx,7.5+dy,r*r])
 }
 for(let x=0;x<64;x++){
  const dx=x-31.5
  const phase=x*.15+3*p,angle=cos(x*.102-4*p),twist=sin(.116*x+p*4)
  const stripe1=7.5+4.4*sin(phase)+1.4*angle
  const stripe2=7.5-4*twist-1.6*cos(phase)
  const swoop=(1-logo)*4*cos(2.8*p+.21*x)
  const condense=sat(logo*1.55-.5*abs(dx)/32)
  const drip=melting*(.55+.45*cos(x*.73-3*p))*(1+.28*cos(.21*x+p*5))
  for(let y=0;y<16;y++){
   let h=0
   if(water>0){
    const u=1.65+angle,v=1.7+.9*cos(phase+.48)
    h=max(0,u*u-(y-stripe1)**2,v*v-(y-stripe2)**2)*water
   }
   if(sphere>0)for(const [a,b,r] of balls){
    const d=r-(x-a)**2-(y-b)**2
    if(d>0)h=max(h,d)
   }
   if(logo>0){
    const sy=round(y-swoop+drip*7)
    if(sy>=0&&sy<16){
     const m=metal[sy*64+x]
     h=max(h,condense*m*(3.25+.8*angle))
    }
   }
   if(melting>0){
    const sy=7+6*sin(phase+2*p)
    h=max(h,drip*(.32+.66*abs(angle))*(4-(sy-y)**2))
   }
   if(wings>0){
    const u=dx-ox,v=y-7.5-oy,wx=abs(u+v*rot)/(flip*breath*wings+.001),wy=(v-u*rot*.4)/wings
    // Four sculpted lobes with slender, independently curving veins.
    const tip=(wx-11)/9
    const front=1-tip*tip-((wy+2.6+.23*(wx-11))/(4.15-.04*wx))**2
    const tail=1-((wx-6.3)/5.7)**2-((wy-2.73-.21*(wx-6))/(3.65))**2
    const shape=max(front,tail),vein=sin(wx*.61+wy*1.31+sin(2*p)*.6)
    if(shape>0)h=max(h,shape*(4+vein*2.95)+.35)
    if(abs(u)<1.17&&abs(wy)<4.1)h=max(h,3.2)
    if(wy<0&&abs(wy+1.6*wx+2)<.69&&wx<3.6)h=max(h,1.9)
   }
   z[(y+1)*66+x+1]=sqrt(max(0,h))
  }
 }
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  const i=y*64+x,q=(y+1)*66+x+1
  const height=z[q]
  if(height<.4)continue
  const nx=.66*(z[q-1]-z[q+1]),ny=.66*(z[q-66]-z[q+66])
  const nz=1/sqrt(1+nx*nx+ny*ny)
  const u=nx*nz,v=ny*nz
  const ridge=.25*sin(x*.13+p*3)+.19*cos(p*4+y*.42)
  const band=v+.32*u+ridge+light
  const lobe=bell((band+.18)/.19)+.65*bell((band-.62)/.12)
  const edge=pow(1-nz,1.2),rim=sat((.38-u)*.55+.34*tilt)
  const sheen=bell((x-30-32*cos(4*p)+.46*y)/5)
  let v0=.13+.33*rim+.77*lobe+.65*edge+.25*sheen
  v0=max(v0,.59*logo+.15*cos(y*.45+p*3))
  let level=min(7,max(1,round(v0*sat(height*1.32)*7)))
  if(level===5&&band<0)level=4
  out.set(pal[level],3*i)
 }
 // Condensation flying free, the same material as the large sculpture.
 for(let i=0;i<35;i++){
  const a=frac(t*3+rnd(i)),k=i*.713+p
  const v=max(melting,wings,water)
  const x=round(31.5+(i%2?1:-1)*(2+a*30)),y=round(7.5+sin(k*3)*7.5+1.6*cos(a*tau))
  const j=3*(64*y+x)
  if(x>=0&&x<64&&y>=0&&y<16&&!out[j]&&v*a*(1-a)>.057)out.set(pal[1+round(v*15*a*(1-a))],j)
 }
 return out
}
