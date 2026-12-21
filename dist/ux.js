// Wire format after Charles Lennon's coolledux-ble (MIT, see CoolLEDUX-LICENSE.txt).
function ux16(n){return [n>>>8&255,n&255]}
function ux32(n){return [...ux16(n>>>16),...ux16(n)]}
function uxLevel(x){return x<=47?0:x>=238?15:Math.floor((x-47)/14)+1}
function uxPackets(frames,delays,size=128,fast=true,cap=0,compact=false){
 return uxWrap(uxProgram(frames,delays,compact),size,fast,cap)
}
function uxProgram(frames, delays, compact=false){
 if(!frames.length||frames.length>200||frames.some(f=>f.length!==3072)||delays.length!==frames.length) throw Error('Bildformat prüfen')
 const u16=ux16,u32=ux32
 const level=uxLevel
 const program=[0,0,0,0,0,0,0,0,0,0]
 for(let x=0;x<64;x+=8){
  if(compact&&(x<8||x>=48))continue
  program[8]++
  const seg=[3,1,0,0,0,0,0,0,1,...u16(x),0,0,0,8,0,16,0,...u16(frames.length),...delays.flatMap(u16)]
  for(const f of frames)for(let i=x;i<x+8;i++)for(let y=0;y<16;y++){
   let k=(64*y+i)*3;seg.push(level(f[k]),level(f[k+1])*16+level(f[k+2]))
  }
  program.push(...u32(seg.length+4),...seg)
 }
 return program
}
const uxCRC=Uint32Array.from({length:256},(_,i)=>{
 let crc=i<<24
 for(let b=0;b<8;b++)crc=(crc<<1)^(crc<0?0x04c11db7:0)
 return crc
})
function uxWrap(program,size,fast=true,cap=0,slice=180,slot=0,count=1){
 return uxPrepare(program,fast,slot,count).plan(size,cap,slice)
}
// Make the cache probe cheap. One preparation belongs to a single upload,
// including any retries. A cache hit needs neither LZSS nor block planning.
function uxPrepare(program,fast=true,slot=0,count=1){
 if(!Number.isInteger(slot)||!Number.isInteger(count)||slot<0||slot>=count||count>9)throw Error('Ungültige Programmfolge')
 const u16=ux16,u32=ux32
 function wrap(p){
  const out=new Uint8Array(2*p.length+6)
  let i=0
  out[i++]=1
  for(let j=-2;j<p.length;j++){
   const v=j===-2?p.length>>8:j===-1?p.length&255:p[j]
   if(v>0&&v<4){out[i++]=2;out[i++]=v^4}
   else out[i++]=v
  }
  out[i++]=3
  return out.subarray(0,i)
 }
 let crc=-1
 for(const v of program)crc=(crc<<8)^uxCRC[(crc>>>24)^v]
 const start=wrap([2,...u32(crc),...u32(program.length),slot,count,1])
 let data
 function plan(size,cap=0,slice=180,ratio=Infinity){
  const packets=[start]
  if(!data){
   data=fast?packUX(program):[]
   if(!fast)for(let i=0;i<program.length;i+=8){const a=program.slice(i,i+8);data.push((1<<a.length)-1,...a)}
  }
  // Search fixed steps down to the smallest one preserving the ACK count.
  // Only the 1024 profile can trade extra ACKs for a measured gain >= 2%.
  if(cap||((size===1024||size===4096)&&data.length>size)){
   const blocks=Math.ceil(data.length/size),low=Math.ceil(data.length/blocks)
   const measured=size===1024&&Number.isFinite(ratio)&&ratio>=0
   // Single-packet firmware needs a fixed step fitting even the most
   // escaped block. Check lengths, not whole candidate packet arrays.
   const floor=cap?32:measured?Math.ceil(data.length/Math.floor(blocks*1.14)):low
   const esc=n=>+(n>0&&n<4)
   const extra=new Uint32Array(data.length+1),xor=new Uint8Array(data.length+1)
   for(let i=0;i<data.length;i++){extra[i+1]=extra[i]+esc(data[i]);xor[i+1]=xor[i]^data[i]}
   const lengths=u32(data.length),fixed=16+lengths.reduce((s,n)=>s+esc(n),0)
   const lx=lengths.reduce((s,n)=>s^n,0)
   let min=Infinity,best=Infinity
   candidates:for(let step=cap?Math.min(size,cap-16):size;step>=floor;step--){
    let writes=0
    for(let j=0,off=0;off<data.length;j++,off+=step){
     const len=Math.min(data.length-off,step),n=len+11
     const sum=lx^(j>>8)^(j&255)^(len>>8)^(len&255)^xor[off]^xor[off+len]
     const bytes=fixed+len+extra[off+len]-extra[off]+esc(n>>8)+esc(n&255)+esc(j>>8)+esc(j&255)+esc(len>>8)+esc(len&255)+esc(sum)
     if(cap&&bytes>cap)continue candidates
     writes+=Math.ceil(bytes/slice)
    }
    if(cap){size=step;break}
    if(step>=low){
     if(writes<min){min=writes;size=step}
     if(step===low&&measured)best=.98*(min+ratio*blocks)
    }else{
     const cost=writes+ratio*Math.ceil(data.length/step)
     if(cost<best){best=cost;size=step}
    }
   }
  }
  // Rechunk the same compressed bytes without re-running CRC or LZSS.
  for(;;){
   packets.length=1
   let excess=0
   for(let i=0;i<data.length;i+=size){
    const c=data.slice(i,i+size),a=[0,...u32(data.length),...u16(i/size),...u16(c.length),...c]
    const packet=wrap([3,...a,a.reduce((x,y)=>x^y,0)])
    packets.push(packet)
    if(cap)excess=Math.max(excess,packet.length-cap)
   }
   if(!excess)break
   size-=Math.max(1,Math.ceil(excess*.8))
   if(size<32)throw Error('Bluetooth-Paket zu groß')
  }
  return packets
 }
 return {start,plan}
}
if(typeof module!=='undefined')module.exports=uxPackets
// Okumura 512-byte ring. Only reference bytes already emitted by this program.
function packUX(src){
 // Minimise estimated wire cost including byte escaping and flag bits.
 const L=src.length,last=new Int32Array(65536).fill(-1),prev=new Int32Array(L)
 const cost=new Uint32Array(L+1),len=new Uint8Array(L),ref=new Uint16Array(L)
 const bits=v=>v>=1&&v<=3?16:8
 for(let i=0;i<L-2;i++){
  const h=((src[i]*257+src[i+1])*257+src[i+2])&65535
  prev[i]=last[h];last[h]=i
 }
 for(let i=L-1;i>=0;i--){
  let best=bits(src[i])+1+cost[i+1],seen=2
  len[i]=1
  if(i+2<L)for(let j=prev[i],tries=0;j>=0&&i-j<=494&&tries++<32;j=prev[j]){
   const at=(494+j)&511,base=bits(at&255)+1,hi=(at>>4)&240
   let n=0
   while(n<18&&i+n<L&&src[i+n]===src[j+n])n++
   for(let m=Math.max(3,seen+1);m<=n;m++){
    const c=base+bits(hi|(m-3))+cost[i+m]
    if(c<=best){best=c;len[i]=m;ref[i]=at}
   }
   if(base===9&&hi)seen=Math.max(seen,n)
   if(seen===18||n===18&&tries>=3)break
  }
  cost[i]=best
 }
 const out=[]
 for(let i=0;i<L;){
  const flag=out.length;out.push(0)
  for(let bit=1;bit<256&&i<L;bit*=2){
   if(len[i]===1){out[flag]|=bit;out.push(src[i])}
   else out.push(ref[i]&255,((ref[i]>>4)&240)|(len[i]-3))
   i+=len[i]
  }
 }
 return out
}
