/* Dush kabina — vanna bólmesiniń 3D kórinisi (three.js) hám «real foto».
   Úlgi: TAYHU 3D (tayhu-3d/js/room3d.js) — sol kitapxanalar hám sol usıl: bólme haqıyqıy ólshemde salınadı,
   shaǵılısıw bólmeniń ózinen alınadı (cube camera → PMREM), kompyuterde GTAO, al «real foto» nurlardı esaplaydı
   (three-gpu-pathtracer) hám dánesheni tegisleydi.
   Koordinata, metr: x — artqı diywal boyı (kabina turǵan múyeshten), y — joqarıǵa, z — artqı diywaldan kóriwshige.
   «Oń tárepke» (flip) bolsa pútin sahna x boyınsha aynalanadı. */
import * as THREE from './vendor/three.min.js';

const PI = Math.PI, MZ = 0.052; // MZ: how far the mirror's glass stands off the wall
export const METALS = {
  chrome: { c: '#d9dcde', m: 1, r: 0.14 },
  black: { c: '#161617', m: 0.55, r: 0.42 },
  gold: { c: '#c9a45a', m: 1, r: 0.26 }
};
const GLASS = { // face tint, edge colour, opacity where the device gets no see-through pass, roughness
  clear: { c: '#f3faf8', e: '#5f9d8a', o: 0.13, r: 0.02 },
  matte: { c: '#f5f8f8', e: '#9ccdbd', o: 0.8, r: 0.6 },
  bronze: { c: '#b58a60', e: '#6e4d31', o: 0.4, r: 0.02 },
  grey: { c: '#7c858b', e: '#424a4f', o: 0.42, r: 0.02 }
};
// light strengths: downlight (candela), soft light from the open side, sky fill, the room's own reflection
export const LIGHT = { spot: 14, top: 0.8, hemi: 0.6, env: 0.6, exp: 1 };
// «Real foto»: picture width (computer / phone), samples, exposure, denoiser
export const PHOTO = { w: 1600, wLite: 1100, samples: 220, samplesLite: 110, exp: 0.92, env: 0.6, soft: 1.85, sigma: 2.5, k: 2, t: 0.2 };

/* ---------- painted textures ---------- */
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y, p, s) { // value noise that repeats every p cells
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % p) + p) % p, x1 = (x0 + 1) % p, y0 = ((yi % p) + p) % p, y1 = (y0 + 1) % p;
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, p, s, o) => { let t = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { t += a * vnoise(x, y, p, s + i * 13); n += a; a *= 0.5; x *= 2; y *= 2; p *= 2; } return t / n; };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function paint(W, H, fn) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const c = fn(x / W, y / H, x, y); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] === undefined ? 255 : c[3]; }
  g.putImageData(im, 0, 0);
  return cv;
}
function tex(cv, srgb = true) {
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// tiles: o.nx × o.ny of them on one canvas (1.2 × 1.2 m), a thin joint around each, each with its own pattern.
// kind: 'vein' marble, 'cloud' concrete, 'plain' glazed, 'wood' planks with the grain along u
function tileCanvas(S, o) {
  const nx = o.nx, ny = o.ny, seed = o.seed || 1, amp = o.amp === undefined ? 0.16 : o.amp, grain = o.grain || 0, kind = o.kind || 'vein';
  const B = rgb(o.base), V = rgb(o.vein), J = rgb(o.joint), jx = 1.4 / S * nx, jy = 1.4 / S * ny;
  return paint(S, S, (u, v) => {
    const tx = Math.floor(u * nx), ty = Math.floor(v * ny), lu = u * nx - tx, lv = v * ny - ty, k = seed + tx * 31 + ty * 57;
    if (lu < jx || lu > 1 - jx || lv < jy || lv > 1 - jy) return J;
    let t;
    if (kind === 'wood') {
      const w = fbm(lu * 2, lv * 2, 2, k, 3), r = 0.5 + 0.5 * Math.sin((lv * 5 + w * 5) * PI * 2), f = fbm(lu * 6, lv * 28, 6, k + 4, 3);
      t = Math.min(1, Math.max(0, r * 0.22 + f * 0.55 + (hash(tx, ty, seed) - 0.5) * 0.3));
    } else {
      const cloud = fbm(lu * 3, lv * 3, 3, k, 4);
      if (kind === 'vein') {
        const warp = fbm(lu * 2, lv * 2, 2, k + 5, 3) * 2.2, ridge = 1 - Math.abs(2 * fbm(lu * 2 + warp, lv * 2 - warp * 0.6, 2, k + 9, 4) - 1);
        t = Math.pow(ridge, o.sharp || 60) * amp + (cloud - 0.5) * 0.045;
      } else t = (cloud - 0.5) * (kind === 'cloud' ? 0.9 : 0.12) + (kind === 'cloud' ? 0.25 : 0);
    }
    let c = mix(B, V, t);
    if (grain) { const n = (hash(Math.floor(u * S), Math.floor(v * S), seed) - 0.5) * grain; c = [c[0] + n, c[1] + n, c[2] + n]; }
    return c;
  });
}
// what the room wears when the page names no tile of its own
const TILES = {
  wall: { kind: 'vein', nx: 2, ny: 1, base: '#e9e3d9', vein: '#b9ad9e', joint: '#cfc7ba', seed: 3, rough: 0.42 },
  floor: { kind: 'vein', nx: 2, ny: 2, base: '#b6aea2', vein: '#8f8679', joint: '#948b7f', seed: 21, grain: 7, rough: 0.55 }
};
// stretch ceiling: how rough the film is in the live view and in the photo
const CEILS = { mat: [0.95, 0.95], satin: [0.34, 0.3], gloss: [0.5, 0.035] };
const woodCanvas = S => { // walnut, grain along u
  const A = rgb('#86603f'), B = rgb('#5b3c26');
  return paint(S, S, (u, v) => { const w = fbm(u * 2, v * 6, 2, 3, 4), r = 0.5 + 0.5 * Math.sin((v * 22 + w * 9) * PI * 2), f = fbm(u * 4, v * 96, 4, 11, 3); return mix(A, B, Math.min(1, Math.max(0, r * 0.2 + f * 0.62 + (w - 0.5) * 0.5))); });
};
const weaveCanvas = S => paint(S, S, (u, v, x, y) => { const k = 205 + hash(x, y, 4) * 40 + ((x >> 1) + (y >> 1) & 1) * 10; return [k, k, k]; });
function glowCanvas(S, round) { // light falling off from the middle (round) or from the top edge
  return paint(S, S, (u, v) => {
    const a = round ? Math.pow(Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2), 1.7) : Math.pow(1 - v, 2.2);
    return [255, 255, 255, Math.round(a * 255)];
  });
}

/* ---------- geometry helpers ---------- */
// a four-cornered face, corners counter-clockwise as seen from the front; uv from the world position
function quadGeo(p, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(p.map(uv || (() => [0, 0])).flat(), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}
// a box's uv in metres (÷ s), so that one texture has the same grain on every piece
function boxUV(g, w, h, d, s) {
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / s, uv.getY(k) * dims[f][1] / s); }
  return g;
}
// rings of the same number of points stacked into a skin; cap: close the last ring with a fan
function loft(rings, capTop, capBottom) {
  const n = rings[0].length, pos = [], idx = [];
  rings.forEach(r => r.forEach(p => pos.push(p[0], p[1], p[2])));
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  const fan = (r, flip) => {
    const c = pos.length / 3, m = rings[r].reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]);
    pos.push(m[0], m[1], m[2]);
    for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; if (flip) idx.push(c, b, a); else idx.push(c, a, b); }
  };
  if (capTop) fan(rings.length - 1, true);
  if (capBottom) fan(0, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// a rounded outline (superellipse) at height y: half-width a, from z0 to z1
const oval = (y, a, z0, z1, e = 3.2, n = 44) => {
  const out = [], zc = (z0 + z1) / 2, b = (z1 - z0) / 2, k = 2 / e;
  for (let i = 0; i < n; i++) { const t = i / n * PI * 2, c = Math.cos(t), s = Math.sin(t); out.push([a * Math.sign(c) * Math.pow(Math.abs(c), k), y, zc + b * Math.sign(s) * Math.pow(Math.abs(s), k)]); }
  return out;
};
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function leafGeo(len, wid) { // a leaf bent along its length, the stalk end at the origin
  const g = new THREE.PlaneGeometry(wid, len, 4, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, p.getY(i) / len + 0.5)), x = p.getX(i) / wid * 2, w = Math.sin(Math.pow(t, 0.75) * PI) * (1 - t * 0.15);
    p.setXYZ(i, x * w * wid / 2, t * len, -t * t * len * 0.35 + Math.abs(x) * w * wid * 0.18);
  }
  g.computeVertexNormals();
  return g;
}

const once = (o, k, make) => o[k] || (o[k] = make());

/* A flat mirror for the live view: the room drawn once more from behind the glass (as three's Reflector does),
   then looked up through the same projection. The photo needs none of it: there the mirror is plain metal. */
class Mirror {
  constructor(lite) {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 });
    this.cam = new THREE.PerspectiveCamera();
    this.plane = new THREE.Plane();
    this.tm = new THREE.Matrix4();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.rt.texture }, tm: { value: this.tm }, tint: { value: new THREE.Color('#e9eeee') } },
      vertexShader: 'uniform mat4 tm; varying vec4 vP; void main() { vP = tm * vec4( position, 1.0 ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 tint; varying vec4 vP; void main() { gl_FragColor = vec4( texture2DProj( map, vP ).rgb * tint, 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
  }
  // a glossy film overhead: the same picture laid over the lit ceiling, stronger the flatter one looks along it
  sheen() {
    this.down = true;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.rt.texture }, tm: { value: this.tm }, tint: { value: new THREE.Color('#f4f3f0') } },
      transparent: true, depthWrite: false,
      vertexShader: 'uniform mat4 tm; varying vec4 vP; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vP = tm * vec4( position, 1.0 ); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 tint; varying vec4 vP; varying vec3 vW; void main() { float c = abs( normalize( cameraPosition - vW ).y ); float f = 0.2 + 0.72 * pow( 1.0 - c, 3.0 ); gl_FragColor = vec4( texture2DProj( map, vP ).rgb * tint, f );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    return this;
  }
  // z: the glass stands in the plane z = const and faces +z; a ceiling film lies in the plane y = z and faces down
  update(R, S, cam, mesh, z, w, h) {
    const dn = this.down, a = dn ? 'y' : 'z';
    if (dn ? cam.position.y >= z - 0.01 : cam.position.z <= z + 0.01) return;
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    const v = this.cam, f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position);
    v.position.copy(cam.position); v.position[a] = 2 * z - cam.position[a];
    v.up.set(0, 1, 0).applyQuaternion(cam.quaternion); v.up[a] *= -1;
    f[a] = 2 * z - f[a];
    v.lookAt(f);
    v.updateMatrixWorld();
    v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    this.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse).multiply(mesh.matrixWorld);
    if (dn) this.plane.set(new THREE.Vector3(0, -1, 0), z - 0.002); else this.plane.set(new THREE.Vector3(0, 0, 1), -z - 0.002);
    const vis = mesh.visible, rt = R.getRenderTarget();
    mesh.visible = false; R.clippingPlanes = [this.plane];
    R.setRenderTarget(this.rt); R.clear(); R.render(S, v);
    R.setRenderTarget(rt); R.clippingPlanes = []; mesh.visible = vis;
  }
}

export class Bath3D {
  constructor(host, hooks = {}) {
    this.host = host; this.hooks = hooks;
    // phones and tablets get a lighter picture: no GTAO, no see-through pass, smaller maps
    this.lite = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
    const R = this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    R.debug.checkShaderErrors = false;
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.lite ? 1.75 : 2));
    R.outputColorSpace = THREE.SRGBColorSpace;
    R.toneMapping = THREE.NeutralToneMapping;
    R.toneMappingExposure = LIGHT.exp;
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFShadowMap;
    R.shadowMap.autoUpdate = false; // the lights never move: shadows are drawn once per change
    const S = this.scene = new THREE.Scene();
    S.background = new THREE.Color('#ece8e1');
    this.pm = new THREE.PMREMGenerator(R);
    this.envBase = this.pm.fromScene(new THREE.RoomEnvironment(), 0.04, 0.1, 100, { size: this.lite ? 128 : 256 }).texture;
    S.environment = this.envBase; S.environmentIntensity = 0.5;
    this.cam = new THREE.PerspectiveCamera(33, 4 / 3, 0.25, 60); // near and far kept tight: thin things on the walls must not flicker
    this.view = 'room';

    this.hemi = new THREE.HemisphereLight('#ffffff', '#e4ddd1', LIGHT.hemi);
    this.top = new THREE.DirectionalLight('#fff6ea', LIGHT.top);
    this.top.castShadow = true; this.top.shadow.mapSize.set(this.lite ? 1024 : 2048, this.lite ? 1024 : 2048);
    this.top.shadow.radius = 5; this.top.shadow.bias = -0.0006; this.top.shadow.normalBias = 0.02;
    S.add(this.hemi, this.top, this.top.target);

    this.el = R.domElement;
    this.ov = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.ov.setAttribute('class', 'ov'); this.ov.setAttribute('aria-hidden', 'true');
    host.textContent = '';
    host.append(this.el, this.ov);

    if (!this.lite) {
      try { // ambient occlusion: dark corners and contact shadows
        const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
        const fx = new THREE.EffectComposer(R, rt);
        fx.addPass(new THREE.RenderPass(S, this.cam));
        const ao = this.ao = new THREE.GTAOPass(S, this.cam, 1, 1);
        ao.output = THREE.GTAOPass.OUTPUT.Default;
        ao.blendIntensity = 0.85;
        ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.6, thickness: 1.5, distanceFallOff: 1, scale: 1.1, samples: 16 });
        ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: 2, samples: 16 });
        // glass is no occluder: it leaves the scene while the pass looks at depth and normals
        const hide = ao._overrideVisibility, show = ao._restoreVisibility;
        if (hide && show) {
          ao._overrideVisibility = () => { hide.call(ao); this.clearMeshes.forEach(m => { m.userData.was = m.visible; m.visible = false; }); };
          ao._restoreVisibility = () => { show.call(ao); this.clearMeshes.forEach(m => { m.visible = m.userData.was; }); };
        }
        fx.addPass(ao);
        fx.addPass(new THREE.OutputPass());
        this.fx = fx;
      } catch (e) { this.fx = null; }
    }

    const C = this.ctl = new THREE.OrbitControls(this.cam, this.el);
    C.enableDamping = false; C.enablePan = false;
    C.rotateSpeed = 0.55; C.zoomSpeed = 0.8;
    C.minPolarAngle = PI * 0.3; C.maxPolarAngle = PI * 0.53;
    C.addEventListener('change', () => this.draw());
    C.addEventListener('start', () => { if (this.stopPhoto) this.stopPhoto(false); if (hooks.onMove) hooks.onMove(); });
    host.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, true); // the wheel scrolls the page; with Ctrl, or a pinch, it zooms the room
    this.el.style.touchAction = 'pan-y'; // a vertical swipe scrolls the page, a sideways one turns the room

    this.mats();
    this.mirror = new Mirror(this.lite);
    this.gloss = new Mirror(true).sheen();
    this.clearMeshes = [];
    this.geos = [];
    this.group = null;
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(host);
    this.size();
  }

  mats() {
    const lite = this.lite, S = lite ? 512 : 1024;
    const std = o => new THREE.MeshStandardMaterial(o);
    const wood = tex(woodCanvas(512));
    const weave = tex(weaveCanvas(128));
    this.M = {
      wall: std({ roughness: 0.42 }), // their tiles come with the order: skin()
      floor: std({ roughness: 0.55 }),
      ceil: new THREE.MeshPhysicalMaterial({ color: '#f6f4f0', roughness: 0.95, ior: 1.6 }),
      green: std({ color: '#66735b', roughness: 0.72 }),
      wood: std({ map: wood, roughness: 0.5 }),
      stone: std({ color: '#f1efea', roughness: 0.28 }),
      china: std({ color: '#fbfbf9', roughness: 0.2 }),
      mirror: std({ color: '#f2f5f5', metalness: 1, roughness: 0.02 }),
      steel: std({ color: '#cfd2d4', metalness: 1, roughness: 0.3 }),
      dark: std({ color: '#1b1b1d', roughness: 0.5, metalness: 0.3 }),
      amber: std({ color: '#5a3a1e', roughness: 0.2 }),
      rug: std({ color: '#8b8781', map: weave, roughness: 1 }),
      towel: std({ color: '#ece7de', map: weave, roughness: 1 }),
      leaf: std({ color: '#4d7a45', roughness: 0.55, side: THREE.DoubleSide }),
      light: std({ color: '#000000', emissive: '#fff1dc', emissiveIntensity: 6 }),
      bulb: std({ color: '#fff6e6', emissive: '#ffe9c8', emissiveIntensity: 2.4, roughness: 0.4 }),
      halo: new THREE.MeshBasicMaterial({ color: '#ffe6bd', map: tex(glowCanvas(128, true)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.95 }),
      wash: new THREE.MeshBasicMaterial({ color: '#ffe7c0', map: tex(glowCanvas(64, false)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.5 }),
      metal: std({ color: '#161617', metalness: 0.55, roughness: 0.42 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#f3faf8', roughness: 0.02, metalness: 0, ior: 1.5, envMapIntensity: 1.4 }),
      edge: std({ color: '#6fb59d', roughness: 0.25 })
    };
    this.M.glass.castShadow = false; // read by the photo tracer: lamps shine through the glass without a detour
  }

  // wall and floor tiles and the ceiling film; a tile is painted once and kept
  skin(s) {
    const M = this.M, T = this.hooks.tiles || {};
    this.skins = this.skins || {};
    [['wall', s.wall], ['floor', s.floor]].forEach(([part, key]) => {
      const o = (T[part] && T[part][key]) || TILES[part], id = part + ':' + (T[part] && T[part][key] ? key : '');
      const t = this.skins[id] || (this.skins[id] = tex(tileCanvas(this.lite ? 512 : 1024, o)));
      if (M[part].map !== t) { M[part].needsUpdate = !M[part].map; M[part].map = t; }
      M[part].roughness = o.rough;
    });
    this.ceil = CEILS[s.ceil] ? s.ceil : 'mat';
    M.ceil.roughness = CEILS[this.ceil][0];
    if (this.film) this.film.visible = this.ceil === 'gloss';
  }

  // the look of glass and metal follows the order
  tint(s) {
    const M = this.M, m = METALS[s.metal] || METALS.black, g = GLASS[s.glass] || GLASS.clear;
    M.metal.color.set(m.c); M.metal.metalness = m.m; M.metal.roughness = m.r;
    M.glass.color.set(g.c); M.glass.roughness = g.r; M.edge.color.set(g.e);
    this.glassOpacity = g.o;
    this.glassMode(!this.lite);
  }
  // true: light really passes through (a second pass, computers and the photo); false: plain transparency
  glassMode(through) {
    const g = this.M.glass;
    if (g.userData.through === through) { g.opacity = through ? 1 : this.glassOpacity; return; }
    g.userData.through = through;
    g.transmission = through ? 1 : 0; g.thickness = 0;
    g.transparent = !through; g.opacity = through ? 1 : this.glassOpacity; g.depthWrite = through;
    g.needsUpdate = true;
  }

  size() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h || this.photoing) return;
    this.r.setSize(w, h, false);
    if (this.fx) this.fx.setSize(w, h);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.frame();
    this.draw();
  }

  /* ---------- the room ---------- */
  set(s, L) {
    const shape = JSON.stringify([s.type, s.flip, s.thick, L, this.hooks.hinges ? this.hooks.hinges() : 2]), look = shape + [s.glass, s.metal, s.decor, s.wall, s.floor, s.ceil];
    if (look === this.look) return false; // nothing that shows has changed
    if (this.stopPhoto) this.stopPhoto(false);
    this.look = look; this.s = s; this.L = L;
    this.tint(s); this.skin(s);
    if (shape !== this.key) { this.key = shape; this.build(); this.frame(); } else this.marks();
    this.r.shadowMap.needsUpdate = true;
    this.bake();
    this.draw();
    return true;
  }

  build() {
    const S = this.scene, M = this.M, s = this.s, L = this.L, mm = 0.001;
    if (this.group) { S.remove(this.group, this.lamps); this.geos.forEach(g => g.dispose()); }
    this.geos = []; this.clearMeshes = []; this.spots = [];
    const G = this.group = new THREE.Group(), wl = this.wallL = new THREE.Group(), wr = this.wallR = new THREE.Group(), top = this.roof = new THREE.Group();
    G.add(wl, wr, top);
    const LG = this.lamps = new THREE.Group(); // lights for the photo only; not mirrored with the room: a mirrored light faces the wrong way
    const W = L.W * mm, D = L.D * mm, H = L.H * mm, T = s.thick * mm, ek = s.type === 'ekran', ni = s.type === 'nisha';
    const Sx = ek ? D : W, Sz = ek ? W : D, pw = ni ? 0.1 : 0; // the cabin's footprint along / out from the back wall; partition wall
    const VW = 0.9, x0v = Sx + pw + 0.25, xc = x0v + VW / 2, xt = x0v + VW + 0.5;
    const Rw = xt + 0.6, Rh = Math.max(2.6, H + 0.35), Rd = Math.max(2.3, Sz + 0.95), X = x => s.flip ? Rw - x : x;
    this.dims = { W, D, H, T, Sx, Sz, pw, VW, x0v, xc, xt, Rw, Rh, Rd, ek, ni, zo: Rd + 0.5 };

    const geo = g => { this.geos.push(g); return g; };
    const mesh = (g, m, to = G, cast = true) => { const e = new THREE.Mesh(geo(g), m); e.castShadow = cast; e.receiveShadow = true; to.add(e); return e; };
    const box = (x0, x1, y0, y1, z0, z1, m, o = {}) => {
      const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = o.r ? new THREE.RoundedBoxGeometry(w, h, d, 3, o.r) : new THREE.BoxGeometry(w, h, d);
      if (o.uv && !o.r) boxUV(g, w, h, d, o.uv);
      const e = mesh(g, m, o.to || G, o.cast !== false);
      e.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      return e;
    };
    const cyl = (r, len, m, x, y, z, axis = 'y', seg = 20, to = G) => {
      const g = new THREE.CylinderGeometry(r, r, len, seg);
      if (axis === 'x') g.rotateZ(PI / 2); else if (axis === 'z') g.rotateX(PI / 2);
      const e = mesh(g, m, to); e.position.set(x, y, z); return e;
    };
    const quad = (p, m, uv, to = G) => mesh(quadGeo(p, uv), m, to, false);
    const tile = 1.2, EXT = this.dims.zo - Rd; // the shell runs a little past the room's depth: its open side is where the camera stands

    // shell: floor, back wall, ceiling with a slot of light along the back wall
    quad([[0, 0, Rd + EXT], [Rw, 0, Rd + EXT], [Rw, 0, 0], [0, 0, 0]], M.floor, p => [p[0] / tile, p[2] / tile]);
    quad([[0, 0, 0], [Rw, 0, 0], [Rw, Rh, 0], [0, Rh, 0]], M.wall, p => [p[0] / tile, p[1] / tile]);
    quad([[0, Rh, 0], [Rw, Rh, 0], [Rw, Rh, Rd + EXT], [0, Rh, Rd + EXT]], M.ceil, null, top);
    box(0, Rw, Rh - 0.09, Rh, 0.16, Rd + EXT, M.ceil, { to: top, cast: false });
    const film = this.film = quad([[0, Rh - 0.0905, 0.16], [Rw, Rh - 0.0905, 0.16], [Rw, Rh - 0.0905, Rd + EXT], [0, Rh - 0.0905, Rd + EXT]], this.gloss.mat, null, top);
    film.receiveShadow = false; film.visible = this.ceil === 'gloss'; this.dims.yc = Rh - 0.0905;
    box(0.05, Rw - 0.05, Rh - 0.07, Rh - 0.02, 0.145, 0.16, M.light, { to: top, cast: false });
    const wash = quad([[0, Rh - 0.75, 0.003], [Rw, Rh - 0.75, 0.003], [Rw, Rh, 0.003], [0, Rh, 0.003]], M.wash, p => [p[0] / Rw, (p[1] - Rh + 0.75) / 0.75], top);
    wash.userData.fake = true; wash.receiveShadow = false;
    const cove = new THREE.RectAreaLight('#ffe9c6', 10, Rw - 0.1, 0.05); // for the photo only: the strip itself gives too few hits
    cove.position.set(Rw / 2, Rh - 0.045, 0.13); cove.lookAt(Rw / 2, Rh - 0.6, 0); LG.add(cove);
    this.softG = new THREE.Group(); LG.add(this.softG);

    // a side wall with one recess: x — the wall, dir — +1 faces +x; the recess is lined with m
    const sideWall = (to, x, dir, z0, z1, y0, y1, dep, m) => {
      const uv = p => [p[2] / tile, p[1] / tile];
      const face = (za, zb, ya, yb, xx = x, mat = M.wall, f = uv) => {
        if (zb - za < 1e-4 || yb - ya < 1e-4) return;
        const p = [[xx, ya, zb], [xx, ya, za], [xx, yb, za], [xx, yb, zb]];
        quad(dir > 0 ? p : p.reverse(), mat, f, to);
      };
      face(0, z0, 0, Rh); face(z1, Rd + EXT, 0, Rh); face(z0, z1, 0, y0); face(z0, z1, y1, Rh);
      const xb = x - dir * dep, f2 = p => [p[2], p[1]];
      face(z0, z1, y0, y1, xb, m, f2);
      const ring = [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
      ring.forEach((a, i) => { // the four reveals of the recess, facing its middle
        const b = ring[(i + 1) % 4], p = [[x, a[1], a[0]], [x, b[1], b[0]], [xb, b[1], b[0]], [xb, a[1], a[0]]];
        quad(dir > 0 ? p.reverse() : p, m, q => [q[0] + q[2], q[1]], to);
      });
    };

    // shower side wall with a shelf recess; the far wall with a tall wooden one
    const nz = Math.min(Sz - 0.2, Math.max(0.5, Sz * 0.55)), ny = 1.02;
    sideWall(wl, 0, 1, nz - 0.2, nz + 0.2, ny, ny + 0.56, 0.11, M.wall);
    box(-0.11, 0, ny + 0.27, ny + 0.285, nz - 0.2, nz + 0.2, M.stone, { to: wl, cast: false });
    [[0.06, '#2b2b2d', 0.17], [-0.03, '#e9e2d4', 0.14], [-0.11, '#7a8c79', 0.12]].forEach(([dz, c, h], i) => {
      const b = cyl(0.028, h, i ? this.color(c) : M.dark, -0.055, ny + h / 2, nz + dz, 'y', 16, wl); b.castShadow = false;
    });
    const tz = Math.min(Rd - 0.45, 1.25), ty0 = 0.75, ty1 = Math.min(Rh - 0.45, 2.15);
    sideWall(wr, Rw, -1, tz - 0.22, tz + 0.22, ty0, ty1, 0.16, M.wood);
    for (let i = 1; i < 3; i++) box(Rw, Rw + 0.16, ty0 + (ty1 - ty0) * i / 3 - 0.012, ty0 + (ty1 - ty0) * i / 3 + 0.012, tz - 0.22, tz + 0.22, M.wood, { to: wr, uv: 1, cast: false });
    const sh = i => ty0 + (ty1 - ty0) * i / 3 + (i ? 0.012 : 0);
    for (let i = 0; i < 3; i++) box(Rw + 0.03, Rw + 0.13, sh(0) + i * 0.052, sh(0) + i * 0.052 + 0.048, tz - 0.17, tz + 0.1, M.towel, { to: wr, r: 0.015, cast: false });
    box(Rw + 0.04, Rw + 0.13, sh(1), sh(1) + 0.11, tz - 0.16, tz - 0.02, M.stone, { to: wr, r: 0.01, cast: false });
    cyl(0.03, 0.15, M.amber, Rw + 0.085, sh(1) + 0.075, tz + 0.1, 'y', 16, wr);
    this.plant(wr, Rw + 0.08, sh(2), tz, 0.75, cyl);

    // ceiling downlights: one over the shower, two over the room
    [[Sx / 2, Math.min(Sz / 2 + 0.1, Rd - 0.5)], [xc, Math.min(1.1, Rd - 0.6)], [Math.min(Rw - 0.45, xt), Math.min(1.1, Rd - 0.6)]].forEach(([x, z], i) => {
      cyl(0.045, 0.012, M.light, x, Rh - 0.096, z, 'y', 24, top).castShadow = false;
      const ring = mesh(new THREE.TorusGeometry(0.052, 0.008, 8, 28), M.stone, top, false); ring.rotation.x = PI / 2; ring.position.set(x, Rh - 0.092, z);
      const l = new THREE.SpotLight('#fff0de', LIGHT.spot, 0, 0.62, 0.85, 2);
      l.position.set(x, Rh - 0.1, z); l.target.position.set(x, 0, z);
      if (i < (this.lite ? 1 : 3)) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.radius = 4; l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; }
      top.add(l, l.target); this.spots.push(l);
    });

    // ribbed panel behind the washbasin, floor to the light slot
    const px0 = x0v - 0.14, px1 = x0v + VW + 0.14, ph = Rh - 0.09, pitch = 0.032, nrib = Math.round((px1 - px0) / pitch);
    box(px0, px1, 0, ph, 0, 0.012, M.green, { cast: false });
    const rib = new THREE.CylinderGeometry(pitch * 0.4, pitch * 0.4, ph, 10, 1, true, -PI / 2, PI), ribs = [];
    for (let i = 0; i < nrib; i++) { const g = rib.clone(); g.translate(px0 + (i + 0.5) * (px1 - px0) / nrib, ph / 2, 0.012); ribs.push(g); }
    mesh(THREE.mergeGeometries(ribs), M.green, G, false); rib.dispose(); ribs.forEach(g => g.dispose());

    // washbasin: wall-hung cabinet with two drawers, stone top, bowl, tap
    const vy0 = 0.42, vy1 = 0.83, vd = 0.46;
    box(x0v, x0v + VW, vy0, vy1, 0.012, vd - 0.018, M.wood, { uv: 1 });
    [[vy0, (vy0 + vy1) / 2 - 0.004], [(vy0 + vy1) / 2 + 0.004, vy1 - 0.006]].forEach(([a, b]) => box(x0v + 0.004, x0v + VW - 0.004, a, b, vd - 0.018, vd, M.wood, { uv: 1 }));
    box(x0v - 0.01, x0v + VW + 0.01, vy1, 0.85, 0.012, vd + 0.012, M.stone);
    const bowl = mesh(new THREE.LatheGeometry([[0, 0.012], [0.12, 0.012], [0.155, 0.03], [0.168, 0.118], [0.176, 0.125], [0.184, 0.118], [0.17, 0.012], [0.13, 0], [0, 0]].map(p => new THREE.Vector2(p[0], p[1])), 40), M.china);
    bowl.scale.set(1.42, 1, 0.98); bowl.position.set(xc, 0.85, 0.27); bowl.material.side = THREE.DoubleSide;
    cyl(0.017, 0.3, M.metal, xc, 1.0, 0.075);
    cyl(0.011, 0.15, M.metal, xc, 1.135, 0.14, 'z');
    cyl(0.006, 0.07, M.metal, xc + 0.035, 1.06, 0.075, 'x');
    cyl(0.026, 0.14, M.amber, x0v + VW - 0.11, 0.92, 0.2, 'y', 16); cyl(0.008, 0.035, M.dark, x0v + VW - 0.11, 1.005, 0.2, 'y', 10);
    cyl(0.022, 0.1, M.dark, x0v + VW - 0.05, 0.9, 0.26, 'y', 16);
    this.plant(G, x0v + 0.1, 0.85, 0.2, 1, cyl);
    box(x0v + 0.02, x0v + VW - 0.02, 0, 0.012, 0.75, Math.min(1.35, Rd - 0.2), M.rug, { r: 0.005, cast: false });

    // mirror with light behind it, a pendant lamp beside
    const my = 1.6, mw = 0.6, mh = 1.0;
    const mir = this.mir = mesh(new THREE.ShapeGeometry(roundRect(mw, mh, 0.11), 10), this.mirror.mat, G, false); mir.position.set(xc, my, MZ); mir.receiveShadow = false;
    const back = mesh(new THREE.ExtrudeGeometry(roundRect(mw - 0.07, mh - 0.07, 0.08), { depth: 0.012, bevelEnabled: false, curveSegments: 10 }), M.dark, G, false); back.position.set(xc, my, 0.03);
    const rim = mesh(new THREE.ExtrudeGeometry(roundRect(mw - 0.06, mh - 0.06, 0.09), { depth: 0.006, bevelEnabled: false, curveSegments: 10 }), M.light, G, false); rim.position.set(xc, my, 0.024);
    const halo = quad([[xc - mw * 0.95, my - mh * 0.78, 0.0285], [xc + mw * 0.95, my - mh * 0.78, 0.0285], [xc + mw * 0.95, my + mh * 0.78, 0.0285], [xc - mw * 0.95, my + mh * 0.78, 0.0285]], M.halo, p => [(p[0] - xc) / (mw * 1.9) + 0.5, (p[1] - my) / (mh * 1.56) + 0.5]);
    halo.userData.fake = true; halo.receiveShadow = false;
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([ax, ay]) => { // for the photo: light strips behind the mirror's edges, shining outwards along the wall
      const l = new THREE.RectAreaLight('#ffe6bf', 9, 0.022, (ax ? mh : mw) - 0.2);
      l.position.set(X(xc) + ax * (mw / 2 - 0.02), my + ay * (mh / 2 - 0.02), 0.036); l.lookAt(X(xc) + ax * 3, my + ay * 3, 0.036);
      if (ay) l.rotateZ(PI / 2);
      LG.add(l);
    });
    const lx = px0 + 0.05, ly = 1.72;
    cyl(0.003, Rh - 0.09 - ly - 0.06, M.dark, lx, (Rh - 0.09 + ly + 0.06) / 2, 0.24, 'y', 6).castShadow = false;
    cyl(0.018, 0.05, M.metal, lx, ly + 0.085, 0.24);
    const bulb = mesh(new THREE.SphereGeometry(0.065, 28, 20), M.bulb, G, false); bulb.position.set(lx, ly, 0.24);
    const pl = this.bulbL = new THREE.PointLight('#ffe2b8', 0.5, 2.5, 2); pl.position.set(lx, ly, 0.24); G.add(pl);

    // wall-hung toilet with its flush plate and a paper roll
    box(xt - 0.125, xt + 0.125, 1.0, 1.165, 0, 0.012, M.metal, { r: 0.005, cast: false });
    [-0.055, 0.055].forEach(d => box(xt + d - 0.045, xt + d + 0.045, 1.02, 1.145, 0.012, 0.016, M.dark, { r: 0.0018, cast: false }));
    const tw = 0.18, tl = 0.54;
    const bowlT = mesh(loft([oval(0.1, tw * 0.5, 0, tl * 0.55), oval(0.14, tw * 0.78, 0, tl * 0.78), oval(0.24, tw * 0.97, 0, tl * 0.96), oval(0.375, tw, 0, tl)], true, true), M.china);
    bowlT.position.x = xt;
    const lid = mesh(loft([oval(0.378, tw * 1.0, 0.03, tl + 0.004, 3.4), oval(0.398, tw * 1.0, 0.03, tl + 0.004, 3.4), oval(0.404, tw * 0.96, 0.045, tl - 0.012, 3.4)], true, false), M.china);
    lid.position.x = xt;
    const rx = Math.min(Rw - 0.02, xt + 0.42);
    cyl(0.006, 0.1, M.metal, rx, 0.72, 0.05, 'z', 8); cyl(0.055, 0.1, this.color('#f4f1ea', 0.95), rx, 0.72, 0.09, 'z', 24); cyl(0.02, 0.102, M.dark, rx, 0.72, 0.09, 'z', 12);

    // shower: thermostat, riser, rain head, hand shower, drain
    const sx = Sx / 2, hy = Math.min(Rh - 0.3, Math.max(2.08, H + 0.02));
    cyl(0.021, 0.3, M.metal, sx, 1.08, 0.065, 'x');
    [-0.15, 0.15].forEach(d => cyl(0.026, 0.05, M.metal, sx + d * 1.17, 1.08, 0.065, 'x'));
    [-0.11, 0.11].forEach(d => cyl(0.016, 0.065, M.metal, sx + d, 1.08, 0.033, 'z'));
    cyl(0.011, hy - 1.08, M.metal, sx, (hy + 1.08) / 2, 0.065);
    cyl(0.011, 0.36, M.metal, sx, hy, 0.065 + 0.18, 'z');
    cyl(0.13, 0.012, M.metal, sx, hy - 0.03, 0.42, 'y', 40); cyl(0.02, 0.035, M.metal, sx, hy - 0.012, 0.42);
    box(sx - 0.02, sx + 0.02, 1.42, 1.47, 0.05, 0.1, M.metal, { r: 0.006 });
    const hs = cyl(0.012, 0.2, M.metal, sx + 0.035, 1.5, 0.13, 'y', 12); hs.rotation.x = 0.45;
    const hh = cyl(0.045, 0.016, M.metal, sx + 0.035, 1.6, 0.185, 'y', 24); hh.rotation.x = 0.45 + PI / 2;
    const hose = new THREE.CatmullRomCurve3([[sx + 0.035, 1.41, 0.09], [sx + 0.07, 1.15, 0.14], [sx + 0.1, 0.92, 0.12], [sx + 0.12, 1.02, 0.07], [sx + 0.115, 1.08, 0.065]].map(p => new THREE.Vector3(...p)));
    mesh(new THREE.TubeGeometry(hose, 28, 0.006, 6), M.steel, G, false);
    box(sx - 0.3, sx + 0.3, 0, 0.004, 0.1, 0.17, M.steel, { cast: false });

    this.cabin(box, cyl, mesh);
    this.marks();

    G.traverse(o => { if (o.isMesh && o.material === M.glass) this.clearMeshes.push(o); });
    this.clearMeshes.push(this.film); // nor does the film's picture belong in the room's own reflection
    G.scale.x = s.flip ? -1 : 1; G.position.x = s.flip ? Rw : 0;
    LG.visible = false;
    S.add(G, LG);
    this.top.position.set(Rw * (s.flip ? 0.35 : 0.65), Rh + 1.6, Rd + 2.6); this.top.target.position.set(Rw / 2, 0.4, 0.5);
    const c = this.top.shadow.camera, r = Math.max(Rw, Rd + 1, Rh) * 0.75;
    c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 0.5; c.far = 12; c.updateProjectionMatrix();
    this.r.shadowMap.needsUpdate = true;
  }

  color(c, rough = 0.35) { const k = c + rough; return once(this.colors || (this.colors = {}), k, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough })); }

  plant(to, x, y, z, k, cyl) {
    const M = this.M, e = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.045, 0.05], [0.04, 0.13], [0.026, 0.16], [0.03, 0.17]].map(p => new THREE.Vector2(p[0] * k, p[1] * k)), 20), M.china);
    this.geos.push(e.geometry); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; to.add(e);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const len = (0.2 + (i % 3) * 0.05) * k, g = leafGeo(len, len * 0.42), a = i / n * PI * 2 + 0.4, tilt = 0.25 + (i % 4) * 0.13, h = (0.16 + (i % 2) * 0.05) * k;
      g.rotateX(tilt); g.translate(0, h, 0); g.rotateY(a);
      const stem = new THREE.CylinderGeometry(0.003 * k, 0.003 * k, h, 5); stem.translate(0, h / 2, 0);
      [g, stem].forEach(q => { const m = new THREE.Mesh(q, M.leaf); this.geos.push(q); m.position.set(x, y + 0.15 * k, z); m.castShadow = true; m.receiveShadow = true; to.add(m); });
    }
  }

  // the glass and its hardware, as the estimate counts them
  cabin(box, cyl, mesh) {
    const M = this.M, L = this.L, s = this.s, { W, D, H, T, ni, ek } = this.dims, mm = 0.001;
    // a pane: the clear body and four thin strips for its green-looking edges (one material per mesh: the photo tracer wants it so)
    const fl = 0.003, pane = (x0, x1, y0, y1, z0, z1) => {
      const thinX = x1 - x0 < z1 - z0, k = 0.0015, o = { cast: false };
      const e = thinX ? box(x0, x1, y0 + k, y1 - k, z0 + k, z1 - k, M.glass, o) : box(x0 + k, x1 - k, y0 + k, y1 - k, z0, z1, M.glass, o);
      e.receiveShadow = false;
      box(x0, x1, y0, y0 + k, z0, z1, M.edge, o); box(x0, x1, y1 - k, y1, z0, z1, M.edge, o);
      if (thinX) { box(x0, x1, y0 + k, y1 - k, z0, z0 + k, M.edge, o); box(x0, x1, y0 + k, y1 - k, z1 - k, z1, M.edge, o); }
      else { box(x0, x0 + k, y0 + k, y1 - k, z0, z1, M.edge, o); box(x1 - k, x1, y0 + k, y1 - k, z0, z1, M.edge, o); }
      return e;
    };
    const prof = 0.016; // U-profile on the wall and the floor
    const hinge = (y, z) => { box(0, 0.012, y - 0.045, y + 0.045, z - 0.035, z + 0.035, M.metal, { r: 0.003 }); box(0.008, 0.07, y - 0.045, y + 0.045, z - T / 2 - 0.012, z + T / 2 + 0.012, M.metal, { r: 0.004 }); };
    const handle = (x, z) => { [-1, 1].forEach(k => { cyl(0.011, 0.42, M.metal, x, 1.02, z + k * (T / 2 + 0.035)); [-0.15, 0.15].forEach(d => cyl(0.007, 0.035, M.metal, x, 1.02 + d, z + k * (T / 2 + 0.017), 'z', 10)); }); };
    const clip = (x, z, y) => box(x - 0.022, x + 0.022, y - 0.022, y + 0.022, z - 0.022, z + 0.022, M.metal, { r: 0.004 });

    if (ek) { // one fixed screen at right angles to the back wall
      pane(D - T / 2, D + T / 2, fl, H, 0.003, W);
      box(D - prof / 2 - 0.002, D + prof / 2 + 0.002, 0, H, 0, 0.004, M.metal); box(D - prof / 2 - 0.002, D + prof / 2 + 0.002, 0, 0.014, 0, W, M.metal);
      const bz = Math.max(0.2, W - 0.12);
      cyl(0.009, D - 0.004, M.metal, D / 2, H - 0.06, bz, 'x'); clip(D, bz, H - 0.06); cyl(0.018, 0.012, M.metal, 0.006, H - 0.06, bz, 'x');
      return;
    }
    const door = L.door * mm, z = D, slide = L.slide, hasFixed = !!L.fixed;
    if (ni) { // partition wall of the niche
      const e = box(W, W + 0.1, 0, this.dims.Rh, 0, D + 0.12, M.wall, { uv: 1.2 }); e.castShadow = true;
    }
    if (slide) {
      const ov = 0.05;
      pane(0.004, door + ov, 0.012, H - 0.01, z + T / 2 + 0.006, z + T * 1.5 + 0.006);
      pane(door, W - (ni ? 0.003 : T), fl, H, z - T / 2, z + T / 2);
      box(0, W, H - 0.02, H + 0.022, z - 0.012, z + T * 1.5 + 0.02, M.metal, { r: 0.004 });
      [0.1, door + ov - 0.1].forEach(x => cyl(0.022, 0.014, M.metal, x, H - 0.06, z + T * 1.5 + 0.014, 'z', 20));
      box(door - 0.03, W, 0, 0.014, z - prof / 2, z + prof / 2, M.metal);
      box(0, 0.014, 0, H, z - prof / 2, z + T * 1.5 + 0.012, M.metal);
      handle(Math.min(door - 0.07, door + ov - 0.12), z + T + 0.006);
    } else {
      pane(0.005, door - 0.003, 0.01, H, z - T / 2, z + T / 2);
      const hw = this.hooks.hinges ? this.hooks.hinges() : 2;
      (hw > 2 ? [0.22, H / 2, H - 0.22] : [0.22, H - 0.22]).forEach(y => hinge(y, z));
      handle(door - 0.075, z);
      if (hasFixed) {
        pane(door + 0.002, W - (ni ? 0.003 : T), fl, H, z - T / 2, z + T / 2);
        box(door, W, 0, 0.014, z - prof / 2, z + prof / 2, M.metal);
        if (ni) box(W - 0.004, W, 0, H, z - prof / 2, z + prof / 2, M.metal);
      }
    }
    if (!ni) { // side glass of the corner cabin
      pane(W - T, W, fl, H, 0.003, z + T / 2);
      box(W - T / 2 - prof / 2, W - T / 2 + prof / 2, 0, H, 0, 0.004, M.metal); box(W - T / 2 - prof / 2, W - T / 2 + prof / 2, 0, 0.014, 0, z, M.metal);
      if (!slide) [0.2, H - 0.2].forEach(y => clip(W - T / 2, z, y));
    }
    if (L.bar === 'x') { cyl(0.009, W, M.metal, W / 2, H - 0.05, z, 'x'); clip(W - T / 2, z, H - 0.05); cyl(0.018, 0.012, M.metal, 0.006, H - 0.05, z, 'x'); }
    if (L.bar === 'z') { const bx = ek ? 0 : Math.min(W - 0.1, door + 0.06); cyl(0.009, z, M.metal, bx, H - 0.05, z / 2, 'z'); clip(bx, z, H - 0.05); cyl(0.018, 0.012, M.metal, bx, H - 0.05, 0.006, 'z'); }
  }

  /* ---------- sizes written over the picture ---------- */
  marks() {
    const L = this.L, s = this.s, sm = this.hooks.sm || (v => Math.round(v / 10) + ' sm'), d = this.dims, { W, D, H, Sz, pw, xc, xt, x0v, VW } = d, mm = 0.001, a = [];
    const add = (p, q, t, o) => a.push(Object.assign({ p, q, t }, o));
    if (d.ek) {
      add([D + 0.1, 0.02, 0], [D + 0.1, 0.02, W], sm(L.W));
      add([0, 0.02, W + 0.1], [D, 0.02, W + 0.1], sm(L.D));
      add([D + 0.02, 0, W + 0.04], [D + 0.02, H, W + 0.04], sm(L.H));
    } else {
      const door = L.door * mm, z = D + 0.12;
      if (L.fixed) { add([0, 0.02, z], [door, 0.02, z], sm(L.door)); add([door, 0.02, z], [W, 0.02, z], sm(L.W - L.door)); }
      add([0, H + 0.1, D], [W, H + 0.1, D], sm(L.W));
      add([W, H + 0.1, 0], [W, H + 0.1, D], sm(L.D));
      add(d.ni ? [W + pw + 0.04, 0, D + 0.14] : [W + 0.03, 0, D + 0.03], d.ni ? [W + pw + 0.04, H, D + 0.14] : [W + 0.03, H, D + 0.03], sm(L.H));
    }
    if (s.decor) {
      add([xc - 0.3, 2.18, 0.05], [xc + 0.3, 2.18, 0.05], '60 sm', { soft: 1 });
      add([xc + 0.38, 1.1, 0.05], [xc + 0.38, 2.1, 0.05], '100 sm', { soft: 1 });
      add([x0v + VW + 0.07, 0, 0.47], [x0v + VW + 0.07, 0.85, 0.47], '85 sm', { soft: 1 });
      add([xt + 0.26, 0, 0.5], [xt + 0.26, 0.4, 0.5], '40 sm', { soft: 1 });
    }
    this.marksList = a;
  }
  // the marks as seen by the camera, in css pixels of a w × h picture
  seen(w, h) {
    const v = new THREE.Vector3(), s = this.s, Rw = this.dims.Rw, out = [];
    const pr = p => {
      v.set(s.flip ? Rw - p[0] : p[0], p[1], p[2]).applyMatrix4(this.cam.matrixWorldInverse);
      if (v.z > -0.08) return null;
      v.applyMatrix4(this.cam.projectionMatrix);
      return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h];
    };
    this.cam.updateMatrixWorld();
    (this.marksList || []).forEach(m => { const a = pr(m.p), b = pr(m.q); if (a && b && Math.hypot(b[0] - a[0], b[1] - a[1]) > 14) out.push({ a, b, t: m.t, q: m.soft }); });
    return out;
  }
  overlay() {
    const w = this.host.clientWidth, h = this.host.clientHeight, fs = Math.max(11, Math.min(14.5, w / 44)), n = v => Math.round(v * 10) / 10;
    let o = '';
    this.seen(w, h).forEach(m => {
      const dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ah = Math.min(fs * 0.62, l / 3), aw = ah * 0.36;
      const head = (p, k) => `<polygon class="ah" points="${n(p[0])},${n(p[1])} ${n(p[0] + k * ux * ah - uy * aw)},${n(p[1] + k * uy * ah + ux * aw)} ${n(p[0] + k * ux * ah + uy * aw)},${n(p[1] + k * uy * ah - ux * aw)}"/>`;
      const tick = p => `<line class="dm" x1="${n(p[0] - uy * fs * 0.4)}" y1="${n(p[1] + ux * fs * 0.4)}" x2="${n(p[0] + uy * fs * 0.4)}" y2="${n(p[1] - ux * fs * 0.4)}"/>`;
      const tw = m.t.length * fs * 0.56 + fs * 1.1, th = fs * 1.75, cx = (m.a[0] + m.b[0]) / 2, cy = (m.a[1] + m.b[1]) / 2;
      o += `<g${m.q ? ' class="dq"' : ''}><line class="dm" x1="${n(m.a[0])}" y1="${n(m.a[1])}" x2="${n(m.b[0])}" y2="${n(m.b[1])}"/>${head(m.a, 1)}${head(m.b, -1)}${tick(m.a)}${tick(m.b)}<g class="dl"><rect x="${n(cx - tw / 2)}" y="${n(cy - th / 2)}" width="${n(tw)}" height="${n(th)}" rx="${n(th / 2)}"/><text x="${n(cx)}" y="${n(cy)}" dy=".36em" text-anchor="middle" font-size="${n(fs)}">${m.t}</text></g></g>`;
    });
    this.ov.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.ov.innerHTML = o;
  }
  // the same marks painted onto a finished picture
  stamp(g, w, h) {
    const fs = Math.max(13, w / 62), ink = '#1c1714';
    g.lineCap = 'butt'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${fs}px Manrope, system-ui, sans-serif`;
    this.seen(w, h).forEach(m => {
      const dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ah = Math.min(fs * 0.62, l / 3), aw = ah * 0.36;
      g.globalAlpha = m.q ? 0.8 : 1; g.strokeStyle = g.fillStyle = ink; g.lineWidth = fs * 0.1;
      g.beginPath(); g.moveTo(m.a[0], m.a[1]); g.lineTo(m.b[0], m.b[1]);
      [m.a, m.b].forEach(p => { g.moveTo(p[0] - uy * fs * 0.4, p[1] + ux * fs * 0.4); g.lineTo(p[0] + uy * fs * 0.4, p[1] - ux * fs * 0.4); });
      g.stroke();
      [[m.a, 1], [m.b, -1]].forEach(([p, k]) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + k * ux * ah - uy * aw, p[1] + k * uy * ah + ux * aw); g.lineTo(p[0] + k * ux * ah + uy * aw, p[1] + k * uy * ah - ux * aw); g.fill(); });
      const tw = g.measureText(m.t).width + fs * 1.1, th = fs * 1.75, cx = (m.a[0] + m.b[0]) / 2, cy = (m.a[1] + m.b[1]) / 2;
      g.beginPath(); g.roundRect(cx - tw / 2, cy - th / 2, tw, th, th / 2); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = 'rgba(28,23,20,.2)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = ink; g.fillText(m.t, cx, cy + fs * 0.04);
    });
    g.globalAlpha = 1;
  }

  /* ---------- camera ---------- */
  // view: 'room' — the whole bathroom from the open side, 'cabin' — the glass close up; without it only the limits follow the room
  frame(view) {
    const d = this.dims; if (!d) return;
    const C = this.ctl, cam = this.cam, fl = this.s.flip, X = x => fl ? d.Rw - x : x, v = new THREE.Vector3();
    view = view || this.view; this.view = view;
    const cabin = view === 'cabin', zf = Math.min(d.Rd, d.Sz + 0.35);
    const pts = cabin ? [[0, 0, 0], [d.Sx + d.pw, 0, 0], [0, d.H + 0.15, 0], [d.Sx + d.pw, d.H + 0.15, 0], [0, 0, d.Sz + 0.2], [d.Sx + d.pw + 0.15, 0, d.Sz + 0.2], [d.Sx, d.H + 0.15, d.Sz]]
      : [[0, 0, 0], [d.Rw, 0, 0], [0, d.Rh, 0], [d.Rw, d.Rh, 0], [0, 0, zf], [d.Rw, 0, zf], [d.Sx, d.H + 0.12, d.Sz]];
    const t = cabin ? [X(d.Sx * 0.5 + d.pw), d.H * 0.5, d.Sz * 0.5] : [X(d.Rw * 0.5), d.Rh * 0.47, 0.25];
    const dir = cabin ? [fl ? -0.62 : 0.62, 0.16, 0.77] : [fl ? -0.09 : 0.09, 0.03, 1], dl = Math.hypot(...dir);
    const fits = dist => {
      cam.position.set(t[0] + dir[0] / dl * dist, t[1] + dir[1] / dl * dist, t[2] + dir[2] / dl * dist); cam.lookAt(t[0], t[1], t[2]); cam.updateMatrixWorld();
      return pts.every(p => { v.set(X(p[0]), p[1], p[2]).applyMatrix4(cam.matrixWorldInverse); if (v.z > -0.3) return false; v.applyMatrix4(cam.projectionMatrix); return Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.93; });
    };
    cam.updateProjectionMatrix();
    let lo = 0.8, hi = 40;
    for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
    fits(hi);
    C.target.set(t[0], t[1], t[2]);
    C.minDistance = 1.3; C.maxDistance = hi * 1.25;
    const a = Math.atan2(cam.position.x - t[0], cam.position.z - t[2]);
    C.minAzimuthAngle = Math.min(a, -1.1); C.maxAzimuthAngle = Math.max(a, 1.1);
    C.update();
    this.draw();
  }

  /* reflections and bounced light: the room photographs itself from its middle, twice —
     the second time already lit by the first, so light comes back from the walls */
  bake() {
    const R = this.r, S = this.scene, d = this.dims;
    if (!this.group || this.photoing) return;
    if (!this.cube) {
      this.cubeRT = new THREE.WebGLCubeRenderTarget(this.lite ? 128 : 256, { type: THREE.HalfFloatType });
      this.cube = new THREE.CubeCamera(0.05, 40, this.cubeRT);
      this.envRT = [null, null];
    }
    this.cube.position.set(d.Rw / 2, 1.35, Math.min(d.Rd * 0.6, 1.5));
    this.cube.updateMatrixWorld();
    this.cut(false);
    const hid = this.clearMeshes.concat(this.mir).filter(m => m.visible); hid.forEach(m => { m.visible = false; });
    R.shadowMap.needsUpdate = true;
    for (let i = 0; i < 2; i++) {
      S.environment = i ? this.envRT[0].texture : this.envBase; S.environmentIntensity = i ? LIGHT.env : 0.15;
      this.cube.update(R, S);
      this.envRT[i] = this.pm.fromCubemap(this.cubeRT.texture, this.envRT[i]);
    }
    hid.forEach(m => { m.visible = true; });
    S.environment = this.envRT[1].texture; S.environmentIntensity = LIGHT.env;
  }

  // a wall between the camera and the room is taken away, with what stands in its recess; false: all of them back
  cut(on = true) {
    const d = this.dims, p = this.cam.position, x = this.s.flip ? d.Rw - p.x : p.x;
    this.wallL.visible = !on || x > 0.02; this.wallR.visible = !on || x < d.Rw - 0.02; this.roof.visible = !on || p.y < d.Rh - 0.12;
  }

  draw() {
    if (this.photoing || this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      if (this.photoing || !this.group) return;
      this.cut();
      const sz = this.r.getDrawingBufferSize(new THREE.Vector2());
      if (this.film.visible && this.roof.visible) {
        this.mir.material = this.M.mirror;
        this.gloss.update(this.r, this.scene, this.cam, this.film, this.dims.yc, Math.round(sz.x * 0.5), Math.round(sz.y * 0.5));
        this.mir.material = this.mirror.mat;
      }
      this.mirror.update(this.r, this.scene, this.cam, this.mir, MZ, Math.round(sz.x * 0.75), Math.round(sz.y * 0.75));
      if (this.fx) this.fx.render(); else this.r.render(this.scene, this.cam);
      this.overlay();
    });
  }

  /* ---------- «real foto»: the tracer bounces light for real ----------
     onStep(part 0..1, compiling) on every frame. Resolves with a JPEG data URL (the sizes are painted on it);
     stopPhoto(true) ends it early with the picture so far, stopPhoto(false) (a turn of the camera, a change) gives null. */
  async photo(onStep, opt = {}) {
    if (this.photoing || !this.group) return null;
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.photoing = true;
    const R = this.r, S = this.scene, M = this.M, d = this.dims, cam = this.cam;
    const off = [], hide = o => { if (o.visible) { o.visible = false; off.push(o); } };
    const keep = { env: S.environment, envI: S.environmentIntensity, exp: R.toneMappingExposure, li: M.light.emissiveIntensity, bu: M.bulb.emissiveIntensity, bg: S.background, pr: R.getPixelRatio(), through: M.glass.userData.through };
    const sided = [], shown = [];
    const restore = () => {
      sided.forEach(m => { m.side = THREE.FrontSide; });
      off.forEach(o => { o.visible = true; }); shown.forEach(o => { o.visible = false; });
      S.environment = keep.env; S.environmentIntensity = keep.envI; S.background = keep.bg;
      R.toneMappingExposure = keep.exp; M.light.emissiveIntensity = keep.li; M.bulb.emissiveIntensity = keep.bu;
      this.glassMode(keep.through);
      this.mir.material = this.mirror.mat;
      M.ceil.roughness = CEILS[this.ceil][0];
      R.setPixelRatio(keep.pr);
      this.photoing = false; this.stopPhoto = null;
      this.size();
    };
    let pt, w, h;
    try {
      const { WebGLPathTracer, GradientEquirectTexture, DenoiseMaterial } = await import('./vendor/pathtracer.min.js');
      this.Denoise = DenoiseMaterial;
      if (!this.photoing) return null;
      // the picture has its own size, whatever the page shows
      w = opt.width || (this.lite ? PHOTO.wLite : PHOTO.w); h = Math.round(w / cam.aspect);
      R.setPixelRatio(1); R.setSize(w, h, false);
      // the tracer knows no back-face culling: a wall between the camera and the room leaves the scene
      this.cut();
      this.group.traverse(o => { if (o.userData.fake) hide(o); });
      hide(this.hemi); hide(this.top); hide(this.bulbL); // stand-ins for bounced light; the lamp's glass ball shines by itself
      this.softbox();
      this.lamps.visible = true; shown.push(this.lamps);
      M.light.emissiveIntensity = 1.3; M.bulb.emissiveIntensity = 1.3; // small bright things only add speckles: the lamps proper do the lighting
      this.glassMode(true);
      this.mir.material = M.mirror;
      if (this.film.visible) hide(this.film);
      M.ceil.roughness = CEILS[this.ceil][1];
      S.traverse(o => { const m = o.isMesh && o.material; if (m && m.side === THREE.FrontSide && !sided.includes(m)) { m.side = THREE.DoubleSide; sided.push(m); } });
      R.toneMappingExposure = PHOTO.exp;
      if (!this.skyEnv) { // the open side of the room: a large soft light, as in a photo studio
        this.skyEnv = new GradientEquirectTexture();
        this.skyEnv.topColor.set('#ffffff'); this.skyEnv.bottomColor.set('#e7e0d4'); this.skyEnv.update();
      }
      S.environment = this.skyEnv; S.environmentIntensity = PHOTO.env; S.background = new THREE.Color('#efebe4');
      pt = this.pt;
      if (!pt) {
        pt = this.pt = new WebGLPathTracer(R);
        pt.renderDelay = 0; pt.fadeDuration = 0; pt.minSamples = 1;
        pt.bounces = 7; pt.transmissiveBounces = 6; pt.filterGlossyFactor = 1;
        pt.rasterizeSceneCallback = () => {};
      }
      pt.renderScale = 1;
      const tl = opt.tiles || (this.lite ? 3 : 2); pt.tiles.set(tl, tl);
      pt.setScene(S, cam);
    } catch (e) { restore(); throw e; }
    const max = opt.samples || (this.lite ? PHOTO.samplesLite : PHOTO.samples);
    return new Promise((res, rej) => {
      let checked = 0;
      const end = (ok, err) => {
        cancelAnimationFrame(this.ptRaf);
        let url = null;
        if (ok) {
          try {
            const raw = this.bright(), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            const g = cv.getContext('2d'); g.drawImage(R.domElement, 0, 0);
            // stopped early: more grain, so a stronger blur. Some graphics cards give a black denoised picture: then the plain one stays
            this.clean({ sigma: PHOTO.sigma, k: PHOTO.k, t: Math.min(0.6, PHOTO.t * Math.sqrt(max / Math.max(1, pt.samples))) });
            const den = this.bright();
            if (den > 0.03 && den > raw * 0.6) g.drawImage(R.domElement, 0, 0);
            else if (raw <= 0.03) err = new Error('dark picture');
            if (!err) { this.despeckle(g, w, h); this.despeckle(g, w, h); if (opt.marks !== false) this.stamp(g, w, h); url = cv.toDataURL('image/jpeg', 0.92); }
          } catch (e) { err = e; }
        }
        restore();
        if (err) rej(err); else res(url);
      };
      this.stopPhoto = ok => end(ok);
      const step = () => {
        try {
          pt.renderSample();
          if (onStep) onStep(Math.min(1, pt.samples / max), pt.isCompiling);
          if (pt.samples >= 8 && pt.samples - checked >= 8) { checked = pt.samples; if (this.bright() < 0.012) return end(false, new Error('dark picture')); }
          if (pt.samples >= max) end(true);
          else this.ptRaf = requestAnimationFrame(step);
        } catch (e) { end(false, e); }
      };
      step();
    });
  }

  /* The photo's main light: tall soft panels standing in the room's open side, as a photographer would put them.
     Between them a gap is left where the mirror looks, so the mirror shows the room and not a white sheet.
     The tracer picks a lamp at random for each ray: several panels get the large light its fair share of rays. */
  softbox() {
    const d = this.dims, c = this.cam.position, G = this.softG, mx = this.s.flip ? d.Rw - d.xc : d.xc;
    G.clear();
    const k = (d.zo - MZ) / Math.max(0.5, c.z - MZ), at = x => x + (x - c.x) * k;
    const lo = at(mx - 0.3) - 0.15, hi = at(mx + 0.3) + 0.15;
    const spans = [[-0.5, Math.min(lo, d.Rw + 0.5)], [Math.max(hi, -0.5), d.Rw + 0.5]].filter(q => q[1] - q[0] > 0.3);
    if (!spans.length) spans.push([-0.5, d.Rw + 0.5]);
    const wide = spans.reduce((a, q) => a + q[1] - q[0], 0), power = PHOTO.soft * Math.min(2.2, (d.Rw + 1) / wide);
    spans.forEach(q => { for (let i = 0; i < 2; i++) {
      const l = new THREE.RectAreaLight('#fffaf2', power, q[1] - q[0], d.Rh / 2);
      l.position.set((q[0] + q[1]) / 2, d.Rh * (0.25 + i * 0.5), d.zo); l.lookAt((q[0] + q[1]) / 2, d.Rh * (0.25 + i * 0.5), 0);
      G.add(l);
    } });
  }

  // lone bright pixels (a rare lucky ray) are replaced by what surrounds them; a pixel with two bright neighbours is a line and stays
  despeckle(g, w, h) {
    const im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d), lum = new Float32Array(w * h);
    for (let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = src[j] * 0.2126 + src[j + 1] * 0.7152 + src[j + 2] * 0.0722;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, v = lum[i];
      if (v < 60) continue;
      let a = 0, b = 0; // the two brightest neighbours
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const q = lum[i + dy * w + dx]; if (q > a) { b = a; a = q; } else if (q > b) b = q; }
      if (v <= b * 1.16 + 14) continue;
      const o = i * 4; let r = 0, gg = 0, bb = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = i + dy * w + dx; if (k === i || lum[k] > b) continue; r += src[k * 4]; gg += src[k * 4 + 1]; bb += src[k * 4 + 2]; c++; }
      if (c) { d[o] = r / c; d[o + 1] = gg / c; d[o + 2] = bb / c; }
    }
    g.putImageData(im, 0, 0);
  }

  // average brightness of what the canvas shows now, 0..1
  bright() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 48;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(this.r.domElement, 0, 0, 64, 48);
    const d = g.getImageData(0, 0, 64, 48).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722;
    return s / (d.length / 4) / 255;
  }

  // the traced picture onto the canvas through an edge-keeping blur, which takes out most of the grain
  clean(o) {
    if (!this.pt || !this.Denoise) return;
    if (!this.dnq) this.dnq = new THREE.FullScreenQuad(new this.Denoise());
    const m = this.dnq.material;
    m.map = this.pt.target.texture; m.sigma = o.sigma; m.kSigma = o.k; m.threshold = o.t; m.opacity = 1;
    this.r.setRenderTarget(null);
    this.dnq.render(this.r);
  }
}
