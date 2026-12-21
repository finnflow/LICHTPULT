function duo45(b){
 const u=b/16%1,t=b%16
 switch(Math.floor(b/16)){
  case 0:return wandern45(u)
  case 1:return kibo41(u)
  case 2:return uhuru41(u)
  case 3:return volley45(u)
  case 4:return t<12?dj44(t):word44(t-12)
  case 5:return thanks45(t)
 }
}
function thanks45(t){
 const {abs,sin,cos,PI,exp,floor,hypot,min,max}=Math
 const {light,add,line,finish,frac,gauss,kick,hat,cyan,ice,flame,gold,pink,iris,phase,s}=stage44(t)
 const face={...sign44,
  N:['1100011','1100011','1110011','1110011','1111011','1101111','1100111','1100011','1100011'],
  K:['1100011','1100110','1101100','1111000','1111000','1101100','1100110','1100011','1100011'],
  E:['111111','110000','110000','110000','111110','110000','110000','110000','111111'],
  P:['1111110','1100011','1100011','1100011','1111110','1100000','1100000','1100000','1100000']}
 function say45(word,offset,x0){
  let x=x0
  for(const [j,l] of [...word].entries()){
   const m=face[l],age=t-offset-j*.26
   const vis=s(age/.59)*s((7.1-age)/1.15)
   if(vis)for(let y=0;y<9;y++)for(let dx=0;dx<m[y].length;dx++)if(m[y][dx]==='1'){
    const a=gauss((x+dx+y*.5-11*age)/4.3)
    const py=y+3+5*(1-vis)*(age>3?-1:1),lo=floor(py)
    for(let d=0;d<=1;d++){
     const w=vis*(1-abs(py-lo-d))
     add(x+dx,lo+d,gold,w*(.78+.12*cos(y*.52+age)))
     add(x+dx,lo+d,ice,w*a)
    }
   }
   x+=m[0].length+2
  }
 }
 for(let i=0;i<36;i++){
  const y=16-17*frac(i*.399+t*.08)
  const x=31.5+(i%2?-1:1)*(7+25*frac(i*.633)+2*sin(t*.4+i))
  light(x,y,i%3?flame:ice,(.17+.28*sin(i+t)**4)*(.16+.84*s((abs(x-32)-18)/9)),.79)
 }
 say45('DANKE',-.21,11)
 say45('PAPA',7,9)
 const p=s((t-6.64)/1.7),g=s((t-6.64)/1.72)*s((16.42-t)/1.4)
 const x=54-22*s((t-14.17)/1.66)
 const amp=1+.1*exp(-5*(t%2))+.074*exp(-7*frac((t-.37)/2)*2)
 const size=(.32+.08*s(t-14))*amp*p
 for(let j=0;j<68&&g;j++){
  const a=PI*j/34,X=16*sin(a)**3,Y=13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)
  light(x+size*X,7.3-size*Y,pink,g*.57,.88)
  light(x+size*X,7.3-size*Y,gold,g*gauss((frac(j/68-t*.2)-.5)*12)*.63,.69)
 }
 for(let i=0;i<2;i++){
  const x=31.5+(i?-1:1)*(9+21*s((t-14)/1.88))
  light(x,14,flame,.76)
  line(31.5,14,x,14,gold,.4,.68)
 }
 return finish()
}
