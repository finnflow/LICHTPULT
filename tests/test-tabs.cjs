'use strict'
// Run with node tests/test-tabs.cjs. Run each tab's catalogue, dialogs, player
// and mailbox in a separate scope with shared storage and a local relay stub.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(path.resolve(__dirname,'../dist',file),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>x!=='instance.js').map(read).join('\n;')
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
  Option:class{},requestAnimationFrame:()=>0,cancelAnimationFrame(){},setInterval:()=>0,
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
  return {$,savedArt,tiles,candidates,modeButtons,get state(){return {pick,clip,savedShows,tab}}}
 `)(...Object.values(globals))
}
function text({$},word){
 $('newArt').click();$('word').value=word;$('word').oninput();$('saveItem').click()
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
 assert.match($('tourCaption').textContent,/Goldschnitt/)
 $('tourNext').click();assert.match($('tourCaption').textContent,/Seidenlicht/)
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
 input('idea-space').click()
 await input('prompt').click()
 assert.match(input('manualCopy').value,/Lichtring/)
 assert.match(input('manualCopy').value,/lichtpult-1/)
 input('demoArt').click()
 assert.equal(editor.state.clip.f.length,800)
 assert.equal(editor.state.clip.data.duration,32000)
 assert.equal(editor.savedArt.length,0)
 input('help').click()
 assert.ok(input('restoreFilm').disabled)
 input('close').click()
 input('saveItem').click()
 assert.equal(editor.savedArt.length,1)
 assert.equal(editor.state.clip.f.length,800)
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
 assert.equal(editor.state.clip.f.length,1200)
 assert.equal(input('fixCopy').hidden,true)
 input('saveItem').click()
 assert.deepEqual(editor.savedArt.map(r=>r.data.name),['Polarlicht','Nordlicht'])
 editor.tiles.get(37).click();input('newArt').click();input('useCurrent').click()
 await input('prompt').click()
 assert.ok(input('saveItem').disabled)
 assert.match(input('manualCopy').value,/silk30\.js/)
 assert.equal(editor.state.clip.f.length,800)
 console.log('Onboarding, local templates, first run, full-rate KI preview, restore without transfer and workshops OK')
}
async function main(){
 await guideTest()
 const filmTab=tab(new Map(),'receiver')
 assert.equal(filmTab.state.pick,0)
 assert.equal(filmTab.state.clip.master.slots,9)
 filmTab.tiles.get(32).click()
 assert.equal(filmTab.state.clip.data.duration,72000)
 assert.equal(filmTab.$('sendLabel').textContent,'Film aufs Schild')
 filmTab.$('solo').click()
 assert.equal(filmTab.state.clip.data.duration,18000)
 filmTab.$('solo').click()
 assert.equal(filmTab.state.clip.data.duration,72000)
 for(const id of [36,37]){
  filmTab.tiles.get(id).click()
  assert.equal(filmTab.state.clip.data.duration,32000)
  assert.equal(filmTab.state.clip.master.slots,9)
  assert.equal(filmTab.$('solo').hidden,true)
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
 const sender=tab(new Map(),'sender'),dest=new Map([['malodic-post-token','"mock"']])
 const stale=tab(dest,'receiver')
 text(tab(dest),'KEEP')
 sender.tiles.get(11).click();cut(sender,true);length(sender,60)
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
