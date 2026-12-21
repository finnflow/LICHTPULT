// Orthographic eclipse with a passing lunar limb. The two sides of the
// loop share the same solar texture, prominences and star positions.
function finsternis42(u){
 const {abs,sqrt,sin,cos,min,max,hypot,exp,atan2,PI}=Math
 const phase=2*PI*u, frame=new Uint8ClampedArray(3072)
 const sat=x=>min(1,max(0,x))
 const arc=d=>exp(-d*d)
 const sep=(u-.5)*(39+204*(u-.5)**2),high=arc(sep/4),total=arc(sep/1.82)
 const moon=sep+.9*sin(phase), tilt=1.6*cos(phase/2)
 const cx=31.5+2.35*sin(phase),cy=7.5+.45*cos(phase)
 const sun=5.56, size=6.02
 const glint=-.78+1.6*sat((sep+2)/4)
 const flareX=(sep<0?1:-1)*sun*cos(glint),flareY=sun*sin(glint)
 const show=arc((abs(sep)-1.12)/.5)
 const galaxy=[[2,6],[4,2],[8,11],[10,7],[13,3],[16,8],[20,12],[23,2],[27,10],[34,1],[39,13],[43,5],[49,11],[54,2],[56,7],[58,13],[61,4],[12,14],[1,11]]
 for(let i=0;i<1024;i++){
  const x=i%64-cx,y=(i>>6)-cy
  const d=hypot(x,y),q=d-sun,a=atan2(y,x)
  const dm=hypot(x-moon,y-tilt)
  const haze=exp(-abs(q)*.24)*(.55+.35*cos(3*a+phase))
  const rays=.61+.21*cos(9*a+phase)+.12*sin(17*a-phase)+.06*cos(31*a-2*phase)
  const edge=arc((q-.38)/.69)
  const long=arc(y/(.62+abs(x)*.04))*arc(x/22)
  const k=.5+.5*cos(phase+2*a)
  const corona=exp(-abs(q)*(.38-.22*rays))*(.36+.55*high)*rays
  const wave=sin(a*8-phase)+.6*cos(a*13+2*phase)
  const flame=arc((q-.27-.3*wave)/.65)
  const stars=arc((y+1+.15*x+.9*sin(.34*x+phase))/2.5)*.8
  let r=6+stars*18+97*haze+158*corona+218*flame+100*long
  let g=5+stars*13+24*haze+56*corona+77*flame+24*long
  let b=26+stars*44+29*haze+12*corona+15*flame+13*long
  const cover=sat(.5-q),depth=sqrt(max(0,1-(d/sun)**2))
  const fire=sin(1.7*x+1.1*cos(1.4*y+phase)-phase)+.75*sin(2.2*y-2*phase+depth*4)+.48*cos(2.2*x+y+phase)
  r+=(255-r)*cover
  g+=(116+87*depth+24*fire-g)*cover
  b+=(15+55*depth+13*fire-b)*cover
  r+=high*(16*corona-98*haze)+total*(142*edge+57*long)
  g+=high*(92*corona+53*edge)+total*(180*edge+60*long)
  b+=high*(240*corona+72*edge)+total*(190*edge+130*long)
  const shadow=sat(size+.52-dm)
  const rim=arc((dm-size+.04)/.5)*(.5+.5*k)
  const pen=exp(-abs(q)*.8)
  const eclipse=total*arc((q-.55)/.54)
  r+=(6+10*k+rim*(18+99*pen)-r)*shadow+145*eclipse
  g+=(5+6*k+rim*(6+49*pen)-g)*shadow+185*eclipse
  b+=(18+16*k+rim*44-b)*shadow+246*eclipse
  const diamond=show*(arc((x-flareX)/1.28)*arc((y-flareY)/1.15)+.43*arc((x-flareX)/12)*arc((y-flareY)/.56))
  const z=3*i
  frame[z]=r+255*diamond;frame[z+1]=g+249*diamond;frame[z+2]=b+236*diamond
 }
 for(const [x,y] of galaxy){
  const k=3*(y*64+x),a=.43+.42*cos(2*phase+x*3.1)
  const mask=sat(hypot(x-cx-moon,y-cy-tilt)-size)*sat(hypot(x-cx,y-cy)-sun)
  const w=(.6+.5*high)*a*mask
  frame[k]+=175*w;frame[k+1]+=188*w;frame[k+2]+=239*w
 }
 return frame
}
