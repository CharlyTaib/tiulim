const R = window.R;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(((?:https:\/\/|\.\.\/|#)[^)\s]+)\)/g, '<a class="dl" href="$2" target="_blank" rel="noopener">$1</a>');

// ---- intro ----
$('t').textContent = R.title; $('st').textContent = R.subtitle;
$('facts').innerHTML = R.facts.map(f => `<div><b>${esc(f[0])}</b><span>${esc(f[1])}</span></div>`).join('');
$('startBtn').textContent = '📍 נקודת ההתחלה: ' + R.start.name;
$('hint').textContent = R.start.hint || '';
$('howto').innerHTML = R.howto.map(s => `<li>${md(s)}</li>`).join('');
if (R.howtoTitle) document.querySelector('.howto h4').textContent = R.howtoTitle;
if (R.mapBtnText) $('mapBtn').textContent = R.mapBtnText;
$('warn').textContent = R.warn || ''; if (!R.warn) $('warn').remove();
if (R.docs && R.docs.length) $('docs').innerHTML = '<h4>📎 מסמכים</h4>' + R.docs.map(d => `<a class="doc${d.private ? ' priv' : ''}" href="${esc(d.url)}"${/^https?:/.test(d.url) ? ' target="_blank" rel="noopener"' : ''}>${esc(d.label)}</a>`).join('') + (R.docs.some(d => d.private) ? '<p class="docnote">🔒 נפתח רק כשמחוברים לחשבון ה-Google של המחברת</p>' : '');
else $('docs').remove();
if (R.prep && R.prep.length) $('prep').innerHTML = '<h4>' + esc(R.prepTitle || '📋 להזמין ולסדר מראש') + '</h4><ul>' + R.prep.map(x => `<li>${md(x)}</li>`).join('') + '</ul>';
else $('prep').remove();
if (R.stays && R.stays.length) {
  const st = x => !x.booked ? 'todo' : /^\s*⏳/.test(x.booked) ? 'pend' : 'ok';
  const lab = {ok: '✓ הוזמן', pend: '⏳ ממתין לאישור', todo: '○ להזמין'};
  const n = {ok: 0, pend: 0, todo: 0}; R.stays.forEach(x => n[st(x)]++);
  const sum = n.ok === R.stays.length ? `<div class="ssum"><div class="stxt">✓ כל ${R.stays.length} מקומות הלינה הוזמנו</div></div>` : `<div class="ssum"><div class="sbar"><i style="width:${Math.round(n.ok / R.stays.length * 100)}%"></i></div><div class="stxt"><b>${n.ok}</b> מתוך ${R.stays.length} מקומות לינה הוזמנו${n.pend ? ` · ${n.pend} ממתין` : ''} · <b>${n.todo}</b> עוד להזמין</div><div class="schips">${R.stays.map((x, i) => `<a class="sc ${st(x)}" href="#stay-${i + 1}">${esc(x.when)}</a>`).join('')}</div></div>`;
  $('stays').innerHTML = '<h4>' + esc(R.staysTitle || '🛏 לינה') + '</h4>' + sum + R.stays.map((x, i) => { const s = st(x); const search = `<div class="sr">${md(x.rec)}</div><div class="sl">${(x.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}</div>`;
    return `<div class="stay ${s}" id="stay-${i + 1}"><div class="sh"><span class="pill">${lab[s]}</span><b>${esc(x.when)}</b> · ${esc(x.nights)} · <b>${esc(x.place)}</b></div>${s === 'ok' ? `<div class="okt">${md(x.booked.replace(/^\s*✅\s*/, '').replace(/^\*\*הוזמן:\s*/, '**').replace(/^\*\*הוזמן – /, '**'))}</div><details class="more"><summary>המלצה וקישורי חיפוש</summary>${search}</details>` : search + (s === 'pend' ? `<div class="pdt">${md(x.booked)}</div>` : '')}</div>`; }).join('');
}
else $('stays').remove();
$('tips').innerHTML = (R.tips || []).map(s => `<li>${md(s)}</li>`).join('');
if (R.source) $('src').innerHTML = 'מקור: ' + esc(R.source.name) + (R.source.url ? ` · <a href="${esc(R.source.url)}" target="_blank" rel="noopener">לפוסט המקורי</a>` : '');

const S = R.start, ll = S.lat + ',' + S.lng;
$('wazeLink').href = `https://waze.com/ul?ll=${ll}&navigate=yes`;
$('gmapsLink').href = `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=driving`;
$('appleLink').href = `https://maps.apple.com/?daddr=${ll}&dirflg=d`;
$('gwalk').href = `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=walking`;
if (R.israel !== false) $('ihmLink').href = `https://israelhiking.osm.org.il/map/15/${S.lat}/${S.lng}`;
else { $('ihmLink').href = `https://www.openstreetmap.org/#map=15/${S.lat}/${S.lng}`; $('ihmLink').textContent = 'מפת שבילים (OSM)'; }

$('startBtn').onclick = () => $('sheet').classList.remove('hidden');
$('closeSheet').onclick = () => $('sheet').classList.add('hidden');
$('sheet').onclick = e => { if (e.target.id === 'sheet') $('sheet').classList.add('hidden'); };

// ---- map ----
let map, me, acc, follow = true, line = [], cum = [0], total = 0;
function dist(a, b) { const k = Math.PI / 180, x = (b[1] - a[1]) * k * Math.cos((a[0] + b[0]) / 2 * k), y = (b[0] - a[0]) * k; return Math.hypot(x, y) * 6371000; }
function fmt(m) { return m >= 100000 ? Math.round(m / 1000).toLocaleString('he-IL') + ' ק"מ' : m >= 1000 ? (m / 1000).toFixed(1) + ' ק"מ' : Math.round(m / 10) * 10 + ' מ\''; }

function initMap() {
  map = L.map('map', { zoomControl: false });
  const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Esri' });
  const layers = { 'מפה רגילה': osm, 'לוויין': sat };
  if (R.israel !== false) {
    const ihm = L.tileLayer('https://israelhiking.osm.org.il/Hebrew/Tiles/{z}/{x}/{y}.png', { maxZoom: 16, maxNativeZoom: 16, attribution: 'Israel Hiking Map' });
    layers['מפת סימון שבילים'] = ihm;
  }
  osm.addTo(map);
  L.control.layers(layers, null, { position: 'topright' }).addTo(map);

  line = R.track && R.track.length > 1 ? R.track : [[S.lat, S.lng], ...(R.waypoints || []).map(w => [w.lat, w.lng])];
  for (let i = 1; i < line.length; i++) { total += dist(line[i - 1], line[i]); cum.push(total); }
  const exact = !!(R.track && R.track.length > 1);
  L.polyline(line, { color: '#fff', weight: 9, opacity: .8 }).addTo(map);
  L.polyline(line, exact ? { color: '#e8590c', weight: 5 } : { color: '#e8590c', weight: 5, dashArray: '10 8' }).addTo(map);

  const navLinks = (lat, lng) => `<div class="popnav"><a href="https://waze.com/ul?ll=${lat},${lng}&navigate=yes" target="_blank" rel="noopener">Waze</a><a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" rel="noopener">Google Maps</a></div>`;
  const pin = (lat, lng, txt, bg, title, note) => L.marker([lat, lng], { icon: L.divIcon({ className: '', html: `<div class="pin" style="background:${bg}">${txt}</div>`, iconSize: [34, 34], iconAnchor: [17, 17] }) })
    .bindPopup(`<b>${esc(title)}</b>${note ? `<div class="popnote">${esc(note)}</div>` : ''}${navLinks(lat, lng)}`).addTo(map);
  pin(S.lat, S.lng, 'P', '#2b8a3e', 'התחלה: ' + S.name);
  (R.waypoints || []).forEach(w => pin(w.lat, w.lng, w.emoji || '•', w.color || '#7048e8', w.name, w.note));
  fit();

  map.on('dragstart', () => { follow = false; $('meBtn').classList.remove('on'); });
  if (!navigator.geolocation) { $('status').textContent = 'אין GPS בדפדפן הזה'; return; }
  navigator.geolocation.watchPosition(onPos, err => { $('status').textContent = err.code === 1 ? 'אין הרשאת מיקום – אפשר בהגדרות הדפדפן' : 'מחפש מיקום GPS…'; }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  $('meBtn').classList.add('on');
}
function fit() { map.fitBounds(L.latLngBounds(line).pad(.15)); }

function onPos(p) {
  const here = [p.coords.latitude, p.coords.longitude];
  if (!me) {
    acc = L.circle(here, { radius: p.coords.accuracy, color: '#1a73e8', weight: 1, fillOpacity: .12 }).addTo(map);
    me = L.marker(here, { icon: L.divIcon({ className: '', html: '<div class="me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000 }).addTo(map);
  } else { me.setLatLng(here); acc.setLatLng(here).setRadius(p.coords.accuracy); }
  // nearest point on the route
  // distance to each segment (not just to vertices), so sparse road-trip lines work too
  let best = 1e12, along = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], k = Math.cos(a[0] * Math.PI / 180);
    const bx = (b[1] - a[1]) * k, by = b[0] - a[0], px = (here[1] - a[1]) * k, py = here[0] - a[0];
    const t = Math.max(0, Math.min(1, (px * bx + py * by) / ((bx * bx + by * by) || 1)));
    const q = [a[0] + by * t, a[1] + (b[1] - a[1]) * t], d = dist(here, q);
    if (d < best) { best = d; along = cum[i - 1] + dist(a, q); }
  }
  const dStart = dist(here, [S.lat, S.lng]), near = R.onRouteMeters || 150;
  let msg;
  if (best > near) msg = dStart < 20000 ? `📍 ${fmt(dStart)} מנקודת ההתחלה` : (R.roadTrip ? `📍 ${fmt(best)} מהמסלול` : 'את/ה רחוק/ה מהמסלול – נווט/י קודם לנקודת ההתחלה');
  else msg = `✅ על המסלול · עברת ~${fmt(along)} מתוך ${fmt(total)}`;
  // far away (e.g. planning from home): keep the route in view instead of jumping to the user
  if (follow && best < 20000) map.setView(here, Math.max(map.getZoom(), 16));
  $('status').textContent = msg;
}

let wake;
async function keepAwake() { try { wake = await navigator.wakeLock.request('screen'); } catch (e) { } }
$('mapBtn').onclick = () => { $('intro').classList.add('hidden'); $('mapScreen').classList.remove('hidden'); if (!map) initMap(); else map.invalidateSize(); keepAwake(); };
$('backBtn').onclick = () => { $('mapScreen').classList.add('hidden'); $('intro').classList.remove('hidden'); };
$('meBtn').onclick = () => { follow = true; $('meBtn').classList.add('on'); if (me) map.setView(me.getLatLng(), Math.max(map.getZoom(), 16)); };
$('fitBtn').onclick = () => { follow = false; $('meBtn').classList.remove('on'); fit(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && map) keepAwake(); });
