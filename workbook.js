import writeXlsxFile from 'write-excel-file'

export function workbook(diary){
 const crags=[['Falesia','Comune / Zona','Coordinate','Punto','Avvicinamento']]
 const routes=[['Falesia','Settore','Via','Grado','Chiusa','Prima chiusura','Spit','Passi chiave','Note']]
 const log=[['Data','Falesia','Settore','Via','Grado','Percepito','Esito','Note']]
 for(const c of diary){
  crags.push([c.name,c.place,c.coords,c.coords?c.target:'',c.notes])
  for(const r of c.routes){
   const pts=r.drawing?.points||[]
   routes.push([c.name,r.sector,r.name,r.grade,r.style?'Sì':'No',r.style,pts.length,pts.flatMap((p,i)=>p.crux?[i+1]:[]).join(', '),r.notes])
   for(const a of r.climbs)log.push([a.date,c.name,r.sector,r.name,r.grade,a.felt,a.style||'Tentativo',a.notes])
  }
 }
 const tables=[log,routes,crags]
 const sheets=tables.map(t=>t.map((row,i)=>row.map(value=>({
  value:value??'',type:typeof value==='number'?Number:String,
  ...(i===0?{fontWeight:'bold',backgroundColor:'#F2C527',color:'#171C23'}:{wrap:true})
 }))))
 return writeXlsxFile(sheets,{sheets:['Salite','Vie','Falesie'],stickyRowsCount:1,
  columns:tables.map(t=>t[0].map(h=>({width:['Note','Avvicinamento'].includes(h)?48:22})))})
}
