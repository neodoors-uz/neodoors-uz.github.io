/* NEO Studio — maǵlıwmat modeli: zonalar, stiller, variantlar, diywallardaǵı tesikler hám smeta (raskroy) esabı.
   Bul fayl 3D hám interfeysten ǵárezsiz: tek esap. */
(() => {
  'use strict';
  const CFG = window.NEO_STUDIO || {};
  const EPS = 1e-6;
  const r2 = (v) => Math.round(v * 100) / 100;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------------- katalog ---------------- */
  const GROUPS = (window.NEO_PANELS || []).map((g) => Object.assign({}, g, { items: g.items.slice() }));
  const PANELS = {};
  GROUPS.forEach((g) => g.items.forEach((it) => { PANELS[it.id] = Object.assign({ group: g.id, groupName: g.name, tier: g.tier || '', kind: 'panel', w: 1.22, h: 2.8, t: 5, rough: 0.7, metal: 0 }, it); }));
  function addCustom(it) { // paydalanıwshı júklegen panel (súwretten)
    PANELS[it.id] = Object.assign({ group: 'custom', groupName: 'Meniń panellerim', kind: 'panel', w: 1.22, h: 2.8, t: 5, rough: 0.6, metal: 0, custom: true }, it);
    return PANELS[it.id];
  }
  const panel = (id) => PANELS[id] || null;

  /* ---------------- diywallar ---------------- */
  const WALLS = ['back', 'left', 'right', 'front'];
  const WALL_NAME = { back: 'Arqa diywal', left: 'Shep diywal', right: 'Oń diywal', front: 'Aldıńǵı diywal' };
  const OPP = { back: 'front', front: 'back', left: 'right', right: 'left' };
  const wallLen = (room, w) => (w === 'back' || w === 'front' ? +room.dims.L : +room.dims.W);
  const wallsOf = (room) => (room.zone === 'devor' ? ['back'] : WALLS);

  /* ---------------- stiller ---------------- */
  const STYLES = {
    modern: { name: 'Zamanagóy', A: 'marble-calacatta', B: 'wood-walnut', C: 'solid-milk', R: 'reyka-walnut', stik: 'gold', paint: '#ebe5db', floor: 'oak', fabric: '#b8aca0', wood: '#6b4c35' },
    minimal: { name: 'Minimalizm', A: 'wood-white-oak', B: 'solid-white', C: 'solid-milk', R: 'reyka-white', stik: 'none', paint: '#f2efe9', floor: 'light', fabric: '#dcd6cc', wood: '#c9b597' },
    neoclassic: { name: 'Neoklassika', A: 'marble-carrara', B: 'solid-milk', C: 'onyx-beige', R: 'reyka-white', stik: 'champagne', paint: '#efe8dc', floor: 'herring', fabric: '#d2c4b2', wood: '#8a6a4c' },
    loft: { name: 'Loft', A: 'stone-concrete', B: 'wood-wenge', C: 'stone-slate', R: 'reyka-black', stik: 'black', paint: '#d8d5cf', floor: 'dark', fabric: '#6e655c', wood: '#3a2c22' }
  };
  const STIK = {
    none: { name: 'Stiksiz', color: null },
    champagne: { name: 'Shampan', color: '#d8c39a' },
    gold: { name: 'Altın', color: '#c9a24e' },
    bronze: { name: 'Bronza', color: '#8a6a45' },
    black: { name: 'Qara', color: '#1d1d1d' }
  };
  const stikColor = (s) => (!s || s === 'none' ? null : STIK[s] ? STIK[s].color : /^#[0-9a-f]{6}$/i.test(s) ? s : null);
  const VARIANTS = ['Standart', 'Premium', 'VIP'];

  /* ---------------- zonalar ---------------- */
  const TYPES = {
    devor: { name: 'Bos diywal', note: 'Bir diywal — mebel hám aynasız. Eni hám biyikligin kirgiziń, paneldi saylań: anıq smeta hám PDF tayın.', quick: true },
    kvartira: { name: 'Kvartira', note: 'TV zona, jatın bólme, as úy, koridor hám basqa bólmeler' },
    uy: { name: 'Hawlı úy', note: 'Úlken mehmanxana, dálız, jatın bólmeler — biyik shift' },
    obyekt: { name: 'Obyekt', note: 'Ofis, kafe, restoran, dúkan, showroom, klinika, mehmanxana hám basqa kommerciyalıq obyektler' }
  };
  // [id, atı, L, W, H, mebel shablonı]
  const Z = (id, name, L, W, H, furn, extra) => Object.assign({ id, name, L, W, H, furn }, extra || {});
  const ZONES = {
    devor: [Z('devor', 'Bos diywal', 4, 0, 2.8, 'none')],
    kvartira: [
      Z('all', 'Pútkil úy', 0, 0, 2.8, '', { rooms: ['living', 'bedroom', 'kitchen', 'hall', 'kids'], note: 'Barlıq bólmeler bir joybarda, ulıwma smeta' }),
      Z('living', 'Mehmanxana / TV zona', 5, 4, 2.8, 'living'),
      Z('bedroom', 'Jatın bólme', 4, 3.6, 2.8, 'bedroom'),
      Z('kitchen', 'As úy', 4.2, 3.2, 2.8, 'kitchen'),
      Z('hall', 'Koridor', 4.5, 1.8, 2.8, 'hall'),
      Z('kids', 'Balalar bólmesi', 3.6, 3.2, 2.8, 'kids'),
      Z('cabinet', 'Kabinet', 3.6, 3, 2.8, 'office'),
      Z('bath', 'Vanna bólme', 2.6, 2, 2.6, 'bath')
    ],
    uy: [
      Z('all', 'Pútkil úy', 0, 0, 3.2, '', { rooms: ['living', 'dahliz', 'bedroom', 'kitchen', 'guest'], note: 'Barlıq bólmeler bir joybarda, ulıwma smeta' }),
      Z('living', 'Úlken mehmanxana', 7, 5, 3.2, 'living'),
      Z('guest', 'Qonaq bólme', 6, 4.5, 3.2, 'living'),
      Z('dahliz', 'Dálız', 5, 2.5, 3.2, 'hall'),
      Z('bedroom', 'Jatın bólme', 4.5, 4, 3, 'bedroom'),
      Z('kitchen', 'As úy — ashxana', 5, 4, 3, 'kitchen'),
      Z('kids', 'Balalar bólmesi', 4, 3.5, 3, 'kids')
    ],
    obyekt: [
      Z('office', 'Ofis', 8, 6, 3, 'office2'),
      Z('boss', 'Basshı kabineti', 5, 4.2, 3, 'office'),
      Z('meeting', 'Májilis zalı', 8, 5, 3, 'conference'),
      Z('reception', 'Resepshn / qabıllaw', 7, 5, 3.2, 'reception'),
      Z('cafe', 'Kafe', 10, 7, 3.2, 'cafe'),
      Z('restaurant', 'Restoran', 14, 9, 3.6, 'cafe'),
      Z('banquet', 'Toyxana / banket zalı', 20, 12, 4.5, 'none'),
      Z('shop', 'Dúkan', 8, 5, 3, 'shop'),
      Z('showroom', 'Showroom', 12, 8, 3.6, 'shop'),
      Z('clinic', 'Klinika', 6, 4, 3, 'reception'),
      Z('salon', 'Gózzallıq salonı', 7, 5, 3, 'salon'),
      Z('hotel', 'Mehmanxana nomeri', 5, 4, 3, 'bedroom'),
      Z('school', 'Oqıw orayı', 7, 6, 3.2, 'class'),
      Z('fitness', 'Fitnes zal', 12, 8, 3.6, 'gym'),
      Z('other', 'Basqa obyekt', 6, 5, 3, 'none')
    ]
  };
  const zone = (type, id) => (ZONES[type] || []).find((z) => z.id === id) || null;

  /* ---------------- bólme hám variantlar ---------------- */
  function winAuto(len) { return len > 12 ? clamp(Math.round(len / 5), 2, 8) : len > 6.5 ? 2 : 1; }

  function newRoom(type, zid, style) {
    const z = zone(type, zid) || ZONES.kvartira[1];
    const room = {
      id: 'r' + Math.random().toString(36).slice(2, 8),
      type, zone: z.id, name: z.name, furn: z.furn,
      dims: { L: z.L, W: z.W, H: z.H },
      accent: 'back',
      win: z.id === 'devor' ? { wall: 'none', n: 0 } : { wall: 'left', n: winAuto(z.W) },
      door: z.id === 'devor' ? { wall: 'none', pos: 0.75 } : { wall: 'front', pos: 0.78 },
      showFurn: z.furn !== 'none',
      variants: []
    };
    room.variants = makeVariants(room, style || 'modern');
    return room;
  }

  const seg = (p, f) => ({ f, p });
  function makeVariants(room, style) {
    const S = STYLES[style] || STYLES.modern;
    const out = [];
    const acc = room.accent;
    const walls = wallsOf(room);
    const paint = S.paint;
    const blank = () => { const w = {}; walls.forEach((k) => (w[k] = { segs: [seg(null, 1)], paint })); return w; };
    if (room.zone === 'devor') {
      out.push({ walls: { back: { segs: [seg(S.A, 1)], paint } }, stik: 'none' });
      out.push({ walls: { back: { segs: [seg(S.B, 0.3), seg(S.A, 0.4), seg(S.B, 0.3)], paint } }, stik: S.stik });
      out.push({ walls: { back: { segs: [seg(S.R, 0.3), seg(S.A, 0.4), seg(S.R, 0.3)], paint } }, stik: S.stik });
      return out;
    }
    // ekinshi diywal: aynası hám esigi joq qaptal diywal, bolmasa qarama-qarsı
    const sides = WALLS.filter((w) => w !== acc && w !== OPP[acc]);
    const free = (w) => room.win.wall !== w && room.door.wall !== w;
    const second = sides.find(free) || (free(OPP[acc]) ? OPP[acc] : sides.find((w) => room.door.wall !== w) || sides[0]);
    const v1 = blank(); v1[acc].segs = [seg(S.A, 1)];
    const v2 = blank(); v2[acc].segs = [seg(S.A, 1)]; v2[second].segs = [seg(S.B, 1)];
    const v3 = blank(); v3[acc].segs = [seg(S.R, 0.28), seg(S.A, 0.44), seg(S.R, 0.28)];
    walls.forEach((w) => { if (w !== acc) v3[w].segs = [seg(w === second ? S.B : S.C, 1)]; });
    out.push({ walls: v1, stik: 'none' }, { walls: v2, stik: S.stik }, { walls: v3, stik: S.stik });
    return out;
  }

  /* ---------------- diywaldaǵı tesikler (ayna, esik) ----------------
     u — bólme ishinen diywalǵa qaraǵanda shep múyeshten (m), v — poldan (m) */
  function openings(room) {
    const H = +room.dims.H;
    const out = { back: [], left: [], right: [], front: [] };
    const d = room.door;
    if (d && d.wall && d.wall !== 'none' && out[d.wall]) {
      const len = wallLen(room, d.wall);
      const w = len >= 1.3 ? (room.type === 'obyekt' && len > 4 ? 1.2 : 0.9) : Math.max(0.5, len - 0.3);
      const h = Math.min(H - 0.15, room.type === 'obyekt' ? 2.3 : 2.1);
      const c = clamp((+d.pos || 0.5) * len, w / 2 + 0.12, len - w / 2 - 0.12);
      out[d.wall].push({ kind: 'door', u0: r3(c - w / 2), u1: r3(c + w / 2), v0: 0, v1: r3(h) });
    }
    const wn = room.win;
    if (wn && wn.wall && wn.wall !== 'none' && out[wn.wall] && +wn.n > 0) {
      const len = wallLen(room, wn.wall);
      const hi = H >= 4.2;
      const top = hi ? Math.min(H - 0.45, Math.max(2.45, H * 0.72)) : Math.min(H - 0.3, 2.45);
      const v0 = hi ? 0.6 : Math.min(0.85, top - 0.4);
      let n = clamp(Math.round(+wn.n), 1, 16);
      let w = hi ? 2.0 : 1.4;
      while (n > 1 && n * (w + 0.35) > len) n--;
      w = Math.min(w, len / n - 0.3);
      const blk = out[wn.wall].map((o) => [o.u0 - 0.15, o.u1 + 0.15]);
      for (let i = 0; i < n; i++) {
        const c = (i + 0.5) * len / n;
        const o = { kind: 'window', u0: r3(c - w / 2), u1: r3(c + w / 2), v0: r3(v0), v1: r3(top) };
        if (w > 0.35 && !blk.some(([a, b]) => o.u1 > a && o.u0 < b)) out[wn.wall].push(o);
      }
    }
    return out;
  }

  /* ---------------- diywal bólekleri ---------------- */
  function segRanges(room, wall, spec) {
    const len = wallLen(room, wall);
    const segs = (spec && spec.segs && spec.segs.length ? spec.segs : [seg(null, 1)]);
    const tot = segs.reduce((s, x) => s + (+x.f || 0), 0) || 1;
    let a = 0;
    return segs.map((s, i) => {
      const b = i === segs.length - 1 ? len : a + len * (+s.f || 0) / tot;
      const r = { i, a: r3(a), b: r3(b), p: s.p || null };
      a = b;
      return r;
    });
  }

  /* ---------------- panel baǵanaları ---------------- */
  // bir bólektiń baǵanaları: hár baǵanaǵa kerekli bólekler (eni × biyikligi)
  function columns(room, wall, sr, ops) {
    const P = panel(sr.p);
    if (!P) return [];
    const H = +room.dims.H, pw = P.w, ph = P.h;
    const cols = [];
    for (let x = sr.a; x < sr.b - 0.005; x += pw) {
      const c0 = x, c1 = Math.min(sr.b, x + pw);
      // baǵananı tolıq jabatuǵın tesikler ǵana panel kerek emes jerdi beredi
      const full = ops.filter((o) => o.u0 <= c0 + EPS && o.u1 >= c1 - EPS).map((o) => [o.v0, o.v1]).sort((a, b) => a[0] - b[0]);
      const part = ops.some((o) => o.u1 > c0 + EPS && o.u0 < c1 - EPS && !(o.u0 <= c0 + EPS && o.u1 >= c1 - EPS));
      let need = [[0, H]];
      full.forEach(([a, b]) => {
        const nx = [];
        need.forEach(([s, e]) => { if (b <= s || a >= e) nx.push([s, e]); else { if (a > s) nx.push([s, a]); if (b < e) nx.push([b, e]); } });
        need = nx;
      });
      const pieces = [];
      need.filter(([s, e]) => e - s > 0.01).forEach(([s, e]) => {
        let h = e - s;
        while (h > EPS) { const hh = Math.min(ph, h); pieces.push({ w: r3(c1 - c0), h: r3(hh), v0: r3(e - h) }); h -= hh; }
      });
      // tesik bóleklep kesetuǵın baǵananıń maydanı
      let area = (c1 - c0) * H;
      ops.forEach((o) => { const ow = Math.min(c1, o.u1) - Math.max(c0, o.u0); if (ow > 0) area -= ow * (o.v1 - o.v0); });
      cols.push({ c0: r3(c0), c1: r3(c1), pieces, partial: part, area: Math.max(0, area) });
    }
    return cols;
  }

  /* ---------------- raskroy: bólekler panel listlerine (gilotina usılı) ---------------- */
  function pack(pieces, pw, ph) {
    const items = pieces.slice().sort((a, b) => b.h - a.h || b.w - a.w);
    const sheets = [];
    items.forEach((pc) => {
      let best = null;
      sheets.forEach((sh, si) => sh.free.forEach((fr, fi) => {
        if (pc.w <= fr.w + EPS && pc.h <= fr.h + EPS) {
          const sc = Math.min(fr.w - pc.w, fr.h - pc.h);
          if (!best || sc < best.sc - EPS) best = { si, fi, sc };
        }
      }));
      if (!best) { sheets.push({ free: [{ x: 0, y: 0, w: pw, h: ph }], parts: [] }); best = { si: sheets.length - 1, fi: 0 }; }
      const sh = sheets[best.si], fr = sh.free[best.fi];
      sh.parts.push(Object.assign({}, pc, { x: fr.x, y: fr.y }));
      sh.free.splice(best.fi, 1);
      const rw = fr.w - pc.w, th = fr.h - pc.h;
      // úlken qaldıq bólek bolıp qalsın
      if (rw * fr.h > fr.w * th) {
        if (rw > 0.02) sh.free.push({ x: fr.x + pc.w, y: fr.y, w: rw, h: fr.h });
        if (th > 0.02) sh.free.push({ x: fr.x, y: fr.y + pc.h, w: pc.w, h: th });
      } else {
        if (th > 0.02) sh.free.push({ x: fr.x, y: fr.y + pc.h, w: fr.w, h: th });
        if (rw > 0.02) sh.free.push({ x: fr.x + pc.w, y: fr.y, w: rw, h: pc.h });
      }
    });
    return sheets.map((s) => ({ parts: s.parts }));
  }

  const zapasOf = (n) => (n > 0 ? Math.max(1, Math.ceil(n * (CFG.zapas == null ? 0.1 : +CFG.zapas))) : 0);

  /* ---------------- bir bólmeniń bir variantı ---------------- */
  function calcRoom(room, vi) {
    const V = room.variants[vi] || room.variants[0];
    const ops = openings(room);
    const H = +room.dims.H;
    const byP = {}; // panel → bólekler
    const perWall = [];
    let joints = [];
    wallsOf(room).forEach((w) => {
      const spec = V.walls[w];
      const len = wallLen(room, w);
      const srs = segRanges(room, w, spec);
      const wrow = { wall: w, name: WALL_NAME[w], len, H, area: 0, items: [], segs: srs, cols: [] };
      srs.forEach((sr, k) => {
        if (!sr.p || !panel(sr.p)) return;
        const P = panel(sr.p);
        const cols = columns(room, w, sr, ops[w]);
        const pcs = [];
        let area = 0;
        cols.forEach((c, ci) => {
          area += c.area;
          c.pieces.forEach((pc) => pcs.push(Object.assign({ wall: w, seg: k, col: ci }, pc)));
          // stik: panel baǵanaları arasında hám eki paneldiń shegarasında (reyka ishinde stik joq)
          if ((ci > 0 && P.kind !== 'reyka') || (ci === 0 && k > 0 && srs[k - 1].p)) joints.push({ wall: w, u: c.c0, h: stikH(c.c0, ops[w], H) });
        });
        // biyik diywal: panel listleri ústi-ústine — kóldeneń stik
        if (P.kind !== 'reyka') for (let v = P.h; v < H - 0.01; v += P.h) joints.push({ wall: w, v, h: hLen(sr, v, ops[w]) });
        wrow.cols.push({ seg: k, p: sr.p, cols });
        wrow.area += area;
        const own = pack(pcs, P.w, P.h).length;
        const ex = wrow.items.find((x) => x.p === sr.p);
        if (ex) { ex.area += area; ex.pcs = ex.pcs.concat(pcs); ex.count = pack(ex.pcs, P.w, P.h).length; } else wrow.items.push({ p: sr.p, area, pcs, count: own });
        (byP[sr.p] = byP[sr.p] || { p: sr.p, pcs: [], walls: [], area: 0 });
        byP[sr.p].pcs.push(...pcs);
        byP[sr.p].area += area;
        const wa = byP[sr.p].walls.find((x) => x.wall === w);
        if (wa) wa.area += area; else byP[sr.p].walls.push({ wall: w, name: WALL_NAME[w], area });
      });
      perWall.push(wrow);
    });
    return { room, V, ops, perWall, byP, joints };
  }
  function hLen(sr, v, ops) { // kóldeneń stik uzınlıǵı: tesiklerden basqa jer
    let l = sr.b - sr.a;
    ops.forEach((o) => { if (o.v0 < v && o.v1 > v) l -= Math.max(0, Math.min(sr.b, o.u1) - Math.max(sr.a, o.u0)); });
    return Math.max(0, l);
  }
  function stikH(u, ops, H) { // stik biyikligi: tesik ústinde hám astında ǵana
    let h = H;
    ops.forEach((o) => { if (o.u0 < u - EPS && o.u1 > u + EPS) h -= o.v1 - o.v0; });
    return Math.max(0, h);
  }

  /* ---------------- joybardıń bir variantı (bir yamasa bir neshe bólme) ---------------- */
  function calc(project, vi, onlyRoom) {
    const rooms = onlyRoom != null ? [project.rooms[onlyRoom]] : project.rooms;
    const all = {};
    const roomsOut = [];
    let joints = [];
    rooms.forEach((room) => {
      const rc = calcRoom(room, vi);
      roomsOut.push(rc);
      joints = joints.concat(rc.joints.map((j) => Object.assign({ room: room.name }, j)));
      Object.values(rc.byP).forEach((b) => {
        const a = (all[b.p] = all[b.p] || { p: b.p, pcs: [], walls: [], area: 0 });
        a.pcs.push(...b.pcs.map((pc) => Object.assign({ room: room.name }, pc)));
        a.area += b.area;
        b.walls.forEach((w) => a.walls.push(Object.assign({ room: room.name }, w)));
      });
    });
    const V0 = (project.rooms[0].variants[vi] || {});
    const stikOn = !!stikColor(V0.stik);
    const items = Object.values(all).map((a) => {
      const P = panel(a.p);
      const sheets = pack(a.pcs, P.w, P.h);
      const n = sheets.length;
      const used = a.pcs.reduce((s, pc) => s + pc.w * pc.h, 0);
      const z = zapasOf(n);
      return { p: a.p, panel: P, area: a.area, walls: a.walls, sheets, n, zapas: z, count: n + z, waste: Math.max(0, n * P.w * P.h - used) };
    }).sort((a, b) => (a.panel.kind === 'reyka') - (b.panel.kind === 'reyka') || b.area - a.area);
    const sl = +CFG.stikLen || 2.8;
    const stik = stikOn ? { joints: joints.length, meters: joints.reduce((s, j) => s + j.h, 0), pieces: joints.reduce((s, j) => s + Math.ceil(j.h / sl - 1e-3), 0), color: V0.stik } : null;
    const panelsN = items.filter((i) => i.panel.kind !== 'reyka').reduce((s, i) => s + i.count, 0);
    const reykaN = items.filter((i) => i.panel.kind === 'reyka').reduce((s, i) => s + i.count, 0);
    const area = items.reduce((s, i) => s + i.area, 0);
    const glue = Math.ceil(items.reduce((s, i) => s + i.n * (i.panel.kind === 'reyka' ? i.panel.w / 1.22 : 1), 0) * (+CFG.gluePerSheet || 0.5));
    // baxası: tek baxası belgili bolsa
    const pr = CFG.prices || {};
    let sum = 0, priced = true;
    items.forEach((i) => { if (i.panel.price) sum += i.panel.price * i.count; else priced = false; });
    if (stik) { if (pr.stik) sum += pr.stik * stik.pieces; else priced = false; }
    if (glue) { if (pr.glue) sum += pr.glue * glue; else priced = false; }
    if (pr.montaj) sum += pr.montaj * area;
    return { rooms: roomsOut, items, stik, glue, panelsN, reykaN, area, sum, priced, anyPrice: sum > 0 };
  }

  function summary(c) {
    if (!c.items.length) return 'panelsiz';
    const a = r2(c.area).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m²';
    if (c.reykaN && c.panelsN) return c.panelsN + ' panel + ' + c.reykaN + ' reyka · ' + a;
    if (c.reykaN) return c.reykaN + ' reyka · ' + a;
    return c.panelsN + ' dana · ' + a;
  }

  /* ---------------- joybar ---------------- */
  function newProject(type, zid, style) {
    const z = zone(type, zid);
    const st = style || 'modern';
    const p = {
      v: 1, id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      name: '', type, zone: zid, style: st, vi: 1, ri: 0,
      created: Date.now(), updated: Date.now(), rooms: [], light: 'day', stikShow: true, client: ''
    };
    if (z && z.rooms) p.rooms = z.rooms.map((id) => newRoom(type, id, st));
    else p.rooms = [newRoom(type, zid, st)];
    const d = new Date();
    p.name = (z ? z.name : 'Joybar') + ', ' + String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0');
    return p;
  }

  /* ---------------- mebel (qosıw hám ózgertiw ushın) ----------------
     sizes — ólshem variantları (metr), sw — model (basqa túrge almastırıw), st — stil variantları,
     c — reń toparları (fabric, wood, metal, rug), wall/y — diywalǵa ilinedi, ceil — shiftten asıladı,
     lib: false — «Mebel qosıw» dizimine shıqpaydı (zona úlgilerinde hám modeller arasında isleydi) */
  const FAB_COLORS = [['#E9E4DC', 'Krem'], ['#CFC6BA', 'Bej'], ['#8C8278', 'Taup'], ['#6F7277', 'Kúlreń'], ['#3F4146', 'Grafit'], ['#2F3F66', 'Qoyı kók'], ['#56744A', 'Jasıl'], ['#C4929E', 'Pudra'], ['#7A4B34', 'Terrakota']];
  const WOOD_COLORS = [['#EFEAE2', 'Aq lak'], ['#D9C4A2', 'Ashıq emen'], ['#B08A62', 'Emen'], ['#6B4A32', 'Jańǵaq'], ['#3B2A1E', 'Qoyı jańǵaq'], ['#1E1F22', 'Qara']];
  const METAL_COLORS = [['#1F2023', 'Qara'], ['#B8914B', 'Altın'], ['#C9CCCF', 'Xrom'], ['#7A5C3E', 'Bronza']];
  const RUG_COLORS = [['#E7DDCE', 'Bej'], ['#D6D6D6', 'Kúlreń'], ['#D8B4BC', 'Pudra'], ['#CED1D8', 'Kókshil'], ['#F2EFEA', 'Aq']];
  const PALETTES = { fabric: FAB_COLORS, wood: WOOD_COLORS, metal: METAL_COLORS, rug: RUG_COLORS };
  const PAL_NAME = { fabric: 'Gezleme', wood: 'Aǵash / lak', metal: 'Metall', rug: 'Reńi' };
  const FAB_TYPES = [['', 'Gezleme'], ['barxat', 'Barxat'], ['teri', 'Teri'], ['bukle', 'Buklé']];
  const SOFA_SW = [['sofa', 'Zamanagóy'], ['chesterfield', 'Chesterfield'], ['modularSofa', 'Modullı']];
  const ARM_SW = [['armchair', 'Ápiwayı'], ['wingChair', 'Qulaqlı'], ['tubChair', 'Dóńgelek']];
  const CHAIR_SW = [['chair', 'Ápiwayı'], ['softChair', 'Jumsaq']];
  const DIN_SW = [['dining', 'Tórtmúyesh'], ['roundDining', 'Dóńgelek']];
  const RUG_SW = [['rug', 'Naǵıslı'], ['shag', 'Túkli']];
  const BENCH_SW = [['bench', 'Jumsaq'], ['bolster', 'Valikli']];
  const FW = ['fabric', 'wood'];
  const FURN = [
    { k: 'sofa', name: 'Divan', sw: SOFA_SW, st: [['', 'Tuwrı'], ['corner', 'Múyeshli']], sizes: [1.8, 2.2, 2.6, 3.0], c: FW },
    { k: 'armchair', name: 'Kreslo', sw: ARM_SW, c: FW },
    { k: 'coffee', name: 'Jurnal stolı', st: [['', 'Tórtmúyesh'], ['round', 'Dóńgelek']], sizes: [0.9, 1.1, 1.3], c: ['metal', 'wood'] },
    { k: 'rug', name: 'Gilem', sw: RUG_SW, sizes: [1.8, 2.4, 3.0] },
    { k: 'shag', name: 'Túkli gilem', sw: RUG_SW, sizes: [1.8, 2.4, 3.0], c: ['rug'] },
    { k: 'tvstand', name: 'TV tumba', sizes: [1.4, 1.8, 2.2, 2.6], c: ['wood'] },
    { k: 'tv', name: 'Televizor', sizes: [1.25, 1.45, 1.65], y: 1.3, wall: true },
    { k: 'plant', name: 'Gúl', sizes: [0.9, 1.2, 1.6] },
    { k: 'lamp', name: 'Torsher', c: ['metal'] },
    { k: 'bed', name: 'Krovat', st: [['', 'Modern'], ['classic', 'Neoklassik'], ['wood', 'Aǵash']], sizes: [0.9, 1.4, 1.6, 1.8, 2.0], c: ['fabric'] },
    { k: 'nightstand', name: 'Tumbochka', st: [['', 'Ápiwayı'], ['classic', 'Klassik'], ['wood', 'Aǵash']], c: ['wood'] },
    { k: 'wardrobe', name: 'Shkaf', st: [['', 'Jabıq'], ['mirror', 'Aynalı']], sizes: [1.2, 1.8, 2.4], c: ['wood'] },
    { k: 'dining', name: 'Awqat stolı', sw: DIN_SW, sizes: [1.2, 1.6, 2.0, 2.4], c: ['wood', 'fabric'] },
    { k: 'desk', name: 'Jazıw stolı', sizes: [1.2, 1.5, 1.8], c: ['wood'] },
    { k: 'officeChair', name: 'Ofis kreslosı', c: ['fabric'] },
    { k: 'shelf', name: 'Kitap tekshesi', sizes: [1.2, 1.6, 2.0], c: ['wood'] },
    { k: 'bench', name: 'Banketka', sw: BENCH_SW, c: ['fabric', 'metal'] },
    { k: 'pouf', name: 'Pufik', c: ['fabric'] },
    { k: 'dresser', name: 'Pardaz stolı', c: ['wood', 'metal'] },
    { k: 'mirror', name: 'Ayna', y: 1.5, wall: true, c: ['metal'] },
    { k: 'pendant', name: 'Asma shıraq', ceil: true, st: [['', 'Gúmbez'], ['globe', 'Shar'], ['tube', 'Cilindr'], ['cone', 'Konus']], c: ['metal'] },
    { k: 'crystal', name: 'Billur qandil', ceil: true, c: ['metal'] },
    { k: 'seatRow', name: 'Kútiw orınlıqları', sizes: [1.3, 1.9, 2.5], c: ['fabric', 'metal'] },
    { k: 'vitrina', name: 'Shiyshe vitrina', sizes: [0.9, 1.3, 1.8] },
    { k: 'clothesRack', name: 'Kiyim ilgish', sizes: [1.0, 1.4, 1.8], c: ['metal', 'wood'] },
    { k: 'whiteboard', name: 'Doska', sizes: [1.2, 1.8, 2.4], y: 1.45, wall: true },
    { k: 'barberChair', name: 'Barber kreslo', c: ['metal'] },
    { k: 'massageTable', name: 'Massaj stolı', c: FW },
    { k: 'dentalChair', name: 'Stomatologiya kreslosı', c: ['fabric'] },
    { k: 'treadmill', name: 'Júgiriw jolaǵı' },
    { k: 'gymBench', name: 'Trenajer orınlıǵı' },
    { k: 'kidsTable', name: 'Balalar stolı', c: ['wood'] },
    { k: 'banquetTable', name: 'Banket stolı', sizes: [1.5, 1.8] },
    { k: 'tapchan', name: 'Tapchan (súri)', c: ['fabric'] },
    { k: 'chesterfield', name: 'Chesterfield divan', sw: SOFA_SW, sizes: [1.8, 2.2, 2.6], c: FW },
    { k: 'modularSofa', name: 'Modullı divan', sw: SOFA_SW, sizes: [2.4, 2.8, 3.2], c: ['fabric'] },
    { k: 'wingChair', name: 'Qulaqlı kreslo', sw: ARM_SW, c: FW },
    { k: 'tubChair', name: 'Dóńgelek kreslo', sw: ARM_SW, c: FW },
    { k: 'softChair', name: 'Jumsaq stul', sw: CHAIR_SW, c: FW },
    { k: 'roundDining', name: 'Dóńgelek stol', sw: DIN_SW, sizes: [1.0, 1.2, 1.4], c: ['wood', 'fabric'] },
    // qosımsha (zonalardan)
    { k: 'counter', name: 'As úy shkafı', sizes: [1.2, 2.4, 3.0] },
    { k: 'reception', name: 'Resepshn', sizes: [1.8, 2.4, 3.0] },
    { k: 'vanity', name: 'Rakovina' },
    { k: 'bath', name: 'Vanna' },
    // tek zona úlgilerinde hám model almastırıwda
    { k: 'chair', name: 'Stul', sw: CHAIR_SW, c: FW, lib: false },
    { k: 'table', name: 'Stol', sizes: [1.2, 1.4, 1.8], c: ['wood'], lib: false },
    { k: 'roundTable', name: 'Kafe stolı', lib: false },
    { k: 'bolster', name: 'Banketka', sw: BENCH_SW, c: ['wood'], lib: false }
  ];
  const furn = (k) => FURN.find((f) => f.k === k);
  // tayar dizaynlar (súwretleri: img/d-<id>.jpg — tools/studio-renders.js jasaydı)
  const DESIGNS = [
    { id: 'tv-kalakatta', name: 'TV zona — Kalakatta hám jańǵaq', type: 'kvartira', zone: 'living', style: 'modern', vi: 2 },
    { id: 'jatin-aq-emen', name: 'Jatın bólme — aq emen', type: 'kvartira', zone: 'bedroom', style: 'minimal', vi: 1 },
    { id: 'neoklassika', name: 'Neoklassika mehmanxana', type: 'uy', zone: 'living', style: 'neoclassic', vi: 2 },
    { id: 'loft-kabinet', name: 'Loft kabinet — beton hám venge', type: 'kvartira', zone: 'cabinet', style: 'loft', vi: 1 },
    { id: 'resepshn-markina', name: 'Resepshn — Qara Markina', type: 'obyekt', zone: 'reception', style: 'modern', vi: 1, swap: { 'marble-calacatta': 'marble-marquina', 'wood-walnut': 'wood-teak' } },
    { id: 'asuy-karrara', name: 'As úy — Karrara mramor', type: 'kvartira', zone: 'kitchen', style: 'neoclassic', vi: 1 },
    { id: 'kafe-loft', name: 'Kafe — loft stilinde', type: 'obyekt', zone: 'cafe', style: 'loft', vi: 2 },
    { id: 'salon-oniks', name: 'Gózzallıq salonı — oniks hám altın', type: 'obyekt', zone: 'salon', style: 'neoclassic', vi: 1, swap: { 'marble-carrara': 'onyx-beige', 'solid-milk': 'metal-gold' } },
    { id: 'balalar-zaytun', name: 'Balalar bólmesi — záytún reń', type: 'kvartira', zone: 'kids', style: 'minimal', vi: 1, swap: { 'wood-white-oak': 'solid-olive' } },
    { id: 'jatin-jasil', name: 'Jatın bólme — jasıl mramor', type: 'kvartira', zone: 'bedroom', style: 'modern', vi: 2, swap: { 'marble-calacatta': 'marble-verde', 'reyka-walnut': 'reyka-oak' } },
    { id: 'ofis-kulren', name: 'Ofis — kúlreń emen', type: 'obyekt', zone: 'boss', style: 'modern', vi: 1, swap: { 'marble-calacatta': 'wood-grey-oak', 'wood-walnut': 'stone-slate' } },
    { id: 'koridor-kok', name: 'Koridor — tereń kók hám altın', type: 'kvartira', zone: 'hall', style: 'modern', vi: 1, swap: { 'marble-calacatta': 'solid-navy', 'wood-walnut': 'metal-gold' } }
  ];

  // tayar dizayndan joybar
  function fromDesign(d) {
    const p = newProject(d.type, d.zone, d.style);
    p.vi = d.vi;
    if (d.swap) p.rooms.forEach((r) => r.variants.forEach((v) => Object.values(v.walls).forEach((w) => w.segs.forEach((s) => { if (s.p && d.swap[s.p]) s.p = d.swap[s.p]; }))));
    p.name = d.name;
    return p;
  }

  window.NeoModel = {
    DESIGNS, fromDesign,
    FURN, furn, PALETTES, PAL_NAME, FAB_TYPES,
    CFG, GROUPS, PANELS, panel, addCustom, WALLS, WALL_NAME, OPP, STYLES, STIK, stikColor, VARIANTS, TYPES, ZONES, zone,
    wallLen, wallsOf, newRoom, makeVariants, openings, segRanges, columns, pack, calc, calcRoom, summary, newProject, winAuto, clamp, r2
  };
})();
