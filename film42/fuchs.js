// A moonlit tracking shot. The near ground travels 96 pixels, the distant
// layers 48 and 24. Each ends on its own first tree as the fox comes to rest.
function fuchs42(u){
 const {sin,cos,PI,exp,abs,sqrt,max,min,ceil,floor,hypot}=Math
 const sat=t=>min(1,max(0,t)),mix=(x,y,k)=>x+(y-x)*k
 const smooth=t=>(t=sat(t),t*t*(3-2*t)),g=t=>exp(-t*t)
 const P=2*PI,a=P*(u-floor(u)),t=8*(u-floor(u))
 const S=5,W=S*64,H=S*16,buf=new Uint32Array(W*H),img=new Uint8ClampedArray(3072)
 const rgb=(r,v,b)=>min(255,r+.5)<<16|min(255,v+.5)<<8|min(255,b+.5)
 const edge=(x,n)=>max(0,min(n,ceil(x*S-.5)))
 function span(j,l,r,color){
  const first=edge(l,W),last=edge(r,W)
  if(last>first)buf.fill(color,j*W+first,j*W+last)
 }
 function oval(cx,cy,rx,ry,color){
  const hi=edge(cy+ry,H)
  for(let j=edge(cy-ry,H);j<hi;j++){
   const y=((j+.5)/S-cy)/ry,w=rx*sqrt(max(0,1-y*y))
   span(j,cx-w,cx+w,color)
  }
 }
 function path(poly,color){
  let first=H,last=0
  for(const z of poly){const y=edge(z[1],H);first=min(first,y);last=max(last,y)}
  let cuts=[]
  for(let j=first;j<last;j++){
   const y=(j+.5)/S
   cuts.length=0
   let m=poly[poly.length-1]
   for(const n of poly){
    if((n[1]>y)!==(m[1]>y))cuts.push(m[0]+(n[0]-m[0])*(y-m[1])/(n[1]-m[1]))
    m=n
   }
   cuts.sort((x,y)=>x-y)
   for(let i=0;i<cuts.length;i+=2)span(j,cuts[i],cuts[i+1],color)
  }
 }
 function stroke(a,b,r,s,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1
  const p=(pt,d)=>[pt[0]+dy*d/l,pt[1]-dx*d/l]
  path([p(a,r),p(b,s),p(b,-s),p(a,-r)],color)
 }
 // Smooth acceleration, constant speed across the stream, and a soft stop.
 const travel=t<1.5?8*max(0,t-.5)**2:t<6.5?16*(t-1):96-8*max(0,7.5-t)**2
 const run=smooth((t-.58)/.89)*smooth((7.42-t)/.89)
 const stride=P*travel/9.6,bodyX=33.05-3.6*sin(P*travel/96)
 const pan=travel-bodyX
 const moon=10.6
 for(let j=0;j<H;j++){
  const y=(j+.5)/S,k=sat(.067+.288*floor(y/3))
  for(let i=0;i<W;i++){
   const x=(i+.5)/S,l=g((x-moon)/6.7)*g((y-3.76)/6)
   buf[j*W+i]=rgb(9+52*k+65*l,16+117*k+81*l,57+137*k+53*l)
  }
 }
 oval(moon,3.8,3.08,3.08,0xbce7ff)
 oval(moon-.14,3.64,2.77,2.77,0xfff5d2)
 for(const [x,y,d] of [[3.5,2.4,.4],[17.6,1.3,.44],[21,3.5,.37],[27.2,1.8,.46],[39.1,1.3,.42],[46.9,3.3,.33],[51.2,.92,.4],[61,3.32,.46]]){
  const r=d*(.9+.1*sin(a*2+x))
  oval(x,y,r,r,0xf4ffff)
 }
 function tree(x,y,w,b,color){
  if(x+w<0||x-w>64)return
  const h=b-y
  path([[x,y],[x+w*.61,y+h*.42],[x+w*.32,y+h*.38],[x+w*.83,y+h*.68],
   [x+w*.54,y+h*.62],[x+w,b],[x-w,b],[x-w*.54,y+h*.62],[x-w*.83,y+h*.68],
   [x-w*.32,y+h*.38],[x-w*.61,y+h*.42]],color)
 }
 // Moon, firs and pines recede in three distinct planes.
 for(let n=-1;n<=4;n++){
  const x=24*n-.25*travel
  for(const [at,y,w] of [[0,5.6,2.55],[4,6.32,2.4],[7,4.96,2.7],[10,7.2,2.64],[14,6,2.7],[17,7.5,2.9],[21,5.2,3.56]]){
   tree(x+at,y,w,12.4,0x235285)
  }
 }
 for(let n=-1;n<=2;n++){
  const x=48*n-.5*travel
  for(const [at,y,w] of [[1,-.8,4.34],[5.3,4.56,3.3],[9.1,7.2,3.5],[13.2,8.52,3.6],
   [17.6,5.61,3.4],[20.7,2.11,4.1],[24.8,5.75,3.4],[30.13,7.16,4.1],[36.32,9.12,3.13],
   [41.2,6.63,3.4],[44.5,2.95,3.2]]){
   tree(x+at,y,w,13.42,0x0b2548)
  }
 }
 // The stream widens towards the observer. Horizontal glints move downhill.
 const creek=48-pan
 for(let j=0;j<H;j++){
  const y=(j+.5)/S
  if(y<8.5)continue
  const center=creek+1.3*sin(1.13*y),w=(y-8.5)*1.46
  for(let i=0;i<W;i++){
   const x=(i+.5)/S,world=x+pan
   const offset=x-center-96*floor((x-center+48)/96),f=abs(offset)-w
   const bank=12.18+.28*sin(P*world/12)+.12*sin(P*world/6)
   if(f<0){
    const glint=max(0,sin(y*5-6*a+.53*sin(offset*.74+2*a))+.32*cos(offset+y*1.41))**2
    const stripe=g((offset-.75)/max(.4,w*.35))
    const reflection=g((x-bodyX-.9*sin(6*y+8*a))/3.75)*g((t-4)/.59)*(.35+.55*glint)
    buf[j*W+i]=rgb(9+48*glint+73*stripe+146*reflection,68+59*glint+90*stripe,
      117+78*glint+97*stripe-88*reflection)
   }else if(y>bank||y>10.23&&f<2.1){
    buf[j*W+i]=f<.67?0x7ad4db:y<bank+.68?0x41bdb4:y<bank+2.01?0x1a7580:0x061d32
   }
  }
 }
 for(let n=-1;n<=1;n++){
  const x=n*96-pan
  for(const [at,h,r] of [[-25,1.1,1.3],[-13,1.74,.94],[-3,1.26,.8],[5,.77,1.25],[18,1.67,.88],[25,2.12,1.13],[36,1.17,.72]]){
   const cx=x+at
   if(cx<-4||cx>68)continue
   const sway=.17*sin(3*a+at)
   path([[cx-1.6*r,14.4],[cx-r+sway,13-h],[cx-.4,13.18],[cx+sway,12.58-h*.88],
    [cx+.3,13.3],[cx+1.66*r+sway,12.9-h],[cx+r,14.2]],0x0c3645)
  }
  for(const d of [38.7,41.5,55.8,60.3]){
   oval(x+d,14+.46*sin(d),1.38,.73,0x183e54)
   oval(x+d-.14,13.8+.46*sin(d),1.11,.34,0x77aeaa)
  }
 }
 // One curious firefly hovers in front of the resting fox across the loop.
 const now=t>4?t-8:t,look=g((now-.06)/.51)
 const light=smooth((now+1.16)/.65)*smooth((1.05-now)/.61)
 if(light){
  const x=bodyX+10.14+6*(now+.18)**2+.64*sin(6*now),y=6.4-.92*sin(5*now)-.58*now
  oval(x,y,.76*light,.72*light,0xff9a0a)
  oval(x,y,.46*light,.45*light,0xfffea0)
 }
 for(const [x0,y0,j] of [[4,7,0],[25,6.7,2],[36,11,3],[57,8.5,4],[67,10,5],[81,7,6],[91,9,7]]){
  let x=x0-pan+sin(2*a+j)
  x-=96*floor((x+1)/96)
  if(x>65)continue
  const y=y0+.81*cos(a*3+2*j),r=(.48+.14*sin(2*a-j))*smooth((abs(x-bodyX+2)-9)/5)
  if(r>0)oval(x,y,r,r,0xffcf63)
 }
 // The airborne centre of mass follows a parabola. The body pitches before
 // takeoff, levels at the apex, then flexes at the wrists on landing.
 const jump=sat((t-3.11)/1.78),arc=4*jump*(1-jump)
 const air=smooth(jump/.21)*smooth((1-jump)/.21)
 const spring=g((t-3.01)/.16),land=g((t-4.99)/.19),ready=g((t-.74)/.26)
 const pitch=-.233*sin(P*jump)-.1*spring+.12*land+.032*run*sin(2*stride)*(1-air)
 const C=cos(pitch),R=sin(pitch)
 const bodyY=9.9+.11*cos(3*a)+.24*run*cos(2*stride)*(1-arc)-4.84*arc+.61*(spring+land)+.57*ready
 const local=(x,y)=>[bodyX+C*x-R*y,bodyY+C*y+R*x]
 const figure=(points,col)=>path(points.map(z=>local(z[0],z[1])),col)
 const dark=0x0b0510,sock=0x51112d,rust=0xc8391e,red=0xff4808,
       orange=0xff841b,rim=0xffb141,cream=0xfffee4
 const shade=smooth(1-arc*2)
 if(shade)oval(bodyX,14,5.09*shade,.51*shade,0x07192b)
 // Brush tail, driven from the hip with a phase lag at its white end.
 const upper=[],lower=[],line=[],underside=[]
 for(let i=0;i<=18;i++){
  const w=i/18,v=w*w
  const x=-2.72-9.2*w+.73*v*(1-run)
  const y=.49+.47*sin(PI*w)-3.36*v*(1-.83*air)
   +(.22+.89*w)*(run*.7*sin(stride-2.7*w)*(1-air)+.63*sin(3*a-w*1.66))
   +w*(1.02*spring+.78*land)+1.14*w*air*sin(P*jump-.7)
  const radius=.56*(1-w)+1.67*sin(PI*w)**.67
  upper.push(local(x,y-radius));lower.push(local(x,y+radius))
  line.push(local(x,y-radius*.66));underside.push(local(x,y+radius*.42))
 }
 const tuft=(up,down,start,color)=>path(up.slice(start).concat(down.slice(start).reverse()),color)
 tuft(upper,lower,0,red);tuft(underside,lower,0,rust);tuft(upper,line,0,orange)
 tuft(upper,lower,13,cream)
 path([upper[13],line[11],underside[13],lower[12],lower[15]],cream)
 // Diagonal pairs alternate during the trot. Forelegs reach for the bank
 // before the hind paws collect under the belly.
 function leg(front,near){
  const sign=front?1:-1,z=stride+((near===front)?0:PI)+.17*sign
  const base=(front?2.16:-2.26)+(near ? .49 : -.51)
  const hip=local(base,.48)
  const strideX=-1.85*run*sin(z),flex=run*max(0,-cos(z))
  const flight=smooth((jump-(front ? .008 : .08))/.225)*smooth(((front ? .94 : 1)-jump)/.22)
  const reach=sign*(near?3.12:1.88)
  const ankle=[mix(bodyX+base+strideX,hip[0]+reach,flight),
   mix(13.9-1.46*flex,hip[1]+(near?1.96:2.55)+.42*sin(P*jump)*sign,flight)]
  const knee=[mix(hip[0],ankle[0],.48)-sign*(.57+.56*flex),
   mix(hip[1],ankle[1],.46)+.11]
  const fur=near?(front?orange:red):0xa12e28
  stroke(hip,knee,front ? .83 : 1.19,.79,fur)
  oval(knee[0],knee[1],.72,.59,fur)
  const foot=near?rgb(94+149*air,17+57*air,45-18*air):sock
  stroke(knee,ankle,.61,.46,foot)
  oval(ankle[0]+.28,ankle[1],.78,.53,foot)
 }
 leg(true,false);leg(false,false)
 figure([[-3.97,.41],[-3.76,-.81],[-3.18,-1.34],[-1.28,-1.77],[.96,-1.69],[3,-2.16],
   [4.1,-.44],[3.57,1.42],[2.46,2.17],[.8,1.64],[-1.31,1.52],[-2.85,1.94],[-3.74,1.52]],red)
 figure([[-3.74,-.62],[-3.2,-1.42],[-1.21,-1.91],[1.09,-1.89],[3.38,-2.3],
   [3.02,-.84],[-1,-1.04]],orange)
 figure([[-3.4,-1.28],[-1.29,-1.93],[1.2,-1.94],[.64,-1.59],[-1.48,-1.56]],rim)
 figure([[-2.7,.76],[1.84,.93],[3.18,-.16],[3,1.97],[.74,1.52],[-1.5,1.61]],rust)
 figure([[1.83,-.44],[4.81,-.77],[4.21,.85],[3.63,.69],[3.68,1.43],[3.25,1.1],[2.56,2.07],[2.41,.84]],cream)
 leg(false,true);leg(true,true)
 // The ears fold in the wind and twitch independently at rest.
 const headX=4.18+.64*air,headY=-1.28+.58*air+.31*ready+.12*run*sin(2*stride)
 const head=(x,y)=>local(headX+x+.19*look*y,headY+y-look*(.58+.095*x+.14*sin(5*now)))
 const face=(p,c)=>path(p.map(([x,y])=>head(x,y)),c)
 for(const side of [1,-1]){
  const x=1.52*side-.58
  const tip=x-.2-.72*run-.92*air+.34*sin(5*a+side)+side*.4
  const y=-4.82+1.21*air+.42*run+.32*sin(4*a+side)
  face([[x-1.53,-.89],[tip,y],[x+1.32,-1.1]],side<0?orange:red)
  face([[x-.39,-1.49],[tip,y+1.21],[x+.62,-1.33]],rust)
  face([[tip-.19,y+.61],[tip,y-.03],[tip+.55,y+.61]],rim)
 }
 face([[-2.74,-1.3],[-1.67,-1.86],[.8,-2.04],[1.78,-1.3],[2.45,.02],[3.73,.35],
   [3.02,1.35],[1.14,2.13],[-.37,2.11],[-1.7,1.45],[-2.73,.43],[-2.1,.36]],orange)
 face([[-2.44,-1.15],[-1.73,-1.87],[.7,-2.12],[1.74,-1.45],[-.55,-1.34]],rim)
 face([[-2.71,-.24],[-.88,.27],[.32,.95],[1.8,.91],[3.69,.2],[3.44,1.16],
   [1.32,2.11],[-.18,2.25],[-1.72,1.46],[-1.15,1.39],[-2.63,.78],[-2.07,.63]],cream)
 const eye=head(.82,-.56),snout=head(3.71,.29)
 const blink=g((t-.42)/.089)+g((t-7.31)/.089)
 oval(...eye,.89,1.04-.84*blink,dark)
 if(blink<.5)oval(eye[0]+.37,eye[1]-.58,.19,.22,cream)
 oval(...snout,.73,.61,dark)
 for(let j=0,k=0;j<16;j++)for(let i=0;i<64;i++){
  let r=0,v=0,b=0
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   const z=buf[(S*j+y)*W+S*i+x]
   r+=z>>16;v+=z>>8&255;b+=z&255
  }
  img[k++]=r/(S*S);img[k++]=v/(S*S);img[k++]=b/(S*S)
 }
 return img
}
