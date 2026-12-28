import {Capacitor,registerPlugin} from '@capacitor/core'

const android=registerPlugin('DiaryExport')
const notice=document.createElement('div')
notice.id='exportStatus'
notice.setAttribute('role','status')
document.body.append(notice)
let timer
function message(text){
 clearTimeout(timer)
 notice.textContent=text
 timer=setTimeout(()=>notice.textContent='',6500)
}

import {readBackup,mergePlan} from './restore.js'
import {prepare} from './history.js'
import './backup.css'

export function exportDiary(diary,save){
 const panel=document.createElement('dialog')
 panel.className='backupPanel'
 panel.innerHTML=`<button aria-label="Chiudi" class="dismiss">✕</button><h2>Gestione diario</h2>
 <div class="options">
 <button id="jsonBackup">Esporta backup JSON</button>
 <button id="readBackup">Importa backup JSON</button>
 <button id="excelBackup">Esporta Excel</button></div>
 <input hidden type="file" accept=".json,application/json">
 <p role="status">Il backup include foto e tracciati. Excel raccoglie falesie, vie e salite.</p>
 <div class="review"></div>`
 document.body.append(panel)
 const $=s=>panel.querySelector(s)
 panel.onclose=()=>panel.remove()
 $('.dismiss').onclick=()=>panel.close()
 $('#jsonBackup').onclick=()=>{panel.close();download(diary,false)}
 $('#excelBackup').onclick=()=>{panel.close();download(diary,true)}
 $('#readBackup').onclick=()=>$('input').click()
 const review=$('.review'),status=$('p')
 const action=(label,fn)=>{
  const b=document.createElement('button')
  b.className='primary';b.textContent=label;b.onclick=fn;review.append(b)
  return b
 }
 async function commit(next){
  panel.inert=true
  try{
   next.forEach(c=>c.routes.forEach(prepare))
   await save(next)
   panel.close()
   message('✓ Diario importato')
  }catch{status.textContent='Importazione fallita. Controlla lo spazio disponibile.'}
  finally{panel.inert=false}
 }
 $('input').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  review.replaceChildren()
  $('#readBackup').disabled=true
  try{
   const incoming=readBackup(await file.text())
   const routes=incoming.flatMap(c=>c.routes)
   status.textContent=file.name+' · Falesie '+incoming.length+' · Vie '+routes.length+' · Salite '+routes.reduce((n,r)=>n+r.climbs.length,0)
   action('Unisci',()=>{
    const {next,conflicts}=mergePlan(diary,incoming)
    if(!conflicts.length)return commit(next)
    review.replaceChildren()
    status.textContent='Conflitti trovati: '+conflicts.length+'. Scegli quale versione conservare per ciascuno.'
    const selects=conflicts.map(c=>{
     const title=document.createElement('h3'),desc=document.createElement('p'),select=document.createElement('select')
     title.textContent=c.title
     desc.textContent='Sul dispositivo · '+c.local+'\nBackup · '+c.incoming
     select.add(new Option('Scegli una versione',''))
     select.add(new Option('Conserva dati locali','local'))
     select.add(new Option('Usa backup','backup'))
     select.onchange=()=>finish.disabled=selects.some(s=>!s.value)
     review.append(title)
     if(c.photos){
      desc.textContent='A sinistra la foto locale, a destra quella del backup.'
      const compare=document.createElement('div')
      compare.className='photoCompare'
      c.photos.forEach((src,i)=>{
       const img=new Image()
       img.src=src;img.alt=i?'Foto del backup':'Foto locale'
       compare.append(img)
      })
      review.append(compare)
     }
     review.append(desc,select)
     return select
    })
    const finish=action('Conferma unione',()=>{
     selects.forEach((s,i)=>{if(s.value==='backup')conflicts[i].apply()})
     commit(next)
    })
    finish.disabled=true
   })
   action('Sostituisci',()=>{
    if(confirm('Sostituire tutto il diario locale con questo backup? I dati attuali verranno rimossi.'))commit(incoming)
   })
  }catch{status.textContent='Backup non valido. Seleziona un file JSON esportato da MyCrux.'}
  finally{$('#readBackup').disabled=false}
 }
 panel.showModal()
}

async function download(diary,excel){
 const button=document.querySelector('#backup')
 button.disabled=true
 try{
  const ext=excel?'.xlsx':'.json'
  const name='Il mio diario'+ext
  const type=excel?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/json'
  const generate=async()=>excel?(await import('./workbook.js')).workbook(diary):JSON.stringify(diary,null,2)
  if(Capacitor.getPlatform()==='android'){
   let data=await generate()
   if(excel)data=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.onerror=reject
    reader.readAsDataURL(data)
   })
   await android.save({data,excel})
  }else if(window.showSaveFilePicker){
   const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Diario MyCrux',accept:{[type]:[ext]}}]})
   const data=await generate()
   const stream=await handle.createWritable()
   await stream.write(data)
   await stream.close()
   message('✓ Diario esportato')
   return
  }else{
   const file=new File([await generate()],name,{type})
   if(navigator.canShare?.({files:[file]})){
    await navigator.share({files:[file]})
    message('Diario inviato alla condivisione')
    return
   }
   const link=document.createElement('a')
   link.href=URL.createObjectURL(file)
   link.download=name
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   message('Download avviato')
   return
  }
  message('✓ Diario esportato')
 }catch(error){
  message(error.name==='AbortError'||error.code==='CANCELLED'?'Esportazione annullata':'Esportazione fallita. Controlla lo spazio disponibile e riprova.')
 }finally{button.disabled=false}
}
