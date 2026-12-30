/* Day mode: one page per trip, a screen per day. Data: window.TRIP = {title, back, tracks:{key:[[lat,lng],..]}, days:[...]} */
(function(){
const P=window.TRIP, DAYS=P.days, T=P.tracks||{};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\(((?:https:\/\/|\.\.\/|#)[^)\s]+)\)/g,'<a class="dl" href="$2" target="_blank" rel="noopener">$1</a>');
const KEY='days-done:'+P.slug;let done={};try{done=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(done))}catch(e){}};
const pad=n=>String(n).padStart(2,'0');const now=new Date();
const today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
let cur=0;const ti=DAYS.findIndex(d=>d.date===today);if(ti>=0)cur=ti;else if(today>DAYS[DAYS.length-1].date)cur=DAYS.length-1;
const hm=location.hash.match(/^#d=(\d{1,2})\.(\d{1,2})$/);
if(hm){const i=DAYS.findIndex(d=>{const[,m,dd]=d.date.split('-');return +dd===+hm[1]&&+m===+hm[2]});if(i>=0)cur=i}
const short=d=>{const[,m,dd]=d.date.split('-');return (+dd)+'.'+(+m)};
function nav(lat,lng,q){const w=q?`q=${encodeURIComponent(q)}`:`ll=${lat},${lng}`,g=q?encodeURIComponent(q):`${lat},${lng}`;return `<a class="waze" target="_blank" rel="noopener" href="https://waze.com/ul?${w}&navigate=yes">🚗 Waze</a><a class="gm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${g}&travelmode=driving">Google Maps</a>`}
function render(){
 const D=DAYS[cur];$('dd').textContent=D.dd;$('dt').textContent=D.title;
 $('chips').innerHTML=DAYS.map((d,i)=>`<button class="${i===cur?'on':''} ${d.date===today?'today':''}" data-i="${i}">${short(d)}</button>`).join('');
 const on=$('chips').querySelector('.on');if(on)on.scrollIntoView({inline:'center',block:'nearest'});
 history.replaceState(null,'','#d='+short(D));
 const st=D.steps||[];const firstOpen=st.findIndex((s,i)=>!done[D.date+':'+i]);
 let h=`<div class="sum"><h3>מה מחכה לנו</h3><p>${md(D.intro)}</p>${D.meta?`<div class="meta">${md(D.meta)}</div>`:''}${D.warn?`<div class="warn">⚠️ ${md(D.warn)}</div>`:''}`;
 if(D.plan&&D.plan.length)h+=`<h3>איך היום בנוי</h3><ul>${D.plan.map(x=>`<li>${md(x)}</li>`).join('')}</ul>`;
 if(D.tips&&D.tips.length)h+=`<details><summary>💡 טיפים ליום הזה</summary><ul>${D.tips.map(x=>`<li>${md(x)}</li>`).join('')}</ul></details>`;
 if(D.pack)h+=`<details><summary>🎒 מה לקחת</summary><p>${md(D.pack)}</p></details>`;
 h+='</div>';
 h+=st.map((s,i)=>{const k=D.date+':'+i,isd=!!done[k],nx=i===firstOpen;
  const ll=s.lat!=null;const tr=s.track&&T[s.track];
  return (s.leg?`<div class="leg">↓ ${esc(s.leg)}</div>`:'')+`<div class="step ${isd?'done':''} ${nx?'next':''}">${nx?'<span class="badge">הבא</span>':''}<div class="top"><div class="ic">${s.ic||'📍'}</div><div><div class="tm">${esc(s.t||'')}</div><div class="nm">${esc(s.nm)}</div></div></div>${s.nt?`<div class="nt">${md(s.nt)}</div>`:''}<div class="btns">${ll?nav(s.lat,s.lng,s.q):''}${ll?`<button class="map" data-m="${i}">🗺 ${tr?'מפת השביל':'מפה'} + אני</button>`:''}${(s.links||[]).map(l=>`<a class="lk" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}<button class="chk" data-c="${i}">${isd?'↺ בטל':'✓ סיימתי'}</button></div></div>`}).join('');
 $('main').innerHTML=h;
}
const go=i=>{if(i>=0&&i<DAYS.length){cur=i;render();scrollTo(0,0)}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.i!==undefined)go(+b.dataset.i);
 if(b.dataset.c!==undefined){const k=DAYS[cur].date+':'+b.dataset.c;done[k]=!done[k];save();render()}
 if(b.dataset.m!==undefined)openMap(DAYS[cur].steps[+b.dataset.m])});
$('prev').onclick=()=>go(cur-1);$('next').onclick=()=>go(cur+1);
let map,base,sat,layers=[],meM,watchId,isSat=false;
function dist(a,b){const R=6371000,r=Math.PI/180,dl=(b[0]-a[0])*r,dg=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dg/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const fmt=m=>m<1000?Math.round(m)+' מ\'':(m/1000).toFixed(m<10000?1:0)+' ק"מ';
function orient(pts,p){if(!pts)return null;pts=pts.slice();
 if(dist(pts[0],pts[pts.length-1])<80){let bi=0,bd=1e12;pts.forEach((q,i)=>{const d=dist(p,q);if(d<bd){bd=d;bi=i}});if(bi)pts=pts.slice(bi).concat(pts.slice(1,bi+1))}
 else if(dist(p,pts[pts.length-1])<dist(p,pts[0]))pts.reverse();return pts}
function openMap(s){$('mapv').style.display='flex';$('mt').textContent=s.nm;
 if(!map){map=L.map('m',{zoomControl:true});
  base=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
  sat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Esri'});}
 layers.forEach(l=>map.removeLayer(l));layers=[];
 const p=[s.lat,s.lng];const pts=orient(T[s.track],p);let tot=0;
 if(pts){for(let i=1;i<pts.length;i++)tot+=dist(pts[i-1],pts[i]);layers.push(L.polyline(pts,{color:'#e8590c',weight:6,opacity:.9}).addTo(map));
  layers.push(L.circleMarker(pts[pts.length-1],{radius:7,color:'#fff',weight:2,fillColor:'#e8590c',fillOpacity:1}).addTo(map));}
 layers.push(L.marker(p).addTo(map).bindPopup(esc(s.nm)));
 setTimeout(()=>{map.invalidateSize();pts?map.fitBounds(L.latLngBounds(pts.concat([p])).pad(.25)):map.setView(p,15)},60);
 $('st').innerHTML=`<span id="stt">📍 מחפש את המיקום שלך…</span>${pts?` · שביל ${fmt(tot)} (${fmt(tot*2)} הלוך-חזור אם אינו מעגלי)`:''}<div class="row btns">${nav(s.lat,s.lng,s.q)}<a class="gm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${(pts?pts[pts.length-1]:p).join(',')}&travelmode=walking">🚶 הליכה</a></div>`;
 if(navigator.geolocation){if(watchId)navigator.geolocation.clearWatch(watchId);watchId=navigator.geolocation.watchPosition(pos=>{
  const me=[pos.coords.latitude,pos.coords.longitude];
  if(!meM)meM=L.marker(me,{icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[22,22]})}).addTo(map);else meM.setLatLng(me);
  let msg;const start=pts?pts[0]:p;
  if(pts){let best=1e12,bi=0;pts.forEach((q,i)=>{const d=dist(me,q);if(d<best){best=d;bi=i}});
   if(best<60){let w=0;for(let i=1;i<=bi;i++)w+=dist(pts[i-1],pts[i]);msg=`✅ על השביל · עברת ${fmt(w)} מתוך ${fmt(tot)}`}
   else msg=`📍 ${fmt(dist(me,start))} מתחילת השביל`}else msg=`📍 ${fmt(dist(me,p))} מהנקודה`;
  const el=$('stt');if(el)el.textContent=msg},()=>{const el=$('stt');if(el)el.textContent='⚠️ אין הרשאת מיקום – אפשר להפעיל בהגדרות הדפדפן'},{enableHighAccuracy:true,maximumAge:5000})}
 try{if('wakeLock' in navigator)navigator.wakeLock.request('screen').catch(()=>{})}catch(e){}}
$('lyr').onclick=()=>{if(!map)return;isSat=!isSat;if(isSat){map.removeLayer(base);sat.addTo(map);$('lyr').textContent='🗺 מפה'}else{map.removeLayer(sat);base.addTo(map);$('lyr').textContent='🛰 לוויין'}};
$('back').onclick=()=>{$('mapv').style.display='none';if(watchId){navigator.geolocation.clearWatch(watchId);watchId=null}};
window.addEventListener('hashchange',()=>{});
render();
})();
