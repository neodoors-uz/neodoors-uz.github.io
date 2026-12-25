/* Үй 3D — сызылма сүўретинен дийўалларды табыў (браузердиң өзинде, сүўрет ҳеш жерге жиберилмейди).
   Жол: қара-ақ → қыясын дүзетиў → қос сызықлы дийўаллардың ишин толтырыў → қалың узын жолақлар = дийўал →
   бир сызықтағы үзиклер = есик, дийўал ишиндеги жиңишке сызықлар = терезе → ушларын бир-бирине жабыстырыў.
   Тек горизонталь ҳәм вертикаль дийўаллар табылады; қыя дийўал редакторда қолдан сызылады. */

const MAXS = 1400;

export function toCanvas(src, max = MAXS, angle = 0) {
  const sw = src.naturalWidth || src.videoWidth || src.width, sh = src.naturalHeight || src.videoHeight || src.height;
  const k = Math.min(1, max / Math.max(sw, sh)), W = Math.max(8, Math.round(sw * k)), H = Math.max(8, Math.round(sh * k));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  if (angle) { g.translate(W / 2, H / 2); g.rotate(angle); g.translate(-W / 2, -H / 2); }
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, W, H);
  return cv;
}

function grayOf(cv) {
  const { width: W, height: H } = cv, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, g = new Uint8Array(W * H);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 54 + d[j + 1] * 183 + d[j + 2] * 19) >> 8;
  return g;
}

// қара пикселлер: әтирапынан анық қараңғы (қағаз фотосындағы саяға шыдайды) ямаса жүдә қара
export function binarize(g, W, H) {
  const I = new Uint32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += g[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + s; } }
  const hist = new Uint32Array(256); for (let i = 0; i < g.length; i++) hist[g[i]]++;
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sb = 0, wb = 0, best = 0, th = 127;
  for (let i = 0; i < 256; i++) { wb += hist[i]; if (!wb) continue; const wf = g.length - wb; if (!wf) break; sb += i * hist[i]; const mb = sb / wb, mf = (sum - sb) / wf, v = wb * wf * (mb - mf) * (mb - mf); if (v > best) { best = v; th = i; } }
  const hard = Math.min(110, th * 0.62), r = Math.max(12, Math.round(Math.min(W, H) / 14)), m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
    for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1);
      const mean = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      const v = g[y * W + x];
      if (v < hard || (v < mean * 0.8 - 6 && v < th + 25)) m[y * W + x] = 1;
    }
  }
  return m;
}

// қағаз қыя түскен болса: қара пикселлердиң қатар ҳәм бағана бойынша жыйналыўы ең күшли болған мүйеш (радиан)
export function skewOf(m, W, H) {
  const step = Math.max(1, Math.round(Math.max(W, H) / 420)), xs = [], ys = [];
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (m[y * W + x]) { xs.push(x / step); ys.push(y / step); }
  if (xs.length < 200) return 0;
  const w = Math.ceil(W / step), h = Math.ceil(H / step), n = w + h + 4, cx = w / 2, cy = h / 2;
  const score = a => {
    const c = Math.cos(a), s = Math.sin(a), R = new Float32Array(n), C = new Float32Array(n);
    for (let i = 0; i < xs.length; i++) { const x = xs[i] - cx, y = ys[i] - cy; R[Math.round(-x * s + y * c + n / 2)]++; C[Math.round(x * c + y * s + n / 2)]++; }
    let v = 0; for (let i = 0; i < n; i++) v += R[i] * R[i] + C[i] * C[i]; return v;
  };
  const D = Math.PI / 180; let best = 0, bv = score(0) * 1.02; // дурыс турған сызылма бурылмайды
  for (let a = -12; a <= 12; a += 0.5) { const v = score(a * D); if (v > bv) { bv = v; best = a; } }
  const mid = best; if (mid !== 0) for (let a = mid - 0.4; a <= mid + 0.41; a += 0.1) { const v = score(a * D); if (v > bv) { bv = v; best = a; } }
  return Math.abs(best) < 0.25 ? 0 : best * D;
}

function runLens(m, W, H) {
  const hr = new Uint16Array(W * H), vr = new Uint16Array(W * H);
  for (let y = 0; y < H; y++) { let x = 0; const o = y * W; while (x < W) { if (!m[o + x]) { x++; continue; } let e = x; while (e < W && m[o + e]) e++; const l = Math.min(65535, e - x); for (let i = x; i < e; i++) hr[o + i] = l; x = e; } }
  for (let x = 0; x < W; x++) { let y = 0; while (y < H) { if (!m[y * W + x]) { y++; continue; } let e = y; while (e < H && m[e * W + x]) e++; const l = Math.min(65535, e - y); for (let i = y; i < e; i++) vr[i * W + x] = l; y = e; } }
  return { hr, vr };
}

// қос сызық пенен сызылған дийўал ҳәм терезелердиң иши: жабық, жиңишке ақ бөлеклер қараға боялады
function fillThin(m, W, H, maxHalf) {
  const N = W * H, dt = new Uint16Array(N), BIG = 60000;
  for (let i = 0; i < N; i++) dt[i] = m[i] ? 0 : BIG;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!dt[i]) continue; let v = dt[i]; if (x) v = Math.min(v, dt[i - 1] + 3); if (y) { v = Math.min(v, dt[i - W] + 3); if (x) v = Math.min(v, dt[i - W - 1] + 4); if (x < W - 1) v = Math.min(v, dt[i - W + 1] + 4); } dt[i] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!dt[i]) continue; let v = dt[i]; if (x < W - 1) v = Math.min(v, dt[i + 1] + 3); if (y < H - 1) { v = Math.min(v, dt[i + W] + 3); if (x < W - 1) v = Math.min(v, dt[i + W + 1] + 4); if (x) v = Math.min(v, dt[i + W - 1] + 4); } dt[i] = v; }
  const lab = new Int32Array(N), stack = new Int32Array(N), out = m.slice(); let nl = 0;
  for (let s = 0; s < N; s++) {
    if (m[s] || lab[s]) continue;
    nl++; let top = 0, border = false, mx = 0, cnt = 0; stack[top++] = s; lab[s] = nl; const first = top - 1;
    const list = [];
    while (top) {
      const i = stack[--top], x = i % W, y = (i / W) | 0; cnt++; if (dt[i] > mx) mx = dt[i];
      if (cnt <= 60000) list.push(i);
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border = true;
      if (x && !m[i - 1] && !lab[i - 1]) { lab[i - 1] = nl; stack[top++] = i - 1; }
      if (x < W - 1 && !m[i + 1] && !lab[i + 1]) { lab[i + 1] = nl; stack[top++] = i + 1; }
      if (y && !m[i - W] && !lab[i - W]) { lab[i - W] = nl; stack[top++] = i - W; }
      if (y < H - 1 && !m[i + W] && !lab[i + W]) { lab[i + W] = nl; stack[top++] = i + W; }
    }
    void first;
    if (!border && cnt <= 60000 && mx / 3 <= maxHalf) for (const i of list) out[i] = 1;
  }
  return out;
}

// узын қалың жолақлар. M — дийўал пикселлери; қайтарады [{a,b,c0,c1}] (a..b — узынына, c0..c1 — қалыңлығына)
function bandsH(M, W, H, Lmin) {
  let act = []; const out = [];
  const close = b => { const A = b.rows.map(r => r[0]).sort((p, q) => p - q), B = b.rows.map(r => r[1]).sort((p, q) => p - q), k = A.length >> 1; out.push({ a: A[k], b: B[k], c0: b.y0, c1: b.y0 + b.rows.length }); };
  for (let y = 0; y < H; y++) {
    const o = y * W, runs = []; let x = 0;
    while (x < W) { if (!M[o + x]) { x++; continue; } let e = x; while (e < W && M[o + e]) e++; if (e - x >= Lmin) runs.push([x, e]); x = e; }
    const nxt = [];
    for (const r of runs) {
      let hit = null;
      for (const b of act) { if (b.used) continue; const l = b.last, ov = Math.min(r[1], l[1]) - Math.max(r[0], l[0]); if (ov >= 0.7 * Math.min(r[1] - r[0], l[1] - l[0]) && ov >= 0.45 * Math.max(r[1] - r[0], l[1] - l[0])) { hit = b; break; } }
      if (hit) { hit.used = true; hit.rows.push(r); hit.last = r; nxt.push(hit); } else nxt.push({ y0: y, rows: [r], last: r, used: true });
    }
    for (const b of act) if (!b.used) close(b);
    for (const b of nxt) b.used = false;
    act = nxt;
  }
  act.forEach(close);
  return out;
}
const transpose = (m, W, H) => { const t = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) t[x * H + y] = m[y * W + x]; return t; };

/* Тийкарғы функция. src — сүўрет (img, canvas, ImageBitmap).
   Қайтарады: { canvas (дүзетилген сүўрет), W, H, segs:[{o:'h'|'v', c, a, b, th, ops:[{a,b,type}]}], tw, mode, door (есик ени, px) } — ҳәммеси пиксельде. */
export function detect(src, opt = {}) {
  let cv = toCanvas(src, opt.max || MAXS), W = cv.width, H = cv.height;
  let g = grayOf(cv), O = binarize(g, W, H);
  const ang = opt.noSkew ? 0 : skewOf(O, W, H);
  if (ang) { cv = toCanvas(src, opt.max || MAXS, -ang); g = grayOf(cv); O = binarize(g, W, H); }
  const big = Math.max(W, H);
  const F = fillThin(O, W, H, Math.max(5, Math.min(24, big * 0.015)));
  const { hr, vr } = runLens(F, W, H), ro = runLens(O, W, H);

  // сызық қалыңлығы (жиңишке сызықлар) ҳәм дийўал қалыңлығы
  const hs = new Float64Array(80), ht = new Float64Array(80);
  for (let i = 0; i < F.length; i++) {
    if (O[i]) { const t = Math.min(ro.hr[i], ro.vr[i]); if (t < 80 && Math.max(ro.hr[i], ro.vr[i]) >= 12) hs[t]++; }
    if (F[i]) { const t = Math.min(hr[i], vr[i]), l = Math.max(hr[i], vr[i]); if (t < 80 && l >= Math.max(24, 4 * t)) ht[t]++; }
  }
  let stroke = 1; for (let t = 1; t < 12; t++) if (hs[t] > hs[stroke]) stroke = t;
  const lo = Math.max(3, Math.ceil(stroke * 1.9));
  let tw = 0, tv = 0; for (let t = lo; t < 78; t++) { const v = ht[t - 1] * 0.5 + ht[t] + ht[t + 1] * 0.5; if (v > tv) { tv = v; tw = t; } }
  const thick = tv > W * H * 0.0012;
  let M, mode, thMin, thMax;
  if (thick) {
    mode = 'wall'; thMin = Math.max(lo, Math.round(tw * 0.34)); thMax = tw * 4 + 4;
    M = new Uint8Array(W * H); for (let i = 0; i < F.length; i++) if (F[i] && Math.min(hr[i], vr[i]) >= thMin) M[i] = 1;
  } else { // бир сызықлы сызылма: ҳәр узын сызық — дийўал. Сызық сәл қыя болса да үзилмеўи ушын қалыңлатылады
    mode = 'line'; tw = Math.max(3, stroke * 2 + 1); thMin = 1; thMax = tw * 3 + 6;
    M = O;
  }
  const Lmin = mode === 'wall' ? Math.max(14, Math.round(tw * 2.2)) : Math.max(30, Math.round(big * 0.06));
  const grow = (m, w, h) => { const o = m.slice(); for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i] && (m[i - w] || m[i + w])) o[i] = 1; } return o; };
  const MT = transpose(M, W, H);
  const hb = bandsH(mode === 'line' ? grow(M, W, H) : M, W, H, Lmin), vb = bandsH(mode === 'line' ? grow(MT, H, W) : MT, H, W, Lmin);
  let segs = [];
  // бир сызықлы сызылмада өлшем сызықлары ҳәм мебель контуры дийўалдан жиңишке: олар алынбайды
  const lineMin = Math.max(1, Math.round(stroke * 0.6));
  const add = (o, list) => { for (const r of list) { const th = r.c1 - r.c0 - (mode === 'line' ? 2 : 0), len = r.b - r.a; if (th < (mode === 'line' ? lineMin : thMin) || th > thMax || len < Math.max(Lmin, th * 1.5)) continue; segs.push({ o, c: (r.c0 + r.c1) / 2, a: r.a, b: r.b, th: mode === 'line' ? tw : th, ops: [] }); } };
  add('h', hb); add('v', vb);
  if (!segs.length) return { canvas: cv, W, H, segs: [], tw, mode, door: 0, angle: ang };

  const per = s => segs.filter(q => q.o !== s.o);
  // уш перпендикуляр дийўалға тирелип тур ма?
  const attached = (s, end) => per(s).find(p => Math.abs(p.c - end) <= Math.max(p.th, tw) * 0.75 + 2 && s.c >= p.a - tw && s.c <= p.b + tw);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const s of segs) { if (s.o === 'h') { x0 = Math.min(x0, s.a); x1 = Math.max(x1, s.b); y0 = Math.min(y0, s.c); y1 = Math.max(y1, s.c); } else { y0 = Math.min(y0, s.a); y1 = Math.max(y1, s.b); x0 = Math.min(x0, s.c); x1 = Math.max(x1, s.c); } }
  const ext = Math.max(x1 - x0, y1 - y0), Gmax = Math.max(tw * 7, ext * 0.17);
  // бир сызықлы сызылмада есиктиң қанаты да сызық: бир ушы бос, даўамы жоқ қысқа сызықлар алып тасланады
  if (mode === 'line') segs = segs.filter(s => {
    if (s.b - s.a >= Gmax * 0.8) return true;
    return [0, 1].every(end => { const e = end ? s.b : s.a; return attached(s, e) || segs.some(q => q !== s && q.o === s.o && Math.abs(q.c - s.c) <= tw && (end ? q.a >= e && q.a - e <= Gmax : q.b <= e && e - q.b <= Gmax)); });
  });
  const darkAt = (o, u, c) => { const x = Math.round(o === 'h' ? u : c), y = Math.round(o === 'h' ? c : u); return x >= 0 && y >= 0 && x < W && y < H ? O[y * W + x] : 0; };
  const fillAt = (o, u, c) => { const x = Math.round(o === 'h' ? u : c), y = Math.round(o === 'h' ? c : u); return x >= 0 && y >= 0 && x < W && y < H ? F[y * W + x] : 0; };

  // бир сызықта жатқан бөлеклерди бириктириў: кишкене үзик — жай жалғанады, есиктей үзик — есик
  const merged = [];
  for (const o of ['h', 'v']) {
    const L = segs.filter(s => s.o === o).sort((p, q) => p.c - q.c), groups = [];
    for (const s of L) { const gq = groups.find(q => Math.abs(q.c - s.c) <= Math.max(2, Math.min(q.th, s.th) * 0.5) && q.list.length < 400); if (gq) { gq.list.push(s); gq.c = (gq.c * gq.len + s.c * (s.b - s.a)) / (gq.len + s.b - s.a); gq.len += s.b - s.a; gq.th = Math.max(gq.th, s.th); } else groups.push({ c: s.c, th: s.th, len: s.b - s.a, list: [s] }); }
    for (const gq of groups) {
      gq.list.sort((p, q) => p.a - q.a);
      let cur = null;
      for (const s of gq.list) {
        s.c = gq.c;
        if (!cur) { cur = s; continue; }
        const gap = s.a - cur.b;
        if (gap <= 0) { cur.b = Math.max(cur.b, s.b); cur.th = Math.max(cur.th, s.th); continue; }
        let solid = 0; for (let u = cur.b; u < s.a; u++) if (fillAt(o, u, gq.c)) solid++;
        const free = !attached(cur, cur.b) || !attached(s, s.a);
        if (solid >= gap * 0.8 || gap <= Math.max(3, tw * 0.6)) { cur.b = s.b; cur.th = Math.max(cur.th, s.th); cur.ops.push(...s.ops); }
        else if (gap <= Gmax && free) { cur.ops.push({ a: cur.b, b: s.a, type: 'door' }, ...s.ops); cur.b = s.b; cur.th = Math.max(cur.th, s.th); }
        else { merged.push(cur); cur = s; }
      }
      if (cur) merged.push(cur);
    }
  }
  segs = merged;
  // бос уш алдында перпендикуляр дийўал болса (мүйештеги есик): дийўал соған шекем узарады
  for (const s of segs) for (const end of [0, 1]) {
    const e = end ? s.b : s.a; if (attached(s, e)) continue;
    let hit = null;
    for (const p of per(s)) { const d = end ? p.c - e : e - p.c; if (d > tw && d <= Gmax && s.c >= p.a - tw && s.c <= p.b + tw && (!hit || d < hit.d)) hit = { p, d }; }
    if (!hit) continue;
    if (segs.some(q => q !== s && q.o === s.o && Math.abs(q.c - s.c) < tw * 2 && (end ? q.a > e && q.a < hit.p.c : q.b < e && q.b > hit.p.c))) continue;
    const edge = hit.p.c + (end ? -1 : 1) * hit.p.th / 2;
    if (end) { s.ops.push({ a: e, b: edge, type: 'door' }); s.b = hit.p.c; } else { s.ops.push({ a: edge, b: e, type: 'door' }); s.a = hit.p.c; }
  }
  // ушларды перпендикуляр дийўалдың орта сызығына жабыстырыў
  for (const s of segs) for (const end of [0, 1]) {
    const e = end ? s.b : s.a, p = attached(s, e) || per(s).find(p => Math.abs(p.c - e) <= Math.max(p.th, s.th, tw) * 1.2 + 2 && s.c >= p.a - tw * 1.5 && s.c <= p.b + tw * 1.5);
    if (p) { if (end) s.b = p.c; else s.a = p.c; if (s.c < p.a) p.a = s.c; if (s.c > p.b) p.b = s.c; }
  }
  // жалғыз турған майда бөлеклер (жазыў, мебель) алып тасланады
  {
    const touch = (p, q) => p.o !== q.o ? (q.c >= p.a - tw && q.c <= p.b + tw && p.c >= q.a - tw && p.c <= q.b + tw) : (Math.abs(p.c - q.c) <= tw && p.a <= q.b + tw && q.a <= p.b + tw);
    const id = segs.map((_, i) => i), find = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; };
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) if (touch(segs[i], segs[j])) id[find(i)] = find(j);
    const len = {}; segs.forEach((s, i) => { const k = find(i); len[k] = (len[k] || 0) + s.b - s.a; });
    const top = Math.max(...Object.values(len));
    segs = segs.filter((s, i) => len[find(i)] >= top * 0.12);
  }
  // терезелер: дийўал қалыңлығы ишинде бир неше жиңишке сызық (толық қара емес)
  const prof = (s, u) => { let runs = 0, dark = 0, prev = 0; const h = Math.ceil(s.th / 2) + 1; for (let k = -h; k <= h; k++) { const d = darkAt(s.o, u, s.c + k); if (d && !prev) runs++; dark += d; prev = d; } return [runs, dark / (2 * h + 1)]; };
  const all = []; for (const s of segs) for (let u = Math.ceil(s.a + s.th); u < s.b - s.th; u += 2) all.push(prof(s, u)[0]);
  all.sort((p, q) => p - q); const base = all.length ? all[all.length >> 1] : 1;
  if (mode === 'wall') for (const s of segs) {
    const cross = per(s).filter(p => p.c > s.a + 1 && p.c < s.b - 1 && s.c >= p.a - tw && s.c <= p.b + tw);
    let st = -1, last = -1; const found = [];
    const flush = () => { if (st >= 0 && last - st >= Math.max(10, s.th * 1.4) && last - st <= Gmax * 2.2) found.push({ a: st, b: last + 1, type: 'window' }); st = -1; };
    for (let u = Math.ceil(s.a + s.th * 0.6); u < s.b - s.th * 0.6; u++) {
      const [r, f] = prof(s, u);
      const win = r >= base + 1 && f < 0.82 && !cross.some(p => Math.abs(p.c - u) <= p.th * 0.8 + 2) && !s.ops.some(o => u >= o.a - 2 && u <= o.b + 2);
      if (win) { if (st < 0) st = u; last = u; } else if (st >= 0 && u - last > Math.max(4, stroke * 2 + 2)) flush();
    }
    flush();
    s.ops.push(...found);
  }
  // есиктиң доғасы: үзиктиң бир ушынан сызылған шерек шеңбер
  const arc = (s, op) => {
    const r = op.b - op.a; let best = 0;
    for (const hinge of [op.a, op.b]) for (const side of [-1, 1]) {
      const dir = hinge === op.a ? 1 : -1; let hit = 0, n = 0;
      for (let a = 12; a <= 78; a += 6) {
        n++; const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180); let ok = false;
        for (let q = 0.84; q <= 1.16 && !ok; q += 0.04) ok = !!darkAt(s.o, hinge + dir * r * q * ca, s.c + side * (r * q * sa + s.th / 2 * 0));
        if (ok) hit++;
      }
      best = Math.max(best, hit / n);
    }
    return best;
  };
  const doors = [];
  for (const s of segs) for (const op of s.ops) {
    const a = arc(s, op);
    if (op.type === 'window' && a >= 0.75) op.type = 'door';
    if (op.type === 'door') { op.arc = a >= 0.6; doors.push(op.b - op.a); }
  }
  doors.sort((p, q) => p - q);
  return { canvas: cv, W, H, segs, tw, mode, angle: ang, door: doors.length ? doors[doors.length >> 1] : 0, stroke };
}

/* Табылған бөлеклерден сызылма (метр). mpp — бир пиксель неше метр. */
export function toPlan(res, mpp, mk) {
  const walls = [], ops = [];
  for (const s of res.segs) {
    const w = { id: mk('w'), x1: (s.o === 'h' ? s.a : s.c) * mpp, y1: (s.o === 'h' ? s.c : s.a) * mpp, x2: (s.o === 'h' ? s.b : s.c) * mpp, y2: (s.o === 'h' ? s.c : s.b) * mpp, t: Math.max(0.08, Math.min(0.5, s.th * mpp)) };
    walls.push(w);
    for (const o of s.ops) ops.push({ id: mk('o'), wall: w.id, type: o.type, at: ((o.a + o.b) / 2 - s.a) * mpp, w: (o.b - o.a) * mpp });
  }
  return { walls, ops };
}

// масштаб шамасы: есиклер болса — есик ени 0,9 м; болмаса дийўал қалыңлығы 0,25 м
export function guessScale(res) {
  if (res.door > 0) return { mpp: 0.9 / res.door, by: 'door' };
  if (res.mode === 'wall' && res.tw) return { mpp: 0.25 / res.tw, by: 'wall' };
  let x0 = 1e9, x1 = -1e9; for (const s of res.segs) { if (s.o === 'h') { x0 = Math.min(x0, s.a); x1 = Math.max(x1, s.b); } else { x0 = Math.min(x0, s.c); x1 = Math.max(x1, s.c); } }
  return { mpp: 10 / Math.max(50, x1 - x0), by: 'size' };
}
