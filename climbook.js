import {Capacitor,CapacitorHttp} from '@capacitor/core'
import './climbook.css'

const text=node=>node?.textContent.trim().replace(/\s+/g,' ')||''
const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
async function load(path){
 if(Capacitor.isNativePlatform()){
  const r=await CapacitorHttp.get({url:'https://climbook.com'+path,responseType:'text',disableRedirects:true,readTimeout:15000})
  if(r.status===200)return r.data
 }else{
  const r=await fetch('/api/climbook'+path,{signal:AbortSignal.timeout(20000)})
  if(r.ok&&r.headers.get('content-type')?.includes('application/json'))return (await r.json()).html
 }
 throw Error()
}

function parse(html){
 // Never insert remote nodes into the live document.
 const template=document.createElement('template')
 template.innerHTML=html
 const doc=template.content
 const name=[...doc.querySelectorAll('h1')].map(text).find(v=>v&&v.toLowerCase()!=='climbook')
 const place=text(doc.querySelector('a[href*="/aree/"]'))
 const routes=new Map()
 for(const row of doc.querySelectorAll('tbody tr')){
  const link=row.querySelector('a[href*="/vie/"]')
  const id=link?.getAttribute('href').match(/\/vie\/(\d+)\/[^/]+$/)?.[1]
  if(!id||!text(link))continue
  const cell=link.closest('td')?.nextElementSibling
  const raw=text(cell?.querySelector('span')||cell)
  routes.set(id,{name:text(link),climbookId:id,grade:raw,climbs:[],notes:'',sector:''})
 }
 if(!name||!routes.size)throw Error()
 return {name,place,routes:[...routes.values()]}
}

export function openImport(data,grades,commit){
 const dialog=document.querySelector('dialog'),form=dialog.querySelector('form')
 form.innerHTML=`
 <button type="button" id="close" aria-label="Chiudi">✕</button>
 <h2>Importa da Climbook</h2>
 <label>Link della falesia<input required name="link" placeholder="https://climbook.com/falesie/…" inputmode="url"></label>
 <p role="status"></p><div id="preview"></div>
 <footer><button class="primary">Mostra vie</button></footer>`
 const input=form.elements.link,preview=form.querySelector('#preview'),status=form.querySelector('p'),submit=form.querySelector('.primary')
 let pending
 form.querySelector('#close').onclick=()=>dialog.close()
 input.oninput=()=>{pending=null;preview.replaceChildren();status.textContent='';submit.textContent='Mostra vie';submit.disabled=false}
 form.onsubmit=async e=>{
  e.preventDefault()
  if(pending){
   submit.disabled=true
   try{await pending()}catch{status.textContent='Salvataggio fallito. Controlla lo spazio disponibile.';submit.disabled=false}
   return
  }
  const match=input.value.trim().match(/^(?:https?:\/\/)?(?:www\.)?climbook\.com\/falesie\/(\d{1,10})\/([a-z0-9_-]{1,180})(?:\/vie)?\/?(?:[?#].*)?$/i)
  if(!match){status.textContent='Incolla il link Climbook della falesia o del suo elenco vie.';return}
  const [,id,slug]=match
  input.readOnly=true;submit.disabled=true;status.textContent='Caricamento delle vie…'
  try{
   const crag=parse(await load('/falesie/'+id+'/'+slug+'/vie'))
   if(!input.isConnected||!dialog.open)return
   const existing=data.find(c=>c.climbookId===id)||data.find(c=>!c.climbookId&&normalize(c.name)===normalize(crag.name)&&normalize(c.place)===normalize(crag.place))
   const fresh=crag.routes.filter(r=>!existing?.routes.some(old=>old.climbookId===r.climbookId||(!old.climbookId&&normalize(old.name)===normalize(r.name))))
   status.textContent=[crag.name,crag.place,existing?'Aggiorna falesia esistente':'Nuova falesia'].filter(Boolean).join(' · ')
   if(!fresh.length){status.textContent+=' · Tutte le vie sono già presenti.';return}
   const all=document.createElement('button')
   all.type='button';all.textContent='Deseleziona tutte'
   preview.append(all)
   const list=document.createElement('div')
   preview.append(list)
   const update=()=>{
    const n=choices.filter(b=>b.checked).length
    submit.disabled=!n
    submit.textContent='Importa '+n+(n===1?' via':' vie')
    all.textContent=n?'Deseleziona tutte':'Seleziona tutte'
   }
   const choices=fresh.map(r=>{
    const label=document.createElement('label'),box=document.createElement('input')
    box.type='checkbox';box.checked=grades.includes(r.grade);box.onchange=update
    label.append(box,r.name)
    if(box.checked)label.append(' · '+r.grade)
    else{
     const select=document.createElement('select')
     select.setAttribute('aria-label','Grado di '+r.name)
     select.add(new Option(r.grade||'Grado?', ''))
     for(const g of grades)select.add(new Option(g,g))
     box.disabled=true
     select.onchange=()=>{r.grade=select.value;box.disabled=!r.grade;box.checked=!!r.grade;update()}
     label.append(select)
    }
    list.append(label)
    return box
   })
   all.onclick=()=>{
    const value=!choices.some(b=>b.checked)
    choices.forEach(b=>b.checked=value&&!b.disabled);update()
   }
   if(choices.some(b=>b.disabled))status.textContent+=' · Scegli un grado per includere le vie con grado non standard.'
   update()
   pending=()=>{
    const routes=fresh.filter((_,i)=>choices[i].checked)
    const next=data.slice(),index=existing?data.indexOf(existing):data.length
    next[index]={name:crag.name,place:crag.place||'Località da completare',...existing,climbookId:id,climbookSlug:slug,routes:[...(existing?.routes||[]),...routes]}
    return commit(next,index)
   }
  }catch{status.textContent='Elenco non disponibile. Controlla il link e la connessione, poi riprova.';submit.disabled=false}
  finally{input.readOnly=false}
 }
 dialog.showModal()
}
