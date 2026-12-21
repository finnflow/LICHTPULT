// A camera races out of an amber-lit underpass into the blue hour.
// Z is horizontal distance from the lens. Projected arches, lane dashes,
// wall lights and the light reflected on wet asphalt share one travel speed.
function flug42(u){
 const {abs,sin,cos,min,max,exp,PI,floor,round}=Math
 const clamp=t=>min(1,max(0,t))
 const smooth=t=>(t=clamp(t),t*t*(3-2*t))
 const spot=z=>exp(-z*z)
 const N=4,buffer=new Uint8ClampedArray(3072)
 const f=20.6,dist=83*u+32*u*u,gate=78-dist
 const yaw=7.7*sin(u*PI*2-.55)-.75,roll=.074*sin(u*PI*2.7+.3)
 const horizon=7.65+.6*cos(5.5*u),vx=31.5+yaw,offset=.38*sin(2*PI*u)
 const exit=smooth((u-.39)/.44)
 const bend=4.45*sin(1.52*PI*u-.2)
 // The far end is a window onto a separate landscape.
 function night(px,py){
  const d=px-43+u*5,sy=py-3.3
  const halo=spot(d/8)*spot(sy/4)
  const moon=clamp((2.62-Math.hypot(d,sy))*4)
  const rim=clamp(.07+.93*py/6.7)**2
  let r=4+rim*231+65*halo+230*moon,g=2+rim*92+16*halo+173*moon,b=20+rim*61+32*halo+47*moon
  for(let i=0;i<2;i++){
   const h=px+u*(8+i*12)
   const ridge=6.38+i*1.08+.9*sin(h*.24+i)+.5*sin(h*.6)+.25*sin(h*1.5+i)
   if(py>ridge){r=i?1:67;g=i?1:13;b=i?7:53}
  }
  return [r,g,b]
 }
 function cast(x,y){
  const px=x-vx,h=y-horizon-px*roll
  const road=h>.01?f/h:1e4,roof=h<-.01?-1.28*f/h:1e4
  let wall=3.7*f/max(1e-4,abs(px))
  // Bend at a rate proportional to distance. Two iterations keep the wall
  // and road in agreement all the way up to the distant portal.
  const shift=z=>bend*(min(30,z)/28)-offset*f/z
  for(let n=0;n<3;n++)wall=3.7*f/max(.01,abs(px-shift(wall)))
  const z=min(road,wall,roof),k=px-shift(z),X=abs(k)*z/f
  if(z>gate&&z!==road&&road>gate){
   const lateral=px-shift(road),wide=abs(lateral)*road/f
   if(road>80||wide>4.1){
    const c=night(x,y-px*roll)
    if(h>0&&road<76){
     const glow=spot((wide-4.45)/.45)
     const dash=spot(((road+dist)%5-2.5)/.68)
     return [7+glow*410*dash,5+glow*86*dash,14+glow*60*dash]
    }
    return c
   }
  }
  const floorHit=road===z||z>gate
  const depth=floorHit?road:z,m=depth+dist
  const lateral=floorHit?px-shift(road):k
  const x1=abs(lateral)*depth/f
  const s=m/7.6,delta=abs(s-round(s))
  const light=spot(delta/.175),panel=spot(delta/.29)
  const fog=1-exp(-max(0,depth-10)/24)
  let r=0,g=0,b=0
  if(floorHit){
   // Wet road, orange pools and a pair of white lane stripes.
   const edge=spot((x1-3.42)/.146),lane=spot((x1-1.09)/.14)
   const marker=smooth((.245-abs(m/4.5-round(m/4.5)))*12)
   const gloss=spot((x1-1.88)/.60)*(light+.35*panel)*smooth((80-m)/4)
   const cool=spot((x1-3.05)/.55)*(.4+panel*.6)
   r=8+420*edge+320*lane*marker+170*gloss
   g=5+85*edge+244*lane*marker+60*gloss+29*cool
   b=12+15*edge+136*lane*marker+14*gloss+60*cool
  }else if(z===roof){
   const lamp=spot((X-1.8)/.36)*light
   const cove=spot((X-1.8)/.8)*panel
   const band=spot((X-3.22)/.18)
   r=7+710*lamp+83*cove+16*band
   g=6+380*lamp+30*cove+56*band
   b=10+94*lamp+3*cove+126*band
  }else{
   const height=h*z/f
   const stripe=spot((height-.47)/.092)
   const amber=spot((height+.64)/.16)*light
   const ribs=(.64+.36*light)*spot((height+.13)/1.01)
   const sill=spot((height-.92)/.07)
   r=9+stripe*11+535*amber+14*ribs+195*sill
   g=7+stripe*164+285*amber+30*ribs+50*sill
   b=18+stripe*296+90*amber+47*ribs+13*sill
  }
  return [r*(1-fog)+fog*(110+exit*80),g*(1-fog)+fog*57,b*(1-fog)+fog*61]
 }
 for(let p=0;p<1024;p++){
  let r=0,g=0,b=0
  for(let n=0;n<N*N;n++){
   const a=cast(p%64-.5+(n%N+.5)/N,floor(p/64)-.5+(floor(n/N)+.5)/N)
   r+=a[0];g+=a[1];b+=a[2]
  }
  // Tail lights of a coupe being overtaken, then the open road.
  const approach=smooth((u-.04)/.59)
  const size=2.2+5.1*approach,angle=.043*cos(u*8.6)
  const cx=vx+4.4+3.1*approach+37*smooth((u-.34)/.36)
  const x=(p%64-cx)/size,y=(floor(p/64)-horizon-(p%64-vx)*roll)/size-angle*x
  r/=N*N;g/=N*N;b/=N*N
  if(u<.75&&abs(x)<1.9){
   const roof=.05+.29*smooth((abs(x)-.54)*3)
   const mask=clamp(min(1-abs(x),y-roof,.99-y)*size+.52)
   const glass=spot((y-.24)/.16)
   r+=mask*(9+19*glass-r);g+=mask*(4+22*glass-g);b+=mask*(12+60*glass-b)
   const lights=spot((abs(x)-.66)/.26)*spot((y-.55)/.12)
   const flares=spot((abs(x)-.66)/.41)*spot((y-.55)/.28)
   const glow=spot((abs(x)-.66)/.27)*spot((y-1.44)/.43)
   const plate=spot(x/.16)*spot((y-.76)/.065)
   r+=333*lights+96*flares+118*plate+115*glow
   g+=64*lights+109*plate;b+=29*lights+69*plate
  }
  buffer[3*p]=r*1.1;buffer[3*p+1]=g;buffer[3*p+2]=b*.83
 }
 return buffer
}
