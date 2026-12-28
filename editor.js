import './editor.css'

async function readPhoto(file){
 const image=new Image()
 image.src=URL.createObjectURL(file)
 try{
  await image.decode()
  const scale=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale))
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale))
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  return {src:canvas.toDataURL('image/jpeg',.86),ratio:canvas.width/canvas.height}
 }finally{URL.revokeObjectURL(image.src)}
}

export function openEditor(route,back,save,icons){
 const $=s=>document.querySelector(s)
 const drawing=route.drawing??={points:[],links:[]}
 const pts=drawing.points
 let selected=pts.length-1, linking=false, revision=0, drag
 $('main').innerHTML=`
 <div class="topline"><button id="return"><i data-lucide="arrow-left"></i>Vie</button><output></output></div>
 <div class="work">
 <div class="wall">
 <h2></h2>
 <p>Appunti della via · Foto facoltativa</p>
 <div class="tools">
 <button id="album">Scegli foto</button><button id="shoot">Scatta foto</button>
 <button id="clear">Rimuovi foto</button>
 <input type="file" id="file" hidden accept="image/*">
 <input type="file" id="camera" hidden accept="image/*" capture="environment">
 </div>
 <div class="frame"><div id="board"><svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg><div id="pins"></div></div></div>
 <div class="zoom"><button id="minus" aria-label="Riduci">−</button><button id="resetZoom" aria-label="Ripristina zoom"></button><button id="plus" aria-label="Ingrandisci">+</button></div>
 </div>
 <article class="panel">
 <div class="topline"><h3 id="count"></h3><button id="link">Collega</button></div>
 <p id="help"></p>
 <div id="strip"></div>
 <div id="details">
 <h3 id="title"></h3>
 <button id="crux">★ Passo chiave</button><div id="states"><button class="green">Superato</button><button class="red">Non superato</button><button>Da provare</button></div>
 <label>Note sul passaggio<textarea rows="4" placeholder="Prese, appoggi, sequenza dei movimenti…"></textarea></label>
 
 <button id="delete"><i data-lucide="trash-2"></i>Elimina spit</button>
 </div></article></div>`
 $('.wall h2').textContent=route.name+' · '+route.grade
 $('#return').onclick=back
 const board=$('#board'),pins=$('#pins'),note=$('.panel textarea'),status=$('output')
 icons()
 window.scrollTo(0,0)
 async function persist(){
  const rev=++revision
  status.textContent='Salvataggio…'
  try{
   await save()
   if(rev===revision)status.textContent='Salvato sul dispositivo'
  }catch{
   if(rev===revision)status.textContent='Salvataggio fallito. Verifica lo spazio libero.'
  }
 }
 function background(){
  resetView()
  const photo=drawing.photo
  board.style.setProperty('--ratio',photo?.ratio||.8)
  board.style.backgroundImage=photo?'url('+photo.src+')':'none'
  $('#clear').hidden=!photo
 }
 function lines(){
  $('#board svg').innerHTML=drawing.links.map(([a,b])=>
   `<line x1="${pts[a].x}" y1="${pts[a].y}" x2="${pts[b].x}" y2="${pts[b].y}" vector-effect="non-scaling-stroke"/>`).join('')
 }
 function refresh(){
  lines()
  const point=pts[selected]
  const buttons=pts.map((p,i)=>`<button aria-label="Spit ${i+1}${p.crux?', passo chiave':''}" class="pin s${p.state}${p.crux?' keyPin':''}" aria-pressed="${selected===i}" style="left:${p.x}%;top:${p.y}%">${i+1}</button>`).join('')
  pins.innerHTML=buttons
  $('#strip').innerHTML=buttons
  for(const container of [pins,$('#strip')]){
   Array.from(container.children).forEach((btn,i)=>btn.onclick=()=>choose(i))
  }
  $('#count').textContent=pts.length+' spit'
  $('#link').disabled=pts.length<2
  $('#link').setAttribute('aria-pressed',linking)
  $('#link').textContent=linking?'Annulla':'Collega'
  $('#help').textContent=linking?'Tocca un altro spit per aggiungere o rimuovere il collegamento con il n. '+(selected+1)+'.':'Tocca la parete per aggiungere uno spit. Trascinalo per spostarlo. Ogni nuovo spit si collega al precedente.'
  $('#details').hidden=!point
  if(!point)return
  $('#title').textContent='Spit '+(selected+1)
  note.value=point.notes
  $('#crux').setAttribute('aria-pressed',!!point.crux)
  $('#crux').onclick=()=>{point.crux=!point.crux;refresh();persist()}
  document.querySelectorAll('#states button').forEach((btn,i)=>{
   btn.setAttribute('aria-pressed',point.state===i)
   btn.onclick=()=>{point.state=i;refresh();persist()}
  })
 }
 function choose(i){
  if(linking&&i!==selected){
   const index=drawing.links.findIndex(pair=>pair.includes(i)&&pair.includes(selected))
   if(index<0)drawing.links.push([selected,i])
   else drawing.links.splice(index,1)
   persist()
  }
  linking=false
  selected=i
  refresh()
 }
 $('#link').onclick=()=>{linking=!linking;refresh()}
 note.oninput=()=>{pts[selected].notes=note.value;persist()}
 $('#delete').onclick=()=>{
  if(!confirm('Eliminare lo spit '+(selected+1)+' e le sue note dalla via?'))return
  pts.splice(selected,1)
  drawing.links=drawing.links.filter(pair=>!pair.includes(selected)).map(pair=>pair.map(i=>i>selected?i-1:i))
  selected=Math.min(selected,pts.length-1)
  linking=false
  refresh();persist()
 }
 const clamp=v=>Math.max(0,Math.min(100,v))
 const frame=$('.frame'), fingers=new Map()
 let zoom=1,tx=0,ty=0,gesture,blockClick=false
 function view(){
  const limit=(v,size)=>Math.sign(v)*Math.min(Math.abs(v),size*(zoom-1)/2)
  tx=limit(tx,board.clientWidth)
  ty=limit(ty,board.clientHeight)
  board.style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')'
  board.style.setProperty('--inverse',1/zoom)
  $('#resetZoom').textContent=Math.round(zoom*100)+'%'
  $('#minus').disabled=zoom===1
  $('#plus').disabled=zoom===5
 }
 function resetView(){zoom=1;tx=ty=0;view()}
 function scaleTo(value,x=0,y=0){
  const next=Math.max(1,Math.min(5,value))
  tx=x+(tx-x)*next/zoom
  ty=y+(ty-y)*next/zoom
  zoom=next
  view()
 }
 $('#plus').onclick=()=>scaleTo(zoom*1.5)
 $('#minus').onclick=()=>scaleTo(zoom/1.5)
 $('#resetZoom').onclick=resetView
 function measure(){
  const [a,b=a]=fingers.values(),r=frame.getBoundingClientRect()
  return {x:(a.clientX+b.clientX-r.left-r.right)/2,y:(a.clientY+b.clientY-r.top-r.bottom)/2,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 }
 frame.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  if(!fingers.size)blockClick=false
  fingers.set(e.pointerId,e)
  if(fingers.size>1){
   blockClick=true
   if(drag){Object.assign(pts[drag.i],drag.start);drag=null;refresh()}
  }
  if(!e.target.closest('.pin')||fingers.size>1)board.setPointerCapture(e.pointerId)
  gesture=measure()
 },true)
 frame.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,e)
  if(drag)return
  const now=measure(),dx=now.x-gesture.x,dy=now.y-gesture.y
  if(!blockClick&&Math.hypot(dx,dy)<5)return
  blockClick=true
  tx+=dx;ty+=dy
  scaleTo(gesture.d?zoom*now.d/gesture.d:zoom,now.x,now.y)
  gesture=now
 },true)
 function release(e){
  fingers.delete(e.pointerId)
  if(fingers.size)gesture=measure()
 }
 frame.addEventListener('pointerup',release,true)
 frame.addEventListener('pointercancel',release,true)
 frame.addEventListener('click',e=>{if(blockClick&&e.detail)e.stopPropagation()},true)
 board.onclick=e=>{
  if(e.target!==board||linking)return
  const r=board.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return
  selected=pts.length
  pts.push({id:crypto.randomUUID(),x:clamp(100*(e.clientX-r.left)/r.width),y:clamp(100*(e.clientY-r.top)/r.height),state:0,notes:''})
  if(selected)drawing.links.push([selected-1,selected])
  refresh();persist()
 }
 pins.onpointerdown=e=>{
  if(linking||!e.isPrimary||e.button!==0)return
  const btn=e.target.closest('button')
  if(!btn)return
  btn.setPointerCapture(e.pointerId)
  const i=Array.from(pins.children).indexOf(btn)
  drag={id:e.pointerId,i,btn,x:e.clientX,y:e.clientY,start:{...pts[i]}}
 }
 pins.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<4)return
  drag.moved=true
  const p=pts[drag.i]
  p.x=clamp(drag.start.x+100*dx/(board.clientWidth*zoom))
  p.y=clamp(drag.start.y+100*dy/(board.clientHeight*zoom))
  drag.btn.style.left=p.x+'%'
  drag.btn.style.top=p.y+'%'
  lines()
 }
 pins.onpointerup=pins.onpointercancel=e=>{
  if(drag?.id!==e.pointerId)return
  if(drag.moved){selected=drag.i;refresh();persist()}
  drag=null
 }
 $('#clear').onclick=()=>{delete drawing.photo;background();persist()}
 for(const [button,input] of [['#album','#file'],['#shoot','#camera']]){
  const picker=$(input)
  $(button).onclick=()=>picker.click()
  picker.onchange=async()=>{
   const file=picker.files[0]
   if(!file)return
   picker.value=''
   try{
    const photo=await readPhoto(file)
    if(!board.isConnected)return
    drawing.photo=photo
    background();persist()
   }catch{alert('Foto non leggibile. Prova con un JPEG o PNG.')}
  }
 }
 background();refresh()
}
