'use strict'
// Exercise the real scoring and GIF code without a browser, radio or account.
// Run with node --test tests/test-gala.cjs. LICHTPULT_DIST can point to another build.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(path.join(dist,file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
 .map(read).join('\n;')
const init=Function('exports','module',source+';return {features30,master30,fixedMaster30,compileCinema30,tapTempo29,motifs,motif26,manual26,clip25,shows25,score25,recent25,playlist26,library26,previewFrames,GifReader}')
const {tapTempo29,motifs,manual26,clip25,shows25,score25,recent25,previewFrames,GifReader}=init()
const names={0:'Aurum',1:'Transit',2:'Gezeiten',4:'Acetat',14:'Trauringe',15:'Rosenherz',16:'Auf euch',31:'Erster Tanz',34:'Fanfare',35:'Platin'}
const opening=[0,34,35,4,14,15,16]
const dancing=[...opening,31]
const bpms=[96,120,127,150]

function simulate(id,seed,check){
 const mode=shows25.find(m=>m.id===id)
 assert(mode,id)
 const start=1700000000000
 const run={mode,start,seed:seed/100,bpm:bpms[seed%bpms.length],index:0,recent:[],transfer:0}
 for(let now=start;now<start+240*60000;){
  const shot=score25(run,now)
  const minute=(now-start)/60000
  assert(shot.hold>0&&Number.isFinite(shot.hold)&&shot.cycle>0)
  assert.equal(shot.hold%shot.cycle,0)
  assert.equal(shot.name,motifs[shot.pick].name)
  check(shot,minute,run)
  run.current=shot;run.lastGood={shot}
  run.index++
  run.recent=recent25(run.recent,shot.pick)
  run.transfer=[0,2200,3600,5700][seed%4]
  now+=shot.hold+run.transfer
 }
}

test('100 four-hour weddings keep the reception quiet, cue Erster Tanz and exclude both warp effects',()=>{
 for(let seed=0;seed<100;seed++){
  const phases=[]
  simulate('hochzeit',seed,(shot,minute,run)=>{
   const where='seed '+seed+', minute '+minute.toFixed(2)+', '+shot.name
   if(!run.index)assert.equal(shot.pick,14,where)
   if(minute<120){
    const expected=minute<35?'Empfang':minute<85?'Dinner':'Eröffnungstanz'
    assert.equal(shot.phase,expected,where)
    assert((minute<85?opening:dancing).includes(shot.pick),where)
    assert.equal(shot.name,names[shot.pick],where)
    if(expected==='Eröffnungstanz'&&phases.at(-1)!==expected)assert.equal(shot.pick,31,where)
   }else assert(['Tanzfläche','Atempause'].includes(shot.phase),where)
   assert(![20,21].includes(shot.pick),where)
   if(shot.phase!==phases.at(-1))phases.push(shot.phase)
  })
  assert.deepEqual(phases.slice(0,3),['Empfang','Dinner','Eröffnungstanz'])
  assert(phases.includes('Tanzfläche'))
 }
})

test('Club and Lounge never auto-select the wedding dance',()=>{
 for(const id of ['club','lounge'])for(let seed=0;seed<100;seed++){
  simulate(id,seed,shot=>assert.notEqual(shot.pick,31,id+' seed '+seed))
 }
})

test('Saved user playlists retain existing numeric IDs, received IDs and explicit effects',()=>{
 const api=init(),ref='m-gala-dance'
 const records=[{id:ref,data:{builtin:31},received:true}]
 assert.equal(api.library26(records).length,1)
 const picks=[14,31,0,2,1,4,20,21,30,ref,16]
 const mode=api.playlist26(JSON.parse(JSON.stringify({name:'Gala',picks,seconds:30,clock:0})))
 assert.deepEqual(mode.picks,picks)
 assert.equal(mode.name,'Gala')
 for(let index=0;index<2*picks.length;index++){
  const pos=index%picks.length,id=picks[pos]
  const shot=api.score25({mode,index,bpm:120,recent:[]},0)
  assert.equal(shot.pick,id)
  assert.equal(shot.name,id===ref?'Erster Tanz':names[id]||api.motif26(id).name)
  assert.equal(shot.phase,'Motiv '+(pos+1)+' von '+picks.length)
  assert.equal(shot.hold%shot.cycle,0)
 }
 assert.deepEqual(api.manual26(ref,.85,120).data.gif,api.manual26(31,.85,120).data.gif)
})

test('Dinner and Erster Tanz round-trip through the panel GIF format',()=>{
 for(const id of [0,1,2,4,31,34,35]){
  const m=motifs[id]
  assert.equal(m?.name,names[id])
  assert.deepEqual(m.draw(0),m.draw(1),m.name+' loop')
  for(const [bpm,power] of [[96,.2],[120,.85],[150,1]]){
   const clip=manual26(id,power,bpm)
   const {data,shot,d}=clip,reader=new GifReader(data.gif),frames=previewFrames(clip)
   assert.equal(reader.width,64)
   assert.equal(reader.height,16)
   assert.equal(reader.numFrames(),80)
   assert.equal(frames.length,80)
   assert(data.bytes.length<=80000,m.name+' exceeds program limit')
   assert.equal(data.duration,shot.cycle)
   assert.equal(d.reduce((a,b)=>a+b),shot.cycle)
   assert(frames.every((frame,i)=>frame.length===3072&&reader.frameInfo(i).delay*10===d[i]&&d[i]>=10))
   if(!data.lossy)assert.deepEqual(frames,clip.f)
   if(bpm===120){
    const unique=new Set(frames.map(f=>Buffer.from(f).toString('base64'))).size
    assert(unique>1,m.name+' is static')
    const show=clip25({...shot,manual:false,subtle:true,tint:.13},power)
    assert(show.data.bytes.length<=80000)
    assert.equal(previewFrames(show).length,80)
    console.log(m.name,data.bytes.length,'program bytes,',unique,'distinct decoded frames')
   }
  }
 }
})

test('Premiere plays all 240 frames and the complete fixed set fits per-program budgets',()=>{
 for(const [bpm,power] of [[96,.2],[120,.85],[150,1]]){
  const c=manual26(32,power,bpm),r=new GifReader(c.data.gif)
  assert.equal(r.numFrames(),240)
  assert.equal(c.d.reduce((s,n)=>s+n),Math.round(36*6000/bpm)*10)
  assert(c.d.every((d,i)=>d>=10&&r.frameInfo(i).delay*10===d))
  assert(c.data.bytes.length<=80000)
  if(bpm===120)assert.equal(new Set(previewFrames(c).map(f=>Buffer.from(f).toString('base64'))).size,240)
 }
 const seq=shows25.find(m=>m.id==='malodic').sequence
 assert.deepEqual(seq.slice(0,2),[0,32])
 assert.equal(new Set(seq).size,9)
 const clips=seq.map(i=>manual26(i,.85,120))
 assert(clips.every(c=>c.data.bytes.length<=80000))
 const total=key=>clips.reduce((n,c)=>n+key(c),0)
 console.log('Fixed set',total(c=>c.data.bytes.length),'bytes,',total(c=>c.f.length),'frames,',total(c=>c.data.duration),'ms')
})

test('Tap tempo recognises one missed beat and never loses the numeric value after erratic taps',()=>{
 assert.equal(tapTempo29([0,500,1000,2000,2500]),120)
 assert.equal(tapTempo29([0,400]),150)
 assert.equal(tapTempo29([0,625,1250,1875]),96)
 assert(Number.isFinite(tapTempo29([0,260,540,1380,2230])))
})

test('Premiere exports the same master from both tabs with a continuous global frame clock',()=>{
 const {master30,fixedMaster30,compileCinema30}=init(),mode=shows25.find(m=>m.id==='malodic')
 assert.deepEqual(mode.sequence.slice(-2),[34,35])
 assert(!mode.sequence.some(n=>[1,2].includes(n)))
 for(const [bpm,power] of [[96,.2],[120,.85],[150,1]]){
  const film=fixedMaster30(mode,power,bpm),clips=compileCinema30(film)
  assert.equal(clips.length,9)
  assert.deepEqual(film.draw(0),film.draw(1))
  assert.equal(clips.reduce((n,c)=>n+c.data.duration,0),Math.round(144*6000/bpm)*10)
  for(const [i,c] of clips.entries()){
   assert.equal(c.shot.pick,32)
   assert(c.data.bytes.length<=80000)
   assert(c.d.every(ms=>ms>=10))
   const r=new GifReader(c.data.gif)
   assert.equal(r.numFrames(),c.d.length)
   assert(c.d.every((ms,j)=>r.frameInfo(j).delay*10===ms&&r.frameInfo(j).width===64&&r.frameInfo(j).height===16))
   const first=film.draw(i/9)
   assert.deepEqual(c.f[0],Uint8ClampedArray.from(first,x=>Math.round(x*power)))
  }
  if(bpm===120){
   const list=compileCinema30(master30(32,power,bpm))
   assert.deepEqual(list.map(c=>c.data.gif),clips.map(c=>c.data.gif))
   assert.equal(clips.reduce((n,c)=>n+c.f.length,0),1440)
  }
 }
})
test('Only the original Premiere is a featured nine-slot film, standalone and imported variants retain their identities',()=>{
 const {features30,master30,compileCinema30,library26}=init()
 assert.deepEqual([...features30.keys()],[32])
 for(const [id,parts] of features30){
  assert(!parts.some(([n])=>[1,2].includes(n)))
  const spec=master30(id,.85,120)
  const clips=compileCinema30(spec)
  assert.equal(clips.length,9)
  assert(clips.every(c=>c.data.bytes.length<=80000))
  assert.equal(clips.reduce((n,c)=>n+c.data.duration,0),spec.beats*500)
  assert.deepEqual(spec.draw(0),spec.draw(1))
  assert(!master30(id,.85,120,true).feature)
 }
 library26([{id:'m-test-cut',data:{builtin:32},received:true}])
 assert.equal(master30('m-test-cut',.85,120).beats,144)
})
test('Zugabe keeps the extended red drop separate from the gift sequence',()=>{
 const api=init(),ref='m-gala-encore'
 const m=api.motifs[33]
 assert.equal(m.name,'Zugabe')
 assert.deepEqual(m.draw(0),m.draw(1))
 assert(!api.shows25.find(s=>s.id==='malodic').sequence.includes(33))
 api.library26([{id:ref,data:{builtin:33},received:true}])
 const c=api.manual26(33,.85,120)
 assert.equal(c.f.length,132)
 assert.equal(c.data.duration,8000)
 assert(c.data.bytes.length<=80000)
 assert.deepEqual(api.manual26(ref,.85,120).data.gif,c.data.gif)
})

test('One light study per nine programs retains the 25 fps clock and uses no scene edits',()=>{
 const {master30,compileCinema30,motifs}=init()
 for(const id of [36,37]){
  const spec=master30(id,.85,120)
  assert.equal(spec.feature,false)
  assert.equal(spec.slots,9)
  assert.deepEqual(spec.draw(0),spec.draw(1))
  assert.equal(spec.draw,motifs[id].draw)
  const clips=compileCinema30(spec)
  assert.equal(clips.length,9)
  assert(clips.every(c=>c.data.bytes.length<=80000))
  assert.equal(clips.reduce((s,c)=>s+c.data.duration,0),32000)
  const frames=clips.flatMap(previewFrames)
  assert.equal(frames.length,800)
  assert(clips.flatMap(c=>c.d).every(ms=>ms===40))
  assert(new Set(frames.map(f=>Buffer.from(f).toString('base64'))).size>790)
 }
})

test('Long AI recipes use the whole program timeline without admitting unbounded timing values',()=>{
 const api=init(),ref='m-formula'
 const recipe={format:'lichtpult-1',name:'Licht',beats:144,palette:['#000000','#ff55aa'],light:'exp(-44*(y-.66*sin(tau*4*t+x))^2)'}
 assert.equal(api.library26([{id:ref,data:recipe}]).length,1)
 const film=api.master30(ref,.85,120)
 assert.equal(film.slots,9)
 assert.equal(film.beats,144)
 assert.equal(api.compileCinema30(film).reduce((s,c)=>s+c.data.duration,0),72000)
 assert.equal(api.library26([{id:'m-invalid',data:{...recipe,beats:10000000}}]).length,0)
})
