'use strict'
// Exercise the shipped encoders, preview and packet planner locally.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=['ux.js','native.js','art.js','dinner29.js','direct38.js'].map(read).join('\n;')
const {type38,nativeClock38,clockTime38,clockPreview38,uxPrepare}=
 Function('exports','module',source+';return {type38,nativeClock38,clockTime38,clockPreview38,uxPrepare}')()

// Parse the raw programme independently of the builders. Offsets below
// include the segment's four-byte length but exclude the programme header.
function segments(bytes,tags){
 assert.ok(bytes.every(n=>Number.isInteger(n)&&n>=0&&n<=255))
 const p=Buffer.from(bytes)
 assert.deepEqual([...p.subarray(0,10)],[0,0,0,0,0,0,0,0,tags.length,0])
 let pos=10
 const blocks=tags.map(tag=>{
  const len=p.readUInt32BE(pos),block=p.subarray(pos,pos+len)
  assert.equal(block.length,len)
  assert.deepEqual([...block.subarray(4,12)],[tag,0,0,0,0,0,0,0])
  pos+=len
  return block
 })
 assert.equal(pos,p.length)
 return blocks
}
function parseText(clip,theme,pace){
 const blocks=segments(clip.data.bytes,theme==='mono'?[1]:[5,1])
 const body=blocks.at(-1),area=[0,0,0,0,0,64,0,16]
 const n=body.readUInt16BE(26),width=body.readUInt32BE(28)
 assert.equal(n,clip.text.length)
 assert.equal(clip.moving,width>64)
 assert.deepEqual([...body.subarray(12,26)],[1,...area,width>64?2:1,pace,0,0,0])
 assert.equal(body.length,32+2*n+2*width)
 const cols=[],widths=[]
 let pos=32
 for(let i=0;i<n;i++){
  const w=body[pos++]
  assert.ok(w>0)
  assert.equal(body[pos++],0)
  widths.push(w)
  for(let j=0;j<w;j++){cols.push(body.readUInt16BE(pos));pos+=2}
 }
 assert.equal(pos,body.length)
 assert.equal(cols.length,width)
 const palette=[]
 if(theme==='mono')palette.push(0xffffff)
 else{
  const p=blocks[0]
  assert.equal(p.length,106)
  assert.deepEqual([...p.subarray(12,26)],[...area,1,({175:172,215:209,235:230})[pace],0,0,0,80])
  for(let j=26;j<p.length;j+=2){
   const color=p.readUInt16BE(j)
   assert.ok(color>0&&color<=0xfff)
   palette.push(17*((color>>8)*65536+((color>>4)&15)*256+(color&15)))
  }
  assert.equal(palette[0],{gold:0xcc7722,ice:0x4477cc,rose:0xaa3344}[theme])
  assert.equal(palette[20],{gold:0xffffff,ice:0xffffff,rose:0xffffee}[theme])
 }
 return {cols,widths,palette}
}

// Render the decoded columns and palette in display order.
// The time values describe the local illustration only.
function comparePreview(clip,decoded,ms,shift,phase){
 const {cols,palette}=decoded,expected=Buffer.alloc(3072)
 for(let y=0;y<16;y++)for(let x=0;x<64;x++){
  const i=clip.moving?(x+shift)%cols.length:x
  if(cols[i]&(0x8000>>y))expected.writeUIntBE(palette[(x+phase)%palette.length],3*(64*y+x),3)
 }
 assert.deepEqual(Buffer.from(clip.preview(ms)),expected)
}
test('Direct encoder is loaded exactly once before the UI',()=>{
 const scripts=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1])
 assert.equal(scripts.filter(x=>x==='direct38.js').length,1)
 assert.ok(scripts.indexOf('direct38.js')<scripts.indexOf('app.js'))
})
test('German spelling, accents, spaces, hearts and the 180-character limit',()=>{
 const input='  Grüße\n für\tÄÖÜ   Café ❤\ufe0f ♡ ♥\ufe0e  '
 const text='GRUESSE FUER AEOEUE CAFE ♥ ♥ ♥'
 assert.equal(type38(input).text,text)
 assert.deepEqual(type38(input.normalize('NFD')).data.bytes,type38(text).data.bytes)
 assert.deepEqual(type38(input).data.bytes,type38(text).data.bytes)
 assert.equal(type38('♥️'.repeat(180)).text.length,180)
 assert.equal(type38('ü'.repeat(90)).text,'UE'.repeat(90))
 for(const s of [null,5,'',' \t\n ','\ufe0f','💡','A$','ß'.repeat(91),'A'.repeat(181),' '.repeat(240)+'B']){
  assert.throws(()=>type38(s),/Zeichen|Erlaubt/)
 }
 for(const style of ['toString','__proto__','blue'])assert.throws(()=>type38('A',style),/Schriftstil/)
 for(const pace of [0,4,9,NaN,'5'])assert.throws(()=>type38('A','gold',pace),/Schriftstil/)
})
test('Centered glyphs, double width, the 64-column threshold and the final scrolling gap',()=>{
 const a=parseText(type38('A','mono'),'mono',215)
 assert.deepEqual(a.cols,[...Array(27).fill(0),0x1ffe,0x1ffe,...Array(6).fill(0x6180),0x1ffe,0x1ffe])
 const f=parseText(type38('F','mono'),'mono',215)
 assert.deepEqual(f.cols.slice(-10),[0x7ffe,0x7ffe,...Array(6).fill(0x6180),0x6000,0x6000])
 const logo=parseText(type38('malodic','mono'),'mono',215)
 assert.deepEqual(logo.widths,[12,10,8,10,10,4,10])
 assert.deepEqual(logo.cols.slice(0,6),[0,0,0x3ffc,0x3ffc,0x1c00,0x0700])
 for(const [text,width] of [['AAAAA.',64],['AAAAA!!',48],['AAAAAAAAAA!.',64],['A'.repeat(11),142],['A'.repeat(180),2170]]){
  const c=type38(text,'mono'),decoded=parseText(c,'mono',215)
  assert.equal(decoded.cols.length,width)
  if(width>64)assert.deepEqual(decoded.cols.slice(-12),Array(12).fill(0))
  comparePreview(c,decoded,0,0,0)
 }
})
test('Native palettes and text previews agree at rest, in motion and after wrapping',()=>{
 for(const theme of ['mono','gold','ice','rose'])for(const [pace,step,light] of [[175,80,110],[215,45,65],[235,25,40]]){
  for(const s of ['F','MALODIC','ABCDEFGHIJK 0123456789 &.-+!?/♥:']){
   const c=type38(s,theme,pace),d=parseText(c,theme,pace)
   comparePreview(c,d,0,0,0)
   comparePreview(c,d,520,Math.floor(520/step),Math.floor(520/light))
   const ms=step*d.cols.length
   comparePreview(c,d,ms,0,Math.floor(ms/light))
   assert.deepEqual(c.data.bytes,type38(s,theme,pace).data.bytes)
  }
 }
})

function parseClock(bytes,{showTime=0,blink=true,amber=0xfa2}={}){
 const [p]=segments(bytes,[7])
 assert.equal(p.length,232)
 let at=12
 const word=()=>{at+=2;return p.readUInt16BE(at-2)}
 const bitmap=count=>{
  assert.equal(word(),count*2)
  return Array.from({length:count},word)
 }
 const region=(x,w)=>assert.deepEqual(Array.from({length:5},word),[amber,x,0,w,w?16:0])
 assert.equal(word(),blink?3:1)
 assert.equal(word(),showTime)
 assert.equal(word(),16)
 assert.equal(word(),7)
 const digits=bitmap(70)
 assert.deepEqual(digits.slice(0,7),[0x1ff8,0x3ffc,0x300c,0x300c,0x3ffc,0x1ff8,0])
 assert.equal(new Set(Array.from({length:10},(_,i)=>digits.slice(i*7,i*7+7).join(','))).size,10)
 for(let i=0;i<70;i++)assert.equal(digits[i]&(i%7===6?0xffff:0xc003),0)
 region(17,14);region(31,2)
 const dots=bitmap(2)
 assert.deepEqual(dots,[0xc30,0xc30])
 region(34,14)
 region(0,0);bitmap(0);region(0,0);region(0,0);bitmap(0)
 assert.equal(at,p.length)
 return (h,m,s)=>{
  const pair=v=>[Math.floor(v/10),v%10].flatMap(d=>digits.slice(d*7,d*7+7))
  const bits=[...pair(h),...(blink&&s%2?[0,0]:dots),0,...pair(m)]
  const frame=Buffer.alloc(3072)
  const color=17*((amber>>8)*65536+((amber>>4)&15)*256+(amber&15))
  for(let i=0;i<bits.length;i++)for(let y=0;y<16;y++){
   if(bits[i]&(0x8000>>y))frame.writeUIntBE(color,3*(64*y+17+i),3)
  }
  return frame
 }
}
test('Clock geometry, every local minute and both blink states match the transmitted face',()=>{
 const bytes=nativeClock38(),expected=parseClock(bytes)
 for(let t=0;t<1440;t++)for(const sec of [0,1]){
  const h=Math.floor(t/60),m=t%60,date=new Date(2026,11,21,h,m,sec)
  assert.deepEqual(Buffer.from(clockPreview38(date)),expected(h,m,sec))
 }
 const opts={showTime:65535,blink:false,amber:0x1af}
 const held=parseClock(nativeClock38(opts),opts)
 assert.deepEqual(Buffer.from(clockPreview38(new Date(2026,11,21,5,21,1),opts)),held(5,21,1))
 parseClock(nativeClock38({showTime:10,amber:0}),{showTime:10,amber:0})
 parseClock(nativeClock38({amber:4095}),{amber:4095})
 assert.deepEqual(nativeClock38(),bytes)
 for(const [key,max] of [['showTime',65535],['amber',4095]]){
  for(const n of [-1,0.5,max+1,Infinity,NaN,'10'])assert.throws(()=>nativeClock38({[key]:n}),RangeError)
 }
})
test('Time payload uses local wall time, ISO weekday and the year range 2000 to 2099',()=>{
 for(const [d,parts] of [
  [new Date(2000,0,1),[0,1,1,6,0,0,0]],
  [new Date(2024,1,29,12,34,56),[24,2,29,4,12,34,56]],
  [new Date(2026,11,20,23,59,59),[26,12,20,7,23,59,59]],
  [new Date(2026,11,21),[26,12,21,1,0,0,0]],
  [new Date(2099,11,31,23,59,59),[99,12,31,4,23,59,59]]
 ]){
  assert.deepEqual(clockTime38(d),[9,...parts])
  assert.deepEqual(clockTime38(d.getTime()),[9,...parts])
 }
 for(const d of [NaN,new Date(1999,11,31),new Date(2100,0,1)])assert.throws(()=>clockTime38(d),RangeError)
})

function unframe(packet){
 assert.equal(packet[0],1)
 assert.equal(packet.at(-1),3)
 const raw=[]
 for(let i=1;i<packet.length-1;i++){
  const n=packet[i]
  if(n===2){assert.ok([5,6,7].includes(packet[++i]));raw.push(packet[i]^4)}
  else{assert.ok(n!==1&&n!==3);raw.push(n)}
 }
 const p=Buffer.from(raw)
 assert.equal(p.readUInt16BE(),p.length-2)
 return p.subarray(2)
}
test('Text and clock preserve programme contents and index across all nine slots',()=>{
 const long=type38('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.repeat(5)).data.bytes
 for(const bytes of [nativeClock38({showTime:10}),type38('MALODIC').data.bytes,long]){
  const snapshot=bytes.slice()
  const [solo,...blocks]=uxPrepare(bytes).plan(1024)
  assert.ok(blocks.length>=(bytes===long?2:1))
  const standalone=unframe(solo)
  assert.deepEqual([...standalone.subarray(9)],[0,1,1])
  for(let slot=0;slot<9;slot++){
   const [start,...packets]=uxPrepare(bytes,true,slot,9).plan(1024)
   const head=unframe(start)
   assert.equal(head[0],2)
   assert.equal(head.readUInt32BE(5),bytes.length)
   assert.deepEqual(head.subarray(0,9),standalone.subarray(0,9))
   assert.deepEqual([...head.subarray(9)],[slot,9,1])
   assert.deepEqual(packets,blocks)
   const payloads=packets.map(unframe)
   const size=payloads.reduce((sum,p)=>sum+p.length-11,0)
   for(const [i,data] of payloads.entries()){
    assert.equal(data.readUInt16BE(0),0x0300)
    assert.equal(data.readUInt32BE(2),size)
    assert.equal(data.readUInt16BE(6),i)
    assert.equal(data.readUInt16BE(8),data.length-11)
    assert.equal(data.subarray(1).reduce((a,b)=>a^b,0),0)
   }
  }
  assert.deepEqual(bytes,snapshot)
  for(const [slot,count] of [[-1,9],[9,9],[0,10],[0,0],[1.5,9]])assert.throws(()=>uxPrepare(bytes,true,slot,count))
 }
})

test('Every MALODIC preset fits one data write on the 244-byte profile',()=>{
 for(const theme of ['mono','gold','ice','rose'])for(const pace of [175,215,235]){
  const packets=uxPrepare(type38('MALODIC',theme,pace).data.bytes,true).plan(4096,0,244)
  assert.equal(packets.length,2)
  assert.ok(packets[1].length<=244)
 }
})
