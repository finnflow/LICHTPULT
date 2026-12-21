// A tiny nocturne in sixteen inks. Coordinates are native LED pixels.
function regen42(u){
 const {floor,round,abs,sin,PI}=Math
 const phase=u-floor(u),i=floor(160*phase+1e-8)%160,a=2*PI*phase
 const pal=[0x000000,0x040922,0x0b1c42,0x163467,0x2a608e,0x5494b9,0x93d9ed,0xffefd4,
  0xffbf55,0x9c4844,0x991932,0xe7172d,0xff2e3b,0xff7055,0xff9d79,0x432046]
 const ink=new Uint8Array(1024),img=new Uint8ClampedArray(3072)
 const dot=(x,y,c)=>{if(x>=0&&x<=63&&y>=0&&y<=15)ink[64*y+x]=c}
 function bar(y,l,r,c){for(let x=l;x<=r;x++)dot(x,y,c)}
 function sprite(x,y,rows){
  for(const row of rows){
   for(let j=0;j<row.length;j++)if(row[j]!=='.')dot(x+j,y,parseInt(row[j],16))
   y++
  }
 }
 // Light behind the couple and a second pool of light beside the lamp.
 for(let y=0;y<13;y++)for(let x=0;x<64;x++){
  const d=((x-31)/12)**2+((y-10)/6.7)**2
  const l=((x-13)/6.8)**2+((y-5.3)/5.5)**2
  dot(x,y,d<.44?6:d<.82?5:l<.42?5:l<1||d<1.46||y>6?4:y>2?3:2)
 }
 for(const [x,y,w] of [[0,2,2],[5,4,3],[8,6,2],[16,5,3],[19,7,3],[24,9,2],
   [38,9,2],[41,7,3],[45,3,2],[49,5,4],[53,3,4],[61,2,3]]){
  for(let k=y;k<=11;k++)bar(k,x,x+w-1,3)
 }
 // Fine rain recedes behind the roofs.
 for(let j=0;j<12;j++){
  const t=floor((i+13*j)/2),y=t%20-3,x=(13*j+floor(t/20)*16+64-floor(y/5))%64
  if(y<12&&abs(x-31)>10)dot(x,y,4)
 }
 // Windows are fixed in the wet silhouettes.
 for(const [x,y,w] of [[0,5,4],[4,3,3],[7,7,3],[16,9,2],[18,8,3],[21,10,3],
  [42,9,4],[46,6,5],[51,8,3],[54,4,4],[58,7,3],[61,5,3]]){
  for(let k=y;k<=11;k++){
   bar(k,x,x+w-1,2)
   if(k%2===0&&k>y)for(let v=1;v<w;v+=2){
    if((x+k+v)%5)dot(x+v,k,(x*k+v)%4===1?8:4)
   }
  }
 }
 bar(2,5,5,1);bar(3,55,56,1);dot(56,2,1);dot(56,1,1)
 for(let y=10;y<=11;y++){
  bar(y,0,11,1);bar(y,49,63,1)
 }
 for(let x=0;x<64;x++){
  dot(x,12,abs(x-31)<7?5:1);dot(x,13,2);dot(x,14,1);dot(x,15,2)
 }
 // Lantern, reflected light, and broken streaks of red on wet pavement.
 sprite(10,1,['...1...','..111..','.11111.','.18781.','.17771.','..181..','..111..',
   '...1...','...1...','...1...','..111..'])
 for(const [y,x,s] of [[13,1,'33..4..35589854...34.4.5cbaf11111111fabc54..3...43..53.33...4'],
   [14,3,'..22....98f9.33....222faf1.111.111.1ffa2.333..2....3..22'],
   [15,1,'..434...349895.....34...abaf11111111fab..344...45..3..44..3']]){
  sprite(x,y,[s])
 }
 const swish=round(1.3*sin(3*a))
 bar(13,23+swish,25+swish,12);bar(15,38-swish,40-swish,12)
 bar(14,12+swish,13+swish,8)
 const lee=round(1.4*sin(2*a+.71))
 bar(15,24-lee,25-lee,10);bar(13,38+lee,41+lee,11)
 for(const x of [5,19,47,55,61]){
  const ripple=round(1.2*sin(3*a+x))
  dot(x,13,9);dot(x+ripple,15,9)
 }
 // Two people stand under the same umbrella. They draw a little closer,
 // then their profiles part. The loose end of a scarf follows the wind.
 const lean=i>=49&&i<103?1:0
 const tilt=i>=58&&i<96?1:0
 sprite(27,8,['.00.','1000','100.','100.','0.0.'])
 sprite(31,9,['.0011.','0.00..','.0001.','.0.0..'])
 sprite(28+lean,5,['10.','009','.00'])
 sprite(32-tilt,6,['.001.','9001.','.001.'])
 sprite(25,8,['..baa','bc...'])
 dot(24,9+round(.6*sin(4*a)),11)
 for(let y=4;y<10;y++)dot(37,y,1)
 bar(9,35,37,0)
 // Curved sewn panels, a glint of warm lamplight, then the scalloped hem.
 sprite(21,0,[
  '.........dcb.........',
  '.....dedcdcbbccb.....',
  '...dedccddccbbbccb...',
  '.ddccccdcccccbbbcbbb.',
  'bbaabbb...bbb...bbabb',
  'a....a.........a....a'
 ])
 for(const [x,offset] of [[21,2],[41,18]]){
  const tick=(i+offset)%32
  if(tick<6)dot(x,6+tick,6)
  if(tick>=6&&tick<=11){
   const r=1+floor((tick-6)/2)
   dot(x-r,13,5);dot(x+r,13,5)
  }
 }
 // A slanted line of drops travels one pixel per frame. Its next fall
 // starts in another lane so the rain does not look like a short texture.
 function drop(x,y,c){
  if(ink[64*y+x]<6)dot(x,y,c)
 }
 for(let j=0;j<22;j++){
  const t=i+11*j,y=t%16-1,base=11*(floor(t/16)%10)+17*j+64
  const x=(base-floor(y/3))%64
  if(y>=13){
   const r=y-13
   drop(x-r,14,4);drop(x+r,14,4)
  }else if((x<21||x>41)&&x!==13){
   drop(x,y,j%4===0?6:5)
   drop((base-floor((y-1)/3))%64,y-1,j%2?5:4)
   if(j%3!==0)drop((base-floor((y-2)/3))%64,y-2,4)
  }
 }
 for(let k=0;k<1024;k++){
  const c=pal[ink[k]]
  img[3*k]=c>>16;img[3*k+1]=c>>8&255;img[3*k+2]=c&255
 }
 return img
}
