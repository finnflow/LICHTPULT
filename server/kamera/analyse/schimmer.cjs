#!/usr/bin/env node
'use strict'
// Target the moving white band in the GOLD wordmark of Premiere, rather than total image motion.
const fs=require('node:fs'),path=require('node:path')
const ref=require('./analyse.cjs').original()
const n=ref.length,bytes=128*32*3
const round=Math.round,rv=x=>+x.toFixed(2),sec=x=>(x/1000).toFixed(3).replace('.',',')+' s'
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]
function reference(){
 const band=[]
 for(let i=-7;i<111;i++){
  const frame=ref[(n+i)%n]
  let w=0,u=0
  for(let y=2;y<14;y++)for(let x=0;x<64;x++){
   const j=3*(y*64+x),a=Math.max(0,Math.min(frame[j],frame[j+1],frame[j+2])-137)**2
   w+=a;u+=a*(x+.43*(y-7.5))
  }
  band.push({filmMs:(i+n)%n*50,schwerpunkt:rv(u/w),lichtachse:rv(31.5+41*Math.sin(2*Math.PI*(i/160+.5)-.46))})
 }
 let vmax=0
 for(let i=1;i<=160;i++){
  const axis=k=>31.5+41*Math.sin(2*Math.PI*(k/160+.5)-.46)
  vmax=Math.max(vmax,Math.abs(axis(i)-axis(i-1)))
 }
 const at=t=>band.find(x=>x.filmMs===t).schwerpunkt
 return {bilder:n,sollMs:50,gleicheNachbarn:ref.filter((a,i)=>a.equals(ref[(i+1)%n])).length,
  maximaleSchrittweite:rv(vmax),blende:[71650,71700,71750].map(at),naht:[71950,0,50].map(at),
  mitte:[4100,4150,4200].map(at),achseMitte:[4100,4150,4200].map(t=>band.find(x=>x.filmMs===t).lichtachse)}
}
function norm(z){
 let avg=0,mag=0
 for(let k=0;k<z.length;k++)avg+=z[k]
 avg/=z.length
 for(let k=0;k<z.length;k++){z[k]-=avg;mag+=z[k]**2}
 mag=Math.sqrt(mag)
 if(mag>0)for(let k=0;k<z.length;k++)z[k]/=mag
 return z
}
function dot(a,b){
 let sum=0
 for(let k=0;k<a.length;k++)sum+=a[k]*b[k]
 return sum
}
// The letter geometry is fixed. Estimate the crop from red, the moving glint from blue.
const template=norm(Float32Array.from({length:1024},(_,k)=>ref[40][3*k]))
const support=Array.from({length:1024},(_,i)=>i).filter(k=>ref.slice(0,114).every(f=>f[3*k]>180))
const phases=[]
for(let i=-5;i<=115;i++){
 if(i>32&&i<70)continue // Reflection off the left edge, therefore no reliable timing observable.
 const f=ref[(i+n)%n]
 phases.push({i,z:norm(Float32Array.from(support,k=>f[3*k+2]))})
}
const slow=Array.from({length:31},(_,k)=>({i:1193+k,z:norm(Float32Array.from(support,p=>ref[1193+k][3*p+2]))}))
function average(img,k,c,dx,dy){
 const x=Math.min(126,Math.max(0,(k%64)*2+dx)),y=Math.min(30,Math.max(0,2*(k>>6)+dy))
 const j=3*(x+128*y)+c
 return (img[j]+img[j+3]+img[j+384]+img[j+387])*.25
}
function locate(img){
 let best=0,bx,by
 const z=new Float32Array(1024)
 for(const x of [0,-1,1,-2,2])for(const y of [0,-1,1,-2,2]){
  for(let k=0;k<1024;k++)z[k]=average(img,k,0,x,y)
  const score=dot(norm(z),template)
  if(score>best){best=score;bx=x;by=y}
  if(score>.979)return [x,y]
 }
 if(best>.77)return [bx,by]
}
function match(img){
 const shift=locate(img)
 if(!shift)return
 const blue=new Float32Array(support.length)
 for(let k=0;k<support.length;k++)blue[k]=average(img,support[k],2,...shift)
 norm(blue)
 let best=-1,phase
 for(const {i,z} of phases){
  const r=dot(blue,z)
  if(r>best){best=r;phase=i}
 }
 if(best>.76){
  let slowScore=-1,slowPhase
  for(const {i,z} of slow){
   const r=dot(blue,z)
   if(r>slowScore){slowScore=r;slowPhase=i}
  }
  return {phase,best,slowScore,slowPhase}
 }
}
function read(dir,transform){
 const times=JSON.parse(fs.readFileSync(path.join(dir,'timestamps.json'),'utf8'))
 if(!Array.isArray(times)||times.length<10||times.length>60000||
 times.some((t,k)=>!Number.isFinite(t)||Math.abs(t)>1e14||(k&&t<=times[k-1])))
  throw Error('10 bis 60.000 streng steigende Zeitstempel in Millisekunden erforderlich.')
 const file=path.join(dir,'capture.rgb')
 if(fs.statSync(file).size!==times.length*bytes)throw Error('Aufnahme und Zeitstempel passen nicht zusammen.')
 const fd=fs.openSync(file,'r'),frames=[]
 let img=Buffer.alloc(bytes),prev=Buffer.alloc(bytes)
 try{
  for(const stamp of times){
   let off=0
   while(off<bytes){
    const len=fs.readSync(fd,img,off,bytes-off)
    if(len<=0)throw Error('Aufnahme unvollständig.')
    off+=len
   }
   if(transform)img=transform(img)
   frames.push({t:stamp-times[0],...match(img),copy:frames.length>0&&prev.equals(img)})
   const tmp=prev;prev=img;img=tmp
  }
 }finally{fs.closeSync(fd)}
 return frames
}
function assess(f){
 const dt=median(f.slice(1).map((v,i)=>v.t-f[i].t))
 const events=[],runs=[],gaps=[]
 const gap=Math.max(26,dt*1.72)
 let start=0
 for(let i=1;i<=f.length;i++){
  if(i<f.length&&f[i].t-f[i-1].t<gap&&f[i-1].phase!==undefined&&f[i].phase!==undefined&&
     Math.abs(f[i].phase-f[i-1].phase)<=7)continue
  if(i<f.length&&f[i].t-f[i-1].t>=gap&&(f[i].phase!==undefined||f[i-1].phase!==undefined))
   gaps.push({vonMs:round(f[i-1].t),bisMs:round(f[i].t)})
  let rows=f.slice(start,i)
  start=i
  if(rows.length>=10&&rows[0].phase!==undefined){
   // Platin repeats the wordmark at 2/3 speed around 60 s. Resolve the whole pass together.
   const pref=rows.filter(v=>v.slowScore>v.best).length/rows.length
   if(pref>.7)rows=rows.map(v=>({...v,phase:v.slowPhase}))
   else if(pref>.45)continue
   const edge=p=>[-5,32,70,115,1193,1223].includes(p)
   let left=0,right=rows.length
   while(left<right&&edge(rows[left].phase))left++
   while(right>left&&edge(rows[right-1].phase))right--
   rows=rows.slice(left,right)
   if(rows.length<10)continue
   const progression=rows.at(-1).phase-rows[0].phase
   let ordered=0
   for(let j=1;j<rows.length;j++)if(rows[j].phase>=rows[j-1].phase)ordered++
   if(progression>=6&&ordered>=.85*(rows.length-1))runs.push(rows)
  }
 }
 const times=[]
 for(const rows of runs){
  const groups=[]
  for(const row of rows){
   const g=groups.at(-1)
   if(g?.phase===row.phase){g.end=row.t;g.count++;g.copies+=row.copy?1:0}
   else groups.push({phase:row.phase,t:row.t,end:row.t,copies:0,count:1})
  }
  for(let j=1;j<groups.length-1;j++){
   const a=groups[j-1],g=groups[j],b=groups[j+1]
   if(g.phase<=a.phase||g.phase>=b.phase)continue
   const begin=(g.t+a.end)*.5,end=(g.end+b.t)*.5
   const dwell=end-begin
   times.push(dwell)
   const obj={beiMs:round(g.t),filmMs:(g.phase+n)%n*50}
   if(dwell>=Math.max(86,dt*2.7)&&g.count>=3){
    events.push({...obj,art:g.copies>=2?'Bildkopien':'längerer Lichtschritt',dauerMs:round(dwell),bilder:g.count})
   }
   if(b.phase-g.phase>=3&&g.copies<2&&b.t-g.end<gap&&groups[j+2]?.phase>b.phase){
    events.push({...obj,art:'möglicher Sprung',schritte:b.phase-g.phase})
   }
  }
 }
 return {kameraFps:rv(1000/dt),bildabstandMs:rv(dt),messbareSchritte:times.length,
  mittlererSchrittMs:times.length?rv(times.reduce((a,b)=>a+b,0)/times.length):null,
  passagen:runs.map(r=>({vonMs:round(r[0].t),bisMs:round(r.at(-1).t),filmStartMs:(r[0].phase+n)%n*50,filmEndeMs:(r.at(-1).phase+n)%n*50})),
  luecken:gaps,ereignisse:events}
}
function report(x){
 const r=x.original,c=x.aufnahme
 const list=a=>a.map(v=>String(v).replace('.',',')).join(' → ')
 const lines=['# MALODIC · Weißer Schimmer','',
  'Die Premiere hat '+r.bilder+' Bilder mit je 50 ms Sollzeit. '+(r.gleicheNachbarn===0?'Alle benachbarten Bilder unterscheiden sich, auch an der Schleifengrenze.':'Es gibt '+r.gleicheNachbarn+' gleiche Nachbarbilder.')+' Der Reflex ist mit maximal '+String(r.maximaleSchrittweite).replace('.',',')+' LED-Spalten je Bildschritt angelegt.',
  '','Der gewichtete Schwerpunkt heller Pixel wechselt in der Blende bei 71,65 bis 71,75 s über die Spalten '+list(r.blende)+'. Zwei Reflexe überlagern sich. An der eigentlichen Schleifengrenze bei 71,95 bis 0,05 s ergibt sich '+list(r.naht)+'. Die Spalten sind ab null gezählt und um die Neigung des Reflexes korrigiert.',
  '','Bei 60 s im Teil Platin bewegt sich der goldene Reflex langsamer. Ein Zyklus ist dort auf zwölf Sekunden angelegt, am Anfang auf acht Sekunden.',
  '','Auch innerhalb des Namens wandert die sichtbare Helligkeit über einzelne Buchstaben und Lücken. Zwischen 4,10 und 4,20 s wandert die berechnete Lichtachse über die Spalten '+list(r.achseMitte)+'. Für die hellen Pixel auf den Buchstaben ergibt sich '+list(r.mitte)+'. Ein wechselnder Schwerpunkt beweist keine ausgelassenen Bilder.']
 if(c){
  lines.push('','## Kamera','',
   'Ca. '+String(c.kameraFps).replace('.',',')+' Kamerabilder/s. Die Prüfung umfasst '+c.messbareSchritte+' auswertbare Lichtschritte im Goldlogo. '+(c.mittlererSchrittMs?'Ihre mittlere Dauer beträgt '+String(c.mittlererSchrittMs).replace('.',',')+' ms. ':'')+(c.luecken.length?'Zeitlücken sind unten aufgeführt.':'Es gab keine größeren Zeitlücken im Umfeld des Logos.'),
   '',!c.messbareSchritte?'Der Schimmer ließ sich nicht verlässlich verfolgen.':c.ereignisse.length?'Diese Stellen lohnen einen Vergleich mit der Aufnahme.':'Im auswertbaren Abschnitt fiel kein längerer Lichtschritt oder deutlicher Sprung auf.')
  for(const e of c.ereignisse.slice(0,20))lines.push('- '+sec(e.beiMs)+' · '+e.art+' · '+(e.dauerMs?e.dauerMs+' ms':e.schritte+' Bildschritte')+' · im Film ca. '+sec(e.filmMs))
  for(const g of c.luecken.slice(0,10))lines.push('- Kameralücke von '+sec(g.vonMs)+' bis '+sec(g.bisMs))
  lines.push('','Die Zeiten beginnen mit dem ersten Kamerabild. Die Prüfung umfasst den hellen Reflex um 71,75 bis 1,60 s, 3,50 bis 5,75 s und 59,65 bis 61,15 s der Premiere. Sie braucht erkennbaren Vorlauf und Nachlauf. Außerhalb der Schrift und in der Platinblende ist die Zeitzuordnung unsicher.',
   '','Die Dauer wird aus den Nachbaraufnahmen geschätzt. Unsicherheit mindestens etwa ein Kamerabild. Gemeldet werden Schritte ab '+Math.ceil(Math.max(86,2.7*c.bildabstandMs))+' ms mit mindestens drei Kamerabildern und deutliche Positionssprünge. Kopien, Spiegelungen, Flimmern und Überbelichtung erschweren die Zuordnung. Dies ist keine Messung der Funkverbindung.')
 }
 return lines.join('\n')+'\n'
}
function main(){
 const arg=process.argv[2]
 if(arg==='--help'||!arg){console.log('node schimmer.cjs --original | --test | Aufnahmeordner');return}
 if(arg==='--test')return tests()
 const x={original:reference()}
 if(arg!=='--original'){
  const dir=path.resolve(arg)
  x.aufnahme=assess(read(dir))
  fs.writeFileSync(path.join(dir,'schimmer.json'),JSON.stringify(x,null,2)+'\n')
  fs.writeFileSync(path.join(dir,'schimmer.md'),report(x))
 }
 process.stdout.write(report(x))
}
if(require.main===module)try{main()}catch(e){console.error(e.message);process.exitCode=1}
module.exports={read,assess,match,reference,report}
function tests(){
 const assert=require('node:assert/strict')
 const {create}=require('./test.cjs')
 const tmp=fs.mkdtempSync(path.join(__dirname,'glanz-'))
 try{
  const v=reference()
  assert.equal(v.bilder,1440)
  assert.equal(v.gleicheNachbarn,0)
  assert.deepEqual(v.naht,[50.58,49.05,47.78])
  for(const rate of [30,60]){
   create(tmp,{duration:76000,rate,shift:1,noise:10,gamma:.68,jitter:2})
   const rr=assess(read(tmp))
   assert.equal(rr.ereignisse.length,0,JSON.stringify(rr.ereignisse))
   assert.equal(rr.luecken.length,0)
   assert.ok(rr.passagen.some(r=>r.filmStartMs>59000&&r.filmStartMs<61000))
   console.log('OK',rate,'fps, reguläre Premiere,',rr.messbareSchritte,'auswertbare Schritte, keine Falschmeldung')
   for(const [name,extra] of [['pause',100],['kurz',50],['kopie',100],['luecke',100],['sprung',150]]){
    const src=Buffer.alloc(bytes)
    const fd=fs.openSync(path.join(tmp,'capture.rgb'),'w')
    const stamps=[]
    let seed=120
    try{
     for(let i=0;i<rate*6;i++){
      const t=i*1000/rate
      if(name==='luecke'&&t>=750&&t<750+extra)continue
      const play=t-(['pause','kurz'].includes(name)?Math.min(extra,Math.max(0,t-750)):0)+(name==='sprung'&&t>=750?extra:0)
      const frame=ref[Math.floor(play/50)]
      if(!(name==='kopie'&&t>=750&&t<750+extra)){
       for(let y=0,k=0;y<32;y++)for(let x=0;x<128;x++)for(let c=0;c<3;c++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        src[k++]=frame[((y>>1)*64+(x>>1))*3+c]+(seed>>>29)
       }
      }
      fs.writeSync(fd,src);stamps.push(t)
     }
    }finally{fs.closeSync(fd)}
    fs.writeFileSync(path.join(tmp,'timestamps.json'),JSON.stringify(stamps))
    const result=assess(read(tmp))
    if(name==='kurz'){
     const cli=require('node:child_process').execFileSync(process.execPath,[__filename,tmp],{encoding:'utf8'})
     assert.equal(fs.readFileSync(path.join(tmp,'schimmer.md'),'utf8'),cli)
     const data=JSON.parse(fs.readFileSync(path.join(tmp,'schimmer.json'),'utf8'))
     assert.deepEqual(data.aufnahme,result)
     assert.deepEqual(data.original,v)
    }
    console.log(rate,name,result.ereignisse,result.luecken)
    if(name==='luecke'){
     assert.equal(result.ereignisse.length,0)
     assert.equal(result.luecken.length,1)
    }else{
     assert.equal(result.ereignisse.length,1)
     const e=result.ereignisse[0]
     assert.equal(e.art,name==='kopie'?'Bildkopien':name==='sprung'?'möglicher Sprung':'längerer Lichtschritt')
     if(name==='pause'||name==='kurz'){
      assert.ok(Math.abs(e.dauerMs-extra-50)<1000/rate+1)
      assert.equal(e.filmMs,750)
     }
    }
   }
  }
 }finally{
  for(const file of ['capture.rgb','timestamps.json','schimmer.json','schimmer.md']){
   const p=path.join(tmp,file)
   if(fs.existsSync(p))fs.unlinkSync(p)
  }
  fs.rmdirSync(tmp)
 }
}
