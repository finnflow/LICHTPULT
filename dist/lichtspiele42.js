'use strict'
// The sign can play up to nine chapters. Decode directly
// from the device GIF so the preview shows the palette that goes to the sign.
const chapters42=[
 ['Durchblick','Durch die Iris geht es in einen Straßentunnel. Hinter der letzten Kurve geht die Sonne auf.',37],
 ['Hafenlichter','Feuerwerk über den Dächern am Hafen. Zwei Menschen teilen sich einen roten Schirm.',89],
 ['Schwerkraft','Eine Kugel überträgt den Schwung. Über dem Spiegelboden dreht sich ein Chromwürfel.',212],
 ['Sonnenring','Der Mond verdeckt die Sonne. Ein Astronaut treibt über der Erde.',80],
 ['Kilimandscharo','Mit Stirnlampen über den Grat, dann zu zweit am Uhuru Peak.',112],
 ['Mondwald','Die Eule folgt den Glühwürmchen. Ein Fuchs springt über den Bach.',234],
 ['Entfaltung','Ein Schmetterling öffnet die Flügel. Eine Blüte aus Messing dreht sich auf.',235],
 ['Tiefenrausch','Die beiden Koi ziehen ihre Bahnen. Draußen auf dem Meer springt ein Wal.',43],
 ['Auf Band','Die Spulen drehen sich. Lichtpunkte setzen sich zu MALODIC zusammen.',236]
]
const signs43=[
 ['Herzschlag','Zwei Pulslinien, Herzen, eine Acht und zwei Ringe.',264],
 ['Safari','Von der Savanne bis zum Kilimandscharo.',270],
 ['Seewind','Segel, Delfin, Leuchtturm und Walflosse.',107],
 ['Soundcheck','Lautsprecher, Synthesizer, Kopfhörer und Bandmaschine.',422],
 ['Flugpost','Eine Nachricht geht auf Reisen.',108],
 ['Sternwarte','Die Reise führt bis ins All.',263],
 ['Nachtzug','Die letzten Lichter einer Fahrt durch die Nacht.',267],
 ['Tanzfläche','Drehungen und Wellen aus Licht.',425],
 ['Zugabe','Ein letzter Gruß von MALODIC.',587]
]
const shows44={
 opening:{name:'Opening',size:200,cut:[0,1,2,4,6,7,8],note:'Durch das O von MALODIC zum Kilimandscharo. Dann ans Netz, ans DJ-Pult und zum Dank an Papa.',items:[
  ['Auftakt','MALODIC im Takt, dann startet der Flug.',45],
  ['Sternenflug','Über den Rumpf zu den Triebwerken und in den Warp.',103],
  ['Aufbruch','Durch das O von MALODIC zu den beiden Wanderern.',84],
  ['Am Kibo','Mit Stirnlampen über den Grat in den Morgen.',118],
  ['Uhuru Peak','Zusammen auf 5.895 Metern.',101],
  ['Volleyball','Zwei Spieler am Netz in der Abendsonne.',36],
  ['Disc-Wurf','Brille im Streiflicht, zwei Plattenspieler und eine fliegende Platte.',98],
  ['Einschlag','Aus der Plattenmitte entsteht MALODIC.',31],
  ['Für Papa','DANKE PAPA in Gold und ein Herz.',140]
 ]},
 techno:{name:'Techno',size:192,cut:[3,5,6,7],note:'36 Takte im 4/4-Takt. Bei 128 BPM trifft die Platte nach 45 Sekunden auf den Drop. Keine automatische Musikerkennung.',items:[
  ['Puls','Vier Schläge pro Takt und kurze Antworten aus Licht.',11],
  ['Bass','Eine Membran schwingt mit jedem Kick.',73],
  ['Sequenz','64 Noten laufen als Sechzehntel durchs Licht.',80],
  ['Prisma','Ein Kristall bricht den Lichtstrahl.',89],
  ['Schwerelos','Eine Melodie zeichnet helle Bahnen in die Pause.',96],
  ['Disc-Wurf','Der DJ greift in den Aufbau und wirft die Platte nach vorn.',102],
  ['Drop','MALODIC erscheint Buchstabe für Buchstabe. Dann zieht der Warp die Sterne in die Länge.',28],
  ['Groove','Spiegelungen wandern im Takt.',111],
  ['Finale','Der letzte Puls geht zurück in den Anfang.',165]
 ]},
 persoenlich:{name:'Zu zweit',size:200,cut:[0,1,2,3,5],note:'Eine gemeinsame Wanderung, der Gipfel des Kilimandscharo, Volleyball am Abend und ein Gruß an Papa.',items:[
  ['Wandertag','Zwei Wanderer unterwegs.',71],
  ['Am Kibo','Mit Stirnlampen über den Grat in den Morgen.',118],
  ['Uhuru Peak','Zusammen auf 5.895 Metern.',101],
  ['Volleyball','Zwei Spieler am Netz in der Abendsonne.',36],
  ['Am Pult','Die Platte fliegt direkt auf uns zu.',90],
  ['Für Papa','Ein Dankeschön in Gold und ein Herz.',140]
 ]},
 hochzeit:{name:'Hochzeit',size:200,cut:[0,1,3],note:'Gold und Rosé für die Feier. Die vier Szenen gehen ineinander über und beginnen nach 32 Sekunden von vorn.',items:[
  ['Trauringe','Zwei Ringe treffen sich.',105],['Erster Tanz','Ein Paar dreht sich im Licht.',88],
  ['Schwanensee','Zwei Schwäne formen ein Herz.',120],['Feuerwerk','Funken über einem leuchtenden Herz.',104]
 ]}
}
const tempos44=[120,124,126,128,130,132,136,140]
function info44(pen){
 if(pen===false)return {name:'Kino',size:320,cut:[4,5,8],items:chapters42}
 if(pen===true)return {name:'Lichtschrift',size:640,cut:[1,2,8],items:signs43}
 if(typeof pen!=='string'||!Object.hasOwn(shows44,pen))throw Error('Unbekanntes Programm.')
 return shows44[pen]
}
// Native GIF delay units are centiseconds. Accumulate from beat zero and
// round the absolute boundary, including the slot number at variable BPM.
function start44(pen,tick,i){
 return pen==='techno'?Math.round(500*i/tick)*10:i*(typeof pen==='boolean'?tick*10:40)
}

const reels42=new Map()
function readReel42(id,pen=false,tick=pen==='techno'?128:5,slot=0){
 const {size:frames,items}=info44(pen)
 if(!Number.isInteger(id)||id<0||id>=items.length||!Number.isInteger(slot)||slot<0||slot>=9||
   !(pen==='techno'?tempos44:[3,4,5]).includes(tick))throw Error('Unbekanntes Kapitel oder Tempo.')
 const first=frames*slot,origin=start44(pen,tick,first)
 const d=Array.from({length:frames},(_,i)=>start44(pen,tick,first+i+1)-start44(pen,tick,first+i))
 const key=[pen,id,typeof pen==='boolean'||pen==='techno'?tick:0,pen==='techno'&&96000%tick?slot:0].join('/')
 if(reels42.has(key))return reels42.get(key)
 const table=typeof pen==='boolean'?(pen?sourceSigns43:sourceReels42):sourceGifts44[pen]
 const [size,body]=table[id],bin=atob(body),n=bin.length
 if(!n||n+36!==size||size>80000||bin.charCodeAt(n-1)!==59)throw Error('Das Kapitel ist unvollständig.')
 const gif=new Uint8Array(n)
 for(let i=0;i<n;i++)gif[i]=bin.charCodeAt(i)
 const reader=new GifReader(gif)
 if(reader.width!==64||reader.height!==16||reader.numFrames()!==frames)throw Error('Dieses Kapitel hat das falsche Format.')
 for(let i=0;i<frames;i++){
  const h=reader.frameInfo(i)
  if(h.width!==64||h.height!==16||h.x||h.y||h.interlaced||h.has_local_palette||h.delay!==5||
    h.disposal!==1||!i&&h.transparent_index!==null)throw Error('Bild oder Zeitangabe ungültig.')
  // Our compiler always writes a graphic control extension directly before
  // the image descriptor. Require that layout before adjusting the delay.
  const k=h.data_offset-18
  if(k<0||gif[k]!==33||gif[k+1]!==249||gif[k+2]!==4||gif[k+4]!==5||gif[k+5]!==0||
   gif[k+7]!==0||gif[k+8]!==44)throw Error('Unbekannter Zeitblock.')
  gif[k+4]=d[i]/10
 }
 const bytes=nativeBytes(12,[0,0,0,0,0,0,0,64,0,16,n>>>24,n>>>16&255,n>>>8&255,n&255,...gif])
 const duration=start44(pen,tick,first+frames)-origin
 const result={shot:{name:items[id][0],manual:true,cycle:duration},d,
  data:{bytes,gif,frames,duration,colors:reader.frameInfo(0).palette_size,delta:false,lossy:pen!==true,transparent36:true,show42:true}}
 // Keep the last working set. Changing tempo must not grow the cache forever.
 if(reels42.size>=18)reels42.delete(reels42.keys().next().value)
 reels42.set(key,result)
 return result
}
function listReels42(ids,pen=false,tick=pen==='techno'?128:5){
 if(!Array.isArray(ids)||ids.length===0||ids.length>9||new Set(ids).size!==ids.length)
  throw Error('Bitte ein bis neun verschiedene Kapitel wählen.')
 return Array.from(ids,(id,slot)=>readReel42(id,pen,tick,slot))
}

// An arrangement only references immutable programmes. Reordering leaves
// picture data and programme IDs unchanged.
const catalog42=q=>info44(q.pen42).items
const count42=q=>info44(q.pen42).size
const running42=q=>q.cut42===2?q.order42:q.cut42===1?info44(q.pen42).cut:catalog42(q).map((_,i)=>i)
const tick44=q=>q.pen42==='techno'?q.bpm44:q.tick42
const boundary44=(q,i)=>start44(q.pen42,tick44(q),i)
function frame44(q,ms){
 let lo=0,hi=count42(q)*running42(q).length
 const time=ms%boundary44(q,hi)
 while(lo+1<hi){
  const k=(lo+hi)>>1
  if(boundary44(q,k)<=time)lo=k
  else hi=k
 }
 return lo
}
function active42(q){return q&&q===quick40&&q.welt&&!blocked31()&&!show.active}
function clock42(ms){
 const sec=Math.floor(ms/1000)
 return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
function controls42(q,busy){
 for(const id of ['spiele42','gesamt42','kurz42','mix42','zurueck42','typ42','tempo42','bpm44','paar44','opening44'])$(id).disabled=busy
 for(const tile of q.tiles42||[])tile.disabled=busy
 const none=q.welt&&!running42(q).length
 for(const id of ['zeit42','senden42','leeren42'])$(id).disabled=busy||none
 $('pause40').disabled=busy||none
}
// Display exactly the GIF colours, including transparency. Only retain one
// composite and one reader while playing. Posters never decode a whole reel.
function pixels42(q,id,i){
 let c=q.display42
 if(!c||id!==c.id||c.pen!==q.pen42||i<c.frame){
  const reader=new GifReader(readReel42(id,q.pen42).data.gif)
  c=q.display42={reader,id,pen:q.pen42,frame:-1,rgba:new Uint8ClampedArray(4096),rgb:new Uint8ClampedArray(3072)}
 }
 while(c.frame<i)c.reader.decodeAndBlitFrameRGBA(++c.frame,c.rgba)
 for(let j=0,k=0;j<4096;j+=4){
  c.rgb[k++]=c.rgba[j];c.rgb[k++]=c.rgba[j+1];c.rgb[k++]=c.rgba[j+2]
 }
 return c.rgb
}
function draw42(q,ms){
 const order=running42(q)
 if(!order.length)return
 const size=count42(q),total=size*order.length,frame=frame44(q,ms)
 if(q.now42===frame)return
 const pos=Math.floor(frame/size),id=order[pos],[name,about]=catalog42(q)[id]
 if(q.now42<0||Math.floor(q.now42/size)!==pos){
  say('now41',(pos+1)+' / '+order.length+' · '+name)
  $('leinwand42').setAttribute('aria-label',name+' · '+about)
  for(const [j,tile] of q.tiles42.entries())tile.setAttribute('aria-current',j===id?'true':'false')
 }
 q.now42=frame
 draw($('leinwand42'),pixels42(q,id,frame%size))
 $('zeit42').value=String(frame)
 const stamp=clock42(boundary44(q,frame))+' / '+clock42(boundary44(q,total))
 say('lauf42',stamp)
 $('zeit42').setAttribute('aria-valuetext',name+' · '+stamp)
}
function jump42(q,frame=0){
 q.now42=-1;q.held=boundary44(q,frame);q.start=performance.now()-q.held;q.last=-Infinity
 draw42(q,q.held)
}
function change42(q,target){
 const order=running42(q),n=order.length,size=count42(q),duration=boundary44(q,size*n)
 const custom=q.cut42===2,seconds=Number((duration/1000).toFixed(1)).toLocaleString('de-DE')
 for(const [i,id] of ['gesamt42','kurz42','mix42'].entries())$(id).setAttribute('aria-pressed',String(i===q.cut42))
 $('leeren42').hidden=!custom
 const chapters=catalog42(q)
 for(const [id,tile] of q.tiles42.entries()){
  const pos=order.indexOf(id),selected=pos>=0&&q.cut42>0
  tile.setAttribute('aria-pressed',String(selected))
  tile.setAttribute('aria-label',chapters[id][0]+(custom?(selected?' · Platz '+(pos+1)+' entfernen':' hinzufügen'):
     pos>=0?' ab '+clock42(boundary44(q,pos*size)):' im ganzen Programm öffnen'))
  const mark=tile.children[2]
  mark.hidden=!selected;mark.textContent=selected?String(pos+1):''
 }
 $('zeit42').max=String(Math.max(0,n*size-1))
 const note=q.pen42==='techno'?'36 Takte · Drop nach '+(boundary44(q,6*size)/1000).toLocaleString('de-DE',{maximumFractionDigits:2})+' s. Festes Tempo ohne automatische Musikerkennung.':info44(q.pen42).note
 say('folge42',!q.cut42?note||'Tippe ein Kapitel für die Vorschau an. Unter „Eigene Folge“ kannst du auch ein Solo wählen.':
  !n?'Tippe die Kapitel in der gewünschten Reihenfolge an. Ein zweiter Tipp entfernt sie.':
  order.map(id=>chapters[id][0]).join(' → '))
 say('senden42',iOS&&needsGuide()?guideLabel():!n?'Kapitel auswählen':
  (!q.cut42?(q.pen42===false?'Film':info44(q.pen42).name):n===1?'Solo':'Folge')+' senden · '+seconds+' s')
 if(!n){
  q.now42=-1
  say('now41','Eigene Folge · 0 von '+chapters.length)
  say('lauf42','0:00 / 0:00')
  $('zeit42').value='0'
  $('zeit42').setAttribute('aria-valuetext','Kein Kapitel gewählt')
  $('leinwand42').setAttribute('aria-label','Noch kein Kapitel gewählt')
  draw($('leinwand42'),new Uint8ClampedArray(3072))
  for(const tile of q.tiles42)tile.setAttribute('aria-current','false')
 }else{
  const position=Math.max(0,order.indexOf(target))
  jump42(q,position*size+(q.still?chapters[order[position]][2]:0))
 }
 controls42(q,false)
}
function open42(q){
 if(!q.tiles42||q.made42!==q.pen42){
  q.pen42??=false;q.made42=q.pen42
  q.tick42??=5
  q.tiles42=[];q.order42=[];q.cut42=0
  q.bpm44??=128
  const p=q.pen42
  $('typ42').value=typeof p==='string'?p:p?'linie':'film'
  $('tempo42').hidden=typeof p==='string'
  $('bpm44').hidden=p!=='techno'
  $('bpm44').value=String(q.bpm44)
  $('fest44').hidden=typeof p!=='string'||p==='techno'
  say('fest44',p==='opening'?'120 BPM · 85 %':'25 fps · 85 %')
  $('paar44').hidden=p!=='techno'&&p!=='opening'
  $('opening44').hidden=p==='opening'
  $('zurueck42').hidden=typeof p==='string'
  say('gesamt42',({9:'Alle neun',6:'Alle sechs',4:'Alle vier'})[catalog42(q).length])
  $('tempo42').value=String(q.tick42)
  $('bilder42').replaceChildren()
  catalog42(q).forEach(([name,description,poster],id)=>{
   const tile=item(name,pixels42(q,id,poster),'pad40')
   tile.title=description
   const mark=document.createElement('small')
   mark.setAttribute('aria-hidden','true')
   tile.append(mark)
   tile.onclick=()=>{
    if(!active42(q)||q.tiles42[id]!==tile)return
    if(q.cut42<2){
     const idx=running42(q).indexOf(id)
     if(idx<0){q.cut42=0;return change42(q,id)}
     return jump42(q,idx*count42(q)+(q.still?poster:6))
    }
    const pos=q.order42.indexOf(id)
    if(pos<0)q.order42.push(id)
    else q.order42.splice(pos,1)
    change42(q,id)
   }
   $('bilder42').append(tile)
   q.tiles42.push(tile)
  })
 }
 change42(q)
}
function setup42(){
 $('spiele42').onclick=()=>quickPage41(quick40?.pen42===true?'linie':quick40?.pen42===false?'welt':quick40?.pen42??'opening')
 $('typ42').onchange=()=>{
  const q=quick40
  if(!active42(q))return
  const k=$('typ42').value
  if(!['linie','film'].includes(k)&&!Object.hasOwn(shows44,k))return
  q.pen42=k==='linie'?true:k==='film'?false:k
  open42(q)
 }
 $('opening44').onclick=()=>{
  if(!active42(quick40))return
  quick40.pen42='opening'
  quick40.made42=null
  open42(quick40)
  $('sheet').scrollTop=0
 }
 $('paar44').onclick=()=>{
  const q=quick40
  if(!active42(q)||!['techno','opening'].includes(q.pen42))return
  q.order42=q.pen42==='opening'?[6,7]:[5,6]
  q.cut42=2
  change42(q)
 }
 $('bpm44').onchange=()=>{
  const q=quick40,bpm=Number($('bpm44').value)
  if(!active42(q)||q.pen42!=='techno'||!tempos44.includes(bpm))return
  const i=q.now42
  q.bpm44=bpm;change42(q)
  if(i>=0)jump42(q,i)
 }
 $('tempo42').onchange=()=>{
  const q=quick40,tick=Number($('tempo42').value)
  if(!active42(q)||typeof q.pen42!=='boolean'||![3,4,5].includes(tick))return
  const frame=q.now42
  q.tick42=tick
  change42(q)
  if(frame>=0)jump42(q,frame)
 }
 for(const [i,id] of ['gesamt42','kurz42','mix42'].entries())$(id).onclick=()=>{
  const q=quick40
  if(!active42(q))return
  q.cut42=i
  change42(q)
 }
 $('leeren42').onclick=()=>{
  const q=quick40
  if(!active42(q)||q.cut42!==2)return
  q.order42=[];change42(q)
 }
 $('zeit42').oninput=()=>{
  const q=quick40
  if(!active42(q))return
  const i=Number($('zeit42').value)
  if(!Number.isInteger(i)||i<0||i>=count42(q)*running42(q).length)return
  q.still=true;say('pause40','Abspielen')
  jump42(q,i)
 }
 $('senden42').onclick=()=>sendQuick40('welt')
 $('zurueck42').onclick=()=>sendQuick40('zurueck')
}
