'use strict'
// Original MALODIC finale. All geometry is in physical LED coordinates.
const finale30=(()=>{
 const {PI,abs,sin,cos,min,max,exp,round,floor}=Math
 const unit=v=>max(0,min(1,v)),smooth=v=>{v=unit(v);return v*v*(3-2*v)}
 const glow=v=>exp(-v*v),loop=t=>16*(t-floor(t)),blend=(a,b,t)=>a+(b-a)*t
 function ramp(...colors){
  const stops=colors.map(c=>[c>>16,c>>8&255,c&255])
  const p=Array.from({length:48},(_,i)=>{
   const u=i*(stops.length-1)/47,k=min(floor(u),stops.length-2)
   return stops[k].map((c,j)=>round(blend(c,stops[k+1][j],u-k)))
  })
  return x=>p[round(47*unit(x))]
 }
 const ivory=ramp(0,0x542a20,0xb97140,0xffcb88,0xffeed2,0xfffffb)
 const silver=ramp(0,0x231e48,0x4c5896,0x7dafe2,0xccedff,0xffffff)
 // Sample the original letterpress rather than duplicating its glyph table.
 const gold=dinner29[0].draw,mask=new Float32Array(1024)
 for(let j=0;j<12;j++){
  const f=gold(j/12)
  for(let i=0;i<1024;i++)mask[i]=max(mask[i],unit((f[3*i]+f[3*i+1])/454))
 }
 function fanfare(t){
  const b=loop(t),p=b*PI/8,f=new Uint8ClampedArray(3072)
  // Two banks of fluted brass open from the centre like theatre doors.
  // Three flutes form each chord. Light tracks the curved face of each pipe.
  const gate=smooth((b-4.6)/3.2)-smooth((b-12.4)/3.2)
  const open=gate*36,glint=31.5+37*sin(2*p-.48)
  const kick=glow(sin(PI*b/2)/.39)
  for(let x=0;x<64;x++){
   const u=x-31.5,r=abs(u),left=r-open
   const j=floor((left-9)/3),w=left-10.5-3*j
   const phase=2*p-j*.59
   const height=2.1+3.6*(.5+.5*cos(phase))+.94*cos(phase*2+p)+1.2*kick
   const shine=.48+.45*glow((w-.65*sin(phase))/.67)
   const top=.62+.29*cos(.75*j-4*p)
   for(let y=0;y<16;y++){
    const i=x+y*64,h=y-7.5,d=abs(h)
    const cut=smooth((open-r+2)/4)
    const title=mask[i]*(.7+.13*cos(y*.71+p)+.35*glow((x+.4*h-glint)/5.7))
    const fold=unit(6.7-d)*unit(1.65-abs(r-5.5))
    const serif=unit(1.5-abs((r*.98+h-1.6)*.71))*unit(6-r)*unit(2.6-h)
    const stamp=max(fold,serif)*(.75+.12*cos(.66*h-2*p)+.34*glow((x+.4*h-glint)/3))
    const monogram=stamp*(1-smooth(gate*4))
    const edge=unit(1.45-abs(w))*unit(left-8.6)
    const bar=edge*unit(height+.55-d)*(shine*(.82+.14*cos(h*.48+p))+top*.24*glow((d-height+.8)/.92))
    const rim=glow((r-open-1)/1.05)*sin(PI*gate)*(.52+.3*glow(h/4))
    f.set(ivory(max(monogram,bar,cut*title,rim)),3*i)
   }
  }
  return f
 }
 // The front and reverse of each letter carry the same upright engraving.
 // Project a pair of faces and the exposed metal connecting each raised row.
 const letters=[[2,10],[12,20],[22,28],[30,38],[40,48],[50,52],[54,62]]
 function platinum(t){
  const b=loop(t),p=b*PI/8,f=gold(t-floor(t))
  const out=new Uint8ClampedArray(3072)
  for(const [j,[lo,hi]] of letters.entries()){
   const turn=smooth((b-.75-j*.56)/2.5)+smooth((b-9.4-(6-j)*.56)/2.5)
   const angle=PI*turn,flat=abs(cos(angle)),depth=sin(angle)
   const cold=turn>.5&&turn<1.5,edge=abs(depth)
   const glint=7.5+8*cos(p*2+j*.25)
   for(let x=lo;x<hi;x++){
    for(let y=2;y<14;y++){
     const i=x+64*y,weight=mask[i]
     if(!weight)continue
     const bevel=.068*(mask[i+64]-mask[i-64])+.042*(mask[i+1]-mask[i-1])
     const lobe=glow((y-glint)/1.9)
     const face=silver(weight*(.73+.13*cos(.75*y-.15*x+p)+bevel+.31*lobe))
     const side=silver(weight*(.32+.34*edge+.24*glow((y-glint)/2.6)))
     const cy=7.5+(y-7.5)*flat,front=cy-depth*1.35
     const a=min(cy+depth*1.35,front),z=max(cy+depth*1.35,front)
     for(let row=max(0,floor(a));row<=min(15,Math.ceil(z));row++){
      const frontArea=unit((1+flat)*.5-abs(row-front))
      const wall=unit(.5+min(row-a,z-row))
      const k=3*(x+row*64)
      for(let c=0;c<3;c++){
       const value=cold?face[c]:f[3*i+c]
       out[k+c]=max(out[k+c],value*frontArea,side[c]*wall*edge)
      }
     }
    }
   }
  }
  return out
 }
 return [
  {name:'Fanfare',poster:.14,beats:16,source:'finale30',detail:'Ein goldenes M zwischen zwei Reihen aus Messing. Die Pfeifen öffnen sich und geben den Namen frei.',draw:fanfare},
  {name:'Platin',poster:.49,beats:16,source:'finale30',detail:'Sieben goldene Buchstaben drehen sich einzeln auf ihre silberne Seite und schließen wieder zu Aurum.',draw:platinum}
 ]
})()
