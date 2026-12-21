'use strict'
// One complete show in one native GIF. All times below are in beats.
// The panel plays independently after the single transfer.
const premiere29=(()=>{
 const {abs,sin,cos,PI,max,min,exp,floor,hypot,round}=Math
 const tau=2*PI,sat=v=>max(0,min(1,v)),bell=v=>exp(-v*v)
 function ease(v){const x=sat(v);return x*x*(3-2*x)}
 const section=(b,a,z)=>ease((b-a)/(z-a))
 const lerp=(a,b,t)=>a+(b-a)*t
 const beats=36
 // The gold highlight keeps its position and velocity across the loop.
 const gold=b=>dinner29[0].draw(((b+7)%beats-7)/16)
 function aperture(b){
  const closing=b<6
  const iris=closing?section(b,4.35,6):1-section(b,6,7.36)
  const src=closing?gold(b):voyage27.draw(.095-.026*(7.36-b))
  const f=new Uint8ClampedArray(3072)
  const beamX=31.5+32*sin((b-6)*1.53)
  for(let i=0;i<1024;i++){
   const x=i%64,y=i>>6,h=y-7.5,u=x-31.5
   const gap=(1-iris)*(8.3+2*abs(u)/32)
   const slit=sat(gap+.42-abs(h))
   const shine=bell((abs(h)-gap)/.86)*iris
   const core=bell((b-6)/.36)*bell(h/1.22)
   const flare=(shine+core)*(.56+.68*bell((x-beamX)/9))
   const ice=section(b,5.63,6.37)
   for(let j=0;j<3;j++){
    const c=j===1?227:j===0?255-154*ice:93+162*ice
    f[3*i+j]=src[3*i+j]*slit+c*flare
   }
  }
  return f
 }
 // Match the projected star field exactly at the end of the camera move.
 const keys=[[7.36,.095],[8.65,.18],[11.8,.405],[14.74,.645],[15.8,.7],[17,.803]]
 function flight(b){
  const k=keys.findIndex(([a])=>b<=a)
  if(k<=0)return voyage27.draw(keys[0][1])
  const [a,x]=keys[k-1],[z,y]=keys[k]
  return voyage27.draw(lerp(x,y,(b-a)/(z-a)))
 }
 function tail(b){
  const start=(.803-.724)*.89/.276
  return warp26(lerp(start,.90,sat((b-17)/5.2)))
 }
 // A single, backlit M grows in the vanishing point. As the camera
 // flies through, its two upright stems open into the proscenium.
 function gate(f,b){
  const u=section(b,18.55,19.53),v=section(b,20.15,21.75)
  const strength=u*(1-section(b,21.22,21.75))
  const width=1.2+5.3*u+29*v,top=1+4*u+v*11
  const depth=1+5*u+v*5
  const radius=.3+1.12*u+.5*v,ey=7.5+depth-top
  const shade=1-section(b,20.42,21.4)
  for(let i=0;i<1024;i++){
   const x=i%64,y=i>>6,r=abs(x-31.5),h=y-7.5
   const vertical=hypot(r-width,max(0,abs(h)-top))
   const t=sat((width*r-depth*(y-ey))/(width*width+depth*depth))
   const vcut=hypot(r-t*width,y-ey+t*depth)
   const d=min(vertical,vcut)
   const core=sat(radius+.53-d)
   const halo=bell(d/(radius*1.7))
   const light=.64+.46*bell((x-y*.64-27-13*sin(3*b))/3)
   const clear=1-strength*.94*max(shade*sat(width+3-r),bell(d/3))
   for(let j=0;j<3;j++){
    const ink=core*(j===0?153:j===1?238:255)*light+halo*(j===0?13:j===1?80:143)
    f[3*i+j]=f[3*i+j]*clear+ink*strength
   }
  }
  return f
 }
 // The name is a stationary chrome inset. Laser pairs hinge on its corners,
 // with the reflected edge of each blade moving at a different speed.
 const letters=dinner29[2].draw(0)
 function stage(b,encore=false){
  const f=new Uint8ClampedArray(3072),p=(b-20)*PI/4
  const beat=b-floor(b),drive=bell(beat/.31)+bell((beat-1)/.13)
  const down=encore?bell(sin(PI*b/4)/.29):bell((b-24)/.42)+bell((b-28)/.42)
  const sweep=31.5+32*sin(p*1.5-.6)
  const opening=section(b,20.15,21.75)
  const backdrop=b<22.2?tail(b):null
  const single=1-section(b,20.20,21.87)
  const hot=encore?1:section(b,24,26.8)
  const final=!encore&&b>29?gold(b):null
  const laser=encore?-8:76*section(b,29,33)-7
  for(let x=0;x<64;x++){
   const r=abs(x-31.5),s=r/31.5
   const t=p+(x<32?0:.15)
   const twist=sin(2*t+s*2.7+.3*drive)
   const fan=4.97+s*1.14+.66*cos(t*3-s*3)+drive*.58
   const crest=(s*9.5+1)*twist
   const tangent=8.5-3*s*cos(t*2+.6)+.8*drive
   for(let y=0;y<16;y++){
    const h=y-7.5,d=abs(h),i=y*64+x,k=3*i
    const reveal=section(opening*36-r,-2,4.5)
    const glint=bell((x+.86*h-sweep)/4.7)
    const edge=sat((d-3.63)*1.2)+sat((r-26.7)*.7)
    const a=bell((d-fan)/.77)+.41*bell((d-fan)/1.77)
    const c=bell((d-tangent)/.73)
    const ring=bell((r+2*d-47*beat)/2.3)
    const blade=bell((h-crest)/.9)
    const gain=min(1,edge)*(.68+.33*drive+.28*down)
    const cyan=gain*(a*.79+.92*blade+.45*ring)
    const purple=gain*(.79*c+.64*ring+.67*bell((h+crest)/.9))
    const shape=y>=4&&y<=11?letters[3*(x+64*(y-3))+2]/234:0
    const val=shape*(.88+.20*drive+.42*glint+.35*down)
    const hue=.5+.5*sin(p*(encore?1.5:1.3)+x*.145+h*.24)
    const burst=.88*bell((r-32*opening)/2.8)*bell(h/3.5)*bell((b-20.6)/.55)
    const cut=x+.62*h-laser
    const blend=section(cut,4,-4)
    const glimmer=.67*bell(cut/2.1)*(.18+.82*shape)
    const r0=cyan*(23+231*hot)+purple*178+val*(157+79*hue+74*hot)
    const g0=cyan*(202-172*hot)+purple*22+val*(220-125*hot+35*hue)
    const b0=encore?cyan*18+purple*(36+99*hue)+val*(27+92*down+66*glint):
     cyan*(255-171*hot)+purple*(255-75*hot)+val*(255-112*hot)
    for(let j=0;j<3;j++){
     const stage=(j===0?r0:j===1?g0:b0)*reveal
     const stars=backdrop?backdrop[k+j]*max(1-reveal,.71*single*(1-shape)):0
     f[k+j]=lerp(stage+stars,final?final[k+j]:0,blend)+glimmer*(255-47*j)+burst*(131+62*j)
    }
   }
  }
  return f
 }
 function frame(b){
  if(b<4.35||b>=33)return gold(b)
  if(b<7.36)return aperture(b)
  if(b<17)return flight(b)
  const f=b<20.15?tail(b):stage(b)
  return b>18.55&&b<21.75?gate(f,b):f
 }
 // Pairs of end beat and frame count. Fast fly-by and star trails get
 // denser samples than the wordmark. There are exactly 240 full frames.
 const schedule=[[4.35,22],[6,13],[7.36,10],[8.65,6],[11.8,23],[14.74,20],[15.8,7],
  [17,11],[20,27],[22,16],[29,49],[33,23],[36,13]]
 // This palette is applied BEFORE the dimmer. Its 32 colours remain
 // distinct from 20–100% brightness, so dimming changes the global
 // palette but never the LZW indices. Tempo only changes GIF delays.
 const swatches=[0x000000,
  0x482205,0x98541a,0xd18c35,0xf5b959,0xffdc91,0xfff0be,
  0x1b2b45,0x3f6288,0x7895b4,0xb0ccdf,0xf4ffff,
  0x151450,0x2925a8,0x254cf7,0x189aff,0x44ecff,
  0x085473,0x12bad5,0xa0f6ff,
  0x260d46,0x5d1d8b,0x994bfc,0xe68cfc,0xffd5ff,
  0xa4201a,0xff5e1b,
  0x790d4d,0xb41c6b,0xfb2379,0xff74b4,0xffb597]
 function quantize(source,palette){
  const table=palette.map(n=>[n>>16,n>>8&255,n&255])
  const cache=new Int16Array(32768).fill(-1)
  return source.map(frame=>{
   const f=new Uint8ClampedArray(3072)
   for(let j=0;j<3072;j+=3){
    const r=frame[j],g=frame[j+1],b=frame[j+2]
    const key=(r>>3)*1024+(g>>3)*32+(b>>3)
    let ix=cache[key]
    if(ix<0){
     let best=Infinity
     for(let i=0;i<table.length;i++){
      const c=table[i],d=(r-c[0])**2+1.3*(g-c[1])**2+(b-c[2])**2
      if(d<best){best=d;ix=i}
     }
     cache[key]=ix
    }
    f.set(table[ix],j)
   }
   return f
  })
 }
 function sample(scale){
  let start=0
  const times=[]
  for(const [end,weight] of schedule){
   const count=round(weight*scale)
   for(let i=0;i<count;i++)times.push(lerp(start,end,i/count))
   start=end
  }
  const f=quantize(times.map(frame),swatches)
  return {times,f}
 }
 let master
 function premiere(power=.85,bpm=120,shot){
  const cycle=shot?.cycle||round(beats*6000/bpm)*10
  shot=shot||{pick:32,name:premiere.motif.name,seed:.12,level:.8,manual:true,cycle,long:false}
  if(!master)master=sample(1)
  const ticks=master.times.map(t=>round(t*cycle/(beats*10)))
  ticks.push(cycle/10)
  const d=master.times.map((_,i)=>10*(ticks[i+1]-ticks[i]))
  const dim=Uint8ClampedArray.from({length:256},(_,i)=>round(i*power))
  const f=master.f.map(a=>a.map(v=>dim[v]))
  const data=movieGif(f,d,80000,{crop:false})
  return {shot,f,d,data}
 }
 premiere.motif={name:'Premiere',poster:.55,beats,premiere:true,source:'premiere29',
  draw:t=>frame((t-floor(t))*beats),detail:'MALODIC in Gold, ein Flug durchs Sternenlicht und ein Laserkonzert in einer endlosen Schleife.'}
 // The red drop can run for another four bars as an independent loop.
 // Every moving part closes on the same downbeat, including the highlights.
 premiere.encore={name:'Zugabe',poster:.29,beats:16,source:'premiere29',encore:true,
  detail:'Der rote Beat-Drop der Premiere läuft vier Takte lang und beginnt wieder auf der Eins.',
  draw:t=>stage(32+16*(t-floor(t)),true)}
 return premiere
})()
