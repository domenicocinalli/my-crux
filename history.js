import './history.css'
const $=s=>document.querySelector(s)
const styles=['Fallita','In catena!','Chiusa','A vista','Flash','Top rope']
export const isClosed=climb=>!!climb.style&&!['Fallita','Tentativo','In catena!'].includes(climb.style)
const dateLabel=d=>d?d.split('-').reverse().join('/'):'Senza data'
function today(){
 const d=new Date()
 return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export function prepare(route){
 const pts=route.drawing?.points||[]
 pts.forEach((p,i)=>p.id??='old'+i)
 if(!route.climbs){
  route.climbs=[]
  if(route.closed||route.style||route.felt){
   route.climbs.push({date:'',style:route.style||'',felt:route.felt||'',notes:''})
  }
  delete route.closed
 }
 for(const climb of route.climbs)if(climb.style==='Tentativo')climb.style='In catena!'
 route.climbs.sort((a,b)=>a.date.localeCompare(b.date))
 // Merge legacy annotations once, retaining the latest recorded colour.
 for(const p of pts){
  const entries=route.climbs.map(c=>c.marks?.[p.id]).filter(Boolean)
  if(!entries.length)continue
  p.state=entries.at(-1).state??p.state
  p.notes=[...new Set([p.notes,...entries.map(m=>m.notes)].filter(Boolean))].join('\n')
 }
 for(const c of route.climbs)delete c.marks
 route.style=route.climbs.find(isClosed)?.style||''
 route.felt=route.climbs.at(-1)?.felt||''
}
export function summary(route,crag){
 const n=route.climbs.length
 const clean=value=>String(value||'').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}_]/gu,'')
 const tag=encodeURIComponent(clean(route.instagram)||clean(crag.name)+clean(route.name)||'mycrux')
 const keys=route.drawing?.points.flatMap((p,i)=>p.crux?[i+1]:[])||[]
 return `${keys.length?'<div class="keySummary">★ '+(keys.length===1?'Passo chiave':'Passi chiave')+' · Spit '+keys.join(", ")+'</div>':""}<div class="actions">
 <button class="heart" aria-label="Progetto"><i data-lucide="heart"></i></button>
 <a aria-label="Cerca su Instagram" href="https://www.instagram.com/explore/tags/${tag}/" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg></a>
 <button class="editRoute" aria-label="Modifica via"><i data-lucide="pencil"></i></button>
 <button class="history">Storico (${n})</button>
 <button class="primary quick">+ Salita</button></div>`
}
export function setupHistory(routes,render,save,icons,grades){
 const dialog=$('dialog'),form=$('form')
 document.querySelectorAll('.entry').forEach((el,i)=>{
  const route=routes[i]
  let list=route.climbs
  function show(title,html){
   form.onsubmit=e=>e.preventDefault()
   form.innerHTML='<button type="button" aria-label="Chiudi" id="close">✕</button><h2></h2><p></p>'+html
   form.querySelector('h2').textContent=title
   form.querySelector('p').textContent=route.name+' · '+route.grade
   $('#close').onclick=()=>dialog.close()
   if(!dialog.open)dialog.showModal()
   dialog.scrollTop=0
  }
  async function commit(next){
   const old=route.climbs
   route.climbs=next
   prepare(route)
   form.inert=true
   try{await save()}
   catch{
    route.climbs=old;prepare(route)
    alert('Salvataggio non riuscito. Verifica lo spazio disponibile.')
    return
   }finally{form.inert=false}
   list=route.climbs
   dialog.close();render()
   const row=document.querySelector('.row[data-index="'+i+'"]').closest('.entry')
   if(!row.hidden)row.scrollIntoView({block:'nearest'})
   return row
  }
  function removeClimb(c){
   if(confirm('Eliminare questa salita e le sue note?'))commit(list.filter(x=>x!==c))
  }
  function history(){
   const wins=list.filter(isClosed)
   show('Storico salite','<div id="stats"></div><div id="logs"></div><button type="button" class="primary" id="again">+ Salita</button>')
   $('#stats').textContent=list.length?list.length+' salite · '+wins.length+' chiuse · '+Math.round(wins.length/list.length*100)+'%'+(wins.length?'\nPrima chiusura · '+dateLabel(wins[0].date):''):'Nessuna salita registrata'
   for(const c of [...list].reverse()){
    const item=document.createElement('div')
    item.className='log'
    item.innerHTML='<button type="button" class="change"><span></span></button><button type="button" class="deleteClimb">Elimina salita</button>'
    item.querySelector('span').textContent=dateLabel(c.date)+' · '+(c.style||'Fallita')+
     (c.felt?' · '+c.felt:'')+(c.notes?'\n'+c.notes:'')
    item.querySelector('.change').onclick=()=>details(c)
    item.querySelector('.deleteClimb').onclick=()=>removeClimb(c)
    $('#logs').append(item)
   }
   $('#again').onclick=quick
  }
  const feltField=`<label>Grado percepito<select name="felt"><option value="">Facoltativo</option>${grades.map(g=>'<option>'+g+'</option>').join('')}</select></label>`
  function details(c){
   show('Modifica salita',`<label>Data<input name="date" type="date" max="${today()}"></label>
   <label>Esito<select name="result">${styles.map(s=>'<option>'+s+'</option>').join('')}</select></label>
   ${feltField}
   <label>Note della salita<textarea name="notes"></textarea></label>
   <footer><button type="button" id="remove">Elimina</button><button class="primary">Salva</button></footer>`)
   const fields=form.elements
   fields.date.value=c.date
   if(c.style&&!styles.includes(c.style))fields.result.add(new Option(c.style,c.style))
   fields.result.value=c.style||'Fallita'
   fields.felt.value=c.felt
   fields.notes.value=c.notes
   $('#remove').onclick=()=>removeClimb(c)
   form.onsubmit=e=>{
    e.preventDefault()
    const edited={...c,date:fields.date.value,style:fields.result.value,felt:fields.felt.value,notes:fields.notes.value}
    commit(list.map(x=>x===c?edited:x))
   }
  }
  function quick(){
   const now=today()
   show('Nuova salita',`<div class="ascentFields"><label>Data<input name="date" type="date" value="${now}" max="${now}" required></label>${feltField}</div><div id="choices"></div><p>Tocca un esito per salvare subito.</p>`)
   const {date,felt}=form.elements
   felt.value=route.grade
   function showChoices(){
   const previous=list.filter(c=>c.date<=date.value)
   const choices=styles.filter(style=>!previous.length||!['A vista','Flash'].includes(style))
   $('#choices').replaceChildren()
   choices.forEach(style=>{
    const button=document.createElement('button')
    button.type='button'
    button.textContent=style
    button.dataset.outcome=style
    button.onclick=async()=>{
     if(!date.reportValidity())return
     const c={id:crypto.randomUUID(),style,date:date.value,felt:felt.value,notes:''}
     const row=await commit([...list,c])
     if(!row)return
     const msg=document.createElement('div')
     msg.className='saved'
     msg.innerHTML='<span>✓ '+style+' · '+(c.date===today()?'Oggi':dateLabel(c.date))+'</span><button>Dettagli</button>'
     msg.children[1].onclick=()=>details(c)
     if(row.hidden)document.querySelector('.routeTools').append(msg)
     else row.append(msg)
     msg.scrollIntoView({block:'nearest'})
    }
    $('#choices').append(button)
   })
   }
   date.onchange=showChoices
   showChoices()
  }
  el.querySelector('.quick').onclick=quick
  el.querySelector('.history').onclick=history
 })
}
