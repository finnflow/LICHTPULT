'use strict'
// The chat only returns data. All timekeeping, rendering and BLE operations
// remain local. A film is one entry in the library, a live set an editable plan.
const spans32=[8,16,32,48,64,96,128,144]
const scoreFormat32='lichtpult-show-1',liveFormat32='lichtpult-live-1'
const spec32='https://github.com/finnflow/LICHTPULT/blob/main/KI-SHOWS.md'
const preset32=
{
  "format":"lichtpult-show-1",
  "name":"Polarnacht",
  "bpm":120,
  "transition":"fade",
  "scenes":[
    {"motif":36,"beats":16,"transition":"wipe"},
    {
      "format":"lichtpult-1",
      "name":"Polarmeer",
      "beats":32,
      "palette":["#000000","#091033","#202772","#4C51D1","#008BAB","#11DBBC","#9CFFDC","#FFF4D9"],
      "vars":{
        "p":"tau*t",
        "sky":"max(0,y+0.38)",
        "wave":"0.028*sin(22*y+3*x+4*p)+0.029*cos(29*y-6*p+2*x)",
        "v":"abs(y+0.38)+wave*(1-smoothstep(-0.43,-0.36,y))",
        "d":"v-0.58-0.27*sin(1.34*x+p+0.3*sin(2*p))+0.11*cos(3*x-2*p)",
        "ray":"0.5+0.5*sin(9*x+2.7*sin(1.6*x+p)-3*p+2*d)",
        "silk":"smoothstep(-0.13,0.07,d)*exp(-1.75*max(d,0))",
        "aurora":"(0.58+0.42*cos(x+3*p)^2)*(silk*(0.26+0.57*ray)+0.48*exp(-80*d^2))",
        "star":"smoothstep(0.969,1,fract(431.3*sin(13*col+79*row)))",
        "veil":"0.53+0.47*smoothstep(-0.37,-0.32,y)",
        "shore":"0.19*exp(-540*(v-0.04)^2)"
      },
      "light":"max(shore,max(veil*aurora,star*smoothstep(0,0.1,sky)*(0.47+0.37*cos(x+2*p))))"
    },
    {"motif":37,"beats":32,"transition":"iris"},
    {"text":"MALODIC","colors":["#FFEEC3","#8CDDDD"],"effect":"stars","beats":16}
  ]
}

const sampleLive32={format:liveFormat32,name:'Vom Empfang zum Club',picks:[36,14,31,37,17,18,33,35],seconds:120,clock:15}
function livePlan32(data){
 const fail=msg=>{throw Error(msg)}
 if(!data||data.format!==liveFormat32||Object.keys(data).some(k=>!['format','name','picks','seconds','clock'].includes(k)))
  fail('Eine Abendshow braucht format, name, picks, seconds und clock.')
 const {picks,seconds,clock}=data,name=typeof data.name==='string'?data.name.trim():''
 if(!name||name.length>32||/[<>\u0000-\u001f]/.test(name))fail('Gib der Abendshow einen Namen mit 1 bis 32 Zeichen.')
 if(!Array.isArray(picks)||picks.length<2||picks.length>38||new Set(picks).size!==picks.length||
    picks.some(id=>!Number.isInteger(id)||id<0||id>37||!motifs[id]))
  fail('Wähle mindestens zwei verschiedene Motivnummern von 0 bis 37. Jede Nummer darf nur einmal vorkommen.')
 if(!showLengths.includes(seconds))fail('Verwende für seconds 15, 30, 60, 120, 180 oder 300.')
 if(!clockIntervals.includes(clock))fail('Verwende für clock 0, 5, 10, 15 oder 30 Minuten.')
 return playlist26({name,picks,seconds,clock})
}
function modeRules32(kind){
 if(kind==='art')return geminiRules26()
 const shared=[
  'Du bist Lichtdesigner für ein 64 × 16 RGB-Panel. Gib genau ein gültiges JSON-Objekt in einem JSON-Codeblock aus, ohne Begleittext, Befehle, JavaScript oder HTML. Keine zusätzlichen Felder. name ist ein kurzer Titel mit 1–32 Zeichen. Zahlen als ganze JSON-Zahlen. Kein schnelles Blitzen.',
  'Wenn du Webzugriff hast, prüfe die Spezifikation unter '+spec32+' . Alle benötigten Vorgaben stehen auch hier. Nur die aufgeführten Felder sind zulässig.',
  'Öffentlicher Motivkatalog (verwende immer nur die Nummer als Wert): '+motifs.slice(0,38).map((m,i)=>i+'='+m.name).join(' | ')
 ]
 if(kind==='live')return shared.concat([
  'Erstelle eine verbundene Abendshow. Format und Beispiel: '+JSON.stringify(sampleLive32),
  'picks: 2 bis 38 verschiedene Motivnummern (0 bis 37), als Liste in der gewünschten Reihenfolge. Keine Wiederholungen, privaten Motive oder eigenen Szenen. seconds: ungefähre Dauer je Motiv, 15/30/60/120/180/300 Sekunden. clock: Uhr alle 5/10/15/30 Minuten oder 0 für aus. Halte den Rhythmus der Abfolge stimmig, auch beim Neustart.'
 ]).join('\n')
 // Reuse the same text and formula constraints that the editor validates.
 const rules=geminiRules26().split('\n')
 return shared.concat([
  'Erstelle einen zusammenhängenden Film im Format lichtpult-show-1. Nur ein Hauptobjekt, maximal 24000 JSON-Zeichen. Die App rechnet den ganzen Film auf neun Speicherplätze um. Keine Slotnummern, GIF-Daten, FPS-Angaben oder Live-Uhr ausgeben.',
  'Beispiel für die Struktur: {"format":"lichtpult-show-1","name":"Abendgold","bpm":120,"transition":"fade","scenes":[{"motif":36,"beats":16},{"text":"MALODIC","colors":["#FFE7BC","#FF9050"],"effect":"shine","beats":16},{"format":"lichtpult-1","name":"Echo","beats":32,"palette":["#000000","#20DBFF"],"light":"exp(-74*(r-0.6-0.12*cos(tau*t))^2)"}]}',
  'bpm: 96 bis 150. transition: fade (weich), wipe (Lichtkante), iris (Öffnung) oder cut (direkt). Pro Szene optional eine eigene transition zum nächsten Bild, auch von der letzten zur ersten Szene. Sonst gilt die globale Wahl.',
  'scenes: 1–9 Szenen. Jede Szene hat beats = 8, 16, 32, 48, 64, 96, 128 oder 144. Die SUMME aller beats darf 144 nicht überschreiten. Prüfe vor Ausgabe die Summe und die geforderte Länge. Die App übernimmt die Blende in den letzten zwei Schlägen. Pro Szene genau eine der folgenden Formen:',
  'A. Original aus dem Katalog: {"motif":37,"beats":32}. Die programmierten Motive bringen ihre eigenen Farben und ggf. Schrift mit. 32 ist der Kern der Premiere. 36 ist der goldene MALODIC-Schriftzug. 37 zeigt ein reflektierendes Seidenband ohne Text.',
  'B. Textszene: {"text":"JA","colors":["#FFF1C0","#FFA067"],"effect":"shine","speed":100,"beats":16}.',
  ...rules.filter(s=>/^(text:|colors:|effect:)/.test(s)),
  'C. Eigene Lichtberechnung: vollständiges Objekt mit format="lichtpult-1", name, beats, palette, optional vars und light. Keine weiteren Felder außer der optionalen transition. Die Zeit t beginnt in jeder Szene neu.',
  ...rules.filter(s=>/^(name ist|t läuft|vars:|Pro Formel|Wichtig:)/.test(s))
 ]).join('\n')
}
// Only offer lengths and chapter counts that can form an exact sum.
function canDivide32(beats,count,memo=new Map()){
 if(!count)return beats===0
 if(beats<8*count)return false
 const key=beats*10+count
 if(!memo.has(key))memo.set(key,spans32.some(n=>n<=beats&&canDivide32(beats-n,count-1,memo)))
 return memo.get(key)
}
function length32(n,tempo){return (n*60/tempo).toLocaleString('de-DE',{maximumFractionDigits:1})+' s'}
function ask32(kind,settings,base,link=false,dev=false){
 const {wish,mood,motion,paint,copy,title,beats,count,tempo,transition,interval,clock}=settings
 const live=kind==='live',movie=kind==='movie'
 const brief=[wish||({art:'Überrasche mich mit einem eleganten Motiv.',movie:'Entwirf eine dramaturgische Schleife mit einem prägnanten Finale.',live:'Vom ruhigen Empfang zu einem vollen Dancefloor.'})[kind]]
 if(mood)brief.push('Stimmung: '+mood)
 if(motion)brief.push('Bewegung und Dynamik: '+motion)
 if(live)brief.push('Verwende seconds='+interval+' und clock='+clock+'.')
 else{
  if(paint)brief.push('Lichtfarben für eigene Szenen: '+paint)
  if(copy==='none')brief.push('Keine Schrift, auch keine eingebauten Motive mit Schrift.')
  if(copy==='title')brief.push('Zeige genau diesen Schriftzug in einer Textszene: '+JSON.stringify(title||'MALODIC'))
  if(movie)brief.push('Film mit bpm='+tempo+', insgesamt genau '+beats+' Schlägen'+(count?', genau '+count+' Szenen':'')+' und transition="'+transition+'".')
  else if(beats&&copy!=='title')brief.push('Bei einem Formelmotiv genau '+beats+' Schläge bei '+tempo+' BPM. Für Text gelten die Textregeln.')
 }
 const wishText=brief.join('\n')
 if(dev)return 'Setze diese Idee im Quellcode meiner eigenen Lichtpult-Kopie um. Nutze das 64 × 16 Raster und prüfe passende Verfahren aus dist/foil30.js, dist/silk30.js und dist/cinema30.js. Berücksichtige KI-SHOWS.md.\n'+wishText
 if(link)return 'Lies '+(kind==='art'?'https://malodic.finnjona.chatgpt.site/ki.html':spec32)+' und erstelle '+({art:'ein Motiv',movie:'einen Film im Format lichtpult-show-1',live:'eine Abendshow im Format lichtpult-live-1'})[kind]+'. Liefere nur einen JSON-Codeblock.\n'+wishText
 if(kind==='art')return geminiPrompt(wishText,base)
 let reference=''
 if(movie&&base&&!base.gif){
  if(base.builtin!=null)reference='Orientiere dich an Motiv '+base.builtin+' ('+base.name+').'
  else reference='Vorlage als Daten, zur Anpassung im Film: '+JSON.stringify(base)
 }
 return [modeRules32(kind),reference,'Mein Wunsch:',wishText].filter(Boolean).join('\n')
}

let kind32='art',colour32='',chapter32=0,editMovie32=null,scoreDial32=null
const kinds32={art:'modeArt',movie:'modeMovie',live:'modeLive'}
const examples32={
 movie:{
  wedding:'Von den Trauringen zu einer eigenen Szene mit Sternen über Wasser. Dann LINA ♥ TOM und ein sanfter Übergang zurück zu den Ringen.',
  club:'Eröffne mit Goldschnitt. Lass einen türkisfarbenen Lichtbogen zum Bass anwachsen. Dann Doppelvinyl und ein langer roter Drop, bevor das Gold zurückkehrt.',
  space:'Ein einzelner, langsam rotierender Lichtkörper aus Eis und Violett. Ein langer Loop mit wechselndem Gegenlicht über die ganze Breite, ohne Schrift.'},
 live:{
  wedding:'Ein ruhiger Empfang, der erste Tanz, dann eine volle Tanzfläche und ein warmes Finale.',
  club:'Von schwebenden Formen zu einem Techno-Drop und zurück. Steigere die Intensität in acht Stationen.',
  space:'Eine nächtliche Reise vom Sternenflug zu schillernden Farben und wieder zurück.'}
}
function kindOf32(data){return data?.format===scoreFormat32?'movie':data?.format===liveFormat32?'live':'art'}
function aiValues32(){
 const tempo=kind32==='movie'?Number($('aiBpm').value):bpm
 return {wish:$('wish').value.trim(),mood:$('aiMood').value,motion:$('aiMotion').value,
  paint:colour32,copy:$('aiText').value,title:$('aiTitle').value.trim(),beats:+$('aiBeats').value,
  count:+$('aiChapters').value,tempo,transition:$('aiTransition').value,interval:+$('aiInterval').value,clock:+$('aiClock').value}
}
function request32(link=false){
 const base=attachment?.gif?null:attachment||editingArt?.data
 return ask32(kind32,aiValues32(),base?.gif?null:base,link)
}
function refresh32(){
 const live=kind32==='live',movie=kind32==='movie'
 const v=aiValues32()
 $('aiTitleBox').hidden=v.copy!=='title'
 $('aiBeatsBox').hidden=!movie&&v.copy==='title'
 $('aiBpmBox').hidden=$('aiTransitionBox').hidden=$('aiChaptersBox').hidden=!movie
 $('aiVisual').hidden=live
 $('aiLiveOptions').hidden=!live
 const error=movie&&(!Number.isInteger(v.tempo)||v.tempo<96||v.tempo>150)
 for(const el of $('aiChapters').children){
  el.disabled=+el.value>0&&!canDivide32(v.beats,+el.value)
 }
 if(v.count&&!canDivide32(v.beats,v.count))$('aiChapters').value='0'
 const timing=error?'96–150 BPM':length32(v.beats,v.tempo)
 const count=Math.ceil(v.beats/10)
 say('aiSummary',live?v.interval+' s pro Motiv':movie?timing+' · 9 Plätze':v.copy==='title'?'Schriftzug':v.beats?timing:'')
 say('aiEstimate',error?'Gib eine ganze Zahl zwischen 96 und 150 BPM ein.':
  movie?'Der Film läuft '+timing+' auf neun Plätzen. Die Auswahl der Szenenzahl passt sich an die Länge an.':
  v.copy==='title'?'Höchstens 40 Zeichen. Lange Texte laufen von rechts nach links.':
  v.beats?'Als Formel bei '+bpm+' BPM etwa '+timing+' · '+Math.min(9,count)+(count===1?' Platz.':' Plätze.'):'Für Schriftzüge bestimmt der Text die Dauer. Formelmotive können bis zu neun Plätze nutzen.')
 $('promptAction').disabled=$('prompt').disabled=$('copyLink').disabled=$('devFromIdea').disabled=error
 $('promptPreview').value=error?'Prüfe das Tempo.':request32()
 promptReset()
}
function selectMode32(kind,base=null){
 kind32=kind
 const live=kind==='live',movie=kind==='movie'
 for(const [k,id] of Object.entries(kinds32))$(id).setAttribute('aria-pressed',String(k===kind))
 say('modeHint',live?'Eine Playlist mit optionaler Uhrzeit. Für die laufende Show bleibt dein Gerät verbunden.':
  movie?'Eine Schleife aus 1–9 Szenen auf neun Speicherplätzen. Nach dem Senden läuft sie ohne Handy.':
  'Ein Schriftzug oder eine eigene Animation. Die Länge bestimmt, wie viele Plätze sie nutzt.')
 say('demoArt','Ohne KI ausprobieren · '+(live?'Hochzeitsabend':movie?'Polarnacht':'Nordlicht'))
 say('aiReplyHint',live?'Füge den Codeblock ein. Prüfe danach die Reihenfolge und ändere sie nach Wunsch.':
  'Füge den Codeblock ein, prüfe die Vorschau und speichere '+(movie?'deinen Film.':'dein Motiv.'))
 const total=base?.scenes?.reduce((a,c)=>a+c.beats,0)
 const opts=$('aiBeats');opts.replaceChildren()
 if(!movie)opts.add(new Option('Frei','0'))
 for(const n of movie?Array.from({length:18},(_,i)=>(i+1)*8):spans32)opts.add(new Option(n+' Schläge',n))
 opts.value=String(movie?total||96:base?.beats||0)
 $('aiChapters').value=String(movie?base?.scenes?.length||0:0)
 $('aiBpm').value=String(base?.bpm||bpm)
 $('aiTransition').value=base?.transition||'fade'
 $('aiInterval').value='60';$('aiClock').value='0'
 if(!editingArt)say('artTitle',live?'Abendshow entwerfen':movie?'Film gestalten':'Motiv hinzufügen')
 $('wish').placeholder=live?'Z. B. vom Dinner zum Eröffnungstanz und dann in den Club':movie?'Z. B. Goldschnitt, dann Polarlichter und zum Schluss unser Name':'Z. B. Nordlichter über einem dunklen Meer, ohne Text'
 refresh32()
 updateIdeas31()
 if(tab==='Custom')controls()
}
function resetBrief32(data=null){
 $('aiMood').value=$('aiMotion').value=$('aiTitle').value=''
 $('aiText').value='auto';colour32=''
 for(const b of $('aiColors').children)b.setAttribute('aria-pressed',String(!b.dataset.palette))
 selectMode32(kindOf32(data),data)
}
function begin32(kind){
 if(blocked31())return
 ideas31()
 if(tab==='Custom')selectMode32(kind)
}
function planFrom32(data){
 const validated=livePlan32(data)
 const taken=new Set([...savedShows,...shows25].map(s=>s.name))
 const initial=validated.name
 for(let i=2;taken.has(validated.name);i++)validated.name=initial+' '+i
 editingShow=null;plan=validated
 $('showName').value=plan.name;$('deleteShow').hidden=true
 say('planTitle','Abendshow prüfen')
 say('planNote','Passe Motive, Reihenfolge und Uhrzeit an. Für den Livebetrieb bleibt das Gerät verbunden. Die Show startet erst, wenn du sie nach dem Speichern startest.')
 choose('Plan')
 status('Entwurf bereit. Prüfe den Ablauf und speichere deine Show.')
}
function setup32(){
 for(const n of showLengths)$('aiInterval').add(new Option(n<60?n+' Sek.':n/60+' Min.',n))
 for(const n of clockIntervals)$('aiClock').add(new Option(n?'Alle '+n+' Min.':'Aus',n))
 for(let i=0;i<=9;i++)$('aiChapters').add(new Option(i?i===1?'1 Szene':i+' Szenen':'Frei',i))
 for(const n of spans32)$('cutBeats').add(new Option(n+' Schläge',n))
 for(const [label,paint] of [['Frei',''],['Gold','#FFEAC0 / #F69E33'],['Polar','#62FFEC / #766BFF'],['Rosé','#FFF1D6 / #FF799D'],['Glut','#FFAF52 / #F23C18']]){
  const b=document.createElement('button'),dot=document.createElement('i')
  b.dataset.palette=paint?label+' '+paint:''
  if(paint){
   dot.style.background='linear-gradient(125deg,'+paint.replace(' / ',',')+')'
   dot.setAttribute('aria-hidden','true');b.append(dot)
  }
  b.append(label)
  b.onclick=()=>{
   colour32=b.dataset.palette
   for(const other of $('aiColors').children)other.setAttribute('aria-pressed',String(other===b))
   refresh32()
  }
  $('aiColors').append(b)
 }
 for(const [key,id] of Object.entries(kinds32))$(id).onclick=()=>{
  if(kind32===key)return
  selectMode32(key,kindOf32(attachment)===key?attachment:null)
 }
 for(const id of ['aiBeats','aiBpm','aiChapters','aiTransition','aiMood','aiMotion','aiText','aiTitle','aiInterval','aiClock','wish'])$(id).oninput=refresh32
 $('aiReset').onclick=()=>{const current=kind32;resetBrief32();if(current!=='art')selectMode32(current)}
 $('aiShow').onclick=()=>begin32('live')
 $('promptAction').onclick=()=>copyPrompt(false)
 $('devFromIdea').onclick=()=>{
  $('devWish').value=ask32(kind32,aiValues32(),null,false,true)
  $('devWish').oninput()
  workshop31(true)
 }
 $('demoArt').onclick=()=>{
  if($('recipe').value.trim()||editingArt)return
  const demo=kind32==='movie'?preset32:kind32==='live'?sampleLive32:north31
  $('recipe').value=JSON.stringify(demo,null,2);importAnswer()
 }
 $('filmNewPrompt').onclick=()=>{
  if(!editMovie32)return
  $('ideas').open=true
  $('recipe').value='';$('wish').value=''
  $('wish').placeholder='Was möchtest du an diesem Film ändern?'
  say('wishHint','Der Prompt enthält den Film mit deinem aktuellen Schnitt.')
  selectMode32('movie',attachment)
  $('wish').focus()
 }
 $('checkFilm').onclick=checkFilm32
 $('cutBeats').onchange=()=>changeChapter32('beats',+$('cutBeats').value)
 $('cutInto').onchange=()=>changeChapter32('transition',$('cutInto').value)
 $('cutEarlier').onclick=()=>changeChapter32('move',-1)
 $('cutLater').onclick=()=>changeChapter32('move',1)
}

// A film can carry a preferred tempo. A temporary dial change on a catalogue
// entry never rewrites its saved recipe or preferences for other motifs.
function localTempo32(){
 if(tab==='Custom'&&attachment?.format===scoreFormat32)return attachment.bpm??bpm
 if(tab==='List'&&motif26(pick)?.score)return scoreDial32??motif26(pick).preferredBpm??bpm
 return bpm
}
function showChapters32(){
 const model=tab==='Custom'&&attachment?.format===scoreFormat32?clip?.master:null
 $('filmCard').hidden=!model
 if(!model){editMovie32=null;return}
 editMovie32=model
 chapter32=Math.min(chapter32,model.chapters.length-1)
 say('filmName',model.name)
 say('filmInfo',model.chapters.length+(model.chapters.length===1?' Szene':' Szenen')+' · '+length32(model.beats,model.bpm)+' · '+model.bpm+' BPM · 9 Plätze')
 say('filmCheck','')
 const rail=$('chapterRail');rail.replaceChildren()
 model.chapters.forEach((c,i)=>{
  const t=(c.start+c.beats*.3)/model.beats
  const b=item((i+1)+' · '+c.name,model.draw(t),'chapter')
  b.setAttribute('aria-label','Szene '+(i+1)+' · '+c.name+' · '+c.beats+' Schläge')
  b.onclick=()=>jump32(i)
  rail.append(b)
 })
 highlight32()
}
function highlight32(){
 const model=editMovie32,c=model.chapters[chapter32]
 Array.from($('chapterRail').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===chapter32)))
 say('chapterInfo','Szene '+(chapter32+1)+' · '+length32(c.beats,model.bpm))
 $('cutBeats').value=String(c.beats)
 for(const el of $('cutBeats').children)el.disabled=model.beats-c.beats+Number(el.value)>144
 $('cutInto').value=attachment.scenes[chapter32].transition||attachment.transition||'fade'
 $('cutEarlier').disabled=chapter32===0
 $('cutLater').disabled=chapter32===model.chapters.length-1
}
function jump32(i){
 if(!editMovie32)return
 chapter32=i
 const n=clip.f.length,c=editMovie32.chapters[i],pos=Math.min(n-1,Math.ceil(n*c.start/editMovie32.beats))
 const now=performance.now()
 epoch=now-clip.d.slice(0,pos).reduce((a,b)=>a+b,0)
 last=-1;paint(now);highlight32()
}
function revise32(data,pos){
 // Replace the draft, never mutate an accepted design, a preset or the library.
 compileScore32(data)
 attachment=data;chapter32=pos;invalidRecipe=false
 $('recipe').value='';clearRecipeNotice31()
 selectMode32('movie',data);render();jump32(pos)
}
function changeChapter32(action,value){
 if(!editMovie32)return
 const scenes=attachment.scenes.slice()
 let pos=chapter32
 if(action==='move'){
  pos+=value
  if(pos<0||pos>=scenes.length)return
  scenes.splice(pos,0,scenes.splice(chapter32,1)[0])
 }else scenes[pos]={...scenes[pos],[action]:value}
 try{revise32({...attachment,scenes},pos)}
 catch(e){say('filmCheck',e.message);highlight32()}
}
async function checkFilm32(){
 if(!editMovie32||loading||panel.busy||transfer)return
 const model=editMovie32
 loading=true;controls();$('help').disabled=true
 const report=msg=>say('filmCheck',msg)
 try{
  let frames=0,bytes=0,n=0,ms=0
  const generator=cinemaParts30(model)
  while(n<model.slots){
   report('Prüfe Teil '+(n+1)+' von '+model.slots+' …')
   await new Promise(resolve=>setTimeout(resolve,0))
   const part=generator.next().value
   frames+=part.f.length;bytes+=part.data.bytes.length;ms+=part.data.duration;n++
  }
  report(n+' Teile · '+frames.toLocaleString('de-DE')+' Bilder · '+Math.ceil(bytes/1000)+' kB · Ø '+(1000*frames/ms).toLocaleString('de-DE',{maximumFractionDigits:1})+' Bilder/s in den Dateien. Nichts gesendet.')
  status('Film berechnet. Die Wiedergabe am Schild bitte nach dem Senden prüfen.')
 }catch(err){report(err.message);status('Der Film konnte nicht berechnet werden.',true)}
 finally{loading=false;$('help').disabled=false;controls()}
}
