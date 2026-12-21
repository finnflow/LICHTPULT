'use strict'
const fs=require('node:fs'),path=require('node:path')
const {processCapture,draw}=require('../analyse/ausrichten.cjs')
const {analyse,report}=require('../analyse/analyse.cjs')
const schimmer=require('../analyse/schimmer.cjs')
const spur=require('../analyse/lichtspur.cjs')

// Only keep the original camera stream. Recompute the calibrated pixels for
// each pass with a fixed transform, so disk usage stays at one RGB file.
function evaluate(dir){
 const save=(name,data)=>fs.writeFileSync(path.join(dir,name),data,{mode:0o600})
 const json=(name,data)=>save(name+'.json',JSON.stringify(data,null,2)+'\n')
 let best=analyse(dir),transform,calibration
 try{
  const info=processCapture(dir,{exportFrames:false})
  const adjust=img=>draw(img,info.feld)
  const fitted=analyse(dir,adjust)
  if(fitted.zugeordneteBilderProzent>best.zugeordneteBilderProzent){
   best=fitted;transform=adjust;calibration=info
  }
 }catch(e){console.error('Automatische Ausrichtung ausgelassen.',e.message)}
 if(calibration)json('feld',calibration)
 const note=transform?'Der LED-Ausschnitt wurde für die gesamte Aufnahme automatisch ausgerichtet.\n\n':''
 const text=note+report(best)
 save('bericht.md',text)
 json('analyse',best)
 const lines=[text.replace('# ','')]
 try{
  const data={original:schimmer.reference(),aufnahme:schimmer.assess(schimmer.read(dir,transform))}
  const msg=schimmer.report(data)
  json('schimmer',data);save('schimmer.md',msg)
  lines.push(msg.split('## Kamera').pop().trim())
 }catch{lines.push('Schimmerprüfung nicht möglich.')}
 try{
  const data=spur.analyse(spur.read(dir,transform))
  const msg=spur.report(data)
  json('lichtspur',data);save('lichtspur.md',msg)
  lines.push(msg.replace('# ','').slice(0,2000))
 }catch{lines.push('Lichtspur nicht messbar.')}
 return lines.join('\n')
}
module.exports={evaluate}
if(require.main===module)console.log(evaluate(path.resolve(process.argv[2])))
