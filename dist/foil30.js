'use strict'
// Letter cutting for a 64 by 16 panel. Stems, counters and the small oblique
// terminals are dimensioned in LED pitches. The same die is held throughout.
const foil30=(()=>{
 const {sin,cos,PI,min,max,hypot,floor,round,exp}=Math
 const clamp=x=>max(0,min(1,x)),bell=x=>exp(-x*x)
 const paths=[
  // M
  [1,[0,12,0,0,2.4,0,4.52,5.08,6.65,0,9,0,9,12,6.86,12,6.86,4.63,4.86,9.26,4.14,9.26,2.14,4.63,2.14,12]],
  // A
  [11.4,[0,12,3.04,0,5.58,0,8.65,12,6.33,12,5.81,9.48,2.81,9.48,2.23,12],
   [3.16,7.53,5.44,7.53,4.32,2.57]],
  [21.45,[0,0,2.32,0,2.32,9.9,6.58,9.9,6.08,12,0,12]],
  // O, D
  [29.43,[0,2.84,.46,1.42,1.44,.5,2.93,0,5.53,0,7.02,.5,8,1.42,8.46,2.84,8.46,9.16,8,10.58,7.02,11.5,5.53,12,2.93,12,1.44,11.5,.46,10.58,0,9.16],
   [2.26,3.1,2.64,2.34,3.46,2.02,5,2.02,5.82,2.34,6.2,3.1,6.2,8.9,5.82,9.66,5,9.98,3.46,9.98,2.64,9.66,2.26,8.9]],
  [39.78,[0,0,4.69,0,6.54,.56,7.73,1.72,8.25,3.44,8.25,8.56,7.73,10.28,6.54,11.44,4.69,12,0,12],
   [2.32,2.02,4.34,2.02,5.42,2.46,5.97,3.61,5.97,8.39,5.42,9.54,4.34,9.98,2.32,9.98]],
  [49.78,[0,0,2.41,0,2.41,12,0,12]],
  [54.04,[8.6,3.56,6.27,4.06,6.18,3.08,5.7,2.31,4.96,2.02,3.63,2.02,2.71,2.39,2.3,3.28,2.3,8.72,2.71,9.61,3.63,9.98,4.96,9.98,5.7,9.69,6.18,8.92,6.27,7.97,8.6,7.43,8.48,9.4,7.95,10.7,6.82,11.63,5.46,12,3.17,12,1.61,11.56,.5,10.51,0,8.98,0,3.02,.5,1.49,1.61,.44,3.17,0,5.46,0,6.82,.37,7.95,1.3,8.48,2.6]]
 ]
 // Even-odd fill and nearest point on a contour. The nearest point gives
 // both the distance along the bevel and its outward-facing normal.
 function surface(lines,x,y){
  let d=Infinity,u=0,v=0,inside=false
  for(const a of lines)for(let i=0,k=a.length-2;i<a.length;k=i,i+=2){
   const dx=a[i]-a[k],dy=a[i+1]-a[k+1],px=x-a[k],py=y-a[k+1]
   if((a[k+1]>y)!==(a[i+1]>y)&&px<dx*py/dy)inside=!inside
   const t=clamp((px*dx+py*dy)/(dx*dx+dy*dy)),h=dx*t-px,j=dy*t-py
   if(h*h+j*j<d){d=h*h+j*j;u=h;v=j}
  }
  if(!inside)return null
  const length=hypot(u,v)||.001
  return [u/length,v/length,length]
 }
 // Bake 25 sub-samples per LED. Keep the face, rim and extrusion separate,
 // so a bright edge never colours an entire LED across a narrow counter.
 function carve(){
  const cells=new Map()
  for(const [left,...lines] of paths){
   for(let x=floor(left);x<min(64,left+10);x++)for(let y=1;y<16;y++){
    const bins=new Map()
    for(let i=0;i<25;i++){
     const px=x+(i%5+.5)/5-left,py=y+(floor(i/5)+.5)/5-1.92
     const front=surface(lines,px,py),hit=front||surface(lines,px-.45,py-.79)
     if(!hit)continue
     const [a,b,d]=hit,tilt=front?clamp((.68-d)*2.45):1
     const id=!front?-1:tilt?1+round((Math.atan2(b,a)+PI)*4/PI)%8:0
     const g=bins.get(id)||{x:0,y:0,n:0,back:!front}
     g.x+=a*tilt;g.y+=b*tilt;g.n++
     bins.set(id,g)
    }
    if(!bins.size)continue
    const index=3*(y*64+x),cell=cells.get(index)||{index,x:x-31.5,y:y-7.5,samples:[]}
    for(const g of bins.values())cell.samples.push([g.x/g.n,g.y/g.n,g.n/25,g.back])
    cells.set(index,cell)
   }
  }
  return [...cells.values()]
 }
 // Three metallic temperatures share the dark shoulder. The entire palette
 // fits in a GIF colour table, including the cold reflections of the flags.
 const palette=Array.from({length:7},(_,i)=>{
  const t=i/6,r=[
   [0,0,0],[69,24+17*t,6+12*t],[155,66+49*t,8+38*t],
   [222,132+48*t,23+84*t],[255,195+33*t,58+129*t],
   [255,226+25*t,168+78*t],[255,248+7*t,224+31*t]]
  return Array.from({length:36},(_,k)=>{
   const p=k*6/35,a=min(floor(p),5)
   return r[a].map((c,j)=>round(c+(p-a)*(r[a+1][j]-c)))
  })
 })
 let die
 function draw(t){
  if(!die)die=carve()
  const p=2*PI*(t-floor(t)),out=new Uint8ClampedArray(3072)
  // Two long strip lights pivot in opposite directions above a curved gold
  // face. A third, low grazing light catches only the milled edges.
  const key=39*sin(2*p-.78+.33*sin(5*p)),fill=36*cos(3*p+.34)
  const pitch=.69*cos(3*p)+.37,level=4.8*sin(3*p+.42)+2.3*cos(5*p)
  const angle=4*p+.56*sin(3*p),lx=cos(angle),ly=sin(angle)
  const temp=.5+.5*cos(p+.42),slant=.12*cos(3*p)
  for(const {index,x,y,samples} of die){
   const grain=.019*sin(2.84*y+x*.13)+.014*cos(5.1*y-x*.3)
   const horizon=y-level+x*slant+.95*sin(x*.097+2*p)
   const row=bell((horizon+.7)/2.75)-.55*bell((horizon-2.85)/2)
   let lum=0,tint=0,coverage=0
   for(const [nx,ny,area,back] of samples){
    const edge=nx*nx+ny*ny,tilt=nx*lx+ny*ly
    const u=x+pitch*y+13*nx+3.1*ny
    const a=bell((u-key)/7.6),b=bell((u-key-9.2)/1.82)
    const c=bell((x-y*.65-10*nx+4*ny-fill)/6.7)
    const glint=bell((tilt-.97)/.17)
    const v=back?.088+.12*c+.08*a+.12*glint:
     .635+grain+.18*row+.34*a+.37*b+.28*c
     +edge*(-.18+.31*tilt+.31*glint-.086*ny)
    const light=clamp(v)*area
    coverage+=back?0:area;lum+=light;tint+=light*clamp(.17+.55*temp+.47*c-.19*a+.22*glint)
   }
   out.set(palette[round(6*tint/(lum||1))][round(35*clamp(lum+coverage*(1-coverage)*(.45*coverage-.16)))],index)
  }
  return out
 }
 return {name:'Goldschnitt',poster:.3,beats:64,source:'foil30',detail:'MALODIC in gebürstetem Gold. Zwei Lichtstreifen gleiten über die Flächen, ein dritter zeichnet die geschliffenen Kanten nach.',draw}
})()
