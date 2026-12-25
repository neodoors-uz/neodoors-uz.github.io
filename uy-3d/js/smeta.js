/* Үй 3D — бамбук панель сметасы: ҳәр дийўал жүзине неше панель (рейка) кететуғынын есаплайды.
   Қағыйдалар NEO Studio (studio/model.js) менен бирдей:
   - дийўал панель ени менен бағаналарға бөлинеди; есик-терезе толық жапқан жерге панель керек емес;
   - кесилген бөлеклер листлерге жайластырылады (гильотина усылы) — қалдықлар басқа жерге пайдаланылады;
   - запас: +10%, кеминде 1 дана; монтаж желими: 2 панельге 1 дана; стик (профиль) — листлер арасына. */
import { WALLS, BAMBUK, TAYHU } from './tex.js?v=71587e1';
import { faceSpans, zonesOf, PORTAL } from './mix.js?v=71587e1';
import { stretchBill } from './stretch.js?v=71587e1';
import { is as isStretch } from './ceil.js?v=71587e1';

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
   faces: Map(жүз гилти → { id, area, n, parts: [{ id, area, n }] }) — бир дийўал жүзине (дизайн түри болса — бөлеклери менен)
   area, panelsN, reykaN (запас пенен), glue, stik: { pieces, meters } */
export function smeta(plan, T) {
  const H = plan.H, byId = new Map(), faces = new Map(); let stikJ = 0, stikP = 0, stikM = 0;
  for (const sp of faceSpans(plan, T).values()) {
    const Z = zonesOf(sp, plan), parts = Z.portal ? [...Z.zones, Z.portal] : Z.zones;
    if (!parts.some(z => WALLS[z.id] && WALLS[z.id].bam)) continue;
    const ops = plan.ops.filter(o => o.wall === sp.wall.id).map(o => ({ u0: o.at - o.w / 2, u1: o.at + o.w / 2, v0: o.type === 'window' ? o.sill || 0 : 0, v1: Math.min(H, (o.type === 'window' ? o.sill || 0 : 0) + o.h) }));
    const fp = []; let joints = Z.lines.length;
    for (const z of parts) {
      const P = WALLS[z.id]; if (!P || !P.bam) continue;
      // портал: полдан ҳәм потолоктан қашық турады, ишинде есик-терезе жоқ
      const por = z === Z.portal, zh = por ? H - PORTAL.top - PORTAL.y0 : H, pcs = []; let area = 0;
      for (const [ra, rb] of sp.ranges) {
        const a = Math.max(ra, z.a), b = Math.min(rb, z.b); if (b - a < 0.02) continue;
        const cols = columns(a, b, por ? [] : ops, P.size, P.sizeY, zh);
        for (const c of cols) { area += c.area; pcs.push(...c.pieces); }
        if (!P.reyka && cols.length > 1) joints += cols.length - 1;
      }
      if (area < 0.01) continue;
      fp.push({ id: z.id, area, n: pack(pcs, P.size, P.sizeY) });
      let it = byId.get(z.id); if (!it) byId.set(z.id, it = { id: z.id, P, pcs: [], area: 0, where: new Map() });
      it.pcs.push(...pcs); it.area += area; it.where.set(sp.rid || 'out', (it.where.get(sp.rid || 'out') || 0) + area);
    }
    if (!fp.length) continue;
    stikJ += joints; stikP += joints * Math.ceil(H / RULES.stikLen - 1e-3); stikM += joints * H;
    // бир декор еки бөлекте болса (еки шети) — бирге саналады
    const merged = []; for (const q of fp) { const m = merged.find(x => x.id === q.id); if (m) { m.area += q.area; m.n += q.n; } else merged.push({ ...q }); }
    faces.set(sp.key, { id: sp.id, area: fp.reduce((a, q) => a + q.area, 0), n: fp.reduce((a, q) => a + q.n, 0), parts: merged });
  }
  // потолокқа қойылған панель ямаса рейка: бөлмениң ени бойынша бағаналар, узынлығы бойынша листлер
  for (const r of T.rooms) {
    const P = WALLS[r.meta.cp]; if (!P || !P.bam || isStretch(r.meta.ce)) continue;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of r.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cols = columns(0, x1 - x0, [], P.size, P.sizeY, y1 - y0), pcs = cols.flatMap(c => c.pieces);
    if (!P.reyka && cols.length > 1) { const j = cols.length - 1; stikJ += j; stikP += j * Math.ceil((y1 - y0) / RULES.stikLen - 1e-3); stikM += j * (y1 - y0); }
    let it = byId.get(r.meta.cp); if (!it) byId.set(r.meta.cp, it = { id: r.meta.cp, P, pcs: [], area: 0, where: new Map() });
    it.pcs.push(...pcs); it.area += r.area; it.where.set(r.id, (it.where.get(r.id) || 0) + r.area); it.ceil = true;
  }
  const gname = Object.fromEntries(BAMBUK), tname = Object.fromEntries(TAYHU);
  const items = [...byId.values()].map(it => {
    const P = it.P, n = pack(it.pcs, P.size, P.sizeY), z = zapasOf(n);
    return { id: it.id, name: P.n, group: P.g === 'tayhu' ? 'TAYHU · ' + (tname[P.sg] || '') : gname[P.sg] || '', w: P.size, h: P.sizeY, reyka: !!P.reyka, area: it.area, n, zapas: z, count: n + z, where: [...it.where].map(([room, area]) => ({ room, area })), ceil: !!it.ceil };
  }).sort((a, b) => a.reyka - b.reyka || b.area - a.area);
  const sum = f => items.reduce((s, i) => s + f(i), 0);
  return {
    items, faces, area: sum(i => i.area), panelsN: sum(i => i.reyka ? 0 : i.count), reykaN: sum(i => i.reyka ? i.count : 0),
    glue: Math.ceil(sum(i => i.n * (i.reyka ? i.w / 1.22 : 1)) * RULES.glue), stik: { joints: stikJ, pieces: stikP, meters: stikM }, ceil: stretchBill(plan, T),
  };
}
