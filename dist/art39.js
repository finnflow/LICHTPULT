function motive39(){
 // Eigene Pixelgrafiken. Pro Zeile 16 Hexziffern, höchstes Bit links.
 return [
  ['Vinyl','0000000000000000 01f038cc331c0f80 07fc38cc331c3fe0 0c863800001c6130 1b0310cc3308c0d8 1ae310cc3308c758 15f1100000088fa8 11b1108811088d88 11b111c813888d88 11f520881104af88 18eb409c3902d718 181bc0881103d818 0c26c00000036430 67fc000c00003fe6 61f000ffff000f86 0000000c00000000'],
  ['Alpenglühen','0000000000000000 00003303e0280000 00100c0ff8100000 0038001ffc000400 007c003ffe000e00 00be003ffe041f00 0113087fff0e2f82 22019c00001344c7 7400e67fff21c069 9800037fff400038 0000018000800000 000000ffff000000 ffffff8000ffffff 0000000000000000 1ff00fc7f83c01f8 00000001e0000000'],
  ['Erstkontakt','0000000000000000 0200000180200000 0010100ff0002004 00380011f8000100 00100033fc000380 100003ffffc10100 00010e6666700000 020003ffffc00001 0700003ffc041003 07104000000e3803 8fb8e00a500e3847 c738e012481f7ce3 cffdf024240e38e7 e238e044221f7df1 c27df088110410e1 e2104108108411f1'],
  ['Berlin bei Nacht','0000800000000000 0000808000100100 001081c000000300 2001c08000010302 0002e00541010380 0383e007c007c1c0 07c1c01ff0054000 054080fffe07c00f 07c080fffe055c0f f540807ffcf7d40f b7dc8e2aa8b55deb f5d48a2aa8f7d56f b7dc8e2aa8f5ddeb f5548a2aa8f7dd6f ffffffffffffffff 0000000000000000'],
  ['Kassettenradio','00001ffffff80000 0000100000080000 333ffffffffffccc 33200000000004cc 6621f0ffff0f8466 6622080000104466 cc2444ffff222433 cc24e48001272433 cc25f49c392fa433 cc24e497e9272433 cc24449c39222433 6622088001104466 6621f0ffff0f8466 33200000000004cc 333ffffffffffccc 0000000000000000'],
  ['Lasertunnel','01f3ce700e73cf80 0f8f1ce00738f1f0 7c3c79c0039e3c3e e0f0e38181c70f07 83c1c303c0c383c1 0f07870660e1e0f0 3c0e0e1c3870703c 300c0c381c30300c 300c0c381c30300c 3c0e0e1c3870703c 0f07870660e1e0f0 83c1c303c0c383c1 e0f0e38181c70f07 7c3c79c0039e3c3e 0f8f1ce00738f1f0 01f3ce700e73cf80'],
  ['Herzfrequenz','0000000000000000 0001803c3c018000 0001807e7e018000 0001b0e7ff0d8000 0301b0dfff0d80c0 030db0dfff0db0c0 1b6db6ffff6db6d8 db6db67ffe6db6db db6db63ffc6db6db 1b6db61ff86db6d8 030db00ff00db0c0 0301b007e00d80c0 0001b003c00d8000 0001800180018000 0001800000018000 0000000000000000'],
  ['Saturn','0000000000000000 00020003e01f0000 000c200ffbff8010 1030701ffc0f8000 02c0201ffc0f0000 0700003ffe0e1000 0200023ffe380000 008000bff8600000 0000033fe1800102 10000e3f8e000100 38003838780007c0 10007803c0100100 0010f83e3c000100 0000ffe0f8000004 00007c03e0008000 0000000000000000'],
  ['Katzenblick','0000000000000000 00001c0000380000 0ffc070000e03ff0 0fffc1800183fff0 07fff8e0071fffe0 01ff8e300c71ff80 c0ff8f9819f1ff03 607c07cc33e03e06 303c07f00fe03c0c 180e0ff81ff07018 0c060ffc3ff06030 0703fffc3fffc0e0 01c00ffc3ff00380 0070007c3e000e00 001e000000007800 0000000000000000']
 ].map(([name,rows])=>({
  name,
  mask:rows.split(' ').map(row=>Array.from({length:64},(_,x)=>
   !!(parseInt(row[x>>2],16)&(8>>(x&3)))))
 }))
}

// Store eight 8-pixel glyphs per scene. No separators, font lookup or
// cropping. The same 576 columns can be played as one scrolling strip,
// nine individual programmes or any one of the original 64-pixel masks.
const gallery39=motive39().map(({name,mask})=>{
 const glyphs=Array.from({length:8},(_,i)=>Array.from({length:8},(_,x)=>
  mask.reduce((bits,row,y)=>bits|(row[8*i+x]?32768>>y:0),0)))
 return {name,glyphs}
})
function graphic39(choice='band',theme='gold',pace=215){
 const make=(glyphs,name,hold=0)=>({...nativeColumns38(glyphs,theme,pace,hold),shot:{name}})
 if(choice==='band')return make(gallery39.flatMap(m=>m.glyphs),'Panorama')
 if(choice==='serie'){
  const clips=gallery39.map(m=>make(m.glyphs,m.name,4))
  return {clips,shot:{name:'Neun Programme'},moving:true,
   preview:ms=>clips[Math.floor(ms/4000)%clips.length].preview(ms%4000)}
 }
 if(typeof choice!=='string'||!/^([0-8])$/.test(choice))throw Error('Bitte ein Motiv wählen.')
 const {glyphs,name}=gallery39[Number(choice)]
 return make(glyphs,name)
}

// GIF fallback for signs that scroll unevenly. Sample exactly once per
// column. Three self-contained parts fit the 200-frame limit. Each part
// starts with an opaque image. Round time cumulatively inside movieGif.
function galleryFilm39(theme,pace){
 const band=graphic39('band',theme,pace)
 const step=({175:80,215:45,235:25})[pace]
 return Array.from({length:3},(_,k)=>{
  const frames=Array.from({length:192},(_,i)=>band.preview((192*k+i)*step))
  const data=movieGif(frames,Array(192).fill(step),80000)
  if(data.lossy)throw Error('Das Bildband passt in diesem Tempo nicht verlustfrei auf das Schild.')
  return {data,shot:{name:'Panorama · '+(k+1)}}
 })
}
