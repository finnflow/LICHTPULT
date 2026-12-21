'use strict'
// Two small rings of brushed gold, and a pair of silk trails. Phase is cyclic.
function wedding26(n,t){
 const {abs,sin,cos,PI,min,max,hypot,exp,floor,atan2}=Math
 const p=(t-floor(t))*2*PI,w=2*PI,frac=x=>x-floor(x),sat=x=>min(1,max(0,x))
 const bell=x=>exp(-x*x),f=new Float32Array(3072)
 const pearl=[255,251,225],gold=[255,167,47],rose=[255,47,94],ice=[200,241,255]
 function light(x,y,c,v){
  if(x<0||x>63||y<0||y>15||v<=.003)return
  const i=3*(y*64+x)
  for(let k=0;k<3;k++)f[i+k]+=c[k]*v
 }
 function dot(x,y,c,v,r=.75){
  const reach=2*r
  for(let j=max(0,Math.ceil(y-reach));j<=min(15,y+reach);j++)
   for(let i=max(0,Math.ceil(x-reach));i<=min(63,x+reach);i++)
    light(i,j,c,v*exp(-((x-i)**2+(y-j)**2)/(r*r)))
 }
 function glint(x,y,h,v,c=pearl){
  dot(x,y,c,1.9*v)
  for(let i=1;i<=h;i++)for(let d of [-1,1]){
   const k=v*(1-i/(h+1))
   dot(x+d*i,y,c,k,.6);dot(x,y+d*i,c,k*.94,.6)
  }
 }
 if(!n){
  let gemX,gemY
  for(const s of [-1,1]){
   const q=p+s*.64
   const x0=31.5+s*(6.55+.52*cos(p)),y0=8.36+.19*sin(q)
   const a=9.85,b=4.63+.33*sin(q),angle=-s*(.184+.048*cos(q))
   const ca=cos(angle),sa=sin(angle)
   if(s===1){gemX=x0+b*sa;gemY=y0-b*ca}
   for(let y=0;y<16;y++)for(let x=14;x<50;x++){
    const u=((x-x0)*ca+(y-y0)*sa)/a,v=(-(x-x0)*sa+(y-y0)*ca)/b
    const radius=hypot(u,v)
    if(radius<.52||radius>1.5)continue
    // First-order distance to the projected band. A thin dark bevel behind
    // the front loop separates the two bands at each crossing.
    const d=(radius-1)*radius/hypot(u/a,v/b)
    if(abs(d)>2.35)continue
    const i=3*(64*y+x)
    if(s===1&&y<8&&f[i])continue
    const edge=sat(1.68-abs(d)),theta=atan2(v,u)
    const bevel=d/1.26,k=sin(theta+.6*bevel)
    const spec=.5+.5*cos(3*theta-s*2*p+bevel*.91)
    const rim=bell((bevel+.62*k)/.31)
    const shine=spec**9,base=.19+.32*spec+.075*cos(5*theta+p)
    const c=[142+165*base+82*rim+115*shine,48+188*base+87*rim+125*shine,12+40*base+66*rim+216*shine]
    for(let j=0;j<3;j++)f[i+j]=f[i+j]*sat(abs(d)-1.44)+edge*c[j]
   }
  }
  // Step-cut diamond on the right band, pale outer facets with a cool core.
  const dx=gemX+2.35,dy=gemY-3.1
  for(let y=0;y<5;y++)for(let x=-3;x<=3;x++){
   if(abs(x)>[2,3,2,1,0][y])continue
   const flash=(.5+.5*sin(p*3+x*1.35+y*.46))**2
   const k=y===0||abs(x)===2||y===3 ? .9 : abs(x)===1 ? .18+.29*flash : .5+.55*flash
   dot(dx+x,dy+y,[105+152*k,155+100*k,255],k*1.32,.56)
  }
  glint(dx+1.4,dy+.9,3,(.5+.5*cos(p-.47))**11,ice)
  glint(21+.83*cos(p),13+.6*sin(p),3,(.5+.5*cos(p+2.6))**9)
  for(const s of [-1,1]){
   // Fine trails of gold dust curl around the two polished bands.
   for(let i=0;i<34;i++){
    const q=frac(i*.618034+t),h=sin(PI*q)**.85
    const x=31.5+s*(17.1+15*q)
    const y=8+2.8*sin(w*q+p*s+i*.03)+3.6*sin(i*14.64)*h
    dot(x,y,i%3?gold:pearl,h*(.15+.81*(.5+.5*sin(i*4.3+p*2))**5),.62)
   }
   glint(31.5+23*s+1.7*cos(p),7+s*2.7*sin(p+.7),2,.31+1.05*(.5+.5*cos(p*2+s))**5)
  }
 }else{
  // Both streams enter through the valley of the heart. At its tip the two
  // trails meet and scatter into rotating rose petals.
  const beat=(.5+.5*cos(4*p))**4,scale=.99+.044*beat
  function line(s,u){
   const q=u*PI
   return [31.5+s*9.4*scale*sin(q)**3,
    6.62-scale*.411*(13*cos(q)-5*cos(2*q)-2*cos(3*q)-cos(4*q))]
  }
  for(const s of [-1,1]){
   for(let i=0;i<86;i++){
    const u=i/85,[x,y]=line(s,u),h=frac(2*t-u+s*.051)
    const pulse=bell((h-.24)/.16)
    const edge=.32+.68*sin(u*PI)**.56
    dot(x,y,rose,(.34+.31*beat)*edge,.74)
    dot(x,y,pearl,.42*pulse*edge,.74)
    if(i%8===0)dot(x,y,pearl,(.19+.45*beat)*edge,.62)
   }
   for(let i=0;i<55;i++){
    const u=frac(i*.618034+t),q=p*2+i*11.87
    const x=31.5+s*(9.4+23*u)
    const y=7.35+2.83*sin(4.4*u+p*s-i%3*.54)+sin(q)*(.4+3.8*u)
    const v=(.29+.79*(.5+.5*cos(i*24+p*2))**2)*sin(PI*u)**.45
    const c=i%4?rose:pearl
    dot(x,y,c,v,.68)
    if(!(i%5)){
     dot(x+cos(q),y+.86*sin(q),c,v*.64,.7)
     dot(x-cos(q),y-.86*sin(q),pearl,v*.47,.65)
    }
   }
   const [x,y]=line(s,frac(t*2+s*.01))
   glint(x,y,2,sin(PI*frac(t*2+s*.01))**.45)
  }
 }
 return Uint8ClampedArray.from(f)
}
