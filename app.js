'use strict';
const CATS = { food:['🍽️','Їжа'], cafe:['☕','Кавʼярні'], sweets:['🍦','Солодке, випічка'], bar:['🍸','Бари'], club:['🪩','Клуби'], sight:['🏛️','Подивитися'],
  museum:['🖼️','Музеї'], nature:['🌲','Природа'], beach:['🏖️','Пляж, басейн'], fun:['🎡','Розваги'], shop:['🛍️','Магазини, ринки'],
  work:['📚','Бібліотеки, коворкінги'], hotel:['🛏️','Готелі'], other:['📍','Інше'] };
const STATUS = { '':'Без статусу', want:'Хочу піти', been:'Була', avoid:'Не йти' };
const CITY_UA = { Budapest:'Будапешт', Wien:'Відень Вена Vienna', Praha:'Прага Prague', 'Wrocław':'Вроцлав', 'Kraków':'Краків Krakow', Warszawa:'Варшава Warsaw',
  'Gdańsk':'Гданськ Ґданськ', 'Łódź':'Лодзь', Lublin:'Люблін', 'Genève':'Женева Geneva', Montreux:'Монтре', Milano:'Мілан Milan', Paris:'Париж',
  'München':'Мюнхен Munich', Bratislava:'Братислава', 'Reykjavík':'Рейкʼявік', Mykonos:'Міконос' };
const SEARCH_CAT = { sweets:'морозиво lody gelato', food:'ресторан їсти', cafe:'кафе кава кофе', bar:'коктейлі', nature:'гори озеро хайк' };
const KEY = 'my-places-v1';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'ʼ’]/g, '').replace(/ł/g, 'l');

// ?city=wroclaw opens a read-only page for one city, made for sending to friends.
const slug = s => norm(s).trim().replace(/\s+/g, '-');
const shared = new URLSearchParams(location.search).get('city');
let guest = false;
let base = [], city = '', editing = null;
let edits = JSON.parse(localStorage.getItem(KEY) || '{}');   // id -> changed fields, or {deleted:true}
const save = () => localStorage.setItem(KEY, JSON.stringify(edits));
const all = () => {
  const known = new Set(base.map(p => String(p.id)));
  return [...base.map(p => ({ ...p, ...edits[p.id] })), ...Object.entries(edits).filter(([id]) => !known.has(id)).map(([id, p]) => ({ id, ...p }))].filter(p => !p.deleted);
};

const map = L.map('map', { zoomControl: false }).setView([49, 14], 4);
L.control.zoom({ position: 'bottomright' }).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
const layer = L.layerGroup().addTo(map);
const bubbles = L.layerGroup();
const markers = new Map();
// Zoomed out: one numbered bubble per city. Zoomed in: the places themselves.
const swap = () => { const far = map.getZoom() < 10; (far ? layer : bubbles).remove(); (far ? bubbles : layer).addTo(map); };
map.on('zoomend', swap);

const gmaps = p => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([p.name, p.address, p.city].filter(Boolean).join(', '));
const body = p => `<h3>${CATS[p.category]?.[0] || '📍'} ${esc(p.name)}</h3>
  <p class="meta">${esc([p.city, p.address, p.status || !guest ? STATUS[p.status || ''] : ''].filter(Boolean).join(' · '))}</p>
  ${p.comment ? `<p>${esc(p.comment)}</p>` : ''}${p.info ? `<p class="info">${esc(p.info)}</p>` : ''}
  ${p.check && !guest ? `<p class="warn">Перевірити: ${esc(p.check)}</p>` : ''}
  ${p.lat == null ? '<p class="warn">Ще немає на карті</p>' : p.approx ? '<p class="warn">Мітка приблизна</p>' : ''}
  <div class="row"><a href="${esc(gmaps(p))}" target="_blank" rel="noopener">Google Maps</a>
  ${p.lat != null ? `<button data-act="show" data-id="${esc(p.id)}">На карті</button>` : ''}${guest ? '' : `<button data-act="edit" data-id="${esc(p.id)}">Змінити</button>`}</div>`;

function filtered() {
  const words = norm($('q').value).split(/\s+/).filter(Boolean);
  return all().filter(p => {
    const hay = norm([p.name, p.city, CITY_UA[p.city], p.country, p.comment, p.info, p.address, CATS[p.category]?.[1], SEARCH_CAT[p.category]].join(' '));
    return (!city || p.city === city) && (!$('cat').value || p.category === $('cat').value)
      && ($('status').value === 'all' || (p.status || '') === $('status').value) && words.every(w => hay.includes(w));
  });
}
function render(fit = true) {
  const items = filtered();
  layer.clearLayers(); bubbles.clearLayers(); markers.clear();
  const groups = {};
  for (const p of items) if (p.lat != null) {
    const icon = L.divIcon({ className: '', iconSize: [32, 32], iconAnchor: [16, 36], popupAnchor: [0, -34],
      html: `<div class="pin ${esc(p.status)} ${p.approx ? 'approx' : ''}"><span>${CATS[p.category]?.[0] || '📍'}</span></div>` });
    (groups[p.city] ??= []).push([p.lat, p.lon]);
    markers.set(String(p.id), L.marker([p.lat, p.lon], { icon, title: p.name }).bindPopup(`<div class="pop">${body(p)}</div>`, { maxWidth: 250, minWidth: 200 }).addTo(layer));
  }
  for (const [c, pts] of Object.entries(groups)) {
    const at = [0, 1].map(i => pts.reduce((a, x) => a + x[i], 0) / pts.length);
    L.marker(at, { title: `${c}: ${pts.length}`, icon: L.divIcon({ className: '', iconSize: [36, 36], html: `<div class="bubble">${pts.length}</div>` }) })
      .on('click', () => map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 15, animate: false })).addTo(bubbles);
  }
  const off = items.length - markers.size;
  $('count').textContent = `Місць: ${items.length}` + (off ? `, з них без мітки на карті: ${off}` : '');
  $('list').innerHTML = items.sort((a, b) => a.city.localeCompare(b.city, 'uk') || a.name.localeCompare(b.name, 'uk')).map(p => `<li class="card">${body(p)}</li>`).join('');
  if (fit && markers.size) map.fitBounds(L.latLngBounds([...markers.values()].map(m => m.getLatLng())), { padding: [40, 40], maxZoom: 15, animate: false });
  swap();
}
function chips() {
  const n = {}; for (const p of all()) n[p.city] = (n[p.city] || 0) + 1;
  if (city && !n[city]) city = '';
  $('cities').innerHTML = [['', 'Усі'], ...Object.keys(n).sort((a, b) => n[b] - n[a]).map(c => [c, `${c} ${n[c]}`])]
    .map(([v, t]) => `<button data-city="${esc(v)}" aria-pressed="${v === city}">${esc(t)}</button>`).join('');
  $('cityList').innerHTML = Object.keys(n).map(c => `<option value="${esc(c)}">`).join('');
  $('countryList').innerHTML = [...new Set(all().map(p => p.country))].map(c => `<option value="${esc(c)}">`).join('');
}
function startGuest() {
  const hit = shared && all().find(p => slug(p.city) === slug(shared)); if (!hit) return;
  guest = true; city = hit.city; document.body.classList.add('guest');
  document.title = `${city}: places to go`; $('guestTitle').textContent = document.title; $('q').placeholder = 'Пошук: кава, морозиво, бар…';
}
$('share').onclick = async () => {
  const url = new URL(location.pathname, location.origin); if (city) url.searchParams.set('city', slug(city));
  const title = city ? `${city}: places to go` : 'Places to go';
  try { if (navigator.share) await navigator.share({ title, url: url.href }); else { await navigator.clipboard.writeText(url.href); $('share').textContent = 'Скопійовано'; setTimeout(() => $('share').textContent = 'Поділитися', 1500); } }
  catch (e) { if (e.name !== 'AbortError') prompt('Посилання:', url.href); }
};
function showList(on) { document.body.classList.toggle('list', on); $('toggle').textContent = on ? 'Карта' : 'Список'; map.invalidateSize(); }

function openForm(p) {
  editing = p; const f = $('form'); f.reset();
  $('dlgTitle').textContent = p ? 'Змінити місце' : 'Нове місце';
  for (const k of ['name', 'city', 'country', 'category', 'status', 'comment']) f.elements[k].value = p?.[k] ?? (k === 'category' ? 'food' : k === 'status' ? 'want' : k === 'city' ? city : '');
  if (!p && city) f.elements.country.value = all().find(x => x.city === city)?.country || '';
  $('del').hidden = !p; $('dlg').showModal();
}
$('form').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements, id = editing ? editing.id : 'u' + Date.now(), ch = {};
  for (const k of ['name', 'city', 'country', 'category', 'status', 'comment']) ch[k] = f[k].value.trim();
  if (f.here.checked) { const c = map.getCenter(); Object.assign(ch, { lat: c.lat, lon: c.lng, approx: false, check: '' }); }
  edits[id] = { ...edits[id], ...ch }; save(); $('dlg').close(); chips(); render(false);
};
$('del').onclick = () => { if (confirm(`Видалити «${editing.name}»?`)) { if (String(editing.id).startsWith('u')) delete edits[editing.id]; else edits[editing.id] = { deleted: true }; save(); $('dlg').close(); chips(); render(false); } };
$('cancel').onclick = () => $('dlg').close();
$('add').onclick = () => openForm(null);
$('toggle').onclick = () => showList(!document.body.classList.contains('list'));
$('q').oninput = () => render(); $('cat').onchange = () => render(); $('status').onchange = () => render();
$('cities').onclick = e => { const b = e.target.closest('button'); if (b) { city = b.dataset.city; chips(); render(); } };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'edit') return openForm(all().find(p => String(p.id) === b.dataset.id));
  showList(false); const m = markers.get(b.dataset.id); if (m) { map.setView(m.getLatLng(), 16, { animate: false }); m.openPopup(); }
});
$('export').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: KEY, edits }, null, 1)], { type: 'application/json' }));
  a.download = 'my-places-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('import').onchange = async e => {
  try {
    const d = JSON.parse(await e.target.files[0].text()); if (d.app !== KEY || typeof d.edits !== 'object') throw 0;
    if (confirm('Замінити зміни на цьому пристрої даними з копії?')) { edits = d.edits; save(); chips(); render(); }
  } catch { alert('Це не схоже на копію з цієї аппки.'); }
  e.target.value = '';
};

const catOpts = Object.entries(CATS).map(([k, [i, t]]) => `<option value="${k}">${i} ${t}</option>`).join('');
const stOpts = Object.entries(STATUS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
$('cat').innerHTML = '<option value="">Усі типи</option>' + catOpts; $('status').innerHTML = '<option value="all">Усі статуси</option>' + stOpts;
$('form').elements.category.innerHTML = catOpts; $('form').elements.status.innerHTML = stOpts;
fetch('data/places.app.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => { base = d; startGuest(); chips(); render(); })
  .catch(() => { $('count').textContent = 'Не вдалося завантажити список. Онови сторінку.'; showList(true); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
