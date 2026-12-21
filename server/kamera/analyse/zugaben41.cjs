#!/usr/bin/env node
'use strict'
// Unabhängige Stichprobe. Kein unterstellter Umlauf, keine Änderung der Standardberichte.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const motive=['Warp','Spiegelkugel','Panther','Groove Crew','Doppelvinyl','Subwoofer']
const RGB=128*32*3,STEP=50,round=Math.round
const median=xs=>xs.length?xs.slice().sort((a,b)=>a-b)[xs.length>>1]:null
function norm(l){
 let mean=0,mag=0
 for(const x of l)mean+=x/256
 for(let i=0;i<256;i++){l[i]-=mean;mag+=l[i]*l[i]}
 mag=Math.sqrt(mag)
 if(mag)for(let i=0;i<256;i++)l[i]/=mag
 return mag/16
}
function dot(a,b){
 let x=0
 for(let i=0;i<256;i++)x+=a[i]*b[i]
 return x
}
let refs
function load(){
 if(refs)return refs
 const buf=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'zugaben41.bin.gz')),{maxOutputLength:496*128})
 if(buf.length!==496*128)throw Error('Referenz für die Zugaben unvollständig.')
 return refs=Array.from({length:496},(_,i)=>{
  const l=new Float32Array(256)
  for(let k=0;k<256;k++)l[k]=(buf[i*128+(k>>1)]>>(k%2*4))&15
  norm(l)
  return l
 })
}
// Erst global das ähnlichste Bild suchen. Die Sollzeit ist hier unbekannt.
function sample(rgb,t){
 const l=new Float32Array(256)
 let red=0,blue=0
 for(let n=0;n<4096;n++){
  const r=rgb[n*3],b=rgb[n*3+2]
  red+=r;blue+=b
  l[(n>>9)*32+((n%128)>>2)]+=(r+rgb[n*3+1]+b)/48
 }
 const contrast=norm(l),ref=load()
 let best=0,index=-1
 if(contrast>=5)for(let k=0;k<ref.length;k++){
  const q=dot(l,ref[k])
  if(q>best){best=q;index=k}
 }
 return {t,l,best,index,contrast,gold:red>blue*1.12}
}
function read(dir,transform){
 const times=JSON.parse(fs.readFileSync(path.join(dir,'timestamps.json'),'utf8'))
 const file=path.join(dir,'capture.rgb')
 if(!Array.isArray(times)||times.length<5||times.some((x,i)=>!Number.isFinite(x)||i>0&&x<=times[i-1])||
    !Number.isFinite(times.at(-1)-times[0])||fs.statSync(file).size!==times.length*RGB)
  throw Error('Zeitstempel oder Bilddaten ungültig.')
 const buf=Buffer.alloc(RGB),fd=fs.openSync(file,'r')
 try{
  return times.map(t=>{
   if(fs.readSync(fd,buf,0,RGB,null)!==RGB)throw Error('Bild unvollständig.')
   return sample(transform?transform(buf):buf,t-times[0])
  })
 }finally{fs.closeSync(fd)}
}
const offset=f=>f.t-(f.index+.5)*STEP
const group=f=>Math.floor(f.index/80)
const span=a=>a.length?a.at(-1).t-a[0].t:0
// Warp und Doppelvinyl kommen in ähnlicher Form auch im Hauptfilm vor.
// Erst zwei unterschiedliche, zeitlich passende weitere Motive verankern die Reihe.
function starts(rows){
 const bins=new Map(),anchors=rows.filter(f=>f.best>=.73&&[1,2,3,5].includes(group(f)))
 for(const f of anchors){
  const b=round(offset(f)/STEP)*STEP
  for(const x of [b-STEP,b,b+STEP])bins.set(x,(bins.get(x)||0)+1)
 }
 const out=[]
 for(const [bin,count] of [...bins].sort((a,b)=>b[1]-a[1])){
  if(count<20)break
  if(out.some(p=>Math.abs(p.t-bin)<24000))continue
  const votes=anchors.filter(f=>Math.abs(offset(f)-bin)<=100)
  const t=median(votes.map(offset))
  const valid=votes.filter(f=>Math.abs(offset(f)-t)<=100)
  const parts=motive.filter((name,j)=>{
   const a=valid.filter(f=>group(f)===j)
   return a.length>=8&&span(a)>=500
  })
  if(parts.length>=2&&valid.length>=20)out.push({t,parts,valid})
 }
 return out.sort((a,b)=>a.t-b.t)
}
// Zeitlich eingeschränkter Vergleich jeweils innerhalb genau eines Motivs.
function match(f,dt,j){
 if(f.contrast<5)return 0
 const k=Math.floor(dt/STEP)
 let score=0
 for(let i=Math.max(80*j,k-2);i<Math.min(80*j+80,k+3,496);i++){
  if(Math.abs((i+.5)*STEP-dt)<=100)score=Math.max(score,dot(f.l,refs[i]))
 }
 return score
}
function check(rows,start,j){
 const a=rows.filter(f=>f.t>=start+j*4000&&f.t<start+j*4000+4000)
 const scores=a.map(f=>match(f,f.t-start,j))
 const good=a.filter((f,i)=>scores[i]>=.68&&scores[i]>=f.best-.10)
 // Ein hohes r allein genügt bei fast statischen Körpern und wiederholten Posen nicht.
 const moving=good.filter(f=>group(f)===j&&f.best>=.73&&Math.abs(offset(f)-start)<=100)
 const bins=new Set(moving.map(f=>Math.floor((f.t-start)/500)))
 const ok=good.length>=a.length*.65&&moving.length>=8&&span(moving)>=1000&&bins.size>=3
 return {motiv:motive[j],erkannt:ok,bilder:a.length,passend:good.length,
  zeitanker:moving.length,medianR:a.length?Number(median(scores).toFixed(3)):null}
}
function transition(rows,cross){
 const edge=rows.filter(f=>Math.abs(f.t-cross)<=500)
 if(edge.some((f,i)=>i>0&&f.t-edge[i-1].t>=100))return null
 const tail=edge.filter(f=>group(f)===5&&match(f,24000+f.t-cross,5)>=.68)
 const intro=edge.filter(f=>group(f)===6&&f.gold&&match(f,24000+f.t-cross,6)>=.72)
 if(tail.length<5||intro.length<5||span(tail)<250||span(intro)<250)return null
 const a=tail.at(-1).t,b=intro[0].t
 if(a>=b||b-a>100)return null
 return {letzterSubwooferMs:round(a),erstesGoldlogoMs:round(b)}
}
function measure(rows){
 const reihen=starts(rows).map(({t,valid,parts})=>{
  const m=motive.map((name,j)=>check(rows,t,j))
  const residual=valid.map(f=>Math.abs(offset(f)-t)).sort((a,b)=>a-b)
  return {warpStartSollMs:round(t),ankermotive:parts,zeitanker:valid.length,
   ankerP95Ms:round(residual[Math.ceil(.95*residual.length)-1]),motive:m,
   rueckkehr:m[5].erkannt?transition(rows,t+24000):null}
 }).filter(r=>r.motive.filter(m=>m.erkannt&&r.ankermotive.includes(m.motiv)).length>=2)
 return {bilder:rows.length,dauerMs:round(span(rows)),sollumlaufMs:96000,reihen}
}
function analyse(dir,transform){return measure(read(dir,transform))}
function report(result){
 const a=['Clubsuite · 96 s Sollzeit. Alle Zeiten ab dem ersten Kamerabild.']
 if(!result.reihen.length)a.push('Keine belastbare zeitliche Zuordnung der Zugaben.')
 for(const r of result.reihen){
  a.push('Warp-Sollstart '+r.warpStartSollMs+' ms · '+r.zeitanker+' Zeitanker · P95 der Abweichung '+r.ankerP95Ms+' ms.')
  for(const m of r.motive)a.push(m.motiv+' · '+(m.erkannt?'erkannt':m.bilder?'offen':'keine Bilder')+
   (m.bilder?' · Median r '+m.medianR.toFixed(3).replace('.',',')+' · '+m.passend+'/'+m.bilder+' passende Bilder':''))
  const v=r.rueckkehr
  a.push(v?'Subwoofer → Goldlogo zwischen '+v.letzterSubwooferMs+' und '+v.erstesGoldlogoMs+' ms.':'Übergang zum Goldlogo offen.')
 }
 a.push('Optische Stichprobe. Umlaufdauer und Funktempo bleiben ungemessen.')
 return a.join('\n')
}
function fromField(dir){
 const v=JSON.parse(fs.readFileSync(path.join(dir,'feld.json'),'utf8')).feld
 if(!Array.isArray(v)||v.length!==6||!v.every(Number.isFinite)||v[2]<=0||v[3]<=0)
  throw Error('Ungültige Ausrichtung in feld.json.')
 const {draw}=require('./ausrichten.cjs')
 return buf=>draw(buf,v)
}
if(require.main===module){
 const args=process.argv.slice(2),dirs=args.filter(x=>!x.startsWith('-'))
 const help='node zugaben41.cjs ORDNER [--feld] [--json]\nLiest ausgerichtete 128 × 32 RGB-Bilder und Zeitstempel. --feld nur für Rohaufnahmen mit feld.json.'
 if(args.includes('--help')||args.includes('-h'))console.log(help)
 else try{
  if(dirs.length!==1||args.some(x=>x.startsWith('-')&&!['--feld','--json'].includes(x)))throw Error(help)
  const dir=path.resolve(dirs[0]),r=analyse(dir,args.includes('--feld')?fromField(dir):undefined)
  console.log(args.includes('--json')?JSON.stringify(r,null,2):report(r))
 }catch(e){console.error('Zugabenprüfung abgebrochen. '+e.message);process.exitCode=1}
}
module.exports={analyse,report,motive,sample,measure,fromField}
