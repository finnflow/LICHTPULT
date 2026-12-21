'use strict'
const motifs=[
 ...classics.map(([name,tag,detail,poster],i)=>({name,tag,detail,poster,draw:t=>edition(i,t),...dinner29[i]})),
 ...loops,
 {name:'Plasmaflügel',tag:'Lichtbänder',poster:.35,draw:t=>aura25(t,.12,.8)},
 {name:'Singularität',tag:'Ein Flug ins All',poster:.354,draw:event23},
 {name:'Kathedrale',tag:'Ein Bauwerk aus Klang',poster:.141,draw:cathedral23},
 {name:'Flüssigsilber',tag:'Metall in Bewegung',poster:.762,draw:mercury23},
 {name:'Trauringe',poster:.1625,draw:t=>wedding26(0,t)},
 {name:'Rosenherz',poster:.2375,draw:t=>wedding26(1,t)},
 {name:'Auf euch',poster:.38,draw:toast26},
 {name:'Lichtknoten',poster:.25,draw:t=>beats26(0,t)},
 {name:'Doppelvinyl',poster:.5,draw:t=>beats26(1,t)},
 {name:'Fluchtpunkt',poster:.125,draw:t=>beats26(2,t)},
 {name:'Warp',poster:.45,draw:warp26},
 // Keep the numeric IDs stable for saved shows and inbox references.
 voyage27,
 ...party27.map(m=>({...m,source:'party27'})),
 ...winter27.map(m=>({...m,source:'winter27'})),
 hearth27,
 {name:'Erster Tanz',detail:'Ein Paar dreht sich unter einem goldenen Lichterbogen.',poster:.2,beats:16,source:'wedding29',draw:wedding29},
 premiere29.motif,premiere29.encore,...finale30,{...foil30,continuous:true},{...silk30,continuous:true}
]
const userArt26=new Map()
const motif26=id=>Number.isInteger(id)?motifs[id]:userArt26.get(id)
const shows25=[
 {id:'hochzeit',name:'Hochzeit',intro:14,clock:15,range:[80,200],detail:'Trauringe zum Empfang, MALODIC zum Dinner und ein tanzendes Paar zum Eröffnungstanz. Nach zwei Stunden beginnt die Party. Mit „Motiv halten“ bestimmst du, wann es weitergeht.'},
 {id:'lounge',name:'Lounge',intro:0,clock:15,range:[145,225],detail:'Champagnergold und schimmerndes Platin für Empfang und Dinner. Das Motiv wechselt etwa alle drei Minuten.'},
 {id:'malodic',name:'MALODIC',intro:0,sequence:[0,32,10,18,7,17,4,34,35],seconds:30,clock:15,detail:'Von Aurum durch den Warp in den langen Beat-Drop. Der Film endet mit Fanfare und Platin. Zum Speichern wähle „Folge ohne Handy“.'},
 {id:'club',name:'Club',intro:10,clock:10,range:[60,105],detail:'Melodic Techno mit Lasern, Bass und kurzen Atempausen. Das Motiv wechselt alle ein bis zwei Minuten.'},
 {id:'party',name:'Party',intro:22,sequence:[22,23,24,25,21,20],seconds:30,clock:15,detail:'Die Spiegelkugel eröffnet die Tanzfläche. Nach der Crew, dem Bass und den Pantheraugen geht es auf Warp.'},
 {id:'weihnachten',name:'Weihnachten',intro:26,sequence:[26,29,27,28,30],seconds:60,clock:15,detail:'Mit dem Adventsexpress durch die Winterlandschaft. Nach Fuchs, Schlitten und Wunschbaum knistert das Kaminfeuer.'}
]
function time25(ms){
 const date=new Date(ms),pad=v=>String(v).padStart(2,'0')
 return pad(date.getHours())+':'+pad(date.getMinutes())
}
function hash25(x){
 const n=Math.sin(93.7*x+11.31)*12391.753
 return n-Math.floor(n)
}
function arc25(run,now){
 const {mode,start,demo}=run
 const minutes=Math.max(0,now-start)/(demo?1100:60000)
 const slow=mode.id==='lounge',wedding=mode.id==='hochzeit'
 const wave=minutes/(slow?64:48),u=wave%1
 const swell=.5-.5*Math.cos(Math.PI*2*(u<.68 ? .5*u/.68:.5+.5*(u-.68)/.32))
 let phase=u<.2?'Auftakt':u<.56?'Aufbau':u<.78?'Höhepunkt':'Ausklang'
 let level=slow?.08+.4*swell:Math.min(1,.17+.67*swell+.16*Math.min(1,wave/2))
 if(wedding){
  const progress=Math.min(1,minutes/120)
  level=.07+.61*progress+.3*swell*progress
  phase=minutes<35?'Empfang':minutes<85?'Dinner':minutes<120?'Eröffnungstanz':swell<.24?'Atempause':'Tanzfläche'
 }
 return {level,phase,colour:wave*.37+run.seed}
}
const showLengths=[15,30,60,120,180,300],clockIntervals=[0,5,10,15,30]
function playlist26(input){
 const picks=Array.isArray(input?.picks)?[...new Set(input.picks.filter(n=>!!motif26(n)))]:[]
 return {id:'playlist',name:String(input?.name||'Meine Show').slice(0,36),picks:picks.length>=2?picks:[20,0,17,18],
  seconds:showLengths.includes(input?.seconds)?input.seconds:60,
  clock:clockIntervals.includes(input?.clock)?input.clock:0}
}
function score25(run,now,index=run.index,recent=run.recent){
 if(run.mode.id==='playlist'||run.mode.sequence){
  const {picks=run.mode.sequence,seconds}=run.mode,position=index%picks.length,pick=picks[position]
  const cycle=motifCycle26(pick,run.bpm)
  // Keep the chosen art and colours intact, and finish a whole loop.
  const hold=Math.max(1,Math.round(seconds*1000/cycle),Math.ceil(2*(run.transfer||0)/cycle))*cycle
  return {pick,name:motif26(pick).name,phase:'Motiv '+(position+1)+' von '+picks.length,
   manual:true,cycle,hold,seed:.12,level:.8}
 }
 const {mode,seed,bpm}=run,{level,phase,colour}=arc25(run,now)
 const weights=[.12,.33,.23,.58,.35,.98,.79,.9,.68,.78,.55,null,null,null,.22,.38,.53,.74,.58,.97,.89]
 weights[1]=weights[2]=null
 weights[34]=.35;weights[35]=.22
 const wedding=mode.id==='hochzeit',dance=phase==='Eröffnungstanz'
 const firstDance=dance&&(run.lastGood?.shot||run.current)?.phase!==phase
 const quiet=wedding&&(dance||phase==='Empfang'||phase==='Dinner')
 const dinner=[0,34,35,4],ceremony=[...dinner,14,15,16]
 // The first cue of the dance is deterministic, even after a clock insert.
 // Use a small, explicit selection until the floor opens. Keep custom shows free.
 let pick=firstDance?31:mode.intro,best=-Infinity
 if(index&&!firstDance)for(const [id,power] of weights.entries()){
  if(power==null||(mode.id==='lounge'?recent.slice(0,3):recent).includes(id))continue
  if(!wedding&&id>=14&&id<=16)continue
  if(mode.id==='lounge'&&!dinner.includes(id))continue
  if(wedding&&(id===9||id===20||quiet&&!ceremony.includes(id)))continue
  // Alternate a sign with a nameless visual when the phase offers both.
  const instrumental=n=>n===6||n===9||n>=14&&n<34
  const alternate=recent.length&&instrumental(recent[0])!==instrumental(id)
  const score=(alternate ? .36 : 0)+hash25(seed+index*11+id*.53)*.57-Math.abs(power-level)+(id===10?.23:0)
  if(score>best){pick=id;best=score}
 }
 const rand=hash25(seed+index*3.1)
 const [low,high]=mode.range
 const seconds=Math.round(low+(high-low)*(.8*(1-level)+.2*rand))
 const cycle=cycle26(pick,bpm)
 const hold=Math.max(Math.round(seconds*1000/cycle),Math.ceil(6*(run.transfer||0)/cycle))*cycle
 return {pick,name:motifs[pick].name,phase,level,cycle,hold,seed:rand,
  tint:quiet||mode.id==='lounge'?0:colour+.11*rand+.04*index,subtle:quiet}
}
function recent25(recent,pick){return [pick,...recent].slice(0,5)}
function occasion25(run,now){
 if(run.current?.clock||!run.index)return null
 const d=new Date(now),minute=Math.floor(now/60000)
 const custom=run.mode.id==='playlist'
 if(custom&&!run.mode.clock)return null
 const due=run.demo?run.index%4===2&&run.demoClock!==run.index:
   now-run.lastArt>=(custom?Math.min(16000,run.hold*.6):16000)&&d.getSeconds()>=3&&d.getSeconds()<29&&
  (custom?now-(run.lastClock===null?run.start:run.lastClock*60000)>=run.mode.clock*60000:
   run.lastClock===null?now-run.start>=60000:
   d.getMinutes()%run.mode.clock===0&&Math.abs(minute-run.lastClock)>=3)
 if(!due)return null
 const clock=time25(now)
 return {clock,name:clock,cycle:2400,hold:9600,phase:'Ortszeit'}
}
function film26(pick){return (pick>=11&&pick<=13)||userArt26.get(pick)?.film===true}
function beatsOf26(pick){return motifs[pick]?.beats||(pick<5||pick===14||pick===15?16:8)}
// Reject isolated slips without letting one missed tap halve the tempo.
function tapTempo29(taps){
 const gaps=taps.slice(1).map((t,i)=>t-taps[i]).sort((a,b)=>a-b)
 const mid=(gaps.length-1)/2
 const median=(gaps[Math.floor(mid)]+gaps[Math.ceil(mid)])/2
 const steady=gaps.length<3?gaps:gaps.filter(t=>Math.abs(t-median)<=median*.19)
 return steady.length?Math.round(60000*steady.length/steady.reduce((s,n)=>s+n,0)):Math.round(60000/median)
}
function cycle26(pick,bpm){return Math.round(beatsOf26(pick)*6000/bpm)*10}
function motifCycle26(pick,bpm){
 const own=userArt26.get(pick)
 if(own)return own.cycle||Math.round(own.beats*6000/bpm)*10
 return film26(pick)?15000:cycle26(pick,bpm)
}
function frame25(shot,t,power){
 const {pick,seed,level}=shot
 if(shot.clock)return clockFrame25(shot.clock,true,t).map(v=>v*power)
 const rgb=pick===10?aura25(t,seed,level):motif26(pick).draw(t)
 if(shot.manual)return rgb.map(v=>Math.round(v*power))
 const angle=Math.sin(2*Math.PI*shot.tint)*((shot.subtle||[14,15,16,31].includes(pick)) ? .22 : 1.32)
 const x=Math.cos(angle),y=Math.sin(angle)/Math.sqrt(3),z=(1-x)/3
 const gain=power*(.81+.19*level),a=(x+z)*gain,b=(z-y)*gain,c=(z+y)*gain
 for(let i=0;i<3072;i+=3){
  const r=rgb[i],g=rgb[i+1],v=rgb[i+2]
  rgb[i]=a*r+b*g+c*v;rgb[i+1]=c*r+a*g+b*v;rgb[i+2]=b*r+c*g+a*v
 }
 return rgb
}
function encode26(shot,f,d){
 const data=movieGif(f,d,80000,{crop:false})
 return {shot,f,d,data}
}
function sample26(shot,n,make){
 const phase=motif26(shot.pick)?.phase
 const f=Array.from({length:n},(_,i)=>make(phase?phase(i):i/n))
 const tick=i=>Math.round(phase?phase(i)*shot.cycle/10:i*shot.cycle/(10*n))
 return encode26(shot,f,f.map((_,i)=>10*(tick(i+1)-tick(i))))
}
function clip25(shot,power){
 if(motif26(shot.pick)?.premiere)return premiere29(power,120,shot)
 const own=userArt26.get(shot.pick)
 if(own?.build)return {...own.build(power),shot}
 return sample26(shot,shot.clock?24:shot.long?320:motif26(shot.pick)?.encore?132:80,t=>frame25(shot,t,power))
}
function manual26(pick,power,bpm,long=false){
 const cycle=film26(pick)&&long?60000:motifCycle26(pick,bpm)
 return clip25({pick,name:motif26(pick).name,seed:.12,level:.8,manual:true,cycle,long:film26(pick)&&long},power)
}
function previewFrames(clip){
 if(clip.preview)return clip.preview
 const g=new GifReader(clip.data.gif),rgba=new Uint8ClampedArray(4096)
 return clip.preview=clip.d.map((_,i)=>{
  g.decodeAndBlitFrameRGBA(i,rgba)
  const frame=new Uint8ClampedArray(3072)
  for(let j=0;j<1024;j++)for(let c=0;c<3;c++)frame[3*j+c]=rgba[4*j+c]
  return frame
 })
}

// Fixed sequences can also be played one program per chosen scene.
function slotDuration29(mode,slot,bpm){
 return motifCycle26((mode.picks||mode.sequence)[slot],bpm)
}
function slotClip29(mode,slot,power,bpm){
 return manual26((mode.picks||mode.sequence)[slot],power,bpm)
}
