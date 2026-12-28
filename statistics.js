import './statistics.css'

export function showStatistics(crags,grades,icons,home){
 const main=document.querySelector('main')
 const routes=crags.flatMap(c=>c.routes)
 const years=new Set(routes.flatMap(r=>r.climbs.map(c=>c.date?.slice(0,4))).filter(Boolean))
 main.innerHTML=`
 <button id="back"><i data-lucide="arrow-left"></i>Il mio diario</button>
 <div class="report">
  <div class="reportHeading"><h1>Statistiche</h1>
   <select aria-label="Periodo"><option value="">Sempre</option></select>
  </div>
  <div id="metrics"></div>
  <div id="charts"></div>
 </div>`
 main.querySelector('#back').onclick=()=>{home();document.querySelector('#statistics').focus()}
 const period=main.querySelector('select')
 for(const y of [...years].sort().reverse())period.add(new Option(y,y))
 period.disabled=!years.size
 function update(){
  const results=routes.map(r=>({
   grade:r.grade,
   climbs:r.climbs.filter(c=>!period.value||c.date?.startsWith(period.value+'-'))
  })).filter(r=>r.climbs.length)
  const sessions=results.flatMap(r=>r.climbs)
  const wins=sessions.filter(c=>c.style)
  const closed=results.filter(r=>r.climbs.some(c=>c.style))
  const best=grades.filter(g=>closed.some(r=>r.grade===g)).at(-1)
  const metrics=[['Salite',sessions.length],['Vie provate',results.length],['Vie chiuse',closed.length],['Grado max chiuso',best||'—']]
  main.querySelector('#metrics').innerHTML=metrics.map(([label,value])=>
   `<div><span>${label}</span><b>${value}</b></div>`).join('')
  const charts=main.querySelector('#charts')
  if(!sessions.length){
   charts.innerHTML='<div class="empty"><h3>Ancora nessuna salita</h3>Apri una via e tocca “+ Salita” per iniziare a vedere i tuoi progressi.</div>'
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
   const label=c.style||'Tentativo'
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
 period.onchange=update
 update()
 icons()
 window.scrollTo(0,0)
}
