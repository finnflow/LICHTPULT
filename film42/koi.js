function koi42(u){
 // A shallow oval pool, viewed obliquely. Measure distance in the water
 // plane so the body keeps its length even as it turns towards the eye.
 const tau=Math.PI*2,t=tau*(u-Math.floor(u)),sin=Math.sin,cos=Math.cos
 const out=new Uint8ClampedArray(3072)
 const path=[]
 let length=0
 for(let i=0;i<=256;i++){
  const a=tau*i/256,x=25*sin(a),z=-5.15*Math.tanh(2.42*cos(a))
  if(i)length+=Math.hypot(path[i-1].x-x,path[i-1].z-z)
  path.push({x,z,length})
 }
 function at(distance){
  const s=(distance%length+length)%length
  let lo=0,hi=256
  while(hi-lo>1){
   const m=(lo+hi)>>1
   if(path[m].length>s)hi=m
   else lo=m
  }
  const a=path[lo],b=path[hi],l=b.length-a.length
  const dx=(b.x-a.x)/l,dz=(b.z-a.z)/l
  return {x:a.x+dx*(s-a.length),z:a.z+dz*(s-a.length),dx,dz}
 }
 function project(x,z,depth){
  const size=1/(1-(z*.71-depth*.7)/47)
  return {x:32+x*size,y:7.7+(.68*z+.71*depth)*size,size}
 }
 const fish=[],ripples=[]
 for(let id=0;id<2;id++){
  const stroke=q=>(7+id)*q+1.6*id+.35*sin(q*2+id)
  const beat=stroke(t)
  const course=q=>(q/tau+.46*id)*length+10+1.45*sin(2*q+id*2.7)+.35*sin(stroke(q))
  const head=course(t)
  const line=[]
  for(let i=0;i<=48;i++){
   const s=i*.5-1,p=at(head-s*1.04)
   const sway=(.16+.0037*s*s)*sin(beat-.31*s)*(1-.59*Math.abs(p.dz))
   const depth=.26*sin(t*2+.6*id-.11*s)+.08*cos(beat-.25*s)
   const v=project(p.x-p.dz*sway,p.z+p.dx*sway,depth)
   if(s>14)v.y+=.50*(s-14)/8*(7.7-v.y)/3.6
   const a=line.at(-1)
   if(a){
    a.dx=v.x-a.x;a.dy=v.y-a.y
    a.len2=a.dx*a.dx+a.dy*a.dy
    a.width=a.size*(.91+.09*Math.abs(p.dz))
   }
   line.push(v)
  }
  line.pop()
  const x=line.map(p=>p.x),y=line.map(p=>p.y)
  const angle=line[7].dx/Math.sqrt(line[7].len2)
  fish.push({id,line,beat,angle,left:Math.min(...x)-6,right:Math.max(...x)+6,
   top:Math.min(...y)-6,bottom:Math.max(...y)+6,level:line[12].size})
  for(let i=0;i<5;i++){
   const g=(i+.28+.18*id)/5,age=((t/tau-g+1)%1)*5
   if(age>2.05)continue
   const p=at(course(tau*g))
   const q=project(p.x,p.z,0)
   ripples.push({x:q.x,y:q.y,r:2+age*7.8,amp:sin(Math.PI*age/2.05)})
  }
 }
 fish.sort((a,b)=>a.level-b.level)
 // Width along the curved spine, from the snout to the root of the tail.
 const radius=[0,2.0,2.7,3.0,3.05,3.0,2.93,2.82,2.65,2.36,2.1,1.72,1.39,1.15,.88,.72,.56,.45]
 const age=(t/Math.PI+.89)%1
 const swell=sin(Math.PI*age)**1.4
 const ss=3
 for(let pixel=0;pixel<1024;pixel++){
  let red=0,green=0,blue=0
  for(let sub=0;sub<ss*ss;sub++){
   const x=pixel%64+(sub%ss+.5)/ss,y=(pixel>>6)+(Math.floor(sub/ss)+.5)/ss
   let wave=0
   for(const p of ripples){
    const dx=x-p.x,dy=(y-p.y)/.64
    const dist=Math.sqrt(dx*dx+dy*dy)-p.r
    wave+=p.amp*(Math.max(0,1-Math.abs(dist)/.94)+.41*Math.max(0,1-Math.abs(dist+2.4)/.87))*(.68+.32*cos(dx*.6+t*2))
   }
   const rx=x-32+1.6*cos(t),ry=(y-8.3)*2.1
   const ripple=Math.sqrt(rx*rx+ry*ry)-age*22
   const spec=Math.max(0,cos(rx*.6+ry*.75-t*2))**2
   const splash=(Math.max(0,1-Math.abs(ripple)/1.44)+.43*Math.max(0,1-Math.abs(ripple+3)/1.18))*swell
   let r=wave*32+splash*spec*119,g=wave*147+splash*(spec*112+54),b=wave*200+splash*(spec*54+119)
   for(const f of fish){
    if(x<f.left||x>f.right||y<f.top||y>f.bottom)continue
    // Resolve distance along and across each swimming fish in its own frame.
    let best=36,s=-1,d=0
    for(let i=0;i<f.line.length;i++){
     const v=f.line[i],dx=x-v.x,dy=y-v.y
     const k=Math.max(0,Math.min(1,(v.dx*dx+v.dy*dy)/v.len2))
     const a=dx-v.dx*k,b=dy-v.dy*k
     const m=a*a+b*b
     if(m<best){
      best=m;s=(i+k)*.5-1
      d=(v.dx*dy-v.dy*dx>0?1:-1)*Math.sqrt(m)/v.width
     }
    }
    const ad=Math.abs(d)
    if(s<0||s>22.35||ad>5)continue
    const cool=f.id===1
    const q=s|0,w=s<16?(q+1-s)*radius[q]+(s-q)*radius[q+1]:0
    const beat=f.beat
    let cr=0,cg=0,cb=0
    if(ad<w){
     const n=d/w,crest=Math.sqrt(1-n*n),shade=.37+.71*crest
     const patch=s+.42*cos(d*1.6+s*.43)+.4*d+.26*cos(s*2.6-d)
     const white=patch<.5||patch>4.38&&patch<6.30&&d<.44||patch>7.6&&patch<9.5&&d>-.48||patch>11.8&&patch<13.5&&d<.6
     const scale=.5+.5*cos(s*3+.6*cos(d*3))
     const ray=36*Math.max(0,cos(.46*s-t*3+1.3*f.id))**3
     const shine=(3+ray+scale*21)*crest**4
     if(white){
      cr=cool?210:255;cg=cool?254:249;cb=cool?255:225
     }else{
      cr=cool?0:255;cg=cool?141+66*crest:55+91*crest
      cb=cool?175+43*crest:3
     }
     cr=cr*shade+shine;cg=cg*shade+shine;cb=cb*shade+shine

     if(s>9&&s<10.7&&d<-.6){cr=7;cg=26;cb=38}
     const eye=(s-2.67)**2+(d+.85*f.angle)**2
     if(eye<1.85){cr=250;cg=252;cb=215}
     if(eye<.89){cr=0;cg=2;cb=8}
    }else{
     // Paired pectoral fins and a trailing forked, flexible caudal fin.
     const p=(s-4)/(4.25+.68*sin(beat+d*.3))
     const fanning=.5+.5*cos(beat+d*.3)
     const tail=(s-14.65)/7.65
     let rim=0
     if(p>=0&&p<=1&&ad>1.91+p&&ad<1.91+p+(1.24+.60*fanning)*Math.sqrt(sin(p*Math.PI))){
      rim=.17+.59*sin(p*Math.PI)
     }else if(tail>=0&&tail<=1&&ad<.78+tail*2.15&&ad>Math.max(0,tail-.52)*4.65){
      rim=.7+.54*tail+.36*cos(ad*5.2-3*tail)
     }else continue
     cr=cool?5:255;cg=cool?200:156;cb=cool?242:23
     cr*=rim;cg*=rim;cb*=rim
     if(tail>.65){
      const high=115*Math.min(1,(tail-.65)/.27)*Math.max(0,cos(ad*4-2*tail))
      cr+=high;cg+=high;cb+=high
     }
    }
    const light=1+1.28*(f.level-1)
    r=cr*light;g=cg*light;b=cb*light
   }
   red+=r;green+=g;blue+=b
  }
  out[3*pixel]=Math.max(0,red/(ss*ss)*1.18-12)
  out[3*pixel+1]=Math.max(0,green/(ss*ss)*1.18-12)
  out[3*pixel+2]=Math.max(0,blue/(ss*ss)*1.18-12)
 }
 return out
}
