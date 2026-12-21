'use strict'
const party27=(()=>{
 const {sin,cos,hypot,atan2,round,floor,abs,max,min,exp,sqrt}=Math,T=2*Math.PI
 const frac=x=>x-floor(x),sat=x=>min(1,max(0,x)),pulse=u=>(.5+.5*cos(u))**3
 const palette=(...c)=>c.map(x=>[x>>16,(x>>8)&255,x&255])
 const ice=palette(0,0x141044,0x193e92,0x169ae9,0x48f5ff,0xd4ffff,0xffffff)
 const pink=palette(0,0x290e43,0x78166c,0xce1d95,0xff51bc,0xffbdde,0xffffff)
 const fire=palette(0,0x330a16,0x941b14,0xff420e,0xff9421,0xffe26e,0xffffec)
 function canvas(){
  const f=new Uint8ClampedArray(3072)
  function put(x,y,p,n,over=false){
   x=round(x);y=round(y)
   if(x<0||x>63||y<0||y>15)return
   const i=(64*y+x)*3,c=p[round(sat(n/6)*6)]
   if(over||c[0]+c[1]+c[2]>=f[i]+f[i+1]+f[i+2])f.set(c,i)
  }
  function line(a,b,c,d,p,n,r=1.05){
   const u=c-a,v=d-b,l=u*u+v*v||1
   for(let y=max(0,floor(min(b,d)-r));y<=min(15,max(b,d)+r);y++)
    for(let x=max(0,floor(min(a,c)-r));x<=min(63,max(a,c)+r);x++){
     const t=sat(((x-a)*u+(y-b)*v)/l)
     put(x,y,p,n*sat((r-hypot(x-a-u*t,y-b-v*t))*1.36))
    }
  }
  function star(x,y,p,z){
   line(x-1.6*z,y,x+1.6*z,y,p,z*4)
   line(x,y-1.6*z,x,y+1.6*z,p,z*4)
   put(x,y,p,z*6)
  }
  return {f,put,line,star}
 }
 // Mirror facets rotate in spherical coordinates. The two light rigs cast
 // opposite caustics on the floor, extending the scene past the ball.
 function disco(t){
  const u=T*frac(t),b=pulse(8*u),{f,put,line,star}=canvas()
  for(let s of [-1,1]){
   const p=s===1?pink:ice
   for(let i=0;i<4;i++){
    const a=frac(t*2+i/4),z=sin(Math.PI*a)
    line(31.5+5*s,5.5,31.5+s*(9+25*a),12-14*a,p,z*(2.5+b*.85),1.05)
   }
   for(let i=0;i<7;i++){
    const q=T*frac(i*.618+t*2*s),k=10+3.1*i
    star(31.5+s*(k+1.8*cos(q)),5.6+3.7*sin(q+i),i%3?p:ice,.16+.83*pulse(q+i*1.6))
   }
   for(let i=0;i<3;i++){
    const x=31.5+s*(4+24*frac(t*2+i/3))
    line(x-1,15,x+1,15,p,3+b,1.05)
    line(31.5+(x-31.5)*.8,13,31.5+(x-31.5)*.8+s,13,p,1.8)
   }
  }
  const cy=5.75-.32*cos(4*u),r=5.85
  for(let y=0;y<13;y++)for(let x=25;x<39;x++){
   const X=(x-31.5)/r,Y=(y-cy)/r,q=X*X+Y*Y
   if(q>1.17)continue
   if(q>1){put(x,y,ice,0,true);continue}
   const z=sqrt(1-q),angle=atan2(X,z),col=angle*3.8+12*t
   const k=floor(col),row=floor((Y+1)*5)
   const facet=.5+.5*cos(T*(k/4+(row%3)*.33))
   const gleam=exp(-19*((X+.39-.36*cos(2*u))**2+(Y+.38)**2))+exp(-21*((X-.52)**2+(Y-.3+.28*sin(2*u))**2))
   const p=X+Y*.53+.16*cos(u)<.22?ice:pink
   const v=1.1+facet*(2.3+z)+4.8*gleam+2.9*q**7+.6*b
   put(x,y,p,v*(frac(col)<.17&&q<.8?.25:1),true)
  }
  star(28.3+1.9*cos(2*u),3.1+.75*sin(2*u),ice,.8+.48*pulse(4*u))
  star(35,8.2+1.2*sin(2*u),pink,.65+.58*pulse(4*u+Math.PI))
  line(29,13,34,13,ice,2)
  line(30,14,33,14,pink,2.5+b)
  return f
 }
 // Performers share the downbeat. Arm, spine and leg angles have independent phases.
 function groove(t){
  const u=T*frac(t),{f,put,line}=canvas()
  for(let i=0;i<5;i++){
   const p=[ice,pink,fire,ice,pink][i],s=i>2?-1:1,phase=i*T/5
   const v=4*u+phase*.6,b=.5+.5*sin(8*u+i*.6)
   const x=7+12.4*i+1.05*sin(v),hip=9+b,y=hip-3.8,h=x+1.1*sin(v+.55)
   const head=h+.45*sin(v+1.3)
   const beam=7+12.4*i+7*cos(u+i)
   line(beam,0,x,13,p,1,1.95)
   for(let j of [-1,1]){
    const knee=x+j*(2.25+.65*cos(v))+.45*sin(v),foot=7+12.4*i+2.8*j
    const lift=sat(sin(v)*j-.36)*2.6
    line(x,hip,knee,hip+1.95-lift*.58,p,4,1.19)
    line(knee,hip+1.95-lift*.58,foot,14-lift,p,4,1.08)
    line(foot,14-lift,foot+j*.83,14-lift,p,5,.88)
    const a=sin(2*u+phase+j*.9),rise=i===2?.8+.19*sin(v):.27+.71*a
    const elbow=h+2.45*j+.55*cos(v)*s,ey=y+.5-1.7*rise
    const hand=elbow+j*(1.6+1.6*sin(v+phase+1.2*j)),hy=ey-2.95*rise
    line(h,y+.55,elbow,ey,p,4,1)
    line(elbow,ey,hand,hy,p,5,1.02)
   }
   line(x,hip,h,y,p,4.35,1.49)
   line(head,y-2.3,head,y-1.97,p,5.5,1.46)
   line(2+12.4*i,15,11.8+12.4*i,15,p,1+b)
  }
  return f
 }
 // A standing wave between two moving speaker cones.
 function sub(t){
  const u=T*frac(t),b=pulse(8*u),{f,put,line}=canvas()
  for(let side of [-1,1]){
   const cx=31.5+side*22.5,p=side>0?fire:ice
   for(let y=0;y<16;y++)for(let x=cx-8;x<=cx+8;x++){
    const a=atan2(y-7.5,x-cx),r=hypot(y-7.5,x-cx)
    const rim=exp(-3.2*(r-6.75)**2)*(2.2+3.7*pulse(3*a+u*side*3))
    const roll=exp(-3.3*(r-4.8-.5*b)**2)*(1.7+1.3*b)
    const dome=exp(-1.6*(r-1.7-b*.75)**2)*(3.1+1.8*cos(a+2.2)+b)
    put(x,y,p,rim+roll+dome)
   }
   for(let k=0;k<2;k++){
    const z=frac(4*t+.5*k),xx=cx-side*(8+10*z)
    line(xx,7.5-6*(1-z),xx,7.5+6*(1-z),p,(1-z)*1.8)
   }
  }
  let last=7.5
  for(let x=16;x<=47;x++){
   const s=(x-16)/31,a=T*s,env=sin(Math.PI*s)**.7,p=x<32?ice:fire
   const h=env*((3.55+1.85*b)*sin(2*a-4*u)+1.4*cos(3*a+2*u))
   const y=7.5+h
   line(x,7.5,x,y,p,1)
   line(x-1,last,x,y,p,5.4,1.22)
   line(x-1,15-last,x,15-y,p,2.7,1.07)
   last=y
   put(x,7.5,p,1)
  }
  return f
 }
 // The eyes track a passing light. A shutter-like blink sweeps the upper lids.
 function panther(t){
  const u=T*frac(t),{f,put,line}=canvas()
  const b=pulse(8*u),open=(1-.985*(.5+.5*cos(u-4.23))**58)*(.83+.12*cos(3*u)+.05*b)
  const gaze=3.35*Math.tanh(2.5*sin(u))+.58*cos(3*u)
  for(const s of [-1,1]){
   const cx=31.5+14*s,eye=cx+gaze,cy=8.3+.32*sin(2*u)
   for(let j=0;j<3;j++){
    const dx=3.5*sin(2*u+j*.58)
    line(cx+s*(7+j),6+j*2,cx+s*(12+dx*.53),1+j*3,pink,2.2+.65*cos(u*4-j),.95)
   }
   for(let x=0;x<64;x++){
    const d=(x-cx)*s/9
    if(abs(d)>1.05)continue
    const center=cy-2.95*d-1.42*d*d
    const half=4.4*open*sat(1-d*d)**.93
    const top=center-half,bot=center+half
    for(let y=0;y<16;y++){
     const v=y-center,z=y-cy,ix=x-eye,r=hypot(ix,z)
     const glow=.5+.5*cos(17*atan2(z,ix)+r+2*u)
     const iris=3.7+.83*glow+.7*cos(r*.9+4*u)+.5*b
     const slit=sat((abs(ix)-(.90+.55*b)*sat(1-(z/4)**2)) *1.8)
     const lum=iris*slit*sat(5.1-r)+1.55*sat(r-4.1)+5.5*exp(-1.35*((ix+1.25)**2+(z+2)**2))
     put(x,y,fire,lum*sat(half-abs(v)+.55))
     put(x,y,fire,3.8*sat(1.05-abs(y-top)))
     put(x,y,pink,2.8*sat(1-abs(y-top+2.35))*sat(1.25+d))
     put(x,y,fire,2.9*sat(1-abs(y-bot)))
    }
   }
   line(31.5+s*2,14,31.5,15,fire,2.1+.65*b)
   line(31.5+s*3.4,11,31.5+s*2,13,pink,1.5)
  }
  return f
 }
 return [
  {name:'Spiegelkugel',poster:.05,beats:8,draw:disco},
  {name:'Groove Crew',poster:.15,beats:8,draw:groove},
  {name:'Subwoofer',poster:.125,beats:8,draw:sub},
  {name:'Panther',poster:.025,beats:8,draw:panther}
 ]
})()
