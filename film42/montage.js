'use strict'
// Chapter boundaries are shared. Five to nine frames either side carry a
// moving strand of light, so any order or a single repeated chapter joins.
// In the middle each cut follows a different shape. The two halves of the
// Kilimanjaro shot are already continuous and are never blended together.
function shots42(index,pair){
 const {max,min,sin,cos,abs,hypot,exp,PI}=Math
 const smooth=u=>(u=max(0,min(1,u)),u*u*(3-2*u))
 const glow=t=>exp(-t*t)
 function layer(n,j){return pair[n](((j+160)%160)/160)}
 function project(k){
  const c=k<160?0:1,inner=k-160,end=k>160?k-320:k
  const base=layer(c,k)
  if(abs(inner)<11&&index!==4){
   const b=layer(1-c,k)
   for(let p=0;p<1024;p++){
    const x=(p%64-31.5)/32,y=((p>>6)-7.5)/8
    const radius=hypot(x*.86,y*.52),t=inner/10
    let shape
    switch(index){
     case 0:shape=radius*1.86-1;break
     case 1:shape=.68*y+.16*cos(x*18)+.07*sin(x*43);break
     case 2:shape=abs(x)*1.62-.82+.13*y;break
     case 3:shape=1-radius*1.89;break
     case 5:shape=.84*x+.08*y;break
     case 6:shape=radius*1.85-.95+.12*sin(6*Math.atan2(y,x*2));break
     case 7:shape=-.63*y+.13*sin(x*6-1.6)+.08*cos(4*x);break
     default:shape=-.79*x+.17*sin(y*3)
    }
    const a=smooth(.5+(t-.74*shape)*1.9)
    const w=c?1-a:a
    for(let j=p*3;j<p*3+3;j++)base[j]+=(b[j]-base[j])*w
   }
  }else if(abs(end)<8){
   // Matching velocity, colour and position across all seams.
   const t=end/8
   for(let p=0;p<1024;p++){
    const x=p%64-31.5,y=(p>>6)-7.5
    const line=2.1*sin(x*.14-2*t)+.85*sin(x*.29+t)
    const halo=glow((y-line)/2),spot=glow((x-20*t)/9)
    const side=glow((x+15*t)/23)
    const power=halo*(.5+.45*spot+.2*side)
    const red=9+power*(117+119*spot)
    const green=6+power*(43+112*spot)
    const blue=24+power*(151-112*spot+60*side)
    const bias=.26*cos(.18*x+1.6*index)
    const w=1-smooth(abs(t)+bias*sin(abs(t)*PI))
    const z=3*p
    base[z]+=(red-base[z])*w;base[z+1]+=(green-base[z+1])*w;base[z+2]+=(blue-base[z+2])*w
   }
  }
  return base.map(v=>Math.round(v*.85))
 }
 return Array.from({length:320},(_,i)=>project(i))
}
