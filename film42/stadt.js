// A midnight harbour. The skyline is hand-set on the native LED grid.
// Each shell rises, fans out under drag, then falls behind the quay.
function stadt42(t){
 const {sin,cos,min,max,exp,PI,floor}=Math
 const tau=2*PI,phase=t*tau, out=new Uint8ClampedArray(3072)
 const sat=x=>min(1,max(0,x))
 const smooth=x=>(x=sat(x),x*x*(3-2*x))
 const put=(x,y,r,g,b)=>{
  const k=3*(64*y+x)
  out[k]=r;out[k+1]=g;out[k+2]=b
 }
 const add=(x,y,c,a)=>{
  const k=3*(64*y+x)
  out[k]+=a*c[0];out[k+1]+=a*c[1];out[k+2]+=a*c[2]
 }
 function light(x,y,c,a){
  if(a<=0||x<0||x>=63||y<=-1||y>=11)return
  const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j)
  if(j>=0){add(i,j,c,a*(1-u)*(1-v));add(i+1,j,c,a*u*(1-v))}
  add(i,j+1,c,a*(1-u)*v);add(i+1,j+1,c,a*u*v)
 }
 const gold=[255,164,43],pearl=[255,234,162],copper=[183,62,15]
 for(let y=0;y<12;y++)for(let x=0;x<64;x++){
  const z=(y/11)**3
  put(x,y,1+31*z,1+6*z,2+z)
 }
 for(const [x,y] of [[1,2],[11,1],[25,0],[34,2],[40,0],[51,3],[61,1]])
  add(x,y,gold,.3+.03*cos(phase*2+3*x))
 // A thin crescent, clear of the largest shells.
 for(const [x,y,v] of [[14,0,.62],[13,1,.95],[13,2,.98],[14,3,.9],[15,3,.92],[16,2,.56]])
  add(x,y,pearl,v)
 const shells=[
  [.05,27,4.35,7,[255,59,68],8],
  [1.01,38,4.32,6.23,[255,153,24],9],
  [1.48,23,4.35,6.15,[83,217,104],8],
  [2.91,33,4.38,7.3,[246,108,33],10],
  [4.1,41,3.8,5.4,[255,55,80],8],
  [4.63,23,4.5,4.4,[255,130,35],7],
  [5.43,30,4.4,6.8,[255,166,35],10],
  [6.32,39,4.26,6.7,[71,214,106],8],
  [6.85,23,4.52,5.4,[255,91,35],9]
 ]
 for(const [at,x,y,r,color,count] of shells){
  const age=(t*8-at+9)%8-1
  if(age<-.64||age>1.94)continue
  const tilt=sin(at*8)*3.2
  if(age<0){
   for(let j=5;j>=0;j--){
    const q=-(age-.052*j)/.64
    light(x+tilt*q,y+(11-y)*q*(.56+.44*q),j?gold:pearl,1.3*(1-j/5)**2)
   }
   continue
  }
  const fade=smooth((1.76-age)/.86),lightUp=exp(-age*age*21)
  for(let j=0;j<=10;j++)for(let i=x-8;i<=x+8;i++){
   const d=(i-x)**2+(j-y)**2
   add(i,j,color,(.23*lightUp+.043*fade)*exp(-d/18))
  }
  light(x,y,pearl,1.36*lightUp)
  for(let p=0;p<count;p++){
   const a=tau*p/count+at*.61+.046*sin(p*9)
   const size=r*(.9+.13*cos(p*17.67+at))
   const drag=2.46+.33*cos(p*4.4+at)
   const life=fade*(.9+.1*sin(8*age+p*11))*(.89+.11*cos(p*4.29+age*7))
   const reach=size*(1-exp(-drag*age))
   const spread=reach*cos(a),height=reach*sin(a)*.78
   const gap=.24+.76*smooth((age-.72)/.9)
   for(let j=7;j>=0;j--){
    const d=1-j*(1-gap)/7
    const dx=x+spread*d+.57*age*age
    const dy=y+height*d+1.22*age*age*d*d-.37*age
    const tail=life*(2.2-j*.15)/(j?3.08:1)*(.5+.5*smooth(reach/4))
    light(dx,dy,color,tail*(j?1:.66))
    if(!j)light(dx,dy,pearl,life*(.94+.34*cos(p+age*13)))
   }
   if((p&1)&&age>.38){
    const q=age-.38,arc=a+PI/count,d=.43*size*(1-exp(-q*2.7))
    light(x+d*cos(arc)+.55*q*q,y+.8*d*sin(arc)+1.2*q*q,pearl,
     1.14*life*smooth(4*q))
   }
  }
 }
 // Lamps, cornices, timber, slate and copper. Spaces leave sky showing.
 const paint={
  '.':[2,1,1],i:[131,29,5],m:[176,74,16],l:[186,91,13],
  h:[240,113,24],o:copper,p:pearl,a:gold,w:[132,66,8],
  b:[13,98,72],r:[245,35,13],v:[98,17,3]
 }
 function block(x,rows){
  const top=12-rows.length
  rows.forEach((s,j)=>{for(let i=0;i<s.length;i++){
   const c=paint[s[i]]
   if(c)put(x+i,top+j,...c)
  }})
 }
 block(0,['i.','iiii','a.o.','....','h.p.','....','..o.','a...','....'])
 block(4,['   r','   l','  ili','  h.h',' i.m.i','lllllll','i.....i','i.p.a.i','v.....v','i.a.o.i','i.....i','.......'])
 block(11,['  i',' l.i','i...l','.l.a.','.....','.a.h.','.....'])
 block(16,['  i','  i','liii','..h..','.....','m.a.o','.....'])
 block(21,['.i. ','...i.','i..a.','.....'])
 block(26,['..','..'])
 block(37,[' .i','....','a..w','....'])
 block(41,['  i',' lvi','l...i','..a..','.....','w.o..','.....'])
 block(46,['  i',' ili','ii.ii','i...i','i.a.i','i...i','i.p.i','i...i','.....'])
 block(51,['iii','..i','o.i','..i','.ai','...'])
 block(54,['    r','    i','   mlb',' iii.b',' i...b',' i.p.b','li...bl','i..a..v','i....av','i..o..v','i....pv','.......'])
 block(61,[' .i','i..','..a','...','o.a','...'])
 // Low lamps on the outer piers.
 for(const x of [1,6,13,16,22,26,30,35,38,43,49,53,58,63])add(x,11,gold,x%2?.39:.65)
 for(let x=0;x<64;x++)put(x,12,2,1,2)
 // Light from the city and the airbursts, broken into moving wavelets.
 for(let y=13;y<16;y++)for(let x=0;x<64;x++){
  const d=y-13
  const q=2*phase+d*3+.68*x
  const tilt=.85*sin(q)+.58*cos(3*phase-1.15*x-d*2.7)
  const u=x+tilt*(.6+.47*d)
  const mask=.03+.97*smooth(.37+.49*sin(2*phase-.69*x+d*2.2)+.32*sin(q*2.1-.2*phase))
  if(mask<.18)continue
  const l=max(0,min(63,floor(u))),r=max(0,min(63,l+1)),v=sat(u-l)
  const reflect=[0,0,0]
  for(let i=0;i<12;i++){
   const a=3*(i*64+l),b=3*(i*64+r)
   const weight=mask*(.46-.064*d)*(i>7?1:.50)
   for(let c=0;c<3;c++)reflect[c]+=weight*((1-v)*out[a+c]+v*out[b+c])
  }
  put(x,y,...reflect.map(v=>v<24?0:Math.round(v/8)*8))
 }
 return out
}
