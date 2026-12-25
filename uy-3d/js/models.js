/* Үй 3D — мебель моделлери: mebel/<аты>-g.bin (геометрия) + -c/-n/-o.webp (реңи, нормаль, AO-тегислик).
   Моделлер TAYHU 3D тен алынған. Ҳәммеси алды +Z қа қарап турады (диван ҳәм креслолар файлда кери: жүклегенде бурылады). */
import * as THREE from '../vendor/three.min.js';

// өлшемлер (метр): tools/tayhu-render/mbout.py жазған
export const SIZE = {arm:{w:0.779,d:0.937,h:0.972,lo:[-0.3897,0.0,-0.4686],hi:[0.3897,0.9717,0.4686],v:6443,i:26748,t:1024},art:{w:1.2,d:0.038,h:0.85,lo:[-0.6,1.175,-0.019],hi:[0.6,2.025,0.019],v:196,i:636,t:512},bed:{w:2.066,d:2.32,h:1.144,lo:[-1.0329,0.0922,-1.1599],hi:[1.0329,1.1438,1.1599],v:13969,i:65946,t:2048},chair:{w:0.433,d:0.576,h:0.974,lo:[-0.2167,0.0004,-0.2882],hi:[0.2167,0.9735,0.2882],v:7138,i:24000,t:1024},console:{w:2.318,d:0.494,h:0.987,lo:[-1.159,0.0,-0.2472],hi:[1.159,0.9869,0.2472],v:20504,i:42813,t:1024},ctable:{w:1.005,d:1.005,h:0.694,lo:[-0.5026,-0.0001,-0.5026],hi:[0.5026,0.6943,0.5026],v:9137,i:27459,t:1024},ctable2:{w:1.019,d:1.02,h:0.314,lo:[-0.5095,-0.0008,-0.5102],hi:[0.5097,0.3139,0.5096],v:17845,i:27000,t:1024},curt:{w:0.737,d:0.107,h:2.78,lo:[-0.3684,0.02,-0.0534],hi:[0.3684,2.7801,0.0534],v:1839,i:6360,t:1024},desk:{w:1.75,d:1.719,h:1.19,lo:[-0.875,0.0,-0.8597],hi:[0.875,1.19,0.8597],v:8192,i:30060,t:1536},dining:{w:1.687,d:2.057,h:0.984,lo:[-0.8435,0.0004,-1.0283],hi:[0.8435,0.9841,1.0283],v:25926,i:71976,t:1536},door:{w:1.04,d:0.085,h:2.211,lo:[-0.52,0.0,-0.0425],hi:[0.52,2.211,0.0425],v:2337,i:8460,t:1024},flamp:{w:0.4,d:0.4,h:1.67,lo:[-0.2,0.0,-0.2],hi:[0.2,1.67,0.2],v:928,i:2664,t:512},lounge:{w:0.928,d:1.095,h:1.076,lo:[-0.464,0.0,-0.5475],hi:[0.464,1.0756,0.5475],v:4861,i:18444,t:1024},night:{w:0.52,d:0.405,h:0.93,lo:[-0.26,0.0,-0.2025],hi:[0.26,0.93,0.2025],v:1689,i:6156,t:1024},pend:{w:0.518,d:0.518,h:1.142,lo:[-0.259,0.0,-0.259],hi:[0.259,1.1419,0.259],v:4390,i:16800,t:512},plant:{w:0.94,d:0.937,h:2.224,lo:[-0.4698,0.0,-0.4683],hi:[0.4698,2.2241,0.4683],v:15584,i:71667,t:0},plant2:{w:0.585,d:0.771,h:1.127,lo:[-0.2924,0.0,-0.3853],hi:[0.2924,1.127,0.3853],v:12572,i:59637,t:0},rug:{w:3.0,d:2.0,h:0.015,lo:[-1.5,0.001,-1.0],hi:[1.5,0.015,1.0],v:96,i:324,t:1024},shelf:{w:2.43,d:0.34,h:2.215,lo:[-1.2149,0.0,-0.1699],hi:[1.2149,2.2148,0.1699],v:19167,i:46332,t:1536},side:{w:0.495,d:0.405,h:0.762,lo:[-0.2475,-0.0,-0.2025],hi:[0.2475,0.7622,0.2025],v:9820,i:23982,t:1024},sofa:{w:2.527,d:1.073,h:0.961,lo:[-1.2633,0.0,-0.5365],hi:[1.2633,0.9609,0.5365],v:12579,i:59982,t:2048},tv:{w:2.318,d:0.511,h:1.83,lo:[-1.159,0.0,-0.2554],hi:[1.159,1.8296,0.2554],v:20542,i:42837,t:1536},wardrobe:{w:1.3,d:0.605,h:2.52,lo:[-0.65,0.02,-0.3025],hi:[0.65,2.52,0.3025],v:794,i:2820,t:1024}};
const TURN = { sofa: Math.PI, arm: Math.PI, chair: Math.PI, lounge: Math.PI };

async function image(src) {
  if (self.createImageBitmap) {
    const r = await fetch(src); if (!r.ok) throw new Error(src);
    try { return await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' }); } catch (e) { /* ески браузер */ }
  }
  const i = new Image(); i.src = src; await i.decode(); return i;
}
const tex = (i, srgb) => { const t = new THREE.Texture(i); t.flipY = !self.ImageBitmap || !(i instanceof ImageBitmap); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };

// геометрия айырма (delta) менен, байтларға бөлинип жазылған: tools/tayhu-render/pack.py
function unpack(b, n, m, hasTex) {
  let at = 0;
  const plane = (c, w) => {
    const o = new (w === 2 ? Uint16Array : Uint8Array)(n * c), k = c * n, mask = w === 2 ? 65535 : 255;
    for (let j = 0; j < c; j++) for (let i = 0, v = 0, p = at + j * n; i < n; i++, p++) { const z = w === 2 ? b[p] | b[p + k] << 8 : b[p]; v = v + ((z >> 1) ^ -(z & 1)) & mask; o[i * c + j] = v; }
    at += k * w; return o;
  };
  const P = plane(3, 2), N = new Int8Array(plane(3, 1).buffer), E = hasTex ? plane(2, 2) : plane(4, 1), I = new (n < 65536 ? Uint16Array : Uint32Array)(m), w = I.BYTES_PER_ELEMENT;
  for (let i = 0, hi = -1; i < m; i++) { let c = 0; for (let j = 0; j < w; j++) c += b[at + j * m + i] * 2 ** (8 * j); const v = hi + 1 - c; I[i] = v; if (v > hi) hi = v; }
  return { P, N, E, I };
}

async function load(k, base) {
  const s = SIZE[k];
  const [buf, ...im] = await Promise.all([fetch(`${base}${k}-g.bin`).then(r => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }), ...(s.t ? ['c', 'n', 'o'].map(q => image(`${base}${k}-${q}.webp`)) : [])]);
  const n = s.v, { P, N, E, I } = unpack(new Uint8Array(buf), n, s.i, !!s.t), pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
  for (let i = 0; i < n * 3; i++) pos[i] = s.lo[i % 3] + P[i] / 65535 * (s.hi[i % 3] - s.lo[i % 3]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(N, x => x / 127), 3));
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  const mat = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 1 });
  if (s.t) {
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { uv[i * 2] = E[i * 2] / 65535; uv[i * 2 + 1] = 1 - E[i * 2 + 1] / 65535; }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const o = tex(im[2]); mat.map = tex(im[0], true); mat.normalMap = tex(im[1]); mat.aoMap = o; mat.roughnessMap = o;
  } else {
    const c = new Float32Array(n * 3); let r = 0;
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { const v = E[i * 4 + j] / 255; c[i * 3 + j] = v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; } r += E[i * 4 + 3]; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); mat.vertexColors = true; mat.side = THREE.DoubleSide; mat.roughness = Math.max(.5, r / n / 255);
  }
  if (TURN[k]) geo.rotateY(TURN[k]);
  geo.translate(0, -s.lo[1], 0); // полда турады; бийиклиги бөлек бериледи
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return { geo, mat, size: s };
}

const cache = new Map();
export const ready = k => cache.get(k)?.ok;
export function model(k, base = 'mebel/') {
  if (!cache.has(k)) { const p = load(k, base).then(m => (p.ok = m), e => { cache.delete(k); throw e; }); cache.set(k, p); }
  return cache.get(k);
}
