/* ================= Helfer ================= */
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const nf0 = new Intl.NumberFormat('de-DE');
const nf1 = new Intl.NumberFormat('de-DE', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const fmtKg = v => nf1.format(v);
const fmtG = v => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : fmtKg(v));
const fmtW = v => (Math.round(v * 2) / 2).toLocaleString('de-DE');
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
const keyOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const dateOf = k => { const a = k.split('-').map(Number); return new Date(a[0], a[1] - 1, a[2], 12); };
const addDays = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
const diffDays = (a, b) => Math.round((dateOf(a) - dateOf(b)) / 864e5);
const todayKey = () => keyOf(new Date());
const dow = k => (dateOf(k).getDay() + 6) % 7;
const shortDate = k => { const d = dateOf(k); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const dayMonth = k => { const d = dateOf(k); return d.getDate() + '. ' + MONTHS[d.getMonth()]; };
const longDate = k => DAYS[dow(k)] + ', ' + dayMonth(k);
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const isKey = k => /^\d{4}-\d\d-\d\d$/.test(k);
const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 5"/></svg>';
const CROSS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
const CHEV_L = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>';
const CHEV_R = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>';
const X_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* ================= Zustand und Speicher ================= */
let S = {v: 1, set: !!(CFG.start && CFG.startKg), start: CFG.start || '', startKg: CFG.startKg || 0, goal1: CFG.goal1 || null, goal2: CFG.goal2 || 0, test: !!CFG.test, sound: true, days: {}, tests: [], shop: [], first: [], mts: 0, dirty: [], live: null};
const UI = {tab: 'heute', week: null, unit: null, stale: false, coach: null, onbTest: false, fresh: false};
const CAN = {sample: false};
const LS = 'plus6.v1';

const weekNo = k => Math.floor(diffDays(k, S.start) / 7) + 1;
const weekStartKey = w => addDays(S.start, 7 * (w - 1));
const weekKeys = w => Array.from({length: 7}, (_, i) => addDays(weekStartKey(w), i));
/* Testwoche (S.test): die Woche vor Woche 1, mit der Nummer 0. Beim Training zählt sie mit: tw ist die Trainingswoche,
   nach der sich Sätze, Intervalle und der Wechsel A/B richten. Zu den zwölf Wochen und zum Essensplan gehört sie nicht. */
const firstWeek = () => (S.test ? 0 : 1);
const tw = w => w + (S.test ? 1 : 0);
const curWeek = () => Math.max(firstWeek(), weekNo(todayKey()));
const wkName = w => (w === 0 ? 'Testwoche' : 'Woche ' + w);
/* Abschnitte der zwölf Wochen: Einstieg bis e1, Prüfungen bis e2, dann Aufbau. Mit Testwoche ist der Einstieg eine Woche kürzer. */
const phases = () => { const e1 = S.test ? 3 : 4; return {e1, e2: e1 + 3, need: S.test ? 7 : 10}; };
const unitSeq = w => (tw(w) % 2 ? ['A', 'B', 'A'] : ['B', 'A', 'B']);
const stage = w => Math.max(0, Math.min(3, w));
const setsFor = (w, idx) => (tw(w) <= 2 ? 2 : (tw(w) <= 7 ? 3 : (idx < 2 ? 4 : 3)));
const setsText = w => (tw(w) <= 2 ? '2 Sätze pro Übung' : (tw(w) <= 7 ? '3 Sätze pro Übung' : '4 Sätze bei den ersten beiden Übungen, sonst 3'));
const rirFor = w => (tw(w) <= 2 ? '3 bis 4 Wiederholungen Luft' : '1 bis 3 Wiederholungen Luft');
const intervalsFor = w => (tw(w) <= 2 ? {n: 6, fast: 60, slow: 120} : (tw(w) <= 7 ? {n: 4, fast: 180, slow: 180} : {n: 4, fast: 240, slow: 180}));
const phaseOf = w => (w === 0 ? 'Testwoche' : (w <= phases().e1 ? 'Einstieg' : (w <= phases().e2 ? 'Prüfungen' : (w <= 12 ? 'Aufbau' : 'Weiter'))));
const rec = k => S.days[k] || {};
const round1 = v => Math.round(v * 10) / 10;
const okKg = v => typeof v === 'number' && v > 20 && v < 300;
/* Ziel und Zwischenziel müssen über dem Start liegen. Ohne Angabe gilt: Ziel plus 6 kg, Zwischenziel 2 kg davor. */
function fixGoals() {
  if (!okKg(S.goal2) || S.goal2 <= S.startKg) { S.goal2 = round1(S.startKg + 6); S.goal1 = undefined; }
  if (S.goal1 === undefined) S.goal1 = round1(S.goal2 - 2);
  if (S.goal1 !== null && (!okKg(S.goal1) || S.goal1 >= S.goal2 || S.goal1 <= S.startKg + 0.4)) S.goal1 = null;
}
const kindOf = kind => (kind === 'kraft' ? 'k-kraft' : (kind === 'ruhe' ? 'k-dehnen' : 'k-lauf'));
const runName = kind => (kind === 'lauf' ? 'Lauf locker' : 'Intervalle');

/* Notizen zu einzelnen Tagen (zum Beispiel Termine) stehen in der Konfiguration, nicht im Code. */
function dayNote(k) {
  const list = Array.isArray(CFG.notes) ? CFG.notes : [];
  for (const n of list) { if (!n.to || k <= n.to) return (n.days ? n.days[dow(k)] : n.all) || ''; }
  return '';
}

function runSegs(kind, w) {
  if (kind === 'lauf') {
    if (tw(w) > 2) return [['Locker laufen', 1500, 1]];
    const a = [];
    for (let j = 0; j < 5; j++) a.push(['Laufen', 240, 1], ['Gehen', 60, 0]);
    return a;
  }
  const iv = intervalsFor(w), a = [['Einlaufen', 600, 0]];
  for (let j = 0; j < iv.n; j++) { a.push(['Zügig', iv.fast, 1]); if (j < iv.n - 1) a.push(['Traben', iv.slow, 0]); }
  a.push(['Auslaufen', 300, 0]);
  return a;
}
const runMins = (kind, w) => Math.round(runSegs(kind, w).reduce((s, x) => s + x[1], 0) / 60);

function weekStats(w) {
  let kraft = 0, mini = 0, lauf = 0, st = 0, meals = 0;
  const kgs = [], types = [];
  const sg = stage(w), need = MEALS.filter(m => m.from <= sg).map(m => m.id);
  for (const k of weekKeys(w)) {
    const d = S.days[k];
    if (!d) continue;
    if (d.k) { if (d.k.u === 'mini') mini++; else kraft++; }
    if (d.r) { lauf++; types.push(d.r.type); }
    if (d.st) st++;
    if (sg > 0 && Array.isArray(d.m) && need.every(id => d.m.includes(id))) meals++;
    if (typeof d.kg === 'number') kgs.push(d.kg);
  }
  return {kraft, mini, lauf, st, meals, types, n: kgs.length, kg: kgs.length ? kgs.reduce((a, b) => a + b, 0) / kgs.length : null};
}
function lastSets(id, before) {
  const keys = Object.keys(S.days).filter(k => k < before).sort().reverse();
  for (const k of keys) { const s = S.days[k].k && S.days[k].k.sets && S.days[k].k.sets[id]; if (Array.isArray(s) && s.length) return s; }
  return null;
}
const setsLine = (id, sets) => {
  const ex = EX[id];
  if (ex.bw) return sets.map(s => Number(s.r)).join(', ') + ' Wdh.';
  const same = sets.every(s => s.kg === sets[0].kg);
  return same ? fmtW(sets[0].kg) + ' kg × ' + sets.map(s => Number(s.r)).join(', ') : sets.map(s => fmtW(s.kg) + ' kg × ' + Number(s.r)).join(', ');
};
const hasStrength = () => Object.keys(S.days).some(k => S.days[k].k);
function lastKg(before) {
  const keys = Object.keys(S.days).filter(x => x < before && typeof S.days[x].kg === 'number').sort();
  return keys.length ? S.days[keys[keys.length - 1]].kg : S.startKg;
}

/* Fremde Daten (Konto, Sicherung) werden auf bekannte Felder und Typen gestutzt. */
function cleanDay(d) {
  const o = {ts: Number(d && d.ts) || 0};
  if (!d || typeof d !== 'object') return o;
  if (d.k && typeof d.k === 'object' && UNIT_NAME[d.k.u]) {
    const sets = {};
    if (d.k.sets && typeof d.k.sets === 'object') {
      Object.keys(d.k.sets).forEach(id => {
        if (!EX[id] || !Array.isArray(d.k.sets[id])) return;
        const a = d.k.sets[id].filter(x => x && isFinite(x.r)).slice(0, 12).map(x => ({kg: isFinite(x.kg) ? Number(x.kg) : 0, r: Number(x.r)}));
        if (a.length) sets[id] = a;
      });
    }
    o.k = {u: d.k.u, sets};
    if (isFinite(d.k.min)) o.k.min = Number(d.k.min);
    if (d.k.manual) o.k.manual = 1;
  }
  if (d.r && typeof d.r === 'object' && (d.r.type === 'lauf' || d.r.type === 'intervalle')) { o.r = {type: d.r.type}; if (isFinite(d.r.min)) o.r.min = Number(d.r.min); }
  if (d.st) o.st = true;
  if (Array.isArray(d.m)) o.m = MEALS.map(m => m.id).filter(id => d.m.includes(id));
  if (typeof d.kg === 'number' && d.kg > 20 && d.kg < 300) o.kg = d.kg;
  return o;
}
function cleanTests(a) {
  return (Array.isArray(a) ? a : []).filter(t => t && isKey(t.d)).slice(-60).map(t => ({d: t.d, reach: typeof t.reach === 'number' ? t.reach : null, pu: typeof t.pu === 'number' ? t.pu : null}));
}

function edit(k, fn) {
  const d = Object.assign({}, S.days[k] || {});
  fn(d);
  d.ts = Date.now();
  S.days[k] = d;
  markDirty('d-' + k);
}
function editMeta(fn) { fn(S); S.mts = Date.now(); markDirty('meta'); }
function markDirty(id) {
  if (!S.dirty.includes(id)) S.dirty.push(id);
  Store.save();
  Store.tries = 0;
  if (Store.ready) Store.flushSoon();
}

/* Speicher: Alles liegt im localStorage des Geräts. Läuft die Seite eingebettet in Claude (window.claude vorhanden),
   gleicht sie die Einträge zusätzlich mit dem Konto ab; als eigenständige Web-App geschieht das nie. */
const Store = {
  col: null, ready: false, status: 'lokal', timer: 0, flushT: 0, busy: false, tries: 0,
  load() {
    try {
      const raw = localStorage.getItem(LS);
      const o = raw ? JSON.parse(raw) : null;
      if (o && o.v === 1 && o.days && typeof o.days === 'object') {
        S = Object.assign(S, o);
        if (isKey(S.start) && S.startKg > 0) S.set = true;
      }
    } catch (e) { /* ohne Speicher läuft die Seite trotzdem */ }
    ['dirty', 'tests', 'shop', 'first'].forEach(n => { if (!Array.isArray(S[n])) S[n] = []; });
    if (!S.days || typeof S.days !== 'object') S.days = {};
    if (S.set) fixGoals();
  },
  save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { /* voll oder gesperrt */ } },
  async connect() {
    if (!window.claude || typeof window.claude.use !== 'function') return;
    this.status = 'verbinde';
    try {
      const got = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const db = got[0], user = got[1];
      const id = user ? await user.id() : null;
      if (!db || !id) { this.status = 'lokal'; refreshStatus(); return; }
      this.col = db.collection('data/users/' + id);
      this.timer = setTimeout(() => { if (!this.ready) { this.status = 'offline'; refreshStatus(); } }, 10000);
      this.col.onSnapshot(snap => this.onSnap(snap), () => { clearTimeout(this.timer); this.ready = false; this.status = 'fehler'; refreshStatus(); });
    } catch (e) { this.status = 'lokal'; }
    refreshStatus();
  },
  onSnap(snap) {
    let changed = false;
    for (const doc of (snap.docs || [])) { if (doc.exists && this.merge(doc.id, doc.data())) changed = true; }
    if (!snap.metadata || !snap.metadata.fromCache) {
      clearTimeout(this.timer);
      this.ready = true;
      this.status = 'sync';
      this.flushSoon();
    }
    if (changed) { this.save(); softRender(); }
    refreshStatus();
  },
  merge(id, data) {
    if (!data || typeof data !== 'object') return false;
    const ts = Number(data.ts) || 0;
    if (id === 'meta') {
      if (ts <= (S.mts || 0)) return false;
      if (isKey(data.start)) S.start = data.start;
      if (typeof data.test === 'boolean') S.test = data.test;
      if (okKg(data.startKg)) S.startKg = data.startKg;
      if (okKg(data.goal2)) { S.goal2 = data.goal2; S.goal1 = okKg(data.goal1) ? data.goal1 : null; }
      if (isKey(S.start) && S.startKg > 0) { S.set = true; fixGoals(); }
      S.sound = data.sound !== false;
      S.tests = cleanTests(data.tests);
      S.shop = Array.isArray(data.shop) ? data.shop.filter(x => typeof x === 'string').slice(0, 60) : [];
      S.first = Array.isArray(data.first) ? data.first.filter(x => typeof x === 'string').slice(0, 12) : [];
      S.mts = ts;
    } else if (/^d-\d{4}-\d\d-\d\d$/.test(id)) {
      const k = id.slice(2), mine = S.days[k];
      if (mine && ts <= (mine.ts || 0)) return false;
      S.days[k] = cleanDay(data);
    } else return false;
    S.dirty = S.dirty.filter(x => x !== id);
    return true;
  },
  payload(id) {
    if (id === 'meta') return {start: S.start, test: !!S.test, startKg: S.startKg, goal1: S.goal1, goal2: S.goal2, sound: S.sound, tests: S.tests, shop: S.shop, first: S.first, ts: S.mts};
    const d = S.days[id.slice(2)];
    return d ? JSON.parse(JSON.stringify(d)) : null;
  },
  flushSoon() { clearTimeout(this.flushT); this.flushT = setTimeout(() => this.flush(), 1200); },
  async flush() {
    if (!this.ready || this.busy || !this.col || !S.dirty.length) return;
    this.busy = true;
    try {
      for (let guard = 0; guard < 60 && S.dirty.length; guard++) {
        const id = S.dirty[0], p = this.payload(id);
        if (p) await this.col.doc(id).set(p);
        const now = this.payload(id);
        if (!p || !now || now.ts === p.ts) S.dirty = S.dirty.filter(x => x !== id);
      }
      this.status = 'sync';
      this.tries = 0;
    } catch (e) {
      const code = e && e.code;
      this.status = code === 'quota_exceeded' ? 'voll' : 'fehler';
      if (['revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(code)) this.ready = false;
      else if (code !== 'quota_exceeded' && code !== 'invalid_argument' && this.tries < 4) {
        this.tries++;
        clearTimeout(this.flushT);
        this.flushT = setTimeout(() => this.flush(), 15000 * this.tries + Math.random() * 5000);
      }
    }
    this.busy = false;
    this.save();
    refreshStatus();
  }
};
const STATUS_TEXT = {
  lokal: 'Deine Einträge liegen nur auf diesem Gerät.',
  verbinde: 'Verbindung zum Speicher wird aufgebaut.',
  sync: 'Gespeichert in deinem Claude-Konto, auf jedem Gerät verfügbar.',
  offline: 'Speicher nicht erreichbar. Einträge bleiben auf diesem Gerät und werden nachgereicht.',
  fehler: 'Speichern im Konto klappt gerade nicht. Einträge bleiben auf diesem Gerät.',
  voll: 'Der Speicher ist voll. Neue Einträge bleiben nur auf diesem Gerät.'
};
function refreshStatus() { const el = $('#st-text'); if (el) el.textContent = STATUS_TEXT[Store.status] || ''; }

/* ================= Fotos: bleiben auf dem Gerät (IndexedDB) ================= */
const PH = {
  db: null, list: [], urls: new Map(), ready: false,
  open() {
    return new Promise(res => {
      try {
        const rq = indexedDB.open('plus6', 1);
        rq.onupgradeneeded = () => { rq.result.createObjectStore('photos', {keyPath: 'id'}); };
        rq.onsuccess = () => { this.db = rq.result; res(true); };
        rq.onerror = () => res(false);
        rq.onblocked = () => res(false);
      } catch (e) { res(false); }
    });
  },
  tx(mode, fn) {
    return new Promise(res => {
      try {
        const t = this.db.transaction('photos', mode), rq = fn(t.objectStore('photos'));
        t.oncomplete = () => res(rq && rq.result);
        t.onerror = () => res(null);
        t.onabort = () => res(null);
      } catch (e) { res(null); }
    });
  },
  async load() {
    if (!this.db && !(await this.open())) { this.ready = false; return; }
    const all = await this.tx('readonly', s => s.getAll());
    this.list = (Array.isArray(all) ? all : []).filter(p => p && isKey(p.id) && p.buf).sort((a, b) => (a.id < b.id ? -1 : 1));
    this.ready = true;
  },
  url(p) {
    if (!this.urls.has(p.id)) this.urls.set(p.id, URL.createObjectURL(new Blob([p.buf], {type: 'image/jpeg'})));
    return this.urls.get(p.id);
  },
  drop(id) { const u = this.urls.get(id); if (u) { URL.revokeObjectURL(u); this.urls.delete(id); } },
  async put(p) { this.drop(p.id); await this.tx('readwrite', s => s.put(p)); await this.load(); },
  async del(id) { this.drop(id); await this.tx('readwrite', s => s.delete(id)); await this.load(); },
  inWeek(w) { const ks = weekKeys(w); return this.list.filter(p => p.id >= ks[0] && p.id <= ks[6]).slice(-1)[0] || null; }
};
function loadImg(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(u); res(img); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bild')); };
    img.src = u;
  });
}
function photoFile(p) { try { return new File([p.buf], 'plus6-' + p.id + '.jpg', {type: 'image/jpeg'}); } catch (e) { return null; } }
function canSharePhoto(p) {
  try { const f = photoFile(p); return !!(f && navigator.canShare && navigator.canShare({files: [f]})); } catch (e) { return false; }
}
async function addPhoto(file) {
  if (!file) return;
  if (!PH.ready) { toast('Fotos lassen sich auf diesem Gerät gerade nicht speichern'); return; }
  try {
    const img = await loadImg(file);
    const sc = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
    if (!blob) throw new Error('bild');
    const had = PH.list.some(p => p.id === todayKey());
    await PH.put({id: todayKey(), ts: Date.now(), buf: await blob.arrayBuffer(), w, h});
    softRender();
    toast(had ? 'Foto von heute ersetzt' : 'Foto gespeichert');
  } catch (e) { toast('Das Bild ließ sich nicht lesen'); }
}

/* ================= Bausteine ================= */
const figName = id => (EX[id] && EX[id].n) || ((STRETCH.find(s => s.id === id) || {}).n) || '';
const figSvg = (id, anim, slow, t, ghost) => `<svg class="fig${anim ? ' fig-anim' : ''}" viewBox="-6 -8 132 110" data-fig="${id}"${slow ? ' data-slow="1"' : ''} role="img" aria-label="${esc(figName(id))}">${figInner(id, t === undefined ? 1 : t, ghost !== false)}</svg>`;
function figFrame(id, j, box, label) {
  return `<svg class="fig" viewBox="${box.join(' ')}" preserveAspectRatio="${POSES[id].top ? 'xMidYMid' : 'xMidYMax'} meet" role="img" aria-label="${esc(label)}">${figInner(id, 0, false, seriesPose(id, j))}</svg>`;
}
const tileBtn = id => `<button class="tile" data-a="ex" data-id="${id}" aria-label="Anleitung: ${esc(figName(id))}">${figSvg(id)}</button>`;
const tick = on => `<span class="tick${on ? ' on' : ' none'}">${on ? CHECK : ''}</span>`;
function ring(p) {
  const c = 2 * Math.PI * 14, q = Math.max(0, Math.min(1, p));
  return `<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle class="bg" cx="18" cy="18" r="14"/>${q > 0 ? `<circle class="fg" cx="18" cy="18" r="14" stroke-dasharray="${(c * q).toFixed(1)} ${c.toFixed(1)}"/>` : ''}</svg>`;
}
function trackHtml(segs, cur) {
  return `<div class="track">${segs.map((s, j) => `<i class="${s[2] ? 'fast' : ''}${j < cur ? ' past' : ''}${j === cur ? ' cur' : ''}" style="flex:${s[1]} 1 0"></i>`).join('')}</div>`;
}
const head = (title, sub, right, p) => `<header class="hd"><div class="hd-top"><span>${sub || ''}</span>${right || ''}</div><h1>${title}</h1>${p ? `<p>${p}</p>` : ''}</header>`;
const sec = (title, meta, body, cls) => `<section class="sec${cls ? ' ' + cls : ''}"><div class="sec-h"><h2>${title}</h2><span>${meta || ''}</span></div>${body}</section>`;

const FOCUS_KEYS = ['a', 'id', 'k', 'i', 'u', 'kind', 'd'];
function focusKey(el) {
  if (!el || !el.dataset || !el.dataset.a || !$('#view').contains(el)) return null;
  return FOCUS_KEYS.map(n => (el.dataset[n] === undefined ? '' : `[data-${n}="${el.dataset[n]}"]`)).join('');
}
function render() {
  const view = $('#view');
  $('#tabs').hidden = !S.set;
  view.classList.toggle('bare', !S.set);
  if (!S.set) { view.innerHTML = vStart(); return; }
  const fn = {heute: vHeute, woche: vWoche, training: vTraining, essen: vEssen, fortschritt: vFortschritt}[UI.tab] || vHeute;
  const fk = focusKey(document.activeElement);
  view.innerHTML = fn();
  if (fk) { const again = view.querySelector(fk); if (again && !again.disabled) again.focus({preventScroll: true}); }
  const out = $('#coach-out');
  if (out && UI.coach) { out.hidden = false; out.textContent = UI.coach.text; }
  document.querySelectorAll('.tabs a').forEach(a => {
    if (a.dataset.tab === UI.tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  UI.stale = false;
  refreshStatus();
}
function softRender() {
  const a = document.activeElement;
  if (!$('#ov').hidden || !$('#detail').hidden || (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.type !== 'checkbox')) { UI.stale = true; return; }
  render();
}

/* ================= Einstieg (nur eigenständige Web-App) ================= */
function installed() {
  try { return navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; }
}
const onbModeText = () => (UI.onbTest ? 'Testwoche: Training nach Plan, Essen so gut es schon geht. Woche 1 von 12 beginnt am nächsten Montag.' : 'Diese Woche zählt schon als Woche 1 von 12.');
function vStart() {
  const hint = CFG.standalone && !installed()
    ? `<p class="note"><b>Erst zum Home-Bildschirm hinzufügen.</b> In Safari: Teilen, dann „Zum Home-Bildschirm“. Richte die App danach dort ein, denn Einträge aus dem Browser wandern nicht mit.</p>` : '';
  return `<div class="onb"><div class="onb-mark" aria-hidden="true">+6</div><h1>Plus 6</h1>` +
    `<p>Dein Plan zum Zunehmen: dreimal Kraft, zweimal Laufen, jeden Tag zehn Minuten Dehnen und genug Essen.</p>${hint}` +
    `<div class="ask"><label for="onb-kg">Wie viel wiegst du heute?</label><div class="inrow"><input id="onb-kg" type="text" inputmode="decimal" autocomplete="off" placeholder="70,0"><span class="unit">kg</span></div>` +
    `<label for="onb-goal">Wie viel willst du wiegen?</label><div class="inrow"><input id="onb-goal" type="text" inputmode="decimal" autocomplete="off" placeholder="76,0"><span class="unit">kg</span></div>` +
    `<p class="hint">Ohne Angabe gilt: plus 6 kg.</p>` +
    `<label id="onb-mode-l">Wann beginnt Woche 1?</label><div class="seg" role="group" aria-labelledby="onb-mode-l">` +
    `<button type="button" data-a="onbmode" data-v="0" aria-pressed="${!UI.onbTest}">Diese Woche</button><button type="button" data-a="onbmode" data-v="1" aria-pressed="${!!UI.onbTest}">Erst Testwoche</button></div>` +
    `<p class="hint" id="onb-mode-h">${onbModeText()}</p>` +
    `<button class="btn" data-a="onb">Los geht’s</button></div>` +
    `<button class="btn ghost" data-a="restore" style="margin-top:10px">Ich habe eine Sicherung</button></div>`;
}

/* ================= Heute ================= */
function todayPlan(k, w, i, d) {
  const base = WEEK[i], st = weekStats(w), seq = unitSeq(w);
  const openK = Math.max(0, [0, 2, 4].filter(x => x <= i).length - st.kraft);
  const openR = [['lauf', 1], ['intervalle', 5]].filter(x => x[1] <= i).map(x => x[0]).filter(t => !st.types.includes(t));
  const nextU = seq[Math.min(st.kraft, 2)];
  const p = {t: 'ruhe', done: false, extra: ''};
  if (base.kind === 'kraft') {
    if (d.k) { p.t = 'kraft'; p.done = true; }
    else if (st.kraft >= 3) p.why = 'Drei Krafteinheiten stehen für diese Woche schon. Heute zählen nur die 10 Minuten Dehnen.';
    else { p.t = 'kraft'; p.u = nextU; p.time = base.time; p.mins = base.mins; }
    if (openR.length && !d.r) p.extra = `<p class="note">Offen aus dieser Woche: ${openR[0] === 'lauf' ? 'der lockere Lauf' : 'die Intervalle'}. Hol das an einem freien Tag nach.</p>`;
  } else if (base.kind === 'lauf' || base.kind === 'intervalle') {
    p.t = 'run'; p.kind = base.kind;
    if (d.r) p.done = true; else p.time = base.time;
    if (openK > 0 && !d.k) p.extra = `<p class="note">Offen aus dieser Woche: ${UNIT_NAME[nextU]}. <button class="link" data-a="go" data-u="${nextU}">Jetzt nachholen</button></p>`;
  } else if (d.k) { p.t = 'kraft'; p.done = true; }
  else if (d.r) { p.t = 'run'; p.done = true; }
  else if (openK > 0) { p.t = 'kraft'; p.u = nextU; p.mins = 45; p.catchup = true; }
  else if (openR.length) { p.t = 'run'; p.kind = openR[0]; p.catchup = true; }
  return p;
}
function nextUp(k) {
  for (let j = 1; j <= 7; j++) {
    const nk = addDays(k, j), b = WEEK[dow(nk)];
    if (b.kind === 'ruhe') continue;
    const w = weekNo(nk), kraftBefore = weekKeys(w).filter(x => x < nk && WEEK[dow(x)].kind === 'kraft').length;
    const name = b.kind === 'kraft' ? UNIT_NAME[unitSeq(w)[Math.min(Math.max(weekStats(w).kraft, w === weekNo(k) ? 0 : kraftBefore), 2)]] : runName(b.kind);
    return `Als Nächstes: ${j === 1 ? 'morgen' : DAYS[dow(nk)]}, ${b.time}, ${name}.`;
  }
  return '';
}
const liveToday = () => !!(S.live && S.live.day === todayKey() && S.live.t === 'kraft' && UNITS[S.live.u]);
/* Hinweis auf ein unterbrochenes Training, wo die Karte des Tages keinen Knopf dafür zeigt. */
function resumeNote() {
  return liveToday() ? `<p class="note"><b>Unterbrochenes Training: ${UNIT_NAME[S.live.u]}.</b> <button class="link" data-a="resume">Fortsetzen</button></p>` : '';
}
function heroCard(k, w, i, d, p) {
  const doneMeta = min => `<div class="hero-meta"><span class="badge">${CHECK}Erledigt</span><span>${min ? Number(min) + ' min' : ''}</span></div>`;
  if (p.t === 'kraft' && p.done) {
    const u = UNIT_NAME[d.k.u] ? d.k.u : 'A';
    const n = d.k.sets ? Object.keys(d.k.sets).reduce((s, id) => s + (Array.isArray(d.k.sets[id]) ? d.k.sets[id].length : 0), 0) : 0;
    const line = u === 'mini' ? 'Angefangen zählt: Du hast nicht ausgesetzt.' : (n ? n + ' Sätze mitgeschrieben. Jetzt essen.' : 'Als erledigt eingetragen. Jetzt essen.');
    const more = u === 'mini' && !liveToday() ? `<div class="two" style="grid-template-columns:1fr"><button class="btn glass" data-a="go" data-u="${unitSeq(w)[Math.min(weekStats(w).kraft, 2)]}">Doch noch die ganze Einheit</button></div>` : '';
    return `<section class="hero k-kraft">${doneMeta(d.k.min)}<h2>${UNIT_NAME[u]}</h2><p class="hero-note">${line}</p><p class="hero-note next">${nextUp(k)}</p>${more}</section>`;
  }
  if (p.t === 'kraft') {
    const resume = liveToday();
    const first = !hasStrength() ? ' Die erste Einheit ist ein Test: leicht starten und Gewichte finden.' : '';
    return `<section class="hero k-kraft"><div class="hero-meta"><span>${p.catchup ? 'Nachholen am Ruhetag' : 'Heute, ' + p.time}</span><span>rund ${p.mins} min</span></div>` +
      `<h2>${UNIT_NAME[p.u]}</h2><div class="thumbs" style="grid-template-columns:repeat(${UNITS[p.u].length},1fr)">${UNITS[p.u].map(tileBtn).join('')}</div>` +
      `<p class="hero-note">${setsText(w)}, ${rirFor(w)}.${first} Tipp auf ein Bild für die Anleitung.</p>` +
      (resume ? `<button class="btn white" data-a="resume">Training fortsetzen</button>` : `<button class="btn white" data-a="go" data-u="${p.u}">Training starten</button>`) +
      `<div class="two"><button class="btn glass duo" data-a="go" data-u="K"><b>Kurzprogramm</b><small>20 Minuten, zählt voll</small></button>` +
      `<button class="btn glass duo" data-a="go5" data-u="${p.u}"><b>Nur anfangen</b><small>5 Minuten sind Pflicht</small></button></div></section>`;
  }
  if (p.t === 'run' && p.done) {
    return `<section class="hero k-lauf">${doneMeta(d.r.min)}<h2>${runName(d.r.type)}</h2><p class="hero-note">Jetzt den Kakao und die Banane extra: Der Lauf hat Kalorien gekostet.</p><p class="hero-note next">${nextUp(k)}</p></section>`;
  }
  if (p.t === 'run') {
    const iv = intervalsFor(w), segs = runSegs(p.kind, w);
    const note = p.kind === 'lauf'
      ? (tw(w) <= 2 ? 'Fünf Runden: 4 Minuten laufen, 1 Minute gehen.' : '25 Minuten am Stück.') + ' Tempo so, dass du in ganzen Sätzen sprechen kannst.'
      : `10 Minuten einlaufen, ${iv.n} × ${iv.fast / 60} min zügig mit ${iv.slow / 60} min Trabpause, 5 Minuten auslaufen. Zügig heißt: nur noch einzelne Wörter.`;
    return `<section class="hero k-lauf"><div class="hero-meta"><span>${p.catchup ? 'Nachholen am Ruhetag' : 'Heute, ' + p.time}</span><span>${runMins(p.kind, w)} min</span></div>` +
      `<h2>${runName(p.kind)}</h2>${trackHtml(segs, -1)}<p class="hero-note">${note} Danach gibt es einen Kakao und eine Banane extra.</p>` +
      `<button class="btn white" data-a="run" data-kind="${p.kind}">Lauf mit Timer starten</button>` +
      `<div class="two" style="grid-template-columns:1fr"><button class="btn glass" data-a="rundone" data-kind="${p.kind}">Ohne Timer abhaken</button></div></section>`;
  }
  const long = Array.isArray(CFG.long) && dayNote(k) === CFG.long[0] ? CFG.long[1] + ' ' : '';
  const sun = WEEK[i].sunday;
  const note = p.why || long + (sun ? 'Kein Training. Heute zählen die 10 Minuten Dehnen und die drei Sonntagsaufgaben.' : 'Heute zählen nur die 10 Minuten Dehnen.');
  return `<section class="hero k-dehnen"><div class="hero-meta"><span>Heute</span><span>${sun ? 'Sonntag' : 'frei'}</span></div><h2>Ruhetag</h2><p class="hero-note">${d.st ? (sun ? 'Gedehnt hast du schon. Bleiben die Sonntagsaufgaben.' : 'Gedehnt hast du schon. Mehr steht heute nicht an.') : note}</p>` +
    (d.st ? '' : `<button class="btn white" data-a="stretch">Dehnen starten</button>`) + `</section>`;
}
function trio(w, d, p) {
  const eaten = Array.isArray(d.m) ? d.m : [], sg = stage(w), need = sg ? MEALS.filter(m => m.from <= sg) : MEALS;
  const got = need.filter(m => eaten.includes(m.id)).length;
  const kind = p.t === 'run' ? 'k-lauf' : 'k-kraft';
  const tr = p.t === 'ruhe' ? ['frei', 0] : (p.done ? ['erledigt', 1] : ['offen', 0]);
  return `<div class="trio"><div class="t3 ${kind}">${ring(tr[1])}<div><b>Training</b><span>${tr[0]}</span></div></div>` +
    `<div class="t3 k-essen">${ring(got / need.length)}<div><b>Essen</b><span>${sg ? got + ' von ' + need.length : (got ? got + ' abgehakt' : 'ohne Soll')}</span></div></div>` +
    `<div class="t3 k-dehnen">${ring(d.st ? 1 : 0)}<div><b>Dehnen</b><span>${d.st ? 'erledigt' : 'offen'}</span></div></div></div>`;
}
function missedNote(k, d) {
  const y = addDays(k, -1);
  if (weekNo(k) === 0 || weekNo(y) < firstWeek() || d.k || d.r) return '';
  const yr = rec(y);
  if (WEEK[dow(y)].kind === 'ruhe' || yr.k || yr.r) return '';
  return `<p class="note warn"><b>Gestern ist die Einheit ausgefallen.</b> Heute zählt doppelt: nie zweimal hintereinander aussetzen.</p>`;
}
function secEssen(w, d, title) {
  const eaten = Array.isArray(d.m) ? d.m : [], sg = stage(w);
  const need = MEALS.filter(m => m.from <= sg);
  const got = MEALS.filter(m => eaten.includes(m.id));
  const kcal = got.reduce((s, m) => s + m.kcal, 0), p = got.reduce((s, m) => s + m.p, 0);
  const goalK = need.reduce((s, m) => s + m.kcal, 0), goalP = need.reduce((s, m) => s + m.p, 0);
  const rows = MEALS.map(m => {
    const on = eaten.includes(m.id), later = sg > 0 && m.from > sg;
    return `<button class="row${later && !on ? ' off' : ''}" data-a="meal" data-id="${m.id}" aria-pressed="${on}"><span class="tick">${CHECK}</span>` +
      `<span class="rt"><b>${m.t} ${m.n}</b><small>${later ? `Ab Woche ${m.from}: ` : ''}${m.d}</small></span><span class="r num">${m.kcal} kcal<br>${m.p} g</span></button>`;
  }).join('');
  if (sg === 0) {
    return sec(title || 'Essen', 'Testwoche, noch ohne Soll',
      `<p class="foot" style="padding-top:0;padding-bottom:10px">Probier aus, was schon geht, zum Beispiel den Shake. Der Essensplan gilt ab ${dayMonth(S.start)}.${got.length ? ` Abgehakt: ${nf0.format(kcal)} kcal und ${p} g Eiweiß.` : ''}</p><div class="group">${rows}</div>`);
  }
  return sec(title || 'Essen', `${need.filter(m => eaten.includes(m.id)).length} von ${need.length} Mahlzeiten`,
    `<div class="meter"><i style="width:${Math.min(100, Math.round(kcal / goalK * 100))}%"></i></div>` +
    `<p class="foot num" style="padding-bottom:10px">${nf0.format(kcal)} von ${nf0.format(goalK)} kcal, ${p} von ${goalP} g Eiweiß` +
    (sg < 3 ? `. Stufe ${sg} von 3: Ab Woche 3 sind es rund 3.000 kcal.` : '') + `</p><div class="group">${rows}</div>`);
}
function secDehnen(d) {
  return sec('Dehnen', '10 Minuten, 5 Positionen', `<div class="group"><button class="row" data-a="sttoggle" aria-pressed="${!!d.st}"><span class="tick">${CHECK}</span>` +
    `<span class="rt"><b>${d.st ? 'Heute gedehnt' : 'Noch offen'}</b><small>Am besten abends zur selben Zeit.</small></span><span class="r"></span></button></div>` +
    `<div class="pad k-dehnen"><button class="btn soft" data-a="stretch">Dehnen mit Timer starten</button></div>`);
}
function secGewicht(k, w, d) {
  const st = weekStats(w);
  return sec('Gewicht', st.kg === null ? 'noch keine Messung' : 'Wochenmittel ' + fmtKg(st.kg) + ' kg',
    `<div class="group"><div class="row field"><label class="rt" for="kg"><b>Heute Morgen</b></label><input id="kg" type="text" inputmode="decimal" autocomplete="off" placeholder="${fmtKg(lastKg(k))}" value="${typeof d.kg === 'number' ? fmtKg(d.kg) : ''}"><span class="unit">kg</span><button class="btn mini" data-a="kg">Speichern</button></div></div>` +
    `<p class="foot">Morgens nach dem Aufstehen wiegen. Ziel: plus 150 bis 350 g pro Woche.</p>`);
}
function dayState(dk, today) {
  const r = rec(dk);
  if (r.k || r.r) return 'done';
  if (WEEK[dow(dk)].kind === 'ruhe') return 'rest';
  return dk < today ? 'miss' : 'open';
}
function secStrip(k, w) {
  const cells = weekKeys(w).map((dk, i) => {
    const s = dayState(dk, k), r = rec(dk), kind = r.k ? 'k-kraft' : (r.r ? 'k-lauf' : kindOf(WEEK[i].kind));
    return `<div class="day${dk === k ? ' now' : ''}"><span>${D2[i]}</span><span class="dot ${s} ${s === 'rest' ? '' : kind}">${s === 'done' ? CHECK : (s === 'miss' ? CROSS : '')}</span></div>`;
  }).join('');
  return sec(wkName(w), `<a href="#woche">Details</a>`, `<div class="strip">${cells}</div>` +
    `<p class="foot"><span style="color:var(--kraft-t);font-weight:700">Kraft</span> am Montag, Mittwoch und Freitag, <span style="color:var(--lauf-t);font-weight:700">Laufen</span> am Dienstag und Samstag.</p>`);
}
function secSonntag(w) {
  const ph = PH.inWeek(w);
  return sec('Sonntag', 'drei Aufgaben', `<div class="group">` +
    `<a class="row plain" href="#woche"><span class="rt"><b>Wochen-Check</b><small>Bilanz der Woche ansehen, 5 Minuten</small></span><span class="chev"></span></a>` +
    (ph ? `<button class="row plain" data-a="phopen" data-id="${ph.id}"><span class="rt"><b>Wochenfoto</b><small>Erledigt am ${shortDate(ph.id)}</small></span><span class="chev"></span></button>`
      : `<button class="row plain" data-a="phadd"><span class="rt"><b>Wochenfoto</b><small>Gleicher Ort, gleiches Licht, gleiche Haltung</small></span><span class="chev"></span></button>`) +
    `<button class="row plain" data-a="rz" data-id="bolognese"><span class="rt"><b>Vorkochen</b><small>Bolognese für 8 Portionen, 45 Minuten</small></span><span class="chev"></span></button></div>`);
}
const firstDone = id => S.first.includes(id) || (id === 'aufbau' && hasStrength());
function secFirst(w) {
  const n = FIRST.filter(f => firstDone(f[0])).length;
  if (tw(w) > 2 || n === FIRST.length) return '';
  return sec(w === 0 ? 'Aufgaben' : 'Startwoche', `${n} von ${FIRST.length} erledigt`, `<div class="group">` +
    FIRST.map(f => `<button class="row" data-a="first" data-id="${f[0]}" aria-pressed="${firstDone(f[0])}"><span class="tick">${CHECK}</span><span class="rt"><b>${f[1]}</b><small>${f[2]}</small></span><span class="r"></span></button>`).join('') + `</div>` +
    (PH.ready && !PH.list.length ? `<div class="pad"><button class="btn soft" data-a="phadd">Startfoto aufnehmen</button></div>` : '') +
    (!S.test && w === 1 ? `<div class="pad"><button class="btn ghost" data-a="testweek">Diese Woche nur als Testwoche zählen</button></div>` : ''));
}
function secMotivation() {
  return sec('Dranbleiben', 'für schwache Tage', `<div class="group">` +
    `<details class="disc"><summary>Wenn-dann-Pläne gegen Ausreden</summary><ul>${IFTHEN.map(x => `<li>Wenn ${x[0]}, dann ${x[1]}.</li>`).join('')}</ul></details>` +
    `<details class="disc"><summary>So wird der Anfang leicht</summary><ul>${EASY.map(x => `<li>${x}</li>`).join('')}</ul></details>` +
    (CFG.planUrl ? `<a class="row plain" href="${esc(CFG.planUrl)}" target="_blank" rel="noopener noreferrer"><span class="rt"><b>Der ganze Plan</b><small>Mit Begründungen und Quellen</small></span><span class="chev"></span></a>` : '') + `</div>`);
}
function vHeute() {
  const k = todayKey(), w = weekNo(k), fw = firstWeek();
  if (w < fw) {
    const begin = weekStartKey(fw), days = diffDays(begin, k);
    return head('Heute', longDate(k), `<span class="pill">Vor dem Start</span>`) +
      `<section class="hero k-kraft"><div class="hero-meta"><span>Noch ${days} ${days === 1 ? 'Tag' : 'Tage'}</span><span></span></div><h2>Start am ${dayMonth(begin)}</h2>` +
      `<p class="hero-note">Bis dahin: Hanteln aufbauen, einkaufen, Startgewicht notieren.</p><button class="btn white" data-a="startnow">Diese Woche schon anfangen</button>` +
      (!S.test && w === 0 ? `<div class="two" style="grid-template-columns:1fr"><button class="btn glass" data-a="testweek">Diese Woche als Testwoche nutzen</button></div>` : '') + `</section>` + secMotivation();
  }
  const i = dow(k), d = rec(k), p = todayPlan(k, w, i, d);
  const pill = w === 0 ? 'Testwoche' : (w <= 12 ? `Woche ${w} von 12` : 'Woche ' + w);
  const testNote = w === 0 ? `<p class="note"><b>Testwoche.</b> Training wie geplant, Essen so gut es schon geht. Woche 1 von 12 beginnt am ${longDate(S.start)}.</p>` : '';
  return head('Heute', longDate(k), `<span class="pill">${pill}</span>`) +
    heroCard(k, w, i, d, p) + (p.t === 'kraft' && !p.done ? '' : resumeNote()) + p.extra + trio(w, d, p) + testNote + missedNote(k, d) + (WEEK[i].sunday ? secSonntag(w) : '') + secFirst(w) + secEssen(w, d) + secDehnen(d) + secGewicht(k, w, d) + secStrip(k, w) + secMotivation();
}

/* ================= Woche ================= */
function verdict(w) {
  const st = weekStats(w), out = [], cw = weekNo(todayKey()), fw = firstWeek();
  if (w > cw) return ['Diese Woche hat noch nicht begonnen.'];
  out.push(st.kraft >= 3 && st.lauf >= 2 ? 'Alle fünf Einheiten geschafft.' : `${w === cw ? 'Bisher ' : ''}${st.kraft} von 3 Krafteinheiten und ${st.lauf} von 2 Läufen.`);
  if (st.mini) out.push(`Dazu ${st.mini} Mal nur angefangen: nicht ausgesetzt.`);
  if (w === 0) out.push(`Die Testwoche zählt noch nicht zu den zwölf Wochen. Was du jetzt schaffst, ist ein Vorsprung für den Start am ${dayMonth(S.start)}.`);
  if (st.kg === null) { out.push(w === 0 ? 'Noch kein Gewicht eingetragen. Die Morgenwerte dieser Woche ergeben deinen Ausgangswert.' : 'Noch kein Gewicht eingetragen. Wieg dich an mindestens 3 Tagen morgens.'); return out; }
  if (st.n < 3) out.push('Für ein belastbares Wochenmittel an mindestens 3 Tagen wiegen.');
  const prev = w > fw ? weekStats(w - 1).kg : null;
  if (w === fw) out.push(`Wochenmittel ${fmtKg(st.kg)} kg. Das ist dein Ausgangswert, verglichen wird ab Woche ${w + 1}.`);
  else if (prev === null) out.push(`Wochenmittel ${fmtKg(st.kg)} kg. Für den Vergleich fehlt das Gewicht der Vorwoche.`);
  else {
    const diff = st.kg - prev, txt = (diff >= 0 ? 'plus ' : 'minus ') + Math.round(Math.abs(diff) * 1000) + ' g';
    if (diff < 0.15) {
      const pp = w - 2 >= fw ? weekStats(w - 2).kg : null;
      const twice = pp !== null && prev - pp < 0.15;
      out.push(`Wochenmittel ${fmtKg(st.kg)} kg, ${txt} zur Vorwoche. ` + (twice ? 'Zwei Wochen zu langsam: Ab morgen kommt ein Snack dazu.' : 'Zu langsam. Bleibt es nächste Woche so, kommt ein Snack dazu.'));
    } else if (diff > 0.35) out.push(`Wochenmittel ${fmtKg(st.kg)} kg, ${txt} zur Vorwoche. Zu schnell: einen Snack streichen.`);
    else out.push(`Wochenmittel ${fmtKg(st.kg)} kg, ${txt} zur Vorwoche. Im Korridor: Essen so lassen.`);
  }
  return out;
}
function vWoche() {
  const tk = todayKey(), cw = curWeek(), w = UI.week === null ? cw : UI.week, keys = weekKeys(w), st = weekStats(w), seq = unitSeq(w), iv = intervalsFor(w);
  const bar = (v, of) => `<i><u style="width:${Math.min(100, Math.round(v / of * 100))}%"></u></i>`;
  let h = head(wkName(w), `${shortDate(keys[0])} bis ${shortDate(keys[6])}${w === 0 ? '' : ', ' + phaseOf(w)}`,
    `<div class="nav2"><button data-a="wk" data-d="-1" aria-label="Vorige Woche"${w <= firstWeek() ? ' disabled' : ''}>${CHEV_L}</button><button data-a="wk" data-d="1" aria-label="Nächste Woche">${CHEV_R}</button></div>`,
    `${setsText(w)} mit ${rirFor(w)}. Samstag ${iv.n} × ${iv.fast / 60} min zügig. Essen: ${stage(w) ? 'Stufe ' + stage(w) : 'noch ohne Soll'}.`);
  h += `<div class="stats" style="margin-top:16px"><div class="stat k-kraft"><b>${st.kraft}/3</b><span>Kraft</span>${bar(st.kraft, 3)}</div><div class="stat k-lauf"><b>${st.lauf}/2</b><span>Läufe</span>${bar(st.lauf, 2)}</div>` +
    `<div class="stat k-dehnen"><b>${st.st}/7</b><span>Dehnen</span>${bar(st.st, 7)}</div>${w === 0 ? `<div class="stat"><b>${st.n}/7</b><span>Wiege-Tage</span>${bar(st.n, 7)}</div>` : `<div class="stat k-essen"><b>${st.meals}/7</b><span>Essen-Tage</span>${bar(st.meals, 7)}</div>`}</div>`;
  let rows = '', ki = 0;
  keys.forEach((dk, i) => {
    const base = WEEK[i], r = rec(dk), uni = dayNote(dk), past = dk < tk, state = dk === tk ? 'heute' : '';
    const hd = `${D2[i]} ${shortDate(dk)}`;
    if (base.kind === 'kraft') {
      const u = seq[ki++], on = !!r.k;
      rows += `<button class="row" data-a="tglk" data-k="${dk}" data-u="${u}" aria-pressed="${on}"${dk > tk ? ' disabled' : ''}><span class="tick">${CHECK}</span>` +
        `<span class="rt"><b>${hd}, ${on && UNIT_NAME[r.k.u] ? UNIT_NAME[r.k.u] : UNIT_NAME[u]}</b><small>${base.time}, ${base.mins} min${uni ? '. ' + uni : ''}</small></span><span class="r">${on ? 'erledigt' : (past ? 'offen' : state)}</span></button>`;
    } else if (base.kind === 'ruhe') {
      const what = r.k ? UNIT_NAME[r.k.u] || 'Kraft' : (r.r ? 'Lauf nachgeholt' : 'Ruhetag');
      const sub = [base.sunday ? 'Vorkochen, Wochen-Check, Wochenfoto' : '', uni].filter(Boolean).join('. ') || 'frei';
      rows += `<div class="row">${tick(!!(r.k || r.r))}<span class="rt"><b>${hd}, ${what}</b><small>${sub}</small></span><span class="r">${state}</span></div>`;
    } else {
      const on = !!r.r;
      rows += `<button class="row" data-a="tglr" data-k="${dk}" data-kind="${base.kind}" aria-pressed="${on}"${dk > tk ? ' disabled' : ''}><span class="tick">${CHECK}</span>` +
        `<span class="rt"><b>${hd}, ${runName(base.kind)}</b><small>${base.time}, ${runMins(base.kind, w)} min${uni ? '. ' + uni : ''}</small></span><span class="r">${on ? 'erledigt' : (past ? 'offen' : state)}</span></button>`;
    }
  });
  h += sec('Tage', 'Soll: 3 Kraft, 2 Läufe', `<div class="group">${rows}</div>`);
  const ph = PH.inWeek(w);
  let check = `<div class="note" style="margin-top:0">${verdict(w).map(x => `<p>${x}</p>`).join('')}</div>`;
  if (w <= cw) {
    check += `<div class="group" style="margin-top:12px">` + (ph
      ? `<button class="row" data-a="phopen" data-id="${ph.id}">${tick(true)}<span class="rt"><b>Wochenfoto</b><small>Aufgenommen am ${shortDate(ph.id)}</small></span><span class="chev"></span></button>`
      : (w === cw ? `<button class="row" data-a="phadd">${tick(false)}<span class="rt"><b>Wochenfoto</b><small>Fehlt noch. Gleicher Ort, gleiches Licht, gleiche Haltung.</small></span><span class="chev"></span></button>`
        : `<div class="row off">${tick(false)}<span class="rt"><b>Wochenfoto</b><small>In dieser Woche gab es keins.</small></span><span class="r"></span></div>`)) + `</div>`;
  }
  if (w === firstWeek() && st.n >= 3 && Math.abs(st.kg - S.startKg) >= 0.25) {
    check += `<div class="pad"><button class="btn soft" data-a="adopt">Als Startgewicht übernehmen</button></div>` +
      `<p class="foot">Dein Startgewicht steht auf ${fmtKg(S.startKg)} kg. Das Mittel deiner Morgenwerte (${fmtKg(st.kg)} kg) ist der genauere Ausgangswert.</p>`;
  }
  if (UI.coach && UI.coach.w !== w) UI.coach = null;
  if (CAN.sample && (st.kraft || st.mini || st.lauf || st.st || st.n)) check += `<div class="pad"><button class="btn soft" data-a="coach">Feedback von Claude holen</button></div><p class="note coach" id="coach-out" hidden></p>`;
  h += sec('Wochen-Check', 'sonntags, 5 Minuten', check);
  return h;
}

/* ================= Training ================= */
function exRow(id, w, idx, kurz) {
  const ex = EX[id], sets = kurz ? 2 : setsFor(w, idx), last = lastSets(id, '9999');
  const reps = /^\d/.test(ex.reps) ? ex.reps + ' Wdh.' : ex.reps;
  return `<button class="row ex" data-a="ex" data-id="${id}"><span class="tile">${figSvg(id)}</span><span class="rt"><b>${ex.n}</b><span class="sx num">${sets} × ${reps}${ex.per ? ' ' + ex.per : ''}</span>` +
    `<small class="num">${last ? 'Zuletzt: ' + setsLine(id, last) : ex.mus}</small></span><span class="chev"></span></button>`;
}
function vTraining() {
  const k = todayKey(), w = curWeek(), st = weekStats(w), due = unitSeq(w)[Math.min(st.kraft, 2)], u = UI.unit || due, iv = intervalsFor(w);
  const segs = [['A', 'Kraft A'], ['B', 'Kraft B'], ['K', 'Kurz'], ['D', 'Dehnen'], ['L', 'Laufen']];
  const subT = {A: `${setsText(w)}, ${rirFor(w)}.`, B: `${setsText(w)}, ${rirFor(w)}.`, K: 'Drei Übungen, je 2 Sätze, 20 Minuten. Zählt als volle Einheit.', D: 'Jeden Abend 10 Minuten.', L: 'Dienstag locker, Samstag Intervalle.'}[u];
  let h = head('Training', wkName(w), '', subT) + resumeNote() + `<div class="seg"${liveToday() ? ' style="margin-top:12px"' : ''}>${segs.map(s => `<button data-a="seg" data-u="${s[0]}" aria-pressed="${u === s[0]}">${s[1]}</button>`).join('')}</div>`;
  if (u === 'A' || u === 'B' || u === 'K') {
    h += `<div class="pad k-kraft" style="padding-top:14px"><button class="btn" data-a="go" data-u="${u}">${UNIT_NAME[u]} starten</button></div>` +
      `<p class="foot">${u === due && u !== 'K' ? 'Als Nächstes dran. ' : ''}Tipp auf eine Übung für Anleitung und Bildreihe.</p>` +
      `<div class="group" style="margin-top:12px">${UNITS[u].map((id, idx) => exRow(id, w, idx, u === 'K')).join('')}</div>` +
      (u === 'K' ? '' : `<p class="foot">Wenn noch Zeit ist: Unterarmstütz 2 × 30–60 Sekunden oder Bizeps-Curls 2 × 10–15.</p>`) +
      sec('Die Regeln', '', `<div class="group">${RULES.map(r => `<div class="row plain"><span class="rt"><b>${r[0]}</b><small>${r[1]}</small></span></div>`).join('')}</div>`);
  } else if (u === 'D') {
    h += `<div class="pad k-dehnen" style="padding-top:14px"><button class="btn" data-a="stretch">Dehnen starten, 10 min</button></div><div class="group k-dehnen" style="margin-top:14px">` +
      STRETCH.map(s => `<button class="row ex" data-a="ex" data-id="${s.id}"><span class="tile">${figSvg(s.id)}</span><span class="rt"><b>${s.n}</b><span class="sx">${s.dur}</span><small>${s.how}</small></span><span class="chev"></span></button>`).join('') + `</div>` +
      sec('So dehnst du richtig', '', `<div class="group"><div class="row plain"><span class="rt"><b>Stärke</b><small>Spürbarer Zug, kein Schmerz.</small></span></div>` +
        `<div class="row plain"><span class="rt"><b>Zeitpunkt</b><small>Abends oder nach dem Training, nicht direkt vor dem Krafttraining.</small></span></div>` +
        `<div class="row plain"><span class="rt"><b>Schneller voran</b><small>90 Sekunden statt 1 Minute je Seite.</small></span></div>` +
        `<div class="row plain"><span class="rt"><b>Messen</b><small>Einmal im Monat mit gestreckten Beinen vorbeugen und den Abstand der Fingerspitzen zum Boden notieren.</small></span></div></div>`);
  } else {
    const a = runSegs('lauf', w), b = runSegs('intervalle', w);
    const card = (title, text, segs2, kind) => `<div class="group k-lauf" style="padding:16px"><h2 style="font:800 22px/1.1 var(--display)">${title}</h2><p style="color:var(--ink2);font-size:15px;margin:6px 0 14px">${text}</p>` +
      `${trackHtml(segs2, -1)}<button class="btn" style="margin-top:14px" data-a="run" data-kind="${kind}">${kind === 'lauf' ? 'Lauf' : 'Intervalle'} starten, ${runMins(kind, w)} min</button></div>`;
    h += `<div style="margin-top:14px">` + card('Dienstag: Lauf locker', (tw(w) <= 2 ? 'Fünf Runden: 4 Minuten laufen, 1 Minute gehen.' : '25 Minuten am Stück.') + ' Tempo so, dass du in ganzen Sätzen sprechen kannst.', a, 'lauf') +
      card('Samstag: Intervalle', `10 Minuten einlaufen, ${iv.n} × ${iv.fast / 60} min zügig mit ${iv.slow / 60} min Trabpause, 5 Minuten auslaufen.`, b, 'intervalle') + `</div>` +
      sec('Gut zu wissen', '', `<div class="group"><div class="row plain"><span class="rt"><b>Zügig</b><small>Du kannst nur noch einzelne Wörter sagen.</small></span></div>` +
        `<div class="row plain"><span class="rt"><b>Extra essen</b><small>Nach jedem Lauf gibt es einen Kakao und eine Banane zusätzlich.</small></span></div>` +
        `<div class="row plain"><span class="rt"><b>Dunkel oder Regen</b><small>Laufband im Gym, Fahrrad oder Seilspringen zählen genauso.</small></span></div>` +
        `<div class="row plain"><span class="rt"><b>Gesperrter Bildschirm</b><small>Die Zeit läuft richtig weiter, das Signal kommt aber nur bei eingeschaltetem Bildschirm.</small></span></div></div>`);
  }
  return h;
}

/* ================= Essen ================= */
function vEssen() {
  const k = todayKey(), w = curWeek(), d = rec(k), sg = stage(w);
  let h = head('Essen', wkName(w), `<span class="pill">${sg ? 'Stufe ' + sg + ' von 3' : 'ohne Soll'}</span>`, 'Rund 3.000 kcal und mindestens 110 g Eiweiß am Tag, in fünf kleineren Mahlzeiten.');
  h += secEssen(w, d, 'Heute') + `<p class="foot">${CFG.mealNote || 'An langen Tagen außer Haus: Shake zu Hause, Brötchen oder Laugenstange einpacken, mittags etwas Warmes oder Vorgekochtes.'} Fällt der Snack in die Trainingszeit, gibt es ihn direkt danach.</p>`;
  h += sec('In drei Stufen', '', `<div class="group">` +
    STAGES.map((s, j) => `<div class="row${j + 1 > sg ? ' off' : ''}">${tick(j + 1 <= sg)}<span class="rt"><b>Woche ${j + 1}${j === 2 ? ' und danach' : ''}: ${s.t}</b><small>${s.d}</small></span><span class="r"></span></div>`).join('') + `</div>`);
  h += sec('Rezepte', RZ.length + ' Gerichte', RZ_CATS.map(c => `<p class="foot" style="padding:0 20px 8px;font-weight:700;color:var(--ink)">${c[1]}</p><div class="group" style="margin-bottom:16px">` +
    RZ.filter(r => r.cat === c[0]).map(r => `<button class="row" style="grid-template-columns:1fr auto auto" data-a="rz" data-id="${r.id}"><span class="rt"><b>${r.n}</b><small>${r.time} min, ${r.gear}</small></span>` +
      `<span class="r num">${r.kcal} kcal<br>${r.p} g</span><span class="chev"></span></button>`).join('') + `</div>`).join('') +
    `<p class="foot" style="padding-top:0">Gerundete Richtwerte je Portion. Die Packung deines Produkts gilt.</p>`);
  const have = SHOP.filter(n => S.shop.includes(n)).length;
  h += sec('Einkaufsliste', `${have} von ${SHOP.length} im Haus`, `<div class="chips">` +
    SHOP.map((n, j) => `<button class="chip" data-a="shop" data-i="${j}" aria-pressed="${S.shop.includes(n)}">${n}</button>`).join('') + `</div>` +
    (have ? `<div class="pad"><button class="btn ghost" data-a="shopclear">Alle Haken entfernen</button></div>` : ''));
  h += sec('Gut zu wissen', '', `<div class="group">` +
    `<details class="disc"><summary>Obst und Gemüse</summary><p>Täglich 1 Banane oder Apfel, 1 Glas Saft oder Apfelmus und Tomatensoße mit zerkleinertem Gemüse.</p></details>` +
    `<details class="disc"><summary>Proteinpulver und Kreatin</summary><ul><li>Proteinpulver ist nicht nötig: Der Tagesplan erreicht 139 g Eiweiß ohne.</li><li>Kreatin ist optional: 3 bis 5 g Monohydrat täglich. Es bindet Wasser und kann die Waage um 1 bis 2 kg anheben.</li></ul></details>` +
    `<details class="disc"><summary>Wenn du schnell satt bist</summary><ul><li>Nichts trinken direkt vor dem Essen, dafür Kakao oder Saft zwischen den Mahlzeiten.</li><li>Kleinere Mahlzeiten in kürzeren Abständen.</li></ul></details>` +
    `<details class="disc"><summary>Die Waage entscheidet</summary><p>Steigt das Wochenmittel zwei Wochen lang um weniger als 150 g, kommt ein Snack dazu. Steigt es um mehr als 350 g, fällt einer weg.</p></details></div>`);
  return h;
}

/* ================= Fortschritt ================= */
function chartSvg(cw) {
  const maxW = Math.max(12, Math.min(24, Math.ceil((cw + 1) / 4) * 4));
  const means = [];
  for (let w = 1; w <= Math.min(cw, maxW); w++) { const m = weekStats(w).kg; if (m !== null) means.push([w - 0.5, m]); }
  const W = 349, H = 232, x0 = 34, x1 = 337, y0 = 14, yb = 192;
  const lo = Math.floor(Math.min(S.startKg, ...means.map(m => m[1]))) - 1, hi = Math.max(lo + 8, Math.ceil(Math.max(S.goal2, ...means.map(m => m[1]))) + 1), step = hi - lo > 12 ? 4 : 2;
  const X = w => x0 + w / maxW * (x1 - x0), Y = v => yb - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (yb - y0);
  let g = '';
  for (let v = lo + 1; v < hi; v += step) g += `<path d="M${x0} ${Y(v)}H${x1}" stroke="var(--line)"/><text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  for (let w = 0; w <= maxW; w += 4) g += `<text x="${X(w)}" y="${yb + 17}" text-anchor="middle">${w}</text>`;
  g += `<text x="${x1}" y="${yb + 33}" text-anchor="end">Woche</text><text x="${x0 - 6}" y="${y0 - 2}" text-anchor="end">kg</text>`;
  g += `<path d="M${X(0)} ${Y(S.startKg)}L${X(maxW)} ${Y(S.startKg * (1 + 0.0025 * maxW))}L${X(maxW)} ${Y(S.startKg * (1 + 0.005 * maxW))}Z" class="corr"/>`;
  [S.goal1, S.goal2].forEach(v => { if (v !== null && v > lo && v < hi) g += `<path d="M${x0} ${Y(v)}H${x1}" stroke="var(--ink2)" stroke-dasharray="4 4"/><text x="${x0 + 4}" y="${Y(v) - 5}" style="fill:var(--ink);font-weight:600">Ziel ${fmtG(v)} kg</text>`; });
  const pts = [[0, S.startKg]].concat(means);
  g += `<polyline points="${pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"/>`;
  pts.forEach((p, j) => { g += `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="${j === pts.length - 1 ? 5.5 : 3.5}" fill="var(--kraft-t)" stroke="var(--card)" stroke-width="2"/>`; });
  const lastP = pts[pts.length - 1];
  g += `<text x="${Math.min(x1 - 30, X(lastP[0]) + 9)}" y="${Y(lastP[1]) + 17}" style="fill:var(--ink);font-weight:600">${fmtKg(lastP[1])} kg</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewicht pro Woche im Zielkorridor">${g}</svg>`;
}
function milestones(cw) {
  const end = n => dayMonth(addDays(S.start, 7 * n - 1)), {e1, e2, need} = phases();
  let k14 = 0, w57 = 0, inC = 0, nC = 0;
  for (let w = 1; w <= e1; w++) k14 += weekStats(w).kraft;
  for (let w = e1 + 1; w <= e2; w++) { const x = weekStats(w); if (x.kraft + x.lauf >= 2) w57++; }
  for (let w = e2 + 1; w <= Math.min(cw, 12); w++) {
    const a = weekStats(w).kg, b = weekStats(w - 1).kg;
    if (a === null || b === null) continue;
    nC++; if (a - b >= 0.15 && a - b <= 0.35) inC++;
  }
  const rows = [
    [`Einstieg, Wochen 1–${e1}`, end(e1), `Voller Wochenplan, erst 2, dann 3 Sätze. Prüfstein: ${need} von ${e1 * 3} Krafteinheiten.`, k14 + ' von ' + need, k14 >= need, 1],
    [`Prüfungen, Wochen ${e1 + 1}–${e2}`, end(e2), 'Kurzprogramm erlaubt. Prüfstein: jede Woche mindestens 2 Einheiten.', cw >= e1 + 1 ? w57 + ' von 3' : '', w57 >= 3, e1 + 1],
    [`Aufbau, Wochen ${e2 + 1}–12`, end(12), '3–4 Sätze, Intervalle 4 × 4 Minuten. Prüfstein: Wochenmittel im Korridor.', nC ? inC + ' von ' + nC : '', nC >= 3 && inC === nC, e2 + 1]
  ];
  if (S.test) rows.unshift(['Testwoche', end(0), 'Übungen und Gewichte finden, einkaufen, vorkochen. Zählt noch nicht.', '', cw > 0, 0]);
  return rows.map(r => `<div class="row${cw < r[5] ? ' off' : ''}">${tick(r[4])}<span class="rt"><b>${r[0]}</b><small>Bis ${r[1]}. ${r[2]}</small></span><span class="r num">${r[3]}</span></div>`).join('');
}
function secFotos(cw) {
  if (!PH.ready) return sec('Fotos', 'eins pro Woche', `<p class="note" style="margin-top:0">Auf diesem Gerät lassen sich gerade keine Fotos speichern.</p>`);
  const L = PH.list, wk = id => wkName(Math.max(firstWeek(), weekNo(id)));
  let b = '';
  if (L.length >= 2) {
    const a = L[0], z = L[L.length - 1];
    b += `<div class="cmp"><figure><img src="${esc(PH.url(a))}" alt="Erstes Foto"><figcaption>${wk(a.id)}, ${shortDate(a.id)}</figcaption></figure><figure><img src="${esc(PH.url(z))}" alt="Neuestes Foto"><figcaption>${wk(z.id)}, ${shortDate(z.id)}</figcaption></figure></div>`;
  }
  if (L.length) b += `<div class="pgrid">${L.slice().reverse().map(p => `<button class="pthumb" data-a="phopen" data-id="${p.id}" aria-label="Foto vom ${shortDate(p.id)}"><img src="${esc(PH.url(p))}" alt=""><span>${shortDate(p.id)}</span></button>`).join('')}</div>`;
  b += `<div class="pad"${L.length ? '' : ' style="padding-top:0"'}><button class="btn soft" data-a="phadd">${PH.inWeek(cw) ? 'Weiteres Foto aufnehmen' : 'Wochenfoto aufnehmen'}</button></div>` +
    `<p class="foot">Immer gleich: sonntags morgens, gleicher Ort, gleiches Licht, gleiche Haltung. Die Fotos bleiben nur auf diesem Gerät und werden nirgends hochgeladen.</p>`;
  return sec('Fotos', L.length ? L.length + (L.length === 1 ? ' Foto' : ' Fotos') : 'eins pro Woche', b);
}
function vFortschritt() {
  const k = todayKey(), cw = curWeek(), begin = weekStartKey(firstWeek());
  let kraft = 0, lauf = 0, st = 0, full = 0, cur = null, curW = 0;
  Object.keys(S.days).forEach(x => { const d = S.days[x]; if (d.k && d.k.u !== 'mini') kraft++; if (d.r) lauf++; if (d.st) st++; });
  for (let w = firstWeek(); w <= cw; w++) { const s = weekStats(w); if (s.kraft >= 3 && s.lauf >= 2) full++; if (s.kg !== null) { cur = s.kg; curW = w; } }
  const delta = cur === null ? 0 : cur - S.startKg, sign = delta < -0.04 ? '−' : '+';
  const span = Math.max(0.5, S.goal2 - S.startKg), pos = v => Math.max(0, Math.min(100, (v - S.startKg) / span * 100));
  const left = cur === null ? '' : (cur >= S.goal2 ? ' Ziel erreicht.' : ` Noch ${fmtKg(S.goal2 - cur)} kg bis ${fmtG(S.goal2)} kg.`);
  let h = head('Fortschritt', 'seit ' + dayMonth(begin), `<span class="pill">${wkName(cw)}</span>`);
  h += `<section class="plus"><div class="plus-n">${sign}${fmtKg(Math.abs(delta))}<small>kg</small></div>` +
    `<p>${cur === null ? 'Noch kein Gewicht eingetragen. Start: ' + fmtKg(S.startKg) + ' kg.' : `Start ${fmtKg(S.startKg)} kg, Wochenmittel ${curW === 0 ? 'der Testwoche' : 'in Woche ' + curW}: ${fmtKg(cur)} kg.`}${left}</p>` +
    `<div class="goalbar"><i style="width:${pos(S.startKg + delta).toFixed(1)}%"></i>${S.goal1 === null ? '' : `<s style="left:${pos(S.goal1).toFixed(1)}%"></s>`}<s style="left:calc(100% - 2.5px)"></s>` +
    `<em class="beg" style="left:0">Start</em>${S.goal1 === null ? '' : `<em style="left:${pos(S.goal1).toFixed(1)}%">${fmtG(S.goal1)} kg</em>`}<em class="end" style="left:100%">${fmtG(S.goal2)} kg</em></div></section>`;
  h += sec('Gewicht', 'Wochenmittel im Zielkorridor', `<div class="chart">${chartSvg(cw)}</div><p class="foot">Die Fläche ist der Korridor von 0,25 bis 0,5 % pro Woche. Jeder Punkt ist ein Wochenmittel. Liegt er darin, stimmt das Essen.</p>`);
  h += secFotos(cw);
  h += sec('Zwölf Wochen', cw === 0 ? 'ab ' + dayMonth(S.start) : (cw <= 12 ? 'Woche ' + cw + ' von 12' : 'geschafft, Woche ' + cw), `<div class="tl">` +
    Array.from({length: 12}, (_, j) => `<i class="${j + 1 < cw ? 'past' : (j + 1 === cw ? 'now' : '')}${j === phases().e1 || j === phases().e2 ? ' cut' : ''}"></i>`).join('') + `</div><div class="group">${milestones(cw)}</div>`);
  h += sec('Bisher', 'seit ' + shortDate(begin), `<div class="stats"><div class="stat"><b>${kraft}</b><span>Kraft</span></div><div class="stat"><b>${lauf}</b><span>Läufe</span></div><div class="stat"><b>${st}</b><span>Dehn-Tage</span></div><div class="stat"><b>${full}</b><span>volle Wochen</span></div></div>`);
  let tests = `<div class="group"><div class="row field"><label class="rt" for="t-reach"><b>Finger-Boden-Abstand</b></label><input id="t-reach" type="text" inputmode="decimal" autocomplete="off"><span class="unit">cm</span><span></span></div>` +
    `<div class="row field"><label class="rt" for="t-pu"><b>Liegestütze am Stück</b></label><input id="t-pu" type="text" inputmode="numeric" autocomplete="off"><span class="unit">Stück</span><span></span></div></div>` +
    `<div class="pad"><button class="btn soft" data-a="test">Test speichern</button></div>`;
  if (S.tests.length) {
    tests += `<div class="group" style="margin-top:12px"><table class="t"><tr><th>Datum</th><th>Abstand</th><th>Liegestütze</th></tr>` +
      S.tests.slice().reverse().slice(0, 6).map(t => `<tr><td>${isKey(t.d) ? shortDate(t.d) : ''}</td><td>${typeof t.reach === 'number' ? nf1.format(t.reach) + ' cm' : ''}</td><td>${typeof t.pu === 'number' ? Math.round(t.pu) : ''}</td></tr>`).join('') + `</table></div>`;
  }
  h += sec('Tests', 'alle 4 Wochen', tests);
  const kgRow = (k, label, v) => `<div class="row field"><label class="rt" for="f-${k}"><b>${label}</b></label><input id="f-${k}" type="text" inputmode="decimal" autocomplete="off" value="${v === null ? '' : fmtKg(v)}"><span class="unit">kg</span><button class="btn mini" data-a="setkg" data-k="${k}">Speichern</button></div>`;
  h += sec('Daten', '', `<div class="group">${kgRow('startKg', 'Startgewicht', S.startKg)}${kgRow('goal1', 'Zwischenziel', S.goal1)}${kgRow('goal2', 'Ziel', S.goal2)}` +
    `<div class="row field" style="grid-template-columns:1fr auto"><label class="rt" for="startdate"><b>Start von Woche 1</b><small>${S.test ? 'Immer ein Montag. Die Woche davor ist Testwoche.' : 'Woche 1 beginnt am Montag der gewählten Woche.'}</small></label><input id="startdate" type="date" value="${S.start}"></div>` +
    (!S.test && weekNo(k) === 1 ? `<button class="row plain" data-a="testweek"><span class="rt"><b>Diese Woche als Testwoche zählen</b><small>Woche 1 von 12 beginnt dann am nächsten Montag.</small></span><span class="chev"></span></button>` : '') +
    (S.test && weekNo(k) === 0 ? `<button class="row plain" data-a="testoff"><span class="rt"><b>Testwoche beenden</b><small>Dann zählt schon diese Woche als Woche 1 von 12.</small></span><span class="chev"></span></button>` : '') +
    `<div class="row plain"><label class="rt" for="sound"><b>Signalton bei Timern</b><small>Nur bei eingeschaltetem Bildschirm und wenn das iPhone nicht stumm ist.</small></label><input class="sw" id="sound" type="checkbox" data-c="sound"${S.sound ? ' checked' : ''}></div>` +
    `<button class="row plain" data-a="backup"><span class="rt"><b>Sicherung kopieren</b><small>Alle Einträge als Text in die Zwischenablage, ohne Fotos.</small></span><span class="chev"></span></button>` +
    `<button class="row plain" data-a="restore"><span class="rt"><b>Sicherung einspielen</b><small>Ersetzt die Einträge auf diesem Gerät.</small></span><span class="chev"></span></button></div>` +
    `<p class="foot" id="st-text"></p><div class="pad" style="padding-top:4px"><button class="btn ghost" data-a="reset">Alle Einträge löschen</button></div>`);
  return h;
}

/* ================= Detailansichten: Übung, Rezept, Foto, Sicherung ================= */
const clearToasts = () => document.querySelectorAll('.toast').forEach(t => t.remove());
function openDetail(html, cls) {
  const el = $('#detail');
  clearToasts();
  el.className = 'ov ' + (cls || '');
  el.innerHTML = html;
  el.hidden = false;
  const x = el.querySelector('.x');
  if (x) x.focus({preventScroll: true});
  kick();
}
function closeDetail() {
  const el = $('#detail');
  el.hidden = true; el.innerHTML = '';
  if (UI.stale && $('#ov').hidden) render();
  applyUpdate();
}
const dtTop = (title, sub) => `<div class="ov-top"><div><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div><button class="x" data-a="dtx" aria-label="Schließen">${X_ICON}</button></div>`;
function dtEx(id) {
  const ex = EX[id], stx = STRETCH.find(s => s.id === id), o = ex || stx;
  if (!o) return;
  const w = S.set ? curWeek() : 1, kind = ex ? 'k-kraft' : 'k-dehnen';
  const names = ['Ausgangsposition', 'Bewegung', 'Endposition'];
  const box = figBox(id), wide = box[2] / box[3] > 1.2;
  if (wide && box[2] < 100) { box[0] -= (100 - box[2]) / 2; box[2] = 100; }
  if (!wide && box[3] < 84) { box[1] -= 84 - box[3]; box[3] = 84; }
  const frames = o.st.map((t, j) => `<div class="fl${wide ? ' wide' : ''}"><span class="tile">${figFrame(id, j, box, 'Bild ' + (j + 1) + ': ' + names[j])}</span><div><b>${j + 1}. ${names[j]}</b><p>${t}</p></div></div>`).join('');
  let lead;
  if (ex) {
    const idx = Math.max(0, UNITS.A.indexOf(id), UNITS.B.indexOf(id));
    lead = `${setsFor(w, idx)} × ${/^\d/.test(ex.reps) ? ex.reps + ' Wiederholungen' : ex.reps}${ex.per ? ' ' + ex.per : ''}. Trainiert: ${ex.mus}.`;
  } else lead = `${stx.dur}. Spürbarer Zug, kein Schmerz.`;
  const last = ex ? lastSets(id, '9999') : null;
  let h = dtTop('Anleitung', '') + `<div class="dt"><div class="stage">${figSvg(id, true, !ex)}</div><h1>${o.n}</h1><p class="lead">${lead}${last ? ' Zuletzt: ' + setsLine(id, last) + '.' : ''}</p>` +
    `<h3>Ablauf</h3><div class="flow">${frames}` + (ex ? `<div class="fl txt"><div><b>4. Zurück</b><p>${ex.back}</p></div></div>` : `<div class="fl txt"><div><b>4. ${stx.end[0]}</b><p>${stx.end[1]}</p></div></div>`) + `</div>` +
    `<h3>Darauf achten</h3><ul class="bl">${o.tips.map(t => `<li>${t}</li>`).join('')}</ul>` +
    `<h3>Häufige Fehler</h3><ul class="bl">${o.errs.map(t => `<li>${t}</li>`).join('')}</ul>`;
  if (ex) h += `<h3>Leichter und schwerer</h3><ul class="bl"><li>Leichter: ${ex.easy}</li><li>Schwerer: ${ex.hard}</li></ul>`;
  h += `<div class="pad" style="padding-top:20px"><a class="btn soft" href="https://www.youtube.com/results?search_query=${encodeURIComponent(o.yt)}" target="_blank" rel="noopener noreferrer">Videos dazu auf YouTube suchen</a></div>` +
    `<p class="foot">Die Videosuche öffnet YouTube. Die Bilder hier zeigen die Bewegung vereinfacht von der Seite${id === 'press' || id === 'lateral' ? ', bei dieser Übung von vorn' : ''}.</p></div>`;
  openDetail(h, kind);
}
function dtRz(id) {
  const r = RZ.find(x => x.id === id);
  if (!r) return;
  openDetail(dtTop('Rezept', '') + `<div class="dt"><h1>${r.n}</h1><p class="lead">${r.port}${r.cat === 'vorrat' ? ', Werte je Portion' : ''}</p>` +
    `<div class="kv"><div><b>${r.time}</b><span>Minuten</span></div><div><b class="num">${r.kcal}</b><span>kcal</span></div><div><b class="num">${r.p} g</b><span>Eiweiß</span></div><div><b style="font-size:13px;line-height:1.25">${r.gear}</b><span>Gerät</span></div></div>` +
    `<h3>Zutaten</h3><ul class="bl">${r.zut.map(z => `<li>${z}</li>`).join('')}</ul><h3>So geht’s</h3><ol class="bl">${r.steps.map(z => `<li>${z}</li>`).join('')}</ol>` +
    (r.tip ? `<p class="note">${r.tip}</p>` : '') + `<p class="foot">Gerundete Richtwerte. Die Packung deines Produkts gilt.</p></div>`, 'k-essen');
}
function dtPh(id) {
  const p = PH.list.find(x => x.id === id);
  if (!p) return;
  const d = rec(id), w = Math.max(firstWeek(), weekNo(id));
  openDetail(dtTop('Foto', longDate(id)) + `<div class="dt"><img class="pview" src="${esc(PH.url(p))}" alt="Foto vom ${shortDate(id)}">` +
    `<p class="lead">${wkName(w)}${typeof d.kg === 'number' ? ', an dem Tag ' + fmtKg(d.kg) + ' kg' : ''}. Das Foto liegt nur in dieser App.</p>` +
    (canSharePhoto(p) ? `<div class="pad" style="padding-top:18px"><button class="btn soft" data-a="phshare" data-id="${id}">In Fotos sichern oder teilen</button></div>` : '') +
    `<div class="pad"><button class="btn ghost" data-a="phdel" data-id="${id}">Dieses Foto löschen</button></div></div>`);
}
function exportText() {
  const days = {};
  Object.keys(S.days).filter(isKey).sort().forEach(k => { const d = cleanDay(S.days[k]); if (Object.keys(d).length > 1) days[k] = d; });
  return JSON.stringify({app: 'plus6', v: 1, start: S.start, test: !!S.test, startKg: S.startKg, goal1: S.goal1, goal2: S.goal2, sound: S.sound, tests: S.tests, shop: S.shop, first: S.first, days});
}
function dtRestore(text) {
  openDetail(dtTop('Sicherung', '') + `<div class="dt"><h1>${text ? 'Sicherung kopieren' : 'Sicherung einspielen'}</h1>` +
    `<p class="lead">${text ? 'Das Kopieren hat nicht geklappt. Markier den Text und kopier ihn von Hand.' : 'Füg den Text deiner Sicherung ein. Er ersetzt die Einträge auf diesem Gerät.'}</p>` +
    `<div style="height:14px"></div><textarea id="bk" spellcheck="false" autocapitalize="off" autocomplete="off"${text ? ' readonly' : ''} aria-label="Text der Sicherung">${text ? esc(text) : ''}</textarea>` +
    (text ? '' : `<div class="pad"><button class="btn" data-a="restoredo">Einspielen</button></div>`) + `</div>`);
}
function restoreFrom(text) {
  let o = null;
  try { o = JSON.parse(text); } catch (e) { o = null; }
  if (!o || o.v !== 1 || !isKey(o.start) || !(o.startKg > 20 && o.startKg < 300) || !o.days || typeof o.days !== 'object') return false;
  const now = Date.now(), days = {};
  Object.keys(o.days).filter(isKey).slice(0, 2000).forEach(k => { const d = cleanDay(o.days[k]); d.ts = now; days[k] = d; });
  Object.keys(S.days).forEach(k => { if (!days[k]) days[k] = {ts: now}; });
  S.days = days;
  S.dirty = Object.keys(days).map(k => 'd-' + k);
  S.live = null;
  editMeta(s => {
    s.start = o.start; s.test = !!o.test; s.startKg = o.startKg; s.set = true; s.sound = o.sound !== false; s.tests = cleanTests(o.tests);
    s.goal2 = okKg(o.goal2) ? o.goal2 : 0; s.goal1 = okKg(o.goal1) ? o.goal1 : (okKg(o.goal2) ? null : undefined);
    fixGoals();
    s.shop = Array.isArray(o.shop) ? o.shop.filter(x => typeof x === 'string').slice(0, 60) : [];
    s.first = Array.isArray(o.first) ? o.first.filter(x => typeof x === 'string').slice(0, 12) : [];
  });
  return true;
}

/* ================= Abfrage, Hinweis, Ton ================= */
function sheet(title, text, actions) {
  const bg = document.createElement('div'), box = document.createElement('div'), h = document.createElement('h2');
  clearToasts();
  bg.className = 'sheet-bg'; box.className = 'sheet'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  h.textContent = title; box.appendChild(h);
  if (text) { const p = document.createElement('p'); p.textContent = text; box.appendChild(p); }
  actions.forEach(a => {
    const b = document.createElement('button');
    b.className = 'btn ' + (a.cls || ''); b.textContent = a.label;
    b.addEventListener('click', () => { bg.remove(); if (a.fn) a.fn(); });
    box.appendChild(b);
  });
  bg.appendChild(box); document.body.appendChild(bg);
  box.querySelector('button').focus();
}
function toast(msg) {
  clearToasts();
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
let AC = null, WL = null;
function audioInit() {
  if (!S.sound) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; }
}
function beep(n) {
  if (!S.sound || !AC) return;
  try {
    const t = AC.currentTime;
    for (let i = 0; i < n; i++) {
      const o = AC.createOscillator(), g = AC.createGain(), a = t + i * 0.3;
      o.frequency.value = 880; o.connect(g); g.connect(AC.destination);
      g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.3, a + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.22);
      o.start(a); o.stop(a + 0.24);
    }
  } catch (e) { /* kein Ton möglich */ }
}
function wake() {
  try {
    const fp = document.featurePolicy || document.permissionsPolicy;
    if (fp && typeof fp.allowsFeature === 'function' && !fp.allowsFeature('screen-wake-lock')) return;
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { WL = l; }, () => {});
  } catch (e) { /* nicht erlaubt */ }
}
function unwake() { try { if (WL) WL.release(); } catch (e) { /* schon frei */ } WL = null; }

/* ================= Geführte Einheiten ================= */
let PL = null, TICK = 0, RAF = 0, lastDraw = 0;
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function animate(ts) {
  RAF = 0;
  const els = document.querySelectorAll('svg.fig-anim');
  if (!els.length) return;
  if (ts - lastDraw > 32) {
    lastDraw = ts;
    els.forEach(el => {
      const per = el.dataset.slow ? 5600 : 2800, ph = (ts % per) / per;
      el.innerHTML = figInner(el.dataset.fig, 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI), false);
    });
  }
  RAF = requestAnimationFrame(animate);
}
function kick() { if (!REDUCED && !RAF) RAF = requestAnimationFrame(animate); }
function openOv() { clearToasts(); $('#ov').hidden = false; clearInterval(TICK); TICK = setInterval(onTick, 250); }
function closeOv() {
  clearInterval(TICK); TICK = 0;
  PL = null; S.live = null; Store.save();
  $('#ov').hidden = true; $('#ov').innerHTML = '';
  unwake(); render(); applyUpdate();
}
function persistLive() { S.live = PL && PL.t === 'kraft' ? JSON.parse(JSON.stringify(PL)) : null; Store.save(); }
const ovHead = (title, sub, pct) => `<div class="ov-top"><div><b>${title}</b><span>${sub}</span></div><button class="x" data-a="plx" aria-label="Schließen">${X_ICON}</button></div><div class="bar"><i style="width:${Math.round(pct)}%"></i></div>`;
function drawPL() {
  if (!PL) return;
  const el = $('#ov');
  el.className = 'ov ' + (PL.t === 'kraft' ? 'k-kraft' : (PL.t === 'st' ? 'k-dehnen' : 'k-lauf'));
  el.innerHTML = PL.t === 'kraft' ? drawKraft() : (PL.t === 'st' ? drawStretch() : drawRun());
  kick();
}
const plSets = idx => (PL.u === 'K' ? 2 : setsFor(PL.w, idx));
const plDone = () => Object.keys(PL.log).reduce((s, id) => s + PL.log[id].length, 0);
const plTotal = () => UNITS[PL.u].reduce((s, id, idx) => s + plSets(idx), 0);

function startWorkout(u, five) {
  if (!UNITS[u]) return;
  const k = todayKey();
  PL = {t: 'kraft', day: k, w: curWeek(), u, five: !!five, i: -1, s: 0, log: {}, restEnd: 0, t0: Date.now(), cur: null};
  audioInit(); wake(); openOv(); persistLive(); drawPL();
}
function curInit() {
  const id = UNITS[PL.u][PL.i], ex = EX[id];
  const prev = (PL.log[id] || []).slice(-1)[0], hist = lastSets(id, PL.day), h = hist && (hist[PL.s] || hist[hist.length - 1]);
  PL.cur = {kg: ex.bw ? 0 : (prev ? prev.kg : (h && typeof h.kg === 'number' ? h.kg : 5)), r: prev ? prev.r : (h && typeof h.r === 'number' ? h.r : ex.lo)};
}
function stopLine(id, w, s, sets) {
  if (tw(w) <= 2) return 'Hör auf, wenn noch 3 bis 4 saubere Wiederholungen möglich wären.';
  if (s === sets - 1 && ['pushup', 'row1', 'row2', 'lateral'].includes(id)) return 'Letzter Satz: bis zur letzten sauberen Wiederholung.';
  return 'Hör auf, wenn noch 1 bis 3 saubere Wiederholungen möglich wären.';
}
function progressHint(id, hist, w) {
  const ex = EX[id];
  if (!hist) return 'Trag ein, was du geschafft hast. Beim nächsten Mal steht es hier.';
  const base = 'Letztes Mal: ' + setsLine(id, hist) + '.';
  if (!ex.hi || tw(w) <= 2) return base;
  if (hist.length >= 2 && hist.every(x => Number(x.r) >= ex.hi)) return base + (ex.bw ? ' Obere Zahl geschafft: heute 3 Sekunden ablassen und oben 1 Sekunde halten.' : ' Obere Zahl geschafft: heute kommt die kleinste Scheibe dazu.');
  return base + ` Ziel: ${ex.hi} in jedem Satz, dann kommt Gewicht dazu.`;
}
function drawKraft() {
  const list = UNITS[PL.u], n = list.length, pct = plDone() / plTotal() * 100;
  const help = id => `<button class="btn ghost" data-a="ex" data-id="${id}">Anleitung ansehen</button>`;
  if (PL.i < 0) {
    return ovHead(UNIT_NAME[PL.u], 'Aufwärmen', 0) + `<div class="stage">${figSvg(list[0], true)}</div><div class="ov-body"><h1>Aufwärmen</h1>` +
      `<ul><li>1 Minute Hampelmänner</li><li>10 Kniebeugen ohne Gewicht</li><li>Armkreisen, 10 vor und 10 zurück</li><li>Ein leichter Satz der ersten Übung: ${EX[list[0]].n}</li></ul>` +
      (PL.five ? `<p class="m">Fünf-Minuten-Regel: Pflicht sind nur das Aufwärmen und der erste Satz. Danach darfst du aufhören.</p>` : '') +
      `</div><div class="ov-foot"><button class="btn" data-a="plnext">Aufgewärmt, los</button>${help(list[0])}</div>`;
  }
  if (PL.i >= n) {
    const min = Math.max(1, Math.round((Date.now() - PL.t0) / 60000));
    return ovHead(UNIT_NAME[PL.u], 'Fertig', 100) + `<div class="ov-body"><h1>Geschafft</h1><p class="m">${min === 1 ? '1 Minute' : min + ' Minuten'}, ${plDone()} Sätze.</p><div style="margin-top:14px">` +
      list.filter(id => PL.log[id]).map(id => `<div class="sumrow"><b>${EX[id].n}</b><span class="num">${setsLine(id, PL.log[id])}</span></div>`).join('') +
      `</div></div><div class="ov-foot"><button class="btn" data-a="plsave">Training speichern</button></div>`;
  }
  const id = list[PL.i], ex = EX[id], sets = plSets(PL.i);
  if (PL.restEnd) {
    return ovHead(UNIT_NAME[PL.u], `Übung ${PL.i + 1} von ${n}`, pct) + `<div class="stage">${figSvg(id)}</div><div class="ov-body"><h1>Pause</h1>` +
      `<div class="big num" id="cd">${mmss((PL.restEnd - Date.now()) / 1000)}</div><p class="m" style="text-align:center">Gleich: ${ex.n}, Satz ${PL.s + 1} von ${sets}</p></div>` +
      `<div class="ov-foot"><button class="btn soft" data-a="plskip">Pause überspringen</button></div>`;
  }
  if (!PL.cur) curInit();
  const hist = lastSets(id, PL.day), reps = /^\d/.test(ex.reps) ? ex.reps + ' Wiederholungen' : ex.reps;
  return ovHead(UNIT_NAME[PL.u], `Übung ${PL.i + 1} von ${n}`, pct) + `<div class="stage">${figSvg(id, true)}</div><div class="ov-body"><h1>${ex.n}</h1>` +
    `<p class="k">Satz ${PL.s + 1} von ${sets}: ${reps}${ex.per ? ' ' + ex.per : ''}</p><p class="m">${ex.cue} ${stopLine(id, PL.w, PL.s, sets)}</p>` +
    `<div class="steps"${ex.bw ? ' style="grid-template-columns:1fr"' : ''}>` +
    (ex.bw ? '' : `<div class="stp"><span>Gewicht, ${ex.kg}</span><div class="v"><b id="v-kg">${fmtW(PL.cur.kg)}</b><small> kg</small></div><div class="pm"><button data-a="kgm" aria-label="Weniger Gewicht">−</button><button data-a="kgp" aria-label="Mehr Gewicht">+</button></div></div>`) +
    `<div class="stp"><span>Wiederholungen</span><div class="v"><b id="v-r">${PL.cur.r}</b></div><div class="pm"><button data-a="rm" aria-label="Weniger Wiederholungen">−</button><button data-a="rp" aria-label="Mehr Wiederholungen">+</button></div></div></div>` +
    `<p class="m num" style="margin-top:12px">${progressHint(id, hist, PL.w)}</p>` +
    `</div><div class="ov-foot"><button class="btn" data-a="plset">Satz fertig</button>${help(id)}</div>`;
}
function advance(rest) {
  const list = UNITS[PL.u];
  if (PL.s + 1 < plSets(PL.i)) PL.s++; else { PL.i++; PL.s = 0; }
  PL.cur = null;
  PL.restEnd = PL.i < list.length ? Date.now() + rest * 1000 : 0;
  persistLive(); drawPL();
}
function saveWorkout(asMini) {
  const min = Math.max(1, Math.round((Date.now() - PL.t0) / 60000)), u = asMini ? 'mini' : PL.u, log = PL.log, day = PL.day;
  const old = rec(day).k, keep = asMini && old && old.u !== 'mini';
  if (!keep) edit(day, d => { d.k = {u, sets: log, min}; });
  closeOv();
  toast(keep ? 'Die volle Einheit von heute bleibt eingetragen' : (asMini ? 'Anfang gespeichert' : 'Training gespeichert'));
}

/* Dehnen und Lauf laufen gegen die Uhr, damit ein gesperrter Bildschirm nichts verschiebt. */
const seqNow = () => PL.pausedAt || Date.now();
function seqPos() {
  let e = Math.max(0, (seqNow() - PL.base) / 1000);
  for (let i = 0; i < PL.durs.length; i++) { if (e < PL.durs[i]) return {i, left: PL.durs[i] - e}; e -= PL.durs[i]; }
  return {i: PL.durs.length, left: 0};
}
const seqRest = pos => pos.left + PL.durs.slice(pos.i + 1).reduce((s, x) => s + x, 0);
const seqTotal = () => PL.durs.reduce((s, x) => s + x, 0);
function seqResume() { if (PL.pausedAt) { PL.base += Date.now() - PL.pausedAt; PL.pausedAt = 0; } }

function startStretch() {
  PL = {t: 'st', day: todayKey(), i: 0, durs: STRETCH_PARTS.map(() => 60), base: Date.now(), pausedAt: 0};
  audioInit(); wake(); openOv(); drawPL();
}
function drawStretch() {
  const part = STRETCH_PARTS[PL.i], n = STRETCH_PARTS.length, pos = seqPos();
  return ovHead('Dehnen', `Teil ${PL.i + 1} von ${n}`, (1 - seqRest(pos) / seqTotal()) * 100) + `<div class="stage">${figSvg(part.s.id, true, true)}</div><div class="ov-body"><h1>${part.s.n}</h1>` +
    `<p class="k">${part.p}</p><p class="m">${part.s.how}</p><div class="big num" id="cd">${mmss(pos.left)}</div><p class="m" style="text-align:center">Spürbarer Zug, kein Schmerz.</p></div>` +
    `<div class="ov-foot"><div class="two" style="margin:0"><button class="btn soft" data-a="pause">${PL.pausedAt ? 'Weiter' : 'Pause'}</button><button class="btn soft" data-a="skip">Überspringen</button></div>` +
    `<button class="btn ghost" data-a="ex" data-id="${part.s.id}">Anleitung ansehen</button></div>`;
}
function startRun(kind) {
  const k = todayKey(), w = curWeek(), segs = runSegs(kind, w);
  PL = {t: 'run', kind, day: k, w, segs, i: 0, durs: segs.map(x => x[1]), base: Date.now(), pausedAt: 0, t0: Date.now()};
  audioInit(); wake(); openOv(); drawPL();
}
function drawRun() {
  const seg = PL.segs[PL.i], n = PL.segs.length, next = PL.segs[PL.i + 1], pos = seqPos(), rest = seqRest(pos);
  return ovHead(runName(PL.kind), `Abschnitt ${PL.i + 1} von ${n}`, (1 - rest / seqTotal()) * 100) +
    `<div class="stage slim">${trackHtml(PL.segs, PL.i)}</div><div class="ov-body mid"><h1 style="font-size:54px;text-align:center">${seg[0]}</h1>` +
    `<div class="big num" id="cd">${mmss(pos.left)}</div><p class="m" style="text-align:center">${next ? 'Danach: ' + next[0] + ', ' + mmss(next[1]) + ' min' : 'Danach ist Schluss.'}</p>` +
    `<p class="m num" style="text-align:center" id="tot">Noch ${mmss(rest)} min insgesamt</p></div>` +
    `<div class="ov-foot"><div class="two" style="margin:0"><button class="btn soft" data-a="pause">${PL.pausedAt ? 'Weiter' : 'Pause'}</button><button class="btn soft" data-a="skip">Überspringen</button></div><button class="btn ghost" data-a="runend">Lauf beenden und speichern</button></div>`;
}
function saveRun() {
  const kind = PL.kind, day = PL.day, plan = Math.round(seqTotal() / 60);
  const min = Math.max(1, Math.min(plan, Math.round((Date.now() - PL.t0) / 60000)));
  edit(day, d => { d.r = {type: kind, min}; });
  closeOv(); toast('Lauf gespeichert');
}
function seqDone() {
  if (PL.t === 'run') { saveRun(); return; }
  const day = PL.day;
  edit(day, d => { d.st = true; });
  closeOv(); toast('10 Minuten gedehnt');
}
function onTick() {
  if (!PL) return;
  const cd = $('#cd');
  if (PL.t === 'kraft') {
    if (!PL.restEnd) return;
    const rem = (PL.restEnd - Date.now()) / 1000;
    if (rem <= 0) { PL.restEnd = 0; beep(2); persistLive(); drawPL(); } else if (cd) cd.textContent = mmss(rem);
    return;
  }
  const pos = seqPos();
  if (pos.i >= PL.durs.length) { beep(3); seqDone(); return; }
  if (pos.i !== PL.i) { PL.i = pos.i; beep(PL.t === 'run' && PL.segs[pos.i][2] ? 2 : 1); drawPL(); return; }
  if (cd) cd.textContent = mmss(pos.left);
  const tot = $('#tot');
  if (tot) tot.textContent = 'Noch ' + mmss(seqRest(pos)) + ' min insgesamt';
}

/* ================= Feedback von Claude (nur in Claude verfügbar) ================= */
function coachPrompt(w) {
  const st = weekStats(w), prev = w > firstWeek() ? weekStats(w - 1).kg : S.startKg;
  return 'Du bist Trainingsbegleiter in einer Fitness-App. Antworte auf Deutsch, in du-Form, in höchstens 90 Wörtern, als Fließtext ohne Aufzählung und ohne Emojis. ' +
    'Sei konkret und ehrlich: erst, was gut lief, dann genau eine Sache für die nächste Woche. Kein medizinischer Rat.\n\n' +
    'Plan: 3 Krafteinheiten mit Kurzhanteln, 2 Läufe, täglich 10 Minuten Dehnen. Ziel: plus 150 bis 350 g Körpergewicht pro Woche bei rund 3.000 kcal und mindestens 110 g Eiweiß am Tag. ' +
    'Regeln: nie zweimal hintereinander aussetzen; an vollen Tagen zählt ein 20-Minuten-Kurzprogramm; steigt das Gewicht zwei Wochen zu langsam, kommt ein Snack dazu.\n\n' +
    `Daten ${w === 0 ? 'der Testwoche vor dem eigentlichen Start (sie zählt noch nicht, der Essensplan gilt erst danach)' : 'der Woche ' + w + ' (Abschnitt ' + phaseOf(w) + ')'}: Kraft ${st.kraft} von 3, zusätzlich ${st.mini} Mal nur angefangen (Fünf-Minuten-Regel), Läufe ${st.lauf} von 2, Dehnen an ${st.st} von 7 Tagen, ` +
    `${w === 0 ? '' : 'Essens-Soll an ' + st.meals + ' von 7 Tagen erfüllt, '}Wochenmittel Gewicht ${st.kg === null ? 'nicht gemessen' : fmtKg(st.kg) + ' kg aus ' + st.n + ' Messungen'}, ` +
    `Vorwoche ${prev === null ? 'nicht gemessen' : fmtKg(prev) + ' kg'}, Startgewicht ${fmtKg(S.startKg)} kg.`;
}
async function coach(btn) {
  const w = UI.week === null ? curWeek() : UI.week;
  const show = t => { UI.coach = {w, text: t}; const out = $('#coach-out'); if (out) { out.hidden = false; out.textContent = t; } };
  btn.disabled = true;
  show('Claude schaut sich deine Woche an …');
  try {
    const sample = await window.claude.use('sample');
    if (!sample) throw {code: 'not_granted'};
    const res = await sample(coachPrompt(w), {onText: x => { if (x && x.text) show(x.text); }});
    if (res && res.text) show(res.text);
  } catch (e) {
    const code = e && e.code;
    if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(code)) { CAN.sample = false; UI.coach = null; render(); return; }
    if (code === 'cancelled') { UI.coach = null; render(); return; }
    show(code === 'rate_limited' ? 'Gerade zu viele Anfragen. Versuch es in ein paar Minuten noch einmal.'
      : (code === 'session_expired' ? 'Bitte melde dich neu an und versuch es dann noch einmal.' : 'Das Feedback ist gerade nicht erreichbar. Versuch es später noch einmal.'));
  }
  btn.disabled = false;
}

/* ================= Bedienung ================= */
const ACT = {
  onb: () => {
    const v = num($('#onb-kg').value), raw = $('#onb-goal').value.trim(), g = raw ? num(raw) : null;
    if (v === null || v < 30 || v > 200) { toast('Bitte dein Gewicht in kg eintragen, zum Beispiel 70,5'); return; }
    if (raw && (g === null || g <= v || g > v + 40)) { toast('Das Ziel muss über deinem Gewicht liegen'); return; }
    const k = todayKey(), monday = addDays(k, -dow(k)), test = !!UI.onbTest;
    editMeta(s => { s.startKg = round1(v); s.goal2 = g === null ? 0 : round1(g); s.goal1 = undefined; fixGoals(); s.start = test ? addDays(monday, 7) : monday; s.test = test; s.set = true; });
    edit(k, d => { d.kg = round1(v); });
    UI.tab = 'heute'; render();
  },
  go: el => startWorkout(el.dataset.u, false),
  go5: el => startWorkout(el.dataset.u, true),
  resume: () => { if (!liveToday()) { render(); return; } PL = JSON.parse(JSON.stringify(S.live)); audioInit(); wake(); openOv(); drawPL(); },
  run: el => startRun(el.dataset.kind === 'lauf' ? 'lauf' : 'intervalle'),
  rundone: el => { const kind = el.dataset.kind === 'lauf' ? 'lauf' : 'intervalle'; edit(todayKey(), d => { d.r = {type: kind}; }); render(); toast('Lauf eingetragen'); },
  stretch: () => startStretch(),
  sttoggle: () => { edit(todayKey(), d => { d.st = !d.st; }); render(); },
  meal: el => { const id = el.dataset.id; edit(todayKey(), d => { const m = Array.isArray(d.m) ? d.m.slice() : []; const j = m.indexOf(id); if (j < 0) m.push(id); else m.splice(j, 1); d.m = m; }); render(); },
  kg: () => {
    const v = num($('#kg').value);
    if (v === null || v < 30 || v > 200) { toast('Bitte ein Gewicht in kg eintragen, zum Beispiel 70,5'); return; }
    edit(todayKey(), d => { d.kg = Math.round(v * 10) / 10; }); render(); toast(fmtKg(v) + ' kg gespeichert');
  },
  wk: el => { const cw = curWeek(); UI.week = Math.max(firstWeek(), (UI.week === null ? cw : UI.week) + Number(el.dataset.d)); render(); },
  tglk: el => {
    const k = el.dataset.k, u = el.dataset.u, cur = rec(k).k;
    const flip = () => { edit(k, d => { if (d.k) delete d.k; else d.k = {u, manual: 1}; }); render(); };
    if (cur && cur.sets && Object.keys(cur.sets).length) {
      sheet('Eintrag entfernen?', 'Die notierten Sätze dieser Einheit gehen dabei verloren.', [{label: 'Behalten', cls: ''}, {label: 'Eintrag entfernen', cls: 'soft', fn: flip}]);
    } else flip();
  },
  tglr: el => { const k = el.dataset.k, kind = el.dataset.kind; edit(k, d => { if (d.r) delete d.r; else d.r = {type: kind}; }); render(); },
  seg: el => { UI.unit = el.dataset.u; render(); },
  first: el => { const id = el.dataset.id; editMeta(s => { const j = s.first.indexOf(id); if (j < 0) s.first.push(id); else s.first.splice(j, 1); }); render(); },
  shop: el => { const n = SHOP[Number(el.dataset.i)]; editMeta(s => { const j = s.shop.indexOf(n); if (j < 0) s.shop.push(n); else s.shop.splice(j, 1); }); render(); },
  shopclear: () => { editMeta(s => { s.shop = []; }); render(); },
  test: () => {
    const reach = num($('#t-reach').value), pu = num($('#t-pu').value);
    if (reach === null && pu === null) { toast('Trag mindestens einen Wert ein'); return; }
    editMeta(s => { s.tests.push({d: todayKey(), reach: reach === null ? null : Math.round(reach * 10) / 10, pu: pu === null ? null : Math.round(pu)}); });
    render(); toast('Test gespeichert');
  },
  setkg: el => {
    const k = el.dataset.k, raw = $('#f-' + k).value.trim(), v = num(raw);
    if (k === 'goal1' && !raw) { editMeta(s => { s.goal1 = null; }); render(); toast('Zwischenziel entfernt'); return; }
    if (v === null || v < 30 || v > 240) { toast('Bitte ein Gewicht in kg eintragen'); return; }
    const x = round1(v);
    if (k === 'goal2' && x <= S.startKg) { toast('Das Ziel muss über dem Startgewicht liegen'); return; }
    if (k === 'goal1' && (x <= S.startKg || x >= S.goal2)) { toast('Das Zwischenziel liegt zwischen Start und Ziel'); return; }
    if (k === 'startKg' && x >= S.goal2) { toast('Das Startgewicht muss unter dem Ziel liegen'); return; }
    if (!['startKg', 'goal1', 'goal2'].includes(k)) return;
    editMeta(s => { s[k] = x; fixGoals(); }); render();
    toast({startKg: 'Startgewicht', goal1: 'Zwischenziel', goal2: 'Ziel'}[k] + ' gespeichert');
  },
  adopt: () => {
    const st = weekStats(firstWeek());
    if (st.kg === null) return;
    const x = round1(st.kg);
    if (x >= S.goal2) { toast('Das Wochenmittel liegt schon über dem Ziel'); return; }
    editMeta(s => { s.startKg = x; fixGoals(); }); render(); toast('Startgewicht: ' + fmtKg(x) + ' kg');
  },
  startnow: () => { const k = todayKey(); editMeta(s => { s.start = addDays(k, -dow(k)); s.test = false; }); UI.week = null; render(); },
  /* Macht die laufende Woche zur Testwoche. Die Trainingswoche bleibt dabei dieselbe, nur die Zählung der zwölf Wochen rückt um eine Woche. */
  testweek: () => {
    const w = weekNo(todayKey());
    if (S.test || (w !== 1 && w !== 0)) return;
    const next = w === 1 ? addDays(S.start, 7) : S.start;
    sheet('Diese Woche als Testwoche zählen?', `Training und Einträge bleiben. Woche 1 von 12 beginnt dann am ${longDate(next)}, der Essensplan auch.`, [
      {label: 'Als Testwoche zählen', cls: '', fn: () => { editMeta(s => { s.start = next; s.test = true; }); UI.week = null; render(); toast('Testwoche. Woche 1 beginnt am ' + dayMonth(next) + '.'); }},
      {label: 'Abbrechen', cls: 'ghost'}
    ]);
  },
  testoff: () => {
    if (!S.test || weekNo(todayKey()) !== 0) return;
    sheet('Testwoche beenden?', 'Dann zählt schon diese Woche als Woche 1 von 12, mit Essensplan.', [
      {label: 'Testwoche behalten', cls: ''},
      {label: 'Diese Woche ist Woche 1', cls: 'soft', fn: () => { editMeta(s => { s.start = addDays(s.start, -7); s.test = false; }); UI.week = null; render(); toast('Diese Woche zählt als Woche 1.'); }}
    ]);
  },
  onbmode: el => {
    UI.onbTest = el.dataset.v === '1';
    document.querySelectorAll('[data-a="onbmode"]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === '1') === UI.onbTest)));
    const h = $('#onb-mode-h');
    if (h) h.textContent = onbModeText();
  },
  reset: () => sheet('Alle Einträge löschen?', 'Training, Gewicht, Mahlzeiten und Tests werden entfernt. Fotos bleiben. Das lässt sich nicht rückgängig machen.', [
    {label: 'Behalten', cls: ''},
    {label: 'Alles löschen', cls: 'soft', fn: () => {
      Object.keys(S.days).forEach(k => { S.days[k] = {ts: Date.now()}; if (!S.dirty.includes('d-' + k)) S.dirty.push('d-' + k); });
      editMeta(s => { s.tests = []; s.shop = []; s.first = []; });
      render(); toast('Einträge gelöscht');
    }}
  ]),
  backup: () => {
    const text = exportText();
    const fail = () => dtRestore(text);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast('Sicherung kopiert. Füg sie in eine Notiz ein.'), fail);
      else fail();
    } catch (e) { fail(); }
  },
  restore: () => dtRestore(''),
  restoredo: () => {
    if (restoreFrom($('#bk').value)) { closeDetail(); UI.tab = 'heute'; render(); toast('Sicherung eingespielt'); }
    else toast('Das ist keine gültige Sicherung');
  },
  ex: el => dtEx(el.dataset.id),
  rz: el => dtRz(el.dataset.id),
  dtx: () => closeDetail(),
  phadd: () => { const inp = $('#ph-in'); inp.value = ''; inp.click(); },
  phopen: el => dtPh(el.dataset.id),
  phshare: el => {
    const p = PH.list.find(x => x.id === el.dataset.id), f = p && photoFile(p);
    if (!f) return;
    try { navigator.share({files: [f]}).catch(e => { if (!e || e.name !== 'AbortError') toast('Teilen ist hier nicht möglich'); }); } catch (e) { toast('Teilen ist hier nicht möglich'); }
  },
  phdel: el => {
    const id = el.dataset.id;
    sheet('Foto löschen?', 'Das Foto vom ' + (isKey(id) ? shortDate(id) : '') + ' wird von diesem Gerät entfernt.', [
      {label: 'Behalten', cls: ''},
      {label: 'Löschen', cls: 'soft', fn: () => { PH.del(id).then(() => { closeDetail(); render(); toast('Foto gelöscht'); }); }}
    ]);
  },
  coach: el => coach(el),
  plx: () => {
    if (!PL) return;
    if (PL.t !== 'kraft') {
      sheet(PL.t === 'st' ? 'Dehnen abbrechen?' : 'Lauf abbrechen?', '', [
        {label: 'Weitermachen', cls: ''},
        PL.t === 'run' ? {label: 'Beenden und speichern', cls: 'soft', fn: saveRun} : {label: 'Als gedehnt eintragen', cls: 'soft', fn: () => { const day = PL.day; edit(day, d => { d.st = true; }); closeOv(); }},
        {label: 'Abbrechen ohne Eintrag', cls: 'ghost', fn: closeOv}
      ]);
      return;
    }
    if (!plDone()) { closeOv(); return; }
    const full = plDone() >= 6;
    sheet('Einheit beenden?', plDone() + (plDone() === 1 ? ' Satz ist notiert.' : ' Sätze sind notiert.') + (full ? '' : ' Ab 6 Sätzen zählt es als volle Einheit, darunter als Anfang.'), [
      {label: 'Weiter trainieren', cls: ''},
      {label: 'Beenden und speichern', cls: 'soft', fn: () => saveWorkout(!full)},
      {label: 'Verwerfen', cls: 'ghost', fn: closeOv}
    ]);
  },
  plnext: () => { PL.i = 0; PL.s = 0; PL.cur = null; persistLive(); drawPL(); },
  kgm: () => { PL.cur.kg = Math.max(0, PL.cur.kg - 0.5); $('#v-kg').textContent = fmtW(PL.cur.kg); },
  kgp: () => { PL.cur.kg = Math.min(60, PL.cur.kg + 0.5); $('#v-kg').textContent = fmtW(PL.cur.kg); },
  rm: () => { PL.cur.r = Math.max(1, PL.cur.r - 1); $('#v-r').textContent = PL.cur.r; },
  rp: () => { PL.cur.r = Math.min(60, PL.cur.r + 1); $('#v-r').textContent = PL.cur.r; },
  plset: () => {
    const id = UNITS[PL.u][PL.i], rest = EX[id].rest;
    (PL.log[id] = PL.log[id] || []).push({kg: PL.cur.kg, r: PL.cur.r});
    if (PL.five && PL.i === 0 && PL.s === 0) {
      PL.five = false; persistLive();
      sheet('Fünf Minuten geschafft', 'Der Anfang war das Schwerste. Weitermachen oder für heute Schluss?', [
        {label: 'Weitermachen', cls: '', fn: () => advance(rest)},
        {label: 'Für heute Schluss', cls: 'soft', fn: () => saveWorkout(true)}
      ]);
      return;
    }
    advance(rest);
  },
  plskip: () => { PL.restEnd = 0; persistLive(); drawPL(); },
  plsave: () => saveWorkout(false),
  pause: () => { if (PL.pausedAt) seqResume(); else PL.pausedAt = Date.now(); drawPL(); },
  skip: () => { seqResume(); PL.base -= seqPos().left * 1000 + 1; onTick(); },
  runend: () => saveRun()
};
const HOLD = ['kgm', 'kgp', 'rm', 'rp'];
let holdT = 0, holdI = 0, held = false;
function holdStop() { clearTimeout(holdT); clearInterval(holdI); holdT = 0; holdI = 0; }
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-a]');
  held = false;
  if (!el || !HOLD.includes(el.dataset.a)) return;
  const a = el.dataset.a;
  holdStop();
  holdT = setTimeout(() => { held = true; holdI = setInterval(() => { if (PL && PL.cur) ACT[a](); else holdStop(); }, 90); }, 420);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(n => document.addEventListener(n, holdStop, true));
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  if (held && HOLD.includes(el.dataset.a)) { held = false; return; }
  const fn = ACT[el.dataset.a];
  if (fn) fn(el);
});
function go(tab) {
  if (!S.set || !TABS.includes(tab) || tab === UI.tab) return;
  UI.tab = tab;
  if (tab !== 'woche') UI.week = null;
  render();
  $('#view').scrollTop = 0;
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const tab = a.getAttribute('href').slice(1);
  if (tab === UI.tab) { $('#view').scrollTo({top: 0, behavior: REDUCED ? 'auto' : 'smooth'}); return; }
  try { location.hash = tab; } catch (err) { /* die Ansicht wechselt auch ohne Adresse */ }
  go(tab);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.c === 'sound') { const on = t.checked; editMeta(s => { s.sound = on; }); }
  if (t.id === 'ph-in' && t.files && t.files[0]) addPhoto(t.files[0]);
  if (t.id === 'startdate' && isKey(t.value) && t.value > '2020-01-01' && t.value < '2100-01-01') {
    const m = addDays(t.value, -dow(t.value));
    if (m !== S.start) { editMeta(st => { st.start = m; }); UI.week = null; UI.stale = true; toast('Start: ' + longDate(m)); }
  }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target || e.target.tagName !== 'INPUT') return;
  const id = e.target.id;
  if (/^f-(startKg|goal1|goal2)$/.test(id)) { e.preventDefault(); ACT.setkg({dataset: {k: id.slice(2)}}); return; }
  const a = {kg: 'kg', 't-reach': 'test', 't-pu': 'test', 'onb-kg': 'onb', 'onb-goal': 'onb'}[id];
  if (a) { e.preventDefault(); ACT[a](); }
});
document.addEventListener('focusout', () => { if (UI.stale) setTimeout(softRender, 60); });
function onHash() { go(location.hash.slice(1)); }

/* ================= Start ================= */
let dayShown = '';
function boot(data) {
  Store.load();
  const L = S.live;
  if (L && !(L.t === 'kraft' && L.day === todayKey() && UNITS[L.u] && typeof L.i === 'number' && L.log && typeof L.log === 'object' && L.i <= UNITS[L.u].length)) S.live = null;
  const h = location.hash.slice(1);
  UI.tab = TABS.includes(h) ? h : (data && TABS.includes(data.tab) ? data.tab : 'heute');
  dayShown = todayKey();
  render();
  window.addEventListener('hashchange', onHash);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (PL) wake(); onTick(); if (dayShown !== todayKey()) { dayShown = todayKey(); softRender(); } } });
  setInterval(() => { if (dayShown !== todayKey()) { dayShown = todayKey(); softRender(); } }, 60000);
  PH.load().then(() => { if (S.set) softRender(); });
  Store.connect();
  if (window.claude && typeof window.claude.use === 'function') {
    window.claude.use('sample').then(s => { CAN.sample = !!s; if (CAN.sample && UI.tab === 'woche') softRender(); }, () => {});
  }
  if (CFG.standalone) {
    try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) { navigator.serviceWorker.register('sw.js').catch(() => {}); watchUpdates(); } } catch (e) { /* ohne Offline-Betrieb */ }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* nicht verfügbar */ }
  }
}
/* Aktualisierung: Meldet sich ein neuer Service Worker, liegt eine neue Fassung im Netz. Sie wird geladen, sobald nichts offen ist. */
function watchUpdates() {
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }   // erste Übernahme nach der Installation
    UI.fresh = true; applyUpdate();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    applyUpdate();
    navigator.serviceWorker.getRegistration().then(r => { if (r) r.update(); }).catch(() => {});
  });
}
function applyUpdate() {
  if (!UI.fresh || PL || !$('#ov').hidden || !$('#detail').hidden || document.querySelector('.sheet-bg')) return;
  const a = document.activeElement;
  if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.type !== 'checkbox') return;
  UI.fresh = false;
  location.reload();
}
const HOT = window.claude && window.claude.hot;
if (HOT && HOT.snapshot) HOT.snapshot(() => ({tab: UI.tab}));
if (HOT && HOT.ready) HOT.ready(boot); else boot((HOT && HOT.data) || {});
