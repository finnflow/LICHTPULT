'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {original,report}=require('../server/kamera/analyse/analyse.cjs')
const {vorlagen}=require('../server/kamera/analyse/referenz-zugaben41.cjs')
const {evaluate}=require('../server/kamera/studio/auswerten.cjs')

// Exclusively decoded app frames, in a fresh temporary directory owned by this test.
function fixture(t,frames,width=128,height=32){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lichtpult-test-auswertung-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const file=name=>path.join(dir,name)
 const read=name=>fs.readFileSync(file(name),'utf8')
 const write=(name,body)=>fs.writeFileSync(file(name),body)
 const buf=Buffer.alloc(12288*frames.length)
 for(const [i,rgb] of frames.entries())for(let n=0;n<4096;n++){
  const x=n%128-(128-width)/2,y=(n>>7)-(32-height)/2
  if(x<0||x>=width||y<0||y>=height)continue
  const p=3*(Math.floor((y+.5)*16/height)*64+Math.floor((x+.5)*64/width))
  for(let c=0;c<3;c++)buf[12288*i+n*3+c]=rgb[p+c]
 }
 write('timestamps.json',JSON.stringify(frames.map((_,i)=>12700+50*i)))
 write('capture.rgb',buf)
 const check=()=>{
  assert.deepEqual(fs.readFileSync(file('capture.rgb')),buf)
  assert.deepEqual(fs.readdirSync(dir).filter(name=>name.endsWith('.rgb')||name==='feld'),['capture.rgb'])
 }
 return {run:()=>evaluate(dir),read,json:name=>JSON.parse(read(name+'.json')),check,
  close:body=>write('abschluss.json',typeof body==='string'?body:JSON.stringify(body))}
}
test('Studio erkennt die Zugaben und den Logoübergang auch im auswertbaren Teil einer abgebrochenen Aufnahme',t=>{
 const c=fixture(t,vorlagen())
 const end={expectedFrames:530,receivedFrames:496,reason:'error',incomplete:true}
 c.close(end)
 const output=c.run()
 assert.match(output,/Unvollständige Aufnahme.*496 von 530/)
 assert.match(output,/Subwoofer → Goldlogo/)
 assert.match(c.read('bericht.md'),/72-Sekunden-Hauptfilm/)
 assert.match(c.read('zugaben.md'),/Warp · erkannt/)
 for(const name of ['bericht','zugaben','schimmer','lichtspur'])
  assert.match(c.read(name+'.md'),/^Unvollständige Aufnahme/)
 const {reihen}=c.json('zugaben')
 assert.equal(reihen.length,1)
 assert.equal(reihen[0].motive.filter(m=>m.erkannt).length,6)
 assert.equal(reihen[0].rueckkehr.erstesGoldlogoMs,24000)
 assert.deepEqual(c.json('abschluss'),end)
 c.check()
})
test('Alte Daten ohne Abschluss bleiben auswertbar. Falsche oder beschädigte Metadaten werden gemeldet.',t=>{
 const c=fixture(t,original().slice(270,330))
 const output=c.run()
 assert.doesNotMatch(output,/Unvollständig|Clubsuite|Abschlussdaten/)
 assert.deepEqual(c.json('zugaben').reihen,[])
 assert.ok(c.read('bericht.md').endsWith(report(c.json('analyse'))))
 c.close({expectedFrames:60,receivedFrames:60,reason:'complete',incomplete:false})
 assert.equal(c.run(),output)
 c.close({expectedFrames:70,receivedFrames:70,reason:'complete',incomplete:false})
 assert.match(c.run(),/60 von 70.*Empfangsprotokoll/)
 c.close('{"expectedFrames":')
 assert.match(c.run(),/Abschlussdaten nicht lesbar/)
 assert.equal(c.json('analyse').bilder,60)
 c.check()
})
test('Dieselbe ermittelte Geometrie gilt für den Hauptfilm und beide Zugabengruppen',t=>{
 const c=fixture(t,original().slice(-60).concat(vorlagen()),104,26)
 c.run()
 assert.equal(c.json('feld').bilder,556)
 assert.equal(c.json('zugaben').reihen[0].motive.filter(m=>m.erkannt).length,6)
 c.check()
})
test('Kurzer Restblock erhält einen Hinweis statt scheinbarer Messwerte',t=>{
 const c=fixture(t,original().slice(0,7))
 c.close({expectedFrames:null,receivedFrames:7,reason:'timeout',incomplete:true})
 assert.match(c.run(),/Abschlussmeldung fehlt/)
 assert.match(c.read('bericht.md'),/Nur 7 Kamerabilder/)
 assert.throws(()=>c.json('analyse'),{code:'ENOENT'})
 c.check()
})
test('Das Studio trennt reine Reiseszenen vom Hauptfilm und schreibt den Aufnahmehinweis mit',t=>{
 const frames=require('../server/kamera/analyse/referenz-reise41.cjs').vorlagen()
 const c=fixture(t,frames.slice(0,320),108,28)
 c.close({expectedFrames:375,receivedFrames:320,reason:'paused',incomplete:true})
 const out=c.run()
 assert.match(out,/Kilimandscharo/)
 assert.match(c.read('reise.md'),/^Unvollständige Aufnahme.*320 von 375/)
 assert.ok(c.json('reise').erkannt)
 assert.deepEqual(c.json('reise').szenen.filter(s=>s.erkannt).map(s=>s.motiv),['Kilimandscharo'])
 assert.doesNotMatch(c.read('bericht.md'),/Premiere · Auswertung/)
 c.check()
})
