'use strict'
// Fixed-width numerals drawn directly on the matrix. The clock face stays
// still while reflections and the two side ornaments loop independently.
function clockFrame25(hhmm,mat,t){
 const {abs,sin,cos,min,max,exp,PI,hypot,floor,round}=Math
 const fract=x=>x-floor(x),sat=x=>min(1,max(0,x)),bell=x=>exp(-x*x)
 const f=new Uint8ClampedArray(3072),p=t*2*PI
 const digits=[
  [0x3c,0x7e,0xe7,0xc3,0xc3,0xc3,0xc3,0xc3,0xc3,0xe7,0x7e,0x3c],
  [0x0c,0x1c,0x3c,0x6c,0x0c,0x0c,0x0c,0x0c,0x0c,0x0c,0x7e,0x7e],
  [0x7c,0xfe,0x87,0x03,0x03,0x0e,0x1c,0x38,0x70,0xe0,0xff,0xff],
  [0xfe,0xff,0x03,0x03,0x07,0x3e,0x3e,0x07,0x03,0x03,0xff,0xfe],
  [0x0e,0x1e,0x3e,0x76,0xe6,0xc6,0xc6,0xff,0xff,0x06,0x06,0x06],
  [0xff,0xff,0xc0,0xc0,0xfc,0xfe,0x07,0x03,0x03,0x07,0xfe,0xfc],
  [0x3e,0x7e,0xe0,0xc0,0xfc,0xfe,0xc7,0xc3,0xc3,0xe7,0x7e,0x3c],
  [0xff,0xff,0x03,0x07,0x06,0x0e,0x0c,0x1c,0x18,0x38,0x30,0x30],
  [0x3c,0x7e,0xe7,0xc3,0xe7,0x7e,0x7e,0xe7,0xc3,0xe7,0x7e,0x3c],
  [0x3c,0x7e,0xe7,0xc3,0xc3,0xe3,0x7f,0x3f,0x03,0x07,0x7e,0x7c]
 ]
 const ink=mat?
  [[0,0,0],[40,14,100],[146,62,254],[56,154,255],[62,248,241],[214,255,255]]:
  [[0,0,0],[101,34,11],[220,90,16],[255,168,45],[255,217,118],[255,255,228]]
 // Discrete intensities keep the full-frame GIF small and lossless.
 const palette=Array.from({length:64},(_,i)=>{
  const q=i*5/63,k=min(floor(q),4)
  return ink[k].map((v,j)=>round(v+(q-k)*(ink[k+1][j]-v)))
 })
 const buf=new Uint8Array(1024)
 function plot(x,y,v){
  if(x>=0&&x<64&&y>=0&&y<16){
   const k=y*64+x
   buf[k]=max(buf[k],round(63*sat(v)))
  }
 }
 const text=String(hhmm),sep=text.includes(':')
 const gap=sep?2:4,start=(64-text.replace(':','').length*8-(sep?2:0)-(text.length-1)*gap)/2
 let left=start
 for(const digit of text){
  if(digit===':'){
   for(const y of [4,5,10,11])for(let x=31;x<=32;x++)plot(x,y,.76+.21*cos(p*2+(y>7?PI:0)))
   left+=gap+2
   continue
  }
  for(let y=0;y<12;y++)for(let x=0;x<8;x++){
   if(!(digits[digit]?.[y]&(128>>x)))continue
   const u=left+x
   const shine=bell((u+.58*y-79*fract(t)+5)/5.5)
   const light=mat?.68+.19*cos(y*.24-.1)+.08*cos(4*p+u*.16):.61+.28*(1-y/11)+.04*cos(p*2+y*.41)
   plot(u,y+2,light+.3*shine)
  }
  left+=gap+8
 }
 for(const s of [-1,1]){
  const width=start-2,edge=x=>s<0?x:63-x
  if(mat){
   // Mirrored bands, with a bright moving crest on the leading edge.
   for(let x=0;x<width;x+=2){
    const u=x/width,surge=bell((fract(2*t-u*.42+.5)-.5)/.19)
    const h=1.1+2.2*(1+sin(2*p+u*5.4))+.7*sin(4*p+x*.17)+2.4*surge
    for(let y=0;y<8;y++){
     const v=(.48+.38*surge+.1*cos(p*2+y*.6))*sat(h-y)+.26*bell((y+.25-h)/.65)
     plot(edge(x),7-y,v);plot(edge(x),8+y,v)
    }
   }
  }else{
   // Each fountain consists of staggered arcs with short, fading tails.
   const rand=i=>fract(sin(53.8*i+47*s)*7432.15)
   function point(x,y,v){
    for(let j=floor(y);j<=y+1;j++)for(let k=floor(x);k<=x+1;k++){
     if(k>=0&&k<width)plot(edge(k),j,v*sat(1.13-hypot(x-k,y-j)))
    }
   }
   for(let i=0;i<width*2;i++){
    const u=fract(t+rand(i)),speed=rand(i+25)*1.6-.8,h=8+6*rand(i+74)
    for(let j=0;j<4;j++){
     const a=u-.024*j
     if(a<0)break
     const x=width*(.45+speed*a),y=15-4*h*a*(1-a)
     const glow=.78+.23*sin(3*p+i*72)+.16*cos(4*p+i)
     point(x,y,glow*(1-.27*j)*sat((1-u)*3))
    }
   }
   for(let i=0;i<3;i++){
    const v=bell((fract(t+i/3+.1*s)-.5)*7)
    const x=1+rand(45+i)*(width-3),y=1+rand(21+i)*7
    point(x,y,v*1.8)
    for(const d of [-1,1]){
     point(x+d,y,v*.88);point(x,y+d,v*.98)
     point(x,y+2*d,v*.41)
    }
   }
  }
 }
 for(let i=0;i<1024;i++)if(buf[i])f.set(palette[buf[i]],i*3)
 return f
}
