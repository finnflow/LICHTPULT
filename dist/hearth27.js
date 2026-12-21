'use strict'
// Ember bed, two charred logs, seven tongues of flame and rising sparks.
const hearth27=(()=>{
 const {sin,cos,abs,min,max,round,floor,PI}=Math
 const bands=[0x14040a,0x390913,0x6a1113,0xae2210,0xf1380b,0xff6a07,0xffa51e,0xffd24b,0xffef9c,0xfffce5]
 const garland=[0x0b201e,0x064537,0x148057,0x53c369]
 const lights=[0xf23237,0xffbb27,0xfbfff2,0xe3490e]
 const frac=x=>x-floor(x),noise=i=>frac(8324.9*sin(i*1.721+54.7))
 function fire(t){
  const u=(t-floor(t))*2*PI,f=new Uint8ClampedArray(3072)
  function put(x,y,color){
   if(x<0||x>63||y<0||y>15)return
   const i=(x+64*y)*3
   f[i]=color>>16;f[i+1]=(color>>8)&255;f[i+2]=color&255
  }
  for(let y=0;y<16;y++)for(let x=0;x<64;x++){
   const h=13-y,edge=min(x,63-x)
   if(edge<17||y<2||y===15){
    const seam=(x+(y%6<3?0:4))%9===0||!(y%3)
    const v=noise(floor((x+(y%6<3?0:4))/9)+55*floor(y/3))+.29*sin(4*u+x*.2)
    put(x,y,seam?0x160811:v<.4?0x360e19:v<.75?0x46121b:0x5d1b19)
    if(edge===16||edge===17||y===1&&edge>=16||y===15)put(x,y,0x9a3719)
    continue
   }
   const dx=x-31.5
   let heat=.08+.2*(1-abs(dx)/14)+.07*sin(3*u-x)
   for(let k=0;k<7;k++){
    const p=(3+k%3)*u+k*2.35
    const height=6+3.1*cos(k*1.98)+1.55*sin(p)+1.2*sin(2*u+k)
    const bend=(1.34*sin(p-.55*h)+1.12*sin(2*u+k))*(.33+.108*h)
    const d=abs(dx+10.5-3.5*k+bend)
    const q=1-h/height
    heat=max(heat,.36+.82*q-d/(2.2+2.7*max(q,0)))
   }
   let level=round(max(0,min(9,8.5*heat)))
   if(y>11)level=3+floor(5*noise(x+2*y)*(.73+.27*cos(u*5+x)))
   for(const side of [-1,1]){
    const log=y-(12.4+side*.12*dx)
    if(dx*side> -10&&dx*side<12&&abs(log)<1.02)
     level=log<-.42?6:noise(x*side+5*y)<.22?4:0
   }
   put(x,y,bands[level])
  }
  for(let k=0;k<8;k++){
   const age=frac(t*(k%2+1)+noise(k))
   const x=round(21+21*noise(k+36)+1.4*sin(3*u+k))
   if(age<.88)put(x,round(10-age*9),bands[round(8-age*4)])
  }
  for(let side of [-1,1]){
   const place=(x,y,c)=>put(side<0?x:63-x,y,c)
   // A woollen stocking with a folded cuff, a gold star and a white toe.
   const stocking=[' WWWWWWW ',' WWWWWWW ','  RRRRD  ','  RRYRD  ','  RYYYD  ','  RRYRDD ','  RRRRRWW',' ERRRRRWW',' DDDDDDD ']
   for(let y=0;y<stocking.length;y++)for(let x=0;x<9;x++){
    const c=stocking[y][x]
    if(c!==' ')place(3+x,4+y,{W:0xffe6bd,R:0xe60e29,D:0x8c0924,Y:0xffba39,E:0xff6766}[c])
   }
   for(let x=0;x<19;x++){
    const y=round(.3+1.6*sin(x*.195))
    place(x,y,garland[x%3])
    place(x,y+1,garland[1+x%2])
    if(x%2===0)place(x,y+2,garland[1])
    if(x%4===1)place(x,y+1,lights[(x>>2)%4])
    if(x%4===1&&cos(2*u+x*1.4+side)>.8)place(x,y+1,0xffffba)
   }
  }
  return f
 }
 return {name:'Kaminfeuer',beats:16,poster:.15,draw:fire,source:'hearth27',detail:'Ein Holzfeuer unter Tannenzweigen. Funken steigen zwischen zwei roten Weihnachtsstrümpfen auf.'}
})()
