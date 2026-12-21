// A choreography for coloured lights. Each point has a fixed target in
// the letterforms, a depth, and a continuous path back to the next wave.
function schrift42(u){
 const {sin,cos,min,max,exp,abs,floor,PI}=Math
 const glow=x=>exp(-x*x)
 const t=2*PI*u
 const sm=x=>(x=max(0,min(1,x)),x*x*(3-2*x))
 const mask=[
  ['11...11','111.111','1111111','11.1.11','11...11','11...11','11...11','11...11','11...11'],
  ['..111..','.11111.','11...11','11...11','1111111','1111111','11...11','11...11','11...11'],
  ['11....','11....','11....','11....','11....','11....','11....','111111','111111'],
  ['.11111.','1111111','11...11','11...11','11...11','11...11','11...11','1111111','.11111.'],
  ['11111..','111111.','11..111','11...11','11...11','11...11','11..111','111111.','11111..'],
  ['1111','1111','.11.','.11.','.11.','.11.','.11.','1111','1111'],
  ['.11111.','1111111','11...11','11.....','11.....','11.....','11...11','1111111','.11111.']
 ]
 const f=new Uint8ClampedArray(3072)
 const lit=new Float32Array(3072)
 const bass=.5+.5*cos(t*16)
 const pulse=sm((u-.22)/.17)*(1-sm((u-.63)/.15))
 function plot(x,y,c,v){
  const x0=floor(x),y0=floor(y)
  for(let yy=y0;yy<=y0+1;yy++)for(let xx=x0;xx<=x0+1;xx++){
   if(xx<0||xx>63||yy<0||yy>15)continue
   const z=3*(xx+64*yy),w=(1-abs(x-xx))*(1-abs(y-yy))*v
   for(let j=0;j<3;j++)lit[z+j]+=w*c[j]
  }
 }
 for(let x=0;x<64;x++){
  const peak=pulse*(.24+.68*bass)*(.32+.68*glow((x-32)/24))
  for(let y=0;y<16;y++){
   const k=(y*64+x)*3
   const aura=glow((x-31)/27)*glow((y-7.5)/6)*(1-.5*pulse)
   f[k]=6+aura*14;f[k+1]=4+8*aura;f[k+2]=20+47*aura
  }
  for(const yy of [0,15])plot(x,yy,[177,71,249],peak*(.48+.38*cos(.23*x+t*4)))
 }
 let left=3
 for(const [letter,rows] of mask.entries()){
  for(const [row,line] of rows.entries())for(let j=0;j<line.length;j++){
   if(line[j]!== '1')continue
   const x=left+j,y=row+3
   const h=x*31+row*13,orb=h%5
   const e=sm((u-.068-.102*x/64-.016*orb)/.185)*(1-sm((u-.565-.106*x/64-.016*orb)/.18))
   const a=t*3+2*PI*x/58+orb*1.25
   const z=cos(a),near=1/(1.18-.32*z)
   const xx=31.5+(x-31.5)*near+2.55*sin(a+1.6)+2.4*sin(t*4+row*.2)
   const yy=7.5+5.25*sin(a)*near+1.65*sin(t*2+x*.24)+.42*cos(h)
   const plane=cos(t*3+x*.13)
   const height=yy+(y-yy)*e
   const pos=xx+(x-xx)*e
   const s=glow((x+.4*row-(-9+(u-.39)*406))/4)
   const base=orb<2?[255,74,108]:orb<4?[39,191,254]:[255,164,45]
   const gold=[255,212-row*10+22*plane,118-row*11+23*plane]
   const rgb=base.map((v,k)=>v+(gold[k]-v)*e+s*[15,100,206][k])
   const brightness=(.19+.44*(z+1)/2)*(1-e)+e*(.92+.08*bass)
   plot(pos,height,rgb,brightness)
  }
  left+=rows[0].length+2
 }
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  const k=(x+y*64)*3
  for(let j=k;j<k+3;j++){
   const spill=(x?lit[j-3]:0)+(x<63?lit[j+3]:0)+(y?lit[j-192]:0)+(y<15?lit[j+192]:0)
   f[j]+=lit[j]+.066*spill
  }
 }
 return f
}
