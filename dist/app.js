'use strict'
const $=id=>document.getElementById(id)
const say=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v}
const librarySnapshot=new Map()
const pref=(key,defaultValue)=>{
 try{
  const raw=localStorage.getItem('malodic-'+key)
  if(key==='art'||key==='shows')librarySnapshot.set(key,raw)
  return JSON.parse(raw)??defaultValue
 }catch{return defaultValue}
}
function save(key,value){
 try{localStorage.setItem('malodic-'+key,JSON.stringify(value));return true}catch{return false}
}
// A show references local motifs. Check both lists before replacing either one.
function currentLibrary(report){
 try{
  if(librarySnapshot.size===2&&[...librarySnapshot].every(([key,raw])=>localStorage.getItem('malodic-'+key)===raw))return true
 }catch{}
 report('Motive oder Shows haben sich geändert. Nichts überschrieben. Bitte Lichtpult neu laden.',true)
 return false
}
function saveList(key,value,report=status){
 if(!currentLibrary(report))return false
 try{
  const raw=JSON.stringify(value)
  localStorage.setItem('malodic-'+key,raw)
  librarySnapshot.set(key,raw)
  return true
 }catch{report('Speichern fehlgeschlagen. Prüfe den freien Speicher in diesem Browser.',true);return false}
}
const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)
const needsGuide=()=>!navigator.bluetooth?.requestDevice||!window.isSecureContext
const guideLabel=()=>iOS&&needsGuide()?'In Bluefy öffnen':'Aufs Schild'
const brandURL=location.protocol==='file:'?'https://malodic.finnjona.chatgpt.site':location.origin+location.pathname
document.querySelector('.copyLine span').textContent=brandURL.replace(/^https?:\/\//,'')
$('openBluefy').href='bluefy://open?url='+brandURL.replace(/^https?:\/\//,'')
if(instance26.label){
 document.title='Lichtpult · '+instance26.label
 document.querySelector('.brand').lastChild.textContent='Lichtpult · '+instance26.label
}
const panel=createPanel26(connection)
const show=createShow26(panel,showUpdate)
const savedArt=library26(pref('art',[]))
const additions=library26(instance26.art)
const previous=pref('playlist',null)
let savedShows=pref('shows',previous?[playlist26(previous)]:[])
savedShows=(Array.isArray(savedShows)?savedShows:[]).filter(s=>Array.isArray(s?.picks)&&s.picks.filter(motif26).length>=2).map(playlist26)
let startPick=pref('start',32)
if(!motif26(startPick))startPick=32
let pick=startPick,tab='List',mode=shows25[0],long=!!motif26(startPick).long,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function selectArt(id){scoreDial32=null;resetPremiere36();pick=id;long=!!motif26(id)?.long}
let power=Math.max(.2,Math.min(1,Number(pref('power',.85))||.85))
let bpm=Math.max(96,Math.min(150,Math.round(Number(pref('tempo',120))||120)))
// Keep the gift cut independent of the last dimmer and tempo choices.
// Changing either value can produce nine different programme starts.
const original36={power:.85,bpm:120}
let premiere36={...original36}
// A GIF decoder on one panel cannot vouch for a second sign. Re-check
// visually on each connection. Never change the stored master or preview.
let compactLink36=false,probeReady36=false
const encodings36=new WeakMap()
function encode36(c){
 if(!compactLink36||!panel.connected)return c
 if(!encodings36.has(c))encodings36.set(c,transparent36(c))
 return encodings36.get(c)
}
function compactControls36(locked){
 if(!panel.connected)compactLink36=probeReady36=false
 $('compactLink36').hidden=!panel.connected
 say('compactSummary36',compactLink36?'Kompaktere Bilddaten · aktiv':'Kompaktere Bilddaten testen')
 $('compactHint36').hidden=$('probe36').hidden=compactLink36
 $('compactOn36').hidden=!compactLink36
 $('probeChoice36').hidden=!probeReady36||compactLink36
 $('probe36').disabled=$('enableCompact36').disabled=$('disableCompact36').disabled=locked||!panel.connected
}
function resetPremiere36(){premiere36={...original36}}
const inPremiere36=()=>tab==='List'&&!!motif26(pick)?.premiere
const changed36=()=>inPremiere36()&&(premiere36.power!==original36.power||premiere36.bpm!==original36.bpm)
const viewPower36=()=>inPremiere36()?premiere36.power:power
const viewTempo36=()=>inPremiere36()?premiere36.bpm:localTempo32()
let colors=tones[0].slice(1),speed=100,effect='shine',attachment=null,loading=false
let clip=null,epoch=0,last=-1,view=[],activeShow=null,connecting=false,transfer=false
let taps=[],adjusting='',pendingPaint=0
const tiles=new Map(),modeButtons=new Map(),candidates=new Map()
// Keep legacy IDs resolvable for old playlists and mail, out of the film catalogue.
const singles34=[
 ['MALODIC',[0,33,34,35]],['Tanzfläche',[21,20,17,18]],['Hochzeit',[14,31,15,16]],
 ['Zum Beat',[4,7,10,8,6,5,19,3,9]],['Party',[22,23,24,25]],
 ['Weihnachten',[26,27,28,29,30]],['Archiv',[1,2]]]
const baseGroups=[['Premiere',[32]],...singles34]
function visualFrame(i){return clip.master?still30(clip,i):view[i]}
function activeMaster(){
 return tab==='Shows'&&$('cinema').checked&&!$('cinemaRow').hidden?fixedMaster30(mode,power,bpm):null
}
function groups(){
 const own=savedArt.map(item=>item.id)
 const result=baseGroups.slice()
 if(additions.length)result.splice(1,0,['Für '+instance26.label,additions.map(item=>item.id)])
 if(own.length)result.splice(1,0,['Meine Motive',own])
 return result
}
const hasShow=()=>tab==='Shows'||tab==='Plan'
const editing=()=>tab==='Plan'||tab==='Custom'
const selectedShow=()=>tab==='Plan'?plan:mode
let plan,editingShow=null,editingArt=null,inspect,draft=[],invalidRecipe=false
function status(msg,bad=false){
 $('back39').hidden=true
 say('status',msg);$('status').classList.toggle('error',bad)
}
function defaultHint(){
 if(tab==='Plan')return status(plan.picks.length<2?'Wähle mindestens zwei Motive.':'Start mit „'+motif26(plan.picks[0]).name+'“')
 if(!clip)return
 if(tab==='Custom')return status('Das Motiv wird nur in diesem Browser gespeichert.')
 if(clip.master?.score)return status('Der Film nutzt alle neun Plätze und läuft nach dem Speichern ohne Handy.')
 if(clip.master&&inPremiere36())return status(changed36()?'Bei geändertem Tempo oder Licht muss das Schild den Film eventuell neu laden.':'Läuft ohne Handy. Voller Upload am Test-Mac ca. 21 s.')
 if(clip.master)return status(clip.master.feature?'Der Film läuft nach dem Speichern ohne Handy.':'Das Schild wiederholt die Animation selbstständig.')
 if(tab==='List'&&clip.data.bytes)status((film26(pick)?'Film':'Einzelmotiv')+' · '+Math.ceil(clip.data.bytes.length/1000)+' kB · '+(clip.data.duration/1000).toLocaleString('de-DE',{maximumFractionDigits:1})+' s pro Runde')
 else if(tab==='Shows')status('Lichtpult während der Show geöffnet lassen.')
 else if(iOS&&needsGuide())status('Zum Senden brauchst du Bluefy auf deinem iPhone.')
 else if(panel.connected&&panel.confirmed)status('Zuletzt vom Schild bestätigt · '+panel.confirmed)
 else if(panel.connected)status('Das neue Motiv ersetzt die Anzeige auf dem Schild.')
 else if(panel.selected)status('Beim Senden wird dein Schild neu verbunden.')
 else status('Beim ersten Senden dein CoolLEDUX auswählen.')
}
function paint(now){
 if(!clip)return
 let t=Math.max(0,now-epoch)%clip.data.duration,i=0
 while(i<clip.d.length-1&&t>=clip.d[i])t-=clip.d[i++]
 if(last!==i){draw($('screen'),visualFrame(i));last=i}
}
function playback(now){
 if($('sheet').open&&!$('quick40').hidden)paintQuick40(now)
 else if($('sheet').open&&!$('direct38').hidden)paintDirect38(now)
 else if($('sheet').open&&!$('splice37').hidden)animateInsert37(now)
 else if($('sheet').open&&!$('tour').hidden)paintTour31(now)
 else if(adjusting)drawSample(now)
 else if(!paused)paint(now)
 requestAnimationFrame(playback)
}
function pauseLabel(){
 $('pause').setAttribute('aria-label',paused?'Vorschau abspielen':'Vorschau pausieren')
 $('playIcon').setAttribute('d',paused?'M7 4L19 12 7 20Z':'M8 5v14M16 5v14')
}
$('pause').onclick=()=>{
 paused=!paused
 if(!paused&&clip)epoch=performance.now()-clip.d.slice(0,Math.max(0,last)).reduce((a,b)=>a+b,0)
 pauseLabel()
}
function display(c){
 clip=c;view=c.master?c.f:previewFrames(c);last=-1;epoch=performance.now()
 preload34(c.master)
 say('title',c.shot.name)
 if(paused&&motif26(c.shot.pick)?.phase){last=Math.min(25,c.f.length-1);draw($('screen'),visualFrame(last))}
 else paint(epoch)
}
function controls(){
 const on=!!activeShow,locked=panel.busy||connecting||transfer||loading
 $('back39').disabled=on||locked
 $('choose').inert=locked
 $('choose').hidden=on;$('running').hidden=!on
 $('tools').hidden=on;$('primaryRow').hidden=on;$('liveRow').hidden=!on
 $('link').disabled=$('post').disabled=on||locked
 $('clearDisplay').hidden=!panel.connected
 $('clearConfirm').disabled=on||locked||!panel.connected
 compactControls36(on||locked)
 $('disconnect').disabled=on||locked
 $('shareArt').hidden=instance26.post!=='sender'||location.protocol==='file:'||tab!=='List'
 $('shareArt').disabled=locked||!clip
 const master=!on&&tab==='List'&&clip?.master
 $('insertOpen37').hidden=on||!eligible37()
 $('insertOpen37').disabled=locked
 dimmerControls37()
 $('cutRow').hidden=!master
 $('quickOpen40').hidden=!master||master.pick!==32||changed36()
 $('quickOpen40').disabled=locked
 $('resetPremiere').hidden=!master||!changed36()
 $('resetPremiere').disabled=locked
 if(master){
  const sec=(clip.data.duration/1000).toLocaleString('de-DE',{maximumFractionDigits:1})
  say('cutLength',(master.feature?'Film':'Motiv')+' · '+sec+' s · '+master.slots+(master.slots===1?' Platz':' Plätze'))
 }
 const order=mode.picks||mode.sequence
 $('memory').hidden=tab!=='Shows'||!order
 if(tab==='Shows'&&order){
  const max=panel.capacity||9
  $('cinemaRow').hidden=order.length>9||!fixedMaster30(mode,power,bpm)
  const film=$('cinemaRow').hidden?null:activeMaster(),count=film?film.slots:order.length
  $('viewList').disabled=locked
  $('writeList').disabled=locked||count>max
  const ms=film?60000*film.beats/film.bpm:order.reduce((n,id,i)=>n+slotDuration29(mode,i,bpm),0)
  say('memoryCount',max<2?'Nur ein Programmplatz bestätigt. Einzelmotive kannst du direkt senden. Für eine Folge neu verbinden.':
   count>max?'Das Schild bietet '+max+' Plätze. Wähle eine kürzere Folge oder starte die verbundene Show.':
   (film?'Film mit Übergängen':order.length+' Motive')+' · '+count+' Plätze · ca. '+Math.round(ms/1000)+' s pro Runde.')
 }
 const needsPicks=tab==='Plan'&&plan.picks.length<2
 $('send').disabled=$('preview').disabled=locked||!clip||needsPicks
 const wizard=tab==='Custom'&&$('ideas').open
 const needsAnswer=wizard||tab==='Custom'&&attachment?.builtin!=null&&editingArt?.received
 $('saveItem').disabled=locked||!clip||needsPicks||needsAnswer||(tab==='Custom'&&invalidRecipe)
 $('saveItem').hidden=!editing()||wizard;$('send').hidden=editing()
 showWizard34(wizard,locked)
 say('saveItem',tab==='Plan'?'Show speichern':editingArt?.received&&!editingArt.data.gif?'Als Variante speichern':attachment?.format===scoreFormat32?'Film speichern':'Motiv speichern')
 $('pin').disabled=$('light').disabled=$('tempo').disabled=locked
 $('preview').hidden=!hasShow()
 $('pin').hidden=tab!=='List'
 $('pin').setAttribute('aria-pressed',String(pick===startPick))
 $('tempo').hidden=tab==='Custom'?!['lichtpult-1',scoreFormat32].includes(attachment?.format):tab==='List'&&!!userArt26.get(pick)?.build
 $('pause').hidden=!clip||clip.f.length===1
 say('pinText',pick===startPick?'Startmotiv':'Als Startmotiv')
 say('level',Math.round(viewPower36()*100)+' %')
 const film=tab==='List'&&film26(pick)
 say('rate',film?(long?'60 s':'15 s'):viewTempo36()+' BPM')
 $('tempo').setAttribute('aria-label',film?'Filmlänge wählen, '+(long?60:15)+' Sekunden':'Tempo einstellen, '+viewTempo36()+' BPM')
 $('light').setAttribute('aria-label','Helligkeit einstellen, '+Math.round(viewPower36()*100)+' Prozent')
 say('sendLabel',iOS&&needsGuide()?guideLabel():hasShow()?'Show starten':master?.feature?'Film aufs Schild':'Aufs Schild')
 for(const [i,tile] of tiles)tile.setAttribute('aria-pressed',String(i===pick))
 for(const [m,el] of modeButtons)el.setAttribute('aria-pressed',String(m===mode))
 $('myArtTools').hidden=!savedArt.some(r=>r.id===pick)
 const currentArt=savedArt.find(r=>r.id===pick)
 $('copyArt').hidden=!!currentArt?.data.gif||currentArt?.data.builtin!=null
 say('editArt',currentArt?.received&&!currentArt.data.gif?'Mit KI ändern':'Bearbeiten')
 for(const b of $('tones').children)b.setAttribute('aria-pressed',String(b.dataset.colors===colors.join(',')))
}
function clearPreview(title){
 clip=null;view=[];draw($('screen'),new Uint8ClampedArray(3072));say('title',title)
}
function selectedClip34(id,power,bpm,long=false){
 const model=motif26(id)
 if(model.score||model.premiere)return preview30(master30(id,power,bpm))
 if(model.build||film26(id))return manual26(id,power,bpm,long)
 return compact34(id,power,bpm)
}
function render(){
 cancelAnimationFrame(pendingPaint)
 if(activeShow)return
 try{
  if(tab==='List'){
   display(selectedClip34(pick,viewPower36(),viewTempo36(),long))
  }
  if(tab==='Plan'){
   if(plan.picks.length)display(manual26(inspect,power,bpm))
   else clearPreview('Neue Show')
  }
  if(tab==='Shows'){
   const own=mode.id==='playlist'
   display(manual26(own?mode.picks[0]:mode.intro,power,bpm))
   say('title',mode.name);say('selectedShow',mode.name)
   say('mood',own?mode.picks.map(i=>motif26(i).name).join(' · '):mode.detail)
   $('clockRow').hidden=own
   if(!own)say('clockLabel','Uhrzeit etwa alle '+mode.clock+' Minuten einblenden')
  }
  if(tab==='Custom'){
   $('textControls').hidden=!!attachment;$('attached').hidden=!attachment||attachment?.format===scoreFormat32
   updateIdeas31()
   if(attachment?.builtin!=null){
    const id=attachment.builtin
    display(selectedClip34(id,power,bpm,attachment.long===true))
   }
   else if(attachment?.format===scoreFormat32){
    const model=compileScore32(attachment)
    display(preview30({...pixelMaster31(model,power,localTempo32(),true),feature:true}))
   }else if(attachment?.format==='lichtpult-1'){
    display(compact34(null,power,bpm,compilePixel26(attachment)))
   }else if(attachment?.gif)display(picture26(readImage26(attachment),power))
   else display(text26($('word').value,colors,power,speed,effect))
   if(attachment)say('sourceLabel',attachment.name)
   showChapters32()
  }
  defaultHint()
 }catch(err){
  clearPreview(tab==='Custom'?'Dein Motiv':'Motiv')
  status(err.message,true)
 }
 controls()
}
function moveUp(){
 if(matchMedia('(max-width:760px)').matches)window.scrollTo(0,0)
}
function choose(next){
 if(panel.busy||activeShow||loading)return
 if(next!=='List')resetPremiere36()
 tab=next
 if(tab==='Plan'){inspect=plan.picks[0];drawPlan()}
 for(const key of ['List','Shows'])$('tab'+key).setAttribute('aria-pressed',String(key===(hasShow()?'Shows':'List')))
 for(const key of ['List','Shows','Custom','Plan'])$(key.toLowerCase()).hidden=key!==next
 render();moveUp()
}
function item(name,img,kind){
 const button=document.createElement('button'),c=document.createElement('canvas'),s=document.createElement('span')
 button.className=kind;c.width=448;c.height=112;c.setAttribute('aria-hidden','true')
 draw(c,img);s.textContent=name;button.append(c,s)
 return button
}
function catalog(){
 tiles.clear();candidates.clear()
 const bonus=document.createElement('details'),label=document.createElement('summary')
 bonus.className='bonus';label.textContent='Einzelmotive'
 bonus.open=!!$('artTiles').querySelector?.('.bonus')?.open||singles34.some(([,ids])=>ids.includes(pick))
 bonus.append(label)
 // Bring the first row above the fixed mobile send bar on expansion.
 label.onclick=()=>requestAnimationFrame(()=>{
  if(!bonus.open||!matchMedia('(max-width:760px)').matches)return
  const gap=matchMedia('(max-height:560px)').matches?12:$('stage').offsetHeight+14
  const offset=bonus.getBoundingClientRect().top-gap
  if(offset>0)window.scrollBy(0,offset)
 })
 $('artTiles').replaceChildren();$('pickTiles').replaceChildren()
 for(const [group,ids] of groups()){
  const section=document.createElement('div'),h=document.createElement('h2'),grid=document.createElement('div')
  section.className='group';h.textContent=group;grid.className='tiles'
  for(const id of ids){
   const m=motif26(id),button=item(m.name,m.draw(m.poster),'tile')
   button.onclick=()=>{
    if(panel.busy||activeShow||loading)return
    selectArt(id);render()
   }
   grid.append(button);tiles.set(id,button)
  }
  if(ids[0]===32){section.className+=' premiere34';section.append(grid)}
  else section.append(h,grid)
  if(singles34.some(([,list])=>list===ids))bonus.append(section)
  else $('artTiles').append(section)
 }
 $('artTiles').append(bonus)
 showCatalog()
}
function showCatalog(){
 modeButtons.clear();$('modes').replaceChildren()
 for(const s of [...savedShows,...shows25]){
  const m=motif26(s.picks?.[0]??s.intro),button=item(s.name,m.draw(m.poster),'mode')
  button.onclick=()=>{$('memory').open=false;mode=s;$('clock').checked=pref('clock-'+s.id,!['hochzeit','weihnachten','malodic'].includes(s.id));render()}
  modeButtons.set(s,button);$('modes').append(button)
 }
}
$('clock').checked=pref('clock-'+mode.id,false)
$('clock').onchange=()=>save('clock-'+mode.id,$('clock').checked)
$('tabList').onclick=()=>choose('List')
$('tabShows').onclick=()=>choose('Shows')
$('resetPremiere').onclick=()=>{
 if(!changed36()||panel.busy||activeShow||transfer||loading||connecting)return
 resetPremiere36();render()
}
for(const [label,a,b] of tones){
 const btn=document.createElement('button'),dot=document.createElement('i')
 btn.className='tone';dot.style.background=b;btn.dataset.colors=[a,b].join(',')
 btn.append(dot,label);btn.onclick=()=>{colors=[a,b];useText()}
 $('tones').append(btn)
}
$('pin').onclick=()=>{
 const next=pick===startPick?32:pick
 if(!save('start',next)){status('Dieser Browser konnte dein Startmotiv nicht speichern.',true);return}
 startPick=next;controls();status(motif26(next).name+' ist beim nächsten Öffnen vorausgewählt.')
}
function startPlan(from){
 editingShow=from?.id==='playlist'?from:null
 const defaults={hochzeit:[14,0,15,16,35,31,17],lounge:[0,35,4,34],club:[10,7,20,18,19,17]}
 plan=editingShow?{...editingShow,picks:editingShow.picks.slice()}:{
  id:'playlist',name:from?from.name+' · Mix':'',picks:from?(from.sequence||defaults[from.id]).slice():[],seconds:from?.seconds||60,clock:from&&$('clock').checked?from.clock:0}
 $('showName').value=plan.name
 $('deleteShow').hidden=!editingShow
 say('planTitle',from?'Show konfigurieren':'Show hinzufügen')
 say('planNote',from&&!editingShow?'Du erstellst eine eigene Variante mit fester Reihenfolge. Die automatische Show bleibt erhalten.':'Die Show wiederholt sich ab dem ersten Motiv. Filme laufen in der Kurzfassung.')
 choose('Plan')
 if(!from)$('editPicks').click()
}
$('showName').oninput=e=>{plan.name=e.target.value}
$('configure').onclick=()=>startPlan(mode)
$('newShow').onclick=()=>startPlan(null)
$('cancelShow').onclick=()=>choose('Shows')
function savePlan(){
 let name=plan.name.trim()
 if(!name){
  name='Meine Show'
  for(let n=2;savedShows.some(s=>s!==editingShow&&s.name===name);n++)name='Meine Show '+n
 }
 if([...shows25,...savedShows].some(s=>s!==editingShow&&s.name===name)){
  $('showName').focus();return status('Der Name ist schon vergeben. Wähle einen anderen.',true)
 }
 const show=playlist26({...plan,name})
 const next=editingShow?savedShows.map(s=>s===editingShow?show:s):[show,...savedShows]
 if(!saveList('shows',next))return
 savedShows=next;mode=show;showCatalog();choose('Shows')
 status('„'+name+'“ ist in diesem Browser gespeichert.')
}
function removeLocal(name,callback){
 say('removeText','„'+name+'“ aus diesem Browser löschen?')
 $('remove').onclick=()=>{$('sheet').close();callback()}
 $('keep').onclick=()=>$('sheet').close()
 openSheet('removeItem','Löschen?')
}
$('deleteShow').onclick=()=>removeLocal(editingShow.name,()=>{
 const next=savedShows.filter(s=>s!==editingShow)
 if(!saveList('shows',next))return
 savedShows=next;mode=savedShows[0]||shows25[0]
 $('clock').checked=pref('clock-'+mode.id,false)
 showCatalog();choose('Shows')
})
// Edit a temporary selection in the sheet. Closing it leaves the saved
// order intact. No connection is opened until the show is started.
function showSelection(){
 for(const [id,button] of candidates){
  const index=draft.indexOf(id)
  button.setAttribute('aria-pressed',String(index!==-1))
  button.dataset.position=index===-1?'':String(index+1)
 }
 $('applyPicks').disabled=draft.length<2
 say('pickCount',draft.length<2?'Mindestens 2 Motive':draft.length+' ausgewählt')
 say('applyPicks',draft.length<2?'Übernehmen':draft.length+' Motive übernehmen')
}
$('editPicks').onclick=()=>{
 draft=plan.picks.slice()
 if(!candidates.size)for(const [group,ids] of groups()){
  const section=document.createElement('div'),h=document.createElement('h3'),grid=document.createElement('div')
  h.textContent=group;grid.className='tiles'
  for(const id of ids){
   const m=motif26(id),button=item(m.name,m.draw(m.poster),'tile')
   button.setAttribute('aria-label',m.name)
   button.onclick=()=>{
    const index=draft.indexOf(id)
    if(index<0)draft.push(id)
    else draft.splice(index,1)
    showSelection()
   }
   grid.append(button);candidates.set(id,button)
  }
  if(ids[0]===32){section.className+=' premiere34';section.append(grid)}
  else section.append(h,grid);$('pickTiles').append(section)
 }
 showSelection();openSheet('picker','Motive wählen')
 $('sheet').scrollTop=0
}
$('clearPicks').onclick=()=>{draft=[];showSelection()}
$('applyPicks').onclick=()=>{
 if(draft.length<2)return
 plan.picks=draft.slice();inspect=plan.picks[0]
 $('sheet').close();storePlan();render()
}
function storePlan(){
 controls()
 drawPlan()
}
function drawPlan(){
 $('interval').value=plan.seconds
 $('clockEvery').value=plan.clock

 const list=$('order'),picks=plan.picks
 list.replaceChildren()
 let ms=0
 picks.forEach((id,pos)=>{
  const m=motif26(id),row=document.createElement('li')
  const sample=item(m.name,m.draw(m.poster),'track')
  sample.dataset.number=String(pos+1).padStart(2,'0')
  sample.setAttribute('aria-label',m.name+' ansehen')
  sample.setAttribute('aria-pressed',String(inspect===id))
  sample.onclick=()=>{
   inspect=id
   for(const b of list.querySelectorAll('.track'))b.setAttribute('aria-pressed',String(b===sample))
   render()
  }
  row.append(sample)
  for(const delta of [-1,1]){
   const to=pos+delta,btn=document.createElement('button')
   btn.className='step';btn.disabled=to<0||to>=picks.length
   btn.setAttribute('aria-label',m.name+(delta<0?' nach oben':' nach unten'))
   btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg>'
   btn.onclick=()=>{
    if(btn.disabled)return
    picks[pos]=picks[to];picks[to]=id
    storePlan();defaultHint()
    const dest=list.children[to]
    const step=dest.children[delta<0?1:2]
    const target=step.disabled?dest.firstChild:step
    target.focus({preventScroll:true})
   }
   row.append(btn)
  }
  list.append(row)
  ms+=score25({mode:plan,index:pos,bpm,recent:[]},0).hold
 })
 const sec=Math.round(ms/1000)
 say('planLength',picks.length+' Motive · ca. '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' min')
}
for(const seconds of showLengths)$('interval').add(new Option(seconds<60?seconds+' Sek.':seconds/60+' Min.',seconds))
for(const minutes of clockIntervals)$('clockEvery').add(new Option(minutes?'Alle '+minutes+' Min.':'Aus',minutes))
$('interval').onchange=e=>{plan.seconds=Number(e.target.value);storePlan()}
$('clockEvery').onchange=e=>{plan.clock=Number(e.target.value);storePlan()}
let lastConnection=''
function connection(s){
 if(!s.connected)compactLink36=probeReady36=false
 $('link').setAttribute('aria-pressed',String(s.connected))
 say('linkLabel',s.connected?'Verbunden':s.selected?'Schild':'Verbinden')
 $('progressWrap').hidden=!s.busy||s.progress==null
 if(s.busy&&s.progress!=null)$('progress').value=s.progress
 if(quick40&&s.busy&&transfer)progressQuick40(s.message,s.progress)
 if(!activeShow||s.busy)status(s.message)
 // The byte counter changes during a transfer, the rest of the UI does not.
 const state=[s.connected,s.selected,s.busy].join('/')
 if(state!==lastConnection){
  lastConnection=state;controls()
  if($('sheet').open&&!$('bluetooth').hidden)deviceInfo36()
 }
}
function openSheet(id,title){
 for(const key of ['instructions','tour','workshop','adjust','bluetooth','picker','removeItem','splice37','direct38','quick40'])$(key).hidden=key!==id
 say('sheetTitle',title)
 if(!$('sheet').open)$('sheet').showModal()
}
function help(){
 $('iphone').open=!!iOS&&needsGuide()
 $('inboxGuide').hidden=instance26.post!=='receiver'||location.protocol==='file:'
 $('openIdeas').disabled=$('restoreFilm').disabled=blocked31()
 $('helpLocked').hidden=!blocked31()
 openSheet('instructions',needsGuide()&&iOS?'Lichtpult öffnen':'So geht’s')
 $('sheet').scrollTop=0
}
$('help').onclick=help
$('close').onclick=()=>$('sheet').close()
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(brandURL);say('copy','Kopiert ✓')}
 catch{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(document.querySelector('.copyLine span'));selection.removeAllRanges();selection.addRange(range);say('copy','Markiert')}
}
function versionView39(){
 const result=panel.version
 $('model39').hidden=!panel.canReadVersion&&!panel.busy&&!result
 $('read39').disabled=!panel.canReadVersion||transfer||loading||connecting||!!activeShow
 say('tag39',result?result.tag+'\nCode '+result.code+' · Die genaue Firmwareversion ist offen.':'')
}
$('read39').onclick=async()=>{
 if(!$('sheet').open||$('bluetooth').hidden||!$('model39').open||!panel.canReadVersion||
    transfer||activeShow||show.active||connecting||loading)return
 try{await panel.readVersion();versionView39()}
 catch(err){
  if(panel.connected)say('tag39',err.message)
  else say('device',err.message)
 }
}
function deviceInfo36(){
 versionView39()
 dimmerControls37()
 $('reconnect36').hidden=panel.connected||!panel.selected
 $('reconnect36').disabled=panel.busy||connecting||transfer||loading||!!activeShow
 say('device',panel.connected?'Dein CoolLEDUX ist verbunden.':'Verbindung getrennt. Beim Senden wird die Verbindung erneuert.')
 $('setup40').hidden=!panel.connected||!Number.isFinite(panel.setupMs)
 say('setup40',$('setup40').hidden?'':'Verbindungsaufbau nach Gerätewahl · '+Math.round(panel.setupMs)+' ms')
 if(panel.confirmed)say('device',$('device').textContent+' Zuletzt bestätigt · '+panel.confirmed)
 $('clearDisplay').hidden=!panel.connected
 $('clearConfirm').disabled=!panel.connected||panel.busy||transfer||loading||connecting||!!activeShow
 $('stats').hidden=!panel.report
 say('transferText',panel.report)
 say('copyTransfer','Bericht kopieren')
}
$('link').onclick=async()=>{
 if(panel.busy||activeShow||transfer||connecting||loading)return
 if(panel.selected){
  $('stats').open=false
  $('model39').open=false
  $('dimmer37').open=false; say('dimmerNote37','')
  probeReady36=false;compactControls36(false)
  $('compactLink36').open=false
  $('clearDisplay').open=false
  say('clearStatus','')
  $('clearStatus').classList.remove('error')
  deviceInfo36()
  openSheet('bluetooth','Dein Schild');return
 }
 if(needsGuide())return help()
 connecting=true;controls()
 try{await panel.connect();status(panel.powerState===0?'Standby · Tippe auf „Anzeige einschalten“.':'Verbunden. Wähle dein Motiv und tippe auf „Aufs Schild“.')}
 catch(e){status(e.message,true)}
 finally{connecting=false;controls()}
}
$('copyTransfer').onclick=async()=>{
 try{await navigator.clipboard.writeText(panel.report);say('copyTransfer','Kopiert ✓')}
 catch{
  const selection=window.getSelection(),range=document.createRange()
  range.selectNodeContents($('transferText'));selection.removeAllRanges();selection.addRange(range)
  say('copyTransfer','Markierten Text kopieren')
 }
}
$('reconnect36').onclick=async()=>{
 if(!panel.selected||panel.connected||connecting||panel.busy||activeShow||transfer||loading)return
 connecting=true;controls();deviceInfo36()
 $('clearDisplay').open=false
 say('clearStatus','Verbindung wird aufgebaut …')
 try{await panel.connect();say('clearStatus','')}
 catch(err){say('clearStatus',err.message)}
 finally{connecting=false;controls();deviceInfo36()}
}
$('disconnect').onclick=()=>{panel.disconnect();$('sheet').close()}
// The user also waits for the device picker, rendering and encoding.
// Keep the independent transport timer in the diagnostic report.
function elapsed36(start){
 const ms=performance.now()-start
 return (ms<50?'< 0,1':(ms/1000).toFixed(1).replace('.',','))+' s ab Klick'
}
function confirmation36(result,start,label='Vom Schild bestätigt'){
 const t=' · '+elapsed36(start)
 return result.cached?'Bereits gespeichert'+t+' · Bitte Wiedergabe prüfen.':label+t
}
function compactAllowed36(){
 return $('sheet').open&&!$('bluetooth').hidden&&$('compactLink36').open&&panel.connected&&
  !panel.busy&&!transfer&&!show.active&&!activeShow&&!loading&&!connecting
}
$('probe36').onclick=async()=>{
 if(!compactAllowed36()||compactLink36)return
 probeReady36=false
 transfer=true;controls()
 $('stats').open=false
 $('clearStatus').classList.remove('error')
 say('clearStatus','Testbild wird gesendet …')
 try{
  const test=probeTransparent36()
  if(!test.data.transparent36)throw Error('Das Testbild konnte nicht erstellt werden.')
  await panel.send(test)
  if(!panel.connected)throw Error('Verbindung getrennt. Bitte Test wiederholen.')
  probeReady36=true
  say('clearStatus','Prüfe das Testbild auf dem Schild.')
 }catch(err){$('clearStatus').classList.add('error');say('clearStatus',err.message)}
 finally{transfer=false;controls();deviceInfo36()}
}
function changeEncoding36(enable){
 if(!compactAllowed36()||(enable&&!probeReady36))return
 compactLink36=enable;probeReady36=false
 say('clearStatus',enable?'Kompaktere Bilddaten aktiv. Wähle jetzt dein Motiv.':'Originaldaten aktiv. Wähle jetzt dein Motiv.')
 controls()
}
$('enableCompact36').onclick=()=>changeEncoding36(true)
$('disableCompact36').onclick=()=>changeEncoding36(false)
$('clearConfirm').onclick=async()=>{
 if(!$('sheet').open||$('bluetooth').hidden||!$('clearDisplay').open||!panel.connected||
    panel.busy||transfer||show.active||activeShow||loading||connecting)return
 const clickStart=performance.now()
 transfer=true;controls()
 $('stats').open=false
 const feedback=(message,error=false)=>{
  say('clearStatus',message)
  $('clearStatus').classList.toggle('error',error)
  status(message,error)
 }
 feedback('Schwarzes Bild wird gesendet …')
 try{
  probeReady36=false
  const result=await panel.clearDisplay()
  $('clearDisplay').open=false
  feedback(confirmation36(result,clickStart,'Schwarzes Bild vom Schild bestätigt'))
 }catch(err){
  feedback(err.message,true)
 }finally{
  transfer=false;controls();deviceInfo36()
 }
}
function runShow(demo){
 if(show.active||panel.busy||loading||transfer||connecting)return
 if(!demo&&needsGuide())return help()
 moveUp()
 const selected=selectedShow()
 if(selected.id==='playlist')return show.start('playlist',{demo,power,bpm,playlist:selected,clock:!!selected.clock})
 return show.start(mode.id,{demo,power,bpm,clock:$('clock').checked})
}
function showUpdate(s){
 activeShow=s.active?s:null
 if(!s.active){
  if(tab==='Plan'){inspect=plan.picks[0];drawPlan()}
  render()
  status(!s.demo&&!s.error&&panel.confirmed?'Show beendet · Zuletzt bestätigt wurde „'+panel.confirmed+'“':s.message,s.error)
  return
 }
 if(s.clip&&s.clip!==clip)display(s.clip)
 controls()
 $('stop').disabled=s.stopping;$('next').disabled=s.writing||s.stopping||s.retrying||s.frozen
 $('hold').disabled=!s.clip||!!s.clip.shot.clock||s.writing||s.stopping||s.retrying
 $('hold').setAttribute('aria-pressed',String(s.frozen))
 say('hold',s.frozen?'Show fortsetzen':'Motiv halten')
 say('stop',s.demo?'Vorschau beenden':'Show stoppen')
 say('showTitle',(selectedShow().name||'Meine Show')+(s.demo?' · Vorschau':' · Abendshow'))
 say('phase',s.clip?.shot.phase||'Vorbereitung')
 const left=Math.ceil(s.remaining/1000)
 say('timer',s.frozen?'Gehalten':s.retrying?(s.writing?'Verbinde erneut …':'Neuer Versuch in '+left+' s'):s.writing?'Wechsel läuft …':'Wechsel in '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))
 $('elapsed').value=1-Math.min(1,s.remaining/Math.max(1,s.hold))
 say('wake',s.offline?'Vorschau der gespeicherten Folge in Originaldauer. Dein Schild bleibt unverändert.':s.demo?'Zeitraffer im Browser. Dein Schild bleibt unverändert.':s.wake?'Lichtpult geöffnet lassen. Der Bildschirm bleibt an.':'Lichtpult im Vordergrund lassen und den Bildschirm wach halten.')
 if(!panel.busy)status(s.message,s.error)
}
$('cinema').onchange=controls
function sequenceDone30(r,start){
 const hits=r.items.filter(i=>i.cached).length
 status(r.items.length+' Plätze bestätigt · '+elapsed36(start)+' · '+hits+' schon gespeichert. '+(hits===r.items.length?'Bitte Wiedergabe prüfen.':'Einzelmotive können die Folge direkt ersetzen.'))
}

$('viewList').onclick=()=>{
 if(tab!=='Shows'||show.active||panel.busy||loading||transfer)return
 moveUp()
 show.start(mode.id,{demo:true,offline:true,master:$('cinemaRow').hidden?null:activeMaster(),power,bpm,playlist:mode,clock:false})
}
$('writeList').onclick=async()=>{
 if(tab!=='Shows'||show.active||panel.busy||loading||transfer)return
 const order=mode.picks||mode.sequence
 if(!order||order.length<2||order.length>9)return
 if(needsGuide())return help()
 const clickStart=performance.now()
 transfer=true;controls()
 try{
  // Preserve the click for the chooser and validate all clips before slot 0.
  if(!panel.connected)await panel.connect()
  const film=$('cinemaRow').hidden?null:activeMaster()
  if((film?.slots||order.length)>panel.capacity)throw Error('Das Schild meldet zu wenige Programmplätze.')
  status('Folge wird vorbereitet …')
  const clips=film?await prepare34(film,status):[]
  if(!film)for(let i=0;i<order.length;i++){
   status('Bereite Motiv '+(i+1)+' von '+order.length+' vor …')
   await new Promise(resolve=>setTimeout(resolve,0))
   clips.push(slotClip29(mode,i,power,bpm))
  }
  if(!panel.selected)throw Error('Schild getrennt.')
  sequenceDone30(await panel.sendSequence(clips.map(encode36)),clickStart)
 }catch(err){status(err.message,true)}
 finally{transfer=false;controls()}
}
$('preview').onclick=()=>runShow(true)
$('hold').onclick=()=>show.toggleHold()
$('stop').onclick=()=>show.stop()
$('next').onclick=()=>show.next()
$('send').onclick=async()=>{
 if(!clip||show.active||panel.busy||loading||transfer)return
 if(hasShow())return runShow(false)
 if(needsGuide())return help()
 const clickStart=performance.now()
 transfer=true;controls()
 try{
  const master=clip.master
  if(master){
   if(!panel.connected)await panel.connect()
   if(panel.capacity<master.slots)throw Error('Dieser Film braucht neun Plätze. Das Schild meldet zu wenige. Nichts gesendet.')
   const clips=await prepare34(master,status)
   if(!panel.selected)throw Error('Schild getrennt.')
   return sequenceDone30(await panel.sendSequence(clips.map(encode36)),clickStart)
  }
  const result=await panel.send(encode36(clip))
  status(confirmation36(result,clickStart))
 }catch(err){status(err.message,true)}
 finally{transfer=false;controls()}
}
// The direct programmes remain separate from the GIF editor and library.
// Nothing is sent on a preview, a tab change or a typed character.
let direct38=null
function paintDirect38(now,force=false){
 const v=direct38
 if(!v||!force&&(v.still||now-v.last<(v.time?250:24)))return
 v.last=now
 const frame=v.time?clockPreview38(new Date()):v.art?.preview(Math.max(0,now-v.start))
 draw($('preview38'),frame||new Uint8ClampedArray(3072))
}
const sceneKeys39=['band','film','serie',...gallery39.map((_,i)=>String(i))]
gallery39.forEach(({name},i)=>$('scene39').add(new Option(name,String(i))))
function configure38(){
 const v=direct38
 if(!v)return
 v.art=null
 const time=v.time,picture=v.picture,theme=$('theme38').value,pace=Number($('pace38').value)
 const mono=theme==='mono',sync=time&&$('sync38').checked,scene=$('scene39').value
 const film=picture&&scene==='film'
 $('letters38').hidden=time||picture
 $('pictures39').hidden=!picture
 $('lighting39').hidden=time
 $('time38').hidden=!time
 $('word38').setAttribute('aria-pressed',String(!time&&!picture))
 $('picture39').setAttribute('aria-pressed',String(picture))
 $('clock38').setAttribute('aria-pressed',String(time))
 v.start=performance.now()
 v.held=0
 let error=''
 try{
  if(picture)v.art=graphic39(film?'band':scene,theme,pace)
  else if(!time)v.art=type38($('text38').value,theme,pace)
 }catch(err){error=err.message}
 const fixed=!time&&mono&&!v.art?.moving
 $('pace38').disabled=fixed||mono&&!!v.art?.clips
 $('pause38').hidden=fixed||!!error
 say('pause38',v.still?'Abspielen':'Pause')
 let format='Vorschau',hint='',action='Text aufs Schild'
 if(time){
  format='Vorschau · Ortszeit'
  hint=sync?'Die Uhr übernimmt beim Senden die Ortszeit dieses Geräts.':'Die Uhr läuft mit der Zeit im Schild. Sie kann von der Vorschau abweichen.'
  action=sync?'Uhr stellen und senden':'Uhr aufs Schild'
 }else if(!error&&picture){
  format=film?'9 Motive · 3 Plätze':scene==='band'?'9 Motive · 1 Platz':scene==='serie'?'9 Motive · 9 Plätze':'Einzelbild · 1 Platz'
  action=film?'Film aufs Schild':scene==='band'?'Panorama aufs Schild':scene==='serie'?'Folge aufs Schild':'Bild aufs Schild'
  hint=film?'Das Bildband läuft als Film mit festem Tempo. Das Laden dauert länger.':
   scene==='band'?'Alle neun Motive wandern nach links. Das Tempo am Schild kann abweichen.':
   scene==='serie'?'Die Bilder wechseln einzeln. Falls beim Wechsel Bildfehler auftreten, wähle „Panorama als Film“.':
   mono?'Das Bild bleibt weiß und steht still.':'Die Konturen stehen still. Das Licht wandert über das Motiv.'
 }else if(!error){
  format=(v.art.moving?'Laufschrift':'Schriftzug')+' · '+v.art.text.length+' / 180'
  hint='Lange Texte laufen nach links. Das Tempo am Schild kann abweichen.'
 }
 say('format38',format)
 $('text38').setAttribute('aria-invalid',String(!!error&&!picture))
 $('hint38').classList.toggle('error',!!error)
 say('hint38',error||hint)
 say('send38',iOS&&needsGuide()?guideLabel():action)
 $('send38').disabled=!!error
 paintDirect38(v.start,true)
}
function openDirect38(kind='word'){
 if(blocked31()||show.active)return
 direct38={time:false,picture:kind==='picture',still:paused}
 if(direct38.picture){
  $('scene39').value='band'
  $('theme38').value='rose'
  $('pace38').value='215'
 }
 $('sync38').checked=false
 openSheet('direct38','Text · Bild · Uhr')
 $('sheet').scrollTop=0
 configure38()
}
$('open38').onclick=()=>openDirect38()
for(const [id,kind] of [['word38','word'],['picture39','picture'],['clock38','clock']]){
 $(id).onclick=()=>{
  direct38.time=kind==='clock'
  direct38.picture=kind==='picture'
  if(!direct38.time)$('sync38').checked=false
  configure38()
 }
}
for(const [id,step] of [['prev39',-1],['next39',1]]){
 $(id).onclick=()=>{
  const scenes=sceneKeys39,at=scenes.indexOf($('scene39').value)
  $('scene39').value=scenes[(at+step+scenes.length)%scenes.length]
  configure38()
 }
}
$('scene39').onchange=configure38
$('text38').oninput=configure38
$('theme38').onchange=$('pace38').onchange=$('sync38').onchange=configure38
$('pause38').onclick=()=>{
 const v=direct38
 if(!v)return
 const now=performance.now()
 if(v.still)v.start=now-v.held
 else v.held=now-v.start
 v.still=!v.still
 say('pause38',v.still?'Abspielen':'Pause')
}
$('send38').onclick=async()=>{
 if(!direct38||!$('sheet').open||$('direct38').hidden||blocked31()||show.active)return
 if(needsGuide())return help()
 configure38()
 const {time,art,picture}=direct38
 if(!time&&!art)return
 const sync=time&&$('sync38').checked,clickStart=performance.now()
 transfer=true
 $('sheet').close()
 controls()
 try{
  const theme=$('theme38').value,pace=Number($('pace38').value),scene=$('scene39').value
  const result=await(time?panel.sendClock(sync):!picture?panel.sendText(art.text,theme,pace):
   scene==='film'?panel.sendSequence(galleryFilm39(theme,pace)):panel.sendGraphic(scene,theme,pace))
  if(result.items)sequenceDone30(result,clickStart)
  else{
   const name=time?(sync?'Uhr mit Zeitabgleich':'Uhr'):art.shot.name
   status(name+' · '+confirmation36(result,clickStart)+(result.cached?'':' · Anzeige prüfen'))
  }
  $('back39').dataset.same=String(inPremiere36()&&!changed36())
  $('back39').hidden=false
  preload34(master30(32,.85,120))
 }catch(err){status(err.message,true)}
 finally{transfer=false;controls()}
}

// Only the explicit return button may send the original. As with the
// normal send path the sign decides which programmes are already stored.
$('back39').onclick=async()=>{
 if($('back39').hidden||blocked31()||show.active||$('sheet').open)return
 prepare31()
 if(inPremiere36()&&!changed36()&&clip?.master?.pick===32)await $('send').onclick()
}

// Display power is independent of the stored programme and its brightness.
// A connection only reads the current state. Waking always takes a separate tap.
function powerControls45(){
 const state=panel.powerState,known=panel.connected&&(state===0||state===1)
 const off=known&&state===0,blocked=panel.busy||connecting||transfer||loading||!!activeShow||show.active
 $('quickLink45').hidden=panel.connected||needsGuide()
 $('quickLink45').disabled=blocked
 $('power45').hidden=$('powerNote45').hidden=!known
 $('wake45').hidden=$('quickPower45').hidden=!off
 $('power45').dataset.off=String(off)
 say('power45',off?'Anzeige einschalten':'Anzeige ausschalten')
 for(const id of ['wake45','quickPower45','power45'])$(id).disabled=blocked||!known
}
$('quickLink45').onclick=async()=>{
 if(!active42(quick40)||!$('sheet').open||$('quick40').hidden||panel.connected||needsGuide())return
 connecting=true;controls()
 progressQuick40('Verbinde das Schild …')
 try{
  await panel.connect()
  if(quick40)progressQuick40(panel.powerState===0?'Standby · Der Film ist noch gespeichert.':'Verbunden · Die Anzeige bleibt unverändert.')
 }catch(err){
  if(quick40)progressQuick40(err.message,null,true)
 }finally{connecting=false;controls()}
}
async function toggleDisplay45(id){
 const quick=id==='quickPower45',device=id==='power45',sheet=$('sheet').open
 if($(id).hidden||$(id).disabled||!panel.connected||blocked31()||show.active)return
 if(quick?(!sheet||$('quick40').hidden):device?(!sheet||$('bluetooth').hidden):sheet)return
 const enabled=panel.powerState===0
 if(!enabled&&(!device||panel.powerState!==1))return
 function feedback(message,error=false){
  status(message,error)
  if(quick)progressQuick40(message,null,error)
  if(device){$('clearStatus').classList.toggle('error',error);say('clearStatus',message)}
 }
 transfer=true;controls()
 feedback(enabled?'Schalte die Anzeige ein …':'Schalte die Anzeige aus …')
 try{
  await panel.setDisplayPower(enabled)
  feedback(enabled?'Anzeige eingeschaltet · bestätigt':'Anzeige ausgeschaltet · Film gespeichert')
 }catch(error){feedback(error.message,true)}
 finally{transfer=false;controls();if(device)deviceInfo36()}
}
for(const id of ['wake45','quickPower45','power45'])$(id).onclick=()=>toggleDisplay45(id)

// Device-level light is independent of the frame colours and the cache key.
function dimmerControls37(){
 powerControls45()
 const value=panel.brightness
 $('dimmer37').hidden=!panel.connected||value==null
 if(value==null)return
 say('dimmerValue37',Math.round(value/2.55)+' %')
 for(const button of $('dimmerSteps37').children){
  button.disabled=panel.busy||connecting||transfer||loading||!!activeShow
  button.setAttribute('aria-pressed',String(Number(button.dataset.raw)===value))
 }
}
for(const percent of [25,50,80,100]){
 const button=document.createElement('button')
 const raw=Math.round(percent*255/100)
 button.textContent=percent+' %'
 button.dataset.raw=String(raw)
 button.onclick=async()=>{
  if(!$('sheet').open||$('bluetooth').hidden||!$('dimmer37').open||
     !panel.connected||panel.brightness==null||panel.busy||connecting||transfer||loading||activeShow||show.active)return
  const start=performance.now()
  transfer=true;controls()
  say('clearStatus','')
  say('dimmerNote37','Helligkeit wird geprüft …')
  try{
   await panel.setBrightness(raw)
   say('dimmerNote37','Am Schild bestätigt · '+elapsed36(start))
  }catch(err){
   say('dimmerNote37','')
   $('clearStatus').classList.add('error');say('clearStatus',err.message)
  }
  finally{transfer=false;controls();deviceInfo36()}
 }
 $('dimmerSteps37').append(button)
}

// Change a single eight-second interval of the original 72-second timeline.
// Never mutate the shared idle-render cache. BLE still checks every header.
const slots37=['Gold und Start','Sternenflug','Beat-Drop','Lichtflügel','Laser','Vinyl','Fanfare','Monogramm','Platin']
let splice37=null
for(const [i,name] of slots37.entries()){
 $('slot37').add(new Option((i+1)+' · '+name+' · '+(i*8)+'–'+(i*8+8)+' s',i))
}
function eligible37(){
 return tab==='List'&&!!clip&&!clip.master&&!film26(pick)&&!!clip.data?.gif&&clip.f.length<=224
}
function animateInsert37(now){
 const draft=splice37
 if(!draft?.frames)return
 let ms=Math.max(0,(draft.frozen??now)-draft.start)%8000,i=0
 while(i<draft.frames.length-1&&ms>=draft.part.d[i])ms-=draft.part.d[i++]
 if(i!==draft.last){draw($('insertPreview37'),draft.frames[i]);draft.last=i}
}
function selectSlot37(){
 const draft=splice37
 if(!draft?.base||!$('sheet').open||$('splice37').hidden||transfer)return
 $('insertPause37').disabled=$('sendInsert37').disabled=true
 draft.frames=draft.part=null
 try{
  draft.index=Number($('slot37').value)
  if(!Number.isInteger(draft.index)||!draft.base[draft.index])throw Error('Bitte einen Abschnitt auswählen.')
  draft.part=insert37(draft.base[draft.index],draft.source)
  draft.frames=previewFrames(draft.part)
  const now=performance.now()
  draft.last=-1;draft.start=now
  if(draft.frozen!=null){draft.frozen=now;draft.start-=2400}
  $('insertPause37').disabled=false
  animateInsert37(now)
  say('insertNote37','8 s mit Übergängen · 120 BPM')
  $('sendInsert37').disabled=false
 }catch(err){
  draw($('insertPreview37'),new Uint8ClampedArray(3072))
  say('insertNote37',err.message)
 }
}
$('insertPause37').onclick=()=>{
 const draft=splice37
 if(!draft?.frames)return
 const now=performance.now()
 if(draft.frozen==null)draft.frozen=now
 else{draft.start+=now-draft.frozen;draft.frozen=null}
 say('insertPause37',draft.frozen==null?'Pause':'Abspielen')
}
$('slot37').onchange=selectSlot37
$('insertOpen37').onclick=async()=>{
 if(!eligible37()||blocked31()||show.active)return
 const draft=splice37={source:clip,frozen:paused?performance.now():null}
 say('insertPause37',paused?'Abspielen':'Pause')
 $('insertPause37').disabled=true
 $('slot37').value='5'
 $('slot37').disabled=$('sendInsert37').disabled=true
 say('insertName37',clip.shot.name)
 say('insertNote37','Vorschau wird vorbereitet …')
 draw($('insertPreview37'),new Uint8ClampedArray(3072))
 openSheet('splice37','In Premiere einsetzen')
 $('sheet').scrollTop=0
 try{
  const original=await prepare34(master30(32,.85,120))
  if(draft!==splice37||!$('sheet').open||$('splice37').hidden)return
  draft.base=original
  $('slot37').disabled=false
  selectSlot37()
 }catch(err){if(draft===splice37)say('insertNote37',err.message)}
}
$('sendInsert37').onclick=async()=>{
 const draft=splice37
 if(!draft?.part||draft.source!==clip||!$('sheet').open||$('splice37').hidden||
    blocked31()||show.active||!eligible37()||Number($('slot37').value)!==draft.index)return
 if(needsGuide())return help()
 const clickStart=performance.now()
 transfer=true;controls()
 const parts=draft.base.slice()
 parts[draft.index]=draft.part
 $('sheet').close()
 try{
  if(!panel.connected)await panel.connect()
  if(panel.capacity<9)throw Error('Für die Premiere müssen neun Programmplätze bestätigt sein. Nichts gesendet.')
  const result=await panel.sendSequence(parts.map(encode36))
  sequenceDone30(result,clickStart)
 }catch(err){status(err.message,true)}
 finally{transfer=false;controls()}
}

const marks=[]
for(let i=0;i<=54;i++){
 const mark=document.createElementNS('http://www.w3.org/2000/svg','path')
 mark.setAttribute('d','M0 -93V-'+(i%9===0?105:i%3===0?102:98))
 mark.setAttribute('stroke-width',i%9===0?3.5:2)
 mark.setAttribute('transform','rotate('+(i*5-135)+')')
 $('marks').append(mark);marks.push(mark)
}
let lo=0,hi=0,dialValue=0,dialStart=0,dialLast=-1,dialBeat=-1,dragId=null
function drawSample(now){
 if(!clip||!adjusting||!$('sheet').open)return
 const ms=Math.max(0,now-dialStart),beat=Math.floor(ms*dialValue/60000)%4
 if(adjusting==='tempo'&&dialBeat!==beat){
  dialBeat=beat
  Array.from($('beats').children).forEach((el,i)=>el.classList.toggle('hit',i===beat))
 }
 const factor=adjusting==='tempo'?dialValue/viewTempo36():adjusting==='film'?(long?4:1)/(dialValue?4:1):1
 let t=ms*factor%clip.data.duration,i=0
 while(i<clip.d.length-1&&t>=clip.d[i])t-=clip.d[i++]
 if(paused)i=Math.max(0,last)
 if(i===dialLast)return
 dialLast=i
 const gain=adjusting==='light'?dialValue/(100*viewPower36()):1
 const frame=visualFrame(i)
 draw($('sample'),gain===1?frame:frame.map(v=>v*gain))
}
function setDial(value,typing=false){
 const v=dialValue=Math.min(hi,Math.max(lo,Math.round(value)))
 if(adjusting==='film'){
  $('shortCut').setAttribute('aria-pressed',String(!v))
  $('longCut').setAttribute('aria-pressed',String(!!v))
 }else{
  const k=(v-lo)/(hi-lo)
  if(!typing)$('exact').value=v
  $('arc').setAttribute('stroke-dasharray',(k*100)+' 100')
  $('needle').setAttribute('transform','rotate('+(k*270-135)+')')
  $('dial').setAttribute('aria-valuenow',v)
  $('dial').setAttribute('aria-valuetext',v+' '+$('unit').textContent)
  marks.forEach((m,i)=>m.setAttribute('stroke',i<=k*54+.0001?'currentColor':'#595361'))
  for(const btn of $('powerPads').children)btn.setAttribute('aria-pressed',String(+btn.dataset.power===v))
  $('minus').disabled=v===lo;$('plus').disabled=v===hi
 }
 dialLast=-1;drawSample(performance.now())
}
function adjust(type){
 const light=type==='light',film=type==='film'
 adjusting=type;taps=[];dialBeat=-1;dialStart=performance.now()
 lo=light?20:film?0:96;hi=light?100:film?1:150
 $('dialBox').hidden=film;$('filmChoices').hidden=!film
 $('adjust').dataset.type=type
 $('powerPads').hidden=!light;$('tap').hidden=$('beats').hidden=light
 $('sample').hidden=!clip
 const title=light?'Helligkeit':film?'Filmfassung':'Tempo'
 say('unit',light?'%':'BPM')
 $('exact').setAttribute('aria-label',title+' als Zahl eingeben')
 $('dial').setAttribute('aria-label',title)
 $('dial').setAttribute('aria-valuemin',lo);$('dial').setAttribute('aria-valuemax',hi)
 say('tip',light?'Drehen oder Zahl antippen. Die Helligkeit gilt für das nächste Senden.':
  film?'Für den ersten Test empfehlen wir 15 Sekunden. Die volle Minute braucht mehr Speicher.':
  'Drehen oder Zahl antippen. 96 bis 150 BPM, ohne automatische Musiksynchronisation.')
 openSheet('adjust',title)
 setDial(light?Math.round(viewPower36()*100):film?Number(long):viewTempo36())
}
function turn(e){
 const box=$('dial').getBoundingClientRect()
 const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
 if(Math.hypot(x,y)<box.width*.22)return
 let degrees=Math.atan2(x,-y)*180/Math.PI
 if(Math.abs(degrees)>135)degrees=dialValue<(lo+hi)/2?-135:135
 setDial(lo+(hi-lo)*(degrees+135)/270)
}
$('dial').onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 e.preventDefault();dragId=e.pointerId;$('dial').setPointerCapture(dragId);turn(e)
}
$('dial').onpointermove=e=>{if(e.pointerId===dragId)turn(e)}
$('dial').onlostpointercapture=()=>{dragId=null}
function keyDial(e){
 const change={ArrowUp:1,ArrowRight:1,ArrowLeft:-1,ArrowDown:-1,PageUp:5,PageDown:-5,Home:lo-dialValue,End:hi-dialValue}[e.key]
 if(Number.isFinite(change)){e.preventDefault();setDial(dialValue+change)}
}
$('dial').onkeydown=keyDial
$('exact').onfocus=()=>{ $('exact').select() }
$('exact').onclick=()=>{ $('exact').select() }
$('exact').onkeydown=e=>{
 if(e.key==='Enter'){$('exact').blur();return}
 if(e.key==='ArrowUp'||e.key==='ArrowDown')keyDial(e)
}
$('exact').oninput=e=>{
 const s=e.target.value.replace(/[^0-9]/g,'').slice(0,3)
 e.target.value=s
 if(s&&Number(s)>=lo&&Number(s)<=hi)setDial(Number(s),true)
}
$('exact').onblur=e=>{if(adjusting)setDial(e.target.value?Number(e.target.value):dialValue)}
$('minus').onclick=()=>setDial(dialValue-1)
$('plus').onclick=()=>setDial(dialValue+1)
$('shortCut').onclick=()=>setDial(0)
$('longCut').onclick=()=>setDial(1)
for(const b of $('powerPads').children)b.onclick=()=>setDial(+b.dataset.power)
$('tap').onclick=()=>{
 const now=performance.now(),dt=now-taps[taps.length-1]
 if(dt<250)return
 if(dt>1350)taps=[]
 taps.push(now);if(taps.length>9)taps.shift()
 dialStart=now
 if(taps.length===1){say('tip','Im Takt weitertippen.');return}
 const rate=tapTempo29(taps)
 setDial(rate)
 say('tip',rate===dialValue?(taps.length<5?'Weiter im Takt tippen.':rate+' BPM · Mit „Fertig“ übernehmen.'):'Wähle ein Tempo von 96 bis 150 BPM.')
}
$('done').onclick=()=>{
 if(adjusting==='light'){
  if(inPremiere36())premiere36.power=dialValue/100
  else {power=dialValue/100;save('power',power)}
 }
 if(adjusting==='tempo'){
  if(tab==='Custom'&&attachment?.format===scoreFormat32){
   const data={...attachment,bpm:dialValue}
   try{revise32(data,chapter32)}
   catch(error){say('tip',error.message);return}
   adjusting='';$('sheet').close();return
  }
  if(inPremiere36())premiere36.bpm=dialValue
  else if(tab==='List'&&motif26(pick)?.score)scoreDial32=dialValue
  else {bpm=dialValue;save('tempo',bpm);if(tab==='Plan')drawPlan()}
 }
 if(adjusting==='film')long=!!dialValue
 adjusting='';$('sheet').close();render()
}
$('sheet').onclose=()=>{adjusting='';dragId=null;if(!$('sheet').open){splice37=null;direct38=null;quick40=null}}
$('light').onclick=()=>adjust('light')
$('tempo').onclick=()=>adjust(tab==='List'&&film26(pick)?'film':'tempo')
function useText(){
 attachment=null;invalidRecipe=false;$('ideas').open=false;render()
}
function startArt(record){
 editingArt=record;chapter32=0;editMovie32=null;step34=1;template34=null
 $('format34').open=$('filmAdjust').open=$('inspectPrompt').open=false
 const data=record?.data||{text:'MALODIC',colors:tones[0].slice(1),speed:100,effect:'shine'}
 $('recipe').value='';$('wish').value='';$('apply').hidden=true
 $('ideas').open=!record
 clearRecipeNotice31();say('artTitle',record?'Motiv bearbeiten':'Motiv hinzufügen')
 setDesign(data);resetBrief32(data)
 say('wishHint',record&&!data.gif?'Beschreibe deine Änderung. Der Prompt enthält dein bisheriges Motiv.':'Wähle ein Beispiel oder beschreibe deine Idee.')
 if(record&&!record.received&&!data.gif&&data.builtin==null&&data.format!==scoreFormat32)$('recipe').value=JSON.stringify(data)
 if(record?.received&&!data.gif){
  $('ideas').open=true
  $('wish').placeholder='Was möchtest du verändern?'
  say('wishHint',data.builtin!=null?'Der Prompt verweist auf den Quellcode. Die KI entwirft eine eigene Variante.':'Der Prompt enthält dein Original. Beschreibe deine Änderung und tippe auf „Prompt kopieren“. Du speicherst eine eigene Variante.')
 }else $('wish').placeholder='Z. B. Nordlichter über einem dunklen Meer, ohne Text'
 choose('Custom')
}
function setDesign(data){
 invalidRecipe=false
 if(data.gif||data.builtin!=null||data.format==='lichtpult-1'||data.format===scoreFormat32){
  attachment=data
  colors=tones[0].slice(1);speed=100;effect='shine';$('word').value='MALODIC'
 }else{
  attachment=null
  $('word').value=data.text;colors=data.colors.slice();speed=data.speed;effect=data.effect
 }
 $('effect').value=effect
}
function saveArt(){
 if(!clip||invalidRecipe||$('ideas').open)return
 const data=attachment||design26(JSON.stringify({text:$('word').value,colors,speed,effect}))
 const replace=editingArt&&(!editingArt.received||editingArt.data.gif)
 const id=replace?editingArt.id:localId26(),entry={id,data}
 const next=replace?savedArt.map(r=>r===editingArt?entry:r):[entry,...savedArt]
 const art=artwork26(data)
 if(!saveList('art',next))return
 savedArt.splice(0,savedArt.length,...next);userArt26.set(id,art)
 selectArt(id);catalog();choose('List')
 status(art.score?'Film gespeichert. Mit „Film aufs Schild“ lädst du alle neun Teile.':'Motiv gespeichert. Du kannst es auch in eine Show aufnehmen.')
}
$('newArt').onclick=()=>startArt(null)
$('editArt').onclick=()=>startArt(savedArt.find(r=>r.id===pick))
$('copyArt').onclick=async()=>{
 const item=savedArt.find(r=>r.id===pick)
 if(!item||item.data.gif)return
 try{
  await navigator.clipboard.writeText(JSON.stringify(item.data))
  status('Motiv kopiert. Unter „Motiv hinzufügen“ als Antwort einfügen.')
 }catch{
  startArt(item);advance34(3);$('recipe').value=JSON.stringify(item.data)
  $('recipe').focus();$('recipe').select()
  status('Markierten Text kopieren.')
 }
}
$('cancelArt').onclick=()=>choose('List')
$('deleteArt').onclick=()=>{
 const id=pick,used=savedShows.find(show=>show.picks.includes(id))
 if(used)return status('Entferne das Motiv zuerst aus „'+used.name+'“.',true)
 removeLocal(motif26(id).name,()=>{
  const next=savedArt.filter(r=>r.id!==id)
  if(!saveList('art',next))return
  savedArt.splice(0,savedArt.length,...next);userArt26.delete(id)
  if(startPick===id){startPick=32;save('start',32)}
  selectArt(startPick);catalog();choose('List')
 })
}
$('saveItem').onclick=()=>{
 try{if(tab==='Custom')saveArt();else if(tab==='Plan'&&plan.picks.length>=2)savePlan()}
 catch(err){status(err.message,true)}
}
for(const [id,title] of Object.entries(effectLabels))$('effect').add(new Option(title,id))
$('effect').onchange=e=>{effect=e.target.value;useText()}
$('word').oninput=useText
$('insert').onclick=()=>{
 const input=$('word')
 if(input.value.length<40){input.setRangeText('♥',input.selectionStart,input.selectionEnd,'end');input.focus();useText()}
}
$('backText').onclick=useText
$('import').onclick=()=>$('upload').click()
$('upload').onchange=async e=>{
 const file=e.target.files[0];if(!file||show.active||panel.busy)return
 e.target.value='';loading=true;controls()
 try{setDesign(giftImage26(await load26(file)));$('ideas').open=false;render();moveUp()}
 catch{status('Die Datei ließ sich nicht öffnen. Nutze ein kleines GIF, PNG oder JPG unter 8 MB.',true)}
 finally{loading=false;controls()}
}
const demoIdeas={wedding:"Lina und Tom heiraten. Warmes Gold und Rosé, ein Herz, dezente Sterne, langsam und edel.",club:"Für einen Melodic-Techno-Drop: MALODIC mit eisblauen Laserfächern und violettem Akzent. Sehr schnell.",space:"Ohne Text. Ein schimmernder eisblauer Lichtring schwebt vor violetten Wellen durch den Weltraum. 8 Beats, viel Tiefe."}
function promptReset(){
 say('prompt','Prompt kopieren');say('copyLink','KI-Link kopieren');say('copyGuide','Regeln kopieren')
 $('manualCopy').hidden=true
 $('copyLink').hidden=!!editingArt&&!editingArt.data.gif||!!attachment?.format
 say('promptResult','')
}
$('wish').oninput=promptReset
for(const key of Object.keys(demoIdeas))$('idea-'+key).onclick=()=>{
 $('wish').value=(examples32[kind32]||demoIdeas)[key];refresh32()
}
async function copyPrompt(guide,link=false){
 const p=guide?modeRules32(kind32):request32(link)
 try{
  await navigator.clipboard.writeText(p)
  say(guide?'copyGuide':link?'copyLink':'prompt','Kopiert ✓')
  if(!guide&&!link){
   status('Sende den Prompt im Chat. Kopiere die Antwort in Schritt 3.')
  }
  say('promptResult',link?'Link mit deinem Wunsch in den Chat einfügen.':guide?'Als Anweisung in deinem KI-Tool speichern.':'Jetzt in den Chat einfügen und senden.')
  $('manualCopy').hidden=true
 }catch{
  $('manualCopy').hidden=false
  $('manualCopy').value=p;$('manualCopy').focus();$('manualCopy').select()
  say('promptResult','Den markierten Text kopieren und im Chat einfügen.')
 }
}
$('prompt').onclick=()=>copyPrompt(false)
$('copyLink').onclick=()=>copyPrompt(false,true)
$('copyGuide').onclick=()=>copyPrompt(true)
function importAnswer(){
 try{
  const result=readRecipe26($('recipe').value)
  if(result.format===liveFormat32){
   if(kind32==='movie')throw Error('Das ist eine Live-Abendshow. Für den Film verwende lichtpult-show-1 mit scenes.')
   invalidRecipe=false;clearRecipeNotice31()
   planFrom32(result);return
  }
  if(kind32==='live')throw Error('Für die Abendshow brauche ich eine Antwort im Format lichtpult-live-1.')
  if(kind32==='movie'&&result.format!==scoreFormat32)throw Error('Ein Film braucht das Format lichtpult-show-1 mit scenes.')
  if(result.format==='lichtpult-1')compilePixel26(result)
  chapter32=0
  setDesign(result)
  selectMode32(kindOf32(result),result)
  $('ideas').open=false
  clearRecipeNotice31()
  render();moveUp()
  if(clip)status(clip.master?.score?'Vorschau bereit. Tippe auf eine Szene oder prüfe den Speicher.':'Vorschau bereit. Gefällt sie dir? Dann speichere das Motiv.')
 }catch(err){
  $('apply').hidden=false;invalidRecipe=true;say('recipeResult',err.message+' Die Vorschau bleibt unverändert.')
  $('fixCopy').hidden=!$('recipe').value.trim()
  status('Bitte prüfe die eingefügte Antwort.',true);controls()
 }
}
$('recipe').oninput=e=>{
 clearRecipeNotice31()
 invalidRecipe=!!e.target.value.trim();$('apply').hidden=!invalidRecipe
 updateIdeas31()
 if(invalidRecipe&&(e.inputType==='insertFromPaste'||e.target.value.trim().endsWith('}')))importAnswer()
 else {defaultHint();controls()}
}
$('apply').onclick=importAnswer
catalog();pauseLabel();render();requestAnimationFrame(playback)
setup32();setup34();setupQuick40();setup31()
