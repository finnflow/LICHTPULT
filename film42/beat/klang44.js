// The sixteen steps are pitched to the four bars of the recorded arp.
// Each pad is replaced ahead of the playhead, never during its attack.
function sequenz44(t){
 const {sin,PI,exp,floor}=Math
 const {light,add,finish,frac,gauss,s,cyan,ice,flame,gold,pink,iris}=stage44(t)
 const notes=[54,61,66,68,69,64,61,66,57,61,68,66,61,64,69,68,
  50,57,62,64,66,61,57,62,54,57,64,62,57,61,66,64,
  57,64,69,71,73,68,64,69,61,64,71,69,64,68,73,71,
  52,59,64,66,68,62,59,64,56,59,66,64,59,62,68,66]
 const accents=[0,3,6,8,11,14],head=t*4
 const row=i=>12.2-(notes[(i+64)%64]-50)*.442
 for(let j=0;j<16;j++){
  const last=j+16*floor((head-j)/16),age=head-last
  const swap=s((age-5.8)/6.7),high=accents.includes(j)
  const y=row(last)*(1-swap)+row(last+16)*swap
  const x=1.5+4*j,attack=exp(-age*.68),near=gauss((16-age)/1.1)
  const color=high?flame:cyan
  // Isolated step heads, glass stems and a four-beat guide rail.
  for(let k=0;k<2;k++){
   const u=4*j+k+1
   for(let v=1;v<14;v++){
    const d=v-y
    const stem=s(d)*(.13+.23*attack)*(.95-.38*(v-y)/11)
    const cap=(.85+.34*attack+.29*near)*gauss(d/.88)
    add(u,v,color,cap+stem)
    add(u,v,high?gold:ice,attack*.68*gauss((d+.42)/.88))
   }
   add(u,15,high?flame:j%4?iris:cyan,(j%4 ? .45 : .79)+attack*.6)
  }
  light(x,y-1.6-2.7*age,high?gold:ice,attack*(high?1.32:.78),.77)
  light(x,14,high?gold:cyan,attack*.78,.95)
 }
 // A continuous comet actually meets each pad at the note onset.
 for(let i=0;i<17;i++){
  const pos=head-.086*i,n=floor(pos),p=frac(pos)
  const y=row(n)+(row(n+1)-row(n))*s(p)-1.42*sin(PI*p)
  const x=frac((pos+.375)/16)*64
  const c=i<4?ice:i<10?pink:iris
  for(const u of [x,x-64,x+64])light(u,y,c,1.08*exp(-i*.111),i<3 ? .93 : .67)
 }
 return finish()
}

// Three fine threads of amber, ochre and champagne. Note carriers follow
// the melody in the break, with no beat-driven intensity modulation.
function schweben44(t){
 const {sin,cos,PI,floor,exp}=Math
 const {light,add,finish,frac,gauss,s}=stage44(t)
 const tau=PI*2,p=t*tau/16
 const hook=[0,1,1.5,2.5,3,4,5,5.5,6.5,8,9,9.5,10.5,11,12,13,13.5,14.5,15]
 const pitch=[78,73,76,69,73,69,73,74,78,76,73,76,71,73,68,71,73,71,68]
 const silk=[[255,152,22],[250,76,10],[255,191,52]],cream=[255,225,129]
 function thread(x,j){
  const u=(x-31.5)/32,theta=x*.113-2*p+j*tau/3+.51*sin(u*3+p)
  const swell=3.88+1.65*sin(3*p+u*2.7)
  return 7.5+1.64*sin(3.1*u+p)+swell*sin(theta)
 }
 for(let x=0;x<64;x++){
  for(let j=0;j<3;j++){
   const y=thread(x,j),v=.5+.5*cos(.116*x-2*p+j*tau/3)
   const gain=.52+.42*v+.13*sin(.16*x+j+3*p)
   for(let k=floor(y)-1;k<=y+2;k++){
    const d=y-k
    add(x,k,silk[j],gain*(gauss(d/.71)+.12*gauss(d/1.26)))
   }
  }
 }
 for(let i=0;i<hook.length;i++){
  const age=16*frac((t-hook[i])/16)
  if(age>2.95)continue
  const j=i%3,dir=i%2?1:-1
  const start=5+5.23*(pitch[i]-68),end=32+dir*37
  const x=start+(end-start)*(.13*age+.073*age*age)
  const a=s((2.95-age)/1.9)*(.84+.16*exp(-4*age))
  const y=thread(x,j)
  light(x,y,cream,1.34*a,.92)
  for(let k=1;k<=8;k++){
   const u=x-dir*k*.61
   light(u,thread(u,j),silk[j],a*.53*exp(-k*.24),.67)
  }
  for(let k=0;k<3;k++){
   const h=x-dir*(1+age*(2+k*1.35)),z=thread(h,j)+(k%2?1:-1)*age*(1.15+.7*k)
   light(h,z,cream,.72*a*gauss((age-1.04)/.87),.66)
  }
 }
 return finish()
}

// Pair the backbeat with reflected shutters. The hook changes the inner
// facets, while the two outer banks keep moving between the downbeats.
function groove44(t){
 const {abs,sin,cos,PI,exp,floor,hypot}=Math
 const {add,finish,frac,s,gauss,ice,cyan,gold}=stage44(t)
 const hook=[0,1,1.5,2.5,3,4,5,5.5,6.5,8,9,9.5,10.5,11,12,13,13.5,14.5,15]
 const pitch=[78,73,76,69,73,69,73,74,78,76,73,76,71,73,68,71,73,71,68]
 let n=0
 while(n+1<hook.length&&t>=hook[n+1])n++
 const age=t-hook[n],rose=[255,36,82],iris=[176,35,221]
 const tau=PI*2,p=t*tau/16,phase=frac(t)
 const next=(n+1)%hook.length,lead=s(1-5.45*((hook[next]||16)-t))
 const note=exp(-age*3.1)*(1-lead)+lead,kick=exp(-phase*5.2)+s((phase-.81)/.19)
 const tilt=.54+.33*sin(4*p)+.14*sin(9*p)
 const core=4.7+1.07*cos(4*p)+1.2*note
 const rot=p*3+.16*sin(tau*t)
 const skew=.46+.64*s((pitch[n]-68+lead*(pitch[next]-pitch[n]))/10)
 for(let x=0;x<32;x++)for(let y=0;y<8;y++){
  const u=x+.5,v=y+.5,r=hypot(u,v)
  const angle=Math.atan2(v,u)
  const petal=cos(4*angle+rot),r2=r-core-1.65*petal
  const clover=gauss(r2/.67)
  const facet=gauss((r-2.03-.85*sin(4*angle+rot*2))/.67)
  const a=1.26*clover*(.91+.09*cos(3*p+angle*2))
  const b=(.89+.31*note)*facet
  const root=9.6+1.55*sin(6*p)+.62*kick
  const bank=abs(v-3.85)
  const pike=u-root-v*tilt
  const arch=u-19.8+skew*bank+2.35*sin(4*p)
  const slash=gauss(pike/.69)*(.92+.36*kick)
  const gem=gauss((abs(arch)+.93*bank-3.35)/.7)*(.98+.37*note)
  const ray=s((u-19)/6)
  const take=frac((u-1.22*v)/12-t)
  const blade=ray*(gauss((take-.5)/.076)+.18*gauss((take-.6)/.16))
  for(const i of [31-x,32+x])for(const j of [7-y,8+y]){
   add(i,j,rose,a)
   add(i,j,gold,b)
   add(i,j,cyan,slash)
   add(i,j,iris,gem)
   add(i,j,ice,blade*.87)
  }
 }
 return finish()
}
