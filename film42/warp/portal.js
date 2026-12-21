// The centre of the O is the aperture. Use the actual opening wordmark,
// projecting its edges past the viewer until the alpine scene fills the sign.
let lastTitle45
function portal45(t){
 const {abs,sin,cos,min,max,hypot,floor,exp,PI}=Math
 const f=wandern45(t),u=t*8/1.76
 if(u>=1)return f
 const clamp=x=>min(1,max(0,x)),s=x=>(x=clamp(x),x*x*(3-2*x)),bell=x=>exp(-x*x)
 const title=lastTitle45??=master30(32,.85,120).draw(32/144)
 const zoom=1+u*u*1.3+10.9*u**3.8,gate=s(u/.43),v=s((u-.04)/.28)
 const cx=32.4-.9*u,cy=7.6
 const D=2.87*zoom,G=bell((u-.47)/.3)
 const read=(x,y,j)=>x<0||y<0||x>=64||y>=16?0:title[(x+64*y)*3+j]
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  const X=(x-cx)/zoom+32.4,Y=(y-cy)/zoom+7.6
  const i=floor(X),j=floor(Y),a=X-i,b=Y-j,k=3*(64*y+x)
  const dx=x-cx,dy=y-cy,r=hypot(dx,dy),d=r-D
  const inside=v*s((1.1-d)/2.1)
  const edge=(bell(d/(.74+1.18*u))+.24*bell(d/3.5))*v*(1-s((u-.88)/.12))
  const rays=G*max(0,sin(Math.atan2(dy,dx)*19+u*2.7))**10*exp(-abs(d)*.15)*s(d*.5)
  const gleam=bell((dy+sin(2*PI*u)*D)/1.24)*G*bell((abs(dx)-D)/6)
  for(let n=0;n<3;n++){
   const ref=(1-b)*((1-a)*read(i,j,n)+a*read(i+1,j,n))+b*((1-a)*read(i,j+1,n)+a*read(i+1,j+1,n))
   const body=ref*(1-.46*gate)*(1-.83*v*bell(d/2.5))
   f[k+n]=body*(1-inside)+f[k+n]*inside+(edge+rays)*[58+176*u,206,254-124*u][n]+gleam*139
  }
 }
 return f
}
