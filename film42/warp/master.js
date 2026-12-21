function revised44(){
 const {draw}=master30(32,.85,120)
 const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
 const shine=metal44()
 return b=>{
  if(b>=128)return shine((b-128)/16)
  if(b>=52&&b<64)return dj44(b-52)
  if(b>=64&&b<70)return word44(b-64)
  const base=draw(b/144)
  if(b>=70&&b<71){
   const f=word44(b-64),w=smooth(71-b)
   for(let i=0;i<3072;i++)base[i]+=(f[i]-base[i])*w
  }
  if(b>=12.35&&b<=30){
   const f=flug44(b)
   const w=smooth((b-12.35)/.7)*smooth((30-b)/.74)
   for(let i=0;i<3072;i++)base[i]+=(f[i]-base[i])*w
  }
  return base
 }
}
function metal44(){
 const {PI,abs,sin,cos,min,max,exp,round,floor}=Math
 const unit=v=>max(0,min(1,v)),smooth=v=>{v=unit(v);return v*v*(3-2*v)}
 const glow=v=>exp(-v*v)
 const colors=[0,0x231e48,0x4c5896,0x7dafe2,0xccedff,0xffffff].map(c=>[c>>16,c>>8&255,c&255])
 const shades=Array.from({length:48},(_,i)=>{
  const u=i*5/47,k=min(floor(u),4)
  return colors[k].map((c,j)=>round(c+(colors[k+1][j]-c)*(u-k)))
 })
 const silver=v=>shades[round(47*unit(v))]
 const gold=dinner29[0].draw,mask=new Float32Array(1024)
 for(let j=0;j<12;j++){
  const f=gold(j/12)
  for(let i=0;i<1024;i++)mask[i]=max(mask[i],unit((f[3*i]+f[3*i+1])/454))
 }
 const letters=[[2,10],[12,20],[22,28],[30,38],[40,48],[50,52],[54,62]]
 const master=master30(32,.85,120)
 function draw(t){
  if(t<3/8)return master.draw((8+t)/9)
  // Opus starts at phase 1/2 of Aurum. Its eight-second sweep is already
  // on the returning gold face of every letter, without a second wipe.
  const f=gold(t+.5-floor(t+.5)),b=(1+2*t)*16/3
  if(b>=15.26)return f
  // Keep the bevel warm while the moving softbox is just outside the
  // letterforms. The fully settled face uses the unmodified Aurum palette.
  const key=31.5+41*sin(2*PI*(t+.5)-.46)
  const warmth=.16*(1-smooth((b-15)/.26))
  for(let i=0;i<1024;i++){
   const u=(i%64)+.43*((i>>6)-7.5)
   f[3*i+2]*=1-warmth*smooth((abs(u-key)-8)/7)
  }
  const p=b*PI/8,out=new Uint8ClampedArray(3072)
  for(const [j,[lo,hi]] of letters.entries()){
   const turn=1+smooth((b-9.4-(6-j)*.56)/2.5)
   const angle=PI*turn,flat=abs(cos(angle)),depth=sin(angle)
   const cold=turn<1.5,edge=abs(depth),glint=7.5+8*cos(p*2+j*.25)
   for(let x=lo;x<hi;x++)for(let y=2;y<14;y++){
    const i=x+64*y,weight=mask[i]
    if(!weight)continue
    const bevel=.068*(mask[i+64]-mask[i-64])+.042*(mask[i+1]-mask[i-1])
    const face=silver(weight*(.73+.13*cos(.75*y-.15*x+p)+bevel+.31*glow((y-glint)/1.9)))
    const side=silver(weight*(.32+.34*edge+.24*glow((y-glint)/2.6)))
    const cy=7.5+(y-7.5)*flat,front=cy-depth*1.35
    const a=min(cy+depth*1.35,front),z=max(cy+depth*1.35,front)
    for(let row=max(0,floor(a));row<=min(15,Math.ceil(z));row++){
     const frontArea=unit((1+flat)*.5-abs(row-front))
     const wall=unit(.5+min(row-a,z-row)),k=3*(x+row*64)
     for(let c=0;c<3;c++){
      const value=cold?face[c]:f[3*i+c]
      out[k+c]=max(out[k+c],value*frontArea,side[c]*wall*edge)
     }
    }
   }
  }
  return out
 }
 return draw
}
