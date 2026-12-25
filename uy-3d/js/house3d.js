/* Үй 3D — сызылмадан 3D үй (three.js).
   Координата: сызылмадағы (x, y) → (X, Z), Y — жоқарыға. Дийўаллар topo() берген қабырғалардан қуралады:
   ҳәр қабырғаның еки жүзи бөлек mesh (ҳәр жүзге өз қапламасы), есик-терезе орны кесилген.
   Көринислер: 'orbit' — үстинен (потолоксыз, камераға қараған сыртқы дийўаллар жасырылады), 'walk' — ишинде 360°.
   «Реал фото» — нурларды есаплайды (three-gpu-pathtracer). */
import * as THREE from '../vendor/three.min.js';
import { material, setOnLoad } from './tex.js?v=71587e1';
import { model, ready, SIZE } from './models.js?v=71587e1';
import { faceSpans, zonesOf, PORTAL, PROFS } from './mix.js?v=71587e1';
import { topo, faceKey, wlen, inPoly, segDist, bounds } from './plan.js?v=71587e1';
import { PROPS, buildProp, doorLeaf } from './props.js?v=71587e1';
import { stretchOf } from './stretch.js?v=71587e1';
import { lustre } from './ceil.js?v=71587e1';

export const EYE = 1.55;
export const LIGHT = { exp: 1.0, hemi: 0.32, sun: 1.7, env: 0.42, lamp: 1 };
export const PHOTO = { samples: 220, samplesLite: 90, w: 1600, wLite: 1024, exp: 1.08, sigma: 2.5, k: 2, t: 0.12 };
const UP = new THREE.Vector3(0, 1, 0), PI = Math.PI;

class Quads {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  // a,b,c,d — бурышлар (айланып), n — нормаль; uv — 4 жуп
  quad(a, b, c, d, n, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0, k = this.p.length / 3;
    for (const q of [a, b, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); }
    for (const q of uv || [[0, 0], [1, 0], [1, 1], [0, 1]]) this.uv.push(q[0], q[1]);
    if (flip) this.i.push(k, k + 2, k + 1, k, k + 3, k + 2); else this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  get empty() { return !this.i.length; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); return g;
  }
}
// [u0,u1]×[0,H] тен тесиклерди алып таслап, төртмүйешлерге бөлиў
function split(u0, u1, H, holes) {
  const out = []; let at = u0;
  for (const h of holes.slice().sort((p, q) => p.u0 - q.u0)) {
    const a = Math.max(h.u0, at), b = Math.min(h.u1, u1); if (b <= a) continue;
    if (a > at) out.push([at, a, 0, H]);
    if (h.v0 > 0.005) out.push([a, b, 0, h.v0]);
    if (h.v1 < H - 0.005) out.push([a, b, h.v1, H]);
    at = b;
  }
  if (u1 > at) out.push([at, u1, 0, H]);
  return out;
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const dispose = o => o.traverse(m => { if (m.geometry && !m.userData.keepGeo) m.geometry.dispose(); });

export class House3D {
  constructor(host, hooks = {}) {
    this.host = host; this.hooks = hooks;
    this.lite = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
    const R = this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    R.debug.checkShaderErrors = false;
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.lite ? 1.5 : 2));
    R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = LIGHT.exp;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
    const S = this.scene = new THREE.Scene();
    this.bgOrbit = new THREE.Color('#e9e6e0'); S.background = this.bgOrbit;
    this.pm = new THREE.PMREMGenerator(R);
    this.envBase = this.pm.fromScene(new THREE.RoomEnvironment(), 0.04, 0.1, 100, { size: this.lite ? 128 : 256 }).texture;
    S.environment = this.envBase; S.environmentIntensity = LIGHT.env;
    this.cam = new THREE.PerspectiveCamera(38, 4 / 3, 0.1, 300);
    this.view = 'orbit'; this.yaw = 0; this.pitch = 0; this.fov = 72; this.eye = new THREE.Vector3(0, EYE, 0);

    this.hemi = new THREE.HemisphereLight('#ffffff', '#d9d2c5', LIGHT.hemi);
    const sun = this.sun = new THREE.DirectionalLight('#fff3e0', LIGHT.sun);
    sun.castShadow = true; const ms = this.lite ? 2048 : 4096; sun.shadow.mapSize.set(ms, ms); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    S.add(this.hemi, sun, sun.target);
    // бөлме шыралары: саны өзгермейди (шейдерлер қайта жыйналмайды), орны ҳәм күши ғана алмасады
    this.pool = [];
    for (let i = 0; i < (this.lite ? 2 : 4); i++) { const l = new THREE.PointLight('#fff2e2', 0, 11, 1.8); if (i === 0 && !this.lite) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.004; l.shadow.normalBias = 0.05; l.shadow.radius = 2; l.shadow.camera.near = 0.08; l.shadow.camera.far = 14; } S.add(l); this.pool.push(l); }

    this.G = {}; for (const k of ['ground', 'walls', 'floors', 'ceil', 'ops', 'fix', 'items', 'sel', 'draft', 'photo']) { this.G[k] = new THREE.Group(); S.add(this.G[k]); }
    this.M = {
      trim: new THREE.MeshStandardMaterial({ color: '#f2efe9', roughness: 0.7 }),
      cut: new THREE.MeshStandardMaterial({ color: '#4c4a47', roughness: 0.9 }),
      frame: new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.35 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#dfeef2', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false }),
      base: new THREE.MeshStandardMaterial({ color: '#f0ede7', roughness: 0.5 }),
      ground: new THREE.MeshStandardMaterial({ color: '#cfcbc3', roughness: 1 }),
      lamp: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1dc', emissiveIntensity: 1.6, roughness: 0.6 }),
      lampRim: new THREE.MeshStandardMaterial({ color: '#e9e6e0', roughness: 0.4 }),
      blob: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false, map: blobTex() }),
      sel: new THREE.MeshBasicMaterial({ color: '#e07a26', transparent: true, opacity: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
      selLine: new THREE.LineBasicMaterial({ color: '#e07a26' }),
      portal: new THREE.MeshStandardMaterial({ color: '#1b1a18', roughness: 0.8 }),
      led: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffd6a0', emissiveIntensity: 2.4, roughness: 0.6 }),
    };
    this.sky = new THREE.TextureLoader().load('mebel/out-d.jpg', () => this.draw());
    this.sky.mapping = THREE.EquirectangularReflectionMapping; this.sky.colorSpace = THREE.SRGBColorSpace;
    setOnLoad(() => { this.draw(); this.envDirty = true; });

    this.el = R.domElement; host.textContent = ''; host.append(this.el);
    if (!this.lite) {
      try { // AO: мүйешлер ҳәм мебель астындағы жумсақ саялар
        const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
        const fx = new THREE.EffectComposer(R, rt); fx.addPass(new THREE.RenderPass(S, this.cam));
        const ao = this.ao = new THREE.GTAOPass(S, this.cam, 1, 1); ao.output = THREE.GTAOPass.OUTPUT.Default; ao.blendIntensity = 0.9;
        ao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.4, thickness: 1.5, distanceFallOff: 1, scale: 1.15, samples: 16 });
        ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: 2, samples: 16 });
        const hide = ao._overrideVisibility, show = ao._restoreVisibility;
        if (hide && show) { // айна ҳәм саялар AO ға қатнаспайды
          ao._overrideVisibility = () => { hide.call(ao); this.clear.forEach(m => { m.userData.was = m.visible; m.visible = false; }); };
          ao._restoreVisibility = () => { show.call(ao); this.clear.forEach(m => { m.visible = m.userData.was; }); };
        }
        fx.addPass(ao); fx.addPass(new THREE.OutputPass()); this.fx = fx;
      } catch (e) { this.fx = null; }
    }
    this.clear = [];
    const C = this.ctl = new THREE.OrbitControls(this.cam, this.el);
    C.enableDamping = false; C.rotateSpeed = 0.6; C.zoomSpeed = 0.9; C.panSpeed = 0.8; C.minPolarAngle = 0.02; C.maxPolarAngle = PI * 0.47; C.screenSpacePanning = false;
    C.addEventListener('change', () => { if (this.view === 'orbit') { this.cull(); this.draw(); } });
    C.addEventListener('start', () => { if (this.stopPhoto) this.stopPhoto(false); });
    this.ray = new THREE.Raycaster();
    this.bind();
    new ResizeObserver(() => this.size()).observe(host);
    this.el.addEventListener('webglcontextlost', e => e.preventDefault());
    this.el.addEventListener('webglcontextrestored', () => { this.envDirty = true; this.draw(); });
    this.size();
  }

  size() {
    const w = Math.max(50, this.host.clientWidth), h = Math.max(50, this.host.clientHeight);
    if (this.photoing) return;
    this.r.setSize(w, h, false); this.el.style.width = '100%'; this.el.style.height = '100%';
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    if (this.fx) this.fx.setSize(w, h);
    this.draw();
  }
  draw() { if (this.raf || this.photoing) return; this.raf = requestAnimationFrame(() => { this.raf = 0; this.render(); }); }
  render() {
    if (this.photoing) return;
    if (this.view === 'walk') { this.cam.position.copy(this.eye); this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); if (this.cam.fov !== this.fov) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } }
    if (this.envDirty && this.view === 'walk' && !this.moving) this.bakeEnv();
    if (this.fx) this.fx.render(); else this.r.render(this.scene, this.cam);
    if (this.spin || this.anim) this.tick();
  }

  /* ---------- сызылмадан қурыў ---------- */
  setPlan(plan, keepView) {
    this.plan = plan; const T = this.T = topo(plan), G = this.G, H = plan.H;
    for (const k of ['ground', 'walls', 'floors', 'ceil', 'ops', 'fix']) { dispose(G[k]); G[k].clear(); }
    this.clear = []; this.faces = new Map(); this.edgeG = []; this.portals = [];
    // дизайн түри қойылған жүзлер: бөлеклери, профиль сызықлары, портал
    this.zlab = new Map();
    const zmap = new Map(); if (plan.mix && Object.keys(plan.mix).length) for (const [k, sp] of faceSpans(plan, T)) if (plan.mix[k]) { const Z = zonesOf(sp, plan); if (Z.zones.length > 1 || Z.portal) zmap.set(k, Z); }
    const b = this.b = bounds(plan), nodes = T.nodes;
    // жер
    const gr = new THREE.Mesh(new THREE.CircleGeometry(Math.max(b.w, b.h) * 2.2 + 12, 48), this.M.ground); gr.rotation.x = -PI / 2; gr.position.set(b.cx, -0.03, b.cy); gr.receiveShadow = true; gr.userData.kind = 'ground'; G.ground.add(gr);
    const rooms = new Map(T.rooms.map(r => [r.id, r]));
    const fin = (wall, side, rid) => plan.faces[faceKey(wall, side, rid)] || (rid ? rooms.get(rid).meta.wall || 'aq' : plan.out || 'sut');
    for (const e of T.edges) {
      const A = nodes[e.u], B = nodes[e.v], L = Math.hypot(B.x - A.x, B.y - A.y), dx = (B.x - A.x) / L, dz = (B.y - A.y) / L, nx = -dz, nz = dx, h = e.t / 2;
      const pt = (u, v, off) => [A.x + dx * u + nx * off, v, A.y + dz * u + nz * off];
      const holes = plan.ops.filter(o => o.wall === e.wall.id && o.at > e.s0 - 0.01 && o.at < e.s1 + 0.01).map(o => ({ o, u0: Math.max(0.03, o.at - o.w / 2 - e.s0), u1: Math.min(L - 0.03, o.at + o.w / 2 - e.s0), v0: o.sill || 0, v1: Math.min(H - 0.02, (o.sill || 0) + o.h) })).filter(q => q.u1 - q.u0 > 0.2);
      const u0 = -e.ext[0], u1 = L + e.ext[1], grp = new THREE.Group();
      const out = e.L === null ? 1 : e.R === null ? -1 : 0; // сырт жағы: +1 — шеп (nL)
      grp.userData = { edge: e, out, mid: [(A.x + B.x) / 2, (A.y + B.y) / 2], n: [nx, nz] };
      for (const [side, sg, rid] of [['L', 1, e.L], ['R', -1, e.R]]) {
        const key = faceKey(e.wall, side, rid), Z = zmap.get(key), nrm = [sg * nx, 0, sg * nz], list = this.faces.get(key) || this.faces.set(key, []).get(key), n0 = list.length;
        // бир бөлектиң жүзи: [a, b2] аралығы, сүўрети org ноқатынан басланады (панельлер бөлектиң шетинен дизиледи)
        const face = (a, b2, id, org) => {
          const q = new Quads(), hs = holes.filter(x => x.u1 > a && x.u0 < b2).map(x => ({ ...x, u0: Math.max(x.u0, a), u1: Math.min(x.u1, b2) }));
          for (const [x0, x1, c, d] of split(a, b2, H, hs)) q.quad(pt(x0, c, sg * h), pt(x1, c, sg * h), pt(x1, d, sg * h), pt(x0, d, sg * h), nrm, [[x0, c], [x1, c], [x1, d], [x0, d]].map(([x, y]) => [sg * (e.s0 + x - org), y]));
          return q;
        };
        const add = (q, id) => { if (q.empty) return; const m = new THREE.Mesh(q.geo(), material('wall', id)); m.castShadow = m.receiveShadow = true; m.userData = { kind: 'wall', key, wall: e.wall.id, side, room: rid, edge: e }; grp.add(m); list.push(m); };
        if (!Z) add(face(u0, u1, null, 0), fin(e.wall, side, rid));
        else {
          Z.zones.forEach((z, i) => { const a = i === 0 ? u0 : Math.max(u0, z.a - e.s0), b2 = i === Z.zones.length - 1 ? u1 : Math.min(u1, z.b - e.s0); if (b2 - a > 1e-4) { add(face(a, b2, z.id, z.a), z.id); if (Z.cut) { const L2 = this.zlab.get(key) || this.zlab.set(key, []).get(key), old = L2.find(q => q.i === z.i); if (!old || old.w < b2 - a) { if (old) L2.splice(L2.indexOf(old), 1); L2.push({ i: z.i, w: b2 - a, W: z.b - z.a, p: pt((a + b2) / 2, Math.min(H - 0.5, 1.9), sg * (h + 0.04)) }); } } } });
          const col = (PROFS.find(p => p[0] === Z.prof) || [])[2], xq = new Quads(), o = sg * (h + 0.004);
          // профиль: бөлеклер арасындағы жиңишке металл жолақ
          if (col) for (const x of Z.lines) { if (x < e.s0 - 1e-6 || x >= e.s1 - 1e-6) continue; const ux = x - e.s0; for (const [x0, x1, c, d] of split(ux - 0.007, ux + 0.007, H, holes)) xq.quad(pt(x0, c, o), pt(x1, c, o), pt(x1, d, o), pt(x0, d, o), nrm); }
          if (!xq.empty) { const pm = new THREE.Mesh(xq.geo(), this.profMat(Z.prof, col)); pm.receiveShadow = true; pm.userData.skip = true; grp.add(pm); }
          if (Z.portal) { // 3D портал: дийўалдан шығып турған қутты, бети — панель, әтирапында LED
            const P = Z.portal, pa = P.a - e.s0, pb = P.b - e.s0, ca = Math.max(0, pa), cb = Math.min(L, pb), y0 = PORTAL.y0, y1 = H - PORTAL.top, f = sg * (h + PORTAL.d), w0 = sg * h, w1 = sg * (h + 0.003), g = PORTAL.led;
            if (cb - ca > 0.01) {
              const fq = new Quads(), bq = new Quads(), lq = new Quads(), s0 = pa > -1e-6, s1 = pb < L + 1e-6;
              fq.quad(pt(ca, y0, f), pt(cb, y0, f), pt(cb, y1, f), pt(ca, y1, f), nrm, [[ca, y0], [cb, y0], [cb, y1], [ca, y1]].map(([x, y]) => [sg * (e.s0 + x - P.a), y])); add(fq, P.id);
              if (s0) bq.quad(pt(ca, y0, w0), pt(ca, y0, f), pt(ca, y1, f), pt(ca, y1, w0), [-dx, 0, -dz]);
              if (s1) bq.quad(pt(cb, y0, w0), pt(cb, y0, f), pt(cb, y1, f), pt(cb, y1, w0), [dx, 0, dz]);
              bq.quad(pt(ca, y1, w0), pt(cb, y1, w0), pt(cb, y1, f), pt(ca, y1, f), [0, 1, 0]); bq.quad(pt(ca, y0, w0), pt(cb, y0, w0), pt(cb, y0, f), pt(ca, y0, f), [0, -1, 0]);
              const bm = new THREE.Mesh(bq.geo(), this.M.portal); bm.castShadow = bm.receiveShadow = true; bm.userData.skip = true; grp.add(bm);
              lq.quad(pt(ca, y1, w1), pt(cb, y1, w1), pt(cb, y1 + g, w1), pt(ca, y1 + g, w1), nrm); lq.quad(pt(ca, y0 - g, w1), pt(cb, y0 - g, w1), pt(cb, y0, w1), pt(ca, y0, w1), nrm);
              if (s0) lq.quad(pt(ca - g, y0 - g, w1), pt(ca, y0 - g, w1), pt(ca, y1 + g, w1), pt(ca - g, y1 + g, w1), nrm);
              if (s1) lq.quad(pt(cb, y0 - g, w1), pt(cb + g, y0 - g, w1), pt(cb + g, y1 + g, w1), pt(cb, y1 + g, w1), nrm);
              const lm = new THREE.Mesh(lq.geo(), this.M.led); lm.userData.skip = true; grp.add(lm);
              this.portals.push({ p: [A.x + dx * ca + nx * w0, A.y + dz * ca + nz * w0], d: [dx, dz], n: [sg * nx, sg * nz], len: cb - ca, D: PORTAL.d });
            }
          }
        }
        if (list.length === n0) continue;
        // плинтус
        if (rid && !(rooms.get(rid).meta.type === 'vanna')) {
          const pq = new Quads(), o1 = sg * h, o2 = sg * (h + 0.014), bh = 0.08;
          for (const [a, b2] of split(u0, u1, H, holes.filter(x => x.v0 < 0.05)).filter(r => r[2] === 0 && r[3] === H)) { pq.quad(pt(a, 0, o2), pt(b2, 0, o2), pt(b2, bh, o2), pt(a, bh, o2), [sg * nx, 0, sg * nz]); pq.quad(pt(a, bh, o1), pt(b2, bh, o1), pt(b2, bh, o2), pt(a, bh, o2), [0, 1, 0]); }
          if (!pq.empty) { const bm = new THREE.Mesh(pq.geo(), this.M.base); bm.receiveShadow = true; bm.userData.skip = true; grp.add(bm); }
        }
      }
      // жоқарғы кесим, ушлар, есик-терезе ернеклери
      const tq = new Quads(), cq = new Quads();
      cq.quad(pt(u0, H, h), pt(u1, H, h), pt(u1, H, -h), pt(u0, H, -h), [0, 1, 0]);
      if (e.cap[0]) tq.quad(pt(0, 0, h), pt(0, 0, -h), pt(0, H, -h), pt(0, H, h), [-dx, 0, -dz]);
      if (e.cap[1]) tq.quad(pt(L, 0, h), pt(L, 0, -h), pt(L, H, -h), pt(L, H, h), [dx, 0, dz]);
      for (const q of holes) {
        tq.quad(pt(q.u0, q.v0, h), pt(q.u0, q.v0, -h), pt(q.u0, q.v1, -h), pt(q.u0, q.v1, h), [dx, 0, dz]);
        tq.quad(pt(q.u1, q.v0, h), pt(q.u1, q.v0, -h), pt(q.u1, q.v1, -h), pt(q.u1, q.v1, h), [-dx, 0, -dz]);
        tq.quad(pt(q.u0, q.v1, h), pt(q.u1, q.v1, h), pt(q.u1, q.v1, -h), pt(q.u0, q.v1, -h), [0, -1, 0]);
        if (q.v0 > 0.005) tq.quad(pt(q.u0, q.v0, h), pt(q.u1, q.v0, h), pt(q.u1, q.v0, -h), pt(q.u0, q.v0, -h), [0, 1, 0]);
        this.addOpening(grp, q, e, { A, dx, dz, nx, nz, L });
      }
      const cm = new THREE.Mesh(cq.geo(), this.M.cut); cm.userData.cap = true; cm.userData.skip = true; grp.add(cm);
      if (!tq.empty) { const tm = new THREE.Mesh(tq.geo(), this.M.trim); tm.castShadow = tm.receiveShadow = true; tm.userData.skip = true; grp.add(tm); }
      G.walls.add(grp); this.edgeG.push(grp);
    }
    // пол ҳәм потолок
    this.roomMesh = new Map(); this.stretch = new Map();
    for (const r of T.rooms) {
      const tri = THREE.ShapeUtils.triangulateShape(r.poly.map(p => new THREE.Vector2(p[0], p[1])), r.holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])))), pts = [...r.poly, ...r.holes.flat()];
      const mk = (y, up) => {
        const g = new THREE.BufferGeometry(), p = [], n = [], uv = [], idx = [];
        for (const q of pts) { p.push(q[0], y, q[1]); n.push(0, up ? 1 : -1, 0); uv.push(q[0], q[1]); }
        for (const t of tri) { const [a, b2, c] = t, ax = pts[b2][0] - pts[a][0], az = pts[b2][1] - pts[a][1], bx = pts[c][0] - pts[a][0], bz = pts[c][1] - pts[a][1], ny = az * bx - ax * bz; if ((ny > 0) === up) idx.push(a, b2, c); else idx.push(a, c, b2); }
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
      };
      const f = new THREE.Mesh(mk(0, true), material('floor', r.meta.floor || 'oak')); f.receiveShadow = true; f.userData = { kind: 'floor', room: r.id }; G.floors.add(f);
      const st = stretchOf(r, T); if (st) this.stretch.set(r.id, st);
      const c = new THREE.Mesh(mk(H, false), st ? this.emis('cv' + st.o.col, st.sh.css.canvas, 0, st.o.col === 'black' ? 0.12 : 0.42) : r.meta.cp ? material('wall', r.meta.cp) : material('ceil', r.meta.ceil || 'aq')); c.castShadow = true; c.receiveShadow = true; c.userData = { kind: 'ceil', room: r.id }; G.ceil.add(c);
      this.roomMesh.set(r.id, { floor: f, ceil: c });
      if (st) { G.fix.add(this.stretchFix(r, st)); continue; }
      // шыра: потолоктағы тегис диск
      const big = r.area > 9, rad = big ? 0.22 : 0.16, lamp = new THREE.Group();
      const d1 = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.012, 32), this.M.lamp), d2 = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.02, rad + 0.02, 0.03, 32), this.M.lampRim);
      d1.position.y = -0.031; d2.position.y = -0.015; lamp.add(d1, d2); lamp.position.set(r.c[0], H, r.c[1]); lamp.userData.room = r.id; lamp.traverse(o => { o.userData.skip = true; }); G.fix.add(lamp);
    }
    this.sunAim(); this.setItems();
    if (!keepView) { this.home(); this.room = null; }
    this.applyView(); this.shadows(); this.select(this.selKey ? this.sel : null, true);
    this.envDirty = true; this.draw();
  }

  // есик ҳәм терезе: рама, айна, подоконник, есик қанаты
  addOpening(grp, q, e, f) {
    const o = q.o, w = q.u1 - q.u0, hgt = q.v1 - q.v0, g = new THREE.Group(), mid = (q.u0 + q.u1) / 2;
    g.position.set(f.A.x + f.dx * mid, q.v0, f.A.y + f.dz * mid); g.rotation.y = Math.atan2(f.nx, f.nz); // жергиликли +Z = шеп нормаль, +X = дийўал бойлап кери
    g.userData = { kind: 'op', id: o.id };
    const tag = m => { m.userData.kind = 'op'; m.userData.id = o.id; return m; };
    if (o.type === 'window') {
      const pf = 0.055, dp = 0.07, parts = [box(pf, hgt, dp, -w / 2 + pf / 2, hgt / 2, 0), box(pf, hgt, dp, w / 2 - pf / 2, hgt / 2, 0), box(w - 2 * pf, pf, dp, 0, pf / 2, 0), box(w - 2 * pf, pf, dp, 0, hgt - pf / 2, 0)];
      const n = w > 2.3 ? 2 : w > 1.05 ? 1 : 0; for (let i = 1; i <= n; i++) parts.push(box(pf, hgt - 2 * pf, dp, -w / 2 + w * i / (n + 1), hgt / 2, 0));
      const fr = tag(new THREE.Mesh(THREE.mergeGeometries(parts), this.M.frame)); fr.castShadow = fr.receiveShadow = true; g.add(fr);
      const gl = tag(new THREE.Mesh(box(w - 2 * pf, hgt - 2 * pf, 0.008, 0, hgt / 2, 0), this.M.glass)); gl.userData.glass = true; g.add(gl); this.clear.push(gl);
      const inside = e.L === null ? -1 : e.R === null ? 1 : 0; // бөлме жағы (жергиликли Z)
      if (inside && q.v0 > 0.3) { const sd = e.t / 2 + 0.06, sill = tag(new THREE.Mesh(box(w + 0.1, 0.03, sd, 0, -0.012, inside * sd / 2), this.M.frame)); sill.castShadow = sill.receiveShadow = true; g.add(sill); }
    } else if (o.type === 'door' || o.type === 'entry') {
      const d = doorLeaf(w, hgt, e.t, o, this.M); d.traverse(m => { if (m.isMesh) { tag(m); m.castShadow = m.receiveShadow = true; } }); g.add(d);
    }
    grp.add(g);
  }

  // күн: терезелерге көбирек түсетуғын тәрепи таңланады
  sunAim() {
    const T = this.T, plan = this.plan; let best = 0.6, bv = -1;
    for (let k = 0; k < 16; k++) {
      const a = k * PI / 8, sx = Math.cos(a), sz = Math.sin(a); let v = 0;
      for (const g of this.edgeG) { const { edge: e, out, n } = g.userData; if (!out) continue; const w = plan.ops.filter(o => o.wall === e.wall.id && o.type === 'window' && o.at > e.s0 && o.at < e.s1).reduce((s, o) => s + o.w * o.h, 0); v += w * Math.max(0, (n[0] * sx + n[1] * sz) * out); }
      if (v > bv + 1e-6) { bv = v; best = a; }
    }
    this.sunAz = best + 0.35; void T;
  }
  shadows() {
    const b = this.b, walk = this.view === 'walk', alt = (walk ? 36 : 62) * PI / 180, r = Math.hypot(b.w, b.h) / 2 + 2, s = this.sun;
    const d = new THREE.Vector3(Math.cos(this.sunAz) * Math.cos(alt), Math.sin(alt), Math.sin(this.sunAz) * Math.cos(alt));
    s.target.position.set(b.cx, 0, b.cy); s.position.copy(s.target.position).addScaledVector(d, r * 3);
    const c = s.shadow.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 0.5; c.far = r * 6; c.updateProjectionMatrix();
    s.intensity = walk ? LIGHT.sun * 1.9 : LIGHT.sun; this.hemi.intensity = walk ? LIGHT.hemi * 0.3 : LIGHT.hemi;
    this.r.shadowMap.needsUpdate = true;
  }

  /* ---------- мебель ---------- */
  setItems() {
    const G = this.G.items; G.children.forEach(c => dispose(c)); G.clear(); this.itemG = new Map();
    const H = this.plan.H;
    for (const it of this.plan.items) {
      const g = new THREE.Group(); g.userData = { kind: 'item', id: it.id }; this.itemG.set(it.id, g); G.add(g); this.place(it);
      const fill = () => {
        g.clear();
        let o;
        if (PROPS[it.k]) o = buildProp(it, H, this.M);
        else { const m = ready(it.k); if (!m) return; o = new THREE.Mesh(m.geo, m.mat); o.userData.keepGeo = true; const s = m.size; o.scale.set((it.w || s.w) / s.w, (it.h || s.h) / s.h, (it.d || s.d) / s.d); }
        o.traverse(q => { if (q.isMesh) { q.castShadow = !q.userData.noShadow; q.receiveShadow = true; q.userData.kind = 'item'; q.userData.id = it.id; if (q.material.transparent) this.clear.push(q); } });
        g.add(o);
        const [w, d] = this.foot(it);
        if (!['rug', 'art', 'pend', 'curt', 'mirror', 'lamp'].includes(it.k) && !it.e) { const bl = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.12 + 0.06, d * 1.12 + 0.06), this.M.blob); bl.rotation.x = -PI / 2; bl.position.y = 0.019; bl.userData.fake = true; bl.userData.skip = true; bl.renderOrder = 2; g.add(bl); this.clear.push(bl); }
      };
      if (PROPS[it.k] || ready(it.k)) fill();
      else if (SIZE[it.k]) model(it.k).then(() => { if (this.itemG.get(it.id) === g) { fill(); this.r.shadowMap.needsUpdate = true; this.envDirty = true; this.draw(); } }, () => {});
    }
    this.r.shadowMap.needsUpdate = true; this.envDirty = true; this.draw();
  }
  foot(it) { const s = SIZE[it.k] || PROPS[it.k] || { w: 0.5, d: 0.5 }; return [it.w || s.w, it.d || s.d]; }
  place(it) {
    const g = this.itemG.get(it.id); if (!g) return;
    const s = SIZE[it.k], y = it.k === 'pend' ? this.plan.H - (it.h || s.h) : it.e || 0;
    let x = it.x, z = it.y;
    // портал алдындағы буйым (ТВ, сүўрет, комод) портал менен бирге алға шығады — дийўал ишинде қалып қоймайды
    if (!['rug', 'pend'].includes(it.k)) for (const p of this.portals || []) { const rx = x - p.p[0], rz = z - p.p[1], al = rx * p.d[0] + rz * p.d[1], dist = rx * p.n[0] + rz * p.n[1], back = dist - this.foot(it)[1] / 2; if (al < -0.05 || al > p.len + 0.05 || dist < -0.05 || dist > 1.3 || back > p.D - 0.005) continue; const k = p.D - Math.max(back, 0); x += p.n[0] * k; z += p.n[1] * k; break; }
    g.position.set(x, y, z); g.rotation.y = it.r || 0;
  }
  profMat(k, col) { return this.M['prof' + k] ||= new THREE.MeshStandardMaterial({ color: col, metalness: k === 'black' ? 0.4 : 0.9, roughness: k === 'black' ? 0.45 : 0.28 }); }

  /* ---------- қаплама ---------- */
  // гилт бойынша жүзди қайта бояў (геометрия қайта қурылмайды)
  paintFace(key, id) { for (const m of this.faces.get(key) || []) m.material = material('wall', id); this.envDirty = true; this.draw(); }
  paintRoom(room, kind, id) { const m = this.roomMesh.get(room); if (m) m[kind].material = material(kind, id); this.envDirty = true; this.draw(); }

  /* ---------- көринис ---------- */
  home() {
    const b = this.b, d = Math.max(b.w * 1.4 / Math.max(0.45, Math.min(1.4, this.cam.aspect)), b.h * 1.25) * 1.25 + 4;
    this.ctl.target.set(b.cx, 0.4, b.cy); this.cam.position.set(b.cx + d * 0.18, d * 0.95, b.cy + d * 0.72);
    this.ctl.minDistance = 2.5; this.ctl.maxDistance = d * 3; this.ctl.update();
  }
  setView(v, room) {
    if (this.stopPhoto) this.stopPhoto(false);
    this.view = v;
    if (v === 'walk') { const r = this.T.rooms.find(q => q.id === room) || this.roomAt(this.eye.x, this.eye.z) || this.T.rooms.slice().sort((p, q) => q.area - p.area)[0]; if (r && (room || !this.room || !this.T.rooms.some(q => q.id === this.room) || !this.roomAt(this.eye.x, this.eye.z))) this.stand(r); }
    this.applyView(); this.shadows(); this.envDirty = true; this.draw();
  }
  applyView() {
    const walk = this.view === 'walk', S = this.scene;
    this.ctl.enabled = !walk; this.G.ceil.visible = walk; this.G.fix.visible = walk; this.G.ground.visible = !walk;
    S.background = walk ? this.sky : this.bgOrbit; S.backgroundIntensity = walk ? 1.25 : 1;
    for (const g of this.edgeG) { g.visible = true; g.children.forEach(c => { if (c.userData.cap) c.visible = !walk; }); }
    if (walk) { this.cam.near = 0.06; this.cam.far = 400; this.cam.fov = this.fov; this.lights(); }
    else { this.cam.near = 0.3; this.cam.far = 300; this.cam.fov = 38; S.environment = this.envBase; S.environmentIntensity = LIGHT.env; for (const l of this.pool) l.intensity = 0; this.cull(); }
    this.cam.updateProjectionMatrix();
    this.M.lamp.emissiveIntensity = walk ? 2.2 : 0.4;
  }
  // үстинен қарағанда: камера жағындағы сыртқы дийўаллар көринбейди
  cull() {
    if (this.view !== 'orbit') return;
    const c = this.cam.position; let ch = false;
    for (const g of this.edgeG) { const u = g.userData; if (!u.out) continue; const v = ((c.x - u.mid[0]) * u.n[0] + (c.z - u.mid[1]) * u.n[1]) * u.out < 0.2 || c.y > this.plan.H * 4 && Math.hypot(c.x - this.ctl.target.x, c.z - this.ctl.target.z) < c.y * 0.35; if (g.visible !== v) { g.visible = v; ch = true; } }
    if (ch) this.r.shadowMap.needsUpdate = true;
  }
  roomAt(x, z) { return this.T.rooms.find(r => inPoly(r.poly, x, z) && !r.holes.some(h => inPoly(h, x, z))); }
  stand(r) {
    // бос орынлардан мебельге ең алыс ноқат таңланады ҳәм бөлмениң ишине қарайды (жылжымайтуғын мүлк фотосындай)
    const cx = r.c[0], cz = r.c[1], N = this.T.nodes, its = this.plan.items.filter(i => i.room === r.id && !['rug', 'art', 'pend', 'curt', 'mirror'].includes(i.k));
    let tx = cx, tz = cz; if (its.length) { tx = (cx + its.reduce((n, i) => n + i.x, 0) / its.length) / 2; tz = (cz + its.reduce((n, i) => n + i.y, 0) / its.length) / 2; }
    const inItem = (x, z) => its.some(i => { const [w, d] = this.foot(i), c = Math.cos(i.r || 0), sn = Math.sin(i.r || 0), dx = x - i.x, dz = z - i.y; return Math.abs(dx * c - dz * sn) < w / 2 + 0.25 && Math.abs(dx * sn + dz * c) < d / 2 + 0.25; });
    const wallD = (x, z) => { let m = 9; for (const sd of r.sides) { const a = N[sd.edge.u], b = N[sd.edge.v]; m = Math.min(m, segDist(x, z, a.x, a.y, b.x, b.y)[0] - sd.edge.t / 2); } return m; };
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of r.poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    let px = cx, pz = cz, bs = -1;
    for (const [gap, items] of [[0.5, true], [0.32, true], [0.3, false]]) {
      for (let x = x0 + 0.2; x < x1; x += 0.2) for (let z = z0 + 0.2; z < z1; z += 0.2) { if (this.roomAt(x, z) !== r || wallD(x, z) < gap || items && inItem(x, z)) continue; const sc = Math.hypot(x - tx, z - tz); if (sc > bs) { bs = sc; px = x; pz = z; } }
      if (bs > 0) break;
    }
    this.eye.set(px, EYE, pz);
    this.yaw = bs > 0.05 ? Math.atan2(-(tx - px), -(tz - pz)) : 0; this.pitch = -0.1; this.room = r.id; this.lights(); this.envDirty = true;
    if (this.hooks.onRoom) this.hooks.onRoom(r.id);
  }
  // ноқаттан бағыт бойынша ең жақын дийўалға шекемги аралық
  free(x, z, dx, dz) {
    let best = 50; const N = this.T.nodes;
    for (const e of this.T.edges) { const a = N[e.u], b = N[e.v], ex = b.x - a.x, ez = b.y - a.y, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const t = ((a.x - x) * ez - (a.y - z) * ex) / den, u = ((a.x - x) * dz - (a.y - z) * dx) / den; if (t > 0 && u >= 0 && u <= 1 && t < best) best = t; }
    return best;
  }
  // жүриў жолында дийўал бар ма (есик орны ашық)
  blocked(x0, z0, x1, z1) {
    const N = this.T.nodes;
    for (const e of this.T.edges) {
      const a = N[e.u], b = N[e.v], ex = b.x - a.x, ez = b.y - a.y, dx = x1 - x0, dz = z1 - z0, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
      const t = ((a.x - x0) * ez - (a.y - z0) * ex) / den, u = ((a.x - x0) * dz - (a.y - z0) * dx) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const s = e.s0 + u * Math.hypot(ex, ez);
      if (!this.plan.ops.some(o => o.wall === e.wall.id && o.type !== 'window' && Math.abs(s - o.at) < o.w / 2 - 0.12)) return true;
    }
    return false;
  }
  // бөлме шыралары: турған бөлме ҳәм есик арқалы көринетуғын қоңсылары
  lights() {
    if (this.view !== 'walk') return;
    const cur = this.roomAt(this.eye.x, this.eye.z), T = this.T, list = [];
    if (cur) {
      list.push(cur);
      const near = new Set();
      for (const s of cur.sides) { const e = s.edge, o = s.side === 'L' ? e.R : e.L; if (o && this.plan.ops.some(q => q.wall === e.wall.id && q.type !== 'window' && q.at > e.s0 && q.at < e.s1)) near.add(o); }
      for (const r of T.rooms) if (near.has(r.id)) list.push(r);
    }
    for (const r of T.rooms.slice().sort((p, q) => Math.hypot(p.c[0] - this.eye.x, p.c[1] - this.eye.z) - Math.hypot(q.c[0] - this.eye.x, q.c[1] - this.eye.z))) if (!list.includes(r)) list.push(r);
    this.pool.forEach((l, i) => { const r = list[i]; if (!r) { l.intensity = 0; return; } const st = this.stretch.get(r.id); l.color.set(st ? st.sh.css.line : '#fff2e2'); if (st && st.sh.lust) l.position.set(st.box.cx + st.sh.lpos[0], this.plan.H - 0.45, st.box.cy + st.sh.lpos[1]); else l.position.set(r.c[0], this.plan.H - 0.35, r.c[1]); l.intensity = (2.6 + r.area * 0.2) * LIGHT.lamp; l.distance = Math.max(7, Math.sqrt(r.area) * 2.6); });
    this.lit = list.slice(0, this.pool.length).map(r => r.id);
    this.r.shadowMap.needsUpdate = true;
  }
  // жарық шығаратуғын (ямаса тегис реңли) материал: реңи бойынша бир рет жасалады
  emis(key, col, k, rough = 0.5) {
    const C = this.emisC || (this.emisC = new Map()); let m = C.get(key);
    if (!m) C.set(key, m = k ? new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: col, emissiveIntensity: k, roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: 0 }));
    return m;
  }
  /* натяжной потолок: жарық сызықлар, қара трек (жарық бөлеклери ҳәм спотлары менен), шетки жарық, люстра.
     Фигуралар ceil.js тен алынады (TAYHU 3D менен бирдей): потолок ортасы (0,0), x — ени, y — узынлығы */
  stretchFix(r, st) {
    const { sh, box } = st, H = this.plan.H, T = this.T, g = new THREE.Group(), dn = [0, -1, 0], lit = new Quads(), trk = new Quads(), glow = new Quads();
    const rect = (Q, x, z, hx, hz, y) => Q.quad([x - hx, y, z - hz], [x + hx, y, z - hz], [x + hx, y, z + hz], [x - hx, y, z + hz], dn);
    const line = this.emis('ln' + st.o.tone, sh.css.line, 2.4), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
    for (const q of sh.R) {
      const x = box.cx + q.x, z = box.cy + q.y;
      if (q.t === 1) rect(lit, x, z, q.hx, q.hy, H - 0.008); else if (q.t === 2) rect(trk, x, z, q.hx, q.hy, H - 0.005);
      else if (q.t === 3) { const sp = add(new THREE.CylinderGeometry(q.hx, q.hx * 0.8, 0.03, 20), line); sp.position.set(x, H - 0.02, z); }
    }
    // ийилген сызықлар: майда кесиндилер
    for (const [x1, y1, x2, y2] of sh.C) { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 0.015, ny = dx / L * 0.015, ex = dx / L * 0.004, ey = dy / L * 0.004, X = box.cx, Z = box.cy, y = H - 0.008;
      lit.quad([X + x1 - ex + nx, y, Z + y1 - ey + ny], [X + x2 + ex + nx, y, Z + y2 + ey + ny], [X + x2 + ex - nx, y, Z + y2 + ey - ny], [X + x1 - ex - nx, y, Z + y1 - ey - ny], dn); }
    // шетки («парящий») жарық: дийўаллар бойлап
    if (sh.glow) for (const s of r.sides) {
      const e = s.edge, a = T.nodes[e.u], b = T.nodes[e.v], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (L < 0.05) continue;
      let nx = -dy / L, ny = dx / L; if (!inPoly(r.poly, (a.x + b.x) / 2 + nx * 0.25, (a.y + b.y) / 2 + ny * 0.25)) { nx = -nx; ny = -ny; }
      const o0 = e.t / 2 + 0.003, o1 = o0 + 0.045, y = H - 0.006;
      glow.quad([a.x + nx * o0, y, a.y + ny * o0], [b.x + nx * o0, y, b.y + ny * o0], [b.x + nx * o1, y, b.y + ny * o1], [a.x + nx * o1, y, a.y + ny * o1], dn);
    }
    if (!trk.empty) add(trk.geo(), this.emis('track', '#101011', 0, 0.45));
    if (!lit.empty) add(lit.geo(), line);
    if (!glow.empty) add(glow.geo(), this.emis('gl' + st.o.glow, sh.css.glow, 2.0));
    const Lu = lustre(sh.lust, H, sh.lsc, sh.ld);
    if (Lu) {
      const cx = box.cx + sh.lpos[0], cz = box.cy + sh.lpos[1], metal = this.M.lampRim, wire = this.emis('wire', '#2a2a2c', 0, 0.4);
      const cap = add(new THREE.CylinderGeometry(Lu.cap, Lu.cap, 0.024, 28), metal); cap.position.set(cx, H - 0.012, cz);
      for (const [x, y, z, R] of Lu.rings) { const m = add(new THREE.TorusGeometry(R, Lu.tube, 10, 56), line); m.rotation.x = PI / 2; m.position.set(cx + x, H + z, cz + y); }
      for (const [x, y, z, R] of Lu.balls) { const m = add(new THREE.SphereGeometry(R, 22, 16), line); m.position.set(cx + x, H + z, cz + y); }
      for (const [x1, y1, z1, x2, y2, z2] of Lu.wires) { const A = new THREE.Vector3(cx + x1, H + z1, cz + y1), B = new THREE.Vector3(cx + x2, H + z2, cz + y2), len = A.distanceTo(B); if (len < 0.01) continue;
        const m = add(new THREE.CylinderGeometry(0.003, 0.003, len, 6), wire); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, B.sub(A).normalize()); }
    }
    g.userData.room = r.id; g.traverse(o => { o.userData.skip = true; }); return g;
  }
  // бөлмениң өзинен алынған шағылысыў ҳәм қайтқан жарық
  bakeEnv() {
    this.envDirty = false;
    try {
      const S = this.scene, R = this.r;
      this.cubeRT ||= new THREE.WebGLCubeRenderTarget(this.lite ? 128 : 256, { type: THREE.HalfFloatType });
      this.cubeCam ||= new THREE.CubeCamera(0.06, 80, this.cubeRT);
      const hid = []; this.G.items.traverse(o => { if (o.userData.fake && o.visible) { o.visible = false; hid.push(o); } }); this.G.sel.visible = false;
      this.cubeCam.position.copy(this.eye);
      for (let pass = 0; pass < 2; pass++) {
        if (pass === 0) { S.environment = this.envBase; S.environmentIntensity = 0.12; }
        this.cubeCam.update(R, S);
        const t = this.pm.fromCubemap(this.cubeRT.texture).texture; if (this.envT) this.envT.dispose(); this.envT = t;
        S.environment = t; S.environmentIntensity = 0.62;
      }
      hid.forEach(o => { o.visible = true; }); this.G.sel.visible = true;
      R.setRenderTarget(null);
    } catch (e) { this.scene.environment = this.envBase; this.scene.environmentIntensity = LIGHT.env; }
  }

  /* ---------- тышқан ҳәм бармақ ---------- */
  bind() {
    const el = this.el; el.style.touchAction = 'none';
    const P = new Map(); let down = null, pinch = 0, drag = null;
    const xy = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1]; };
    el.addEventListener('pointerdown', e => {
      P.set(e.pointerId, e); down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      if (P.size === 2) { const [a, b] = [...P.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
      // таңланған мебельди сүйреў
      if (P.size === 1 && this.sel && this.sel.kind === 'item') { const h = this.hit(...xy(e)); if (h && h.kind === 'item' && h.id === this.sel.id) { const it = this.plan.items.find(i => i.id === h.id), p = this.floorPt(...xy(e)); if (it && p) { drag = { it, ox: it.x - p.x, oz: it.y - p.z }; this.ctl.enabled = false; } } }
      if (this.view === 'walk' || drag) el.setPointerCapture(e.pointerId);
      this.spin = false;
    });
    el.addEventListener('pointermove', e => {
      if (this.mode && !P.size && e.pointerType === 'mouse') { const p = this.drawPt(...xy(e)); if (p && this.hooks.onDraw) this.hooks.onDraw(p, false); return; }
      const prev = P.get(e.pointerId); if (!prev) return; P.set(e.pointerId, e);
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
      if (drag) { const p = this.floorPt(...xy(e)); if (p) { drag.it.x = p.x + drag.ox; drag.it.y = p.z + drag.oz; this.place(drag.it); this.outline(); this.r.shadowMap.needsUpdate = true; this.draw(); } return; }
      if (this.view !== 'walk') return;
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) { this.fov = Math.max(35, Math.min(100, this.fov * pinch / d)); } pinch = d; this.draw(); return; }
      const k = this.fov / 72 * 0.0042; this.yaw += (e.clientX - prev.clientX) * k; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch + (e.clientY - prev.clientY) * k)); this.draw();
      if (this.stopPhoto) this.stopPhoto(false);
    });
    const up = e => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (P.size < 2) pinch = 0;
      if (drag) { const it = drag.it; drag = null; this.ctl.enabled = this.view !== 'walk'; this.envDirty = true; if (this.hooks.onItem) this.hooks.onItem(it); this.draw(); down = null; return; }
      if (down && !down.moved && performance.now() - down.t < 500 && e.type === 'pointerup') this.tap(...xy(e));
      down = null;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { if (this.view !== 'walk') return; e.preventDefault(); this.fov = Math.max(35, Math.min(100, this.fov + Math.sign(e.deltaY) * 3)); this.draw(); }, { passive: false });
  }
  floorPt(x, y) { this.ray.setFromCamera({ x, y }, this.cam); const o = this.ray.ray.origin, d = this.ray.ray.direction; if (Math.abs(d.y) < 1e-4) return null; const t = -o.y / d.y; return t > 0 ? { x: o.x + d.x * t, z: o.z + d.z * t } : null; }
  hit(x, y) {
    this.ray.setFromCamera({ x, y }, this.cam);
    const list = [this.G.items, this.G.walls, this.G.floors]; if (this.view === 'walk') list.push(this.G.ceil);
    for (const h of this.ray.intersectObjects(list, true)) {
      const o = h.object, u = o.userData; let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false;
      if (!vis || u.skip || u.fake) continue;
      if (u.kind) return { ...u, point: h.point, object: o };
    }
    return null;
  }
  tap(x, y) {
    if (this.mode) { const p = this.drawPt(x, y); if (p && this.hooks.onDraw) this.hooks.onDraw(p, true); return; }
    const h = this.hit(x, y);
    if (!h) { this.select(null); return; }
    if (this.view === 'walk' && h.kind === 'floor') { this.walkTo(h.point.x, h.point.z); this.select(null); return; }
    this.select(h);
  }
  /* ---------- жаңа дийўал сызыў (3D ишинде) ---------- */
  drawMode(on) { this.mode = on ? 'wall' : null; this.el.style.cursor = on ? 'crosshair' : ''; this.setDraft(null, null); }
  // экрандағы ноқат → план координатасы: көринип турған дийўалға тийсе сол жер, болмаса пол
  drawPt(x, y) {
    const f = this.floorPt(x, y);
    for (const h of this.ray.intersectObjects([this.G.walls], true)) {
      let vis = true; for (let p = h.object; p; p = p.parent) if (!p.visible) vis = false;
      if (vis && h.object.userData.kind === 'wall') return { x: h.point.x, y: h.point.z };
    }
    return f && { x: f.x, y: f.z };
  }
  // a — белгиленген басы, b — ушы (ямаса тышқан астындағы ноқат)
  setDraft(a, b) {
    const G = this.G.draft; G.traverse(o => { if (o.geometry) o.geometry.dispose(); }); G.clear();
    if (!this.plan || (!a && !b)) { this.draw(); return; }
    const H = this.plan.H, M = this.M.draft || (this.M.draft = new THREE.MeshBasicMaterial({ color: '#e07a26', transparent: true, opacity: 0.7, depthWrite: false })),
      M2 = this.M.draft2 || (this.M.draft2 = new THREE.MeshBasicMaterial({ color: '#d93a2b', depthTest: false, transparent: true, opacity: 0.95 }));
    const post = p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, H, 14), M2); m.position.set(p.x, H / 2, p.y); m.renderOrder = 8; G.add(m); const d = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), M2); d.rotation.x = -Math.PI / 2; d.position.set(p.x, 0.02, p.y); d.renderOrder = 8; G.add(d); };
    if (a) post(a); if (b) post(b);
    if (a && b) { const dx = b.x - a.x, dz = b.y - a.y, L = Math.hypot(dx, dz); if (L > 0.02) { const m = new THREE.Mesh(new THREE.BoxGeometry(L, H, 0.12), M); m.position.set((a.x + b.x) / 2, H / 2, (a.y + b.y) / 2); m.rotation.y = -Math.atan2(dz, dx); m.renderOrder = 7; G.add(m); } }
    this.draw();
  }
  // таңлаў: дийўал жүзи, пол, потолок, мебель, есик-терезе
  select(h, quiet) {
    const G = this.G.sel; G.traverse(m => { if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); dispose(G); G.clear();
    this.sel = h ? { kind: h.kind, key: h.key, room: h.room, id: h.id, wall: h.wall, side: h.side, at: h.point ? [h.point.x, h.point.z] : h.at } : null; this.selKey = !!h;
    if (h) {
      if (h.kind === 'wall') for (const m of this.faces.get(h.key) || []) { const o = new THREE.Mesh(m.geometry, this.M.sel); o.userData.keepGeo = true; o.renderOrder = 5; G.add(o); }
      if (h.kind === 'wall') this.zoneLabels();
      else if (h.kind === 'floor' || h.kind === 'ceil') { const m = this.roomMesh.get(h.room); if (m) { const o = new THREE.Mesh(m[h.kind].geometry, this.M.sel); o.userData.keepGeo = true; o.renderOrder = 5; G.add(o); } else this.sel = null; }
      else this.outline();
    }
    if (!quiet && this.hooks.onPick) this.hooks.onPick(this.sel);
    this.draw();
  }
  // бөлеклердиң номери ҳәм өлшеми (мм): еркин бөлекленген дийўал таңланғанда
  zoneLabels() {
    const G = this.G.sel, s = this.sel; if (!s || s.kind !== 'wall' || !this.zlab.has(s.key)) return;
    for (const z of this.zlab.get(s.key)) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), on = z.i === this.zact;
      x.fillStyle = on ? '#e07a26' : '#ffffff'; x.beginPath(); x.roundRect(4, 4, 248, 120, 22); x.fill(); x.fillStyle = on ? '#ffffff' : '#1d1b19'; x.textAlign = 'center';
      x.font = '800 54px Manrope, system-ui, sans-serif'; x.fillText(String(z.i + 1), 128, 58); x.font = '700 34px Manrope, system-ui, sans-serif'; x.fillText(`${Math.round(z.W * 1000)}×${Math.round(this.plan.H * 1000)}`, 128, 104);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.renderOrder = 10;
      const k = Math.min(0.56, Math.max(0.3, z.w * 0.8)); sp.scale.set(k, k / 2, 1); sp.position.set(z.p[0], z.p[1], z.p[2]); sp.userData.skip = true; sp.userData.keepGeo = true; G.add(sp);
    }
  }
  outline() {
    const G = this.G.sel; G.traverse(m => { if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); dispose(G); G.clear(); const s = this.sel; if (!s) return;
    const src = s.kind === 'item' ? this.itemG.get(s.id) : null; let bx;
    if (src) bx = new THREE.Box3().setFromObject(src);
    else if (s.kind === 'op') { bx = new THREE.Box3(); this.G.walls.traverse(o => { if (o.isMesh && o.userData.id === s.id) bx.expandByObject(o); }); if (bx.isEmpty()) { const op = this.plan.ops.find(o => o.id === s.id), w = op && this.plan.walls.find(q => q.id === op.wall); if (!w) return; const L = wlen(w), dx = (w.x2 - w.x1) / L, dz = (w.y2 - w.y1) / L, cx = w.x1 + dx * op.at, cz = w.y1 + dz * op.at, hw = op.w / 2, t = (w.t || 0.12) / 2 + 0.02; bx.setFromPoints([new THREE.Vector3(cx - Math.abs(dx) * hw - Math.abs(dz) * t, op.sill || 0, cz - Math.abs(dz) * hw - Math.abs(dx) * t), new THREE.Vector3(cx + Math.abs(dx) * hw + Math.abs(dz) * t, (op.sill || 0) + op.h, cz + Math.abs(dz) * hw + Math.abs(dx) * t)]); } }
    if (!bx || bx.isEmpty()) return;
    const l = new THREE.Box3Helper(bx, 0xe07a26); l.material.depthTest = false; l.renderOrder = 9; G.add(l);
  }

  /* ---------- ишинде жүриў ---------- */
  walkTo(x, z) {
    const r = this.roomAt(x, z); if (!r) return;
    // дийўалдан 35 см берман
    for (let k = 0; k < 4; k++) for (const s of r.sides) { const N = this.T.nodes, a = N[s.edge.u], b = N[s.edge.v], [d, t] = segDist(x, z, a.x, a.y, b.x, b.y), m = 0.35 + s.edge.t / 2; if (d < m && d > 1e-4) { const px = a.x + (b.x - a.x) * t, pz = a.y + (b.y - a.y) * t; x = px + (x - px) / d * m; z = pz + (z - pz) / d * m; } }
    this.anim = { x0: this.eye.x, z0: this.eye.z, x1: x, z1: z, t0: performance.now(), d: Math.min(1100, 350 + Math.hypot(x - this.eye.x, z - this.eye.z) * 180) };
    this.moving = true; this.draw();
  }
  step(fwd, side) { // клавиатура: алға-артқа, шепке-оңға
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), nx = this.eye.x + (fx * fwd - fz * side) * 0.22, nz = this.eye.z + (fz * fwd + fx * side) * 0.22;
    if (this.blocked(this.eye.x, this.eye.z, nx + Math.sign(nx - this.eye.x) * 0.2, nz + Math.sign(nz - this.eye.z) * 0.2)) return;
    this.eye.x = nx; this.eye.z = nz; this.afterMove(); this.draw();
  }
  afterMove() { const r = this.roomAt(this.eye.x, this.eye.z); if (r && r.id !== this.room) { this.room = r.id; this.lights(); if (this.hooks.onRoom) this.hooks.onRoom(r.id); } clearTimeout(this.envT2); this.envT2 = setTimeout(() => { this.envDirty = true; this.draw(); }, 250); }
  tick() {
    const now = performance.now();
    if (this.anim) { const a = this.anim, k = Math.min(1, (now - a.t0) / a.d), s = k * k * (3 - 2 * k); this.eye.x = a.x0 + (a.x1 - a.x0) * s; this.eye.z = a.z0 + (a.z1 - a.z0) * s; if (k >= 1) { this.anim = null; this.moving = false; this.afterMove(); this.envDirty = true; } }
    if (this.spin) { if (this.view === 'walk') this.yaw -= 0.0035; else { const t = this.ctl.target, p = this.cam.position, dx = p.x - t.x, dz = p.z - t.z, a = 0.004, c = Math.cos(a), s = Math.sin(a); p.x = t.x + dx * c - dz * s; p.z = t.z + dx * s + dz * c; this.cam.lookAt(t); this.cull(); } }
    this.draw();
  }
  setSpin(on) { this.spin = on; this.draw(); }
  look(dy, dp) { this.yaw += dy; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch + dp)); this.draw(); }

  /* ---------- сүўретлер ---------- */
  shot(type = 'image/jpeg', q = 0.92) { this.G.sel.visible = false; this.render(); const u = this.el.toDataURL(type, q); this.G.sel.visible = true; this.draw(); return u; }
  // 360° панорама (equirectangular): қәлеген 360 көриўшиде ашылады
  pano(w = 4096) {
    const R = this.r, S = this.scene, sz = this.lite ? 1024 : 2048;
    const rt = new THREE.WebGLCubeRenderTarget(sz, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(0.06, 400, rt);
    cc.position.copy(this.view === 'walk' ? this.eye : new THREE.Vector3(this.b.cx, EYE, this.b.cy));
    const selV = this.G.sel.visible, ceilV = this.G.ceil.visible, bg = S.background; this.G.sel.visible = false; this.G.ceil.visible = true; S.background = this.sky;
    const capV = []; for (const g of this.edgeG) { capV.push(g.visible); g.visible = true; }
    cc.update(R, S);
    this.G.sel.visible = selV; this.G.ceil.visible = ceilV; S.background = bg; this.edgeG.forEach((g, i) => { g.visible = capV[i]; });
    const h = w / 2, out = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace });
    const mat = new THREE.ShaderMaterial({
      uniforms: { T: { value: rt.texture }, yaw: { value: this.view === 'walk' ? this.yaw : 0 }, ex: { value: R.toneMappingExposure } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform samplerCube T;uniform float yaw,ex;
        vec3 tone(vec3 c){c*=ex;float s=.8-.04,d=1.-s,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float n=1.-d*d/(p+d-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
        void main(){float lo=(u.x-.5)*6.2831853-yaw,la=(u.y-.5)*3.14159265;vec3 d=vec3(-sin(lo)*cos(la),sin(la),-cos(lo)*cos(la));vec3 c=tone(textureCube(T,vec3(-d.x,d.y,d.z)).rgb);gl_FragColor=vec4(c,1.);}`,
    });
    const quad = new THREE.FullScreenQuad(mat), keepT = R.toneMapping; R.toneMapping = THREE.NoToneMapping;
    R.setRenderTarget(out); quad.render(R);
    const buf = new Uint8Array(w * h * 4); R.readRenderTargetPixels(out, 0, 0, w, h, buf); R.setRenderTarget(null); R.toneMapping = keepT;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(im, 0, 0); rt.dispose(); out.dispose(); mat.dispose(); this.draw();
    return cv;
  }

  /* «Реал фото»: нурлар ҳақыйқый есапланады. onStep(бөлеги 0..1, жыйналып атыр). JPEG data URL қайтарады;
     stopPhoto(true) — ҳәзирги сүўрет пенен тоқтатыў, stopPhoto(false) — бийкарлаў (null). */
  async photo(onStep, opt = {}) {
    if (this.photoing || !this.plan) return null;
    cancelAnimationFrame(this.raf); this.raf = 0; this.spin = false; this.render();
    this.photoing = true;
    const R = this.r, S = this.scene, M = this.M, cam = this.cam, walk = this.view === 'walk', H = this.plan.H;
    const off = [], hide = o => { if (o.visible) { o.visible = false; off.push(o); } }, sided = [];
    const keep = { env: S.environment, envI: S.environmentIntensity, exp: R.toneMappingExposure, bg: S.background, pr: R.getPixelRatio(), lamp: M.lamp.emissiveIntensity, sun: this.sun.intensity, pool: this.pool.map(l => l.intensity), go: M.glass.opacity, bgI: S.backgroundIntensity };
    const G = this.G.photo;
    const restore = () => {
      sided.forEach(m => { m.side = THREE.FrontSide; }); off.forEach(o => { o.visible = true; }); G.clear();
      S.environment = keep.env; S.environmentIntensity = keep.envI; S.background = keep.bg; S.backgroundIntensity = keep.bgI; R.toneMappingExposure = keep.exp; M.lamp.emissiveIntensity = keep.lamp; M.glass.opacity = keep.go;
      this.sun.intensity = keep.sun; this.pool.forEach((l, i) => { l.intensity = keep.pool[i]; l.visible = true; });
      R.setPixelRatio(keep.pr); this.photoing = false; this.stopPhoto = null; this.size();
    };
    let pt, w, h;
    try {
      const { WebGLPathTracer, GradientEquirectTexture, DenoiseMaterial } = await import('../vendor/pathtracer.min.js');
      this.Denoise = DenoiseMaterial;
      if (!this.photoing) return null;
      w = opt.width || (this.lite ? PHOTO.wLite : PHOTO.w); h = Math.round(w / cam.aspect); if (h > w * 1.4) { h = Math.round(w * 1.4); }
      R.setPixelRatio(1); R.setSize(w, h, false);
      hide(this.hemi); hide(this.G.sel); this.pool.forEach(l => hide(l));
      S.traverse(o => { if (o.userData.fake) hide(o); });
      if (!walk) for (const g of this.edgeG) g.children.forEach(c => { if (c.userData.cap) c.material = M.cut; });
      // потолок шыралары: үлкен жумсақ панельлер (турған ҳәм қоңсы бөлмелерде)
      const rooms = walk ? this.T.rooms.filter(r => (this.lit || []).includes(r.id)) : [];
      for (const r of rooms) { const s = Math.min(1.1, Math.max(0.5, Math.sqrt(r.area) * 0.22)), l = new THREE.RectAreaLight('#ffe6c8', (14 + r.area * 1.1) / (s * s) * 0.8, s, s); l.position.set(r.c[0], H - 0.06, r.c[1]); l.lookAt(r.c[0], 0, r.c[1]); G.add(l); }
      M.lamp.emissiveIntensity = 1.2; M.glass.opacity = 0.06;
      S.traverse(o => { const m = o.isMesh && o.material; if (m && m.side === THREE.FrontSide && !sided.includes(m)) { m.side = THREE.DoubleSide; sided.push(m); } });
      R.toneMappingExposure = PHOTO.exp;
      if (!this.skyEnv) { this.skyEnv = new GradientEquirectTexture(); this.skyEnv.topColor.set('#bcd4f2'); this.skyEnv.bottomColor.set('#f3ead9'); this.skyEnv.update(); }
      S.environment = this.skyEnv; S.environmentIntensity = walk ? 2.2 : 1.5; S.background = walk ? this.sky : new THREE.Color('#ebe8e2'); S.backgroundIntensity = walk ? 1.6 : 1;
      this.sun.intensity = walk ? 5.5 : 2.2;
      pt = this.pt;
      if (!pt) { pt = this.pt = new WebGLPathTracer(R); pt.renderDelay = 0; pt.fadeDuration = 0; pt.minSamples = 1; pt.bounces = 7; pt.transmissiveBounces = 4; pt.filterGlossyFactor = 0.6; pt.rasterizeSceneCallback = () => {}; }
      pt.renderScale = 1; const tl = opt.tiles || (this.lite ? 3 : 2); pt.tiles.set(tl, tl);
      if (onStep) onStep(0, true);
      await new Promise(r => setTimeout(r, 30));
      pt.setScene(S, cam);
    } catch (e) { restore(); throw e; }
    const max = opt.samples || (this.lite ? PHOTO.samplesLite : PHOTO.samples);
    return new Promise((res, rej) => {
      let checked = 0;
      const end = (ok, err) => {
        cancelAnimationFrame(this.ptRaf); let url = null;
        if (ok) {
          try {
            const raw = this.bright(), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(R.domElement, 0, 0);
            this.clean({ sigma: PHOTO.sigma, k: PHOTO.k, t: Math.min(0.5, PHOTO.t * Math.sqrt(max / Math.max(1, pt.samples))) });
            const den = this.bright(); if (den > 0.03 && den > raw * 0.6) g.drawImage(R.domElement, 0, 0); else if (raw <= 0.03) err = new Error('dark picture');
            if (!err) { despeckle(g, w, h); despeckle(g, w, h); url = cv.toDataURL('image/jpeg', 0.93); }
          } catch (e) { err = e; }
        }
        restore(); if (err) rej(err); else res(url);
      };
      this.stopPhoto = ok => end(ok);
      const step = () => {
        try {
          pt.renderSample(); if (onStep) onStep(Math.min(1, pt.samples / max), pt.isCompiling);
          if (pt.samples >= 8 && pt.samples - checked >= 8) { checked = pt.samples; if (this.bright() < 0.01) return end(false, new Error('dark picture')); }
          if (pt.samples >= max) end(true); else this.ptRaf = requestAnimationFrame(step);
        } catch (e) { end(false, e); }
      };
      step();
    });
  }
  bright() { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(this.r.domElement, 0, 0, 64, 48); const d = g.getImageData(0, 0, 64, 48).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722; return s / (d.length / 4) / 255; }
  clean(o) { if (!this.pt || !this.Denoise) return; if (!this.dnq) this.dnq = new THREE.FullScreenQuad(new this.Denoise()); const m = this.dnq.material; m.map = this.pt.target.texture; m.sigma = o.sigma; m.kSigma = o.k; m.threshold = o.t; m.opacity = 1; this.r.setRenderTarget(null); this.dnq.render(this.r); }
}

// жалғыз жарқыраған пикселлер (сийрек «бахытлы» нур) әтирапындағы менен алмастырылады
function despeckle(g, w, h) {
  const im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d), lum = new Float32Array(w * h);
  for (let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = src[j] * 0.2126 + src[j + 1] * 0.7152 + src[j + 2] * 0.0722;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, v = lum[i]; if (v < 60) continue;
    let a = 0, b = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const q = lum[i + dy * w + dx]; if (q > a) { b = a; a = q; } else if (q > b) b = q; }
    if (v <= b * 1.16 + 14) continue;
    const o = i * 4; let r = 0, gg = 0, bb = 0, c = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = i + dy * w + dx; if (k === i || lum[k] > b) continue; r += src[k * 4]; gg += src[k * 4 + 1]; bb += src[k * 4 + 2]; c++; }
    if (c) { d[o] = r / c; d[o + 1] = gg / c; d[o + 2] = bb / c; }
  }
  g.putImageData(im, 0, 0);
}
function blobTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
}
void UP;
