'use strict'
// Entwicklungswerkzeug. Nur die sechs GIFs und die ersten 800 ms der Premiere.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const {original}=require('./analyse.cjs')
const {motive}=require('./zugaben41.cjs')
function vorlagen(){
 const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../../../dist'))
 const read=name=>fs.readFileSync(path.join(dist,name),'utf8')
 const names=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
  .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
 const {compact34,previewFrames,GifReader}=Function('exports','module',
  names.map(read).join('\n;')+';return {compact34,previewFrames,GifReader}')()
 const zusatz=[20,22,25,23,18,24].flatMap((id,k)=>{
  const c=compact34(id,.85,120),gif=new GifReader(c.data.gif)
  if(c.shot.name!==motive[k]||gif.width!==64||gif.height!==16||gif.numFrames()!==80||
     c.d.length!==80||c.d.some((ms,i)=>ms!==50||gif.frameInfo(i).delay!==5))
   throw Error('Motiv oder Takt geändert. '+motive[k])
  return previewFrames(c)
 })
 return zusatz.concat(original().slice(0,16))
}
function pack(frames){
 // Gamma-Näherung für die Helligkeit. Mittelwert pro 2 × 2 LEDs, vier Bit.
 const out=Buffer.alloc(frames.length*128)
 for(const [i,rgb] of frames.entries()){
  const groups=new Float64Array(256)
  for(let n=0;n<1024;n++)for(let c=0;c<3;c++)
   groups[(n>>7)*32+((n%64)>>1)]+=(rgb[3*n+c]/255)**.75
  for(let k=0;k<256;k++)out[i*128+(k>>1)]|=Math.round(groups[k]*15/12)<<(k%2*4)
 }
 return out
}
if(require.main===module){
 const buf=zlib.gzipSync(pack(vorlagen()),{level:9})
 fs.writeFileSync(path.join(__dirname,'zugaben41.bin.gz'),buf)
 console.log('496 Helligkeitsmuster, '+buf.length+' Byte komprimiert.')
}
module.exports={vorlagen,pack}
