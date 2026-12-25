/* Neo Doors dizayn studiya: bólmeniń súwretine bambuk panel, reyka, laminat, plitka hám esik qoyıw.
   Súwret hám joba brauzerdiń ózinde (IndexedDB) saqlanadı, hesh qayda jiberilmeydi. */
(function () {
  'use strict';
  const D = window.NEO_DIZ, G = window.NeoGL;
  const SHOP = window.NEO_SHOP || { phone: ['+998 90 897 33 77', '+998908973377'], telegram: '+998908973377' };
  const ITEMS = window.NEO_ITEMS || [];
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = v => Math.round(v * 100) / 100;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const money = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0swm';
  const num = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
  const PHOTO_MAX = 2400, LUM_MAX = 420;

  const KIND = {
    ceiling: { t: 'Potolok', o: 0 },
    floor: { t: 'Pol', o: 1 },
    wall: { t: 'Diywal', o: 2 },
    door: { t: 'Esik', o: 3 }
  };
  const LAYS = [
    { k: 'panel', t: 'Panel' }, { k: 'slat', t: 'Reyka' }, { k: 'plank', t: 'Laminat' },
    { k: 'tile', t: 'Plitka' }, { k: 'paint', t: 'Tegis' }
  ];
  const IC = {
    wall: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9.3h16M4 14.6h16M10 4v5.3M15 9.3v5.3M9 14.6V20"/></svg>',
    floor: '<svg viewBox="0 0 24 24"><path d="M7 8h10l4 11H3z"/><path d="M9.7 8L8 19M14.3 8L16 19M5.2 13.5h13.6"/></svg>',
    ceiling: '<svg viewBox="0 0 24 24"><path d="M3 5h18l-4 11H7z"/><path d="M12 5v11"/></svg>',
    door: '<svg viewBox="0 0 24 24"><path d="M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21"/><path d="M3.5 21h17"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M10 6a9 9 0 0 1 2-.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3 3.6M6.3 7.6A17 17 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-1"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V6M6.5 11.5L12 6l5.5 5.5"/><path d="M4.5 4h15"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/></svg>',
    tg: '<svg viewBox="0 0 24 24" class="fillic"><path d="M20.7 4.3L2.9 11.2c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 1.8 5.4c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.2-2.1 4.6 3.4c.8.5 1.4.2 1.6-.8l3-14.1c.3-1.2-.5-1.8-1.6-1.4zM17.3 7.6l-8 7.2-.3 3.3-1.6-4.6 9.4-5.9c.4-.3.8-.1.5 0z"/></svg>'
  };

  const cv = $('#cv'), ov = $('#ov'), board = $('#board'), stage = $('#stage'), side = $('#side'), loupe = $('#loupe');

  /* ---------------- state ---------------- */
  const S = { items: [], prices: {}, custom: [], sel: null, hole: -1, tab: null, split: false, splitX: 0.5, lines: true, help: true, doorF: 'all', uid: 1, style: 'mramor' };
  let photo = null;  // {cv, w, h, blob, sample, n}
  let photoN = 0;
  let lum = null;    // {data, w, h, s}
  let R = null;
  const cur = () => S.items.find(x => x.id === S.sel) || null;
  const sortedOf = items => items.slice().sort((a, b) => KIND[a.kind].o - KIND[b.kind].o || a.id - b.id);
  const sorted = () => sortedOf(S.items);
  const nameOf = it => {
    if (it.name) return it.name;
    const same = S.items.filter(x => x.kind === it.kind && !x.name);
    return KIND[it.kind].t + (same.length > 1 ? ' ' + (same.indexOf(it) + 1) : '');
  };
  // bezew (plintus, karniz, molding), potolok shıraları hám perde: joq bolsa usı mánisler
  const NO_TR = { pl: 0, plc: '#f3f2ee', co: 0, coc: '#f3f2ee', mold: 0, moc: '#f3f2ee', led: 0 };
  const NO_CEIL = { spots: 0, two: 0, led: 0 };
  const NO_CURT = { t: 'none', c: '#cdb89a' };
  // fields added after the first version: older saved projects get them here
  function fix(it) {
    if (it.kind === 'wall') {
      it.tr = Object.assign({}, NO_TR, it.tr);
      it.curt = Object.assign({}, NO_CURT, it.curt);
    }
    if (it.kind === 'ceiling') it.ceil = Object.assign({}, NO_CEIL, it.ceil);
    return it;
  }

  function defLay(kind) {
    return {
      type: kind === 'floor' ? 'plank' : kind === 'ceiling' ? 'paint' : kind === 'door' ? 'image' : 'panel',
      sw: 1220, sh: 2800, orient: 0, pat: 'book', joint: 'line',
      slat: 40, gap: 12, round: 1, ssw: 160, ssh: 2800,
      pl: 1380, pw: 193, tw: 600, th: 600, grout: 3, groutC: '#d9d5cd', off: 0
    };
  }

  function newItem(kind, pts, mk) {
    const it = {
      id: S.uid++, kind, pts, holes: [],
      mat: mk || (kind === 'floor' ? 'emen' : kind === 'ceiling' ? 'c-aq' : kind === 'door' ? 'd:63' : 'kalakatta'),
      lay: defLay(kind),
      dims: { w: 4, h: kind === 'wall' ? 2.8 : kind === 'door' ? 2.1 : 4, auto: true, anchor: kind === 'wall' || kind === 'door' ? 'h' : 'w' },
      light: kind === 'door' ? 0.3 : 0.85, bright: 1
    };
    const m = mat(it.mat);
    if (m.pat) it.lay.pat = m.pat;
    fix(it);
    syncDims(it);
    return it;
  }

  /* ---------------- materials & textures ---------------- */
  function mat(key) {
    if (!key) return D.mats[0];
    if (key.startsWith('c:')) return { id: key, g: 'ren', t: key.slice(2), color: key.slice(2) };
    if (key.startsWith('u:')) {
      const c = S.custom.find(c => 'u:' + c.id === key);
      return c ? { id: key, g: 'oz', t: c.name, custom: c } : { id: key, g: 'ren', t: '—', color: '#cccccc' };
    }
    if (key.startsWith('d:')) {
      const n = +key.slice(2), i = ITEMS.find(x => x.n === n);
      return { id: key, g: 'door', t: i ? i.code : '№' + n, door: n, item: i };
    }
    return D.mats.find(m => m.id === key) || D.mats[0];
  }
  const pad2 = n => String(n).padStart(2, '0');

  const texCache = new Map();
  let pending = 0;
  // variant 'pol': straight-grained boards for a laminate floor (tex/pol-<id>.jpg)
  function texEntry(m, variant) {
    const key = variant ? variant + '-' + m.id : m.id;
    let e = texCache.get(key);
    if (!e) {
      e = { tex: null };
      texCache.set(key, e);
      const url = m.custom ? m.custom.url : m.door ? '../img/doors/' + pad2(m.door) + '.jpg' : 'tex/' + key + '.jpg';
      const img = new Image();
      busy(+1);
      e.p = new Promise(res => {
        img.onload = () => { e.tex = R.texture(img, { clamp: !!m.door }); busy(-1); need(); res(); };
        img.onerror = () => { e.err = true; busy(-1); toast('Tekstura júklenbedi: ' + m.t); res(); };
      });
      img.src = url;
    }
    return e;
  }
  function texFor(m, variant) { return m.color ? null : texEntry(m, variant).tex; }
  // wood laid as boards or slats uses the straight-grained board texture
  const texVariant = (it, m) => it.kind !== 'door' && (it.lay.type === 'plank' || it.lay.type === 'slat') && m.g === 'agash' ? 'pol' : '';
  const texReady = items => Promise.all(items.map(it => { const m = mat(it.mat); return m.color ? null : texEntry(m, texVariant(it, m)).p; }));
  function busy(d) { pending += d; $('#busy').hidden = pending <= 0; }

  function cropOf(it) {
    if (it.crop) return it.crop;
    const m = mat(it.mat);
    const b = m.door && D.doorBox[String(m.door)];
    return b ? b.slice() : [0, 0, 1, 1];
  }

  /* ---------------- geometry helpers ---------------- */
  function inQuad(q, p) {
    if (!G.isConvex(q)) return false;
    const r = G.app3(G.quadInverse(q), p[0], p[1]);
    return r[2] > 0 && r[0] >= 0 && r[0] <= 1 && r[1] >= 0 && r[1] <= 1;
  }
  const fromUV = (it, u, v) => { const r = G.app3(G.sq2quad(it.pts), u, v); return [r[0], r[1]]; };
  const shoelace = q => q.reduce((a, p, i) => { const n = q[(i + 1) % q.length]; return a + p[0] * n[1] - n[0] * p[1]; }, 0) / 2;

  function syncDims(it) {
    if (!photo || !it.dims.auto || !G.isConvex(it.pts)) return;
    const r = G.aspectOf(it.pts, photo.w, photo.h);
    if (!isFinite(r) || r <= 0) return;
    if (it.dims.anchor === 'h') it.dims.w = r2(clamp(it.dims.h * r, 0.1, 99));
    else it.dims.h = r2(clamp(it.dims.w / r, 0.1, 99));
  }

  function areaOf(it) {
    const W = it.dims.w, H = it.dims.h;
    let a = W * H;
    if (!G.isConvex(it.pts)) return a;
    const Hi = G.quadInverse(it.pts);
    for (const q of it.holes) {
      const uv = q.map(([x, y]) => { const r = G.app3(Hi, x, y); return [clamp(r[0], 0, 1) * W, clamp(r[1], 0, 1) * H]; });
      a -= Math.abs(shoelace(uv));
    }
    return Math.max(0, a);
  }

  // holes in metres on the surface: [x0, y0, x1, y1], y up from the bottom edge
  function holeBoxes(it) {
    if (!G.isConvex(it.pts)) return [];
    const Hi = G.quadInverse(it.pts), W = it.dims.w, H = it.dims.h;
    return it.holes.filter(G.isConvex).map(q => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of q) {
        const r = G.app3(Hi, x, y), mx = clamp(r[0], 0, 1) * W, my = (1 - clamp(r[1], 0, 1)) * H;
        x0 = Math.min(x0, mx); x1 = Math.max(x1, mx); y0 = Math.min(y0, my); y1 = Math.max(y1, my);
      }
      return [x0, y0, x1, y1];
    });
  }
  // the window: the biggest hole that does not reach the floor
  function winBox(it) {
    let best = null, ba = 0;
    for (const b of holeBoxes(it)) {
      const a = (b[2] - b[0]) * (b[3] - b[1]);
      if (a >= 0.5 && b[1] >= 0.2 && a > ba) { ba = a; best = b; }
    }
    return best;
  }
  // classic wall frames: a lower row under the chair rail and a tall upper row; frames over holes are left out
  function moldRects(it) {
    const t = it.tr || NO_TR;
    if (!t.mold || it.role === 'beam') return [];
    const W = it.dims.w, H = it.dims.h, g = 0.14;
    const yb = (t.pl || 0) + 0.1, rail = 0.86, top = H - (t.co || 0) - 0.12;
    const rows = top - (rail + 0.14) >= 0.45 && rail - yb >= 0.3 ? [[yb, rail], [rail + 0.14, top]] : top - yb >= 0.3 ? [[yb, top]] : [];
    const n = clamp(Math.round((W - g) / 1.05), 1, 8);
    const cw = (W - (n + 1) * g) / n;
    if (cw < 0.25) return [];
    const hb = holeBoxes(it).map(b => [b[0] - 0.05, b[1] - 0.05, b[2] + 0.05, b[3] + 0.05]);
    const out = [];
    for (const [y0, y1] of rows) for (let i = 0; i < n; i++) {
      const x0 = g + i * (cw + g), x1 = x0 + cw;
      if (!hb.some(b => b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0)) out.push([x0, y0, x1, y1]);
    }
    return out.slice(0, 16);
  }

  /* ---------------- room: back wall, side walls, floor and ceiling in one go ----------------
     Corners carry keys: b0..b3 the back wall (from top left, clockwise), f0..f3 the near ends of the
     side walls, floor and ceiling. A corner shared by several surfaces moves in all of them. */
  const RK = { back: ['b0', 'b1', 'b2', 'b3'], left: ['f0', 'b0', 'b3', 'f3'], right: ['b1', 'f1', 'f2', 'b2'], floor: ['b3', 'b2', 'f2', 'f3'], ceiling: ['f0', 'f1', 'b1', 'b0'] };
  function diagX(b) {
    const p = b[0], q = b[2], r = b[1], t = b[3];
    const d1 = [q[0] - p[0], q[1] - p[1]], d2 = [t[0] - r[0], t[1] - r[1]];
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9) return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const k = ((r[0] - p[0]) * d2[1] - (r[1] - p[1]) * d2[0]) / den;
    return [p[0] + k * d1[0], p[1] + k * d1[1]];
  }
  // near corners: the back wall scaled up from its centre until it covers the whole photo
  function outerPts(b) {
    const V = diagX(b), w = photo.w, h = photo.h, m = 0.02;
    const k = clamp(Math.max(
      (V[0] + m * w) / Math.max(1, V[0] - Math.min(b[0][0], b[3][0])),
      (w * (1 + m) - V[0]) / Math.max(1, Math.max(b[1][0], b[2][0]) - V[0]),
      (V[1] + m * h) / Math.max(1, V[1] - Math.min(b[0][1], b[1][1])),
      (h * (1 + m) - V[1]) / Math.max(1, Math.max(b[2][1], b[3][1]) - V[1])), 1.3, 6);
    return b.map(p => [V[0] + k * (p[0] - V[0]), V[1] + k * (p[1] - V[1])]);
  }
  const roomBack = rid => S.items.find(x => x.room === rid && x.role === 'back');
  function addRoom(b) {
    const w = photo.w, h = photo.h;
    b = b || [[0.3 * w, 0.27 * h], [0.7 * w, 0.27 * h], [0.7 * w, 0.7 * h], [0.3 * w, 0.7 * h]];
    const P = {};
    b.forEach((p, i) => { P['b' + i] = p; });
    outerPts(b).forEach((p, i) => { P['f' + i] = p; });
    const rid = S.uid++;
    const mk = (kind, part, name, role) => {
      const it = newItem(kind, RK[part].map(k => P[k].slice()));
      Object.assign(it, { room: rid, keys: RK[part].slice(), name });
      if (role) it.role = role;
      return it;
    };
    const items = [mk('ceiling', 'ceiling', 'Potolok'), mk('floor', 'floor', 'Pol'), mk('wall', 'back', 'Artqı diywal', 'back'), mk('wall', 'left', 'Shep diywal'), mk('wall', 'right', 'Oń diywal')];
    const back = items[2];
    back.dims.h = 2.7;
    S.items.push(...items);
    syncRoom(rid);
    return back;
  }
  // side walls take the back wall's height, floor and ceiling its width
  function syncRoom(rid) {
    const back = roomBack(rid);
    if (!back) return;
    syncDims(back);
    for (const x of S.items) {
      if (x.room !== rid || x === back) continue;
      if (x.kind === 'wall') { x.dims.h = back.dims.h; x.dims.anchor = 'h'; } else { x.dims.w = back.dims.w; x.dims.anchor = 'w'; }
      syncDims(x);
    }
  }
  function moveRoomPt(it, i, p) {
    const rid = it.room, key = it.keys[i], back = roomBack(rid);
    const set = (k, pt) => { for (const x of S.items) if (x.room === rid && x.keys) { const j = x.keys.indexOf(k); if (j >= 0) x.pts[j] = pt.slice(); } };
    set(key, p);
    if (key[0] === 'f') { if (back) back.rman = true; } else if (back && !back.rman) outerPts(back.pts).forEach((pt, j) => set('f' + j, pt));
    syncRoom(rid);
  }

  /* ---------------- photo ---------------- */
  function useImage(img, blob, sample) {
    let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const s = Math.min(1, PHOTO_MAX / Math.max(w, h));
    w = Math.round(w * s); h = Math.round(h * s);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    photo = { cv: c, w, h, blob, sample, n: ++photoN };
    R.setPhoto(c, w, h);
    // lighting source: small linear-luminance copy
    const ls = LUM_MAX / Math.max(w, h);
    const lw = Math.max(8, Math.round(w * ls)), lh = Math.max(8, Math.round(h * ls));
    const lc = document.createElement('canvas');
    lc.width = lw; lc.height = lh;
    const x = lc.getContext('2d', { willReadFrequently: true });
    x.drawImage(c, 0, 0, lw, lh);
    const d = x.getImageData(0, 0, lw, lh).data;
    const lut = new Float32Array(256);
    for (let i = 0; i < 256; i++) lut[i] = Math.pow(i / 255, 2.2);
    const L = new Float32Array(lw * lh);
    for (let i = 0; i < lw * lh; i++) L[i] = 0.2126 * lut[d[i * 4]] + 0.7152 * lut[d[i * 4 + 1]] + 0.0722 * lut[d[i * 4 + 2]];
    lum = { data: L, w: lw, h: lh, s: lw / w };
    // a dim photo makes a new surface dimmer too: brightest tenth of the picture vs a normal exposure
    const sv = Array.from(L).sort((a, b) => a - b);
    photo.expo = clamp(sv[Math.floor(sv.length * 0.9)] / 0.5, 0.35, 1);
    for (const it of S.items) if (it._sh) it._sh.key = null;
  }

  function loadImg(src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(new Error('img'));
      img.src = src;
    });
  }

  async function loadSample(withPreset) {
    const img = await loadImg('ulgi.jpg');
    useImage(img, null, true);
    if (withPreset) preset();
  }

  // úlgi bólme (ulgi.jpg, 1280 x 956): potolok, pol, artqı, oń hám shep diywal, kolonna, balka, esik
  function preset() {
    freeAll();
    S.items = [];
    const k = photo.w / 1280;
    const P = q => q.map(([x, y]) => [x * k, y * k]);
    const named = (it, name, role) => { it.name = name; if (role) it.role = role; return it; };
    const ceil = named(newItem('ceiling', P([[-197, -30], [1664, -30], [1135, 262], [220, 240]])), 'Potolok');
    const floor = named(newItem('floor', P([[177, 746], [1099, 749], [1445, 960], [-233, 960]])), 'Pol');
    const back = named(newItem('wall', P([[249, 264], [1097, 267], [1099, 749], [249, 745]])), 'Artqı diywal', 'back');
    back.holes = [
      P([[483, 349], [791, 351], [791, 617], [483, 616]]),
      P([[464, 616], [809, 617], [809, 635], [464, 634]]),
      P([[504, 639], [769, 640], [769, 741], [504, 740]])
    ];
    back.dims.h = 2.7; syncDims(back);
    ceil.dims.w = r2(back.dims.w * 1.03); syncDims(ceil);
    floor.dims.w = r2(back.dims.w * 922 / 850); syncDims(floor);
    const right = named(newItem('wall', P([[1098, 244], [1330, 150], [1330, 890], [1099, 749]])), 'Oń diywal');
    right.dims.h = 2.85; syncDims(right);
    const left = named(newItem('wall', P([[-5, 85], [249, 237], [249, 746], [-5, 902]])), 'Shep diywal');
    left.holes = [P([[-10, 836], [101, 836], [101, 920], [-10, 920]])];
    left.dims.h = 2.85; syncDims(left);
    const pier = named(newItem('wall', P([[-5, 229], [100, 229], [100, 843], [-5, 843]])), 'Kolonna');
    pier.dims.h = 2.5; syncDims(pier);
    const beam = named(newItem('wall', P([[228, 232], [1127, 237], [1127, 268], [228, 265]])), 'Balka', 'beam');
    beam.dims = { w: 4.95, h: 0.2, auto: false, anchor: 'h' };
    const door = named(newItem('door', P([[183, 268], [248, 298], [248, 746], [183, 778]]), 'd:63'), 'Esik');
    S.items.push(ceil, floor, back, right, left, pier, beam, door);
    applyStyle(styleOf(S.style));
    S.sel = back.id; S.hole = -1; S.tab = mat(back.mat).g;
  }

  async function onPhotoFile(f) {
    if (!f || !/^image\//.test(f.type)) { toast('Súwret faylın saylań'); return; }
    busy(+1);
    try {
      const url = URL.createObjectURL(f);
      const img = await loadImg(url);
      URL.revokeObjectURL(url);
      // keep a JPEG of the downscaled photo for the saved project
      const s = Math.min(1, PHOTO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
      snap();
      freeAll();
      S.items = [];
      useImage(c, blob, false);
      const back = addRoom();
      applyStyle(styleOf(S.style));
      S.split = false; S.lines = true;
      select(back.id);
      syncButtons();
      layout(); need(); save();
      toast('Qızıl noqatlardı artqı diywaldıń 4 múyeshine súyreń — pol, potolok hám qaptal diywallar ózi ergesedi', 6000);
    } catch (e) {
      toast('Súwret ashılmadı');
    } finally {
      busy(-1);
    }
  }

  /* ---------------- render ---------------- */
  let raf = 0, dragging = false;
  function need() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() { raf = 0; drawGL(); drawOverlay(); }

  const hex2lin = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };

  const baseU = () => ({
    lay: 0, cell: [1.22, 2.8], texM: [1.22, 2.8], orient: 0, pat: 0, joint: 0, jcol: [0, 0, 0], jw: 0.002,
    slat: [0.04, 0.012, 1], color: [1, 1, 1], crop: [0, 0, 1, 1], off: [0, 0], kind: 0
  });
  function uni(it, m) {
    const L = it.lay;
    const u = Object.assign(baseU(), { orient: L.orient ? 1 : 0, color: m.color ? hex2lin(m.color) : [1, 1, 1], off: [(L.off || 0) / 1000, 0] });
    u.kind = { wall: 0, floor: 1, ceiling: 2, door: 3 }[it.kind];
    if (it.kind === 'wall' && it.role !== 'beam') {
      const t = it.tr || NO_TR, mold = moldRects(it);
      u.trim = [t.pl || 0, t.co || 0, mold.length, t.led ? 1 : 0];
      u.plc = hex2lin(t.plc); u.coc = hex2lin(t.coc); u.moc = hex2lin(t.moc); u.mold = mold;
    }
    if (it.kind === 'ceiling') {
      const c = it.ceil || NO_CEIL;
      u.ceil = [c.spots ? 1.25 : 0, c.two ? 0.5 : 0, c.led ? 1 : 0, 0];
    }
    if (m.custom) u.texM = [m.custom.tw, m.custom.th];
    const t = it.kind === 'door' ? 'image' : L.type;
    if (t === 'panel') {
      u.lay = 1; u.cell = [L.sw / 1000, L.sh / 1000]; u.pat = { same: 0, book: 1, mix: 2 }[L.pat] || 0;
      const j = D.joints.find(j => j.k === L.joint) || D.joints[0];
      if (j.k === 'line') { u.joint = 1; u.jw = 0.0025; } else if (j.c) { u.joint = 2; u.jw = 0.009; u.jcol = hex2lin(j.c); }
    } else if (t === 'slat') {
      u.lay = 2; u.slat = [L.slat / 1000, L.gap / 1000, L.round ? 1 : 0];
    } else if (t === 'plank') {
      u.lay = 3; u.cell = [L.pl / 1000, L.pw / 1000];
    } else if (t === 'tile') {
      u.lay = 4; u.cell = [L.tw / 1000, L.th / 1000]; u.joint = 3; u.jw = L.grout / 1000; u.jcol = hex2lin(L.groutC);
    } else if (t === 'image') {
      u.lay = 5; const c = cropOf(it); u.crop = [c[0], c[1], c[2] - c[0], c[3] - c[1]];
    }
    return u;
  }

  function shadeOf(it) {
    if (it._src) return shadeOf(it._src);   // a styled copy uses the lighting of its original
    const key = JSON.stringify([it.pts, it.holes]);
    const c = it._sh || (it._sh = {});
    if (c.key === key && c.tex) return c.tex;
    const now = performance.now();
    if (dragging && c.tex && now - (c.t || 0) < 140) { need(); return c.tex; }
    c.t = now; c.key = key;
    c.tex = R.shadeTex(c.tex, G.shadeMap(lum.data, lum.w, lum.h, lum.s, it.pts, it.holes), lum.w, lum.h);
    return c.tex;
  }

  function list(items) {
    const out = [], curt = [];
    for (const it of sortedOf(items || S.items)) {
      if (it.hidden || !G.isConvex(it.pts)) continue;
      const m = mat(it.mat);
      const tex = texFor(m, texVariant(it, m));
      if (!m.color && !tex) continue;
      const shade = shadeOf(it);
      out.push({
        pts: it.pts, holes: it.holes, size: [it.dims.w, it.dims.h], lay: uni(it, m), tex,
        shade, light: it.light, bright: it.bright * photo.expo
      });
      if (it.kind === 'wall') curt.push(...curtainDraws(it, shade));
    }
    return out.concat(curt);
  }

  // tulle and curtains in front of a wall's window, hung from the ceiling (or under the cornice) to the floor
  function curtainDraws(it, shade) {
    const cu = it.curt;
    if (!cu || cu.t === 'none') return [];
    const b = winBox(it);
    if (!b) return [];
    const W = it.dims.w, H = it.dims.h, t = it.tr || NO_TR;
    const top = H - (t.co || 0) - 0.005, bot = 0.012;
    const Hq = G.sq2quad(it.pts);
    const part = (x0, x1, color, curt) => {
      x0 = clamp(x0, 0, W); x1 = clamp(x1, 0, W);
      const pts = [[x0, top], [x1, top], [x1, bot], [x0, bot]].map(([x, y]) => { const r = G.app3(Hq, x / W, 1 - y / H); return [r[0], r[1]]; });
      return { pts, holes: [], size: [x1 - x0, top - bot], tex: null, shade, light: 0.55, bright: it.bright * photo.expo, lay: Object.assign(baseU(), { lay: 6, kind: 4, color: hex2lin(color), curt }) };
    };
    const out = [];
    if (cu.t === 'tul' || cu.t === 'ekewi') out.push(part(b[0] - 0.3, b[2] + 0.3, '#f7f5f0', [0.08, 0.62, 1, 0]));
    if (cu.t === 'perde' || cu.t === 'ekewi') {
      out.push(part(b[0] - 0.45, b[0] + 0.2, cu.c, [0.13, 1, 0, 0]));
      out.push(part(b[2] - 0.2, b[2] + 0.45, cu.c, [0.13, 1, 0, 0]));
    }
    return out;
  }

  function drawGL() {
    if (!R || !photo) return;
    R.draw(list(), S.split ? S.splitX * photo.w : 0);
  }

  function freeAll() { for (const it of S.items) if (it._sh) R.free(it._sh.tex); }

  /* ---------------- layout of the stage ---------------- */
  const view = { k: 1, x0: 0, y0: 0, bw: 1, bh: 1 };
  const mobile = () => window.innerWidth < 900;

  function layout() {
    if (!photo) return;
    const W = photo.w, H = photo.h, M = Math.max(W, H);
    let x0 = 0, y0 = 0, x1 = W, y1 = H;
    if (S.lines) {
      const pad = 0.035 * M;
      x0 = -pad; y0 = -pad; x1 = W + pad; y1 = H + pad;
      for (const it of S.items) for (const q of [it.pts, ...it.holes]) for (const [x, y] of q) {
        x0 = Math.min(x0, x - pad * 0.7); y0 = Math.min(y0, y - pad * 0.7);
        x1 = Math.max(x1, x + pad * 0.7); y1 = Math.max(y1, y + pad * 0.7);
      }
      x0 = Math.max(x0, -0.3 * W); y0 = Math.max(y0, -0.3 * H); x1 = Math.min(x1, 1.3 * W); y1 = Math.min(y1, 1.3 * H);
    }
    const bw = x1 - x0, bh = y1 - y0;
    const sw = stage.clientWidth;
    if (mobile()) stage.style.height = Math.round(Math.min(window.innerHeight * 0.58, sw * bh / bw)) + 'px';
    else stage.style.height = '';
    const sh = stage.clientHeight;
    const k = Math.min(sw / bw, sh / bh);
    Object.assign(view, { k, x0, y0, bw, bh });
    Object.assign(board.style, {
      width: bw * k + 'px', height: bh * k + 'px',
      left: (sw - bw * k) / 2 + 'px', top: (sh - bh * k) / 2 + 'px'
    });
    Object.assign(cv.style, { left: -x0 * k + 'px', top: -y0 * k + 'px', width: W * k + 'px', height: H * k + 'px' });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(Math.min(W * k * dpr, W))), ch = Math.max(1, Math.round(cw * H / W));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    ov.setAttribute('viewBox', `${x0} ${y0} ${bw} ${bh}`);
    ov.style.width = bw * k + 'px';
    ov.style.height = bh * k + 'px';
    need();
  }

  /* ---------------- overlay (svg) ---------------- */
  function drawOverlay() {
    if (!photo) { ov.innerHTML = ''; return; }
    const k = view.k, it = cur();
    let h = '';
    if (S.lines) {
      for (const x of sorted()) {
        if (x.id === S.sel) continue;
        h += `<polygon class="q" points="${x.pts.map(p => p.join(',')).join(' ')}"/>`;
      }
      // names: biggest surfaces first, inside the photo, none on top of another
      const placed = [];
      for (const x of sorted().filter(x => x.id !== S.sel && G.isConvex(x.pts)).sort((a, b) => Math.abs(shoelace(b.pts)) - Math.abs(shoelace(a.pts)))) {
        const t = nameOf(x), w = (t.length * 7.4 + 8) / k, hh = 16 / k;
        const c = fromUV(x, 0.5, 0.5);
        c[0] = clamp(c[0], view.x0 + w / 2, view.x0 + view.bw - w / 2);
        c[1] = clamp(c[1], view.y0 + hh, view.y0 + view.bh - hh);
        if (!inQuad(x.pts, c) || placed.some(r => Math.abs(r[0] - c[0]) < (r[2] + w) / 2 && Math.abs(r[1] - c[1]) < hh)) continue;
        placed.push([c[0], c[1], w]);
        h += `<text class="lb" x="${c[0]}" y="${c[1]}" font-size="${12.5 / k}" stroke-width="${2.6 / k}">${esc(t)}</text>`;
      }
      if (it) {
        if (drag && drag.t === 'pt') {
          const q = drag.hi >= 0 ? it.holes[drag.hi] : it.pts;
          for (let i = 0; i < 4; i++) {
            const a = q[i], b = q[(i + 1) % 4];
            h += `<line class="gd" x1="${a[0] + (a[0] - b[0]) * 20}" y1="${a[1] + (a[1] - b[1]) * 20}" x2="${b[0] + (b[0] - a[0]) * 20}" y2="${b[1] + (b[1] - a[1]) * 20}"/>`;
          }
        }
        h += `<polygon class="q sel${G.isConvex(it.pts) ? '' : ' bad'}" points="${it.pts.map(p => p.join(',')).join(' ')}"/>`;
        it.holes.forEach((q, i) => {
          h += `<polygon class="hl${i === S.hole ? ' on' : ''}" points="${q.map(p => p.join(',')).join(' ')}"/>`;
        });
        it.holes.forEach((q, i) => q.forEach(p => {
          h += `<circle class="hh${i === S.hole ? ' on' : ''}" cx="${p[0]}" cy="${p[1]}" r="${6.5 / k}" stroke-width="${2 / k}"/>`;
        }));
        it.pts.forEach((p, i) => {
          h += `<circle class="h" cx="${p[0]}" cy="${p[1]}" r="${9 / k}" stroke-width="${2.5 / k}"/>`;
          h += `<text class="hn" x="${p[0]}" y="${p[1]}" font-size="${10 / k}">${i + 1}</text>`;
        });
      }
    }
    if (S.split) {
      const X = S.splitX * photo.w;
      h += `<line class="sp" x1="${X}" y1="0" x2="${X}" y2="${photo.h}"/>`;
      h += `<circle class="spk" cx="${X}" cy="${photo.h / 2}" r="${15 / k}" stroke-width="${2 / k}"/>`;
      h += `<path class="spa" d="M${X - 8 / k} ${photo.h / 2}l${4 / k} ${-4 / k}v${8 / k}zM${X + 8 / k} ${photo.h / 2}l${-4 / k} ${-4 / k}v${8 / k}z"/>`;
      h += `<text class="spt" x="${X - 10 / k}" y="${12 / k + 14 / k}" font-size="${12 / k}" text-anchor="end" stroke-width="${3 / k}">ALDÍN</text>`;
      h += `<text class="spt" x="${X + 10 / k}" y="${12 / k + 14 / k}" font-size="${12 / k}" text-anchor="start" stroke-width="${3 / k}">KEYIN</text>`;
    }
    ov.innerHTML = h;
  }

  /* ---------------- pointer: drag corners, move surfaces ---------------- */
  let drag = null;
  function imgPt(e) {
    const r = board.getBoundingClientRect();
    return [(e.clientX - r.left) / view.k + view.x0, (e.clientY - r.top) / view.k + view.y0];
  }

  board.addEventListener('pointerdown', e => {
    if (!photo || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = imgPt(e), tol = (e.pointerType === 'mouse' ? 12 : 24) / view.k;
    let d = null, it = cur();
    if (S.split && Math.abs(p[0] - S.splitX * photo.w) < tol * 1.3) d = { t: 'split' };
    if (!d && it && S.lines) {
      let bd = tol;
      it.holes.forEach((q, hi) => q.forEach((pt, i) => { const dd = dist(pt, p) * 1.15; if (dd < bd) { bd = dd; d = { t: 'pt', hi, i }; } }));
      it.pts.forEach((pt, i) => { const dd = dist(pt, p); if (dd < bd) { bd = dd; d = { t: 'pt', hi: -1, i }; } });
      if (d) S.hole = d.hi;
    }
    if (!d && it) {
      const hi = it.holes.findIndex(q => inQuad(q, p));
      if (hi >= 0) { if (S.hole !== hi) { S.hole = hi; renderSide(); } d = { t: 'move', hi }; }
    }
    if (!d) {
      const hit = sorted().reverse().find(x => !x.hidden && inQuad(x.pts, p));
      if (hit) {
        if (!it || hit.id !== it.id) select(hit.id);
        else if (S.hole !== -1) { S.hole = -1; renderSide(); }
        d = { t: 'move', hi: -1 };
      }
    }
    if (!d) return;
    it = cur();
    e.preventDefault();
    try { board.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    d.start = p; d.sx = e.clientX; d.sy = e.clientY; d.moved = false;
    d.before = ser();
    if (it) d.orig = JSON.parse(JSON.stringify({ pts: it.pts, holes: it.holes }));
    if (it && it.room != null && d.t === 'move' && d.hi < 0) {
      d.group = S.items.filter(x => x.room === it.room).map(x => ({ x, pts: x.pts.map(q => q.slice()), holes: x.holes.map(q => q.map(r => r.slice())) }));
    }
    drag = d;
    if (d.t === 'pt') { dragging = true; showLoupe(e, p); }
    need();
  });

  board.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = imgPt(e), it = cur();
    if (drag.t === 'split') {
      S.splitX = clamp(p[0] / photo.w, 0, 1);
      need();
      return;
    }
    if (!it) return;
    if (!drag.moved) {
      const th = drag.t === 'pt' ? 1 : 7;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < th) return;
      drag.moved = true; dragging = true;
      pushHist(drag.before);
    }
    const bx0 = view.x0, by0 = view.y0, bx1 = view.x0 + view.bw, by1 = view.y0 + view.bh;
    if (drag.t === 'pt') {
      const q = drag.hi >= 0 ? it.holes[drag.hi] : it.pts;
      const o = (drag.hi >= 0 ? drag.orig.holes[drag.hi] : drag.orig.pts)[drag.i];
      q[drag.i] = [clamp(o[0] + p[0] - drag.start[0], bx0, bx1), clamp(o[1] + p[1] - drag.start[1], by0, by1)];
      if (drag.hi < 0 && it.room != null && it.keys) moveRoomPt(it, drag.i, q[drag.i]);
      showLoupe(e, q[drag.i]);
    } else if (drag.group) {
      // a room moves as one piece
      const dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
      const mv = q => q.map(([x, y]) => [x + dx, y + dy]);
      for (const g of drag.group) { g.x.pts = mv(g.pts); g.x.holes = g.holes.map(mv); }
    } else {
      let dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
      const src = drag.hi >= 0 ? [drag.orig.holes[drag.hi]] : [drag.orig.pts, ...drag.orig.holes];
      for (const q of src) for (const [x, y] of q) { dx = clamp(dx, bx0 - x, bx1 - x); dy = clamp(dy, by0 - y, by1 - y); }
      const mv = q => q.map(([x, y]) => [x + dx, y + dy]);
      if (drag.hi >= 0) it.holes[drag.hi] = mv(drag.orig.holes[drag.hi]);
      else { it.pts = mv(drag.orig.pts); it.holes = drag.orig.holes.map(mv); }
    }
    if (drag.hi < 0) syncDims(it);
    need();
  });

  function endDrag() {
    if (!drag) return;
    const d = drag;
    drag = null; dragging = false;
    loupe.hidden = true;
    if (d.moved && d.t !== 'split') { layout(); refreshInfo(); save(); }
    if (d.t === 'split') save();
    need();
  }
  board.addEventListener('pointerup', endDrag);
  board.addEventListener('pointercancel', endDrag);
  board.addEventListener('lostpointercapture', endDrag);

  // magnifier while a corner is dragged: a finger hides the point
  function showLoupe(e, p) {
    const Lc = loupe.width, z = 3.2;
    const src = Lc / (z * view.k * (Math.min(window.devicePixelRatio || 1, 2)));
    const sx = p[0] - src / 2, sy = p[1] - src / 2;
    const x = loupe.getContext('2d');
    x.fillStyle = '#222';
    x.fillRect(0, 0, Lc, Lc);
    // clip the source rect to the photo (Safari draws nothing for out-of-range rects)
    const cx0 = clamp(sx, 0, photo.w), cy0 = clamp(sy, 0, photo.h), cx1 = clamp(sx + src, 0, photo.w), cy1 = clamp(sy + src, 0, photo.h);
    const f = Lc / src;
    if (cx1 > cx0 && cy1 > cy0) x.drawImage(photo.cv, cx0, cy0, cx1 - cx0, cy1 - cy0, (cx0 - sx) * f, (cy0 - sy) * f, (cx1 - cx0) * f, (cy1 - cy0) * f);
    const it = cur();
    const q = drag && drag.hi >= 0 ? it.holes[drag.hi] : it.pts;
    x.strokeStyle = '#ff4b3a'; x.lineWidth = 2.5;
    x.beginPath();
    q.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((a - sx) * f, (b - sy) * f));
    x.closePath(); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(Lc / 2, Lc / 2 - 16); x.lineTo(Lc / 2, Lc / 2 + 16); x.moveTo(Lc / 2 - 16, Lc / 2); x.lineTo(Lc / 2 + 16, Lc / 2); x.stroke();
    const sr = stage.getBoundingClientRect();
    const left = e.clientX - sr.left < sr.width / 2;
    loupe.style.left = left ? 'auto' : '10px';
    loupe.style.right = left ? '10px' : 'auto';
    loupe.hidden = false;
  }

  /* ---------------- selection & actions ---------------- */
  function select(id) {
    S.sel = id; S.hole = -1;
    const it = cur();
    if (it && it.kind !== 'door') {
      const g = mat(it.mat).g;
      S.tab = g === 'door' ? 'mramor' : g;
    }
    renderSide(); need();
  }

  function addItem(kind) {
    if (!photo) return;
    snap();
    const w = photo.w, h = photo.h;
    const n = S.items.filter(x => x.kind === kind).length * 0.03;
    const Q = {
      wall: [[0.25 + n, 0.2 + n], [0.75 + n, 0.2 + n], [0.75 + n, 0.75 + n], [0.25 + n, 0.75 + n]],
      floor: [[0.25, 0.72], [0.75, 0.72], [0.97, 0.98], [0.03, 0.98]],
      ceiling: [[0.03, 0.02], [0.97, 0.02], [0.75, 0.26], [0.25, 0.26]],
      door: [[0.43 + n, 0.3], [0.57 + n, 0.3], [0.57 + n, 0.8], [0.43 + n, 0.8]]
    }[kind];
    const it = newItem(kind, Q.map(([x, y]) => [x * w, y * h]));
    S.lines = true; S.split = false; syncButtons();
    if (kind === 'floor') { const wall = S.items.find(x => x.kind === 'wall'); if (wall) { it.dims.w = wall.dims.w; syncDims(it); } }
    S.items.push(it);
    select(it.id);
    layout(); save();
    toast({ wall: 'Qızıl noqatlardı diywaldıń 4 múyeshine súyreń', floor: 'Noqatlardı poldıń múyeshlerine qoyıń (súwretten tısqa shıǵıwı múmkin)', ceiling: 'Noqatlardı potoloktıń múyeshlerine qoyıń', door: 'Noqatlardı esik ornınıń 4 múyeshine qoyıń, keyin esikti saylań' }[kind], 4200);
  }

  function addHole() {
    const it = cur();
    if (!it) return;
    if (it.holes.length >= 8) { toast('Bir betke 8 teshikten artıq bolmaydı'); return; }
    snap();
    const n = it.holes.length * 0.05;
    it.holes.push([[0.38 + n, 0.3 + n], [0.62 + n, 0.3 + n], [0.62 + n, 0.62 + n], [0.38 + n, 0.62 + n]].map(([u, v]) => fromUV(it, u, v)));
    S.hole = it.holes.length - 1;
    if (!S.lines) { S.lines = true; S.split = false; syncButtons(); layout(); }
    renderSide(); need(); save();
    toast('Teshiktiń noqatların ayna (esik, radiator) múyeshlerine súyreń', 3800);
  }

  function delItem() {
    const it = cur();
    if (!it) return;
    snap();
    if (it._sh) R.free(it._sh.tex);
    S.items = S.items.filter(x => x !== it);
    S.sel = null; S.hole = -1;
    layout(); renderSide(); need(); save();
  }

  function dupItem() {
    const it = cur();
    if (!it) return;
    snap();
    const c = JSON.parse(ser1(it));
    c.id = S.uid++;
    ['room', 'keys', 'role', 'rman'].forEach(k => delete c[k]);
    if (c.name) c.name += ' (kóshirme)';
    const dx = photo.w * 0.03;
    c.pts = c.pts.map(([x, y]) => [x + dx, y + dx]);
    c.holes = c.holes.map(q => q.map(([x, y]) => [x + dx, y + dx]));
    S.items.push(c);
    select(c.id); layout(); save();
  }

  function setMat(key) {
    const it = cur();
    if (!it) return;
    snap();
    const prev = mat(it.mat), m = mat(key);
    it.mat = key;
    if (m.pat) it.lay.pat = m.pat;
    if (m.joint) it.lay.joint = m.joint;
    else if (prev.joint && it.lay.joint === prev.joint) it.lay.joint = 'line';
    if (it.kind === 'floor') {
      if (m.g === 'agash') it.lay.type = 'plank';
      else if ((m.g === 'mramor' || m.g === 'tas') && it.lay.type === 'plank') it.lay.type = 'tile';
      else if (m.g === 'ren' && it.lay.type === 'plank') it.lay.type = 'paint';
    }
    if (m.door) it.crop = null;
    renderSide(); need(); save();
  }

  /* ---------------- ready designs (styles) ---------------- */
  const styleOf = k => D.styles.find(x => x.k === k) || D.styles[0];
  function applySpec(it, sp) {
    it.mat = sp.mat[0] === '#' ? 'c:' + sp.mat : sp.mat;
    const m = mat(it.mat), L = it.lay;
    L.type = sp.type || 'panel';
    L.pat = m.pat || 'book';
    L.joint = sp.joint || m.joint || 'line';
    L.orient = sp.orient || 0;
    L.off = 0;
    if (L.type === 'panel') { L.sw = 1220; L.sh = 2800; }
    if (sp.slat) { L.slat = sp.slat; L.gap = sp.gap; L.round = sp.round; }
    if (L.type === 'tile') { L.tw = sp.tw || 600; L.th = sp.th || 600; }
  }
  // the main wall: the room's back wall, otherwise the biggest wall in the photo
  function accentOf(items) {
    const walls = items.filter(x => x.kind === 'wall' && x.role !== 'beam' && !x.hidden);
    return walls.find(x => x.role === 'back') || walls.sort((a, b) => Math.abs(shoelace(b.pts)) - Math.abs(shoelace(a.pts)))[0];
  }
  function applyStyle(st, items) {
    items = items || S.items;
    const accent = accentOf(items);
    for (const it of items) {
      if (it.kind === 'door') { it.mat = 'd:' + st.door; it.crop = null; continue; }
      fix(it);
      if (it.kind === 'wall') {
        if (it.role === 'beam') { applySpec(it, st.beam); continue; }
        const sp = it === accent ? st.accent : st.wall;
        applySpec(it, sp);
        it.tr = Object.assign({}, NO_TR, st.trim, { mold: sp.mold ? 1 : 0 });
        it.curt = Object.assign({}, NO_CURT, st.curt);
      } else if (it.kind === 'floor') applySpec(it, st.floor);
      else if (it.kind === 'ceiling') {
        applySpec(it, st.ceiling);
        it.ceil = { spots: st.ceiling.spots || 0, two: st.ceiling.two || 0, led: st.ceiling.led || 0 };
      }
    }
    if (items === S.items) S.style = st.k;
  }
  function useStyle(k) {
    snap();
    applyStyle(styleOf(k));
    const it = cur();
    if (it && it.kind !== 'door') S.tab = mat(it.mat).g === 'door' ? 'mramor' : mat(it.mat).g;
    renderSide(); need(); save();
  }
  // copies of the surfaces with a style applied; the lighting comes from the originals
  function styledItems(st) {
    const items = S.items.map(it => Object.assign(JSON.parse(ser1(it)), { _src: it }));
    applyStyle(st, items);
    return items;
  }
  function renderItems(items, W, H) {
    const ow = cv.width, oh = cv.height;
    cv.width = W; cv.height = H;
    R.draw(list(items), 0);
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    out.getContext('2d').drawImage(cv, 0, 0);
    cv.width = ow; cv.height = oh;
    need();
    return out;
  }
  const allStyled = () => D.styles.map(st => [st, styledItems(st)]);
  const readyAll = sets => texReady([].concat(...sets.map(x => x[1])));

  // small pictures of the client's own room in every style
  let prevKey = '', prevUrls = {}, prevT = 0, prevBusy = false;
  const geomKey = () => photo ? photo.n + JSON.stringify(S.items.map(x => [x.kind, x.role, x.pts, x.holes, x.dims, x.hidden ? 1 : 0, x.light, x.bright])) : '';
  function schedulePreviews() { clearTimeout(prevT); prevT = setTimeout(makePreviews, 900); }
  async function makePreviews() {
    if (!R || !photo) return;
    if (prevBusy || dragging) { schedulePreviews(); return; }
    const key = geomKey();
    if (key === prevKey) return;
    prevBusy = true;
    try {
      const sets = allStyled();
      await readyAll(sets);
      if (key !== geomKey()) { schedulePreviews(); return; }
      const tw = 360, th = Math.round(tw * photo.h / photo.w), urls = {};
      for (const [st, items] of sets) urls[st.k] = renderItems(items, tw, th).toDataURL('image/jpeg', 0.8);
      prevKey = key; prevUrls = urls;
      side.querySelectorAll('[data-style]').forEach(b => { const u = urls[b.dataset.style], i = b.querySelector('.sti'); if (u && i) i.innerHTML = `<img src="${u}" alt="">`; });
    } finally {
      prevBusy = false;
    }
  }

  /* ---------------- undo & save ---------------- */
  const hist = [];
  const strip = (k, v) => (k && k[0] === '_') ? undefined : v;
  const ser1 = it => JSON.stringify(it, strip);
  const ser = () => JSON.stringify({ items: S.items, sel: S.sel }, strip);
  function pushHist(s) { hist.push(s); if (hist.length > 60) hist.shift(); $('#bUndo').disabled = false; }
  function snap() { pushHist(ser()); }
  let lastSoft = 0;
  function snapSoft() { const n = Date.now(); if (n - lastSoft > 1000) snap(); lastSoft = n; }
  function undo() {
    const s = hist.pop();
    $('#bUndo').disabled = !hist.length;
    if (!s) return;
    const o = JSON.parse(s);
    freeAll();
    S.items = o.items.map(fix); S.sel = o.sel; S.hole = -1;
    if (S.items.some(x => x.id >= S.uid)) S.uid = Math.max(...S.items.map(x => x.id)) + 1;
    layout(); renderSide(); need(); save();
  }

  const DB = (() => {
    let p = null;
    const open = () => p || (p = new Promise((res, rej) => {
      const r = indexedDB.open('neo-dizayn', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    const run = (mode, fn) => open().then(db => new Promise((res, rej) => {
      const t = db.transaction('kv', mode), q = fn(t.objectStore('kv'));
      t.oncomplete = () => res(q.result);
      t.onerror = () => rej(t.error);
    }));
    return { get: k => run('readonly', s => s.get(k)), set: (k, v) => run('readwrite', s => s.put(v, k)) };
  })();

  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const o = {
        v: 2, items: JSON.parse(ser()).items, sel: S.sel, prices: S.prices, help: S.help, uid: S.uid, splitX: S.splitX, style: S.style,
        photo: photo && !photo.sample ? photo.blob : null,
        custom: S.custom.map(c => ({ id: c.id, name: c.name, tw: c.tw, th: c.th, blob: c.blob }))
      };
      DB.set('project', o).catch(() => {});
    }, 600);
    schedulePreviews();
  }

  async function restore() {
    let o = null;
    try { o = await DB.get('project'); } catch (_) { o = null; }
    if (!o || !o.items) return false;
    if (!o.photo && (o.v || 1) < 2) return false;   // the old sample room: open the new, complete one
    S.custom = (o.custom || []).map(c => Object.assign({}, c, { url: URL.createObjectURL(c.blob) }));
    S.prices = o.prices || {};
    S.help = o.help !== false;
    S.splitX = o.splitX || 0.5;
    if (o.photo) {
      const url = URL.createObjectURL(o.photo);
      try { useImage(await loadImg(url), o.photo, false); } finally { URL.revokeObjectURL(url); }
    } else {
      await loadSample(false);
    }
    S.items = o.items.map(fix);
    S.style = o.style || S.style;
    S.uid = Math.max(o.uid || 1, ...S.items.map(x => x.id + 1));
    S.sel = o.sel != null && S.items.some(x => x.id === o.sel) ? o.sel : null;
    const it = cur();
    if (it) { const g = mat(it.mat).g; S.tab = g === 'door' ? 'mramor' : g; }
    return true;
  }

  /* ---------------- estimate ---------------- */
  function estimate(it) {
    const m = mat(it.mat), L = it.lay;
    if (it.kind === 'door') return { qty: 1, unit: 'dana', what: 'Esik ' + m.t, key: it.mat + '|dana', area: 0 };
    const area = areaOf(it), A = area * 1.1;
    const e = { area, what: m.t };
    if (L.type === 'panel') {
      Object.assign(e, { qty: Math.ceil(A / (L.sw * L.sh / 1e6)), unit: 'list', size: `${L.sw}×${L.sh} mm` });
      const j = D.joints.find(j => j.k === L.joint);
      if (j && j.c) {
        const across = (L.orient ? it.dims.h : it.dims.w), along = (L.orient ? it.dims.w : it.dims.h);
        const seams = Math.max(0, Math.ceil(across / (L.sw / 1000) - 0.02) - 1);
        e.prof = seams * Math.ceil(along / 3 - 0.02);
        e.profT = j.t;
      }
    } else if (L.type === 'slat') {
      Object.assign(e, { qty: Math.ceil(A / (L.ssw * L.ssh / 1e6)), unit: 'dana', size: `${L.ssw}×${L.ssh} mm` });
    } else if (L.type === 'plank') {
      Object.assign(e, { qty: Math.ceil(A * 10) / 10, unit: 'm²', size: `${L.pl}×${L.pw} mm` });
    } else if (L.type === 'tile') {
      Object.assign(e, { qty: Math.ceil(A / (L.tw * L.th / 1e6)), unit: 'dana', size: `${L.tw}×${L.th} mm` });
    } else {
      Object.assign(e, { qty: Math.ceil(area * 10) / 10, unit: 'm²', size: '' });
    }
    e.key = it.mat + '|' + e.unit + '|' + (e.size || '');
    return e;
  }
  const qtyT = e => (e.unit === 'm²' || e.unit === 'm' ? num(e.qty) : e.qty) + ' ' + e.unit;
  const costOf = e => (S.prices[e.key] || 0) * e.qty;
  const up = v => Math.ceil(v * 10) / 10;
  function spotCount(W, H, c) {
    if (c.two) { const n = [W - 0.5, H - 0.5].map(v => Math.max(1, Math.round(v / 1.25))); return 2 * (n[0] + n[1]); }
    return Math.max(1, Math.round(W / 1.25)) * Math.max(1, Math.round(H / 1.25));
  }
  // plintus, karniz, molding, LED, spot shıralar
  function extras(it) {
    const out = [];
    if (it.kind === 'wall' && it.role !== 'beam') {
      const t = it.tr || NO_TR, W = it.dims.w;
      if (t.pl) out.push({ what: 'Plintus', qty: up(W), unit: 'm', key: 'x:pl|m' });
      if (t.co) out.push({ what: 'Karniz', qty: up(W), unit: 'm', key: 'x:co|m' });
      const L = moldRects(it).reduce((a, r) => a + 2 * (r[2] - r[0] + r[3] - r[1]), 0);
      if (L) out.push({ what: 'Molding', qty: up(L * 1.05), unit: 'm', key: 'x:mo|m' });
      if (t.led) out.push({ what: 'LED lenta', qty: up(W), unit: 'm', key: 'x:led|m' });
    } else if (it.kind === 'ceiling') {
      const c = it.ceil || NO_CEIL, W = it.dims.w, H = it.dims.h, e = c.two ? 0.5 : 0;
      if (c.spots) out.push({ what: 'Spot shıra', qty: spotCount(W, H, c), unit: 'dana', key: 'x:spot|dana' });
      if (c.led) out.push({ what: 'LED lenta', qty: up(2 * (W + H - 4 * e)), unit: 'm', key: 'x:led|m' });
    }
    return out;
  }
  const priceIn = (e, p) => `<label class="price">1 ${esc(e.unit)} baxası <span class="pin"><input type="number" inputmode="numeric" min="0" step="1000" data-price="${esc(e.key)}" value="${p}" placeholder="0"> swm</span></label>`;
  // everything the room needs, extras summed over all surfaces
  function allRows() {
    const rows = [], ex = new Map();
    for (const it of sorted()) {
      if (it.hidden) continue;
      rows.push([it, estimate(it)]);
      for (const x of extras(it)) {
        const o = ex.get(x.key);
        if (o) o.qty = up(o.qty + x.qty); else ex.set(x.key, Object.assign({}, x));
      }
    }
    return { rows, ex: [...ex.values()] };
  }

  function esapHtml(it) {
    const e = estimate(it), p = S.prices[e.key] || '';
    return `<h4>Esap</h4>
      ${it.kind === 'door' ? '' : `<div class="kv"><span>Maydanı (teshiklersiz)</span><b>${num(e.area)} m²</b></div>`}
      <div class="kv"><span>Kerek${it.kind === 'door' ? '' : ' (+10% zapas)'}</span><b>${esc(qtyT(e))}${e.size ? ` <small>${esc(e.size)}</small>` : ''}</b></div>
      ${e.prof ? `<div class="kv"><span>${esc(e.profT)}, 3 m</span><b>${e.prof} dana</b></div>` : ''}
      ${priceIn(e, p)}
      ${extras(it).map(x => `<div class="kv"><span>${esc(x.what)}</span><b>${esc(qtyT(x))}</b></div>${priceIn(x, S.prices[x.key] || '')}`).join('')}
      ${(() => { const t = costOf(e) + extras(it).reduce((a, x) => a + costOf(x), 0); return t ? `<div class="kv tot"><span>Jámi</span><b>${money(t)}</b></div>` : ''; })()}`;
  }

  function summaryText() {
    const lines = ['Neo Doors — dizayn esabı' + (S.style ? ` (${styleOf(S.style).t})` : '')];
    let tot = 0;
    const { rows, ex } = allRows();
    for (const [it, e] of rows) {
      const c = costOf(e);
      tot += c;
      lines.push(`• ${nameOf(it)}: ${e.what}${it.kind === 'door' ? '' : ` (${LAYS.find(l => l.k === it.lay.type).t.toLowerCase()})`} — ${qtyT(e)}${e.size ? ' ' + e.size : ''}${e.prof ? `, ${e.profT.toLowerCase()} ${e.prof} dana` : ''}${c ? ' — ' + money(c) : ''}`);
    }
    for (const x of ex) {
      const c = costOf(x);
      tot += c;
      lines.push(`• ${x.what} — ${qtyT(x)}${c ? ' — ' + money(c) : ''}`);
    }
    if (tot) lines.push('Jámi: ' + money(tot));
    lines.push('', 'Neo Doors, ' + (SHOP.city || 'Nókis') + ': ' + SHOP.phone[0]);
    return lines.join('\n');
  }

  /* ---------------- side panel ---------------- */
  function rng(label, k, v, min, max, unit) {
    return `<label class="rng"><span>${label} <b data-out="${k}">${Math.round(v)}${unit || ''}</b></span><input type="range" min="${min}" max="${max}" step="1" value="${Math.round(v)}" data-k="${k}"${unit === '%' ? ' data-pct' : ''}></label>`;
  }
  const seg = (k, opts, v) => `<div class="seg">${opts.map(([val, t]) => `<button type="button" data-set="${k}" data-v='${JSON.stringify(val)}' class="${String(val) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  function sizeSel(sizes, kw, kh, L, label) {
    const cur = `${L[kw]}x${L[kh]}`;
    const known = sizes.some(([a, b]) => `${a}x${b}` === cur);
    return `<label class="fld">${label}<select data-size="${kw},${kh}">
      ${sizes.map(([a, b]) => `<option value="${a}x${b}"${`${a}x${b}` === cur ? ' selected' : ''}>${a} × ${b} mm</option>`).join('')}
      <option value="custom"${known ? '' : ' selected'}>Basqa ólshem…</option></select></label>
      <div class="row2${known ? ' hide' : ''}" data-custom="${kw}">
        <label class="fld">Eni, mm<input type="number" min="20" max="5000" value="${L[kw]}" data-k="lay.${kw}"></label>
        <label class="fld">Uzınlıǵı, mm<input type="number" min="20" max="6000" value="${L[kh]}" data-k="lay.${kh}"></label>
      </div>`;
  }

  function helpCard() {
    return `<div class="card help">
      <h3>Qalay paydalanıw kerek</h3>
      <ol>
        <li><b>Súwret</b> — bólmeniń súwretin júkleń yamasa telefonda túsiriń (artqı diywalǵa qarap, bólme tolıq kórinsin).</li>
        <li>Qızıl noqatlardı <b>artqı diywaldıń</b> 4 múyeshine súyreń — pol, potolok hám qaptal diywallar ózi ergesedi. Keyin olardıń sırtqı noqatların potolok hám pol sızıqlarına qoyıń.</li>
        <li>Ayna, radiator ornın <b>«+ Teshik»</b> penen belgileń — ol jerge panel túspeydi, aynaǵa perde iledi.</li>
        <li><b>Tayın dizaynlar</b>dan birin saylań — bólme tolıq ózgeredi: panel, pol, potolok shıraları, plintus, karniz, perde, esik.</li>
        <li>Hár betti bólek ózgertiw ushın onı basıń. <b>Saqlaw</b> — súwretti klientke jiberiń.</li>
      </ol>
      <div class="btnrow"><button class="btn sm red" type="button" data-act="helpOff">Túsinikli</button><button class="btn sm line" type="button" data-act="sample">Úlgi bólmeni ashıw</button></div>
    </div>`;
  }

  function stylesCard() {
    return `<div class="card" id="stCard"><h4>Tayın dizaynlar</h4>
      <div class="stl">${D.styles.map(st => `<button type="button" class="stb${S.style === st.k ? ' on' : ''}" data-style="${st.k}">
        <span class="sti">${prevUrls[st.k] ? `<img src="${prevUrls[st.k]}" alt="">` : `<i style="background:linear-gradient(100deg,${st.sw[0]} 0 45%,${st.sw[1]} 45% 70%,${st.sw[2]} 70%)"></i>`}</span><span>${esc(st.t)}</span></button>`).join('')}</div>
      <p class="muted">Bir basıwda barlıq diywal, pol, potolok, esik hám perde ózgeredi. Keyin hár betti bólek ózgertiwge boladı.</p>
      <div class="btnrow"><button type="button" class="btn sm line" data-act="gallery">${IC.grid} Barlıq dizaynlar bir súwrette</button></div></div>`;
  }

  const dots = (k, v, colors) => `<div class="dots">${colors.map(([c, n]) => `<button type="button" class="dot${v === c ? ' on' : ''}" style="--c:${c}" data-set="${k}" data-v='"${c}"' title="${n}" aria-label="${n}"></button>`).join('')}
    <label class="dot cust${colors.some(([c]) => c === v) ? '' : ' on'}" title="Basqa reń" style="--c:${v}"><input type="color" value="${v}" data-k="${k}" aria-label="Basqa reń"></label></div>`;

  function trimCard(it) {
    if (it.role === 'beam') return '';
    const t = it.tr || NO_TR, C = D.trimColors;
    return `<div class="card"><h4>Bezew</h4>
      <div class="fld">Plintus${seg('tr.pl', [[0, 'Joq'], [0.06, '6 sm'], [0.08, '8 sm'], [0.1, '10 sm'], [0.12, '12 sm']], t.pl)}</div>${t.pl ? dots('tr.plc', t.plc, C) : ''}
      <div class="fld">Karniz (potolok astında)${seg('tr.co', [[0, 'Joq'], [0.06, '6 sm'], [0.1, '10 sm'], [0.15, '15 sm']], t.co)}</div>${t.co ? dots('tr.coc', t.coc, C) : ''}
      <div class="fld">Molding (diywaldaǵı ramkalar)${seg('tr.mold', [[0, 'Joq'], [1, 'Bar']], t.mold)}</div>${t.mold ? dots('tr.moc', t.moc, C) : ''}
      <div class="fld">Diywal ústindegi podsvetka${seg('tr.led', [[0, 'Joq'], [1, 'Bar']], t.led)}</div></div>`;
  }

  function curtCard(it) {
    if (it.role === 'beam') return '';
    const c = it.curt || NO_CURT;
    if (!winBox(it)) return `<div class="card"><h4>Perde</h4><p class="muted">Ayna ornın «+ Teshik» penen belgileseńiz, oǵan tyul hám perde iledi.</p></div>`;
    return `<div class="card"><h4>Perde</h4>
      ${seg('curt.t', [['none', 'Joq'], ['tul', 'Tyul'], ['perde', 'Perde'], ['ekewi', 'Ekewi']], c.t)}
      ${c.t === 'perde' || c.t === 'ekewi' ? dots('curt.c', c.c, D.curtColors) : ''}</div>`;
  }

  function ceilCard(it) {
    const c = it.ceil || NO_CEIL;
    return `<div class="card"><h4>Jaqtılandırıw</h4>
      <div class="fld">Spot shıralar${seg('ceil.spots', [[0, 'Joq'], [1, 'Bar']], c.spots)}</div>
      <div class="fld">Eki qabatlı potolok${seg('ceil.two', [[0, 'Joq'], [1, 'Bar']], c.two)}</div>
      <div class="fld">LED podsvetka${seg('ceil.led', [[0, 'Joq'], [1, 'Bar']], c.led)}</div></div>`;
  }

  function listCard() {
    const items = sorted();
    return `<div class="card">
      <div class="chips">${items.map(x => `<button type="button" class="chip${x.id === S.sel ? ' on' : ''}${x.hidden ? ' off' : ''}" data-sel="${x.id}">${IC[x.kind]}<span>${esc(nameOf(x))}</span></button>`).join('')}
      ${items.length ? '' : '<p class="muted">Joqarıdaǵı «Diywal», «Pol», «Potolok» yamasa «Esik» túymesin basıń.</p>'}</div>
    </div>`;
  }

  function swatches(it) {
    const g = S.tab || 'mramor';
    if (g === 'oz') {
      return `<div class="sw">${S.custom.map(c => `<button type="button" class="swb${it.mat === 'u:' + c.id ? ' on' : ''}" data-mat="u:${c.id}"><img src="${c.url}" alt=""><span>${esc(c.name)}</span></button>`).join('')}
        <label class="swb add"><input type="file" accept="image/*" id="fTex" hidden><i>${IC.plus}</i><span>Panel súwretin qosıw</span></label></div>
        <p class="muted">Satıwshıdan alǵan panel súwretin (tolıq list) júkleń.</p>
        ${S.custom.some(c => it.mat === 'u:' + c.id) ? (() => {
          const c = S.custom.find(c => it.mat === 'u:' + c.id);
          return `<div class="row2"><label class="fld">Súwret eni, mm<input type="number" min="50" max="5000" value="${Math.round(c.tw * 1000)}" data-ctex="tw"></label>
          <label class="fld">Súwret biyikligi, mm<input type="number" min="50" max="6000" value="${Math.round(c.th * 1000)}" data-ctex="th"></label></div>
          <button type="button" class="btn sm line" data-act="delTex">${IC.trash} Bul súwretti óshiriw</button>`;
        })() : ''}`;
    }
    const ms = D.mats.filter(m => m.g === g);
    let h = `<div class="sw">${ms.map(m => `<button type="button" class="swb${it.mat === m.id ? ' on' : ''}" data-mat="${m.id}">${m.color ? `<i style="background:${m.color}"></i>` : `<img src="tex/m/${m.id}.jpg" alt="" loading="lazy">`}<span>${esc(m.t)}</span></button>`).join('')}`;
    if (g === 'ren') {
      const own = it.mat.startsWith('c:') ? it.mat.slice(2) : '#b9a48c';
      h += `<label class="swb${it.mat.startsWith('c:') ? ' on' : ''}"><input type="color" value="${own}" data-color><i style="background:${own}"></i><span>Basqa reń</span></label>`;
    }
    return h + '</div>';
  }

  function layCard(it) {
    const L = it.lay;
    let h = `<div class="card"><h4>Ornatıw usılı</h4>${seg('lay.type', LAYS.map(l => [l.k, l.t]), L.type)}`;
    if (L.type === 'panel') {
      h += sizeSel(D.panelSizes, 'sw', 'sh', L, 'Panel (list) ólshemi');
      h += `<div class="fld">Baǵıtı${seg('lay.orient', [[0, 'Tik'], [1, 'Jatıq']], L.orient)}</div>`;
      h += `<div class="fld">Súwreti${seg('lay.pat', [['book', 'Kitap usılı'], ['mix', 'Aralas'], ['same', 'Birdey']], L.pat)}</div>`;
      h += `<label class="fld">Listler arası<select data-k="lay.joint">${D.joints.map(j => `<option value="${j.k}"${j.k === L.joint ? ' selected' : ''}>${j.t}</option>`).join('')}</select></label>`;
    } else if (L.type === 'slat') {
      h += `<div class="row2"><label class="fld">Reyka eni, mm<input type="number" min="5" max="300" value="${L.slat}" data-k="lay.slat"></label>
        <label class="fld">Aralıǵı, mm<input type="number" min="1" max="200" value="${L.gap}" data-k="lay.gap"></label></div>`;
      h += `<div class="fld">Forması${seg('lay.round', [[1, 'Dóńgelek'], [0, 'Tegis']], L.round)}</div>`;
      h += `<div class="fld">Baǵıtı${seg('lay.orient', [[0, 'Tik'], [1, 'Jatıq']], L.orient)}</div>`;
      h += sizeSel(D.slatSizes, 'ssw', 'ssh', L, 'Bir panel ólshemi (esap ushın)');
    } else if (L.type === 'plank') {
      h += `<div class="row2"><label class="fld">Taxta uzınlıǵı, mm<input type="number" min="100" max="3000" value="${L.pl}" data-k="lay.pl"></label>
        <label class="fld">Eni, mm<input type="number" min="30" max="600" value="${L.pw}" data-k="lay.pw"></label></div>`;
      h += `<div class="fld">Baǵıtı${seg('lay.orient', [[0, 'Boyına'], [1, 'Kóldeneń']], L.orient)}</div>`;
    } else if (L.type === 'tile') {
      h += sizeSel(D.tileSizes, 'tw', 'th', L, 'Plitka ólshemi');
      h += `<div class="row2"><label class="fld">Shov, mm<input type="number" min="0" max="20" step="0.5" value="${L.grout}" data-k="lay.grout"></label>
        <label class="fld">Shov reńi<input type="color" value="${L.groutC}" data-k="lay.groutC"></label></div>`;
      h += `<div class="fld">Baǵıtı${seg('lay.orient', [[0, 'Tik'], [1, 'Jatıq']], L.orient)}</div>`;
    } else {
      h += '<p class="muted">Birikpesiz tegis bet: boyaw, shtukaturka yamasa natyajnoy potolok.</p>';
    }
    if (L.type !== 'paint') h += rng('Sızıqlardı jıljıtıw, mm', 'lay.off', L.off || 0, 0, L.type === 'panel' ? L.sw : L.type === 'tile' ? L.tw : L.type === 'plank' ? L.pl : L.slat + L.gap, '');
    return h + '</div>';
  }

  function dimsCard(it) {
    const hl = it.kind === 'wall' ? 'Biyikligi, m' : 'Uzınlıǵı, m';
    return `<div class="card"><h4>Ólshemleri</h4>
      <div class="row2"><label class="fld">Eni, m<input type="number" step="0.01" min="0.1" max="99" id="dimW" value="${it.dims.w}" data-dim="w"></label>
      <label class="fld">${hl}<input type="number" step="0.01" min="0.1" max="99" id="dimH" value="${it.dims.h}" data-dim="h"></label></div>
      <label class="chk"><input type="checkbox" data-k="dims.auto"${it.dims.auto ? ' checked' : ''}> Ekinshi ólshemdi súwretten esaplaw</label>
      <p class="muted">${it.kind === 'wall' ? 'Diywal biyikligin ólshep jazıń' : 'Bir ólshemin jazıń'} — panel hám taxta úlkenligi sońǵa qarap salınadı.</p></div>`;
  }

  function holesCard(it) {
    return `<div class="card"><h4>Ayna, esik, radiator ornı</h4>
      <p class="muted">Panel túspeytuǵın orınlar. Noqatların súwrettegi múyeshlerge súyreń.</p>
      <div class="holes">${it.holes.map((q, i) => `<span class="hchip${i === S.hole ? ' on' : ''}"><button type="button" data-hole="${i}">Teshik ${i + 1}</button><button type="button" class="hx" data-delhole="${i}" aria-label="Óshiriw">${IC.x}</button></span>`).join('')}</div>
      <button type="button" class="btn sm line" data-act="addHole">${IC.plus} Teshik qosıw</button></div>`;
  }

  function lightCard(it) {
    return `<div class="card"><h4>Jaqtılıq</h4>
      ${rng('Súwrettegi kóleńke', 'light', it.light * 100, 0, 100, '%')}
      ${rng('Jaqtılıǵı', 'bright', it.bright * 100, 50, 150, '%')}</div>`;
  }

  function headCard(it, body) {
    return `<div class="card">
      <div class="ch"><span class="ki">${IC[it.kind]}</span><h3>${esc(nameOf(it))}</h3><span class="grow"></span>
        <button type="button" class="ib" data-act="hide" title="${it.hidden ? 'Kórsetiw' : 'Jasırıw'}" aria-label="${it.hidden ? 'Kórsetiw' : 'Jasırıw'}">${it.hidden ? IC.eyeOff : IC.eye}</button>
        <button type="button" class="ib" data-act="dup" title="Kóshirme" aria-label="Kóshirme">${IC.copy}</button>
        <button type="button" class="ib" data-act="top" title="Joqarıǵa (basqa betlerdiń ústine)" aria-label="Joqarıǵa">${IC.up}</button>
        <button type="button" class="ib danger" data-act="del" title="Óshiriw" aria-label="Óshiriw">${IC.trash}</button></div>
      ${body}</div>`;
  }

  function doorCards(it) {
    const f = S.doorF;
    const list = ITEMS.filter(i => f === 'all' || (f === 'out' ? i.s === 'entrance' : i.s !== 'entrance'));
    const c = cropOf(it);
    return headCard(it, `
      <div class="seg">${[['all', 'Hámmesi'], ['in', 'Ishki'], ['out', 'Sirtqi']].map(([k, t]) => `<button type="button" data-dfil="${k}" class="${f === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="sw doors">${list.map(i => `<button type="button" class="swb${it.mat === 'd:' + i.n ? ' on' : ''}" data-mat="d:${i.n}"><img src="../img/thumbs/${pad2(i.n)}.jpg" alt="" loading="lazy"><span>${esc(i.code)}</span></button>`).join('')}</div>`) +
      `<div class="card"><h4>Esik súwretin kesiw</h4><p class="muted">Esik ramkası menen tolıq kórinsin, artıq diywal qalmasın.</p>
      ${rng('Shep', 'crop.0', c[0] * 100, 0, 45, '%')}${rng('Oń', 'crop.2', c[2] * 100, 55, 100, '%')}
      ${rng('Joqarı', 'crop.1', c[1] * 100, 0, 45, '%')}${rng('Tómen', 'crop.3', c[3] * 100, 55, 100, '%')}</div>` +
      lightCard(it) + `<div class="card" id="esap">${esapHtml(it)}</div>` +
      (mat(it.mat).item ? `<a class="btn line wide" href="../dukan/#/p/${mat(it.mat).door}">Bul esikti dúkanda kóriw</a>` : '');
  }

  function summaryCard() {
    if (!S.items.length) return '';
    let tot = 0;
    const all = allRows();
    const rows = all.rows.map(([it, e]) => {
      const c = costOf(e);
      tot += c;
      return `<div class="kv"><span>${esc(nameOf(it))} · ${esc(e.what)}</span><b>${esc(qtyT(e))}${c ? `<small>${money(c)}</small>` : ''}</b></div>`;
    }).join('') + all.ex.map(x => {
      const c = costOf(x);
      tot += c;
      return `<div class="kv"><span>${esc(x.what)}</span><b>${esc(qtyT(x))}${c ? `<small>${money(c)}</small>` : ''}</b></div>`;
    }).join('');
    const tg = SHOP.telegram;
    const tgUrl = tg ? (/^\+?\d[\d\s-]{8,}$/.test(tg) ? 'https://t.me/+' + tg.replace(/\D/g, '') : 'https://t.me/' + encodeURIComponent(tg)) + '?text=' + encodeURIComponent(summaryText()) : '';
    return `<div class="card sum"><h4>Ulıwma esap</h4>${rows}
      ${tot ? `<div class="kv tot"><span>Jámi</span><b>${money(tot)}</b></div>` : '<p class="muted">Baxanı hár bettiń «Esap» bóliminde jazıń — jámisi usı jerde shıǵadı.</p>'}
      <div class="btnrow"><button type="button" class="btn sm line" data-act="copy">${IC.copy} Kóshiriw</button>
      ${tgUrl ? `<a class="btn sm tg" href="${esc(tgUrl)}" target="_blank" rel="noopener">${IC.tg} Dúkanǵa jiberiw</a>` : ''}</div></div>`;
  }

  function renderSide() {
    const it = cur();
    let h = S.help ? helpCard() : '';
    if (photo && S.items.length) h += stylesCard();
    h += listCard();
    if (it) {
      if (it.kind === 'door') h += doorCards(it);
      else {
        const tab = S.tab || 'mramor';
        h += headCard(it, `<div class="tabs">${D.groups.map(g => `<button type="button" class="tab${g.k === tab ? ' on' : ''}" data-tab="${g.k}">${g.t}</button>`).join('')}</div>${swatches(it)}`);
        h += layCard(it);
        if (it.kind === 'wall') h += trimCard(it) + curtCard(it);
        if (it.kind === 'ceiling') h += ceilCard(it);
        h += holesCard(it) + dimsCard(it) + lightCard(it) + `<div class="card" id="esap">${esapHtml(it)}</div>`;
      }
    }
    h += summaryCard();
    side.innerHTML = h;
  }

  // after a drag or a typed value: only the numbers change, the panel keeps its focus and scroll
  function refreshInfo() {
    const it = cur();
    if (!it) return;
    const w = $('#dimW'), hh = $('#dimH');
    if (w && document.activeElement !== w) w.value = it.dims.w;
    if (hh && document.activeElement !== hh) hh.value = it.dims.h;
    const e = $('#esap');
    if (e && !e.contains(document.activeElement)) e.innerHTML = esapHtml(it);
    const s = $('.card.sum', side);
    if (s) { const t = document.createElement('div'); t.innerHTML = summaryCard(); s.replaceWith(t.firstElementChild || t); }
  }

  function setPath(o, path, v) {
    const ks = path.split('.');
    let t = o;
    for (let i = 0; i < ks.length - 1; i++) t = t[ks[i]];
    t[ks[ks.length - 1]] = v;
  }

  side.addEventListener('click', e => {
    const b = e.target.closest('button, a[data-act]');
    if (!b || !side.contains(b)) return;
    const d = b.dataset, it = cur();
    if (d.sel) {
      if (!S.lines) { S.lines = true; S.split = false; syncButtons(); layout(); }
      select(+d.sel);
      return;
    }
    if (d.style) { useStyle(d.style); return; }
    if (d.tab) { S.tab = d.tab; renderSide(); return; }
    if (d.mat) { setMat(d.mat); return; }
    if (d.dfil) { S.doorF = d.dfil; renderSide(); return; }
    if (d.hole) { S.hole = +d.hole; renderSide(); need(); return; }
    if (d.delhole && it) { snap(); it.holes.splice(+d.delhole, 1); S.hole = -1; renderSide(); need(); save(); return; }
    if (d.set && it) {
      snap();
      fix(it);
      setPath(it, d.set, JSON.parse(d.v));
      if (d.set === 'lay.type') it.lay.off = 0;
      renderSide(); need(); save();
      return;
    }
    const act = {
      addHole, del: delItem, dup: dupItem,
      hide: () => { if (!it) return; it.hidden = !it.hidden; renderSide(); need(); save(); },
      top: () => { if (!it) return; snap(); it.id = S.uid++; S.sel = it.id; renderSide(); need(); save(); },
      helpOff: () => { S.help = false; renderSide(); save(); },
      gallery: () => openSave('all'),
      sample: () => { snap(); loadSample(true).then(() => { S.lines = true; S.split = false; syncButtons(); layout(); renderSide(); need(); save(); }); },
      copy: () => copyText(summaryText()),
      delTex: () => {
        if (!it) return;
        const id = it.mat.slice(2);
        snap();
        S.custom = S.custom.filter(c => c.id !== id);
        for (const x of S.items) if (x.mat === 'u:' + id) x.mat = 'kalakatta';
        renderSide(); need(); save();
      }
    }[d.act];
    if (act) act();
  });

  function onField(e) {
    const el = e.target, it = cur();
    if (!it || !side.contains(el)) return;
    const final = e.type === 'change';
    if (el.id === 'fTex') { if (final) addTexture(el.files[0]); return; }
    if (el.dataset.color != null) {
      if (final) setMat('c:' + el.value);
      else { el.nextElementSibling.style.background = el.value; it.mat = 'c:' + el.value; need(); }
      return;
    }
    if (el.dataset.price != null) {
      const v = parseFloat(el.value);
      if (v > 0) S.prices[el.dataset.price] = v; else delete S.prices[el.dataset.price];
      if (final) { const p = el.closest('#esap'); el.blur(); if (p) p.innerHTML = esapHtml(it); }
      refreshInfo(); save();
      return;
    }
    if (el.dataset.ctex) {
      const c = S.custom.find(c => it.mat === 'u:' + c.id), v = parseFloat(el.value);
      if (c && v > 0) { c[el.dataset.ctex] = v / 1000; need(); save(); }
      return;
    }
    if (el.dataset.size) {
      if (!final) return;
      const [kw, kh] = el.dataset.size.split(',');
      const box = side.querySelector(`[data-custom="${kw}"]`);
      if (el.value === 'custom') { box.classList.remove('hide'); return; }
      snap();
      const [a, b] = el.value.split('x').map(Number);
      it.lay[kw] = a; it.lay[kh] = b;
      box.classList.add('hide');
      box.querySelectorAll('input').forEach((inp, i) => { inp.value = i ? b : a; });
      need(); refreshInfo(); save();
      return;
    }
    if (el.dataset.dim) {
      const v = parseFloat(String(el.value).replace(',', '.'));
      if (!(v > 0)) return;
      snapSoft();
      it.dims[el.dataset.dim] = clamp(v, 0.1, 99);
      it.dims.anchor = el.dataset.dim;
      syncDims(it);
      if (it.room != null && it.role === 'back') syncRoom(it.room);
      need(); refreshInfo(); save();
      return;
    }
    if (el.dataset.k) {
      const k = el.dataset.k;
      let v = el.type === 'checkbox' ? el.checked : (el.type === 'range' || el.type === 'number') ? parseFloat(el.value) : el.value;
      if (typeof v === 'number') {
        if (Number.isNaN(v)) return;
        if (el.type === 'number' && v <= 0 && !/grout/.test(k)) return;
      }
      if (el.dataset.pct != null) v = v / 100;
      snapSoft();
      if (/^(tr|curt)\./.test(k)) {
        fix(it);
        setPath(it, k, v);
        el.parentNode.style.setProperty('--c', v);
        need(); save();
        if (final) renderSide();
        return;
      }
      if (k.startsWith('crop.')) {
        it.crop = cropOf(it).slice();
        it.crop[+k.slice(5)] = v;
      } else setPath(it, k, v);
      if (k === 'dims.auto' && v) syncDims(it);
      const out = side.querySelector(`[data-out="${k}"]`);
      if (out) out.textContent = Math.round(parseFloat(el.value)) + (el.dataset.pct != null ? '%' : '');
      need(); save();
      if (k === 'dims.auto' || /^lay\.(s|t|p|g)/.test(k)) refreshInfo();
      if (k === 'lay.joint' && final) refreshInfo();
    }
  }
  side.addEventListener('input', onField);
  side.addEventListener('change', onField);

  async function addTexture(f) {
    if (!f || !/^image\//.test(f.type)) return;
    busy(+1);
    try {
      const url0 = URL.createObjectURL(f);
      const img = await loadImg(url0);
      URL.revokeObjectURL(url0);
      const s = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
      const id = Date.now().toString(36);
      const tw = 1.22, th = Math.round(1.22 * c.height / c.width * 1000) / 1000;
      S.custom.push({ id, name: 'Panel ' + (S.custom.length + 1), tw, th, blob, url: URL.createObjectURL(blob) });
      setMat('u:' + id);
      const it = cur();
      if (it && it.lay.type === 'panel') { it.lay.sw = 1220; it.lay.sh = Math.round(th * 1000); it.lay.pat = 'same'; renderSide(); need(); }
      save();
    } catch (_) {
      toast('Súwret ashılmadı');
    } finally {
      busy(-1);
    }
  }

  /* ---------------- toolbar ---------------- */
  document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => addItem(b.dataset.add)));
  $('#fPhoto').addEventListener('change', e => { onPhotoFile(e.target.files[0]); e.target.value = ''; });
  $('#bUndo').addEventListener('click', undo);
  $('#bRoom').addEventListener('click', () => {
    if (!photo) return;
    snap();
    const back = addRoom();
    applyStyle(styleOf(S.style), S.items.filter(x => x.room === back.room));
    S.lines = true; S.split = false; syncButtons();
    select(back.id);
    layout(); save();
    toast('Qızıl noqatlardı artqı diywaldıń 4 múyeshine súyreń — pol, potolok hám qaptal diywallar ózi ergesedi', 6000);
  });
  $('#bStyle').addEventListener('click', () => {
    const c = $('#stCard');
    if (!c) return;
    if (mobile()) {
      // the photo stays stuck at the top of a phone screen: scroll the card to just below it
      const top = c.getBoundingClientRect().top + window.scrollY - $('.stagecol').offsetHeight - 8;
      window.scrollTo({ top, behavior: 'smooth' });
    } else c.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
  });
  $('#bSplit').addEventListener('click', () => { S.split = !S.split; if (S.split) S.lines = false; syncButtons(); layout(); });
  $('#bLines').addEventListener('click', () => { S.lines = !S.lines; if (S.lines) S.split = false; syncButtons(); layout(); });
  $('#bSave2').addEventListener('click', openSave);
  function syncButtons() {
    $('#bSplit').setAttribute('aria-pressed', S.split);
    $('#bLines').setAttribute('aria-pressed', S.lines);
  }

  document.addEventListener('keydown', e => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    const it = cur();
    if (!it) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      if (S.hole >= 0) { snap(); it.holes.splice(S.hole, 1); S.hole = -1; renderSide(); need(); save(); } else delItem();
    }
    if (e.key === 'Escape') { S.sel = null; S.hole = -1; renderSide(); need(); }
  });

  // drop a photo anywhere on the page
  window.addEventListener('dragover', e => { e.preventDefault(); });
  window.addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files[0];
    if (f) onPhotoFile(f);
  });

  /* ---------------- export ---------------- */
  function renderFull() {
    const W = photo.w, H = photo.h;
    const ow = cv.width, oh = cv.height;
    cv.width = W; cv.height = H;
    const keepSplit = S.split;
    S.split = false;
    R.draw(list(), 0);
    S.split = keepSplit;
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    out.getContext('2d').drawImage(cv, 0, 0);
    cv.width = ow; cv.height = oh;
    need();
    return out;
  }

  function brand(x, W, H, y0, fs) {
    const f = fs || Math.max(12, Math.round(W * 0.022));
    x.font = `800 ${f}px Manrope, system-ui, sans-serif`;
    const t1 = 'NEO', t2 = 'DOORS', t3 = '  ' + SHOP.phone[0];
    x.font = `800 ${f}px Manrope, system-ui, sans-serif`;
    const w1 = x.measureText(t1).width, w2 = x.measureText(t2).width;
    x.font = `600 ${f * 0.85}px Manrope, system-ui, sans-serif`;
    const w3 = x.measureText(t3).width;
    const p = f * 0.45, bw = w1 + w2 + w3 + p * 4.2, bh = f * 1.9;
    const bx = W - bw - f * 0.8, by = y0 + H - bh - f * 0.8;
    x.fillStyle = 'rgba(20,16,14,.62)';
    roundRect(x, bx, by, bw, bh, f * 0.45); x.fill();
    x.fillStyle = '#D93A2B';
    roundRect(x, bx + p, by + (bh - f * 1.3) / 2, w1 + p * 1.2, f * 1.3, f * 0.25); x.fill();
    x.textBaseline = 'middle';
    x.fillStyle = '#fff';
    x.font = `800 ${f}px Manrope, system-ui, sans-serif`;
    x.fillText(t1, bx + p * 1.6, by + bh / 2 + 1);
    x.fillText(t2, bx + p * 2.9 + w1, by + bh / 2 + 1);
    x.font = `600 ${f * 0.85}px Manrope, system-ui, sans-serif`;
    x.fillStyle = 'rgba(255,255,255,.9)';
    x.fillText(t3, bx + p * 3.1 + w1 + w2, by + bh / 2 + 1);
  }
  function roundRect(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function label(x, t, a, b, W) {
    const f = Math.max(12, Math.round(W * 0.026));
    x.font = `800 ${f}px Manrope, system-ui, sans-serif`;
    const w = x.measureText(t).width + f * 1.2;
    x.fillStyle = 'rgba(20,16,14,.62)';
    roundRect(x, a, b, w, f * 1.7, f * 0.4); x.fill();
    x.fillStyle = '#fff'; x.textBaseline = 'middle';
    x.fillText(t, a + f * 0.6, b + f * 0.87);
  }

  function composeImage(cmp) {
    const after = renderFull(), W = photo.w, H = photo.h;
    const out = document.createElement('canvas');
    const x = out.getContext('2d');
    if (!cmp) {
      out.width = W; out.height = H;
      x.drawImage(after, 0, 0);
      brand(x, W, H, 0);
      return out;
    }
    const gap = Math.round(Math.max(W, H) * 0.012);
    const vert = W >= H;
    out.width = vert ? W : W * 2 + gap; out.height = vert ? H * 2 + gap : H;
    x.fillStyle = '#fff'; x.fillRect(0, 0, out.width, out.height);
    x.drawImage(photo.cv, 0, 0);
    x.drawImage(after, vert ? 0 : W + gap, vert ? H + gap : 0);
    const m = Math.round(W * 0.02);
    label(x, 'ALDÍN', m, m, W);
    label(x, 'KEYIN', (vert ? 0 : W + gap) + m, (vert ? H + gap : 0) + m, W);
    brand(x, vert ? W : out.width, H, vert ? H + gap : 0);
    return out;
  }

  // the photo as it is and the room in every ready design, 3 to a row
  async function composeGallery() {
    const sets = allStyled();
    await readyAll(sets);
    const cols = 3, cells = [['ALDÍN', null], ...sets.map(([st, items]) => [st.t, items])];
    const rows = Math.ceil(cells.length / cols);
    const cw = Math.min(photo.w, 960), ch = Math.round(cw * photo.h / photo.w), gap = Math.round(cw * 0.025);
    const foot = Math.round(cw * 0.1);
    const out = document.createElement('canvas');
    out.width = cols * cw + (cols + 1) * gap; out.height = rows * ch + (rows + 1) * gap + foot;
    const x = out.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, out.width, out.height);
    cells.forEach(([t, items], i) => {
      const cx = gap + (i % cols) * (cw + gap), cy = gap + Math.floor(i / cols) * (ch + gap);
      x.drawImage(items ? renderItems(items, cw, ch) : photo.cv, cx, cy, cw, ch);
      label(x, t, cx + gap, cy + gap, cw);
    });
    const f = Math.round(cw * 0.032);
    x.fillStyle = '#1c1714'; x.textBaseline = 'middle';
    x.font = `800 ${f}px Manrope, system-ui, sans-serif`;
    const mid = out.height - foot / 2;
    x.fillText('Bólmeńiz ushın dizayn variantları', gap, mid);
    // brand box (height 1.9 f) centred on the footer line, right edge on the last column
    const bf = Math.round(cw * 0.03);
    brand(x, out.width - gap + bf * 0.8, mid + bf * 0.95 + bf * 0.8, 0, bf);
    return out;
  }

  let lastBlob = null, lastUrl = null, mMode = 'one', buildN = 0;
  async function buildExport() {
    const n = ++buildN;
    busy(+1);
    try {
      const c = mMode === 'all' ? await composeGallery() : composeImage(mMode === 'cmp');
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
      if (n !== buildN) return;
      lastBlob = blob;
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(lastBlob);
      $('#mImg').src = lastUrl;
    } finally {
      busy(-1);
    }
  }
  const fileName = () => 'neo-doors-dizayn' + { one: '', cmp: '-aldin-keyin', all: '-variantlar' }[mMode] + '.jpg';
  function syncMode() { document.querySelectorAll('#mMode [data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mMode)); }
  async function openSave(mode) {
    if (!photo) return;
    if (typeof mode === 'string') mMode = mode;
    syncMode();
    $('#mImg').removeAttribute('src');
    $('#mSave').hidden = false;
    await buildExport();
  }
  $('#mMode').addEventListener('click', e => {
    const b = e.target.closest('[data-mode]');
    if (!b || b.dataset.mode === mMode) return;
    mMode = b.dataset.mode;
    syncMode();
    $('#mImg').removeAttribute('src');
    buildExport();
  });
  $('#mSave').addEventListener('click', e => { if (e.target.id === 'mSave' || e.target.closest('[data-close]')) $('#mSave').hidden = true; });
  function download() {
    const a = document.createElement('a');
    a.href = lastUrl; a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove();
  }
  $('#mDown').addEventListener('click', download);
  $('#mShare').addEventListener('click', async () => {
    if (!lastBlob) return;
    const file = new File([lastBlob], fileName(), { type: 'image/jpeg' });
    const text = summaryText();
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text, title: 'Neo Doors dizayn' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    download();
    copyText(text, 'Súwret saqlandı, esap kóshirildi — Telegram yamasa WhatsApp-qa jiberiń');
  });
  $('#mCopy').addEventListener('click', () => copyText(summaryText()));

  function copyText(t, msg) {
    const done = () => toast(msg || 'Esap kóshirildi');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, () => fallback());
    else fallback();
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (_) { toast('Kóshiriw bolmadı'); }
      ta.remove();
    }
  }

  let toastT = 0;
  function toast(t, ms) {
    const el = $('#toast');
    el.textContent = t; el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.hidden = true; }, ms || 2600);
  }

  /* ---------------- boot ---------------- */
  async function boot() {
    if (SHOP.phone) {
      const a = $('#tPhone');
      a.href = 'tel:' + SHOP.phone[1];
      a.querySelector('span').textContent = SHOP.phone[0];
    }
    try { R = G.create(cv); } catch (e) { R = null; console.error(e); }
    if (!R) { $('#noGl').hidden = false; return; }
    busy(+1);
    try {
      const ok = await restore();
      if (!ok) await loadSample(true);
    } catch (e) {
      console.error(e);
      await loadSample(true);
    } finally {
      busy(-1);
    }
    syncButtons();
    layout(); renderSide(); need();
    schedulePreviews();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); toast('Grafika qayta júklenip atır…'); });
    cv.addEventListener('webglcontextrestored', () => location.reload());
  }
  let rsT = 0;
  window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(layout, 80); });
  window.NeoDizayn = { S, need, layout, renderSide, select, useStyle, makePreviews, get photo() { return photo; } };
  boot();
})();
