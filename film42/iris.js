// The iris travels inside a stationary almond-shaped aperture. Two eyelids
// meet at a curved seam. Corneal glints stay on the glass as the iris turns.
function iris42(u){
 const {abs,sqrt,sin,cos,min,max,hypot,exp,atan2,PI}=Math
 const p=u*2*PI,sat=x=>min(1,max(0,x)),s=x=>(x=sat(x),x*x*(3-2*x))
 const pulse=x=>exp(-x*x)
 const f=new Uint8ClampedArray(3072)
 const blink=1-.995*pulse((u-.223)/.019)-.994*pulse((u-.771)/.022)
 const xEye=7.6*(s((u-.028)/.098)-s((u-.282)/.101)-s((u-.475)/.081)+s((u-.755)/.094))
 const yEye=.65*sin(3*p-.2)-.45*cos(p)
 const dilate=2.24+.74*(.5+.5*cos(p*2))+.4*sin(3*p)
 const copper=.5-.5*cos(p)
 for(let i=0;i<1024;i++){
  const x=i%64-31.5,y=(i>>6)-7.7
  const side=abs(x),xx=x-xEye,yy=y-yEye
  const arch=1-(side/18.8)**1.68
  const seam=1.55*arch
  const upper=seam-blink*(8.1*arch), lower=seam+blink*(4.64*arch)
  const rim=side<20?min(y-upper,lower-y):-5
  const open=sat(rim+.45)
  const xr=xx*(1+.18*abs(xEye)/8)
  const d=hypot(xr,yy),a=atan2(yy,xr)
  const base=hypot(x*.38,y)
  const ring=.22+.78*pulse((base-8.3)/1.8)
  const beams=cos(42*atan2(y,x*.42)+sin(p)*.4)
  let r=9+ring*(22+15*beams),g=5+ring*(4+4*beams),b=22+ring*(33+15*beams)
  const stitch=abs(y-1.42+.45*cos(x*.59+p))
  const corner=sat((side-17)/3)*pulse((side-22)/7.6)
  const trail=corner*pulse(stitch/.74)
  const bars=corner*sat((2.1+2*cos(side*.82+2*p)+.9*sin(side*1.6+p*4))-abs(y-1.45))*((x+31.5)%2)
  r+=trail*186+bars*100;g+=trail*84+bars*16;b+=trail*71+bars*72
  const outline=sat(1.33-abs(rim+.44))*sat((19.5-side)/1.5)
  const depth=1-sat(abs(rim)/3)
  r+=outline*(172+55*cos(p+x*.32))+17*depth;g+=outline*84;b+=outline*92
  if(open>0){
   const white=sat(.49+rim*.18)*(.68+.32*cos(.13*x-.5))
   let R=175*white,G=200*white,B=252*white
   const iris=sat(6.88-d),thick=sat(6.19-d)
   const rays=sin(14*a+.7*cos(d*.66+p))+cos(21*a-.64*d+p)*.42
   const shell=(.74+.28*rays)*thick*(.7+.3*sin(a))
   const fire=pulse((d-dilate-.7)/1.15)
   const pupil=sat(dilate+.38-d)
   const light=sat(.62+rim*.21)
   const hl=pulse((xx*.89+x*.11+2.42)/1.14)*pulse((y+2.34)/1.09)*1.6+
    .83*pulse((xx*.89+x*.11+1.12)/.65)*pulse((y+3.1)/.61)+.55*pulse((xx-2.14)/.83)*pulse((yy-1.91)/.75)
   const eye=[21+shell*(29+218*copper)+fire*42,17+shell*(214-72*copper)+fire*51,52+shell*(217-177*copper)+fire*75]
   const rgb=[R,G,B].map((v,j)=>light*(v+(eye[j]-v)*iris)*(1-pupil)+(j===2?18:7)*pupil+283*hl)
   r+=(rgb[0]-r)*open;g+=(rgb[1]-g)*open;b+=(rgb[2]-b)*open
  }
  const z=3*i
  f[z]=r;f[z+1]=g;f[z+2]=b
 }
 return f
}
