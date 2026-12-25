/* Үй 3D — бамбук панель сметасы: ҳәр дийўал жүзине неше панель (рейка) кететуғынын есаплайды.
   Қағыйдалар NEO Studio (studio/model.js) менен бирдей:
   - дийўал панель ени менен бағаналарға бөлинеди; есик-терезе толық жапқан жерге панель керек емес;
   - кесилген бөлеклер листлерге жайластырылады (гильотина усылы) — қалдықлар басқа жерге пайдаланылады;
   - запас: +10%, кеминде 1 дана; монтаж желими: 2 панельге 1 дана; стик (профиль) — листлер арасына. */
import { WALLS, BAMBUK, TAYHU } from './tex.js';
import { faceKey } from './plan.js';

export const RULES = { zapas: 0.10, glue: 0.5, stikLen: 2.8 };
const EPS = 1e-4, r3 = v => Math.round(v * 1000) / 1000;

// [a, b] аралығының бағаналары: ҳәр бағанаға керекли бөлеклер (ени × бийиклиги) ҳәм таза майданы
function columns(a, b, ops, pw, ph, H) {
  const cols = [];
  for (let x = a; x < b - 0.005; x += pw) {
    const c0 = x, c1 = Math.min(b, x + pw);
    const full = ops.filter(o => o.u0 <= c0 + EPS && o.u1 >= c1 - EPS).map(o => [o.v0, o.v1]).sort((p, q) => p[0] - q[0]);
    let need = [[0, H]];
    for (const [s0, s1] of full) { const nx = []; for (const [s, e] of need) { if (s1 <= s || s0 >= e) nx.push([s, e]); else { if (s0 > s) nx.push([s, s0]); if (s1 < e) nx.push([s1, e]); } } need = nx; }
    const pieces = [];
    for (const [s, e] of need) { let h = e - s; if (h <= 0.01) continue; while (h > EPS) { const hh = Math.min(ph, h); pieces.push({ w: r3(c1 - c0), h: r3(hh) }); h -= hh; } }
    let area = (c1 - c0) * H;
    for (const o of ops) { const ow = Math.min(c1, o.u1) - Math.max(c0, o.u0); if (ow > 0) area -= ow * (Math.min(H, o.v1) - o.v0); }
    cols.push({ pieces, area: Math.max(0, area) });
  }
  return cols;
}
// раскрой: бөлеклер неше листке сыяды
function pack(pieces, pw, ph) {
  const items = pieces.slice().sort((a, b) => b.h - a.h || b.w - a.w), sheets = [];
  for (const pc of items) {
    let best = null;
    sheets.forEach((sh, si) => sh.forEach((fr, fi) => { if (pc.w <= fr.w + EPS && pc.h <= fr.h + EPS) { const sc = Math.min(fr.w - pc.w, fr.h - pc.h); if (!best || sc < best.sc - EPS) best = { si, fi, sc }; } }));
    if (!best) { sheets.push([{ w: pw, h: ph }]); best = { si: sheets.length - 1, fi: 0 }; }
    const sh = sheets[best.si], fr = sh[best.fi]; sh.splice(best.fi, 1);
    const rw = fr.w - pc.w, th = fr.h - pc.h;
    if (rw * fr.h > fr.w * th) { if (rw > 0.02) sh.push({ w: rw, h: fr.h }); if (th > 0.02) sh.push({ w: pc.w, h: th }); }
    else { if (th > 0.02) sh.push({ w: fr.w, h: th }); if (rw > 0.02) sh.push({ w: rw, h: pc.h }); }
  }
  return sheets.length;
}
const zapasOf = n => (n > 0 ? Math.max(1, Math.ceil(n * RULES.zapas)) : 0);

/* Қайтарады:
   items: [{ id, name, group, w, h, reyka, area, n, zapas, count, where: [{ room, area }] }] — декор бойынша
   faces: Map(жүз гилти → { id, area, n }) — бир дийўал жүзине
   area, panelsN, reykaN (запас пенен), glue, stik: { pieces, meters } */
export function smeta(plan, T) {
  const H = plan.H, rooms = new Map(T.rooms.map(r => [r.id, r])), groups = new Map();
  const dir = e => { const a = T.nodes[e.u], b = T.nodes[e.v], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / l, (b.y - a.y) / l]; };
  for (const e of T.edges) for (const side of ['L', 'R']) {
    const rid = e[side], key = faceKey(e.wall, side, rid), id = plan.faces[key] || (rid ? rooms.get(rid).meta.wall : plan.out), P = WALLS[id];
    if (!P || !P.bam) continue;
    // бөлме ишинде: мүйештеги көлденең дийўалдың ярым қалыңлығы көринбейди
    const trim = [0, 0], d = dir(e);
    if (rid) [e.u, e.v].forEach((n, k) => { for (const o of T.edges) { if (o === e || (o.u !== n && o.v !== n) || (o.L !== rid && o.R !== rid)) continue; const q = dir(o); if (Math.abs(d[0] * q[1] - d[1] * q[0]) > 0.3) trim[k] = Math.max(trim[k], o.t / 2); } });
    const a = e.s0 + trim[0], b = e.s1 - trim[1]; if (b - a < 0.02) continue;
    let g = groups.get(key); if (!g) groups.set(key, g = { key, id, P, rid, wall: e.wall, ranges: [] });
    g.ranges.push([a, b]);
  }
  const byId = new Map(), faces = new Map(); let stikJ = 0, stikP = 0;
  for (const g of groups.values()) {
    // бир сызықтағы қоңсы кесиндилер бириктириледи — панель қатары үзилмейди
    g.ranges.sort((p, q) => p[0] - q[0]); const rs = [];
    for (const r of g.ranges) { const l = rs[rs.length - 1]; if (l && r[0] - l[1] < 0.03) l[1] = Math.max(l[1], r[1]); else rs.push([...r]); }
    const ops = plan.ops.filter(o => o.wall === g.wall.id).map(o => ({ u0: o.at - o.w / 2, u1: o.at + o.w / 2, v0: o.type === 'window' ? o.sill || 0 : 0, v1: Math.min(H, (o.type === 'window' ? o.sill || 0 : 0) + o.h) }));
    const pcs = []; let area = 0;
    for (const [a, b] of rs) {
      const cols = columns(a, b, ops, g.P.size, g.P.sizeY, H);
      for (const c of cols) { area += c.area; pcs.push(...c.pieces); }
      if (!g.P.reyka && cols.length > 1) { stikJ += cols.length - 1; stikP += (cols.length - 1) * Math.ceil(H / RULES.stikLen - 1e-3); }
    }
    if (area < 0.01) continue;
    faces.set(g.key, { id: g.id, area, n: pack(pcs, g.P.size, g.P.sizeY) });
    let it = byId.get(g.id); if (!it) byId.set(g.id, it = { id: g.id, P: g.P, pcs: [], area: 0, where: new Map() });
    it.pcs.push(...pcs); it.area += area; it.where.set(g.rid || 'out', (it.where.get(g.rid || 'out') || 0) + area);
  }
  const gname = Object.fromEntries(BAMBUK), tname = Object.fromEntries(TAYHU);
  const items = [...byId.values()].map(it => {
    const P = it.P, n = pack(it.pcs, P.size, P.sizeY), z = zapasOf(n);
    return { id: it.id, name: P.n, group: P.g === 'tayhu' ? 'TAYHU · ' + (tname[P.sg] || '') : gname[P.sg] || '', w: P.size, h: P.sizeY, reyka: !!P.reyka, area: it.area, n, zapas: z, count: n + z, where: [...it.where].map(([room, area]) => ({ room, area })) };
  }).sort((a, b) => a.reyka - b.reyka || b.area - a.area);
  const sum = f => items.reduce((s, i) => s + f(i), 0);
  return {
    items, faces, area: sum(i => i.area), panelsN: sum(i => i.reyka ? 0 : i.count), reykaN: sum(i => i.reyka ? i.count : 0),
    glue: Math.ceil(sum(i => i.n * (i.reyka ? i.w / 1.22 : 1)) * RULES.glue), stik: { joints: stikJ, pieces: stikP, meters: stikJ * H },
  };
}
