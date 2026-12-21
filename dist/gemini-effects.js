'use strict'
// Shade only unlit pixels. A dark keyline keeps single-pixel lettering legible.
function decorate26(f,effect,t,a,b,power){
 if(!['stars','laser','wave'].includes(effect))return f
 const {sin,cos,abs,min,max,PI,exp}=Math,p=2*PI*(t-Math.floor(t))
 const ink=new Uint8Array(1024)
 for(let i=0;i<1024;i++)if(f[i*3]||f[i*3+1]||f[i*3+2]){
  for(let y=max(0,(i>>6)-1);y<=min(15,(i>>6)+1);y++)
   for(let x=max(0,(i&63)-1);x<=min(63,(i&63)+1);x++)ink[y*64+x]|=1
  ink[i]=3
 }
 function light(x,y,v,u){
  const i=y*64+x
  if(x<0||x>63||y<0||y>15||ink[i]===3||v<=0)return
  const k=power*min(1,v)*(ink[i] ? .13:1)
  for(let c=0;c<3;c++)f[i*3+c]=max(f[i*3+c],k*(b[c]+(a[c]-b[c])*u))
 }
 if(effect==='stars'){
  // Fixed points of light with slow, offset diffraction spikes.
  for(let i=0;i<28;i++){
   const x=[2,61,7,56][i]??(i*23+17)%64,y=[5,10,12,3][i]??(i*7+Math.floor(i/4))%16
   const h=(.5+.5*cos(p*(1+i%2)+i*2.39))**3
   light(x,y,.23+.77*h,.44+.56*h)
   if(i<14)for(const d of [-1,1]){
    light(x+d,y,.66*h,.4);light(x,y+d,.82*h,.55);light(x,y+2*d,.37*h*h,.18)
   }
  }
 }else if(effect==='laser'){
  for(let y=0;y<16;y++){
   const r=14-y,swivel=.34*sin(2*p)+.14*sin(p)
   for(let j=0;j<4;j++){
    const slope=.09+j*.57+swivel,center=2+r*slope
    for(let x=0;x<32;x++){
     const d=abs(x-center)/Math.sqrt(1+slope*slope)
     if(d>2.2)continue
     const v=(.77*exp(-d*d*2.75)+.16*exp(-d*d*.58))*(.77+.2*cos(3*p+j))
     const u=.1+.68*(y/15)**3+.18*(j%2)
     light(x,y,v,u);light(63-x,y,v,u)
    }
   }
  }
 }else{
  for(let x=0;x<64;x++){
   const q=2*PI*x/32-p
   for(let j=0;j<2;j++){
    const crest=.5+.5*cos(q+3*p+j)
    const h=10+3.45*sin(q+j*.75)+1.4*cos(q*2+p)+j
    for(let y=0;y<16;y++){
     const d=abs(y-h)
     light(x,y,(.88*exp(-2.2*d*d)+.18*exp(-.44*d*d))*(j ? .39 : .65+.35*crest),j ? .08 : .18+.76*crest)
    }
   }
  }
 }
 return f
}
