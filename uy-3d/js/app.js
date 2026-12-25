/* Үй 3D — бағдарламаның басқарыўы: сызылма жүклеў ҳәм таныў, редактор, 3D көринис, панельлер, жойбарларды сақлаў. */
import { blank, sample, topo, uid, OPS, wlen, clampOp, bounds, autoThickness, normalize, faceKey, T_IN } from './plan.js?v=71587e1';
import { detect, toPlan, guessScale } from './detect.js?v=71587e1';
import { Editor } from './editor.js?v=71587e1';
import { House3D } from './house3d.js?v=71587e1';
import { TYPES, NAMES, CATALOG, STYLES, guessTypes, applyStyle, furnish, addItem } from './furnish.js?v=71587e1';
import { WALLS, WALL_GROUPS, BAMBUK, TAYHU, FLOORS, CEILS, swatch } from './tex.js?v=71587e1';
const SUBS = { bambuk: BAMBUK, tayhu: TAYHU }; // панель топарларының ишки бөлимлери
import { DOORS, KITCHEN } from './props.js?v=71587e1';
import { smeta } from './smeta.js?v=71587e1';
import * as Ceil from './ceil.js?v=71587e1';
import { loadMine, addMine, dropMine, stockMap, FAMS } from './mine.js?v=71587e1';
import { cutWalls, stock as cutStock, plan as cutPlan } from './cutmap.js?v=71587e1';
import { stretchOf } from './stretch.js?v=71587e1';
import { MIX, PROFS, MIN_W, isSheet, mixB, faceSpans, zonesOf, cutDefault } from './mix.js?v=71587e1';
import { aiGenerate, aiKey, aiSetKey, aiLeft, nearRatio, puterLoad, puterIn, puterSignIn } from './ai.js?v=71587e1';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toString().replace('.', ',');
const val = s => parseFloat(String(s).replace(',', '.'));
const phone = () => matchMedia('(max-width:860px)').matches;
const OPN = { door: 'Есик', entry: 'Кириў есиги', arch: 'Арка (есиксиз)', window: 'Терезе' };
const KN = { aq: 'Ақ', grafit: 'Графит', jasil: 'Жасыл', agash: 'Ағаш', kok: 'Көк' };

const S = { plan: null, id: null, name: '', step: 'plan', hist: [], hi: -1, selP: null, sel3: null, T: null, bgImg: null, wtab: 'boyaw', sub: { bambuk: 'reyka', tayhu: 'nagis' }, mixT: 'p', mixZ: 0, csub: 'nagis', note: '', view: 'orbit' };
let ed, h3;

/* ---------- сақлаў ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* жабық */ } },
};
const idb = {
  open() { return this.p ||= new Promise((res, rej) => { const q = indexedDB.open('uy3d', 1); q.onupgradeneeded = () => q.result.createObjectStore('bg'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  async run(mode, f) { try { const db = await this.open(); return await new Promise((res, rej) => { const t = db.transaction('bg', mode), r = f(t.objectStore('bg')); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); } catch (e) { return null; } },
  put(id, v) { return this.run('readwrite', s => s.put(v, id)); }, get(id) { return this.run('readonly', s => s.get(id)); }, del(id) { return this.run('readwrite', s => s.delete(id)); },
};
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 500); }
function saveNow() {
  if (!S.plan || !S.id) return;
  if (!LS.set('uy3d.p.' + S.id, S.plan)) return;
  const idx = LS.get('uy3d.idx', []).filter(p => p.id !== S.id);
  let thumb = ''; try { thumb = S.plan.walls.length ? ed.thumb(120) : ''; } catch (e) { /* сүўретсиз */ }
  idx.unshift({ id: S.id, name: S.name, t: Date.now(), thumb, rooms: S.T ? S.T.rooms.length : 0 });
  LS.set('uy3d.idx', idx.slice(0, 30)); LS.set('uy3d.cur', S.id);
}

/* ---------- сызылма өзгергенде ---------- */
const styleOf = () => STYLES[S.plan.style] || STYLES.zaman;
const finOf = type => ({ ...styleOf().def, ...(styleOf()[type] || {}) });
const room = id => S.T.rooms.find(r => r.id === id);
const sigOf = r => r.meta.type + '|' + r.poly.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(';') + (r.meta.hand ? '' : '|' + r.sides.map(s => S.plan.ops.filter(o => o.wall === s.edge.wall.id && o.at > s.edge.s0 && o.at < s.edge.s1).map(o => o.type[0] + o.at.toFixed(1) + o.w.toFixed(1)).join('')).join('/'));

// топология, дийўал қалыңлығы, жаңа бөлмелердиң түри ҳәм қапламасы
function retopo(walls) {
  const P = S.plan;
  if (walls && P.auto) { autoThickness(P); for (const w of P.walls) if (w.tf) w.t = w.tf; }
  S.T = topo(P); guessTypes(P, S.T);
  for (const r of S.T.rooms) if (!r.meta.wall) { const f = finOf(r.meta.type); r.meta.wall = f.w; r.meta.floor = f.f; r.meta.ceil = f.c; }
  const live = new Set(S.T.rooms.map(r => r.id)); P.items = P.items.filter(i => live.has(i.room));
  if (ed) { ed.plan = P; ed.refresh(); }
}
function pushHist() {
  if (ed && ed.bg && S.plan.bg) Object.assign(S.plan.bg, { mpp: ed.bg.mpp, x: ed.bg.x, y: ed.bg.y, a: ed.bg.a });
  const j = JSON.stringify(S.plan); if (S.hist[S.hi] === j) return;
  S.hist.length = S.hi + 1; S.hist.push(j); if (S.hist.length > 60) S.hist.shift(); S.hi = S.hist.length - 1; histUI(); save();
}
function histUI() { $('#undo').disabled = S.hi <= 0; $('#redo').disabled = S.hi >= S.hist.length - 1; }
function travel(d) {
  const i = S.hi + d; if (i < 0 || i >= S.hist.length) return;
  S.hi = i; S.plan = JSON.parse(S.hist[i]); S.selP = null; S.sel3 = null; retopo(false); bindBg(); ed.setPlan(S.plan, false);
  if (S.step === '3d') { h3.select(null, true); h3.setPlan(S.plan, true); roomsUI(); if (S.wm) { S.wm.a = null; S.wm.len = 0; h3.setDraft(null, null); wbar(); } }
  histUI(); save(); panel();
}
// редактордағы ҳәр өзгеристен кейин
function changed(kind) { retopo(kind === 'walls'); ed.draw(); pushHist(); startUI(); panel(); }
// өзгерген бөлмелерге мебельди қайта қойыў
function refurnish(ids, force) {
  const P = S.plan, todo = [];
  for (const r of S.T.rooms) { if (ids && !ids.includes(r.id)) continue; const sg = sigOf(r); if (force || r.meta.sig !== sg) { todo.push(r.id); if (force) delete r.meta.hand; } }
  if (todo.length) {
    const mine = Object.entries(P.faces).filter(([k]) => P.mine && P.mine[k]), mixes = Object.entries(P.mix || {}).filter(([k]) => P.mine && P.mine[k]);
    furnish(P, S.T, todo); for (const [k, v] of mine) { P.faces[k] = v; delete P.mix[k]; } for (const [k, v] of mixes) P.mix[k] = v;
  }
  for (const r of S.T.rooms) r.meta.sig = sigOf(r);
  return todo.length;
}

/* ---------- жойбар ---------- */
function bindBg() { const b = S.plan.bg; ed.bg = b && S.bgImg ? { img: S.bgImg, mpp: b.mpp, x: b.x, y: b.y, a: b.a } : null; $('#bgbox').hidden = !ed.bg; if (ed.bg) $('#bga').value = Math.round(b.a * 100); }
function openPlan(plan, id, name, bgImg) {
  S.plan = plan; S.id = id || uid('p'); S.name = name || 'Жойбар'; S.bgImg = bgImg || null; S.orig = null; S.selP = null; S.sel3 = null; S.hist = []; S.hi = -1; S.note = '';
  plan.faces ||= {}; plan.items ||= []; plan.rooms ||= []; plan.mine ||= {}; plan.mix ||= {};
  retopo(true); bindBg(); ed.setPlan(plan, true); pushHist(); startUI(); panel();
}
async function openStored(id) {
  const plan = LS.get('uy3d.p.' + id), meta = LS.get('uy3d.idx', []).find(p => p.id === id); if (!plan) return false;
  let img = null; if (plan.bg) { const u = await idb.get(id); if (u) img = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; }); }
  openPlan(plan, id, meta && meta.name, img); return true;
}
function startUI() { const none = !S.plan.walls.length && !S.drawing; $('#start').hidden = !none; $('#tools').style.visibility = none ? 'hidden' : ''; hint(); }
function hint() {
  const t = ed.tool, h = { wall: 'Дийўал: басланатуғын ҳәм питетуғын ноқатларды басың. Тамамлаў — еки рет басыў', door: 'Есик қойыў ушын дийўалдың үстине басың', window: 'Терезе қойыў ушын дийўалдың үстине басың', erase: 'Өширетуғын дийўал ямаса есик-терезеге басың', scale: 'Өлшеми белгили еки ноқатты басың (мысалы, дийўалдың еки ушы)' }[t] || '';
  $('#hint').textContent = S.step === 'plan' && !$('#start').hidden ? '' : h;
}

/* ---------- сызылманы жүклеў ҳәм таныў ---------- */
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
async function loadImage(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* төмендеги жол */ }
  return new Promise((res, rej) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = u; });
}
async function loadDrawing(file, opt = {}) {
  if (!file) return;
  if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|bmp|gif|heic)$/i.test(file.name)) { toast('Сүўрет файлын таңлаң (JPG ямаса PNG). PDF болса — скриншот алып жүклең'); return; }
  busy('Сызылма оқылып атыр…'); await frame();
  try {
    const img = await loadImage(file), res = detect(img); let sc = guessScale(res);
    let ext = 0; for (const s of res.segs) ext = Math.max(ext, s.b - s.a);
    if (ext * sc.mpp > 45 || ext * sc.mpp < 2.5) sc = { mpp: 11 / Math.max(50, ext), by: 'size' };
    const plan = blank(), r = toPlan(res, sc.mpp, uid);
    plan.walls = r.walls; plan.ops = r.ops.map(o => ({ ...OPS[o.type], ...o, w: Math.max(0.6, Math.min(o.type === 'window' ? 4 : 1.8, o.w)), auto: true }));
    const [ox, oy] = normalize(plan); plan.bg = { mpp: sc.mpp, x: -ox, y: -oy, a: 0.45 }; plan.by = sc.by;
    // сыртқа шығатуғын есиклер — кириў есиги
    const T = autoThickness(plan); for (const o of plan.ops) if (o.type === 'door') { const e = T.edges.find(e => e.wall.id === o.wall && o.at > e.s0 && o.at < e.s1); if (e && (e.L === null) !== (e.R === null)) Object.assign(o, { type: 'entry', h: OPS.entry.h }); }
    // сызылма емес сүўрет (фото, скриншот): жүдә көп майда «бөлме» шығады — ондайда дийўалсыз, тек фон қалады
    const areas = T.rooms.map(r => r.area).sort((p, q) => p - q), junk = T.rooms.length > 30 || plan.walls.length > 90 || T.rooms.length > 8 && areas[areas.length >> 1] < 1.5;
    if (junk) { plan.walls = []; plan.ops = []; plan.rooms = []; }
    const id = uid('p'); S.drawing = junk || plan.walls.length < 3;
    openPlan(plan, id, opt.name || file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Жойбар', res.canvas); S.orig = opt.orig || null;
    try { idb.put(id, res.canvas.toDataURL('image/jpeg', 0.82)); } catch (e) { /* сүўретсиз де ислейди */ }
    const nd = plan.ops.filter(o => o.type !== 'window').length, nw = plan.ops.length - nd, nr = S.T.rooms.length;
    if (plan.walls.length < 3 || !nr) { S.note = opt.ai ? 'bad2' : 'bad'; setTool('wall'); toast(opt.ai ? 'AI сызылмасынан да бөлмелер танылмады. Және бир рет урынып көриң' : 'Бул сүўреттен бөлмелер танылмады. AI менен сызылмаға айландырып көриң'); }
    else if (opt.ai) { S.note = `AI сызылмасы: <b>${plan.walls.length}</b> дийўал, <b>${nr}</b> бөлме, <b>${nd}</b> есик, <b>${nw}</b> терезе. <b>AI қәте жибериўи мүмкин</b> — бөлмелерди өз сүўретиңиз бенен салыстырып, қураллар менен дүзетиң.`; setTool('select'); toast(`AI сызылмасы таяр: ${nr} бөлме. Тексерип, «3D үй» ге өтиң`); }
    else { S.note = `Табылды: <b>${plan.walls.length}</b> дийўал, <b>${nr}</b> бөлме, <b>${nd}</b> есик, <b>${nw}</b> терезе.`; setTool('select'); toast(`${nr} бөлме табылды. Өлшемин тексериң ҳәм «3D үй» ге өтиң`); }
    panel(); if (phone()) sheet(false);
  } catch (e) { console.error(e); toast('Сүўретти оқыў мүмкин болмады. Басқа сүўрет пенен байқап көриң'); }
  busy();
}

/* ---------- қәдемлер ---------- */
function setStep(s) {
  if (S.wm) wallMode(false);
  if (s === '3d' && (!S.T || !S.T.rooms.length)) { toast('Алды менен жабық бөлме сызың: дийўаллар ушма-уш тутасыўы керек'); return; }
  S.step = s; document.body.dataset.step = s; $$('#steps button').forEach(b => b.classList.toggle('on', b.dataset.step === s));
  if (s === '3d') {
    if (!h3) h3 = new House3D($('#gl'), { onPick: pick3, onDraw, onRoom: () => roomsUI(), onItem: it => { const r = h3.roomAt(it.x, it.y); if (r) { it.room = r.id; r.meta.hand = true; r.meta.sig = sigOf(r); } pushHist(); } });
    const first = !S.plan.done; if (first) { applyStyle(S.plan, S.T, S.plan.style || 'zaman'); S.plan.done = true; }
    const n = refurnish(null, first); if (n || first) pushHist();
    S.sel3 = null; h3.select(null, true); h3.setPlan(S.plan, S.seen === S.id); S.seen = S.id; if (h3.view !== S.view) setView(S.view); roomsUI();
  } else { ed.setPlan(S.plan, false); ed.resize(); ed.fit(); }
  panel(); hint();
}
function setTool(t) { ed.setTool(t); $$('#tools button').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); hint(); }
function setView(v, rid) {
  if (S.wm && v !== 'orbit') wallMode(false);
  S.view = v; h3.setView(v, rid); $$('#viewseg button').forEach(b => b.classList.toggle('on', b.dataset.view === v)); $('#pad').hidden = v !== 'walk'; roomsUI();
  if (v === 'walk' && !S.tipW) { S.tipW = 1; toast('Қараў — сүйреп бурың. Жүриў — полға басың. Дийўалға басың — өзгертиў'); }
}
function roomsUI() {
  if (!h3 || !h3.T) return; const walk = h3.view === 'walk';
  $('#rooms').innerHTML = S.T.rooms.map(r => `<button data-room="${r.id}" class="${walk && h3.room === r.id ? 'on' : ''}">${esc(TYPES[r.meta.type] || 'Бөлме')} · ${num(r.area, 0)} м²</button>`).join('');
}
// құрылыс өзгерди (3D ишинде): қайта қурыў
function rebuild(keepSel) {
  retopo(true); refurnish(); pushHist(); const s = keepSel && S.sel3;
  h3.select(null, true); h3.setPlan(S.plan, true);
  if (s && s.kind === 'wall' && h3.faces.has(s.key)) { h3.select(s, true); S.sel3 = h3.sel; } else if (s && s.kind === 'op' && S.plan.ops.some(o => o.id === s.id)) { h3.select(s, true); S.sel3 = h3.sel; } else S.sel3 = null;
  roomsUI(); panel();
}
/* ---------- 3D ишинде жаңа дийўал қосыў: полда еки ноқат ---------- */
function wallMode(on) {
  if (!h3 || on === !!S.wm) return;
  if (on) { h3.select(null, true); S.sel3 = null; if (h3.view !== 'orbit') setView('orbit'); h3.setSpin(false); $('#spin').classList.remove('on'); if (phone()) sheet(false); }
  S.wm = on ? { a: null, len: 0 } : null; document.body.classList.toggle('wm', on); h3.drawMode(on); wbar(); panel();
}
function wbar() {
  const m = S.wm; $('#wbar').hidden = !m; if (!m) return;
  $('#wbt').innerHTML = m.a ? `<i>2</i><span>Дийўалдың <b>ушын</b> басың${m.len > 0.05 ? ` · <em>${num(m.len)} м</em>` : ''}</span>` : '<i>1</i><span>Полда дийўалдың <b>басын</b> басың</span>';
}
function onDraw(p, tap) {
  const m = S.wm; if (!m) return; ed.plan = S.plan;
  const g = v => Math.round(v / 0.05) * 0.05, s = ed.snap(g(p.x), g(p.y), { tol: phone() ? 0.3 : 0.22, from: m.a || undefined }), L = m.a ? Math.hypot(s.x - m.a.x, s.y - m.a.y) : 0;
  if (!tap) { m.len = L; h3.setDraft(m.a, s); wbar(); return; }
  if (!m.a) { m.a = { x: s.x, y: s.y }; m.len = 0; h3.setDraft(m.a, null); wbar(); return; }
  if (L < 0.3) { toast('Дийўал жүдә қысқа — ушын алысырақ басың'); return; }
  const w = { id: uid('w'), x1: m.a.x, y1: m.a.y, x2: s.x, y2: s.y, t: T_IN };
  S.plan.walls.push(w); wallMode(false); rebuild();
  // жаңа дийўал таңланады: бирден есик қосыў, узынлығын дүзетиў ямаса реңин алмастырыў мүмкин
  for (const e of S.T.edges) { if (e.wall.id !== w.id) continue; const side = e.L ? 'L' : 'R', rid = e.L || e.R, key = faceKey(e.wall, side, rid); if (!h3.faces.has(key)) continue; h3.select({ kind: 'wall', key, wall: w.id, side, room: rid, at: [(w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2] }, true); S.sel3 = h3.sel; break; }
  panel(); toast(`Дийўал қосылды · ${num(L)} м. Кери қайтарыў — жоқарыдағы ↶`);
}
function pick3(sel) {
  if (!sel || !S.sel3 || sel.key !== S.sel3.key) { S.mixT = 'p'; S.mixZ = 0; if (h3 && h3.zact) { h3.zact = 0; if (sel && sel.kind === 'wall' && h3.zlab.has(sel.key)) h3.select(sel, true); } // жаңа дийўал таңланғанда оның ҳәзирги қапламасының топары ашылады
    if (sel && sel.kind === 'wall') { const r = sel.room && room(sel.room), o = WALLS[S.plan.faces[sel.key] || (r ? r.meta.wall : S.plan.out)]; if (o) { S.wtab = o.g; if (SUBS[o.g]) S.sub[o.g] = o.sg; } } }
  S.sel3 = sel; panel(); if (sel && phone()) sheet(true); }

/* ---------- панель ---------- */
let STOCK = stockMap(); // TAYHU 3D складындағы сан (усы браузерде болса)
const swList = (kind, tab, cur, act, filter) => `<div class="sw">${Object.entries(tab).filter(([, o]) => !filter || (typeof filter === 'function' ? filter(o) : o.g === filter)).map(([id, o]) => `<button data-a="${act}" data-id="${id}" class="${cur === id ? 'on' : ''}" title="${esc(o.n)}"><i style="background:${swatch(kind, id)}"></i>${kind === 'wall' && o.g === 'tayhu' && STOCK[o.bam] !== undefined ? `<em class="q${STOCK[o.bam] > 0 ? '' : ' no'}" title="Складта">${num(STOCK[o.bam], 1)}</em>` : ''}${esc(o.n)}</button>`).join('')}</div>`;
const head = (t, sub) => `<div class="head"><button class="back" data-a="back" aria-label="Артқа"><svg viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg></button><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div></div>`;
const field = (label, key, v, unit = 'м', extra = '') => `<label class="field"><span>${label}</span><input inputmode="decimal" data-f="${key}" value="${v}" ${extra}><em>${unit}</em></label>`;
const typeChips = (cur, act) => `<div class="chips">${Object.entries(TYPES).map(([k, n]) => `<button data-a="${act}" data-id="${k}" class="${cur === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;

function panel() {
  const el = $('#panel'), top = el.scrollTop, key = S.step + JSON.stringify(S.step === 'plan' ? S.selP : S.sel3 && [S.sel3.kind, S.sel3.key, S.sel3.id, S.sel3.room]);
  el.innerHTML = S.step === 'plan' ? planPanel() : threePanel();
  el.scrollTop = key === S.pkey ? top : 0; S.pkey = key;
}
function planPanel() {
  const P = S.plan, s = S.selP, b = bounds(P);
  if (s && s.type === 'wall') {
    const w = P.walls.find(q => q.id === s.id); if (!w) { S.selP = null; return planPanel(); }
    return head('Дийўал', 'Ушларын сүйреп созың, өзин сүйреп жылжытың') + `<div class="stack">
      ${field('Узынлығы', 'wlen', num(wlen(w)))}
      <label class="field"><span>Қалыңлығы</span><select data-f="wt">${[8, 12, 20, 30, 40].map(t => `<option value="${t}" ${Math.round((w.t || T_IN) * 100) === t ? 'selected' : ''}>${t} см</option>`).join('')}</select></label>
      <h3>Усы дийўалға қосыў</h3>
      <div class="cols3"><button class="btn sm" data-a="pop" data-id="door">Есик</button><button class="btn sm" data-a="pop" data-id="window">Терезе</button><button class="btn sm" data-a="pop" data-id="arch">Арка</button></div>
      <div class="sep"></div><button class="btn warn wide" data-a="pdel">Дийўалды өшириў</button></div>`;
  }
  if (s && s.type === 'op') { const o = P.ops.find(q => q.id === s.id); if (!o) { S.selP = null; return planPanel(); } return head(OPN[o.type], 'Дийўал бойлап сүйреп жылжытыўға болады') + opBody(o); }
  if (s && s.type === 'room') {
    const r = room(s.id); if (!r) { S.selP = null; return planPanel(); }
    return head(TYPES[r.meta.type] || 'Бөлме', `Майданы ${num(r.area, 1)} м²`) + `<h3>Бөлме түри</h3>${typeChips(r.meta.type, 'rtype')}<p style="margin-top:12px">Түрине қарай мебель ҳәм қаплама таңланады.</p>`;
  }
  const has = P.walls.length > 0;
  return `<h2>Сызылма</h2><p>${has ? 'Дийўалларды тексериң. Қәте болса — қураллар менен дүзетиң.' : 'Үйдиң планын жүклең ямаса өзиңиз сызың.'}</p>
    <div class="cols"><button class="btn" data-a="up"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 17v3h16v-3"/></svg>Жүклеў</button><button class="btn" data-a="cam"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/></svg>Камера</button></div>
    ${S.bgImg && !(S.T && S.T.rooms.length) ? aiPlanOffer() : S.note ? `<div class="note" style="margin-top:10px">${S.note}</div>` : ''}
    ${has ? '<button class="btn wide" style="margin-top:10px" data-a="wnew">+ Дийўал сызыў</button>' : ''}
    ${has ? `<h3>Үй өлшеми</h3><div class="stack">${field('Ени', 'bw', num(b.w))}${field('Узынлығы', 'bh', num(b.h))}
      ${P.by ? `<div class="note">${{ door: 'Өлшем есик ени (0,9 м) бойынша шамаланды.', wall: 'Өлшем дийўал қалыңлығы бойынша шамаланды.', size: 'Өлшем шама менен қойылды.' }[P.by]} <b>Ҳақыйқый өлшемди жазың</b> — үй соған сай үлкейеди ямаса киширеди.</div>` : ''}
      ${field('Потолок бийиклиги', 'H', num(P.H))}</div>` : ''}
    ${S.T && S.T.rooms.length ? `<h3>Бөлмелер · ${S.T.rooms.length} · ${num(S.T.rooms.reduce((a, r) => a + r.area, 0), 1)} м²</h3><div class="rlist">${S.T.rooms.map(r => `<button data-a="psel" data-id="${r.id}"><span>${esc(TYPES[r.meta.type] || 'Бөлме')}</span><em>${num(r.area, 1)} м²</em></button>`).join('')}</div>
      <div class="sep"></div><button class="btn go big" data-a="go3d">3D үйди көриў →</button>` : has ? '<div class="note" style="margin-top:12px">Жабық бөлме жоқ. Дийўаллардың ушлары бир-бирине тутасыўы керек.</div>' : ''}`;
}
// бөлме танылмаған сүўрет (3D көринис, фото): AI оны тегис сызылмаға айландырады
function aiPlanOffer() {
  if (!aiKey()) puterLoad().catch(() => {}); // алдын ала жүклеў: түйме басылғанда киши айна бирден ашылады
  return `<div class="note warn" style="margin-top:10px">${S.note === 'bad2' ? 'AI сызылмасынан да бөлмелер танылмады. Және бир рет урынып көриң ямаса дийўалларды өзиңиз сызың.' : 'Бул сүўреттен бөлмелер танылмады. Программа <b>үстинен қаралған тегис сызылманы</b> оқыйды. Сүўрет 3D көринис ямаса фото болса — AI оны сызылмаға айландырады.'}</div>
    <button class="btn go wide" style="margin-top:10px" data-a="aiplan">✨ AI менен сызылмаға айландырыў</button>
    <p class="smhint" style="margin-top:8px">20–60 секунд, интернет керек. Бүгин және ${aiLeft()} сүўрет алыўға болады. Ямаса сүўрет үстинен «Дийўал» қуралы менен өзиңиз сызың.</p>`;
}
async function aiPlan() {
  if (!S.bgImg) return; const run = ++aiRun;
  // дәслепки сүўрет: қайта урынғанда да AI сызылмасы емес, усы жибериледи
  if (!S.orig) { const im = S.bgImg, r0 = im.width / im.height, [, r] = nearRatio(r0); let w = Math.round(Math.max(im.width, im.height * r)), h = Math.round(w / r);
    const k = Math.min(1, 1536 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, (w - im.width) / 2 * k, (h - im.height) / 2 * k, im.width * k, im.height * k); S.orig = { url: c.toDataURL('image/jpeg', 0.9), ratio: r }; }
  const orig = S.orig, name = S.name;
  const b = modal(`<h2>AI сызылма</h2><div class="aibox"><div class="cmp"><img src="${orig.url}" alt=""><div class="aiwait"><i class="spinr"></i><b id="aipw">AI хызмети жүкленип атыр…</b></div></div></div>
    <p class="smhint">AI сүўретиңизди үстинен қаралған тегис сызылмаға айландырады, кейин программа оннан дийўалларды оқыйды.</p><div class="mact"><button class="btn" id="mclose">Бийкарлаў</button></div>`, true);
  const live = () => run === aiRun && !$('#modal').hidden && b.querySelector('#aipw'), say = t => { if (live()) b.querySelector('#aipw').textContent = t; };
  b.querySelector('#mclose').onclick = () => { aiRun++; closeModal(); };
  try {
    if (!aiKey()) { await puterLoad(); if (!live()) return; if (!puterIn()) { say('Ашылған киши айнада кириў күтилип атыр… Айнада қызыл қәте шықса — «Sign up with Google» ди басып, Google аккаунтыңызды таңлаң'); await puterSignIn(); if (!live()) return; } }
    say('AI сызылма сызып атыр… 20–60 секунд');
    const url = await aiGenerate(orig.url, { ratio: orig.ratio, plan: true }); if (!live()) return;
    closeModal(); await loadDrawing(new File([await blobOf(url)], 'ai-sizilma.jpg', { type: 'image/jpeg' }), { ai: true, orig, name });
  } catch (e) { if (!live()) return; console.warn('AI сызылма', e && e.detail ? e.detail : e); closeModal(); toast(e && e.message ? e.message : 'AI сызылма шықпады — қайта урынып көриң.'); }
}
function opBody(o) {
  const door = o.type === 'door' || o.type === 'entry';
  return `<div class="stack"><div class="chips">${Object.entries(OPN).map(([k, n]) => `<button data-a="otype" data-id="${k}" class="${o.type === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${field('Ени', 'ow', num(o.w))}${field('Бийиклиги', 'oh', num(o.h))}${o.type === 'window' ? field('Полдан бийиклиги', 'osill', num(o.sill || 0)) : ''}
    ${door ? `<h3>Есик реңи</h3><div class="chips">${Object.entries(DOORS).map(([k, d]) => `<button data-a="ocol" data-id="${k}" class="${(o.c || (o.type === 'entry' ? 'grafit' : 'aq')) === k ? 'on' : ''}">${d.n}</button>`).join('')}</div>
    <div class="cols"><button class="btn sm" data-a="oflip" data-id="hinge">Илгиши басқа жақта</button><button class="btn sm" data-a="oflip" data-id="swing">Басқа тәрепке ашылсын</button></div>` : ''}
    <div class="sep"></div><button class="btn warn wide" data-a="odel">Өшириў</button></div>`;
}
function threePanel() {
  const P = S.plan, s = S.sel3;
  if (S.wm) return head('Дийўал қосыў', 'Еки ноқат — бир дийўал') + `
    <ol class="how"><li>Полда дийўалдың <b>басын</b> басың.</li><li>Кейин <b>ушын</b> басың — дийўал сол жерге қойылады.</li></ol>
    <div class="note">Ноқат бар дийўалларға өзи жабысады ҳәм туўры сызыққа тартылады. Көринисти сүйреп бурыўға болады. Дәл узынлығын дийўал қойылғаннан кейин жаза аласыз.</div>
    <button class="btn wide" style="margin-top:12px" data-a="back">Бийкарлаў</button>`;
  if (s && s.kind === 'wall') {
    const r = s.room && room(s.room), main = P.faces[s.key] || (r ? r.meta.wall : P.out || 'sut'), w = P.walls.find(q => q.id === s.wall), inner = w && S.T.edges.some(e => e.wall === w && e.L !== null && e.R !== null);
    const mx = r && isSheet(main) ? P.mix[s.key] : null, cut = mx && mx.t === 'cut', toB = mx && !cut && S.mixT === 'b', zs = cut ? zonesOfKey(s.key) : null, cur = cut ? (zs && zs[S.mixZ] ? zs[S.mixZ].id : main) : toB ? mixB(main, mx) : main;
    return head('Дийўал', r ? `${TYPES[r.meta.type] || 'Бөлме'} · усы жүзи` : 'Үйдиң сырты') + `
      ${cut ? zoneBar(zs) : ''}${mx && !cut ? `<div class="seg2"><button data-a="mixt" data-id="p" class="${toB ? '' : 'on'}">${mx.t === 'portal' ? 'Портал' : 'Ортасы'}</button><button data-a="mixt" data-id="b" class="${toB ? 'on' : ''}">${mx.t === 'portal' ? 'Арқа дийўал' : 'Еки жағы'}</button></div>` : ''}
      <div class="tabs">${WALL_GROUPS.map(([g, n]) => `<button data-a="wtab" data-id="${g}" class="${S.wtab === g ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${SUBS[S.wtab] ? `<div class="chips sub">${SUBS[S.wtab].map(([g, n]) => `<button data-a="btab" data-id="${g}" class="${S.sub[S.wtab] === g ? 'on' : ''}">${n}</button>`).join('')}</div>${S.wtab === 'tayhu' && S.sub.tayhu === 'oz' ? mineBar() : ''}${swList('wall', WALLS, cur, 'wfin', o => o.g === S.wtab && o.sg === S.sub[S.wtab])}` : swList('wall', WALLS, cur, 'wfin', S.wtab)}
      ${faceNote(s.key)}
      ${mixUI(s.key, main, r)}
      <button class="btn wide" style="margin-top:12px" data-a="wall-all">${r ? 'Бөлмениң ҳәмме дийўалына' : 'Сырттың ҳәммесине'}</button>
      <h3>Дийўалды өзгертиў</h3>
      <div class="cols3"><button class="btn sm" data-a="wadd" data-id="door">+ Есик</button><button class="btn sm" data-a="wadd" data-id="window">+ Терезе</button><button class="btn sm" data-a="wadd" data-id="arch">+ Арка</button></div>
      <div class="cols" style="margin-top:8px"><button class="btn sm" data-a="wmove" data-id="1">Ары жылжытыў · 10 см</button><button class="btn sm" data-a="wmove" data-id="-1">Бери жылжытыў · 10 см</button></div>
      <div class="stack" style="margin-top:8px">${w ? field('Узынлығы', 'wlen', num(wlen(w))) : ''}<button class="btn sm" data-a="wnew">+ Жаңа дийўал қосыў</button>
      <button class="btn sm warn" data-a="wdel">${inner ? 'Усы дийўалды алып таслаў' : 'Дийўалды алып таслаў'}</button></div>`;
  }
  if (s && (s.kind === 'floor' || s.kind === 'ceil')) {
    const r = room(s.room); if (!r) { S.sel3 = null; return threePanel(); }
    return head(TYPES[r.meta.type] || 'Бөлме', `${num(r.area, 1)} м²`) + `
      <div class="cols"><button class="btn sm ink" data-a="enter">Ишине кириў · 360°</button><button class="btn sm" data-a="refur">Мебельди қайта қойыў</button></div>
      <h3>Пол</h3>${swList('floor', FLOORS, r.meta.floor, 'ffin')}
      <h3>Потолок</h3>${ceilUI(r)}
      <h3>Бөлме түри</h3>${typeChips(r.meta.type, 'rtype3')}
      <h3>Мебель қосыў</h3>${catalog()}
      <div class="sep"></div><button class="btn sm warn wide" data-a="clear">Бөлмени босатыў (мебельсиз)</button>`;
  }
  if (s && s.kind === 'item') {
    const it = P.items.find(i => i.id === s.id); if (!it) { S.sel3 = null; return threePanel(); }
    return head(esc(NAMES[it.k] || 'Мебель'), 'Сүйреп жылжытың') + `<div class="stack">
      <div class="cols"><button class="btn" data-a="irot" data-id="1">⟲ Бурыў</button><button class="btn" data-a="irot" data-id="-1">Бурыў ⟳</button></div>
      ${it.k === 'kitchen' ? `<h3>Реңи</h3><div class="chips">${Object.keys(KITCHEN).map(k => `<button data-a="icol" data-id="${k}" class="${(it.c || 'grafit') === k ? 'on' : ''}">${KN[k]}</button>`).join('')}</div>${field('Узынлығы', 'iw', num(it.w || 2.4))}` : ''}
      ${it.e ? field('Полдан бийиклиги', 'ie', num(it.e)) : ''}
      <div class="cols"><button class="btn" data-a="idup">Көшириў</button><button class="btn warn" data-a="idel">Өшириў</button></div></div>`;
  }
  if (s && s.kind === 'op') { const o = P.ops.find(q => q.id === s.id); if (!o) { S.sel3 = null; return threePanel(); } return head(OPN[o.type]) + opBody(o); }
  return `<h2>Интерьер</h2><p>Стиль таңлаң. Дийўалға, полға ямаса мебельге басып өзгертиң.</p>
    <div class="styles">${Object.entries(STYLES).map(([id, st]) => `<button data-a="style" data-id="${id}" class="${P.style === id ? 'on' : ''}"><span class="pal">${st.sw.map(c => `<i style="background:${c}"></i>`).join('')}</span>${st.n}</button>`).join('')}</div>
    <h3>Дийўаллар</h3><button class="btn go wide" data-a="wnew">+ Дийўал қосыў</button>
    <div class="note" style="margin-top:10px"><b>Бар дийўалды өзгертиў:</b> дийўалға басың — реңин алмастырыў, жылжытыў, узынлығы, есик-терезе қосыў ямаса алып таслаў.</div>
    ${smetaCard()}
    <h3>Бөлмелер</h3><div class="rlist">${S.T.rooms.map(r => `<button data-a="rsel" data-id="${r.id}"><i style="background:${swatch('floor', r.meta.floor || 'oak')}"></i><span>${esc(TYPES[r.meta.type] || 'Бөлме')}</span><em>${num(r.area, 1)} м²</em></button>`).join('')}</div>
    <h3>Мебель</h3><div class="cols"><button class="btn sm" data-a="refur-all">Қайта жайластырыў</button><button class="btn sm warn" data-a="clear-all">Ҳәммесин алыў</button></div>
`;
}
const catalog = () => CATALOG.map(([n, ks]) => `<p style="margin:10px 0 6px;font-weight:800;color:var(--ink)">${n}</p><div class="cat">${ks.map(k => `<button data-a="iadd" data-id="${k}">${esc(NAMES[k] || k)}</button>`).join('')}</div>`).join('');

/* ---------- панельдеги ҳәрекетлер ---------- */
const selWall = () => S.plan.walls.find(w => w.id === (S.step === 'plan' ? S.selP && S.selP.id : S.sel3 && S.sel3.wall));
const selOp = () => S.plan.ops.find(o => o.id === (S.step === 'plan' ? S.selP && S.selP.id : S.sel3 && S.sel3.id));
const selItem = () => S.plan.items.find(i => i.id === (S.sel3 && S.sel3.id));
const selRoom = () => room(S.step === 'plan' ? S.selP && S.selP.id : S.sel3 && S.sel3.room);
// есик-терезе өзгерди: 2D ҳәм 3D ти жаңалаў
function opsChanged() { if (S.step === '3d') rebuild(true); else changed('op'); }
function itemsChanged(r) { if (r) { r.meta.hand = true; r.meta.sig = sigOf(r); } pushHist(); h3.setItems(); if (S.sel3 && S.sel3.kind === 'item') { if (S.plan.items.some(i => i.id === S.sel3.id)) h3.select(S.sel3, true); else { h3.select(null, true); S.sel3 = null; } } panel(); }
function addOp(w, type, at) {
  if (!w) return; const o = { id: uid('o'), wall: w.id, type, at: at == null ? wlen(w) / 2 : at, ...OPS[type] };
  if (wlen(w) < o.w + 0.2) { toast('Бул дийўал қысқа — сыймайды'); return; }
  if (!clampOp(S.plan, o)) return;
  if (S.plan.ops.some(q => q.wall === w.id && Math.abs(q.at - o.at) < (q.w + o.w) / 2 + 0.05)) { // бос орын излеў
    const L = wlen(w); let ok = false; for (let d = 0.2; d < L && !ok; d += 0.2) for (const sg of [1, -1]) { const a = o.at + sg * d; if (a - o.w / 2 > 0.1 && a + o.w / 2 < L - 0.1 && !S.plan.ops.some(q => q.wall === w.id && Math.abs(q.at - a) < (q.w + o.w) / 2 + 0.05)) { o.at = a; ok = true; break; } }
    if (!ok) { toast('Бул дийўалда бос орын жоқ'); return; }
  }
  if (type === 'door') o.c = styleOf().door;
  S.plan.ops.push(o); return o;
}
const ACT = {
  back() { if (S.wm) wallMode(false); else if (S.step === 'plan') ed.select(null); else { h3.select(null, true); S.sel3 = null; panel(); } },
  up() { $('#file').click(); }, aiplan() { aiPlan(); }, cam() { $('#camfile').click(); }, go3d() { setStep('3d'); },
  psel(d) { ed.select({ type: 'room', id: d.id }); },
  pop(d) { const o = addOp(selWall(), d.id); if (o) { changed('op'); ed.select({ type: 'op', id: o.id }); } },
  pdel() { const w = selWall(); if (w) ed.removeWall(w.id); },
  rtype(d) { const r = selRoom(); if (!r) return; r.meta.type = d.id; const f = finOf(d.id); Object.assign(r.meta, { wall: f.w, floor: f.f, ceil: f.c }); ed.draw(); pushHist(); panel(); },
  otype(d) { const o = selOp(); if (!o) return; const t = d.id; Object.assign(o, { type: t, h: OPS[t].h, sill: OPS[t].sill }); if (t === 'window' && o.w < 0.9) o.w = OPS.window.w; if (t !== 'window' && o.w > 1.8) o.w = OPS[t].w; delete o.c; clampOp(S.plan, o); opsChanged(); },
  ocol(d) { const o = selOp(); if (!o) return; o.c = d.id; opsChanged(); },
  oflip(d) { const o = selOp(); if (!o) return; if (d.id === 'hinge') o.hinge = o.hinge === 1 ? 0 : 1; else o.swing = o.swing === -1 ? 1 : -1; opsChanged(); },
  odel() { const o = selOp(); if (!o) return; S.plan.ops = S.plan.ops.filter(q => q !== o); if (S.step === '3d') { h3.select(null, true); S.sel3 = null; rebuild(); } else { ed.sel = null; S.selP = null; changed('op'); } },
  // 3D: қаплама
  wtab(d) { S.wtab = d.id; panel(); },
  btab(d) { S.sub[S.wtab] = d.id; panel(); },
  smeta() { smetaModal(); },
  wfin(d) {
    if (S.mydel && WALLS[d.id] && WALLS[d.id].mine) { mineDrop(d.id); return; }
    const s = S.sel3, P = S.plan, mx = P.mix[s.key]; P.mine[s.key] = 1;
    if (mx && mx.t === 'cut') { const z = cutList(s.key)[S.mixZ]; if (z) { if (d.id === P.faces[s.key]) delete z.id; else z.id = d.id; } zoneDone(); return; }
    if (mx && S.mixT === 'b') { mx.b = d.id; pushHist(); h3.setPlan(P, true); h3.select(s, true); panel(); return; }
    P.faces[s.key] = d.id;
    if (mx) { if (!isSheet(d.id)) { delete P.mix[s.key]; S.mixT = 'p'; } pushHist(); h3.setPlan(P, true); h3.select(s, true); panel(); return; }
    h3.paintFace(s.key, d.id); pushHist(); panel();
  },
  mix(d) {
    const s = S.sel3, P = S.plan, old = P.mix[s.key]; P.mine[s.key] = 1; S.mixT = 'p';
    if (d.id === 'cut') { if (!old || old.t !== 'cut') { P.mix[s.key] = { t: 'cut', prof: old && old.prof || 'gold' }; cutList(s.key); S.mixZ = 0; } zoneDone(); return; }
    if (d.id === 'full') delete P.mix[s.key]; else P.mix[s.key] = { t: d.id, prof: old && old.prof || 'gold', ...(old && old.w ? { w: old.w } : {}), ...(old && old.b && (old.t === 'slat') === (d.id === 'slat') ? { b: old.b } : {}) };
    pushHist(); h3.setPlan(P, true); h3.select(s, true); panel();
  },
  // қайсы бөлекке қаплама таңланады: ортасы ямаса еки жағы (рейка ушын рейкалар дизими ашылады)
  mixt(d) { const mx = S.plan.mix[S.sel3.key]; S.mixT = d.id; if (d.id === 'b' && mx) { const o = WALLS[mixB(S.plan.faces[S.sel3.key], mx)]; if (o) { S.wtab = o.g; if (SUBS[o.g]) S.sub[o.g] = o.sg; } } else { const o = WALLS[S.plan.faces[S.sel3.key]]; if (o) { S.wtab = o.g; if (SUBS[o.g]) S.sub[o.g] = o.sg; } } panel(); },
  // еркин бөлеклер: таңлаў, бөлиў, бирлестириў, панельсиз қалдырыў, басқа дийўалларға көшириў
  zsel(d) { S.mixZ = +d.id; const zs = zonesOfKey(S.sel3.key), o = zs && zs[S.mixZ] && WALLS[zs[S.mixZ].id]; if (o) { S.wtab = o.g; if (SUBS[o.g]) S.sub[o.g] = o.sg; } h3.zact = S.mixZ; h3.select(S.sel3, true); panel(); },
  zsplit() { const L = cutList(S.sel3.key), z = L[S.mixZ]; if (!z) return; if (z.w < 0.4) { toast('Бул бөлек жүдә тар — бөлинбейди'); return; } const w = Math.round(z.w / 2 * 100) / 100; L.splice(S.mixZ, 1, { ...z, w }, { ...z, w: Math.round((z.w - w) * 100) / 100 }); zoneDone(); },
  zjoin() { const L = cutList(S.sel3.key); if (L.length < 2) { toast('Бир ғана бөлек қалды'); return; } const i = Math.min(S.mixZ, L.length - 2); L.splice(i, 2, { ...L[i], w: Math.round((L[i].w + L[i + 1].w) * 100) / 100 }); S.mixZ = i; zoneDone(); },
  zclear() { const z = cutList(S.sel3.key)[S.mixZ]; if (z) { z.id = ''; zoneDone(); } },
  zcopy() {
    const s = S.sel3, P = S.plan, r = room(s.room); if (!r) return; let n = 0;
    for (const [k, sp] of faceSpans(P, S.T)) { if (sp.rid !== r.id || k === s.key || sp.ranges[sp.ranges.length - 1][1] - sp.ranges[0][0] < MIN_W) continue; P.faces[k] = P.faces[s.key]; P.mine[k] = 1; P.mix[k] = JSON.parse(JSON.stringify(P.mix[s.key])); n++; }
    zoneDone(); toast(n ? `Бөлмениң және ${n} дийўалына қойылды` : 'Бөлмеде басқа кең дийўал жоқ');
  },
  cutmap() { cutModal(); },
  myadd() { mineAdd(); },
  mydel() { S.mydel = !S.mydel; panel(); },
  mprof(d) { const s = S.sel3, mx = S.plan.mix[s.key]; if (!mx) return; mx.prof = d.id; pushHist(); h3.setPlan(S.plan, true); h3.select(s, true); panel(); },
  'wall-all'() {
    const s = S.sel3, r = s.room && room(s.room), id = S.plan.faces[s.key] || (r ? r.meta.wall : S.plan.out);
    if (r) { r.meta.wall = id; for (const k of Object.keys(S.plan.faces)) if (k.endsWith(':' + r.id)) { delete S.plan.faces[k]; delete S.plan.mine[k]; } } else { S.plan.out = id; for (const k of Object.keys(S.plan.faces)) if (k.endsWith(':out')) { delete S.plan.faces[k]; delete S.plan.mine[k]; } }
    pushHist(); h3.setPlan(S.plan, true); h3.select(s, true); panel(); toast(r ? 'Бөлмениң ҳәмме дийўалы боялды' : 'Сырты боялды');
  },
  ffin(d) { const r = selRoom(); r.meta.floor = d.id; h3.paintRoom(r.id, 'floor', d.id); pushHist(); panel(); },
  cfin(d) { const r = selRoom(); r.meta.ceil = d.id; h3.paintRoom(r.id, 'ceil', d.id); pushHist(); panel(); },
  // потолок түри: әпиўайы / натяжной / панель / рейка
  ctype(d) {
    const r = selRoom(); if (!r || ctypeOf(r) === d.id) return; delete r.meta.ce; delete r.meta.cp;
    if (d.id === 'n') r.meta.ce = Ceil.DEF; else if (d.id === 'p') { r.meta.cp = 't-b-340'; S.csub = 'nagis'; } else if (d.id === 'r') r.meta.cp = 'b-reyka-walnut';
    ceilDone(d.id !== '0');
  },
  cset(d) { const r = selRoom(); if (!r || !Ceil.is(r.meta.ce)) return; const o = Ceil.parse(r.meta.ce); o[d.k] = d.k === 'pat' ? +d.id : d.id; r.meta.ce = Ceil.format(o); ceilDone(true); },
  cpan(d) { const r = selRoom(); if (!r) return; r.meta.cp = d.id; ceilDone(true); },
  csub(d) { S.csub = d.id; panel(); },
  clook() { const r = selRoom(); if (r) lookUp(r); },
  'ce-all'() { const r = selRoom(); if (!r) return; const ce = r.meta.ce, cp = r.meta.cp, cl = r.meta.ceil; for (const q of S.T.rooms) { delete q.meta.ce; delete q.meta.cp; if (ce) q.meta.ce = ce; else if (cp) q.meta.cp = cp; else q.meta.ceil = cl; } ceilDone(false); toast('Барлық бөлмеге қойылды'); },
  rtype3(d) { const r = selRoom(); if (!r || r.meta.type === d.id) return; r.meta.type = d.id; const f = finOf(d.id); Object.assign(r.meta, { wall: f.w, floor: f.f, ceil: f.c }); delete r.meta.hand; refurnish([r.id], true); pushHist(); h3.setPlan(S.plan, true); roomsUI(); panel(); },
  // 3D: дийўал құрылысы
  wadd(d) {
    const s = S.sel3, w = selWall(); if (!w) return; let at = null;
    if (s.at) { const L = wlen(w); at = ((s.at[0] - w.x1) * (w.x2 - w.x1) + (s.at[1] - w.y1) * (w.y2 - w.y1)) / L; }
    const e = S.T.edges.find(e => e.wall === w), outer = e && (e.L === null) !== (e.R === null), o = addOp(w, d.id === 'door' && outer ? 'entry' : d.id, at); if (!o) return;
    if (o.type === 'entry') o.c = styleOf().entry; rebuild(); h3.select({ kind: 'op', id: o.id }, true); S.sel3 = h3.sel; panel();
  },
  wmove(d) { const w = selWall(); if (!w) return; ed.plan = S.plan; ed.moveWall(w.id, 0.1 * +d.id * (S.sel3.side === 'L' ? -1 : 1)); rebuild(true); },
  wdel() { const w = selWall(); if (!w) return; S.plan.walls = S.plan.walls.filter(q => q !== w); S.plan.ops = S.plan.ops.filter(o => o.wall !== w.id); h3.select(null, true); S.sel3 = null; rebuild(); toast('Дийўал алып тасланды. Кери қайтарыў — жоқарыдағы ↶'); },
  wnew() { if (S.step === '3d') wallMode(true); else { setTool('wall'); if (phone()) sheet(false); } },
  // 3D: бөлме ҳәм мебель
  rsel(d) { const r = room(d.id); if (!r) return; h3.select({ kind: 'floor', room: r.id }, true); S.sel3 = h3.sel; panel(); },
  enter() { const r = selRoom(); if (r) { setView('walk', r.id); if (phone()) sheet(false); } },
  refur() { const r = selRoom(); if (!r) return; refurnish([r.id], true); pushHist(); h3.setPlan(S.plan, true); panel(); },
  clear() { const r = selRoom(); if (!r) return; S.plan.items = S.plan.items.filter(i => i.room !== r.id); itemsChanged(r); },
  'refur-all'() { refurnish(null, true); pushHist(); h3.setPlan(S.plan, true); panel(); toast('Мебель қайта жайластырылды'); },
  'clear-all'() { S.plan.items = []; for (const r of S.T.rooms) { r.meta.hand = true; r.meta.sig = sigOf(r); } pushHist(); h3.setItems(); panel(); },
  style(d) {
    const P = S.plan; applyStyle(P, S.T, d.id); P.mine = {};
    const hand = S.T.rooms.filter(r => r.meta.hand).map(r => r.id), auto = S.T.rooms.filter(r => !r.meta.hand).map(r => r.id);
    if (auto.length) furnish(P, S.T, auto); for (const it of P.items) if (it.k === 'kitchen' && hand.includes(it.room)) it.c = STYLES[d.id].kitchen;
    for (const r of S.T.rooms) r.meta.sig = sigOf(r);
    pushHist(); h3.select(null, true); S.sel3 = null; h3.setPlan(P, true); panel();
  },
  iadd(d) {
    const r = selRoom() || (h3.view === 'walk' && room(h3.room)) || S.T.rooms[0]; if (!r) return;
    let x = r.c[0], y = r.c[1]; if (h3.view === 'walk' && h3.room === r.id) { x = h3.eye.x - Math.sin(h3.yaw) * 1.3; y = h3.eye.z - Math.cos(h3.yaw) * 1.3; if (h3.roomAt(x, y) !== r) { x = r.c[0]; y = r.c[1]; } }
    const it = addItem(S.plan, d.id, x, y, r.id); if (h3.view === 'walk') it.r = h3.yaw + Math.PI;
    itemsChanged(r); h3.select({ kind: 'item', id: it.id }, true); S.sel3 = h3.sel; panel(); toast(`${NAMES[d.id]} қосылды — сүйреп орнына қойың`);
  },
  irot(d) { const it = selItem(); if (!it) return; it.r = (it.r || 0) + Math.PI / 4 * +d.id; h3.place(it); h3.outline(); h3.r.shadowMap.needsUpdate = true; h3.envDirty = true; h3.draw(); const r = room(it.room); if (r) { r.meta.hand = true; r.meta.sig = sigOf(r); } pushHist(); },
  icol(d) { const it = selItem(); if (!it) return; it.c = d.id; itemsChanged(room(it.room)); },
  idup() { const it = selItem(); if (!it) return; const n = { ...it, id: uid('i'), x: it.x + 0.4, y: it.y + 0.4 }; S.plan.items.push(n); itemsChanged(room(it.room)); h3.select({ kind: 'item', id: n.id }, true); S.sel3 = h3.sel; panel(); },
  idel() { const it = selItem(); if (!it) return; S.plan.items = S.plan.items.filter(i => i !== it); itemsChanged(room(it.room)); },
};
// сан майданлары
// потолок өзгергеннен кейин: 3D қайта қурылады; бөлмениң ишинде турса — жоқарыға қарайды
function ceilDone(look) { const s = S.sel3; pushHist(); h3.setPlan(S.plan, true); if (s) h3.select(s, true); S.sel3 = s; panel(); if (look && h3.view === 'walk') lookUp(selRoom(), true); }
function lookUp(r, soft) {
  if (!r) return;
  if (h3.view !== 'walk' || h3.room !== r.id) { if (soft) return; const s = S.sel3; setView('walk', r.id); S.sel3 = s; if (s) h3.select(s, true); panel(); }
  h3.pitch = Math.max(h3.pitch, 0.62); h3.draw();
}
// еркин бөлеклер: сақланған дизим (дийўалдың ҳәзирги енине келтирилген) ҳәм ҳақыйқый бөлеклер
function cutList(key) {
  const mx = S.plan.mix[key], sp = faceSpans(S.plan, S.T).get(key); if (!mx || !sp) return [];
  const zs = zonesOf(sp, S.plan).zones, src = Array.isArray(mx.z) && mx.z.length ? mx.z : cutDefault(sp.ranges[sp.ranges.length - 1][1] - sp.ranges[0][0]);
  mx.z = zs.map((z, i) => ({ ...(src[i] && src[i].id !== undefined ? { id: src[i].id } : {}), w: Math.round((z.b - z.a) * 100) / 100 }));
  if (S.mixZ >= mx.z.length) S.mixZ = mx.z.length - 1; return mx.z;
}
const zonesOfKey = key => { const sp = faceSpans(S.plan, S.T).get(key); return sp ? zonesOf(sp, S.plan).zones : null; };
function zoneDone() { const s = S.sel3; S.plan.mine[s.key] = 1; pushHist(); h3.setPlan(S.plan, true); h3.zact = S.mixZ; h3.select(s, true); panel(); }
function zoneBar(zs) {
  if (!zs) return '';
  return `<div class="zones">${zs.map((z, i) => `<button data-a="zsel" data-id="${i}" class="${S.mixZ === i ? 'on' : ''}"><i style="background:${swatch('wall', z.id)}"></i><b>${i + 1}</b><small>${Math.round((z.b - z.a) * 1000)}×${Math.round(S.plan.H * 1000)}</small></button>`).join('')}</div>
    <p class="smhint" style="margin:0 2px 10px">Бөлекти таңлаң — төмендеги дизимнен оған панель ямаса бояў қойылады.</p>`;
}
const FLD = {
  // «1,22 + 1,22 + 2» — бөлеклердиң ени, шептен оңға; ақырғысы қалған орынды алады
  zw(v, el) {
    const s = S.sel3, mx = s && S.plan.mix[s.key]; if (!mx || mx.t !== 'cut') return; const old = cutList(s.key);
    const ws = String(el.value).split(/[+;\s]+/).map(val).filter(x => x >= 0.05 && x <= 30); if (!ws.length) { panel(); return; }
    mx.z = ws.map((w, i) => ({ ...(old[i] && old[i].id !== undefined ? { id: old[i].id } : {}), w: Math.round(w * 100) / 100 })); zoneDone();
  },
  ce(v, el) { const r = selRoom(); if (!r || !Ceil.is(r.meta.ce)) return; const o = Ceil.parse(r.meta.ce), k = el.dataset.k; o[k] = Math.min(+el.dataset.hi, Math.max(+el.dataset.lo, Math.round(v))); r.meta.ce = Ceil.format(o); ceilDone(true); },
  mixw(v) { const s = S.sel3, mx = s && S.plan.mix[s.key]; if (!mx || !(v >= 0.4 && v <= 30)) { panel(); return; } mx.w = Math.round(v * 100) / 100; pushHist(); h3.setPlan(S.plan, true); h3.select(s, true); panel(); },
  wlen(v) { const w = selWall(); if (!w || !(v >= 0.3 && v <= 60)) { panel(); return; } ed.plan = S.plan; ed.setLength(w.id, v); if (S.step === '3d') rebuild(true); else changed('walls'); },
  wt(v) { const w = selWall(); if (!w) return; w.tf = w.t = v / 100; if (S.step === '3d') rebuild(true); else changed('walls'); },
  bw(v) { const b = bounds(S.plan); if (v >= 2 && v <= 80 && b.w > 0.1) { delete S.plan.by; ed.rescale(v / b.w); } },
  bh(v) { const b = bounds(S.plan); if (v >= 2 && v <= 80 && b.h > 0.1) { delete S.plan.by; ed.rescale(v / b.h); } },
  H(v) { if (v >= 2.2 && v <= 4) { S.plan.H = v; for (const o of S.plan.ops) clampOp(S.plan, o); pushHist(); } panel(); },
  ow(v) { const o = selOp(); if (o && v >= 0.4 && v <= 6) { o.w = v; delete o.auto; clampOp(S.plan, o); opsChanged(); } },
  oh(v) { const o = selOp(); if (o && v >= 0.4 && v <= 3.5) { o.h = v; clampOp(S.plan, o); opsChanged(); } },
  osill(v) { const o = selOp(); if (o && v >= 0 && v <= 2.2) { o.sill = v; clampOp(S.plan, o); opsChanged(); } },
  iw(v) { const it = selItem(); if (it && v >= 1.2 && v <= 5) { it.w = Math.round(v * 10) / 10; itemsChanged(room(it.room)); } },
  ie(v) { const it = selItem(); if (it && v >= 0.2 && v <= 2.4) { it.e = v; itemsChanged(room(it.room)); } },
};

/* ---------- хабар, модал ---------- */
let toastT = 0;
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 4200); }
function busy(t) { $('#busy').hidden = !t; if (t) $('#busyt').textContent = t; }
function modal(html, wide) { const m = $('#modal'), b = $('#mbox'); b.className = 'mbox' + (wide ? ' wide' : ''); b.innerHTML = html; m.hidden = false; return b; }
function closeModal() { $('#modal').hidden = true; $('#mbox').innerHTML = ''; }
function sheet(open) { document.body.classList.toggle('shut', !open); }

/* ---------- сүўретлер ---------- */
async function blobOf(src) { if (src instanceof Blob) return src; return (await fetch(src)).blob(); }
// 360° сүўрет: JPEG ишине GPano белгиси қосылады — галерея ҳәм Facebook оны панорама деп таныйды
async function gpano(blob, w, h) {
  const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/"><GPano:ProjectionType>equirectangular</GPano:ProjectionType><GPano:UsePanoramaViewer>True</GPano:UsePanoramaViewer><GPano:FullPanoWidthPixels>${w}</GPano:FullPanoWidthPixels><GPano:FullPanoHeightPixels>${h}</GPano:FullPanoHeightPixels><GPano:CroppedAreaImageWidthPixels>${w}</GPano:CroppedAreaImageWidthPixels><GPano:CroppedAreaImageHeightPixels>${h}</GPano:CroppedAreaImageHeightPixels><GPano:CroppedAreaLeftPixels>0</GPano:CroppedAreaLeftPixels><GPano:CroppedAreaTopPixels>0</GPano:CroppedAreaTopPixels></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
  const buf = new Uint8Array(await blob.arrayBuffer()); if (buf[0] !== 0xff || buf[1] !== 0xd8) return blob;
  const body = new TextEncoder().encode('http://ns.adobe.com/xap/1.0/\0' + xmp), len = body.length + 2, seg = new Uint8Array(4 + body.length); seg.set([0xff, 0xe1, len >> 8, len & 255]); seg.set(body, 4);
  return new Blob([buf.subarray(0, 2), seg, buf.subarray(2)], { type: 'image/jpeg' });
}
/* ---------- бамбук панель сметасы ---------- */
const PRICES = (() => { try { return JSON.parse(localStorage.getItem('uy3d.prices') || '{}'); } catch (e) { return {}; } })();
const money = v => Math.round(v).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' сум';
const cntText = m => [m.panelsN ? `${m.panelsN} панель` : '', m.reykaN ? `${m.reykaN} рейка` : ''].filter(Boolean).join(' + ');
const roomName = id => id === 'out' ? 'Сырты' : TYPES[(room(id) || { meta: {} }).meta.type] || 'Бөлме';
function smetaCard() {
  const m = smeta(S.plan, S.T);
  if (!m.items.length && !m.ceil.length) return '<h3>Бамбук панель сметасы</h3><div class="note">Дийўалға бамбук панель қойсаңыз, панель саны ҳәм сметасы усы жерде шығады.</div>';
  const nt = m.ceil.find(q => q.id === 'nt-area');
  return `<h3>Бамбук панель сметасы</h3><button class="smcard" data-a="smeta"><b>${[cntText(m), nt ? `натяжной потолок ${nt.n} м²` : ''].filter(Boolean).join(' + ')}</b><span>${m.items.length ? `${num(m.area, 1)} м² · запасы менен` : 'Потолок материаллары'}</span><em>Сметаны ашыў →</em></button>${m.items.length ? '<button class="btn sm wide" style="margin-top:8px" data-a="cutmap">Кесиў картасы</button>' : ''}`;
}
function faceNote(key) {
  const f = S.T && smeta(S.plan, S.T).faces.get(key); if (!f) return '';
  const txt = f.parts.map(q => `${q.n} ${WALLS[q.id].reyka ? 'рейка' : 'панель'}${f.parts.length > 1 ? ' (' + esc(WALLS[q.id].n) + ')' : ''}`).join(' + ');
  return `<div class="note smnote">Усы дийўалға: <b>${txt}</b> · ${num(f.area, 1)} м² <button data-a="smeta">Толық смета →</button></div>`;
}
// потолок: әпиўайы, натяжной (TAYHU 3D дағыдай үлгилер), панель ямаса рейка
const CTYPES = [['0', 'Әпиўайы'], ['n', 'Натяжной'], ['p', 'Панель'], ['r', 'Рейка']];
const ctypeOf = r => Ceil.is(r.meta.ce) ? 'n' : WALLS[r.meta.cp] ? (WALLS[r.meta.cp].reyka ? 'r' : 'p') : '0';
const dots = (L, cur, k) => `<div class="chips">${L.map(([id, n, c]) => `<button data-a="cset" data-k="${k}" data-id="${id}" class="${cur === id ? 'on' : ''}">${c ? `<i class="dot" style="background:${c}"></i>` : ''}${n}</button>`).join('')}</div>`;
function ceilUI(r) {
  const t = ctypeOf(r), tabs = `<div class="chips" style="margin-bottom:8px">${CTYPES.map(([id, n]) => `<button data-a="ctype" data-id="${id}" class="${t === id ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const look = '<button class="btn sm wide" style="margin-bottom:8px" data-a="clook">Потолокқа қараў</button>', all = '<button class="btn sm wide" style="margin-top:10px" data-a="ce-all">Барлық бөлмеге усындай потолок</button>';
  if (t === '0') return tabs + swList('ceil', CEILS, r.meta.ceil, 'cfin');
  if (t === 'r') return tabs + look + swList('wall', WALLS, r.meta.cp, 'cpan', o => o.reyka) + all;
  if (t === 'p') return tabs + look + `<div class="chips sub">${[...TAYHU, ['bambuk', 'Бамбук']].map(([g, n]) => `<button data-a="csub" data-id="${g}" class="${S.csub === g ? 'on' : ''}">${n}</button>`).join('')}</div>` + swList('wall', WALLS, r.meta.cp, 'cpan', o => S.csub === 'bambuk' ? o.g === 'bambuk' && !o.reyka : o.g === 'tayhu' && o.sg === S.csub) + all;
  const o = Ceil.parse(r.meta.ce), st = stretchOf(r, S.T); if (!st) return tabs + '<div class="note warn">Бул бөлме жүдә тар — натяжной потолок үлгиси сыймайды.</div>';
  const { W, D } = st.box, m = st.sh.m, fld = k => { const [label, lo, hi] = Ceil.field(k, o.pat, W, D, S.plan.H), u = label.match(/, (см|%)$/); return `<label class="field"><span>${u ? label.slice(0, u.index) : label}</span><input inputmode="numeric" data-f="ce" data-k="${k}" data-lo="${lo}" data-hi="${hi}" value="${k === 'ld' && !o.ld ? Ceil.autoDrop(S.plan.H) : o[k]}"><em>${u ? u[1] : 'дана'}</em></label>`; };
  const sum = [`Полотно ${num(m.area, 1)} м²`, m.line ? `жарық сызық ${num(m.line, 1)} м` : '', m.track ? `трек ${num(m.track, 1)} м` : '', m.spot ? `${m.spot} спот` : '', m.glow ? `шетки жарық ${num(m.glow, 1)} м` : '', m.lust ? 'люстра' : ''].filter(Boolean).join(', ');
  return tabs + look + `<div class="mixs">${Ceil.PATS.map(([id, n, d]) => `<button data-a="cset" data-k="pat" data-id="${id}" class="${String(o.pat) === id ? 'on' : ''}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
    ${Ceil.USES[o.pat] ? `<div class="stack" style="margin-top:8px">${[...Ceil.USES[o.pat]].map(fld).join('')}</div>` : ''}
    <h3>Сызық жарығы</h3>${dots(Ceil.TONES, o.tone, 'tone')}
    <h3>Люстра</h3>${dots(Ceil.LUST, o.lust, 'lust')}${o.lust !== '0' ? `<div class="stack" style="margin-top:8px">${['ls', 'ld', 'lx', 'ly'].map(fld).join('')}</div>` : ''}
    <h3>Шетки жарық (парящий)</h3>${dots(Ceil.GLOWS, o.glow, 'glow')}
    <h3>Полотно реңи</h3>${dots(Ceil.CANVAS, o.col, 'col')}
    <p class="smhint">${sum}. Ҳәммеси сметаға түседи.</p>` + all;
}
// дизайн түри (TAYHU 3D дағыдай): панель + рейка, еки панель, 3D портал; профиль реңи ҳәм ортасының ени
function mixUI(key, main, r) {
  if (!r || !isSheet(main)) return '';
  const P = S.plan, mx = P.mix[key], sp = faceSpans(P, S.T).get(key), W = sp ? sp.ranges[sp.ranges.length - 1][1] - sp.ranges[0][0] : 0;
  if (W < MIN_W) return `<h3>Дизайн түри</h3><div class="note">Бул дийўал тар (${num(W)} м) — дизайн түри ${num(MIN_W, 1)} м ден узын дийўалда ислейди.</div>`;
  const Z = mx && sp ? zonesOf(sp, P) : null, flat = mx && mx.t === 'portal' && Z && !Z.portal;
  const chips = `<h3>Дизайн түри</h3><div class="mixs">${MIX.map(([id, n, d]) => `<button data-a="mix" data-id="${id}" class="${(mx ? mx.t : 'full') === id ? 'on' : ''}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`;
  if (mx && mx.t === 'cut') return chips + `<label class="field wide" style="margin-top:8px"><span>Ени, м</span><input data-f="zw" value="${Z.zones.map(z => num(z.b - z.a)).join(' + ')}"></label>
    <div class="cols3" style="margin-top:8px"><button class="btn sm" data-a="zsplit">Бөлиў</button><button class="btn sm" data-a="zjoin">Бирлестириў</button><button class="btn sm" data-a="zclear">Панельсиз</button></div>
    <button class="btn sm wide" style="margin-top:8px" data-a="zcopy">Бөлмениң қалған дийўалларына да</button>
    <h3>Профиль</h3><div class="chips">${PROFS.map(([id, n, c]) => `<button data-a="mprof" data-id="${id}" class="${(mx.prof || 'gold') === id ? 'on' : ''}">${c ? `<i class="dot" style="background:${c}"></i>` : ''}${n}</button>`).join('')}</div>
    <p class="smhint" style="margin-top:8px">Енин «1,22 + 1,22 + 2» түринде жазың: ақырғы бөлек қалған орынды алады. 3D де ҳәр бөлектиң номери ҳәм өлшеми (мм) көринеди.</p>`;
  return `<h3>Дизайн түри</h3><div class="mixs">${MIX.map(([id, n, d]) => `<button data-a="mix" data-id="${id}" class="${(mx ? mx.t : 'full') === id ? 'on' : ''}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
    ${mx ? `${flat ? '<div class="note warn" style="margin-top:8px">Порталдың орнында есик ямаса терезе бар — портал көтерилмей, тегис қойылды. Ортасының енин кишерейтиң ямаса басқа дийўалды таңлаң.</div>' : ''}
      <div class="stack" style="margin-top:8px">${field(mx.t === 'portal' ? 'Порталдың ени' : 'Ортасының ени', 'mixw', num(Z ? Z.mid : 2.44))}</div>
      ${mx.t === 'portal' ? '' : `<h3>Профиль</h3><div class="chips">${PROFS.map(([id, n, c]) => `<button data-a="mprof" data-id="${id}" class="${(mx.prof || 'gold') === id ? 'on' : ''}">${c ? `<i class="dot" style="background:${c}"></i>` : ''}${n}</button>`).join('')}</div>`}
      <p class="smhint" style="margin-top:8px">Жоқарыдағы «${mx.t === 'portal' ? 'Портал' : 'Ортасы'}» ҳәм «${mx.t === 'portal' ? 'Арқа дийўал' : 'Еки жағы'}» түймелери менен қайсы бөлекке қаплама таңлайтуғыныңызды алмастырың.</p>` : ''}`;
}
// қатарлар: декорлар + қосымша материаллар. Баҳа жазылған қатарлар ғана суммаға киреди
const stockNote = i => { const q = STOCK[WALLS[i.id].bam]; return WALLS[i.id].g !== 'tayhu' || q === undefined ? '' : q < i.count ? ` · складта ${num(q, 1)}, жетпейди` : ` · складта ${num(q, 1)}`; };
function smetaRows(m) {
  const rows = m.items.map(i => ({ k: i.id, name: i.name, sub: `${i.group} · ${num(i.w)} × ${num(i.h, 1)} м · ${num(i.area, 1)} м² · ${[...new Set(i.where.map(w => roomName(w.room)))].join(', ')}${i.ceil ? ' · потолок та бар' : ''}${stockNote(i)}`, qty: i.count, qt: `${i.count} дана`, qs: `${i.n} + ${i.zapas} запас`, unit: 'сум/дана', thumb: swatch('wall', i.id) }));
  if (m.glue) rows.push({ k: 'glue', name: 'Монтаж желими', sub: '2 панельге 1 дана', qty: m.glue, qt: `${m.glue} дана`, qs: '', unit: 'сум/дана' });
  if (m.stik.pieces) rows.push({ k: 'stik', name: 'Стик (профиль)', sub: 'Листлер арасына, 2,8 м · қәлеў бойынша', qty: m.stik.pieces, qt: `${m.stik.pieces} дана`, qs: `${num(m.stik.meters, 1)} м`, unit: 'сум/дана' });
  if (m.area) rows.push({ k: 'montaj', name: 'Орнатыў (монтаж)', sub: 'Уста ҳақысы', qty: m.area, qt: `${num(m.area, 1)} м²`, qs: '', unit: 'сум/м²' });
  for (const q of m.ceil) rows.push({ k: q.id, name: q.name, sub: 'Натяжной потолок', qty: q.n, qt: `${q.n} ${q.unit}`, qs: '', unit: 'сум/' + q.unit });
  for (const r of rows) { r.price = +PRICES[r.k] || 0; r.sum = r.price * r.qty; }
  return rows;
}
function smetaText(m) {
  const rows = smetaRows(m), total = rows.reduce((s, r) => s + r.sum, 0), L = [`Бамбук панель сметасы — ${S.name}`, ''];
  for (const i of m.items) { const r = rows.find(q => q.k === i.id); L.push(`• ${i.name} (${i.group.toLowerCase()}, ${num(i.w)} × ${num(i.h, 1)} м): ${i.count} дана (${i.n} + ${i.zapas} запас), ${num(i.area, 1)} м²${r.sum ? ' — ' + money(r.sum) : ''}`); }
  for (const r of rows.filter(q => !q.thumb && (q.k !== 'montaj' || q.sum))) L.push(`• ${r.name}: ${r.qt}${r.sum ? ' — ' + money(r.sum) : ''}`);
  if (m.area) L.push('', `Панель майданы: ${num(m.area, 1)} м²`); if (total) L.push(`Жәми: ${money(total)}`); L.push('', 'Neo Doors · Үй 3D');
  return L.join('\n');
}
// өз панельлерим: сүўреттен қосыў ҳәм өшириў (TAYHU 3D дағы «Қосыў / Өшириў»)
function mineBar() {
  const n = Object.values(WALLS).filter(o => o.sg === 'oz').length;
  return `<div class="cols" style="margin-bottom:8px"><button class="btn sm" data-a="myadd">+ Қосыў</button><button class="btn sm${S.mydel ? ' warn' : ''}" data-a="mydel"${n ? '' : ' disabled'}>${S.mydel ? 'Өшириўди тамамлаў' : 'Өшириў'}</button></div>
    ${S.mydel ? '<div class="note warn" style="margin-bottom:8px">Өширилетуғын панельди басың. TAYHU 3D де қосылған панельлер сол программадан өшириледи.</div>' : n ? '' : '<div class="note">Өз панелиңиздиң сүўретин жүклең — ол 1,22 × 3 м лист болып дизимге қосылады ҳәм усы қурылмада сақланады. TAYHU 3D де қосылған панельлериңиз де усы жерде шығады.</div>'}`;
}
function mineAdd() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => {
    const file = inp.files[0]; if (!file) return; const url = URL.createObjectURL(file), img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); toast('Бул файл сүўрет емес'); };
    img.onload = () => {
      let f = 1;
      const b = modal(`<h2>Өз панелимди қосыў</h2><div class="myadd"><i style="background:url(${url}) center/cover"></i><div><label class="field wide"><span>Аты</span><input id="myname" maxlength="24" placeholder="мыс. B-777"></label>
        <h3>Түри</h3><div class="chips" id="myfam">${FAMS.map((n, i) => `<button data-f="${i}" class="${i === f ? 'on' : ''}">${n}</button>`).join('')}</div>
        <p class="smhint">Сүўрет ортасынан 1,22 × 3 м лист қатнасында кесиледи. Панельди туўрыдан, жақыннан түсирилген сүўрет жақсы шығады.</p></div></div>
        <div class="mact"><button class="btn go" id="myok">Қосыў</button><button class="btn" id="mclose">Бийкарлаў</button></div>`);
      const done = () => { URL.revokeObjectURL(url); closeModal(); };
      b.querySelector('#myfam').onclick = e => { const t = e.target.closest('button'); if (!t) return; f = +t.dataset.f; b.querySelectorAll('#myfam button').forEach(x => x.classList.toggle('on', x === t)); };
      b.querySelector('#mclose').onclick = done;
      b.querySelector('#myok').onclick = async () => {
        try { const id = await addMine({ name: b.querySelector('#myname').value, f, img }); done(); S.wtab = 'tayhu'; S.sub.tayhu = 'oz'; S.mydel = false; if (S.sel3 && S.sel3.kind === 'wall' && id) ACT.wfin({ id }); else panel(); toast('Панель қосылды'); }
        catch (e) { console.warn(e); toast('Сақлап болмады — браузердиң жады толы ямаса жеке режим'); }
      };
    };
    img.src = url;
  };
  inp.click();
}
async function mineDrop(id) {
  const o = WALLS[id]; if (o.mine !== 'uy') { toast('Бул панель TAYHU 3D де қосылған — сол жерден өшириледи'); return; }
  if (!confirm(`«${o.n}» панели өширилсин бе?`)) return;
  try { await dropMine(id); } catch (e) { toast('Өширип болмады'); return; }
  // жойбардағы усы панель қойылған жерлер баслапқы қапламасына қайтады
  const P = S.plan; for (const k of Object.keys(P.faces)) if (P.faces[k] === id) { delete P.faces[k]; delete P.mix[k]; }
  for (const m of Object.values(P.mix)) { if (m.b === id) delete m.b; if (m.z) for (const z of m.z) if (z.id === id) delete z.id; }
  for (const r of S.T.rooms) if (r.meta.cp === id) delete r.meta.cp;
  if (!Object.values(WALLS).some(q => q.sg === 'oz')) S.mydel = false;
  pushHist(); h3.setPlan(P, true); if (S.sel3) h3.select(S.sel3, true); panel(); toast('Панель өширилди');
}
// кесиў картасы (TAYHU 3D дағыдай): ҳәр дийўалдың бөлеклери номери менен ҳәм листлерге жайластырылыўы
const CUT = (() => { try { return { kerf: 3, spare: 10, ...JSON.parse(localStorage.getItem('uy3d.cut') || '{}') }; } catch (e) { return { kerf: 3, spare: 10 }; } })();
const CUTC = ['#f1dfc6', '#dfe7d3', '#d9e3ee', '#eedada', '#e9e1f1', '#f0ead0'];
function cutModal() {
  const walls = cutWalls(S.plan, S.T, roomName); if (!walls.length) { toast('Алды менен дийўалға ямаса потолокқа панель қойың'); return; }
  const b = modal('<div id="cutbody"></div><div class="mact"><button class="btn ink" id="cutprint">PDF / басып шығарыў</button><button class="btn" id="mclose">Жабыў</button></div>', true);
  const draw = () => {
    const R = cutPlan(walls, cutStock, CUT), col = id => CUTC[R.mats.findIndex(m => m.id === id) % CUTC.length], byWall = new Map(); for (const p of R.all) (byWall.get(p.wall) || byWall.set(p.wall, []).get(p.wall)).push(p);
    const lab = (x, y, w, h, tag, dim, big) => { const f = Math.min(big, w * 0.42, h * 0.3); return f < big * 0.28 ? '' : `<text x="${x + w / 2}" y="${y + h / 2 - (dim ? f * 0.1 : -f * 0.35)}" font-size="${f}" font-weight="800" text-anchor="middle" fill="#1d1b19" stroke="none">${tag}</text>${dim && w > f * 3.4 ? `<text x="${x + w / 2}" y="${y + h / 2 + f * 0.85}" font-size="${f * 0.62}" text-anchor="middle" fill="#4a423a" stroke="none">${dim}</text>` : ''}`; };
    const wallSvg = w => {
      const X0 = Math.round(w.w0 * 1000), Wm = Math.round((w.w1 - w.w0) * 1000), Hm = Math.round(w.h * 1000), ps = byWall.get(w.k) || [];
      return `<svg class="cutsvg" viewBox="-10 -10 ${Wm + 20} ${Hm + 20}"><rect x="0" y="0" width="${Wm}" height="${Hm}" fill="#fff" stroke="#b9afa3" stroke-width="8"/>
        ${ps.map(p => `<rect x="${p.x - X0}" y="${Hm - p.y - p.h}" width="${p.w}" height="${p.h}" fill="${col(p.id)}" stroke="#3a332d" stroke-width="7"/>`).join('')}
        ${w.open.map(o => `<rect x="${o.x * 1000 - X0}" y="${Hm - (o.y + o.h) * 1000}" width="${o.w * 1000}" height="${Math.min(o.h, w.h - o.y) * 1000}" fill="#fff" stroke="#8d8378" stroke-width="7" stroke-dasharray="40 28"/>`).join('')}
        ${ps.map(p => lab(p.x - X0, Hm - p.y - p.h, p.w, p.h, p.tag, `${p.w}×${p.h}`, 230)).join('')}</svg>`;
    };
    const sheetSvg = (m, bin) => `<svg class="cutsvg" viewBox="-10 -10 ${m.w + 20} ${m.h + 20}"><rect x="0" y="0" width="${m.w}" height="${m.h}" fill="#efebe5" stroke="#b9afa3" stroke-width="8"/>
      ${bin.map(q => `<rect x="${q.x}" y="${m.h - q.y - q.p.h}" width="${q.p.w}" height="${q.p.h}" fill="${col(m.id)}" stroke="#3a332d" stroke-width="7"/>${lab(q.x, m.h - q.y - q.p.h, q.p.w, q.p.h, q.p.tag, `${q.p.w}×${q.p.h}`, 200)}`).join('')}</svg>`;
    const full = (m, bin) => bin.length === 1 && bin[0].p.w >= m.w - 5 && bin[0].p.h >= m.h - 5 && !bin[0].p.cut.length;
    const runs = a => { const o = []; for (const v of a) { const l = o[o.length - 1]; if (l && l[1] === v - 1) l[1] = v; else o.push([v, v]); } return o.map(([x, y]) => x === y ? x : `${x}–${y}`).join(', '); };
    b.querySelector('#cutbody').innerHTML = `<div class="smhead"><div><h2>Кесиў картасы</h2><p>${esc(S.name)} · Neo Doors</p></div><div class="smtot"><b>${R.mats.reduce((v, m) => v + m.n, 0)} дана</b><span>таза ${num(R.net, 1)} м² · сатып алынады ${num(R.buy, 1)} м²</span></div></div>
      <div class="cutset smhint"><label class="field"><span>Ара изи (пила)</span><input inputmode="numeric" data-c="kerf" value="${CUT.kerf}"><em>мм</em></label><label class="field"><span>Запас</span><input inputmode="numeric" data-c="spare" value="${CUT.spare}"><em>%</em></label></div>
      <h3>Керекли материал</h3><div class="sml">${R.mats.map(m => `<div class="smi cut"><i style="background:${swatch('wall', m.id)}"></i><div class="smn"><b>${esc(WALLS[m.id].n)}</b><span>${num(m.w / 1000)} × ${num(m.h / 1000, 1)} м · таза ${num(m.net, 1)} м²${m.saved > 0 ? ` · қалдықтан ${m.saved} лист үнемленди` : ''}</span></div><div class="smc"><b>${m.n} дана</b><span>${m.base} + ${m.spare} запас</span></div><i class="cutdot" style="background:${col(m.id)}"></i></div>`).join('')}</div>
      <h3>Дийўаллар</h3><div class="cutw">${walls.map(w => `<figure><figcaption><b>${esc(w.name)}</b><span>${num(w.w1 - w.w0)} × ${num(w.h)} м</span></figcaption>${wallSvg(w)}</figure>`).join('')}</div>
      ${R.mats.map(m => { const cutB = m.bins.map((bin, i) => [bin, m.from + i + 1]).filter(([bin]) => !full(m, bin)), whole = m.bins.map((bin, i) => [bin, m.from + i + 1]).filter(([bin]) => full(m, bin)).map(x => x[1]);
        return `<h3>${esc(WALLS[m.id].n)} — листлер</h3>${whole.length ? `<p class="cutnote">Пүтин (кесилмейтуғын): <b>${m.pre}${runs(whole)}</b> — ${whole.length} дана</p>` : ''}${cutB.length ? `<div class="cuts">${cutB.map(([bin, n]) => `<figure><figcaption><b>№ ${m.pre}${n}</b></figcaption>${sheetSvg(m, bin)}</figure>`).join('')}</div>` : ''}`; }).join('')}
      <div class="note smhint">Номер дийўалдағы ҳәм листтеги бөлекте бирдей: «6A», «6B» — 6-листтен шыққан бөлеклер; «Р» — рейка. Бөлек тик турады (нағысы бурылмайды), кесиў шеттен-шетке туўры. Өлшемлер — миллиметр.</div>`;
  };
  b.onchange = e => { const k = e.target.dataset.c; if (!k) return; const v = Math.round(val(e.target.value)); CUT[k] = k === 'kerf' ? Math.min(10, Math.max(0, v || 0)) : Math.min(50, Math.max(0, v || 0)); try { localStorage.setItem('uy3d.cut', JSON.stringify(CUT)); } catch (er) { /* толы */ } draw(); };
  b.querySelector('#mclose').onclick = closeModal; b.querySelector('#cutprint').onclick = () => window.print();
  draw();
}
function smetaModal() {
  const m = smeta(S.plan, S.T);
  if (!m.items.length && !m.ceil.length) { toast('Алды менен дийўалға бамбук панель қойың'); return; }
  const rows = smetaRows(m), d = new Date(), date = [d.getDate(), d.getMonth() + 1, d.getFullYear()].map(v => String(v).padStart(2, '0')).join('.');
  const b = modal(`<div class="smhead"><div><h2>Бамбук панель сметасы</h2><p>${esc(S.name)} · ${date} · Neo Doors</p></div><div class="smtot"><b>${cntText(m)}</b><span>${num(m.area, 1)} м²</span></div></div>
    <div class="sml">${rows.map(r => `<div class="smi${r.thumb ? '' : ' x'}"><i style="background:${r.thumb || 'var(--ivory)'}"></i><div class="smn"><b>${esc(r.name)}</b><span>${esc(r.sub)}</span></div><div class="smc"><b>${r.qt}</b><span>${r.qs}</span></div>
      <label class="smp"><input inputmode="numeric" data-p="${r.k}" value="${r.price || ''}" placeholder="баҳасы"><em>${r.unit}</em></label><div class="sms" data-s="${r.k}"></div></div>`).join('')}</div>
    <div class="smsum"><span>Жәми</span><b id="smtotal"></b></div><p class="smhint" id="smhint"></p>
    <div class="note smhint">Сан раскрой менен есапланған: есик-терезе орны алып тасланады, кесиндилер басқа жерге пайдаланылады. Запас: +10%, кеминде 1 дана. Баҳаларды бир рет жазсаңыз, усы қурылмада сақланып қалады.</div>
    <div class="mact"><button class="btn go" id="smcopy">Текстин көшириў</button><button class="btn ink" id="smprint">PDF / басып шығарыў</button><button class="btn" id="mclose">Жабыў</button></div>`, true);
  const upd = () => {
    const rs = smetaRows(m); let total = 0, miss = 0;
    for (const r of rs) { total += r.sum; if (!r.price && r.thumb) miss++; b.querySelector(`[data-s="${r.k}"]`).textContent = r.sum ? money(r.sum) : '—'; }
    b.querySelector('#smtotal').textContent = total ? money(total) : '—';
    b.querySelector('#smhint').textContent = !total ? 'Баҳаларды жазың — сумма өзи есапланады.' : miss ? `${miss} декордың баҳасы жазылмаған — олар суммаға кирмеди.` : '';
  };
  b.oninput = e => { const k = e.target.dataset.p; if (!k) return; const v = +String(e.target.value).replace(/[^\d.]/g, ''); if (v > 0) PRICES[k] = v; else delete PRICES[k]; try { localStorage.setItem('uy3d.prices', JSON.stringify(PRICES)); } catch (er) { /* толы */ } upd(); };
  b.querySelector('#mclose').onclick = closeModal;
  b.querySelector('#smprint').onclick = () => window.print();
  b.querySelector('#smcopy').onclick = async () => {
    const t = smetaText(m); let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (er) { /* жоқ */ } ta.remove(); }
    toast(ok ? 'Смета тексти көширилди — Telegram ямаса WhatsApp қа қойың' : 'Көширип болмады');
  };
  upd();
}
function result(blob, name, title, text, is360) {
  const url = URL.createObjectURL(blob), file = new File([blob], name, { type: 'image/jpeg' }), can = navigator.canShare && navigator.canShare({ files: [file] });
  const b = modal(`<h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${is360 ? '<div class="pv" id="pv"><canvas></canvas></div>' : `<img class="res" src="${url}" alt="">`}
    <div class="mact"><a class="btn go" href="${url}" download="${name}">Жүклеп алыў</a>${can ? '<button class="btn ink" id="mshare">Жибериў</button>' : ''}<button class="btn" id="mclose">Жабыў</button></div>`, true);
  b.querySelector('#mclose').onclick = () => { closeModal(); setTimeout(() => URL.revokeObjectURL(url), 500); };
  if (can) b.querySelector('#mshare').onclick = () => navigator.share({ files: [file], title: 'Үй 3D' }).catch(() => {});
  if (is360) panoView(b.querySelector('#pv'), url);
}
// панораманы қараў: сүйреп бурыў
function panoView(host, url) {
  const cv = host.querySelector('canvas'), g = cv.getContext('2d'), img = new Image(); let yaw = 0, pitch = 0, raf = 0;
  const src = document.createElement('canvas'); let sd = null, SW = 0, SH = 0;
  const draw = () => {
    raf = 0; if (!sd) return; const W = cv.width = 480, H = cv.height = 270, out = g.createImageData(W, H), o = out.data, f = (W / 2) / Math.tan(0.62), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const dx = x - W / 2, dy = H / 2 - y, y1 = dy * cp + f * sp, z1 = f * cp - dy * sp, x2 = dx * cy + z1 * sy, z2 = z1 * cy - dx * sy;
      const lo = Math.atan2(x2, z2), la = Math.atan2(y1, Math.hypot(x2, z2)), u = ((lo / 6.2831853 + 0.5) % 1 + 1) % 1, v = 0.5 - la / 3.14159265;
      const j = (Math.min(SH - 1, v * SH | 0) * SW + Math.min(SW - 1, u * SW | 0)) * 4; o[i] = sd[j]; o[i + 1] = sd[j + 1]; o[i + 2] = sd[j + 2]; o[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  img.onload = () => { SW = src.width = 1600; SH = src.height = 800; const c = src.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, SW, SH); sd = c.getImageData(0, 0, SW, SH).data; ask(); }; img.src = url;
  let last = null; host.onpointerdown = e => { last = [e.clientX, e.clientY]; host.setPointerCapture(e.pointerId); };
  host.onpointermove = e => { if (!last) return; yaw -= (e.clientX - last[0]) * 0.005; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - last[1]) * 0.005)); last = [e.clientX, e.clientY]; ask(); };
  host.onpointerup = host.onpointercancel = () => { last = null; };
}
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
async function doShot() { h3.select(null, true); S.sel3 = null; panel(); result(await blobOf(h3.shot()), `uy-3d-${stamp()}.jpg`, 'Сүўрет таяр'); }
async function doPano() {
  if (h3.view !== 'walk') setView('walk');
  h3.select(null, true); S.sel3 = null; panel(); busy3('360° фото таярланып атыр…'); await frame(); await frame();
  try {
    const w = h3.lite ? 4096 : 6144, cv = h3.pano(w), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9));
    result(await gpano(blob, cv.width, cv.height), `uy-3d-360-${stamp()}.jpg`, '360° фото таяр', 'Сүйреп айландырып көриң. Жүклеп алынған файл телефон галереясында ҳәм Facebook-та 360° панорама болып ашылады.', true);
  } catch (e) { console.error(e); toast('360° фото шықпады. Қайта байқап көриң'); }
  busy3();
}
function busy3(t) { const el = $('#render'); el.hidden = !t; if (t) { $('#rt').textContent = t; $('#rp').style.width = '100%'; $('#rs').hidden = true; $('#rstop').parentElement.hidden = true; } else { $('#rs').hidden = false; $('#rstop').parentElement.hidden = false; } }
/* ---------- Реал фото: AI (тири фотодай) ямаса есаплап шығарыў ---------- */
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
// ҳәзирги көринис: AI қабыллайтуғын ең жақын қатнасқа кесилген JPEG
async function aiShot() {
  const im = await loadImg(h3.shot('image/jpeg', 0.92)), r0 = im.width / im.height, [, r] = nearRatio(r0); let w = im.width, h = im.height;
  if (r0 > r) w = Math.round(h * r); else h = Math.round(w / r);
  const k = Math.min(1, 1536 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, 0, 0, c.width, c.height);
  return { url: c.toDataURL('image/jpeg', 0.9), ratio: r };
}
let aiRun = 0;
async function photoMenu() {
  if (h3.photoing) return; h3.select(null, true); S.sel3 = null; panel(); await frame();
  const shot = await aiShot(), house = h3.view === 'orbit', run = ++aiRun; let eve = false, ai = null, busy = false, n = 0;
  const b = modal(`<h2>Реал фото</h2><div class="aibox" id="aibox"></div><p class="aimsg" id="aimsg"></p>
    <div class="chips" id="ailight"><button data-l="day" class="on">Күндизги жарық</button><button data-l="eve">Кешки жарық</button></div>
    <div class="mact" id="aiact"></div>
    <p class="smhint" id="aihint"></p>
    <div class="aikey" id="aikey" hidden><label class="field"><span>Google AI гилти</span><input id="aikeyin" style="width:58%;text-align:left" autocomplete="off" spellcheck="false" placeholder="AIza…"></label>
      <p>Гилт aistudio.google.com сайтынан алынады ҳәм тек усы браузерде сақланады. Бос қалдырсаңыз, гилтсиз (бийпул) хызмет исленеди.</p><div class="cols"><button class="btn sm ink" id="aikeysave">Сақлаў</button><button class="btn sm" id="aikeyoff">Жабыў</button></div></div>`, true);
  const live = () => run === aiRun && !$('#modal').hidden && b.querySelector('#aibox'), q = s => b.querySelector(s);
  const hint = () => { q('#aihint').innerHTML = `AI фото: 20–60 секунд, интернет керек. ${aiKey() ? 'Өз Google гилтиңиз бенен исленеди.' : 'Биринши рет киши айна ашылады — онда бийпул аккаунт өзи жасалады; жасалмаса, сол айнада «Sign up with Google» ди басың.'} Бүгин және ${aiLeft()} сүўрет алыўға болады. <button class="lnkb" id="aikeybtn">${aiKey() ? 'Гилтти өзгертиў' : 'Өз Google гилтим бар'}</button>`; q('#aikeybtn').onclick = () => { q('#aikey').hidden = false; q('#aikeyin').value = aiKey(); q('#aikeyin').focus(); }; };
  const draw = (state, text) => {
    const box = q('#aibox'), act = q('#aiact'); q('#aimsg').textContent = state === 'err' ? text : ''; q('#aimsg').hidden = state !== 'err'; q('#ailight').hidden = state === 'wait';
    if (state === 'ok') {
      box.innerHTML = `<div class="cmp" id="cmp" style="--p:14%"><img src="${ai}" alt=""><div class="cmpb"><img src="${shot.url}" alt=""></div><i></i><span class="l">3D</span><span class="r">AI фото</span></div>`; cmpBind(q('#cmp'));
      act.innerHTML = `<button class="btn go" id="aisave">Жүклеп алыў</button>${navigator.canShare ? '<button class="btn ink" id="aishare">Жибериў</button>' : ''}<button class="btn" id="aigo">Және бир вариант</button><button class="btn" id="mclose">Жабыў</button>`;
      const file = async () => { const im = await loadImg(ai), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.93)); return new File([bl], `uy-3d-ai-${stamp()}.jpg`, { type: 'image/jpeg' }); };
      q('#aisave').onclick = async () => { const f = await file(), u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
      if (q('#aishare')) q('#aishare').onclick = async () => { const f = await file(); if (navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'Үй 3D' }).catch(() => {}); else q('#aisave').click(); };
    } else {
      box.innerHTML = `<div class="cmp"><img src="${shot.url}" alt="">${state === 'wait' ? `<div class="aiwait"><i class="spinr"></i><b>${text}</b></div>` : ''}</div>`;
      act.innerHTML = state === 'wait' ? '<button class="btn" id="mclose">Бийкарлаў</button>' : `<button class="btn go" id="aigo">✨ AI фото — тири фотодай</button><button class="btn" id="aipt">AI сыз есаплаў (баяў)</button><button class="btn" id="mclose">Жабыў</button>`;
    }
    q('#mclose').onclick = () => { aiRun++; closeModal(); };
    if (q('#aigo')) q('#aigo').onclick = go; if (q('#aipt')) q('#aipt').onclick = () => { aiRun++; closeModal(); doPhoto(); };
    hint();
  };
  // түйме басылғанда шақырылады (киши айна ашыўға рухсат бар)
  async function go() {
    if (busy) return; busy = true;
    try {
      if (!aiKey()) { draw('wait', 'AI хызмети жүкленип атыр…'); await puterLoad(); if (!live()) return; if (!puterIn()) { draw('wait', 'Ашылған киши айнада кириў күтилип атыр… Айнада қызыл қәте шықса — «Sign up with Google» ди басып, Google аккаунтыңызды таңлаң'); await puterSignIn(); if (!live()) return; } }
      draw('wait', 'AI сүўрет салып атыр… 20–60 секунд');
      const url = await aiGenerate(shot.url, { ratio: shot.ratio, evening: eve, house, alt: n > 0 }); if (!live()) return;
      ai = url; n++; busy = false; draw('ok');
    } catch (e) {
      busy = false; if (!live()) return; console.warn('AI фото', e && e.detail ? e.detail : e);
      draw('err', e && e.message ? e.message : 'AI фото шықпады — қайта урынып көриң.'); if (e && e.key) { q('#aikey').hidden = false; q('#aikeyin').value = aiKey(); }
    }
  }
  q('#ailight').onclick = e => { const t = e.target.closest('button'); if (!t || busy) return; eve = t.dataset.l === 'eve'; b.querySelectorAll('#ailight button').forEach(x => x.classList.toggle('on', x === t)); };
  q('#aikeysave').onclick = () => { aiSetKey(q('#aikeyin').value); q('#aikey').hidden = true; hint(); toast(aiKey() ? 'Гилт сақланды' : 'Гилт алып тасланды — бийпул хызмет исленеди'); };
  q('#aikeyoff').onclick = () => { q('#aikey').hidden = true; };
  draw('idle');
  if (!aiKey()) puterLoad().catch(() => {}); // алдын ала жүклеў: түйме басылғанда киши айна бирден ашылады
}
// алдын / кейин: сызықты сүйреп салыстырыў
function cmpBind(box) {
  const set = p => box.style.setProperty('--p', Math.max(0, Math.min(100, p)) + '%'); let on = false;
  const at = e => { const r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
  box.addEventListener('pointerdown', e => { on = true; try { box.setPointerCapture(e.pointerId); } catch (er) { /* */ } at(e); });
  box.addEventListener('pointermove', e => { if (on) at(e); });
  box.addEventListener('pointerup', () => { on = false; }); box.addEventListener('pointercancel', () => { on = false; });
}
async function doPhoto() {
  if (h3.photoing) return; h3.select(null, true); S.sel3 = null; panel(); if (phone()) sheet(false);
  $('#render').hidden = false; $('#rp').style.width = '2%'; $('#rt').textContent = 'Реал фото таярланып атыр…'; await frame();
  const t0 = performance.now();
  try {
    const url = await h3.photo((k, comp) => { $('#rp').style.width = Math.max(2, k * 100) + '%'; const left = k > 0.04 ? (performance.now() - t0) / k * (1 - k) / 1000 : 0; $('#rt').textContent = comp || k === 0 ? 'Сахна таярланып атыр…' : `Реал фото · ${Math.round(k * 100)}%${left > 3 ? ` · ~${left > 90 ? Math.round(left / 60) + ' мин' : Math.round(left) + ' сек'}` : ''}`; });
    $('#render').hidden = true;
    if (url) result(await blobOf(url), `uy-3d-foto-${stamp()}.jpg`, 'Реал фото таяр', 'Жарық ҳәм саялар ҳақыйқый нурлар менен есапланды.');
  } catch (e) {
    console.error(e); $('#render').hidden = true;
    toast('Бул қурылмада реал фото есапланбады — әпиўайы сүўрет алынды'); result(await blobOf(h3.shot()), `uy-3d-${stamp()}.jpg`, 'Сүўрет таяр');
  }
}

/* ---------- меню ---------- */
function menu() {
  const b = modal(`<h2>Жойбар</h2><div class="mlist">
    <button data-m="new"><span>＋</span><div>Жаңа жойбар<small>Сызылма жүклеў ямаса өзиң сызыў</small></div></button>
    <button data-m="list"><span>▤</span><div>Сақланған жойбарлар<small>Бул қурылмада сақланады</small></div></button>
    <button data-m="name"><span>✎</span><div>Атын өзгертиў<small>${esc(S.name)}</small></div></button>
    <button data-m="demo"><span>⌂</span><div>Үлги үй<small>3 бөлмели таяр мысал</small></div></button>
    <button data-m="exp"><span>⇩</span><div>Файлға сақлаў<small>Жойбарды .json файл етип алыў</small></div></button>
    <button data-m="imp"><span>⇧</span><div>Файлдан ашыў<small>Сақланған .json жойбар</small></div></button>
    </div><div class="mact"><button class="btn" id="mclose">Жабыў</button></div>`);
  b.querySelector('#mclose').onclick = closeModal;
  b.querySelectorAll('[data-m]').forEach(x => x.onclick = () => MENU[x.dataset.m]());
}
const MENU = {
  new() { closeModal(); saveNow(); S.drawing = false; setStepPlan(); openPlan(blank(), null, 'Жаңа жойбар'); },
  demo() { closeModal(); saveNow(); setStepPlan(); S.drawing = true; openPlan(sample(), null, 'Үлги үй'); S.note = 'Бул — үлги үй. Дийўалларды өзгертип көриң ямаса «3D үй» ге өтиң.'; panel(); },
  name() { const b = modal(`<h2>Жойбар аты</h2><label class="field"><span>Аты</span><input id="pn" style="width:60%;text-align:left" maxlength="40" value="${esc(S.name)}"></label><div class="mact"><button class="btn go" id="ok">Сақлаў</button><button class="btn" id="mclose">Бийкарлаў</button></div>`); b.querySelector('#mclose').onclick = closeModal; b.querySelector('#ok').onclick = () => { S.name = b.querySelector('#pn').value.trim() || S.name; saveNow(); closeModal(); }; },
  list() {
    saveNow(); const idx = LS.get('uy3d.idx', []);
    const b = modal(`<h2>Жойбарлар</h2>${idx.length ? `<div class="mlist">${idx.map(p => `<div class="proj"><button data-o="${p.id}">${p.thumb ? `<img src="${p.thumb}" alt="">` : ''}<div>${esc(p.name)}<small>${p.rooms || 0} бөлме · ${new Date(p.t).toLocaleDateString('ru-RU')}</small></div></button><button class="x" data-x="${p.id}" aria-label="Өшириў">×</button></div>`).join('')}</div>` : '<p>Еле сақланған жойбар жоқ.</p>'}<div class="mact"><button class="btn" id="mclose">Жабыў</button></div>`);
    b.querySelector('#mclose').onclick = closeModal;
    b.querySelectorAll('[data-o]').forEach(x => x.onclick = async () => { closeModal(); setStepPlan(); S.drawing = true; if (!await openStored(x.dataset.o)) toast('Жойбар табылмады'); });
    b.querySelectorAll('[data-x]').forEach(x => x.onclick = () => { const id = x.dataset.x; if (id === S.id) { toast('Ашық турған жойбар өширилмейди'); return; } LS.del('uy3d.p.' + id); LS.set('uy3d.idx', LS.get('uy3d.idx', []).filter(p => p.id !== id)); idb.del(id); MENU.list(); });
  },
  exp() { closeModal(); const blob = new Blob([JSON.stringify({ app: 'uy-3d', name: S.name, plan: S.plan })], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (S.name || 'uy-3d').replace(/[^\wа-яёәғқңөүўҳ -]/gi, '').trim().replace(/\s+/g, '-') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  imp() { closeModal(); $('#jfile').click(); },
};
function setStepPlan() { if (S.step !== 'plan') { S.step = 'plan'; document.body.dataset.step = 'plan'; $$('#steps button').forEach(b => b.classList.toggle('on', b.dataset.step === 'plan')); ed.resize(); } setTool('select'); }

/* ---------- басланыў ---------- */
function init() {
  ed = new Editor($('#cv'), {
    onSelect(s) { S.selP = s; panel(); if (s && phone()) sheet(true); },
    onChange: changed, onToast: toast,
    onMeasure(d) {
      const b = modal(`<h2>Өлшемди дүзетиў</h2><p>Белгиленген аралық ҳәзир <b>${num(d)} м</b>. Ҳақыйқатында неше метр?</p><label class="field"><span>Ҳақыйқый узынлығы</span><input id="mv" inputmode="decimal" value="${num(d)}"><em>м</em></label><div class="mact"><button class="btn go" id="ok">Дүзетиў</button><button class="btn" id="mclose">Бийкарлаў</button></div>`);
      b.querySelector('#mclose').onclick = closeModal; const inp = b.querySelector('#mv'); inp.focus(); inp.select();
      b.querySelector('#ok').onclick = () => { const v = val(inp.value); closeModal(); if (v > 0.05 && v < 200) { delete S.plan.by; ed.rescale(v / d); setTool('select'); toast('Өлшем дүзетилди'); } };
    },
  });
  $('#steps').onclick = e => { const b = e.target.closest('button'); if (b) setStep(b.dataset.step); };
  $('#tools').onclick = e => { const b = e.target.closest('button'); if (b) { setTool(b.dataset.tool); if (phone() && b.dataset.tool !== 'select') sheet(false); } };
  $('#undo').onclick = () => travel(-1); $('#redo').onclick = () => travel(1); $('#menu').onclick = menu;
  $('#fit').onclick = () => ed.fit();
  $('#bga').oninput = e => { if (ed.bg) { ed.bg.a = e.target.value / 100; S.plan.bg.a = ed.bg.a; ed.draw(); save(); } };
  $('#up1').onclick = () => $('#file').click(); $('#cam1').onclick = () => $('#camfile').click();
  $('#demo1').onclick = () => MENU.demo(); $('#draw1').onclick = () => { S.drawing = true; startUI(); setTool('wall'); if (phone()) sheet(false); };
  for (const id of ['#file', '#camfile']) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; loadDrawing(f); };
  $('#jfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()), p = j.plan || j; if (!Array.isArray(p.walls)) throw 0; delete p.bg; setStepPlan(); S.drawing = true; openPlan(p, null, j.name || f.name.replace(/\.json$/i, '')); toast('Жойбар ашылды'); } catch (er) { toast('Бул файл жойбар емес'); } };
  // сүўретти сүйреп таслаў ҳәм буферден қойыў
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) { setStepPlan(); loadDrawing(f); } });
  addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(f => /^image\//.test(f.type)); if (f && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { setStepPlan(); loadDrawing(f); } });

  const P = $('#panel');
  P.onclick = e => { const b = e.target.closest('[data-a]'); if (b && ACT[b.dataset.a]) ACT[b.dataset.a](b.dataset, b); };
  P.onchange = e => { const f = e.target.dataset.f; if (!f || !FLD[f]) return; const v = val(e.target.value); if (isFinite(v)) FLD[f](v, e.target); else panel(); };
  P.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.f) e.target.blur(); };
  $('#grip').onclick = () => sheet(document.body.classList.contains('shut'));
  $('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };

  // 3D басқарыў
  $('#viewseg').onclick = e => { const b = e.target.closest('button'); if (b) { const s = S.sel3 && S.sel3.room; setView(b.dataset.view, b.dataset.view === 'walk' && s ? s : undefined); } };
  $('#rooms').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (h3.view === 'walk') setView('walk', b.dataset.room); else ACT.rsel({ id: b.dataset.room }); };
  $('#wallbtn').onclick = () => wallMode(!S.wm); $('#wcancel').onclick = () => wallMode(false);
  $('#spin').onclick = e => { const on = !h3.spin; h3.setSpin(on); e.currentTarget.classList.toggle('on', on); };
  $('#gl').addEventListener('pointerdown', () => $('#spin').classList.remove('on'));
  $('#full').onclick = () => { const on = !document.body.classList.contains('fs'); document.body.classList.toggle('fs', on); try { if (on) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* iOS */ } };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('fs'); });
  $('#shot').onclick = doShot; $('#pano').onclick = doPano; $('#photo').onclick = photoMenu;
  $('#rstop').onclick = () => h3.stopPhoto && h3.stopPhoto(true); $('#rcancel').onclick = () => h3.stopPhoto && h3.stopPhoto(false);
  // жүриў түймелери: басып турса даўам етеди
  let hold = 0; const mv = k => { if (k === 'f') h3.step(1, 0); else if (k === 'b') h3.step(-1, 0); else h3.look(k === 'l' ? 0.07 : -0.07, 0); };
  $('#pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); mv(b.dataset.mv); clearInterval(hold); hold = setInterval(() => mv(b.dataset.mv), 60); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('#pad').addEventListener(ev, () => clearInterval(hold));

  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); travel(e.shiftKey ? 1 : -1); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); travel(1); return; }
    if (k === 'escape') { if (!$('#modal').hidden) closeModal(); else if (S.wm) { if (S.wm.a) { S.wm.a = null; S.wm.len = 0; h3.setDraft(null, null); wbar(); } else wallMode(false); } else if (S.step === 'plan') { if (ed.draft) { ed.draft = null; ed.draw(); } else if (ed.tool !== 'select') setTool('select'); else ed.select(null); } else ACT.back(); return; }
    if (k === 'delete' || k === 'backspace') {
      if (S.step === 'plan' && S.selP) { if (S.selP.type === 'wall') ACT.pdel(); else if (S.selP.type === 'op') ACT.odel(); }
      else if (S.step === '3d' && S.sel3) { if (S.sel3.kind === 'item') ACT.idel(); else if (S.sel3.kind === 'op') ACT.odel(); }
      return;
    }
    if (S.step === '3d' && h3 && h3.view === 'walk') {
      const m = { w: [1, 0], arrowup: [1, 0], s: [-1, 0], arrowdown: [-1, 0], a: [0, -1], d: [0, 1] }[k];
      if (m) { e.preventDefault(); h3.step(m[0], m[1]); } else if (k === 'arrowleft' || k === 'q') { e.preventDefault(); h3.look(0.08, 0); } else if (k === 'arrowright' || k === 'e') { e.preventDefault(); h3.look(-0.08, 0); }
    }
  });
  addEventListener('pagehide', saveNow); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

  if (phone()) sheet(false);
  const q = new URLSearchParams(location.search), cur = LS.get('uy3d.cur');
  (async () => {
    if (q.has('demo')) { S.drawing = true; openPlan(sample(), null, 'Үлги үй'); if (q.get('demo') === '3d') setStep('3d'); }
    else if (!(cur && await openStored(cur))) openPlan(blank(), null, 'Жаңа жойбар');
    else S.drawing = true;
    startUI();
  })();
  // өз панельлер (IndexedDB) кешигип келеди: келгеннен кейин 3D ҳәм панель жаңаланады
  loadMine().then(n => { if (!n || !S.plan) return; if (h3 && S.step === '3d') { h3.setPlan(S.plan, true); if (S.sel3) h3.select(S.sel3, true); } panel(); }).catch(e => console.warn(e));
  addEventListener('focus', () => { const j = JSON.stringify(STOCK); STOCK = stockMap(); if (JSON.stringify(STOCK) !== j) panel(); });
  window.uy = { S, get ed() { return ed; }, get h3() { return h3; }, setStep, setView, loadDrawing, ACT, FLD };
}
init();
