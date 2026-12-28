export async function readPhoto(file,limit=2048){
 const image=new Image()
 image.src=URL.createObjectURL(file)
 try{
  await image.decode()
  const scale=Math.min(1,limit/Math.max(image.naturalWidth,image.naturalHeight))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale))
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale))
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  return {src:canvas.toDataURL('image/jpeg',.86),ratio:canvas.width/canvas.height}
 }finally{URL.revokeObjectURL(image.src)}
}

import './photo.css'

export function cragPhoto(form,photo){
 const box=document.createElement('div')
 box.className='cragPhoto'
 box.innerHTML=`<img alt="Anteprima della falesia" hidden>
 <div><button type="button">Scegli foto</button><button type="button">Scatta foto</button>
 <button type="button" hidden>Rimuovi foto</button></div>
 <input hidden type="file" accept="image/*" id="cragFile">
 <input hidden type="file" accept="image/*" capture="environment">
 <p role="status"></p>`
 form.elements.namedItem('name').closest('label').after(box)
 const img=box.querySelector('img'),status=box.querySelector('p')
 const buttons=box.querySelectorAll('button'),submit=form.querySelector('footer .primary')
 function refresh(){
  img.hidden=buttons[2].hidden=!photo
  if(photo)img.src=photo.src
  else img.removeAttribute('src')
 }
 buttons[2].onclick=()=>{photo=null;refresh();status.textContent=''}
 box.querySelectorAll('input').forEach((input,i)=>{
  buttons[i].onclick=()=>input.click()
  input.onchange=async()=>{
   const file=input.files[0]
   if(!file)return
   input.value=''
   submit.disabled=box.inert=true
   status.textContent='Preparazione foto…'
   try{photo=await readPhoto(file,1440);refresh();status.textContent=''}
   catch{status.textContent='Foto non leggibile. Prova con un JPEG o PNG.'}
   finally{submit.disabled=box.inert=false}
  }
 })
 refresh()
 return ()=>photo
}
