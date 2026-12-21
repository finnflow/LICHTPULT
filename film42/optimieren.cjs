'use strict'
// Offline, lossless pass over a finished packShow42 GIF. The only choices
// are the global palette order, the initial LZW width and whether to repaint
// pixels whose colour is already present. The first frame always stands alone.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const code=['gif','native','ux'].map(name=>
  fs.readFileSync(path.resolve(__dirname,'../dist',name+'.js'),'utf8')).join('\n;')
const api=Function('exports','module',code+
  ';return {GifReader,GifWriter,GifWriterOutputLZWCodeStream,GifReaderLZWOutputIndexStream,uxPrepare,nativeBytes}')()

function transport(gif,id){
  const n=gif.length
  const program=api.nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif])
  const packets=api.uxPrepare(program,true,id,9).plan(4096,0,244).slice(1)
  let bytes=0,writes=0
  for(const p of packets){bytes+=p.length;writes+=Math.ceil(p.length/244)}
  return {bytes,writes,blocks:packets.length}
}

function inspect(gif,source){
  assert.ok(gif.length+36<=80000&&gif[gif.length-1]===59,'Invalid GIF size or trailer')
  const r=new api.GifReader(gif)
  assert.deepEqual([r.width,r.height,r.loopCount()],[64,16,0])
  assert.ok([160,192,200,240,320].includes(r.numFrames()))
  const head=r.frameInfo(0),N=head.palette_size,p=head.palette_offset
  assert.equal(head.transparent_index,null)
  const palette=Array.from({length:N},(_,i)=>gif[p+3*i]*65536+gif[p+3*i+1]*256+gif[p+3*i+2])
  const frames=[]
  let prev=null
  for(let i=0;i<r.numFrames();i++){
    const h=r.frameInfo(i),t=h.transparent_index,w=gif[h.data_offset]
    assert.deepEqual([h.x,h.y,h.width,h.height,h.delay,h.disposal,h.interlaced,h.has_local_palette],
      [0,0,64,16,5,1,false,false])
    assert.ok(w>=2&&w<=8&&(1<<w)<=N,'Invalid LZW minimum code size')
    assert.ok(t===null||t>0&&t<(1<<w),'Invalid transparency index')
    const base=new Uint8Array(1024)
    api.GifReaderLZWOutputIndexStream(gif,h.data_offset,base,1024)
    assert.ok(base.every(c=>c<(1<<w)),'Index outside code range')
    if(!source)continue
    assert.ok((1<<w)===N&&(t===N-1||t===null&&!base.includes(N-1)),
      'Source must use packShow42 with its reserved final palette entry')
    const cur=base.slice(),seen=new Uint8Array(N),colors=[]
    for(let j=0;j<1024;j++){
      if(base[j]===t)cur[j]=prev[j]
      if((!prev||cur[j]!==prev[j])&&!seen[cur[j]]){
        colors.push(cur[j]);seen[cur[j]]=1
      }
    }
    frames.push({cur,prev,base,colors})
    prev=cur
  }
  return {r,palette,N,frames}
}

// Price a frame inside the same 494-byte dictionary that uxPrepare sees.
// Retain the namespace while testing alternatives. Its starting byte is a
// fixed anchor. Flags are estimated as in packUX. Only uxPrepare decides
// which complete candidate to keep.
const hash=(a,i)=>Math.imul((a[i]<<16)+(a[i+1]<<8)+a[i+2],0x9e3779b1)>>>16
const bits=v=>v>0&&v<4?17:9
function model() {
  const prior=new Int32Array(65536), earlier=new Int16Array(3072)
  const recent=new Int32Array(65536), costs=new Uint32Array(3072)
  const v=new Uint8Array(3072),dict=new Int32Array(1<<19)
  let stamp=0,offset=0
  function anchor(gif,at) {
    // The 36-byte native wrapper affects the ring address.
    const n=Math.min(494,at),start=494-n
    v.set(gif.subarray(at-n,at),start)
    prior.fill(-1);offset=at-494+36
    v.set([33,249,4,5,5,0,255,0,44,0,0,0,0,64,0,16,0,0],494)
    v[512]=8
    for(let i=start;i<494;i++){
      const h=hash(v,i)
      earlier[i]=prior[h]
      prior[h]=i
    }
  }
  function encode(a,w,t) {
    stamp+=4096
    if(stamp>=2e9) { dict.fill(0);recent.fill(0);stamp=4096 }
    const clear=1<<w
    v[512]=w
    let x=a[0],blank=x===t,at=514,sub=513,n=clear+2,width=w+1,word=clear,shift=width
    for(let i=1;i<1024;i++){
      const c=a[i],k=(x<<8)|c,z=dict[k]-stamp
      if(c===t)blank=true
      if(z<0){
        word|=x<<shift;shift+=width
        while(shift>=8){
          v[at++]=word;word>>>=8;shift-=8
          if(at-sub===256){v[sub]=255;sub=at++}
        }
        if(n>=(1<<width))width++
        dict[k]=stamp+n++;x=c
      }else x=z
    }
    word|=x<<shift;shift+=width
    word|=(clear+1)<<shift;shift+=width
    while(shift>0) {
      v[at++]=word;word>>>=8;shift-=8
      if(at-sub===256){v[sub]=255;sub=at++}
    }
    v[sub]=at-sub-1
    if(at-sub>1)v[at++]=0
    v[497]=blank?5:4
    v[500]=blank?t:0
    return at
  }
  function cost(end) {
    for(let i=494;i<end-2;i++){
      const h=hash(v,i),q=recent[h]-stamp
      earlier[i]=q<0?prior[h]:q
      recent[h]=stamp+i
    }
    costs[end]=0
    costs[end-1]=bits(v[end-1])
    costs[end-2]=bits(v[end-2])+costs[end-1]
    for(let i=end-3;i>=494;i--){
      let best=bits(v[i])+costs[i+1]
      let seen=2
      for(let j=earlier[i],n=0;j>=0&&i-j<=494&&n++<12;j=earlier[j]){
        let m=0
        while(m<18&&i+m<end&&v[i+m]===v[j+m])m++
        if(m<3)continue
        const base=(494+offset+j)&511
        const lo=bits(base&255),hi=(base>>4)&240
        for(let l=seen+1;l<=m;l++){
          const estimate=lo+bits(hi|(l-3))-1+costs[i+l]
          if(estimate<best)best=estimate
        }
        if(lo===9&&hi&&m>seen)seen=m
        if(seen===18||m===18&&n>=3)break
      }
      costs[i]=best
    }
    return costs[494]
  }
  return {anchor,encode,cost}
}

// Tuple -> dictionary number for the current candidate only.
const dict = new Int32Array(1<<19)
let stamp=0
function score(v) {
  stamp += 2048
  if (stamp>=2e9) { dict.fill(0); stamp=2048 }
  let x=v[0],next=256
  for(let i=1;i<1024;i++){
    const c=v[i],k=(x<<8)|c,z=dict[k]-stamp
    if(z<0){ dict[k]=stamp+next++; x=c }
    else x=z
  }
  return next-255
}
function mask(f,t) {
  const {prev,cur}=f
  if(!prev) return cur
  let best=f.base.slice(),price=score(best)
  const v=cur.slice()
  const test=()=>{
    const s=score(v)
    if(s<price){best.set(v);price=s}
  }
  test()
  for(let j=0;j<1024;j++) if(cur[j]===prev[j])v[j]=t
  test()
  for(const n of [2,3,5,8,16,30,68,256]){
    for(let i=0;i<1024;){
      if(v[i]!==t){ i++; continue }
      let j=i+1
      while(j<1024 && v[j]===t)j++
      if(j-i<n) for(let k=i;k<j;k++)v[k]=cur[k]
      i=j
    }
    test()
  }
  v.set(best)
  for(let i=1023;i>=0;i--){
    if(cur[i]!==prev[i])continue
    const c=v[i],a=v[i-1],b=v[i+1]
    if(c===a&&c===b)continue
    v[i]=c===t?cur[i]:t
    const s=score(v)
    if(s<price)price=s
    else v[i]=c
  }
  return v
}

// The eligible sets for widths 2..8 must be nested. Optimise the sets
// from the widest table down. Each frame votes as long as all of its
// indispensable colours are still present. Try several vote weights, score
// with that frame's actual LZW phrase count, repeat with small perturbations.
function paletteOrder(ch,arr) {
  const N=ch.N, maxWidth=Math.log2(N),n=ch.frames.length
  const frames=ch.frames.slice(1).map((f,i)=>{
    const phrases=score(arr[i+1])
    const price=w=>{
      let value=0,p=phrases+2
      for(let bits=w+1;p>0;bits++){
        const count=Math.min(p,1<<(bits-1))
        value+=count*bits;p-=count
      }
      return Math.ceil(value/8)
    }
    const gain=new Uint16Array(maxWidth+1)
    for(let w=maxWidth-1;w>=2;w--)gain[w]=price(w+1)-price(w)
    return {gain,colors:f.colors,len:f.colors.length,phrases}
  })
  const lists=Array.from({length:N},()=>[])
  frames.forEach((f,i)=>{for(const c of f.colors)lists[c].push(i)})
  const retained=new Uint8Array(N),votes=new Float64Array(N),worth=new Float64Array(n)
  const active=new Uint8Array(n)
  let bestOrder,bestGain=-1
  let seed=31
  function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  for(let trial=0;trial<96;trial++) {
    retained.fill(1);active.fill(1)
    const order=new Array(N)
    order[N-1]=N-1;retained[N-1]=0
    let left=N-1,skipped=0
    for(let width=maxWidth-1;width>=2;width--){
      const size=1<<width
      votes.fill(0)
      const mode=trial%8,noise=trial<8?0:rand()*1.72
      const scene=trial<8?.5:rand()
      const split=trial<8?160:Math.round(rand()*319)
      for(let i=0;i<frames.length;i++) if(active[i]){
        const f=frames[i]
        if(f.len>=size){active[i]=0;continue}
        const val=mode<2?1:mode<4?f.phrases:mode<6?f.gain[width]:f.gain[width]*(size-f.len)
        const weight=val/(mode%2?f.len+1:1)
        const factor=(i<split?scene:1-scene)*(1+noise*(rand()-.5))
        worth[i]=weight*factor
        for(const c of f.colors)votes[c]+=worth[i]
      }
      while(left>size){
        let drop=-1
        for(let i=0;i<N;i++) if(retained[i]&&(drop<0||votes[i]<votes[drop]))drop=i
        order[--left]=drop;retained[drop]=0
        for(const i of lists[drop])if(active[i]){
          active[i]=0
          for(const c of frames[i].colors)votes[c]-=worth[i]
        }
      }
      for(let i=0;i<frames.length;i++)if(active[i])skipped+=frames[i].gain[width]
    }
    let pos=0
    for(let i=0;i<N;i++)if(retained[i])order[pos++]=i
    if(skipped>bestGain){bestGain=skipped;bestOrder=order}
  }
  return bestOrder
}

function search(ch,arr,order) {
  const N=ch.N, maxWidth=Math.log2(N)
  const remap=new Uint8Array(N)
  order.forEach((v,i)=>remap[v]=i)
  const data=new Uint8Array(150000)
  const writer=new api.GifWriter(data,64,16,{loop:0,palette:order.map(c=>ch.palette[c])})
  const m=model()
  let at=writer.getOutputBufferPosition()
  const src=new Uint8Array(1024),d=new Uint8Array(1024),tmp=new Uint8Array(1024),best=new Uint8Array(1024)
  const used=new Uint8Array(N)
  for(let i=0;i<ch.frames.length;i++) {
    const f=ch.frames[i],cur=f.cur,prev=f.prev
    m.anchor(data,at)
    let w=maxWidth
    let bestW=maxWidth,bestT=N-1,bestCost=Infinity
    // A reduced width must accommodate every required colour and one
    // spare nonzero index for transparency. Always try the full width too.
    if(i){
      used.fill(0)
      let limit=4
      for(const c of f.colors){
        used[remap[c]]=1
        limit=Math.max(limit,remap[c]+1)
      }
      w=Math.ceil(Math.log2(Math.max(limit,f.colors.length+1)))
    }
    const test=(v,W,t)=>{
      const end=m.encode(v,W,t),q=m.cost(end)*4096+end
      if(q<bestCost){
        bestW=W;bestT=t;bestCost=q;best.set(v)
        return true
      }
      return false
    }
    for(let W=w;W<=maxWidth;W++) {
      const t=!i?N-1:used.lastIndexOf(0,(1<<W)-1)
      if(t<=0)continue
      const visible=c=>c!==N-1&&remap[c]<(1<<W)&&remap[c]!==t?remap[c]:t
      for(let j=0;j<1024;j++){
        src[j]=visible(cur[j])
        d[j]=prev&&cur[j]===prev[j]?t:src[j]
        tmp[j]=visible(arr[i][j])
      }
      test(tmp,W,t)
      if(!i)break
      test(src,W,t);test(d,W,t)
      for(let j=0;j<1024;j++)tmp[j]=visible(f.base[j])
      test(tmp,W,t)
      for(const n of [2,3,5,8,16,30,68]){
        for(let j=0;j<1024;){
          if(d[j]!==t){ j++; continue }
          let k=j+1
          while(k<1024&&d[k]===t)k++
          if(k-j<n)for(let l=j;l<k;l++)d[l]=src[l]
          j=k
        }
        test(d,W,t)
      }
    }
    // Refine boundaries without touching mandatory changes. Candidate
    // masks differ only where the previous decoded colour already matches.
    if(i){
      const t=bestT,W=bestW
      for(let j=0;j<1024;j++)src[j]=remap[cur[j]]<(1<<W)?remap[cur[j]]:t
      let saved,savePrice=Infinity
      tmp.set(best)
      // Search first from the best seed, then the all-transparent delta.
      // Refine the cheaper result in a third pass.
      for(let pass=0;pass<3;pass++){
        if(pass===1){
          saved=best.slice(); savePrice=bestCost
          bestCost=Infinity
          for(let j=0;j<1024;j++)tmp[j]=cur[j]===prev[j]?t:src[j]
          test(tmp,W,t)
        }
        const rev=(pass&1)===0
        for(let k=0;k<1024;k++){
          const j=rev?1023-k:k
          if(cur[j]!==prev[j]||src[j]===t)continue
          const c=tmp[j],a=tmp[j-1],b=tmp[j+1]
          if(c===a&&c===b){
            if(pass>0||c!==t||src[j]===src[j-1]&&src[j]===src[j+1])continue
          }
          tmp[j]=c===t?src[j]:t
          if(!test(tmp,W,t))tmp[j]=c
          if(c!==a&&j+1<1024&&cur[j+1]===prev[j+1]&&tmp[j+1]===c){
            let h=j+2
            while(h<1024&&cur[h]===prev[h]&&tmp[h]===c)h++
            for(let k=j;k<h;k++)tmp[k]=c===t?src[k]:t
            if(!test(tmp,W,t))tmp.set(best.subarray(j,h),j)
          }
        }
        // Reproducible probes across neighbouring run boundaries.
        {
          let seed=i*9949+pass*227+105
          const rand=n=>((seed=(seed*1664525+1013904223)>>>0)/4294967296*n)|0
          for(let rep=0;rep<130;rep++){
            const start=rand(1024)
            let x=start
            while(x<1024&&(cur[x]!==prev[x]||src[x]===t||tmp[x]===tmp[x+1]&&tmp[x]===tmp[x-1]))x++
            if(x===1024||x-start>32)continue
            const stop=Math.min(1024,x+2+rand(24))
            const mode=rand(4)
            for(let j=x;j<stop;j++)if(cur[j]===prev[j]&&src[j]!==t){
              if(mode===0)tmp[j]=t
              if(mode===1)tmp[j]=src[j]
              if(mode===2&&rand(2))tmp[j]=tmp[j]===t?src[j]:t
              if(mode===3)tmp[j]=tmp[j]===t?src[j]:t
            }
            if(!test(tmp,W,t))tmp.set(best.subarray(x,stop),x)
          }
        }
        if(pass===1&&savePrice<=bestCost){
          bestCost=savePrice;best.set(saved);tmp.set(saved)
        }
      }
    }
    assert.ok(Number.isFinite(bestCost))
    // Let the same GIF writer as packShow42 emit the selected image.
    const options={delay:5,disposal:1}
    if(best.includes(bestT))options.transparent=bestT
    writer.addFrame(0,0,64,16,best,options)
    if(bestW<maxWidth){
      // Eight bytes for the GCE and ten for the full-frame descriptor.
      writer.setOutputBufferPosition(api.GifWriterOutputLZWCodeStream(data,at+18,bestW,best))
    }
    at=writer.getOutputBufferPosition()
    if(at+1+36>80000)return null
  }
  return Buffer.from(data.subarray(0,writer.end()))
}

function shrink(gifBuffer,id){
  assert.ok(gifBuffer instanceof Uint8Array,'Expected GIF bytes')
  assert.ok(Number.isInteger(id)&&id>=0&&id<9,'Expected a zero-based chapter number')
  const original=Buffer.from(gifBuffer),ch=inspect(original,true)
  const masks=ch.frames.map(f=>mask(f,ch.N-1))
  const candidate=search(ch,masks,paletteOrder(ch,masks))
  if(!candidate)return original
  const out=inspect(candidate,false)
  assert.equal(out.N,ch.N)
  assert.equal(out.r.numFrames(),ch.r.numFrames())
  const a=Buffer.alloc(4096),b=Buffer.alloc(4096)
  for(let i=0;i<ch.frames.length;i++){
    ch.r.decodeAndBlitFrameRGBA(i,a)
    out.r.decodeAndBlitFrameRGBA(i,b)
    assert.ok(a.equals(b),'Decoded pixel mismatch in chapter '+id+', image '+i)
  }
  // The frame model is an estimate. Use the complete 4096/244 planner
  // before changing a cache key. Reject any regression or a complete tie.
  const before=transport(original,id),after=transport(candidate,id)
  if(after.bytes>before.bytes||after.blocks>before.blocks||after.writes>before.writes)return original
  if(after.bytes===before.bytes&&after.blocks===before.blocks&&after.writes===before.writes)return original
  return candidate
}

module.exports={shrink}
