/* Үй 3D — өз панельлерим ҳәм складтағы сан.
   Өз панель: сүўрет жүкленеди, 1,22 × 3 м лист етип кесиледи ҳәм тек усы браузерде сақланады (IndexedDB «uy3d-p»).
   TAYHU 3D де қосылған өз панельлер де (IndexedDB «tayhu3d-p», сол сайт) оқылады — тек оқыў, өзгертилмейди.
   Складтағы сан: TAYHU 3D усы браузерде сақлаған дүкан мағлыўматынан (localStorage «tayhu3d-kassa») тек оқылады. */
import { WALLS, forget } from './tex.js?v=71587e1';

const DB = 'uy3d-p', TDB = 'tayhu3d-p', W = 610, H = 1500;
export const FAMS = ['Нағыслы', 'Ағаш', 'Тас', 'Бир реңли', 'Металлик'];
// түри бойынша бети (TAYHU 3D менен бирдей): қайсы түр қанша жылтырайды
const LOOK = [{ r: 0.5, bump: 1 }, { r: 0.65 }, { r: 0.3, bump: 1 }, { r: 0.5, bump: 1 }, { r: 0.32, m: 0.6, bump: 1 }];
const open = name => new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (name, mode, f) => { const d = await open(name); return new Promise((ok, no) => { const t = d.transaction('p', mode), r = f(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
// оқыў программаны тоқтатпайды (нәтийже кешигип келсе де қабыл етиледи), сонлықтан ўақыт шеги жоқ; қәте — бос дизим
const soon = (p, d) => Promise.resolve(p).catch(() => d);

function register(rec, from) {
  const id = from === 'uy' ? rec.id : 'm-' + rec.id, L = LOOK[rec.f] || LOOK[1];
  if (!(rec.img instanceof Blob)) return null;
  WALLS[id] = { g: 'tayhu', sg: 'oz', n: String(rec.code || 'Өз панелим').slice(0, 24), bam: id, url: URL.createObjectURL(rec.img), thumb: URL.createObjectURL(rec.sw instanceof Blob ? rec.sw : rec.img), size: 1.22, sizeY: 3, rough: L.r, metal: L.m || 0, bump: !!L.bump, mine: from };
  forget(id); return id;
}
// сақланған өз панельлерди дизимге қосады; қайтарады — саны
export async function loadMine() {
  if (!('indexedDB' in window)) return 0; let n = 0;
  for (const rec of await soon(run(DB, 'readonly', s => s.getAll()), [])) if (register(rec, 'uy')) n++;
  // TAYHU 3D диң базасы: бар болса ғана ашылады (жоқ базаны жасап қоймаў ушын)
  let has = true; try { if (indexedDB.databases) has = (await soon(indexedDB.databases(), [])).some(d => d.name === TDB); } catch (e) { has = false; }
  if (has) for (const rec of await soon(run(TDB, 'readonly', s => s.getAll()), [])) if (!WALLS['m-' + rec.id] && register(rec, 'tayhu')) n++;
  return n;
}
const blob = (c, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', q));
// сүўреттен лист: ортасынан 1,22 : 3 қатнасында кесиледи. Қайтарады — жаңа панельдиң id
export async function addMine({ name, f, img }) {
  const cut = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k; g.imageSmoothingQuality = 'high'; g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h); return c; };
  const rec = { id: 'm-' + Date.now().toString(36), code: String(name || '').trim().slice(0, 24) || 'Өз панелим', f: Math.min(4, Math.max(0, f | 0)), t: Date.now(), img: await blob(cut(W, H), 0.88), sw: await blob(cut(112, 276), 0.8) };
  await run(DB, 'readwrite', s => s.put(rec)); return register(rec, 'uy');
}
export async function dropMine(id) {
  const o = WALLS[id]; if (!o || o.mine !== 'uy') return false;
  await run(DB, 'readwrite', s => s.delete(id)); URL.revokeObjectURL(o.url); URL.revokeObjectURL(o.thumb); delete WALLS[id]; forget(id); return true;
}
// складтағы сан: { 'b-340': 40, … } — TAYHU 3D усы браузерде ашылған болса
export function stockMap() {
  try { const d = JSON.parse(localStorage.getItem('tayhu3d-kassa') || 'null'), out = {}; if (!d || typeof d.stock !== 'object') return out; for (const [k, s] of Object.entries(d.stock)) if (s && Number.isFinite(+s.q)) out[k] = +s.q; return out; } catch (e) { return {}; }
}
