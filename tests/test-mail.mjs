// Node 22. Both ends of the relay run in this process, without a network or account.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mail} from '../server/relay.mjs'

const studio='https://studio.example.org',recipient='https://example.org'
const art={text:'KOMET',colors:['#CAFAFF','#8844FF'],effect:'wave',speed:105}

function setup(t){
 const key='local-test-only-'.repeat(4)
 let now=Date.UTC(2026,1,1),version=0,stored
 t.mock.method(Date,'now',()=>now)
 const network=t.mock.method(globalThis,'fetch',async()=>{throw Error('Network disabled')})
 t.after(()=>assert.equal(network.mock.callCount(),0,'relay must not use server-side fetch'))
 const bucket={
  async get(path){
   if(!stored)return null
   const snapshot=stored
   assert.equal(path,snapshot.path)
   return {etag:snapshot.etag,json:async()=>JSON.parse(snapshot.body)}
  },
  async put(path,body,{onlyIf}){
   if(stored?onlyIf.etagMatches!==stored.etag:onlyIf.etagDoesNotMatch!=='*')return null
   stored={path,body,etag:String(++version)}
   return {etag:stored.etag}
  }
 }
 const env={LICHTPULT_POST:key,LICHTPULT_ORIGIN:studio,BUCKET:bucket}
 async function check(res,status,label){
  assert.equal(res.status,status,label+' response status')
  assert.match(res.headers.get('cache-control'),/no-store/)
  const result=await res.json()
  assert(!JSON.stringify(result).includes(key))
  if(status>=400)assert.equal(typeof result.error,'string')
  return result
 }
 async function sign(action,payload={},status=200,extra={}){
  const headers={'content-type':'application/json',origin:studio,'x-lichtpult':'1',...extra}
  const body=JSON.stringify(payload)
  const req=new Request(studio+'/post/'+action,{method:'POST',headers,body})
  const result=await check(await mail(req,{LICHTPULT_POST:key},true,recipient),status,'sign '+action)
  if(status!==200)return result
  const {url,stamp,nonce,signature}=result
  assert.equal(url,recipient+'/post/'+action)
  assert(stamp&&nonce&&signature)
  return {url,stamp,nonce,signature,body}
 }
 async function deliver({url,...envelope},status=200,origin=studio){
  const headers={'content-type':'text/plain',origin}
  const req=new Request(url,{method:'POST',headers,body:JSON.stringify(envelope)})
  const res=await mail(req,env,false)
  const result=await check(res,status,'deliver '+url)
  if(res.ok)assert.equal(res.headers.get('access-control-allow-origin'),studio)
  if(origin!==studio)assert.notEqual(res.headers.get('access-control-allow-origin'),origin)
  return result
 }
 const owner=async(action,payload,status)=>deliver(await sign(action,payload),status)
 async function reader(action,payload={},status=200){
  const headers={'content-type':'application/json',origin:recipient}
  const req=new Request(recipient+'/post/'+action,{method:'POST',headers,body:JSON.stringify(payload)})
  return check(await mail(req,env,false),status,action)
 }
 async function pair(){
  const {code}=await owner('invite')
  const {token}=await reader('pair',{code})
  assert.equal(token.length,40)
  assert(!stored.body.includes(token))
  return token
 }
 return {owner,reader,pair,sign,deliver,advance:ms=>{now+=ms}}
}

test('Owner operations require an approved origin and signed delivery',async t=>{
 const {owner,reader,sign,deliver}=setup(t)
 for(const action of ['state','invite','send','unlink','cancel']){
  await deliver({url:recipient+'/post/'+action,body:'{}'},403)
  await sign(action,{},403,{origin:'https://other.example.org'})
  await sign(action,{},403,{'x-lichtpult':'0'})
 }
 for(const action of ['read','drop','leave'])await reader(action,{},401)
 assert.deepEqual(await owner('state'),{paired:false,count:0})
 await owner('send',{art},400)
})

test('Signed requests reject edited bodies, wrong origins, replays and expired timestamps',async t=>{
 const {sign,deliver,advance,reader}=setup(t)
 const edited=await sign('invite')
 await deliver({...edited,body:JSON.stringify({changed:true})},403)
 await deliver(await sign('invite'),403,'https://other.example.org')
 const expired=await sign('invite')
 advance(61000)
 await deliver(expired,403)
 const valid=await sign('invite')
 const {code}=await deliver(valid)
 await deliver(valid,403)
 await reader('pair',{code})
})

test('Codes last ten minutes, are replaced by new codes and may be redeemed only once',async t=>{
 const {owner,reader,advance}=setup(t)
 const undo=await owner('invite');await owner('cancel');await reader('pair',{code:undo.code},400)
 const invite=await owner('invite')
 assert.equal(invite.code.length,20)
 assert.equal(invite.until,Date.now()+600000)
 advance(600001)
 await reader('pair',{code:invite.code},400)
 const old=await owner('invite'),fresh=await owner('invite')
 await reader('pair',{code:old.code},400)
 advance(599999)
 const {token}=await reader('pair',{code:fresh.code})
 await reader('pair',{code:fresh.code},400)
 await owner('invite',{},400)
 assert.deepEqual(await owner('state'),{paired:true,count:0})
 assert.deepEqual(await reader('leave',{token}),{paired:false})
 await reader('pair',{code:fresh.code},400)
})

test('Send and read a motif, reject unauthorized readers and drop only the selected entry',async t=>{
 const {owner,reader,pair}=setup(t)
 const token=await pair(),at=Date.now()
 await owner('send',{art:{unrelated:true}},400)
 assert.deepEqual(await owner('send',{art}),{count:1})
 const {items}=await reader('read',{token})
 assert.equal(items.length,1)
 const [{id}]=items
 assert.equal(id.length,20)
 assert.deepEqual(items,[{id,at,art}])
 for(const action of ['read','drop','leave'])await reader(action,{id,token:'X'.repeat(40)},401)
 await owner('send',{art:{builtin:20}})
 assert.deepEqual(await owner('state'),{paired:true,count:2})
 assert.deepEqual(await reader('drop',{token,id}),{count:1})
 const remaining=await reader('read',{token})
 assert.deepEqual(remaining.items.map(entry=>entry.art),[{builtin:20}])
 await reader('drop',{token,id:remaining.items[0].id})
 assert.deepEqual(await reader('read',{token}),{items:[]})
 assert.deepEqual(await owner('state'),{paired:true,count:0})
})

test('A mixed film reaches the paired inbox unchanged and malformed scenes stay out',async t=>{
 const {owner,reader,pair}=setup(t)
 const token=await pair()
 const first={motif:36,beats:16,transition:'iris'}
 const film={format:'lichtpult-show-1',name:'Nordsee',bpm:120,transition:'fade',scenes:[
  first,{...art,beats:16},{format:'lichtpult-1',name:'Mond',beats:32,palette:['#000000','#FFFFFF'],light:'exp(-12*r*r)'}
 ]}
 for(const scenes of [null,{},[],Array(10).fill(first),[null],['film'],[[]],[{}],[film],
  [{...first,gif:'data'}],[{...first,script:'unknown'}],[{...first,text:'invalid'}]]){
  await owner('send',{art:{...film,scenes}},400)
 }
 await owner('send',{art:{...film,gif:'data'}},400)
 await owner('send',{art:{...film,script:'unknown'}},400)
 assert.deepEqual(await owner('state'),{paired:true,count:0})
 assert.deepEqual(await owner('send',{art:film}),{count:1})
 const one={...film,scenes:[first]}
 assert.deepEqual(await owner('send',{art:one}),{count:2})
 assert.deepEqual((await reader('read',{token})).items.map(item=>item.art),[one,film])
})

test('Only film envelopes get the 24000-character budget, with nine scenes allowed',async t=>{
 const {owner,reader,pair}=setup(t)
 const token=await pair()
 const scene={format:'lichtpult-1',name:'Licht',beats:16,palette:['#000000','#FFFFFF'],light:'t'}
 const film={format:'lichtpult-show-1',name:'Wellen',scenes:Array.from({length:9},()=>({...scene,vars:{}}))}
 // Pad formula strings to hit the exact boundary without long names or extra fields.
 for(const part of film.scenes){
  for(let i=0;i<5&&JSON.stringify(film).length<24000;i++){
   const key='v'+i
   part.vars[key]=''
   part.vars[key]='t'.padEnd(Math.min(600,24000-JSON.stringify(film).length))
  }
 }
 assert.equal(JSON.stringify(film).length,24000)
 assert.deepEqual(await owner('send',{art:film}),{count:1})
 await owner('send',{art:{...film,name:film.name+'!'}},400)
 await owner('send',{art:{...scene,light:'t'.padEnd(5000)}},400)
 assert.deepEqual((await reader('read',{token})).items.map(item=>item.art),[film])
})

test('Disconnecting from either end revokes the token and clears the mailbox',async t=>{
 const {owner,reader,pair}=setup(t)
 for(const action of ['unlink','leave']){
  const token=await pair()
  assert.deepEqual(await reader('read',{token}),{items:[]})
  await owner('send',{art})
  const result=action==='unlink'?await owner(action):await reader(action,{token})
  assert.deepEqual(result,{paired:false})
  assert.deepEqual(await owner('state'),{paired:false,count:0})
  await reader('read',{token},401)
  await owner('send',{art},400)
 }
})

test('Mail expires after 30 days and newer entries survive',async t=>{
 const {owner,reader,pair,advance}=setup(t)
 const token=await pair()
 await owner('send',{art})
 advance(30*86400000-1)
 await owner('send',{art:{builtin:20}})
 assert.equal((await owner('state')).count,2)
 advance(2)
 assert.equal((await owner('state')).count,1)
 assert.deepEqual((await reader('read',{token})).items.map(item=>item.art),[{builtin:20}])
})
