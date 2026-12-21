function eule42(u){
 // Moonlit spruce ridge. A fixed palette keeps stars, sky and bark stable.
 const tau=Math.PI*2,t=tau*(u-Math.floor(u)),sin=Math.sin,cos=Math.cos
 const pal=[0x000000,0x060b24,0x0e1e46,0x1e3969,0x265c99,0x77bad7,0xffefd2,
  0x471f30,0x8a402f,0xc57c43,0xffd790,0x170c1c,0xff9f22,0xffe447,0xf4ff86,0x547e34]
 const pixels=new Uint8Array(1024)
 const dot=(x,y,c)=>{if(x>=0&&x<64&&y>=0&&y<16)pixels[64*y+x]=c}
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  const r=Math.hypot(x-11,y-4.7)
  let c=y<6?2:3
  if(r<9)c=Math.max(c,3)
  if(r<5.4)c=4
  if(r<3.7)c=5
  if(r<3.28)c=6
  // Thin wisps drift across the base of the moon.
  const cloud=(x+38.5-32*t/tau)%32
  if((y===7&&cloud<8)||(y===6&&cloud>=1&&cloud<4)||(y===8&&cloud>=8&&cloud<12))c=Math.max(2,c-1)
  if(y>10+1.3*sin(x*.32)+.9*cos(x*.64))c=2
  if(y>13.5+1.4*cos(x*.59))c=1
  dot(x,y,c)
 }
 for(const [x,y] of [[4,2],[8,1],[16,3],[19,1],[24,3],[44,1],[46,3],[50,1],[55,4],[62,0]])dot(x,y,5)
 function spruce(x,y,w,c){
  const twig=[0,0,1,1,2,1,2,3,2,3,4,2,3,4,5,3,5,6]
  for(let j=0;j+y<16;j++){
   const r=Math.min(w,twig[j])
   for(let i=-r;i<=r;i++)dot(x+i,j+y,c)
  }
 }
 for(const [x,y,w] of [[6,6,3],[11,10,2],[15,9,2],[22,9,2],[25,8,2],[44,10,2],[51,8,2],[55,5,4],[62,0,4]])spruce(x,y,w,1)
 for(const [x,y,w] of [[1,-1,6],[8,10,3],[13,12,2],[58,3,5],[63,0,4]])spruce(x,y,w,0)
 // A crooked bough, edged in moonlight.
 for(let x=16;x<64;x++){
  const y=Math.round(13.45+.40*cos(x*.3)+.86*Math.max(0,1-Math.abs(x-34)/10)-.14*Math.max(0,x-45)-.21*Math.max(0,x-54)+.28*Math.max(0,22-x))
  dot(x,y,x%13<6?3:7)
  for(let i=1;i<=1+Math.floor((x-10)/13);i++)dot(x,y+i,0)
 }
 for(let j=0;j<5;j++){
  dot(47+j,12-j,0);dot(48+j,12-j,0);dot(47+j,11-j,2)
  dot(23-j,13-Math.floor(j*.7),0)
 }
 const cx=34
 for(let y=7;y<=13;y++)for(let x=-6;x<=6;x++){
  const r=Math.abs(x)
  if(r>5||y===13&&r>3)continue
  let c=r===5?0:r>=3?7:9
  if(r===4&&y%2===0)c=9
  if(r<3&&y>9)c=(r+y)%3===0?8:10
  dot(cx+x,y,c)
 }
 for(const d of [-1,1])for(let i=1;i<=3;i++)dot(cx+d*i,13,i===2?8:12)
 // Rotate the mask, brow and eyes around the rounded head.
 const yaw=.91*Math.tanh(1.37*sin(t-.20))-.11*sin(t*3+.4)
 const blink=q=>Math.max(0,1-Math.abs(q)/.17)
 const open=1-Math.max(blink(t-.78),blink(t-3.98))
 const tilt=.079*sin(t*2+.48)+.018*sin(t+.15)
 const sight=.34*sin(t*3+.8)+.09*yaw
 function face(x,y,base){
  const a=Math.abs(x-.81*yaw)*(1+.066*yaw*yaw),ey=y-x*tilt
  const tuft=y<=3.4&&a>=5&&a<=8.65&&y>=7.95-a
  const rad=9.35-((ey-4.5)**2)*.158
  if(!tuft&&(ey<.91||ey>9.2||a>rad))return base
  let c=a>rad-.6||ey<1.6||ey>8.6?11:7
  if(tuft)c=a>=7.66?9:8
  const dx=x-3.04*yaw,side=dx<0?-1:1
  const w=1-.19*yaw*side
  const h=(dx-side*(3.74-.57*yaw*yaw))/w
  const rx=Math.abs(h),ry=ey-5.0
  const disk=Math.sqrt(h*h+(ry*1.1)**2)
  if(ey>1.3&&a<rad-.45){
   if(disk<3.93)c=8
   if(disk<3.56)c=x<0?10:9
   if(ey>4.5&&disk<3.51)c=10
   if(disk<3.15)c=11
   const brow=2.15-.27*side*h
   if(Math.abs(ey-brow)<.72&&rx<3.35)c=10
   if(disk<2.51){
    const lens=Math.hypot(h,ry/Math.max(.06,open))
    c=lens<2.4?(ry<-.4?12:13):11
    if(lens<2.36&&Math.hypot(h-sight,ry)<1.19)c=11
    if(open<.4)c=Math.abs(ry-.24+.08*h*h)<.58?11:8
   }
   if(Math.abs(dx)<1.04&&ey>4.5)c=7
   if(Math.abs(dx-.52*yaw)<1.25-.27*(ey-5.9)&&ey>6.05&&ey<8.95)c=12
  }
  return c
 }
 for(let y=0;y<=9;y++)for(let x=-10;x<=10;x++){
  const base=pixels[64*y+cx+x]
  let r=0,g=0,b=0
  for(let j=0;j<9;j++){
   const k=pal[face(x+(j%3-1)*.233,y+(Math.floor(j/3)-1)*.233,base)]
   r+=k>>16;g+=(k>>8)&255;b+=k&255
  }
  let best=Infinity,index=0
  for(const n of [base,0,7,8,9,10,11,12,13]){
   const k=pal[n]
   const m=(r-9*(k>>16))**2+(g-9*((k>>8)&255))**2+(b-9*(k&255))**2
   if(m<best){best=m;index=n}
  }
  const p=face(x,y,base)
  dot(cx+x,y,p===13||p===11||p===10?p:index)
 }
 // Anchor each catchlight to its pupil at LED resolution.
 if(open>.52)for(const d of [-1,1]){
  const x=3.04*yaw+d*(3.74-.57*yaw*yaw)+sight*(1-.19*yaw*d)
  const px=cx+Math.floor(x),py=Math.floor(5.02+x*tilt)
  dot(px,py,0);dot(px+1,py,0)
  dot(px,py+1,0);dot(px+1,py+1,0)
  if(open>.74)dot(px,py-1,6)
 }
 // Four wandering lights between the trees.
 for(const [ox,oy,r,phase] of [[19,5.1,2.6,0],[20,9,2.8,2.4],[48,6.6,2.8,3.8],[53,3.7,2.6,.7]]){
  const px=ox+r*cos(t+phase)+.7*sin(4*t+phase),py=oy+2.25*sin(2*t+phase)+.46*cos(5*t-phase)
  const level=.77+.23*sin(4*t+phase)
  for(let y=Math.floor(py)-1;y<py+1.5;y++)for(let x=Math.floor(px)-1;x<px+1.5;x++){
   const light=level/(1+(px-x)**2+(py-y)**2)
   if(light>.48)dot(x,y,15)
  }
  dot(Math.round(px),Math.round(py),level>.67?14:15)
 }
 return Uint8ClampedArray.from({length:3072},(_,i)=>pal[pixels[Math.floor(i/3)]]>>(16-i%3*8)&255)
}
