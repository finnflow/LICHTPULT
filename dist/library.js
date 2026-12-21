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
function readImage26(data){
 if(typeof data.gif!=='string'||data.gif.length>107000)throw Error('Das Bild ist zu groß.')
 const gif=Uint8Array.from(atob(data.gif),c=>c.charCodeAt(0)),reader=new GifReader(gif)
 const n=reader.numFrames()
 if(reader.width!==64||reader.height!==16||!n||n>80)throw Error('Das Bild passt nicht zum Panel.')
 const d=Array.from({length:n},(_,i)=>10*reader.frameInfo(i).delay)
 return {name:String(data.name).slice(0,32),d,f:previewFrames({data:{gif},d})}
}
function artwork26(data){
 if(Number.isInteger(data.builtin)){
  const m=motifs[data.builtin]
  if(!m)throw Error('Dieses Motiv braucht eine neuere Version von Lichtpult.')
  return {...m,beats:data.builtin<5||[14,15].includes(data.builtin)?16:8,cycle:film26(data.builtin)?15000:0}
 }
 if(data.format==='lichtpult-1'){
  const pixel=compilePixel26(data)
  return {...pixel,poster:.28,dynamic:true}
 }
 const image=data.gif?readImage26(data):null
 const recipe=image?null:design26(JSON.stringify(data))
 const build=power=>image?picture26(image,power):text26(recipe.text,recipe.colors,power,recipe.speed,recipe.effect)
 const clip=build(1),pos=Math.floor(clip.f.length*.28)
 const poster=clip.f[pos]
 return {name:clip.shot.name,cycle:clip.shot.cycle,draw:()=>poster,poster:0,build}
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
