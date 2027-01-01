import {isClosed} from './history.js'
import './statistics.css'

export function showStatistics(crags,grades,icons,home){
 const main=document.querySelector('main')
 const routes=crags.flatMap(c=>c.routes.map(r=>({...r,crag:c.name})))
 const localDate=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
 const today=localDate(new Date())
 const dates=new Set([today])
 const totals=new Map()
 for(const r of routes)for(const {date} of r.climbs){
  if(!date)continue
  dates.add(date)
  totals.set(date,(totals.get(date)||0)+1)
 }
 let daily=false,year='',day=today
 const years=new Set(routes.flatMap(r=>r.climbs.map(c=>c.date?.slice(0,4))).filter(Boolean))
 main.innerHTML=`
 <button id="back"><i data-lucide="arrow-left"></i>Il mio diario</button>
 <div class="report">
  <div class="reportHeading"><h1>Statistiche</h1></div>
  <div class="reportControls">
   <div><button id="overview" aria-pressed="true">Riepilogo</button><button id="session" aria-pressed="false">Sessione</button></div>
   <select aria-label="Periodo"><option value="">Sempre</option></select>
  </div>
  <div id="metrics"></div>
  <div id="charts"></div>
  <div id="dayLog"></div>
 </div>`
 main.querySelector('#back').onclick=()=>{home();document.querySelector('#statistics').focus()}
 const period=main.querySelector('select')
 function switchReport(isDaily){
  daily=isDaily
  main.querySelector('#overview').setAttribute('aria-pressed',!daily)
  main.querySelector('#session').setAttribute('aria-pressed',daily)
  period.replaceChildren()
  if(daily){
   for(const date of [...dates].sort().reverse()){
    period.add(new Option((date===today?'Oggi · ':'')+date.split('-').reverse().join('/'),date))
   }
  }else{
   period.add(new Option('Sempre',''))
   for(const y of [...years].sort().reverse())period.add(new Option(y,y))
  }
  period.value=daily?day:year
  period.disabled=period.length===1
  update()
 }
 main.querySelector('#overview').onclick=()=>switchReport(false)
 main.querySelector('#session').onclick=()=>switchReport(true)
 function update(){
  const results=routes.map(r=>({
   grade:r.grade,name:r.name,crag:r.crag,sector:r.sector,
   climbs:r.climbs.filter(c=>daily?c.date===day:!year||c.date?.startsWith(year+'-'))
  })).filter(r=>r.climbs.length)
  const sessions=results.flatMap(r=>r.climbs)
  const wins=sessions.filter(isClosed)
  const closed=results.filter(r=>r.climbs.some(isClosed))
  const best=grades.filter(g=>closed.some(r=>r.grade===g)).at(-1)
  const metrics=[['Salite',sessions.length],['Vie provate',results.length],['Vie chiuse',closed.length],['Grado max chiuso',best||'—']]
  main.querySelector('#metrics').innerHTML=metrics.map(([label,value])=>
   `<div><span>${label}</span><b>${value}</b></div>`).join('')
  const charts=main.querySelector('#charts')
  const log=main.querySelector('#dayLog')
  log.replaceChildren()
  if(daily){
   log.innerHTML='<article><h2>Salite negli ultimi 7 giorni</h2><p>Settimana fino al '+day.split('-').reverse().join('/')+'</p><div class="weekBars"></div></article>'
   const days=Array.from({length:7},(_,i)=>{
    const d=new Date(day+'T12:00:00')
    d.setDate(d.getDate()-6+i)
    const key=localDate(d)
    return {key,n:totals.get(key)||0}
   })
   const peak=Math.max(1,...days.map(d=>d.n))
   for(const {key,n} of days){
    const b=document.createElement('button')
    b.disabled=!n
    b.setAttribute('aria-label',key+' · '+n+' salite')
    b.innerHTML=`<b>${n}</b><span style="height:${Math.max(3,90*n/peak)}px"></span>${key.slice(5).split('-').reverse().join('/')}`
    b.onclick=()=>{day=key;period.value=key;update()}
    log.querySelector('.weekBars').append(b)
   }
   if(results.length){
    const list=document.createElement('article')
    list.innerHTML='<h2>Vie della sessione</h2>'
    for(const r of results){
     const row=document.createElement('div')
     row.className='dayRoute'
     const name=document.createElement('b'),info=document.createElement('p')
     name.textContent=r.grade+' · '+r.name
     info.textContent=[r.crag,r.sector].filter(Boolean).join(' · ')+'\n'+r.climbs.map(c=>c.style||'Fallita').join(' · ')
     row.append(name,info)
     list.append(row)
    }
    log.append(list)
   }
  }
  if(!sessions.length){
   charts.innerHTML='<div class="empty"><h3>'+(daily?'Nessuna salita oggi':'Ancora nessuna salita')+'</h3>Apri una via e tocca “+ Salita” per iniziare a vedere i tuoi progressi.</div>'
   return
  }
  charts.innerHTML=`
   <article><h2>Vie per grado</h2>
    <p>Ogni via conta una volta, anche se la ripeti.</p>
    <div class="legend"><span>Chiuse</span><span>Da chiudere</span></div>
    <div id="gradeChart"></div>
   </article>
   <article><h2>Esiti delle salite</h2>
    <p>${wins.length} chiuse su ${sessions.length} · ${Math.round(wins.length*100/sessions.length)}%</p>
    <div id="outcomes"></div>
   </article>`
  const groups=grades.map(g=>({
   grade:g,total:results.filter(r=>r.grade===g).length,
   done:closed.filter(r=>r.grade===g).length
  })).filter(g=>g.total)
  const max=Math.max(...groups.map(g=>g.total))
  main.querySelector('#gradeChart').innerHTML=groups.map(({grade,total,done})=>
   `<div class="gradeLine"><span>${grade}</span><div class="track"><div style="width:${100*total/max}%"><div style="width:${100*done/total}%"></div></div></div><span aria-label="${done} chiuse su ${total}">${done} / ${total}</span></div>`).join('')
  const counts=new Map()
  for(const c of sessions){
   const label=c.style||'Fallita'
   counts.set(label,(counts.get(label)||0)+1)
  }
  for(const [label,n] of [...counts].sort((a,b)=>b[1]-a[1])){
   const row=document.createElement('div')
   const number=document.createElement('b')
   number.textContent=n
   row.append(label,number)
   main.querySelector('#outcomes').append(row)
  }
 }
 period.onchange=()=>{if(daily)day=period.value;else year=period.value;update()}
 switchReport(false)
 icons()
 window.scrollTo(0,0)
}
