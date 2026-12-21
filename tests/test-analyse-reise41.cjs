'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib')
const {execFileSync}=require('node:child_process')
const {app,vorlagen,pack}=require('../server/kamera/analyse/referenz-reise41.cjs')
const {analyse,report}=require('../server/kamera/analyse/reise41.cjs')
const {original}=require('../server/kamera/analyse/analyse.cjs')
const {vorlagen:zugaben}=require('../server/kamera/analyse/referenz-zugaben41.cjs')
const api=app(),reise=vorlagen(api),names=['Kilimandscharo','Nachtfahrt','Tiefblau','Side A']

// Nur synthetische Kamerabilder. 10 Hz, schwankende Belichtung und optional
// ein seitlich versetztes, kleineres Bildfeld. Der Zeitursprung ist beliebig.
function fixture(t,frames,{small=false,skip=()=>false}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lichtpult-test-reise-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const file=name=>path.join(dir,name),times=[]
 const frame=Buffer.alloc(128*32*3),fd=fs.openSync(file('capture.rgb'),'wx')
 const [x0,y0,scale]=small?[20,3,1.5]:[0,0,2]
 const gamma=Uint8Array.from({length:256},(_,i)=>215*(i/255)**.7)
 try{
  for(let i=0;i<frames.length;i+=2){
   if(skip(i))continue
   const rgb=frames[i],gain=.88+.1*Math.cos(i/25)
   const stamp=123456+i*50+(i%7)*3
   times.push(stamp)
   frame.fill(7)
   for(let p=0;p<4096;p++){
    const x=Math.floor((p%128-x0+.5)/scale),y=Math.floor(((p>>7)-y0+.5)/scale)
    if(x<0||y<0||x>=64||y>=16)continue
    for(let c=0;c<3;c++)frame[3*p+c]=10+gain*gamma[rgb[3*(64*y+x)+c]]+((p*7+i)%5)
   }
   fs.writeSync(fd,frame)
  }
 }finally{fs.closeSync(fd)}
 fs.writeFileSync(file('timestamps.json'),JSON.stringify(times))
 return {file,times,dir,run:transform=>analyse(dir,transform)}
}
const near=(x,v)=>assert.ok(Number.isFinite(x)&&Math.abs(x-v)<=100,String(x)+' ≈ '+v)

test('Helligkeitsvorlagen stammen aus den fünf ausgelieferten 8-s-Programmen',()=>{
 const gzip=fs.readFileSync(path.join(__dirname,'../server/kamera/analyse/reise41.bin.gz'))
 assert.equal(reise.length,800)
 assert.ok(gzip.length<170000)
 assert.ok(zlib.gunzipSync(gzip).equals(pack(reise)))
})
test('40 s mit versetztem Feld, kurzer Lücke und angeschnittenem Anfang',t=>{
 const c=fixture(t,reise.slice(73).concat(reise.slice(0,73)),{small:true,skip:i=>i>395&&i<401})
 const r=c.run()
 assert.equal(r.erkannt,true)
 assert.equal(r.bilder,c.times.length)
 assert.deepEqual(r.szenen.filter(s=>s.erkannt).map(s=>s.motiv),names)
 assert.deepEqual(r.abschnitte.map(a=>a.motiv),names.concat(names[0]))
 for(const [i,start] of [0,16000,24000,32000,40000].entries())near(r.abschnitte[i].startMs,start-3650)
 assert.match(report(r),/4 von 4/)
 assert.deepEqual(fs.readdirSync(c.dir).sort(),['capture.rgb','timestamps.json'])
})
test('112 s aus neun neu kodierten Programmen ergeben genau vier passende Reiseabschnitte',t=>{
 const {compileCinema30,master30,glanz40,scenePlan41,renderScene41,reelSteps41,previewFrames}=api
 const calm=compileCinema30(master30(32,.85,120)).slice(0,8).concat(glanz40())
 const clips=scenePlan41([0,1,2,3]).map(({name,draw})=>renderScene41(draw,name))
 const film=Array.from(reelSteps41(calm.concat(clips))).filter(Boolean).flatMap(previewFrames)
 assert.equal(film.length,2240)
 const r=fixture(t,film).run()
 assert.deepEqual(r.abschnitte.map(a=>a.motiv),names)
 for(const [i,start] of [72000,88000,96000,104000].entries())near(r.abschnitte[i].startMs,start)
})
test('Auch ein kurzes Stück des Kilimandscharo allein genügt, inklusive Bildtransformation',t=>{
 const c=fixture(t,reise.slice(125,200))
 let calls=0
 const r=c.run(buf=>{calls++;return buf})
 assert.equal(calls,r.stichproben)
 assert.equal(r.abschnitte.length,1)
 assert.equal(r.abschnitte[0].motiv,names[0])
 near(r.abschnitte[0].phaseMs,6250)
 near(r.abschnitte[0].startMs,-6250)
 const cli=require.resolve('../server/kamera/analyse/reise41.cjs')
 const auto=JSON.parse(execFileSync(process.execPath,[cli,c.dir,'--json'],{encoding:'utf8'}))
 assert.equal(auto.abschnitte[0].motiv,names[0])
 near(auto.abschnitte[0].phaseMs,6250)
})
test('Kurzer mehrdeutiger Ausschnitt der Gipfelschrift bestätigt das Motiv, aber keine Phase',t=>{
 const r=fixture(t,reise.slice(208,232)).run(x=>x)
 assert.equal(r.erkannt,true)
 const [a]=r.abschnitte
 assert.equal(a.motiv,names[0])
 assert.equal(a.phaseMs,null)
 assert.equal(a.startMs,null)
 assert.match(report(r),/Phase offen/)
})
test('Ein Standbild, Dunkelheit und zu kurze Ausschnitte liefern keine Reise oder Phase',t=>{
 const black=new Uint8Array(3072)
 for(const frames of [Array(120).fill(reise[93]),Array(80).fill(black),reise.slice(0,16)]){
  const r=fixture(t,frames).run(x=>x)
  assert.equal(r.erkannt,false)
  assert.deepEqual(r.abschnitte,[])
  assert.match(report(r),/Keine Reiseszene/)
 }
})
test('Premiere und Clubsuite ohne Reisekapitel bleiben auch mit automatischer Feldsuche negativ',t=>{
 const p=original()
 for(const frames of [p,p.concat(zugaben().slice(0,480))]){
  const r=fixture(t,frames,{small:true}).run()
  assert.equal(r.erkannt,false)
  assert.deepEqual(r.abschnitte,[])
 }
})
test('Unbrauchbare Aufnahmen und falsche Transformationen werden abgewiesen',t=>{
 const c=fixture(t,reise.slice(0,40))
 assert.throws(()=>c.run(buf=>buf.subarray(0,32)),/128 × 32/)
 fs.writeFileSync(c.file('timestamps.json'),JSON.stringify(c.times.map(()=>0)))
 assert.throws(()=>c.run(),/Zeitstempel/)
 fs.writeFileSync(c.file('timestamps.json'),JSON.stringify(c.times.slice(1)))
 assert.throws(()=>c.run(),/Bilddaten/)
})
