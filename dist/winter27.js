'use strict'
// Four miniature stages at native resolution. Every animated layer returns to
// its exact starting phase. Only the scenery wraps horizontally.
const winter27=(()=>{
 const tau=Math.PI*2,cos=t=>Math.cos(tau*t),sin=t=>Math.sin(tau*t)
 const mod=(a,n)=>((a%n)+n)%n,round=Math.round
 const colors={
  x:0x000000,v:0x130e32,b:0x23205a,B:0x4c4290,k:0x101833,K:0x204488,
  i:0x4786c9,I:0x81d0ff,w:0xd9fbff,W:0xfff9d1,y:0xffd564,Y:0xff9835,
  o:0xe75a21,r:0xea1539,R:0x951334,p:0xff7591,P:0xa94068,
  h:0x46152c,H:0x8e4731,a:0xe69d61,A:0xffda9b,d:0x08262c,
  e:0x0b574d,E:0x139974,g:0x59efab,G:0xafefdc,u:0x146279,U:0x27aba4
 }
 function stage(t){
  const rgb=new Uint8ClampedArray(3072)
  function put(x,y,c,wrap=false){
   x=round(x);y=round(y)
   if(wrap)x&=63
   if(x<0||x>=64||y<0||y>=16)return
   const j=3*(y*64+x),a=colors[c]
   rgb[j]=a>>16;rgb[j+1]=a>>8&255;rgb[j+2]=a&255
  }
  function line(x,y,len,c,wrap=false){for(let i=0;i<len;i++)put(x+i,y,c,wrap)}
  function stamp(x,y,drawing,wrap=false){
   drawing.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(s[i]!=='.')put(x+i,y+j,s[i],wrap)})
  }
  function star(x,y,f,c='w',b='I',wrap=false){
   put(x,y,c,wrap)
   if(f>.57){put(x,y-1,b,wrap);put(x,y+1,b,wrap)}
   if(f>.8){put(x-1,y,b,wrap);put(x+1,y,b,wrap)}
  }
  function stars(n,h=7){
   for(let j=0;j<n;j++){
    const x=(j*29+3)%64,y=(j*j*2+j*3+1)%h,z=sin(t*(1+j%2)+j*.377)
    if(j%5===0)star(x,y,z,'W','a')
    else put(x,y,z>.75?'w':z>0?'i':'K')
   }
  }
  function snow(n,dx=-8){
   for(let j=0;j<n;j++){
    let f=mod(t+j*.315,1)
    put((j*37+9)+dx*f+sin(2*t+j*.1),Math.floor(f*16),j%3?'i':'w',true)
   }
  }
  function fir(x,y,h,shade='k',frost='i'){
   for(let i=0;i<h;i++){
    const half=Math.floor(i*.38)
    line(x-half,y-h+1+i,1+half*2,shade,true)
    if(i===0||i%3===2)put(x-half,y-h+1+i,frost,true)
   }
  }
  return {rgb,put,line,stamp,star,stars,snow,fir}
 }
 function express(t){
  const {rgb,put,line,stamp,stars,fir}=stage(t)
  stars(18,6)
  stamp(9,0,['.A..','y...','yA..','.yWA'])
  // Two receding alpine ridges pass behind a row of lit chalets.
  for(let x=0;x<64;x++){
   const j=mod(x+round(t*32),32)
   let h=2+round(Math.min(Math.abs(j-7)*.78,1+Math.abs(j-22)*.69,5))
   for(let y=h;y<=10;y++)put(x,y,y===h&&h<6?(j>7&&j<15||j>22?'K':'i'):y===h+1&&h<5?'K':'b')
  }
  for(let j=0;j<8;j++){
   const x=j*8-round(t*64)
   if(j===3||j===6){
    stamp(x,1,['..y..','..b..','.iBb.','.bib.','.wIw.','.kYk.','.kkk.','wkYkw','kkkkk'],true)
   }else if(j===0||j===4){
    fir(x+2,9,6);fir(x+5,9,4)
   }else{
    stamp(x,5,['..Iw...','.IiwI..','wibbbw.','bYkkyb.','kbkkkb.'],true)
    if(cos(t+j*.4)>0)put(x+1,8,'W',true)
   }
  }
  // The viaduct moves faster than the hillside.
  for(let x=0;x<64;x++){
   const j=(x+round(96*t))%12
   put(x,14,j%4?'i':'w')
   put(x,15,j<2?'K':j===2||j===11?'b':'v')
  }
  const engine=37+round(6*sin(t))
  // Chimney plume. Puffs spread and dissolve as they are left behind.
  for(let j=0;j<5;j++){
   const p=mod(t*3+j/5,1),x=engine+8-19*p,y=6-5.8*Math.sqrt(p)+sin(2*t+.2*j)*.25
   if(j!==0&&p>.8)continue
   const c=p<.28?'w':p<.48?'I':p<.65?'i':p<.8?'K':'b'
   line(x-1,y,p<.32?2:3,c);put(x,y-1,c)
  }
  for(let i=-1;i<4;i++){
   const x=engine-12*(i+1)
   if(i<0)continue
   stamp(x,8,['.wIIIIIIIII.','KbbbbbbbbbbK','RyykyykyykrR','rAYrAYrAYrrR','ooooooooooor','.xKx....xKx.'])
   const q=mod(t*4+i*.7,1)
   put(x+2+4*q,10,'W')
  }
  stamp(engine,6,[
   '.......YYy..',
   'wIIII...h...',
   'kAAkr...r...',
   'kWykroRRyRR.',
   'krrrkrkkykky',
   'rRrRrRrRrRrR',
   'YKxxYxxxoYox',
   '.iKi.iKi.i..'
  ])
  const crank=round(cos(t*10)),rod=12+round(sin(t*10)*.64)
  line(engine+2+crank,rod,5,'A')
  put(engine+11,10,'W')
  line(engine+12,10,3,'Y');line(engine+15,10,5,'H')
  line(engine+13,11,8,'H');line(engine+15,12,10,'h');line(engine+18,13,9,'h')
  return rgb
 }
 function flight(t){
  const {rgb,put,line,stamp,stars,star,fir}=stage(t)
  stars(17,9)
  for(let x=0;x<64;x++){
   const y=9+round(1.2*cos(x/32+t)+.6*sin(x/16-t))
   for(let j=y;j<=15;j++)put(x,j,j===y?'v':j===y+1?'b':j===y+2?'B':'K')
  }
  // A low winter moon with the shadows of two tiny craters.
  stamp(48,0,['....PPPPP....','..PpAAAAApP..','.PaWWWWWWWaP.','.pAWWAAWWWWp.','pAWWWWWWWWWWp','pAWWWWWWWWAWp','pAAWWWWWWAAAp','pAAAAWWWWAAAp','.pAyAAAAAAyP.','.PaAAAyyAAA..','..Ppyyyyyp...','....PPPPP....'])
  for(let i=0;i<16;i++)fir(i*4-round(t*64),15,[5,3,7,5,4,3,6,3][i%8],'k','B')
  for(let i=0;i<10;i++)fir(i*7-round(t*128),15,[3,4,6,4,3][i%5],'x','i')
  // Horizontal easing keeps the full silhouette centre stage for longer.
  let x=round(40+64*(t-.5)-6*sin(t-.5))
  const y=k=>round(6.6-1.1*cos((x-k)/64*2+t))
  const s=y(29)
  for(let j=0;j<15;j++){
   const u=mod(j/15+t*2,1),py=s+3+sin(t*3+u)*2
   put(x-35-u*17,py,u<.2?'W':u<.6?'y':u<.8?'Y':'P',true)
   if(j%4===0)put(x-35-u*17,py-2,u<.5?'y':'P',true)
  }
  stamp(x-36,s-6,[
   '......r.......',
   '....rrrr......',
   '...W.wwww.....',
   '.H...WAka.....',
   'aHa..rwww.....',
   'aHHarrwwrW....',
   'yHHHrrRRyy..y.',
   'ryyyyyyyrr.y..',
   '.Rrrrrrrrry...',
   '..RRRRRRR...y.',
   '...Y...Y...y..',
   '.yyyyyyyyyy...'
  ],true)
  for(let j=0;j<2;j++){
   const k=j?5:17,cy=y(k),cx=x-k,f=sin(t*8+j*.36),reach=round(f)
   for(let d=0;d<6;d++)put(cx-6-d,cy+1+Math.sin(d*.52),d%2?'Y':'y',true)
   stamp(cx-5,cy-5,[
    '.....a.a.a.',
    '.....aAaA..',
    '.......A...',
    '......Haka.',
    '......HaaAy',
    'W....aHa...',
    '.aAAAAa....',
    '.HHaaH.....'
   ],true)
   put(cx+5,cy-1,j?'r':'H',true)
   for(let l of [-1,1]){
    let ax=cx+(l===1?0:-4)
    put(ax+reach*l,cy+3,'a',true)
    put(ax+(1+reach)*l,cy+4-(reach>0?1:0),'A',true)
   }
  }
  star(x+6,y(5)-1,cos(4*t),'r','P',true)
  return rgb
 }
 function tree(t){
  const {rgb,put,line,stamp,star,stars,snow,fir}=stage(t)
  // Aurora, frozen lake and tree line.
  for(let x=0;x<64;x++){
   const h=7+round(1.7*cos(x/26-t)+1.2*sin(x/44+2*t))
   for(let j=12;j>=h;j--)put(x,j,j===h?'u':j===h+1?'e':'d')
   const a=round(h-3+1.6*sin(x/10+2*t))
   for(let j=a;j<h;j++)put(x,j,j===a?'k':'d')
   put(x,13,'K')
  }
  stars(18,6)
  for(let i=0;i<18;i++)fir(i*4,12,2+mod(i*11,5),'k','u')
  fir(1,12,9,'k','I');fir(60,12,7,'k','i');fir(63,12,10,'k','I')
  line(14,13,35,'i');line(21,12,24,'I')
  // An evergreen with layered boughs and garlands.
  stamp(24,2,[
   '.......e.......',
   '......ege......',
   '.....eEgEe.....',
   '....gEedgeg....',
   '.....eEeEE.....',
   '....egEEeEg....',
   '...gEEeEeEEg...',
   '..EeegEEEeeEE..',
   '...dEeEEeEgd...',
   '..eEEegEeeEEe..',
   '.gEEgeEEEegEEg.',
   '......HHa......'
  ])
  const festoon=[[26,11],[28,11],[30,10],[32,10],[34,10],[36,9],[34,7],[32,8],[30,8],[28,7],[29,5],[31,6],[33,5],[31,4]]
  const glow=mod(t+.13,1)
  for(let i=0;i<festoon.length;i++){
   const [x,y]=festoon[i],age=glow-i/31
   const c=age<0||glow>.82+i/90?'e':age<.034||sin(i*.28+t*3)>.86?'W':['Y','r','I','y','p'][i%5]
   put(x,y,c)
  }
  const phase=glow<.54?glow/.54:1
  const head=u=>[31+9*(1-u)*cos(3*u+.5),12-11*u]
  for(let k=6;k>=0;k--){
   const u=phase-k*.018
   if(u<0||glow>.58)continue
   const [x,y]=head(u)
   put(x,y,k>3?'Y':k>1?'y':'W')
  }
  star(31,1,glow<.48?.1:.77+.23*sin(t*4),'W','y')
  if(glow>.53&&glow<.91)for(let j=0;j<8;j++){
   const age=(glow-.53)/.38
   put(31+(j%2?1:-1)*age*(13+j),1+age*age*(j+1),age<.55?'y':'Y')
  }
  // Tiny gifts under the branches.
  stamp(22,11,['.y.','ryR','ryr']);stamp(38,11,['.y..','byBb','IyII'])
  for(let j=0;j<2;j++){
   const right=!!j,base=j?55:7
   const deer=['.A.a.....','.aAa.....','..a......','..ak.....','..aaa...A','..h.aaaa.','....aHHa.','....a..a.','....a..a.']
   stamp(base-4,4,right?deer:deer.map(s=>s.split('').reverse().join('')))
  }
  snow(13,-6)
  // Ice splits the reflected colours into discrete wavelets.
  for(let x=0;x<64;x++)for(let y=14;y<16;y++){
   const j=3*(Math.min(63,Math.max(0,x+round(2*sin(x/7+t*2+y))))+(39-2*y)*64)
   const f=.26+.21*sin(x/12+t*2+y*.36)
   if(f>.2)put(x,y,rgb[j]>100?f>.35?'H':'h':rgb[j+1]>100?f>.35?'e':'d':'k')
  }
  return rgb
 }
 function fox(t){
  const {rgb,put,line,stamp,star,stars,fir}=stage(t)
  stars(18,6)
  // Pines carry strings of amber bulbs, foreground lit by the lantern.
  for(let x=0;x<64;x++){
   const h=7+round(1.7*cos(x/23))
   for(let j=h;j<16;j++)put(x,j,j<11?'v':j<14?'b':j===14?'I':'K')
  }
  for(let i=0;i<18;i++)fir(i*4,13,[6,9,3,7,5][i%5],'k','B')
  for(let [x,h] of [[0,14],[7,10],[13,13],[52,11],[61,14]]){
   fir(x,13,h,'d','I')
   for(let i=0;i<3;i++)put(x+[1,-2,0][i],8+2*i,sin(t*2+x*.46+i*.2)>.4?'W':'y')
  }
  for(let j=0;j<20;j++){
   const age=mod(j*.379+t,1)
   const x=(j*19+5)+6*age+sin(t*2+j*.39)
   put(x,Math.floor(15*age),j%3?'i':'w',true)
  }
  const bob=cos(t*3)>.32?0:1
  // Ears, eyes, cheeks and nose move as the cub breathes.
  stamp(31,2+bob,[
   'o.........o',
   'Ya.......aY',
   'YaaoooooaaY',
   'oYYYYYYYYYo',
   'oYYYYYYYYYo',
   'YAkYYYYYkAY',
   'WWAAYYYAAWW',
   '.WWWkxkWWW.',
   '..AWWWWWA..',
   '..rrrrrrr..'
  ])
  if(t>.36&&t<.41||t>.74&&t<.78){
   line(32,7+bob,3,'o');line(38,7+bob,3,'o')
  }
  // Body wrapped in the bushy tail with a cool white tip.
  stamp(24,7,[
   '...Yoooo.',
   '..YYYooo.',
   '.oYYYoo..',
   '.oYoooo..',
   '.oooorrrr.',
   '.ooorPrRRrrrrrrr',
   '..ooRrRRHHAA.AA.'
  ])
  const curl=round(1.5*sin(t*2))
  for(let i=0;i<16;i++){
   const x=18+i,y=round(8+4.4*Math.min(1,i/7)+curl*Math.max(0,1-i/9))
   line(x,y,1,i<4?'w':i<7?'W':'Y')
   if(i>0&&i<15)put(x,y-1,i<6?'W':'Y')
   if(i>1)put(x,y+1,i<5?'I':i<8?'A':'o')
   if(i>3&&i<12)put(x,y-2,'o')
  }
  // Wisps from the nose, drifting towards the brass lantern.
  for(let i=0;i<2;i++){
   const f=mod(t*3+i*.14,1)
   if(f<.58)line(42+4*f,9-9*f,2,f<.28?'i':'K')
  }
  const flicker=sin(t*7)+.4*cos(t*13)
  stamp(45,5,['..yy..','.y..y.','.H..H.','aaaaaa','hYYYYh','hYYYYh','hYWWYh','HYYYYH','aaaaaa'])
  put(47,10,'W');put(48,9,flicker>0?'W':'y')
  line(46,14,4,'A');line(47+round(sin(t*6)),15,2,'H')
  star(23,2,cos(t*2),'W','y')
  return rgb
 }
 return [
 {name:'Adventsexpress',beats:16,poster:.35,draw:t=>express(mod(t,1))},
 {name:'Sternenschlitten',beats:16,poster:.55,draw:t=>flight(mod(t,1))},
 {name:'Wunschbaum',beats:16,poster:.44,draw:t=>tree(mod(t,1))},
 {name:'Winterfuchs',beats:16,poster:.32,draw:t=>fox(mod(t,1))}
 ]
})()
