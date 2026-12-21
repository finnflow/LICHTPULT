'use strict'
// The catalogue references personal designs by stable IDs. We persist recipes,
// never rendered pixels for a generated design, so the dimmer stays reversible.
function localId26(){return 'm-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)}
function giftImage26(image){
 const bytes=picture26(image,1).data.gif
 let binary=''
 for(const b of bytes)binary+=String.fromCharCode(b)
 return {gif:btoa(binary),name:image.name||'Bild'}
}
function imageSource26(data){
 if(typeof data.gif!=='string'||data.gif.length>107000)throw Error('Das Bild ist zu groß.')
 const gif=Uint8Array.from(atob(data.gif),c=>c.charCodeAt(0)),reader=new GifReader(gif)
 const n=reader.numFrames()
 if(reader.width!==64||reader.height!==16||!n||n>80)throw Error('Das Bild passt nicht zum Panel.')
 const d=Array.from({length:n},(_,i)=>10*reader.frameInfo(i).delay)
 return {name:String(data.name).slice(0,32),d,reader,frames:()=>previewFrames({data:{gif},d})}
}
function readImage26(data){
 const {name,d,frames}=imageSource26(data)
 return {name,d,f:frames()}
}
function artwork26(data){
 if(data.format==='lichtpult-show-1')return compileScore32(data)
 if(Number.isInteger(data.builtin)){
  const m=motifs[data.builtin]
  if(!m)throw Error('Dieses Motiv braucht eine neuere Version von Lichtpult.')
  const film=film26(data.builtin)
  return {...m,builtinId:data.builtin,beats:beatsOf26(data.builtin),cycle:film?15000:0,film,long:film&&data.long===true}
 }
 if(data.format==='lichtpult-1'){
  const pixel=compilePixel26(data)
  return {...pixel,poster:.28,dynamic:true}
 }
 if(data.gif){
  const {name,d,reader,frames}=imageSource26(data)
  let image,poster
  const build=power=>picture26(image||={name,d,f:frames()},power)
  const pos=Math.floor(d.length*.28),frame=reader.frameInfo(pos)
  // Only an opaque full frame can be read independently. For partial GIFs
  // keep the original compositing path, including its validation.
  if(!frame.x&&!frame.y&&frame.width===64&&frame.height===16&&frame.transparent_index===null&&d.every(ms=>ms>=10)){
   const rgba=new Uint8ClampedArray(4096)
   reader.decodeAndBlitFrameRGBA(pos,rgba)
   poster=rgba.filter((_,k)=>k%4!==3)
  }else poster=build(1).f[pos]
  return {name,cycle:d.reduce((sum,ms)=>sum+ms,0),draw:()=>poster,poster:0,build}
 }
 const {text,colors,speed,effect}=design26(JSON.stringify(data))
 const scene=textScene26(text,colors,speed,effect),poster=scene.poster()
 return {name:scene.name,cycle:scene.cycle,draw:()=>poster,poster:0,build:scene.build}
}
function library26(items){
 if(!Array.isArray(items))return []
 const loaded=[]
 for(const item of items){
  if(typeof item?.id!=='string'||!/^m-[a-z0-9-]+$/.test(item.id)||userArt26.has(item.id))continue
  try{
   const m=artwork26(item.data)
   userArt26.set(item.id,m);loaded.push(item)
  }catch{ /* Keep the rest of the library usable if one record fails. */ }
 }
 return loaded
}
