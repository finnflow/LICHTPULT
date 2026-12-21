'use strict'
function kinetic24(n,t){
 t-=Math.floor(t)
 const {abs,sin,cos,min,max,hypot,floor,round,exp,PI,sqrt}=Math
 const p=2*PI*t,step=floor(t*8),local=t*8-step
 const sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
 const bell=x=>exp(-x*x),f=new Uint8ClampedArray(3072)
 const hit=bell(min(local,1-local)/.25)
 if(n===0){
  // Hartmetall. Two hand-cut faces, perimeter bevels and a recessed acid inlay.
  const key=[0,.63,-.44,1.3,PI,PI-.69,PI+.44,PI+1.94,2*PI]
  const angle=key[step]+(key[step+1]-key[step])*smooth((local-.15)/.85)
  const pitch=.17*cos(p*2)+.085*sin(p*3),roll=.063*sin(p*3)
  const cx=cos(pitch),sx=sin(pitch),cy=cos(angle),sy=sin(angle),cz=cos(roll),sz=sin(roll)
  const zoom=(.94+.055*hit)/(1+.22*abs(sy))
  const rotate=(x,y,z)=>{
   const a=x*cy+z*sy,b=z*cy-x*sy,d=y*cx-b*sx
   return [a*cz-d*sz,d*cz+a*sz,b*cx+y*sx]
  }
  const point=([x,y],z)=>{
   const [u,v,w]=rotate(x,y,z),k=zoom*66/(66-w)
   return [96+3.45*k*u,25+2.55*k*v,w]
  }
  const edge=[[-14,6],[-14,-5],[-12,-7],[-8.5,-7],[0,-.8],[8.5,-7],[12,-7],[14,-5],[14,6],[9,6],[9,-.85],[0,5.7],[-9,-.85],[-9,6]]
  const face=[[-13,5],[-13,-4.6],[-11.6,-6],[-8.8,-6],[0,.43],[8.8,-6],[11.6,-6],[13,-4.6],[13,5],[10,5],[10,-2.8],[0,4.4],[-10,-2.8],[-10,5]]
  const depth=new Float32Array(9216).fill(-100),shade=new Float32Array(9216),lime=new Uint8Array(9216)
  function tri(a,b,c,l,ink){
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],area=dx*ey-dy*ex
   if(abs(area)<.001)return
   const x0=max(0,floor(min(a[0],b[0],c[0]))),x1=min(191,max(a[0],b[0],c[0]))
   const y0=max(0,floor(min(a[1],b[1],c[1]))),y1=min(47,max(a[1],b[1],c[1]))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=x+.5-a[0],v=y+.5-a[1],r=(u*ey-v*ex)/area,s=(v*dx-u*dy)/area
    if(r<0||s<0||r+s>1)continue
    const z=a[2]+r*(b[2]-a[2])+s*(c[2]-a[2]),i=x+192*y
    if(z<depth[i])continue
    depth[i]=z
    const sweep=bell((x+y*.6-106-92*sin(p*2+.19))/29)
    shade[i]=sat(l+.31*sweep+.09*cos(.16*y+p*3))
    lime[i]=ink
   }
  }
  for(const s of [-1,1]){
   const A=face.map(q=>point(q,s*3.48)),B=edge.map(q=>point(q,s*2.35)),C=edge.map(q=>point(q,s*.78)),D=edge.map(q=>point(q,0))
   const wide=.45+.46*abs(cy)+.06*sin(p*3)
   const mirror=[8,7,6,5,4,3,2,1,0,13,12,11,10,9]
   for(const [a,b,c] of [[0,1,13],[1,12,13],[1,2,12],[2,3,12],[3,4,12],[4,11,12]]){
    tri(A[a],A[b],A[c],wide,0)
    tri(A[mirror[a]],A[mirror[b]],A[mirror[c]],wide,0)
   }
   for(let i=0;i<14;i++){
    const j=(i+1)%14,dx=edge[j][0]-edge[i][0],dy=edge[j][1]-edge[i][1],q=hypot(dx,dy)
    const [u,v,w]=rotate(dy/q,-dx/q,0)
    const keyLight=.46*u-.61*v+.58*w
    const rim=.49+.46*keyLight+.16*sin(p*2+i)
    const wall=.21+.28*keyLight
    tri(A[i],A[j],B[j],rim,i===12||i===9||i===4||i===3)
    tri(A[i],B[i],B[j],rim,i===12||i===9||i===4||i===3)
    tri(B[i],B[j],C[j],wall,0);tri(B[i],C[i],C[j],wall,0)
    tri(C[i],C[j],D[j],.9,1);tri(C[i],D[i],D[j],.9,1)
   }
  }
  // Opposed ratchets slide in as the emblem turns edge-on.
  for(let y=0;y<16;y++)for(let x=0;x<64;x++){
   let metal=0,acid=0
   for(let j=0;j<3;j++)for(let k=0;k<3;k++){
    const i=192*(3*y+j)+3*x+k
    if(lime[i])acid+=shade[i]
    else metal+=shade[i]
   }
   const a=abs(x-31.5),b=abs(y-7.5)
   const d=a-9-12.5*abs(cy)+b*.55-1.4*(1-hit)
   if(d>=0&&b<5&&d<1.6)acid+=7
   if(d>3&&b<3&&d<5)metal+=3
   if(b<1&&d>6)acid+=3.8
   const gain=1/sqrt(max(1,9*(metal+acid)))
   f.set([255*(metal+.78*acid)*gain,255*(metal+acid)*gain,255*(metal*1.065+acid*.1)*gain],(x+y*64)*3)
  }
 }else{
  // Ultraviolett. Perspective samples of a travelling height field.
  // Pixel-hinted 5×7 logo. One column of air separates every glyph.
  const glyphs=[[17,27,21,21,17,17,17],[14,17,17,31,17,17,17],
   [16,16,16,16,16,16,31],[14,17,17,17,17,17,14],[30,17,17,17,17,17,30],
   [1,1,1,1,1,1,1],[15,16,16,16,16,16,15]]
  const drop=bell((t-.5)/.086),amp=.67+.13*hit+.42*drop
  const energy=new Float32Array(1024),warmth=new Float32Array(1024)
  for(let j=0;j<10;j++){
   const z=(j+((t*8)%1))/10,scale=.51+.93*z
   for(let i=-43;i<=43;i++){
    const x=31.5+i*2.15*scale+1.9*sin(p-z*4)
    if(x<-.5||x>63.5)continue
    const side=smooth((abs(x-31.5)-15)/11)
    const ph=x*.34+p*2-4.9*z
    const ridge=(.55+.45*cos(ph+p-1.5*sin(z*7-p)))**2
    const wave=sin(p*3-z*7+x*.18)+.53*cos(p*2+x*.36+z*6)
    const crest=side*(4+5.25*ridge)+2.5*drop*bell((abs(x-31.5)-z*20)/5)
    const y=10.4+6.6*z-amp*(crest+wave*1.68)
    const intensity=(.62+.45*z+.19*ridge+.15*hit+.42*drop*bell((abs(x-31.5)-17)/11))*smooth(min(z,1-z)*9)
    for(let b=max(0,floor(y));b<=min(15,y+1);b++)for(let a=max(0,floor(x));a<=min(63,x+1);a++){
     const l=intensity*sat(1.04-hypot(x-a,y-b)),k=b*64+a
     if(l<energy[k])continue
     energy[k]=l;warmth[k]=.5+.5*cos(ph+p-z*4)
    }
   }
  }
  for(let i=0;i<1024;i++){
   const k=i*3,e=energy[i],w=warmth[i],x=i%64,y=i>>6
   if(y<9&&x>11&&x<52)continue
   else if(e>0)f.set([255*e*(.6+.8*w),195*e**2,255*e**.72*1.25],k)
  }
  let start=14
  for(const rows of glyphs){
   const width=rows[0]===1?1:5
   for(let j=0;j<7;j++)for(let i=0;i<width;i++)if(rows[j]&(1<<i)){
    const x=start+width-1-i,l=.86+.14*cos(p*2-x*.15)
    f.set([240*l,221*l,255],((j+1)*64+x)*3)
   }
   start+=width+1
  }
 }
 return f
}
