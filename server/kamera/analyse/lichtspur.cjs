#!/usr/bin/env node
'use strict'
// Complementary measurement for low resolution, correctly aligned phone captures.
// Red preserves the letter shapes; blue minus red separates the reflection from gold.
const fs=require('node:fs'),path=require('node:path')
const {fit}=require('./ausrichten.cjs')
const bytes=128*32*3
const median=a=>{const b=[...a].sort((a,b)=>a-b);return (b[(b.length-1)>>1]+b[b.length>>1])/2}
const rnd=Math.round
const fmt=x=>+x.toFixed(2)
function detect(img,t){
 const similarity=fit(img,[63.5,15.5,128,32,0,0])
 if(similarity<.7)return {t,form:similarity}
 const cols=[]
 let whiteLeft=0,whiteRight=0,whiteMoment=0
 for(let x=0;x<64;x++){
  let s=0
  for(let y=4;y<28;y++)for(let dx=0;dx<2;dx++){
   const k=(x*2+dx+y*128)*3
   s+=img[k+2]-img[k]
   // A correctly white-balanced camera can preserve the original gold.
   // In that case the reflection itself is white, not blue.
   const w=Math.max(0,Math.min(img[k],img[k+1],img[k+2])-137)**2
   if(x<32)whiteLeft+=w
   else whiteRight+=w
   whiteMoment+=x*w
  }
  cols.push(s/48)
 }
 const base=[...cols].sort((a,b)=>a-b)[32]+8
 let mass=0,moment=0,left=0
 for(let x=0;x<64;x++){
  const w=Math.max(0,cols[x]-base)
  if(x<32)left+=w
  moment+=x*w;mass+=w
 }
 const frame=mass>250?{t,x:moment/mass,similarity}:{t}
 const whiteMass=whiteLeft+whiteRight
 frame.form=similarity
 // Never switch channels inside a measured transition. Both summaries are
 // retained in memory until a stable pass has established the colour cast.
 frame.colour=base-8
 frame.blue={l:left,r:mass-left,x:frame.x}
 frame.white={l:whiteLeft,r:whiteRight,x:whiteMass>30000?whiteMoment/whiteMass:undefined}
 return frame
}
function read(dir,transform){
 const times=JSON.parse(fs.readFileSync(path.join(dir,'timestamps.json')))
 const file=path.join(dir,'capture.rgb')
 if(!Array.isArray(times)||times.length<30||times.some((x,i)=>!Number.isFinite(x)||i>0&&x<=times[i-1])||fs.statSync(file).size!==bytes*times.length)
  throw Error('Zeitstempel oder Bilddaten unvollständig.')
 const fd=fs.openSync(file,'r'),img=Buffer.alloc(bytes)
 try{
  return times.map((t,i)=>{
   if(fs.readSync(fd,img,0,bytes,i*bytes)!==bytes)throw Error('Aufnahme unvollständig.')
   return detect(transform?transform(img):img,t-times[0])
  })
 }finally{fs.closeSync(fd)}
}
function pass(rows,direction){
 if(rows.length<10)return null
 const crossings=[],slow=[]
 let gap=0,checked=0
 for(const x of (direction===1?[16,24,32,40]:[40,32,24,16])){
  const j=rows.findIndex((b,i)=>i>0&&direction*(b.x-x)>=0&&direction*(rows[i-1].x-x)<0)
  if(j<1||rows[j].t-rows[j-1].t>90)return null
  const a=rows[j-1],b=rows[j]
  crossings.push(a.t+(b.t-a.t)*(x-a.x)/(b.x-a.x))
 }
 for(let i=1;i<rows.length;i++){
  const r=rows[i]
  gap=Math.max(gap,r.t-rows[i-1].t)
  for(let j=i-1;j>=0;j--){
   const dt=r.t-rows[j].t
   if(dt>150)break
   if(dt<100||i-j<2)continue
   const section=rows.slice(j,i+1)
   if(section.some((a,k)=>k&&a.t-section[k-1].t>75))break
   checked++
   const x=section.map(p=>p.x)
   if(Math.max(...x)-Math.min(...x)<1)
    slow.push({vonMs:rnd(rows[j].t),bisMs:rnd(r.t)})
   break
  }
 }
 return {richtung:direction===1?'rechts':'links',vonMs:rnd(rows[0].t),bisMs:rnd(rows.at(-1).t),
  spalten:direction===1?[16,24,32,40]:[40,32,24,16],durchgangMs:crossings.map(rnd),
  groessterAbstandMs:fmt(gap),fenster:checked,langsam:slow}
}
// Interpolate only inside the observed range. For piecewise linear samples
// max |v(t+100)-v(t)| occurs when either endpoint coincides with a sample.
function strongest100(rows,key,peak){
 const last=rows.at(-1).t
 let best=null,delta=-1
 for(const p of rows)for(const t of [p.t,p.t-100]){
  if(t<rows[0].t||t+100>last)continue
  const i=rows.findLastIndex(a=>a.t<=t),j=rows.findIndex(a=>a.t>=t+100)
  if(j-i<2)continue
  if(key==='x'&&rows.slice(i,j+1).some(z=>!Number.isFinite(z.x)||z.l+z.r<.25*peak))continue
  const at=(a,b,u)=>a[key]+(b[key]-a[key])*(u-a.t)/(b.t-a.t)
  const from=at(rows[i],rows[i+1],t),to=at(rows[j-1],rows[j],t+100)
  if(Math.abs(to-from)>delta){
   delta=Math.abs(to-from)
   best={vonMs:rnd(t),bisMs:rnd(t+100),aenderung:fmt(delta)}
  }
 }
 return best
}
// Anchor on the uninterrupted return across the O, independent of the
// possible jump. Require the earlier letter turn to reject a solo gold loop.
function transitions(data){
 const out=[]
 for(let i=1;i<data.length;i++){
  const a=data[i-1],b=data[i]
  const channel=b.colour< -20?'white':'blue'
  const x=a[channel]?.x,y=b[channel]?.x
  if(!(x>=32&&y<32&&x-y<=6&&b.t-a.t<=75))continue
  const mid=a.t+(b.t-a.t)*(x-32)/(x-y)
  if(out.length&&mid-out.at(-1).mitteMs<2000)continue
  let lo=i-1,hi=i
  while(lo>0&&data[lo-1].t>=mid-2500)lo--
  while(hi+1<data.length&&data[hi+1].t<=mid+570)hi++
  const local=data.slice(lo,hi+1)
  const lead=local.filter(p=>p.t<=mid-2050)
  const rows=local.filter(p=>p.t>=mid-1600)
  if(lead.length<5||lead.at(-1).t-lead[0].t<200||rows.length<30||
     rows[0].t>mid-1525||rows.at(-1).t<mid+490)continue
  const gap=Math.max(...rows.slice(1).map((p,j)=>p.t-rows[j].t))
  if(gap>75||rows.some(p=>!p[channel]))continue
  const shape=median(lead.map(p=>p.form)),face=median(rows.filter(p=>Math.abs(p.t-mid)<=240).map(p=>p.form))
  if(!(shape>.42&&face-shape>.075))continue
  const segment=(low,high)=>rows.filter(p=>p.t-mid>=low&&p.t-mid<=high)
  const sweep=segment(-760,550)
  if((median(sweep.map(p=>p.colour))< -20)!==(channel==='white'))continue
  const position=(low,high)=>{
   const xs=segment(low,high).map(p=>p[channel].x).filter(Number.isFinite)
   return xs.length>=3?median(xs):NaN
  }
  if(!(position(-670,-420)>42&&position(-350,-140)>36&&
       position(130,350)<27&&position(350,550)<21))continue
  const peak=Math.max(...segment(-760,-300).map(p=>p[channel].r))
  if(!(peak>0))continue
  const window=segment(-1600,-500).map(p=>{
   const {l,r,x}=p[channel]
   return {t:p.t,l,r,x,balance:(r-l)/peak}
  })
  const change=strongest100(window,'balance',peak)
  if(!change)continue
  const overlap=Math.max(...window.map(p=>Math.min(p.l,p.r)))/peak
  const left=Math.max(...segment(-1300,-920).map(p=>p[channel].l))/peak
  // Keep the uncertain zone between the two signatures unclassified.
  const kind=change.aenderung>.5&&overlap>.19&&left>.33?'Doppelglanz':
   change.aenderung<.42&&overlap<.18&&left<.25?'Ruhiger Glanz':'nicht eindeutig'
  out.push({art:kind,mitteMs:rnd(mid),vonMs:rnd(window[0].t),bisMs:rnd(window.at(-1).t),
   methode:channel==='white'?'Weißlicht':'Blau minus Rot',groessterAbstandMs:fmt(gap),
   ueberlappung:fmt(overlap),lichtwechsel100Ms:change,spalten100Ms:strongest100(window,'x',peak)})
 }
 return out
}
function analyse(data){
 const events=[]
 for(let i=1;i<data.length;i++){
  const a=data[i-1],b=data[i]
  if(!(a.x>22&&a.x<40&&b.x>42&&b.x-a.x>8&&b.t-a.t<=75))continue
  const mid=(a.t+b.t)/2
  const nearby=(lo,hi)=>data.filter(p=>p.t-mid>=lo&&p.t-mid<=hi&&Number.isFinite(p.x))
  const center=(x,y)=>median(nearby(x,y).map(p=>p.x))
  if(!(center(-350,-150)<18&&center(60,200)>45&&center(1350,1650)<16))continue
  const left=pass(nearby(300,1550),-1)
  if(!left)continue
  const right=pass(nearby(4070,5330),1)
  events.push({vonMs:rnd(a.t),bisMs:rnd(b.t),vonSpalte:fmt(a.x),bisSpalte:fmt(b.x),
   korrelation:fmt(Math.min(a.similarity,b.similarity)),passagen:[left,right].filter(Boolean)})
 }
 const periods=[]
 for(let i=1;i<events.length;i++){
  const prev=events[i-1],cur=events[i],delta=[]
  for(let k=0;k<Math.min(cur.passagen.length,prev.passagen.length);k++)
   cur.passagen[k].durchgangMs.forEach((v,j)=>delta.push(v-prev.passagen[k].durchgangMs[j]))
  periods.push({medianMs:rnd(median(delta)),minMs:Math.min(...delta),maxMs:Math.max(...delta),anzahl:delta.length})
 }
 return {blenden:events,abstaende:periods,uebergaenge:transitions(data)}
}
function report(x){
 const s=t=>(t/1000).toFixed(3).replace('.',',')+' s',d=v=>String(v).replace('.',',')
 const method=x.uebergaenge?.some(u=>u.methode==='Weißlicht')?
  'Bei goldener Schrift zeigen die hellsten weißen Punkte die Lage des Reflexes. Bei Blaustich wird die Differenz zwischen Blau und Rot verwendet.':
  'Der Farbunterschied zwischen Blau und Rot zeigt den Schwerpunkt des Reflexes über den Buchstaben.'
 const lines=['# MALODIC · Lichtspur','',
  method+' Die Messung setzt ein ausgerichtetes Bild und erkennbaren Farbkontrast voraus. Alle Zeiten gelten ab Aufnahmebeginn. Die Spalten beginnen bei null.','']
 if(x.uebergaenge?.length){
  for(const u of x.uebergaenge){
   const v=u.lichtwechsel100Ms
   lines.push('- '+u.art+' · Mittendurchgang bei '+s(u.mitteMs)+' · stärkster Lichtwechsel in 100 ms von '+s(v.vonMs)+' bis '+s(v.bisMs)+' mit '+d(v.aenderung)+'.'+
    (u.spalten100Ms?' Bei gut sichtbarem Reflex bewegte sich der Schwerpunkt in 100 ms um bis zu '+d(u.spalten100Ms.aenderung)+' Spalten.':''))
  }
  lines.push('','Der Lichtwechsel misst die Änderung der Differenz zwischen rechter und linker Hälfte, bezogen auf den stärksten Reflex rechts. Zwischen Kamerabildern wird linear geschätzt. Die Zuordnung setzt die Buchstabendrehung vor dem Mittendurchgang voraus.','')
 }else if(!x.blenden.length)lines.push('Keine Blende mit anschließendem erkennbaren Schimmerdurchgang gefunden. Die Aufnahme erlaubt hier keine Aussage.')
 for(const e of x.blenden){
  lines.push('- '+s(e.vonMs)+' bis '+s(e.bisMs)+' · Der Schwerpunkt wechselt von Spalte '+d(e.vonSpalte)+' auf '+d(e.bisSpalte)+'.')
  for(const p of e.passagen){
   lines.push('  - '+s(p.vonMs)+' bis '+s(p.bisMs)+' · nach '+p.richtung+' · maximal '+d(p.groessterAbstandMs)+' ms zwischen nutzbaren Bildern · '+p.langsam.length+' von '+p.fenster+' Zeitfenstern mit weniger als einer Spalte Bewegung.')
   for(const v of p.langsam.slice(0,4))lines.push('    - '+s(v.vonMs)+' bis '+s(v.bisMs)+' · langsame Stelle prüfen')
  }
 }
 for(const v of x.abstaende)lines.push('','Bei '+v.anzahl+' vergleichbaren Spaltendurchgängen beträgt der zeitliche Abstand im Median '+s(v.medianMs)+' ('+s(v.minMs)+' bis '+s(v.maxMs)+').')
 lines.push('','Ein rascher Wechsel des Schwerpunkts passt zur Überlagerung zweier Reflexe am Ende der Premiere. Er beweist keinen Bildverlust. Die Folgeprüfung untersucht überlappende Fenster von 100 bis 150 ms mit mindestens drei Bildern und maximal 75 ms Bildabstand. Kürzere Unregelmäßigkeiten, Kameraglättung und Helligkeitsschwankungen lassen sich damit nicht zuverlässig trennen. Einzelne LED-Bilder und Funkpakete werden nicht gemessen.')
 return lines.join('\n')+'\n'
}
module.exports={analyse,detect,read,pass,report}
if(require.main===module){
 if(!process.argv[2])console.log('node lichtspur.cjs <Aufnahmeordner>/feld')
 for(const dir of process.argv.slice(2)){
  const result=analyse(read(dir))
  fs.writeFileSync(path.join(dir,'lichtspur.json'),JSON.stringify(result,null,2)+'\n',{mode:0o600})
  fs.writeFileSync(path.join(dir,'lichtspur.md'),report(result),{mode:0o600})
  process.stdout.write(report(result))
 }
}
