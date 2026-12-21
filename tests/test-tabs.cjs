'use strict'
// Run with node tests/test-tabs.cjs. Run each tab's catalogue, dialogs, player
// and mailbox in a separate scope with shared storage and a local relay stub.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(path.resolve(__dirname,'../dist',file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>x!=='instance.js').map(read).join('\n;')
// The mock DOM must not disguise missing elements after an editor change.
const ids=[...read('index.html').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(ids).size,ids.length)
for(const [,id] of source.matchAll(/(?:\$|say)\('([\w-]+)'[,)]/g))assert.ok(ids.includes(id),'Missing DOM element '+id)
class Element{
 constructor(tag){
  this.tag=tag;this.textContent='';this.value='';this.dataset={};this.style={setProperty(){}}
  this.children=[];this.classList={toggle(){},add(){},remove(){}}
  this.isConnected=true;this.width=448;this.height=112;this.lastChild={}
 }
 append(...args){this.children.push(...args)}
 add(...args){this.append(...args)}
 addEventListener(){}
 querySelectorAll(tag){return this.children.filter(c=>c.tag===tag)}
 setAttribute(name,val){this[name]=val}
 replaceChildren(){this.children=[]}
 showModal(){this.open=true}
 close(){this.open=false;this.onclose?.()}
 getContext(){return {fillRect(){},beginPath(){},arc(){},fill(){}}}
 click(){if(!this.disabled)return this.onclick?.()}
 focus(){}
 select(){}
}
let parcels=[],counter=0
function tab(memory,post='',hash=''){
 const elements=new Map()
 function get(id){
  if(!elements.has(id))elements.set(id,new Element(id))
  return elements.get(id)
 }
 const globals={
  document:{querySelector:get,getElementById:get,createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t),addEventListener(){}},
  window:{isSecureContext:true,addEventListener(){},scrollTo(){}},navigator:{userAgent:'Test'},
  localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},
  instance26:{art:[],label:'',post},matchMedia:()=>({matches:false}),
  location:{origin:'https://test.invalid',pathname:'/',protocol:'https:',hash},
  Option:class{constructor(text,value){this.textContent=text;this.value=String(value)}},requestAnimationFrame:()=>0,cancelAnimationFrame(){},setInterval:()=>0,
  exports:undefined,module:undefined,
  async fetch(url,opt){
   const obj=JSON.parse(opt.body)
   let val={}
   if(post==='sender'&&url.startsWith('/post'))val={url:'sim-'+url}
   else if(url==='sim-/post/state')val={paired:true,count:parcels.length}
   else if(url==='sim-/post/send')parcels.push({id:'m'+(++counter),at:Date.now(),art:JSON.parse(obj.body).art})
   else if(url==='/post/read')val={items:parcels.slice()}
   else if(url==='/post/drop')parcels=parcels.filter(x=>x.id!==obj.id)
   else throw Error('Unhandled '+url)
   return {ok:true,json:async()=>val}
  }
 }
 return Function(...Object.keys(globals),source+`
  const sent=[]
  function simulate(slots){
   navigator.bluetooth={requestDevice(){}}
   Object.defineProperties(panel,{capacity:{value:slots,configurable:true},selected:{value:true,configurable:true},connected:{value:true,configurable:true}})
   panel.send=async c=>{sent.push([c]);return {totalMs:3210,blocks:24}}
   panel.sendSequence=async clips=>{sent.push(clips);return {totalMs:18000,items:clips}}
  }
  const stepQuick=ms=>playback(quick40.start+quick40.held+ms)
  return {$,savedArt,tiles,candidates,modeButtons,sent,simulate,panel,show,GifReader,stepQuick,get state(){return {pick,clip,savedShows,tab}}}
 `)(...Object.values(globals))
}
function text({$},word){
 $('newArt').click();$('manual34').click();$('word').value=word;$('word').oninput();$('saveItem').click()
}
function show({$,candidates},id,name){
 $('tabShows').click();$('newShow').click()
 candidates.get(id).click();candidates.get(20).click();$('applyPicks').click()
 $('showName').oninput({target:{value:name}});$('saveItem').click()
}
async function mail({$},action){
 await $('post').click()
 const button=$('mailBody').children.find(e=>e.textContent===action)
 assert.ok(button,$('mailInfo').textContent);await button.click()
}
function cut({$},long){
 $('tempo').click()
 assert.equal($('filmChoices').hidden,false)
 $(long?'longCut':'shortCut').click();$('done').click()
}
function length(app,seconds){
 assert.equal(app.$('rate').textContent,seconds+' s')
 assert.equal(app.state.clip.data.duration,seconds*1000)
 assert.equal(app.state.clip.f.length,seconds===60?320:80)
}
function conflict({$}){assert.match($('status').textContent,/neu laden/)}
async function guideTest(){
 const gift=new Map([['malodic-start','37'],['malodic-power','0.4'],['malodic-tempo','104']])
 const app=tab(gift,'receiver'),{$}=app
 assert.equal($('sheet').open,true)
 assert.equal($('tour').hidden,false)
 assert.match($('tourHeading').textContent,/Papa/)
 assert.match($('tourCaption').textContent,/Premiere/)
 $('tourNext').click();assert.match($('tourCaption').textContent,/Warp/)
 $('tourNext').click();assert.match($('tourCaption').textContent,/Nordlicht/)
 $('tourBack').click();$('tourNext').click();$('tourNext').click()
 assert.equal($('sheet').open,false)
 assert.equal(app.state.pick,37)
 assert.ok(!tab(gift,'receiver').$('sheet').open)
 assert.ok(!tab(new Map(),'sender').$('sheet').open)
 assert.ok(!tab(new Map()).$('sheet').open)
 assert.ok(tab(gift,'receiver','#start').$('sheet').open)
 $('help').click();$('restartTour').click();$('close').click()
 $('help').click();$('restoreFilm').click()
 assert.equal(app.state.pick,32)
 assert.equal(app.state.clip.master.slots,9)
 assert.equal(app.state.clip.master.power,.85)
 assert.equal(app.state.clip.data.duration,72000)
 assert.equal($('sendLabel').textContent,'Film aufs Schild')
 assert.equal(gift.get('malodic-tempo'),'104')
 assert.equal(gift.get('malodic-start'),'37')
 assert.equal(gift.get('malodic-power'),'0.4')
 assert.equal(tab(gift,'receiver','#premiere').state.pick,32)
 const lab=tab(new Map(),'receiver','#werkstatt')
 assert.equal(lab.$('workshop').hidden,false)
 await lab.$('devCopy').click()
 assert.match(lab.$('devManual').value,/Mondsee/)
 const editor=tab(new Map(),'receiver','#ki'),input=editor.$
 assert.equal(editor.state.tab,'Custom')
 assert.ok(!input('sheet').open)
 assert.ok(input('ideas').open)
 assert.ok(input('saveItem').disabled)
 assert.equal(input('step1').hidden,false)
 assert.equal(input('step2').hidden,true)
 assert.equal(input('step3').hidden,true)
 assert.ok(input('stage').hidden)
 input('idea-space').click()
 input('promptAction').click()
 assert.equal(input('point2')['aria-current'],'step')
 assert.equal(input('step1').hidden,true)
 assert.equal(input('step2').hidden,false)
 input('aiMood').value='Kraftvoll';input('aiMood').oninput()
 input('aiColors').children[1].click()
 input('wizardBack').click()
 assert.match(input('wish').value,/Lichtring/)
 input('promptAction').click()
 assert.equal(input('aiMood').value,'Kraftvoll')
 input('promptAction').click()
 assert.equal(input('step3').hidden,false)
 assert.equal(input('promptAction').hidden,true)
 assert.equal(input('point3')['aria-current'],'step')
 assert.match(input('wishSummary').textContent,/Lichtring/)
 assert.match(input('promptPreview').value,/Kraftvoll/)
 assert.match(input('promptPreview').value,/#FFEAC0/)
 assert.match(input('promptPreview').value,/8 Schläge/)
 assert.equal(editor.savedArt.length,0)
 await input('prompt').click()
 assert.match(input('manualCopy').value,/Lichtring/)
 assert.match(input('manualCopy').value,/lichtpult-1/)
 input('recipe').value=JSON.stringify({...JSON.parse(read('../examples/pixel-nordlicht.json')),beats:64})
 input('recipe').oninput({target:input('recipe'),inputType:'insertFromPaste'})
 assert.equal(input('stage').hidden,false)
 assert.ok(!editor.state.clip.master)
 assert.ok(editor.state.clip.data.bytes.length<=50000)
 assert.ok(editor.state.clip.f.length<=192)
 assert.equal(editor.state.clip.data.duration,32000)
 assert.equal(editor.savedArt.length,0)
 input('help').click()
 assert.ok(input('restoreFilm').disabled)
 input('close').click()
 input('saveItem').click()
 assert.equal(editor.savedArt.length,1)
 assert.ok(editor.state.clip.f.length<=192)
 assert.equal(editor.savedArt[0].data.name,'Nordlicht')
 const copy=editor.savedArt[0]
 input('newArt').click();input('useCurrent').click()
 assert.ok(input('ideas').open)
 await input('prompt').click()
 assert.match(input('manualCopy').value,/Nordlicht/)
 const recipe=input('recipe')
 assert.equal(recipe.value,'')
 recipe.value='{"format":"lichtpult-1","bad":"unexpected"}'
 recipe.oninput({target:recipe,inputType:'insertFromPaste'})
 assert.ok(input('saveItem').disabled)
 assert.equal(input('fixCopy').hidden,false)
 await input('fixCopy').click()
 assert.match(input('fixManual').value,/Korrigiere bitte/)
 assert.ok(input('fixManual').value.includes(input('recipeResult').textContent))
 recipe.value='~~~json\n'+JSON.stringify({...copy.data,beats:96,name:'Polarlicht'})+'\n~~~'
 recipe.oninput({target:recipe,inputType:'insertFromPaste'})
 assert.ok(editor.state.clip.f.length<=192)
 assert.equal(editor.state.clip.data.duration,48000)
 assert.equal(input('fixCopy').hidden,true)
 input('saveItem').click()
 assert.deepEqual(editor.savedArt.map(r=>r.data.name),['Polarlicht','Nordlicht'])
 editor.tiles.get(32).click();input('newArt').click();input('useCurrent').click();input('promptAction').click();input('promptAction').click()
 await input('prompt').click()
 assert.ok(input('saveItem').disabled)
 assert.match(input('manualCopy').value,/opus30\.js/)
 assert.equal(editor.state.clip.master.slots,9)
 console.log('Onboarding, local templates, first run, compact KI preview, restore without transfer and workshops OK')
}
async function studioTest(){
 const design=JSON.parse(read('../examples/film32.json'))
 const memory=new Map()
 const a=tab(memory,'sender','#film'),{$}=a
 assert.equal(a.state.tab,'Custom')
 assert.equal($('modeMovie')['aria-pressed'],'true')
 assert.equal($('aiBeats').value,'96')
 assert.match($('aiSummary').textContent,/48 s · 9 Plätze/)
 $('aiBpm').value='151';$('aiBpm').oninput();assert.equal($('prompt').disabled,true)
 $('aiBpm').value='128';$('aiBpm').oninput()
 $('aiChapters').value='4';$('aiChapters').oninput()
 $('aiTransition').value='wipe';$('aiTransition').oninput()
 $('aiColors').children[2].click()
 $('idea-club').click();$('promptAction').click();$('promptAction').click();await $('prompt').click()
 const prompt=$('manualCopy').value
 for(const word of ['Polar','128','4 Szenen','96 Schlägen','wipe','36=Goldschnitt','37=Seidenlicht','KI-SHOWS.md','lichtpult-show-1','lichtpult-1','0 bis 1'])assert.ok(prompt.includes(word),word)
 assert.equal($('promptPreview').value,prompt)
 assert.equal($('promptAction').hidden,true)
 $('devFromIdea').click()
 assert.equal($('workshop').hidden,false)
 assert.match($('devWish').value,/128/)
 $('devBack').click()
 assert.equal($('sheet').open,false)
 assert.equal(a.state.tab,'Custom')
 assert.equal($('promptPreview').value,prompt)
 const paste=data=>{
  const field=$('recipe')
  field.value='~~~json\n'+JSON.stringify(data)+'\n~~~'
  field.oninput({target:field,inputType:'insertFromPaste'})
 }
 paste({...design,scenes:[{motif:80,beats:16}]})
 assert.match($('recipeResult').textContent,/Szene 1/)
 assert.equal($('saveItem').disabled,true)
 await $('fixCopy').click();assert.match($('fixManual').value,/lichtpult-show-1/)
 paste(design)
 assert.equal($('filmCard').hidden,false)
 assert.equal($('promptAction').hidden,true)
 assert.equal($('chapterRail').children.length,4)
 assert.equal($('saveItem').textContent,'Film speichern')
 assert.equal(a.state.clip.master.slots,9)
 assert.equal(a.state.clip.data.duration,48000)
 assert.equal(a.savedArt.length,0)
 await $('checkFilm').click()
 assert.match($('filmCheck').textContent,/9 Teile.*1.200 Bilder.*Nichts gesendet/)
 assert.equal(a.sent.length,0)
 $('chapterRail').children[1].click();$('cutLater').click()
 $('cutBeats').value='16';$('cutBeats').onchange()
 $('cutInto').value='cut';$('cutInto').onchange()
 assert.equal(a.state.clip.data.duration,40000)
 $('tempo').click();$('minus').click();$('done').click()
 assert.equal(a.state.clip.master.bpm,119)
 assert.equal(memory.has('malodic-tempo'),false)
 $('saveItem').click()
 assert.equal(a.state.tab,'List')
 const stored=a.savedArt[0].data
 assert.equal(stored.bpm,119)
 assert.equal(stored.scenes[2].name,'Polarmeer')
 assert.equal(stored.scenes[2].transition,'cut')
 assert.equal(stored.scenes[2].beats,16)
 assert.equal($('sendLabel').textContent,'Film aufs Schild')
 const b=tab(memory,'sender')
 b.tiles.get(a.state.pick).click()
 assert.equal(b.state.clip.master.bpm,119)
 assert.deepEqual(b.savedArt[0].data,stored)
 assert.equal(b.sent.length,0)
 b.simulate(3)
 await b.$('send').click()
 assert.equal(b.sent.length,0)
 assert.match(b.$('status').textContent,/Nichts gesendet/)
 b.simulate(9)
 await b.$('send').click()
 assert.equal(b.sent.length,1);assert.equal(b.sent[0].length,9)
 assert.equal(b.sent[0].reduce((ms,c)=>ms+c.data.duration,0),b.state.clip.data.duration)
 await mail(a,'An Papa senden')
 const dest=tab(new Map([['malodic-post-token','"mock"']]),'receiver')
 await mail(dest,'Übernehmen')
 assert.equal(parcels.length,0)
 assert.equal(dest.state.clip.master.slots,9)
 assert.deepEqual(dest.savedArt[0].data,stored)
 dest.$('editArt').click();await dest.$('prompt').click()
 assert.ok(dest.$('manualCopy').value.includes(JSON.stringify(stored)))
 assert.equal(dest.$('saveItem').textContent,'Als Variante speichern')
 const live=tab(new Map(),'receiver','#abendshow')
 assert.equal(live.$('modeLive')['aria-pressed'],'true')
 live.$('aiClock').value='15';live.$('aiClock').oninput()
 await live.$('prompt').click()
 assert.match(live.$('manualCopy').value,/lichtpult-live-1/)
 assert.match(live.$('manualCopy').value,/clock=15/)
 const liveReply=live.$('recipe')
 liveReply.value=JSON.stringify({format:'lichtpult-live-1',name:'Vom Empfang zum Club',picks:[36,14,31,37,17,18,33,35],seconds:120,clock:15})
 liveReply.oninput({target:liveReply,inputType:'insertFromPaste'})
 assert.equal(live.state.tab,'Plan')
 assert.equal(live.state.savedShows.length,0)
 assert.equal(live.$('interval').value,120)
 live.$('saveItem').click()
 assert.equal(live.state.tab,'Shows')
 assert.equal(live.state.savedShows[0].clock,15)
 assert.equal(live.sent.length,0)
 const c=tab(memory,'sender','#ki')
 assert.ok(!c.$('promptPreview').value.includes('Polarmeer'))
 c.$('modeLive').click()
 const bad=c.$('recipe');bad.value='{"format":"lichtpult-live-1","name":"X","picks":[2,2],"seconds":15,"clock":0}'
 bad.oninput({target:bad,inputType:'insertFromPaste'})
 assert.match(c.$('recipeResult').textContent,/verschiedene/)
 assert.equal(c.state.savedShows.length,0)
 console.log('Film prompt, draft cuts, simulated nine-slot transfer, preflight, library, inbox and live planning OK')
}
function premiereSettingsTest(){
 const memory=new Map([['malodic-start','32'],['malodic-power','0.4'],['malodic-tempo','104']])
 const saved=new Map(memory)
 const a=tab(memory),{$}=a
 const original=()=>{
  assert.equal(a.state.clip.master.power,.85)
  assert.equal(a.state.clip.master.bpm,120)
  assert.equal($('level').textContent,'85 %')
  assert.equal($('rate').textContent,'120 BPM')
  assert.equal($('resetPremiere').hidden,true)
 }
 function change(id,button,expected){
  $(id).click()
  assert.equal($('exact').value,expected)
  $(button).click();$('done').click()
 }
 original()
 change('light','plus',85)
 change('tempo','minus',120)
 assert.equal(a.state.clip.master.power,.86)
 assert.equal(a.state.clip.master.bpm,119)
 assert.equal($('resetPremiere').hidden,false)
 assert.match($('status').textContent,/neu laden/)
 assert.deepEqual(memory,saved)
 $('resetPremiere').click()
 original()
 change('tempo','minus',120)
 $('tabShows').click()
 assert.equal($('level').textContent,'40 %')
 assert.equal($('rate').textContent,'104 BPM')
 $('tabList').click();original()
 change('light','plus',85)
 a.tiles.get(0).click()
 assert.equal($('level').textContent,'40 %')
 assert.equal($('rate').textContent,'104 BPM')
 assert.equal($('resetPremiere').hidden,true)
 a.tiles.get(32).click();original()
 assert.deepEqual(memory,saved)
 a.tiles.get(0).click()
 change('tempo','plus',104)
 change('light','minus',40)
 assert.equal(memory.get('malodic-power'),'0.39')
 assert.equal(memory.get('malodic-tempo'),'105')
 $('help').click();$('restoreFilm').click();original()
 a.tiles.get(0).click()
 assert.equal($('level').textContent,'39 %')
 assert.equal($('rate').textContent,'105 BPM')
 assert.equal(a.sent.length,0)
 console.log('Original Premiere, independent dimmer and tempo, local reset and preserved preferences OK')
}
async function displayTest(){
 const memory=new Map(),a=tab(memory),{$,panel}=a
 a.simulate(9)
 text(a,'TANZ')
 const saved=new Map(memory),preview=a.state.clip
 await $('send').click()
 assert.equal(a.sent.length,1)
 assert.deepEqual(a.sent[0],[preview])
 assert.match($('status').textContent,/Vom Schild bestätigt · .* s ab Klick/)
 panel.send=async()=>({cached:true,totalMs:130})
 await $('send').click()
 assert.match($('status').textContent,/Bereits gespeichert · .* s ab Klick · Bitte Wiedergabe prüfen/)
 let count=0,finish,report='Einzelmotiv · 24 Blöcke'
 Object.defineProperty(panel,'report',{get:()=>report})
 panel.clearDisplay=()=>new Promise(resolve=>{count++;finish=resolve})
 await $('link').click()
 assert.equal($('bluetooth').hidden,false)
 assert.equal($('clearDisplay').hidden,false)
 assert.equal($('clearDisplay').open,false)
 assert.equal($('transferText').textContent,report)
 await $('clearConfirm').click()
 assert.equal(count,0)
 $('clearDisplay').open=true
 Object.defineProperty(a.show,'active',{value:true,configurable:true})
 await $('clearConfirm').click()
 Object.defineProperty(a.show,'active',{value:false})
 Object.defineProperty(panel,'busy',{value:true,configurable:true})
 await $('clearConfirm').click()
 Object.defineProperty(panel,'busy',{value:false})
 assert.equal(count,0)
 const pending=$('clearConfirm').click()
 assert.equal(count,1)
 assert.equal($('send').disabled,true)
 assert.equal($('disconnect').disabled,true)
 assert.equal($('clearConfirm').disabled,true)
 await $('clearConfirm').onclick()
 assert.equal(count,1)
 report='Schwarzes Bild · 1 Block'
 finish({totalMs:350})
 await pending
 assert.equal($('sheet').open,true)
 assert.equal($('clearDisplay').open,false)
 assert.match($('clearStatus').textContent,/Schwarzes Bild vom Schild bestätigt/)
 assert.equal($('transferText').textContent,report)
 assert.equal($('send').disabled,false)
 assert.equal($('disconnect').disabled,false)
 assert.equal(a.state.clip,preview)
 assert.deepEqual(memory,saved)
 panel.clearDisplay=async()=>{
  report='Fehler · Übertragung unterbrochen'
  Object.defineProperty(panel,'connected',{value:false,configurable:true})
  throw Error('Signal verloren')
 }
 $('clearDisplay').open=true
 await $('clearConfirm').click()
 assert.equal($('clearDisplay').hidden,true)
 assert.equal($('clearStatus').textContent,'Signal verloren')
 assert.equal($('stats').hidden,false)
 assert.equal($('transferText').textContent,report)
 $('close').click();await $('link').click()
 assert.equal($('stats').hidden,false)
 assert.equal($('transferText').textContent,report)
 assert.deepEqual(memory,saved)
 assert.equal($('reconnect36').hidden,false)
 let retry=0
 panel.connect=async()=>{retry++;Object.defineProperty(panel,'connected',{value:true,configurable:true})}
 await $('reconnect36').click()
 assert.equal(retry,1)
 assert.equal($('reconnect36').hidden,true)
 assert.equal($('clearDisplay').hidden,false)
 assert.equal($('clearDisplay').open,false)
 assert.equal(a.sent.length,1)
 assert.equal(a.state.clip,preview)
 console.log('Single transfer, confirmed blank display, active upload/show guards and error report OK')
}
async function compactLinkTest(){
 const memory=new Map(),a=tab(memory,'','#premiere'),{$,panel}=a
 a.simulate(9)
 await $('link').click()
 const open=()=>{$('compactLink36').open=true}
 open()
 await $('enableCompact36').onclick()
 assert.equal($('compactOn36').hidden,true)
 const send=panel.send
 panel.send=async()=>{throw Error('Keine Bestätigung')}
 await $('probe36').click()
 assert.equal($('probeChoice36').hidden,true)
 assert.equal($('clearStatus').textContent,'Keine Bestätigung')
 panel.send=send
 await $('probe36').click()
 assert.equal(a.sent[0][0].data.transparent36,true)
 assert.equal($('probeChoice36').hidden,false)
 await $('enableCompact36').click()
 assert.equal($('compactOn36').hidden,false)
 $('close').click()
 await $('send').click()
 const bytes=clips=>clips.reduce((n,c)=>n+c.data.bytes.length,0)
 assert.equal(a.sent[1].length,9)
 assert.equal(bytes(a.sent[1]),467381)
 assert.match($('status').textContent,/9 Plätze bestätigt · .* s ab Klick/)
 await $('link').click();open()
 await $('disableCompact36').click()
 assert.equal($('compactOn36').hidden,true)
 $('close').click();await $('send').click()
 assert.equal(bytes(a.sent[2]),668512)
 await $('link').click();open()
 await $('probe36').click();await $('enableCompact36').click()
 assert.equal($('compactOn36').hidden,false)
 Object.defineProperty(panel,'connected',{value:false,configurable:true})
 $('close').click();await $('link').click()
 assert.equal($('compactLink36').hidden,true)
 assert.equal($('compactOn36').hidden,true)
 console.log('Compact GIFs require an explicit successful test, preserve the master and reset on disconnect')
}
async function fastChanges37(){
 const a=tab(new Map(),'','#premiere'),{$,panel}=a
 a.simulate(9)
 let level=255
 Object.defineProperty(panel,'brightness',{configurable:true,get:()=>level})
 panel.setBrightness=async v=>{level=v;return v}
 assert.equal($('insertOpen37').hidden,true)
 await $('link').click()
 assert.equal($('dimmer37').hidden,false)
 $('dimmer37').open=true
 await $('dimmerSteps37').children[2].click()
 assert.equal(level,204)
 assert.equal($('level').textContent,'85 %')
 assert.equal(a.sent.length,0)
 $('close').click()
 await $('send').click()
 const original=a.sent[0]
 assert.equal(original.length,9)
 a.tiles.get(0).click()
 assert.equal($('insertOpen37').hidden,false)
 await $('insertOpen37').click()
 assert.equal($('splice37').hidden,false)
 assert.equal($('insertPause37').textContent,'Pause')
 $('insertPause37').click()
 assert.equal($('insertPause37').textContent,'Abspielen')
 assert.equal(a.sent.length,1)
 await $('sendInsert37').click()
 assert.equal(a.sent.length,2)
 const revised=a.sent[1]
 assert.equal(revised.length,9)
 assert.deepEqual(revised.map((c,i)=>c!==original[i]),[false,false,false,false,false,true,false,false,false])
 assert.equal(revised[5].data.duration,8000)
 assert.equal(revised[5].d.reduce((a,b)=>a+b),8000)
 assert.ok(revised[5].data.bytes.length<=80000)
 $('pause').click()
 await $('insertOpen37').click()
 assert.equal($('insertPause37').textContent,'Abspielen')
 $('slot37').value='2';$('slot37').onchange()
 await $('sendInsert37').click()
 assert.deepEqual(a.sent[2].map((c,i)=>c!==original[i]),[false,false,true,false,false,false,false,false,false])
 a.tiles.get(32).click()
 await $('send').click()
 assert.deepEqual(a.sent[3],original)
 a.tiles.get(0).click()
 a.simulate(1)
 await $('insertOpen37').click()
 await $('sendInsert37').click()
 assert.equal(a.sent.length,4)
 console.log('Panel dimming, single insert, slot selection, unchanged original and slot count guard OK')
}
async function directDisplay38(){
 const a=tab(new Map()),{$,panel}=a,preview=a.state.clip,calls=[]
 a.simulate(9)
 panel.sendClock=async sync=>{calls.push(['clock',sync]);return {totalMs:100,blocks:1}}
 panel.sendText=async(...args)=>{calls.push(['text',...args]);return {totalMs:120,blocks:1}}
 // The mock has no HTML parser. Supply the initial form values.
 $('text38').value='MALODIC'
 $('theme38').value='gold'
 $('pace38').value='215'
 const enter=value=>{$('text38').value=value;$('text38').oninput()}
 const choose=(id,value)=>{$(id).value=value;$(id).onchange()}
 const sync=()=>{$('sync38').checked=true;$('sync38').onchange()}
 $('open38').click()
 assert.equal($('sheet').open,true)
 assert.equal($('direct38').hidden,false)
 assert.equal($('word38')['aria-pressed'],'true')
 assert.match($('format38').textContent,/Schriftzug.*7 \/ 180/)
 for(const bad of ['   ','TANZ ✨','A'.repeat(181)]){
  enter(bad)
  assert.equal($('text38')['aria-invalid'],'true')
  assert.match($('hint38').textContent,/Zeichen|Erlaubt/)
  assert.equal($('send38').disabled,true)
  await $('send38').onclick()
  assert.equal($('sheet').open,true)
 }
 enter('Grüße')
 assert.equal($('text38')['aria-invalid'],'false')
 assert.equal($('send38').disabled,false)
 choose('theme38','mono')
 assert.equal($('pace38').disabled,true)
 assert.equal($('pause38').hidden,true)
 enter('Grüße für Papa')
 assert.match($('format38').textContent,/Laufschrift/)
 assert.equal($('pace38').disabled,false)
 assert.equal($('pause38').hidden,false)
 choose('theme38','ice');choose('pace38','235')
 $('pause38').click();assert.equal($('pause38').textContent,'Abspielen')
 $('pause38').click();assert.equal($('pause38').textContent,'Pause')
 $('clock38').click()
 assert.equal($('clock38')['aria-pressed'],'true')
 assert.equal($('letters38').hidden,true)
 assert.equal($('time38').hidden,false)
 assert.equal($('sync38').checked,false)
 assert.equal($('send38').textContent,'Uhr aufs Schild')
 sync()
 assert.equal($('send38').textContent,'Uhr stellen und senden')
 $('word38').click()
 assert.equal($('sync38').checked,false)
 assert.equal($('time38').hidden,true)
 assert.equal($('letters38').hidden,false)
 assert.equal($('send38').textContent,'Text aufs Schild')
 assert.deepEqual(calls,[])
 await $('send38').click()
 assert.deepEqual(calls,[['text','GRUESSE FUER PAPA','ice',235]])
 assert.equal($('sheet').open,false)
 $('open38').click();$('clock38').click();sync()
 $('close').click()
 $('open38').click()
 assert.equal($('sync38').checked,false)
 $('clock38').click()
 assert.equal($('sync38').checked,false)
 assert.equal($('send38').textContent,'Uhr aufs Schild')
 assert.equal(calls.length,1)
 await $('send38').click()
 $('open38').click();$('clock38').click();sync()
 await $('send38').click()
 assert.deepEqual(calls.slice(1),[['clock',false],['clock',true]])
 assert.equal(a.sent.length,0)
 assert.equal(a.state.clip,preview)
 assert.equal(a.savedArt.length,0)
 console.log('Direct text validation, style and speed, clock consent reset and explicit sends OK')
}
async function panorama39(){
 const a=tab(new Map(),'receiver','#panorama'),{$,panel}=a
 a.simulate(9)
 let reads=0,tag=null
 const calls=[]
 panel.sendGraphic=async(...args)=>{calls.push(args);return {totalMs:83,blocks:1}}
 panel.readVersion=async()=>{reads++;tag={tag:'PROJECT_X',code:30}}
 Object.defineProperties(panel,{version:{get:()=>tag},canReadVersion:{value:true}})
 const choose=(id,value)=>{$(id).value=value;$(id).onchange()}
 assert.equal($('sheet').open,true)
 assert.equal($('picture39')['aria-pressed'],'true')
 assert.equal($('scene39').value,'band')
 assert.equal($('theme38').value,'rose')
 assert.equal($('pace38').value,'215')
 assert.match($('format38').textContent,/9 Motive · 1 Platz/)
 assert.equal($('send38').textContent,'Panorama aufs Schild')
 $('prev39').click()
 assert.equal($('scene39').value,'8')
 $('next39').click();$('next39').click()
 assert.equal($('scene39').value,'film')
 assert.match($('format38').textContent,/3 Plätze/)
 $('next39').click()
 assert.equal($('scene39').value,'serie')
 assert.match($('format38').textContent,/9 Plätze/)
 choose('theme38','mono')
 assert.equal($('pace38').disabled,true)
 assert.equal($('pause38').hidden,false)
 $('next39').click()
 assert.equal($('pause38').hidden,true)
 $('clock38').click();$('sync38').checked=true;$('picture39').click()
 assert.equal($('sync38').checked,false)
 choose('scene39','xyz')
 assert.equal($('send38').disabled,true)
 choose('theme38','rose');choose('scene39','band')
 assert.equal(calls.length+reads+a.sent.length,0)
 await $('send38').click()
 assert.deepEqual(calls,[['band','rose',215]])
 assert.equal($('back39').hidden,false)
 await $('back39').click()
 assert.equal(a.sent.length,1)
 assert.equal(a.sent[0].length,9)
 assert.equal(a.sent[0].reduce((n,c)=>n+c.data.bytes.length,0),668512)
 assert.equal($('back39').hidden,true)
 await $('back39').onclick()
 assert.equal(a.sent.length,1)
 $('open38').click();$('picture39').click();choose('scene39','film')
 await $('send38').click()
 assert.equal(a.sent[1].length,3)
 assert.deepEqual(a.sent[1].map(c=>c.data.frames),[192,192,192])
 await $('link').click()
 assert.equal($('model39').hidden,false)
 await $('read39').click()
 assert.equal(reads,0)
 $('model39').open=true
 await $('read39').click()
 assert.equal(reads,1)
 assert.match($('tag39').textContent,/PROJECT_X\nCode 30/)
 assert.equal(a.sent.length,2)
 assert.equal(calls.length,1)
 console.log('Panorama preview, explicit fallback, original return and read-only version query OK')
}
async function quickStart40(){
 const memory=new Map([['malodic-start','37'],['malodic-power','0.39'],['malodic-tempo','105']])
 const saved=new Map(memory)
 const a=tab(memory,'receiver','#schnellstart'),{$,panel}=a
 assert.equal($('sheet').open,true)
 assert.equal($('quick40').hidden,false)
 assert.equal($('tour').hidden,true)
 assert.equal($('quickOpen40').hidden,false)
 assert.equal(a.state.pick,32)
 assert.equal(a.state.clip.master.power,.85)
 assert.equal(a.state.clip.master.bpm,120)
 const chapters=$('chapters40').children,extras=$('extras40').children
 assert.equal(chapters.length,9)
 assert.equal(extras.length,3)
 assert.deepEqual(chapters.map(p=>p.children[2].textContent),['0:00','0:08','0:16','0:24','0:32','0:40','0:48','0:56','1:04'])
 assert.deepEqual(extras.map(p=>p.children[1].textContent),['Aurum','Warp','Zugabe'])
 assert.equal($('experiment40').open,false)
 a.simulate(9)
 for(const p of [...chapters,...extras]){
  p.click()
  assert.equal(p['aria-pressed'],'true')
  assert.equal([...chapters,...extras].filter(b=>b['aria-pressed']==='true').length,1)
 }
 $('pause40').click();assert.equal($('pause40').textContent,'Abspielen')
 $('pause40').click();assert.equal($('pause40').textContent,'Pause')
 assert.equal($('rotate40').hidden,true)
 await $('rotate40').onclick()
 await $('extended40').onclick()
 assert.equal(a.sent.length,0)
 await $('original40').click()
 const original=a.sent[0]
 assert.equal(original.length,9)
 assert.equal(original.reduce((sum,c)=>sum+c.data.bytes.length,0),668512)
 assert.match($('result40').textContent,/\d+ ms ab Klick · 0\/9 Treffer · 9 nachgeladen/)
 for(const [index,p] of chapters.entries()){
  p.click()
  assert.equal($('rotate40').hidden,false)
  await $('solo40').click()
  assert.equal(a.sent.at(-1).length,1)
  assert.equal(a.sent.at(-1)[0],original[index])
  assert.equal(a.sent.at(-1)[0].data.duration,8000)
  await $('rotate40').click()
  assert.equal(a.sent.at(-1).length,9)
  a.sent.at(-1).forEach((part,i)=>assert.equal(part,original[(index+i)%9]))
 }
 const singles=[]
 for(const [index,p] of extras.entries()){
  p.click()
  await $('solo40').click()
  const [part]=a.sent.at(-1)
  assert.equal(part.shot.pick,[0,20,33][index])
  assert.equal(part.data.duration,[8000,4000,8000][index])
  singles.push(part)
 }
 const before=a.sent.length
 $('experiment40').open=true
 await $('extended40').click()
 assert.match($('result40').textContent,/4.096 Byte/)
 assert.equal(a.sent.length,before)
 Object.defineProperty(panel,'canReadVersion',{value:true})
 await $('extended40').click()
 const extended=a.sent.at(-1)
 assert.equal(extended.length,9)
 assert.ok(extended.slice(0,7).every(c=>c.data.reserve40))
 assert.equal(extended.reduce((sum,c)=>sum+c.data.duration,0),88000)
 assert.deepEqual(extended[7].data.bytes,singles[0].data.bytes)
 assert.deepEqual(extended[8].data.bytes,singles[2].data.bytes)
 await $('original40').click()
 a.sent.at(-1).forEach((part,i)=>assert.equal(part,original[i]))
 a.simulate(3)
 await $('original40').click()
 assert.match($('result40').textContent,/Nichts gesendet/)
 assert.equal(a.sent.length,before+2)
 a.simulate(9)
 let finish,calls=0
 panel.send=()=>new Promise(resolve=>{calls++;finish=resolve})
 const pending=$('solo40').click()
 assert.ok($('solo40').disabled&&$('original40').disabled)
 await $('solo40').onclick()
 assert.equal(calls,1)
 finish({cached:true})
 await pending
 assert.match($('result40').textContent,/1\/1 Treffer · nichts nachgeladen/)
 panel.sendSequence=async()=>({items:Array.from({length:9},(_,i)=>({cached:i!==4}))})
 await $('original40').click()
 assert.match($('status').textContent,/8\/9 Treffer · 1 nachgeladen/)
 panel.send=async()=>{throw Error('Signal verloren')}
 await $('solo40').click()
 assert.equal($('result40').textContent,'Signal verloren')
 assert.equal($('solo40').disabled,false)
 $('close').click()
 await $('solo40').onclick()
 assert.equal(calls,1)
 $('quickOpen40').click()
 assert.equal($('experiment40').open,false)
 assert.equal($('chapters40').children.length,9)
 $('close').click()
 Object.defineProperty(panel,'setupMs',{value:214.8})
 await $('link').click()
 assert.equal($('setup40').hidden,false)
 assert.match($('setup40').textContent,/215 ms/)
 $('close').click()
 a.tiles.get(20).click()
 assert.equal($('quickOpen40').hidden,true)
 assert.deepEqual(memory,saved)
 const offline=tab(new Map(),'','#schnellstart')
 await offline.$('solo40').click()
 assert.equal(offline.$('instructions').hidden,false)
 assert.equal(offline.sent.length,0)
 console.log('Schnellstart with 9 original cues, rotated lists, singles, guarded 88 s cut, restore, cache and failures OK')
}
async function scenesAndCompact41(){
 const memory=new Map([['malodic-start','37'],['malodic-power','0.37'],['malodic-tempo','107']])
 const saved=new Map(memory)
 const a=tab(memory,'receiver','#gipfel'),{$,panel,sent}=a
 const gallery=$('gallery41').children,slider=$('time41')
 const sceneActions=['scene40','reel40','summit40','journey40','restore40']
 const filmActions=['solo40','rotate40','original40','glanz40','extended40']
 const pages=['premierePage41','reelPage41'],lengths=['length72','length88','length96']
 const press=(buttons,i)=>assert.deepEqual(buttons.map(b=>b['aria-pressed']),buttons.map((_,j)=>String(i===j)))
 const set=(key,value,obj=panel)=>Object.defineProperty(obj,key,{value,configurable:true})
 const assertLocked=busy=>{
  for(const id of [...pages,...lengths,...sceneActions,...filmActions,'calm41','time41'])
   assert.equal($(id).disabled,busy,id)
  for(const tile of [...gallery,...$('chapters40').children,...$('extras40').children])assert.equal(tile.disabled,busy)
 }
 const send=async(id,count,seconds)=>{
  const before=sent.length
  await $(id).click()
  assert.equal(sent.length,before+1,id+' · '+$('result40').textContent)
  const parts=sent.at(-1)
  assert.equal(parts.length,count)
  assert.equal(parts.reduce((n,c)=>n+c.data.duration,0),seconds*1000)
  assert.ok(parts.every(c=>c.data.bytes.length<=80000))
  return parts
 }
 const blocked=async(...actions)=>{
  const before=sent.length
  for(const id of actions)await $(id).onclick()
  assert.equal(sent.length,before)
 }
 assert.equal($('sheet').open,true)
 assert.equal($('quick40').hidden,false)
 assert.equal($('tour').hidden,true)
 assert.equal($('scenes41').hidden,false)
 assert.equal($('filmPage41').hidden,true)
 assert.equal(gallery.length,4)
 press(pages.map($),1);press(gallery,0)
 assert.equal(slider.max,'319')
 assert.equal(slider.value,'0')
 assert.equal(a.state.pick,32)
 a.simulate(9)
 let connects=0
 set('connected',false)
 panel.connect=async()=>{connects++;set('connected',true)}
 // Capture what was actually painted while scrubbing across the two programmes.
 let dots=[]
 const screen=$('screen41'),ctx=screen.getContext()
 ctx.fill=()=>dots.push(ctx.fillStyle)
 screen.getContext=()=>ctx
 function scrub(i){
  dots=[]
  slider.value=String(i);slider.oninput()
  assert.equal(slider['aria-valuetext'],$('seconds41').textContent)
  assert.equal(dots.length,1024)
  return dots
 }
 const left=scrub(159),right=scrub(160)
 assert.notDeepEqual(left,right)
 a.stepQuick(250)
 assert.equal(slider.value,'160')
 scrub(319);$('pause40').click();a.stepQuick(110)
 assert.equal(slider.value,'1')
 for(const [i,tile] of gallery.entries()){
  tile.click();press(gallery,i)
  assert.equal($('summit40').hidden,i!==0)
  assert.equal(slider.max,i?'159':'319')
  assert.equal(slider.value,'0')
  assert.ok($('about41').textContent)
 }
 await blocked('summit40',...filmActions)
 $('premierePage41').click()
 press(pages.map($),0)
 assert.equal($('filmPage41').hidden,false)
 await blocked(...sceneActions,'extended40')
 $('reelPage41').click()
 press(gallery,3)
 gallery[0].click()
 set('busy',true);await blocked(...sceneActions);set('busy',false)
 set('active',true,a.show);await blocked(...sceneActions);set('active',false,a.show)
 assert.equal(connects,0)
 assert.equal(sent.length,0)
 assert.deepEqual(memory,saved)

 // A legacy device may still receive the original on explicit request.
 set('canReadVersion',false)
 await blocked('scene40','reel40','summit40','journey40')
 assert.equal(connects,1)
 assertLocked(false)
 const original=await send('restore40',9,72)
 assert.equal(original.reduce((sum,c)=>sum+c.data.bytes.length,0),668512)
 set('canReadVersion',true)
 set('capacity',1);await blocked('scene40')
 set('capacity',4);await blocked('reel40')
 set('capacity',8);await blocked('summit40','journey40','restore40')
 set('capacity',2)
 const pending=send('scene40',2,16)
 assertLocked(true)
 gallery[2].onclick();$('premierePage41').onclick()
 press(gallery,0);press(pages.map($),1)
 await blocked(...sceneActions)
 const summit=await pending
 assertLocked(false)
 set('capacity',5)
 const reel=await send('reel40',5,40)
 assert.equal(new Set(reel).size,5)
 assert.ok(reel.every(c=>c.data.frames===160&&c.d.every(t=>t===50)))
 summit.forEach((c,i)=>assert.equal(c,reel[i]))
 // Cached preview frames must come from the encoded GIFs.
 for(const i of [159,160]){
  const clip=summit[Math.floor(i/160)],gif=new a.GifReader(clip.data.gif)
  const rgba=new Uint8ClampedArray(4096),painted=scrub(i)
  for(let j=0;j<=i%160;j++)gif.decodeAndBlitFrameRGBA(j,rgba)
  for(let k=0;k<1024;k++){
   const rgb=rgba.subarray(k*4,k*4+3)
   if(rgb.some(Boolean))assert.equal(painted[k],'rgb('+rgb.join(',')+')')
   else assert.doesNotMatch(painted[k],/^rgb\(/)
  }
 }
 set('capacity',1)
 for(let i=1;i<gallery.length;i++){
  gallery[i].click()
  const single=await send('scene40',1,8)
  assert.equal(single[0],reel[i+1])
 }
 const sendOne=panel.send,sendMany=panel.sendSequence
 set('selected',false)
 await blocked('scene40');assertLocked(false)
 set('selected',true)
 panel.send=async()=>{throw Error('Signal verloren')}
 await blocked('scene40');assertLocked(false)
 assert.equal($('result40').textContent,'Signal verloren')
 panel.send=sendOne
 set('capacity',9)
 gallery[0].click()
 panel.sendSequence=async parts=>{
  sent.push(parts)
  return {attempts:2,items:parts.map(c=>({cached:summit.includes(c)}))}
 }
 const joined=await send('summit40',9,88)
 assert.match($('result40').textContent,/2\/9/)
 summit.forEach((c,i)=>assert.equal(joined[i+7],c))
 panel.sendSequence=sendMany
 const pending112=send('journey40',9,112)
 assertLocked(true)
 await blocked(...sceneActions)
 const trip=await pending112
 assertLocked(false)
 assert.ok(trip.every(p=>p.data.reel41&&p.d.every(t=>t===50)))
 const repeat=await send('journey40',9,112)
 trip.forEach((c,i)=>assert.equal(repeat[i],c))
 assert.equal(trip[6].d.length,320)
 const afterTrip=await send('restore40',9,72)
 original.forEach((c,i)=>assert.ok(Buffer.from(c.data.bytes).equals(Buffer.from(afterTrip[i].data.bytes))))

 $('premierePage41').click()
 $('experiment40').open=true
 press(lengths.map($),1)
 assert.equal($('calm41').checked,false)
 $('length72').click();press(lengths.map($),0)
 $('calm41').checked=true
 set('capacity',6);await blocked('extended40')
 set('capacity',7)
 const short=await send('extended40',7,72)
 short.forEach((c,i)=>{assert.ok(c.data.reserve40);assert.equal(c,joined[i])})
 $('length96').click();press(lengths.map($),2)
 set('capacity',8);await blocked('extended40')
 set('capacity',9)
 const more=send('extended40',9,96)
 assertLocked(true)
 $('length72').onclick();$('reelPage41').onclick()
 press(lengths.map($),2);press(pages.map($),0)
 await blocked('extended40')
 const long=await more
 assertLocked(false)
 short.forEach((c,i)=>assert.equal(c,long[i]))
 assert.ok(long.slice(7).every(c=>c.data.group41&&c.data.duration===12000&&c.data.frames===240))
 $('calm41').checked=false
 const regular=await send('extended40',9,96)
 for(let i=0;i<6;i++)assert.deepEqual(regular[i].data.bytes,short[i].data.bytes)
 assert.notDeepEqual(regular[6].data.bytes,short[6].data.bytes)
 assert.equal(regular[7],long[7]);assert.equal(regular[8],long[8])
 $('length88').click()
 const pair=await send('extended40',9,88)
 for(let i=0;i<7;i++)assert.equal(pair[i],regular[i])
 assert.deepEqual(pair.slice(7).map(c=>c.shot.pick),[0,33])
 $('reelPage41').click()
 set('canReadVersion',false)
 const restored=await send('restore40',9,72)
 restored.forEach((c,i)=>assert.equal(c,original[i]))
 $('close').click()
 await blocked(...sceneActions)
 assert.deepEqual(memory,saved)
 const offline=tab(new Map(),'receiver','#szenen')
 assert.equal(offline.$('scenes41').hidden,false)
 await offline.$('scene40').click()
 assert.equal(offline.$('instructions').hidden,false)
 assert.equal(offline.sent.length,0)
 console.log('Scene preview, scrub, five-part reel, two-part summit, compact cuts, caching, locking and original fallback OK')
}
async function glanzTest40(){
 const a=tab(new Map(),'receiver','#schnellstart'),{$,panel,GifReader}=a
 const button=$('glanz40'),originalButton=$('original40')
 assert.equal($('experiment40').open,false)
 assert.equal(a.sent.length,0)
 a.simulate(8)
 await button.click()
 assert.equal(a.sent.length,0)
 assert.match($('result40').textContent,/neun Plätze/)
 assert.equal(button.disabled,false)
 a.simulate(9)
 await originalButton.click()
 const original=a.sent[0],source=original.map(c=>Buffer.from(c.data.bytes))
 assert.equal(source[8].length,73521)
 // A non-film cue must not change the order or the first 64 seconds.
 $('extras40').children[1].click()
 assert.equal($('rotate40').hidden,true)
 let submissions=0,variant
 panel.sendSequence=async parts=>{
  submissions++;variant=parts
  return {items:parts.map((_,i)=>({cached:i<8}))}
 }
 const pending=button.click()
 assert.ok(button.disabled&&originalButton.disabled&&$('solo40').disabled)
 await button.onclick()
 await originalButton.onclick()
 await pending
 assert.equal(submissions,1)
 assert.equal(button.disabled,false)
 assert.match($('result40').textContent,/Premiere mit ruhigem Glanz bestätigt · \d+ ms ab Klick · 8\/9 Treffer · 1 nachgeladen/)
 assert.equal($('status').textContent,$('result40').textContent)
 assert.equal(variant.length,9)
 assert.equal(variant.reduce((n,c)=>n+c.data.duration,0),72000)
 assert.equal(variant.reduce((n,c)=>n+c.data.bytes.length,0),667659)
 for(let i=0;i<8;i++){
  assert.equal(variant[i],original[i])
  assert.deepEqual(Buffer.from(variant[i].data.bytes),source[i])
 }
 const last=variant[8],bytes=Buffer.from(last.data.bytes)
 assert.equal(bytes.length,72668)
 assert.equal(bytes.readUInt32BE(32),bytes.length-36)
 assert.deepEqual(bytes.subarray(36),Buffer.from(last.data.gif))
 assert.equal(last.d.length,160)
 assert.ok(last.d.every(d=>d===50))
 const frames=c=>{
  const r=new GifReader(c.data.gif),a=new Uint8ClampedArray(4096)
  assert.equal(r.numFrames(),160)
  return Array.from({length:160},(_,i)=>{
   const h=r.frameInfo(i)
   assert.deepEqual([h.delay,h.x,h.y,h.width,h.height,h.transparent_index],[5,0,0,64,16,null])
   r.decodeAndBlitFrameRGBA(i,a)
   return a.slice()
  })
 }
 // Use the physical slant of the softbox to track the white highlight
 // across the loop, measuring decoded GIFs instead of the RGB preview.
 const first=frames(original[0])
 function check(c){
  const window=frames(c).slice(140).concat(first.slice(0,6))
  let step=0,jump=0,prev
  for(const a of window){
   let intensity=0,weight=0,x=0
   for(let i=0;i<1024;i++){
    const r=a[4*i],g=a[4*i+1],b=a[4*i+2]
    const w=Math.max(0,Math.min(r,g,b)-137)**2
    intensity+=.2126*r+.7152*g+.0722*b
    x+=w*((i%64)+.43*((i>>6)-7.5));weight+=w
   }
   assert.ok(weight>0)
   x/=weight
   if(prev){
    step=Math.max(step,Math.abs(x-prev.x))
    jump=Math.max(jump,Math.abs(intensity/prev.intensity-1))
   }
   prev={x,intensity}
  }
  return {step,jump}
 }
 const before=check(original[8]),after=check(last)
 assert.ok(before.step>14&&before.jump>.05)
 assert.ok(after.step<2&&after.jump<.02)
 await originalButton.click()
 assert.equal(submissions,2)
 assert.match($('result40').textContent,/^Premiere bestätigt/)
 variant.forEach((c,i)=>assert.deepEqual(Buffer.from(c.data.bytes),source[i]))
 Object.defineProperty(panel,'busy',{value:true,configurable:true})
 await button.onclick()
 assert.equal(submissions,2)
 Object.defineProperty(panel,'busy',{value:false,configurable:true})
 panel.sendSequence=async()=>{submissions++;throw Error('Signal verloren')}
 await button.click()
 assert.equal($('result40').textContent,'Signal verloren')
 assert.ok(!button.disabled&&!originalButton.disabled)
 $('close').click()
 await button.onclick()
 assert.equal(submissions,3)
 console.log('Optional glanz finale, decoded reflection, busy and error guards, reports and original restore OK')
}
async function standby45(){
 const gift=tab(new Map(),'receiver','#opening')
 gift.simulate(9)
 let awake=0,connected=false,connects=0
 Object.defineProperties(gift.panel,{
  connected:{configurable:true,get:()=>connected},
  powerState:{configurable:true,get:()=>connected?awake:null}
 })
 gift.panel.connect=async()=>{connected=true;connects++}
 gift.panel.setDisplayPower=async value=>{awake=Number(value)}
 gift.$('reelPage41').click();gift.$('spiele42').click()
 assert.equal(gift.$('typ42').value,'opening')
 assert.equal(connects,0)
 gift.$('quickLink45').hidden=false
 await gift.$('quickLink45').click()
 assert.equal(connects,1)
 assert.equal(awake,0)
 assert.equal(gift.$('quickPower45').hidden,false)
 await gift.$('quickPower45').click()
 assert.equal(awake,1)
 assert.equal(gift.sent.length,0)
 const a=tab(new Map(),'receiver','#premiere'),{$,panel}=a
 assert.equal($('power45').hidden,true)
 assert.equal($('wake45').hidden,true)
 a.simulate(9)
 let state=0,finish
 const requests=[]
 Object.defineProperty(panel,'powerState',{get:()=>state,configurable:true})
 panel.setDisplayPower=async value=>{requests.push(value);await new Promise(r=>{finish=r});state=+value}
 await $('link').click()
 assert.deepEqual(requests,[])
 assert.equal($('power45').textContent,'Anzeige einschalten')
 $('close').click()
 assert.equal($('wake45').hidden,false)
 const p=$('wake45').click()
 assert.deepEqual(requests,[true])
 assert.equal($('power45').disabled,true)
 await $('wake45').click()
 finish();await p
 assert.equal($('wake45').hidden,true)
 await $('link').click()
 assert.equal($('power45').textContent,'Anzeige ausschalten')
 const off=$('power45').click()
 finish();await off
 assert.equal($('wake45').hidden,false)
 $('close').click();$('quickOpen40').click()
 assert.equal($('quickPower45').hidden,false)
 assert.deepEqual(requests,[true,false])
 const quick=$('quickPower45').click()
 finish();await quick
 assert.equal($('quickPower45').hidden,true)
 assert.deepEqual(requests,[true,false,true])
 assert.equal(a.sent.length,0)
 $('close').click()
 await $('link').click()
 panel.setDisplayPower=async()=>{throw Error('Status fehlt')}
 await $('power45').click()
 assert.equal($('clearStatus').textContent,'Status fehlt')
 assert.equal($('power45').disabled,false)
 assert.equal($('power45').textContent,'Anzeige ausschalten')
 state=null
 $('close').click();await $('link').click()
 assert.equal($('power45').hidden,true)
 assert.equal($('wake45').hidden,true)
 console.log('Standby uses deliberate clicks only, keeps the programme, recovers from faults and hides unsupported controls')
}
async function giftShows44(){
 const {listReels42,readReel42,start44,tempos44,GifReader,frame44}=Function('exports','module',['gif.js','native.js','film42.js','lichtspiele42.js'].map(read).join('\n;')+';return {listReels42,readReel42,start44,tempos44,GifReader,frame44}')()
 const ids=Array.from({length:9},(_,i)=>i)
 for(const bad of ['constructor','__proto__','delete',1,null,'tech']){
  assert.throws(()=>readReel42(0,bad))
 }
 for(const bad of [null,5,0,123,128.8,150,NaN])assert.throws(()=>readReel42(0,'techno',bad))
 assert.throws(()=>readReel42(4,'hochzeit'))
 assert.throws(()=>listReels42([0,2,2],'opening'))
 for(const bpm of tempos44){
  const clips=listReels42([8,3,7,5,6,0,1,2,4],'techno',bpm)
  let time=0,count=0
  const q={pen42:'techno',bpm44:bpm,cut42:0}
  for(const c of clips){
   const reader=new GifReader(c.data.gif)
   for(let i=0;i<192;i++){
    assert.equal(start44('techno',bpm,count),time)
    assert.equal(frame44(q,time),count)
    const d=reader.frameInfo(i).delay*10
    assert.ok([30,40,50].includes(d))
    assert.equal(d,c.d[i])
    time+=d;count++
    assert.ok(Math.abs(time-count*5000/bpm)<=5.001)
   }
  }
  assert.equal(frame44(q,time),0)
 }
 for(const [name,n,size,ms] of [['opening',9,200,72000],['techno',9,192,67500],['persoenlich',6,200,48000],['hochzeit',4,200,32000]]){
  const a=tab(new Map(),'receiver','#'+name),{$,panel,sent}=a
  assert.equal($('typ42').value,name)
  assert.equal($('bilder42').children.length,n)
  assert.equal($('zeit42').max,''+(n*size-1))
  assert.equal($('tempo42').hidden,true)
  assert.equal($('bpm44').hidden,name!=='techno')
  assert.equal($('paar44').hidden,n!==9)
  assert.equal(sent.length,0)
  a.simulate(n)
  Object.defineProperty(panel,'canReadVersion',{value:true,configurable:true})
  await $('senden42').click()
  assert.equal(sent.length,1)
  assert.equal(sent[0].length,n)
  assert.equal(sent[0].reduce((z,c)=>z+c.data.duration,0),ms)
  const names=sent[0].map(c=>c.shot.name)
  for(const c of sent[0]){
   assert.ok(c.data.bytes.length<=80000)
   assert.equal(c.d.length,size)
   assert.equal(c.d.reduce((v,k)=>v+k),c.shot.cycle)
  }
  if(name==='opening'){
   assert.deepEqual(names,['Auftakt','Sternenflug','Aufbruch','Am Kibo','Uhuru Peak','Volleyball','Disc-Wurf','Einschlag','Für Papa'])
   for(const [stamp,chapter] of [[400,'Aufbruch'],[1200,'Disc-Wurf'],[1400,'Einschlag'],[1600,'Für Papa']]){
    $('zeit42').value=String(stamp);$('zeit42').oninput()
    assert.ok($('now41').textContent.endsWith(chapter))
   }
  }
  else assert.ok(!names.includes('Sternenflug'))
  if(n===9){
   $('paar44').click()
   await $('senden42').click()
   assert.deepEqual(sent[1].map(c=>c.shot.name),name==='techno'?['Disc-Wurf','Drop']:['Disc-Wurf','Einschlag'])
  }
  if(name==='techno'){
   $('gesamt42').click()
   $('zeit42').value='1152';$('zeit42').oninput()
   assert.match($('now41').textContent,/Drop/)
   assert.match($('lauf42').textContent,/0:45/)
   $('bpm44').value='120';$('bpm44').onchange()
   assert.match($('senden42').textContent,/72 s/)
   assert.match($('now41').textContent,/Drop/)
   const count=sent.length
   $('opening44').click()
   assert.equal($('typ42').value,'opening')
   assert.equal(sent.length,count)
  }
 }
 console.log('Gift routes, separate shows, disc into next chapter, tempo and cumulative timing OK')
}

async function projection42(){
 const memory=new Map([['malodic-start','37']]),saved=new Map(memory)
 const a=tab(memory,'receiver','#lichtspiele'),{$,panel,sent}=a
 assert.equal($('welt42').hidden,false)
 assert.equal($('scenes41').hidden,true)
 assert.equal($('filmPage41').hidden,true)
 assert.equal($('bilder42').children.length,9)
 assert.match($('senden42').textContent,/144 s/)
 assert.match($('lauf42').textContent,/2:24/)
 const tiles=$('bilder42').children.slice()
 tiles[4].click()
 assert.match($('now41').textContent,/Kilimandscharo/)
 $('zeit42').value='2879';$('zeit42').oninput()
 assert.match($('now41').textContent,/Auf Band/)
 assert.equal($('pause40').textContent,'Abspielen')
 assert.equal($('lauf42').textContent,'2:23 / 2:24')
 $('kurz42').click()
 assert.match($('senden42').textContent,/48 s/)
 $('mix42').click()
 for(const id of ['senden42','zeit42','leeren42','pause40'])assert.equal($(id).disabled,true,id)
 await $('senden42').onclick()
 tiles[4].click();tiles[5].click();tiles[4].click()
 assert.equal(tiles[5].children[2].textContent,'1')
 assert.equal(tiles[4]['aria-pressed'],'false')
 assert.match($('senden42').textContent,/Solo senden · 16 s/)
 assert.equal(sent.length,0)
 const set=(k,v)=>Object.defineProperty(panel,k,{value:v,configurable:true})
 a.simulate(1)
 set('canReadVersion',false)
 await $('senden42').click()
 assert.equal(sent.length,0)
 assert.match($('result40').textContent,/4.096/)
 set('canReadVersion',true)
 await $('senden42').click()
 assert.equal(sent.length,1)
 assert.equal(sent[0][0].shot.name,'Mondwald')
 tiles[4].click();tiles[8].click()
 assert.equal(tiles[8].children[2].textContent,'3')
 await $('senden42').click()
 assert.match($('result40').textContent,/3 Plätze/)
 assert.equal(sent.length,1)
 a.simulate(9)
 let unlock
 const send=panel.sendSequence
 panel.sendSequence=clips=>new Promise(resolve=>{unlock=()=>resolve(send(clips))})
 const first=$('senden42').click()
 for(const id of ['tempo42','typ42','gesamt42','mix42','pause40','leeren42','senden42','zurueck42','zeit42','spiele42','kurz42','premierePage41'])
  assert.equal($(id).disabled,true,id)
 assert(tiles.every(t=>t.disabled))
 tiles[4].onclick();$('kurz42').onclick();await $('senden42').onclick()
 unlock();await first
 panel.sendSequence=send
 assert.deepEqual(sent[1].map(x=>x.shot.name),['Mondwald','Kilimandscharo','Auf Band'])
 assert.equal(sent[1][0],sent[0][0])
 assert(!tiles.some(t=>t.disabled))
 $('gesamt42').click()
 const tempo=t=>{$('tempo42').value=String(t);$('tempo42').onchange()}
 tempo(4)
 assert.match($('senden42').textContent,/115,2 s/)
 await $('senden42').click()
 assert.equal(sent[2].length,9)
 assert.ok(sent[2].every(c=>c.d.length===320&&c.d.every(t=>t===40)&&c.shot.cycle===12800))
 const mode=m=>{$('typ42').value=m;$('typ42').onchange()}
 mode('linie')
 assert.equal($('zeit42').max,'5759')
 assert.equal($('lauf42').textContent.slice(-4),'3:50')
 $('mix42').click();tiles[1].onclick()
 assert.equal($('senden42').disabled,true)
 const next=$('bilder42').children
 next[1].click();next[2].click()
 $('leeren42').click()
 assert.equal($('senden42').disabled,true)
 tempo(3);$('kurz42').click()
 assert.match($('senden42').textContent,/57,6 s/)
 await $('senden42').click()
 assert.deepEqual(sent[3].map(x=>x.shot.name),['Safari','Seewind','Zugabe'])
 assert.ok(sent[3].every(c=>c.d.length===640&&c.d.every(t=>t===30)))
 $('gesamt42').click();tempo(5)
 assert.match($('senden42').textContent,/288 s/)
 assert.match($('lauf42').textContent,/4:48/)
 await $('senden42').click()
 assert.equal(sent[4].length,9)
 $('reelPage41').click()
 assert.equal($('welt42').hidden,true)
 await $('senden42').onclick();await $('zurueck42').onclick()
 assert.equal(sent.length,5)
 $('spiele42').click()
 assert.equal($('welt42').hidden,false)
 mode('film')
 set('canReadVersion',false)
 await $('zurueck42').click()
 assert.equal(sent[5].length,9)
 assert.equal(sent[5].reduce((n,c)=>n+c.data.bytes.length,0),668512)
 $('close').click()
 await $('senden42').onclick()
 assert.equal(sent.length,6)
 assert.deepEqual(memory,saved)
 const direct=tab(new Map(),'receiver','#lichtschrift')
 assert.equal(direct.$('typ42').value,'linie')
 assert.equal(direct.$('welt42').hidden,false)
 assert.equal(direct.sent.length,0)
 console.log('Both programmes, custom order, speed, preview, locks and original fallback OK')
}

async function main(){
 await standby45()
 await giftShows44()
 await projection42()
 await scenesAndCompact41()
 await glanzTest40()
 await quickStart40()
 await panorama39()
 await directDisplay38()
 await fastChanges37()
 await compactLinkTest()
 premiereSettingsTest()
 await displayTest()
 await studioTest()
 await guideTest()
 const manual=tab(new Map(),'receiver','#ki')
 manual.$('manual34').click()
 manual.$('word').value='TANZ';manual.$('word').oninput();manual.$('reopen34').click()
 manual.$('promptAction').click();manual.$('promptAction').click()
 assert.match(manual.$('promptPreview').value,/TANZ/)
 assert.equal(manual.sent.length,0)
 const filmTab=tab(new Map(),'receiver')
 assert.equal(filmTab.state.pick,32)
 assert.equal(filmTab.state.clip.master.slots,9)
 filmTab.tiles.get(32).click()
 assert.equal(filmTab.state.clip.data.duration,72000)
 assert.equal(filmTab.$('sendLabel').textContent,'Film aufs Schild')
 for(const id of [11,12,13,36,37])assert.ok(!filmTab.tiles.has(id))
 filmTab.simulate(3)
 await filmTab.$('send').click()
 assert.equal(filmTab.sent.length,0)
 assert.match(filmTab.$('status').textContent,/Nichts gesendet/)
 filmTab.simulate(9)
 await filmTab.$('send').click()
 assert.equal(filmTab.sent[0].length,9)
 assert.equal(filmTab.sent[0].reduce((n,c)=>n+c.data.bytes.length,0),668512)
 for(const id of [0,34,35,14,31,33,21,17,18]){
  filmTab.tiles.get(id).click()
  assert.equal(filmTab.$('sendLabel').textContent,'Aufs Schild')
  assert.ok(!filmTab.state.clip.master)
  assert.ok(filmTab.state.clip.data.bytes.length<=50000)
  await filmTab.$('send').click()
  assert.deepEqual(filmTab.sent.at(-1),[filmTab.state.clip])
 }
 const memory=new Map(),a=tab(memory),b=tab(memory)
 text(a,'HELLO');text(a,'PARTY')
 const id=a.savedArt[0].id
 show(a,id,'Mix')
 const before=new Map(memory)
 text(b,'STALE');conflict(b)
 assert.equal(b.state.tab,'Custom')
 assert.equal(b.$('word').value,'STALE')
 assert.deepEqual(memory,before)
 const c=tab(memory),d=tab(memory),e=tab(memory)
 assert.deepEqual(c.savedArt.map(r=>r.data.text),['PARTY','HELLO'])
 assert.deepEqual(c.state.savedShows[0].picks,[id,20])
 show(c,c.savedArt[1].id,'Set')
 const newer=new Map(memory)
 show(d,id,'Late mix');conflict(d)
 e.tiles.get(e.savedArt[1].id).click();e.$('deleteArt').click();e.$('remove').click();conflict(e)
 assert.deepEqual(memory,newer)
 const f=tab(memory)
 assert.deepEqual(f.state.savedShows.map(s=>s.name),['Set','Mix'])
 f.$('tabShows').click();f.modeButtons.get(f.state.savedShows[0]).click()
 f.$('configure').click();f.$('deleteShow').click()
 text(c,'NEW')
 const newest=new Map(memory)
 f.$('remove').click();conflict(f)
 assert.deepEqual(memory,newest)
 console.log('Stale creation, show updates and deletion of linked entries blocked without overwriting either list')
 const sender=tab(new Map([['malodic-start','11']]),'sender'),dest=new Map([['malodic-post-token','"mock"']])
 const stale=tab(dest,'receiver')
 text(tab(dest),'KEEP')
 assert.equal(sender.state.pick,11);cut(sender,true);length(sender,60)
 await mail(sender,'An Papa senden')
 assert.equal(parcels[0].art.long,true)
 await mail(stale,'Übernehmen')
 assert.match(stale.$('mailInfo').textContent,/neu laden.*bleibt im Postfach/)
 assert.equal(parcels.length,1)
 const receiver=tab(dest,'receiver')
 await mail(receiver,'Übernehmen')
 assert.equal(parcels.length,0)
 assert.equal(receiver.savedArt[1].data.text,'KEEP')
 length(receiver,60)
 assert.deepEqual(receiver.state.clip.data.bytes,sender.state.clip.data.bytes)
 cut(receiver,false);length(receiver,15)
 cut(receiver,true);length(receiver,60)
 receiver.$('pin').click()
 const reloaded=tab(dest,'receiver')
 length(reloaded,60)
 reloaded.tiles.get(20).click();reloaded.tiles.get(receiver.state.pick).click()
 length(reloaded,60)
 show(reloaded,receiver.state.pick,'Short cut in show')
 assert.equal(reloaded.state.clip.data.duration,15000)
 console.log('Conflicted mail retained, reload, 60s playback, switch to 15s and back, pin and short playlist cut OK')
 for(const builtin of [11,12,13]){
  parcels.push({id:'legacy'+builtin,at:Date.now(),art:{builtin}})
  const old=tab(new Map([['malodic-post-token','"mock"']]),'receiver')
  await mail(old,'Übernehmen')
  length(old,15);cut(old,true);length(old,60)
 }
 console.log('All three legacy film entries default to 15s and allow switching to 60s')
}
main().catch(e=>{console.error(e);process.exitCode=1})
