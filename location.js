export function coordinates(value){
 let raw=value.trim()
 try{raw=decodeURIComponent(raw)}catch{}
 const match=raw.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)||raw.match(/(?:^|[?&](?:q|query|destination)=|\/place\/)(-?\d+(?:\.\d+)?),[ +]*(-?\d+(?:\.\d+)?)(?=$|[&/])/)
 return match&&Math.abs(match[1])<=90&&Math.abs(match[2])<=180?[Number(match[1]),Number(match[2])]:null
}
import './location.css'

const format=({lat,lng})=>lat.toFixed(6)+', '+lng.toFixed(6)

export function locationControls(form){
 const input=form.elements.coords
 const controls=document.createElement('div')
 controls.className='locationControls'
 controls.innerHTML='<button type="button" id="pickMap">Scegli sulla mappa</button><button type="button" id="locate">Usa posizione attuale</button><p role="status"></p>'
 input.closest('label').after(controls)
 const [pick,gps]=controls.querySelectorAll('button')
 const status=controls.querySelector('p')
 input.oninput=()=>{status.textContent=''}
 gps.onclick=()=>{
  if(!navigator.geolocation){status.textContent='Posizione non disponibile. Usa la mappa o inserisci le coordinate.';return}
  const previous=input.value
  status.textContent='Ricerca della posizione…'
  gps.disabled=true
  navigator.geolocation.getCurrentPosition(({coords})=>{
   gps.disabled=false
   if(input.value!==previous||!controls.isConnected)return
   input.value=format({lat:coords.latitude,lng:coords.longitude})
   status.textContent='Posizione rilevata · Precisione circa '+Math.round(coords.accuracy)+' m. Puoi correggerla sulla mappa.'
  },err=>{
   gps.disabled=false
   status.textContent=(err.code===1?'Permesso di posizione negato.':'Posizione non disponibile.')+' Usa la mappa o inserisci le coordinate.'
  },{enableHighAccuracy:true,timeout:15000,maximumAge:0})
 }
 pick.onclick=async()=>{
  pick.disabled=true
  try{
   const {openMap}=await import('./map-picker.js')
   if(controls.isConnected&&form.closest('dialog').open)openMap(coordinates(input.value),value=>{
    input.value=format(value)
    status.textContent='Punto selezionato sulla mappa.'
   })
  }catch{status.textContent='Mappa non disponibile. Puoi inserire le coordinate manualmente.'}
  finally{pick.disabled=false}
 }
}
