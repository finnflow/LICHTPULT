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
 if(similarity<.7)return {t}
 const cols=[]
 for(let x=0;x<64;x++){
  let s=0
  for(let y=4;y<28;y++)for(let dx=0;dx<2;dx++){
   const k=(x*2+dx+y*128)*3
   s+=img[k+2]-img[k]
  }
  cols.push(s/48)
 }
 const base=[...cols].sort((a,b)=>a-b)[32]+8
 let mass=0,moment=0
 for(let x=0;x<64;x++){
  const w=Math.max(0,cols[x]-base)
  moment+=x*w;mass+=w
 }
 return mass>250?{t,x:moment/mass,similarity}:{t}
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
 return {blenden:events,abstaende:periods}
}
function report(x){
 const s=t=>(t/1000).toFixed(3).replace('.',',')+' s',d=v=>String(v).replace('.',',')
 const lines=['# MALODIC · Lichtspur','',
  'Der Farbunterschied zwischen Blau und Rot zeigt den Schwerpunkt des Reflexes über den Buchstaben. Die Messung setzt ein ausgerichtetes Bild und erkennbaren Farbkontrast voraus. Alle Zeiten gelten ab Aufnahmebeginn. Die Spalten beginnen bei null.','']
 if(!x.blenden.length)lines.push('Keine Blende mit anschließendem erkennbaren Schimmerdurchgang gefunden. Die Aufnahme erlaubt hier keine Aussage.')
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
