'use strict'
// Kathedrale — a procession from the exterior steps into the organ loft.
function cathedral23(t){
 const {abs,sin,cos,min,max,hypot,floor,round,PI}=Math
 t-=floor(t)
 const p=2*PI*t,sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
 const fade=(a,b)=>smooth((t-a)/(b-a)),frac=x=>x-floor(x)
 // Basalt in indigo light, then copper, electrum and ivory.
 const colors=[[0,0,0],[54,59,107],[81,99,187],[96,108,200],[143,168,240],[209,234,255],
 [105,53,49],[161,83,56],[231,119,53],[240,132,52],[255,195,90],[255,214,119],[255,245,189],[255,255,248]]
 const out=new Uint8ClampedArray(3072)
 const mask=t>.659?lettering('MALODIC',31.5,7.15,1.04,1.2,1.01):null
 // Vanishing point moves over the central aisle. The foreground planes
 // roll with the camera, with increasing parallax toward the outer edges.
 const inside=fade(.104,.26)*(1-fade(.43,.577)),cx=32+inside*3.1*sin(p*3.1)
 const cy=8.6+inside*(.8+1.6*sin(p*5)),roll=.085*inside*sin(p*4.1)
 const u=sat((t-.05)/.225),fac=.78/(1.04-.14*u-.895*smooth(u**3.15))
 const sunX=14+u*34,sunY=10-8*fade(.01,.19),sunR=6+3*u
 const move=.43+t*11+.68*fade(.26,.401)-.9*fade(.4,.55)
 const arches=[]
 for(let i=0;i<6;i++){
  const z=i+1-frac(move),r=18/(z+.035)
  const wave=sin(p*3+z*.8)
  arches.push([r,wave])
 }
 const open=fade(0,.085)*(1-fade(.915,1)),door=.56+open*34
 const organ=fade(.436,.597),altar=fade(.56,.68),name=fade(.661,.775)
 const light=-3+83*sat((t-.751)/.188)
 const pipes=[]
 for(let i=0;i<15;i++){
  const x=1+i*2.15,w=.5+.5*cos(i*.76-p*5)
  const h=(4+10*(.5+.5*cos(i*.61+.35))**2+3*w)*fade(.455+i*.004,.55+i*.003)
  pipes.push([h,x,w])
 }
 function paint(x,y){
  const ax=abs(x-32)
  // Paired doors in blackened bronze. At the seam only a vertical sliver of light remains.
  if(ax>=door){
   const b=ax-door
   if(b<.87)return 10
   if(b<2.2)return 6
   if(abs(b-4.25)<.53)return 3
   if(abs(b-10-y*.76)<.48||abs(b-10-(16-y)*.76)<.48)return 2
   return 0
  }
  let X=x-cx,Y=y-cy-X*roll
  const a=abs(X)
  // The facade is a succession of recessed planar cuts. At its centre a pointed
  // opening is transparent to the nave, so the camera can pass through it.
  if(u<1){
   const k=ax/fac,j=(y-8.5)/fac
   if(j>=1.8){
    const l=(j-1.8)*1.95
    if(k<4+l*1.67){
     if(k>2.65+l*1.67)return 12
     return frac(4.5*Math.log(1+l*.52)-u*1.2)<.46?11:1
    }
    if(j<2.9||j>5.2&&j<5.85)return 6
    return 0
   }
   if(k>3.1||j< -6.75+1.04*k){
    const edge= -6.75+1.04*min(k,3.1)
    if((k<4.2&&j>=edge-1.05)){
     if(k<3.69&&j>=edge-.55)return 13
     return 8
    }
    const crest=k<6?-9.2+k*.95:k<9?-7.7:k<13?-4.1+(k-9)*.95:k<16?-9.75:k<19?-3.3:k<25?-2.65+.37*(k-19):k<27?-5.45:0
    if(j>crest){
     if(k>28)return 0
     if(k>13&&k<16&&j< -6.2)return k<14?11:1
     if(k>6&&k<9&&j< -4.8)return k<7?10:1
     if(j<crest+.68)return 9
     if(k<9&&k>5.35)return k<6.45?3:1
     if(k>12.85&&k<14.5||k>25&&k<26)return 3
     if(k>9&&k<23&&j>-.9&&frac((k-9)/3.35)<.31)return 8
     return 0
    }
    const disk=hypot(x-sunX,y-sunY)
    if(disk<sunR)return y<4?12:y<8?11:10
    if(j>-2.4)return 7
    if(j>-4.3)return 0
    return 0
   }
  }
  // Organ loft at the far end of the nave. A moving copper disk is
  // intersected by ranks of resonators reflected in the black stone.
  const finalDistance=ax-37*name+4
  if(finalDistance<=0)return 0
  if(finalDistance<1.6)return finalDistance<.9?12:8
  if(ax<32*organ){
   let c=0
   const dy=y-7.5,h=hypot((x-32)*.65,dy)
   const r=organ*(5.2+1.3*sin(p*5))
   if(h<r)c=h>r-1?11:8
   const [height,px,w]=pipes[min(14,floor(ax/2.15))]
   const d=ax-px,bottom=12.8-.065*ax
   if(y>bottom-height&&abs(d)<.69){
    if(y<bottom)c=y<bottom-height+.66?12:d<.18?round(8+w*4):6
    else c=y<bottom+1.7*w+.9?2:0
   }
   if(y>bottom-.55&&y<bottom+.2)c=10
   if(ax<8*altar&&abs(dy)+.86*ax<8.4*altar){
    const a=abs(dy)+.86*ax
    c=a>7.1*altar?12:a>5.7*altar?7:0
    if(a<3.1*altar)c=x<32?10:12
   }
   return c
  }
  // Projected portal planes, ordered front to back. Stone faces and
  // intrados are separate surfaces, catching the key light at an angle.
  for(const [r,wave] of arches){
   const b=a/r,h=Y/r
   if(b>1||h<-.79+.46*b){
    if(h>.35)break
    const l=max(b-1,(-.79+.46*b-h)*1.52)
    if(l<.095)return wave>.36?12:wave>-.38?10:5
    if(l<.22)return wave>.36?7:3
    if(l<.4)return 0
    if(l<.50)return 3
    if(l<.74)return 0
    return 0
   }
  }
  if(Y>0){
   const k=a/Y
   if(abs(k-2.85)<.28)return 10
   if(k<2.85){
    const step=frac(11/(Y+1.25)+move*.84)
    if(step<.295)return k<1.4?5:3
    if(k<.29)return 6
   }else if(k<4.1)return 1
  }
  return 0
 }
 const ink=[0,0,2,2,4,12,0,7,8,8,10,10,12,13]
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  const i=y*64+x
  let sum=0,hot=0
  for(let n=0;n<4;n++){
   const k=paint(x+.25+(n&1)*.5,y+.25+(n>>1)*.5)

   if(k>=6)hot+=k-5
   sum+=k>=6?k-5:k
  }
  let c=round(sum*.25)
  if(c)c=hot>=sum*.5?c+5:min(5,c)
  // Backlit gold letters are raised above their dark blue extrusion.
  if(mask&&abs(x-31.5)<35*name-5&&abs(x-31.5)+.6<door){
   const w=abs(x+y*.62-light),a=mask[i],d=y>0?mask[i-64]:0
   if(a>.16){
    c=6+round(a*min(7,4.3+(y<4?1.5:0)+(y>=8&&y<=9?1.2:0)+max(0,3.7-w*.43)))
   }else if(d>.15)c=d>.62?3:1
  }
  out.set(colors[ink[c]],i*3)
 }
 return out
}
