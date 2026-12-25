/* Натяжной потолок — TAYHU 3D дағы tayhu-3d/js/ceil.js тиң өзи (өзгериссиз көширме, усы қатардан басқасы): үлгилер, люстра, есап.
   Үй 3D де: бөлмениң r.meta.ce қатары усы форматта сақланады; shapes() тен 3D көринис те, смета да алады (js/stretch.js).
   TAYHU 3D — natyajnoy potolok: jaqtı sızıqlar, qara magnit trek (jaqtı bólekleri hám spotları menen), shetki «parящий» jaqtı.
   Jazılıwı (S.ce): «n.<úlgi>.<a>.<b>.<n>.<sızıq reńi>.<shetki jaqtı>.<polotno>.<lyustra>.<lx>.<ly>.<ls>.<ld>», ld — lyustra potoloktan qansha tómen (sm, 0 — ózi tańlanadı); lx/ly — lyustranıń ortadan jılısıwı (sm: +x ońǵa, +y aldıńǵı diywalǵa), ls — ólshemi (%); a — shetinen (sm), b — eki ramka arası / múyesh radiusı / tolqın biyikligi (sm), n — sızıqlar sanı.
   Iyilgen sızıqlar: dóńgelek, oval, jumalaq ramka, tolqın.
   shapes() — bir derek: 360° foto (shader, tuwrı múyeshler dizimi), 3D hám smeta usınnan aladı. Koordinata: potolok ortası (0,0), x — bólme eni, y — uzınlıǵı, metr. */
export const PATS = [['0', 'Тегис', 'Тек полотно'], ['1', 'Жарық рамка', 'Бир жарық сызық'], ['2', 'Трек рамка', 'Қара трек, спотлар'], ['3', 'Трек ҳәм рамка', 'Трек, ишинде сызық'], ['4', 'Еки рамка', 'Еки жарық сызық'], ['5', 'Сызықлар', 'Қатар сызықлар'], ['6', 'Дөңгелек', 'Жарық сақыйна'], ['7', 'Овал', 'Овал жарық сызық'], ['8', 'Жумалақ рамка', 'Мүйеши ийилген'], ['9', 'Толқын', 'Ийилген сызықлар']];
// lyustra: [id, atı]
export const LUST = [['0', 'Жоқ'], ['r', 'Сақыйна'], ['t', 'Үш сақыйна'], ['s', 'Шарлар']];
// reń: [id, atı, ekrandaǵı reńi]
export const TONES = [['w', 'Жыллы', '#ffdcae'], ['n', 'Нейтрал', '#fff3df'], ['c', 'Суўық', '#e4eeff']];
export const GLOWS = [['0', 'Жоқ', ''], ['w', 'Жыллы', '#ffd9a3'], ['n', 'Ақ', '#fff1dc'], ['v', 'Фиолет', '#a77bff']];
// polotno: [id, atı, ekrandaǵı reńi, jaqtını qaytarıwı (aq boyaw = .8)]
export const CANVAS = [['white', 'Ақ', '#f4f3f0', .8], ['ivory', 'Сүт реңли', '#e6d9c0', .62], ['grey', 'Сур', '#9a9a9a', .3], ['black', 'Қара', '#1d1d1f', .035]];
export const DEF = 'n.3.80.50.3.n.w.white.0.0.0.100.0';
const LW = .03, TW = .036, SW = .022, SR = .032;   // sızıq, trek, trektegi jaqtı eni; spot radiusı (m)
const int = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; }, has = (L, v, d) => L.some(x => x[0] === v) ? v : d;
export const is = v => typeof v === 'string' && v.startsWith('n.');
export function parse(v) { const q = String(v || '').split('.'); return { pat: +has(PATS, q[1], '3'), a: int(q[2], 20, 400, 80), b: int(q[3], 20, 300, 50), n: int(q[4], 1, 8, 3), tone: has(TONES, q[5], 'n'), glow: has(GLOWS, q[6], '0'), col: has(CANVAS, q[7], 'white'), lust: has(LUST, q[8], '0'), lx: int(q[9], -5000, 5000, 0), ly: int(q[10], -5000, 5000, 0), ls: int(q[11], 50, 200, 100), ld: int(q[12], 0, 500, 0) }; }
export const format = o => ['n', o.pat, o.a, o.b, o.n, o.tone, o.glow, o.col, o.lust || '0', o.lx || 0, o.ly || 0, o.ls || 100, o.ld || 0].join('.');
// úlgige qaysı ólshemler kerek
export const USES = { 0: '', 1: 'a', 2: 'a', 3: 'ab', 4: 'ab', 5: 'an', 6: 'a', 7: 'a', 8: 'ab', 9: 'abn' };
// ólshemniń atı hám shegarası: [atı, eń az, eń kóp]
const lim = v => Math.max(0, Math.floor((v * 50 - 30) / 5) * 5);   // lyustra diywalǵa 30 sm den jaqın barmaydı
export const field = (k, pat, W, D, H) => k === 'ld' ? ['Потолоктан төмен, см', 20, maxDrop(H)] : k === 'lx' ? ['Оңға-солға, см', -lim(W), lim(W)] : k === 'ly' ? ['Алға-артқа, см', -lim(D), lim(D)] : k === 'ls' ? ['Өлшеми, %', 50, 200] : k === 'a' ? ['Дийўалдан, см', 20, Math.max(30, Math.round(Math.min(W, D) * 50 - 20))] : k === 'b' ? pat === 8 ? ['Мүйеш радиусы, см', 20, 150] : pat === 9 ? ['Толқын бийиклиги, см', 10, 80] : ['Еки рамка арасы, см', 20, 150] : ['Сызықлар саны', 1, pat === 9 ? 4 : 8];
export const MAX = 48;   // shader qabıllaytuǵın figuralar sanı
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
// lyustra: potoloktıń ortasına ilinedi. Koordinata: potolok ortası (0,0,0), z — tómenge teris. H — bólme biyikligi
// lyustra potoloktan qansha tómen ilinedi (sm): ózi tańlanatuǵın mánisi hám eń kóbi (astı poldan 2 m den tómen túspeydi)
export const autoDrop = H => Math.round(Math.min(.6, Math.max(.3, H - 2.45)) * 20) * 5, maxDrop = H => Math.max(30, Math.floor((H - 2) * 20) * 5);
export function lustre(kind, H, sc = 1, ld = 0) {
  if (!kind || kind === '0') return null;
  const drop = Math.min(maxDrop(H), Math.max(20, ld || autoDrop(H))) / 100, rings = [], balls = [], wires = [], cs = a => [Math.cos(a), Math.sin(a)], tube = .017 * sc; let cap = .06 * sc;
  if (kind === 'r') { const R = .38 * sc; rings.push([0, 0, -drop, R]); for (let i = 0; i < 3; i++) { const [c, s] = cs(Math.PI / 2 + i * 2.0944); wires.push([0, 0, 0, R * c, R * s, -drop]); } }
  else if (kind === 't') { cap = .07 * sc; const dz = Math.min(sc, (drop - .08) / .3); [[0, 0, 0, .44], [.1, .04, .15, .31], [-.07, -.05, .3, .19]].forEach(([x, y, z, R], k) => { x *= sc; y *= sc; R *= sc; z = z * dz - drop; rings.push([x, y, z, R]); for (const s of [0, 1]) { const [c, n] = cs(k * 1.05 + s * Math.PI); wires.push([0, 0, 0, x + R * c, y + R * n, z]); } }); }
  else { cap = .2 * sc; const r = .06 * sc, f = Math.min(1, Math.max(0, (drop - r - .04) / .3)); balls.push([0, 0, -drop, r * 1.25]); [.22, .08, .3, .14, .26, .04].forEach((z, i) => { const [c, s] = cs(i * Math.PI / 3); balls.push([.16 * sc * c, .16 * sc * s, z * f - drop, r]); }); for (const b of balls) wires.push([b[0], b[1], 0, b[0], b[1], b[2] + b[3]]); }
  // bound — shaderdegi qorshaw sharınıń radiusı (ortası potoloktan .35 m tómen)
  const far = Math.max(cap, ...rings.map(r => Math.hypot(r[0], r[1]) + r[3] + tube), ...balls.map(b => Math.hypot(b[0], b[1]) + b[3]));
  return { drop, rings, balls, wires, cap, tube, bound: Math.hypot(far, Math.max(.4, drop - .2)) + .25 };
}
// W × D bólme; dir — sızıqlar eni boylap. Qaytaradı: R — [{x, y, hx, hy, t}] (t: 1 jaqtı, 2 qara, 3 spot — hx radius, 5 oval: ortası hám yarım kósherleri, 6 jumalaq ramka: yarım ólshemi hám radiusı, 7/8 tolqın: ortası, yarım uzınlıǵı, biyikligi, jiyiligi), C — iyilgen sızıqtıń kesindileri [x1, y1, x2, y2], m — ólshemler (metr, dana)
export function shapes(o, W, D, dir) {
  const R = [], m = { area: W * D, perim: 2 * (W + D), line: 0, track: 0, spot: 0, glow: o.glow !== '0' ? 2 * (W + D) : 0 }, a = o.a / 100, b = o.b / 100;
  const rect = (x, y, hx, hy, t) => R.push({ x, y, hx, hy, t });
  // iyilgen sızıq: shader ushın formula (fig — t: 5 oval, 6 jumalaq ramka, 7/8 tolqın), 3D hám uzınlıǵı ushın mayda kesindiler (C)
  const C = [], fig = (x, y, hx, hy, t) => R.push({ x, y, hx, hy, t }), curve = P => { for (let i = 1; i < P.length; i++) { const [x, y] = P[i - 1], [u, v] = P[i]; C.push([x, y, u, v]); m.line += Math.hypot(u - x, v - y); } };
  const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
  const frame = (ins, track) => {
    const hx = W / 2 - ins, hy = D / 2 - ins, w = (track ? TW : LW) / 2; if (Math.min(hx, hy) < .15) return false;
    for (const s of [-1, 1]) { rect(0, s * hy, hx + w, w, track ? 2 : 1); rect(s * hx, 0, w, hy + w, track ? 2 : 1); }
    if (!track) { m.line += 4 * (hx + hy); return true; }
    m.track += 4 * (hx + hy);
    // hár tárepte: jaqtı bólekler (hár bólimniń ortasında) hám bólimler arasında spot
    for (const [len, put] of [[2 * hx, (t, h) => [-1, 1].forEach(s => h ? rect(t, s * hy, h, SW / 2, 1) : rect(t, s * hy, SR, SR, 3))], [2 * hy, (t, h) => [-1, 1].forEach(s => h ? rect(s * hx, t, SW / 2, h, 1) : rect(s * hx, t, SR, SR, 3))]]) {
      const n = Math.min(3, Math.max(1, Math.round(len / 1.4))), cell = len / n, seg = Math.min(cell * .55, 1.2);
      for (let i = 0; i < n; i++) put(-len / 2 + (i + .5) * cell, seg / 2);
      const sp = n > 1 ? Array.from({ length: n - 1 }, (_, i) => -len / 2 + (i + 1) * cell) : len > .9 ? [len / 2 - Math.min(.3, len * .18)] : [];
      for (const t of sp) put(t, 0); m.spot += sp.length * 2;
    }
    return true;
  };
  if (o.pat === 1) frame(a);
  else if (o.pat === 2) frame(a, true);
  else if (o.pat === 3) { frame(a, true); frame(a + b); }
  else if (o.pat === 4) { frame(a); frame(a + b); }
  else if (o.pat === 5) { const [A, L] = dir ? [D, W] : [W, D], h = L / 2 - a; if (h > .1) for (let i = 0; i < o.n; i++) { const c = -A / 2 + (i + .5) * A / o.n; if (dir) rect(0, c, h, LW / 2, 1); else rect(c, 0, LW / 2, h, 1); m.line += 2 * h; } }
  else if (o.pat === 6) { const r = Math.min(W, D) / 2 - a; if (r > .15) { fig(0, 0, r, r, 5); curve(arc(0, 0, r, r, 0, 2 * Math.PI, 72)); } }
  else if (o.pat === 7) { const rx = W / 2 - a, ry = D / 2 - a; if (Math.min(rx, ry) > .15) { fig(0, 0, rx, ry, 5); curve(arc(0, 0, rx, ry, 0, 2 * Math.PI, 96)); } }
  else if (o.pat === 8) {
    const hx = W / 2 - a, hy = D / 2 - a, r = Math.min(b, hx, hy), q = Math.PI / 2;
    if (Math.min(hx, hy) > .15) { fig(hx, hy, r, 0, 6); for (const s of [-1, 1]) { if (hx - r > .01) curve([[-hx + r, s * hy], [hx - r, s * hy]]); if (hy - r > .01) curve([[s * hx, -hy + r], [s * hx, hy - r]]); }
      [[1, 1, 0], [-1, 1, q], [-1, -1, 2 * q], [1, -1, 3 * q]].forEach(([sx, sy, a0]) => curve(arc(sx * (hx - r), sy * (hy - r), r, r, a0, a0 + q, 14))); }
  }
  else if (o.pat === 9) {
    const [A, L] = dir ? [D, W] : [W, D], h = L / 2 - a, n = Math.min(4, o.n), per = Math.max(1, Math.round(2 * h / 2.2)), k = per * Math.PI / h, amp = Math.min(b, A / n / 2 - .06);
    if (h > .1 && amp > .02) for (let i = 0; i < n; i++) { const c = -A / 2 + (i + .5) * A / n; fig(c, h, amp, k, dir ? 8 : 7); curve(Array.from({ length: 49 }, (_, j) => { const t = -h + 2 * h * j / 48, v = c + amp * Math.sin((t + h) * k); return dir ? [t, v] : [v, t]; })); }
  }
  if (o.lust && o.lust !== '0') m.lust = 1;
  const tone = TONES.find(x => x[0] === o.tone), glow = GLOWS.find(x => x[0] === o.glow), cv = CANVAS.find(x => x[0] === o.col);
  const cl = (v, L) => Math.min(lim(L), Math.max(-lim(L), v || 0)) / 100;
  return { R: R.slice(0, MAX), C, lust: o.lust && o.lust !== '0' ? o.lust : '', lpos: [cl(o.lx, W), cl(o.ly, D)], lsc: (o.ls || 100) / 100, ld: o.ld || 0, m, line: hex(tone[2]), glow: glow[2] ? hex(glow[2]) : null, canvas: hex(cv[2]), albedo: cv[3], white: o.col === 'white', css: { line: tone[2], glow: glow[2], canvas: cv[2] } };
}
// smeta qatarları: [id, atı, ólshew birligi, sanı]
const r1 = v => Math.round(v * 10) / 10;
export const ITEMS = { 'nt-area': ['Натяжной потолок (полотно)', 'м²'], 'nt-prof': ['Потолок профили', 'м'], 'nt-glow': ['Парящий профиль ҳәм LED', 'м'], 'nt-line': ['Жарық сызық', 'м'], 'nt-track': ['Магнит трек', 'м'], 'nt-spot': ['Трек споты', 'дана'], 'nt-lust': ['Люстра', 'дана'] };
// sanlar pútin sanǵa joqarıǵa dóńgeleklenedi: smeta menen buyırtpa birdey shıǵadı
const up = v => Math.ceil(v - .04);
export const bill = m => [['nt-area', up(m.area)], m.glow ? ['nt-glow', up(m.glow)] : ['nt-prof', up(m.perim)], ['nt-line', up(m.line)], ['nt-track', up(m.track)], ['nt-spot', m.spot], ['nt-lust', m.lust || 0]].filter(x => x[1] > 0).map(([id, n]) => ({ id, name: ITEMS[id][0], unit: ITEMS[id][1], n }));
