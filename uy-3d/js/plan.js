/* Үй 3D — сызылма модели: дийўаллар, есик-терезелер, бөлмелер.
   Бирлик — метр. x — оңға, y — төменге (сүўреттегидей); 3D де y → z.
   Дийўал — орта сызығы (x1,y1)–(x2,y2) ҳәм қалыңлығы t. Бөлмелер дийўаллардан өзи табылады (topo). */

export const H0 = 2.7;          // потолок бийиклиги
export const T_OUT = 0.3;       // сыртқы дийўал
export const T_IN = 0.12;       // ишки дийўал
export const OPS = {
  door: { w: 0.9, h: 2.1, sill: 0 },
  entry: { w: 1.0, h: 2.1, sill: 0 },
  arch: { w: 1.2, h: 2.2, sill: 0 },
  window: { w: 1.5, h: 1.45, sill: 0.85 },
};

let seq = 0;
export const uid = p => p + Math.random().toString(36).slice(2, 6) + (seq++).toString(36);

export const blank = () => ({ v: 1, H: H0, walls: [], ops: [], rooms: [], faces: {}, items: [], style: 'zaman', auto: true });

export const wlen = w => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
export const wdir = w => { const l = wlen(w) || 1; return [(w.x2 - w.x1) / l, (w.y2 - w.y1) / l]; };
export const wpt = (w, s) => { const [dx, dy] = wdir(w); return [w.x1 + dx * s, w.y1 + dy * s]; };

// ноқаттан кесиндиге шекем: [аралық, параметр 0..1]
export function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return [Math.hypot(px - x1 - dx * t, py - y1 - dy * t), t];
}
export function inPoly(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export const polyArea = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
const edgeDist = (poly, x, y) => { let d = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) d = Math.min(d, segDist(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1])[0]); return d; };

// бөлмениң ишиндеги, дийўаллардан ең алыс ноқат (жазыў ҳәм шыра орны)
export function inner(poly, holes = []) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  let best = [(x0 + x1) / 2, (y0 + y1) / 2], bd = -1;
  const N = 14;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const x = x0 + (x1 - x0) * (i + .5) / (N + 1), y = y0 + (y1 - y0) * (j + .5) / (N + 1);
    if (!inPoly(poly, x, y) || holes.some(h => inPoly(h, x, y))) continue;
    let d = edgeDist(poly, x, y); for (const h of holes) d = Math.min(d, edgeDist(h, x, y));
    // ортаға жақыны абзал: симметриялы бөлмеде жазыў ортада турады
    d -= Math.hypot(x - (x0 + x1) / 2, y - (y0 + y1) / 2) * 0.02;
    if (d > bd) { bd = d; best = [x, y]; }
  }
  return best;
}

/* Дийўаллардан граф: түйинлер, қабырғалар (дийўалдың түйиннен түйинге бөлеги) ҳәм бөлмелер.
   Қайтарады: { nodes:[{x,y,es:[]}], edges:[{u,v,wall,s0,s1,t,L,R,ext:[a,b],cap:[a,b]}], rooms:[{id,meta,poly,holes,area,c,sides:[{edge,side,wall}]}] }
   edge.L / edge.R — дийўалдың (a→b бағытында) шеп ҳәм оң жағындағы бөлме id-и (сырт болса null).
   plan.rooms (бөлмениң түри, реңлери) жаңа бөлмелерге ишиндеги ноқаты бойынша байланады. */
export function topo(plan) {
  const EPS = 0.05;
  const W = plan.walls.filter(w => wlen(w) > EPS);
  const nodes = [];
  const nodeAt = (x, y) => { for (const n of nodes) if (Math.abs(n.x - x) < EPS && Math.abs(n.y - y) < EPS && Math.hypot(n.x - x, n.y - y) < EPS) return n.i; nodes.push({ x, y, i: nodes.length, es: [] }); return nodes.length - 1; };
  // ушлар: басқа дийўалдың ушына ямаса орта сызығына жақын болса, соған жабысады
  const ends = W.map((w, i) => [[w.x1, w.y1], [w.x2, w.y2]].map(([x, y]) => {
    let best = null, bd = 1e9;
    for (let j = 0; j < W.length; j++) {
      if (j === i) continue; const o = W[j];
      for (const [ex, ey] of [[o.x1, o.y1], [o.x2, o.y2]]) { const d = Math.hypot(ex - x, ey - y); if (d < 0.08 && d < bd) { bd = d; best = [ex, ey]; } }
    }
    if (best) return best;
    for (let j = 0; j < W.length; j++) {
      if (j === i) continue; const o = W[j], [d, t] = segDist(x, y, o.x1, o.y1, o.x2, o.y2), tol = Math.max(0.06, (o.t || T_IN) / 2 + 0.03);
      if (d < tol && d < bd && t > 0 && t < 1) { bd = d; best = [o.x1 + (o.x2 - o.x1) * t, o.y1 + (o.y2 - o.y1) * t]; }
    }
    return best || [x, y];
  }));
  const segs = W.map((w, i) => ({ w, a: ends[i][0], b: ends[i][1], cuts: [] }));
  for (const s of segs) { s.na = nodeAt(...s.a); s.nb = nodeAt(...s.b); }
  // кесилисиўлер
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const p = segs[i], q = segs[j];
    const x1 = p.a[0], y1 = p.a[1], x2 = p.b[0], y2 = p.b[1], x3 = q.a[0], y3 = q.a[1], x4 = q.b[0], y4 = q.b[1];
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-9) continue;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den, u = ((x1 - x3) * (y1 - y2) - (y1 - y3) * (x1 - x2)) / den;
    const lp = Math.hypot(x2 - x1, y2 - y1), lq = Math.hypot(x4 - x3, y4 - y3), e1 = EPS / lp, e2 = EPS / lq;
    if (t < -e1 || t > 1 + e1 || u < -e2 || u > 1 + e2) continue;
    const n = nodeAt(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
    p.cuts.push(n); q.cuts.push(n);
  }
  // қабырғалар
  const edges = [], seen = new Map();
  for (const s of segs) {
    const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), dx = (s.b[0] - s.a[0]) / L, dy = (s.b[1] - s.a[1]) / L;
    const at = n => (nodes[n].x - s.a[0]) * dx + (nodes[n].y - s.a[1]) * dy;
    const list = [...new Set([s.na, s.nb, ...s.cuts])].sort((a, b) => at(a) - at(b));
    for (let k = 0; k + 1 < list.length; k++) {
      const u = list[k], v = list[k + 1], key = u < v ? u + '_' + v : v + '_' + u;
      if (u === v) continue;
      if (seen.has(key)) { const e = edges[seen.get(key)]; if ((s.w.t || 0) > e.t) { e.t = s.w.t; } continue; }
      seen.set(key, edges.length);
      edges.push({ i: edges.length, u, v, wall: s.w, s0: Math.max(0, at(u)), s1: Math.min(L, at(v)), t: s.w.t || T_IN, L: null, R: null, ext: [0, 0], cap: [false, false] });
    }
  }
  // ярым-қабырғалар: 2k — u→v, 2k+1 — v→u
  const hes = [];
  for (const e of edges) {
    const a = nodes[e.u], b = nodes[e.v];
    hes.push({ e, from: e.u, to: e.v, ang: Math.atan2(b.y - a.y, b.x - a.x), face: -1 }, { e, from: e.v, to: e.u, ang: Math.atan2(a.y - b.y, a.x - b.x), face: -1 });
    nodes[e.u].es.push(e.i * 2); nodes[e.v].es.push(e.i * 2 + 1);
  }
  for (const n of nodes) n.es.sort((p, q) => hes[p].ang - hes[q].ang);
  const next = h => { const n = nodes[hes[h].to], back = h ^ 1, p = n.es.indexOf(back); return n.es[(p - 1 + n.es.length) % n.es.length]; };
  // байланыс бөлеклери (ишки «атаўлар» ушын)
  const comp = nodes.map((_, i) => i), find = i => { while (comp[i] !== i) i = comp[i] = comp[comp[i]]; return i; };
  for (const e of edges) comp[find(e.u)] = find(e.v);
  const faces = [];
  for (let h = 0; h < hes.length; h++) {
    if (hes[h].face >= 0) continue;
    const loop = []; let k = h, guard = 0;
    do { hes[k].face = faces.length; loop.push(k); k = next(k); } while (k !== h && ++guard < 1e5);
    const poly = loop.map(q => [nodes[hes[q].from].x, nodes[hes[q].from].y]);
    faces.push({ loop, poly, area: polyArea(poly), comp: find(hes[h].from) });
  }
  const rooms = faces.filter(f => f.area > 0.4).map(f => ({ poly: f.poly, holes: [], loop: f.loop, comp: f.comp, area: f.area }));
  // бөлме ишиндеги бөлек турған дийўаллар — тесик
  for (const f of faces) {
    if (f.area >= -0.02) continue;
    const [px, py] = f.poly[0];
    let host = null;
    for (const r of rooms) if (r.comp !== f.comp && inPoly(r.poly, px, py) && (!host || r.area < host.area)) host = r;
    if (host) { host.holes.push(f.poly); host.area += f.area; }
  }
  // бөлмелер менен олардың сақланған мағлыўматы
  const metas = (plan.rooms || []).slice(), used = new Set(), out = [];
  for (const r of rooms) {
    r.c = inner(r.poly, r.holes);
    let m = metas.find(m => !used.has(m) && inPoly(r.poly, m.x, m.y) && !r.holes.some(h => inPoly(h, m.x, m.y)));
    if (!m) m = { id: uid('r'), type: null };
    used.add(m); m.x = r.c[0]; m.y = r.c[1];
    r.id = m.id; r.meta = m; out.push(m);
    r.sides = r.loop.map(h => {
      const e = hes[h].e, fwd = !(h & 1);
      if (fwd) e.L = r.id; else e.R = r.id;
      return { edge: e, side: fwd ? 'L' : 'R', wall: e.wall };
    });
    delete r.loop;
  }
  plan.rooms = out;
  // мүйешлер: дийўал бөлеги түйинде даўам етпесе, мүйешти толтырыў ушын узартылады
  const away = (e, n) => { const a = nodes[n], b = nodes[e.u === n ? e.v : e.u], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / l, (b.y - a.y) / l]; };
  for (const e of edges) [e.u, e.v].forEach((n, k) => {
    const others = nodes[n].es.map(h => hes[h].e).filter(o => o !== e);
    if (!others.length) { e.cap[k] = true; return; }
    const d = away(e, n);
    if (others.some(o => { const q = away(o, n); return d[0] * q[0] + d[1] * q[1] < -0.966; })) return;
    e.ext[k] = Math.max(...others.map(o => o.t)) / 2;
  });
  return { nodes, edges, rooms };
}

// бөлме дийўалының жүзи: реңи усы гилт пенен сақланады
export const faceKey = (wall, side, room) => wall.id + ':' + side + ':' + (room || 'out');

// дийўалдағы есик-терезе: дийўалдан шығып кетпейтуғын етип
export function clampOp(plan, op) {
  const w = plan.walls.find(w => w.id === op.wall); if (!w) return false;
  const L = wlen(w); op.w = Math.max(0.4, Math.min(op.w, L - 0.1)); op.at = Math.max(op.w / 2 + 0.05, Math.min(L - op.w / 2 - 0.05, op.at));
  op.h = Math.max(0.4, Math.min(op.h, plan.H - (op.sill || 0) - 0.05));
  return true;
}

// ең жақын дийўал: {wall, s (басынан метр), d}
export function nearWall(plan, x, y, max = 0.5) {
  let best = null;
  for (const w of plan.walls) {
    const [d, t] = segDist(x, y, w.x1, w.y1, w.x2, w.y2);
    if (d <= Math.max(max, (w.t || T_IN) / 2) && (!best || d < best.d)) best = { wall: w, s: t * wlen(w), d };
  }
  return best;
}

export function bounds(plan) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const w of plan.walls) { x0 = Math.min(x0, w.x1, w.x2); y0 = Math.min(y0, w.y1, w.y2); x1 = Math.max(x1, w.x1, w.x2); y1 = Math.max(y1, w.y1, w.y2); }
  if (x0 > x1) return { x0: 0, y0: 0, x1: 8, y1: 6, w: 8, h: 6, cx: 4, cy: 3 };
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

// сыртқы дийўаллар қалың, ишкилери жуқа: бир тәрепи сырт болған дийўал — сыртқы
export function autoThickness(plan) {
  const T = topo(plan), out = new Set(), inn = new Set();
  for (const e of T.edges) { if ((e.L === null) !== (e.R === null)) out.add(e.wall); else if (e.L !== null) inn.add(e.wall); }
  for (const w of plan.walls) w.t = out.has(w) ? T_OUT : inn.has(w) ? T_IN : (w.t || T_IN);
  return T;
}

// сызылманы координата басына жылжытыў (шеп-жоқары мүйеши 0,0)
export function normalize(plan) {
  const b = bounds(plan); if (!plan.walls.length) return [0, 0];
  for (const w of plan.walls) { w.x1 -= b.x0; w.x2 -= b.x0; w.y1 -= b.y0; w.y2 -= b.y0; }
  for (const r of plan.rooms || []) { r.x -= b.x0; r.y -= b.y0; }
  for (const it of plan.items || []) { it.x -= b.x0; it.y -= b.y0; }
  return [b.x0, b.y0];
}

// үлги: 3 бөлмели үй (биринши ашылғанда ҳәм сынақ ушын)
export function sample() {
  const p = blank(), W = (x1, y1, x2, y2, t = T_IN) => { const w = { id: uid('w'), x1, y1, x2, y2, t }; p.walls.push(w); return w; };
  const O = (w, type, at, o = {}) => p.ops.push({ id: uid('o'), wall: w.id, type, at, ...OPS[type], ...o });
  const top = W(0, 0, 11, 0, T_OUT), right = W(11, 0, 11, 8, T_OUT), bot = W(11, 8, 0, 8, T_OUT), left = W(0, 8, 0, 0, T_OUT);
  const mid = W(0, 4.6, 11, 4.6), a = W(6, 0, 6, 4.6), b = W(4.2, 4.6, 4.2, 8), c = W(7.4, 4.6, 7.4, 8);
  O(top, 'window', 3, { w: 2.2 }); O(top, 'window', 8.5, { w: 1.8 }); O(right, 'window', 2.3, { w: 1.6 }); O(bot, 'window', 1.8, { w: 1.2, h: 0.7, sill: 1.5 }); O(bot, 'window', 9, { w: 1.6 });
  O(left, 'window', 5.7, { w: 1.6 }); O(bot, 'entry', 5.3);
  O(mid, 'door', 2.2); O(mid, 'door', 5.3, { type: 'arch', w: 1.3, h: 2.2 }); O(mid, 'door', 9.2); O(a, 'arch', 2.4, { w: 1.6 }); O(b, 'door', 1.2, { w: 0.8 }); O(c, 'door', 1.6);
  p.rooms = [{ id: uid('r'), x: 3, y: 2.3, type: 'zal' }, { id: uid('r'), x: 8.5, y: 2.3, type: 'asxana' }, { id: uid('r'), x: 2, y: 6.3, type: 'jataq' }, { id: uid('r'), x: 5.8, y: 6.3, type: 'daliz' }, { id: uid('r'), x: 9.2, y: 6.3, type: 'jataq' }];
  return p;
}
