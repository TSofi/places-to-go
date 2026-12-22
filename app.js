'use strict';
// key: [icon, label, extra search words in Ukrainian, Russian and English]
const CATS = {
  food:['🍽️','Їжа','ресторан ресторани ресторани їсти поїсти обід вечеря restaurant restaurants food eat lunch dinner'],
  cafe:['☕','Кавʼярні','кафе кава кофе кавярня кофейня сніданок coffee cafe cafes matcha breakfast brunch'],
  sweets:['🍦','Солодке, випічка','морозиво мороженое десерт десерти пекарня торт ice cream icecream gelato lody dessert desserts sweets bakery pastry cake'],
  bar:['🍸','Бари й клуби','бар коктейль коктейлі коктейли випити клуб танці вечірка bar bars cocktail cocktails drinks pub club clubs nightclub party dance'],
  sight:['🏛️','Подивитися','памятка памятки визначні достопримечательности краєвид вид замок церква sight sights sightseeing landmark view viewpoint castle church'],
  museum:['🖼️','Музеї','музей галерея мистецтво museum museums gallery art'],
  nature:['🌲','Природа','гори горы озеро ліс лес парк хайк похід nature mountain mountains lake forest park hike hikes hiking'],
  beach:['🏖️','Пляж, басейн','пляж море басейн бассейн beach sea pool swimming'],
  fun:['🎡','Розваги','розвага развлечения квест fun activity activities entertainment games'],
  shop:['🛍️','Магазини, ринки','магазин ринок рынок секонд одяг вінтаж shop shops shopping store market markets second hand vintage clothes'],
  work:['📚','Бібліотеки, коворкінги','бібліотека библиотека коворкінг навчання університет library libraries coworking study university'],
  hotel:['🛏️','Готелі','готель отель житло hotel hotels stay'],
  useful:['💡','Корисне','корисне полезное паркінг парковка парковка допомога useful parking help tips'],
};
const STATUS = { '':'Без статусу', soon:'Ще попереду', been:'Відвідала' };
const STATUS_EN = { '':'no status', soon:'want to go wishlist хочу піти', been:'visited been була' };
// country: [code on the map, English name, other words]
const COUNTRY = {
  'Австрія':['AT','Austria','Австрия'], 'Польща':['PL','Poland','Польша Polska'], 'Україна':['UA','Ukraine','Украина'], 'Швейцарія':['CH','Switzerland','Швейцария'],
  'Італія':['IT','Italy','Италия'], 'Чехія':['CZ','Czechia','Czech Republic Чехия'], 'Німеччина':['DE','Germany','Германия'], 'Словаччина':['SK','Slovakia','Словакия'],
  'Угорщина':['HU','Hungary','Венгрия'], 'Франція':['FR','France','Франция'], 'Болгарія':['BG','Bulgaria','Болгария'], 'Греція':['GR','Greece','Греция'], 'Ісландія':['IS','Iceland','Исландия'],
};
// city: [Ukrainian name, other spellings]
const CITY = {
  Wien:['Відень','Vienna Вена'], 'Wrocław':['Вроцлав','Wroclaw Breslau'], Warszawa:['Варшава','Warsaw'], 'Kraków':['Краків','Krakow Cracow Краков'], 'Gdańsk':['Гданськ','Gdansk Ґданськ Гданьск'],
  'Łódź':['Лодзь','Lodz'], Lublin:['Люблін','Люблин'], 'Szklarska Poręba':['Шклярська Поремба',''], 'Wałbrzych':['Валбжих','Walbrzych'], 'Łeba':['Леба','Leba'], 'Lądek-Zdrój':['Льондек-Здруй',''],
  Milicz:['Міліч',''], 'Stradomia Dolna':['Страдомія Дольна',''], 'Kudowa-Zdrój':['Кудова-Здруй',''], Budapest:['Будапешт',''], Praha:['Прага','Prague'], 'Adršpach':['Адршпах',''], Bratislava:['Братислава',''],
  'Genève':['Женева','Geneva'], Montreux:['Монтре',''], Milano:['Мілан','Milan Милан'], Tarvisio:['Тарвізіо',''], Paris:['Париж',''], 'München':['Мюнхен','Munich'], Wernigerode:['Верніґероде','Вернигероде'],
  Nienhagen:['Нінгаген',''], Spreewald:['Шпреевальд',''], 'Bad Schandau':['Бад-Шандау',''], 'Reykjavík':['Рейкʼявік','Рейкьявик'], Mykonos:['Міконос','Миконос'], 'Sunny Beach':['Сонячний Берег','Солнечный берег'],
  Ehrwald:['Ервальд',''], Reutte:['Ройтте',''], Biberwier:['Бібервір',''], 'Sankt Johann im Pongau':['Санкт-Йоганн-ім-Понгау',''], Admont:['Адмонт',''], 'Lunz am See':['Лунц-ам-Зе',''], Leobendorf:['Леобендорф',''],
  'Reichenau an der Rax':['Райхенау-ан-дер-Ракс',''], 'Київ':['','Kyiv Kiev Киев'], 'Одеса':['','Odesa Odessa Одесса'], 'Львів':['','Lviv Львов'], 'Кривий Ріг':['','Kryvyi Rih Кривой Рог'],
};
const KEY = 'my-places-v1';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'ʼ’]/g, '').replace(/ł/g, 'l');
const slug = s => norm(s).trim().replace(/\s+/g, '-');
const enSlug = c => slug(COUNTRY[c]?.[1] || c);
const cmp = (a, b) => a.localeCompare(b, 'uk');

let base = [], country = '', city = '', editing = null;
let lock = null;   // {country, city} on a page opened from a shared link; read-only
// Edits saved before the statuses and types were simplified still use the old names.
function upgrade(all) {
  for (const e of Object.values(all)) {
    if (e.status === 'avoid' && !/не сподоба/i.test(e.comment || '')) e.comment = [e.comment, 'не сподобалось'].filter(Boolean).join('; ');
    e.status &&= { want:'soon', no:'soon', avoid:'been' }[e.status] || e.status;
    e.category &&= { club:'bar', other:'useful' }[e.category] || e.category;
  }
  return all;
}
let edits = upgrade(JSON.parse(localStorage.getItem(KEY) || '{}'));   // id -> changed fields, or {deleted:true}
const save = () => localStorage.setItem(KEY, JSON.stringify(edits));
const all = () => {
  const known = new Set(base.map(p => String(p.id)));
  return [...base.map(p => ({ ...p, ...edits[p.id] })), ...Object.entries(edits).filter(([id]) => !known.has(id)).map(([id, p]) => ({ id, ...p }))].filter(p => !p.deleted);
};
const countBy = (items, k) => { const n = {}; for (const p of items) n[p[k]] = (n[p[k]] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1] || cmp(a[0], b[0])); };

const map = L.map('map', { zoomControl: false, zoomSnap: 0.25 }).setView([50, 14], 4);
L.control.zoom({ position: 'bottomright' }).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
const pins = L.layerGroup(), bubbles = L.layerGroup().addTo(map);
const markers = new Map();
let shown = [];
const still = matchMedia('(prefers-reduced-motion: reduce)');
function fitTo(pts, smooth) {
  if (!pts.length) return;
  const opts = { padding: [36, 36], maxZoom: 15 };
  if (smooth && !still.matches) map.flyToBounds(L.latLngBounds(pts), { ...opts, duration: 1 });
  else map.fitBounds(L.latLngBounds(pts), { ...opts, animate: false });
}
// Glide to a place and open its card on the map.
let target = null;
function show(id) {
  const m = markers.get(id); if (!m) return;
  target = id; map.closePopup(); showList(false);
  document.querySelectorAll('.card').forEach(c => c.classList.toggle('on', c.dataset.id === id));
  const at = m.getLatLng(), zoom = Math.max(map.getZoom(), 16), km = map.distance(map.getCenter(), at) / 1000;
  map.once('moveend', () => { if (target !== id) return; target = null; drawMap(); if (!map.hasLayer(m)) pins.addTo(map); m.openPopup(); });
  if (still.matches) map.setView(at, zoom, { animate: false });
  else map.flyTo(at, zoom, { duration: km < 5 ? 0.9 : km < 100 ? 1.4 : 2.2 });
}
map.on('dragstart', () => { target = null; });

// Far away: one bubble per country. Closer: one per city. Closest: the places themselves.
function drawMap() {
  const z = map.getZoom(), places = z >= 10 || !!city;
  if (places) { bubbles.remove(); pins.addTo(map); return; }
  pins.remove(); bubbles.addTo(map).clearLayers();
  const key = country || z >= 6 ? 'city' : 'country', groups = {};
  for (const p of shown) (groups[p[key]] ??= []).push(p);
  const dots = Object.entries(groups).map(([name, ps]) => ({ name, ps, at: map.latLngToLayerPoint([ps.reduce((a, p) => a + p.lat, 0) / ps.length, ps.reduce((a, p) => a + p.lon, 0) / ps.length]) }));
  const gap = key === 'country' ? 42 : 34;
  for (let step = 0; step < 60; step++) for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
    const a = dots[i].at, b = dots[j].at, dx = b.x - a.x || 0.1, dy = b.y - a.y || 0.1, d = Math.hypot(dx, dy);
    if (d < gap) { const k = (gap - d) / d / 2; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
  }
  for (const { name, ps, at } of dots) {
    const code = key === 'country' ? `<small>${esc(COUNTRY[name]?.[0] || name.slice(0, 2))}</small>` : '', size = key === 'country' ? 40 : 32;
    L.marker(map.layerPointToLatLng(at), { title: `${name}: ${ps.length}`, icon: L.divIcon({ className: '', iconSize: [size, size], html: `<div class="bubble ${key}">${code}${ps.length}</div>` }) })
      .on('click', () => pick(key === 'country' ? name : ps[0].country, key === 'city' ? name : '')).addTo(bubbles);
  }
}
map.on('zoomend', drawMap);

const gmaps = p => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([p.name, p.address, p.city].filter(Boolean).join(', '));
const body = (p, onMap) => `<h3>${CATS[p.category]?.[0] || '📍'} ${p.lat != null && !onMap ? `<button class="name" data-act="show" data-id="${esc(p.id)}">${esc(p.name)}</button>` : esc(p.name)}</h3>
  <p class="meta">${esc([p.city, p.address, p.status || !lock ? STATUS[p.status || ''] : ''].filter(Boolean).join(' · '))}</p>
  ${p.about ? `<p>${esc(p.about)}</p>` : ''}${p.comment ? `<p class="mine">${esc(p.comment)}</p>` : ''}${p.info ? `<p class="info">${esc(p.info)}</p>` : ''}
  ${p.check && !lock ? `<p class="warn">Перевірити: ${esc(p.check)}</p>` : ''}
  ${p.lat == null ? '<p class="warn">Точну адресу ще не знайдено</p>' : p.approx ? '<p class="warn">Мітка приблизна</p>' : ''}
  <div class="row"><a href="${esc(gmaps(p))}" target="_blank" rel="noopener">Google Maps</a>
  ${p.lat != null && !onMap ? `<button data-act="show" data-id="${esc(p.id)}">На карті</button>` : ''}${lock ? '' : `<button data-act="edit" data-id="${esc(p.id)}">Змінити</button>`}</div>`;

function matches() {   // search text and the two filters, without country and city
  const words = norm($('q').value).split(/\s+/).filter(Boolean);
  return all().filter(p => {
    const c = COUNTRY[p.country] || [], t = CITY[p.city] || [], k = CATS[p.category] || [];
    const hay = norm([p.name, p.city, ...t, p.country, c[1], c[2], p.about, p.comment, p.info, p.address, k[1], k[2], STATUS[p.status || ''], STATUS_EN[p.status || '']].join(' '));
    return (!lock || (p.country === lock.country && (!lock.city || p.city === lock.city)))
      && (!$('cat').value || p.category === $('cat').value) && ($('status').value === 'all' || (p.status || '') === $('status').value) && words.every(w => hay.includes(w));
  });
}
function pick(c, t) { country = c; city = t; target = null; render('smooth'); $('panel').scrollTop = 0; }
const item = (kind, name, n, sub) => `<li><button class="line" data-pick="${kind}" data-name="${esc(name)}"><span>${esc(name)}${sub ? ` <small>${esc(sub)}</small>` : ''}</span><b>${n}</b></button></li>`;

function render(fit = true) {
  const found = matches();
  const items = found.filter(p => (!country || p.country === country) && (!city || p.city === city));
  const inCountry = found.filter(p => p.country === country), countries = countBy(found, 'country'), cities = countBy(inCountry, 'city');
  // one row of chips on the phone: countries, then the cities of the chosen one
  $('chips').innerHTML = (country && (cities.length > 1 || city) ? cities.map(([c, n]) => `<button data-pick="city" data-name="${esc(c)}" aria-pressed="${c === city}">${esc(c)} ${n}</button>`)
    : countries.map(([c, n]) => `<button data-pick="country" data-name="${esc(c)}" aria-pressed="${c === country}">${esc(c)} ${n}</button>`)).join('');
  const crumbs = [];
  if (country && !lock) crumbs.push(['country', country]);
  if (city && !lock?.city) crumbs.push(['city', city]);
  $('crumbs').innerHTML = crumbs.map(([k, v]) => `<button data-clear="${k}" aria-label="Прибрати вибір: ${esc(v)}">${esc(v)} ✕</button>`).join('');

  const searching = $('q').value.trim() || $('cat').value || $('status').value !== 'all';
  const off = items.filter(p => p.lat == null).length;
  $('count').textContent = items.length ? `Місць: ${items.length}` + (off ? `, без точної адреси: ${off}` : '') : 'Нічого не знайдено';
  $('list').innerHTML = !searching && !country ? countries.map(([c, n]) => item('country', c, n)).join('')
    : !searching && !city && cities.length > 1 ? cities.map(([c, n]) => item('city', c, n, CITY[c]?.[0])).join('')
    : items.sort((a, b) => cmp(a.country, b.country) || cmp(a.city, b.city) || cmp(a.name, b.name)).map(p => `<li class="card${p.lat != null ? ' go' : ''}" data-id="${esc(p.id)}">${body(p)}</li>`).join('');

  shown = items.filter(p => p.lat != null);
  pins.clearLayers(); markers.clear();
  for (const p of shown) {
    const icon = L.divIcon({ className: '', iconSize: [32, 32], iconAnchor: [16, 36], popupAnchor: [0, -34],
      html: `<div class="pin ${esc(p.status)} ${p.approx ? 'approx' : ''}"><span>${CATS[p.category]?.[0] || '📍'}</span></div>` });
    markers.set(String(p.id), L.marker([p.lat, p.lon], { icon, title: p.name }).bindPopup(`<div class="pop">${body(p, true)}</div>`, { maxWidth: 250, minWidth: 200 }).addTo(pins));
  }
  if (fit) fitTo(shown.map(p => [p.lat, p.lon]), fit === 'smooth');
  drawMap();
}
function showList(on) { document.body.classList.toggle('list', on); $('toggle').textContent = on ? '🗺️ Карта' : '☰ Список'; map.invalidateSize(); }

// ?city=wroclaw or ?country=austria opens a read-only page made for sending to friends.
function openShared() {
  const q = new URLSearchParams(location.search), c = q.get('city'), k = q.get('country');
  const hit = all().find(p => c ? slug(p.city) === slug(c) : k && enSlug(p.country) === slug(k)); if (!hit) return;
  lock = { country: hit.country, city: c ? hit.city : '' }; ({ country, city } = lock);
  document.body.classList.add('guest'); if (c) document.body.classList.add('one-city');
  document.title = `${city || country}: places to go`; $('guestTitle').textContent = document.title;
}
$('share').onclick = async () => {
  const url = new URL(location.pathname, location.origin), what = city || country;
  if (city) url.searchParams.set('city', slug(city)); else if (country) url.searchParams.set('country', enSlug(country));
  const title = what ? `${what}: places to go` : 'Places to go';
  try { if (navigator.share) await navigator.share({ title, url: url.href }); else { await navigator.clipboard.writeText(url.href); $('share').textContent = 'Скопійовано'; setTimeout(() => $('share').textContent = 'Поділитися', 1500); } }
  catch (e) { if (e.name !== 'AbortError') prompt('Посилання:', url.href); }
};

function openForm(p) {
  editing = p; const f = $('form'); f.reset();
  const opts = k => countBy(all(), k).map(([c]) => `<option value="${esc(c)}">`).join('');
  $('cityList').innerHTML = opts('city'); $('countryList').innerHTML = opts('country');
  $('dlgTitle').textContent = p ? 'Змінити місце' : 'Нове місце';
  const start = p || { category: 'food', status: 'soon', city, country };
  for (const k of ['name', 'city', 'country', 'category', 'status', 'comment']) f.elements[k].value = start[k] ?? '';
  $('del').hidden = !p; $('dlg').showModal();
}
$('form').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements, id = editing ? editing.id : 'u' + Date.now(), ch = {};
  for (const k of ['name', 'city', 'country', 'category', 'status', 'comment']) ch[k] = f[k].value.trim();
  if (f.here.checked) { const c = map.getCenter(); Object.assign(ch, { lat: c.lat, lon: c.lng, approx: false, check: '' }); }
  edits[id] = { ...edits[id], ...ch }; save(); $('dlg').close(); render(false);
};
$('del').onclick = () => { if (confirm(`Видалити «${editing.name}»?`)) { if (String(editing.id).startsWith('u')) delete edits[editing.id]; else edits[editing.id] = { deleted: true }; save(); $('dlg').close(); render(false); } };
$('cancel').onclick = () => $('dlg').close();
$('add').onclick = () => openForm(null);
$('toggle').onclick = () => showList(!document.body.classList.contains('list'));
$('q').oninput = $('cat').onchange = $('status').onchange = () => render();
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-pick],[data-clear]');
  if (!b) { const card = e.target.closest('.card.go'); if (card && !e.target.closest('a') && !String(getSelection())) show(card.dataset.id); return; }
  const { act, pick: kind, clear, name, id } = b.dataset;
  if (clear) return clear === 'country' ? pick('', '') : pick(country, '');
  if (kind === 'country') return pick(name === country ? '' : name, '');      // a second click takes the choice back
  if (kind === 'city') return pick(country, name === city ? '' : name);
  if (act === 'edit') return openForm(all().find(p => String(p.id) === id));
  show(id);
});
$('export').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: KEY, edits }, null, 1)], { type: 'application/json' }));
  a.download = 'places-to-go-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('import').onchange = async e => {
  try {
    const d = JSON.parse(await e.target.files[0].text()); if (d.app !== KEY || typeof d.edits !== 'object') throw 0;
    if (confirm('Замінити зміни на цьому пристрої даними з копії?')) { edits = upgrade(d.edits); save(); render(); }
  } catch { alert('Це не схоже на копію з цієї аппки.'); }
  e.target.value = '';
};

const catOpts = Object.entries(CATS).map(([k, [i, t]]) => `<option value="${k}">${i} ${t}</option>`).join('');
const stOpts = Object.entries(STATUS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
$('cat').innerHTML = '<option value="">Усі типи</option>' + catOpts; $('status').innerHTML = '<option value="all">Усі статуси</option>' + stOpts;
$('form').elements.category.innerHTML = catOpts; $('form').elements.status.innerHTML = stOpts;
fetch('data/places.app.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => { base = d; openShared(); map.invalidateSize(); render(); })
  .catch(() => { $('count').textContent = 'Не вдалося завантажити список. Онови сторінку.'; showList(true); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
