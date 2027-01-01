import {prepare} from './history.js'
function check(ok){if(!ok)throw Error('Backup non valido')}
function checkPhoto(photo){
 if(photo!=null)check(Number.isFinite(photo.ratio)&&photo.ratio>0&&typeof photo.src==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(photo.src))
}
const validText=v=>v===undefined||typeof v==='string'
function fields(obj,keys){
 check(obj&&typeof obj==='object'&&!Array.isArray(obj))
 for(const k of keys.split(' '))check(validText(obj[k]))
}
export function readBackup(raw){
 const data=JSON.parse(raw.replace(/^\uFEFF/,''))
 check(Array.isArray(data))
 for(const c of data){
  fields(c,'name place coords target notes climbookId climbookSlug')
  checkPhoto(c.photo)
  check(c.name?.trim()&&Array.isArray(c.routes))
  for(const r of c.routes){
   fields(r,'name grade sector felt style notes climbookId instagram')
   check(r.name?.trim()&&r.grade?.trim())
   if(r.drawing){
    const {points,links,photo}=r.drawing
    check(Array.isArray(points)&&Array.isArray(links))
    for(const p of points){
     fields(p,'id notes')
     check([p.x,p.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100)&&[0,1,2].includes(p.state))
    }
    for(const pair of links)check(Array.isArray(pair)&&pair.length===2&&pair.every(i=>Number.isInteger(i)&&i>=0&&i<points.length))
    checkPhoto(photo)
   }
   if(r.climbs!==undefined){
    check(Array.isArray(r.climbs))
    for(const a of r.climbs){
     fields(a,'id date style felt notes')
     check(typeof a.date==='string'&&(!a.date||/^\d{4}-\d\d-\d\d$/.test(a.date)))
     for(const m of Object.values(a.marks||{})){fields(m,'notes');check([0,1,2].includes(m.state))}
    }
   }
   prepare(r)
  }
 }
 return data
}
const norm=v=>(v||'').trim().toLowerCase()
const same=(a,b,key)=>a.climbookId&&b.climbookId?a.climbookId===b.climbookId:
 norm(a.name)===norm(b.name)&&(!a[key]||!b[key]||norm(a[key])===norm(b[key]))
const labels={name:'Nome',place:'Comune / Zona',coords:'Coordinate',target:'Punto sulla mappa',notes:'Note',grade:'Grado',sector:'Settore',drawing:'Tracciato',date:'Data',style:'Esito',felt:'Grado percepito',instagram:'Hashtag Instagram'}
export function mergePlan(local,incoming){
 const next=structuredClone(local), conflicts=[]
 function combine(a,b,keys,title){
  for(const k of keys.split(' ')){
   if(!b[k]&&k!=='style')continue
   if(!a[k]&&k!=='style'){a[k]=b[k];continue}
   if(JSON.stringify(a[k])===JSON.stringify(b[k]))continue
   const describe=v=>k==='drawing'?v.points.length+' spit · '+(v.photo?'con foto':'senza foto')+' · '+v.points.map((p,i)=>(i+1)+'. '+['Superato','Non superato','Da provare'][p.state]+(p.crux?' ★':'')+' '+(p.notes||'')).join(' / '):v||'Tentativo'
   conflicts.push({title:title+' · '+labels[k],local:describe(a[k]),incoming:describe(b[k]),apply:()=>{a[k]=b[k]}})
  }
 }
 for(const c of incoming){
  const found=next.find(x=>same(x,c,'place'))
  if(!found){next.push(c);continue}
  combine(found,c,'name place coords target notes',c.name)
  if(!found.photo&&c.photo)found.photo=c.photo
  else if(c.photo&&found.photo.src!==c.photo.src){
   conflicts.push({title:c.name+' · Foto della falesia',photos:[found.photo.src,c.photo.src],apply:()=>{found.photo=c.photo}})
  }
  if(!found.climbookId&&c.climbookId){found.climbookId=c.climbookId;found.climbookSlug=c.climbookSlug}
  for(const r of c.routes){
   const route=found.routes.find(x=>same(x,r,'sector'))
   if(!route){found.routes.push(r);continue}
   const title=c.name+' / '+r.name
   combine(route,r,'name sector grade notes instagram drawing',title)
   if(r.project)route.project=true
   route.climbookId??=r.climbookId
   const unmatched=[...route.climbs]
   const signature=a=>JSON.stringify([a.date,a.style||'Fallita',a.felt||'',a.notes||''])
   for(const a of r.climbs){
    const i=unmatched.findIndex(x=>a.id&&x.id?a.id===x.id:signature(x)===signature(a))
    if(i<0){route.climbs.push(a);continue}
    const [match]=unmatched.splice(i,1)
    if(signature(match)!==signature(a)){
     const describe=v=>[v.date,v.style||'Fallita',v.felt,v.notes].filter(Boolean).join(' · ')
     conflicts.push({title:title+' · Salita',local:describe(match),incoming:describe(a),apply:()=>Object.assign(match,a)})
    }
   }
  }
 }
 return {next,conflicts}
}
