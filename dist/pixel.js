'use strict'
// Lichtpult 1. Expressions compile to a bounded list of arithmetic operations.
// No property access, loops, callbacks, dynamic scripts or network functions.
function compilePixel26(obj){
 const fail=message=>{throw Error(message)}
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
 if(!record(obj)||obj.format!=='lichtpult-1')fail('Erwarte ein Motiv im Format „lichtpult-1“.')
 if(Object.keys(obj).some(k=>!['format','name','beats','palette','vars','light'].includes(k)))
  fail('Nutze nur format, name, beats, palette, vars und light.')
 const {beats,palette,vars={}}=obj,name=typeof obj.name==='string'?obj.name.trim():''
 if(!name||name.length>32||/[<>\u0000-\u001f]/.test(name))fail('Gib dem Motiv einen kurzen Namen mit bis zu 32 Zeichen.')
 if(![8,16,32,48,64,96,128,144].includes(beats))fail('Mögliche Taktlängen in Schlägen sind 8, 16, 32, 48, 64, 96, 128 und 144.')
 if(!Array.isArray(palette)||palette.length<2||palette.length>8)fail('Die Palette braucht 2 bis 8 Farben.')
 const colors=Array.from(palette,hex=>{
  if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/i.test(hex))fail('Schreibe jede Farbe als #RRGGBB.')
  return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
 })
 if(!record(vars)||Object.keys(vars).length>12)fail('Erlaubt sind bis zu 12 Hilfsformeln in vars.')
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
 const functions=new Map(Object.entries({
  sin:Math.sin,cos:Math.cos,abs:Math.abs,sqrt:Math.sqrt,exp:Math.exp,log:Math.log,
  floor:Math.floor,ceil:Math.ceil,round:Math.round,fract:x=>x-Math.floor(x),
  min:(a,b)=>Math.min(a,b),max:(a,b)=>Math.max(a,b),atan2:Math.atan2,pow:Math.pow,
  hypot:(a,b)=>Math.hypot(a,b),mod:(a,b)=>a-b*Math.floor(a/b),clamp,
  mix:(x,y,f)=>x+(y-x)*f,smoothstep:(a,b,x)=>{
   const u=clamp((x-a)/(b-a),0,1)
   return u*u*(3-2*u)
  }
 }))
 const binary=new Map([['+',[1,(x,y)=>x+y]],['-',[1,(x,y)=>x-y]],
  ['*',[2,(x,y)=>x*y]],['/',[2,(x,y)=>x/y]],['^',[4,Math.pow]]])
 // Domain flags: bit 0 varies over time, bit 1 varies across the panel.
 // Precompute static coordinates and entire time-independent subexpressions.
 const slots=new Map(),updates=[]
 const node=d=>({d,v:new Float64Array(d&2?1024:1),mask:d&2?1023:0})
 function scalar(value){const n=node(0);n.v[0]=value;return n}
 const time=node(1),zero=scalar(0)
 slots.set('t',time);slots.set('pi',scalar(Math.PI));slots.set('tau',scalar(2*Math.PI))
 const coords=['x','y','r','a','col','row'].map(id=>{
  const n=node(2);slots.set(id,n);return n.v
 })
 for(let i=0;i<1024;i++){
  const col=i&63,row=i>>6,x=(col-31.5)/8,y=(7.5-row)/8
  coords[0][i]=x;coords[1][i]=y;coords[2][i]=Math.hypot(x,y)
  coords[3][i]=Math.atan2(y,x);coords[4][i]=col;coords[5][i]=row
 }
 let operations=0,total=0
 function emit(fn,a,b=zero,c=zero){
  if(++operations>160)fail('Zu viele Rechenschritte. Bitte die Formeln vereinfachen.')
  const out=node(a.d|b.d|c.d)
  function run(){
   const av=a.v,bv=b.v,cv=c.v,dst=out.v
   for(let i=0;i<dst.length;i++){
    const v=fn(av[i&a.mask],bv[i&b.mask],cv[i&c.mask])
    dst[i]=Number.isFinite(v)?v:0
   }
  }
  if(out.d&1)updates.push(run)
  else run()
  return out
 }
 function parse(label,source){
  const error=message=>fail('Formel „'+label+'“. '+message)
  if(typeof source==='number')source=String(source)
  if(typeof source!=='string'||!source.length||source.length>600||(total+=source.length)>3200)
   error('Jede Formel braucht 1 bis 600 Zeichen, alle zusammen höchstens 3200.')
  const tokens=source.match(/(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[a-z][a-z0-9_]*|\*\*|\S/g)||[]
  let i=0
  function expect(s){if(tokens[i++]!==s)error('Hier fehlt „'+s+'“.')}
  function expr(min,depth){
   if(depth>24)error('Bitte weniger Klammern und verschachtelte Funktionen verwenden.')
   const tok=tokens[i++]
   let left
   if(!tok)error('Hier fehlt ein Wert.')
   if(tok==='('){left=expr(0,depth+1);expect(')')}
   else if(tok==='-'||tok==='+'){
    left=expr(3,depth+1)
    if(tok==='-')left=emit(x=>-x,left)
   }else if(/^[.0-9]/.test(tok)){
    const value=Number(tok)
    if(!Number.isFinite(value)||value>1e6)error('Zahlen dürfen höchstens 1000000 betragen.')
    left=scalar(value)
   }else if(slots.has(tok))left=slots.get(tok)
   else if(functions.has(tok)){
    expect('(')
    const fn=functions.get(tok),args=[]
    for(let n=0;n<fn.length;n++){
     if(n)expect(',')
     args.push(expr(0,depth+1))
    }
    expect(')')
    left=emit(fn,...args)
   }else error('„'+tok.slice(0,24)+'“ ist unbekannt.')
   while(true){
    const op=binary.get(tokens[i]==='**'?'^':tokens[i])
    if(!op||op[0]<min)break
    i++
    left=emit(op[1],left,expr(op[0]===4?4:op[0]+1,depth+1))
   }
   return left
  }
  const result=expr(0,0)
  if(i!==tokens.length)error('Unerwartetes Zeichen „'+tokens[i].slice(0,24)+'“.')
  return result
 }
 for(const [id,source] of Object.entries(vars)){
  if(!/^[a-z][a-z0-9_]{0,23}$/.test(id)||slots.has(id)||functions.has(id)||id==='constructor'||id==='prototype')
   fail('Ungültiger oder bereits belegter Name in vars. Nutze zum Beispiel „welle“.')
  slots.set(id,parse(id,source))
 }
 const light=parse('light',obj.light)
 function draw(t){
  time.v[0]=t-Math.floor(t)
  for(const update of updates)update()
  const rgb=new Uint8ClampedArray(3072)
  for(let i=0;i<1024;i++){
   const h=clamp(light.v[i&light.mask],0,1)*(colors.length-1)
   const k=Math.min(Math.floor(h),colors.length-2),a=colors[k],b=colors[k+1]
   for(let j=0;j<3;j++)rgb[3*i+j]=a[j]+(b[j]-a[j])*(h-k)
  }
  return rgb
 }
 return {name,beats,draw}
}
