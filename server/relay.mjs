// One private sender, one paired recipient. Expose the sender handler ONLY
// behind owner authentication. The shared server secret never goes to clients.
const reply=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const reject=(error,status=400)=>reply({error},status)
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function random(n){
 const bytes=crypto.getRandomValues(new Uint8Array(n))
 return Array.from(bytes,v=>alphabet[v&31]).join('')
}
async function digest(s){
 const result=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
 return Array.from(new Uint8Array(result),v=>v.toString(16).padStart(2,'0')).join('')
}
const outgoing=['state','invite','send','unlink','cancel']
const incoming=['pair','read','drop','leave']
const bytes=text=>new TextEncoder().encode(text)
const importKey=key=>crypto.subtle.importKey('raw',bytes(key),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
const signed=(action,stamp,nonce,body)=>bytes(JSON.stringify(['lichtpult-post-1',action,stamp,nonce,body]))
const denied=()=>reject('Zugriff verweigert.',403)
// Only the client compiles formulas and checks timing. The relay accepts a
// bounded list of data scenes, never scripts, nested shows or image payloads.
function showEnvelope(art){
 const {scenes}=art
 if(typeof art.name!=='string'||!Array.isArray(scenes)||!scenes.length||scenes.length>9)return false
 if(Object.keys(art).some(k=>!['format','name','bpm','transition','scenes'].includes(k)))return false
 return scenes.every(scene=>{
  if(!scene||typeof scene!=='object'||Array.isArray(scene)||!Number.isInteger(scene.beats))return false
  const keys=Number.isInteger(scene.motif)?['motif']:
   typeof scene.text==='string'?['text','colors','effect','speed']:
   scene.format==='lichtpult-1'?['format','name','palette','vars','light']:null
  return keys&&Object.keys(scene).every(k=>k==='beats'||k==='transition'||keys.includes(k))
 })
}
async function handleMail(request,env,sender=false,target=''){
 const url=new URL(request.url),action=url.pathname.split('/').pop()
 const owner=outgoing.includes(action),mime=request.headers.get('content-type')||''
 if(request.method!=='POST'||!(/^application\/json\b/i.test(mime)||(!sender&&owner&&/^text\/plain\b/i.test(mime))))return reject('Anfrage nicht unterstützt.',405)
 const key=env.LICHTPULT_POST
 if(!key||key.length<40)return reject('Postfach nicht eingerichtet.',503)
 if(Number(request.headers.get('content-length'))>125000)return reject('Motiv zu groß.',413)
 let body=await request.text(),once
 if(body.length>120000)return reject('Motiv zu groß.',413)
 if(sender){
  if(!owner)return reject('Unbekannte Aktion.')
  if(request.headers.get('x-lichtpult')!=='1'||(request.headers.has('origin')&&request.headers.get('origin')!==url.origin))return denied()
  const stamp=Date.now(),nonce=random(24)
  const mac=await crypto.subtle.sign('HMAC',await importKey(key),signed(action,stamp,nonce,body))
  const signature=Array.from(new Uint8Array(mac),b=>b.toString(16).padStart(2,'0')).join('')
  return reply({url:target+'/post/'+action,stamp,nonce,signature})
 }
 if(owner){
  if(!env.LICHTPULT_ORIGIN||request.headers.get('origin')!==env.LICHTPULT_ORIGIN)return denied()
  let parcel
  try{parcel=JSON.parse(body)}catch{return denied()}
  if(!parcel||typeof parcel.body!=='string')return denied()
  const {stamp,nonce,signature}=parcel
  if(!Number.isSafeInteger(stamp)||stamp>Date.now()+5000||Date.now()-stamp>60000||
     typeof nonce!=='string'||nonce.length!==24||typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature))return denied()
  const mac=Uint8Array.from(signature.match(/../g),v=>parseInt(v,16))
  body=parcel.body
  if(!await crypto.subtle.verify('HMAC',await importKey(key),mac,signed(action,stamp,nonce,body)))return denied()
  once={nonce,stamp}
 }
 if(!owner&&!incoming.includes(action))return reject('Unbekannte Aktion.')
 let data
 try{data=JSON.parse(body)}catch{return reject('Ungültige Eingabe.')}
 if(!data||typeof data!=='object')return reject('Ungültige Eingabe.')
 const bucket=env.BUCKET,path='lichtpult/post-v1.json'
 const obj=await bucket.get(path)
 const box=obj?await obj.json():{items:[]}
 const now=Date.now()
 if(once){
  box.used=(box.used||[]).filter(v=>v.stamp>=now-60000)
  if(box.used.some(v=>v.nonce===once.nonce))return denied()
  box.used.push(once)
 }
 const items=box.items.filter(item=>item.at>now-30*86400000)
 const paired=!!box.reader
 if(!owner&&action!=='pair'){
  if(!paired||typeof data.token!=='string'||data.token.length!==40||await digest(data.token)!==box.reader)return reject('Bitte das Postfach erneut verbinden.',401)
 }
 const persist=async response=>{
  const result=await bucket.put(path,JSON.stringify(box),{onlyIf:obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'}})
  return result?reply(response):reject('Postfach wurde gerade geändert. Bitte nochmals versuchen.',409)
 }
 if(action==='state')return reply({paired,count:items.length})
 if(action==='invite'){
  if(paired)return reject('Bereits verbunden. Trenne zuerst die bisherige Verbindung.')
  const code=random(20)
  box.invite=await digest(code);box.until=now+600000
  return persist({code,until:box.until})
 }
 if(action==='cancel'){
  if(paired)return reject('Bereits verbunden. Der Code ist nicht mehr gültig.')
  delete box.invite;delete box.until
  return persist({cancelled:true})
 }
 if(action==='pair'){
  if(paired||!box.invite||!box.until||now>box.until||typeof data.code!=='string'||data.code.length!==20||await digest(data.code)!==box.invite)
   return reject('Code ungültig oder abgelaufen. Bitte einen neuen Code anfordern.')
  const token=random(40)
  box.reader=await digest(token);delete box.invite;delete box.until
  return persist({token})
 }
 if(action==='unlink'||action==='leave'){
  delete box.reader;delete box.invite;delete box.until;box.items=[]
  return persist({paired:false})
 }
 if(action==='read'){
  if(items.length!==box.items.length){box.items=items;return persist({items})}
  return reply({items})
 }
 if(action==='drop'){
  box.items=items.filter(v=>v.id!==data.id)
  return persist({count:box.items.length})
 }
 if(action==='send'){
  if(!paired)return reject('Verbindet zuerst das Postfach.')
  if(items.length>=16)return reject('Postfach voll. Zuerst ein Motiv übernehmen oder entfernen.')
  const art=data.art
  if(!art||typeof art!=='object'||Array.isArray(art))return reject('Motiv nicht unterstützt.')
  const show=art.format==='lichtpult-show-1'
  if(JSON.stringify(art).length>(show?24000:art.gif?110000:5000))return reject('Motiv nicht unterstützt.')
  if(show){
   if(!showEnvelope(art))return reject('Ungültige Show.')
  }else if(!art.gif&&!art.text&&art.format!=='lichtpult-1'&&!Number.isInteger(art.builtin))return reject('Unbekanntes Motiv.')
  box.items=[{id:random(20),at:now,art},...items]
  return persist({count:box.items.length})
 }
 return reject('Unbekannte Aktion.')
}
export async function mail(request,env,sender,target){
 let res
 try{res=await handleMail(request,env,sender,target)}
 catch{res=reject('Postfach momentan nicht erreichbar. Bitte erneut versuchen.',503)}
 if(!sender&&env.LICHTPULT_ORIGIN&&request.headers.get('origin')===env.LICHTPULT_ORIGIN){
  res.headers.set('Access-Control-Allow-Origin',env.LICHTPULT_ORIGIN)
  res.headers.set('Vary','Origin')
 }
 return res
}
