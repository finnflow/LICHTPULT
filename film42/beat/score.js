function techno44(b){
 const t=b%16,id=Math.floor(b/16)
 if(id===1)return membrane44(t)
 if(id===2)return sequenz44(t)
 if(id===3)return prism44(t)
 if(id===4)return schweben44(t)
 if(id===5&&t>=4)return dj44(t-4)
 if(id===7)return groove44(t)
 if(id===6&&t>=8)return warp26((t-8)/8)
 if(id===6&&t<8)return word44(t)
 const {sin,cos,PI,exp,abs,floor}=Math
 const {light,add,line,finish,frac,gauss,kick,hat,cyan,ice,flame,gold,pink,iris,phase,s,bar}=stage44(t)
 // Four-beat calls and responses. The snare roll tightens the intervals
 // leading to the portrait. The same gold pulse picks up the end of bar 36.
 if(id===0&&bar===0||id===8&&bar===3)return word44(t,1)
 if(id===0&&bar===2||id===6&&bar===3)return word44(t,2)
 if(id===8&&bar===1)return word44(t-4)
 const warm=bar%2!==0, c0=warm?gold:cyan,c1=warm?pink:iris
 if(id===5||id===0&&bar===3||id===8&&bar===2){
  const u=t%4
  for(let n=0;n<16;n++){
   const h=u*(id===5?2:1)-n*.27
   const x=n*3.94+2.5,height=1.6+(4.2+1.6*sin(n*.88+t*1.6))*gauss((frac(h*.25+.5)-.5)*5)+1.2*kick
   for(let a of [-1,1]){
    for(let i=0;i<height;i++)line(x-1,7.5+a*i,x+1,7.5+a*i,i>4?c0:c1,.98-i*.052,.62)
    light(x,7.5+a*height,ice,.87)
   }
  }
 }else{
  const turn=id===6?1:0
  for(let a of [-1,1])for(let n=0;n<6;n++){
   const q=frac((n+t*1.5)/6)
   const x=31.5+a*(2+28*q+2*(1-kick)),h=2+7*q
   const y=7.5+2.4*sin(t*PI+n*.75+a*.2)
   const len=a*(3+q*4)*(turn?-1:1)
   const amp=(.55+kick*.56+hat*.4)*(.55+.45*sin(n+t*PI)**2)
   for(let d of [-1,1])line(x,y,x+len,y+h*d,n%2===0?c1:c0,amp,.97)
   light(x,y,ice,amp)
  }
  for(let j=0;j<20;j++){
   const a=j*PI*.1+t
   light(31.5+(1.6+3*kick)*cos(a),7.5+(1.6+3*kick)*sin(a),gold,.82)
  }
 }
 return finish()
}
