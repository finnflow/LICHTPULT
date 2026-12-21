#!/usr/bin/env node
'use strict'
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const N=1440,STEP=50,RGB=128*32*3
const ms=x=>Math.round(x), sec=x=>(x/1000).toFixed(2).replace('.',',')+' s'
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]
const wrap=n=>(n%N+N)%N
const delta=(a,b)=>wrap(a-b+N/2)-N/2
function original(){
 const b=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'premiere.rgb.gz')),{maxOutputLength:3072*N})
 if(b.length!==3072*N)throw Error('Referenz beschädigt.')
 return Array.from({length:N},(_,i)=>b.subarray(i*3072,(i+1)*3072))
}
function norm(a){
 let avg=0,mag=0
 for(let k=0;k<a.length;k++)avg+=a[k]
 avg/=a.length
 for(let k=0;k<a.length;k++){a[k]-=avg;mag+=a[k]*a[k]}
 mag=Math.sqrt(mag)
 if(mag>0)for(let k=0;k<a.length;k++)a[k]/=mag
 return mag/Math.sqrt(a.length)
}
// Normalize contrast to tolerate exposure changes and average over each LED group.
function describe(bytes,width,dx=0,dy=0){
 const fine=new Float32Array(256),small=new Float32Array(64)
 const block=width===128?4:2
 for(let y=0;y<width/4;y++)for(let x=0;x<width;x++){
  const k=3*(Math.min(width/4-1,Math.max(0,y+dy))*width+Math.min(width-1,Math.max(0,x+dx)))
  const r=bytes[k],g=bytes[k+1],b=bytes[k+2]
  fine[(y-(y%block))*32/block+Math.floor(x/block)]+=(r+g+b+3*Math.max(r,g,b))/6
 }
 for(let i=0;i<256;i++)small[(i>>6)*16+((i%32)>>1)]+=fine[i]
 norm(small)
 const contrast=norm(fine)/(block*block)
 return {fine,small,contrast}
}
function dot(a,b){
 let v=0
 for(let k=0;k<a.length;k++)v+=a[k]*b[k]
 return v
}
const dist=(a,b)=>Math.sqrt(Math.max(0,1-dot(a.fine,b.fine)))
function identify(frame,ref){
 if(frame.contrast<2)return
 let idx=-1,best=-2
 for(let j=0;j<N;j++){
  const score=dot(frame.small,ref[j].small)
  if(score>best){best=score;idx=j}
 }
 if(best<.77)return
 let strongest=-1
 for(let k=idx-4;k<=idx+4;k++){
  const j=wrap(k),v=dot(frame.fine,ref[j].fine)
  if(v>strongest){strongest=v;frame.index=j}
 }
 frame.score=(best+strongest)/2
 frame.good=frame.score>=.84&&strongest>=.73
}
// Slightly imprecise crops are common. Choose ONE constant registration for the whole clip.
function register(fp,n,ref,transform){
 const samples=[]
 for(let i=0;i<Math.min(n,20);i++){
  const frame=Buffer.alloc(RGB)
  if(fs.readSync(fp,frame,0,RGB,Math.floor(i*n/Math.min(n,20))*RGB)!==RGB)throw Error('Aufnahme unvollständig.')
  samples.push(transform?transform(frame):frame)
 }
 let best=-1,offset=[0,0]
 for(const dx of [0,-1,1,-2,2])for(const dy of [0,-1,1,-2,2]){
  let score=0
  for(const sample of samples){
   const f=describe(sample,128,dx,dy)
   identify(f,ref);score+=f.score||0
  }
  score=score/samples.length-.004*(Math.abs(dx)+Math.abs(dy))
  if(score>best){best=score;offset=[dx,dy]}
 }
 return offset
}
function readCapture(folder,ref,transform){
 const times=JSON.parse(fs.readFileSync(path.join(folder,'timestamps.json'),'utf8'))
 if(!Array.isArray(times)||times.length<10||times.length>60000||
 times.some((t,i)=>!Number.isFinite(t)||Math.abs(t)>1e14||(i&&t<=times[i-1])))
  throw Error('timestamps.json muss 10 bis 60.000 streng steigende Millisekundenwerte enthalten.')
 const filename=path.join(folder,'capture.rgb')
 if(fs.statSync(filename).size!==times.length*RGB)
  throw Error('capture.rgb muss genau '+times.length*RGB+' Byte enthalten (128 × 32 RGB24 ohne Zeilenabstand).')
 const fp=fs.openSync(filename,'r'),frames=[]
 let buf=Buffer.alloc(RGB),prev=Buffer.alloc(RGB)
 try{
  const [dx,dy]=register(fp,times.length,ref,transform)
  for(const stamp of times){
   let off=0
   while(off<RGB){
    const read=fs.readSync(fp,buf,off,RGB-off)
    if(!read)throw Error('Unvollständige Aufnahme.')
    off+=read
   }
   if(transform)buf=transform(buf)
   const f=describe(buf,128,dx,dy)
   f.time=stamp-times[0];f.duplicate=frames.length>0&&buf.equals(prev)
   identify(f,ref)
   frames.push(f)
   const tmp=prev;prev=buf;buf=tmp
  }
 }finally{fs.closeSync(fp)}
 return frames
}
function place(index){
 return {teil:1+Math.floor(index/160),filmMs:index*STEP}
}
function consistent(frame,lo,hi,frames){
 let near=0,far=0
 for(let k=lo;k<hi;k++){
  const v=frames[k]
  const dt=v.time-frame.time
  if(!v.good||Math.abs(dt)>480||Math.abs(dt)<80)continue
  if(Math.abs(delta(v.index,frame.index)*STEP-dt)<=145)near++
  else far++
 }
 return near>=4&&near>=far*2
}
// Repeated distant anchors give a cycle estimate only with support from multiple seconds of film.
function cycle(frames){
 const last=new Map(),deltas=new Map()
 for(const f of frames){
  if(!f.linked||f.score<.92)continue
  const scene=Math.floor(f.index/20)
  const t=last.get(f.index)
  if(t===undefined){last.set(f.index,f.time);continue}
  if(f.time-t<50000)continue
  if(f.time-t<101000){
   if(!deltas.has(scene))deltas.set(scene,[])
   deltas.get(scene).push(f.time-t)
  }
  last.set(f.index,f.time)
 }
 const dur=Array.from(deltas.values()).filter(a=>a.length>=3).map(median)
 if(dur.length<6)return null
 const v=median(dur),agree=dur.filter(t=>Math.abs(t-v)<=1000)
 if(agree.length<6||agree.length<.65*dur.length)return null
 return {dauerMs:ms(median(agree)),referenzSekunden:agree.length}
}
// Use the original elapsed times, including gaps. There are n-1 intervals,
// and the empirical 95th percentile is the smallest observed upper bound.
function cadence(times){
 const dt=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
 const long=dt.filter(v=>v>STEP).length
 return {
  kameraFpsMittel:+(1000*dt.length/(times.at(-1)-times[0])).toFixed(2),
  bildabstandP95Ms:+dt[Math.ceil(.95*dt.length)-1].toFixed(2),
  abstaendeUeber50Ms:long,
  anteilUeber50MsProzent:+(100*long/dt.length).toFixed(2)
 }
}
function analyse(folder,transform){
 const ref=original().map(f=>describe(f,64)),f=readCapture(folder,ref,transform)
 const n=f.length,dt=median(f.slice(1).map((a,i)=>a.time-f[i].time))
 const gaps=[],holds=[],jumps=[],segments=[]
 let start=0
 for(let i=1;i<=n;i++){
  if(i<n&&f[i].time-f[i-1].time<Math.max(65,dt*2.5))continue
  if(i<n)gaps.push({vonMs:ms(f[i-1].time),bisMs:ms(f[i].time),
   abstandMs:ms(f[i].time-f[i-1].time),fehlendeBilderGeschaetzt:Math.max(1,Math.round((f[i].time-f[i-1].time)/dt)-1)})
  segments.push([start,i]);start=i
 }
 // A location requires agreement of adjacent matches, not a single similar image.
 for(const [a,b] of segments){
  for(let i=a;i<b;i++){
   const r=f[i]
   if(!r.good)continue
   let near=0,total=0
   for(let j=Math.max(a,i-3);j<Math.min(b,i+4);j++){
    total++
    if(f[j].good&&Math.abs(delta(f[j].index,r.index))<=Math.ceil(Math.abs(f[j].time-r.time)/STEP)+2)near++
   }
   r.linked=near>=Math.max(3,Math.ceil(total*.7))
  }
 }
 const linked=f.filter(x=>x.linked),ratio=linked.length/n
 // Consistent progress between independent anchors rejects a still photo or an unrelated clip.
 const moving=new Set()
 for(const [a,b] of segments)for(let i=a,j=a;i<b;i++){
  if(!f[i].linked)continue
  while(j<b&&f[j].time-f[i].time<500)j++
  if(j<b&&f[j].linked){
   const diff=delta(f[j].index,f[i].index)
   if(diff>=5&&diff<=15)moving.add(Math.floor(f[i].time/500))
  }
 }
 const matched=ratio>=.35&&moving.size>=2
 let calm=0,ambiguous=0
 for(const [a,b] of segments){
  // Encoder freezes can include exact copies while the presentation timestamps keep advancing.
  for(let i=a;i<b;){
   let j=i+1
   while(j<b&&f[j].duplicate)j++
   if(f[j-1].time-f[i].time>=240&&j-i>=5){
    holds.push({vonMs:ms(f[i].time),bisMs:ms(f[j-1].time),dauerMs:ms(f[j-1].time-f[i].time),
     kategorie:'identische Aufnahmebilder',bilder:j-i})
    for(let k=i;k<j;k++)f[k].repeat=true
   }
   i=j
  }
  // Track low motion relative to the FIRST exposure, not just frame-to-frame.
  // An intentional slow fade must not turn into a pause by accumulating small differences.
  for(let i=a;i<b;){
   const first=f[i]
   let j=i+1
   while(j<b&&dist(first,f[j])<.075)j++
   const last=f[j-1],len=last.time-first.time
   if(len>=240&&j-i>=5){
    const span=f.slice(i,j)
    const anchors=span.filter(x=>x.linked)
    const mid=anchors[anchors.length>>1]
    let swing=0,stable=false,context=false
    if(matched&&mid&&anchors.length>=span.length*.65){
     const reach=Math.min(40,Math.floor(len/STEP))
     for(let q=1;q<=reach;q++)swing=Math.max(swing,dist(ref[mid.index],ref[wrap(mid.index+q)]))
     // A naturally quiet section can still be tracked moving through distinct reference poses.
     stable=anchors.filter(v=>Math.abs(delta(v.index,mid.index))<=1).length/anchors.length>=.80
     // Check the position against surrounding progression independently of scene similarity.
     for(const side of [-1,1]){
      const edge=side<0?i:j-1
      let close=0,far=0
      for(let k=edge+side;k>=a&&k<b;k+=side){
       const delay=f[k].time-f[edge].time
       if(Math.abs(delay)>700)break
       if(Math.abs(delay)<120||!f[k].linked)continue
       const step=delta(f[k].index,mid.index)*STEP
       if(Math.abs(step-delay)<=145&&Math.sign(step)===side)close++
       else far++
      }
      if(close>=4&&close>far)context=true
     }
    }
    const suspicious=swing>=.155&&stable&&context
    if(!span.some(t=>t.repeat)){
     if(suspicious||!matched){
      holds.push({vonMs:ms(first.time),bisMs:ms(last.time),dauerMs:ms(len),
       ...(suspicious?place(mid.index):{}),
       kategorie:suspicious?'Stillstandsverdacht':'nicht zuordenbar',bilder:span.length})
     }else if(mid&&anchors.length>=span.length*.65&&(!stable||swing<.155))calm++
     else ambiguous++
    }
   }
   // Sliding the first frame forward near a quiet-to-moving boundary improves sensitivity.
   i=len>=240?j:i+1
  }
  if(!matched)continue
  // Only flag abrupt skips if both sides have coherent motion and distinct positions.
  for(let i=a+4;i<b-3;i++){
   const x=f[i-1],y=f[i]
   if(!x.good||!y.good||x.score<.88||y.score<.88||x.repeat||y.repeat)continue
   const skip=delta(y.index,x.index)*STEP-(y.time-x.time)
   if(Math.abs(skip)<215||Math.abs(skip)>3500||dist(x,y)<.125)continue
   const range=f.slice(i-4,i+4)
   if(!range.every((v,k)=>{
    const anchor=k<4?x:y
    return v.good&&Math.abs(delta(v.index,anchor.index)*STEP-(v.time-anchor.time))<110
   }))continue
   if(!consistent(x,Math.max(a,i-32),i,f)||!consistent(y,i,Math.min(b,i+32),f))continue
   jumps.push({beiMs:ms(y.time),...place(x.index),zielFilmMs:y.index*STEP,versatzMs:ms(skip)})
  }
 }
 return {bilder:n,dauerMs:ms(f[n-1].time),kameraFps:+(1000/dt).toFixed(2),
  umlauf:matched?cycle(linked):null,referenzErkannt:matched,zugeordneteBilderProzent:Math.round(100*ratio),ruhigeAbschnitte:calm,unklareAbschnitte:ambiguous,
  aufnahmeluecken:gaps,stillstaende:holds.sort((x,y)=>x.vonMs-y.vonMs),spruenge:jumps,
  ...cadence(f.map(v=>v.time))}
}
function report(r){
 const at=e=>e.teil?' · Teil '+e.teil+' bei ca. '+sec(e.filmMs)+' im Film':''
 const count=(n,s,p)=>n+' '+(n===1?s:p)
 const de=x=>String(x).replace('.',',')
 const events=[
  ...r.aufnahmeluecken.map(e=>[e.vonMs,'Aufnahmelücke von '+sec(e.vonMs)+' bis '+sec(e.bisMs)+' ('+e.abstandMs+' ms Bildabstand).']),
  ...r.stillstaende.map(e=>[e.vonMs,sec(e.vonMs)+' bis '+sec(e.bisMs)+' · '+e.kategorie+' · '+e.dauerMs+' ms'+at(e)]),
  ...r.spruenge.map(e=>[e.beiMs,sec(e.beiMs)+' · möglicher Sprung um '+e.versatzMs+' ms'+at(e)])]
 events.sort((a,b)=>a[0]-b[0])
 return ['# Premiere · Auswertung der Aufnahme','',
  r.bilder+' Kamerabilder über '+sec(r.dauerMs)+' · ca. '+String(r.kameraFps).replace('.',',')+' Bilder/s aus dem mittleren Zeitabstand (Median).','',
  ...(r.kameraFpsMittel==null?[]:[
   'Die Aufnahme enthält im Mittel '+de(r.kameraFpsMittel)+' Bilder/s. Das 95. Perzentil der Bildabstände beträgt '+de(r.bildabstandP95Ms)+' ms. '+
   r.abstaendeUeber50Ms+' von '+(r.bilder-1)+' Abständen ('+de(r.anteilUeber50MsProzent)+' %) '+(r.abstaendeUeber50Ms===1?'war':'waren')+' länger als ein Filmbild von 50 ms.','']),
  r.referenzErkannt?'Die Zuordnung zur Premiere ist plausibel. '+r.zugeordneteBilderProzent+' % der Kamerabilder passen lokal zur Referenz. '+'Zur Referenz passende ruhige Abschnitte wurden '+r.ruhigeAbschnitte+'-mal gezählt, unklare '+r.unklareAbschnitte+'-mal.':'Die Premiere ließ sich nicht verlässlich zuordnen. Ruhige Stellen allein belegen keinen Hänger.',
  ...(r.umlauf?['','Wiederkehrende Bilder ergeben eine geschätzte Umlaufzeit von '+sec(r.umlauf.dauerMs)+' (Soll 72 s, Abgleich an '+r.umlauf.referenzSekunden+' verschiedenen Filmsekunden).']:[]),
  '',[count(r.aufnahmeluecken.length,'Aufnahmelücke','Aufnahmelücken'),count(r.stillstaende.length,'auffällig ruhige Stelle','auffällig ruhige Stellen'),count(r.spruenge.length,'möglicher Sprung','mögliche Sprünge')].join(' · '),'',
  ...(events.length?events.slice(0,12).map(e=>'- '+e[1]):['Keine Meldungen nach den verwendeten Schwellen.']),
  ...(events.length>12?['','Alle '+events.length+' Stellen stehen in analyse.json.']:[]),'',
  'Zeiten zählen ab dem ersten Kamerabild. Teil und Filmzeit sind Schätzungen im 72-s-Original. Zeitlücken ab 2,5 Bildabständen und mindestens 65 ms werden separat behandelt. Identische Bilder können auch von der Kamera oder dem Export stammen.',
  '','Untersucht werden Stillstände ab 240 ms mit mindestens fünf Bildern und auffällige Positionswechsel. Ruhige, dunkle, verwackelte oder flackernde Stellen können Fehler verdecken oder vortäuschen. Die Aufnahme erlaubt keine eindeutige Zuordnung zu Kamera, Schild oder Bluetooth.',''].join('\n')
}
if(require.main===module){
 try{
  if(process.argv.slice(2).some(a=>['--help','-h'].includes(a))){
   console.log('node analyse.cjs [Ordner]\nLiest capture.rgb (128 × 32 RGB24) und timestamps.json (Millisekunden). Schreibt analyse.json und bericht.md.')
   process.exit(0)
  }
  const dir=path.resolve(process.argv[2]||'.')
  const result=analyse(dir),md=report(result)
  fs.writeFileSync(path.join(dir,'analyse.json'),JSON.stringify(result,null,2)+'\n')
  fs.writeFileSync(path.join(dir,'bericht.md'),md)
  process.stdout.write(md)
 }catch(e){console.error('Analyse abgebrochen. '+e.message);process.exitCode=1}
}
module.exports={analyse,report,original,cadence}
