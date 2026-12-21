'use strict'
// Three optical sizes of the same wordmark. Designed directly on the LEDs,
// with open counters, two-pixel gutters and a small set of edge weights.
const dinner29=(()=>{
 const {PI,sin,cos,min,max,hypot,exp,floor,round,abs,atan2}=Math
 const tau=2*PI,sat=v=>max(0,min(1,v)),bell=v=>exp(-v*v)
 function ink(count,...stops){
  // A bounded palette keeps the GIF stable in the dim shadows.
  const n=count-1
  const table=Array.from({length:n+1},(_,i)=>{
   const k=i*(stops.length-1)/n,a=min(floor(k),stops.length-2)
   return stops[a].map((c,j)=>round(c+(k-a)*(stops[a+1][j]-c)))
  })
  return v=>table[round(sat(v)*n)]
 }
 const black=[0,0,0]
 const gold=ink(64,black,[103,52,15],[203,125,43],[251,193,101],[255,231,173],[255,255,243])
 const moon=ink(32,black,[44,79,115],[103,164,193],[192,227,234],[255,255,255])
 const copper=ink(64,black,[94,25,26],[175,65,41],[242,142,79],[255,206,140],[255,251,227])
 const water=ink(32,black,[12,29,76],[18,87,135],[33,151,172],[111,226,217],[230,255,241])
 const pearl=ink(64,black,[87,62,69],[169,110,101],[225,168,139],[255,221,183],[255,249,230])
 const shell=ink(40,black,[25,20,40],[59,56,86],[100,103,143],[184,171,196],[241,228,215])
 function mask(left,top,gap,...glyphs){
  const pixels=[],at=new Float32Array(1024)
  for(const rows of glyphs){
   const letter=rows.split('/')
   for(const [dy,row] of letter.entries()){
    if(row.length!==letter[0].length||row.length+left>64||top+dy>=16)throw Error('MALODIC passt nicht auf das Schild.')
    for(let i=0;i<row.length;i++){
     if(row[i]==='.')continue
     const x=left+i,y=top+dy,w=row[i]==='#'?1:+row[i]/10
     pixels.push([x,y,w])
     at[64*y+x]=w
    }
   }
   left+=letter[0].length+gap
  }
  return {pixels,at}
 }
 const large=mask(2,2,2,
  '##....##/##6..6##/###..###/##8##8##/##3##3##/##.66.##/##....##/##....##/##....##/##....##/##....##/##....##',
  '...##.../..4##4../..9##9../..#66#../.5#33#5./.8#..#8./.#8..8#./4######4/6######6/9#....#9/##....##/##....##',
  '##..../##..../##..../##..../##..../##..../##..../##..../##..../##..../######/######',
  '.5####5./5######5/##4..4##/##....##/##....##/##....##/##....##/##....##/##....##/##4..4##/5######5/.5####5.',
  '#####6../#######3/##...7##/##....##/##....##/##....##/##....##/##....##/##....##/##...7##/#######3/#####6..',
  '##/##/##/##/##/##/##/##/##/##/##/##',
  '.5####5./5######5/##4..4##/##....44/##....../##....../##....../##....../##....44/##4..4##/5######5/.5####5.')
 const medium=[
  '#8...8#/#9...9#/#8#.#8#/#58#85#/#5.7.5#/#5...5#/#5...5#/#5...5#',
  '..4#4../..8#8../.3#4#3./.7#.#7./.9#.#9./4#####4/8#...#8/#5...5#',
  '#5..../#5..../#5..../#5..../#5..../#5..../#8..../######',
  '.7###7./7#...#7/#6...6#/#5...5#/#5...5#/#6...6#/7#...#7/.7###7.',
  '#####5./#8..6#6/#5...6#/#5...5#/#5...5#/#5...6#/#8..6#6/#####5.',
  '#/#/#/#/#/#/#/#',
  '.7###7./7#...#7/#6...3#/#5...../#5...../#6...3#/7#...#7/.7###7.']
 const tideMark=mask(5,1,2,...medium),transitMark=mask(5,4,2,...medium)
 const compact=mask(20,3,2,
  '#....#/#6..6#/##..##/#7##7#/#.66.#/#....#/#....#/#....#/#....#/#....#',
  '..#../.5#5./.8#8./.#.#./4#.#4/6###6/8#.#8/#...#/#...#/#...#',
  '#.../#.../#.../#.../#.../#.../#.../#.../#.../####',
  '.###./#5.5#/#...#/#...#/#...#/#...#/#...#/#...#/#5.5#/.###.',
  '###../#.5#5/#...#/#...#/#...#/#...#/#...#/#...#/#.5#5/###..',
  '#/#/#/#/#/#/#/#/#/#',
  '.###./#5.5#/#...#/#..../#..../#..../#..../#...#/#5.5#/.###.')
 function mark(f,logo,palette,shade){
  for(const [x,y,w] of logo.pixels){
   f.set(palette(shade(x,y)*w),3*(64*y+x))
  }
 }
 function aurum(t){
  // A broad softbox and a narrow reflected edge travel across brushed gold.
  const f=new Uint8ClampedArray(3072),p=tau*t
  mark(f,large,gold,(x,y)=>{
   const i=x+y*64,u=x+.43*(y-7.5),d=31.5+41*sin(p-.46)-u
   const bevel=.059*(large.at[i+64]-large.at[i-64])+.033*(large.at[i+1]-large.at[i-1])
   const fold=cos(.49*y+.57*cos(p)+.034*x)
   const light=.63+.088*fold+.032*cos(2*p-y*.71+x*.19)+bevel
   return light+.33*bell(d/5.6)+.13*bell((d-8.2)/1.8)+.055*bell((d+9)/12)
  })
  return f
 }
 function tides(t){
  // Three waves move in opposite directions beneath a moonlit name.
  const p=t*tau,f=new Uint8ClampedArray(3072)
  for(let x=0;x<64;x++){
   const u=x*tau/64,a=u+p,b=2*u-p+.4,c=u-2*p
   const near=13.7+.86*sin(b)+.46*cos(3*u+p)
   const mid=12.2+1.35*sin(a)+.21*cos(c)
   const far=11.4+.68*cos(b)+.57*sin(c)
   for(let y=10;y<16;y++){
    const swell=(.6+.34*sin(a+.7))*bell((y-mid)/.84)
    const lace=(.52+.21*cos(b-1))*bell((y-near)/.76)
    const low=(.37+.19*sin(c+1))*bell((y-far)/.84)
    const v=max(swell,lace,low)+.08*(swell+lace+low)+.07*bell((y-13)/2)
    f.set(water(v),3*(64*y+x))
   }
  }
  mark(f,tideMark,moon,(x,y)=>.83-.011*y+.17*bell((x+.45*y-31.5-34*sin(p))/9)+.035*sin(.24*x+p))
  return f
 }
 function transit(t){
  // A crescent of copper skims the edge of a travelling dark disk.
  const p=t*tau,f=new Uint8ClampedArray(3072)
  const cx=31.5+19*sin(p-.3),cy=7.5+.7*cos(p)
  for(let x=0;x<64;x++)for(let y=0;y<16;y++){
   const u=x-cx,v=y-cy,d=hypot(u,v)-7.2,h=atan2(v,u)
   const flame=(.5+.5*cos(h+2*p+.5))**2
   const rim=bell(d/.81)*(.48+.51*flame)
   const haze=d>0?.39*bell(d/4.5)*(1+.37*cos(h*3-p)):.1*bell(d/1.53)
   const fade=1-.96*sat((4.8-abs(y-7.5))*.87)
   f.set(copper(fade*(rim+.8*haze)),3*(64*y+x))
  }
  mark(f,transitMark,pearl,(x,y)=>.86+.12*bell((hypot(x-cx,y-cy)-7.2)/2.75)+.026*sin(x*.13-p))
  return f
 }
 function acetate(t){
  // Vinyl grooves, a printed cue and a fixed pickup. Only reflected light
  // drifts on the grooves, while the centre label really turns.
  const p=t*tau,f=new Uint8ClampedArray(3072)
  for(let x=0;x<18;x++)for(let y=0;y<16;y++){
   const u=x-8,v=y-7.5,r=hypot(u,v),h=atan2(v,u)
   if(r>8.35)continue
   const spot=abs(cos(h+.54+.36*sin(p)+r*.058))**9
   const groove=.78+.22*cos(r*3.1+.44*cos(h-p))
   const shine=.23+.72*groove*spot+.49*bell((r-7.53)/.54)
   let col=shell(shine*sat(8.35-r))
   if(r<3.12)col=pearl((.65+.19*cos(h-2*p))*sat(3.2-r)*sat((r-.7)*2))
   const cue=sat(1.37-hypot(u-4.9*cos(2*p),v-4.9*sin(2*p)))
   if(.98*cue>shine)col=pearl(.98*cue)
   f.set(col,3*(y*64+x))
  }
  for(const [x,y,a] of [[16,1,.6],[17,1,.8],[16,2,.56],[17,2,1],[17,3,.92],[17,4,.9],[17,5,.9],[17,6,.83],[16,7,.8],[15,8,.78],[14,9,1],[13,10,.88],[14,10,.65]]){
   f.set(pearl(a),3*(64*y+x))
  }
  mark(f,compact,pearl,(x,y)=>.86+.065*cos(.47*y+.18*x-p)+.12*bell((x+.7*y-43-25*cos(p))/5))
  return f
 }
 return {
  0:{source:'dinner29',detail:'Ein weicher Lichtreflex wandert über die goldenen Kanten des MALODIC-Schriftzugs.',draw:aurum,poster:.06},
  1:{source:'dinner29',detail:'Eine kupferne Sonnenfinsternis zeichnet den Namen im Gegenlicht nach.',draw:transit,poster:.16},
  2:{source:'dinner29',detail:'Drei türkise Seidenwellen tragen die perlmuttfarbenen Buchstaben.',draw:tides,poster:.12},
  4:{source:'dinner29',detail:'Die Rillen einer Schallplatte schimmern unter kühlem Licht neben dem Namen in Roségold.',draw:acetate,poster:.63}
 }
})()
