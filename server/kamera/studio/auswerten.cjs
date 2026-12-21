'use strict'
const fs=require('node:fs'),path=require('node:path')
const {processCapture,draw}=require('../analyse/ausrichten.cjs')
const {analyse,report}=require('../analyse/analyse.cjs')
const schimmer=require('../analyse/schimmer.cjs')
const spur=require('../analyse/lichtspur.cjs')

function notice(dir,n){
 try{
  const {expectedFrames:expected,receivedFrames:received,incomplete,reason}=JSON.parse(fs.readFileSync(path.join(dir,'abschluss.json'),'utf8'))
  if(!(expected===null||Number.isSafeInteger(expected)&&expected>=0)||!Number.isSafeInteger(received)||received<0||
     typeof incomplete!=='boolean'||!['complete','paused','revoked','error','timeout','legacy'].includes(reason))
   throw Error('Ungültiger Abschluss')
  if(!incomplete&&received===n&&(expected===null||expected===n)&&reason!=='timeout'&&reason!=='error')return ''
  return 'Unvollständige Aufnahme. Die Auswertung umfasst '+n+(expected===null?'':' von '+expected)+' Bilder.'+
   (reason==='timeout'?' Die Abschlussmeldung fehlt.':'')+
   (received!==n?' Die gespeicherte Bildzahl weicht vom Empfangsprotokoll ab.':'')+'\n\n'
 }catch(e){return e.code==='ENOENT'?'':'Abschlussdaten nicht lesbar. Die Vollständigkeit ist offen.\n\n'}
}

// Only keep the original camera stream. Recompute the calibrated pixels for
// each pass with a fixed transform, so disk usage stays at one RGB file.
function evaluate(dir){
 const save=(name,data)=>fs.writeFileSync(path.join(dir,name),data,{mode:0o600})
 const json=(name,data)=>save(name+'.json',JSON.stringify(data,null,2)+'\n')
 // A valid but very short final upload has no 72 s reference statistics.
 const bytes=fs.statSync(path.join(dir,'capture.rgb')).size
 if(bytes<10*12288){
  const t=JSON.parse(fs.readFileSync(path.join(dir,'timestamps.json'),'utf8'))
  if(!Array.isArray(t)||bytes!==t.length*12288||t.some((x,i)=>!Number.isFinite(x)||i>0&&x<=t[i-1]))
   throw Error('Zeitstempel oder Bilddaten ungültig.')
  const msg=notice(dir,t.length)+'Nur '+t.length+' Kamerabilder. Für die Auswertung sind mindestens zehn erforderlich.'
  save('bericht.md',msg+'\n')
  return msg
 }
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
 const warning=notice(dir,best.bilder)
 let extra=''
 try{
  const guests=require('../analyse/zugaben41.cjs')
  const data=guests.analyse(dir,transform)
  const msg=guests.report(data).split('\n').join('  \n')
  json('zugaben',data)
  save('zugaben.md',warning+msg+'\n')
  if(data.reihen.length){
   extra=msg+'\n\nDie folgende Zuordnung gilt für den 72-Sekunden-Hauptfilm. Während der Zugaben können ähnliche Motive falsche Filmpositionen ergeben.\n\n'
  }
 }catch{extra='Zugabenprüfung nicht möglich.\n\n'}
 let onlyTravel=false
 try{
  const reise=require('../analyse/reise41.cjs')
  const data=reise.analyse(dir,transform)
  const msg=reise.report(data).split('\n').join('  \n')
  json('reise',data)
  save('reise.md',warning+msg+'\n')
  if(data.erkannt){
   onlyTravel=!best.referenzErkannt&&!extra
   extra=msg+'\n\n'+(onlyTravel?
    best.bilder+' Kamerabilder. Die Reise wurde erkannt. Für den Hauptfilm fehlen sichere Treffer.\n':
    'Die Auswertung der Premiere bezieht sich nur auf den 72-Sekunden-Hauptfilm. Die Reiseszenen gehören nicht zu seiner Referenz.\n\n')+extra
  }
 }catch{extra+='Reiseprüfung nicht möglich.\n\n'}
 const text=warning+note+extra+(onlyTravel?'':report(best))
 save('bericht.md',text)
 json('analyse',best)
 const lines=[text.replace('# ','')]
 try{
  const data={original:schimmer.reference(),aufnahme:schimmer.assess(schimmer.read(dir,transform))}
  const msg=schimmer.report(data)
  json('schimmer',data);save('schimmer.md',warning+msg)
  lines.push(msg.split('## Kamera').pop().trim())
 }catch{lines.push('Schimmerprüfung nicht möglich.')}
 try{
  const data=spur.analyse(spur.read(dir,transform))
  const msg=spur.report(data)
  json('lichtspur',data);save('lichtspur.md',warning+msg)
  lines.push(msg.replace('# ','').slice(0,2000))
 }catch{lines.push('Lichtspur nicht messbar.')}
 return lines.join('\n')
}
module.exports={evaluate}
if(require.main===module)console.log(evaluate(path.resolve(process.argv[2])))
