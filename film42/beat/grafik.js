'use strict'
// 36 bars of 4/4. The score is measured in beats, never wall-clock times.
const sign44={
 M:['1000001','1100011','1110111','1011101','1001001','1000001','1000001','1000001','1000001'],
 A:['0011100','0110110','1100011','1100011','1100011','1111111','1100011','1100011','1100011'],
 L:['110000','110000','110000','110000','110000','110000','110000','110000','111111'],
 O:['0111110','1100011','1100011','1100011','1100011','1100011','1100011','1100011','0111110'],
 D:['1111100','1100110','1100011','1100011','1100011','1100011','1100011','1100110','1111100'],
 I:['11','11','11','11','11','11','11','11','11'],
 C:['0111110','1100011','1100000','1100000','1100000','1100000','1100000','1100011','0111110']
}
function stage44(t){
 const {abs,sin,cos,min,max,hypot,floor,exp,PI}=Math
 const pixels=new Float32Array(3072)
 const cyan=[52,202,255],ice=[210,248,255],flame=[255,116,32],gold=[255,205,121],pink=[246,42,110],iris=[128,47,241]
 const frac=x=>x-floor(x),gauss=x=>exp(-x*x)
 const cl=x=>min(1,max(0,x)),s=x=>(x=cl(x),x*x*(3-2*x))
 const phase=frac(t),kick=exp(-5.65*phase),hat=gauss((phase-.51)*8),bar=floor(t/4)
 function add(x,y,col,a){
  if(x<0||x>=64||y<0||y>=16||a<=0)return
  const p=3*(x+64*y)
  pixels[p]+=col[0]*a;pixels[p+1]+=col[1]*a;pixels[p+2]+=col[2]*a
 }
 function light(x,y,col,gain=1,w=.93){
  const r=w*1.72
  for(let i=floor(x-r);i<=x+r;i++)for(let j=floor(y-r);j<=y+r;j++)
   add(i,j,col,exp(-((x-i)**2+(y-j)**2)/(w*w))*gain)
 }
 function line(x,y,X,Y,col,a=1,w=.73){
  const n=Math.max(1,Math.ceil(hypot(X-x,Y-y)*1.5))
  for(let k=0;k<=n;k++)light(x+(X-x)*k/n,y+(Y-y)*k/n,col,a*.55,w)
 }
 function finish(){return new Uint8ClampedArray(pixels)}
 return {pixels,cyan,ice,flame,gold,pink,iris,frac,gauss,cl,s,phase,kick,hat,bar,add,light,line,finish}
}
