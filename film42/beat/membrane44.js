// One driver, two waveguides. t is measured in quarter notes.
function membrane44(t){
 const {PI,sin,cos,sqrt,exp,abs,max,min,floor,hypot}=Math
 const tau=2*PI,sq=x=>x*x,g=x=>exp(-x*x),unit=x=>max(0,min(1,x))
 const out=new Uint8ClampedArray(3072)
 const beat=floor(t),u=t-beat,angle=t*tau/16
 const drive=n=>[1,.85,.91,.86][n&3]*(.92+.08*cos(n*tau/16))
 // A fast attack at the kick, followed by the damped return of the cone.
 const hit=drive(beat)*exp(-4.65*u),lead=drive(beat+1)*g((1-u)/.075)
 const depth=hit*cos(12.4*u)+lead
 const cap=2.2/(1-.37*depth),throat=5.18+.34*depth
 const spin=.59*sin(2*angle),lx=-.62*cos(spin)+.36*sin(spin),ly=-sqrt(.77-lx*lx)
 const steps=[]
 for(let back=0;back<=1;back++){
  const age=u+back,accent=drive(beat-back)
  steps.push({r:9.9+21*age,h:3+5*age,v:unit((1.37-age)*2.65)*accent,
   hot:((beat-back)&3)===0})
 }
 // Dust is born at the rim. Use the launch beat as its seed so trajectories
 // cross beat and programme boundaries without particles teleporting.
 const flecks=[]
 const rand=i=>{const x=sin(i*45.139+1.6)*7351.439;return x-floor(x)}
 for(const side of [-1,1])for(let prev=0;prev<3;prev++){
  const n=(beat-prev)&15
  for(let j=0;j<7;j++){
   const k=n*70+j*5+(side>0?35:0),life=.89+rand(k)*1.27
   const a=u+prev-rand(k+1)*.12
   if(a<0||a>=life)continue
   const velocity=8+rand(k+2)*17
   const x=8.6+velocity*(1-exp(-a*.95))
   const y=(rand(k+3)-.5)*10.4+(rand(k+4)-.68)*10.3*a+3.1*a*a
   if(abs(y)>9)continue
   const b=unit(a*9)*unit((life-a)*2.3)*drive(n)
   flecks.push([32+side*x,8+y,b,j%3===0])
  }
 }
 const S=3
 for(let j=0;j<16;j++)for(let i=0;i<64;i++){
  let R=0,G=0,B=0
  for(let b=0;b<S;b++)for(let a=0;a<S;a++){
   const x=i+(a+.5)/S-32,y=j+(b+.5)/S-8,X=abs(x),Y=abs(y)
   const r=hypot(x,y),nx=x/r,ny=y/r
   const sun=nx*lx+ny*ly
   let red=0,green=0,blue=0
   if(r<7.88){
    // The stationary brushed basket surrounds a radial suspension roll.
    const rim=g((r-7.27)/.57)
    const gleam=.54+.84*sq(sun)+.29*max(0,sun)
    const flange=rim*gleam*(.93+.37*hit)
    const roll=g((r-5.69)/.39)*(.49+.81*sq(sun-.24))
    const light=flange+.66*roll
    red=light*58+rim*18;green=light*253;blue=light*317+7
    if(r<throat){
     const q=unit((r-cap)/(throat-cap)),slope=.46+.6*depth
     const cone=(.12+.52*sq(sun+.28)+.65*depth*g((q-.73)/.34))*(.36+.56*q)
     const streak=g((sun-slope)/.29)*g((q-.6)/.46)
     red=4+cone*16+streak*31
     green=cone*125+streak*91
     blue=cone*231+streak*95+13
    }
    // A convex spun-copper dust cap with a dark gasket and a moving glint.
    if(r<cap+.38){
     const q=min(1,r/cap),z=sqrt(1-q*q)
     const dot=unit(q*sun+.48*z)
     const shine=g((x/cap-lx*.67)/.47)*g((y/cap-ly*.67)/.43)
     const copper=unit(.49+.67*dot+.18*(hit+lead)+.4*g((q-.87)/.09))
     const mask=unit((cap+.16-r)*3.2)
     red=mask*(305*copper+92*shine)
     green=mask*(163*sq(copper)+181*shine+31*(hit+lead))
     blue=mask*(16*copper+206*shine+13*(hit+lead))
    }
   }else if(X<9.5){
    const plate=unit((9.5-X)*2)*unit((7.9-Y)*2)
    const bolt=g(hypot(X-8.1,Y-6.2)/.78)
    const trim=.58*g((X-9.15)/.39)+.28*g((Y-7.6)/.5)
    red=plate*(9+6*trim+267*bolt)
    green=plate*(19+84*trim+151*bolt)
    blue=plate*(39+141*trim+28*bolt)
   }else{
    const d=X-9.5,edge=unit((32-X)*.48)
    const bend=Y-(3.48+d*.164)
    const rails=g(bend/.42)*(.39+.61*g((d-19*u)/5))
    const level=.68*edge*rails
    red=4*level;green=74*level;blue=202*level
    // Curved compression fronts expand out of the cabinet, with a much
    // fainter second ridge just behind the leading edge.
    for(const w of steps){
     const h=w.h+.13*(x<0?sin(angle):cos(angle)),l=unit((h+.4-Y)*.83)
     const s=X-w.r+sq(y)*.075
     const power=w.v*l*edge
     const core=power*(g(s/.82)+.33*g((s+3.28)/.65))
     const halo=power*g(s/2.09)
     if(w.hot){
      red+=core*345+halo*76;green+=core*178+halo*42;blue+=core*40+halo*11
     }else{
      red+=core*56;green+=core*232+halo*63;blue+=core*328+halo*71
     }
    }
    const pulse=.53+.47*cos(PI*((d/22)-u))**4
    const osc=(1.34+.87*sin(2*angle))*sin(.65*d-tau*u)*pulse
    const trace=edge*(g((y-osc)/.6)*.68+g((y-osc)/1.57)*.14)
    red+=10*trace;green+=149*trace;blue+=253*trace
   }
   R+=red;G+=green;B+=blue
  }
  for(const [x,y,v,hot] of flecks){
   const dx=i+.5-x,dy=j+.5-y
   if(abs(dx)>1.65||abs(dy)>1.65)continue
   const s=v*exp(-(dx*dx+dy*dy)/(hot ? .56 : .35))
   R+=S*S*s*321;G+=S*S*s*(hot?168:95);B+=S*S*s*19
  }
  const k=(j*64+i)*3
  out[k]=R/(S*S);out[k+1]=G/(S*S);out[k+2]=B/(S*S)
 }
 return out
}
