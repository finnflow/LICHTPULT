'use strict'
// One 16-second ascent in two consecutive native programmes.
// The last frame continues straight into the first sky of the night.
function summit41(t,board=0){
 const {sin,cos,abs,min,max,exp,round,floor,hypot}=Math
 const clamp=v=>max(0,min(1,v))
 function smooth(lo,hi,n=t){const u=clamp((n-lo)/(hi-lo));return u*u*(3-2*u)}
 const mix=(a,b,u)=>a+(b-a)*clamp(u)
 const rgb=n=>[n>>16,n>>8&255,n&255]
 const blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
 const fade=(a,b,u)=>blend(rgb(a),rgb(b),u)
 const f=new Uint8ClampedArray(3072)
 function put(x,y,ink,a=1){
  if(x<0||x>63||y<0||y>15||a<=0)return
  const k=3*(y*64+x),c=typeof ink==='number'?rgb(ink):ink
  for(let i=0;i<3;i++)f[k+i]=mix(f[k+i],c[i],a)
 }
 const sunrise=smooth(2,7.5)*(1-smooth(11.25,15.95))
 const sky=smooth(1.2,5.9)*(1-smooth(11.9,15.92))
 const peak=smooth(2,4.2)*(1-smooth(11.9,15.94))
 const sunX=39+1.6*(t-3.5),sunY=3+.38*(t-8)**2
 // The saddle separates the ice dome from the smaller broken rock crest.
 const rim=[10,10,10,9,9,9,8,8,8,8,7,7,7,6,6,6,
  5,5,4,4,3,3,3,2,2,2,2,1,1,2,2,2,
  2,3,3,3,4,4,5,5,6,6,6,7,7,7,7,6,
  6,5,5,4,5,4,5,6,6,6,7,7,8,8,9,9]
 const ice=[
  [27,'ww'],[23,'wwwhwwwwww'],
  [20,'hhwwwbwwwwwwwwww'],
  [18,'hhhwhbbWhhwbwwbwwddw'],
  [16,'h.hb.b.hbh..h.w.dh.h.w.d'],
  [14,'..b...b..h..b.b...h..b..h.']
 ]
 const top=fade(0x020415,0x39155e,sky)
 const middle=fade(0x091444,0xff6532,sky)
 const low=fade(0x193977,0xffc258,sky)
 for(let y=0;y<16;y++){
  const band=y<7?blend(top,middle,(y/7)**1.35):blend(middle,low,(y-7)/4)
  for(let x=0;x<64;x++){
   const r=hypot(x-sunX,y-sunY)
   put(x,y,band)
   put(x,y,0xffab29,.83*sky*exp(-r*r/75))
   put(x,y,fade(0xff9e13,0xfffdd8,(sunY-y+2.7)/3.3),3.14-r)
  }
 }
 for(const [x,y] of [[1,1],[9,0],[6,4],[12,3],[16,1],[20,0],[32,0],[39,2],[45,3],[49,1],[56,1],[62,0],[60,5]]){
  put(x,y,0xb3e7ff,(1-sky)*(.6+.35*sin(t*2.35+x)))
 }
 const meteor=(t+1.6)%16*21-54
 for(let x=0;x<23;x++)put(x,round(4.5-.2*x),0xb9e8ff,clamp(1-(meteor-x)/7)*clamp(meteor-x+1)*(1-sky))
 const flank=fade(0x182862,0x46316f,sunrise),dark=fade(0x080f34,0x190f40,sunrise)
 for(let x=0;x<64;x++){
  for(let y=rim[x];y<16;y++){
   const slope=x<27?x-y:x+y
   const face=.32+.3*sin(slope*1.1)+.22*cos(slope*.6)+.18*(x>27)
   put(x,y,blend(dark,flank,face+(y-6)*.085))
   if(y===rim[x]&&x>=33)put(x,y,x<43?0xff9358:0xff9d55,sky*.72)
   if(y>7)put(x,y,fade(0x254375,0xe27973,sunrise),smooth(7,12,y))
  }
 }
 for(const [i,[start,row]] of ice.entries()){
  for(const [j,g] of [...row].entries()){
   const x=start+j,y=i+1
   if(g==='.'||y<rim[x])continue
   const intensity=({b:.32,h:.62,w:1,d:.85,W:.72})[g]
   const glint=peak*(.5+.5*clamp((x-(50-t*8))/8))
   const base=fade(0x23589f,0xc0eaff,intensity)
   const warm=fade(0xb85581,0xfff8e6,intensity)
   put(x,y,blend(base,warm,glint),.66+intensity*.34)
  }
 }
 // Unregelmäßige Seilschaft. Ein ganzer Schritt hat zwei Auftritte.
 const trail=x=>14.7-.098*x+.64*sin(.28*x+.3)+.15*cos(x*.62)
 for(let x=0;x<64;x++){
  const edge=trail(x)
  for(let y=floor(edge);y<16;y++){
   put(x,y,0x01031a,y+1-edge)
   if(y>=edge+.92)put(x,y,0x01010a)
  }
 }
 const lamps=1-smooth(5.5,8.7)+smooth(13.45,16)
 const hikers=[0,5.25,15.25,25.25,30.5,39.25,55.25,61.25,67.25,84,89,101.25]
 for(let j=0;j<hikers.length;j++){
  const px=(hikers[j]+t*7+.16*sin(4.32*t+j))%112-19
  if(px< -4||px>67)continue
  const py=trail(px)-2.74+.23*sin(12.56*t+j)
  const x0=round(px),y0=round(py)
  const gait=sin(t*6.28+j)>.18
  put(x0-1,y0+2,0x060317)
  put(x0+Number(gait),y0+2,0x060317)
  put(x0-1,y0+1,0x090619)
  put(x0,y0+1,0x040418)
  put(x0,y0,0x090419)
  put(x0+1,y0+1,0x07021b,.76)
  if(j%3!==0)put(x0-1,y0+1,j%2?0xa73a12:0x12597a,.93)
  for(let y=max(0,y0-1);y<=min(15,y0+3);y++)for(let x=max(0,x0-1);x<=min(63,x0+4);x++){
   const dx=x-px-.63,dy=y-py
   const glow=max(0,1.04-hypot(dx,dy))
   put(x,y,0xff8821,lamps*.8*exp(-.65*(dx-1.6)**2-2.6*(dy-1.65)**2))
   put(x,y,0xffcc66,lamps*glow*1.7)
   put(x,y,0xffffef,lamps*glow)
  }
 }
 const reveal=smooth(7.85,9.25)*(1-smooth(14.1,15.63))
 if(reveal<=0)return f
 // Vom Grat über die Wolkendecke. Die hellen Ränder erhalten die Silhouetten.
 const dy=round(16*(1-reveal))
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  const cloud=10+1.1*sin(x*.61-t*1.3)+.37*cos(x*.4-t*3)
  const band=fade(0x532071,0xffac43,(y+1)/10)
  const mist=fade(0xffbe71,0xad5677,smooth(cloud,14,y))
  put(x,y,y>=14?0x060116:y<cloud?band:mist,smooth(.05,.95,reveal))
 }
 const glyphs={
  K:'9ACA9',I:'72227',L:'44447',M:'11 1b 15 11 11',A:'25755',
  N:'9DB99',J:'71152',R:'65655',O:'25552',U:'55557',H:'55755',P:'65644',E:'74647',
  '5':'74616','8':'75757','9':'55717','8b':'69696','5b':'F8E1E','9b':'69F1E'
 }
 function word(text,y,color,wide=false){
  const letters=[...text].map(s=>{
   if(s===' ')return {w:2,b:[]}
   const key=wide&&/[589]/.test(s)?s+'b':s,line=glyphs[key]
   const b=(s==='M'?line.split(' '):[...line]).map(ch=>parseInt(ch,16))
   return {b,w:32-Math.clz32(Math.max(...b))}
  })
  let x=round((65-letters.reduce((sum,g)=>sum+g.w+1,0))/2)
  for(const {b,w} of letters){
   for(let j=0;j<b.length;j++)for(let i=0;i<w;i++){
    if(b[j]&(1<<(w-1-i)))put(x+i,y+j,color)
   }
   x+=w+1
  }
 }
 for(const x of [11,51])for(let y=dy;y<16;y++){
  put(x,y,0x613223);put(x+1,y,0xd78b47)
 }
 for(let x=7;x<57;x++)for(let k=0;k<2;k++){
  const y=dy+k*7
  for(let i=0;i<7;i++){
   const n=x===7||x===56
   const edge=i===0||i===6
   put(x,y+i,n||edge?(i===0?0x6a2a12:0x361510):0x010003)
  }
 }
 const gold=0xffca36,ivory=0xffd385
 word('KILIMANJARO',dy+1,gold)
 const high=board||t>=11.68
 const transition=board?1:1-smooth(11.45,11.67)+smooth(11.67,11.9)
 word(high?'5895 M':'UHURU PEAK',dy+8,blend([0,0,0],rgb(ivory),transition),true)
 for(const left of [true,false]){
  const x=left?3:60
  const lift=smooth(left?9.35:9.75,left?10.11:10.34)
  const wave=lift*(1+sin(5*t+(left?0:1.75)))
  for(let i=-1;i<=1;i++){
   put(x+i,dy+7,0x05040d);put(x+i,dy+8,0x05040d)
   for(let j=9;j<=12;j++)put(x+i,dy+j,0x05040d)
   put(x+i,dy+9,left?0xff8030:0x55d7d2)
  }
  for(const s of [-1,1]){
   for(let i=0;i<3;i++)put(x+s,dy+13+i,0x040213)
   const stretch=left&&s===-1||!left&&s===1
   const level=round(10+2*(1-lift)-lift*(2+(stretch?wave:0)))
   put(x+s*2,dy+10,0x020311)
   for(let k=min(10,level);k<=max(10,level);k++){
    const step=k===10?2:3
    put(x+s*step,dy+k,0x020311)
    if(k===level)put(x+s*step,dy+k,0x120728)
   }
  }
 }
 return f
}
function kibo41(t){return summit41(8*t)}
function uhuru41(t){return summit41(8+8*t)}

function fahrt41(t){
 const {PI,sin,cos,min,abs,sqrt,floor,exp}=Math
 t-=floor(t)
 const P=2*PI,A=P*t,turn=sin(A+.78),sweep=sin(2*A-.82)
 const sun=32+5.25*sin(A+.44),height=6.1-.26*cos(A),horizon=8.35
 const out=new Float32Array(3072)
 const frac=x=>x-floor(x)
 const far=[[-56,6],[-37,4],[-28,5.6],[-21,3.8],[-16,5.95],[-12,5],[-5,7.4],[-2,7],[2,7.7],[10,5.5],[13,6.1],[20,3.7],[25,4.9],[32,3.2],[57,6]]
 const near=[[-60,4],[-41,5.2],[-34,2],[-29,3.1],[-26,1.3],[-20,4.9],[-18,4.4],[-12,7],[-8,7.5],[-6,8.5],[3,9],[9,7.9],[15,5.3],[17,5.6],[24,1.75],[27,3.4],[29,2.85],[35,5.9],[46,2],[60,5]]
 function ridge(points,x){
  let j=1
  while(points[j][0]<x)j++
  const [a,b]=points[j-1],[c,d]=points[j]
  return b+(x-a)*(d-b)/(c-a)
 }
 function center(d){
  const k=1-d
  return 32+(13*turn+2*sweep)*k*k-(4.4*turn+2.7*cos(A))*sin(d*PI)+1.4*sweep
 }
 // The road markings pass once per beat. Every second beat a new
 // pair of lights emerges in the distance as the closest leaves the frame.
 const travel=16*t+.135*sin(4*A)
 const dive=frac(t*2-.08),star=5+37*dive
 const masts=[]
 for(let j=0;j<3;j++){
  const d=1.58/(2+j-frac(travel*.5))-.31
  if(d<=.085)continue
  const scale=min(1,(d-.085)*7)
  for(const s of [-1,1])masts.push([center(min(1,d))+s*(1.9+29*d),horizon+(16-horizon)*d,d,s,scale])
 }
 const N=4
 for(let j=0;j<64*N;j++){
  const x=(j+.5)/N,dx=x-sun
  const xa=dx-.9*sin(A-.4),xb=x-32-8.8*sin(A+.37)-1.4*sweep
  const distant=ridge(far,xa),cliff=ridge(near,xb),light=ridge(near,xb+(xb<0?-.7:.7))
  const halo=exp(-dx*dx/143)
  const trail=(t<.5?x:64-x)-star
  for(let py=0;py<16;py++){
   let red=0,green=0,blue=0
   for(let v=0;v<N;v++){
    const y=py+(v+.5)/N,dy=y-height
    let r,g,b
    if(y<horizon){
     const u=y/horizon,haze=halo*exp(-dy*dy/30)
     r=6+117*u*u+155*haze
     g=3+9*u+68*haze
     b=25+83*u+32*haze
     if(dx*dx+dy*dy<29.4){
      r=255;g=255-113*u*u;b=156-151*u
      if(y>4.99&&y<5.55||y>6.63&&y<7.45){r=218;g=58;b=27}
     }
     if(dive<.70&&trail> -9&&trail<.71&&abs(y-trail*.19-7*dive+.48)<.55){
      const beam=(trail+9)/9*sin(dive*PI/.70)
      r+=164*beam;g+=247*beam;b+=305*beam
     }
     if(y>=distant){
      const edge=y-distant<.53
      r=edge?210:103;g=edge?44:12;b=edge?127:113
     }
     if(y>=cliff){
      const edge=y-cliff
      if(y<light+.55){r=147;g=76;b=251}
      else if(edge<1.5){r=45;g=15;b=116}
      else{r=4;g=1;b=13}
     }
    }else{
     const d=(y-horizon)/(16-horizon),u=x-center(d),a=abs(u),width=1.15+20.5*d
     const edge=a-width,dist=abs(edge),z=1.58/(d+.31)+travel
     const dash=abs(frac(z)-.5)<.227
     const tick=abs(frac(z+.18)-.5)<.135
     const glow=exp(-dist/(.56+2*d))
     const left=u<0
     if(edge>0){
      const mat=tick?16:4
      r=mat;g=1;b=11+mat
     }else{
      const gold=exp(-a/(1.4+3*d))*(1-d)
      r=3+115*gold;g=2+33*gold;b=8+35*(1-d)
     }
     r+=glow*(left?14:195);g+=glow*(left?145:9);b+=glow*(left?228:133)
     if(dist<.48+.85*d){
      r=left?37:255;g=left?251:46;b=left?255:162
      if(tick){r=left?192:255;g=left?255:192;b=255}
     }
     if(abs(edge-1.6*d-1.1)<.45*d&&dash){
      r=left?16:247;g=left?104:10;b=left?255:106
     }
     if(a<.24+1.16*d&&dash){
      r=255;g=209+42*d;b=65+113*d
     }
    }
    for(const [x0,base,d,s,scale] of masts){
     const h=(.55+6.6*d)*scale,k=base-y
     if(k<0||k>h)continue
     const w=abs(x-x0+s*k*.3)
     if(w<(.29+.68*d)*scale){
      const hot=k>.58*h
      r=s<0?(hot?131:6):(hot?255:127)
      g=s<0?(hot?247:61):(hot?73:9)
      b=s<0?255:(hot?155:93)
     }
    }
    red+=min(r,255)**2;green+=min(g,255)**2;blue+=min(b,255)**2
   }
   const i=(py*64+floor(j/N))*3
   out[i]+=red;out[i+1]+=green;out[i+2]+=blue
  }
 }
 return Uint8ClampedArray.from(out,v=>sqrt(v)/N)
}

function wal41(t){
 const {sin,cos,PI,exp,abs,floor,ceil,min,max,sqrt,tanh}=Math
 const unit=x=>max(0,min(1,x)),smooth=x=>unit(x)**2*(3-2*unit(x))
 t-=floor(t)
 const P=2*PI,A=P*t,time=8*t+.44*sin(A),N=5,W=64*N,H=16*N,scene=new Uint32Array(W*H)
 const rgb=(r,g,b)=>min(255,r+.5)<<16|min(255,g+.5)<<8|min(255,b+.5)
 function span(j,a,b,c){
  const lo=max(0,ceil(a*N-.5)),hi=min(W,ceil(b*N-.5))
  if(hi>lo)scene.fill(c,W*j+lo,W*j+hi)
 }
 function oval(x,y,rx,ry,c){
  for(let j=max(0,ceil((y-ry)*N-.5));j<min(H,(y+ry)*N-.5);j++){
   const k=((j+.5)/N-y)/ry,d=rx*sqrt(max(0,1-k*k))
   span(j,x-d,x+d,c)
  }
 }
 function shape(points,color){
  const ys=points.map(v=>v[1])
  const bottom=min(H,max(...ys)*N-.5)
  for(let j=max(0,ceil(min(...ys)*N-.5));j<bottom;j++){
   const y=(j+.5)/N,cuts=[]
   let [x0,y0]=points[points.length-1]
   for(const [x1,y1] of points){
    if((y1>y)!==(y0>y))cuts.push(x0+(x1-x0)*(y-y0)/(y1-y0))
    x0=x1;y0=y1
   }
   cuts.sort((a,b)=>a-b)
   for(let i=0;i<cuts.length;i+=2)span(j,cuts[i],cuts[i+1],color)
  }
 }
 const moon=8.1+.36*sin(A)
 for(let j=0;j<H;j++){
  const y=(j+.5)/N,k=unit(y/10)
  const lift=exp(-((y-4.5)**2)/37)
  for(let i=0;i<W;i++){
   const x=(i+.5)/N,d=x-moon,light=exp(-d*d/72)*lift
   scene[j*W+i]=rgb(4+33*k+100*light,30+155*sqrt(k)+63*light,77+136*sqrt(k)+22*light)
  }
 }
 oval(moon,4.35,3.53,3.53,0xffefb7)
 oval(moon-.55,3.9,2.77,2.77,0xffffed)
 for(const [x,y,r] of [[2,1.1,.37],[14.5,1.5,.4],[20.7,3.1,.32],[24,.8,.44],[36,1.35,.32],[45.5,2.65,.43],[51.8,.85,.37],[59,3.2,.39]]){
  const size=r*(.74+.26*sin(2*A+x))
  oval(x,y,size,size,0xe6ffff)
 }
 shape([[0,8.6],[3.4,9.3],[5,9.1],[8.6,10.6],[15,11.6],[0,12.7]],0x185988)
 shape([[46,11.8],[51,10.4],[54,10.1],[58.5,8.55],[60,8.9],[64,7.6],[64,12.6]],0x16618c)
 shape([[52,11.9],[57,10.35],[59,10.6],[64,9.2],[64,12.6]],0x10385e)
 // A low ballistic arc, then a flex through the tail stock. The flukes
 // roll from a foreshortened profile to full span during the sounding dive.
 const h=time-3.35,angle=.78*tanh(h*.45),ca=cos(angle),sa=sin(angle)
 const cx=32+5.4*h,cy=5.47+2.55*h*h,roll=smooth((h-.58)/1.44)
 const natural=cy-13.6*sa+1.25*ca,lift=natural-3.5*roll
 const floorY=7.15-.7*roll
 const kick=(floorY+lift+sqrt((floorY-lift)**2+.36))/2-natural
 function point(u,v){
  const x=27*(u-.504),y=1.25*(2*u-1)**2+v
  const w=unit(1-u/.43)**2
  return [cx+ca*x-sa*y+w*roll*3.5,cy+sa*x+ca*y+w*kick]
 }
 const cast=(p,c)=>shape(p.map(([u,v])=>point(u,v)),c)
 const ink=0x00010c,deep=0x06183b,sea=0x176297,pearl=0xebffff
 const [tx,ty]=point(0,0),bank=1.22*(1-roll)+.07*sin(2*A),spanScale=.67+.39*roll
 function fan(p,c){
  const foreshorten=1-.31*sin(roll*PI)
  shape(p.map(([u,v])=>[tx+spanScale*u*cos(bank)-v*sin(bank),ty-foreshorten*(spanScale*u*sin(bank)+v*cos(bank))]),c)
 }
 const wing=[[0,-1.2],[1.03,-.05],[2.64,.42],[4.4,1.12],[6.1,2.36],[7.54,5.23],[4.29,4.43],[2.92,4.38],[1.25,3.83],[0,1.8]]
 for(const side of [-1,1]){
  const half=wing.map(([x,y])=>[side*x,y])
  fan(half,ink)
  fan(half.slice(2,7).concat([[5.6*side,2.8],[4.2*side,1.66]]),deep)
 }
 const back=[[0,-.99],[.085,-1.17],[.19,-1.36],[.277,-1.54],[.29,-1.98],[.258,-2.89],[.325,-2.69],[.366,-2.19],[.48,-2.62],[.59,-2.95],[.71,-3.15],[.835,-3.19],[.934,-2.88],[.98,-2.21],[1,-1.35]]
 const belly=[[1,.15],[.983,.96],[.935,2.02],[.867,2.81],[.769,3.37],[.665,3.54],[.56,3.19],[.454,2.49],[.337,1.98],[.19,1.45],[.077,1.2],[0,.98]]
 oval(tx,ty,1.45,1.27,ink)
 cast([[.62,1.35],[.33,2.85],[.265,4.11],[.38,3.99],[.69,2.71]],deep)
 cast(back.concat(belly),ink)
 cast(back.slice(4,13).concat([[.88,-1.92],[.756,-2.26],[.596,-2.18],[.447,-1.73],[.3,-1.11]]),deep)
 cast([[.19,.47],[.39,.86],[.54,1.21],[.715,1.39],[.84,.6],[.98,-.25],...belly],deep)
 cast([[.529,2.08],[.701,1.79],[.864,.65],[.986,-.29],[.976,.59],[.927,1.72],[.856,2.44],[.711,3.08],[.599,2.78]],sea)
 cast([[.688,2.64],[.818,1.25],[.925,.31],[.993,-.04],[.951,1.34],[.864,2.42],[.754,3.02]],pearl)
 cast([[.82,.38],[.9,-.3],[.99,-.48],[.94,-.66],[.873,-.65]],ink)
 const [ex,ey]=point(.807,-1)
 oval(ex,ey,.57,.53,0xf5ffea)
 const fin=1.23+.40*cos(2*A-.6)
 cast([[.695,.53],[.616,.87],[.495,2.25],[.348,3.99+fin],[.255,4.39+fin],[.317,4.83+fin],[.465,4.48+fin],[.623,3.02],[.714,1.55]],ink)
 cast([[.675,1.12],[.50,2.33],[.366,3.89+fin],[.278,4.5+fin],[.402,4.33+fin],[.539,3.62],[.62,2.39]],pearl)
 // A broken lunar reflection and long, low swells.
 const breaks=[[1.19,30,.97],[1.96,24,.65],[2.63,16,.47],[4.21,49,1.42],[4.69,44,1.14],[5.08,39,.74],[6.15,37,1.03]]
 for(let i=0;i<W;i++){
  const x=(i+.5)/N
  let foam=0,wake=0
  for(const [start,at,power] of breaks){
   const age=time-start
   if(age<=0||age>1.8)continue
   const d=abs(x-at)-age*7
   foam+=power*(1-age/1.8)*exp(-d*d*.065)
   wake+=.73*power*sin(age*PI/1.8)*exp(-d*d*.25)
  }
  const water=11.91+.13*sin(x*.69-3*A)+.16*sin(x*.36+2*A)-wake
  for(let j=ceil(water*N-.5);j<H;j++){
   const y=(j+.5)/N,d=y-water,l=(x-moon)/(1+d*.35)
   const tip=sin(x*.73-3*A+1.4*sin(y*3.1+2*A))+.48*sin(x*.39+y*2.7+3*A)
   const reflection=unit((tip+.58)*1.12)*exp(-l*l*.112)
   const ripple=unit((tip-.41)*.94)
   const glint=unit((tip-1.11)*3.1)*unit(.54+sin(x*.34-2*A+y*2.7))
   let r=3+8*ripple+153*glint,g=15+88*ripple+10*(4.5-d)+121*glint,b=44+95*ripple+12*(4.5-d)+116*glint
   if(d<.46){r=44;g=183;b=216}
   const flash=unit(foam*1.4+tip*.24)*unit(1-d/1.8)
   scene[j*W+i]=rgb(r+295*reflection+213*flash,g+228*reflection+168*flash,b+112*reflection+141*flash)
  }
 }
 for(const [start,x,power] of breaks){
  for(let i=0;i<28;i++){
   const age=time-start-(i%6)*.041
   const q=.5+.5*sin(i*8.14+x),r=.5+.5*cos(i*76.4)
   const p=age/((.46+.49*r)*sqrt(power))
   if(p<=0||p>=1)continue
   const side=i%2?1:-1
   const height=4*p*(1-p)*power*(1.86+3.48*r)
   const size=(.33+.36*q)*sqrt(power)*(1-.34*p)
   oval(x+side*(.4+p*(2.5+7.7*q)),11.65-height,size,size*(1.1+1.7*abs(p-.5)),i%3?0xffffff:0x64e9ff)
  }
 }
 const pixels=new Uint8ClampedArray(3072)
 for(let j=0;j<1024;j++){
  let r=0,g=0,b=0
  const top=(j>>6)*N*W+(j&63)*N
  for(let v=0;v<N;v++)for(let u=0;u<N;u++){
   const c=scene[top+v*W+u]
   r+=(c>>16)**2;g+=(c>>8&255)**2;b+=(c&255)**2
  }
  pixels[3*j]=sqrt(r)/N;pixels[3*j+1]=sqrt(g)/N;pixels[3*j+2]=sqrt(b)/N
 }
 return pixels
}

function vinyl41(t){
 // Side A. Camera looking down across a brushed-steel deck.
 const {PI,sin,cos,abs,min,max,hypot,floor,atan2,exp,sqrt}=Math
 const tau=PI*2,sat=v=>max(0,min(1,v)),fract=v=>v-floor(v)
 const fade=x=>{x=sat(x);return x*x*(3-2*x)}
 const gauss=x=>exp(-x*x),f=new Uint8ClampedArray(3072)
 t=fract(t)
 const p=t*tau,beat=t*16
 const pulse=b=>exp(-3.9*min(fract(b),4.7*(1-fract(b))))
 const kick=pulse(beat),back=pulse((beat-1)/2)
 function put(x,y,r,g,b,a=1){
  const k=(y*64+x)*3,q=1-a
  f[k]=q*f[k]+a*r;f[k+1]=q*f[k+1]+a*g;f[k+2]=q*f[k+2]+a*b
 }
 // Five turns, marked at the pressing with a cue stripe. The camera nods
 // slowly. All positions on the platter, including the pickup, share one tilt.
 const tilt=.564+.085*sin(p-.5),front=sqrt(1-tilt*tilt)
 const cx=9.7,cy=7.1,rad=9.45,spin=p*5+.10*sin(3*p)
 const lift=fade((t-.805)/.05)*(1-fade((t-.937)/.063))
 const swing=.255+.399*(fade(t/.82)-fade((t-.848)/.1))
 const ax=20.05,az=-7.65,ay=cy+az*tilt-.87*front
 const bx=ax-11.55*sin(swing),bz=az+11.55*cos(swing)
 const by=cy+bz*tilt-1.9*front*lift
 const light=-.98+.24*cos(p)
 for(let y=0;y<16;y++)for(let x=0;x<22;x++){
  const u=x-cx,v=y-cy,z=v/tilt
  const r=hypot(u,z),angle=atan2(z,u)
  const d=hypot(u,(v-1.92*front)/tilt)
  const frontRim=sat((rad+.4-d)*tilt+.3)
  if(frontRim>0){
   const strand=gauss((u-6.5*cos(p+.3))/1.85)
   const edge=.80+.18*cos(.38*u-.75)+.28*strand
   const gap=sat((rad-d)*tilt+.16)
   const notch=.55+.45*sat(cos(7*(angle-spin))+.4)
   put(x,y,38*edge+57*strand,(115+97*gap)*edge*notch,(180+71*gap)*edge*notch,frontRim)
  }
  if(r>rad+1)continue
  const rel=angle-spin
  const cover=sat((rad-r)*tilt+.55)
  const gloss=abs(cos(angle-light+.035*r))**13
  const ring=.66+.34*cos(3.43*r-.15*cos(rel))
  const outer=gauss((r-8.98)/.81)
  const sheen=gloss*ring*(.92+.08*cos(4*rel))
  const cue=gauss(hypot(u-6.75*cos(spin),z-6.75*sin(spin))/1.28)
  const edge=(.78+.22*gloss)*outer
  put(x,y,11+108*sheen+42*edge+369*cue,19+198*sheen+221*edge+235*cue,54+197*sheen+199*edge+97*cue,cover)
  if(r<4.2){
   const label=sat((3.47-r)*tilt+.5),split=fade(.5+1.3*(u*cos(spin)+z*sin(spin)))
   const shine=gauss((r-2.95)/.64)
   put(x,y,255,48+119*split+28*shine,25+24*split+23*shine,label)
   put(x,y,255,255,228,sat(1.37-hypot(u,v)))
  }
 }
 // The stylus rides inwards, rises, then swings back above the record.
 // Keep the pivot fixed and the length of the arm constant in deck space.
 for(let y=0;y<14;y++)for(let x=7;x<23;x++){
  const dx=bx-ax,dy=by-ay-.56
  const q=sat(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))
  const shaft=hypot(x-ax-q*dx,y-ay-q*dy)
  const pivot=hypot(x-ax,y-ay),tip=hypot(x-bx,y-by+.48)
  const dark=sat(1.7-min(shaft,tip-.34,pivot-.53))
  if(dark>0)put(x,y,3,7,17,.92*dark)
  if(shaft<1.17){
   const highlight=gauss((q-.54-.36*sin(p))/.19)
   put(x,y,186+63*highlight,201+53*highlight,227+26*highlight,sat(1.17-shaft))
  }
  if(pivot<1.78){
   const steel=sat(1.55*abs(pivot-.15))
   put(x,y,54+151*steel,68+156*steel,103+147*steel,sat(1.78-pivot))
  }
  if(tip<1.53)put(x,y,255,104+90*lift,23+36*lift,sat(1.53-tip))
  const point=sat(1.1-hypot(x-bx,y-by-.41))
  if(point)put(x,y,255,249,203,point)
 }
 // Bespoke 8-pixel capitals. Keep counters, baseline and spacing fixed
 // while one soft reflection from the platter travels across the face.
 const letters=[
  [7,65,99,85,73,65,65,65,65],
  [5,14,17,17,17,31,17,17,17],
  [4,8,8,8,8,8,8,8,15],
  [5,14,17,17,17,17,17,17,14],
  [5,30,17,17,17,17,17,17,30],
  [3,7,2,2,2,2,2,2,7],
  [5,15,16,16,16,16,16,16,15]
 ]
 let x0=23
 for(const [w,...rows] of letters){
  for(let y=0;y<8;y++)for(let j=0;j<w;j++)if(rows[y]&(1<<(w-1-j))){
   const x=x0+j,h=gauss((x+.48*y-43-25*sin(p-.8))/4.3)
   put(x,y+1,255,225-8*y+68*h,148-10*y+154*h)
  }
  x0+=w+1
 }
 // Two-pixel bands. A staggered low-end attack, snare and shuffling
 // sixteenths animate an instrumental 120 BPM pattern, even with no audio.
 for(let band=0;band<14;band++){
  const q=band/13,delay=.055*band
  const wave=.5+.5*cos(tau*(1.34*q-3*t)+sin(2*p))
  const bass=kick*gauss(q/.33),snare=back*gauss((q-.55)/.26)
  const clap=pulse(beat*2+.32*band)*q*q
  const env=pulse(beat-delay)+.26*wave
  const h=min(6,.94+2.45*wave+1.21*env+2.8*bass+2.7*snare+2.2*clap)
  for(let y=0;y<6;y++){
   const cover=sat(h-y)
   if(!cover)continue
   const peak=sat(1.65-abs(h-y-.75))
   const a=cover*(.85+.15*peak)
   const r=y>3?255:10+41*peak,g=y>3?175-51*(y-4):109+25*y+61*peak,b=y>3?41:171+23*y+25*peak
   for(let j=0;j<2;j++)put(23+3*band+j,15-y,r,g,b,a)
  }
 }
 return f
}

const episodes41=[
 {name:'Kilimandscharo',description:'Stirnlampen am Grat, Sonnenaufgang und zwei Menschen am Uhuru Peak.',draws:[kibo41,uhuru41],poster:.81},
 {name:'Nachtfahrt',description:'Zwischen Neonbergen führen die Leitpfosten im Takt durch eine S-Kurve.',draws:[fahrt41],poster:.55},
 {name:'Tiefblau',description:'Ein Buckelwal springt aus dem Meer. Im Mondlicht bleibt eine Spur aus Gischt.',draws:[wal41],poster:.37},
 {name:'Side A',description:'Eine Nadel wandert zur Plattenmitte. Unter MALODIC springen die Pegel im Takt.',draws:[vinyl41],poster:.15}
]
function pixelScene41(fn,t){
 return fn(t).map(c=>Math.round(c*.85))
}
const cacheScene41=new Map()
function renderScene41(fn,name){
 if(cacheScene41.has(fn))return cacheScene41.get(fn)
 const f=Array.from({length:160},(_,i)=>pixelScene41(fn,i/160)),d=Array(160).fill(50)
 const shot={name,manual:true,cycle:8000}
 // Use finer gradations in the full-size master. Transparent pixels hold
 // already decoded colours. Fall back to the ordinary full-frame export.
 const pack=limit=>repackGif36({shot,f,d,data:movieGif(f,d,limit,{crop:false})},limit)
 let clip=pack(150000)
 if(clip.data.bytes.length>80000)clip=pack(80000)
 if(clip.data.bytes.length>80000||clip.data.frames!==160||clip.data.duration!==8000)
  throw Error('Das Motiv passt nicht in einen Programmplatz.')
 cacheScene41.set(fn,clip)
 return clip
}
function scenePlan41(indices){
 return indices.flatMap(i=>{
  const {name,draws}=episodes41[i]
  return draws.map((draw,index)=>({draw,name:draws.length>1?name+' · '+(index+1):name}))
 })
}

// Fixed cuts for the 72 s calm film followed by the 40 s set of four scenes.
// A programme always starts with an opaque image. These 9 slots alone may
// contain up to 320 frames, at exactly 50 ms each on the tested 4096 B profile.
function* reelSteps41(clips){
 const cuts=[288,470,660,832,1152,1440,1760,1952,2240]
 const quotas=[64,64,64,64,64,144,32,80,160,144,112,192,64,64]
 if(!Array.isArray(clips)||clips.length!==quotas.length)throw Error('14 Kapitel zu je 8 Sekunden erforderlich.')
 const sq=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
 function source(clip,id){
  const gif=clip.data.gif,g=new GifReader(gif),{palette_size:n,palette_offset:off}=g.frameInfo(0)
  if(g.width!==64||g.height!==16||g.numFrames()!==160||clip.d.length!==160||
     clip.f.length!==160||clip.d.some(d=>d!==50))throw Error('Format oder Dauer passen nicht.')
  const freq=new Uint32Array(n),prev=new Uint8Array(1024)
  const frames=Array.from({length:160},(_,i)=>{
   const h=g.frameInfo(i),frame=new Uint8Array(1024)
   if(h.interlaced||h.has_local_palette||h.disposal>1||h.width!==64||h.height!==16||
      h.x||h.y||h.delay!==5||(!i&&h.transparent_index!==null))throw Error('Ungeeignete GIF-Daten.')
   GifReaderLZWOutputIndexStream(gif,h.data_offset,frame,1024)
   for(let p=0;p<1024;p++){
    if(frame[p]===h.transparent_index)frame[p]=prev[p]
    else prev[p]=frame[p]
    freq[frame[p]]++
   }
   return frame
  })
  // Ward merge on the exact decoded colours. Each chapter keeps one palette
  // across any programme boundary. Preserve the dedicated black entry.
  const groups=Array.from(freq,(mass,i)=>{
   const rgb=Array.from(gif.slice(off+3*i,off+3*i+3))
   return {mass,ids:[i],rgb,lo:rgb,hi:rgb,black:!rgb.some(Boolean)}
  }).filter(c=>c.mass)

  // Limit colour outliers while staying close to the exact centroid.
  const cap=18
  const corrected=(x,l,h)=>Math.max(h-cap,Math.min(l+cap,x))
  while(groups.length>quotas[id]){
   let best=Infinity,a,b
   for(let x=0;x<groups.length;x++){
    const u=groups[x]
    if(u.black)continue
    for(let y=x+1;y<groups.length;y++){
     const v=groups[y]
     if(v.black)continue
     const d=sq(u.rgb,v.rgb)*(u.mass*v.mass/(u.mass+v.mass))

     if(d>=best)continue
     let error=d
     for(let k=0;k<3;k++){
      const lo=Math.min(u.lo[k],v.lo[k]),hi=Math.max(u.hi[k],v.hi[k])
      if(hi-lo>2*cap){error=Infinity;break}
      const mean=(u.rgb[k]*u.mass+v.rgb[k]*v.mass)/(u.mass+v.mass)
      error+=(corrected(mean,lo,hi)-mean)**2*(u.mass+v.mass)
     }
     if(error<best){best=error;a=x;b=y}
    }
   }
   if(!Number.isFinite(best))throw Error('Keine Palette für Kapitel '+id)
   const u=groups[a],v=groups[b]
   u.lo=u.lo.map((e,i)=>Math.min(e,v.lo[i]))
   u.hi=u.hi.map((e,i)=>Math.max(e,v.hi[i]))
   u.rgb=u.rgb.map((k,i)=>(k*u.mass+v.rgb[i]*v.mass)/(u.mass+v.mass))
   u.mass+=v.mass;u.ids.push(...v.ids);groups.splice(b,1)
  }
  const lookup=new Uint8Array(256)
  const colors=groups.map((c,i)=>{
   for(const k of c.ids)lookup[k]=i
   const [r,g,b]=c.rgb.map((v,i)=>Math.round(corrected(v,c.lo[i],c.hi[i])))
   return (r<<16)|(g<<8)|b
  })
  for(const frame of frames)for(let k=0;k<1024;k++)frame[k]=lookup[frame[k]]
  return {frames,colors}
 }
 // Number of LZW phrases is monotone in the byte count for a fixed minimum
 // code width. The actual encoding always uses the ordinary GIF writer.
 const table=new Int32Array(1<<19)
 let stamp=0
 function phrases(pixels){
  stamp+=2048
  let val=pixels[0],next=256
  for(let i=1;i<1024;i++){
   const k=(val<<8)|pixels[i],d=table[k]-stamp
   if(d<0){table[k]=stamp+next++;val=pixels[i]}else val=d
  }
  return next-255
 }
 function compact(cur,prev,n){
  let cost=phrases(cur),pix=cur,skip=null
  if(prev){
   const used=new Uint8Array(n)
   for(let i=0;i<1024;i++)if(cur[i]!==prev[i])used[cur[i]]=1
   const mark=used.indexOf(0)
   if(mark>=0){
    const del=cur.slice()
    for(let i=0;i<1024;i++)if(cur[i]===prev[i])del[i]=mark
    for(const cap of [1,3,8]){
     if(cap>1)for(let i=0;i<1024;){
      if(del[i]!==mark){i++;continue}
      let j=i+1
      while(del[j]===mark)j++
      if(j-i<cap)for(let k=i;k<j;k++)del[k]=cur[k]
      i=j
     }
     const size=phrases(del)
     if(size<cost){cost=size;pix=del.slice();skip=mark}
    }
   }
  }
  return {pix,skip}
 }
 const chapters=[]
 for(let id=0;id<clips.length;id++){
  chapters.push(source(clips[id],id))
  yield null
 }
 for(const [id,to] of cuts.entries()){
  const from=cuts[id-1]||0,first=Math.floor(from/160),last=Math.floor((to-1)/160)
  const span=chapters.slice(first,last+1)
  const palette=[...new Set(span.flatMap(s=>s.colors))]
  if(palette.length>256||to-from>320)throw Error('Schnitt überschreitet die Grenzen.')
  const tables=span.map(s=>s.colors.map(v=>palette.indexOf(v)))
  while(palette.length&(palette.length-1))palette.push(0)
  const buf=new Uint8Array(80000),writer=new GifWriter(buf,64,16,{palette,loop:0})
  const d=[],f=[]
  for(let k=from;k<to;k++){
   const c=Math.floor(k/160),j=k%160,s=chapters[c],map=tables[c-first]
   const {pix,skip}=compact(s.frames[j],k===from?null:s.frames[j-1],s.colors.length)
   const opts={delay:5,disposal:1}
   if(skip!==null)opts.transparent=map[skip]
   if(writer.addFrame(0,0,64,16,pix.map(v=>map[v]),opts)>79963)throw Error('Programm '+(id+1)+' zu groß.')
   d.push(50);f.push(clips[c].f[j])
  }
  const n=writer.end(),gif=buf.slice(0,n),reader=new GifReader(gif),rgba=new Uint8Array(4096)
  if(n>79964||reader.numFrames()!==to-from||reader.frameInfo(0).transparent_index!==null)throw Error('Ungültiger Schnitt.')
  for(let k=from;k<to;k++){
   const s=chapters[Math.floor(k/160)],pix=s.frames[k%160],h=reader.frameInfo(k-from)
   if(h.delay!==5||h.width!==64||h.height!==16)throw Error('Taktfehler.')
   reader.decodeAndBlitFrameRGBA(k-from,rgba)
   for(let p=0;p<1024;p++){
    const v=p*4,c=(rgba[v]<<16)|(rgba[v+1]<<8)|rgba[v+2]
    if(rgba[v+3]!==255||c!==s.colors[pix[p]])throw Error('Farbfehler bei Bild '+k)
   }
  }
  const bytes=nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif])
  const duration=d.length*50
  yield {shot:{name:'Premiere und Reise · '+(id+1),manual:true,cycle:duration},d,f,
   data:{gif,bytes,frames:d.length,duration,colors:palette.length,delta:false,lossy:true,transparent36:true,reel41:true}}
 }
}
