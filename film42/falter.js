function falter42(u){
 // Midnight meadow. The same hand-drawn wing is folded about two hinges.
 const tau=Math.PI*2,t=tau*(u-Math.floor(u)),sin=Math.sin,cos=Math.cos
 const palette=[0x000000,0x070b21,0x191437,0x372051,0x672b56,0xb94065,0xff8167,0xffd06a,
  0xaa7448,0x0b2548,0x0d5092,0x117dbe,0x00bfe0,0x1af4eb,0x9dffe5,0xfff6cf]
 const out=new Uint8ClampedArray(3072)
 const dot=(x,y,n)=>{
  x=Math.round(x);y=Math.round(y)
  if(x<0||x>=64||y<0||y>=16)return
  const i=3*(64*y+x),c=palette[n]
  out[i]=c>>16;out[i+1]=(c>>8)&255;out[i+2]=c&255
 }
 for(let x=0;x<64;x++)for(let y=0;y<16;y++){
  let c=y<3?1:y<9?2:3
  if(y>11+.6*cos(x*.5)+1.2*sin(x*.28))c=2
  if(y>14+sin(x*.48))c=1
  dot(x,y,c)
 }
 for(const [x,y] of [[2,2],[9,4],[20,1],[42,3],[56,1],[60,5]])dot(x,y,4)
 for(const side of [-1,1]){
  const plot=(x,y,c)=>dot(side<0?x:63-x,y,c)
  for(const [x,h,d] of [[1,9,3],[3,6,2],[7,4,0],[12,3,2],[16,2,-1]]){
   for(let j=0;j<h;j++)plot(x+d*j/h,15-j,0)
  }
  for(const [x,y] of [[7,9],[13,12]]){
   const h=y+side
   for(let j=h;j<16;j++)plot(x-(j-h)*.31,j,0)
   plot(x-2,h+2,1);plot(x+1,h+3,1)
   plot(x-2,h,4);plot(x+2,h,4)
   plot(x-1,h-1,5);plot(x+1,h-1,5)
   plot(x-1,h,6);plot(x+1,h,6);plot(x,h,7)
   plot(x,h+1,4)
  }
 }
 const cx=31.5+2.35*sin(t-.4)+.44*sin(3*t)
 const cy=7.94+.34*sin(2*t+.2)
 // Pollen drifting away from the two flowers in slow, looping eddies.
 for(let i=0;i<10;i++){
  const p=(t/tau+i*.2)%1,side=i<5?-1:1
  const x=31.5+side*(21.2-6.1*p+1.6*cos(t*2+2.2*i))
  const y=10+side-8.8*p+1.35*sin(t*3+i*1.1)
  const glow=sin(Math.PI*p)*(.78+.22*sin(t*5-i*2.7))
  if(glow>.12)dot(x,y,glow>.68?7:glow>.35?8:4)
 }
 const wing=[
  '',
  '           00ff0',
  '         00ecb90',
  '       00eddb9f0',
  '     00eddd9cc0',
  '    0eddc9cdc90',
  '  0cddd9ccdbf0',
  ' 0ccc9dccca00',
  ' 0bb9bbba00',
  ' 0acc9cdc90',
  ' 0cdd9ddcb0',
  ' 0bced9cbc0',
  '  0cd9d9f0',
  '   00aba0',
  '     00 0',
  '        0'
 ]
 const pulse=3*t+.39*sin(2*t+.34)+.10*sin(5*t)+.18
 const angle=.165+1.075*((1-cos(pulse))*.5)**1.12
 const yaw=.065*sin(t*2-.5)
 const tilt=.074*sin(t*2+.66)+.014*cos(t*3),ca=cos(tilt),sa=sin(tilt)
  // Quantize only the moving edges onto the existing eight-colour light ramp.
 const shade=[0,0,0,0,0,0,0,0,0,30,64,107,156,190,224,359]
 const light=[0,9,10,11,12,13,14,15]
 for(const side of [-1,1]){
  const lift=sin(angle),spread=cos(angle)+side*yaw*lift
  for(let x=13;x<52;x++)for(let y=0;y<16;y++){
   let luma=0,n=0
   for(let i=0;i<9;i++){
    const a=x-cx+(i%3-1)*.245,b=y-cy+(Math.floor(i/3)-1)*.245
    const dx=side*(ca*a+sa*b),dy=ca*b-sa*a
    if(dx<=0)continue
    const w=dx/(spread+dx*lift/162)
    const h=7.88+dy*(1-w*lift/162)/(.955-.09*lift)+w*lift*.04
    const p=wing[Math.round(h)]?.[Math.round(w)]
    if(!p||p===' ')continue
    const c=parseInt(p,16)
    const sheen=sin(2*t+.43*w-.29*h)
    const gloss=c>=11&&c<=14?1+.205*Math.max(0,sheen)-.175*lift*(.5-.5*sheen):1
    luma+=shade[c]*gloss
    n++
   }
   if(!n)continue
   const c=light[Math.min(7,Math.round(luma/315))]
   if(n>=4||c)dot(x,y,c)
  }
 }
 for(const side of [-1,1]){
  for(let j=0;j<4;j++)dot(cx+side*(.4+j*.7)+sa*(3+j),cy-3-j,10)
  dot(cx+side*2.9+sa*6,cy-6.6,7)
 }
 for(let j=-4;j<=5;j++)dot(cx-sa*j,cy+j,j===-4?7:j<=0?8:j%2===0?10:9)
 dot(cx-1+3*sa,cy-3,0);dot(cx+1+3*sa,cy-3,0)
 return out
}
