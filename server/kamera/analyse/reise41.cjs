#!/usr/bin/env node
'use strict'
// Lokale, zeitlich unabhängige Suche nach vier Szenen. Die Reihenfolge
// und insbesondere ein vorausgehender Hauptfilm werden nicht vorausgesetzt.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const STEP=50,RGB=128*32*3,ALL=[63.5,15.5,128,32,0,0]
const motive=['Kilimandscharo','Nachtfahrt','Tiefblau','Side A']
const starts=[0,320,480,640,800]
const median=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:null
const round=n=>Number.isFinite(n)?Number(n.toFixed(3)):null
function dot(a,b){
 let s=0
 for(let i=0;i<256;i++)s+=a[i]*b[i]
 return s
}
function normalize(a){
 let sum=0,sq=0
 for(let i=0;i<256;i++)sum+=a[i]
 for(let i=0;i<256;i++){a[i]-=sum/256;sq+=a[i]*a[i]}
 const scale=Math.sqrt(sq)
 if(scale>0)for(let i=0;i<256;i++)a[i]/=scale
 return scale/16
}
let cached
function load(){
 if(cached)return cached
 const buf=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'reise41.bin.gz')),{maxOutputLength:800*256})
 if(buf.length!==800*256)throw Error('Reisevorlage unvollständig.')
 return cached=Array.from({length:800},(_,i)=>{
  const a=new Float32Array(buf.subarray(i*256,(i+1)*256))
  normalize(a)
  return a
 })
}
function gray(rgb){
 if(!rgb||rgb.length!==RGB)throw Error('128 × 32 RGB erwartet.')
 const out=new Uint8Array(4096)
 for(let i=0;i<4096;i++){
  const r=rgb[i*3],g=rgb[i*3+1],b=rgb[i*3+2]
  out[i]=Math.round(.45*Math.max(r,g,b)+.16*r+.31*g+.08*b)
 }
 return out
}
function read(dir,transform){
 const ts=JSON.parse(fs.readFileSync(path.join(dir,'timestamps.json'),'utf8'))
 const file=path.join(dir,'capture.rgb')
 if(!Array.isArray(ts)||ts.length<5||ts.some((t,i)=>!Number.isFinite(t)||i>0&&t<=ts[i-1])||
    !Number.isFinite(ts.at(-1)-ts[0])||fs.statSync(file).size!==ts.length*RGB)
  throw Error('Zeitstempel oder Bilddaten ungültig.')
 const buf=Buffer.alloc(RGB),fd=fs.openSync(file,'r'),rows=[]
 try{
  let next=0
  for(let i=0;i<ts.length;i++){
   const t=ts[i]-ts[0]
   if(t<next)continue
   if(fs.readSync(fd,buf,0,RGB,i*RGB)!==RGB)throw Error('Bild unvollständig.')
   rows.push({t,img:gray(transform?transform(buf):buf)})
   next=t+60
  }
 }finally{fs.closeSync(fd)}
 return {rows,bilder:ts.length,dauerMs:Math.round(ts.at(-1)-ts[0])}
}
// Bilineare Abtastung der LED-Mitten. Je 2 × 2 LEDs bilden einen Wert.
function projection([cx,cy,w,h,sx,sy]){
 const at=new Uint16Array(1024),u=new Float32Array(1024),v=new Float32Array(1024)
 for(let i=0;i<1024;i++){
  const a=(i%64-31.5)/64,b=((i>>6)-7.5)/16
  const x=Math.max(0,Math.min(126.99999,cx+a*w+b*sx))
  const y=Math.max(0,Math.min(30.99999,cy+a*sy+b*h))
  at[i]=(y|0)*128+(x|0);u[i]=x%1;v[i]=y%1
 }
 return img=>{
  const a=new Float32Array(256)
  for(let i=0;i<1024;i++){
   const j=at[i],s=u[i],t=v[i]
   a[(i>>7)*32+((i%64)>>1)]+=.25*((1-t)*((1-s)*img[j]+s*img[j+1])+t*((1-s)*img[j+128]+s*img[j+129]))
  }
  return {a,contrast:normalize(a)}
 }
}
function score(rows,field){
 const sample=projection(field),refs=load()
 return rows.map(({img,t})=>{
  const {a,contrast}=sample(img),scores=new Float32Array(800)
  const best=new Float32Array(4).fill(-1),index=new Uint16Array(4)
  if(contrast>=4)for(let k=0;k<4;k++)for(let j=starts[k];j<starts[k+1];j++){
   const r=dot(a,refs[j])
   scores[j]=r
   if(r>best[k]){best[k]=r;index[k]=j-starts[k]}
  }
  const k=best.indexOf(Math.max(...best)),top=best[k]
  const gap=top-Math.max(...best.filter((_,i)=>i!==k))
  return {a,t,scores,index,k,top,gap}
 })
}

function subset(list,n){
 const count=Math.min(list.length,n)
 return Array.from({length:count},(_,i)=>list[Math.floor((i+.5)*list.length/count)])
}
function average(images){
 const a=new Float32Array(images[0].length)
 for(const img of images)for(let k=0;k<a.length;k++)a[k]+=img[k]/images.length
 return a
}
// In einem kurzen Ausschnitt kann sich z. B. ein kleineres Bergmotiv mit
// einem früheren Sonnenstand verwechseln lassen. Prüfe deshalb, ob acht
// Posen zum selben Zeitversatz passen, und gewichte Änderungen doppelt.
function shortProbe(rows,sample,refs){
 const probes=subset(rows,8).map(r=>({t:Math.round((r.t-rows[0].t)/STEP),a:sample(r.img).a}))
 const mean=average(probes.map(p=>p.a))
 for(const p of probes)for(let j=0;j<256;j++)p.a[j]=2*p.a[j]-mean[j]
 let top=0
 for(let k=0;k<motive.length;k++){
  const start=starts[k],n=starts[k+1]-start
  for(let d=0;d<n;d+=3){
   let s=0
   for(const p of probes)s+=dot(p.a,refs[start+((p.t+d)%n)])
   top=Math.max(s/probes.length,top)
  }
 }
 return top
}
// Für eine Aufnahme ohne Kalibrierung genügt die Wortmarke der Premiere
// nicht. Zuerst 4:1-Ausschnitte anhand der mittleren Bildform suchen,
// dann die Schräglage anhand mehrerer unabhängig erkennbarer Posen schätzen.
function locate(rows){
 const refs=load(),images=subset(rows,96).map(r=>r.img),mean=average(images)
 const probes=subset(rows,26).map(r=>r.img)
 const parts=Array.from({length:5},(_,k)=>refs.slice(160*k,160*k+160))
 const models=[refs,refs.slice(0,320),...parts,refs.slice(20,120),refs.slice(180,300)].map(list=>{
  const a=average(list)
  normalize(a)
  return {a,score:-1,field:ALL}
 })
 for(let w=128;w>=48;w-=4){
  const step=Math.max(2,Math.floor(w/24))
  for(let x=0;x<=128-w;x+=step)for(let y=0;y<=32-w/4;y+=Math.max(1,step>>1)){
   const field=[x+(w-1)/2,y+(w/4-1)/2,w,w/4,0,0]
   const {a,contrast}=projection(field)(mean)
   if(contrast<2)continue
   for(const model of models){
    const s=dot(model.a,a)
    if(s>model.score){model.score=s;model.field=field}
   }
  }
 }
 const keys=subset(refs,80)
 function probe(field){
  const sample=projection(field)
  if(span(rows)<8000)return shortProbe(rows,sample,refs)
  const scores=probes.map(img=>{
   const {a,contrast}=sample(img)
   let r=0
   if(contrast>=4)for(const ref of keys)r=Math.max(r,dot(a,ref))
   return r
  })
  // Beim Mischfilm kann die Premiere den Großteil der Aufnahme stellen.
  // Schwache Treffer ignorieren. Eine längere, gut ausgerichtete Folge soll
  // mehr zählen als ein einzelnes, besonders gut passendes Standbild.
  return Math.sqrt(scores.reduce((s,x)=>s+Math.max(0,x-.45)**2,0)/scores.length)
 }
 let field=ALL,best=probe(field)
 for(const {field:f} of models){
  const s=probe(f)
  if(s>best){best=s;field=f}
 }
 if(best<.01)return field
 for(const step of [1,.5,.25])for(let n=0;n<2;n++)for(const p of [0,1,2,3,4,5]){
  const old=field
  for(const d of [-1,1]){
   const f=old.slice()
   f[p]+=step*d*(p===2?2:1)
   const [x,y,w,h,sx,sy]=f
   if(w<44||h<10||w>130||h>33||Math.abs(w/h-4)>.55||Math.abs(sx)>4||Math.abs(sy)>4||
      x-w/2< -1.5||x+w/2>128.5||y-h/2< -1.5||y+h/2>32.5)continue
   const s=probe(f)
   if(s>best+.00005){best=s;field=f}
  }
 }
 return field
}
const mod=(x,n)=>(x%n+n)%n
const delta=(x,n)=>Math.abs(mod(x+n/2,n)-n/2)
const span=rows=>rows.at(-1).t-rows[0].t
// Am LED-Takt festhalten. Ein starres Logo allein soll weder einen laufenden
// Film noch dessen Phase bestätigen. Versatz relativ zum ersten Kamerabild.
function fit(rows,k){
 const first=starts[k],duration=STEP*(starts[k+1]-first),refs=load()
 const frame=(row,offset)=>Math.floor(mod(row.t+offset,duration)/STEP)
 function alignment(offset){
  let s=0
  for(const row of rows)s+=row.scores[first+frame(row,offset)]
  return {offset,s:s/rows.length}
 }
 // 5-ms-Suchraster für unterschiedlich getaktete Kamerabilder. Die räumliche
 // und zeitliche Auflösung der eigentlichen Vorlage bleibt unverändert.
 const candidates=[]
 for(let offset=0;offset<duration;offset+=5)candidates.push(alignment(offset))
 const best=candidates.reduce((a,b)=>a.s>=b.s?a:b)
 const margin=best.s-Math.max(...candidates.filter(c=>delta(c.offset-best.offset,duration)>=300).map(c=>c.s))
 const indices=rows.map(r=>first+frame(r,best.offset))
 const scores=rows.map((r,i)=>r.scores[indices[i]])
 const count=scores.filter((s,i)=>s>=.64&&s>=rows[i].top-.11).length
 // Korrelation der tatsächlichen Bildänderungen nach Abzug der zeitlich
 // konstanten Bildanteile. Jede Einzelvorlage hat bereits Norm eins.
 const ca=average(rows.map(r=>r.a)),cb=average(indices.map(i=>refs[i]))
 const va=1-dot(ca,ca),vb=1-dot(cb,cb)
 const motion=Math.min(va,vb)>.0015?Math.min(1,(best.s-dot(ca,cb))/Math.sqrt(va*vb)):0
 const anchors=rows.filter(r=>delta(r.t+best.offset-(r.index[k]+.5)*STEP,duration)<=125)
 const spatial=median(scores)
 const accepted=spatial>=.70&&count>=.65*rows.length&&motion>=.30
 const timed=accepted&&margin>=.012&&anchors.length>=Math.max(8,.20*rows.length)&&span(anchors)>=600
 // Die Phase gilt am ersten belegten Bild. startMs ist der daraus errechnete
 // Szenenbeginn, ggf. vor der Aufnahme. Er belegt keinen beobachteten Schnitt.
 const atFirst=Math.round(mod(rows[0].t+best.offset,duration))
 // Ein paar Millisekunden Unsicherheit am ersten Bild dürfen keine ganze
 // Szenenlänge als Versatz erzeugen. Innerhalb eines halben Bildes auf den
 // zeitlich nächstliegenden Anfang beziehen.
 const phase=timed?(atFirst>=duration-STEP/2?0:atFirst):null
 return {motiv:motive[k],erkannt:accepted,vonMs:Math.round(rows[0].t),bisMs:Math.round(rows.at(-1).t),
  bilder:rows.length,passend:count,medianR:round(spatial),bewegungsR:round(motion),zeitanker:anchors.length,
  abstand:round(margin),phaseMs:phase,startMs:timed?Math.round(rows[0].t)-phase:null}
}
function segments(rows){
 const out=[]
 for(let k=0;k<motive.length;k++){
  let run=[]
  function close(){
   if(run.length>=10&&span(run)>=750)out.push(fit(run,k))
   run=[]
  }
  for(const r of rows){
   if(r.k!==k||r.top<.67||r.gap<.07)continue
   if(run.length&&r.t-run.at(-1).t>550)close()
   run.push(r)
  }
  close()
 }
 return out.sort((a,b)=>a.vonMs-b.vonMs)
}
function analyse(dir,transform=null){
 const {rows,bilder,dauerMs}=read(dir,transform)
 const abschnitte=rows.length<10||span(rows)<750?[]:
  segments(score(rows,transform?ALL:locate(rows))).filter(a=>a.erkannt)
 const szenen=motive.map(motiv=>({motiv,erkannt:abschnitte.some(a=>a.motiv===motiv)}))
 return {bilder,dauerMs,stichproben:rows.length,erkannt:!!abschnitte.length,szenen,abschnitte}
}
function report(r){
 if(!r.erkannt)return 'Keine Reiseszene mit ausreichender Bewegung sicher erkannt.'
 const lines=['Reise · '+r.szenen.filter(s=>s.erkannt).length+' von 4 Szenen erkannt · Zeiten ab dem ersten Kamerabild.']
 for(const a of r.abschnitte)lines.push(a.motiv+' · '+a.vonMs+'–'+a.bisMs+' ms · '+a.passend+'/'+a.bilder+
  ' passende Stichproben · Median r '+a.medianR.toFixed(2).replace('.',',')+' · '+
  (a.phaseMs===null?'Phase offen':'geschätzte Szenenphase bei erster Zuordnung '+a.phaseMs+' ms'))
 lines.push('Die Zuordnung setzt 50 ms pro Filmbild voraus. Die Umlaufdauer bleibt offen.')
 return lines.join('\n')
}
if(require.main===module){
 const args=process.argv.slice(2),dirs=args.filter(x=>!x.startsWith('-'))
 const help='node reise41.cjs ORDNER [--feld] [--json]\nPrüft 128 × 32 RGB-Bilder mit automatischer Feldsuche. --feld übernimmt stattdessen feld.json.'
 if(args.includes('--help')||args.includes('-h'))console.log(help)
 else try{
  if(dirs.length!==1||args.some(x=>x.startsWith('-')&&!['--feld','--json'].includes(x)))throw Error(help)
  const dir=path.resolve(dirs[0])
  const r=analyse(dir,args.includes('--feld')?require('./zugaben41.cjs').fromField(dir):null)
  console.log(args.includes('--json')?JSON.stringify(r,null,2):report(r))
 }catch(e){console.error('Reiseprüfung abgebrochen. '+e.message);process.exitCode=1}
}
module.exports={analyse,report,motive}
