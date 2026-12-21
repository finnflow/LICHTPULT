'use strict'
// One continuous timeline in beats. The program boundaries are a property of
// the encoder. No scene relies on resetting the clock or on a previous frame.
const opus30=(()=>{
 const {PI,sin,cos,hypot,abs,min,max,floor,exp}=Math
 const frac=t=>t-floor(t),bell=x=>exp(-x*x)
 function smooth(t){const u=min(1,max(0,t));return u*u*(3-2*u)}
 const gold=b=>dinner29[0].draw(frac((b-8)/16))
 const flight=b=>premiere29.motif.draw((b-8)/36)
 const wings=b=>aura25(frac((b-52)/8),.12,.8)
 const decks=b=>beats26(1,frac((b-60)/8))
 const beams=b=>club24(1,frac((b-68)/8))
 const knot=b=>beats26(0,frac((b-76)/8))
 const vinyl=b=>dinner29[4].draw(frac((b-84)/16))

 // Same mirror angles as the opening, now on a four-bar phrase. On bars
 // two and three a pair of white-hot edges trades places with the backing
 // lights, then the light cools from ruby to the violet of the next scene.
 function drop(b){
  const f=premiere29.encore.draw(frac((b-40)/16))
  const a=b-36,travel=frac(a/4),beat=frac(a)
  const lift=smooth((a-1)/3),release=smooth((a-10)/5)
  const pan=(floor(a/4)%2===0?travel:1-travel)*88-12
  const kick=bell(beat/.3)+bell((1-beat)/.14)
  const width=3+lift*3,fire=lift*(1-release)
  for(let i=0;i<1024;i++){
   const k=i*3,x=i%64,y=(i>>6)-7.5,r=abs(x-31.5)
   const light=bell((x+.7*y-pan)/width)*lift
   const foil=light*(.42+.58*kick)
   const edge=smooth((abs(y)-3.4)*.68)
   const cut=bell((r+.85*abs(y)-46*beat)/2.3)*edge*fire
   const rest=1-.33*fire*(1-kick)*edge
   const red=f[k],green=f[k+1],blue=f[k+2]
   f[k]=red*rest*(1-.41*release)+112*cut
   f[k+1]=green*rest+red*(.50*foil+.19*release)+95*cut
   f[k+2]=blue*rest+red*(.64*foil+.76*release)+63*cut
  }
  return f
 }
 // These wipes are drawn at both scene clocks. The leading edge follows
 // the actual geometry: platter centres, mirror pivots or the record pin.
 const rims=[[255,134,48],[171,109,255],[67,224,255],[92,249,250],[172,136,255],[255,210,165],[255,229,156]]
 function edit(b,start,end,from,to,kind){
  const t=(b-start)/(end-start),fade=smooth(t)
  const a=from(b),c=to(b),f=new Uint8ClampedArray(3072)
  if(kind===0){
   // The two cuts share a wordmark and beams. Only their light changes.
   for(let j=0;j<3072;j++)f[j]=a[j]+(c[j]-a[j])*fade
   return f
  }
  const moving=sin(PI*t),light=rims[kind],front=fade*1.22-.11
  for(let i=0;i<1024;i++){
   const x=i%64,h=(i>>6)-7.5,r=abs(x-31.5)
   let distance
   switch(kind){
    case 1:distance=1-(r+.19*h+1.5)/35;break
    case 2:distance=hypot(r-18.5,h)/20;break
    case 3:distance=(31.5-r+1.25*(7.5-h))/51;break
    case 4:distance=(r+4*cos(.67*h+.16*x)+4)/40;break
    case 5:distance=hypot(x-8,h)/56;break
    default:distance=(x+.72*h+5.4)/74
   }
   const d=front-distance
   const w=smooth(.5+d*(kind===6?13:7))
   const shine=moving*(.59*bell(d/.022)+.18*bell(d/.055))
   for(let j=0;j<3;j++){
    const k=3*i+j
    f[k]=a[k]+(c[k]-a[k])*w+light[j]*shine
   }
  }
  return f
 }
 function draw(t){
  const b=96*frac(t)
  if(b<8)return gold(b)
  if(b<35)return flight(b)
  if(b<37)return edit(b,35,37,flight,drop,0)
  if(b<50)return drop(b)
  if(b<52)return edit(b,50,52,drop,wings,1)
  if(b<59)return wings(b)
  if(b<61)return edit(b,59,61,wings,decks,2)
  if(b<67)return decks(b)
  if(b<69)return edit(b,67,69,decks,beams,3)
  if(b<75)return beams(b)
  if(b<77)return edit(b,75,77,beams,knot,4)
  if(b<83)return knot(b)
  if(b<85)return edit(b,83,85,knot,vinyl,5)
  if(b<91)return vinyl(b)
  if(b<94)return edit(b,91,94,vinyl,gold,6)
  return gold(b)
 }
 return {name:'Premiere',beats:96,poster:.45,source:'opus30',draw,
  detail:'Vom goldenen Schriftzug über Warp in einen vier Takte langen Drop. Zwei Plattenteller, Laser und Lichtknoten führen über Vinyl zurück ins Gold.'}
})()
