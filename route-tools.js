import './route-tools.css'

const modes={
 original:'Inserimento / Climbook',
 asc:'Grado crescente',
 desc:'Grado decrescente',
 name:'Nome A–Z',
 recent:'Ultima salita',
 manual:'Personalizzato'
}
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const rank=r=>Number.isSafeInteger(r.order)?r.order:Infinity
const byOrder=(a,b)=>rank(a)-rank(b)

export function routeTools(crag,grades,state,save){
 const routes=crag.routes
 // Event handlers stay attached to their own entry when the DOM order changes.
 const rows=Array.from(document.querySelectorAll('.entry'),el=>{
  const i=Number(el.querySelector('.row').dataset.index)
  const route=routes[i]
  return {el,route,i,grade:grades.indexOf(route.grade),date:route.climbs.at(-1)?.date||'',
   status:route.style?'closed':route.climbs.length?'attempt':'new'}
 })
 const tools=document.createElement('div')
 tools.className='routeTools'
 tools.innerHTML=`
 <div class="findRoutes"><input type="search" aria-label="Cerca via" placeholder="Cerca via…">
 <button class="toggleOrder" aria-expanded="false">⇅ Ordina e filtra</button></div>
 <div class="statusFilters">
 <button data-status="">Tutte</button><button data-status="closed">Chiuse</button>
 <button data-status="attempt">Tentate</button><button data-status="new">Da provare</button>
 </div>
 <div class="advanced" hidden>
 <label>Ordina per<select id="orderMode"></select></label>
 <div class="bounds"><label>Da<select id="low"></select></label><label>A<select id="high"></select></label></div>
 <button id="arrange">Riordina a mano</button>
 </div>
 <div class="filterInfo"><span role="status"></span><button hidden>Azzera filtri</button></div>`
 document.querySelector('.bar').after(tools)
 const $=s=>tools.querySelector(s)
 const panel=$('.advanced'),sort=$('#orderMode'),search=$('input'),low=$('#low'),high=$('#high')
 const statuses=tools.querySelectorAll('[data-status]')
 for(const [key,name] of Object.entries(modes))sort.add(new Option(name,key))
 sort.value=Object.hasOwn(modes,crag.sortMode)?crag.sortMode:'original'
 for(const field of [low,high]){
  field.add(new Option('Tutti',''))
  for(const g of grades)field.add(new Option(g,g))
  field.value=state[field.id]||''
 }
 search.value=state.query||''
 function toggle(open){
  state.open=open
  panel.hidden=!open
  $('.toggleOrder').setAttribute('aria-expanded',open)
 }
 toggle(!!state.open)
 $('.toggleOrder').onclick=()=>toggle(panel.hidden)
 const comparators={
  original:(a,b)=>a.i-b.i,
  asc:(a,b)=>a.grade-b.grade,
  desc:(a,b)=>b.grade-a.grade,
  name:(a,b)=>a.route.name.localeCompare(b.route.name,'it',{numeric:true,sensitivity:'base'}),
  recent:(a,b)=>b.date.localeCompare(a.date),
  manual:(a,b)=>byOrder(a.route,b.route)
 }
 function refresh(){
  const q=fold(search.value),status=state.status||''
  const min=grades.indexOf(low.value),max=high.value?grades.indexOf(high.value):Infinity
  const active=q||status||low.value||high.value
  let count=0
  for(const b of statuses)b.setAttribute('aria-pressed',status===b.dataset.status)
  const fragment=document.createDocumentFragment()
  for(const item of [...rows].sort(comparators[sort.value])){
   const {el,grade,route}=item
   el.hidden=!!((status&&status!==item.status)||grade<min||grade>max||!fold(route.name).includes(q))
   if(!el.hidden)count++
   fragment.append(el)
  }
  tools.after(fragment)
  $('.filterInfo span').textContent=(count?(active?count+' di ':'')+rows.length+(rows.length===1?' via':' vie'):'Nessuna via trovata')+
   (low.value||high.value?' · '+(low.value||grades[0])+' – '+(high.value||grades.at(-1)):'')
  $('.filterInfo button').hidden=!active
 }
 async function persist(mode,order){
  const previous=crag.sortMode,old=routes.map(r=>r.order)
  crag.sortMode=mode
  if(order)order.forEach((route,i)=>route.order=i)
  sort.disabled=true
  try{await save()}
  catch{
   crag.sortMode=previous
   routes.forEach((r,i)=>r.order=old[i])
   alert('Ordine non salvato. Verifica lo spazio disponibile.')
  }finally{sort.disabled=false}
  sort.value=crag.sortMode||'original'
  refresh()
 }
 sort.onchange=()=>persist(sort.value)
 for(const b of statuses)b.onclick=()=>{state.status=b.dataset.status;refresh()}
 search.oninput=()=>{state.query=search.value;refresh()}
 for(const field of [low,high])field.onchange=()=>{
  if(high.value&&grades.indexOf(low.value)>grades.indexOf(high.value)){
   if(field===low)high.value=low.value
   else low.value=high.value
  }
  state.low=low.value;state.high=high.value;refresh()
 }
 $('.filterInfo button').onclick=()=>{
  state.status=state.query=state.low=state.high=search.value=low.value=high.value=''
  refresh()
 }
 $('#arrange').onclick=()=>arrange([...routes].sort(byOrder),order=>persist('manual',order))
 refresh()
}

function arrange(order,save){
 const dialog=document.createElement('dialog')
 dialog.className='arrange'
 dialog.innerHTML=`<h2>Ordine personalizzato</h2><p>Trascina la maniglia o usa le frecce. Qui vedi tutte le vie della falesia.</p>
 <div class="sortList"></div><footer><button>Annulla</button><button class="primary">Salva ordine</button></footer>`
 document.body.append(dialog)
 const list=dialog.querySelector('.sortList')
 order.forEach((route,index)=>{
  const row=document.createElement('div')
  row.dataset.index=index
  row.innerHTML='<span class="grip" aria-hidden="true">⠿</span><span class="routeName"></span><button aria-label="Sposta su">↑</button><button aria-label="Sposta giù">↓</button>'
  row.querySelector('.routeName').textContent=route.grade+' · '+route.name
  const [up,down]=row.querySelectorAll('button')
  up.onclick=()=>{row.previousElementSibling?.before(row);up.focus()}
  down.onclick=()=>{row.nextElementSibling?.after(row);down.focus()}
  list.append(row)
 })
 let drag
 list.onpointerdown=e=>{
  if(!e.target.matches('.grip')||e.button!==0||drag)return
  list.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,row:e.target.parentElement}
  drag.row.classList.add('moving')
 }
 list.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const bounds=list.getBoundingClientRect()
  if(e.clientY<bounds.top+28)list.scrollTop-=14
  if(e.clientY>bounds.bottom-28)list.scrollTop+=14
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sortList > div')
  if(!target||target===drag.row)return
  const box=target.getBoundingClientRect()
  if(e.clientY<box.top+box.height/2)target.before(drag.row)
  else target.after(drag.row)
 }
 list.onlostpointercapture=()=>{drag?.row.classList.remove('moving');drag=null}
 dialog.querySelector('footer button').onclick=()=>dialog.close()
 dialog.querySelector('.primary').onclick=()=>{
  const result=Array.from(list.children,row=>order[row.dataset.index])
  dialog.close()
  save(result)
 }
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
}
