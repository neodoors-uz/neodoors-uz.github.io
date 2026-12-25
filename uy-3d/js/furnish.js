/* Үй 3D — интерьер: бөлме түрлери, дизайн стильлери ҳәм мебельди автомат жайластырыў.
   Мебель дийўал бойлап қойылады: есик алды бос қалады, бийик затлар терезени жаппайды, затлар бир-бирине кирмейди. */
import { SIZE } from './models.js?v=f184070';
import { PROPS } from './props.js?v=f184070';
import { inPoly, uid, faceKey } from './plan.js?v=f184070';

export const TYPES = { zal: 'Зал', jataq: 'Жатақ', asxana: 'Асхана', vanna: 'Ванна', daliz: 'Дәлиз', bala: 'Балалар', kabinet: 'Кабинет', bos: 'Бос' };
export const NAMES = { sofa: 'Диван', arm: 'Кресло', lounge: 'Кресло, айланатуғын', chair: 'Отырғыш', ctable: 'Журнал столы', ctable2: 'Журнал столы, қара', bed: 'Кроват', night: 'Тумба, лампа', tv: 'ТВ, тумба', console: 'Комод', dining: 'Асхана столы', desk: 'Жумыс столы', shelf: 'Китап шкафы', wardrobe: 'Кийим шкафы', side: 'Кишкене стол', plant: 'Гүл, үлкен', plant2: 'Гүл, кишкене', flamp: 'Торшер', pend: 'Аспа лампа', rug: 'Гилем', art: 'Сүўрет', curt: 'Перде', ...Object.fromEntries(Object.entries(PROPS).map(([k, v]) => [k, v.n])) };
export const CATALOG = [['Жумсақ мебель', ['sofa', 'arm', 'lounge', 'chair']], ['Стол ҳәм шкаф', ['ctable', 'ctable2', 'dining', 'desk', 'side', 'tv', 'console', 'shelf', 'wardrobe']], ['Жатақ', ['bed', 'night']], ['Ас үй ҳәм ванна', ['kitchen', 'fridge', 'bath', 'shower', 'toilet', 'sink', 'mirror', 'washer']], ['Декор', ['rug', 'art', 'plant', 'plant2', 'flamp', 'pend', 'curt']]];
export const sizeOf = k => SIZE[k] || PROPS[k];

/* Стиль: бөлме түрине қарай дийўал (w), акцент дийўал (a), пол (f), потолок (c); есик реңи, ас үй реңи, сыртқы дийўал */
export const STYLES = {
  zaman: { n: 'Заманагөй', sw: ['#f3f0ea', '#b98f5e', '#3c3f42'], door: 'aq', entry: 'grafit', kitchen: 'grafit', out: 'sut', def: { w: 'aq', f: 'oak', c: 'aq' }, zal: { a: 'reyka' }, jataq: { w: 'greyj', a: 'tengiz' }, bala: { a: 'kok' }, kabinet: { a: 'grafit' }, asxana: { f: 'plitka' }, vanna: { w: 'kafel', f: 'plitkas' }, daliz: {} },
  bambuk: { n: 'Бамбук панель', sw: ['#eae0ce', '#987652', '#323337'], door: 'emen', entry: 'grafit', kitchen: 'grafit', out: 'sut', def: { w: 'sut', f: 'oak', c: 'aq' }, zal: { a: 'b-reyka-oak' }, jataq: { a: 'b-textile-boucle' }, bala: { a: 'b-solid-olive' }, kabinet: { a: 'b-reyka-graphite' }, asxana: { a: 'b-marble-calacatta', f: 'plitka' }, vanna: { w: 'b-marble-carrara', f: 'plitkas' }, daliz: { a: 'b-wood-natural-oak' } },
  tayhu: { n: 'TAYHU панель', sw: ['#e6dccb', '#8a5a40', '#3a3432'], door: 'emen', entry: 'grafit', kitchen: 'grafit', out: 'sut', def: { w: 'sut', f: 'oak', c: 'aq' }, zal: { a: 't-b-340', mix: 'duo' }, jataq: { a: 't-b-342', mix: 'slat' }, bala: { a: 't-b-584' }, kabinet: { a: 't-b-259' }, asxana: { a: 't-b-229', f: 'plitka' }, vanna: { w: 't-b-29', f: 'plitkas' }, daliz: { a: 't-b-243' } },
  klassika: { n: 'Классика', sw: ['#ebe2d0', '#efece5', '#8a5a3a'], door: 'aq', entry: 'goza', kitchen: 'aq', out: 'bej', def: { w: 'sut', f: 'parket', c: 'aq' }, zal: { a: 'molding' }, jataq: { w: 'bej', a: 'gul' }, bala: { a: 'jolaqk' }, kabinet: { a: 'izumrud' }, asxana: { f: 'shax' }, vanna: { w: 'kafelb', f: 'plitka' }, daliz: { a: 'molding' } },
  skandi: { n: 'Скандинав', sw: ['#f3f0ea', '#a9b59a', '#e0d6c4'], door: 'aq', entry: 'sur', kitchen: 'aq', out: 'aq', def: { w: 'aq', f: 'white', c: 'aq' }, zal: { a: 'jasil' }, jataq: { a: 'qizgilt' }, bala: { a: 'sari' }, kabinet: { a: 'kok' }, asxana: { f: 'plitka' }, vanna: { w: 'kaban', f: 'shax' }, daliz: {} },
  loft: { n: 'Лофт', sw: ['#b9b9b6', '#a5563c', '#2b2a2a'], door: 'grafit', entry: 'grafit', kitchen: 'agash', out: 'sur', def: { w: 'greyj', f: 'wenge', c: 'aq' }, zal: { a: 'kirpishq' }, jataq: { a: 'beton' }, bala: { a: 'kirpish' }, kabinet: { a: 'kirpishq' }, asxana: { a: 'kirpish', f: 'beton' }, vanna: { w: 'kafelq', f: 'beton' }, daliz: { a: 'beton' } },
  jilli: { n: 'Жыллы минимал', sw: ['#dccdb6', '#6b4a33', '#5d6b58'], door: 'emen', entry: 'goza', kitchen: 'jasil', out: 'qum', def: { w: 'bej', f: 'walnut', c: 'aq' }, zal: { a: 'agash' }, jataq: { w: 'sut', a: 'reykag' }, bala: { a: 'jasil' }, kabinet: { a: 'zaytun' }, asxana: { f: 'plitka' }, vanna: { w: 'kafelb', f: 'plitkas' }, daliz: {} },
  lyuks: { n: 'Люкс', sw: ['#cfc8bd', '#1d1e20', '#c9a24a'], door: 'venge', entry: 'venge', kitchen: 'kok', out: 'greyj', def: { w: 'greyj', f: 'marble', c: 'glyanec' }, zal: { a: 'mramor' }, jataq: { w: 'sut', a: 'rombq', f: 'walnut' }, bala: { f: 'oak', a: 'romb' }, kabinet: { a: 'grafitt', f: 'graphite' }, asxana: { a: 'mramor' }, vanna: { w: 'mramor', f: 'graphite' }, daliz: { a: 'reykaq' } },
};

// бөлме түрин шамалаў (майданы, кириў есиги, есик саны бойынша)
export function guessTypes(plan, T) {
  const todo = T.rooms.filter(r => !r.meta.type); if (!todo.length) return;
  const doors = r => { let n = 0, entry = false; for (const s of r.sides) for (const o of plan.ops) if (o.wall === s.edge.wall.id && o.at > s.edge.s0 && o.at < s.edge.s1) { if (o.type === 'window') continue; n++; if (o.type === 'entry' || (s.side === 'L' ? s.edge.R : s.edge.L) === null) entry = true; } return { n, entry }; };
  const windows = r => r.sides.reduce((n, s) => n + plan.ops.filter(o => o.wall === s.edge.wall.id && o.type === 'window' && o.at > s.edge.s0 && o.at < s.edge.s1).length, 0);
  const has = t => T.rooms.some(r => r.meta.type === t);
  const list = todo.slice().sort((a, b) => a.area - b.area), info = new Map(list.map(r => [r, doors(r)]));
  if (T.rooms.length === 1) { list[0].meta.type = 'zal'; return; }
  for (const r of list) if (!r.meta.type && r.area < 6.2 && (!has('vanna') || r.area < 2.6)) r.meta.type = 'vanna';
  for (const r of list) if (!r.meta.type && (info.get(r).entry && r.area < 16 || info.get(r).n >= 3 && r.area < 14 || r.area < 6.2)) r.meta.type = 'daliz';
  const rest = () => list.filter(r => !r.meta.type);
  if (!has('zal') && rest().length) rest()[rest().length - 1].meta.type = 'zal';
  if (!has('asxana') && rest().length) { const c = rest().filter(r => windows(r) > 0); (c.find(r => r.area >= 7) || c[0] || rest()[0]).meta.type = 'asxana'; }
  for (const r of rest()) r.meta.type = 'jataq';
}

export function applyStyle(plan, T, id) {
  const st = STYLES[id] || STYLES.zaman; plan.style = id; plan.out = st.out; plan.faces = {}; plan.mix = {};
  for (const r of T.rooms) { const o = { ...st.def, ...(st[r.meta.type] || {}) }; r.meta.wall = o.w; r.meta.floor = o.f; r.meta.ceil = o.c; }
  for (const o of plan.ops) if (o.type === 'door') o.c = st.door; else if (o.type === 'entry') o.c = st.entry;
}

/* ---------- геометрия ---------- */
// бөлмениң дийўаллары: бир сызықта жатқан қабырғалар бир «жүриске» бириктириледи
export function runsOf(room, T, plan) {
  const N = T.nodes, runs = [];
  for (const s of room.sides) {
    const e = s.edge, fwd = s.side === 'L', a = N[fwd ? e.u : e.v], b = N[fwd ? e.v : e.u], L = Math.hypot(b.x - a.x, b.y - a.y), d = [(b.x - a.x) / L, (b.y - a.y) / L];
    const blocks = plan.ops.filter(o => o.wall === e.wall.id && o.at > e.s0 - 0.01 && o.at < e.s1 + 0.01).map(o => { const c = fwd ? o.at - e.s0 : e.s1 - o.at; return { a: c - o.w / 2, b: c + o.w / 2, kind: o.type === 'window' ? 'window' : 'door', sill: o.sill || 0, top: (o.sill || 0) + o.h, id: o.id }; });
    const last = runs[runs.length - 1];
    if (last && last.d[0] * d[0] + last.d[1] * d[1] > 0.999) { for (const q of blocks) last.blocks.push({ ...q, a: q.a + last.L, b: q.b + last.L }); last.L += L; last.off = Math.max(last.off, e.t / 2); last.sides.push(s); }
    else runs.push({ p: [a.x, a.y], d, n: [-d[1], d[0]], L, off: e.t / 2, blocks, sides: [s] });
  }
  if (runs.length > 1) { const f = runs[0], l = runs[runs.length - 1]; if (f.d[0] * l.d[0] + f.d[1] * l.d[1] > 0.999) { for (const q of f.blocks) l.blocks.push({ ...q, a: q.a + l.L, b: q.b + l.L }); l.L += f.L; l.off = Math.max(l.off, f.off); l.sides.push(...f.sides); runs.shift(); } }
  return runs;
}
const corners = r => { const [ax, ay] = r.ax, [bx, by] = [-ay, ax]; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [r.cx + ax * r.hw * i + bx * r.hd * j, r.cy + ay * r.hw * i + by * r.hd * j]); };
function overlap(p, q, m = 0) {
  const A = corners(p), B = corners(q);
  for (const r of [p, q]) for (const ax of [r.ax, [-r.ax[1], r.ax[0]]]) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const c of A) { const v = c[0] * ax[0] + c[1] * ax[1]; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const c of B) { const v = c[0] * ax[0] + c[1] * ax[1]; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 + m <= b0 || b1 + m <= a0) return false;
  }
  return true;
}

class Layout {
  constructor(plan, T, room) {
    this.plan = plan; this.room = room; this.H = plan.H; this.runs = runsOf(room, T, plan); this.rects = []; this.items = [];
    this.zones = []; this.zonesT = []; // есик алды бос қалады: әдетте 0,8 м; тар бөлмеде (tight) 0,5 м
    const mk = (r, b, dp) => { const s = (b.a + b.b) / 2; return { cx: r.p[0] + r.d[0] * s + r.n[0] * (r.off + dp / 2), cy: r.p[1] + r.d[1] * s + r.n[1] * (r.off + dp / 2), hw: (b.b - b.a) / 2 + 0.05, hd: dp / 2, ax: r.d }; };
    for (const r of this.runs) for (const b of r.blocks) if (b.kind === 'door') { this.zones.push(mk(r, b, room.meta.type === 'vanna' ? 0.55 : 0.8)); this.zonesT.push(mk(r, b, 0.5)); }
    this.longest = this.runs.slice().sort((a, b) => b.L - a.L);
  }
  dims(k, o = {}) { const s = sizeOf(k); return { w: o.w || s.w, d: o.d || s.d, h: o.h || s.h }; }
  inside(rect, pad = 0.14) { return corners({ ...rect, hw: rect.hw + pad, hd: rect.hd + pad }).every(([x, y]) => inPoly(this.room.poly, x, y) && !this.room.holes.some(h => inPoly(h, x, y))); }
  ok(rect, o = {}) {
    if (!o.loose && !this.inside(rect, o.pad ?? 0.14)) return false;
    if (!o.overDoor && (o.tight ? this.zonesT : this.zones).some(z => overlap(rect, z))) return false;
    if (!o.ghost && this.rects.some(q => !q.ghost && overlap(rect, q, o.m ?? 0.04))) return false;
    return true;
  }
  add(k, x, y, r, rect, o = {}) {
    const d = this.dims(k, o), it = { id: uid('i'), k, x, y, r, room: this.room.id };
    if (o.w) it.w = o.w; if (o.d) it.d = o.d; if (o.h) it.h = o.h; if (o.e != null) it.e = o.e; if (o.c) it.c = o.c;
    this.items.push(it); if (rect) this.rects.push({ ...rect, ghost: !!o.ghost, k }); void d; return it;
  }
  // дийўалға арқасын тиреп: run бойлап s (орайы)
  wallRect(run, s, k, o = {}) {
    const { w, d, h } = this.dims(k, o), gap = o.gap ?? 0.025, dist = run.off + gap + d / 2;
    if (s - w / 2 < 0.04 || s + w / 2 > run.L - 0.04) return null;
    for (const b of run.blocks) { if (s + w / 2 <= b.a - 0.05 || s - w / 2 >= b.b + 0.05) continue; if (b.kind === 'door') return null; const e = o.e || 0; if (!(e + h <= b.sill + (o.under ? 0.4 : 0.15) || e >= b.top + 0.05)) return null; }
    const rect = { cx: run.p[0] + run.d[0] * s + run.n[0] * dist, cy: run.p[1] + run.d[1] * s + run.n[1] * dist, hw: w / 2, hd: d / 2, ax: run.d };
    // арқасы дийўалда: ишинде екенин алдыңғы бөлеги бойынша тексеремиз
    const test = { ...rect, cx: rect.cx + run.n[0] * 0.12, cy: rect.cy + run.n[1] * 0.12, hd: Math.max(0.02, rect.hd - 0.12) };
    if (!o.loose && !corners({ ...test, hw: test.hw + 0.1 }).every(([x, y]) => inPoly(this.room.poly, x, y))) return null;
    if (!this.ok(rect, { ...o, loose: true })) return null;
    return rect;
  }
  onWall(k, run, pref, o = {}) {
    const { w } = this.dims(k, o); if (pref == null) pref = run.L / 2;
    pref = Math.max(w / 2 + 0.05, Math.min(run.L - w / 2 - 0.05, pref));
    for (let i = 0; i <= run.L / 0.1 + 1; i++) for (const sg of i ? [1, -1] : [1]) {
      const s = pref + sg * i * 0.1, rect = this.wallRect(run, s, k, o); if (!rect) continue;
      const it = this.add(k, rect.cx, rect.cy, Math.atan2(run.n[0], run.n[1]), rect, o); it._run = run; it._s = s; return it;
    }
    return null;
  }
  // кроват узын қапталы менен дийўалға тақалып (тар бөлме ушын)
  sideBed(runs, o) {
    const len = o.d, wid = o.w;
    for (const run of runs) for (let i = 0; i <= run.L / 0.1 + 1; i++) for (const sg of i ? [1, -1] : [1]) {
      const s = run.L / 2 + sg * i * 0.1, rect = this.wallRect(run, s, 'bed', { ...o, w: len, d: wid }); if (!rect) continue;
      const it = this.add('bed', rect.cx, rect.cy, Math.atan2(run.n[0], run.n[1]) + Math.PI / 2, rect, { w: wid, d: len }); it._run = run; it._s = s; it._side = true; return it;
    }
    return null;
  }
  // қайсы дийўалға: runs тәртиби бойынша биринши сыйғаны
  anyWall(k, runs, o = {}) { for (const r of runs) { const it = this.onWall(k, r, o.pref ? o.pref(r) : null, o); if (it) return it; } return null; }
  free(k, x, y, r, o = {}) {
    const { w, d } = this.dims(k, o), rect = { cx: x, cy: y, hw: w / 2, hd: d / 2, ax: [Math.cos(r), -Math.sin(r)] };
    if (!this.ok(rect, o)) return null; return this.add(k, x, y, r, rect, o);
  }
  // дийўал алдындағы ноқат
  at(run, s, dist) { return [run.p[0] + run.d[0] * s + run.n[0] * (run.off + dist), run.p[1] + run.d[1] * s + run.n[1] * (run.off + dist)]; }
  opposite(run) { return this.runs.filter(q => q !== run && q.n[0] * run.n[0] + q.n[1] * run.n[1] < -0.9).sort((a, b) => b.L - a.L); }
  others(run) { return this.longest.filter(q => q !== run); }
  depth(run, s) { // дийўалдан қарсы дийўалға шекем
    const [x, y] = this.at(run, s, 0.05); let best = 30;
    for (const q of this.runs) { if (q === run) continue; const den = run.n[0] * q.d[1] - run.n[1] * q.d[0]; if (Math.abs(den) < 1e-6) continue; const t = ((q.p[0] - x) * q.d[1] - (q.p[1] - y) * q.d[0]) / den, u = ((q.p[0] - x) * run.n[1] - (q.p[1] - y) * run.n[0]) / den; if (t > 0 && u >= -0.01 && u <= q.L + 0.01 && t < best) best = t - q.off; }
    return best;
  }
  corner(k, o = {}) { // бос мүйешке
    const { w, d } = this.dims(k, o);
    for (const r of this.longest) for (const s of [w / 2 + 0.22, r.L - w / 2 - 0.22]) { const rect = this.wallRect(r, s, k, { ...o, gap: 0.12 }); if (rect) return this.add(k, rect.cx, rect.cy, Math.atan2(r.n[0], r.n[1]), rect, o); }
    void d; return null;
  }
  curtains() {
    for (const r of this.runs) for (const b of r.blocks) {
      if (b.kind !== 'window' || b.b - b.a < 0.7 || b.sill > 1.2) continue;
      for (const s of [b.a - 0.16, b.b + 0.16]) { if (s < 0.42 || s > r.L - 0.42) continue; const [x, y] = this.at(r, s, 0.085); this.add('curt', x, y, Math.atan2(r.n[0], r.n[1]), null, { h: this.H - 0.03 }); }
    }
  }
  accent(run, fin) { if (!run || !fin) return; for (const s of run.sides) { const k = faceKey(s.edge.wall, s.side, this.room.id); this.plan.faces[k] = fin; if (this.fin.mix && fin === this.fin.a) (this.plan.mix ||= {})[k] = { t: this.fin.mix }; } }
}
const noWin = r => !r.blocks.some(b => b.kind === 'window'), noDoor = r => !r.blocks.some(b => b.kind === 'door');
const rot = run => Math.atan2(run.n[0], run.n[1]);

const RECIPES = {
  zal(L, st) {
    const cand = L.longest.filter(r => r.L >= 2.7).sort((a, b) => (noDoor(b) - noDoor(a)) || (noWin(b) - noWin(a)) || b.L - a.L);
    let sofa = null, tv = null;
    for (const r of cand) { // диван қарсысында ТВ сыйса — сол
      const opp = L.opposite(r); if (!opp.length) continue;
      sofa = L.onWall('sofa', r); if (!sofa) continue;
      const dep = L.depth(r, sofa._s);
      for (const q of opp) { const s = (sofa.x - q.p[0]) * q.d[0] + (sofa.y - q.p[1]) * q.d[1]; tv = dep > 2.9 ? L.onWall('tv', q, s) || L.onWall('console', q, s) : null; if (tv) break; }
      if (tv) break;
      L.items.pop(); L.rects.pop(); sofa = null;
    }
    if (!sofa) sofa = L.anyWall('sofa', cand.length ? cand : L.longest) || L.anyWall('sofa', L.longest, { w: 2.0 });
    if (sofa) {
      const run = sofa._run, dep = Math.min(L.depth(run, sofa._s), 6), fr = Math.min(1.75, Math.max(1.35, dep * 0.36)), [cx, cy] = L.at(run, sofa._s, fr), r = rot(run);
      const rw = Math.min(3, run.L - 0.6), rd = Math.min(2, dep - 1.2);
      if (rd > 1.1) L.free('rug', cx, cy, r, { w: rw, d: rd, ghost: true, loose: true, overDoor: true });
      if (dep > 2.4) L.free(st === 'loft' || st === 'lyuks' ? 'ctable2' : 'ctable', cx, cy, r);
      if (!tv) tv = L.anyWall('tv', L.others(run)) || L.anyWall('console', L.others(run));
      for (const sg of [1, -1]) { const s = sofa._s + sg * 1.95, [x, y] = L.at(run, s, fr + 0.1); if (L.free('arm', x, y, r - sg * 1.25)) break; }
      for (const sg of [-1, 1]) { const [x, y] = L.at(run, sofa._s + sg * 1.55, 0.28); if (L.free('flamp', x, y, 0, { pad: 0.05 })) break; }
      L.onWall('art', run, sofa._s, { e: 1.42, gap: 0.005, ghost: true, overDoor: true });
      L.accent(tv && tv._run || run, L.fin.a);
    }
    L.corner('plant'); if (L.room.area > 20) L.anyWall('shelf', L.longest.filter(r => !sofa || r !== sofa._run)) ; if (L.room.area > 26) L.corner('plant2');
    L.curtains();
  },
  jataq(L, st, kid) {
    const cand = L.longest.filter(r => r.L >= 2.2).sort((a, b) => (noDoor(b) - noDoor(a)) || (noWin(b) - noWin(a)) || b.L - a.L), bw = kid ? { w: 1.3, d: 2.1 } : L.room.area < 10 ? { w: 1.7 } : {};
    const bed = L.anyWall('bed', cand, bw) || L.anyWall('bed', cand, { ...bw, under: true }) || L.anyWall('bed', L.longest, { w: 1.4, d: 2.1, under: true })
      || L.anyWall('bed', L.longest, { w: 1.2, d: 2.0, under: true }) || L.anyWall('bed', L.longest, { w: 0.95, d: 1.95, under: true })
      || L.sideBed(L.longest, { w: 0.95, d: 1.95, under: true }) || L.anyWall('bed', L.longest, { w: 1.4, d: 2.0, under: true, tight: true }) || L.sideBed(L.longest, { w: 0.95, d: 1.95, under: true, tight: true });
    let rest = L.longest.slice().sort((a, b) => (noWin(b) - noWin(a)) || b.L - a.L);
    if (bed && bed._side) { L.accent(bed._run, L.fin.a); rest = rest.filter(r => r !== bed._run); }
    else if (bed) {
      const run = bed._run, hw = (bed.w || SIZE.bed.w) / 2;
      for (const sg of [-1, 1]) L.onWall('night', run, bed._s + sg * (hw + 0.32), { m: 0.01 }) ;
      L.items = L.items.filter(i => i.k !== 'night' || Math.abs(Math.abs(i._s - bed._s) - (hw + 0.32)) < 0.25); // алыс кеткен тумба керек емес
      const [cx, cy] = L.at(run, bed._s, (bed.d || SIZE.bed.d) * 0.62 + 0.1);
      L.free('rug', cx, cy, rot(run), { w: Math.min(2.8, hw * 2 + 1.0), d: 1.9, ghost: true, loose: true, overDoor: true });
      L.onWall('art', run, bed._s, { e: 1.5, gap: 0.005, ghost: true, overDoor: true, w: Math.min(1.0, hw * 2 - 0.2), h: 0.7 });
      L.accent(run, L.fin.a);
      rest = rest.filter(r => r !== run);
    }
    const wd = L.anyWall('wardrobe', rest); if (wd && L.room.area > 13) L.onWall('wardrobe', wd._run, wd._s + 1.32);
    if (kid) { L.anyWall('desk', rest, { w: 1.3, d: 1.3 }) || L.anyWall('desk', rest, { w: 1.1, d: 1.2, under: true }); L.anyWall('shelf', rest, { w: 1.4 }); }
    else if (L.room.area > 15) L.anyWall('console', rest) ;
    L.corner('plant2'); L.curtains();
  },
  bala(L, st) { RECIPES.jataq(L, st, true); },
  asxana(L, st) {
    const cand = L.longest.filter(r => r.L >= 1.9).sort((a, b) => (noWin(b) - noWin(a)) || b.L - a.L); let k = null;
    for (const r of cand) { // гарнитур: бос узынлыққа қарай 1,8–3,6 м
      for (let w = Math.min(3.6, Math.floor((r.L - 0.2) / 0.6) * 0.6); w >= 1.79 && !k; w -= 0.6) k = L.onWall('kitchen', r, null, { w: Math.round(w * 10) / 10, c: STYLES[st].kitchen });
      if (k) break;
    }
    if (k) { const hw = k.w / 2; let f = null; for (const sg of [1, -1]) if (!f) f = L.onWall('fridge', k._run, k._s + sg * (hw + 0.33), { m: 0.0 }); if (f && Math.abs(Math.abs(f._s - k._s) - (hw + 0.33)) > 0.2) { L.items.splice(L.items.indexOf(f), 1); L.rects.pop(); f = null; } if (!f) L.anyWall('fridge', L.others(k._run)); L.accent(k._run, L.fin.a); }
    // стол: бос орынның ортасына
    const c = L.room.c, runK = k ? k._run : L.longest[0], along = Math.abs(runK.d[0]) > 0.5 ? 0 : Math.PI / 2;
    let t = null;
    for (const [dx, dy] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]]) { for (const r of [along + Math.PI / 2, along]) { t = L.free('dining', c[0] + dx, c[1] + dy, r, { pad: 0.3, m: 0.5 }); if (t) break; } if (t) break; }
    if (t) L.add('pend', t.x, t.y, 0, null, {});
    else for (const [dx, dy] of [[0, 0], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) if (L.free('side', c[0] + dx, c[1] + dy, 0, { pad: 0.3, m: 0.4 })) break;
    L.corner('plant2');
  },
  vanna(L) {
    const base = [L.items.slice(), L.rects.slice()], byDoor = L.longest.slice().sort((a, b) => noDoor(b) - noDoor(a));
    const tub = () => { for (const r of L.longest.slice().sort((a, b) => (noDoor(b) - noDoor(a)) || a.L - b.L)) { if (r.L < 1.55) continue; const w = Math.min(1.7, r.L - 0.12), t = w >= 1.5 ? L.onWall('bath', r, w / 2 + 0.06, { w }) : null; if (t) return t; } return null; };
    const wet = () => (L.room.area >= 3.2 && tub()) || (L.room.area >= 2.2 && L.corner('shower'));
    const sink = () => { const k = L.anyWall('sink', L.longest, L.room.area < 3 ? { w: 0.55 } : {}) || L.anyWall('sink', L.longest, { w: 0.55 }); if (k) L.onWall('mirror', k._run, k._s, { e: 1.08, gap: 0.004, ghost: true, w: Math.min(0.7, (k.w || 0.8) - 0.05) }); return k; };
    const toilet = () => L.anyWall('toilet', byDoor, { gap: 0.01 });
    let best = null; // тар бөлмеде қойыў тәртиби әҳмийетли: ең көп зат сыйған вариант қалады
    for (const order of [[wet, sink, toilet], [wet, toilet, sink], [sink, toilet, wet], [toilet, sink, wet]]) {
      L.items = base[0].slice(); L.rects = base[1].slice(); let n = 0; for (const f of order) if (f()) n++;
      if (!best || n > best.n) best = { n, items: L.items, rects: L.rects }; if (n === 3) break;
    }
    L.items = best.items; L.rects = best.rects;
    if (L.room.area > 4.2) L.anyWall('washer', L.longest);
  },
  daliz(L) {
    const cand = L.longest.filter(r => r.L >= 1.5);
    const minW = Math.min(...L.runs.map(r => L.depth(r, r.L / 2)));
    if (minW < 1.25) return;
    const w = L.anyWall('wardrobe', cand.filter(noWin));
    const m = L.anyWall('console', L.longest.filter(r => !w || r !== w._run), { w: 1.3, d: 0.36 });
    if (m) L.onWall('mirror', m._run, m._s, { e: 1.15, gap: 0.004, ghost: true, w: 0.7, h: 0.9 });
    L.accent(m && m._run || w && w._run, L.fin.a); L.corner('plant2');
  },
  kabinet(L, st) {
    const cand = L.longest.filter(r => r.L >= 1.9);
    const d = L.anyWall('desk', cand.slice().sort((a, b) => noDoor(b) - noDoor(a)), { gap: 0.55 });
    const sh = L.anyWall('shelf', cand.filter(r => noWin(r) && (!d || r !== d._run)));
    L.accent(sh && sh._run || d && d._run, L.fin.a);
    const c = L.room.c; L.free('rug', c[0], c[1], d ? d.r : 0, { w: 2.4, d: 1.7, ghost: true, loose: true, overDoor: true });
    L.corner('lounge') ; L.corner('plant'); L.curtains(); void st;
  },
  bos() {},
};

// бөлмелерге мебель қойыў. only — бөлме id-лери (болмаса ҳәммеси). Сол бөлмелердиң ески мебели алып тасланады.
export function furnish(plan, T, only) {
  const st = STYLES[plan.style] ? plan.style : 'zaman';
  const ids = new Set((only || T.rooms.map(r => r.id)));
  plan.items = plan.items.filter(i => !ids.has(i.room));
  for (const r of T.rooms) {
    if (!ids.has(r.id)) continue;
    for (const k of Object.keys(plan.faces)) if (k.endsWith(':' + r.id)) delete plan.faces[k];
    if (plan.mix) for (const k of Object.keys(plan.mix)) if (k.endsWith(':' + r.id)) delete plan.mix[k];
    const L = new Layout(plan, T, r); L.fin = { ...STYLES[st].def, ...(STYLES[st][r.meta.type] || {}) };
    try { (RECIPES[r.meta.type] || RECIPES.bos)(L, st); } catch (e) { console.warn('furnish', r.meta.type, e); }
    for (const it of L.items) { delete it._run; delete it._s; delete it._side; plan.items.push(it); }
  }
}

// қолдан қосыў: бөлмениң ортасына
export function addItem(plan, k, x, y, room) {
  const it = { id: uid('i'), k, x, y, r: 0, room }; if (k === 'art') it.e = 1.4; if (k === 'mirror') it.e = 1.1; if (k === 'curt') it.h = plan.H - 0.03;
  plan.items.push(it); return it;
}
