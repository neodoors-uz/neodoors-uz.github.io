/* Үй 3D — модели жоқ затлар кодтан жыйналады: ас үй гарнитуры, муздатқыш, ванна, душ, унитаз, раковина, айна,
   кир жуўыў машинасы ҳәм есик. Ҳәммеси: орайы координата басында, полда турады, алды +Z қа қарайды. */
import * as THREE from '../vendor/three.min.js';

export const PROPS = {
  kitchen: { n: 'Ас үй гарнитуры', w: 2.4, d: 0.6, h: 2.2, wall: true }, fridge: { n: 'Муздатқыш', w: 0.6, d: 0.66, h: 1.95, wall: true },
  bath: { n: 'Ванна', w: 1.7, d: 0.75, h: 0.58, wall: true }, shower: { n: 'Душ кабина', w: 0.9, d: 0.9, h: 2.05, wall: true }, toilet: { n: 'Унитаз', w: 0.38, d: 0.68, h: 0.8, wall: true },
  sink: { n: 'Раковина', w: 0.8, d: 0.47, h: 0.86, wall: true }, mirror: { n: 'Айна', w: 0.7, d: 0.03, h: 0.9, wall: true }, washer: { n: 'Кир жуўыў машинасы', w: 0.6, d: 0.56, h: 0.85, wall: true },
};

const mats = new Map();
const mat = (c, rough = 0.6, metal = 0, extra) => { const k = c + rough + metal + (extra ? JSON.stringify(extra) : ''); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...extra })); return mats.get(k); };
const chrome = () => mat('#d7dade', 0.18, 1), white = () => mat('#f6f6f4', 0.22), black = () => mat('#141516', 0.25);
const B = (g, m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
const RB = (g, m, w, h, d, x, y, z, r = 0.03) => { const o = new THREE.Mesh(new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); o.position.set(x, y, z); g.add(o); return o; };
const CY = (g, m, r, h, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
// кран: тик труба ҳәм ийилген ушы
const faucet = (g, x, y, z, h = 0.22) => { CY(g, chrome(), 0.014, h, x, y + h / 2, z); CY(g, chrome(), 0.012, 0.14, x, y + h, z + 0.06, Math.PI / 2); CY(g, chrome(), 0.012, 0.04, x, y + h - 0.02, z + 0.125); CY(g, chrome(), 0.022, 0.02, x, y + 0.01, z); };

export const KITCHEN = { aq: ['#f1f0ec', '#f1f0ec', '#c8a67a'], grafit: ['#3c3f42', '#f1f0ec', '#e9e6df'], jasil: ['#5d6b58', '#f1efe8', '#d8c7a6'], agash: ['#a87f55', '#f3f1ea', '#2c2c2d'], kok: ['#33495c', '#eeece6', '#d9c3a0'] };

const BUILD = {
  kitchen(it) {
    const g = new THREE.Group(), w = it.w || 2.4, d = 0.6, [lo, up, top] = KITCHEN[it.c] || KITCHEN.grafit;
    const mlo = mat(lo, 0.45), mup = mat(up, 0.45), mtop = mat(top, 0.3), body = mat('#e8e6e1', 0.7);
    B(g, mat('#1f2021', 0.6), w - 0.02, 0.1, d - 0.08, 0, 0.05, -0.04);                       // цоколь
    B(g, body, w, 0.72, d - 0.03, 0, 0.46, -0.015);                                            // корпус
    const n = Math.max(1, Math.round(w / 0.6)), mw = w / n, sinkAt = n > 2 ? 0 : -1, hobAt = n > 1 ? n - 1 : -1;
    for (let i = 0; i < n; i++) {                                                               // фасадлар
      const x = -w / 2 + mw * (i + 0.5);
      if (i === hobAt) { B(g, black(), mw - 0.006, 0.56, 0.02, x, 0.42, d / 2 - 0.005); B(g, chrome(), mw - 0.1, 0.02, 0.03, x, 0.66, d / 2 + 0.012); B(g, mlo, mw - 0.006, 0.1, 0.02, x, 0.77, d / 2 - 0.005); } // духовка
      else if (i % 2) { for (let k = 0; k < 3; k++) B(g, mlo, mw - 0.006, 0.234, 0.02, x, 0.1 + 0.12 + k * 0.24, d / 2 - 0.005); }
      else B(g, mlo, mw - 0.006, 0.714, 0.02, x, 0.46, d / 2 - 0.005);
    }
    B(g, mtop, w + 0.01, 0.04, d + 0.02, 0, 0.84, 0.005);                                      // столешница
    B(g, mat('#f2f1ed', 0.15), w, 0.56, 0.012, 0, 1.14, -d / 2 + 0.006);                       // фартук
    if (sinkAt >= 0) { const x = -w / 2 + mw * (sinkAt + 0.5); B(g, chrome(), 0.46, 0.006, 0.4, x, 0.862, 0.02); B(g, mat('#8d9093', 0.3, 1), 0.4, 0.004, 0.34, x, 0.866, 0.02); faucet(g, x, 0.86, -0.2, 0.26); }
    if (hobAt >= 0) { const x = -w / 2 + mw * (hobAt + 0.5); B(g, black(), 0.56, 0.008, 0.5, x, 0.864, 0.02); for (const [a, b] of [[-0.13, -0.1], [0.13, -0.1], [-0.13, 0.14], [0.13, 0.14]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.004, 6, 28), mat('#6b6e70', 0.4)); r.rotation.x = Math.PI / 2; r.position.set(x + a, 0.87, 0.02 + b); g.add(r); }
      B(g, chrome(), mw - 0.02, 0.06, 0.48, x, 1.55, -0.05); B(g, chrome(), 0.22, 0.6, 0.22, x, 1.88, -0.18); }                                   // вытяжка
    for (let i = 0; i < n; i++) { if (i === hobAt) continue; const x = -w / 2 + mw * (i + 0.5); B(g, body, mw, 0.72, 0.31, x, 1.82, -d / 2 + 0.155); B(g, mup, mw - 0.006, 0.714, 0.02, x, 1.82, -d / 2 + 0.32); }
    const led = B(g, mat('#fff4e2', 1, 0, { emissive: '#ffe9c4', emissiveIntensity: 1.2 }), w - (hobAt >= 0 ? mw : 0) - 0.1, 0.006, 0.02, hobAt >= 0 ? -mw / 2 : 0, 1.452, -d / 2 + 0.2); led.userData.noShadow = true;
    return g;
  },
  fridge() {
    const g = new THREE.Group(), m = mat('#c9ccce', 0.32, 0.85);
    RB(g, m, 0.6, 1.95, 0.6, 0, 0.975, -0.03, 0.015); RB(g, m, 0.594, 1.22, 0.04, 0, 1.335, 0.29, 0.01); RB(g, m, 0.594, 0.7, 0.04, 0, 0.36, 0.29, 0.01);
    B(g, mat('#2a2b2c', 0.5), 0.6, 0.012, 0.03, 0, 0.72, 0.29); CY(g, chrome(), 0.011, 0.5, -0.24, 1.2, 0.33); CY(g, chrome(), 0.011, 0.3, -0.24, 0.48, 0.33);
    return g;
  },
  bath(it) {
    const g = new THREE.Group(), w = it.w || 1.7, d = it.d || 0.75, h = 0.58, m = white();
    RB(g, m, w, h, d, 0, h / 2, 0, 0.05);
    const inn = new THREE.Mesh(new THREE.RoundedBoxGeometry(w - 0.14, 0.9, d - 0.14, 4, 0.12), mat('#f2f3f2', 0.15, 0, { side: THREE.BackSide })); inn.position.y = 0.16 + 0.45; g.add(inn);
    // үстин жабатуғын жиңишке ернек: ишки қуты жоқарыға шығып турмасын
    const rim = new THREE.Shape(), rr = (s, x, y, ww, hh, r) => { s.moveTo(x + r, y); s.lineTo(x + ww - r, y); s.quadraticCurveTo(x + ww, y, x + ww, y + r); s.lineTo(x + ww, y + hh - r); s.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh); s.lineTo(x + r, y + hh); s.quadraticCurveTo(x, y + hh, x, y + hh - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); };
    rr(rim, -w / 2, -d / 2, w, d, 0.05); const hole = new THREE.Path(); rr(hole, -w / 2 + 0.075, -d / 2 + 0.075, w - 0.15, d - 0.15, 0.11); rim.holes.push(hole);
    const rg = new THREE.Mesh(new THREE.ExtrudeGeometry(rim, { depth: 0.012, bevelEnabled: false }), m); rg.rotation.x = -Math.PI / 2; rg.position.y = h; g.add(rg);
    inn.geometry = clipTop(inn.geometry, h - (0.16 + 0.45));
    faucet(g, -w / 2 + 0.25, h + 0.01, -d / 2 + 0.06, 0.14); CY(g, chrome(), 0.025, 0.006, w / 2 - 0.3, 0.165, 0);
    return g;
  },
  shower(it) {
    const g = new THREE.Group(), w = it.w || 0.9, d = it.d || 0.9, h = 2.05, gl = mat('#dfeef0', 0.04, 0, { transparent: true, opacity: 0.18, depthWrite: false });
    RB(g, white(), w, 0.07, d, 0, 0.035, 0, 0.02); B(g, mat('#e3e4e3', 0.3), w - 0.12, 0.004, d - 0.12, 0, 0.072, 0); CY(g, chrome(), 0.04, 0.006, 0, 0.076, 0);
    const p1 = B(g, gl, w - 0.02, h - 0.1, 0.008, 0, h / 2 + 0.03, d / 2 - 0.012), p2 = B(g, gl, 0.008, h - 0.1, d - 0.02, w / 2 - 0.012, h / 2 + 0.03, 0); p1.userData.noShadow = p2.userData.noShadow = true;
    for (const [x, z] of [[w / 2 - 0.012, d / 2 - 0.012], [-w / 2 + 0.012, d / 2 - 0.012], [w / 2 - 0.012, -d / 2 + 0.012]]) B(g, chrome(), 0.02, h - 0.06, 0.02, x, h / 2 + 0.03, z);
    B(g, chrome(), w, 0.02, 0.02, 0, h - 0.01, d / 2 - 0.012); B(g, chrome(), 0.02, 0.02, d, w / 2 - 0.012, h - 0.01, 0); CY(g, chrome(), 0.008, 0.18, -0.02, 1.0, d / 2 + 0.01);
    CY(g, chrome(), 0.011, 1.1, -w / 2 + 0.16, 1.45, -d / 2 + 0.05); CY(g, chrome(), 0.011, 0.3, -w / 2 + 0.16, 2.0, -d / 2 + 0.2, Math.PI / 2); CY(g, chrome(), 0.11, 0.012, -w / 2 + 0.16, 1.985, -d / 2 + 0.34); CY(g, chrome(), 0.03, 0.05, -w / 2 + 0.16, 1.05, -d / 2 + 0.06, Math.PI / 2);
    return g;
  },
  toilet() {
    const g = new THREE.Group(), m = white();
    RB(g, m, 0.36, 0.36, 0.17, 0, 0.6, -0.25, 0.03); RB(g, m, 0.37, 0.025, 0.18, 0, 0.79, -0.25, 0.01); CY(g, chrome(), 0.022, 0.012, 0, 0.806, -0.25);
    const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.1, 0], [0.13, 0.02], [0.14, 0.16], [0.2, 0.34], [0.215, 0.4], [0.2, 0.41]].map(p => new THREE.Vector2(p[0], p[1])), 32), m); bowl.scale.set(0.86, 1, 1.18); bowl.position.set(0, 0, 0.04); g.add(bowl);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.035, 32), m); seat.scale.set(0.87, 1, 1.18); seat.position.set(0, 0.425, 0.04); g.add(seat);
    B(g, m, 0.2, 0.36, 0.2, 0, 0.2, -0.16);
    return g;
  },
  sink(it) {
    const g = new THREE.Group(), w = it.w || 0.8, d = 0.46, wood = mat(it.c === 'aq' ? '#f0efeb' : '#9c7a57', 0.5);
    B(g, wood, w, 0.5, d - 0.02, 0, 0.55, -0.01); B(g, mat('#1c1d1e', 0.5), w - 0.004, 0.006, 0.01, 0, 0.55, d / 2 - 0.02);
    RB(g, white(), w + 0.01, 0.05, d, 0, 0.825, 0, 0.012);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#f4f5f4', 0.12, 0, { side: THREE.BackSide })); bowl.scale.set(1.15, 0.55, 0.82); bowl.position.set(0, 0.852, 0.02); g.add(bowl);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.205, 32), white()); ring.rotation.x = -Math.PI / 2; ring.scale.set(1.15, 0.82, 1); ring.position.set(0, 0.8515, 0.02); g.add(ring);
    const cut = new THREE.Mesh(new THREE.CircleGeometry(0.19, 32), mat('#e9eaea', 0.2)); cut.rotation.x = -Math.PI / 2; cut.scale.set(1.15, 0.82, 1); cut.position.set(0, 0.8508, 0.02); cut.visible = false; g.add(cut);
    faucet(g, 0, 0.85, -d / 2 + 0.06, 0.16);
    return g;
  },
  mirror(it) {
    const g = new THREE.Group(), w = it.w || 0.7, h = it.h || 0.9;
    RB(g, mat('#1b1b1c', 0.4), w, h, 0.02, 0, h / 2, 0.01, 0.008); const m = B(g, mat('#ffffff', 0.02, 1), w - 0.03, h - 0.03, 0.004, 0, h / 2, 0.022); m.userData.noShadow = true;
    return g;
  },
  washer() {
    const g = new THREE.Group(); RB(g, white(), 0.6, 0.85, 0.55, 0, 0.425, 0, 0.02);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 10, 36), chrome()); ring.position.set(0, 0.4, 0.28); g.add(ring);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), mat('#1c2126', 0.08, 0.4)); gl.position.set(0, 0.4, 0.279); g.add(gl);
    B(g, mat('#2a2b2d', 0.3), 0.3, 0.05, 0.006, 0.1, 0.77, 0.277); CY(g, chrome(), 0.03, 0.02, -0.18, 0.77, 0.28, Math.PI / 2);
    return g;
  },
};
// қутының y тен жоқары бөлегин кесип таслаў (ваннаның ишки бети ернектен шықпасын)
function clipTop(geo, y) {
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > y) p.setY(i, y);
  p.needsUpdate = true; return geo;
}
export function buildProp(it, H) { const g = BUILD[it.k](it, H); g.userData.prop = true; return g; }

/* Есик: қуты (ернек), наличник, қанаты ҳәм тутқасы. Жергиликли координата: X — дийўал бойлап, Z — дийўалға перпендикуляр,
   орайы — есик орнының астыңғы ортасы. Ишки есик ашық турады (бөлмеден бөлмеге өтиў ҳәм көриў ушын), кириў есиги жабық. */
export const DOORS = { aq: { n: 'Ақ', c: '#f1efea', r: 0.4 }, emen: { n: 'Емен', c: '#b08a5e', r: 0.5, grain: 1 }, goza: { n: 'Ғоза', c: '#6a4a35', r: 0.5, grain: 1 }, sur: { n: 'Сур', c: '#8d8f90', r: 0.45 }, grafit: { n: 'Графит', c: '#3a3c3e', r: 0.45 }, venge: { n: 'Венге', c: '#3b2a22', r: 0.5, grain: 1 } };
const leafMats = new Map();
function leafMat(id) {
  if (leafMats.has(id)) return leafMats.get(id);
  const o = DOORS[id] || DOORS.aq, W = 256, H = 512, c = document.createElement('canvas'), hc = document.createElement('canvas'); c.width = hc.width = W; c.height = hc.height = H;
  const g = c.getContext('2d'), hg = hc.getContext('2d'); g.fillStyle = o.c; g.fillRect(0, 0, W, H); hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, H);
  if (o.grain) { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 140; i++) { g.strokeStyle = `rgba(${r() < .5 ? '0,0,0' : '255,235,210'},${0.03 + r() * 0.06})`; g.lineWidth = 0.5 + r() * 1.2; const x = r() * W; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 10 - 5, H / 3, x + r() * 10 - 5, H * 2 / 3, x + r() * 6 - 3, H); g.stroke(); } }
  for (const [y, hh] of [[30, 150], [206, 276]]) { hg.strokeStyle = '#2a2a2a'; hg.lineWidth = 5; hg.strokeRect(34, y, W - 68, hh); hg.strokeStyle = '#d0d0d0'; hg.lineWidth = 2; hg.strokeRect(40, y + 6, W - 80, hh - 12); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; g.strokeRect(34, y, W - 68, hh); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const src = hg.getImageData(0, 0, W, H).data, nc = document.createElement('canvas'); nc.width = W; nc.height = H; const ng = nc.getContext('2d'), im = ng.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const at = (a, b) => src[(Math.max(0, Math.min(H - 1, b)) * W + Math.max(0, Math.min(W - 1, a))) * 4], dx = (at(x + 1, y) - at(x - 1, y)) / 255 * 3, dy = (at(x, y + 1) - at(x, y - 1)) / 255 * 3, l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4; im.data[i] = (-dx / l * .5 + .5) * 255; im.data[i + 1] = (dy / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; }
  ng.putImageData(im, 0, 0);
  const m = new THREE.MeshStandardMaterial({ map: t, normalMap: new THREE.CanvasTexture(nc), roughness: o.r }); leafMats.set(id, m); return m;
}
export function doorLeaf(w, h, t, op) {
  const g = new THREE.Group(), entry = op.type === 'entry', id = op.c || (entry ? 'grafit' : 'aq'), o = DOORS[id] || DOORS.aq, fm = mat(o.c, o.r), jw = 0.035, dp = t + 0.016;
  B(g, fm, jw, h, dp, -w / 2 + jw / 2, h / 2, 0); B(g, fm, jw, h, dp, w / 2 - jw / 2, h / 2, 0); B(g, fm, w, jw, dp, 0, h - jw / 2, 0);
  for (const s of [1, -1]) { const z = s * (t / 2 + 0.007); B(g, fm, 0.07, h + 0.035, 0.014, -w / 2 - 0.02, h / 2 + 0.0175, z); B(g, fm, 0.07, h + 0.035, 0.014, w / 2 + 0.02, h / 2 + 0.0175, z); B(g, fm, w + 0.11, 0.07, 0.014, 0, h + 0.02, z); }
  const lw = w - 2 * jw - 0.006, lh = h - jw - 0.012, th = entry ? 0.06 : 0.04, hs = op.hinge === 1 ? 1 : -1, sw = op.swing === -1 ? -1 : 1;
  const piv = new THREE.Group(); piv.position.set(hs * (w / 2 - jw - 0.003), 0.008, sw * (t / 2 - th / 2)); g.add(piv);
  B(piv, fm, lw, lh, th, -hs * lw / 2, lh / 2, 0);
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), leafMat(id)); f.position.set(-hs * lw / 2, lh / 2, s * (th / 2 + 0.0008)); if (s < 0) f.rotation.y = Math.PI; piv.add(f); }
  const hx = -hs * (lw - 0.075);
  for (const s of [1, -1]) { CY(piv, chrome(), 0.026, 0.008, hx, 1.0, s * (th / 2 + 0.004), Math.PI / 2); CY(piv, chrome(), 0.009, 0.05, hx, 1.0, s * (th / 2 + 0.03), Math.PI / 2); CY(piv, chrome(), 0.009, 0.13, hx + hs * 0.055, 1.0, s * (th / 2 + 0.05), 0, Math.PI / 2); }
  const open = op.open ?? (entry ? 0 : 82); piv.rotation.y = hs * sw * open * Math.PI / 180 * -1;
  return g;
}
