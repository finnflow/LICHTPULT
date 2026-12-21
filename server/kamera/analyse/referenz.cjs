'use strict'
// Nur zum Aktualisieren der mitgelieferten Referenz aus der lokalen App.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const dist=path.resolve(__dirname,'../../../dist')
const read=x=>fs.readFileSync(path.join(dist,x),'utf8')
const names=[...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>m[1]).filter(x=>!['app.js','post.js','show26.js','instance.js'].includes(x))
const {compileCinema30,master30,previewFrames}=Function('exports','module',
 names.map(read).join('\n;')+';return {compileCinema30,master30,previewFrames}')()
const clips=compileCinema30(master30(32,.85,120))
if(clips.length!==9||clips.some(c=>c.d.length!==160||c.d.some(t=>t!==50))||
 clips.reduce((n,c)=>n+c.data.bytes.length,0)!==668512)throw Error('Die Original-Premiere hat sich geändert.')
const frames=clips.flatMap(c=>previewFrames(c)).map(f=>Buffer.from(f))
const out=zlib.gzipSync(Buffer.concat(frames),{level:9})
fs.writeFileSync(path.join(__dirname,'premiere.rgb.gz'),out)
console.log(frames.length,'Originalbilder aus dem GIF,',out.length,'Byte komprimiert.')
