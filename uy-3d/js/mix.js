/* Үй 3D — дийўал дизайны түрлери (TAYHU 3D дағыдай): бир дийўал жүзи бир неше бөлекке бөлинеди.
   plan.mix[жүз гилти] = { t: 'slat' | 'duo' | 'portal', b: екинши қаплама, w: ортасының ени (м), prof: профиль реңи }
   plan.faces[жүз гилти] — тийкарғы (ортадағы) панель. Тек бөлме ишиндеги, листли панель қойылған жүзлерде ислейди.
   Таза есап (DOM ҳәм three.js жоқ): 3D көринис те, смета да усыннан алады. */
import { faceKey } from './plan.js?v=f184070';
import { WALLS } from './tex.js?v=f184070';

export const MIX = [['full', 'Толық дийўал', 'Бир панель'], ['slat', 'Панель + рейка', 'Еки жағы рейка'], ['duo', 'Еки панель', 'Ортасы акцент'], ['portal', '3D портал', 'Көтериңки, LED пенен']];
export const PROFS = [['gold', 'Алтын', '#c9924f'], ['silver', 'Гүмис', '#cdced1'], ['black', 'Қара', '#141415'], ['none', 'Жоқ', '']];
// портал: дийўалдан қанша шығады, полдан ҳәм потолоктан қанша қашық (м)
export const PORTAL = { d: 0.1, y0: 0.08, top: 0.2, led: 0.045 };
export const MIN_W = 1.5; // буннан тар дийўал бөлинбейди

export const isSheet = id => { const P = WALLS[id]; return !!(P && P.bam && !P.reyka); };
// екинши қаплама: таңланбаған болса — рейка ямаса панельдиң каталогтағы жубы
export function mixB(pid, mx) {
  if (mx.b && WALLS[mx.b]) return mx.b;
  if (mx.t === 'slat') return 'b-reyka-walnut';
  const pair = WALLS[pid] && WALLS[pid].pair && 't-' + WALLS[pid].pair;
  return pair && WALLS[pair] && pair !== pid ? pair : pid === 't-b-224' ? 't-b-342' : 't-b-224';
}

/* Ҳәр дийўал жүзиниң көринетуғын аралықлары (дийўал бойынша метр).
   Бөлме ишинде мүйештеги көлденең дийўалдың ярым қалыңлығы алынып тасланады; бир сызықтағы қоңсы кесиндилер бириктириледи.
   Қайтарады: Map(гилт → { key, id, rid, wall, ranges: [[a, b], …] }) */
export function faceSpans(plan, T) {
  const rooms = new Map(T.rooms.map(r => [r.id, r])), out = new Map();
  const dir = e => { const a = T.nodes[e.u], b = T.nodes[e.v], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / l, (b.y - a.y) / l]; };
  for (const e of T.edges) for (const side of ['L', 'R']) {
    const rid = e[side], key = faceKey(e.wall, side, rid), id = plan.faces[key] || (rid ? rooms.get(rid).meta.wall : plan.out);
    const trim = [0, 0], d = dir(e);
    if (rid) [e.u, e.v].forEach((n, k) => { for (const o of T.edges) { if (o === e || (o.u !== n && o.v !== n) || (o.L !== rid && o.R !== rid)) continue; const q = dir(o); if (Math.abs(d[0] * q[1] - d[1] * q[0]) > 0.3) trim[k] = Math.max(trim[k], o.t / 2); } });
    const a = e.s0 + trim[0], b = e.s1 - trim[1]; if (b - a < 0.02) continue;
    let g = out.get(key); if (!g) out.set(key, g = { key, id, rid, wall: e.wall, ranges: [] });
    g.ranges.push([a, b]);
  }
  for (const g of out.values()) {
    g.ranges.sort((p, q) => p[0] - q[0]); const rs = [];
    for (const r of g.ranges) { const l = rs[rs.length - 1]; if (l && r[0] - l[1] < 0.03) l[1] = Math.max(l[1], r[1]); else rs.push([...r]); }
    g.ranges = rs;
  }
  return out;
}

/* Жүздиң бөлеклери. Қайтарады: { zones: [{ a, b, id }], portal: { a, b, id } | null, lines: [x, …] — профиль орынлары, prof }
   Портал турған жерде есик ямаса терезе болса, портал көтерилмейди — тегис «еки панель» болып қалады. */
export function zonesOf(span, plan) {
  const mx = plan.mix && plan.mix[span.key], id = span.id, A = span.ranges[0][0], B = span.ranges[span.ranges.length - 1][1], W = B - A;
  const one = { zones: [{ a: A, b: B, id }], portal: null, lines: [], prof: 'none', mid: 0 };
  if (!mx || !span.rid || !isSheet(id) || W < MIN_W || !MIX.some(m => m[0] === mx.t && m[0] !== 'full')) return one;
  const b = mixB(id, mx), prof = PROFS.some(p => p[0] === mx.prof) ? mx.prof : 'gold';
  const mid = Math.max(0.4, Math.min(W - 0.3, +mx.w > 0 ? +mx.w : Math.min(2.44, W - 0.64))), m0 = A + (W - mid) / 2, m1 = B - (W - mid) / 2;
  if (mx.t === 'portal' && !plan.ops.some(o => o.wall === span.wall.id && o.at + o.w / 2 > m0 - 0.05 && o.at - o.w / 2 < m1 + 0.05)) return { zones: [{ a: A, b: B, id: b }], portal: { a: m0, b: m1, id }, lines: [], prof, mid };
  return { zones: [{ a: A, b: m0, id: b }, { a: m0, b: m1, id }, { a: m1, b: B, id: b }], portal: null, lines: [m0, m1], prof, mid };
}
