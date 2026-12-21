'use strict'
// Render the tour from the same functions as the catalogue. It never uses BLE.
const north31=
{
  "format":"lichtpult-1",
  "name":"Nordlicht",
  "beats":64,
  "palette":["#000000","#181153","#4430B2","#005DCA","#00C5C6","#4DFFBD","#DCFFF0"],
  "vars":{
    "p":"tau*t",
    "welle":"-0.11+0.27*sin(1.4*x+p)+0.09*sin(3.6*x-2*p)",
    "d":"y-welle",
    "falte":"0.5+0.5*cos(11*x-2*p+2.7*sin(2*x+p)-1.4*d)",
    "schleier":"smoothstep(-0.15,0.07,d)*exp(-1.4*max(0,d))",
    "kamm":"exp(-74*d^2)",
    "licht":"0.5+0.5*cos(1.7*x-p+0.5*sin(2*p))",
    "stern":"smoothstep(0.965,1,fract(437.8*sin(12.91*col+78.2*row)))",
    "himmel":"stern*(0.2+0.6*(0.5+0.5*cos(2*p+x*4+row))^4)"
  },
  "light":"max(himmel,(0.58+0.42*licht)*(schleier*(0.14+0.70*falte)+0.56*kamm))"
}

let tourStep31=0,tourModel31,tourAt31=0,tourLast31=-Infinity,tourStill31=false
function blocked31(){
 return !!(panel.busy||connecting||transfer||loading||activeShow||editing())
}
function paintTour31(now,force=false){
 if(!force&&(tourStill31||now-tourLast31<50))return
 tourLast31=now
 const phase=((tourModel31.poster??0)+(now-tourAt31)/((tourModel31.beats||8)*500))%1
 draw($('tourScreen'),tourModel31.draw(phase))
}
function tour31(index){
 const gift=instance26.post==='receiver'
 const pages=[
  [gift?'Für dich, Papa.':'Dein Lichtpult',
   gift?'Schließ das Schild per USB an den Strom an. Der gespeicherte Film läuft auch ohne Handy. Falls das Schild dunkel bleibt, tippe auf „Verbinden“ und „Anzeige einschalten“. Viel Spaß beim Auflegen! – Finn':'Wähle ein Motiv und schau dir die Schleife an. Dafür brauchst du weder ein Schild noch eine Bluetooth-Verbindung.',
   'Das Geschenk-Opening, Techno und weitere Filme findest du unter „?“ → „Opening & Shows“. Eine Vorschau verändert das Schild nicht.'],
  ['Dein erster Wechsel',
   'Öffne Lichtpult am iPhone in Bluefy oder am Computer in Chrome. Wähle dein Motiv, tippe auf „Aufs Schild“ oder „Film aufs Schild“ und wähle dein CoolLEDUX.',
   'Warte auf die Bestätigung. Das neue Motiv ersetzt die Anzeige. Unter „?“ → „Opening & Shows“ holst du den Geschenkfilm zurück. Für eine Live-Abendshow bleibt dein Gerät verbunden und wach.'],
  ['Dein eigenes Motiv',
   'Unter „Motiv hinzufügen“ kannst du mit KI ein Motiv, einen Film oder eine Abendshow gestalten. Beschreibe deine Idee, wähle den Stil und kopiere den fertigen Prompt in Gemini. Füge die Antwort hier ein.',
   'Deine Motive bleiben in diesem Browser. Für neue Funktionen findest du unter „?“ die Anleitung „App weiterentwickeln“.']
 ]
 tourStep31=index
 tourModel31=index===2?compilePixel26(north31):index===1?motif26(21):master30(32,.85,120)
 tourAt31=performance.now()
 if(index===0)tourStill31=paused
 const [title,text,note]=pages[index]
 say('tourHeading',title);say('tourText',text);say('tourNote',note)
 say('tourCaption',tourModel31.name+' · 64 × 16')
 say('tourPause',tourStill31?'Abspielen':'Pause')
 $('tourBack').hidden=index===0
 $('tourIdea').hidden=index!==2||blocked31()
 say('tourNext',index===2?'Lichtpult öffnen':'Weiter')
 openSheet('tour','Rundgang · '+(index+1)+' von 3')
 paintTour31(tourAt31,true)
 $('tourNext').focus();$('sheet').scrollTop=0
 if(gift)save('welcome31',true)
}
function workshop31(fromEditor=false){
 say('devBack',fromEditor?'Zurück zum Editor':'Zurück zur Hilfe')
 $('devBack').onclick=fromEditor?()=>$('sheet').close():help
 openSheet('workshop','App weiterentwickeln')
 $('sheet').scrollTop=0
}
function prepare31(){
 if(blocked31())return
 if($('sheet').open)$('sheet').close()
 // Selecting the film restores its own defaults and leaves other motifs alone.
 selectArt(32);choose('List')
 status(needsGuide()&&iOS?'Öffne Lichtpult in Bluefy und wähle dort „Premiere vorbereiten“.':'Premiere bereit. Voller Upload am Test-Mac ca. 21 s. Er ersetzt die Anzeige.')
}
function ideas31(){
 if(blocked31())return
 if($('sheet').open)$('sheet').close()
 startArt(null);$('ideas').open=true;controls()
}
function setup31(){
 $('tourPause').onclick=()=>{
  tourStill31=!tourStill31
  if(!tourStill31)tourAt31+=performance.now()-tourLast31
  say('tourPause',tourStill31?'Abspielen':'Pause')
 }
 $('restartTour').onclick=()=>tour31(0)
 $('tourBack').onclick=()=>tour31(Math.max(0,tourStep31-1))
 $('tourNext').onclick=()=>tourStep31===2?$('sheet').close():tour31(tourStep31+1)
 $('tourIdea').onclick=$('openIdeas').onclick=ideas31
 $('restoreFilm').onclick=prepare31
 $('present44').onclick=()=>{if(!blocked31()&&!show.active)openQuick40('opening')}
 $('openWorkshop').onclick=()=>workshop31()
 $('devWish').oninput=()=>{say('devResult','');$('devManual').hidden=true}
 $('devCopy').onclick=async()=>{
  const wish=$('devWish').value.trim()||'Ergänze in dist/instance.js das Motiv „Mondsee“ mit silbernem Licht auf tiefblauem Wasser, 64 Schläge, nahtlos und ohne Blitzen.'
  const task='Arbeite nur in meiner eigenen Kopie von LICHTPULT (Vorlage https://github.com/finnflow/LICHTPULT). Lies zuerst CONTRIBUTING.md, FILME.md und TECHNIK.md. '+wish+' Behalte bestehende Motiv-IDs, lokale Sammlungen und das optimierte Bluetooth-Protokoll. Prüfe die Vorschau auf einem schmalen Bildschirm und teste mit node --test tests/test-*.cjs tests/test-mail.mjs. Zeige mir die Änderungen und Testergebnisse. Sende nichts ans Schild und veröffentliche nichts.'
  try{
   await navigator.clipboard.writeText(task)
   say('devResult','Kopiert. Füge den Auftrag in deiner eigenen Projektkopie ein.')
   $('devManual').hidden=true
  }catch{
   $('devManual').hidden=false;$('devManual').value=task;$('devManual').focus();$('devManual').select()
   say('devResult','Kopiere den markierten Auftrag.')
  }
 }
 $('fixCopy').onclick=async()=>{
  const question='Korrigiere bitte deinen letzten Lichtpult-Entwurf. Beim Einlesen meldet die App: '+$('recipeResult').textContent+' Behalte die Idee bei und gib genau einen vollständigen JSON-Codeblock mit der Korrektur zurück.\n'+modeRules32(kind32)
  try{
   await navigator.clipboard.writeText(question)
   say('fixCopy','Kopiert · im selben Chat einfügen')
  }catch{
   $('fixManual').hidden=false;$('fixManual').value=question;$('fixManual').focus();$('fixManual').select()
  }
 }
 $('useCurrent').onclick=()=>{
  if(!template31())return
  const wish=$('wish').value,base=template31(),kind=kind32
  const opts=aiValues32()
  startArt({received:true,data:base});$('wish').value=wish
  if(kind==='movie'&&base.format!==scoreFormat32){
   selectMode32('movie')
   $('aiBeats').value=String(opts.beats);$('aiChapters').value=String(opts.count);$('aiTransition').value=opts.transition;$('aiBpm').value=String(opts.tempo)
  }
  $('aiMood').value=opts.mood;$('aiMotion').value=opts.motion;$('aiTitle').value=opts.title;$('aiText').value=opts.copy
  colour32=opts.paint
  for(const b of $('aiColors').children)b.setAttribute('aria-pressed',String(b.dataset.palette===colour32))
  if(kind32==='movie')say('wishHint','Beschreibe, wie die KI deine Vorlage im Film einsetzen soll.')
  refresh32();controls()
 }
 if(location.hash==='#film')begin32('movie')
 else if(location.hash==='#abendshow')begin32('live')
 else if(['#ki','#gemini'].includes(location.hash))ideas31()
 else if(location.hash==='#werkstatt')workshop31()
 else if(location.hash==='#premiere')prepare31()
 else if(location.hash==='#schnellstart')openQuick40()
 else if(['#gipfel','#szenen'].includes(location.hash))openQuick40(true)
 else if(Object.hasOwn(shows44,location.hash.slice(1)))openQuick40(location.hash.slice(1))
 else if(location.hash==='#lichtspiele'||location.hash==='#lichtschrift')openQuick40(location.hash==='#lichtschrift'?'linie':'welt')
 else if(location.hash==='#panorama')openDirect38('picture')
 else if(location.hash==='#start'||(instance26.post==='receiver'&&!pref('welcome31',false)))tour31(0)
}
function template31(){
 const saved=[...savedArt,...additions].find(r=>r.id===pick)?.data
 if(saved)return saved.gif?null:saved
 return Number.isInteger(pick)?{builtin:pick,name:motif26(pick).name}:null
}
function updateIdeas31(){
 const base=template31(),picked=!!(editingArt||attachment||template34||$('recipe').value.trim())
 $('useCurrent').hidden=picked||!base||kind32==='live'
 if(!picked&&base)say('useCurrent','„'+motif26(pick).name+'“ als Vorlage verwenden')
}

function clearRecipeNotice31(){
 say('recipeResult','')
 $('fixCopy').hidden=$('fixManual').hidden=true
 say('fixCopy','Korrekturanfrage kopieren')
}
