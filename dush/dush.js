/* Neo Doors — dush kabina kalkulyatorı.
   State (type, sizes, glass, hardware) → compute() gives the glass panels and hardware,
   price() the money, drawRoom()/drawPlan() the dimensioned drawings. All lengths inside are mm. */
(() => {
  'use strict';
  const C = window.NEO_DUSH || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } }
  };
  const K = { state: 'neo-dush', prices: 'neo-dush-baxa' };
  const SITE = 'https://neodoors-uz.github.io/';

  /* ---------- settings ---------- */
  const GAP = Object.assign({ wall: 3, floor: 3, glass: 2, hinge: 5, latch: 3, doorBottom: 10, overlap: 50 }, C.gaps);
  const PRICE_FIELDS = [
    ['g6', '6 mm ayna, 1 m²'], ['g8', '8 mm ayna, 1 m²'], ['g10', '10 mm ayna, 1 m²'],
    ['matte', 'Mat ayna: 1 m² qa qosımsha'], ['bronze', 'Bronza ayna: 1 m² qa qosımsha'], ['grey', 'Grafit ayna: 1 m² qa qosımsha'],
    ['hinge', 'Petlya, 1 dana'], ['handle', 'Tutqa, 1 dana'], ['profile', 'Alyuminiy profil, 1 m'], ['bar', 'Shtanga (tirew), 1 dana'],
    ['corner', 'Múyesh birikpesi, 1 dana'], ['seal', 'Uplotnitel, 1 m'], ['slide', 'Sırǵıma sistema, 1 komplekt'],
    ['black', 'Qara furnitura: qosımsha, %'], ['gold', 'Altın reń furnitura: qosımsha, %'],
    ['install', 'Ornatıw, 1 kabina']
  ];
  const priceSet = src => { const p = {}; PRICE_FIELDS.forEach(([k]) => { const v = +(src || {})[k]; p[k] = v > 0 && isFinite(v) ? v : 0; }); return p; };
  // prices saved on this device replace the site's own (config.js) as a whole set
  const loadPrices = () => { const own = store.get(K.prices, null); return priceSet(own || C.prices); };
  let PR = loadPrices();

  const TYPES = {
    ekran: { t: 'Bir ayna (ekran)', d: 'Esiksiz, qozǵalmaytuǵın bir ayna', ic: '<path class="w" d="M4 4h40M4 4v26"/><path class="g" d="M4 22h24"/>' },
    nisha: { t: 'Eki diywal arası', d: 'Esik yamasa esik hám ayna', ic: '<path class="w" d="M6 28V4h36v24"/><path class="g" d="M22 22h20"/><path class="a" d="M6 22v8M6 30a16 8 0 0 0 16-8"/>' },
    muyesh: { t: 'Múyeshli', d: 'Aldı hám qaptalı ayna', ic: '<path class="w" d="M4 4h40M4 4v26"/><path class="g" d="M20 22h16V4"/><path class="a" d="M4 22v8M4 30a16 8 0 0 0 16-8"/>' }
  };
  const GLASS = { clear: 'móldir', matte: 'mat', bronze: 'bronza', grey: 'grafit' };
  const METAL = { chrome: 'xrom', black: 'qara', gold: 'altın reń' };
  /* The room around the cabin, for the picture only: none of it enters the cut list or the price.
     A tile: t — name; kind — 'vein' marble, 'cloud' concrete, 'plain' glazed, 'wood' planks; nx × ny tiles on 1.2 × 1.2 m;
     base, vein and joint colours; amp — how strong the veins are, sharp — how thin; rough — 0 mirror-smooth … 1 dull. */
  const WALLS = {
    marble: { t: 'Aq mramor', kind: 'vein', nx: 2, ny: 1, base: '#e9e3d9', vein: '#b9ad9e', joint: '#cfc7ba', seed: 3, rough: .42 },
    bej: { t: 'Bej', kind: 'vein', nx: 2, ny: 1, base: '#dccdb5', vein: '#b3986f', joint: '#c2b196', seed: 5, amp: .24, rough: .46 },
    beton: { t: 'Kúlreń beton', kind: 'cloud', nx: 2, ny: 1, base: '#bbb9b4', vein: '#93918c', joint: '#9a9893', seed: 8, grain: 6, rough: .72 },
    graf: { t: 'Grafit', kind: 'cloud', nx: 2, ny: 1, base: '#5d5e62', vein: '#434447', joint: '#3a3b3e', seed: 12, grain: 5, rough: .55 },
    black: { t: 'Qara mramor', kind: 'vein', nx: 2, ny: 1, base: '#242427', vein: '#e2ddd4', joint: '#161618', seed: 15, amp: .5, sharp: 260, rough: .24 },
    white: { t: 'Aq kafel 30×60', kind: 'plain', nx: 2, ny: 4, base: '#f4f2ed', vein: '#e2dfd8', joint: '#c4c1ba', seed: 18, rough: .16 }
  };
  const FLOORS = {
    grey: { t: 'Kúlreń', kind: 'vein', nx: 2, ny: 2, base: '#b6aea2', vein: '#8f8679', joint: '#948b7f', seed: 21, grain: 7, rough: .55 },
    marble: { t: 'Aq mramor', kind: 'vein', nx: 2, ny: 2, base: '#e6e0d6', vein: '#a99d8e', joint: '#c6beb1', seed: 31, amp: .2, rough: .34 },
    bej: { t: 'Bej', kind: 'vein', nx: 2, ny: 2, base: '#d2c1a7', vein: '#a58c69', joint: '#b3a288', seed: 35, amp: .22, rough: .5 },
    graf: { t: 'Grafit', kind: 'cloud', nx: 2, ny: 2, base: '#55565a', vein: '#3e3f42', joint: '#343538', seed: 41, grain: 6, rough: .6 },
    black: { t: 'Qara mramor', kind: 'vein', nx: 2, ny: 2, base: '#232325', vein: '#dcd7ce', joint: '#141415', seed: 45, amp: .5, sharp: 260, rough: .26 },
    wood: { t: 'Aǵash túsli', kind: 'wood', nx: 1, ny: 6, base: '#b89268', vein: '#7a583a', joint: '#6a4e35', seed: 51, grain: 5, rough: .6 }
  };
  const CEIL = { mat: 'mat', satin: 'satin', gloss: 'jıltır' };
  const PRESETS = {
    ekran: [[90, 90], [100, 90], [120, 90], [140, 100]],
    nisha: [[80, 80], [90, 90], [120, 80], [140, 90]],
    muyesh: [[80, 80], [90, 90], [100, 80], [120, 80], [120, 90]]
  };
  const DEF = { type: 'muyesh', w: 100, d: 80, h: 200, door: 65, doorKind: 'hinge', flip: false, thick: 8, glass: 'clear', metal: 'black', install: true, decor: true, wall: 'marble', floor: 'grey', ceil: 'gloss', qty: 1, name: '', phone: '', note: '' };
  const LIM = { w: [40, 300], d: [50, 250], h: [150, 250], door: [45, 110], qty: [1, 50] };
  const WMIN = { ekran: 40, nisha: 55, muyesh: 60 };
  const lim = (s, f) => f === 'w' ? [WMIN[s.type], LIM.w[1]] : f === 'door' ? [LIM.door[0], Math.max(LIM.door[0], Math.min(LIM.door[1], s.w))] : LIM[f];
  const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
  const r1 = v => Math.round(v * 10) / 10;

  let state = Object.assign({}, DEF);
  function sanitize(src) {
    const s = Object.assign({}, DEF, src || {});
    if (!TYPES[s.type]) s.type = DEF.type;
    if (!GLASS[s.glass]) s.glass = DEF.glass;
    if (!METAL[s.metal]) s.metal = DEF.metal;
    if (!WALLS[s.wall]) s.wall = DEF.wall;
    if (!FLOORS[s.floor]) s.floor = DEF.floor;
    if (!CEIL[s.ceil]) s.ceil = DEF.ceil;
    s.doorKind = s.doorKind === 'slide' ? 'slide' : 'hinge';
    s.thick = [6, 8, 10].includes(+s.thick) ? +s.thick : DEF.thick;
    s.flip = !!s.flip; s.install = !!s.install; s.decor = s.decor !== false;
    ['w', 'd', 'h', 'door', 'qty'].forEach(f => { const v = +s[f]; s[f] = isFinite(v) && v > 0 ? v : DEF[f]; });
    ['w', 'd', 'h', 'door'].forEach(f => (s[f] = r1(clamp(s[f], lim(s, f)))));
    s.qty = Math.round(clamp(s.qty, LIM.qty));
    s.name = String(s.name || '').slice(0, 80); s.note = String(s.note || '').slice(0, 400);
    s.phone = String(s.phone || '').replace(/\D/g, '').slice(0, 9);
    return s;
  }

  /* ---------- numbers ---------- */
  const num = (v, d) => (+v).toFixed(d).replace(/\.?0+$/, '').replace('.', ',');
  const sm = mm => num(mm / 10, 1) + ' sm';
  const money = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0swm';
  const digits = v => String(v).replace(/\D/g, '');
  const fmtPhone = v => { const d = digits(v).slice(0, 9); return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' '); };

  /* ---------- the cabin: glass panels and hardware ---------- */
  function compute(s) {
    const mm = v => Math.round(v * 10);
    const W = mm(s.w), D = mm(s.d), H = mm(s.h), T = s.thick;
    const L = { W, D, H, Wr: W, door: 0, fixed: null, side: false, slide: false, merged: false, bar: null };
    const panels = [], hw = [], warn = [];
    const add = (k, t, w, h) => { const p = { k, t, w: Math.round(w), h: Math.round(h) }; p.m2 = p.w * p.h / 1e6; p.kg = p.m2 * T * 2.5; panels.push(p); return p; };
    const hwAdd = (k, t, q, unit) => { if (q > 0) hw.push({ k, t, q, unit }); };
    const m1 = v => Math.ceil(v / 100) / 10; // mm → m, rounded up to 0.1
    let profile = 0;

    if (s.type === 'ekran') {
      L.Wr = W + 700; L.fixed = [0, W]; L.bar = 'z';
      const p = add('fixed', 'Qozǵalmaytuǵın ayna', W - GAP.wall, H - GAP.floor);
      profile = p.w + p.h;
      hwAdd('profile', 'Alyuminiy profil (diywal hám pol)', m1(profile), 'm');
      hwAdd('bar', 'Shtanga (tirew)', 1, 'dana');
      if (T === 6 && (W > 1000 || H > 2000)) warn.push('6 mm ayna úlken ekranǵa juqa. 8 mm yamasa 10 mm usınıladı.');
      if (D < 750) warn.push(`Dush ishi tar (${sm(D)}). Keminde 80 sm bolǵanı qolaylı.`);
    } else {
      const corner = s.type === 'muyesh';
      let door = Math.min(mm(s.door), W);
      const hasFixed = W - door >= 150;
      if (!hasFixed) { L.merged = door < W; door = W; }
      const slide = s.doorKind === 'slide' && hasFixed;
      Object.assign(L, { door, fixed: hasFixed ? [door, W] : null, side: corner, slide, Wr: corner ? W + 500 : W });
      const dh = H - GAP.doorBottom;
      const dp = slide ? add('door', 'Sırǵıma esik', door + GAP.overlap - GAP.latch, dh) : add('door', 'Esik', door - GAP.hinge - GAP.latch, dh);
      if (hasFixed) {
        const fp = add('fixed', 'Qozǵalmaytuǵın ayna', W - door - (corner ? GAP.glass : GAP.wall), H - GAP.floor);
        profile += fp.w + (corner ? 0 : fp.h);
      }
      if (corner) { const sp = add('side', 'Qaptal ayna', D - GAP.wall - T - GAP.glass, H - GAP.floor); profile += sp.w + sp.h; }
      if (slide) hwAdd('slide', 'Sırǵıma sistema (rels, rolikler)', 1, 'komplekt');
      else hwAdd('hinge', 'Petlya (diywal–ayna)', dp.h > 2100 || dp.kg > 45 ? 3 : 2, 'dana');
      hwAdd('handle', 'Tutqa', 1, 'dana');
      hwAdd('profile', 'Alyuminiy profil (diywal hám pol)', m1(profile), 'm');
      if (!slide) {
        if (corner && hasFixed) hwAdd('corner', 'Múyesh birikpesi (ayna–ayna 90°)', 2, 'dana');
        if (corner ? !hasFixed : hasFixed) { hwAdd('bar', 'Shtanga (tirew)', 1, 'dana'); L.bar = corner ? 'x' : 'z'; }
      }
      hwAdd('seal', 'Uplotnitel (esik astı hám qaptalları)', m1(dp.w + 2 * dp.h), 'm');

      if (s.doorKind === 'slide' && !hasFixed) warn.push('Sırǵıma esikke qozǵalmaytuǵın ayna kerek: endi keńeytiń yamasa esikti tarlatıń. Házir ashılatuǵın esik esaplandı.');
      if (slide && W - door < door) warn.push(`Sırǵıma esik tolıq ashılmaydı: qozǵalmaytuǵın ayna esikten tar. Kiriw jeri shama menen ${sm(W - door)}.`);
      if (door < 550) warn.push(`Esik tar (${sm(door)}). Qolaylı kiriw ushın keminde 55–60 sm kerek.`);
      if (!slide && door > 900) warn.push(`Esik keń hám awır (${Math.round(dp.kg)} kg). 90 sm den keń bolsa qozǵalmaytuǵın ayna qosıw yamasa sırǵıma esik usınıladı.`);
      if (T === 6 && !slide) warn.push('6 mm ayna ashılatuǵın esikke juqa. Esikke 8 mm yamasa 10 mm usınıladı.');
      if (Math.min(W, D) < 750) warn.push(`Dush ishi tar (${sm(Math.min(W, D))}). Keminde 80 sm bolǵanı qolaylı.`);
    }
    if (H > 2200) warn.push('Biyiklik 220 sm den artıq: ayna awır boladı, tóbege shekemgi aralıqtı tekserip alıń.');
    const heavy = Math.max(...panels.map(p => p.kg));
    if (heavy > 60) warn.push(`Eń awır bólek ${Math.round(heavy)} kg: kóteriw hám ornatıwǵa 2–3 adam kerek.`);
    return { L, panels, hw, warn, area: panels.reduce((a, p) => a + p.m2, 0), kg: panels.reduce((a, p) => a + p.kg, 0) };
  }

  /* ---------- money ---------- */
  function price(s, c) {
    const lines = [];
    const g = PR['g' + s.thick], extra = s.glass === 'clear' ? 0 : PR[s.glass];
    lines.push({ t: `Ayna ${s.thick} mm, ${GLASS[s.glass]}`, q: num(c.area, 2) + ' m²', v: g ? c.area * (g + extra) : null });
    const k = 1 + (s.metal === 'chrome' ? 0 : PR[s.metal]) / 100;
    c.hw.forEach(h => lines.push({ t: h.t, q: num(h.q, 1) + ' ' + h.unit, v: PR[h.k] ? h.q * PR[h.k] * k : null }));
    if (s.install) lines.push({ t: 'Ornatıw', q: '', v: PR.install || null });
    lines.forEach(l => { if (l.v !== null) l.v = Math.round(l.v / 100) * 100; });
    const one = lines.reduce((a, l) => a + (l.v || 0), 0);
    return { lines, known: g > 0, partial: lines.some(l => l.v === null), one, total: Math.round(one * s.qty / 1000) * 1000 };
  }

  /* ---------- drawing helpers ---------- */
  const PHONE = window.matchMedia ? window.matchMedia('(max-width: 640px)') : { matches: false };
  const MET = { chrome: { f: '#b7bfc3', s: '#6c767b' }, black: { f: '#2a2421', s: '#0f0d0c' }, gold: { f: '#cfa64e', s: '#8d6c1f' } };
  const GL = { clear: { c: '#8fcbd8', a: .34, sh: .55 }, matte: { c: '#f1f5f5', a: .8, sh: 0 }, bronze: { c: '#a67747', a: .44, sh: .3 }, grey: { c: '#48525b', a: .48, sh: .25 } };

  function canvas() {
    const out = [], b = [Infinity, Infinity, -Infinity, -Infinity];
    const n = v => Math.round(v * 10) / 10;
    const ext = (x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
    const pts = a => a.map(p => { ext(p[0], p[1]); return n(p[0]) + ',' + n(p[1]); }).join(' ');
    return {
      n, ext,
      poly(a, attr) { out.push(`<polygon points="${pts(a)}" ${attr}/>`); },
      line(p, q, attr) { ext(p[0], p[1]); ext(q[0], q[1]); out.push(`<line x1="${n(p[0])}" y1="${n(p[1])}" x2="${n(q[0])}" y2="${n(q[1])}" ${attr}/>`); },
      raw(s) { out.push(s); },
      svg(pad, label, defs, frame) { // frame: a fixed view box; without it the drawing is fitted to what was drawn
        const v = frame || [b[0] - pad, b[1] - pad, b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad];
        return `<svg viewBox="${v.map(n).join(' ')}"${frame ? ' class="room"' : ''} role="img" aria-label="${esc(label)}">${defs || ''}${out.join('')}</svg>`;
      }
    };
  }

  // dimension lines with arrowheads and a pill label, as on a builder's sketch; u = one drawing unit
  function dimmer(cv, u) {
    const fs = 3.5 * u, n = cv.n;
    const label = (x, y, t, cls) => {
      const w = t.length * fs * .56 + fs * 1.1, h = fs * 1.75;
      cv.ext(x - w / 2, y - h / 2); cv.ext(x + w / 2, y + h / 2);
      cv.raw(`<g class="${cls || 'dl'}"><rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(h / 2)}"/><text x="${n(x)}" y="${n(y)}" dy=".36em" text-anchor="middle" font-size="${n(fs)}">${esc(t)}</text></g>`);
    };
    const head = (p, q) => { // arrowhead at p, pointing away from q
      const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, a = 2.2 * u, w = .75 * u;
      cv.raw(`<polygon class="ah" points="${n(p[0])},${n(p[1])} ${n(p[0] + ux * a - uy * w)},${n(p[1] + uy * a + ux * w)} ${n(p[0] + ux * a + uy * w)},${n(p[1] + uy * a - ux * w)}"/>`);
    };
    const extl = (e, a) => { // extension line from the measured point to just past the dimension line
      const dx = a[0] - e[0], dy = a[1] - e[1], l = Math.hypot(dx, dy); if (l < u) return;
      const ux = dx / l, uy = dy / l;
      cv.line([e[0] + ux * .8 * u, e[1] + uy * .8 * u], [a[0] + ux * 1.2 * u, a[1] + uy * 1.2 * u], 'class="dx"');
    };
    const dim = (a, b, t, e1, e2, f = .5) => { // f: where along the line the label sits
      if (e1) extl(e1, a); if (e2) extl(e2, b);
      cv.line(a, b, 'class="dm"'); head(a, b); head(b, a);
      label(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, t);
    };
    const badge = (p, t) => {
      const r = 2.6 * u;
      cv.raw(`<g class="bd"><circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(r)}"/><text x="${n(p[0])}" y="${n(p[1])}" dy=".36em" text-anchor="middle" font-size="${n(3.2 * u)}">${t}</text></g>`);
    };
    return { dim, label, badge, fs };
  }

  /* ---------- interior view: the bathroom in one-point perspective, the cabin in its corner ---------- */
  const hull = pts => { // convex hull (monotone chain) of 2D points
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = list => { const h = []; list.forEach(q => { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); }); h.pop(); return h; };
    return half(p).concat(half(p.slice().reverse()));
  };

  // Model: x along the back wall from the cabin's side wall, y up, z from the viewer (0) to the back wall (Rd).
  // The cabin stands in the back corner; washbasin, mirror and toilet follow along the back wall.
  function drawRoom(s, c) {
    const L = c.L, { W, D, H } = L, T = s.thick, ek = s.type === 'ekran', ni = s.type === 'nisha';
    const Sx = ek ? D : W, Sz = ek ? W : D, pw = ni ? 100 : 0; // cabin footprint along / out from the back wall; partition wall
    const VW = 900, x0v = Sx + pw + 230, xc = x0v + VW / 2, xt = x0v + VW + 470;
    const Rw = xt + 570, Rh = Math.max(2600, H + 330), Rd = Math.max(1800, Sz + 750), z0 = Rd - Sz;
    const cx = Rw * .58, cy = 1320, cz = 4300, sx = s.flip ? Rw - cx : cx; // the eye stands a little to the open side, so the glass shows its face
    const k = z => cz / (z + cz);
    const P = (x, y, z) => [((s.flip ? Rw - x : x) - sx) * k(z), (cy - y) * k(z)];
    const cv = canvas(), n = cv.n, u = Rw / (PHONE.matches ? 108 : 138), dm = dimmer(cv, u); // larger lettering on a narrow screen
    const met = MET[s.metal], gl = GL[s.glass];
    const mf =`fill="${met.f}" stroke="${met.s}" stroke-width="${n(.1 * u)}"`;
    const str = a => a.map(p => { const q = P(p[0], p[1], p[2]); return n(q[0]) + ',' + n(q[1]); }).join(' ');
    const quad = (a, attr) => cv.raw(`<polygon points="${str(a)}" ${attr}/>`);
    const ln = (a, b, w, col) => { const p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]); cv.raw(`<line x1="${n(p[0])}" y1="${n(p[1])}" x2="${n(q[0])}" y2="${n(q[1])}" stroke="${col}" stroke-width="${n(w * k((a[2] + b[2]) / 2))}" stroke-linecap="round"/>`); };
    const frect = (xa, xb, ya, yb, z, attr, r) => { // a rectangle facing the viewer
      const a = P(xa, yb, z), b = P(xb, ya, z);
      cv.raw(`<rect x="${n(Math.min(a[0], b[0]))}" y="${n(a[1])}" width="${n(Math.abs(b[0] - a[0]))}" height="${n(b[1] - a[1])}"${r ? ` rx="${n(r * k(z))}"` : ''} ${attr}/>`);
    };
    const dot = (x, y, z, r, attr) => { const p = P(x, y, z); cv.raw(`<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(r * k(z))}" ${attr}/>`); };
    const disc = (x, y, z, r, attr) => { const a = []; for (let i = 0; i < 24; i++) a.push([x + r * Math.cos(i * Math.PI / 12), y, z + r * Math.sin(i * Math.PI / 12)]); quad(a, attr); };
    const box = (xa, xb, ya, yb, za, zb, f) => { // the faces of a box the viewer can see
      if (cx > xb) quad([[xb, ya, za], [xb, ya, zb], [xb, yb, zb], [xb, yb, za]], f.side);
      else if (cx < xa) quad([[xa, ya, za], [xa, ya, zb], [xa, yb, zb], [xa, yb, za]], f.side);
      if (cy > yb) quad([[xa, yb, za], [xb, yb, za], [xb, yb, zb], [xa, yb, zb]], f.top);
      frect(xa, xb, ya, yb, za, f.front, f.r);
    };
    const wq = (x, za, zb, ya, yb, attr) => quad([[x, ya, za], [x, ya, zb], [x, yb, zb], [x, yb, za]], attr); // a rectangle on a side wall
    const WOOD = '#6f4c38', WOOD2 = '#573a2a', WOOD3 = '#8a6249';

    // shell: ceiling, back wall, side walls, floor
    quad([[0, Rh, 0], [Rw, Rh, 0], [Rw, Rh, Rd], [0, Rh, Rd]], 'fill="url(#rc)"');
    frect(0, Rw, 0, Rh, Rd, 'fill="url(#rb)"');
    wq(0, 0, Rd, 0, Rh, `fill="url(#${s.flip ? 'rr' : 'rl'})"`);
    wq(Rw, 0, Rd, 0, Rh, `fill="url(#${s.flip ? 'rl' : 'rr'})"`);
    quad([[0, 0, 0], [Rw, 0, 0], [Rw, 0, Rd], [0, 0, Rd]], 'fill="url(#rf)"');
    let tl = '';
    const seg = (a, b) => { const p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]); tl += `M${n(p[0])} ${n(p[1])}L${n(q[0])} ${n(q[1])}`; };
    for (let y = 1200; y < Rh; y += 1200) { seg([0, y, 0], [0, y, Rd]); seg([0, y, Rd], [Rw, y, Rd]); seg([Rw, y, Rd], [Rw, y, 0]); }
    for (let x = 1200; x < Rw; x += 1200) seg([x, 0, Rd], [x, Rh, Rd]);
    for (let z = Rd - 1200; z > 0; z -= 1200) { seg([0, 0, z], [0, Rh, z]); seg([Rw, 0, z], [Rw, Rh, z]); }
    for (let x = 900; x < Rw; x += 900) seg([x, 0, 0], [x, 0, Rd]);
    for (let z = Rd - 900; z > 0; z -= 900) seg([0, 0, z], [Rw, 0, z]);
    cv.raw(`<path class="tl" d="${tl}"/>`);
    frect(0, Rw, Rh - 320, Rh, Rd, 'fill="url(#led)"'); // light from the ceiling cove
    [[Rw * .27, Rd * .45], [Rw * .73, Rd * .45]].forEach(([x, z]) => { disc(x, Rh - 2, z, 280, 'fill="url(#glow)"'); disc(x, Rh - 2, z, 62, 'fill="#fffdf2" stroke="#cfc8bb" stroke-width="' + n(.12 * u) + '"'); });

    // shower zone on the floor, drain, rug in front of the washbasin
    quad([[0, 0, z0], [Sx, 0, z0], [Sx, 0, Rd], [0, 0, Rd]], 'class="tr"');
    quad([[Sx * .25, 0, Rd - 170], [Sx * .75, 0, Rd - 170], [Sx * .75, 0, Rd - 110], [Sx * .25, 0, Rd - 110]], 'class="dr"');
    quad([[x0v + 30, 0, Math.max(90, Rd - 1280)], [x0v + VW - 30, 0, Math.max(90, Rd - 1280)], [x0v + VW - 30, 0, Rd - 640], [x0v + 30, 0, Rd - 640]], `fill="#7d7872" stroke="#7d7872" stroke-width="${n(1.2 * u)}" stroke-linejoin="round"`);

    // ribbed panel behind the washbasin
    const ph = Rh - 320;
    frect(x0v - 130, x0v + VW + 130, 0, ph, Rd, 'fill="url(#rib)"');
    frect(x0v - 130, x0v + VW + 130, 0, ph, Rd, 'fill="url(#ribl)"');

    // a recess in a side wall, lit from above, with shelves
    let nid = 0;
    const niche = (xw, dir, za, zb, ya, yb, shelves, deco) => {
      const xb = xw + dir * 170, id = 'nc' + nid++;
      cv.raw(`<clipPath id="${id}"><polygon points="${str([[xw, ya, za], [xw, ya, zb], [xw, yb, zb], [xw, yb, za]])}"/></clipPath><g clip-path="url(#${id})">`);
      wq(xb, za, zb, ya, yb, `fill="${WOOD}"`);
      quad([[xw, ya, zb], [xb, ya, zb], [xb, yb, zb], [xw, yb, zb]], `fill="${WOOD2}"`);
      const level = y => quad([[xw, y, za], [xw, y, zb], [xb, y, zb], [xb, y, za]], `fill="${cy > y ? WOOD3 : WOOD2}"`);
      level(ya); level(yb);
      [yb].concat(shelves).forEach(y => wq(xb, za, zb, y - 260, y - 30, 'fill="url(#led)" opacity=".8"'));
      shelves.forEach(level);
      deco(xw + dir * 90);
      cv.raw('</g>');
      shelves.forEach(y => wq(xw, za, zb, y - 30, y, `fill="${WOOD3}"`));
      cv.raw(`<polygon points="${str([[xw, ya, za], [xw, ya, zb], [xw, yb, zb], [xw, yb, za]])}" fill="none" stroke="${WOOD3}" stroke-width="${n(.35 * u)}" stroke-linejoin="round"/>`);
    };
    const nza = Rd - Sz * .74, nzb = Rd - Sz * .24;
    if (nzb - nza >= 320) niche(0, -1, nza, nzb, 980, 1480, [1240], x => {
      const zm = (nza + nzb) / 2;
      [[-150, '#3a2b20', 150], [-60, '#c9b79f', 120], [60, '#2c2622', 170]].forEach(([dz, col, h]) => wq(x, zm + dz - 28, zm + dz + 28, 980, 980 + h, `fill="${col}"`));
      wq(x, zm - 120, zm - 40, 1240, 1340, 'fill="#d8d2c8"');
    });
    const ry1 = Math.min(2250, Rh - 330);
    niche(Rw, 1, Rd - 1060, Rd - 440, 1000, ry1, [1420, 1830], x => {
      const zm = Rd - 750;
      [0, 1, 2].forEach(i => wq(x, zm - 190, zm + 190, 1004 + i * 78, 1072 + i * 78, 'fill="#f1ece4" stroke="#cfc8bc" stroke-width="' + n(.1 * u) + '"'));
      [[-150, '#e9e4db', 150], [-70, '#c8b79e', 110], [90, '#3a322c', 180]].forEach(([dz, col, h]) => wq(x, zm + dz - 34, zm + dz + 34, 1420, 1420 + h, `fill="${col}"`));
      wq(x, zm - 60, zm + 60, 1830, 1940, 'fill="#d9d3c9"');
      [[-90, 2050, 110], [20, 2100, 130], [110, 2040, 100], [-20, 1990, 90]].forEach(([dz, y, r]) => { const p = P(x, y, zm + dz); cv.raw(`<ellipse cx="${n(p[0])}" cy="${n(p[1])}" rx="${n(r * .55 * k(zm))}" ry="${n(r * k(zm))}" fill="${dz % 40 ? '#6f8a5a' : '#88a472'}" transform="rotate(${dz / 3} ${n(p[0])} ${n(p[1])})"/>`); });
    });

    // shower: hand set on the back wall, rain head from the side wall
    const xs = clamp(Sx * .6, [180, Math.max(180, Sx - 150)]), hy = Math.min(2120, Rh - 240), zc = Rd - Sz * .5;
    ln([xs, 930, Rd - 45], [xs, 1880, Rd - 45], 22, met.f);
    frect(xs - 95, xs + 95, 870, 1000, Rd - 12, mf, 12);
    const h1 = P(xs + 25, 1720, Rd - 60), h2 = P(xs + 150, 1150, Rd - 60), h3 = P(xs + 40, 990, Rd - 60);
    cv.raw(`<path d="M${n(h1[0])} ${n(h1[1])}Q${n(h2[0])} ${n(h2[1])} ${n(h3[0])} ${n(h3[1])}" fill="none" stroke="${met.f}" stroke-width="${n(12 * k(Rd))}" stroke-linecap="round"/>`);
    dot(xs + 20, 1760, Rd - 70, 52, mf);
    ln([0, hy, zc], [400, hy, zc], 26, met.f);
    disc(400, hy - 40, zc, 140, mf);

    if (ni) box(W, W + pw, 0, Rh, z0, Rd, { side: 'fill="#cfc6b9"', front: 'fill="#e2dacd"' });

    // mirror with its halo, pendant lamp
    const my0 = 1180, my1 = Math.min(2180, Rh - 420);
    frect(xc - 335, xc + 335, my0 - 35, my1 + 35, Rd, 'fill="#ffe7b5" filter="url(#bl)"', 130);
    frect(xc - 300, xc + 300, my0, my1, Rd - 15, 'fill="url(#mr)" stroke="#fff6dc" stroke-width="' + n(.35 * u) + '"', 115);
    const lx = x0v + 10, lz = Rd - 230, ly = 1790;
    ln([lx, Rh, lz], [lx, ly + 150, lz], 7, '#2a2421');
    dot(lx, ly, lz, 330, 'fill="url(#glow)"');
    frect(lx - 22, lx + 22, ly + 80, ly + 160, lz, 'fill="#2a2421"', 6);
    dot(lx, ly, lz, 92, 'fill="#fff7df" stroke="#f1dcae" stroke-width="' + n(.1 * u) + '"');

    // washbasin unit
    frect(x0v + 20, x0v + VW - 20, 210, 470, Rd, 'fill="url(#shd)"');
    box(x0v, x0v + VW, 470, 820, Rd - 480, Rd, { side: `fill="${WOOD2}"`, top: `fill="${WOOD3}"`, front: 'fill="url(#wd)"' });
    ln([x0v + 6, 645, Rd - 480], [x0v + VW - 6, 645, Rd - 480], 7, '#3f2a1e');
    box(x0v - 12, x0v + VW + 12, 820, 850, Rd - 500, Rd, { side: 'fill="#d6d1c8"', top: 'fill="#f7f4ef"', front: 'fill="#e8e4dc"' });
    ln([xc, 850, Rd - 40], [xc, 1120, Rd - 40], 22, met.f);
    box(xc - 270, xc + 270, 850, 980, Rd - 430, Rd - 75, { side: 'fill="#dedad3"', top: 'fill="#fcfbf9"', front: 'fill="url(#wt)"', r: 36 });
    quad([[xc - 225, 981, Rd - 395], [xc + 225, 981, Rd - 395], [xc + 225, 981, Rd - 110], [xc - 225, 981, Rd - 110]], 'fill="#dcd8d1"');
    ln([xc, 1120, Rd - 40], [xc, 1120, Rd - 190], 20, met.f);
    frect(x0v + 75, x0v + 165, 850, 1010, Rd - 260, 'fill="#dbd5cb"', 32);
    [[-60, 1160, 130], [10, 1230, 160], [70, 1150, 120], [-10, 1110, 100], [45, 1290, 90]].forEach(([dx, y, r], i) => { const p = P(x0v + 120 + dx, y, Rd - 260); cv.raw(`<ellipse cx="${n(p[0])}" cy="${n(p[1])}" rx="${n(r * .42 * k(Rd))}" ry="${n(r * k(Rd))}" fill="${i % 2 ? '#87a271' : '#6c8758'}" transform="rotate(${(s.flip ? -1 : 1) * dx / 2.5} ${n(p[0])} ${n(p[1])})"/>`); });
    frect(x0v + 760, x0v + 800, 850, 1000, Rd - 250, 'fill="#5b4636"', 8);
    frect(x0v + 815, x0v + 850, 850, 955, Rd - 250, 'fill="#2e2925"', 8);

    // wall-hung toilet with its flush plate
    const ty = 400, hw = 185, len = 540;
    const ring = (y, f) => { const a = [[xt - hw * f, y, Rd], [xt + hw * f, y, Rd]], zr = Rd - (len - hw) * f; for (let i = 0; i <= 12; i++) a.push([xt + hw * f * Math.cos(i * Math.PI / 12), y, zr - hw * f * Math.sin(i * Math.PI / 12)]); return a; };
    frect(xt - 130, xt + 130, 1000, 1170, Rd - 12, 'fill="#26211e"', 14);
    dot(xt - 52, 1085, Rd - 14, 38, 'fill="none" stroke="#5b534d" stroke-width="' + n(.12 * u) + '"');
    dot(xt + 52, 1085, Rd - 14, 38, 'fill="none" stroke="#5b534d" stroke-width="' + n(.12 * u) + '"');
    disc(xt, 2, Rd - 230, 230, 'fill="rgba(40,30,22,.22)" filter="url(#bs)"');
    const top = ring(ty, 1), low = ring(300, .97).concat(ring(210, .88), ring(150, .7));
    cv.raw(`<polygon points="${hull(top.concat(low).map(p => P(p[0], p[1], p[2]))).map(p => n(p[0]) + ',' + n(p[1])).join(' ')}" fill="url(#wt)" stroke="#c9c4bb" stroke-width="${n(.1 * u)}"/>`);
    quad(top, 'fill="#fdfcfa" stroke="#cdc8bf" stroke-width="' + n(.1 * u) + '"');
    quad(top.map(p => [xt + (p[0] - xt) * .84, p[1], Rd - 250 + (p[2] - Rd + 250) * .84]), 'fill="none" stroke="#d9d4cc" stroke-width="' + n(.12 * u) + '"');
    frect(xt + 270, xt + 380, 660, 770, Rd - 70, 'fill="#f6f3ee" stroke="#cfc9bf" stroke-width="' + n(.1 * u) + '"', 55);
    dot(xt + 325, 715, Rd - 72, 16, `fill="${met.f}"`);

    // the cabin: glass and hardware
    const G = 'class="gl" fill="url(#gg)"';
    const edge = (a, b) => ln(a, b, 9, 'rgba(255,255,255,.75)');
    if (ek) {
      const za = Rd - W, zb = Rd - GAP.wall;
      ln([D, H, za + 70], [0, H, za + 70], 22, met.f);
      quad([[D, GAP.floor, za], [D, GAP.floor, zb], [D, H, zb], [D, H, za]], G);
      edge([D, GAP.floor, za], [D, H, za]);
      ln([D, 0, za], [D, 0, Rd], 26, met.f); ln([D, 0, Rd - 8], [D, H, Rd - 8], 26, met.f);
      dm.badge(P(D, H * .74, Rd - W / 2), 1);
    } else {
      const idx = key => c.panels.findIndex(p => p.k === key) + 1;
      if (L.side) {
        quad([[W, GAP.floor, z0 + T], [W, GAP.floor, Rd - GAP.wall], [W, H, Rd - GAP.wall], [W, H, z0 + T]], G);
        ln([W, 0, z0], [W, 0, Rd], 26, met.f); ln([W, 0, Rd - 8], [W, H, Rd - 8], 26, met.f);
      }
      if (L.bar === 'z') ln([L.fixed[0] + 70, H, z0], [L.fixed[0] + 70, H, Rd], 22, met.f);
      if (L.bar === 'x') ln([0, H - 15, z0 + 70], [W, H - 15, z0 + 70], 22, met.f);
      if (L.fixed) {
        const xb = L.fixed[1] - (ni ? GAP.wall : GAP.glass);
        frect(L.fixed[0], xb, GAP.floor, H, z0, G);
        ln([L.fixed[0], 0, z0], [xb, 0, z0], 26, met.f);
        if (ni) ln([W, 0, z0], [W, H, z0], 26, met.f);
      }
      const dp = c.panels[0], xa = L.slide ? GAP.latch : GAP.hinge, xb = xa + dp.w, hm = Math.min(1100, H * .55);
      frect(xa, xb, GAP.doorBottom, H, z0 - (L.slide ? 30 : 0), G);
      edge([xb, GAP.doorBottom, z0], [xb, H, z0]);
      if (L.slide) {
        frect(0, W, H - 25, H + 34, z0 - 34, mf);
        [xa + 130, xb - 130].forEach(x => dot(x, H + 4, z0 - 36, 20, `fill="${met.s}" stroke="#fff" stroke-width="${n(.15 * u)}"`));
      } else {
        const hq = c.hw.find(h => h.k === 'hinge').q;
        (hq === 3 ? [230, H / 2, H - 230] : [230, H - 230]).forEach(y => frect(-6, 72, y - 55, y + 55, z0 - 6, mf, 6));
      }
      const hx = L.slide ? xa + 90 : xb - 90;
      ln([hx, hm - 160, z0 - 45], [hx, hm + 160, z0 - 45], 24, met.f);
      dm.badge(P(xa + dp.w / 2, H * .42, z0), idx('door'));
      if (L.fixed) dm.badge(P((Math.max(L.fixed[0], xb) + W) / 2, H * .42, z0), idx('fixed'));
      if (L.side) dm.badge(P(W, H * .42, (z0 + Rd) / 2), idx('side'));
    }
    cv.raw(`<rect x="${n(-sx)}" y="${n(cy - Rh)}" width="${n(Rw)}" height="${n(Rh)}" fill="url(#vg)" pointer-events="none"/>`);

    // dimensions, drawn in the planes they measure
    const D3 = (a, b, t, e1, e2, f) => dm.dim(P(a[0], a[1], a[2]), P(b[0], b[1], b[2]), t, e1 && P(e1[0], e1[1], e1[2]), e2 && P(e2[0], e2[1], e2[2]), f);
    if (s.decor) {
      cv.raw('<g class="dq">');
      D3([xc - 300, my1 + 125, Rd - 15], [xc + 300, my1 + 125, Rd - 15], '60 sm', [xc - 300, my1, Rd - 15], [xc + 300, my1, Rd - 15]);
      D3([xc + 420, my0, Rd - 15], [xc + 420, my1, Rd - 15], sm(my1 - my0), [xc + 300, my0, Rd - 15], [xc + 300, my1, Rd - 15]);
      D3([x0v + VW + 110, 0, Rd - 480], [x0v + VW + 110, 850, Rd - 480], '85 sm', null, [x0v + VW, 850, Rd - 480], .7);
      D3([xt + 400, 0, Rd - 330], [xt + 400, ty, Rd - 330], '40 sm', null, [xt + hw, ty, Rd - 330]);
      cv.raw('</g>');
    }
    if (ek) {
      const za = Rd - W;
      D3([D, H + 150, za], [D, H + 150, Rd], sm(W), [D, H, za], [D, H, Rd]);
      D3([D, 0, za - 190], [D, H, za - 190], sm(H), [D, 0, za], [D, H, za]);
      D3([0, 0, za - 330], [D, 0, za - 330], sm(D), [0, 0, za], [D, 0, za]);
    } else {
      const row = (xa, xb) => { const z = z0 - 210; D3([xa, 0, z], [xb, 0, z], sm(xb - xa), [xa, 0, z0], [xb, 0, z0]); };
      // door and fixed glass are measured on the floor; their sum goes above the glass, clear of them
      if (L.fixed) { row(0, L.door); row(L.door, W); D3([0, H + 150, z0], [W, H + 150, z0], sm(W), [0, H, z0], [W, H, z0], .4); } else row(0, W);
      D3([0, 0, z0 - 240], [0, H, z0 - 240], sm(H), null, [0, H, z0]);
      if (ni) D3([W + pw + 160, 0, z0], [W + pw + 160, 0, Rd], sm(D), [W + pw, 0, z0], [W + pw, 0, Rd]);
      else D3([W, H + 150, z0], [W, H + 150, Rd], sm(D), [W, H, z0], [W, H, Rd]);
    }

    const st = (o, col, a) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${Math.round(a * 100) / 100}"/>`;
    const lg = (id, dir, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="${dir === 'h' ? 1 : dir === 'd' ? 1 : 0}" y2="${dir === 'h' ? 0 : 1}">${stops}</linearGradient>`;
    const ga = gl.a * .62, rw = 46 * k(Rd);
    const defs = '<defs>'
      + lg('rc', 'v', st(0, '#e6e0d6', 1) + st(1, '#f6f3ed', 1))
      + lg('rb', 'v', st(0, '#f1eadf', 1) + st(1, '#d6cdc0', 1))
      + lg('rl', 'h', st(0, '#aaa194', 1) + st(1, '#d2c9bc', 1))
      + lg('rr', 'h', st(0, '#d2c9bc', 1) + st(1, '#aaa194', 1))
      + lg('rf', 'v', st(0, '#cdc4b7', 1) + st(1, '#ada394', 1))
      + lg('led', 'v', st(0, '#fff0c6', .95) + st(1, '#fff0c6', 0))
      + lg('ribl', 'v', st(0, '#fff3d0', .5) + st(.3, '#fff3d0', 0) + st(.75, '#000', 0) + st(1, '#000', .22))
      + lg('shd', 'v', st(0, '#000', 0) + st(1, '#000', .3))
      + lg('wd', 'v', st(0, '#7d5741', 1) + st(1, '#5f402f', 1))
      + lg('wt', 'v', st(0, '#ffffff', 1) + st(1, '#d9d5cd', 1))
      + lg('mr', 'd', st(0, '#b9bbb2', 1) + st(.45, '#d6d3c9', 1) + st(.55, '#a9ada5', 1) + st(1, '#8e938b', 1))
      + lg('gg', 'd', st(0, gl.c, ga) + st(.36, gl.c, ga * .75) + (gl.sh ? st(.43, '#fff', gl.sh * .7) + st(.5, '#fff', gl.sh * .7) : '') + st(.57, gl.c, ga * .7) + st(1, gl.c, ga))
      + `<radialGradient id="glow">${st(0, '#fff2cc', .95)}${st(.35, '#fff2cc', .4)}${st(1, '#fff2cc', 0)}</radialGradient>`
      + `<radialGradient id="vg" cx=".5" cy=".5" r=".75">${st(.6, '#1c1410', 0)}${st(1, '#1c1410', .34)}</radialGradient>`
      + `<filter id="bl" x="-40%" y="-25%" width="180%" height="150%"><feGaussianBlur stdDeviation="${n(42 * k(Rd))}"/></filter>`
      + `<filter id="bs" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="${n(26 * k(Rd))}"/></filter>`
      + `<pattern id="rib" width="${n(rw)}" height="${n(rw)}" patternUnits="userSpaceOnUse"><rect width="${n(rw)}" height="${n(rw)}" fill="#6c7366"/><rect width="${n(rw * .3)}" height="${n(rw)}" fill="#596054"/><rect x="${n(rw * .3)}" width="${n(rw * .16)}" height="${n(rw)}" fill="#7c8475"/></pattern>`
      + '</defs>';
    return cv.svg(0, 'Dush kabina turǵan vanna bólmesi: interer hám ólshemler', defs, [-sx, cy - Rh, Rw, Rh]);
  }

  /* ---------- plan: walls hatched, glass as thick lines, the door with its swing ---------- */
  function drawPlan(s, c) {
    const { W, D } = c.L, m = s.flip ? -1 : 1, T = 110, ek = s.type === 'ekran', ni = s.type === 'nisha';
    const Sx = ek ? D : W, Sz = ek ? W : D, Wr = ni ? W : Sx + 600; // footprint along / out from the back wall, floor drawn
    const Q = (x, y) => [m * x, y];
    const open = c.L.door && !c.L.slide ? c.L.door : 0;
    const u = Math.max(Wr + 900, (Sz + open + 900) * .9) / 135; // the plan is a small drawing: finer lettering
    const cv = canvas(), dm = dimmer(cv, u), n = cv.n;
    const rect = (x0, y0, x1, y1, attr) => cv.poly([Q(x0, y0), Q(x1, y0), Q(x1, y1), Q(x0, y1)], attr);

    rect(0, 0, Wr, Sz + (ni ? 0 : 330), 'class="fl"');
    rect(0, 0, Sx, Sz, 'class="tr"');
    rect(Sx * .25, 110, Sx * .75, 170, 'class="dr"');
    rect(-T, -T, Wr + (ni ? T : 0), 0, 'class="pw"');
    rect(-T, 0, 0, Sz + (ni ? 0 : 330), 'class="pw"');
    if (ni) rect(W, 0, W + T, D, 'class="pw"');
    const hp = Q(Math.min(400, Sx * .45), Sz * .5);
    cv.raw(`<circle class="sh" cx="${n(hp[0])}" cy="${n(hp[1])}" r="140"/>`);

    const g = (p, q) => cv.line(p, q, `class="pg" stroke-width="${n(.9 * u)}"`);
    if (ek) {
      g(Q(D, 0), Q(D, W));
      const p = Q(D * .5, W + 2.6 * u);
      cv.raw(`<text class="mt" x="${n(p[0])}" y="${n(p[1])}" text-anchor="middle" font-size="${n(dm.fs * .85)}">kiriw</text>`);
    }
    if (c.L.side) g(Q(W, 0), Q(W, D));
    if (!ek && c.L.fixed) g(Q(c.L.fixed[0], D), Q(c.L.fixed[1], D));
    if (c.L.door) {
      const d = c.L.door;
      if (c.L.slide) {
        const y = D + 1.3 * u, yd = D + 11 * u;
        g(Q(0, y), Q(d + GAP.overlap, y));
        dm.dim(Q(0, yd), Q(d, yd), 'Esik ' + sm(d), Q(0, y), Q(d, y));
      } else {
        const p0 = Q(0, D + d), p1 = Q(d, D);
        cv.ext(p0[0], p0[1]);
        cv.raw(`<path class="arc" d="M${n(p0[0])} ${n(p0[1])}A${d} ${d} 0 0 ${s.flip ? 1 : 0} ${n(p1[0])} ${n(p1[1])}"/>`);
        cv.line(Q(0, D), p1, 'class="arc"');
        g(Q(0, D), p0);
        dm.label(m * d * .4, D + d * .62, 'Esik ' + sm(d));
      }
    }

    const yt = -T - 5 * u;
    dm.dim(Q(0, yt), Q(Sx, yt), sm(Sx), Q(0, -T), Q(Sx, -T));
    const xe = ni ? W + T : Sx, xd = xe + 6 * u;
    dm.dim(Q(xd, 0), Q(xd, Sz), sm(Sz), Q(xe, 0), Q(xe, Sz));
    if (!ek && c.L.fixed) { const yb = D + 5 * u, f = c.L.fixed; dm.dim(Q(f[0], yb), Q(f[1], yb), sm(f[1] - f[0]), Q(f[0], D), Q(f[1], D)); }

    const defs = '<defs><pattern id="hat" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45) scale(6)"><rect width="9" height="9" class="hb"/><line x1="0" y1="0" x2="0" y2="9" class="hl"/></pattern></defs>';
    return cv.svg(2.5 * u, 'Dush kabinanıń ústinen kórinisi', defs);
  }

  /* ---------- order text, Telegram ---------- */
  const TG = String(C.telegram || '').trim().replace(/^@/, '');
  const tgLink = txt => (/^\+?\d[\d\s-]{8,}$/.test(TG) ? 'https://t.me/+' + TG.replace(/\D/g, '') : 'https://t.me/' + encodeURIComponent(TG)) + '?text=' + encodeURIComponent(txt);
  const sizeLine = (s, c) => {
    const L = c.L;
    if (s.type === 'ekran') return `ayna eni ${sm(L.W)}, biyikligi ${sm(L.H)}, dush eni ${sm(L.D)}`;
    return `${s.type === 'muyesh' ? 'aldı' : 'oyıq eni'} ${sm(L.W)}, ${s.type === 'muyesh' ? 'qaptalı' : 'tereńligi'} ${sm(L.D)}, biyikligi ${sm(L.H)}, esik ${sm(L.door)}`;
  };
  const typeLine = (s, c) => {
    const side = s.flip ? 'ońda' : 'shepte';
    if (s.type === 'ekran') return `${TYPES.ekran.t}, ayna ${side}`;
    return `${TYPES[s.type].t}, ${c.L.slide ? 'sırǵıma' : 'ashılatuǵın'} esik ${side}`;
  };
  function orderText(s, c, p) {
    const t = ['Dush kabina buyırtpası — Neo Doors', '',
      'Túri: ' + typeLine(s, c),
      'Ólshemi: ' + sizeLine(s, c),
      `Ayna: ${s.thick} mm, ${GLASS[s.glass]}, kalyonıy`,
      'Furnitura: ' + METAL[s.metal], '',
      'Ayna bólekleri (mm):',
      ...c.panels.map((x, i) => `${i + 1}. ${x.t} — ${x.w} × ${x.h}`),
      `Maydanı: ${num(c.area, 2)} m², awırlıǵı: ${Math.round(c.kg)} kg`,
      'Furnitura: ' + c.hw.map(h => `${h.t.replace(/ \(.*/, '').toLowerCase()} ${num(h.q, 1)} ${h.unit}`).join(', '),
      'Kabina sanı: ' + s.qty,
      'Ornatıw: ' + (s.install ? 'kerek' : 'kerek emes')];
    if (p.known) t.push('Esap boyınsha: ' + money(p.total).replace(/\u00a0/g, ' ') + (p.partial ? ' + qalǵanları soraw boyınsha' : '') + ' (shama menen)');
    t.push('');
    if (s.name) t.push('Klient: ' + s.name);
    if (s.phone) t.push('Telefon: +998 ' + fmtPhone(s.phone));
    if (s.note) t.push('Qosımsha: ' + s.note);
    return t.join('\n').trim();
  }

  /* ---------- the 3D room (room3d.js, three.js): loaded when first needed. Where the browser has no WebGL,
     or the scripts did not arrive, the drawn interior stays in its place ---------- */
  let bath = null, bathState = 0; // 0 not asked for yet, 1 loading, 2 ready, -1 not available
  // Saving the photo: on the site a plain download link. A page framed inside Claude may not download by itself:
  // there it asks for the «downloads» capability, and the button shows only once that has answered.
  const FRAMED = window.self !== window.top;
  let saver = null;
  if (FRAMED && window.claude && window.claude.use) window.claude.use('downloads').then(d => { saver = d; if (d && $('#v3d .shot')) $('#bSave').hidden = false; }, () => {});
  function savePhoto(e) {
    if (!FRAMED) return; // the link does it
    e.preventDefault();
    const url = $('#bSave').getAttribute('href') || '';
    if (!saver || url.indexOf('data:') !== 0) return;
    const bin = atob(url.split(',')[1]), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    saver.save({ filename: 'dush-kabina.jpg', data: new Blob([buf], { type: 'image/jpeg' }) }).then(() => toast('Súwret saqlandı'), err => {
      const c = err && err.code;
      if (c === 'declined') return;
      if (c !== 'rate_limited' && c !== 'too_large') $('#bSave').hidden = true;
      toast(c === 'rate_limited' ? 'Biraz kútip, qayta basıń' : 'Bul jerde saqlap bolmadı');
    });
  }
  function leavePhoto() {
    const im = $('#v3d .shot'); if (im) im.remove();
    $('#bBack').hidden = $('#bSave').hidden = true; $('#bFoto').hidden = false;
  }
  function show3d() {
    if (bathState === 2) { if (bath.set(state, calc.L)) leavePhoto(); return; }
    const host = $('#v3d');
    host.innerHTML = drawRoom(state, calc);
    if (bathState) return;
    bathState = 1;
    import('./room3d.js').then(m => {
      host.classList.add('g3');
      bath = new m.Bath3D(host, { sm, hinges: () => (calc.hw.find(h => h.k === 'hinge') || { q: 2 }).q, onMove: leavePhoto, tiles: { wall: WALLS, floor: FLOORS } });
      bathState = 2;
      bath.set(state, calc.L);
      $('#vbar').hidden = host.hidden;
    }).catch(() => { bathState = -1; host.classList.remove('g3'); host.innerHTML = drawRoom(state, calc); });
  }
  function takePhoto() {
    if (!bath || bath.photoing) return;
    leavePhoto();
    const bar = $('#progB'), txt = $('#progT');
    bar.style.width = '0'; txt.textContent = 'Real foto tayarlanıp atır…';
    $('#prog').hidden = false; $('#bFoto').disabled = true;
    bath.photo((part, compiling) => { bar.style.width = Math.round(part * 100) + '%'; txt.textContent = compiling ? 'Real foto tayarlanıp atır…' : `Real foto: ${Math.round(part * 100)}%`; })
      .then(url => {
        if (!url) return;
        const im = new Image(); im.className = 'shot'; im.alt = 'Dush kabinanıń real fotosı'; im.src = url;
        $('#v3d').appendChild(im);
        $('#bFoto').hidden = true; $('#bBack').hidden = false;
        $('#bSave').href = url; $('#bSave').hidden = FRAMED && !saver;
      })
      .catch(() => toast('Real foto shıqpadı. 3D kórinisten paydalanıń'))
      .then(() => { $('#prog').hidden = true; $('#bFoto').disabled = false; });
  }

  /* ---------- render ---------- */
  let calc, cost;
  function render() {
    const s = state;
    calc = compute(s); cost = price(s, calc);
    show3d();
    $('#vPlan').innerHTML = drawPlan(s, calc);
    $('#cap').textContent = `${TYPES[s.type].t} · ${sizeLine(s, calc)} · ${s.thick} mm ${GLASS[s.glass]} ayna`;

    const q = s.qty > 1 ? ` × ${s.qty}` : '';
    const sumTxt = cost.known ? money(cost.total) : 'soraw boyınsha';
    $('#tiles').innerHTML = [
      [num(calc.area, 2) + ' m²' + q, 'Ayna maydanı'],
      [Math.round(calc.kg) + ' kg' + q, 'Awırlıǵı'],
      [calc.panels.length + ' dana' + q, 'Ayna bólegi'],
      [sumTxt, cost.known && cost.partial ? 'Baxası, tolıq emes' : 'Baxası']
    ].map(([b, t], i) => `<div class="tile${i === 3 ? ' pr' + (cost.known ? '' : ' ask') : ''}"><b>${b}</b><span>${t}</span></div>`).join('');

    const pmax = Math.max(...calc.panels.map(p => Math.max(p.w, p.h)));
    $('#panels').innerHTML = `<table><thead><tr><th>№</th><th>Bólek</th><th class="r">Eni × biyikligi, mm</th><th class="r">m²</th><th class="r">kg</th></tr></thead><tbody>${
      calc.panels.map((p, i) => `<tr><td><i class="no">${i + 1}</i></td><td><span class="pn"><i class="sil" style="width:${Math.max(5, Math.round(p.w / pmax * 30))}px;height:${Math.round(p.h / pmax * 30)}px"></i>${p.t}</span></td><td class="r b">${p.w} × ${p.h}</td><td class="r">${num(p.m2, 2)}</td><td class="r">${Math.round(p.kg)}</td></tr>`).join('')
    }</tbody><tfoot><tr><td></td><td>Jámi${s.qty > 1 ? ' (1 kabina)' : ''}</td><td></td><td class="r">${num(calc.area, 2)}</td><td class="r">${Math.round(calc.kg)}</td></tr></tfoot></table>`;
    $('#gapNote').textContent = `Kesiw ólshemi zazorlardı alıp taslap esaplanǵan: diywaldan ${GAP.wall} mm, esik astınan ${GAP.doorBottom} mm, petlya tárepinen ${GAP.hinge} mm. Kalyonıy ayna keyin kesilmeydi, sonlıqtan aqırǵı ólshemdi ólshewshi alıp tastıyıqlaydı.`;
    $('#hw').innerHTML = `<table><tbody>${calc.hw.map(h => `<tr><td>${h.t}</td><td class="r b">${num(h.q, 1)} ${h.unit}</td></tr>`).join('')}</tbody></table><p class="note">Reńi: ${METAL[s.metal]}.</p>`;

    const w = $('#warn');
    w.hidden = !calc.warn.length;
    w.innerHTML = calc.warn.map(t => `<li>${esc(t)}</li>`).join('');

    $('#price').innerHTML = `${cost.lines.every(l => l.v === null) ? '' : `<table><tbody>${cost.lines.map(l => `<tr><td>${l.t}${l.q ? `<small>${l.q}</small>` : ''}</td><td class="r b">${l.v === null ? '<span class="ask">soraw boyınsha</span>' : money(l.v)}</td></tr>`).join('')}</tbody></table>`}
      <div class="sum"><span>Jámi${s.qty > 1 ? `, ${s.qty} kabina` : ''}</span><b class="${cost.known ? '' : 'ask'}">${sumTxt}</b></div>
      <p class="note">${cost.known
        ? (cost.partial ? 'Baxası kórsetilmegen qatarlar jámige kirmegen — olardı menedjer aytadı. ' : '') + 'Bul shama menen esap: anıq baxanı menedjer ólshem alınǵannan keyin aytadı.'
        : 'Anıq baxanı menedjer ólshem hám furnituraǵa qarap aytadı. Buyırtpa jiberseńiz, ózimiz baylanısamız.'}</p>`;
    $('#bbSum').textContent = sumTxt;
    $('#bbSum').className = cost.known ? '' : 'ask';

    $('#hnDoor').textContent = calc.L.merged ? 'Qalǵanı 15 sm den tar: esik pútin endi aladı' : 'Qolaylısı 60–75 sm';
    renderOrder();
    store.set(K.state, state);
  }
  function renderOrder() {
    const txt = orderText(state, calc, cost);
    $('#oText').value = txt;
    $('#bTg').href = TG ? tgLink(txt) : '#';
  }

  /* ---------- form ---------- */
  const FIELDS = { w: '#fW', d: '#fD', h: '#fH', door: '#fDoor', qty: '#fQty' };
  const LABELS = {
    ekran: { w: 'Ayna eni', hw: 'Ádette 90–140 sm', d: 'Dush eni', hd: 'Diywaldan aynaǵa shekem', flip: 'Ayna tárepi' },
    nisha: { w: 'Oyıq eni', hw: 'Diywaldan diywalǵa', d: 'Tereńligi', hd: 'Sızılma ushın', flip: 'Esik tárepi' },
    muyesh: { w: 'Aldı eni', hw: 'Esik turatuǵın tárep', d: 'Qaptal eni', hd: 'Qaptal ayna', flip: 'Esik tárepi' }
  };
  function syncForm() {
    const s = state, lb = LABELS[s.type];
    Object.keys(FIELDS).forEach(f => { const el = $(FIELDS[f]); if (document.activeElement !== el) el.value = num(s[f], 1); });
    $$('#form input[type=radio]').forEach(r => {
      const v = r.name === 'flip' ? (s.flip ? '1' : '0') : String(s[r.name]);
      r.checked = r.value === v;
    });
    $('#fInstall').checked = s.install; $('#fDecor').checked = s.decor;
    $('#lbW').textContent = lb.w; $('#hnW').textContent = lb.hw; $('#lbD').textContent = lb.d; $('#hnD').textContent = lb.hd; $('#lbFlip').textContent = lb.flip;
    $('#rowDoor').hidden = $('#rowKind').hidden = s.type === 'ekran';
    $('#presets').innerHTML = PRESETS[s.type].map(([w, d]) => `<button type="button" data-w="${w}" data-d="${d}" aria-pressed="${s.w === w && s.d === d}">${s.type === 'ekran' ? w : w + ' × ' + d}</button>`).join('');
    if (document.activeElement !== $('#fName')) $('#fName').value = s.name;
    if (document.activeElement !== $('#fPhone')) $('#fPhone').value = fmtPhone(s.phone);
    if (document.activeElement !== $('#fNote')) $('#fNote').value = s.note;
  }
  function set(patch) { state = sanitize(Object.assign({}, state, patch)); syncForm(); render(); }
  const parse = v => { const x = parseFloat(String(v).replace(',', '.').replace(/[^\d.]/g, '')); return isFinite(x) ? x : NaN; };

  function bind() {
    // tile swatches: built from the tables, painted through the style object (a page under a strict policy takes no inline styles)
    [['wall', WALLS, '#swWall'], ['floor', FLOORS, '#swFloor']].forEach(([name, T, box]) => {
      $(box).innerHTML = Object.keys(T).map(k => `<label><input type="radio" name="${name}" value="${k}" id="f-${name}-${k}"><span><i></i>${T[k].t}</span></label>`).join('');
      $$(box + ' i').forEach((el, n) => {
        const o = T[Object.keys(T)[n]];
        el.style.background = o.kind === 'vein' ? `linear-gradient(125deg, ${o.base} 0 42%, ${o.vein} 47% 50%, ${o.base} 56%)`
          : o.kind === 'cloud' ? `linear-gradient(135deg, ${o.base}, ${o.vein})`
          : o.kind === 'wood' ? `repeating-linear-gradient(90deg, ${o.base} 0 5px, ${o.vein} 5px 6px)`
          : `linear-gradient(${o.joint}, ${o.joint}) center / 100% 1.5px no-repeat, ${o.base}`;
      });
    });
    $('#types').innerHTML = Object.keys(TYPES).map(k => `<label class="type"><input type="radio" name="type" value="${k}" id="fType-${k}"><span><svg viewBox="0 0 48 34" aria-hidden="true">${TYPES[k].ic}</svg><b>${TYPES[k].t}</b><small>${TYPES[k].d}</small></span></label>`).join('');
    const form = $('#form');
    form.addEventListener('submit', e => e.preventDefault());
    form.addEventListener('change', e => {
      const t = e.target;
      if (t.type === 'radio') set({ [t.name]: t.name === 'flip' ? t.value === '1' : t.name === 'thick' ? +t.value : t.value });
      else if (t.type === 'checkbox') set({ install: t.checked });
      else if (FIELDS[t.name]) { const v = parse(t.value); t.blur(); set(isNaN(v) ? {} : { [t.name]: v }); }
    });
    // while typing: redraw as soon as the number is a usable size, leave the field's text alone
    form.addEventListener('input', e => {
      const t = e.target; if (!FIELDS[t.name]) return;
      const v = parse(t.value), [a, b] = lim(state, t.name);
      if (v >= a && v <= b) { state = sanitize(Object.assign({}, state, { [t.name]: v })); render(); }
    });
    form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); e.target.blur(); } });
    form.addEventListener('click', e => {
      const st = e.target.closest('[data-step]'), pre = e.target.closest('#presets button');
      if (st) { const f = st.closest('[data-f]').dataset.f; set({ [f]: clamp(state[f] + +st.dataset.step, lim(state, f)) }); }
      if (pre) set({ w: +pre.dataset.w, d: +pre.dataset.d });
    });

    $('#fDecor').addEventListener('change', e => set({ decor: e.target.checked }));
    if (PHONE.addEventListener) PHONE.addEventListener('change', render);
    [['#bRoom', 'room'], ['#bCabin', 'cabin']].forEach(([b, v]) => $(b).addEventListener('click', () => {
      if (!bath) return;
      leavePhoto(); bath.frame(v);
      $('#bRoom').setAttribute('aria-pressed', v === 'room'); $('#bCabin').setAttribute('aria-pressed', v === 'cabin');
    }));
    $('#bFoto').addEventListener('click', takePhoto);
    $('#bStop').addEventListener('click', () => { if (bath && bath.stopPhoto) bath.stopPhoto(true); });
    $('#bBack').addEventListener('click', leavePhoto);
    $('#bSave').addEventListener('click', savePhoto);
    const tabs = [['#tab3d', '#v3d'], ['#tabPlan', '#vPlan']];
    tabs.forEach(([b, v]) => $(b).addEventListener('click', () => {
      tabs.forEach(([b2, v2]) => { $(b2).setAttribute('aria-selected', b2 === b); $(v2).hidden = v2 !== v; });
      if (v !== '#v3d' && bath && bath.stopPhoto) bath.stopPhoto(false);
      $('#vbar').hidden = v !== '#v3d' || bathState !== 2; // the room's buttons belong to the 3D view
    }));

    $('#fName').addEventListener('input', e => { state.name = e.target.value.slice(0, 80); renderOrder(); store.set(K.state, state); });
    $('#fNote').addEventListener('input', e => { state.note = e.target.value.slice(0, 400); renderOrder(); store.set(K.state, state); });
    $('#fPhone').addEventListener('input', e => {
      e.target.value = fmtPhone(e.target.value); state.phone = digits(e.target.value);
      $('#fldPhone').classList.remove('bad'); renderOrder(); store.set(K.state, state);
    });
    $('#bTg').addEventListener('click', e => {
      if (state.phone.length !== 9) { e.preventDefault(); $('#fldPhone').classList.add('bad'); $('#fPhone').focus(); }
      else if (!TG) { e.preventDefault(); toast('Telegram sazlanbaǵan: ' + (C.phone || [''])[0] + ' nomerine qońırau etiń'); }
    });
    $('#bCopy').addEventListener('click', () => {
      const done = () => toast('Tekst kóshirildi');
      const manual = () => { $('.txt').open = true; $('#oText').focus(); $('#oText').select(); toast('Tekstti belgilep kóshiriń'); };
      try { navigator.clipboard.writeText($('#oText').value).then(done, manual); } catch (err) { manual(); }
    });
    if (window.self !== window.top || !window.print) $('#bPrint').hidden = true;
    $('#bPrint').addEventListener('click', () => window.print());

    // prices, kept on this device
    const pd = $('#pd');
    $('#bPrices').addEventListener('click', () => {
      $('#pdBody').innerHTML = PRICE_FIELDS.map(([k, t]) => `<label class="fld"><span>${t}</span><input id="pr-${k}" name="${k}" type="text" inputmode="numeric" value="${PR[k] || ''}" placeholder="0"></label>`).join('');
      pd.showModal();
    });
    $('#pdX').addEventListener('click', () => pd.close());
    $('#pdForm').addEventListener('submit', () => {
      const own = {}; PRICE_FIELDS.forEach(([k]) => (own[k] = +digits($('#pr-' + k).value) || 0));
      store.set(K.prices, own); PR = priceSet(own);
      render(); toast('Baxalar saqlandı');
    });
    $('#pdReset').addEventListener('click', () => { store.del(K.prices); PR = loadPrices(); pd.close(); render(); toast('Baxalar baslanǵısh halına qaytarıldı'); });
  }

  let tt;
  function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); }

  /* ---------- start ---------- */
  function contact() {
    const ph = C.phone || ['+998 90 897 33 77', '+998908973377'];
    $('#hPhone').href = 'tel:' + ph[1]; $('#hPhone span').textContent = ph[0]; $('#oPhone').textContent = ph[0];
    $('#fAddr').textContent = C.address || 'Nókis'; $('#fYear').textContent = new Date().getFullYear();
    // shown inside another page (a preview frame): the catalog and the shop are not beside it, so link to the site
    if (window.self !== window.top) $$('a[href^="../"]').forEach(a => { a.href = SITE + a.getAttribute('href').slice(3); a.target = '_blank'; a.rel = 'noopener'; });
  }
  function start(saved) {
    state = sanitize(Object.assign({}, store.get(K.state, {}), saved && saved.type ? saved : {}));
    contact(); bind(); syncForm(); render();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => state);
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data || {});
})();
