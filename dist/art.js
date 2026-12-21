'use strict'
const glyphs='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 &.-+!?/♥:'
const font='0e11111f111111 1e11111e11111e 0f10101010100f 1e11111111111e 1f10101e10101f 1f10101e101010 0f10101711110f 1111111f111111 1f04040404041f 0702020212120c 11121418141211 1010101010101f 111b1515111111 11191513111111 0e11111111110e 1e11111e101010 0e11111115120d 1e11111e141211 0f10100e01011e 1f040404040404 1111111111110e 11111111110a04 1111111515150a 11110a040a1111 11110a04040404 1f01020408101f 0e11131519110e 040c040404040e 0e11010204081f 1e01010e01011e 02060a121f0202 1f101e0101011e 0e10101e11110e 1f010204080808 0e11110e11110e 0e11110f01010e 00000000000000 0c12140815120d 00000000000606 0000001f000000 0004041f040400 04040404040004 0e110102040004 01010204081010 000a1f1f0e0400 00040000000400'.split(' ')
const clean=s=>s.toUpperCase().replace(/Ä/g,'AE').replace(/Ö/g,'OE').replace(/Ü/g,'UE').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t))
function draw(c,f){
 const ctx=c.getContext('2d'),d=c.width/64
 ctx.fillStyle='#07080b';ctx.fillRect(0,0,c.width,c.height)
 for(let i=0;i<1024;i++){
 let k=i*3,x=i%64*d+d/2,y=Math.floor(i/64)*d+d/2,col='rgb('+f[k]+','+f[k+1]+','+f[k+2]+')'
 let lit=f[k]+f[k+1]+f[k+2]>0
 if(d>5&&lit){ctx.globalAlpha=.16;ctx.fillStyle=col;ctx.fillRect(x-d*.55,y-d*.55,d*1.1,d*1.1);ctx.globalAlpha=1}
 ctx.fillStyle=lit?col:'#191c23';ctx.beginPath();ctx.arc(x,y,d*(lit?.39:.28),0,Math.PI*2);ctx.fill()
 }
}
// Each miniature has a periodic camera, lighting and choreography. The
// letterforms are drawn directly in panel units rather than a system font.
const classics=[
 ['Aurum','Gebürstetes Gold','Eine schmale Lichtquelle fährt über den eigens gezeichneten MALODIC-Schriftzug.',.34],
 ['Transit','Mondschatten','Eine schwarze Scheibe gleitet vor eine kupferne Sonne. Ihr Licht zeichnet die Kanten der Buchstaben nach.',.39],
 ['Gezeiten','Kalte Seide','Unter dem Namen fließen drei Lichtbahnen mit unterschiedlicher Tiefe und Geschwindigkeit.',.23],
 ['Gewölbe','Architektur aus Licht','Ein Flug durch gebogene Lichtportale. Der Name bleibt im Fluchtpunkt stehen.',.12],
 ['Acetat','Auf dem Plattenteller','Die Rillen einer Schallplatte wandern unter einem festen Lichtkegel. Ein einzelner Punkt zeigt die Drehung.',.61]
]
const penStrokes={
 M:[[0,8,0,0,3,4,6,0,6,8]],A:[[0,8,3,0,6,8],[1,5.6,5,5.6]],
 L:[[0,0,0,8,5,8]],O:[[2,0,4,0,5.5,1,6,3,6,5,5.5,7,4,8,2,8,.5,7,0,5,0,3,.5,1,2,0]],
 D:[[0,0,3,0,5,1,6,3,6,5,5,7,3,8,0,8,0,0]],I:[[0,0,0,8]],
 C:[[6,1,4,0,2,0,.5,1,0,3,0,5,.5,7,2,8,4,8,6,7]],
 F:[[0,8,0,0,5,0],[0,3.8,4,3.8]],R:[[0,8,0,0,4,0,5.5,1,5.5,3,4,4,0,4],[3,4,6,8]]
}
const letterMasks=new Map()
function lettering(text,cx,cy,sx,sy,r){
 const key=[text,cx,cy,sx,sy,r].join()
 if(letterMasks.has(key))return letterMasks.get(key)
 const map=new Float32Array(1024)
 const widths=[...text].map(c=>c==='I'?0:c==='L'||c==='F'?5:6)
 let left=cx-(widths.reduce((a,b)=>a+b)+(text.length-1)*3.35)*sx/2
 for(let j=0;j<text.length;j++){
  for(const path of penStrokes[text[j]])for(let q=2;q<path.length;q+=2){
   const a=left+path[q-2]*sx,b=cy+(path[q-1]-4)*sy,dx=left+path[q]*sx-a,dy=cy+(path[q+1]-4)*sy-b
   for(let i=0;i<1024;i++){
    const x=i%64-a,y=(i>>6)-b,t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy)))
    map[i]=Math.max(map[i],Math.min(1,r+.5-Math.hypot(x-dx*t,y-dy*t)))
   }
  }
  left+=(widths[j]+3.35)*sx
 }
 letterMasks.set(key,map);return map
}
function edition(n,t){
 const {sin,cos,abs,min,max,hypot,exp,floor,round,PI,atan2,pow}=Math
 const tau=PI*2,p=tau*t,f=new Uint8ClampedArray(3072)
 const frac=x=>x-floor(x),rand=i=>frac(7919*sin(i*1.771+18)),sat=x=>min(1,max(0,x)),bell=x=>exp(-x*x)
 const black=[0,0,0],cream=[255,240,201],gold=[245,161,65],ivory=[244,249,255],blue=[78,151,226],jade=[64,222,193],red=[254,89,52],rose=[255,150,146]
 function put(x,y,c,v=1,opacity=1){
  if(x<0||y<0||x>=64||y>=16)return
  const k=3*(y*64+x)
  for(let i=0;i<3;i++)f[k+i]=f[k+i]*(1-opacity)+v*c[i]*opacity
 }
 function dot(x,y,c,r=.65,v=1){
  for(let j=max(0,floor(y-r));j<=min(15,y+r+1);j++)for(let i=max(0,floor(x-r));i<=min(63,x+r+1);i++){
   const h=sat(r+.55-hypot(i-x,j-y))
   if(h)put(i,j,c,v,h)
  }
 }
 function line(x,y,a,b,c,r=.45,v=1){
  const count=Math.ceil(hypot(a-x,b-y)*1.6)||1
  for(let i=0;i<=count;i++)dot(x+(a-x)*i/count,y+(b-y)*i/count,c,r,v)
 }
 function field(fn){for(let y=0;y<16;y++)for(let x=0;x<64;x++)fn(x,y)}
 function mark(mask,color){
  field((x,y)=>{const a=mask[x+64*y];if(a)put(x,y,color(x,y),1,a)})
 }
  if(n===0){
   const m=lettering('MALODIC',31.5,7.5,1.05,1.31,1.09)
   mark(m,(x,y)=>{
    const u=x+y*.46-31.5-42*sin(p+.33),z=.5+.5*cos(p*2+y*.41+x*.09)
    return mix(mix([186,111,39],[255,205,116],.28+.58*z),[255,255,234],sat(bell(u/5)+.47*bell((u+10)/2)+.18*bell((y-3)/1.3)))
   })
  }else if(n===1){
   const cx=31.5+17*sin(p),cy=7.5+2*cos(p)
   const light=(x,y)=>hypot(x-cx,y-cy)-9.8
   field((x,y)=>{
    const q=light(x,y),l=.5+.5*sin(p+atan2(y-cy,x-cx))
    put(x,y,mix([187,55,21],cream,l*l),q<0?.93*bell(q/1.5):.88*bell(q/4.2))
   })
   const halo=lettering('MALODIC',31.5,7.5,.98,.92,1.83)
   field((x,y)=>put(x,y,black,1,.92*halo[y*64+x]))
   mark(lettering('MALODIC',31.5,7.5,.98,.92,.89),(x,y)=>mix([255,196,156],ivory,bell(light(x,y)/2)))
  }else if(n===2){
   field((x,y)=>{
    let v=0
    for(let b=0;b<3;b++){
     const a=x*.102+p*(b===1?-1:1)+b*2.15
     v+=bell((y-12-1.7*sin(a)-1.04*cos(p*2-x*.19+b))/.92)*(.55+.35*sin(a+.7))
    }
    put(x,y,mix([55,94,222],[146,255,244],sat(v*.77)),v)
   })
   mark(lettering('MALODIC',31.5,4,.86,.75,.73),()=>[198,238,255])
  }else if(n===3){
   field((x,y)=>{
    const dx=x-31.5,dy=y-7.5,r=pow(pow(abs(dx)/21,4)+pow(abs(dy)/5.2,4),.25)
    if(r<1)return
    const h=frac(3.35*Math.log(r)-t*2),v=bell(min(h,1-h)*6)*sat((r-1)*5)
    put(x,y,mix([110,101,176],ivory,.52+.48*cos(p+dx*.05+dy*.2)),v)
   })
   mark(lettering('MALODIC',31.5,7.5,.68,.77,.68),()=>ivory)
  }else{
   const a=8.5,b=7.5
   field((x,y)=>{
    const r=hypot(x-a,y-b),h=atan2(y-b,x-a)
    if(r<8.4)put(x,y,[172,190,211],(.23+.65*pow(abs(cos(h-p-.1*sin(p+.27))),6))*(.79+.2*cos(r*4)) )
    if(r>7.5&&r<8.35)put(x,y,ivory,.65)
   })
   dot(a,b,gold,3);dot(a,b,black,.97);dot(a+5*cos(p*2),b+5*sin(p*2),cream,.96)
   mark(lettering('MALODIC',41,7.5,.77,.98,.8),()=>cream)
  }
  return f
}
// The seed specifies the wind, geometry and light for a single appearance.
// Keep one fixed set of colours for every pose in the loop.
function aura25(t,seed,energy){
 const {abs,sin,cos,min,max,hypot,floor,round,exp,PI}=Math
 const tau=2*PI,frac=x=>x-floor(x),p=tau*frac(t),s=tau*seed,e=energy
 const sat=x=>min(1,max(0,x)),glow=x=>exp(-x*x)
 const rng=i=>frac(7919*sin(i*1.52+s+.17))
 const f=new Uint8ClampedArray(3072)
 function ramp(...stops){
  return Array.from({length:48},(_,k)=>{
   const u=k*(stops.length-1)/47,j=min(stops.length-2,floor(u))
   return stops[j].map((c,i)=>round(c+(stops[j+1][i]-c)*(u-j)))
  })
 }
 function put(x,y,pal,v){f.set(pal[round(47*sat(v))],3*(64*y+x))}
 // Circular palette interpolation keeps the colour drift continuous.
 function spectral(h){
  const keys=[[255,51,121],[255,145,48],[183,229,56],[17,241,179],[18,195,255],[86,88,255],[182,58,255]]
  const a=frac(h)*keys.length,k=floor(a)
  return keys[k].map((v,i)=>round(v+(keys[(k+1)%keys.length][i]-v)*(a-k)))
 }
 const black=[0,0,0]
  // Plasmaflügel. Two opposed twisting sheets are seen obliquely.
  // Their projected folds gather light, with a bright trim on each rim.
  const burst=glow(sin(4*p)/.54)
  const hue=seed+.57,base=spectral(hue),rim=spectral(hue+.17+.05*cos(s))
  const plasma=c=>ramp(black,c.map(v=>.36*v),c,c.map(v=>v*.45+135),[245,252,255])
  const inks=[plasma(base),plasma(rim)]
  const foil=ramp(black,base.map(v=>v*.68),base.map(v=>145+v*.39),[255,255,255])
  const shine=31.5+33*sin(p+.7)+2*cos(3*p)
  for(let col=0;col<32;col++){
   const u=col/31,yaw=.65*cos(p+s)+.32*sin(p*2+s)
   const theta=(6.1+1.6*cos(s))*u-2*p+s+.52*sin(u*6+p)
   const spread=(5.2+e*1.4)*(.88+.12*sin(2*p+s))+.7*e*burst
   const wave=.42*sin(2*p+u*5)*(1-u)
   const amp=(1-u)*7.08+u*spread+wave
   const beam=glow(sin(PI*u-p*2)/.4)
   const a=new Float32Array(16),b=new Float32Array(16)
   for(let j=0;j<=32;j++){
    const v=j/16-1,angle=theta+v*(.65+.65*e)+.35*sin(yaw+v*1.75+u*6)
    const z=cos(angle),scale=1/(1-z*.21)
    const y=7.5+amp*sin(angle)*scale
    const light=(.73+.27*z)*(.55+.35*beam+.18*e*burst)
    const c=j===0||j===32?1:j%8===0?.34:.084
    for(let n=max(0,floor(y-1));n<=min(15,y+1.8);n++){
     const w=glow((n-y)/(.55+.12*scale))*c*light
     a[n]+=w*(1-v)*.5;b[n]+=w*(1+v)*.5
    }
   }
   for(let y=0;y<16;y++){
    const d=abs(y-7.5),v=max(sat((col-22)*.69),sat((d-5.1)*.86))
    const l=(a[y]+b[y])*v
    const ink=a[y]>b[y]?0:1
    const accent=.72*glow((d-6.75)/.56)*glow((col+9-42*frac(t*4))/6)*sat((25-col)/6)
    const value=1-exp(-1.3*l)+accent
    put(31-col,y,inks[ink],value)
    put(32+col,y,inks[ink],value)
   }
  }
  // One-pixel stems remain sharp even in the middle of a bright release.
  const logos=[
   [33,51,51,45,45,33,33,33,33], [14,17,17,17,31,17,17,17,17],
   [16,16,16,16,16,16,16,16,31], [14,17,17,17,17,17,17,17,14],
   [30,17,17,17,17,17,17,17,30], [1,1,1,1,1,1,1,1,1], [15,16,16,16,16,16,16,16,15]
  ]
  let x=10
  for(const rows of logos){
   const width=rows[0]===33?6:rows[0]===1?1:5
   for(let dy=0;dy<9;dy++)for(let dx=0;dx<width;dx++)if(rows[dy]&(1<<(width-dx-1))){
    const w=glow((x+dx+dy*.57-shine)/5)
    put(x+dx,3+dy,foil,.77+.045*cos(dy*.65+p*2)+.18*w+.058*burst*e)
   }
   x+=width+2
  }
 return f
}
const loops=[
  {name:'Nachbeben',id:'bass',tag:'MALODIC in Rot',poster:.19,draw:t=>club24(0,t),detail:'Jede Kick schneidet eine blaue Spur durch die glühend rote Schrift.'},
  {name:'Hartmetall',id:'chrom',tag:'Chrom in 3D',poster:0,draw:t=>kinetic24(0,t),detail:'Ein massives M dreht sich im Licht. Über die Chromkanten läuft ein neongrüner Reflex.'},
  {name:'Laserfächer',id:'laser',tag:'MALODIC in Eisblau',poster:.296,draw:t=>club24(1,t),detail:'Türkise Laser kreuzen sich hinter dem Schriftzug und öffnen sich im Takt.'},
  {name:'Ultraviolett',id:'violett',tag:'MALODIC in Violett',poster:.5,draw:t=>kinetic24(1,t),detail:'Violette Wellen aus Lichtpunkten rollen unter MALODIC auf die Tanzfläche zu.'},
  {name:'Iris',id:'iris',tag:'Mechanisches Auge',poster:.014,draw:t=>club24(2,t),detail:'Ein Auge aus Bernstein. Die Pupille springt im Rhythmus der Kick.'}
]
