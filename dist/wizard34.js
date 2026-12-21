'use strict'
// One brief, three screens. Editing the brief never saves or sends a programme.
let step34=1,template34=null
function brief34(summary){
 const v=aiValues32()
 const format={art:'Einzelmotiv',movie:'Film',live:'Abendshow'}[kind32]
 say('formatName',format)
 $('wishSummary').hidden=!v.wish
 say('wishSummary',v.wish)
 const text=v.copy==='title'?('„'+(v.title||'MALODIC')+'“'):v.copy==='none'?'Ohne Text':''
 const style=kind32==='live'?[v.clock?'Uhr alle '+v.clock+' min':'Ohne Uhr']:[v.paint.split(' ')[0],text]
 say('aiSummary',[format,v.mood,v.motion,...style,summary].filter(Boolean).join(' · '))
 $('promptAction').disabled=step34===2&&$('prompt').disabled
}
function showWizard34(open,locked){
 $('desk').classList.toggle('wizard34',open)
 $('stage').hidden=$('tabs').hidden=$('editor34').hidden=open
 $('ideas').hidden=!open
 $('promptAction').hidden=!open||step34===3
 $('reopen34').hidden=attachment?.format===scoreFormat32||!!attachment?.gif
 if(!open)return
 for(let i=1;i<=3;i++){
  $('step'+i).hidden=step34!==i
  $('point'+i).setAttribute('aria-current',step34===i?'step':'false')
  $('point'+i).classList.toggle('done34',step34>i)
 }
 $('wizardNav').classList.toggle('advance34',step34<3)
 $('wizardBack').hidden=step34===1
 $('other34').hidden=step34!==1
 $('manual34').hidden=!!editingArt||kind32!=='art'||!!attachment
 say('promptAction',step34===1?'Weiter zum Stil':'Prompt erstellen')
 $('promptAction').disabled=locked||step34===2&&$('prompt').disabled
}
function advance34(n){
 step34=n
 $('ideas').open=true
 refresh32()
 controls()
 window.scrollTo(0,0)
 $('heading'+n).focus({preventScroll:true})
}
function setup34(){
 $('wizardBack').onclick=()=>advance34(Math.max(1,step34-1))
 $('promptAction').onclick=()=>advance34(Math.min(3,step34+1))
 $('manual34').onclick=()=>{useText();moveUp();$('word').focus()}
 $('paste34').onclick=()=>{advance34(3);$('recipe').focus()}
 $('reopen34').onclick=()=>{
  $('recipe').value='';$('apply').hidden=true;invalidRecipe=false;clearRecipeNotice31()
  template34=null
  if(!attachment&&$('word').value.trim()){
   try{template34=design26(JSON.stringify({text:$('word').value,colors,speed,effect}))}catch{}
  }
  selectMode32(kindOf32(attachment),attachment)
  if(attachment||template34)say('wishHint','Beschreibe die Änderung. Der Prompt enthält dein bisheriges Motiv.')
  advance34(1)
 }
}
