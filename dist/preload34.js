'use strict'
// Only the original cut can be reused across selections. This is a RAM
// cache of the local encoder output, never a record of what is on a sign.
let premiereJob34
function renderJob34(master){
 const original=master.pick===32&&master.feature===true&&!master.score&&
  master.power===.85&&master.bpm===120&&master.fps===20&&master.beats===144&&master.slots===9
 if(original&&premiereJob34)return premiereJob34
 const job={parts:cinemaParts30(master),clips:[]}
 if(original)premiereJob34=job
 return job
}

function preload34(master){
 if(!master||typeof window==='undefined'||typeof window.requestIdleCallback!=='function')return
 const job=renderJob34(master)
 if(job!==premiereJob34||job.queued||job.sending||job.clips.length===master.slots)return
 // One program per idle callback. A foreground send can take over the
 // same generator immediately, without awaiting another idle deadline.
 function step(){
  if(job!==premiereJob34||job.sending)return
  try{
   job.clips.push(job.parts.next().value)
   if(job.clips.length<master.slots)window.requestIdleCallback(step)
  }catch{premiereJob34=null} // Report errors only on an explicit send.
 }
 job.queued=true
 window.requestIdleCallback(step)
}

async function prepare34(master,progress=()=>{}){
 const job=renderJob34(master)
 if(!job.sending)job.sending=(async()=>{
  while(job.clips.length<master.slots){
   progress('Film wird berechnet · '+(job.clips.length+1)+' von '+master.slots)
   await new Promise(resolve=>setTimeout(resolve,0))
   job.clips.push(job.parts.next().value)
  }
 })()
 try{
  await job.sending
  return job.clips.slice()
 }catch(error){
  if(job===premiereJob34)premiereJob34=null
  throw error
 }
}
