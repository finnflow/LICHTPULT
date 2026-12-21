// The first two beats are a portrait. The same face stays on the shoulders
// while the camera pulls back. Positions are in sign pixels, centres at n+.5.
function dj44(t){
 const {abs,PI,sin,cos,min,max,hypot,exp,floor,atan2}=Math
 const k=4,W=64*k,H=16*k,raw=new Uint32Array(W*H),out=new Uint8ClampedArray(3072)
 const cl=x=>min(1,max(0,x)),s=x=>(x=cl(x),x*x*(3-2*x)),mix=(a,b,u)=>a+(b-a)*u
 const pulse=exp(-5*(t%1)),pull=s((t-1.6)/1.35),spin=t*PI*1.22
 function fill(x,y,w,h,c){for(let j=max(0,Math.round(y*k));j<min(H,Math.round((y+h)*k));j++)raw.fill(c,j*W+max(0,min(W,Math.round(x*k))),j*W+max(0,min(W,Math.round((x+w)*k))))}
 function oval(x,y,r,h,c){
  if(r<=0||h<=0)return
  for(let j=max(0,floor((y-h)*k));j<min(H,(y+h)*k);j++){
   const v=((j+.5)/k-y)/h,d=r*Math.sqrt(max(0,1-v*v))
   fill(x-d,j/k,2*d,1/k,c)
  }
 }
 function line(x,y,a,b,w,c){
  const n=Math.ceil(hypot(a-x,b-y)*3)
  for(let i=0;i<=n;i++)oval(mix(x,a,i/(n||1)),mix(y,b,i/(n||1)),w,w,c)
 }
 const ice=0xcbf8ff,blue=0x40bfff,amber=0xffac55,hot=0xffeff0,night=0x080d20,pink=0xf73875
 const ink={B:0x2353a2,E:0x081329,H:0x829ebb,S:ice,C:blue,T:0x31759f,F:0xca805a,J:0xffbd8f,A:0x76454b,K:0x503948,R:0xb63357,G:0x7890a0,W:hot}
 const face=[
 '......HHSSHH....','...HSSHHHHHHHC..','..CHHHHTTTTTHHC.','.CHTTTTTAFFAJFT.',
 '.CTTTKAFFFJJJJC.','.BTTAKAAFAAFAJA.','CBTSSSTAJTSSSTTB','CBSEEESSSSEEESBC',
 'CTSEWBSFASSEWSSC','CTSEETSAJHSEESBC','CBTSSSTAFFSSSTTB','.BCTTKAGGJHFATB.',
 '...CTTHHHHGHGT..','....CTGAAGAGH...','.....CHGHHHH....','......THHST.....']
 // Club lights recede as the decks come into view.
 for(let i=0;i<20;i++){
  const side=i%2?1:-1,x=32+side*(11+i*1.13+sin(.62*t+i)*2),y=8+6*sin(8*i+t*.48)
  const r=(.35+.68*(.5+.5*sin(i+2.7*t))+.22*pulse)*(1-.4*pull)
  oval(x,y,r,r,[0xa12778,0x11499c,0x1580a2,0x703797,0xa86125][i%5])
 }
 const z=1-.5*pull,nod=(.5-.5*cos(t*PI*2))*(.06+.69*pull)
 const head=32+(.06+1.89*pull)*sin(PI*t*.57)-1.9*s((t-7)/1.7)+3.6*s((t-9)/1.4)
 const top=nod+.15*pull,shoulder=top+17.6*z
 for(const a of [-1,1]){
  const X=head+a*7.8*z,Y=top+19*z
  line(head,shoulder,X,Y,3.8*z,0x20477a)
  line(head,shoulder+.65,X,Y+.65,3.35*z,0x162343)
  line(head+a*2*z,shoulder-1*z,head+a*4.5*z,shoulder+4*z,.8*z,a<0?blue:0xa9477a)
  if(pull>.12){
   const h=pull*.96
   for(let j=0;j<4;j++){
    const u=32+a*(22+j*2.7),v=(3+2.5*sin(t*2.5+j*1.1+a)+pulse*2)*h
    fill(u,10.6-v,1.1,v,a>0?0x147695:0x982652)
    fill(u,10.2-v,1.1,.88,a>0?blue:pink)
   }
  }
 }
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  let col=ink[face[y][x]]
  if(y===8&&t>1.09&&t<1.22&&x!==2&&x!==6&&x!==9&&x!==13)col=ink.E
  if(x===10&&y===8)col=ink.E
  if(y===8&&x===12)col=ink.B
  if(y===8&&x===11)col=ink.W
  if(col)fill(head+(x-8)*z,top+y*z,z,z,col)
 }
 if(pull<.92){
  const a=cl((t-.18)*.96)
  if(a<1&&a>0)for(let y=6;y<11;y++){
   const x=1+15*a-(y-8)*.58
   if((x>2&&x<7)||(x>9&&x<14))fill(head+(x-8)*z,top+y*z,.64*z,z,ice)
  }
 }
 const lift=s((t-7.6)/1.45),release=cl((t-9.05)/2.95),arc=s(release*1.58)
 const R=8.9/(1-.901*release**2),xD=49-4.1*lift-12.9*arc,yD=12.8-7.25*lift+2.45*arc-1.05*sin(PI*release)
 const radiusY=R*(.286+.17*lift+.54*s(release*1.55))
 function vinyl(x,y,rx,ry,angle,right){
  const rim=right?blue:pink,glint=right?ice:hot
  oval(x,y+.58,rx+.14,ry+.12,right?0x145998:0x802142)
  oval(x,y,rx,ry,rim)
  oval(x,y,rx*.93,ry*.80,night)
  for(let j=0;j<k*16;j++)for(let i=0;i<k*64;i++){
   const dx=((i+.5)/k-x)/rx,dy=((j+.5)/k-y)/ry,d2=dx*dx+dy*dy
   if(d2>.87||d2<.043)continue
   const d=Math.sqrt(d2),p=atan2(dy,dx)
   const f=abs(cos(p+.74+.25*sin(angle))),shine=abs(cos(p-angle))
   raw[j*W+i]=shine>.985&&d>.77?glint:f>.978?(right?0x4997cb:0xba4967):f>.93||abs(d-.66)<.042||abs(d-.42)<.025?(right?0x143571:0x622143):night
  }
  oval(x,y,rx*.29,ry*.315,amber)
  oval(x+rx*.078*cos(angle),y+ry*.078*sin(angle),rx*.165,ry*.17,hot)
  oval(x,y,rx*.055,ry*.067,night)
 }
 if(pull>.06){
  const dy=8*(1-pull)
  fill(2,10.7+dy,60,6,0x233663);fill(2,11.4+dy,60,5,night)
  for(let a of [-1,1]){
   const x=32+a*17,y=12.8+dy
   oval(x,y,9.3,2.95,0x657996);oval(x,y,8.85,2.4,0x151838)
   if(a<0)vinyl(x,y,8.9,2.56,spin+1.5*sin(t*PI*2),false)
   line(x+10.2*a,y-2.7,x+5.25*a,y-.36,.52,ice)
   for(let j=0;j<3;j++){
    const u=32+a*(1.9+j*2.05),v=11.2+dy
    fill(u-.65,v,1.3,4,0x334067)
    fill(u-.65,v+(1.45+1.4*sin(j+a*t*3)),1.3,1,j===1?amber:ice)
   }
   fill(x+10*a,y+1,.95,1.05,a<0?pink:blue)
  }
  for(const a of [-1,1]){
   const reach=a>0?s((t-6.57)/.99)*(1-s((t-9.58)/1.55)):1-.74*s((t-7.7)/1.5)
   const tx=a>0?mix(35+2*sin(PI*t),xD-6.7,reach):mix(29,18+sin(t*PI*2)*2.25,reach)
   const ty=a>0?mix(12.1+sin(t*PI),yD-1.4,reach)+dy:11.55+sin(t*PI*2)*.62+dy
   const ex=mix(head,tx,.62)+a*1.1,ey=min(ty-1,8.4+sin(t*3+a)*.76+dy)
   line(head+a*3.6,shoulder,ex,ey,1.29,a<0?0x319cde:0x8a66dc)
   line(head+a*3.6,shoulder+.43,ex,ey+.48,.87,0x173368)
   line(ex,ey+.18,tx,ty,.91,0xde8f69)
   oval(tx,ty,1.62,1.02,0xffcf9a)
   line(tx,ty,tx+a*1.6,ty+.58,.46,hot)
  }
  if(release>.06)for(let j=1;j<=6;j++)for(let a of [-1,1]){
   const x=32+a*(10+((j*5+t*12)%22)),y=7.6+(j-3.5)*2.85
   line(x,y,x+a*4*release,y+.44*(j-3),.4,j%2?blue:ice)
  }
  vinyl(xD,yD+dy,R,radiusY,spin+6.6*lift+19*release,true)
  if(lift>.08&&release<.13)oval(xD-R*.9,yD-1,1.38,.75,0xffcc98)
 }
 for(let i=0;i<1024;i++){
  let r=0,g=0,b=0
  for(let j=0;j<k;j++)for(let l=0;l<k;l++){
   const c=raw[((i>>6)*k+j)*W+(i%64)*k+l]
   r+=c>>16;g+=c>>8&255;b+=c&255
  }
  out[3*i]=r/16;out[3*i+1]=g/16;out[3*i+2]=b/16
 }
 return out
}
// One sixth of a beat per glyph. The centre hole of the record sends a
// shockwave outwards on contact. Its leading edge becomes a pair of rails.
function word44(t,mode=0){
 const {abs,sin,cos,PI,exp,floor,hypot,min,max}=Math
 const {light,add,line,finish,frac,gauss,kick,hat,cyan,ice,flame,gold,pink,iris,phase,s}=stage44(t)
 const time=mode===0?t:4+t,accent=mode===1?cyan:gold,edge=mode===1?iris:cyan
 const burst=exp(-2.2*time)
 if(time<2){
  for(let y=0;y<16;y++)for(let x=0;x<64;x++){
   const r=hypot(x-31.5,y-7.5)
   add(x,y,gold,(gauss((r-5-32*time)/2.8)+gauss((r-4-21*time)/.84))*(1-s(time-.52)))
  }
 }
 for(let a of [-1,1]){
  const cy=a>0?14.5:1
  const extent=min(31,35*time)
  for(let j=0;j<=extent;j++){
   const v=gauss((j-34*phase)/3.2)
   add(a>0?32+j:31-j,Math.round(cy),edge,.19+.26*kick+v)
   add(a>0?31-j:32+j,Math.round(cy),accent,.16+.23*hat+gauss((j-31*(1-phase))/3))
  }
  for(let j=0;j<3;j++){
   const x=31.5+a*(27+j*2)
   const h=1.2+(4+j*.6)*(.32+.68*kick)+hat*sin(j+t*3)
   line(x,7.5-h,x,7.5+h,j===2?accent:edge,.82,.8)
  }
 }
 let X=7
 for(const [j,l] of [...'MALODIC'].entries()){
  const mask=sign44[l],a=time-j/6
  if(a>=-1e-5){
   const arrival=exp(-max(0,a)*9),h=min(1,max(.1,a*3.2))
   const shift=arrival*(j%2?2:-2)+(mode===1?.92*sin(t*PI-j*.64):0)
   const head=frac(t*.5)*74-5
   for(let y=0;y<9;y++)for(let x=0;x<mask[y].length;x++){
    if(mask[y][x]!=='1')continue
    const px=X+x,py=y+3+shift,u=floor(py),z=py-u
    const c=mode===2?(j%2?pink:cyan):mode===1?ice:gold
    const m=.64+.29*kick+.23*arrival+.17*cos(.32*y+j*.15+t*2)+.55*gauss((px+y*.5-head)/5)
    for(let i=0;i<=1;i++){
     const w=i?z:1-z
     add(px,u+i,c,w*m)
     add(px,u+i,ice,w*(arrival+.3*gauss((px+y*.5-head)/4)))
    }
   }
   if(a<.45)line(X,2,X+mask[0].length,2+11*h,ice,.8*(1-h))
  }
  X+=mask[0].length+1
 }
 return finish()
}
