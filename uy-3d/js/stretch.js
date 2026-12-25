/* Үй 3D — натяжной потолокты бөлмеге байлаў: бөлмениң ишки туўры төртмүйеши ҳәм ҳәр бөлмениң есабы.
   Таза есап (DOM ҳәм three.js жоқ). Үлгилердиң өзи — ceil.js (TAYHU 3D менен бирдей). */
import { inPoly } from './plan.js?v=71587e1';
import * as Ceil from './ceil.js?v=71587e1';

/* Бөлмениң ишине сыятуғын туўры төртмүйеш (дийўаллардың ишки бетине шекем).
   Туўры төртмүйеш бөлмеде — бөлмениң өзи; Г тәризли бөлмеде — ишине сыятуғын бөлеги. Қайтарады: { cx, cy, W, D } ямаса null */
export function roomBox(r, T) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of r.poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const inside = (x, y) => inPoly(r.poly, x, y) && !r.holes.some(h => inPoly(h, x, y));
  // сыймаған тәрепи 10 см ден қысылады
  for (let i = 0; i < 80; i++) {
    const bad = [0, 0, 0, 0], e = 0.03;
    for (let k = 0; k <= 6; k++) { const t = k / 6, x = x0 + e + (x1 - x0 - 2 * e) * t, y = y0 + e + (y1 - y0 - 2 * e) * t; if (!inside(x0 + e, y)) bad[0]++; if (!inside(x1 - e, y)) bad[1]++; if (!inside(x, y0 + e)) bad[2]++; if (!inside(x, y1 - e)) bad[3]++; }
    const m = Math.max(...bad); if (!m) break; const s = bad.indexOf(m);
    if (s === 0) x0 += 0.1; else if (s === 1) x1 -= 0.1; else if (s === 2) y0 += 0.1; else y1 -= 0.1;
    if (x1 - x0 < 0.8 || y1 - y0 < 0.8) return null;
  }
  // дийўалдың ярым қалыңлығы: бөлме сызығы дийўалдың ортасынан өтеди
  const ins = [0.06, 0.06, 0.06, 0.06];
  for (const s of r.sides) { const a = T.nodes[s.edge.u], b = T.nodes[s.edge.v], h = s.edge.t / 2;
    if (Math.abs(a.x - b.x) < 0.05) { if (Math.abs(a.x - x0) < 0.05) ins[0] = Math.max(ins[0], h); if (Math.abs(a.x - x1) < 0.05) ins[1] = Math.max(ins[1], h); }
    if (Math.abs(a.y - b.y) < 0.05) { if (Math.abs(a.y - y0) < 0.05) ins[2] = Math.max(ins[2], h); if (Math.abs(a.y - y1) < 0.05) ins[3] = Math.max(ins[3], h); } }
  x0 += ins[0]; x1 -= ins[1]; y0 += ins[2]; y1 -= ins[3];
  return x1 - x0 < 0.8 || y1 - y0 < 0.8 ? null : { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, W: x1 - x0, D: y1 - y0 };
}
// бөлмениң натяжной потологы: { o — сазлаўлар, box, sh — фигуралар ҳәм өлшемлер } ямаса null
export function stretchOf(r, T) {
  if (!Ceil.is(r.meta.ce)) return null;
  const o = Ceil.parse(r.meta.ce), box = roomBox(r, T); if (!box) return null;
  const sh = Ceil.shapes(o, box.W, box.D, box.W >= box.D ? 1 : 0);
  sh.m.area = r.area; // полотно — бөлмениң толық майданы
  return { o, box, sh };
}
// үй бойынша смета қатарлары: [{ id, name, unit, n }]
export function stretchBill(plan, T) {
  const m = { area: 0, perim: 0, line: 0, track: 0, spot: 0, glow: 0, lust: 0 }; let any = false;
  for (const r of T.rooms) { const s = stretchOf(r, T); if (!s) continue; any = true; for (const k of Object.keys(m)) m[k] += s.sh.m[k] || 0; }
  if (!any) return [];
  // парящий профиль қойылған бөлмелерде әпиўайы профиль керек емес: периметр бөлек саналады
  let perim = 0, glow = 0; for (const r of T.rooms) { const s = stretchOf(r, T); if (!s) continue; if (s.sh.m.glow) glow += s.sh.m.glow; else perim += s.sh.m.perim; }
  const up = v => Math.ceil(v - 0.04), I = Ceil.ITEMS;
  return [['nt-area', up(m.area)], ['nt-prof', up(perim)], ['nt-glow', up(glow)], ['nt-line', up(m.line)], ['nt-track', up(m.track)], ['nt-spot', m.spot], ['nt-lust', m.lust]].filter(x => x[1] > 0).map(([id, n]) => ({ id, name: I[id][0], unit: I[id][1], n }));
}
