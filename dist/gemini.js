'use strict'
function geminiRules26(){
 return [
  'Du gestaltest LED-Motive für Lichtpult. Liefere genau EIN gültiges JSON-Objekt in einem kopierbaren JSON-Codeblock, ohne Erklärung oder Skript. Verwende genau eines der beiden Formate, Felder nie mischen. Lichtpult berechnet 64 × 16 RGB-Pixel und teilt den Film selbst in bis zu neun Programme. Die Zeit t läuft einmal durch den gesamten Film.',
  'A. Bei Namen, Schriftzügen oder Grüßen verwende dieses Format. Das Beispiel zeigt nur die Struktur.',
  '{"text":"MALODIC","colors":["#FFE7BC","#FF9050"],"effect":"shine","speed":100}',
  'text: 1–40 Zeichen. Wunschnamen in Großbuchstaben, bei Paaren mit ♥. Erlaubt sind A-Z, 0-9, Leerzeichen und & . - + ! ? / ♥ : . Umlaute als AE, OE, UE, ß als SS. Ab 11 Zeichen läuft der Text durch. Keine anderen Emojis.',
  'colors: genau zwei helle Hexfarben als #RRGGBB, Schrift und Akzent. Je Farbe muss ein RGB-Kanal mindestens 120 erreichen.',
  'effect: genau einer der Werte "shine" (Lichtreflex), "stars" (funkelnde Sterne), "wave" (weiche Welle) oder "laser" (Laserfächer). speed: ganze Zahl von 60 (ruhig) bis 150 (schnell), 100 ist normal.',
  'B. Bei Anfragen ohne Schrift verwende für frei programmierte Animationen dieses Format. Erfinde ein eigenes Motiv passend zum Wunsch.',
  '{"format":"lichtpult-1","name":"Echo","beats":8,"palette":["#000000","#143DA6","#20DBFF","#FFFFFF"],"vars":{"p":"tau*t","d":"hypot(x-1.6*sin(p),y)"},"light":"exp(-74*(d-0.61-0.16*cos(2*p))^2)"}',
  'name ist nur der Titel (1–32 Zeichen). beats ist 8, 16, 32, 48, 64, 96, 128 oder 144. Für längere Filme nutze 64 bis 144 Schläge und gestalte mehrere Phasen mit fließenden Übergängen. palette ist eine Liste von 2 bis 8 #RRGGBB-Farben. Starte mit Schwarz. light ist eine Formel als Zeichenkette, die pro Pixel einen Wert von 0 bis 1 für den Verlauf durch die Palette ergibt.',
  't läuft von 0 bis 1. Für einen nahtlosen Loop nutze ganze Vielfache von tau*t. col=0..63, row=0..15, x=(col-31.5)/8, y=(7.5-row)/8, r=hypot(x,y), a=atan2(y,x), pi, tau=2*pi. Nutze die volle Breite, klare Kontraste, dunkle Flächen, weiche Linien mit exp(-60*d^2). Kein schnelles Blitzen.',
  'vars: maximal 12 Hilfsformeln als Strings in Definitionsreihenfolge. Kurze Namen aus Kleinbuchstaben, Ziffern und _, beginnend mit Buchstaben. Niemals Koordinaten, Konstanten oder Funktionen überschreiben.',
  'Pro Formel höchstens 600 Zeichen, zusammen höchstens 3200 und 160 Rechenoperationen. Nur Zahlen, Dezimalpunkt, Klammern, + - * / ^ und diese Funktionen: sin,cos,abs,sqrt,exp,log,floor,ceil,round,fract (je 1 Argument), min,max,pow,atan2,hypot,mod (je 2), clamp(x,lo,hi),mix(a,b,f),smoothstep(lo,hi,x). Keine Schleifen, Vergleiche, Math., Arrays in Formeln oder implizite Multiplikation. Prüfe alle Variablen und Klammern.',
  'Wichtig: Sichtbereich x von -3.94 bis 3.94 und y von -0.94 bis 0.94. Halte das Hauptmotiv IMMER vollständig im Bild. Beispiel für einen schwebenden Ring: Radius 0.55, Zentrum cx=2.6*sin(p), cy=0.2*cos(2*p), p=tau*t. Kein halber Umlauf. In JEDEM Bild leuchtende Akzente, Hintergrund deutlich dunkler.',
  'Projektwissen, falls abrufbar: https://github.com/finnflow/LICHTPULT/blob/main/KI.md . Alle Regeln stehen bereits oben.'
 ].join('\n')
}
function geminiPrompt(idea,base){
 if(base?.builtin!=null){
  const id=base.builtin,src=id===32?'opus30':motifs[id].source||(id<5?'art':id===6||id===8?'kinetic24':id<10?'club24':id===10?'time25':id===11?'event23':id===12?'cathedral23':id===13?'mercury23':id<16?'wedding':id===16?'toast':'beats')
  return geminiRules26()+'\nReferenz: '+base.name+' ('+(motifs[id].detail||base.note||'64 × 16 LED-Animation')+'). Quellcode: https://github.com/finnflow/LICHTPULT/blob/main/dist/'+src+'.js . Filmschnitt und Zeitachse stehen in https://github.com/finnflow/LICHTPULT/blob/main/FILME.md . Erstelle eine eigene Interpretation als lichtpult-1 mit diesen Änderungen: '+idea.trim()
 }
 return geminiRules26()+(base?'\nBearbeite diese Vorlage und erhalte alle nicht betroffenen Eigenschaften: '+JSON.stringify(base):'')+
  '\nMein Wunsch: '+(idea.trim()||'Überrasche mich mit einem eleganten, fließenden Motiv zu Melodic Techno ohne Schrift.')
}
function geminiSetup26(){
 return 'Erstelle einen persönlichen Skill namens lichtpult. Verwende ihn nur für Lichtpult-Motivwünsche. Speichere die folgenden Regeln für spätere Anfragen. Bestätige jetzt nur die Einrichtung.\n\n'+geminiRules26()
}
const effectLabels={shine:'Lichtreflex',stars:'Sterne',laser:'Laserfächer',wave:'Lichtwelle'}
function parseRecipe26(data){
 const input=data.trim().replace(/[\u200b\ufeff]/g,'')
 if(!input)throw Error('Füge hier die Antwort der KI ein.')
 if(input.length>30000)throw Error('Kopiere nur die Antwort mit den geschweiften Klammern.')
 if(input.includes('Mein Wunsch:')&&input.includes('Das Beispiel zeigt'))throw Error('Das ist die Vorlage. Kopiere die Antwort der KI.')
 const start=input.indexOf('{'),end=input.lastIndexOf('}')
 let v
 try{
  if(start<0||end<=start)throw Error()
  v=JSON.parse(input.slice(start,end+1).replace(/[“”„]/g,'"'))
 }catch{throw Error('Kopiere eine vollständige Antwort von { bis } aus deinem Chat.')}
 return v
}
function readRecipe26(data){
 const result=parseRecipe26(data)
 if(result?.format==='lichtpult-show-1'){compileScore32(result);return result}
 if(result?.format==='lichtpult-live-1'){livePlan32(result);return result}
 if(JSON.stringify(result).length>5000)throw Error('Das Motiv ist zu lang. Bitte die KI um einen kürzeren Entwurf.')
 if(result?.format==='lichtpult-1')return result
 if(result?.format)throw Error('Erlaubt sind lichtpult-1, lichtpult-show-1 oder lichtpult-live-1.')
 return design26(data)
}
function design26(data){
 const v=parseRecipe26(data)
 if(typeof v?.text!=='string')throw Error('In der Antwort fehlt der Schriftzug „text“.')
 if(!Array.isArray(v.colors)||v.colors.length!==2)throw Error('Es fehlen zwei Farben unter „colors“. Bitte die KI um zwei helle Hexfarben.')
 const colors=v.colors.map(c=>{
  const hex=typeof c==='string'?c.trim().replace(/^#/,''):''
  if(!/^[a-f0-9]{6}$/i.test(hex)||Math.max(...rgb('#'+hex))<120)throw Error('Eine Farbe ist ungültig oder zu dunkel. Bitte die KI um zwei helle Hexfarben.')
  return '#'+hex.toLowerCase()
 })
 const effect=String(v.effect??'shine').trim().toLowerCase()
 if(!Object.prototype.hasOwnProperty.call(effectLabels,effect))throw Error('Für „effect“ sind nur shine, stars, wave und laser möglich.')
 const speed=v.speed??100
 if(!['number','string'].includes(typeof speed)||!/^\d{1,3}$/.test(String(speed).trim()))throw Error('Das Tempo „speed“ muss eine ganze Zahl sein.')
 return {text:label26(v.text),colors,effect,speed:Math.max(60,Math.min(150,Number(speed)))}
}
