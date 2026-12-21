'use strict'
// Offline renderer for all six programmes. Inputs are explicit so that
// neither the generated film nor the browser UI can become build inputs.
const fs=require('node:fs'),path=require('node:path')
const {shrink}=require('./optimieren.cjs')
const read=file=>fs.readFileSync(path.resolve(__dirname,file),'utf8')
const target=path.resolve(__dirname,'../dist/film42.js')

const pairs=['iris flug','stadt regen','pendel chrom','finsternis kosmos','kibo uhuru',
 'eule fuchs','falter bluete','koi wal','band schrift'].map(x=>x.split(' '))
const settings=[[64,16],[256,0],[256,13],[256,0],[256,0],[128,13],[48,7],[30,19],[64,13]]
const reuse=new Set(['kibo','uhuru','wal'])
const renderers=pairs.flat().filter(x=>!reuse.has(x))
const calls=pairs.map(duo=>'['+duo.map(name=>name+(reuse.has(name)?41:42)).join(',')+']')
const app=['gif','native','art','club24','kinetic24','time25','event23','cathedral23',
 'mercury23','toast','wedding','beats','voyage27','party27','winter27','hearth27',
 'dinner29','wedding29','premiere29','finale30','opus30','foil30','silk30','set',
 'cuts30','reise41'].map(name=>'../dist/'+name)
const code=[...app,'pack','montage',...renderers,
 'linie/licht','linie/sound','linie/post','linie/lichtbild','linie/safari',
 'beat/grafik','beat/dj','beat/membrane44','beat/prism44','beat/klang44','beat/score',
 'warp/master','warp/flug44','warp/portal','personal/duo','personal/volley','personal/wandern','personal/hochzeit']
 .map(n=>read(n+'.js')).join('\n;')
const engine=Function('exports','module',code+`
;return {
  GifReader,shots42,packShow42,scenes:[${calls}],
  signs:[love43,safari43,meer43,sound43,post43,sky43,zug43,dance43,last43],
  lineMovie43,pen43,revised44,portal45,techno44,duo45,hochzeit45
}`)()

// Each pair fixes the palette budget and the temporal tolerance for one
// chapter. Keep chapter order and arithmetic stable across rebuilds.
// Opening is an edit. Preserve the original beat clocks and optimizer
// indices of the four flight cuts. The portal uses the third cut's beat
// clock. Reuse the other four chapters by reference.
const premiere=engine.revised44()
const flight={name:'Opening',count:200,draw:b=>b>=32&&b<48?engine.portal45(b/16-2):premiere(b),
 options:[[256,0],[64,23],[256,16],[128,4],[128,12]]}
const order=[{warp:0},{warp:1},{warp:2},{duo:1},{duo:2},{duo:3},{warp:3},{warp:4},{duo:5}]
const scores={
 techno:{name:'Techno',count:192,draw:engine.techno44,
  options:[[192,12],[64,19],[256,0],[256,12],[48,16],[256,0],[64,0],[64,16],[128,0]]},
 persoenlich:{name:'Zu zweit',count:200,draw:engine.duo45,
  options:[[256,8],[256,0],[256,0],[256,0],[192,12],[256,0]]},
 hochzeit:{name:'Hochzeit',count:200,draw:engine.hochzeit45,
  options:[[256,0],[256,0],[256,0],[256,0]]}
}

function entry(gif,count){
 const size=gif.length+36,r=new engine.GifReader(gif)
 if(size>80000||gif.at(-1)!==59||r.width!==64||r.height!==16||r.loopCount()!==0||r.numFrames()!==count||
    r.frameInfo(0).transparent_index!==null)throw Error('Ungültiges GIF oder zu großes Kapitel.')
 for(let i=0;i<count;i++){
  // The player patches the delay in place, directly before the descriptor.
  const h=r.frameInfo(i),k=h.data_offset-18
  if(h.x||h.y||h.width!==64||h.height!==16||h.interlaced||h.disposal!==1||h.has_local_palette||
     h.delay!==5||gif[k]!==33||gif[k+1]!==249||gif[k+2]!==4||gif[k+4]!==5||
     gif[k+5]!==0||gif[k+7]!==0||gif[k+8]!==44)
   throw Error('Unerwartetes Bildformat bei Bild '+i+'.')
 }
 return [size,Buffer.from(gif).toString('base64')]
}
function packed(i,name,frames,setting,count){
 const clip=engine.packShow42(frames,name,[setting])
 return entry(shrink(clip.data.gif,i),count)
}
function render(i){
 return packed(i,pairs[i].join(' + '),engine.shots42(i,engine.scenes[i]),settings[i],320)
}
function sign(i){
 const fn=engine.signs[i]
 return entry(engine.pen43(fn.name,engine.lineMovie43(fn())).data.gif,640)
}
function gift({name,count:n,draw,options},i){
 const frames=Array.from({length:n},(_,j)=>draw(16*(i+j/n)).map(x=>Math.round(x*.85)))
 return packed(i,name+i,frames,options[i],n)
}
function compile(progress=()=>{}){
 function series(key,count,make){
  const list=Array.from({length:count},(_,i)=>{
   try{return make(i)}
   catch(error){throw new Error(key+', Kapitel '+(i+1)+' – '+error.message,{cause:error})}
  })
  progress(key,list)
  return list
 }
 const kino=series('Kino',pairs.length,render)
 const signs=series('Lichtschrift',engine.signs.length,sign)
 const gifts={opening:[]}
 for(const [key,score] of Object.entries(scores))
  gifts[key]=series(score.name,score.options.length,i=>gift(score,i))
 const opening=series(flight.name,order.length,i=>{
  const {warp,duo}=order[i]
  return duo===undefined?gift(flight,warp):gifts.persoenlich[duo]
 })
 const refs=opening.map((chapter,i)=>{
  const {duo}=order[i]
  return duo===undefined?JSON.stringify(chapter):'sourceGifts44.persoenlich['+duo+']'
 })
 return 'const sourceReels42='+JSON.stringify(kino)+'\nconst sourceSigns43='+JSON.stringify(signs)+
  '\n\nconst sourceGifts44='+JSON.stringify(gifts)+'\nsourceGifts44.opening=['+refs.join(',')+']\n'
}
function main(args){
 if(args.length===1&&args[0]==='--help'){
  console.log('node film42/build.cjs [--write]\nOhne Option wird dist/film42.js nur geprüft.')
  return
 }
 if(args.length>1||(args.length&&args[0]!=='--write'))throw Error('Unbekannte Option. Hilfe mit --help.')
 const chapters=[]
 const src=Buffer.from(compile((key,list)=>{
  console.log(key+' · '+list.length+' Kapitel')
  list.forEach(([,data],i)=>chapters.push([key,i,data]))
 }))
 if(args[0]==='--write')fs.writeFileSync(target,src)
 const file=fs.readFileSync(target)
 if(!src.equals(file)){
  const mismatch=chapters.find(([,,data])=>!file.includes(data))
  const where=mismatch?mismatch[0]+', Kapitel '+(mismatch[1]+1):'Dateiformat oder Reihenfolge'
  throw Error('dist/film42.js weicht ab ('+where+'). Node '+process.version+' auf '+process.platform+'/'+process.arch+'.')
 }
 console.log('6 Programme · '+chapters.length+' Kapitel · '+src.length+' Bytes · dist/film42.js stimmt überein.')
}
if(require.main===module)main(process.argv.slice(2))
module.exports={compile,render}
