'use strict'
// No browser or Bluetooth required. LICHTPULT_JSC may point at a standalone
// JavaScriptCore shell on systems where the macOS binary is unavailable.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../dist'))
const read=file=>fs.readFileSync(file,'utf8')
const files=[...read(path.join(dist,'index.html')).matchAll(/<script src="([a-z0-9-]+\.js)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
 .map(x=>path.join(dist,x))
const source=files.map(read).join('\n;')
const init=Function('Math','exports','module',source+';return {master30,compileCinema30,uxPrepare}')
const api=init(Math)
const render=({master30,compileCinema30})=>compileCinema30(master30(32,.85,120)).map(c=>c.data.bytes)
const original=render(api)

// Captured from the verified 72-second V8 cut, before the histogram change.
// These are the nine complete, escaped programme-start packets. The panel
// sees a different key if content, slot, count or repeat count changes.
const starts=[
 '01000c0206123f2cf9000205080f0009020503',
 '01000c02063f72a63f0002051749020509020503',
 '01000c0206aac8781e0002051f13020609020503',
 '01000c02066ed49c490002052a62020709020503',
 '01000c0206b20206c87700020530dd0409020503',
 '01000c0206c2d83feb00020537100509020503',
 '01000c020655625fab0002052bbc0609020503',
 '01000c0206e55c256b00020517b90709020503',
 '01000c0206df2c41220002051f310809020503'
]
function compare(actual){
 assert.equal(actual.length,9)
 for(const [i,bytes] of actual.entries()){
  assert.equal(bytes.length,original[i].length,'Length of programme '+(i+1))
  const diff=bytes.findIndex((v,k)=>v!==original[i][k])
  assert.equal(diff,-1,'Programme '+(i+1)+' differs at byte '+diff)
 }
}

test('The original Premiere retains every programme-start packet, including slot and count',()=>{
 assert.equal(original.reduce((sum,c)=>sum+c.length,0),668512)
 const actual=original.map((bytes,i)=>Buffer.from(api.uxPrepare(bytes,true,i,original.length).start).toString('hex'))
 assert.deepEqual(actual,starts)
})

test('A different last bit in pow(4, .67) cannot change the GIF palette or programme bytes',()=>{
 // Exercise this regression even on machines without a second JS engine.
 const alt=Object.create(Math)
 alt.pow=(base,exponent)=>base===4&&exponent===.67?2.53151318794056:Math.pow(base,exponent)
 assert.equal(original[0][553],164)
 compare(render(init(alt)))
})

const jsc=process.env.LICHTPULT_JSC||'/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc'
test('Local JavaScriptCore and V8 emit byte-identical Premiere programmes',
 {skip:!process.env.LICHTPULT_JSC&&!fs.existsSync(jsc)?'JavaScriptCore shell unavailable':false},()=>{
  const script=`
   const source=${JSON.stringify(files)}.map(f=>readFile(f)).join('\\n;')
   const api=Function('exports','module',source+';return {master30,compileCinema30}')()
   print(JSON.stringify((${render.toString()})(api)))
  `
  const output=execFileSync(jsc,['-e',script],{encoding:'utf8',maxBuffer:5*1024*1024,timeout:60000})
  const data=output.split('\n').find(line=>line.startsWith('[['))
  assert.ok(data,'Missing JavaScriptCore output')
  compare(JSON.parse(data))
 })
