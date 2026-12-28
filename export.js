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

export async function exportDiary(diary){
 const button=document.querySelector('#backup')
 button.disabled=true
 try{
  const data=JSON.stringify(diary,null,2)
  const name='mycrux.json'
  if(Capacitor.getPlatform()==='android'){
   await android.save({data})
  }else if(window.showSaveFilePicker){
   const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Diario MyCrux',accept:{'application/json':['.json']}}]})
   const stream=await handle.createWritable()
   await stream.write(data)
   await stream.close()
   message('✓ Diario esportato · '+handle.name)
   return
  }else{
   const file=new File([data],name,{type:'application/json'})
   if(navigator.canShare?.({files:[file]})){
    await navigator.share({files:[file]})
    message('Diario inviato alla condivisione · '+name)
    return
   }
   const link=document.createElement('a')
   link.href=URL.createObjectURL(file)
   link.download=name
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   message('Download avviato · Cerca mycrux.json nei download.')
   return
  }
  message('✓ Diario esportato nella posizione scelta')
 }catch(error){
  message(error.name==='AbortError'||error.code==='CANCELLED'?'Esportazione annullata':'Esportazione fallita. Controlla lo spazio disponibile e riprova.')
 }finally{button.disabled=false}
}
