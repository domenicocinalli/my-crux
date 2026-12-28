import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export function openMap(initial,choose){
 const panel=document.createElement('dialog')
 panel.className='mapPicker'
 panel.innerHTML=`<h2>Scegli il punto</h2>
 <p>Tocca la mappa per posizionare o spostare il segnaposto.</p>
 <div class="geoMap" aria-label="Mappa della falesia"></div>
 <p class="tileError" role="status"></p>
 <footer><button>Annulla</button><button class="primary" disabled>Usa questo punto</button></footer>`
 document.body.append(panel)
 panel.showModal()
 const [cancel,apply]=panel.querySelectorAll('footer button')
 const map=L.map(panel.querySelector('.geoMap'),{attributionControl:false}).setView(initial||[42.2,12.5],initial?16:5)
 L.control.attribution({prefix:false}).addTo(map)
 const error=panel.querySelector('.tileError')
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
 }).on('tileerror',()=>{error.textContent='Mappa incompleta. Verifica la connessione.'}).addTo(map)
 const pin=L.circleMarker([0,0],{radius:9,color:'#171c23',weight:3,fillColor:'#f2c527',fillOpacity:1,interactive:false})
 function select(point){
  pin.setLatLng(point.wrap()).addTo(map)
  apply.disabled=false
 }
 if(initial)select(L.latLng(initial))
 map.on('click',event=>select(event.latlng))
 cancel.onclick=()=>panel.close()
 apply.onclick=()=>{choose(pin.getLatLng());panel.close()}
 panel.onclose=()=>{map.remove();panel.remove()}
}
