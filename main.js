import {coordinates,locationControls} from './location.js'
import {cragPhoto} from './photo.js'
import {openEditor} from './editor.js'
import {setupHistory,prepare,summary} from './history.js'
import {showStatistics} from './statistics.js'
import {openImport} from './climbook.js'
import {routeTools} from './route-tools.js'
import {loadDiary,storeDiary} from './storage.js'
import '@fontsource-variable/manrope'
import './style.css'
import {createIcons, MountainSnow, Download, Plus, MapPin, CheckCircle, Route, ArrowLeft, Pencil, X, Mountain, ChevronRight, Navigation, Trash2, Heart} from 'lucide'
const icons=()=>createIcons({icons:{MountainSnow,Download,Plus,MapPin,CheckCircle,Route,ArrowLeft,Pencil,X,Mountain,ChevronRight,Navigation,Trash2,Heart}})
const $=s=>document.querySelector(s)
const icon=n=>'<i data-lucide="'+n+'"></i>'
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const key='crux-v1'
let data, current
let filters={}
const dialog=$('dialog'), form=$('form')
function render(){
 const c=data[current], routes=c?c.routes:data.flatMap(x=>x.routes)
 const stat=(n,label,i)=>'<div>'+icon(i)+'<b>'+n+'</b>'+label+'</div>'
 const heading=c?esc(c.name):'Il mio diario'
 $('main').innerHTML=(c?'<button id="back">'+icon('arrow-left')+'Tutte le falesie</button>':'')+
 '<section>'+(!c?'<small>QUADERNO DI ARRAMPICATA</small>':c.place?'<small>'+icon('map-pin')+esc(c.place)+'</small>':'')+'<h1>'+heading+'</h1><aside>'+
 (c?'':stat(data.length,'Falesie','mountain'))+stat(routes.length,'Vie','route')+stat(routes.filter(r=>r.style).length,'Chiuse','check-circle')+'</aside></section>'+
 (c?'<article><button id="edit">'+icon('pencil')+'Modifica falesia</button>'+(c.coords?'<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.coords)+'">'+icon('navigation')+esc(c.target)+' · '+esc(c.coords)+'</a>':'')+(c.notes?'<h3>Avvicinamento</h3><p>'+esc(c.notes)+'</p>':'')+'</article>':'')+
 '<div class="bar"><h2>'+(c?'Vie':'Le mie falesie')+'</h2><button class="primary" id="add">'+icon('plus')+'Nuova '+(c?'via':'falesia')+'</button></div>'+
 ((c?routes:data).map((x,i)=>(c?'<div class="entry">':'')+'<button class="row" data-index="'+i+'"><strong>'+(c?esc(x.grade):icon('mountain'))+'</strong><span>'+esc(x.name)+'<em>'+
 (c?[esc(x.sector),x.felt?'Percepito '+esc(x.felt):''].filter(Boolean).join(' · '):esc(x.place))+'</em>'+(c&&x.notes?'<p>'+esc(x.notes)+'</p>':'')+'</span><label class="'+(x.style?'done':x.climbs?.length?'attempted':'')+'">'+(c?(x.style?'Chiusa':x.climbs.length?'Non chiusa':'Da provare'):x.routes.length+(x.routes.length===1?' via':' vie'))+'</label>'+(c?'':icon('chevron-right'))+'</button>'+(c?summary(x,c)+'</div>':'')).join('')||
 '<div class="empty">'+icon(c?'route':'mountain')+'<h3>'+(c?'Nessuna via registrata':'La tua prima falesia')+'</h3>'+(c?'Aggiungi una via per annotare grado e progressi.':'Aggiungi una falesia per iniziare a registrare le tue vie.')+'</div>')
 $('#add').onclick=()=>edit(!!c)
 if(!c){
  $('.bar').insertAdjacentHTML('beforebegin','<button id="projects">'+icon('heart')+'Progetti</button>')
  $('#projects').onclick=showProjects
  $('.bar').insertAdjacentHTML('afterend','<button id="importCrag">'+icon('download')+'Importa da Climbook</button>')
  $('#importCrag').onclick=()=>openImport(data,grades,async(next,index)=>{
   await storeDiary(next)
   data=next;current=index;dialog.close();render();window.scrollTo(0,0)
  })
  const hero=$('section')
  hero.className='diaryHero'
  hero.insertAdjacentHTML('beforeend','<button id="statistics" aria-label="Il mio diario · Statistiche">Statistiche '+icon('chevron-right')+'</button>')
  hero.onclick=()=>showStatistics(data,grades,icons,home)
 }

 if(c?.photo){
  const hero=$('section')
  hero.className='cragCover'
  hero.style.backgroundImage='linear-gradient(90deg,rgba(12,21,30,.88),rgba(12,21,30,.55) 60%,rgba(12,21,30,.16)),url("'+c.photo.src+'")'
 }
 if(!c)document.querySelectorAll('.row').forEach((row,i)=>{
  if(!data[i].photo)return
  const image=new Image()
  image.alt='';image.className='cragThumb';image.loading='lazy'
  image.src=data[i].photo.src
  row.querySelector('strong').replaceWith(image)
 })
 if(c){
  setupHistory(c.routes,render,()=>storeDiary(data),icons,grades)
  document.querySelectorAll('.entry').forEach((entry,i)=>{
   entry.querySelector('.editRoute').onclick=()=>edit(true,i)
   wireHeart(entry.querySelector('.heart'),c.routes[i])
  })
 }
 if(c){$('#edit').onclick=()=>edit(false,current);$('#back').onclick=home}
 document.querySelectorAll('.row').forEach((el,i)=>el.onclick=()=>{if(c)openEditor(c.routes[i],render,()=>storeDiary(data),icons);else{current=i;render();window.scrollTo(0,0)}})
 if(c&&routes.length)routeTools(c,grades,filters,()=>storeDiary(data))
 icons()
}
function wireHeart(button,route,onSave){
 button.setAttribute('aria-pressed',!!route.project)
 button.onclick=async()=>{
  button.disabled=true
  route.project=!route.project
  try{
   await storeDiary(data)
   button.setAttribute('aria-pressed',route.project)
   onSave?.()
  }catch{
   route.project=!route.project
   alert('Modifica del progetto non salvata.')
  }finally{button.disabled=false}
 }
}
function showProjects(){
 const projects=data.flatMap(c=>c.routes.filter(r=>r.project).map(r=>({c,r})))
 $('main').innerHTML='<button id="back">'+icon('arrow-left')+'Il mio diario</button><h1>Progetti</h1>'+
  (projects.map(({c,r})=>'<div class="entry projectEntry"><button class="row"><strong>'+esc(r.grade)+'</strong><span>'+esc(r.name)+'<em>'+esc(c.name)+'</em></span></button><button class="heart" aria-label="Rimuovi dai progetti">'+icon('heart')+'</button></div>').join('')||
  '<div class="empty">Tocca il cuore accanto a una via per aggiungerla ai progetti.</div>')
 $('#back').onclick=home
 document.querySelectorAll('.projectEntry').forEach((entry,i)=>{
  const {r}=projects[i]
  entry.querySelector('.row').onclick=()=>openEditor(r,showProjects,()=>storeDiary(data),icons)
  wireHeart(entry.querySelector('.heart'),r,showProjects)
 })
 icons()
 window.scrollTo(0,0)
}
function home(){current=undefined;filters={};render()}
$('#home').onclick=home
import {exportDiary} from './export.js'
$('#backup').disabled=true
$('#backup').onclick=()=>exportDiary(data,async next=>{await storeDiary(next);data=next;home()})
const grades=['1','2','3','3+',...[4,5,6,7,8,9].flatMap(n=>['a','a+','b','b+','c','c+'].map(l=>n+l))]
function edit(route,index){
 const list=route?data[current].routes:data, x=list[index]||(route?{grade:'6a'}:{})
 const field=(k,title,placeholder='',required=false)=>'<label>'+title+'<input '+(required?'required pattern=".*\\S.*" ':'')+'name="'+k+'" placeholder="'+placeholder+'" value="'+esc(x[k])+'"></label>'
 const select=(k,title,items,required=false)=>'<label>'+title+'<select name="'+k+'" '+(required?'required':'')+'>'+items.map(v=>'<option value="'+v+'" '+(v===x[k]?'selected':'')+'>'+(v||'Seleziona')+'</option>').join('')+'</select></label>'
 const existing=index!==undefined
 form.innerHTML='<button type="button" aria-label="Chiudi" id="close">'+icon('x')+'</button><h2>'+(existing?'Modifica':'Nuova')+(route?' via':' falesia')+'</h2>'+
 field('name','Nome',route?'Es. La diagonale':'Es. Massone',true)+
 (route?field('sector','Settore (facoltativo)')+'<div class="pair">'+select('grade','Grado (FR)',['',...grades],true)+'</div>'+field('instagram','Hashtag Instagram (facoltativo)','Es. #nomefalesianomevia'):
 field('place','Comune / Zona (facoltativo)','Es. Arco (TN)')+select('target','Punto sulla mappa',['Falesia','Parcheggio'])+field('coords','Coordinate o URL Maps con coordinate (facoltativo)','45.93, 10.91'))+
 '<label>'+(route?'Note':'Note di avvicinamento')+'<textarea name="notes" rows="3">'+esc(x.notes)+'</textarea></label><footer>'+(existing?'<button type="button" id="remove">'+icon('trash-2')+'Elimina</button>':'')+'<button class="primary">Salva '+(route?'via':'falesia')+'</button></footer>'
 $('#close').onclick=()=>dialog.close()

 if(!route)locationControls(form)
 const selectedPhoto=route?null:cragPhoto(form,x.photo)
 async function commit(next){
 try{await storeDiary(next)}catch{alert('Salvataggio non riuscito. Verifica lo spazio disponibile.');return}
 data=next;dialog.close();render()
 }
 if(existing)$('#remove').onclick=()=>{
 const warning=route
  ? `Eliminare la via “${x.name}”?\nVerranno eliminate anche tutte le salite associate (${x.climbs.length}).`
  : `Eliminare la falesia “${x.name}” e tutte le sue vie e salite?`
 if(!confirm(warning))return
 const next=structuredClone(data)
 ;(route?next[current].routes:next).splice(index,1)
 if(!route)current=undefined
 commit(next)
 }
 form.onsubmit=e=>{
 e.preventDefault()
 const values=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))
 if(selectedPhoto)values.photo=selectedPhoto()
 if(values.coords){
 const point=coordinates(values.coords)
 if(!point){alert('Inserisci latitudine e longitudine separate da virgola. Per i link brevi copia le coordinate del punto da Maps.');return}
 values.coords=point.join(', ')
 }
 const next=structuredClone(data), dest=route?next[current].routes:next
 dest[index??dest.length]=route?{climbs:[],...x,...values}:{...x,...values,routes:x.routes||[]}
 commit(next)
 }
 icons();dialog.showModal()
}
loadDiary(key).then(diary=>{data=diary;diary.forEach(c=>c.routes.forEach(prepare));render();$('#backup').disabled=false}).catch(()=>alert("Archivio locale non disponibile"))
