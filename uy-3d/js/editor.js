/* Үй 3D — сызылма редакторы (2D canvas). Дийўал сызыў, жылжытыў, өшириў; есик-терезе қойыў; масштаб.
   Дүнья координатасы — метр; экран = метр × k + (ox, oy). Фонда жүкленген сызылма сүўрети турады. */
import { topo, wlen, segDist, inPoly, uid, OPS, T_IN, clampOp, bounds } from './plan.js?v=f184070';
import { TYPES } from './furnish.js?v=f184070';

const INK = '#211d19', ACC = '#D93A2B', GRID = '#e6dfd3';
const fmt = v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');

export class Editor {
  constructor(cv, hooks = {}) {
    this.cv = cv; this.g = cv.getContext('2d'); this.hooks = hooks; this.k = 60; this.ox = 60; this.oy = 60; this.tool = 'select'; this.sel = null; this.bg = null; this.draft = null; this.meas = null;
    new ResizeObserver(() => this.resize()).observe(cv.parentElement); this.bind(); this.resize();
  }
  resize() {
    const p = this.cv.parentElement, dpr = Math.min(2, devicePixelRatio || 1), w = p.clientWidth, h = p.clientHeight; if (!w || !h) return;
    this.cv.width = w * dpr; this.cv.height = h * dpr; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.w = w; this.h = h; this.dpr = dpr; if (this.plan && this.fitted !== false) this.fit(); else this.draw();
  }
  setPlan(plan, fit = true) { this.plan = plan; this.sel = null; this.draft = null; this.refresh(); if (fit) this.fit(); else this.draw(); }
  refresh() { this.T = topo(this.plan); }
  fit() {
    if (!this.w) return; const b = bounds(this.plan); let x0 = b.x0, y0 = b.y0, x1 = b.x1, y1 = b.y1;
    if (this.bg && !this.plan.walls.length) { x0 = this.bg.x; y0 = this.bg.y; x1 = x0 + this.bg.img.width * this.bg.mpp; y1 = y0 + this.bg.img.height * this.bg.mpp; }
    const wide = this.w > 700, m = Math.min(70, this.w * 0.1), top = wide ? 40 : 64, lm = wide ? 96 : m, bm = wide ? 40 : 84;
    this.k = Math.max(8, Math.min(160, Math.min((this.w - lm - m) / Math.max(1, x1 - x0), (this.h - top - bm) / Math.max(1, y1 - y0))));
    this.ox = lm + (this.w - lm - m - (x1 - x0) * this.k) / 2 - x0 * this.k; this.oy = top + (this.h - top - bm - (y1 - y0) * this.k) / 2 - y0 * this.k; this.fitted = true; this.draw();
  }
  setTool(t) { this.tool = t; this.draft = null; this.meas = null; if (t !== 'select') this.select(null); this.cv.style.cursor = t === 'select' ? 'default' : 'crosshair'; this.draw(); }
  select(s) { this.sel = s; if (this.hooks.onSelect) this.hooks.onSelect(s); this.draw(); }
  S(x, y) { return [x * this.k + this.ox, y * this.k + this.oy]; }
  Wd(px, py) { return [(px - this.ox) / this.k, (py - this.oy) / this.k]; }
  wall(id) { return this.plan.walls.find(w => w.id === id); }

  /* ---------- жабысыў ---------- */
  snap(x, y, o = {}) {
    const tol = o.tol || 11 / this.k, P = this.plan, skip = o.skip || new Set();
    for (const w of P.walls) { if (skip.has(w)) continue; for (const [ex, ey] of [[w.x1, w.y1], [w.x2, w.y2]]) if (Math.hypot(ex - x, ey - y) < tol) return { x: ex, y: ey, kind: 'end' }; }
    let ax = null, ay = null; // ось: басланғыш ноқат пенен бир сызықта
    if (o.from) { const dx = Math.abs(x - o.from.x), dy = Math.abs(y - o.from.y); if (dx < Math.max(tol, dy * 0.09)) { x = o.from.x; ax = 1; } else if (dy < Math.max(tol, dx * 0.09)) { y = o.from.y; ay = 1; } }
    // дийўал сызығына
    let best = null;
    for (const w of P.walls) { if (skip.has(w)) continue; const [d, t] = segDist(x, y, w.x1, w.y1, w.x2, w.y2); if (d < tol && (!best || d < best.d)) best = { d, w, t }; }
    if (best) {
      const w = best.w, wx = w.x2 - w.x1, wy = w.y2 - w.y1;
      if (ax && Math.abs(wx) > 1e-6) { const t = (x - w.x1) / wx; if (t >= 0 && t <= 1) return { x, y: w.y1 + wy * t, kind: 'wall' }; }
      if (ay && Math.abs(wy) > 1e-6) { const t = (y - w.y1) / wy; if (t >= 0 && t <= 1) return { x: w.x1 + wx * t, y, kind: 'wall' }; }
      return { x: w.x1 + wx * best.t, y: w.y1 + wy * best.t, kind: 'wall' };
    }
    // басқа ушлар менен тегислеў
    let gx = null, gy = null;
    for (const w of P.walls) { if (skip.has(w)) continue; for (const [ex, ey] of [[w.x1, w.y1], [w.x2, w.y2]]) { if (!ax && Math.abs(ex - x) < tol * 0.7) gx = ex; if (!ay && Math.abs(ey - y) < tol * 0.7) gy = ey; } }
    const r = v => Math.round(v / 0.05) * 0.05;
    return { x: ax ? x : gx ?? r(x), y: ay ? y : gy ?? r(y), kind: gx != null || gy != null ? 'align' : 'grid', gx, gy };
  }

  /* ---------- тийиў ---------- */
  hitOp(x, y) { for (const o of this.plan.ops) { const w = this.wall(o.wall); if (!w) continue; const L = wlen(w), dx = (w.x2 - w.x1) / L, dy = (w.y2 - w.y1) / L, s = (x - w.x1) * dx + (y - w.y1) * dy, d = Math.abs((x - w.x1) * -dy + (y - w.y1) * dx); if (Math.abs(s - o.at) < o.w / 2 && d < (w.t || T_IN) / 2 + 9 / this.k) return o; } return null; }
  hitWall(x, y) { let best = null; for (const w of this.plan.walls) { const [d] = segDist(x, y, w.x1, w.y1, w.x2, w.y2); if (d < (w.t || T_IN) / 2 + 9 / this.k && (!best || d < best.d)) best = { w, d }; } return best && best.w; }
  hitRoom(x, y) { return this.T.rooms.find(r => inPoly(r.poly, x, y) && !r.holes.some(h => inPoly(h, x, y))); }
  hitHandle(x, y) { const s = this.sel; if (!s || s.type !== 'wall') return 0; const w = this.wall(s.id); if (!w) return 0; const tol = 14 / this.k; return Math.hypot(w.x1 - x, w.y1 - y) < tol ? 1 : Math.hypot(w.x2 - x, w.y2 - y) < tol ? 2 : 0; }

  bind() {
    const cv = this.cv, P = new Map(); let drag = null, pinch = null, down = null; cv.style.touchAction = 'none';
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => {
      if (!this.plan) return; cv.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e));
      if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 }; drag = null; this.draft && (this.draft.live = null); return; }
      const [px, py] = pos(e), [x, y] = this.Wd(px, py); down = { px, py, moved: false, t: performance.now() };
      if (this.tool === 'select') {
        const h = this.hitHandle(x, y);
        if (h) { const w = this.wall(this.sel.id), ex = h === 1 ? w.x1 : w.x2, ey = h === 1 ? w.y1 : w.y2; drag = { kind: 'end', w, h, fol: this.followers([[ex, ey]], w), from: h === 1 ? { x: w.x2, y: w.y2 } : { x: w.x1, y: w.y1 } }; return; }
        const o = this.hitOp(x, y); if (o) { this.select({ type: 'op', id: o.id }); drag = { kind: 'op', o }; return; }
        const w = this.hitWall(x, y); if (w) { this.select({ type: 'wall', id: w.id }); drag = { kind: 'wall', w, x0: x, y0: y, a: [w.x1, w.y1, w.x2, w.y2], fol: this.followers([[w.x1, w.y1], [w.x2, w.y2]], w, true) }; return; }
        drag = { kind: 'pan', ox: this.ox, oy: this.oy };
      } else if (this.tool === 'wall') {
        const s = this.snap(x, y, { from: this.draft && this.draft.a });
        if (!this.draft) this.draft = { a: { x: s.x, y: s.y }, live: { x: s.x, y: s.y }, fresh: true }; else this.draft.fresh = false;
        drag = { kind: 'draw' };
      } else drag = { kind: 'pan', ox: this.ox, oy: this.oy, tap: true };
    });
    cv.addEventListener('pointermove', e => {
      if (!this.plan) return; const had = P.has(e.pointerId); if (had) P.set(e.pointerId, pos(e));
      const [px, py] = pos(e), [x, y] = this.Wd(px, py);
      if (pinch && P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, f = d / pinch.d, nk = Math.max(6, Math.min(400, this.k * f)), r = nk / this.k; this.ox = cx - (pinch.cx - this.ox) * r; this.oy = cy - (pinch.cy - this.oy) * r; this.k = nk; pinch = { d, cx, cy }; this.fitted = false; this.draw(); return; }
      if (down && Math.hypot(px - down.px, py - down.py) > 6) down.moved = true;
      if (!had || !drag) { if (this.tool === 'wall' && this.draft) { const s = this.snap(x, y, { from: this.draft.a }); this.draft.live = { x: s.x, y: s.y }; this.draw(); } return; }
      if (drag.kind === 'pan') { if (down.moved) { this.ox = drag.ox + px - down.px; this.oy = drag.oy + py - down.py; this.fitted = false; this.draw(); } }
      else if (drag.kind === 'draw') { const s = this.snap(x, y, { from: this.draft.a }); this.draft.live = { x: s.x, y: s.y }; this.draw(); }
      else if (drag.kind === 'end' && down.moved) {
        const s = this.snap(x, y, { from: drag.from, skip: new Set([drag.w, ...drag.fol.map(f => f.w)]) });
        if (drag.h === 1) { drag.w.x1 = s.x; drag.w.y1 = s.y; } else { drag.w.x2 = s.x; drag.w.y2 = s.y; }
        for (const f of drag.fol) { if (f.e === 1) { f.w.x1 = s.x; f.w.y1 = s.y; } else { f.w.x2 = s.x; f.w.y2 = s.y; } }
        drag.ch = true; this.refresh(); this.draw();
      } else if (drag.kind === 'wall' && down.moved) {
        const w = drag.w, L = Math.hypot(drag.a[2] - drag.a[0], drag.a[3] - drag.a[1]) || 1, nx = -(drag.a[3] - drag.a[1]) / L, ny = (drag.a[2] - drag.a[0]) / L;
        let d = (x - drag.x0) * nx + (y - drag.y0) * ny; d = Math.round(d / 0.05) * 0.05; const mx = nx * d, my = ny * d;
        w.x1 = drag.a[0] + mx; w.y1 = drag.a[1] + my; w.x2 = drag.a[2] + mx; w.y2 = drag.a[3] + my;
        for (const f of drag.fol) { if (f.e === 1) { f.w.x1 = f.x + mx; f.w.y1 = f.y + my; } else { f.w.x2 = f.x + mx; f.w.y2 = f.y + my; } }
        drag.ch = true; this.refresh(); this.draw();
      } else if (drag.kind === 'op' && down.moved) {
        const o = drag.o, w = this.wall(o.wall), L = wlen(w), s = ((x - w.x1) * (w.x2 - w.x1) + (y - w.y1) * (w.y2 - w.y1)) / L;
        o.at = Math.round(s / 0.05) * 0.05; clampOp(this.plan, o); drag.ch = true; this.draw();
      }
    });
    const up = e => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (P.size < 2) pinch = null;
      if (!drag || !down) { drag = null; return; }
      const [px, py] = pos(e), [x, y] = this.Wd(px, py), tap = !down.moved;
      if (drag.kind === 'draw') {
        const a = this.draft.a, s = this.snap(x, y, { from: a }), len = Math.hypot(s.x - a.x, s.y - a.y);
        if (len >= 0.2 && !(tap && this.draft.fresh)) { this.addWall(a.x, a.y, s.x, s.y); this.draft = { a: { x: s.x, y: s.y }, live: { x: s.x, y: s.y }, fresh: true }; }
        else if (tap && !this.draft.fresh && len < 0.2) this.draft = null; // сол ноқатқа қайта басыў — сызыўды тамамлаў
        this.draw();
      } else if ((drag.kind === 'end' || drag.kind === 'wall' || drag.kind === 'op') && drag.ch) { this.cleanup(); this.commit(drag.kind === 'op' ? 'op' : 'walls'); }
      else if (drag.kind === 'pan' && tap) this.tap(x, y);
      drag = null; down = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); const [px, py] = pos(e), f = Math.exp(-e.deltaY * 0.0015), nk = Math.max(6, Math.min(400, this.k * f)), r = nk / this.k; this.ox = px - (px - this.ox) * r; this.oy = py - (py - this.oy) * r; this.k = nk; this.fitted = false; this.draw(); }, { passive: false });
    cv.addEventListener('dblclick', () => { if (this.tool === 'wall') { this.draft = null; this.draw(); } });
  }
  // ушлары менен бирге жылжыйтуғын басқа дийўаллар
  followers(pts, self, onBody) {
    const out = [];
    for (const w of this.plan.walls) { if (w === self) continue; for (const e of [1, 2]) { const x = e === 1 ? w.x1 : w.x2, y = e === 1 ? w.y1 : w.y2; if (pts.some(p => Math.hypot(p[0] - x, p[1] - y) < 0.04) || onBody && segDist(x, y, self.x1, self.y1, self.x2, self.y2)[0] < 0.04) out.push({ w, e, x, y }); } }
    return out;
  }
  tap(x, y) {
    const t = this.tool;
    if (t === 'select') { const r = this.hitRoom(x, y); this.select(r ? { type: 'room', id: r.id } : null); return; }
    if (t === 'door' || t === 'window' || t === 'entry' || t === 'arch') {
      const w = this.hitWall(x, y); if (!w) { if (this.hooks.onToast) this.hooks.onToast('Дийўалдың үстине басың'); return; }
      const L = wlen(w), s = ((x - w.x1) * (w.x2 - w.x1) + (y - w.y1) * (w.y2 - w.y1)) / L, def = OPS[t];
      const o = { id: uid('o'), wall: w.id, type: t, at: Math.round(s / 0.05) * 0.05, ...def }; if (!clampOp(this.plan, o)) return;
      if (t === 'door') { const e = this.T.edges.find(e => e.wall === w && o.at > e.s0 && o.at < e.s1); if (e && (e.L === null) !== (e.R === null)) Object.assign(o, { type: 'entry', ...OPS.entry }); } // сыртқы дийўалда — кириў есиги
      this.plan.ops.push(o); this.commit('op'); this.select({ type: 'op', id: o.id }); return;
    }
    if (t === 'erase') { const o = this.hitOp(x, y); if (o) { this.plan.ops = this.plan.ops.filter(q => q !== o); this.commit('op'); return; } const w = this.hitWall(x, y); if (w) this.removeWall(w.id); return; }
    if (t === 'scale') {
      const s = this.snap(x, y); if (!this.meas) { this.meas = { a: s }; this.draw(); return; }
      const d = Math.hypot(s.x - this.meas.a.x, s.y - this.meas.a.y); this.meas.b = s; this.draw(); if (d > 0.05 && this.hooks.onMeasure) this.hooks.onMeasure(d); this.meas = null; this.draw();
    }
  }
  // дийўалды өзине перпендикуляр d метрге жылжытыў (жалғасқан дийўаллар менен бирге)
  moveWall(id, d) { const w = this.wall(id); if (!w) return; const L = wlen(w) || 1; this.shiftWall(id, -(w.y2 - w.y1) / L * d, (w.x2 - w.x1) / L * d); }
  // дийўалды (vx, vy) векторына көшириў: оған тутасқан дийўаллардың ушлары бирге жүреди
  shiftWall(id, vx, vy) {
    const w = this.wall(id); if (!w) return; const fol = this.followers([[w.x1, w.y1], [w.x2, w.y2]], w, true);
    w.x1 += vx; w.y1 += vy; w.x2 += vx; w.y2 += vy; for (const f of fol) { if (f.e === 1) { f.w.x1 = f.x + vx; f.w.y1 = f.y + vy; } else { f.w.x2 = f.x + vx; f.w.y2 = f.y + vy; } }
    this.cleanup(); this.refresh(); this.draw();
  }
  // дийўалдың узынлығын өзгертиў: ушындағы көлденең дийўал пүтини менен жылжыйды (үй кеңейеди), болмаса тек ушы созылады
  setLength(id, v) {
    const w = this.wall(id); if (!w) return; const L = wlen(w) || 1, dx = (w.x2 - w.x1) / L, dy = (w.y2 - w.y1) / L, vx = dx * (v - L), vy = dy * (v - L), fol = this.followers([[w.x2, w.y2]], w);
    const perp = fol.find(f => { const l = wlen(f.w) || 1; return Math.abs(((f.w.x2 - f.w.x1) * dx + (f.w.y2 - f.w.y1) * dy) / l) < 0.35; });
    if (perp) return this.shiftWall(perp.w.id, vx, vy);
    w.x2 += vx; w.y2 += vy; for (const f of fol) { if (f.e === 1) { f.w.x1 = w.x2; f.w.y1 = w.y2; } else { f.w.x2 = w.x2; f.w.y2 = w.y2; } }
    this.cleanup(); this.refresh(); this.draw();
  }
  addWall(x1, y1, x2, y2) { const w = { id: uid('w'), x1, y1, x2, y2, t: T_IN }; this.plan.walls.push(w); this.commit('walls'); return w; }
  removeWall(id) { this.plan.walls = this.plan.walls.filter(w => w.id !== id); this.plan.ops = this.plan.ops.filter(o => o.wall !== id); if (this.sel && this.sel.id === id) this.sel = null; this.commit('walls'); if (this.hooks.onSelect) this.hooks.onSelect(this.sel); }
  // жүдә қысқа қалған дийўаллар ҳәм орны жоқ есик-терезелер алып тасланады
  cleanup() { const P = this.plan; P.walls = P.walls.filter(w => wlen(w) > 0.08); P.ops = P.ops.filter(o => clampOp(P, o)); }
  commit(kind) { this.refresh(); this.draw(); if (this.hooks.onChange) this.hooks.onChange(kind); }
  // сызылманы f есе үлкейтиў (масштаб дүзетиў)
  rescale(f) {
    const P = this.plan; for (const w of P.walls) { w.x1 *= f; w.y1 *= f; w.x2 *= f; w.y2 *= f; } for (const o of P.ops) { o.at *= f; if (o.auto) o.w = Math.max(0.6, Math.min(o.type === 'window' ? 4 : 1.8, o.w * f)); } for (const r of P.rooms) { r.x *= f; r.y *= f; } for (const i of P.items) { i.x *= f; i.y *= f; }
    if (this.bg) { this.bg.mpp *= f; this.bg.x *= f; this.bg.y *= f; } this.cleanup(); this.refresh(); this.fit(); if (this.hooks.onChange) this.hooks.onChange('walls');
  }

  /* ---------- сызыў ---------- */
  draw() {
    if (this.rq) return; this.rq = requestAnimationFrame(() => { this.rq = 0; this.paint(); });
  }
  paint() {
    const g = this.g, k = this.k; if (!this.w) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.fillStyle = '#FBF9F4'; g.fillRect(0, 0, this.w, this.h);
    // тор: 1 м
    const [x0, y0] = this.Wd(0, 0), [x1, y1] = this.Wd(this.w, this.h), step = k < 14 ? 5 : 1;
    g.lineWidth = 1; g.strokeStyle = GRID; g.beginPath();
    for (let x = Math.floor(x0 / step) * step; x <= x1; x += step) { const sx = Math.round(x * k + this.ox) + .5; g.moveTo(sx, 0); g.lineTo(sx, this.h); }
    for (let y = Math.floor(y0 / step) * step; y <= y1; y += step) { const sy = Math.round(y * k + this.oy) + .5; g.moveTo(0, sy); g.lineTo(this.w, sy); }
    g.stroke();
    if (this.bg && this.bg.a > 0.01) { g.globalAlpha = this.bg.a; const [sx, sy] = this.S(this.bg.x, this.bg.y); g.drawImage(this.bg.img, sx, sy, this.bg.img.width * this.bg.mpp * k, this.bg.img.height * this.bg.mpp * k); g.globalAlpha = 1; }
    if (!this.plan) return;
    const T = this.T, N = T.nodes, sel = this.sel;
    // бөлмелер
    for (const r of T.rooms) {
      g.beginPath(); r.poly.forEach((p, i) => { const [sx, sy] = this.S(p[0], p[1]); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.closePath();
      for (const h of r.holes) { h.forEach((p, i) => { const [sx, sy] = this.S(p[0], p[1]); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.closePath(); }
      g.fillStyle = sel && sel.type === 'room' && sel.id === r.id ? 'rgba(217,58,43,.13)' : this.bg && this.bg.a > 0.2 ? 'rgba(201,165,107,.14)' : 'rgba(201,165,107,.2)'; g.fill('evenodd');
    }
    // дийўаллар
    for (const e of T.edges) {
      const a = N[e.u], b = N[e.v], L = Math.hypot(b.x - a.x, b.y - a.y), dx = (b.x - a.x) / L, dy = (b.y - a.y) / L, nx = -dy * e.t / 2, ny = dx * e.t / 2, ax = a.x - dx * e.ext[0], ay = a.y - dy * e.ext[0], bx = b.x + dx * e.ext[1], by = b.y + dy * e.ext[1];
      g.beginPath(); [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]].forEach((p, i) => { const [sx, sy] = this.S(p[0], p[1]); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.closePath();
      g.fillStyle = sel && sel.type === 'wall' && sel.id === e.wall.id ? ACC : this.bg && this.bg.a > 0.2 ? 'rgba(33,29,25,.82)' : INK; g.fill();
    }
    // топологияға кирмеген (жүдә қысқа) дийўаллар да көринсин
    // есик-терезе
    for (const o of this.plan.ops) {
      const w = this.wall(o.wall); if (!w) continue; const L = wlen(w), dx = (w.x2 - w.x1) / L, dy = (w.y2 - w.y1) / L, nx = -dy, ny = dx, t = (w.t || T_IN) / 2 + 0.5 / k, cx = w.x1 + dx * o.at, cy = w.y1 + dy * o.at, hw = o.w / 2, on = sel && sel.type === 'op' && sel.id === o.id;
      const q = (u, v) => this.S(cx + dx * u + nx * v, cy + dy * u + ny * v), poly = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
      poly([q(-hw, t), q(hw, t), q(hw, -t), q(-hw, -t)]); g.fillStyle = '#FBF9F4'; g.fill(); g.strokeStyle = on ? ACC : INK; g.lineWidth = on ? 2.2 : 1.2;
      if (o.type === 'window') { g.stroke(); g.beginPath(); for (const v of [-t / 3, t / 3]) { const a = q(-hw, v), b = q(hw, v); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.strokeStyle = on ? ACC : '#3f7fa6'; g.stroke(); }
      else if (o.type === 'arch') { g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); }
      else {
        const hs = o.hinge === 1 ? 1 : -1, sw = o.swing === -1 ? -1 : 1, h = q(hs * hw, sw * t), tip = q(hs * hw, sw * (t + o.w)), end = q(-hs * hw, sw * t);
        g.beginPath(); g.moveTo(h[0], h[1]); g.lineTo(tip[0], tip[1]); g.lineWidth = o.type === 'entry' ? 3 : 2; g.stroke();
        const a0 = Math.atan2(tip[1] - h[1], tip[0] - h[0]), a1 = Math.atan2(end[1] - h[1], end[0] - h[0]); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        g.beginPath(); g.arc(h[0], h[1], o.w * k, a0, a0 + da, da < 0); g.lineWidth = 1; g.stroke();
      }
    }
    // өлшемлер
    if (k >= 26) {
      g.font = '600 11px Manrope, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const bc = bounds(this.plan);
      for (const w of this.plan.walls) {
        const L = wlen(w); if (L * k < 46) continue; const dx = (w.x2 - w.x1) / L, dy = (w.y2 - w.y1) / L, off = ((w.t || T_IN) / 2) * k + 10, [mx, my] = this.S((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2);
        let a = Math.atan2(dy, dx); if (a > Math.PI / 2 || a <= -Math.PI / 2) a += Math.PI;
        const sg = (((w.x1 + w.x2) / 2 - bc.cx) * -dy + ((w.y1 + w.y2) / 2 - bc.cy) * dx) >= 0 ? 1 : -1;
        g.save(); g.translate(mx - dy * off * sg, my + dx * off * sg); g.rotate(a);
        const tx = fmt(L), tw = g.measureText(tx).width + 8; g.fillStyle = 'rgba(251,249,244,.86)'; g.fillRect(-tw / 2, -8, tw, 16); g.fillStyle = sel && sel.id === w.id ? ACC : '#6b5f56'; g.fillText(tx, 0, 0.5); g.restore();
      }
    }
    // бөлме атлары
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const r of T.rooms) {
      const [sx, sy] = this.S(r.c[0], r.c[1]), big = Math.sqrt(r.area) * k > 90; if (Math.sqrt(r.area) * k < 44) continue;
      g.font = `800 ${big ? 14 : 12}px Manrope, system-ui, sans-serif`; g.fillStyle = INK; g.fillText(TYPES[r.meta.type] || 'Бөлме', sx, sy - (big ? 8 : 6));
      g.font = `600 ${big ? 12 : 11}px Manrope, system-ui, sans-serif`; g.fillStyle = '#6b5f56'; g.fillText(fmt(r.area).replace(/,(\d)\d$/, ',$1') + ' м²', sx, sy + (big ? 9 : 7));
    }
    // таңланған дийўалдың ушлары
    if (sel && sel.type === 'wall') { const w = this.wall(sel.id); if (w) for (const [x, y] of [[w.x1, w.y1], [w.x2, w.y2]]) { const [sx, sy] = this.S(x, y); g.beginPath(); g.arc(sx, sy, 7, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = ACC; g.stroke(); } }
    // сызылып атырған дийўал
    if (this.draft) {
      const a = this.draft.a, b = this.draft.live || a, [ax, ay] = this.S(a.x, a.y), [bx, by] = this.S(b.x, b.y), L = Math.hypot(b.x - a.x, b.y - a.y);
      g.strokeStyle = ACC; g.lineWidth = Math.max(3, T_IN * k); g.globalAlpha = 0.75; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.globalAlpha = 1;
      g.beginPath(); g.arc(ax, ay, 5, 0, 7); g.fillStyle = ACC; g.fill();
      if (L > 0.1) { g.font = '800 13px Manrope, system-ui, sans-serif'; const tx = fmt(L) + ' м', tw = g.measureText(tx).width + 12; g.fillStyle = ACC; g.fillRect((ax + bx) / 2 - tw / 2, (ay + by) / 2 - 24, tw, 20); g.fillStyle = '#fff'; g.fillText(tx, (ax + bx) / 2, (ay + by) / 2 - 13.5); }
    }
    if (this.meas) { const [ax, ay] = this.S(this.meas.a.x, this.meas.a.y); g.beginPath(); g.arc(ax, ay, 6, 0, 7); g.fillStyle = '#1f6feb'; g.fill(); if (this.meas.b) { const [bx, by] = this.S(this.meas.b.x, this.meas.b.y); g.strokeStyle = '#1f6feb'; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } }
    // масштаб сызғышы
    const m = [0.5, 1, 2, 5, 10].find(v => v * k >= 60) || 10, ry = this.w > 700 ? this.h - 18 : 26; g.fillStyle = INK; g.fillRect(14, ry, m * k, 2); g.fillRect(14, ry - 4, 2, 6); g.fillRect(14 + m * k - 2, ry - 4, 2, 6);
    g.font = '700 11px Manrope, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(m + ' м', 20 + m * k, ry + 1);
  }
  // сызылманың сүўрети (жойбар мұқабасы ушын)
  thumb(size = 240) {
    const c = document.createElement('canvas'), b = bounds(this.plan), s = Math.min((size - 16) / Math.max(1, b.w), (size - 16) / Math.max(1, b.h)); c.width = c.height = size; const g = c.getContext('2d'); g.fillStyle = '#FBF9F4'; g.fillRect(0, 0, size, size);
    g.strokeStyle = INK; g.lineCap = 'square'; for (const w of this.plan.walls) { g.lineWidth = Math.max(1.5, (w.t || T_IN) * s); g.beginPath(); g.moveTo((w.x1 - b.cx) * s + size / 2, (w.y1 - b.cy) * s + size / 2); g.lineTo((w.x2 - b.cx) * s + size / 2, (w.y2 - b.cy) * s + size / 2); g.stroke(); }
    return c.toDataURL('image/jpeg', 0.7);
  }
}
