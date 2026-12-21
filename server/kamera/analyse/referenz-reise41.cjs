'use strict'
// Entwicklungswerkzeug. Erzeugt ausschließlich aus den fünf ausgelieferten
// Einzelprogrammen eine gemeinsame Helligkeitsreferenz für die vier Szenen.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
function app(){
 const dist=path.resolve(process.env.LICHTPULT_DIST||path.join(__dirname,'../../../dist'))
 const read=name=>fs.readFileSync(path.join(dist,name),'utf8')
 const names=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
  .map(m=>m[1]).filter(x=>!['app.js','panel.js','post.js','show26.js','instance.js'].includes(x))
 return Function('exports','module',names.map(read).join('\n;')+
  ';return {scenePlan41,renderScene41,previewFrames,GifReader,compileCinema30,master30,glanz40,reelSteps41}')()
}
function vorlagen({scenePlan41,renderScene41,previewFrames,GifReader}=app()){
 const parts=scenePlan41([0,1,2,3])
 if(parts.length!==5)throw Error('Fünf Reiseprogramme erwartet.')
 return parts.flatMap(({name,draw})=>{
  const c=renderScene41(draw,name),g=new GifReader(c.data.gif)
  if(g.width!==64||g.height!==16||g.numFrames()!==160||c.d.length!==160||
     c.d.some((ms,i)=>ms!==50||g.frameInfo(i).delay!==5))throw Error('Abweichender Bildtakt bei '+name+'.')
  return previewFrames(c)
 })
}
function pack(frames){
 const buf=Buffer.alloc(frames.length*256)
 for(const [i,rgb] of frames.entries()){
  const a=new Float64Array(256)
  for(let k=0;k<1024;k++){
   const r=rgb[3*k],g=rgb[3*k+1],b=rgb[3*k+2]
   const y=.45*Math.max(r,g,b)+.16*r+.31*g+.08*b
   a[(k>>7)*32+((k%64)>>1)]+=255*(y/255)**.7/4
  }
  for(let j=0;j<256;j++)buf[i*256+j]=Math.round(a[j])
 }
 return buf
}
if(require.main===module){
 const data=zlib.gzipSync(pack(vorlagen()),{level:9})
 fs.writeFileSync(path.join(__dirname,'reise41.bin.gz'),data)
 console.log('800 Helligkeitsmuster, '+data.length+' Byte komprimiert.')
}
module.exports={app,vorlagen,pack}
