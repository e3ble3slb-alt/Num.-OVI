const STORAGE_KEY = "mis-puntos-gps-v1";
const map = L.map("map", { zoomControl: false }).setView([19.4326, -99.1332], 5);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);
L.control.zoom({position:"bottomleft"}).addTo(map);

let currentPosition = null;
let pendingPosition = null;
let selectedPointId = null;
let userMarker = null;
let markers = [];
let points = loadPoints();

const $ = id => document.getElementById(id);
const pointDialog = $("pointDialog");
const detailDialog = $("detailDialog");

function loadPoints(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
function persist(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(points));
}
function toast(message){
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),2600);
}
function formatCoord(n){ return Number(n).toFixed(5); }
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
  markers.forEach(m=>map.removeLayer(m)); markers=[];
  points.forEach(p=>{
    const marker=L.marker([p.lat,p.lng]).addTo(map);
    marker.bindTooltip(escapeHtml(p.code),{permanent:true,direction:"top",className:"point-label"});
    marker.bindPopup(`<strong>${escapeHtml(p.code)} · ${escapeHtml(p.name)}</strong>`);
    marker.on("click",()=>showPoint(p.id));
    markers.push(marker);
  });
  $("countLabel").textContent = points.length ? `${points.length} ${points.length===1?"lugar guardado":"lugares guardados"}` : "Todavía no has guardado puntos";
  const list=$("placesList");
  if(!points.length){
    list.innerHTML=`<div class="empty-state"><span class="empty-pin">⌖</span><strong>Tu mapa comienza aquí</strong><span>Guarda tu casa, escuela o cualquier lugar importante.</span></div>`;
    return;
  }
  list.innerHTML=points.map(p=>`<div class="place-row"><div class="pin-badge">${escapeHtml(p.code)}</div><div class="place-info"><strong>${escapeHtml(p.name)}</strong><span>${formatCoord(p.lat)}, ${formatCoord(p.lng)}</span></div><button class="place-open" data-id="${p.id}">Ver</button></div>`).join("");
  list.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>showPoint(b.dataset.id)));
}

function locate(){
  if(!navigator.geolocation){
    toast("Este navegador no permite obtener GPS.");
    return;
  }

  $("mapHint").textContent="Siguiendo tu ubicación...";

  if(window.gpsWatchId!==undefined) return;

  window.gpsWatchId=navigator.geolocation.watchPosition(pos=>{
    currentPosition={
      lat:pos.coords.latitude,
      lng:pos.coords.longitude
    };

    map.setView([currentPosition.lat,currentPosition.lng],16);

    if(userMarker) map.removeLayer(userMarker);

    userMarker=L.circleMarker(
      [currentPosition.lat,currentPosition.lng],
      {
        radius:9,
        color:"#fff",
        weight:4,
        fillColor:"#1769e0",
        fillOpacity:1
      }
    ).addTo(map).bindTooltip("Estás aquí");

    $("mapHint").textContent="GPS activo: ubicación actualizada";

  },err=>{
    $("mapHint").textContent="No se pudo obtener tu ubicación.";

    toast(err.code===1
      ?"Permite el acceso a la ubicación en Safari."
      :"No se pudo detectar el GPS. Inténtalo otra vez."
    );
  },{
    enableHighAccuracy:true,
    timeout:15000,
    maximumAge:3000
  });
}

function openAdd(){
  if(!currentPosition){toast("Primero necesitamos detectar tu ubicación.");locate();return;}
  pendingPosition={...currentPosition};
  $("coordsText").textContent=`Coordenadas: ${formatCoord(pendingPosition.lat)}, ${formatCoord(pendingPosition.lng)}`;
  $("pointName").value="";
  $("pointCode").value=nextCode();
  pointDialog.showModal();
}
function nextCode(){
  const used=new Set(points.map(p=>String(p.code).toUpperCase()));
  for(let i=0;i<26;i++){const c=String.fromCharCode(65+i);if(!used.has(c))return c;}
  return `P${points.length+1}`;
}
$("pointForm").addEventListener("submit",e=>{
  if(e.submitter && e.submitter.value==="cancel") return;
  e.preventDefault();
  const name=$("pointName").value.trim(),code=$("pointCode").value.trim();
  if(!name||!code||!pendingPosition){toast("Completa el nombre y la etiqueta.");return;}
  points.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,code,lat:pendingPosition.lat,lng:pendingPosition.lng});
  persist();render();pointDialog.close();map.setView([pendingPosition.lat,pendingPosition.lng],16);toast("Punto guardado en este dispositivo.");
});
function distanceKm(a,b){
  const R=6371,rad=x=>x*Math.PI/180;
  const dLat=rad(b.lat-a.lat),dLng=rad(b.lng-a.lng);
  const x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.sqrt(x));
}
function showPoint(id){
  const p=points.find(x=>x.id===id);if(!p)return;
  selectedPointId=id;
  $("detailTitle").textContent=`${p.code} · ${p.name}`;
  $("detailCoords").textContent=`${formatCoord(p.lat)}, ${formatCoord(p.lng)}`;
  $("detailDistance").textContent=currentPosition?`A ${distanceKm(currentPosition,p).toFixed(2)} km en línea recta de tu ubicación actual.`:"Activa tu ubicación para calcular la distancia.";
  map.setView([p.lat,p.lng],16);
  detailDialog.showModal();
}
$("deleteBtn").addEventListener("click",()=>{
  if(!selectedPointId)return;
  points=points.filter(p=>p.id!==selectedPointId);persist();render();detailDialog.close();toast("Punto eliminado.");
});
$("routeBtn").addEventListener("click",()=>{
  const p=points.find(x=>x.id===selectedPointId);if(!p)return;
  if(!currentPosition){toast("Primero activa tu ubicación.");detailDialog.close();locate();return;}
const url = `https://www.google.com/maps/dir/?api=1&origin=${currentPosition.lat},${currentPosition.lng}&destination=${p.lat},${p.lng}&travelmode=walking`;
window.open(url,"_blank","noopener");
  window.open(url,"_blank","noopener");
});
$("shareBtn").addEventListener("click",async()=>{
  const payload=JSON.stringify({app:"Mis Puntos GPS",version:1,points});
  try{
    if(navigator.share){
      await navigator.share({title:"Mis Puntos GPS",text:"Copia estos datos para importar mis ubicaciones:",url:"data:application/json;charset=utf-8,"+encodeURIComponent(payload)});
    }else{
      await navigator.clipboard.writeText(payload);toast("Datos copiados. Puedes enviarlos a alguien de confianza.");
    }
  }catch(e){if(e.name!=="AbortError")toast("No se pudo compartir desde este navegador.");}
});
$("locateBtn").addEventListener("click",locate);
$("addBtn").addEventListener("click",openAdd);
render();
setTimeout(()=>map.invalidateSize(),300);
locate();
