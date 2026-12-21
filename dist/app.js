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
let startPick=pref('start',0)
if(!motif26(startPick))startPick=0
let pick=startPick,tab='List',mode=shows25[0],long=!!motif26(startPick).long,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function selectArt(id){scoreDial32=null;solo=false;pick=id;long=!!motif26(id)?.long}
let power=Math.max(.2,Math.min(1,Number(pref('power',.85))||.85))
let bpm=Math.max(96,Math.min(150,Math.round(Number(pref('tempo',120))||120)))
let colors=tones[0].slice(1),speed=100,effect='shine',attachment=null,loading=false
let clip=null,epoch=0,last=-1,view=[],activeShow=null,connecting=false,transfer=false
let taps=[],adjusting='',pendingPaint=0
const tiles=new Map(),modeButtons=new Map(),candidates=new Map()
const extras=[['Weitere DJ-Motive',[4,7,10,8,6,5,19,3,9]],['Hochzeitsgrüße',[15,16]],['Party',[22,23,24,25]],
 ['Filme',[11,12,13,20]],['Weihnachten',[26,27,28,29,30]],['Archiv',[1,2]]]
const welcome=['MALODIC',[0,32]],dinner=['Empfang & Dinner',[34,35]],wedding=['Hochzeit',[14,31]]
const studies=['Lichtstudien',[36,37]]
const beat=['Zum Beat',[17,18]],floor=['Tanzfläche',[33,21]]
const personal=instance26.post==='sender'
const baseGroups=personal?[floor,welcome,studies,beat,dinner,wedding,...extras]:[welcome,studies,dinner,wedding,beat,floor,...extras]
let solo=false
function visualFrame(i){return clip.master?still30(clip,i):view[i]}
function activeMaster(){
 return tab==='Shows'&&$('cinema').checked&&!$('cinemaRow').hidden?fixedMaster30(mode,power,bpm):null
}
function groups(){
 const own=savedArt.map(item=>item.id)
 const result=baseGroups.slice()
 if(additions.length)result.unshift(['Für '+instance26.label,additions.map(item=>item.id)])
 if(own.length)result.splice(personal?0:4,0,['Meine Motive',own])
 return result
}
const hasShow=()=>tab==='Shows'||tab==='Plan'
const editing=()=>tab==='Plan'||tab==='Custom'
const selectedShow=()=>tab==='Plan'?plan:mode
let plan,editingShow=null,editingArt=null,inspect,draft=[],invalidRecipe=false
function status(msg,bad=false){
 say('status',msg);$('status').classList.toggle('error',bad)
}
function defaultHint(){
 if(tab==='Plan')return status(plan.picks.length<2?'Wähle mindestens zwei Motive.':'Start mit „'+motif26(plan.picks[0]).name+'“')
 if(!clip)return
 if(tab==='Custom')return status('Das Motiv wird nur in diesem Browser gespeichert.')
 if(clip.master?.score)return status('Der Film nutzt alle neun Plätze und läuft nach dem Speichern ohne Handy.')
 if(clip.master&&motif26(pick).continuous)return status(motif26(pick).detail)
 if(clip.master)return status(clip.master.feature?'Der Film läuft nach dem Speichern ohne Handy.':'Das Schild wiederholt die Animation selbstständig.')
 if(tab==='List'&&motif26(pick)?.premiere)status('Aurum, Warp und Lasershow in einer Schleife · '+(clip.data.duration/1000).toLocaleString('de-DE',{maximumFractionDigits:1})+' s')
 else if(tab==='List'&&motif26(pick)?.encore)status('Der rote Beat-Drop der Premiere · vier Takte in Dauerschleife')
 else if(tab==='Shows')status('Lichtpult während der Show geöffnet lassen.')
 else if(iOS&&needsGuide())status('Zum Senden brauchst du Bluefy auf deinem iPhone.')
 else if(film26(pick)&&long)status('Langfassung · Bei Problemen die Kurzfassung wählen.')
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
 if($('sheet').open&&!$('tour').hidden)paintTour31(now)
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
 say('title',c.shot.name)
 if(paused&&motif26(c.shot.pick)?.phase){last=Math.min(25,c.f.length-1);draw($('screen'),visualFrame(last))}
 else paint(epoch)
}
function controls(){
 const on=!!activeShow,locked=panel.busy||connecting||transfer||loading
 $('choose').inert=locked
 $('choose').hidden=on;$('running').hidden=!on
 $('tools').hidden=on;$('primaryRow').hidden=on;$('liveRow').hidden=!on
 $('link').disabled=$('post').disabled=on||locked
 $('shareArt').hidden=instance26.post!=='sender'||location.protocol==='file:'||tab!=='List'
 $('shareArt').disabled=locked||!clip
 const master=!on&&tab==='List'&&clip?.master
 $('cutRow').hidden=!master
 if(master){
  const sec=(clip.data.duration/1000).toLocaleString('de-DE',{maximumFractionDigits:1})
  say('cutLength',(master.feature?'Film':'Motiv')+' · '+sec+' s · '+master.slots+(master.slots===1?' Platz':' Plätze'))
  $('solo').hidden=!features30.has(motif26(pick).builtinId??pick)
  $('solo').disabled=locked
  say('solo',solo?'Ganzer Film':'Nur Motiv')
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
  say('memoryCount',max<2?'Das Schild meldet keine weiteren Plätze. Nutze „Show starten“ oder verbinde es erneut.':
   count>max?'Das Schild bietet '+max+' Plätze. Wähle eine kürzere Folge oder starte die verbundene Show.':
   (film?'Film mit Übergängen':order.length+' Motive')+' · '+count+' Plätze · ca. '+Math.round(ms/1000)+' s pro Runde.')
 }
 const needsPicks=tab==='Plan'&&plan.picks.length<2
 $('send').disabled=$('preview').disabled=locked||!clip||needsPicks
 const needsAnswer=tab==='Custom'&&($('ideas').open&&(!attachment&&!editingArt||kind32==='live'||kind32==='movie'&&!clip?.master?.score)||attachment?.builtin!=null&&editingArt?.received)
 $('saveItem').disabled=locked||!clip||needsPicks||needsAnswer||(tab==='Custom'&&invalidRecipe)
 const offerPrompt=needsAnswer&&$('ideas').open&&!invalidRecipe
 $('promptAction').hidden=!offerPrompt
 $('promptAction').disabled=locked||$('prompt').disabled
 $('saveItem').hidden=!editing()||offerPrompt;$('send').hidden=editing()
 say('saveItem',tab==='Plan'?'Show speichern':editingArt?.received&&!editingArt.data.gif?'Als Variante speichern':attachment?.format===scoreFormat32?'Film speichern':'Motiv speichern')
 $('pin').disabled=$('light').disabled=$('tempo').disabled=locked
 $('preview').hidden=!hasShow()
 $('pin').hidden=tab!=='List'
 $('pin').setAttribute('aria-pressed',String(pick===startPick))
 $('tempo').hidden=tab==='Custom'?!['lichtpult-1',scoreFormat32].includes(attachment?.format):tab==='List'&&!!userArt26.get(pick)?.build
 $('pause').hidden=!clip||clip.f.length===1
 say('pinText',pick===startPick?'Startmotiv':'Als Startmotiv')
 say('level',Math.round(power*100)+' %')
 const film=tab==='List'&&film26(pick)
 say('rate',film?(long?'60 s':'15 s'):localTempo32()+' BPM')
 $('tempo').setAttribute('aria-label',film?'Filmlänge wählen, '+(long?60:15)+' Sekunden':'Tempo einstellen, '+localTempo32()+' BPM')
 $('light').setAttribute('aria-label','Helligkeit einstellen, '+Math.round(power*100)+' Prozent')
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
function render(){
 cancelAnimationFrame(pendingPaint)
 if(activeShow)return
 try{
  if(tab==='List'){
   const master=master30(pick,power,localTempo32(),solo,long)
   if(master&&!film26(pick))display(preview30(master))
   else display(manual26(pick,power,bpm,long))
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
    display(film26(id)?manual26(id,power,bpm,attachment.long===true):preview30(master30(id,power,bpm)))
   }
   else if(attachment?.format===scoreFormat32){
    const model=compileScore32(attachment)
    display(preview30({...pixelMaster31(model,power,localTempo32(),true),feature:true}))
   }else if(attachment?.format==='lichtpult-1'){
    display(preview30(pixelMaster31(compilePixel26(attachment),power,bpm)))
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
 bonus.className='bonus';label.textContent='Weitere Motive und Archiv'
 bonus.open=!!$('artTiles').querySelector?.('.bonus')?.open||extras.some(([,ids])=>ids.includes(pick))
 bonus.append(label)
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
  section.append(h,grid)
  if(extras.some(([,list])=>list===ids))bonus.append(section)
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
for(const [label,a,b] of tones){
 const btn=document.createElement('button'),dot=document.createElement('i')
 btn.className='tone';dot.style.background=b;btn.dataset.colors=[a,b].join(',')
 btn.append(dot,label);btn.onclick=()=>{colors=[a,b];useText()}
 $('tones').append(btn)
}
$('pin').onclick=()=>{
 const next=pick===startPick?0:pick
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
  section.append(h,grid);$('pickTiles').append(section)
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
 $('link').setAttribute('aria-pressed',String(s.connected))
 say('linkLabel',s.connected?'Verbunden':s.selected?'Schild':'Verbinden')
 $('progressWrap').hidden=!s.busy||s.progress==null
 if(s.busy&&s.progress!=null)$('progress').value=s.progress
 if(!activeShow||s.busy)status(s.message)
 // The byte counter changes during a transfer, the rest of the UI does not.
 const state=[s.connected,s.selected,s.busy].join('/')
 if(state!==lastConnection){lastConnection=state;controls()}
}
function openSheet(id,title){
 for(const key of ['instructions','tour','workshop','adjust','bluetooth','picker','removeItem'])$(key).hidden=key!==id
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
$('link').onclick=async()=>{
 if(panel.busy||activeShow)return
 if(panel.selected){
  say('device',panel.connected?'Dein CoolLEDUX ist verbunden.':'Dein Schild ist außer Reichweite. Beim Senden wird die Verbindung erneuert.')
  if(panel.confirmed)say('device',$('device').textContent+' Zuletzt bestätigt · '+panel.confirmed)
  $('stats').hidden=!panel.report
  $('stats').open=false
  say('transferText',panel.report)
  say('copyTransfer','Bericht kopieren')
  openSheet('bluetooth','Dein Schild');return
 }
 if(needsGuide())return help()
 connecting=true;controls()
 try{await panel.connect();status('Verbunden. Wähle dein Motiv und tippe auf „Aufs Schild“.')}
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
$('disconnect').onclick=()=>{panel.disconnect();$('sheet').close()}
function runShow(demo){
 if(show.active||panel.busy||loading)return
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
$('solo').onclick=()=>{solo=!solo;render()}
$('cinema').onchange=controls
async function prepareMaster30(master){
 const clips=[]
 const parts=cinemaParts30(master)
 for(let i=0;i<master.slots;i++){
  status('Film wird berechnet · '+(i+1)+' von '+master.slots)
  await new Promise(resolve=>setTimeout(resolve,0))
  clips.push(parts.next().value)
 }
 return clips
}
function sequenceDone30(r){
 const seconds=(r.totalMs/1000).toLocaleString('de-DE',{maximumFractionDigits:1})
 const hits=r.items.filter(i=>i.cached).length
 status(r.items.length+' Plätze bestätigt in '+seconds+' s · '+hits+' schon gespeichert. Bitte Wiedergabe prüfen.')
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
 transfer=true;controls()
 try{
  // Preserve the click for the chooser and validate all clips before slot 0.
  if(!panel.connected)await panel.connect()
  const film=$('cinemaRow').hidden?null:activeMaster()
  if((film?.slots||order.length)>panel.capacity)throw Error('Das Schild meldet zu wenige Programmplätze.')
  status('Folge wird vorbereitet …')
  const clips=film?await prepareMaster30(film):[]
  if(!film)for(let i=0;i<order.length;i++){
   status('Bereite Motiv '+(i+1)+' von '+order.length+' vor …')
   await new Promise(resolve=>setTimeout(resolve,0))
   clips.push(slotClip29(mode,i,power,bpm))
  }
  if(!panel.selected)throw Error('Schild getrennt.')
  sequenceDone30(await panel.sendSequence(clips))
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
 transfer=true;controls()
 try{
  const master=clip.master||(film26(pick)?master30(pick,power,bpm,false,long):null)
  let program=clip,compact=false
  if(master){
   if(!panel.connected)await panel.connect()
   if(panel.capacity<master.slots){
    if(master.score)throw Error('Dieser Film braucht neun Plätze. Das Schild meldet zu wenige. Nichts gesendet.')
    compact=true;program=manual26(pick,power,bpm,long)
   }else{
    const clips=await prepareMaster30(master)
    if(!panel.selected)throw Error('Schild getrennt.')
    if(clips.length>1)return sequenceDone30(await panel.sendSequence(clips))
    program=clips[0]
   }
  }
  const result=await panel.send(program)
  if(compact)return status('Einzelmotiv bestätigt. Das Schild meldet zu wenige Plätze für die Filmfassung.')
  status(result.cached?'Schon gespeichert. Bitte schau kurz aufs Schild.':'Bestätigt in '+(result.totalMs/1000).toFixed(1).replace('.',',')+' s · '+result.blocks+' Blöcke'+(result.attempts>1?' · '+result.attempts+' Versuche':''))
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
 const factor=adjusting==='tempo'?dialValue/localTempo32():adjusting==='film'?(long?4:1)/(dialValue?4:1):1
 let t=ms*factor%clip.data.duration,i=0
 while(i<clip.d.length-1&&t>=clip.d[i])t-=clip.d[i++]
 if(paused)i=Math.max(0,last)
 if(i===dialLast)return
 dialLast=i
 const gain=adjusting==='light'?dialValue/(100*power):1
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
 setDial(light?Math.round(power*100):film?Number(long):localTempo32())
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
 if(adjusting==='light'){power=dialValue/100;save('power',power)}
 if(adjusting==='tempo'){
  if(tab==='Custom'&&attachment?.format===scoreFormat32){
   const data={...attachment,bpm:dialValue}
   try{revise32(data,chapter32)}
   catch(error){say('tip',error.message);return}
   adjusting='';$('sheet').close();return
  }
  if(tab==='List'&&motif26(pick)?.score)scoreDial32=dialValue
  else {bpm=dialValue;save('tempo',bpm);if(tab==='Plan')drawPlan()}
 }
 if(adjusting==='film')long=!!dialValue
 adjusting='';$('sheet').close();render()
}
$('sheet').onclose=()=>{adjusting='';dragId=null}
$('light').onclick=()=>adjust('light')
$('tempo').onclick=()=>adjust(tab==='List'&&film26(pick)?'film':'tempo')
function useText(){
 attachment=null;invalidRecipe=false;$('ideas').open=false;render()
}
function startArt(record){
 editingArt=record;chapter32=0;editMovie32=null
 $('director').open=$('filmAdjust').open=$('inspectPrompt').open=false
 const data=record?.data||{text:'MALODIC',colors:tones[0].slice(1),speed:100,effect:'shine'}
 $('recipe').value='';$('wish').value=''
 $('ideas').open=false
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
 if(!clip||invalidRecipe)return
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
  status('Motiv kopiert. In „Mit KI gestalten“ als Antwort einfügen.')
 }catch{
  startArt(item);$('ideas').open=true;$('recipe').value=JSON.stringify(item.data)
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
  if(startPick===id){startPick=0;save('start',0)}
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
 say('promptAction','Prompt kopieren');say('prompt','Prompt kopieren');say('copyLink','KI-Link kopieren');say('copyGuide','Regeln kopieren')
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
   say('promptAction','Kopiert ✓')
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
  invalidRecipe=true;say('recipeResult',err.message+' Die Vorschau bleibt unverändert.')
  $('fixCopy').hidden=!$('recipe').value.trim()
  status('Bitte prüfe die eingefügte Antwort.',true);controls()
 }
}
$('recipe').oninput=e=>{
 clearRecipeNotice31()
 invalidRecipe=!!e.target.value.trim()
 updateIdeas31()
 if(invalidRecipe&&(e.inputType==='insertFromPaste'||e.target.value.trim().endsWith('}')))importAnswer()
 else {defaultHint();controls()}
}
$('apply').onclick=importAnswer
catalog();pauseLabel();render();requestAnimationFrame(playback)
setup32();setup31()
