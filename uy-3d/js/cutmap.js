/* Кесиў картасының есабы — TAYHU 3D дағы tayhu-3d/js/map.js тиң таза есап бөлеги (өзгериссиз көширме: pieces, fill, plan).
   Барлық дийўалдың бөлеклери бирге листлерге салынады: бир дийўалдан қалған бөлек басқа дийўалда исленеди.
   Өлшем — миллиметр. Бөлек тик турады (нағысы бурылмайды), кесиў — шеттен-шетке туўры (пилада кесилетуғын).
   Үй 3D де дийўаллар дизимин cutWalls() жасайды (төменде), көриниси — app.js теги cutModal(). */
import { WALLS } from './tex.js?v=71587e1';
import { faceSpans, zonesOf, PORTAL } from './mix.js?v=71587e1';
import { is as isStretch } from './ceil.js?v=71587e1';
export const TOL = 5;   // 5 mm den kishi qaldıq profil astında qaladı
const mm = v => Math.round(v * 1000);

// diywallar: [{ k, name, h, z:[{m, x0, x1, more}], open:[{x,y,w,h}] }] (metr) → bólekler. stock(id) → {w,h} mm
export function pieces(walls, stock) {
  const out = [];
  for (const w of walls) {
    let no = 0; const top = mm(w.h), open = (w.open || []).map(o => ({ x0: mm(o.x), x1: mm(o.x + o.w), y0: mm(o.y), y1: Math.min(top, mm(o.y + o.h)) }));
    for (const q of w.z) {
      const s = q.m && stock(q.m); if (!s) continue; const X1 = mm(q.x1);
      for (let x = mm(q.x0); X1 - x > TOL;) {
        const e = X1 - x - s.w <= TOL ? X1 : x + s.w, cw = Math.min(s.w, e - x);
        // esik-ayna baǵananı tolıq jawsa, bólek onıń astında hám ústinde óz aldına kesiledi
        let runs = [[0, q.h ? mm(q.h) : top]]; const cross = open.filter(o => o.x0 < e && o.x1 > x);
        for (const o of cross) if (o.x0 <= x + TOL && o.x1 >= e - TOL) runs = runs.flatMap(([a, b]) => [[a, Math.min(b, o.y0)], [Math.max(a, o.y1), b]]);
        for (const [a, b] of runs) for (let y = a; b - y > TOL;) {
          const t = b - y - s.h <= TOL ? b : y + s.h, ch = Math.min(s.h, t - y);
          const cut = cross.map(o => ({ x0: Math.max(0, o.x0 - x), x1: Math.min(cw, o.x1 - x), y0: Math.max(0, o.y0 - y), y1: Math.min(ch, o.y1 - y) })).filter(o => o.x1 > o.x0 && o.y1 > o.y0);
          out.push({ id: q.m, wall: w.k, no: ++no, x, y, w: cw, h: ch, cut, net: cw * ch - cut.reduce((v, o) => v + (o.x1 - o.x0) * (o.y1 - o.y0), 0), more: q.more || 0, ...(q.part ? { part: q.part, real: q.real } : {}) }); y = t;
        }
        x = e;
      }
    }
  }
  return out;
}

const SORT = [(a, b) => b.h - a.h || b.w - a.w, (a, b) => b.w - a.w || b.h - a.h, (a, b) => b.w * b.h - a.w * a.h, (a, b) => b.w + b.h - a.w - a.h, (a, b) => Math.max(b.w / 1220, b.h / 3000) - Math.max(a.w / 1220, a.h / 3000)];
const FIT = [(f, p) => f.w * f.h - p.w * p.h, (f, p) => Math.min(f.w - p.w, f.h - p.h), (f, p) => f.w - p.w, (f, p) => f.h - p.h];
function once(list, W, H, k, fit, split) {
  const bins = [], free = [];
  for (const p of list) {
    const w = p.w + k, h = p.h + k; let best = null, bv = Infinity;
    for (const f of free) if (f.w >= w && f.h >= h) { const v = fit(f, { w, h }); if (v < bv) { bv = v; best = f; } }
    if (!best) { best = { b: bins.length, x: 0, y: 0, w: W + k, h: H + k }; bins.push([]); } else free.splice(free.indexOf(best), 1);
    bins[best.b].push({ p, x: best.x, y: best.y });
    // esik-ayna ornınan shıqqan bólek te isletiledi
    for (const o of p.cut) if (o.x1 - o.x0 > 2 * k + TOL && o.y1 - o.y0 > 2 * k + TOL) free.push({ b: best.b, x: best.x + o.x0 + k, y: best.y + o.y0 + k, w: o.x1 - o.x0 - k, h: o.y1 - o.y0 - k });
    const rw = best.w - w, rh = best.h - h, up = split === 0 ? rw < rh : split === 1 ? rw >= rh : split === 2;   // up: ústindegi qaldıq pútin enli
    if (rw > k) free.push({ b: best.b, x: best.x + w, y: best.y, w: rw, h: up ? h : best.h });
    if (rh > k) free.push({ b: best.b, x: best.x, y: best.y + h, w: up ? best.w : w, h: rh });
  }
  bins.forEach((b, i) => { b.free = free.filter(f => f.b === i); });
  return bins;
}
// bóleklerdi eń az listke salıw; k — ara izi
export function fill(list, W, H, k = 0) {
  if (!list.length) return []; const low = Math.ceil(list.reduce((v, p) => v + p.net, 0) / (W * H) - 1e-9); let best = null;
  for (const s of SORT) { const a = [...list].sort(s); for (const f of FIT) for (let c = 0; c < 4; c++) { const b = once(a, W, H, k, f, c); if (!best || b.length < best.length) best = b; if (best.length <= low) return best; } }
  return best;
}
// set: {kerf mm, spare %}. Nátiyje: materiallar boyınsha listler hám jámi
export function plan(walls, stock, set) {
  const by = new Map(), all = pieces(walls, stock); for (const p of all) by.has(p.id) ? by.get(p.id).push(p) : by.set(p.id, [p]);
  const mats = [...by].map(([id, list]) => {
    const s = stock(id), apart = [...new Set(list.map(p => p.wall))].flatMap(k => fill(list.filter(p => p.wall === k), s.w, s.h, set.kerf)); let bins = fill(list, s.w, s.h, set.kerf); if (apart.length < bins.length) bins = apart;
    const first = b => Math.min(...b.map(q => q.p.wall * 1000 + q.p.no)); bins.sort((a, b) => first(a) - first(b));
    const base = bins.length, turn = list.reduce((v, p) => v + p.w * p.h * p.more, 0) / (s.w * s.h), spare = Math.ceil(base * set.spare / 100 + turn - 1e-6), net = list.reduce((v, p) => v + p.net, 0) / 1e6;
    return { id, ...s, list, bins, base, spare, turn: turn > 0, n: base + spare, saved: apart.length - base, net, buy: (base + spare) * s.w * s.h / 1e6 };
  });
  // nomerlew: hár listtiń óz nomeri bar, bir listten shıqqan bólekler — 6A, 6B…; reykalar — Р1, Р2…
  const no = {}; for (const m of mats) { m.pre = stock(m.id).pre || ''; m.from = no[m.pre] || 0; no[m.pre] = m.from + m.base; m.bins.forEach((b, i) => { const s = order(b); s.forEach((q, j) => { q.p.nn = m.from + i + 1; q.p.tag = m.pre + q.p.nn + (s.length > 1 ? abc(j) : ''); q.p.kus = q.p.w < m.w - TOL || q.p.h < m.h * .6; }); }); }
  const sum = f => mats.reduce((v, m) => v + m[f], 0);
  return { all, mats, net: sum('net'), buy: sum('buy') };
}
export const abc = j => String.fromCharCode(65 + j % 26) + (j > 25 ? j / 26 | 0 : '');
const order = b => [...b].sort((a, c) => !a.p.cut.length - !c.p.cut.length || a.y - c.y || a.x - c.x);

// ── Үй 3D: жойбардан дийўаллар дизими ──
// листтиң өлшеми (мм): рейкалар «Р» белгиси менен номерленеди
export const stock = id => { const P = WALLS[id]; return P && P.bam ? { w: Math.round(P.size * 1000), h: Math.round(P.sizeY * 1000), pre: P.reyka ? 'Р' : '' } : null; };
/* Қайтарады: [{ k, name, room, w0, w1, h, z: [{ m, x0, x1, h? }], open: [{ x, y, w, h }], ceil }] — метр.
   Тек панель (рейка) қойылған жүзлер ҳәм потолоклар. roomName(id) — бөлмениң аты */
export function cutWalls(plan, T, roomName) {
  const H = plan.H, out = [], cnt = new Map();
  for (const sp of faceSpans(plan, T).values()) {
    const Z = zonesOf(sp, plan), z = [];
    for (const q of Z.zones) { if (!stock(q.id)) continue; for (const [ra, rb] of sp.ranges) { const a = Math.max(ra, q.a), b = Math.min(rb, q.b); if (b - a > 0.02) z.push({ m: q.id, x0: a, x1: b }); } }
    const por = Z.portal && stock(Z.portal.id) ? { m: Z.portal.id, x0: Z.portal.a, x1: Z.portal.b, h: H - PORTAL.top - PORTAL.y0 } : null;
    if (!z.length && !por) continue;
    const n = (cnt.get(sp.rid || 'out') || 0) + 1; cnt.set(sp.rid || 'out', n);
    const open = plan.ops.filter(o => o.wall === sp.wall.id).map(o => ({ x: o.at - o.w / 2, y: o.type === 'window' ? o.sill || 0 : 0, w: o.w, h: o.h }));
    const w0 = sp.ranges[0][0], w1 = sp.ranges[sp.ranges.length - 1][1];
    if (z.length) out.push({ k: out.length + 1, name: `${roomName(sp.rid || 'out')} · ${n}\u2011дийўал`, room: sp.rid, w0, w1, h: H, z, open });
    // портал: алдыңғы бети бөлек кесиледи (есик-терезеси жоқ)
    if (por) out.push({ k: out.length + 1, name: `${roomName(sp.rid || 'out')} · ${n}\u2011дийўал, портал`, room: sp.rid, w0: por.x0, w1: por.x1, h: por.h, z: [{ m: por.m, x0: por.x0, x1: por.x1 }], open: [] });
  }
  for (const r of T.rooms) {
    if (!stock(r.meta.cp) || isStretch(r.meta.ce)) continue;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of r.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    out.push({ k: out.length + 1, name: `${roomName(r.id)} · потолок`, room: r.id, w0: 0, w1: x1 - x0, h: y1 - y0, z: [{ m: r.meta.cp, x0: 0, x1: x1 - x0 }], open: [], ceil: true });
  }
  return out;
}
