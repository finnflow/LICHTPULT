'use strict'
const tones=[
 ['Champagner','#fff6da','#ff9943'],['Eisblau','#e8fbff','#22d8fd'],['Rosé','#fff3ef','#ff568b'],['Violett','#fffaff','#ad73ff']
]
function label26(input){
 const text=clean(input.replace(/[❤♡]/g,'♥').replace(/[\ufe0f]/g,'')).replace(/\s+/g,' ')
 if(!text)throw Error('Gib einen Namen oder einen kurzen Gruß ein.')
 if(text.length>40)throw Error('Bitte auf 40 Zeichen kürzen.')
 if([...text].some(c=>!glyphs.includes(c)))throw Error('Nutze Buchstaben, Zahlen oder & . - + ! ? / ♥ :')
 return text
}
function textScene26(input,colors,speed=100,effect='shine'){
 const text=label26(input)
 const a=rgb(colors[0]),b=rgb(colors[1])
 const w=text.length*6-1,s=w<=31?2:1,scroll=w>64
 const cycle=Math.max(3200,Math.round((scroll?(w+14)*5:480)*100/speed)*10)
 const count=80
 function draw(t,power=1){
  const f=new Uint8ClampedArray(3072)
  const start=scroll?-Math.floor(t*(w+14)):Math.floor((64-w*s)/2)
  for(let j=0;j<text.length;j++){
   const g=font[glyphs.indexOf(text[j])]
   for(let col=0;col<5;col++){
    let left=start+s*(6*j+col)
    if(scroll&&left<0)left+=w+14
    if(left<0||left>=64)continue
    for(let row=0;row<7;row++)if(parseInt(g.slice(row*2,row*2+2),16)&(16>>col)){
     const shine=Math.pow(.5+.5*Math.cos(Math.PI*2*(t-left/87+row*.014)),5)
     const color=mix(a,b,text[j]==='♥'?1:.12+.88*shine).map(v=>v*power)
     for(let dx=0;dx<s;dx++)for(let dy=0;dy<2;dy++)f.set(color,3*((row*2+dy+1)*64+left+dx))
    }
   }
  }
  return decorate26(f,effect,t,a,b,power)
 }
 return {name:text,cycle,draw,poster:()=>draw(Math.floor(count*.28)/count,1),
  build:power=>sample26({name:text,cycle},count,t=>draw(t,power))}
}
function text26(input,colors,power,speed,effect){
 return textScene26(input,colors,speed,effect).build(power)
}
async function load26(file){
 if(file.size>8000000)throw Error('Wähle eine Datei unter 8 MB.')
 let f=[],d=[],c=document.createElement('canvas');c.width=64;c.height=16
 const ctx=c.getContext('2d',{willReadFrequently:true})
 function grab(img,ms){
  ctx.fillStyle='black';ctx.fillRect(0,0,64,16)
  const s=Math.min(64/img.width,16/img.height)
  ctx.drawImage(img,(64-img.width*s)/2,(16-img.height*s)/2,img.width*s,img.height*s)
  f.push(ctx.getImageData(0,0,64,16).data.filter((_,k)=>k%4!==3));d.push(ms)
 }
 if(file.type==='image/gif'||/\.gif$/i.test(file.name)){
  const g=new GifReader(new Uint8Array(await file.arrayBuffer())),n=g.numFrames()
  if(!n||!g.width||!g.height||g.width*g.height>2000000||n>500||g.width*g.height*n>40000000)throw Error('GIF zu groß oder leer.')
  const tmp=document.createElement('canvas');tmp.width=g.width;tmp.height=g.height
  const tc=tmp.getContext('2d'),img=tc.createImageData(g.width,g.height)
  for(let i=0;i<n;i++){
   const m=g.frameInfo(i),old=m.disposal===3?img.data.slice():null
   if(m.x+m.width>g.width||m.y+m.height>g.height)throw Error('Ungültiger GIF-Ausschnitt.')
   g.decodeAndBlitFrameRGBA(i,img.data);tc.putImageData(img,0,0)
   grab(tmp,Math.min(30000,Math.max(40,(m.delay||10)*10)))
   if(old)img.data.set(old)
   if(m.disposal===2)for(let y=m.y;y<m.y+m.height;y++)img.data.fill(0,(y*g.width+m.x)*4,(y*g.width+m.x+m.width)*4)
  }
 }else{
  if(!/image\/(png|jpeg|webp)$/.test(file.type))throw Error('Wähle ein GIF, PNG, WebP oder JPG.')
  const img=new Image(),url=URL.createObjectURL(file)
  try{img.src=url;await img.decode();grab(img,500)}finally{URL.revokeObjectURL(url)}
 }
 const fitted=fitTimeline(f,d,80)
 return {...fitted,name:file.name.replace(/\.[^.]*$/,'').slice(0,32)}
}
function picture26(image,power){
 const {name,d}=image,cycle=d.reduce((s,n)=>s+n,0)
 return encode26({name,cycle},image.f.map(p=>p.map(x=>Math.round(x*power))),d)
}
