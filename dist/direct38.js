'use strict'
// 64 × 16 monochrome columns. Preserve the existing wordmark for MALODIC.
// Only local glyph masks and a small gradient go over the air.
function type38(input,theme='gold',pace=215){
 if(typeof input==='string')input=input.normalize('NFC').replace(/[\ufe0e\ufe0f]/g,'')
 if(typeof input!=='string'||input.length>240)throw Error('Bitte bis zu 180 Zeichen eingeben.')
 const text=clean(input.replace(/[❤♡]/g,'♥')).replace(/\s+/gu,' ')
 if(!text||text.length>180)throw Error('Bitte 1 bis 180 Zeichen eingeben.')
 if([...text].some(c=>!glyphs.includes(c)))throw Error('Erlaubt sind Buchstaben, Zahlen, Leerzeichen und & . - + ! ? / ♥ :')
 let letters
 if(text==='MALODIC'){
  // Average several exposures so that the specular edge cannot shift a stroke.
  const exposures=Array.from({length:8},(_,i)=>dinner29[0].draw(i/8))
  const logo=Array.from({length:64},(_,x)=>{
   let m=0
   for(let y=0;y<16;y++){
    const k=3*(y*64+x)
    if(exposures.reduce((s,f)=>s+f[k],0)>=8*145)m|=32768>>y
   }
   return m
  })
  letters=[0,12,22,30,40,50,54].map((x,i,a)=>logo.slice(x,a[i+1]))
 }else{
  const columns=[...text].map(c=>{
   if(c===' ')return [0,0,0]
   const glyph=font[glyphs.indexOf(c)],cols=[]
   for(let x=0;x<5;x++){
    let bits=0
    for(let y=0;y<7;y++)if(parseInt(glyph.slice(2*y,2*y+2),16)&(16>>x))bits|=3<<(13-2*y)
    cols.push(bits)
   }
   while(cols.length>1&&!cols[0])cols.shift()
   while(cols.length>1&&!cols[cols.length-1])cols.pop()
   return cols
  })
  const width=columns.reduce((s,v)=>s+v.length+1,-1)
  const scale=width<=32||width>64?2:1
  letters=columns.map((v,i)=>(i+1===columns.length?v:v.concat(0)).flatMap(c=>scale===2?[c,c]:[c]))
  const used=letters.reduce((s,g)=>s+g.length,0)
  if(used<=64)letters[0]=[...Array(Math.floor((64-used)/2)).fill(0),...letters[0]]
  else letters[letters.length-1].push(...Array(12).fill(0))
 }
 return {...nativeColumns38(letters,theme,pace),text}
}

// Bitmap and type share the same mask layout. For the colour sweep the
// sign owns both the palette and movement clocks.
function nativeColumns38(letters,theme,pace,hold=0){
 const stops={
  gold:['#c67b24','#ffc567','#fff4cc','#ffffff','#fff0bc','#e99b38','#c67b24'],
  ice:['#4378cb','#64d8eb','#d8ffff','#ffffff','#73e4ef','#4978c2','#4378cb'],
  rose:['#ab3a4c','#ef7874','#ffe1b9','#fff8ef','#f5a594','#d84e6b','#ab3a4c'],
  mono:['#ffffff','#ffffff']
 }
 // The SDK uses a full byte for each of the two rates. Value 5 produced
 // barely two glyphs in the first test. These are presets, not measured FPS.
 const speed=[175,215,235].indexOf(pace)
 const colorPace=[172,209,230][speed]
 if(!Object.hasOwn(stops,theme)||speed<0)throw Error('Unbekannter Schriftstil.')
 const cols=letters.flat(),moving=cols.length>64
 const body=[1,0,0,0,0,0,64,0,16,moving?2:1,pace,hold,0,0,...ux16(letters.length),...ux32(cols.length)]
 for(const letter of letters)body.push(letter.length,0,...letter.flatMap(ux16))
 const mask=nativeBytes(1,body)
 const colors=stops[theme].map(rgb)
 // Keep all 3 MALODIC gradients within a single 244-byte data write.
 const palette=Array.from({length:40},(_,i)=>{
  const at=i*(colors.length-1)/40,j=Math.floor(at)
  return mix(colors[j],colors[j+1],at-j).map(c=>Math.round(c/17))
 })
 let bytes=mask
 if(theme!=='mono'){
  const p=palette.flatMap(([r,g,b])=>[r,g*16+b])
  bytes=nativeBytes(5,[0,0,0,0,0,64,0,16,1,colorPace,0,0,...ux16(p.length),...p])
  bytes[8]=2;bytes.push(...mask.slice(10))
 }
 const light=palette.map(p=>Uint8ClampedArray.from(p,n=>n*17))
 // Firmware determines the true animation timing. Never use this illustration
 // for GIF generation, scheduled shows or estimates of the panel frame rate.
 function preview(ms){
  const rgb=new Uint8ClampedArray(3072)
  const offset=moving?Math.floor(ms/[80,45,25][speed]):0
  for(let x=0;x<64;x++){
   const col=cols[moving?(x+offset)%cols.length:x]
   const color=light[(x+Math.floor(ms/[110,65,40][speed]))%light.length]
   for(let y=0;y<16;y++)if(col&(32768>>y))rgb.set(color,3*(y*64+x))
  }
  return rgb
 }
 return {shot:{name:moving?'Laufschrift':'Schriftzug'},data:{bytes},moving,preview}
}

'use strict'
// 64 × 16, RGB444. Each original 6 × 12 numeral is followed by a blank
// column. Bits 15..0 address the top to bottom rows of the physical matrix.
const face38 = (()=>{
 const rows=[
  [30,63,51,51,51,51,51,51,51,51,63,30],
  [ 6,14,30,54,38, 6, 6, 6, 6, 6,63,63],
  [30,63,51, 3, 3, 6,12,24,48,48,63,63],
  [62,63, 3, 3, 7,30,30, 7, 3, 3,63,62],
  [ 6,14,14,30,22,54,38,63,63, 6, 6, 6],
  [63,63,48,48,62,63, 3, 3, 3,51,63,30],
  [14,30,48,48,62,63,51,51,51,51,63,30],
  [63,63, 3, 3, 6, 6,12,12,24,24,24,24],
  [30,63,51,51,51,30,30,51,51,51,63,30],
  [30,63,51,51,51,51,63,31, 3, 3,30,28]
 ]
 const digits=rows.map(glyph=>Array.from({length:7},(_,x)=>
  glyph.reduce((bits,row,y)=>bits|((row<<x&32)?1<<(13-y):0),0)))
 return {digits,colon:[0x0c30,0x0c30],x:[17,24,31,34,41]}
})()

// Returns an unwrapped program for clip.data.bytes. Zero showTime matches
// standalone clocks. The SDK's default of 10 for mixed programs needs testing.
function nativeClock38({showTime=0,blink=true,amber=0xfa2}={}){
 if(!Number.isInteger(showTime)||showTime<0||showTime>65535||
    !Number.isInteger(amber)||amber<0||amber>4095)throw RangeError('Ungültige Uhrparameter.')
 const {digits,colon,x}=face38
 const region=(left,width)=>[amber,left,0,width,width?16:0].flatMap(ux16)
 const bitmap=cols=>[2*cols.length,...cols].flatMap(ux16)
 const unused=region(0,0)
 return nativeBytes(7,[
  0,blink?3:1,...ux16(showTime),...ux16(16),...ux16(7),...bitmap(digits.flat()),
  ...region(x[0],14),...region(x[2],2),...bitmap(colon),...region(x[3],14),
  ...unused,0,0,...unused,...unused,0,0
 ])
}

// Optional wall-clock adjustment. Construct immediately before use, even on
// cache hits. This returns the payload only and performs no I/O.
function clockTime38(now=new Date()){
 const d=new Date(now),year=d.getFullYear()-2000
 if(!Number.isInteger(year)||year<0||year>99)throw RangeError('Ungültige Ortszeit.')
 return [9,year,d.getMonth()+1,d.getDate(),d.getDay()||7,d.getHours(),d.getMinutes(),d.getSeconds()]
}

function clockPreview38(now=new Date(),{blink=true,amber=0xfa2}={}){
 const [,,,,,h,m,s]=clockTime38(now)
 const rgb=[amber>>8,amber>>4&15,amber&15].map(q=>17*q)
 const {digits,colon,x}=face38
 const frame=new Uint8ClampedArray(3072)
 const glyphs=[digits[Math.floor(h/10)],digits[h%10],blink&&s%2?[]:colon,digits[Math.floor(m/10)],digits[m%10]]
 glyphs.forEach((cols,i)=>cols.forEach((bits,col)=>{
  for(let y=0;y<16;y++)if(bits&(0x8000>>y))frame.set(rgb,3*(64*y+x[i]+col))
 }))
 return frame
}
