/* NEO Studio — interfeys: bas bet, qádemler, redaktor (Ólshem / Dekor / Smeta), katalog, tayar dizaynlar, joybarlar, profil, klient beti. */
(() => {
  'use strict';
  const M = window.NeoModel;
  const C = M.CFG;
  const app = document.getElementById('app');

  /* ================= járdemshiler ================= */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = (n, d = 0) => Number(n || 0).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtM = (n) => fmtNum(n, 2) + ' m';
  const fmtA = (n) => fmtNum(n, 1) + ' m²';
  const fmtSum = (n) => fmtNum(Math.round(n)) + " so'm";
  const fmtDate = (ts) => new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const clamp = M.clamp;
  const isHex = (s) => /^#[0-9a-f]{6}$/i.test(String(s || ''));
  function toast(msg, kind) {
    const w = document.getElementById('toasts');
    [...w.children].forEach((x) => { if (x.textContent === msg) x.remove(); });
    const t = document.createElement('div');
    t.className = 'toast' + (kind === 'err' ? ' err' : '');
    t.textContent = msg;
    w.appendChild(t);
    setTimeout(() => t.remove(), 3400);
  }
  // óz fayllarımız núsqa belgisi menen júklenedi — jańalanǵanda brauzerdiń eski keshi aralaspaydı
  const VER = (() => { try { return new URL(document.currentScript.src).searchParams.get('v') || ''; } catch (e) { return ''; } })();
  const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = VER && !src.startsWith('vendor/') ? src + '?v=' + VER : src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
  const chain = (list) => list.reduce((p, s) => p.then(() => loadScript(s)), Promise.resolve());
  let p3d = null, ppdf = null;
  const hasGL = () => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } };
  const no3D = (stage) => {
    const l = $('.loading', stage) || stage.appendChild(Object.assign(document.createElement('div'), { className: 'loading' }));
    l.textContent = hasGL() ? '3D júklenbedi — internetti tekserip, betti jańalań.' : 'Bul brauzerde 3D islemeydi. Chrome yamasa Safari-dıń jańa núsqasında ashıń — smeta hám PDF bul jerde de isleydi.';
  };
  const need3D = () => p3d || (p3d = chain(['vendor/three.min.js', 'vendor/OrbitControls.js', 'vendor/RoundedBoxGeometry.js', 'vendor/RoomEnvironment.js', 'engine.js']).catch((e) => { p3d = null; throw e; }));
  const needPDF = () => ppdf || (ppdf = chain(['vendor/jspdf.umd.min.js', 'vendor/pdf-font.js', 'pdf.js']).catch((e) => { ppdf = null; throw e; }));

  /* ================= ikonkalar ================= */
  const sv = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    home: sv('<path d="M4 11.5L12 5l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>'),
    book: sv('<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>'),
    spark: sv('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>'),
    folder: sv('<path d="M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4l2 2h8A1.5 1.5 0 0 1 20.5 9v9A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18z"/>'),
    user: sv('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'),
    plus: sv('<path d="M12 5v14M5 12h14"/>'),
    back: sv('<path d="M15 6l-6 6 6 6"/>'),
    right: sv('<path d="M9 6l6 6-6 6"/>'),
    len: sv('<path d="M3 12h18M3 9v6M21 9v6"/>'),
    wid: sv('<path d="M4 18L20 6M4 14v4h4"/>'),
    hei: sv('<path d="M12 3v18M9 3h6M9 21h6"/>'),
    sofa: sv('<path d="M4 11V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2"/><path d="M3 12a1.5 1.5 0 0 1 3 0v2h12v-2a1.5 1.5 0 0 1 3 0v5H3z"/><path d="M5 17v2M19 17v2"/>'),
    sun: sv('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
    moon: sv('<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>'),
    bulb: sv('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
    stik: sv('<path d="M7 4v16M12 4v16M17 4v16"/>'),
    cam: sv('<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>'),
    pdf: sv('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>'),
    link: sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    trash: sv('<path d="M4.5 7h15M10 4h4M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>'),
    copy: sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>'),
    x: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
    tg: sv('<path d="M21 4L3 11l6 2 2 6 3-4 5 4z"/><path d="M9 13l12-9"/>'),
    phone: sv('<path d="M5 4h3.5l1.5 4.5-2 1.5a11 11 0 0 0 6 6l1.5-2 4.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5A15.5 15.5 0 0 1 3.5 5.5 1.5 1.5 0 0 1 5 4z"/>'),
    upload: sv('<path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19.5h14"/>'),
    wall: sv('<rect x="3.5" y="4" width="17" height="16" rx="1"/><path d="M3.5 9.5h17M3.5 15h17M9 4v5.5M15 9.5V15M9 15v5"/>'),
    flat: sv('<rect x="4" y="3.5" width="16" height="17" rx="1"/><path d="M8 7.5h2M14 7.5h2M8 11.5h2M14 11.5h2M8 15.5h2M14 15.5h2"/>'),
    house: sv('<path d="M3 11L12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>'),
    shop: sv('<path d="M4 9.5V20h16V9.5"/><path d="M3 9.5L5 4h14l2 5.5a2.5 2.5 0 0 1-4.5 1.3 2.5 2.5 0 0 1-4.5 0 2.5 2.5 0 0 1-4.5 0A2.5 2.5 0 0 1 3 9.5z"/>'),
    cube: sv('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>'),
    calc: sv('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8 7.5h8M8 12h1M11.5 12h1M15 12h1M8 15.5h1M11.5 15.5h1M15 15.5h1"/>'),
    split: sv('<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M12 5v14"/>'),
    merge: sv('<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M9 12h6M13 10l2 2-2 2M11 10l-2 2 2 2"/>'),
    brush: sv('<path d="M14.5 4.5l5 5L11 18l-5-5z"/><path d="M6 13c-2 1-2.5 3-2.5 6.5C7 19.5 9 19 10 17"/>'),
    view: sv('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    minus: sv('<path d="M5 12h14"/>'),
    save: sv('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
    rot: sv('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>'),
    swap: sv('<path d="M7 8l-4 4 4 4M17 8l4 4-4 4M3 12h18"/>'),
    magic: sv('<path d="M4 20L15 9M13.5 7.5l3 3"/><path d="M17.5 3v3M16 4.5h3M20 9v2M19 10h2M10 3v2M9 4h2"/>'),
    move: sv('<path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>'),
    eye: sv('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    undo: sv('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>')
  };
  const ZI = {
    bed: sv('<path d="M3 18.5V8M21 18.5V13a2 2 0 0 0-2-2h-8v5M3 16h18"/><circle cx="7" cy="12.5" r="1.6"/>'),
    stove: sv('<rect x="4" y="8" width="16" height="12" rx="1.5"/><path d="M4 12h16M8 4.5V6M12 4v2M16 4.5V6"/><circle cx="12" cy="16" r="1.2"/>'),
    door: sv('<path d="M6 21V4h12v17M4 21h16"/><circle cx="14.5" cy="12.5" r=".9"/>'),
    star: sv('<path d="M12 4l2.4 5 5.4.7-4 3.7 1 5.4L12 16.2l-4.8 2.6 1-5.4-4-3.7 5.4-.7z"/>'),
    desk: sv('<path d="M3 8.5h18M5 8.5V19M19 8.5V19M13.5 8.5v6h5.5M15.5 11.5h1.5"/>'),
    bath: sv('<path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M6.5 12V6.5a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2"/>'),
    monitor: sv('<rect x="3" y="4.5" width="18" height="11.5" rx="1.5"/><path d="M9 20h6M12 16v4"/>'),
    board: sv('<rect x="3" y="4" width="18" height="11" rx="1"/><path d="M12 15v5M8 20h8M7 8h6M7 11h9"/>'),
    bell: sv('<path d="M5.5 17v-3.5a6.5 6.5 0 0 1 13 0V17M12 5v2M3.5 17h17M4 20h16"/>'),
    clinic: sv('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>'),
    cup: sv('<path d="M5 8h11v5.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5v2M12 3.5v2"/>'),
    glass: sv('<path d="M7 3.5h10l-1 6.5a4 4 0 0 1-8 0zM12 14v6M8 20.5h8"/>'),
    bag: sv('<path d="M5 8h14l-1.2 12H6.2zM9 10V6.5a3 3 0 0 1 6 0V10"/>'),
    scissors: sv('<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.5 8.5L20 18M8.5 15.5L20 6"/>'),
    dumbbell: sv('<path d="M6.5 7.5v9M17.5 7.5v9M3.5 10v4M20.5 10v4M6.5 12h11"/>'),
    grid: sv('<rect x="4" y="4" width="7" height="7" rx="1.2"/><rect x="13" y="4" width="7" height="7" rx="1.2"/><rect x="4" y="13" width="7" height="7" rx="1.2"/><rect x="13" y="13" width="7" height="7" rx="1.2"/>')
  };
  const ZONE_IC = { all: IC.cube, living: IC.sofa, guest: IC.sofa, bedroom: ZI.bed, hotel: ZI.bed, kitchen: ZI.stove, hall: ZI.door, dahliz: ZI.door, kids: ZI.star, cabinet: ZI.desk, boss: ZI.desk, bath: ZI.bath, office: ZI.monitor, meeting: ZI.board, school: ZI.board, reception: ZI.bell, clinic: ZI.clinic, cafe: ZI.cup, restaurant: ZI.cup, banquet: ZI.glass, shop: ZI.bag, showroom: ZI.bag, salon: ZI.scissors, fitness: ZI.dumbbell, other: ZI.grid, devor: IC.wall };
  // tayar dizayn toparları (zona boyınsha)
  const ZCAT = [['tv', 'TV zona / mehmanxana', ['living', 'guest']], ['bed', 'Jatın bólme', ['bedroom', 'hotel']], ['kit', 'As úy', ['kitchen']], ['hall', 'Koridor / dálız', ['hall', 'dahliz']], ['kids', 'Balalar bólmesi', ['kids']], ['cab', 'Kabinet', ['cabinet', 'boss']], ['bath', 'Vanna bólme', ['bath']]];
  const zcat = (type, zone) => { if (type === 'obyekt' && zone !== 'boss') return 'obj'; const c = ZCAT.find((x) => x[2].includes(zone)); return c ? c[0] : 'obj'; };
  const ZCAT_NAME = Object.assign({ obj: 'Kommerciya obyektleri' }, Object.fromEntries(ZCAT.map((x) => [x[0], x[1]])));
  const HINT = {
    over: 'Diywaldı basıń — dekorın almastırıń. Mebeldi basıp tańlań, súyrep ornın ózgertiń',
    top: 'Joqarıdan plan: mebeldi súyrep ornın ózgertiń, diywaldı basıp dekorın almastırıń',
    in: 'Poldı basıń yamasa W A S D menen júriń · súyrep átirapqa qarań',
    house: 'Pútkil úy: bólmeni basıń — sol bólme ashıladı'
  };

  /* ================= saqlaw ================= */
  const K = { prj: 'neo-studio:projects', prof: 'neo-studio:profile', pan: 'neo-studio:panels', ent: 'neo-studio:entered', theme: 'neo-studio:theme', dz: 'neo-studio:designs', ai: 'neo-studio:ai' };
  const entered = () => load(K.ent, null);
  const isGuest = () => entered() !== 'user';
  const myDesigns = () => load(K.dz, []);
  const setTheme = (t) => { document.documentElement.dataset.theme = t === 'dark' ? 'dark' : 'light'; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#15110E' : '#1c1714'; };
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('Brauzerde orın qalmadı — eski joybarlardı óshiriń', 'err'); return false; } };
  setTheme(load(K.theme, 'light'));
  const projects = () => load(K.prj, []);
  const getProject = (id) => projects().find((p) => p.id === id) || null;
  function putProject(p) {
    p.updated = Date.now();
    const list = projects().filter((x) => x.id !== p.id);
    list.unshift(p);
    if (!store(K.prj, list)) { // orın joq: súwretlersiz saqlap kóremiz
      list.forEach((x) => { if (x.id !== p.id) delete x.thumb; });
      store(K.prj, list);
    }
  }
  const delProject = (id) => store(K.prj, projects().filter((p) => p.id !== id));
  const profile = () => Object.assign({ name: '', phone: '', tg: '', insta: '' }, load(K.prof, {}));
  load(K.pan, []).forEach((p) => M.addCustom(p));
  const customPanels = () => load(K.pan, []);

  /* ================= marshrutlar ================= */
  let cleanup = null;
  function route() {
    if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
    document.querySelectorAll('.modal').forEach((m) => m.remove());
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/');
    const a = parts[0] || 'home';
    window.scrollTo(0, 0);
    if (a === 'p' && parts[1]) return viewEditor(parts[1]);
    if (a === 'k' && parts[1]) return viewClient(h.slice(2));
    if (a === 'kiriw') return viewGate();
    if (a === 'home') return entered() ? viewTypes() : viewGate();
    if (a === 'new') return parts[1] ? viewZones(parts[1]) : viewTypes();
    if (a === 'katalog') return viewCatalog(parts[1]);
    if (a === 'dizaynlar') return viewDesigns(parts[1]);
    if (a === 'joybarlar') return viewProjects();
    if (a === 'profil') return viewProfile();
    location.hash = '#/home';
  }
  window.addEventListener('hashchange', route);
  const go = (h) => { if (location.hash === h) route(); else location.hash = h; };

  const NAV = [
    ['home', '#/home', 'Bas bet', IC.home],
    ['katalog', '#/katalog', 'Katalog', IC.book],
    ['dizaynlar', '#/dizaynlar', 'Tayar dizaynlar', IC.spark],
    ['joybarlar', '#/joybarlar', 'Joybarlarım', IC.folder],
    ['profil', '#/profil', 'Profil', IC.user]
  ];
  function shell(active, html, cls) {
    const tg = tgLink(C.telegram);
    app.innerHTML = `<div class="shell ${cls || ''}">
      <nav class="rail" aria-label="Bólimler">
        <a class="logo" href="#/home">${esc(C.brand || 'NEO')} <b>Studio</b></a>
        ${NAV.map(([k, h, t, i]) => `<a class="nav${k === active ? ' on' : ''}" href="${h}">${i}<span>${t}</span></a>`).join('')}
        <span class="grow"></span>
        ${tg ? `<a class="nav" href="${esc(tg)}" target="_blank" rel="noopener">${IC.phone}<span>Baylanıs</span></a>` : ''}
        ${isGuest() ? `<a class="nav" href="#/kiriw">${IC.tg}<span>Kiriw</span></a>` : ''}
      </nav>
      <main class="main">${html}</main>
      <nav class="mnav" aria-label="Bólimler">${NAV.map(([k, h, t, i]) => `<a class="${k === active ? 'on' : ''}" href="${h}">${i}<span>${t}</span></a>`).join('')}${isGuest() ? `<a href="#/kiriw">${IC.tg}<span>Kiriw</span></a>` : ''}</nav>
    </div>`;
    return $('.main', app);
  }
  function tgLink(v, text) {
    const s = String(v || '').trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//, '');
    if (!s) return '';
    const base = /^\+?\d[\d\s-]{8,}$/.test(s) ? 'https://t.me/+' + s.replace(/\D/g, '') : /^[A-Za-z0-9_]{4,}$/.test(s) ? 'https://t.me/' + s : '';
    return base && text ? base + '?text=' + encodeURIComponent(text) : base;
  }
  const telLink = (v) => { const d = String(v || '').replace(/[^\d+]/g, ''); return d.length >= 7 ? 'tel:' + d : ''; };

  /* ================= bas bet ================= */
  function isoSVG() {
    const s = 34, cx = 230, cy = 70;
    const P = (x, y, z) => [cx + (x - z) * 0.866 * s, cy + (x + z) * 0.5 * s - y * s];
    const pt = (...a) => a.map((p) => P(...p).map((v) => v.toFixed(1)).join(',')).join(' ');
    const L = 5, W = 4, H = 2.8;
    let cols = '';
    for (let x = 1.22; x < L - 0.05; x += 1.22) cols += `<line x1="${P(x, 0, 0)[0]}" y1="${P(x, 0, 0)[1]}" x2="${P(x, H, 0)[0]}" y2="${P(x, H, 0)[1]}" class="pl"/>`;
    let lcols = '';
    for (let z = 1.22; z < W - 0.05; z += 1.22) lcols += `<line x1="${P(0, 0, z)[0]}" y1="${P(0, 0, z)[1]}" x2="${P(0, H, z)[0]}" y2="${P(0, H, z)[1]}" class="pl2"/>`;
    let sl = '';
    for (let x = 0.16; x < 1.4; x += 0.16) sl += `<line x1="${P(x, 0, 0)[0]}" y1="${P(x, 0, 0)[1]}" x2="${P(x, H, 0)[0]}" y2="${P(x, H, 0)[1]}"/>`;
    for (let x = L - 1.4; x < L - 0.05; x += 0.16) sl += `<line x1="${P(x, 0, 0)[0]}" y1="${P(x, 0, 0)[1]}" x2="${P(x, H, 0)[0]}" y2="${P(x, H, 0)[1]}"/>`;
    const a = P(0, 0, W), b = P(L, 0, W), c2 = P(L, 0, 0);
    return `<svg viewBox="0 0 470 400" role="img" aria-label="Bólme sızılması: 5 × 4 m, biyikligi 2,8 m">
      <style>.fl{fill:#3a2f27;stroke:#d3ba92;stroke-width:1}.wl{fill:#2f2620;stroke:#d3ba92;stroke-width:1;transition:fill .6s}.pl,.pl2{stroke:#d3ba92;stroke-width:.8;opacity:.55}.sl line{stroke:#d3ba92;stroke-width:.6;opacity:0;transition:opacity .6s}
      [data-v="0"] .bw{fill:#6a5442}[data-v="1"] .bw{fill:#6a5442}[data-v="1"] .lw{fill:#4f4034}[data-v="2"] .bw{fill:#7a634e}[data-v="2"] .lw{fill:#56463a}[data-v="2"] .sl line{opacity:.9}.pl2{opacity:0;transition:opacity .6s}[data-v="1"] .pl2,[data-v="2"] .pl2{opacity:.5}</style>
      <g id="iso" data-v="1">
      <polygon class="fl" points="${pt([0, 0, 0], [L, 0, 0], [L, 0, W], [0, 0, W])}"/>
      <polygon class="wl lw" points="${pt([0, 0, 0], [0, 0, W], [0, H, W], [0, H, 0])}"/>
      <polygon class="wl bw" points="${pt([0, 0, 0], [L, 0, 0], [L, H, 0], [0, H, 0])}"/>
      ${cols}${lcols}<g class="sl">${sl}</g>
      </g>
      <line x1="${a[0] - 8}" y1="${a[1] + 14}" x2="${b[0] - 8}" y2="${b[1] + 14}" stroke="#d3ba92"/>
      <text x="${(a[0] + b[0]) / 2 - 36}" y="${(a[1] + b[1]) / 2 + 40}">5,00 m</text>
      <line x1="${b[0] + 10}" y1="${b[1] + 6}" x2="${c2[0] + 10}" y2="${c2[1] + 6}" stroke="#d3ba92"/>
      <text x="${(b[0] + c2[0]) / 2 + 22}" y="${(b[1] + c2[1]) / 2 + 30}">4,00 m</text>
      <line x1="${c2[0] + 14}" y1="${c2[1]}" x2="${c2[0] + 14}" y2="${c2[1] - H * s}" stroke="#d3ba92"/>
      <text x="${c2[0] + 22}" y="${c2[1] - H * s / 2 + 5}">2,80 m</text>
    </svg>`;
  }
  function viewGate() {
    const pr = profile();
    app.innerHTML = `<div class="hero">
      <section class="hero-l">
        <div class="brand">${esc(C.brand || 'NEO')}</div>
        <div class="hero-art"><div class="vchips">${M.VARIANTS.map((v, i) => `<span data-i="${i}" class="${i === 1 ? 'on' : ''}">${v}</span>`).join('')}</div>${isoSVG()}</div>
        <p class="foot">Ólshemdi kirgiziń — bólme dál sol ólshemde quriladı hám úsh variantta, smetası menen kórinedi.</p>
      </section>
      <section class="hero-r">
        <h1>${esc(C.brand || 'NEO')} Studio</h1>
        <p class="lead">Obyektte planshette bólme ólshemin kirgiziń hám klientke Standart, Premium hám VIP variantlardı ${esc(C.brand || 'NEO')} katalogındaǵı bambuk paneller menen sol jerdiń ózinde kórsetiń. Smeta hám PDF avtomat tayarlanadı.</p>
        <form class="gate" novalidate>
          <div class="field"><label class="l" for="gp">Telefon nomer</label><input class="f" id="gp" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="+998 90 123 45 67" value="${esc(pr.phone)}"></div>
          <div class="field"><label class="l" for="gn">Atıńız yamasa kompaniya</label><input class="f" id="gn" autocomplete="name" maxlength="60" value="${esc(pr.name)}"></div>
          <button class="btn btn-primary" type="submit">Kiriw</button>
        </form>
        <button class="btn btn-ghost guest" type="button">Dizimnen ótpey sınap kóriw</button>
        <p class="note">Joybarlarıńız usı qurılmanıń brauzerinde saqlanadı — server hám parol joq. Atıńız hám telefonıńız PDF smetada hám klientke jiberilgen siltemede kórinedi.</p>
      </section>
    </div>`;
    $('.gate', app).addEventListener('submit', (e) => {
      e.preventDefault();
      const phone = $('#gp', app).value.trim(), name = $('#gn', app).value.trim();
      if (phone.replace(/\D/g, '').length < 9) { toast('Telefon nomerin tolıq jazıń'); $('#gp', app).focus(); return; }
      store(K.prof, Object.assign(profile(), { phone: phone.slice(0, 20), name: name.slice(0, 60) }));
      store(K.ent, 'user');
      go('#/home');
    });
    $('.guest', app).addEventListener('click', () => { if (!entered()) store(K.ent, 'guest'); go('#/home'); });
    let i = 1;
    const tm = setInterval(() => {
      const iso = $('#iso');
      if (!iso) return clearInterval(tm);
      i = (i + 1) % 3;
      iso.setAttribute('data-v', i);
      $$('.vchips span').forEach((s, k) => s.classList.toggle('on', k === i));
    }, 2400);
    cleanup = () => clearInterval(tm);
  }
  function prjRow(p) {
    return `<a href="#/p/${esc(p.id)}">${p.thumb ? `<img src="${esc(p.thumb)}" alt="">` : '<i class="ph"></i>'}<span><b>${esc(p.name)}</b><small>${esc(M.TYPES[p.type] ? M.TYPES[p.type].name : '')} · ${fmtDate(p.updated)}</small></span></a>`;
  }

  /* ================= 1-qádem: obyekt túri ================= */
  function viewTypes() {
    const rec = projects().slice(0, 4);
    const card = (t, img, cls, tag) => `<button class="phc ${cls || ''}" data-t="${t}" style="background-image:var(--phg),url('img/${img}')">${tag ? `<span class="tag">${tag}</span>` : ''}<span class="tx"><h3>${esc(M.TYPES[t].name)}</h3><p>${esc(M.TYPES[t].note)}${t === 'obyekt' ? ` — ${M.ZONES.obyekt.length} túr` : ''}</p></span><span class="go" aria-hidden="true">${IC.right}</span></button>`;
    const main = shell('home', `<div class="page">
      <div class="page-h"><div class="eyebrow">1-qádem</div><h1>Qayerge dizayn qılamız?</h1><p>Obyekt túrin saylań.</p></div>
      ${isGuest() ? `<div class="gbanner">Qonaq rejimi. PDF hám klientke siltemede atıńız hám telefonıńız shıǵıwı ushın <a href="#/kiriw">kiriń</a>.</div>` : ''}
      ${card('devor', 't-devor.jpg', 'wide', 'Tez esap')}
      <div class="phrow">${card('kvartira', 't-kvartira.jpg')}${card('uy', 't-uy.jpg')}${card('obyekt', 't-obyekt.jpg')}</div>
      ${rec.length ? `<div class="recent"><h3>Sońǵı joybarlar</h3><div class="recent-list">${rec.map(prjRow).join('')}</div></div>` : ''}
    </div>`);
    $$('.phc', main).forEach((b) => b.addEventListener('click', () => {
      const t = b.dataset.t;
      if (t === 'devor') return createProject('devor', 'devor');
      go('#/new/' + t);
    }));
  }

  /* ================= 2-qádem: zona ================= */
  function viewZones(type) {
    const T = M.TYPES[type];
    if (!T) return go('#/new');
    const zs = M.ZONES[type];
    const main = shell('home', `<div class="page">
      <a class="back" href="#/home">${IC.back} Artqa</a>
      <div class="page-h"><div class="eyebrow">2-qádem · ${esc(T.name)}</div><h1>Qaysı zona ushın?</h1><p>Zonanı saylań — ólshemlerin keyingi qádemde ózgertesiz.</p></div>
      <div class="zgrid">${zs.map((z) => `<button class="zcard${z.rooms ? ' all' : ''}" data-z="${z.id}"><span class="ic">${ZONE_IC[z.id] || ZI.grid}</span><b>${esc(z.name)}</b><small>${z.rooms ? esc(z.note) : `${fmtNum(z.L, 1)} × ${fmtNum(z.W, 1)} m, shift ${fmtNum(z.H, 2)} m`}</small></button>`).join('')}</div>
    </div>`);
    $$('.zcard', main).forEach((b) => b.addEventListener('click', () => createProject(type, b.dataset.z)));
  }

  function createProject(type, zid, opts = {}) {
    const p = M.newProject(type, zid, opts.style || 'modern');
    if (opts.vi != null) p.vi = opts.vi;
    if (opts.swap) p.rooms.forEach((r) => r.variants.forEach((v) => Object.values(v.walls).forEach((w) => w.segs.forEach((s) => { if (s.p && opts.swap[s.p]) s.p = opts.swap[s.p]; }))));
    if (opts.panel) p.rooms.forEach((r) => r.variants.forEach((v, i) => { v.walls.back.segs = i === 0 ? [{ f: 1, p: opts.panel }] : v.walls.back.segs.map((s, k) => (k === 1 || v.walls.back.segs.length === 1 ? { f: s.f, p: opts.panel } : s)); r.custom = true; }));
    if (opts.name) p.name = opts.name;
    putProject(p);
    go('#/p/' + p.id);
  }

  /* ================= redaktor ================= */
  function viewEditor(id) {
    const P = getProject(id);
    if (!P) { toast('Joybar tabılmadı'); return go('#/joybarlar'); }
    sanitize(P);
    const st = { P, ri: clamp(P.ri || 0, 0, P.rooms.length - 1), vi: P.vi == null ? 1 : P.vi, tab: 'olshem', selW: null, selS: 0, eng: null, calc: null };
    const main = shell('', `<div class="ed">
      <section class="pane"></section>
      <section class="stage" aria-label="3D kórinis"><div class="v3d"></div>
        <div class="loading">3D tayarlanıp atır…</div>
        <div class="vtabs" role="tablist"></div>
        <div class="shint">${HINT.over}</div>
        <div class="fpop" hidden></div>
        <canvas class="mini" width="320" height="240" aria-label="Bólme kartası: basıp sol jerge barıń"></canvas>
        <div class="ptop"><span><b>360° HD kórinis</b><small class="psm"></small></span><button class="btn btn-icon px" aria-label="Jabıw">${IC.x}</button></div>
        <div class="phint">Barmaq yamasa tıshqan menen jılıstırıp, átirapqa qarań</div>
        <div class="sbar">
          <div class="seg views">${[['over', 'Ulıwma'], ['in', 'Ishinen'], ['top', 'Joqarıdan'], ['house', 'Pútkil úy']].map(([k, t]) => `<button data-v="${k}" class="${k === 'over' ? 'on' : ''}"${k === 'house' && P.rooms.length < 2 ? ' hidden' : ''}>${t}</button>`).join('')}</div>
          <div class="tools">
            <button class="tbtn t-furn">${IC.sofa}<span class="lb">Mebel</span></button>
            <button class="tbtn t-360">${IC.view}<span>360° HD</span></button>
            <button class="tbtn gold t-render">${IC.magic}<span>AI render</span></button>
            <button class="tbtn t-light">${IC.bulb}<span class="lb">Jarıq</span></button>
            <button class="tbtn t-stik">${IC.stik}<span class="lb">Stik</span></button>
          </div>
        </div>
      </section>
    </div>`, 'edit');
    const pane = $('.pane', main), stage = $('.stage', main);
    const room = () => st.P.rooms[st.ri];
    const saveSoon = debounce(() => putProject(st.P), 400);

    /* ---- 3D ---- */
    const inHouse = () => stage.dataset.view === 'house';
    // 3D-ni jańalaw: «Pútkil úy» kórinisinde — barlıq bólmeler, bolmasa — tańlanǵan bólme
    const show3D = (keep) => {
      if (!st.eng) return;
      if (inHouse()) return st.P.rooms.length < 2 ? setView('over') : st.eng.setHouse(st.P.rooms, st.vi, st.P.style);
      return st.eng.setRoom(room(), st.vi, st.P.style, keep);
    };
    const rebuild = debounce(() => show3D(true), 60);
    need3D().then(() => {
      if (!document.body.contains(stage)) return;
      if (!hasGL()) throw new Error('WebGL joq');
      st.eng = new window.NeoEngine($('.v3d', stage), {
        edit: true,
        onPick: (w, s) => { st.tab = 'dekor'; st.selW = w; st.selS = s; renderPane(); st.eng.highlight(w); const el = $(`.wcard[data-w="${w}"]`, pane); if (el && window.innerWidth > 900) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
        onBuilt: () => { const l = $('.loading:not(.glost)', stage); if (l) l.remove(); if (st.selW && st.tab === 'dekor') st.eng.highlight(st.selW); },
        onFurn: (items, rid) => { const r = st.P.rooms.find((x) => x.id === rid); if (r) { r.fi = items; saveSoon(); } },
        onFurnSelect: (i, it) => furnPop(i, it),
        onRoom: (ri) => { if (!st.P.rooms[ri]) return; st.ri = ri; st.selW = null; setView('over'); changed({ d3: false }); toast(room().name); },
        onLost: (on) => glLost(stage, on),
        safeTop: safeTop(stage)
      });
      st.eng.setMinimap($('.mini', stage));
      st.eng.setLight(st.P.light || 'day');
      st.eng.showStik = st.P.stikShow !== false;
      st.eng.setRoom(room(), st.vi, st.P.style).then(() => st.eng.setStik(st.eng.showStik));
      syncTools();
    }).catch(() => { st.eng = null; st.no3d = true; no3D(stage); });

    function changed(opts = {}) {
      st.P.vi = st.vi; st.P.ri = st.ri;
      saveSoon();
      st.calc = null;
      renderTabs();
      if (opts.pane !== false) renderPane();
      if (opts.d3 !== false) rebuild();
    }
    const calcNow = () => st.calc || (st.calc = M.calc(st.P, st.vi));

    /* ---- variantlar ---- */
    function renderTabs() {
      const box = $('.vtabs', stage);
      box.innerHTML = M.VARIANTS.map((v, i) => `<button role="tab" data-i="${i}" class="${i === st.vi ? 'on' : ''}" aria-selected="${i === st.vi}"><b>${v}</b><small>${esc(M.summary(M.calc(st.P, i)))}</small></button>`).join('');
      $$('button', box).forEach((b) => b.addEventListener('click', () => { st.vi = +b.dataset.i; changed(); }));
      const hb = $('.views [data-v=house]', stage);
      if (hb) hb.hidden = st.P.rooms.length < 2;
    }

    /* ---- sahna túymeleri ---- */
    function syncTools() {
      $('.t-light', stage).classList.toggle('on', st.P.light === 'evening');
      $('.t-light', stage).innerHTML = (st.P.light === 'evening' ? IC.moon : IC.bulb) + `<span class="lb">${st.P.light === 'evening' ? 'Keshki' : 'Jarıq'}</span>`;
      $('.t-stik', stage).classList.toggle('on', st.P.stikShow !== false);
    }
    const setView = (v) => {
      const was = stage.dataset.view;
      if (v === 'house' && st.P.rooms.length < 2) v = 'over';
      $$('.views button', stage).forEach((x) => x.classList.toggle('on', x.dataset.v === v));
      stage.dataset.view = v;
      $('.shint', stage).textContent = HINT[v] || HINT.over;
      if (!st.eng) return;
      if (v === 'house') { st.selW = null; st.eng.highlight(null); if (st.tab === 'dekor') renderPane(); return st.eng.setHouse(st.P.rooms, st.vi, st.P.style); }
      if (was === 'house' || st.eng.house) { st.eng.view = v; return st.eng.setRoom(room(), st.vi, st.P.style); }
      st.eng.setView(v);
    };
    stage.dataset.view = 'over';
    $$('.views button', stage).forEach((b) => b.addEventListener('click', () => setView(b.dataset.v)));
    $('.t-furn', stage).addEventListener('click', () => {
      if (room().zone === 'devor') return toast('Bos diywalda mebel joq — bólme saylań');
      if (inHouse()) setView('over');
      furnModal();
    });
    $('.t-render', stage).addEventListener('click', () => renderModal());

    /* ---- mebel: tańlanǵanda shıǵatuǵın kartochka (telefonda — 3D-diń astında) ---- */
    const fbox = $('.fpop', stage);
    function furnPop(i, it) {
      const box = fbox;
      const mob = window.innerWidth <= 900;
      if (mob && box.parentNode !== stage.parentNode) stage.after(box);
      else if (!mob && box.parentNode !== stage) stage.appendChild(box);
      box.classList.toggle('dock', mob);
      stage.classList.toggle('fsel', i != null && !!it);
      if (i == null || !it) { box.hidden = true; box.innerHTML = ''; return; }
      const info = M.furn(it.k) || { name: it.k };
      const a = it.a || [];
      const cur = a[0];
      const swCur = it.k === 'rug' && a[2] === 's' ? 'shag' : it.k;
      const row = (label, items, cls, on) => `<div class="fl">${label}</div><div class="chips">${items.map(([v, t]) => `<button class="chip ${cls}${v === on ? ' on' : ''}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
      let h = `<div class="fh"><b>${esc(info.name)}</b><button class="btn btn-icon fx" aria-label="Jabıw">${IC.x}</button></div>`;
      if (info.sw) h += row('Model', info.sw, 'fsw', swCur);
      if (info.st) h += row('Stil', info.st, 'fst', it.st || '');
      if (info.sizes) h += `<div class="fl">Ólshem, m</div><div class="chips">${info.sizes.map((z) => `<button class="chip fz${Math.abs(+cur - z) < 0.01 ? ' on' : ''}" data-z="${z}">${fmtNum(z, 2)}</button>`).join('')}</div>`;
      (info.c || []).forEach((g) => {
        const pal = M.PALETTES[g], c = it.c && isHex(it.c[g]) ? it.c[g].toLowerCase() : '';
        const nm = (pal.find(([x]) => x.toLowerCase() === c) || [])[1];
        h += `<div class="fl">${M.PAL_NAME[g]}${nm ? ` — <b>${esc(nm)}</b>` : c ? ' — <b>óz reńi</b>' : ''}</div><div class="sws">${pal.map(([x, t]) => `<button class="sw${x.toLowerCase() === c ? ' on' : ''}" data-g="${g}" data-c="${x}" title="${esc(t)}" aria-label="${esc(t)}" style="background:${x}"></button>`).join('')}<label class="sw cu${c && !nm ? ' on' : ''}" title="Qálegen reń"><input type="color" data-g="${g}" value="${c || pal[Math.min(2, pal.length - 1)][0].toLowerCase()}" aria-label="${M.PAL_NAME[g]}: qálegen reń"></label></div>`;
      });
      if ((info.c || []).includes('fabric')) h += row('Material', M.FAB_TYPES, 'ffb', it.fb || '');
      h += `<div class="fa"><button class="btn btn-ghost btn-sm" data-a="rot90">${IC.rot} 90°</button><button class="btn btn-ghost btn-sm" data-a="rot15">${IC.rot} 15°</button><button class="btn btn-ghost btn-sm" data-a="copy">${IC.copy} Nusqa</button><button class="btn btn-danger btn-sm" data-a="del">${IC.trash} Óshiriw</button></div>
        <p class="fn">${IC.move} ${info.ceil ? 'Shiftten asılǵan — súyrep ornın ózgertiń' : info.wall ? 'Diywal boylap súyreń' : 'Súyrep ornın ózgertiń'}</p>`;
      box.innerHTML = h;
      box.hidden = false;
      const act = (...x) => st.eng && st.eng.furnAct(...x);
      $('.fx', box).addEventListener('click', () => st.eng && st.eng.selectFurn(null));
      $$('[data-a]', box).forEach((b) => b.addEventListener('click', () => act(b.dataset.a)));
      $$('.fsw', box).forEach((b) => b.addEventListener('click', () => { if (b.dataset.v === 'rug' && it.k === 'rug') act('model', 'p'); else act('swap', b.dataset.v); }));
      $$('.fst', box).forEach((b) => b.addEventListener('click', () => act('style', b.dataset.v)));
      $$('.ffb', box).forEach((b) => b.addEventListener('click', () => act('fab', b.dataset.v)));
      $$('.fz', box).forEach((b) => b.addEventListener('click', () => act('size', +b.dataset.z)));
      $$('button.sw', box).forEach((b) => b.addEventListener('click', () => act('color', b.dataset.g, b.dataset.c)));
      $$('input[type=color]', box).forEach((inp) => inp.addEventListener('change', () => { if (isHex(inp.value)) act('color', inp.dataset.g, inp.value); }));
    }

    /* ---- «Mebel qosıw» oynası ---- */
    let thumbs = null;
    function furnModal() {
      const r = room();
      if (st.eng && !thumbs) { try { thumbs = st.eng.furnThumbs(M.FURN.filter((f) => f.lib !== false).map((f) => f.k), 220, 165); } catch (e) { thumbs = {}; } }
      const hidden = r.showFurn === false;
      const m = modal('Mebel qosıw', `<p class="muted small" style="margin:0 0 12px">Saylań — bólmeniń ortasına qoyıladı, keyin súyrep ornalastırasız. Reńi, modeli hám ólshemi zattı basqanda ózgertiledi.</p>
        <div class="fgrid">${M.FURN.filter((f) => f.lib !== false).map((f) => `<button class="fcard" data-k="${f.k}">${thumbs && thumbs[f.k] ? `<img src="${thumbs[f.k]}" alt="">` : `<span class="ph">${IC.sofa}</span>`}<b>${esc(f.name)}</b></button>`).join('')}</div>
        <div class="row" style="flex-wrap:wrap;margin-top:14px"><button class="btn btn-ghost btn-sm f-vis">${IC.eye} ${hidden ? 'Mebeldi kórsetiw' : 'Mebeldi jasırıw'}</button><button class="btn btn-ghost btn-sm f-reset">${IC.undo} Zona úlgisine qaytarıw</button><button class="btn btn-danger btn-sm f-clear">${IC.trash} Hámmesin alıw</button></div>`, 'wide');
      $$('.fcard', m).forEach((b) => b.addEventListener('click', () => {
        closeModal(m);
        if (!st.eng) return;
        if (r.showFurn === false) { r.showFurn = true; syncTools(); }
        if (st.eng.view === '360') setView('over');
        st.eng.addFurn(b.dataset.k);
        toast('Qoyıldı — súyrep ornın ózgertiń');
      }));
      $('.f-vis', m).addEventListener('click', () => { r.showFurn = r.showFurn === false; closeModal(m); changed({ pane: false }); syncTools(); });
      $('.f-reset', m).addEventListener('click', () => { delete r.fi; r.showFurn = true; closeModal(m); changed({ pane: false }); syncTools(); });
      $('.f-clear', m).addEventListener('click', () => { r.fi = []; closeModal(m); changed({ pane: false }); });
    }

    /* ---- ✨ Render ---- */
    function renderModal() {
      if (!st.eng) return toast('3D ele tayar emes');
      // AI-ǵa ishinen kóris jaqsı túsedi: ulıwma/joqarıdan kóriniste bolsa ishinen súwret alınadı
      const house = inHouse();
      const v = house || ['in', '360'].includes(st.eng.view) ? null : 'in';
      let shot3d;
      try { shot3d = st.eng.snapshot(1280, 720, v); } catch (e) { return toast('3D súwret alınbadı', 'err'); }
      const base = slug(st.P.name) + '-' + M.VARIANTS[st.vi].toLowerCase();
      const m = modal('✨ AI render', `<p class="msub ai-sub"></p><div class="aibox"></div><div class="aiact"></div>`, 'wide render ai');
      const sub = $('.ai-sub', m), box = $('.aibox', m), actEl = $('.aiact', m);
      let ai = null, busy = false, tm = null, alt = false;
      const subText = (state) => { sub.textContent = state === 'ok' ? `Sızıqtı jılıstırıń — aldın hám keyin. Búgin qaldı: ${aiLeft()} súwret.` : '3D súwretti AI haqıyqıy fotoǵa uqsatıp sızadı — bólme, panel hám mebel ornında qaladı.'; };
      const draw = (state, msg, er) => {
        subText(state);
        clearInterval(tm);
        const pic = (b) => `<div class="cmp${b ? '' : ' one'}" style="--p:50%" tabindex="0" role="slider" aria-label="Aldın hám keyin" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">
          <img class="a" src="${shot3d}" alt="3D" draggable="false">${b ? `<img class="b" src="${b}" alt="AI render" draggable="false"><span class="tg l">3D</span><span class="tg r">AI render</span><i class="hd">${IC.swap}</i>` : '<span class="tg l">3D</span>'}
          ${state === 'wait' ? `<div class="aiwait"><span>${IC.magic} ${esc(msg || 'AI render tayarlanıp atır…')} <b class="sec">0</b> s</span><small>Ádette 15–60 sekund</small></div>` : ''}
          ${state === 'auth' ? `<div class="aistart"><span class="aiauth">${IC.magic} Puter kiriw oynası ashıldı</span><small>Sol oynada kiriwdi tastıyıqlań (Continue). Oyna kórinbese yamasa jabılıp qalsa — tómendegi túymeni basıń.</small><button class="btn btn-primary ai-go">Qayta ashıw</button></div>` : ''}
          ${state === 'start' ? `<div class="aistart"><button class="btn btn-primary ai-go">${IC.magic} AI render jasaw</button><small>Birinshi ret kishi oyna ashıladı — bepul AI xızmeti (Puter) sizge akkauntı ózi ashadı. Kalit kerek emes.</small></div>` : ''}</div>`;
        box.innerHTML = pic(state === 'ok' ? ai : null) + (state === 'key' ? keyForm() : '') + (state === 'err' ? `<p class="aierr">${esc(msg)}${er && er.detail ? `<small>Texnikalıq maǵlıwmat: ${esc(er.detail)}</small>` : ''}</p>` : '');
        const cmp = $('.cmp', box);
        if (state === 'ok') cmpBind(cmp);
        if (state === 'wait') { const t0 = Date.now(); tm = setInterval(() => { const e = $('.aiwait .sec', box); if (!e) return clearInterval(tm); e.textContent = Math.round((Date.now() - t0) / 1000); }, 1000); }
        const isData = ai && /^data:/.test(ai);
        const fname = base + '-ai-render.' + (ai && /png/.test(ai.slice(0, 30)) ? 'png' : 'jpg');
        const own = aiKey() ? '<button class="btn btn-ghost btn-sm ai-key">Google kalitin ózgertiw</button>' : '<button class="btn btn-ghost btn-sm ai-key">Óz Google kalitim bar</button>';
        actEl.innerHTML = state === 'ok' ? `<a class="btn btn-primary" href="${ai}" ${isData ? `download="${esc(fname)}"` : 'target="_blank" rel="noopener"'}>${IC.pdf} Júklep alıw</a><button class="btn btn-ghost ai-again">${IC.magic} Taǵı bir variant</button><button class="btn btn-ghost ai-pdf">${IC.save} PDF-tiń birinshi betine</button><button class="btn btn-ghost btn-sm ai-hd">3D HD súwret</button><p class="note">Vizualizaciya AI járdeminde sızılǵan. Paneldiń anıq reńi hám fakturası — ${esc(C.brand || 'NEO')} shourumında.</p>`
          : state === 'wait' ? '<p class="note">Oynanı jappań — súwret tayar bolǵanda usı jerde shıǵadı.</p>'
            : state === 'key' ? `<button class="btn btn-ghost ai-back">← Kalitsiz islew</button><button class="btn btn-ghost ai-hd">${IC.pdf} 3D HD súwret (AI-siz)</button>`
              : `${state === 'err' ? `<button class="btn btn-primary ai-again">${IC.magic} Qayta urınıw</button>` : ''}${state === 'err' && er && er.funds && !aiKey() ? '<button class="btn btn-ghost ai-key">Óz Google kalitim</button>' : own}<button class="btn btn-ghost ai-hd">${IC.pdf} 3D HD súwret (AI-siz)</button>`;
        const ks = $('.ak-s', box);
        if (ks) {
          const inp = $('.ak', box);
          const save = () => { const k = inp.value.trim(); if (!/^[\w-]{20,}$/.test(k)) { toast('Kalit tolıq emes — «AIza…» dep baslanatuǵın qatardı tolıq kóshiriń'); inp.focus(); return; } aiSetKey(k); aiModel = ''; go3(); };
          ks.addEventListener('click', save);
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
        }
        const gb = $('.ai-go', box); if (gb) gb.addEventListener('click', () => go3(alt, true));
        const ag = $('.ai-again', actEl); if (ag) ag.addEventListener('click', () => go3(state === 'ok', true));
        const ak = $('.ai-key', actEl); if (ak) ak.addEventListener('click', () => draw('key'));
        const ab = $('.ai-back', actEl); if (ab) ab.addEventListener('click', () => { if (aiKey()) { aiSetKey(''); aiModel = ''; toast('Google kaliti óshirildi — kalitsiz isleydi'); } go3(); });
        const hd = $('.ai-hd', actEl); if (hd) hd.addEventListener('click', () => { closeModal(m); hdModal(); });
        const ap = $('.ai-pdf', actEl);
        if (ap) ap.addEventListener('click', async () => { try { st.P.render = await urlToJpeg(ai, 1600, 1000, 0.85); putProject(st.P); toast('AI render PDF smetanıń birinshi betine qoyıldı'); if (st.tab === 'smeta') renderPane(); } catch (e) { toast('Saqlanbadı', 'err'); } });
      };
      const live = () => document.body.contains(m);
      let run = 0;
      // click = paydalanıwshı túymeni bastı (kishi oyna ashıwǵa ruqsat bar)
      async function go3(a, click) {
        if (busy) return; // súwret sızılıp atır
        alt = !!a;
        const id = ++run;
        const stale = () => id !== run || !live();
        const o = { ratio: 16 / 9, evening: st.P.light === 'evening', alt, house };
        try {
          if (aiKey()) {
            busy = true; draw('wait');
            ai = await aiGenerate(shot3d, o);
          } else {
            if (!(window.puter && window.puter.ai)) { draw('wait', 'AI xızmeti júklenip atır…'); await puterLoad(); if (stale()) return; }
            if (!puterIn()) {
              if (!click) { draw('start'); return; }
              const sp = window.puter.auth.signIn({ attempt_temp_user_creation: true });
              draw('auth');
              try { await sp; } catch (e) { throw puterError(e); }
              if (stale()) return;
            }
            busy = true; draw('wait');
            ai = await puterGenerate(shot3d, o);
          }
          busy = false;
          if (!stale()) draw('ok');
        } catch (e) {
          busy = false;
          if (stale()) return;
          if (window.console) console.warn('AI render', e && e.detail ? e.detail : e);
          if (e.key && !aiKey()) draw('key');
          else if (e.auth && !aiKey()) { draw('start'); toast(e.message); }
          else draw('err', e.message || String(e), e);
        }
      }
      go3();
    }
    // AI-siz: házirgi kameradan HD súwret (aldınǵı «Render»)
    function hdModal() {
      const m = modal('3D HD súwret', `<div class="rbox"><div class="rwait">${IC.magic} HD súwret tayarlanıp atır…</div></div>`, 'wide render');
      setTimeout(() => {
        let res;
        try { res = st.eng.renderHD(window.innerWidth < 700 ? 1800 : 2400); } catch (e) { $('.rbox', m).innerHTML = '<p class="muted">Súwret shıqpadı — qurılma júdá álsiz bolıwı múmkin.</p>'; return; }
        const name = slug(st.P.name) + '-' + M.VARIANTS[st.vi].toLowerCase() + '-render.jpg';
        $('.rbox', m).innerHTML = `<img src="${res.url}" alt="Render: ${esc(room().name)}, ${M.VARIANTS[st.vi]}">
          <div class="row" style="flex-wrap:wrap;margin-top:12px"><a class="btn btn-primary" href="${res.url}" download="${esc(name)}">${IC.pdf} Júklep alıw</a><button class="btn btn-ghost r-pdf">${IC.save} PDF-tiń birinshi betine qoyıw</button><span class="muted small">${res.w} × ${res.h} px · kamera házirgi kórinisten</span></div>`;
        $('.r-pdf', m).addEventListener('click', async () => {
          try { st.P.render = await urlToJpeg(res.url, 1600, 1000, 0.82); putProject(st.P); toast('Render PDF smetanıń birinshi betine qoyıldı'); closeModal(m); if (st.tab === 'smeta') renderPane(); } catch (e) { toast('Saqlanbadı', 'err'); }
        });
      }, 60);
    }
    $('.t-light', stage).addEventListener('click', () => { st.P.light = st.P.light === 'evening' ? 'day' : 'evening'; if (st.eng) st.eng.setLight(st.P.light); saveSoon(); syncTools(); });
    $('.t-stik', stage).addEventListener('click', () => { st.P.stikShow = st.P.stikShow === false; if (st.eng) st.eng.setStik(st.P.stikShow !== false); saveSoon(); syncTools(); if (!M.stikColor(room().variants[st.vi].stik)) toast('Bul variantta stik joq — «Dekor» bóliminde stik reńin saylań'); });
    let prevView = 'over';
    $('.t-360', stage).addEventListener('click', () => {
      if (!st.eng) return;
      prevView = st.eng.view === '360' ? 'over' : st.eng.view;
      stage.classList.add('full');
      $('.psm', stage).textContent = room().name + ' · ' + M.VARIANTS[st.vi];
      if (inHouse()) { stage.dataset.view = 'over'; st.eng.view = '360'; st.eng.setRoom(room(), st.vi, st.P.style); } else st.eng.setView('360');
    });
    $('.px', stage).addEventListener('click', () => { stage.classList.remove('full'); setView(prevView); });
    const onKey = (e) => { if (e.key === 'Escape' && stage.classList.contains('full')) $('.px', stage).click(); };
    document.addEventListener('keydown', onKey);

    /* ---- shep panel ---- */
    function renderPane() {
      const r = room();
      const T = M.TYPES[st.P.type] || { name: '' };
      const multi = st.P.rooms.length > 1;
      const sub = r.zone === 'devor' ? `Bos diywal, ${fmtNum(r.dims.L, 2)} × ${fmtNum(r.dims.H, 2)} m` : `${T.name}, ${r.name}, ${fmtNum(r.dims.L, 1)} × ${fmtNum(r.dims.W, 1)} m, shift ${fmtNum(r.dims.H, 2)} m`;
      const scrollTop = $('.pane-b', pane) ? $('.pane-b', pane).scrollTop : 0;
      pane.innerHTML = `<div class="pane-h">
          <a class="back" href="${st.P.type === 'devor' ? '#/home' : '#/new/' + esc(st.P.type)}">${IC.back} ${esc(T.name)} · zonanı almastırıw</a>
          <input class="pname" value="${esc(st.P.name)}" aria-label="Joybar atı" maxlength="80">
          <div class="psub">${esc(sub)}</div>
          ${multi || (st.P.type !== 'devor' && M.ZONES[st.P.type]) ? `<div class="rooms">${st.P.rooms.map((x, i) => `<button class="chip${i === st.ri ? ' on' : ''}" data-ri="${i}">${esc(x.name)}</button>`).join('')}<button class="chip add-room" aria-label="Bólme qosıw" title="Bólme qosıw">${IC.plus}${multi ? '' : ' Bólme qosıw'}</button></div>` : ''}
        </div>
        <div class="tabs" role="tablist">${[['olshem', '1. Ólshem'], ['dekor', '2. Dekor'], ['smeta', '3. Smeta']].map(([k, t]) => `<button data-t="${k}" class="${st.tab === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div class="pane-b">${st.tab === 'olshem' ? tabSize(r) : st.tab === 'dekor' ? tabDecor(r) : tabSmeta(r)}</div>
        <div class="pane-f"><button class="btn btn-ghost b-pdf">${IC.pdf} PDF smeta</button><button class="btn btn-primary b-share">${IC.link} Klientke jiberiw</button></div>`;
      $('.pane-b', pane).scrollTop = st.tab === st.lastTab ? scrollTop : 0;
      st.lastTab = st.tab;
      bindPane(r);
    }

    function tabSize(r) {
      const solo = r.zone === 'devor';
      const wopt = (sel, none) => (none ? [['none', 'Joq']] : []).concat(M.WALLS.map((w) => [w, M.WALL_NAME[w].replace(' diywal', '')])).map(([k, t]) => `<button class="chip${sel === k ? ' on' : ''}" data-k="${k}">${t}</button>`).join('');
      return `<div class="sec"><h4>Stil</h4><div class="chips styles">${Object.entries(M.STYLES).map(([k, s]) => `<button class="chip${st.P.style === k ? ' on' : ''}" data-s="${k}">${s.name}</button>`).join('')}</div></div>
        <div class="sec"><h4>Ólshemler, metr</h4>
          <div class="${solo ? 'grid2' : 'grid3'}">
            <div class="field"><label class="l" for="dL">${IC.len} ${solo ? 'Eni' : 'Uzınlıǵı'}</label><input class="f num dim" id="dL" data-k="L" type="number" inputmode="decimal" step="0.05" min="0.5" max="60" value="${r.dims.L}"></div>
            ${solo ? '' : `<div class="field"><label class="l" for="dW">${IC.wid} Eni</label><input class="f num dim" id="dW" data-k="W" type="number" inputmode="decimal" step="0.05" min="0.5" max="60" value="${r.dims.W}"></div>`}
            <div class="field"><label class="l" for="dH">${IC.hei} Biyikligi</label><input class="f num dim" id="dH" data-k="H" type="number" inputmode="decimal" step="0.05" min="1.5" max="10" value="${r.dims.H}"></div>
          </div>
          <p class="area-l">${solo ? 'Diywal maydanı' : 'Maydanı'}: <b class="area">${fmtA(solo ? r.dims.L * r.dims.H : r.dims.L * r.dims.W)}</b>${!solo && r.dims.L * r.dims.W > 100.5 ? ' · 100 m² den úlken bólmede mebel qoyılmaydı' : ''}</p>
        </div>
        <button class="btn btn-primary next" style="align-self:flex-start">Keyingi: dekor ${IC.right}</button>
        ${solo ? '' : `<details class="acc"${st.accOpen ? ' open' : ''}><summary>Qosımsha sazlawlar <small>tiykarǵı diywal, ayna, esik, mebel</small><span class="pl">+</span></summary><div class="acc-b">
          <div class="sec"><h4>Tiykarǵı diywal (TV, kerewet hám aktsent usı diywalda)</h4><div class="chips w-acc">${wopt(r.accent)}</div></div>
          <div class="sec"><h4>Ayna</h4><div class="chips w-win">${wopt(r.win.wall, true)}</div>
            ${r.win.wall !== 'none' ? `<div class="row"><span class="muted small">Ayna sanı</span><span class="stepper"><button class="wn-" aria-label="Azaytıw">−</button><span>${r.win.n}</span><button class="wn+" aria-label="Kóbeytiw">+</button></span></div>` : ''}</div>
          <div class="sec"><h4>Esik</h4><div class="chips w-door">${wopt(r.door.wall, true)}</div>
            ${r.door.wall !== 'none' ? `<label class="small muted">Diywaldaǵı ornı<input type="range" class="door-pos" min="0" max="1" step="0.01" value="${r.door.pos}"></label>` : ''}</div>
          <div class="row sb"><span><b>Mebel</b><br><small class="muted">Bólmeniń ólshemin sezdiriw ushın</small></span><label class="switch"><input type="checkbox" class="sw-furn" ${r.showFurn !== false && r.furn !== 'none' ? 'checked' : ''} ${r.furn === 'none' ? 'disabled' : ''}><span></span></label></div>
        </div></details>`}
        <p class="hint">Ólshem ózgergende 3D bólme hám smeta birden jańalanadı. Panel ólshemi: ${fmtNum(1220)} × ${fmtNum(2800)} mm (katalogta hár dekordıń óz ólshemi bar).</p>`;
    }

    function swStyle(p) { // panel yamasa boyaw súwreti
      const P = p && M.panel(p);
      if (!P) return '';
      return `background-image:url('${esc(P.tex)}');background-color:${esc(P.color)}`;
    }
    function segName(s, paint) { const P = s.p && M.panel(s.p); return P ? P.name : 'Boyaw'; }

    function tabDecor(r) {
      const V = r.variants[st.vi];
      const ops = M.openings(r);
      const walls = M.wallsOf(r);
      return `<div class="sec"><h4>${M.VARIANTS[st.vi]} variantı diywalları</h4><div class="walls">${walls.map((w) => {
          const spec = V.walls[w];
          const len = M.wallLen(r, w);
          const tags = [w === r.accent && r.zone !== 'devor' ? '<span class="badge gold">tiykarǵı</span>' : '', ops[w].some((o) => o.kind === 'window') ? '<span class="badge">ayna</span>' : '', ops[w].some((o) => o.kind === 'door') ? '<span class="badge">esik</span>' : ''].join(' ');
          const on = st.selW === w;
          return `<div class="wcard${on ? ' on' : ''}" data-w="${w}">
            <button class="whead"><span class="sw">${spec.segs.map((s) => `<i style="${s.p ? swStyle(s.p) : 'background:' + esc(spec.paint)}"></i>`).join('')}</span>
              <span class="t"><b>${M.WALL_NAME[w]} ${fmtM(len)}</b><small>${esc(spec.segs.map((s) => segName(s)).join(' + '))}</small></span>${tags}</button>
            ${on ? wallBody(r, w, spec, len) : ''}
          </div>`;
        }).join('')}</div></div>
        <p class="hint">Diywaldı dizimnen yamasa 3D kóriniste basıp saylań. Bir diywalda 2–4 túrli paneldi aralastırıwǵa boladı: «Bóliw» basıń.</p>
        <div class="sec"><h4>Stik — panellerdiń arasındaǵı profil</h4><div class="chips stiks">${Object.entries(M.STIK).map(([k, s]) => `<button class="chip${(V.stik || 'none') === k ? ' on' : ''}" data-k="${k}">${s.color ? `<i class="dot" style="background:${s.color}"></i>` : ''}${s.name}</button>`).join('')}
          <label class="chip${isHex(V.stik) ? ' on' : ''}"><input type="color" class="stik-c" value="${isHex(V.stik) ? V.stik : '#b08850'}" style="width:22px;height:22px;border:0;padding:0;background:none">Basqa reń</label></div></div>
        <button class="btn btn-primary next" style="align-self:flex-start">Keyingi: smeta ${IC.right}</button>`;
    }
    function wallBody(r, w, spec, len) {
      const srs = M.segRanges(r, w, spec);
      const si = clamp(st.selS, 0, srs.length - 1);
      st.selS = si;
      const cur = srs[si];
      const P = cur.p && M.panel(cur.p);
      const paints = ['#f2efe9', '#ebe5db', '#e3d9c9', '#d8d5cf', '#c9c1b5', '#a9a39a', '#5e5a55', '#2f2c2a'];
      return `<div class="wbody">
        <div class="segbar">${srs.map((s) => `<button data-s="${s.i}" class="${s.i === si ? 'on' : ''}${s.p ? '' : ' paint'}" style="flex:${(s.b - s.a).toFixed(3)};${s.p ? swStyle(s.p) : 'background:' + esc(spec.paint)}" title="${esc(segName(s))}, ${fmtM(s.b - s.a)}">${fmtNum(s.b - s.a, 2)}</button>`).join('')}</div>
        <div class="segtools">
          <button class="btn btn-ghost btn-sm s-split" ${srs.length >= 4 || cur.b - cur.a < 0.4 ? 'disabled' : ''}>${IC.split} Bóliw</button>
          <button class="btn btn-ghost btn-sm s-merge" ${srs.length < 2 ? 'disabled' : ''}>${IC.merge} Birlestiriw</button>
          ${srs.length > 1 ? `<label class="row small muted" style="gap:6px">Eni, m <input class="f num s-w" type="number" step="0.05" min="0.1" value="${(cur.b - cur.a).toFixed(2)}" style="width:86px;min-height:36px;padding:6px 8px"></label>` : ''}
        </div>
        <div class="cur"><span class="sw" style="${P ? swStyle(cur.p) : 'background:' + esc(spec.paint)}"></span>
          <span class="t"><b>${P ? esc(P.name) : 'Boyaw (panelsiz)'}</b><small>${P ? `${esc(P.groupName)} · ${fmtNum(P.w * 1000)} × ${fmtNum(P.h * 1000)} mm` : 'Diywal reńi tómende'}</small></span>
          <button class="btn btn-primary btn-sm s-pick">${P ? 'Almastırıw' : 'Panel saylaw'}</button></div>
        <div class="row" style="flex-wrap:wrap">${P ? `<button class="btn btn-ghost btn-sm s-paint">${IC.brush} Boyaw qılıw</button>` : ''}<button class="btn btn-ghost btn-sm s-all">${IC.copy} Barlıq diywalǵa</button></div>
        <div class="sec"><h4>Diywal reńi (panelsiz jerler)</h4><div class="paints">${paints.map((c) => `<button data-c="${c}" style="background:${c}" class="${spec.paint === c ? 'on' : ''}" aria-label="Reń ${c}"></button>`).join('')}<input type="color" class="p-c" value="${isHex(spec.paint) ? spec.paint : '#ebe5db'}" aria-label="Basqa reń"></div></div>
      </div>`;
    }

    function tabSmeta(r) {
      const c = calcNow();
      const multi = st.P.rooms.length > 1;
      const pr = C.prices || {};
      const showPrice = c.anyPrice;
      const rows = c.items.map((i) => {
        const P = i.panel;
        const where = i.walls.map((w) => (multi ? w.room + ': ' : '') + w.name + ' ' + fmtA(w.area)).join('; ');
        return `<tr><td><div class="pn"><span class="sw" style="${swStyle(P.id)}"></span><span><b>${esc(P.name)}</b><small>${P.code ? esc(P.code) + ' · ' : ''}${fmtNum(P.w * 1000)} × ${fmtNum(P.h * 1000)} mm${P.t ? ' · ' + P.t + ' mm' : ''}</small><small>${esc(where)}</small><small>${i.n} + ${i.zapas} zapas · Kesiw qaldıǵı ≈ ${fmtA(i.waste)}</small></span></div></td>
          <td class="r num">${i.count} dana</td><td class="r num">${fmtA(i.area)}</td>${showPrice ? `<td class="r num">${P.price ? fmtSum(P.price * i.count) : '—'}</td>` : ''}</tr>`;
      }).join('');
      const extra = [];
      if (c.stik) extra.push(`<tr><td><div class="pn"><span class="sw" style="background:${esc(M.stikColor(c.stik.color))}"></span><span><b>Stik (profil) — ${esc((M.STIK[c.stik.color] || { name: 'basqa reń' }).name)}</b><small>${c.stik.joints} jik · ${fmtNum(c.stik.meters, 1)} m · ${fmtNum(+C.stikLen || 2.8, 1)} m-den</small></span></div></td><td class="r num">${c.stik.pieces} dana</td><td class="r">—</td>${showPrice ? `<td class="r num">${pr.stik ? fmtSum(pr.stik * c.stik.pieces) : '—'}</td>` : ''}</tr>`);
      if (c.glue) extra.push(`<tr><td><div class="pn"><span class="sw" style="background:#cfc6b8"></span><span><b>Montaj jelimi (suyıq mıx)</b><small>≈ ${fmtNum(1 / (+C.gluePerSheet || 0.5), 0)} panelge 1 dana</small></span></div></td><td class="r num">${c.glue} dana</td><td class="r">—</td>${showPrice ? `<td class="r num">${pr.glue ? fmtSum(pr.glue * c.glue) : '—'}</td>` : ''}</tr>`);
      const all = [0, 1, 2].map((v) => M.calc(st.P, v));
      return `<div class="sec"><h4>Óz renderińiz (PDF ushın)</h4>
          <div class="render-up">${st.P.render ? `<img src="${esc(st.P.render)}" alt="Render">` : ''}<span class="row" style="flex-wrap:wrap"><label class="btn btn-ghost btn-sm">${IC.upload} Render súwretin júklew<input type="file" accept="image/*" class="r-up" hidden></label>${st.P.render ? `<button class="btn btn-danger btn-sm r-del">${IC.trash}</button>` : ''}</span></div>
          <p class="note">3ds Max, Corona, D5 yamasa basqa programmada islegen renderińizdi júkleń — PDF smetanıń birinshi betine shıǵadı.</p></div>
        <div class="sec"><h4>${M.VARIANTS[st.vi]} variantı smetası${multi ? ' · barlıq bólmeler' : ''}</h4>
          ${c.items.length ? `<table class="tbl"><thead><tr><th>Atı</th><th class="r">Sanı</th><th class="r">Maydanı</th>${showPrice ? '<th class="r">Baxası</th>' : ''}</tr></thead><tbody>${rows}${extra.join('')}
          <tr class="tot"><td>Jámi</td><td class="r num">${c.panelsN + c.reykaN} dana</td><td class="r num">${fmtA(c.area)}</td>${showPrice ? `<td class="r num">${fmtSum(c.sum)}${c.priced ? '' : '*'}</td>` : ''}</tr></tbody></table>
          <p class="note">Zapas: +${Math.round((C.zapas == null ? 0.1 : C.zapas) * 100)}% (keminde 1 dana).${showPrice && !c.priced ? ' * Baxası belgisiz pozíciyalar qosılmaǵan.' : ''}${pr.montaj ? ` Ornatıw: ${fmtSum(pr.montaj)} / m² qosılǵan.` : ''}</p>
          <p class="note">Esap: diywal panel enine bólinedi, ayna hám esik alıp taslanadı; jińishke bólekler hám qaldıqlar bir dekordaǵı diywallar arasında bir panelden kesiledi.</p>` : '<p class="hint">Bul variantta panel joq — «Dekor» bóliminde diywalǵa panel saylań.</p>'}
        </div>
        ${c.items.length ? `<div class="sec"><h4>${multi ? 'Bólmeler hám diywallar boyınsha' : 'Diywallar boyınsha smeta'}</h4>${c.rooms.map((rc) => rc.perWall.filter((w) => w.items.length).map((w) => `<div class="wsm"><b>${multi ? esc(rc.room.name) + ' · ' : ''}${w.name} ${fmtNum(w.len, 2)} × ${fmtNum(w.H, 2)} m · ${fmtA(w.area)}</b>${w.items.map((it) => `<div class="rr"><span>${esc(M.panel(it.p).name)}</span><span class="num">${it.count} dana</span></div>`).join('')}</div>`).join('')).join('')}
          <p class="note">Hár diywal bólek esaplanǵan. Joqarıdaǵı ulıwma smetada qaldıqlar diywallar arasında paydalanıladı — sonlıqtan ulıwma san qosındıdan kem bolıwı múmkin.</p></div>
        <details class="more"><summary>Panel baǵanaları <small>hár diywalda qalay kesiledi</small></summary><div>${colsSVG(c)}</div></details>
        <details class="more"><summary>Raskroy sxeması <small>panellerdiń jaylasıwı</small></summary><div>${packSVG(c)}</div></details>` : ''}
        <div class="sec"><h4>Úsh variant</h4><table class="tbl cmp"><thead><tr><th></th>${M.VARIANTS.map((v, i) => `<th class="r${i === st.vi ? ' on' : ''}">${v}</th>`).join('')}</tr></thead><tbody>
          <tr><td>Panel</td>${all.map((x, i) => `<td class="r num${i === st.vi ? ' on' : ''}">${x.panelsN}</td>`).join('')}</tr>
          <tr><td>Reyka</td>${all.map((x, i) => `<td class="r num${i === st.vi ? ' on' : ''}">${x.reykaN}</td>`).join('')}</tr>
          <tr><td>Maydanı, m²</td>${all.map((x, i) => `<td class="r num${i === st.vi ? ' on' : ''}">${fmtNum(x.area, 1)}</td>`).join('')}</tr>
          ${all.some((x) => x.anyPrice) ? `<tr><td>Baxası</td>${all.map((x, i) => `<td class="r num${i === st.vi ? ' on' : ''}">${x.sum ? fmtNum(x.sum / 1e6, 1) + ' mln' : '—'}</td>`).join('')}</tr>` : ''}
        </tbody></table></div>
        ${zoneSamples(r)}`;
    }
    function zoneSamples(r) {
      if (r.zone === 'devor') return '';
      const c = zcat(st.P.type, r.zone);
      const mine = myDesigns().filter((d) => d.cat === c).slice(0, 4);
      const ours = M.DESIGNS.filter((d) => zcat(d.type, d.zone) === c).slice(0, 6 - mine.length);
      if (!mine.length && !ours.length) return '';
      return `<div class="sec samples"><h4>Bul zona ushın úlgiler</h4><div class="dgrid sm">${mine.map(myCard).join('')}${ours.map(dCard).join('')}</div><a class="small" href="#/dizaynlar/${c}">Barlıq úlgiler ${IC.right}</a></div>`;
    }

    function bindPane(r) {
      $('.pname', pane).addEventListener('input', (e) => { st.P.name = e.target.value.slice(0, 80) || 'Joybar'; saveSoon(); });
      $$('.tabs button', pane).forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.t; if (st.tab !== 'dekor') { st.selW = null; if (st.eng) st.eng.highlight(null); } renderPane(); }));
      $$('.rooms [data-ri]', pane).forEach((b) => b.addEventListener('click', () => { st.ri = +b.dataset.ri; st.selW = null; if (st.eng) st.eng.highlight(null); if (inHouse()) { setView('over'); changed({ d3: false }); return; } changed(); if (st.eng) st.eng.setRoom(room(), st.vi, st.P.style); }));
      const ar = $('.add-room', pane);
      if (ar) ar.addEventListener('click', () => addRoomModal());
      $('.b-pdf', pane).addEventListener('click', () => makePDF());
      $('.b-share', pane).addEventListener('click', () => shareModal(st.P, st.eng));
      $$('.next', pane).forEach((b) => b.addEventListener('click', () => { st.tab = st.tab === 'olshem' ? 'dekor' : 'smeta'; if (st.tab === 'dekor' && !st.selW) { st.selW = r.accent || 'back'; st.selS = 0; if (st.eng) st.eng.highlight(st.selW); } renderPane(); }));
      if (st.tab === 'olshem') bindSize(r);
      if (st.tab === 'dekor') bindDecor(r);
      if (st.tab === 'smeta') bindSmeta(r);
    }

    function regen(r, force) {
      if (force || !r.custom) { r.variants = M.makeVariants(r, st.P.style); r.custom = false; }
    }

    function bindSize(r) {
      $$('.styles .chip', pane).forEach((b) => b.addEventListener('click', () => {
        st.P.style = b.dataset.s;
        st.P.rooms.forEach((x) => regen(x, true));
        toast('Stil: ' + M.STYLES[st.P.style].name + ' — úsh variant jańalandı');
        changed();
      }));
      const upd = debounce(() => {
        let bad = false;
        $$('.dim', pane).forEach((inp) => {
          const k = inp.dataset.k;
          let v = parseFloat(String(inp.value).replace(',', '.'));
          if (!isFinite(v)) { bad = true; return; }
          const lim = k === 'H' ? [1.5, 10] : [0.5, 60];
          const nv = clamp(Math.round(v * 100) / 100, lim[0], lim[1]);
          if (nv !== v) bad = true;
          if (r.dims[k] !== nv) delete r.fi;
          r.dims[k] = nv;
        });
        if (r.zone !== 'devor' && r.dims.L * r.dims.W > 800) { r.dims.W = Math.floor((800 / r.dims.L) * 100) / 100; bad = true; }
        if (r.win.wall !== 'none') r.win.n = clamp(r.win.n, 1, Math.max(1, Math.floor((M.wallLen(r, r.win.wall) - 0.3) / 1.6)));
        const a = $('.area', pane);
        if (a) a.textContent = fmtA(r.zone === 'devor' ? r.dims.L * r.dims.H : r.dims.L * r.dims.W);
        $('.psub', pane).textContent = r.zone === 'devor' ? `Bos diywal, ${fmtNum(r.dims.L, 2)} × ${fmtNum(r.dims.H, 2)} m` : `${M.TYPES[st.P.type].name}, ${r.name}, ${fmtNum(r.dims.L, 1)} × ${fmtNum(r.dims.W, 1)} m, shift ${fmtNum(r.dims.H, 2)} m`;
        changed({ pane: false });
        if (bad) toast('Shek: diywal 0,5–60 m, biyiklik 1,5–10 m, maydan 800 m² ge shekem');
      }, 350);
      $$('.dim', pane).forEach((inp) => { inp.addEventListener('input', upd); inp.addEventListener('change', () => { upd(); setTimeout(() => renderPane(), 420); }); });
      const acc = $('.acc', pane);
      if (acc) acc.addEventListener('toggle', () => (st.accOpen = acc.open));
      $$('.w-acc .chip', pane).forEach((b) => b.addEventListener('click', () => { r.accent = b.dataset.k; delete r.fi; regen(r); changed(); }));
      $$('.w-win .chip', pane).forEach((b) => b.addEventListener('click', () => { r.win.wall = b.dataset.k; delete r.fi; if (r.win.wall !== 'none') r.win.n = Math.max(1, r.win.n || M.winAuto(M.wallLen(r, r.win.wall))); if (r.win.wall === r.door.wall && r.win.wall !== 'none') toast('Ayna hám esik bir diywalda — aynalar esikten bos jerge qoyıladı'); regen(r); changed(); }));
      $$('.w-door .chip', pane).forEach((b) => b.addEventListener('click', () => { r.door.wall = b.dataset.k; delete r.fi; regen(r); changed(); }));
      const wm = $('.wn-', pane), wp = $('.wn\\+', pane);
      if (wm) wm.addEventListener('click', () => { r.win.n = Math.max(1, r.win.n - 1); changed(); });
      if (wp) wp.addEventListener('click', () => { r.win.n = Math.min(16, r.win.n + 1); changed(); });
      const dp = $('.door-pos', pane);
      if (dp) dp.addEventListener('input', () => { r.door.pos = +dp.value; changed({ pane: false }); });
      const sf = $('.sw-furn', pane);
      if (sf) sf.addEventListener('change', () => { r.showFurn = sf.checked; changed({ pane: false }); syncTools(); });
    }

    function bindDecor(r) {
      const V = r.variants[st.vi];
      const touch = () => { r.custom = true; changed(); };
      $$('.wcard', pane).forEach((card) => {
        const w = card.dataset.w;
        $('.whead', card).addEventListener('click', () => { st.selW = st.selW === w ? null : w; st.selS = 0; if (st.eng) st.eng.highlight(st.selW); renderPane(); });
        if (st.selW !== w) return;
        const spec = V.walls[w];
        const len = M.wallLen(r, w);
        $$('.segbar button', card).forEach((b) => b.addEventListener('click', () => { st.selS = +b.dataset.s; renderPane(); }));
        const sp = $('.s-split', card);
        if (sp) sp.addEventListener('click', () => { const s = spec.segs[st.selS]; const h = s.f / 2; spec.segs.splice(st.selS, 1, { f: h, p: s.p }, { f: h, p: s.p }); st.selS++; touch(); });
        const mg = $('.s-merge', card);
        if (mg) mg.addEventListener('click', () => { const i = st.selS < spec.segs.length - 1 ? st.selS : st.selS - 1; const a = spec.segs[i], b = spec.segs[i + 1]; spec.segs.splice(i, 2, { f: a.f + b.f, p: a.p || b.p }); st.selS = i; touch(); });
        const sw = $('.s-w', card);
        if (sw) sw.addEventListener('change', () => {
          const tot = spec.segs.reduce((s, x) => s + x.f, 0);
          const i = st.selS, j = i < spec.segs.length - 1 ? i + 1 : i - 1;
          const cur = spec.segs[i].f / tot * len, nb = spec.segs[j].f / tot * len;
          const want = clamp(parseFloat(String(sw.value).replace(',', '.')) || cur, 0.1, cur + nb - 0.1);
          spec.segs[i].f = want / len * tot; spec.segs[j].f = (cur + nb - want) / len * tot;
          touch();
        });
        $('.s-pick', card).addEventListener('click', () => pickerModal((pid) => { spec.segs[st.selS].p = pid; touch(); }, spec.segs[st.selS].p, `${M.WALL_NAME[w]}${spec.segs.length > 1 ? ', ' + (st.selS + 1) + '-bólek' : ''}`));
        const pt = $('.s-paint', card);
        if (pt) pt.addEventListener('click', () => { spec.segs[st.selS].p = null; touch(); });
        $('.s-all', card).addEventListener('click', () => {
          const src = JSON.stringify(spec.segs);
          M.wallsOf(r).forEach((x) => { const t = M.wallLen(r, x); V.walls[x].segs = JSON.parse(src); if (t < 1.5 && V.walls[x].segs.length > 1) V.walls[x].segs = [{ f: 1, p: spec.segs.find((s) => s.p) ? spec.segs.find((s) => s.p).p : null }]; });
          toast('Barlıq diywalǵa qollanıldı');
          touch();
        });
        $$('.paints button', card).forEach((b) => b.addEventListener('click', () => { spec.paint = b.dataset.c; touch(); }));
        const pc = $('.p-c', card);
        if (pc) pc.addEventListener('change', () => { spec.paint = pc.value; touch(); });
      });
      $$('.stiks .chip[data-k]', pane).forEach((b) => b.addEventListener('click', () => { V.stik = b.dataset.k; r.custom = true; st.P.rooms.forEach((x) => { if (x.variants[st.vi]) x.variants[st.vi].stik = V.stik; }); changed(); }));
      const sc = $('.stik-c', pane);
      if (sc) sc.addEventListener('change', () => { V.stik = sc.value; st.P.rooms.forEach((x) => { if (x.variants[st.vi]) x.variants[st.vi].stik = V.stik; }); r.custom = true; changed(); });
    }

    function bindSmeta() {
      bindDesignCards(pane);
      const up = $('.r-up', pane);
      if (up) up.addEventListener('change', async () => {
        const f = up.files[0];
        if (!f) return;
        try { st.P.render = await fileToJpeg(f, 1600, 1000, 0.82, false); putProject(st.P); renderPane(); toast('Render PDF-tiń birinshi betine qoyıladı'); } catch (e) { toast('Súwretti oqıp bolmadı', 'err'); }
      });
      const rd = $('.r-del', pane);
      if (rd) rd.addEventListener('click', () => { delete st.P.render; putProject(st.P); renderPane(); });
    }

    function addRoomModal() {
      const zs = M.ZONES[st.P.type].filter((z) => !z.rooms);
      const m = modal('Bólme qosıw', `<div class="zones">${zs.map((z) => `<button class="zone" data-z="${z.id}"><span><b>${esc(z.name)}</b><small>${fmtNum(z.L, 1)} × ${fmtNum(z.W, 1)} m</small></span>${IC.plus}</button>`).join('')}</div>
        ${st.P.rooms.length > 1 ? `<button class="btn btn-danger del-room">${IC.trash} «${esc(room().name)}» bólmesin óshiriw</button>` : ''}`);
      $$('.zone', m).forEach((b) => b.addEventListener('click', () => { const nr = M.newRoom(st.P.type, b.dataset.z, st.P.style); st.P.rooms.push(nr); st.ri = st.P.rooms.length - 1; closeModal(m); changed(); toast(st.P.rooms.length === 2 ? 'Bólme qosıldı — «Pútkil úy» túymesi menen hámmesin bir planda kóriń' : 'Bólme qosıldı'); if (st.eng && !inHouse()) st.eng.setRoom(room(), st.vi, st.P.style); }));
      const dr = $('.del-room', m);
      if (dr) dr.addEventListener('click', () => { st.P.rooms.splice(st.ri, 1); st.ri = 0; closeModal(m); changed(); if (st.eng && !inHouse()) st.eng.setRoom(room(), st.vi, st.P.style); });
    }

    async function makePDF() {
      if (!st.eng && !st.no3d) return toast('3D ele tayar emes');
      const btn = $('.b-pdf', pane);
      btn.disabled = true;
      btn.innerHTML = 'PDF tayarlanıp atır…';
      try {
        await needPDF();
        givePDF(await window.NeoPDF.make({ P: st.P, vi: st.vi, ri: st.ri, eng: st.eng, profile: profile(), cfg: C, out: 'blob' }));
      } catch (e) { console.error(e); toast('PDF tayarlanbadı: ' + (e.message || e), 'err'); }
      if (document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = IC.pdf + ' PDF smeta'; }
    }

    renderTabs();
    renderPane();
    cleanup = () => {
      document.removeEventListener('keydown', onKey);
      if (st.eng) {
        try { st.eng.setView('over'); st.P.thumb = st.eng.snapshot(480, 300, 'over'); } catch (e) { /* súwretsiz */ }
        putProject(st.P);
        st.eng.dispose();
      } else putProject(st.P);
    };
  }

  /* ================= panel saylaw ================= */
  function pickerModal(onPick, cur, title) {
    const groups = M.GROUPS.concat(customPanels().length ? [{ id: 'custom', name: 'Meniń panellerim', items: customPanels() }] : []);
    let g = 'all', q = '';
    const m = modal('Panel saylaw' + (title ? ' — ' + title : ''), `<div class="picker"><div class="row" style="flex-wrap:wrap;gap:8px"><input class="f pq" type="search" placeholder="Izlew: mramor, emen, reyka…" style="flex:1;min-width:180px"></div>
      <div class="chips scroll pg" style="margin-top:10px"></div><div class="pgrid" style="margin-top:12px"></div></div>`, 'wide');
    const draw = () => {
      $('.pg', m).innerHTML = [['all', 'Hámmesi']].concat(groups.map((x) => [x.id, x.name])).map(([k, t]) => `<button class="chip${g === k ? ' on' : ''}" data-g="${k}">${esc(t)}</button>`).join('');
      $$('.pg .chip', m).forEach((b) => b.addEventListener('click', () => { g = b.dataset.g; draw(); }));
      const items = groups.filter((x) => g === 'all' || x.id === g).flatMap((x) => x.items.map((it) => M.panel(it.id))).filter((P) => P && (!q || (P.name + ' ' + P.groupName + ' ' + (P.code || '')).toLowerCase().includes(q)));
      $('.pgrid', m).innerHTML = items.map((P) => pCard(P, P.id === cur)).join('') || '<p class="muted">Tabılmadı</p>';
      $$('.pgrid .pcard', m).forEach((b) => b.addEventListener('click', () => { onPick(b.dataset.id); closeModal(m); }));
    };
    $('.pq', m).addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
    draw();
  }
  function pCard(P, on) {
    return `<button class="pcard${on ? ' on' : ''}" data-id="${esc(P.id)}"><span class="im${P.kind === 'reyka' ? ' reyka' : ''}" style="background-image:url('${esc(P.tex)}');background-color:${esc(P.color)}">${P.kind === 'reyka' ? '<span class="k">REYKA</span>' : ''}</span>
      <span class="bd"><b>${esc(P.name)}</b><small>${fmtNum(P.w * 1000)} × ${fmtNum(P.h * 1000)} mm</small></span></button>`;
  }

  /* ================= modal ================= */
  function modal(title, html, cls) {
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="mbox ${cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="mh"><h2>${esc(title)}</h2><button class="btn btn-icon mx" aria-label="Jabıw">${IC.x}</button></div><div class="mb">${html}</div></div>`;
    document.body.appendChild(m);
    $('.mx', m).addEventListener('click', () => closeModal(m));
    m.addEventListener('click', (e) => { if (e.target === m) closeModal(m); });
    const k = (e) => { if (e.key === 'Escape') closeModal(m); };
    document.addEventListener('keydown', k);
    m._k = k;
    return m;
  }
  function closeModal(m) { document.removeEventListener('keydown', m._k); m.remove(); }

  /* PDF-ti beriw: kompyuterde birden júklenedi; telefonda (iPhone, Telegram ishindegi brauzer) avtomat júklew kóbinese islemeydi —
     sonlıqtan oyna shıǵadı: júklep alıw, ashıw hám Telegram/WhatsApp-qa jiberiw */
  const touchDev = () => window.matchMedia('(pointer: coarse)').matches || /iPhone|iPad|Android/i.test(navigator.userAgent);
  function givePDF(res) {
    if (!res || !res.blob) return;
    const url = URL.createObjectURL(res.blob);
    if (!touchDev()) {
      const a = Object.assign(document.createElement('a'), { href: url, download: res.name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast('PDF júklendi');
      return;
    }
    let file = null;
    try { file = new File([res.blob], res.name, { type: 'application/pdf' }); } catch (e) { /* eski brauzer */ }
    const canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
    const m = modal('PDF smeta tayar', `<p class="muted small" style="margin:0 0 14px">${esc(res.name)} · ${fmtNum(res.blob.size / 1024)} KB</p>
      <div class="col" style="display:grid;gap:10px">
        ${canShare ? `<button class="btn btn-primary p-share">${IC.tg} Jiberiw: Telegram, WhatsApp…</button>` : ''}
        <a class="btn ${canShare ? 'btn-ghost' : 'btn-primary'} p-dl" href="${url}" download="${esc(res.name)}">${IC.pdf} Telefonǵa júklep alıw</a>
        <a class="btn btn-ghost p-open" href="${url}" target="_blank" rel="noopener">${IC.view} Ashıp kóriw</a>
      </div>
      <p class="note">Júklenbese «Ashıp kóriw» basıń, keyin brauzerdiń «Bólisiw» túymesinen saqlań.</p>`);
    const sh = $('.p-share', m);
    if (sh) sh.addEventListener('click', async () => { try { await navigator.share({ files: [file], title: res.name }); closeModal(m); } catch (e) { if (e && e.name !== 'AbortError') toast('Jiberilmedi — «Júklep alıw» basıń', 'err'); } });
    const obs = new MutationObserver(() => { if (!document.body.contains(m)) { obs.disconnect(); setTimeout(() => URL.revokeObjectURL(url), 60000); } });
    obs.observe(document.body, { childList: true });
  }

  /* ================= ✨ AI render =================
     3D súwretti AI haqıyqıy fotoǵa uqsatıp qayta sızadı: bólme, kamera, panel hám mebel orınları saqlanadı.
     Ádette kalitsiz isleydi — Puter.js (bepul AI xızmeti; hár paydalanıwshı óz Puter akkauntı menen, ayına bepul limit).
     Qálese óz Google AI kalitin qoyadı: ol tek usı brauzerde saqlanadı — kodta hám serverde joq. */
  const AI = Object.assign({ model: '', dailyLimit: 30, puterModel: 'gemini-3.1-flash-image', puterQuality: '1K' }, C.ai || {});
  const AI_API = 'https://generativelanguage.googleapis.com/v1beta/';
  const aiSt = () => load(K.ai, {});
  const aiKey = () => String(aiSt().key || '').trim();
  const aiSetKey = (k) => store(K.ai, Object.assign(aiSt(), { key: String(k || '').trim().slice(0, 200) }));
  const today = () => new Date().toISOString().slice(0, 10);
  const aiLeft = () => { const n = aiSt().n || {}; return Math.max(0, (+AI.dailyLimit || 30) - (n.d === today() ? +n.c || 0 : 0)); };
  const aiUse = () => { const a = aiSt(), n = a.n && a.n.d === today() ? a.n : { d: today(), c: 0 }; n.c++; a.n = n; store(K.ai, a); };
  let aiModel = '';
  function aiError(status, j) {
    const msg = String((j && j.error && j.error.message) || '');
    const e = new Error(
      /api key not valid|api_key_invalid|invalid api key/i.test(msg) || status === 401 ? 'Kalit qáte — Google AI Studio-dan kalitti qaytadan kóshirip qoyıń.'
        : status === 403 ? 'Bul kalitke ruqsat joq (Google AI Studio-da «Generative Language API» qosılmaǵan bolıwı múmkin).'
          : status === 429 || /quota|billing|exceeded/i.test(msg) ? 'Google limiti tawsıldı yamasa tólem qosılmaǵan. Google AI Studio-da tólem (billing) sazlawın tekseriń yamasa keyinirek urınıń.'
            : /location|region|not supported in your/i.test(msg) ? 'Google bul elde AI súwret xızmetin bermeydi (region sheklewi).'
              : (status >= 500 ? 'Google serveri juwap bermedi — bir azdan soń qayta urınıń.' : 'AI render shıqpadı') + (msg ? ': ' + msg.slice(0, 160) : ''));
    e.key = /api key|api_key|401/i.test(msg) || status === 401;
    e.status = status;
    return e;
  }
  async function aiPickModel(key) {
    if (AI.model) return AI.model;
    if (aiModel) return aiModel;
    const r = await fetch(AI_API + 'models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw aiError(r.status, j);
    const list = (j.models || []).filter((m) => /image/i.test(m.name) && !/imagen|embed/i.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace(/^models\//, ''));
    const pref = ['gemini-2.5-flash-image', 'gemini-3-pro-image-preview', 'gemini-2.5-flash-image-preview'];
    aiModel = pref.find((x) => list.includes(x)) || list.find((x) => /flash/.test(x)) || list[0] || 'gemini-2.5-flash-image';
    return aiModel;
  }
  const AR = [['16:9', 16 / 9], ['3:2', 1.5], ['4:3', 4 / 3], ['1:1', 1], ['3:4', 0.75], ['9:16', 9 / 16]];
  function aiPrompt(o) {
    const what = o.house ? 'a cutaway 3D overview (dollhouse view, no ceiling) of an apartment with several rooms' : 'an interior room';
    return [
      `This image is a simple 3D visualization of ${what}. Re-draw it as a photorealistic professional interior photograph.`,
      'Keep EXACTLY the same camera angle, room shape, proportions, windows, door and furniture positions and shapes.',
      'Most important: keep the decorative wall panels on the walls exactly as they are — the same colors, wood grain, marble veins, vertical slat (fluted) pattern, panel widths, joint lines and metal profiles. Do not repaint or redesign the walls.',
      'Improve only realism: natural materials, fabric and wood textures, soft realistic shadows, global illumination, reflections, realistic floor, curtains, small decor details.',
      o.evening ? 'Lighting: cosy evening, warm LED cove light along the ceiling, lamps switched on.' : 'Lighting: bright natural daylight from the window.',
      o.alt ? 'Make a different variation of decor accessories and photo styling than a typical render, but keep walls, panels and furniture layout unchanged.' : '',
      'No people, no text, no watermark, no logo.'
    ].filter(Boolean).join(' ');
  }
  // Puter.js: kalitsiz AI (birinshi ret kishi oynada akkaunt ózi ashıladı)
  const PUTER_JS = 'https://js.puter.com/v2/';
  let puterP = null;
  function puterLoad() {
    if (window.puter && window.puter.ai) return Promise.resolve(window.puter);
    if (!puterP) {
      puterP = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = PUTER_JS; s.async = true;
        s.onload = () => (window.puter && window.puter.ai ? res(window.puter) : rej(new Error('AI xızmeti júklenbedi')));
        s.onerror = () => rej(new Error('AI xızmeti júklenbedi — internetti tekserip, qayta urınıń.'));
        document.head.appendChild(s);
      }).catch((e) => { puterP = null; throw e; });
    }
    return puterP;
  }
  const puterIn = () => { try { return !!(window.puter && window.puter.auth.isSignedIn()); } catch (e) { return false; } };
  function puterError(e) {
    // Puter qátesi hár túrli kórinisde keledi: {error:'kod', msg}, {message, code}, {error:{...}} yamasa Error
    const o = e && typeof e.error === 'object' && e.error ? e.error : (e || {});
    const msg = String((typeof e === 'string' ? e : o.message || o.msg || (e && (e.message || e.msg))) || '');
    let raw = ''; try { raw = JSON.stringify(e) || ''; } catch (x) { /* */ }
    const all = (raw + ' ' + msg + ' ' + (e && e.status ? e.status : '')).toLowerCase();
    const err = new Error(
      /insufficient_funds|402|funds|balance|allowance|upgrade/.test(all) ? 'Bul ayǵa bepul AI limiti tawsıldı. Puter akkauntın tolıqtırıń yamasa «Óz Google kalitim» arqalı islep kóriń.'
        : /popup_blocked/.test(all) ? 'Kishi oyna ashılmadı — brauzerde pop-up oynalarǵa ruqsat beriń hám túymeni qayta basıń.'
          : /auth_window_closed/.test(all) ? 'Kiriw oynası jabılıp qaldı — túymeni qayta basıń.'
            : /verification_required/.test(all) ? 'AI xızmeti tastıyıqlaw soradı — ashılǵan oynada tastıyıqlap, qayta basıń.'
              : /moderation|flagged/.test(all) ? 'AI bul súwretti sızbadı — «Qayta urınıw» basıń.'
                : /upstream|timeout|unavailable|5\d\d/.test(all) ? 'AI serveri juwap bermedi — bir azdan soń qayta urınıń.'
                  : 'AI render shıqpadı' + (msg ? ': ' + msg.slice(0, 160) : ' — qayta urınıń.'));
    err.detail = (raw && raw !== '{}' ? raw : msg).replace(/\s+/g, ' ').slice(0, 220);
    err.auth = /auth_window_closed|popup_blocked|not_signed|unauthorized|401/.test(all);
    err.funds = /insufficient_funds|402|funds|allowance/.test(all);
    return err;
  }
  async function toDataUrl(src) {
    if (/^data:/.test(src)) return src;
    const b = await (await fetch(src)).blob();
    return await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
  }
  async function puterGenerate(jpeg, o) {
    if (aiLeft() <= 0) throw new Error(`Búgingi limit tawsıldı (${AI.dailyLimit} súwret). Erteń qayta urınıń.`);
    const pt = await puterLoad();
    const req = (m) => pt.ai.txt2img(Object.assign({ prompt: aiPrompt(o), input_image: jpeg, input_image_mime_type: 'image/jpeg', ratio: { w: 16, h: 9 } }, m));
    let img;
    try {
      img = await req({ model: AI.puterModel, quality: AI.puterQuality });
    } catch (e) {
      // model atı ózgergen bolsa — standart Gemini modeli menen qayta
      if (/model|quality|bad_request/i.test(JSON.stringify((e && (e.error || e)) || '')) && !/funds|moderation|flagged/i.test(JSON.stringify(e || ''))) {
        try { img = await req({ provider: 'gemini' }); } catch (e2) { throw puterError(e2); }
      } else throw puterError(e);
    }
    const src = img && (img.src || (typeof img === 'string' ? img : ''));
    if (!src) throw new Error('AI súwret qaytarmadı — qayta urınıń.');
    aiUse();
    try { return await toDataUrl(src); } catch (e) { return src; }
  }
  async function aiGenerate(jpeg, o) {
    const key = aiKey();
    if (!key) { const e = new Error('AI render ushın kalit kerek'); e.key = true; throw e; }
    if (aiLeft() <= 0) throw new Error(`Búgingi limit tawsıldı (${AI.dailyLimit} súwret). Erteń qayta urınıń.`);
    const model = await aiPickModel(key);
    const ar = AR.reduce((b, x) => (Math.abs(Math.log(x[1] / o.ratio)) < Math.abs(Math.log(b[1] / o.ratio)) ? x : b))[0];
    const body = (withAr) => JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: aiPrompt(o) }, { inline_data: { mime_type: 'image/jpeg', data: jpeg.split(',')[1] } }] }],
      generationConfig: Object.assign({ responseModalities: ['IMAGE', 'TEXT'], temperature: o.alt ? 1 : 0.5 }, withAr ? { imageConfig: { aspectRatio: ar } } : {})
    });
    const call = (withAr) => fetch(`${AI_API}models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: body(withAr) });
    let r = await call(true);
    let j = await r.json().catch(() => ({}));
    if (r.status === 400 && /imageConfig|aspect/i.test(JSON.stringify(j))) { r = await call(false); j = await r.json().catch(() => ({})); }
    if (!r.ok) throw aiError(r.status, j);
    const c = (j.candidates || [])[0] || {};
    const im = ((c.content || {}).parts || []).map((x) => x.inlineData || x.inline_data).find((d) => d && d.data);
    if (!im) throw new Error(c.finishReason && c.finishReason !== 'STOP' ? `AI súwret bermedi (${c.finishReason}). «Taǵı bir variant» basıń.` : 'AI súwret qaytarmadı — qayta urınıń.');
    aiUse();
    return `data:${im.mimeType || im.mime_type || 'image/png'};base64,${im.data}`;
  }
  // aldın / keyin: sızıqtı jılıstırıp salıstırıw
  function cmpBind(box) {
    const set = (p) => { p = clamp(p, 0, 100); box.style.setProperty('--p', p + '%'); box.setAttribute('aria-valuenow', Math.round(p)); };
    let on = false;
    const at = (e) => { const r = box.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    box.addEventListener('pointerdown', (e) => { on = true; try { box.setPointerCapture(e.pointerId); } catch (er) { /* */ } at(e); });
    box.addEventListener('pointermove', (e) => { if (on) at(e); });
    box.addEventListener('pointerup', () => (on = false));
    box.addEventListener('pointercancel', () => (on = false));
    box.addEventListener('keydown', (e) => { const p = parseFloat(box.style.getPropertyValue('--p')) || 50; if (e.key === 'ArrowLeft') set(p - 5); if (e.key === 'ArrowRight') set(p + 5); });
  }
  const KEY_LINK = 'https://aistudio.google.com/apikey';
  const keyForm = (cls) => `<div class="aikey ${cls || ''}"><p><b>Óz Google AI kalitińiz (májbúriy emes).</b> Kalitsiz de isleydi. Kalit qoysańız, súwretler tuwrıdan-tuwrı Google arqalı sızıladı. Kalit tek usı qurılmada saqlanadı.</p>
    <ol><li><a href="${KEY_LINK}" target="_blank" rel="noopener">aistudio.google.com/apikey</a> saytına Google akkauntı menen kiriń hám <b>«Create API key»</b> basıń.</li><li>Kalitti kóshirip, tómenge qoyıń.</li></ol>
    <div class="row"><input class="f ak mask" type="text" name="neo-ai-k" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore placeholder="AIza…" aria-label="Google AI kaliti"><button class="btn btn-primary ak-s">${IC.check} Saqlaw</button></div>
    <p class="note">Google hár súwret ushın tólem alıwı múmkin — bahası hám limitleri Google AI Studio-da kórsetiledi.</p></div>`;

  // 3D ústindegi variant tabları qanshelli orın aladı (pútkil úy kórinisi sonıń astına sıyǵızıladı)
  const safeTop = (stage) => () => {
    const v = $('.vtabs', stage), h = $('.v3d', stage);
    if (!v || !h) return 0;
    const r = v.getBoundingClientRect();
    return r.height ? r.bottom - h.getBoundingClientRect().top + 8 : 0;
  };

  /* WebGL toqtap qalsa (telefonda yad tolǵanda) — xabar hám qayta ashıw túymesi */
  function glLost(stage, on) {
    let o = $('.glost', stage);
    if (!on) { if (o) o.remove(); return; }
    if (o) return;
    o = document.createElement('div');
    o.className = 'loading glost';
    o.innerHTML = `<span>3D toqtap qaldı — qurılmanıń yadı tolǵan bolıwı múmkin.</span><button class="btn btn-primary btn-sm">Qayta ashıw</button>`;
    stage.appendChild(o);
    $('button', o).addEventListener('click', () => route());
  }

  /* ================= silteme (klientke) ================= */
  const b64u = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function encode(obj) {
    const s = JSON.stringify(obj);
    if (window.CompressionStream) {
      try {
        const st = new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'));
        return 'z' + b64u(new Uint8Array(await new Response(st).arrayBuffer()));
      } catch (e) { /* tómende */ }
    }
    return 'j' + b64u(new TextEncoder().encode(s));
  }
  async function inflate(data) {
    if (window.DecompressionStream) {
      try {
        const st = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return new Uint8Array(await new Response(st).arrayBuffer());
      } catch (e) { /* eski brauzer: 'deflate-raw' joq — tómende */ }
    }
    if (!window.NeoInflate) await loadScript('vendor/tiny-inflate.js');
    for (let n = Math.max(65536, data.length * 16); n <= 1 << 26; n *= 4) {
      const out = window.NeoInflate(data, new Uint8Array(n));
      if (out.length < n) return out; // tolıq sıydı
    }
    throw new Error('silteme júdá úlken');
  }
  async function decode(str) {
    const k = str[0], data = unb64u(str.slice(1));
    const bytes = k === 'z' ? await inflate(data) : data;
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function shareData(P) {
    const used = new Set();
    P.rooms.forEach((r) => r.variants.forEach((v) => Object.values(v.walls).forEach((w) => w.segs.forEach((s) => s.p && used.add(s.p)))));
    const cp = [...used].map((id) => M.panel(id)).filter((x) => x && x.custom).map((x) => ({ id: x.id, name: x.name, color: x.color, w: x.w, h: x.h, t: x.t }));
    const pr = profile();
    return { v: 1, name: P.name, type: P.type, zone: P.zone, style: P.style, vi: P.vi, light: P.light, client: P.client || '', rooms: P.rooms, cp, d: { name: pr.name, phone: pr.phone, tg: pr.tg } };
  }
  async function shareModal(P, eng) {
    const m = modal('Klientke jiberiw', `<div class="field"><label class="l" for="cl">Klient atı (PDF hám siltemede)</label><input class="f" id="cl" maxlength="60" value="${esc(P.client || '')}" placeholder="Mısalı: Aziza apa, Nókis"></div>
      <div class="field"><label class="l">Silteme — klient 3D bólmeni, úsh variant hám smetanı kóredi</label><div class="share-link"><input class="f sl" readonly value="Tayarlanıp atır…"><button class="btn btn-primary sc">${IC.copy} Kóshiriw</button></div></div>
      <div class="share-btns"><a class="btn btn-tg st" target="_blank" rel="noopener">${IC.tg} Telegram</a><a class="btn btn-wa sw" target="_blank" rel="noopener">WhatsApp</a><button class="btn btn-ghost so">${IC.view} Ashıp kóriw</button></div>
      <div class="qr"><span class="qrb"></span><p class="small muted">Klient telefonı menen QR kodtı skanerlese, joybar onıń telefonında ashıladı.</p></div>
      ${P.rooms.some((r) => r.variants.some((v) => Object.values(v.walls).some((w) => w.segs.some((s) => s.p && M.panel(s.p) && M.panel(s.p).custom)))) ? '<p class="hint">Óz júklegen panelińizdiń súwreti siltemege sıymaydı — klientte ol paneldiń reńi kórinedi.</p>' : ''}`);
    let url = '';
    const refresh = async () => {
      const code = await encode(shareData(P));
      url = location.origin + location.pathname + '#/k/' + code;
      $('.sl', m).value = url;
      const txt = `${P.name}${P.client ? ' — ' + P.client : ''}: 3D dizayn hám smeta`;
      $('.st', m).href = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(txt);
      $('.sw', m).href = 'https://wa.me/?text=' + encodeURIComponent(txt + '\n' + url);
      const box = $('.qrb', m);
      box.innerHTML = '';
      if (window.qrcode) {
        try { const q = window.qrcode(0, 'L'); q.addData(url); q.make(); box.innerHTML = q.createImgTag(4, 0); } catch (e) { box.innerHTML = '<span class="small muted">Silteme QR ushın uzın</span>'; }
      }
    };
    $('#cl', m).addEventListener('change', (e) => { P.client = e.target.value.slice(0, 60); putProject(P); refresh(); });
    $('.sc', m).addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); toast('Silteme kóshirildi'); } catch (e) { $('.sl', m).select(); document.execCommand('copy'); toast('Silteme kóshirildi'); } });
    $('.so', m).addEventListener('click', () => window.open(url, '_blank'));
    await refresh();
  }

  /* ================= klient beti ================= */
  async function viewClient(code) {
    let D;
    try { D = await decode(code); } catch (e) { app.innerHTML = '<div class="page"><h1>Silteme buzılǵan</h1><p class="muted">Dizaynerden siltemeni qayta jiberiwin sorań.</p><p><a class="btn btn-primary" href="#/home">Bas bet</a></p></div>'; return; }
    (D.cp || []).forEach((p) => { if (!M.panel(p.id)) M.addCustom({ id: String(p.id), name: String(p.name || 'Panel'), color: isHex(p.color) ? p.color : '#cccccc', w: +p.w || 1.22, h: +p.h || 2.8, t: +p.t || 5, tex: '' }); });
    const P = Object.assign({ id: 'client' }, D);
    sanitize(P);
    const dz = D.d || {};
    const st = { ri: 0, vi: P.vi == null ? 1 : P.vi, eng: null };
    app.innerHTML = `<div class="client">
      <section class="stage" data-view="over"><div class="v3d"></div><div class="brandbar">${esc(C.brand || 'NEO')} <b>Studio</b></div><div class="loading">3D tayarlanıp atır…</div><div class="vtabs"></div>
        <div class="shint">Tıshqan yamasa barmaq penen aylandırıń</div><canvas class="mini" width="320" height="240" aria-label="Bólme kartası: basıp sol jerge barıń"></canvas>
        <div class="sbar"><div class="seg views">${[['over', 'Ulıwma'], ['in', 'Ishinen'], ['top', 'Joqarıdan'], ['house', 'Pútkil úy']].map(([k, t]) => `<button data-v="${k}" class="${k === 'over' ? 'on' : ''}"${k === 'house' && P.rooms.length < 2 ? ' hidden' : ''}>${t}</button>`).join('')}</div>
          <div class="tools"><button class="tbtn t-360">${IC.view}<span>360°</span></button><button class="tbtn t-light">${IC.bulb}<span class="lb">Jarıq</span></button></div></div>
        <div class="ptop"><span><b>360° kórinis</b><small class="psm"></small></span><button class="btn btn-icon px" aria-label="Jabıw">${IC.x}</button></div><div class="phint">Barmaq yamasa tıshqan menen jılıstırıp, átirapqa qarań</div>
      </section>
      <aside class="side"></aside></div>`;
    const stage = $('.stage', app), side = $('.side', app);
    const room = () => P.rooms[st.ri];
    const draw = () => {
      $('.vtabs', stage).innerHTML = M.VARIANTS.map((v, i) => `<button data-i="${i}" class="${i === st.vi ? 'on' : ''}"><b>${v}</b><small>${esc(M.summary(M.calc(P, i)))}</small></button>`).join('');
      $$('.vtabs button', stage).forEach((b) => b.addEventListener('click', () => { st.vi = +b.dataset.i; draw(); if (!st.eng) return; if (stage.dataset.view === 'house') st.eng.setHouse(P.rooms, st.vi, P.style); else st.eng.setRoom(room(), st.vi, P.style, true); }));
      const c = M.calc(P, st.vi);
      const tg = tgLink(dz.tg || C.telegram, `Assalawma áleykum! «${P.name}» joybarı boyınsha jazıp atırman (${M.VARIANTS[st.vi]} variantı).`);
      const tel = telLink(dz.phone || C.phone);
      side.innerHTML = `<div><div class="eyebrow">Dizayn joybarı</div><h2>${esc(P.name)}</h2>${P.client ? `<p class="muted">${esc(P.client)} ushın</p>` : ''}${dz.name ? `<p class="small muted">Dizayner: ${esc(dz.name)}</p>` : ''}</div>
        ${P.rooms.length > 1 ? `<div class="chips">${P.rooms.map((x, i) => `<button class="chip${i === st.ri ? ' on' : ''}" data-ri="${i}">${esc(x.name)}</button>`).join('')}</div>` : ''}
        <div class="sec"><h4>${M.VARIANTS[st.vi]} variantı</h4><table class="tbl">${c.items.map((i) => `<tr><td><div class="pn"><span class="sw" style="${i.panel.tex ? `background-image:url('${esc(i.panel.tex)}');` : ''}background-color:${esc(i.panel.color)}"></span><span><b>${esc(i.panel.name)}</b><small>${fmtNum(i.panel.w * 1000)} × ${fmtNum(i.panel.h * 1000)} mm</small></span></div></td><td class="r num">${i.count} dana</td><td class="r num">${fmtA(i.area)}</td></tr>`).join('')}
          ${c.stik ? `<tr><td>Stik (profil)</td><td class="r num">${c.stik.pieces} dana</td><td></td></tr>` : ''}
          <tr class="tot"><td>Jámi</td><td class="r num">${c.panelsN + c.reykaN} dana</td><td class="r num">${fmtA(c.area)}</td></tr></table>
          ${c.anyPrice ? `<p><b>Baxası: ${fmtSum(c.sum)}</b>${c.priced ? '' : ' (bazı pozíciyalarsız)'}</p>` : ''}</div>
        <div class="row" style="flex-wrap:wrap">${tg ? `<a class="btn btn-tg" href="${esc(tg)}" target="_blank" rel="noopener">${IC.tg} Dizaynerge jazıw</a>` : ''}${tel ? `<a class="btn btn-ghost" href="${esc(tel)}">${IC.phone} Qońıraw</a>` : ''}</div>
        <div class="row" style="flex-wrap:wrap"><button class="btn btn-ghost c-pdf">${IC.pdf} PDF smeta</button><button class="btn btn-ghost c-save">${IC.save} Óz joybarlarıma</button></div>
        <p class="note">Panel sanına +${Math.round((C.zapas == null ? 0.1 : C.zapas) * 100)}% zapas qosılǵan. Anıq ólshemdi ornatıwdan aldın ólshewshi tekseredi.</p>`;
      $$('[data-ri]', side).forEach((b) => b.addEventListener('click', () => { st.ri = +b.dataset.ri; draw(); if (stage.dataset.view === 'house') return cView('over'); if (st.eng) st.eng.setRoom(room(), st.vi, P.style); }));
      $('.c-save', side).addEventListener('click', () => {
        const cp = JSON.parse(JSON.stringify(P));
        cp.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        cp.created = Date.now();
        delete cp.d; delete cp.cp;
        putProject(cp);
        go('#/p/' + cp.id);
      });
      $('.c-pdf', side).addEventListener('click', async (e) => {
        if (!st.eng) return;
        e.target.disabled = true;
        try { await needPDF(); givePDF(await window.NeoPDF.make({ P: Object.assign({}, P, { vi: st.vi }), vi: st.vi, ri: st.ri, eng: st.eng, profile: { name: dz.name, phone: dz.phone || C.phone, tg: dz.tg || C.telegram }, cfg: C, out: 'blob' })); } catch (er) { toast('PDF tayarlanbadı', 'err'); }
        e.target.disabled = false;
      });
    };
    draw();
    function cView(v) {
      const was = stage.dataset.view;
      $$('.views button', stage).forEach((x) => x.classList.toggle('on', x.dataset.v === v));
      stage.dataset.view = v;
      $('.shint', stage).textContent = v === 'in' ? HINT.in : v === 'house' ? HINT.house : 'Tıshqan yamasa barmaq penen aylandırıń';
      if (!st.eng) return;
      if (v === 'house') return st.eng.setHouse(P.rooms, st.vi, P.style);
      if (was === 'house' || st.eng.house) { st.eng.view = v; return st.eng.setRoom(room(), st.vi, P.style); }
      st.eng.setView(v);
    }
    $$('.views button', stage).forEach((b) => b.addEventListener('click', () => cView(b.dataset.v)));
    $('.t-light', stage).addEventListener('click', (e) => { P.light = P.light === 'evening' ? 'day' : 'evening'; if (st.eng) st.eng.setLight(P.light); e.currentTarget.classList.toggle('on', P.light === 'evening'); });
    $('.t-360', stage).addEventListener('click', () => {
      stage.classList.add('full'); $('.psm', stage).textContent = room().name + ' · ' + M.VARIANTS[st.vi];
      if (!st.eng) return;
      if (stage.dataset.view === 'house') { stage.dataset.view = 'over'; st.eng.view = '360'; st.eng.setRoom(room(), st.vi, P.style); } else st.eng.setView('360');
    });
    $('.px', stage).addEventListener('click', () => { stage.classList.remove('full'); stage.dataset.view = '360'; cView('over'); });
    try {
      await need3D();
      if (!hasGL()) throw new Error('WebGL joq');
      st.eng = new window.NeoEngine($('.v3d', stage), { onBuilt: () => { const l = $('.loading:not(.glost)', stage); if (l) l.remove(); }, onLost: (on) => glLost(stage, on), safeTop: safeTop(stage), onRoom: (ri) => { if (!P.rooms[ri]) return; st.ri = ri; draw(); cView('over'); } });
      st.eng.setMinimap($('.mini', stage));
      st.eng.setLight(P.light || 'day');
      st.eng.setRoom(room(), st.vi, P.style);
      cleanup = () => st.eng && st.eng.dispose();
    } catch (e) { st.eng = null; no3D(stage); }
  }

  /* ================= katalog ================= */
  const panelImg = (P) => (P.custom ? '' : `img/p-${P.id}.jpg`);
  function prodCard(P) {
    const img = panelImg(P);
    return `<button class="prod" data-id="${esc(P.id)}"><span class="im${img ? '' : ' tex'}${P.kind === 'reyka' ? ' reyka' : ''}" style="${img ? `background-image:url('${esc(img)}'),url('${esc(P.tex)}')` : `background-image:url('${esc(P.tex)}')`};background-color:${esc(P.color)}"></span>
      <span class="bd"><span class="eyebrow">${esc(P.groupName)}${P.tier ? `<i class="tier t-${esc(P.tier.toLowerCase())}">${esc(P.tier)}</i>` : ''}</span><b>${esc(P.name)}</b><small>${P.kind === 'reyka' ? 'Reyka · ' : ''}${fmtNum(P.w * 1000)} × ${fmtNum(P.h * 1000)} mm${P.t ? ' · ' + P.t + ' mm' : ''}${P.price ? ' · ' + fmtSum(P.price) : ''}</small></span></button>`;
  }
  function viewCatalog(gsel) {
    const groups = M.GROUPS.concat([{ id: 'custom', name: 'Meniń panellerim', items: customPanels() }]);
    const S = window.NEO_SHOP || {};
    const all = M.GROUPS.flatMap((x) => x.items);
    const sizes = {};
    all.forEach((P) => { if (P.kind !== 'reyka') { const k = fmtNum(P.w * 1000) + ' × ' + fmtNum(P.h * 1000); sizes[k] = (sizes[k] || 0) + 1; } });
    const size = Object.entries(sizes).sort((a, b) => b[1] - a[1])[0];
    const tel = telLink(C.phone), tg = tgLink(C.telegram, 'Assalawma áleykum! Bambuk panel boyınsha soraw.');
    const feats = (C.features || []).filter(Boolean);
    const main = shell('katalog', `<div class="page">
      <div class="page-h"><div class="eyebrow">${esc(C.brand || 'NEO')} katalogı</div><h1>Bambuk paneller — premium kórinis, tez ornatıw</h1><p>Dekordı saylań, óz bólmeńizde 3D-de kóriń hám smetanı sol jerde alıń.${S.address ? ' Dúkan: ' + esc(S.address) + '.' : ''}${S.hours ? ' ' + esc(S.hours) + '.' : ''}</p></div>
      ${tel || tg ? `<div class="ccard"><span><b>Tolıq maǵlıwmat ushın</b><small>Dekor, ólshew hám baxa boyınsha qońıraw etiń yamasa jazıń</small></span><span class="row" style="flex-wrap:wrap">${tel ? `<a class="btn btn-primary" href="${esc(tel)}">${IC.phone} ${esc(C.phone)}</a>` : ''}${tg ? `<a class="btn btn-ghost" href="${esc(tg)}" target="_blank" rel="noopener">${IC.tg} Telegram</a>` : ''}</span></div>` : ''}
      <div class="stats"><div><b>${all.length}</b><small>dekor katalogta</small></div><div><b>${M.GROUPS.length + 1}</b><small>topar: ${esc(M.GROUPS.slice(0, 3).map((x) => x.name.toLowerCase()).join(', '))}…</small></div>${size ? `<div><b>${size[0]}</b><small>mm — list ólshemi</small></div>` : ''}<div><b>3D + PDF</b><small>smeta hám raskroy biypul</small></div></div>
      ${feats.length ? `<div class="fchips">${feats.map((f) => `<span>${esc(f)}</span>`).join('')}</div>` : ''}
      <div class="row cbar"><div class="chips scroll cg"></div><input class="f cq" type="search" placeholder="Izlew" aria-label="Izlew"></div>
      <p class="gnote" hidden></p>
      <div class="prods"></div></div>`);
    // alyuminiy profil (stik) — panel arasındaǵı profil, dekor emes
    const aluCards = () => Object.entries(M.STIK).filter(([, x]) => x.color).map(([k, x]) => `<div class="prod alu"><span class="im" style="--c:${esc(x.color)}"><i></i><i></i><i></i></span><span class="bd"><span class="eyebrow">Alyuminiy profil</span><b>${esc(x.name)}</b><small>Panel arasındaǵı stik · ${fmtNum((+C.stikLen || 2.8) * 1000)} mm</small></span></div>`).join('');
    let g = gsel || 'all', q = '';
    const draw = () => {
      $('.cg', main).innerHTML = [['all', 'Hámmesi']].concat(M.GROUPS.map((x) => [x.id, x.name]), [['alu', 'Alyuminiy profil'], ['custom', 'Meniń panellerim']]).map(([k, t]) => `<button class="chip${g === k ? ' on' : ''}" data-g="${k}">${esc(t)}</button>`).join('');
      $$('.cg .chip', main).forEach((b) => b.addEventListener('click', () => { g = b.dataset.g; draw(); }));
      const gr = groups.find((x) => x.id === g), gn = $('.gnote', main);
      gn.hidden = !(gr && gr.note) && g !== 'alu';
      gn.innerHTML = g === 'alu' ? 'Alyuminiy profil (stik) panellerdiń arasına qoyıladı. Reńin redaktordaǵı «Dekor» bóliminen saylaysız, sanı smetada esaplanadı.' : gr && gr.note ? `${gr.tier ? `<i class="tier t-${esc(gr.tier.toLowerCase())}">${esc(gr.tier)}</i>` : ''}${esc(gr.note)}` : '';
      if (g === 'alu') { $('.prods', main).innerHTML = aluCards(); return; }
      const items = groups.filter((x) => g === 'all' || x.id === g).flatMap((x) => x.items.map((it) => M.panel(it.id))).filter((P) => P && (!q || (P.name + ' ' + P.groupName + ' ' + (P.code || '')).toLowerCase().includes(q)));
      const add = (g === 'all' || g === 'custom') && !q ? `<label class="prod add"><span class="im">${IC.upload}</span><span class="bd"><span class="eyebrow">Meniń panellerim</span><b>Panel qosıw</b><small>súwretten — óz dekorıńız</small></span><input type="file" accept="image/*" class="cu" hidden></label>` : '';
      $('.prods', main).innerHTML = (items.map(prodCard).join('') + (g === 'all' && !q ? aluCards() : '') + add) || '<p class="empty">Tabılmadı</p>';
      $$('.prods .prod[data-id]', main).forEach((b) => b.addEventListener('click', () => panelModal(b.dataset.id, draw)));
      const cu = $('.cu', main);
      if (cu) cu.addEventListener('change', () => cu.files[0] && customPanelModal(cu.files[0], () => { groups[groups.length - 1].items = customPanels(); g = 'custom'; draw(); }));
    };
    $('.cq', main).addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
    draw();
  }
  function panelModal(id, redraw) {
    const P = M.panel(id);
    if (!P) return;
    const img = panelImg(P);
    const m = modal(P.name, `${img ? `<img class="pshot" src="${esc(img)}" alt="${esc(P.name)} — interyerde">` : ''}<div class="pdet"><div class="im${P.kind === 'reyka' ? ' reyka' : ''}" style="background-image:url('${esc(P.tex)}');background-color:${esc(P.color)}"></div>
      <div style="display:flex;flex-direction:column;gap:14px"><dl class="kv"><dt>Toparı</dt><dd>${esc(P.groupName)}${P.tier ? ` · ${esc(P.tier)}` : ''}</dd>${P.code ? `<dt>Artikul</dt><dd>${esc(P.code)}</dd>` : ''}<dt>Ólshemi</dt><dd>${fmtNum(P.w * 1000)} × ${fmtNum(P.h * 1000)} mm</dd><dt>Qalıńlıǵı</dt><dd>${P.t || '—'} mm</dd><dt>Bir dana</dt><dd>${fmtNum(P.w * P.h, 2)} m²</dd>${P.price ? `<dt>Baxası</dt><dd>${fmtSum(P.price)}</dd>` : ''}</dl>
      <button class="btn btn-primary try">${IC.cube} Bos diywalda sınap kóriw</button>
      ${P.custom ? `<button class="btn btn-danger del">${IC.trash} Óshiriw</button>` : ''}</div></div>`, 'wide');
    $('.try', m).addEventListener('click', () => { closeModal(m); createProject('devor', 'devor', { panel: P.id, name: P.name + ' — bos diywal' }); });
    const d = $('.del', m);
    if (d) d.addEventListener('click', () => { store(K.pan, customPanels().filter((x) => x.id !== P.id)); closeModal(m); toast('Óshirildi'); if (redraw) location.reload(); });
  }
  function customPanelModal(file, done) {
    fileToJpeg(file, 512, 1176, 0.85, true).then((url) => {
      const m = modal('Óz panelińiz', `<div class="pdet"><div class="im" style="background-image:url('${url}')"></div><div class="form">
        <div class="field"><label class="l" for="cn">Atı</label><input class="f" id="cn" maxlength="40" placeholder="Mısalı: Mramor 8012"></div>
        <div class="field"><label class="l" for="cc">Artikul (qálesez)</label><input class="f" id="cc" maxlength="30"></div>
        <div class="grid3"><div class="field"><label class="l" for="cw">Eni, mm</label><input class="f num" id="cw" type="number" value="1220"></div><div class="field"><label class="l" for="ch">Biyikligi, mm</label><input class="f num" id="ch" type="number" value="2800"></div><div class="field"><label class="l" for="ct">Qalıńlıǵı</label><input class="f num" id="ct" type="number" value="8"></div></div>
        <div class="field"><label class="l" for="cp">Baxası, so'm (qálesez)</label><input class="f num" id="cp" type="number" min="0"></div>
        <button class="btn btn-primary ok">${IC.check} Katalogqa qosıw</button><p class="note">Súwret usı brauzerde saqlanadı. Tik súwret jaqsı: bir panel listi tolıq.</p></div></div>`, 'wide');
      $('.ok', m).addEventListener('click', () => {
        const avg = avgColor(url);
        const it = { id: 'custom-' + Date.now().toString(36), name: ($('#cn', m).value || 'Meniń panelim').slice(0, 40), code: $('#cc', m).value.slice(0, 30), tex: url, w: clamp((+$('#cw', m).value || 1220) / 1000, 0.05, 3), h: clamp((+$('#ch', m).value || 2800) / 1000, 0.3, 4), t: clamp(+$('#ct', m).value || 8, 1, 60), color: avg, rough: 0.6, price: +$('#cp', m).value || null };
        if (it.w < 0.4) it.kind = 'reyka';
        const list = customPanels();
        list.push(it);
        if (!store(K.pan, list)) return;
        M.addCustom(it);
        closeModal(m);
        toast('Panel katalogqa qosıldı');
        done && done();
      });
    }).catch(() => toast('Súwretti oqıp bolmadı', 'err'));
  }
  function fileToJpeg(file, W, H, q, cover) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = W, h = H;
          if (!cover) { const k = Math.min(1, W / img.width, H / img.height); w = Math.round(img.width * k); h = Math.round(img.height * k); }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const x = c.getContext('2d');
          if (cover) { const k = Math.max(w / img.width, h / img.height); const sw = w / k, sh = h / k; x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h); } else x.drawImage(img, 0, 0, w, h);
          res(c.toDataURL('image/jpeg', q));
        };
        img.onerror = rej;
        img.src = r.result;
      };
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }
  function urlToJpeg(url, W, H, q) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, W / img.width, H / img.height);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = rej;
      img.src = url;
    });
  }
  function avgColor(url) {
    try {
      const img = new Image(); img.src = url;
      const c = document.createElement('canvas'); c.width = c.height = 8;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 8, 8);
      const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4;
      return '#' + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
    } catch (e) { return '#bbbbbb'; }
  }

  /* ================= tayar dizaynlar ================= */
  const openDesign = (d) => { const p = M.fromDesign(d); putProject(p); go('#/p/' + p.id); };
  function dCard(d) {
    const z = M.zone(d.type, d.zone);
    return `<button class="dcard" data-d="${esc(d.id)}"><img src="img/d-${esc(d.id)}.jpg" alt="" loading="lazy"><span class="bd"><span class="eyebrow">${esc(C.brand || 'NEO')}</span><b>${esc(d.name)}</b><small>${esc(z ? z.name : '')} · ${M.VARIANTS[d.vi]}</small></span></button>`;
  }
  function myCard(d) {
    return `<button class="dcard mine" data-my="${esc(d.id)}">${d.img ? `<img src="${esc(d.img)}" alt="">` : `<span class="lk">${IC.link}<small>${esc(String(d.url || '').replace(/^https?:\/\//, '').slice(0, 40))}</small></span>`}<span class="bd"><span class="eyebrow">Meniń dizaynım</span><b>${esc(d.name)}</b><small>${esc(ZCAT_NAME[d.cat] || '')}</small></span></button>`;
  }
  function bindDesignCards(root) {
    $$('[data-d]', root).forEach((b) => b.addEventListener('click', () => { const d = M.DESIGNS.find((x) => x.id === b.dataset.d); if (d) openDesign(d); }));
    $$('[data-my]', root).forEach((b) => b.addEventListener('click', () => myDesignModal(b.dataset.my)));
  }
  function viewDesigns(cat) {
    let f = cat || 'all';
    const main = shell('dizaynlar', `<div class="page">
      <div class="page-h hrow"><div><div class="eyebrow">Usınıslar</div><h1>Tayar dizaynlar</h1><p>${esc(C.brand || 'NEO')} úlgileri, Pinterest ideyaları hám óz jumıslarıńız — zonalar boyınsha. Redaktorda smeta astında usı zonanıń úlgileri shıǵadı.</p></div>
        <div class="row acts"><button class="btn btn-ghost d-pin">Pinterest siltemesi</button><button class="btn btn-primary d-add">${IC.plus} Dizayn qosıw</button></div></div>
      <div class="chips scroll zf"></div>
      <div class="dz"></div></div>`);
    const draw = () => {
      const cats = ['all', 'obj'].concat(ZCAT.map((x) => x[0]));
      $('.zf', main).innerHTML = cats.map((k) => `<button class="chip${f === k ? ' on' : ''}" data-c="${k}">${k === 'all' ? 'Hámmesi' : esc(ZCAT_NAME[k])}</button>`).join('');
      $$('.zf .chip', main).forEach((b) => b.addEventListener('click', () => { f = b.dataset.c; draw(); }));
      const mine = myDesigns().filter((d) => f === 'all' || d.cat === f);
      const ours = M.DESIGNS.filter((d) => f === 'all' || zcat(d.type, d.zone) === f);
      $('.dz', main).innerHTML = `<h2 class="sh">Meniń dizaynlarım</h2>${mine.length ? `<div class="dgrid">${mine.map(myCard).join('')}</div>` : '<p class="muted">Hár zona ushın ózińiz islegen jumıslardı qosıń — olar usınıslarda birinshi shıǵadı.</p>'}
        <h2 class="sh">${esc(C.brand || 'NEO')} úlgileri</h2>${ours.length ? `<div class="dgrid">${ours.map(dCard).join('')}</div>` : '<p class="muted">Bul zona ushın úlgi ele joq.</p>'}`;
      bindDesignCards(main);
    };
    $('.d-add', main).addEventListener('click', () => addDesignModal(false, f, draw));
    $('.d-pin', main).addEventListener('click', () => addDesignModal(true, f, draw));
    draw();
  }
  function addDesignModal(link, cat, done) {
    const m = modal(link ? 'Pinterest siltemesi' : 'Dizayn qosıw', `<div class="form" style="max-width:none">
      <div class="field"><label class="l" for="dn">Atı</label><input class="f" id="dn" maxlength="60" placeholder="Mısalı: Mramor TV zona, Nókis"></div>
      <div class="field"><label class="l" for="dc">Zona</label><select class="f" id="dc">${['obj'].concat(ZCAT.map((x) => x[0])).map((k) => `<option value="${k}"${k === cat ? ' selected' : ''}>${esc(ZCAT_NAME[k])}</option>`).join('')}</select></div>
      ${link ? '' : `<div class="field"><label class="l">Súwret</label><label class="btn btn-ghost">${IC.upload} Súwret saylaw<input type="file" accept="image/*" class="di" hidden></label><img class="dprev" alt="" hidden></div>`}
      <div class="field"><label class="l" for="du">${link ? 'Pinterest yamasa basqa silteme' : 'Silteme (qálesez)'}</label><input class="f" id="du" type="url" maxlength="300" placeholder="https://pin.it/…"></div>
      <button class="btn btn-primary ok">${IC.check} Saqlaw</button>
      <p class="note">Usı qurılmanıń brauzerinde saqlanadı.</p></div>`);
    let img = null;
    const fi = $('.di', m);
    if (fi) fi.addEventListener('change', async () => { if (!fi.files[0]) return; try { img = await fileToJpeg(fi.files[0], 1000, 700, 0.78, false); const pv = $('.dprev', m); pv.src = img; pv.hidden = false; } catch (e) { toast('Súwretti oqıp bolmadı', 'err'); } });
    $('.ok', m).addEventListener('click', () => {
      const url = $('#du', m).value.trim();
      if (!img && !/^https?:\/\/\S+$/i.test(url)) return toast(link ? 'Siltemeni kirgiziń (https://…)' : 'Súwret saylań yamasa silteme kirgiziń');
      const d = { id: 'd' + Date.now().toString(36), name: ($('#dn', m).value.trim() || 'Meniń dizaynım').slice(0, 60), cat: $('#dc', m).value, img, url: /^https?:\/\//i.test(url) ? url.slice(0, 300) : '' };
      const list = myDesigns();
      list.unshift(d);
      if (!store(K.dz, list)) return;
      closeModal(m);
      toast('Dizayn qosıldı');
      done && done();
    });
  }
  function myDesignModal(id) {
    const d = myDesigns().find((x) => x.id === id);
    if (!d) return;
    const m = modal(d.name, `${d.img ? `<img class="pshot" src="${esc(d.img)}" alt="">` : ''}<p class="muted">${esc(ZCAT_NAME[d.cat] || '')}</p>
      <div class="row" style="flex-wrap:wrap">${d.url ? `<a class="btn btn-primary" href="${esc(d.url)}" target="_blank" rel="noopener">${IC.link} Siltemeni ashıw</a>` : ''}<button class="btn btn-danger del">${IC.trash} Óshiriw</button></div>`, 'wide');
    $('.del', m).addEventListener('click', () => { store(K.dz, myDesigns().filter((x) => x.id !== id)); closeModal(m); route(); });
  }

  /* ================= joybarlarım ================= */
  function viewProjects() {
    const list = projects();
    const main = shell('joybarlar', `<div class="page"><div class="page-h"><h1>Joybarlarım</h1><p>Joybarlar usı qurılmanıń brauzerinde saqlanadı. Basqa qurılmaǵa ótkeriw ushın «Klientke jiberiw» siltemesin ashıp, «Óz joybarlarıma» basıń.</p></div>
      ${list.length ? `<div class="prj">${list.map((p) => `<div class="pj"><a class="im" href="#/p/${esc(p.id)}">${p.thumb ? `<img src="${esc(p.thumb)}" alt="">` : ''}</a>
        <div class="bd"><b>${esc(p.name)}</b><small>${esc((M.TYPES[p.type] || {}).name || '')} · ${p.rooms.length > 1 ? p.rooms.length + ' bólme' : esc(p.rooms[0].name)} · ${fmtDate(p.updated)}</small><small>${esc(M.VARIANTS[p.vi == null ? 1 : p.vi])}: ${esc(M.summary(M.calc(p, p.vi == null ? 1 : p.vi)))}</small></div>
        <div class="act"><a class="btn btn-primary btn-sm" href="#/p/${esc(p.id)}">Ashıw</a><button class="btn btn-ghost btn-sm dup" data-id="${esc(p.id)}" aria-label="Kóshirme">${IC.copy}</button><button class="btn btn-danger btn-sm del" data-id="${esc(p.id)}" aria-label="Óshiriw">${IC.trash}</button></div></div>`).join('')}</div>`
      : `<div class="empty">${IC.folder}<p>Ele joybar joq.</p><a class="btn btn-primary" href="#/new">${IC.plus} Jańa joybar</a></div>`}</div>`);
    $$('.dup', main).forEach((b) => b.addEventListener('click', () => { const p = getProject(b.dataset.id); if (!p) return; const c = JSON.parse(JSON.stringify(p)); c.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); c.name = p.name + ' (kóshirme)'; c.created = Date.now(); putProject(c); viewProjects(); }));
    $$('.del', main).forEach((b) => b.addEventListener('click', () => { const p = getProject(b.dataset.id); if (p && confirm(`«${p.name}» joybarın óshiremiz be?`)) { delProject(p.id); viewProjects(); } }));
  }

  /* ================= profil ================= */
  function viewProfile() {
    const p = profile();
    const th = load(K.theme, 'light');
    const user = !isGuest();
    const main = shell('profil', `<div class="page"><div class="page-h"><h1>Profil</h1><p>Atıńız hám baylanısıńız PDF smetada hám klientke jiberilgen siltemede kórinedi — klient sizge tuwrıdan-tuwrı jazadı.</p></div>
      <div class="pcols">
      <section class="card pad"><h3>${user ? 'Siz kirgensiz' : 'Kiriw'}</h3><p class="muted small">${user ? 'Maǵlıwmatlar usı qurılmada saqlanadı.' : 'Qonaq rejimi — telefonıńızdı jazıp saqlasańız, PDF hám siltemede kórinedi.'}</p>
        <div class="form">
          <div class="field"><label class="l" for="pp">Telefon</label><input class="f" id="pp" type="tel" maxlength="20" value="${esc(p.phone)}" placeholder="+998 90 123 45 67"></div>
          <div class="field"><label class="l" for="pn">Atı-familiyası yamasa kompaniya</label><input class="f" id="pn" maxlength="60" value="${esc(p.name)}"></div>
          <div class="field"><label class="l" for="pt">Telegram (username yamasa nomer)</label><input class="f" id="pt" maxlength="40" value="${esc(p.tg)}" placeholder="@username"></div>
          <div class="field"><label class="l" for="pi">Instagram</label><input class="f" id="pi" maxlength="40" value="${esc(p.insta)}" placeholder="@profil"></div>
          <div class="row" style="flex-wrap:wrap"><button class="btn btn-primary sv">${IC.check} Saqlaw</button>${user ? '<button class="btn btn-ghost out">Shıǵıw</button>' : ''}</div>
          <p class="note">Bos qaldırılsa, ${esc(C.brand || '')} dúkanınıń telefonı (${esc(C.phone || '')}) hám Telegramı kórsetiledi.</p>
        </div></section>
      <section class="card pad ai-card"><h3>✨ AI render</h3>${aiKey() ? `<p class="muted small">Óz Google kalitińiz usı qurılmada saqlanǵan (…${esc(aiKey().slice(-4))}) — súwretler Google arqalı sızıladı. Búgin qaldı: ${aiLeft()} súwret.</p><div class="row" style="flex-wrap:wrap"><button class="btn btn-ghost btn-sm ai-ch">Kalitti ózgertiw</button><button class="btn btn-danger btn-sm ai-rm">${IC.trash} Kalitti óshiriw (kalitsiz islew)</button></div>` : `<p class="muted small">Kalitsiz isleydi: 3D-de «AI render» túymesin basıń. Birinshi ret kishi oyna ashıladı — bepul AI xızmeti (Puter) akkauntı ózi ashıladı, hár akkauntqa ayına bepul limit beriledi. Búgin usı qurılmadan qaldı: ${aiLeft()} súwret.</p><button class="btn btn-ghost btn-sm ai-ch">Óz Google kalitim bar</button>`}</section>
      <section class="card pad"><h3>Kórinis</h3><p class="muted small">Programmanıń reń teması.</p>
        <div class="themes"><button class="th${th !== 'dark' ? ' on' : ''}" data-th="light"><i style="background:linear-gradient(135deg,#F6F1E9 50%,#1C1714 50%)"></i><b>Jaqtı</b><small>krem</small></button><button class="th${th === 'dark' ? ' on' : ''}" data-th="dark"><i style="background:linear-gradient(135deg,#2A211C 50%,#D3BA92 50%)"></i><b>Qaraltım</b><small>espresso</small></button></div>
      </section></div></div>`);
    $('.sv', main).addEventListener('click', () => {
      const phone = $('#pp', main).value.trim().slice(0, 20);
      store(K.prof, { name: $('#pn', main).value.trim().slice(0, 60), phone, tg: $('#pt', main).value.trim().slice(0, 40), insta: $('#pi', main).value.trim().slice(0, 40) });
      if (phone.replace(/\D/g, '').length >= 9 && isGuest()) { store(K.ent, 'user'); viewProfile(); }
      toast('Saqlandı');
    });
    const out = $('.out', main);
    if (out) out.addEventListener('click', () => { store(K.ent, 'guest'); toast('Qonaq rejimine óttińiz'); viewProfile(); });
    $$('.th', main).forEach((b) => b.addEventListener('click', () => { store(K.theme, b.dataset.th); setTheme(b.dataset.th); $$('.th', main).forEach((x) => x.classList.toggle('on', x === b)); }));
    const ac = $('.ai-card', main);
    const ach = $('.ai-ch', ac); if (ach) ach.addEventListener('click', () => { ac.innerHTML = '<h3>✨ AI render</h3>' + keyForm('in-prof'); $('.ak-s', ac).addEventListener('click', () => { const k = $('.ak', ac).value.trim(); if (!/^[\w-]{20,}$/.test(k)) { toast('Kalit tolıq emes'); return; } aiSetKey(k); aiModel = ''; toast('AI kaliti saqlandı'); viewProfile(); }); });
    const arm = $('.ai-rm', ac); if (arm) arm.addEventListener('click', () => { aiSetKey(''); aiModel = ''; toast('Kalit óshirildi'); viewProfile(); });
  }

  /* ================= maǵlıwmattı tekseriw (silteme hám eski joybarlar) ================= */
  function sanitize(P) {
    P.name = String(P.name || 'Joybar').slice(0, 80);
    if (!M.TYPES[P.type]) P.type = 'kvartira';
    if (!M.STYLES[P.style]) P.style = 'modern';
    P.vi = clamp(+P.vi || 0, 0, 2);
    if (!Array.isArray(P.rooms) || !P.rooms.length) P.rooms = [M.newRoom(P.type, 'living', P.style)];
    P.rooms = P.rooms.slice(0, 12).map((r) => {
      const z = r.zone === 'devor' ? 'devor' : r.zone;
      const d = r.dims || {};
      const R = {
        id: String(r.id || Math.random().toString(36).slice(2, 8)).slice(0, 20), type: P.type, zone: String(z || 'living').slice(0, 20), name: String(r.name || 'Bólme').slice(0, 40),
        furn: /^[a-z0-9]{0,12}$/.test(r.furn || '') ? r.furn : 'none', showFurn: r.showFurn !== false, custom: !!r.custom,
        dims: { L: clamp(+d.L || 4, 0.5, 60), W: clamp(+d.W || 0, 0, 60), H: clamp(+d.H || 2.8, 1.5, 10) },
        accent: M.WALLS.includes(r.accent) ? r.accent : 'back',
        win: { wall: M.WALLS.includes(r.win && r.win.wall) ? r.win.wall : 'none', n: clamp(Math.round(+(r.win && r.win.n) || 1), 1, 16) },
        door: { wall: M.WALLS.includes(r.door && r.door.wall) ? r.door.wall : 'none', pos: clamp(+(r.door && r.door.pos) || 0.5, 0, 1) }
      };
      if (R.zone !== 'devor' && R.dims.W < 0.5) R.dims.W = 3;
      if (Array.isArray(r.fi) && R.zone !== 'devor') {
        const n = (v, a, b) => clamp(+v || 0, a, b);
        R.fi = r.fi.slice(0, 80).filter((x) => x && M.furn(x.k)).map((x) => {
          const it = { k: x.k, a: (Array.isArray(x.a) ? x.a : []).slice(0, 4).map((v) => (typeof v === 'number' && isFinite(v) ? clamp(v, 0.05, 12) : typeof v === 'boolean' ? v : typeof v === 'string' && /^[a-z]{1,3}$/.test(v) ? v : null)), x: n(x.x, -31, 31), y: n(x.y, 0, 10), z: n(x.z, -31, 31), r: n(x.r, -100, 100) };
          if (Array.isArray(x.s) && x.s.length === 3) it.s = x.s.map((v) => clamp(+v || 1, 0.1, 3));
          const info = M.furn(x.k);
          if (x.c && typeof x.c === 'object') { const c = {}; ['fabric', 'wood', 'metal', 'rug'].forEach((g) => { if (isHex(x.c[g])) c[g] = x.c[g]; }); if (Object.keys(c).length) it.c = c; }
          if (M.FAB_TYPES.some(([v]) => v && v === x.fb)) it.fb = x.fb;
          if (x.st && info.st && info.st.some(([v]) => v && v === x.st)) it.st = x.st;
          return it;
        });
      }
      const vs = Array.isArray(r.variants) ? r.variants.slice(0, 3) : [];
      const def = M.makeVariants(R, P.style);
      R.variants = [0, 1, 2].map((i) => {
        const v = vs[i] || def[i];
        const out = { stik: M.STIK[v.stik] || isHex(v.stik) ? v.stik : 'none', walls: {} };
        M.wallsOf(R).forEach((w) => {
          const s = (v.walls && v.walls[w]) || def[i].walls[w] || { segs: [{ f: 1, p: null }], paint: '#ebe5db' };
          const segs = (Array.isArray(s.segs) ? s.segs : []).slice(0, 4).map((x) => ({ f: clamp(+x.f || 0.01, 0.01, 1), p: x.p && M.panel(String(x.p)) ? String(x.p) : null }));
          out.walls[w] = { segs: segs.length ? segs : [{ f: 1, p: null }], paint: isHex(s.paint) ? s.paint : '#ebe5db' };
        });
        return out;
      });
      return R;
    });
    if (P.render && !/^data:image\/jpeg;base64,/.test(P.render)) delete P.render;
    P.client = String(P.client || '').slice(0, 60);
    P.light = P.light === 'evening' ? 'evening' : 'day';
    return P;
  }
  function slug(s) { return String(s || 'joybar').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'joybar'; }

  /* ================= SVG: baǵanalar hám raskroy ================= */
  function colsSVG(c) {
    const out = [];
    c.rooms.forEach((rc) => rc.perWall.forEach((w) => {
      if (!w.items.length) return;
      const sc = Math.min(300 / w.len, 120 / w.H);
      const Wp = w.len * sc, Hp = w.H * sc;
      let g = `<rect x="0" y="0" width="${Wp}" height="${Hp}" fill="#f3eee6" stroke="#c9bba6"/>`;
      w.cols.forEach((sg) => {
        const P = M.panel(sg.p);
        sg.cols.forEach((col, i) => {
          const x = col.c0 * sc, cw = (col.c1 - col.c0) * sc;
          g += `<rect x="${x}" y="0" width="${cw}" height="${Hp}" fill="${esc(P.color)}" fill-opacity=".55" stroke="#fff" stroke-width="1"/>`;
          if (P.kind !== 'reyka' || i % 5 === 0) g += `<text x="${x + cw / 2}" y="${Hp / 2}" font-size="9" text-anchor="middle" fill="#1f1915" transform="rotate(-90 ${x + cw / 2} ${Hp / 2})">${P.kind === 'reyka' ? '' : fmtNum(col.c1 - col.c0, 2)}</text>`;
        });
      });
      (rc.ops[w.wall] || []).forEach((o) => { g += `<rect x="${o.u0 * sc}" y="${Hp - o.v1 * sc}" width="${(o.u1 - o.u0) * sc}" height="${(o.v1 - o.v0) * sc}" fill="#fff" stroke="#8a7a66" stroke-dasharray="3 2"/><text x="${(o.u0 + o.u1) / 2 * sc}" y="${Hp - (o.v0 + o.v1) / 2 * sc + 3}" font-size="9" text-anchor="middle" fill="#76695e">${o.kind === 'door' ? 'esik' : 'ayna'}</text>`; });
      out.push(`<div class="svgbox"><h5>${c.rooms.length > 1 ? esc(rc.room.name) + ' · ' : ''}${w.name} — ${fmtNum(w.len, 2)} × ${fmtNum(w.H, 2)} m</h5><svg viewBox="-2 -2 ${Wp + 4} ${Hp + 4}" width="${Wp + 4}" height="${Hp + 4}">${g}</svg></div>`);
    }));
    return out.join('') + '<p class="note">Sanlar — baǵananıń eni, metr. Shetki jińishke baǵana bir panelden kesiledi; qaldıǵı basqa jińishke bóleklerge ketedi.</p>';
  }
  function packSVG(c) {
    const pal = ['#c9a86b', '#8fa7a0', '#b88b7a', '#9aa0b8', '#a3b38a', '#c4a0b5'];
    const wallsAll = [], labels = [];
    const multi = c.rooms.length > 1;
    const html = c.items.map((it) => {
      const P = it.panel;
      const sh = it.sheets.slice(0, P.kind === 'reyka' ? 24 : 14);
      const sc = 110 / P.h;
      const sw = P.w * sc;
      const gap = P.kind === 'reyka' ? 4 : 10;
      const W = sh.length * (sw + gap);
      const svg = sh.map((s, k) => {
        const x0 = k * (sw + gap);
        let g = `<rect x="${x0}" y="0" width="${sw}" height="${P.h * sc}" fill="#fff" stroke="#b9ab97"/>`;
        s.parts.forEach((pc) => {
          const key = (pc.room || '') + pc.wall;
          let ci = wallsAll.indexOf(key); if (ci < 0) { wallsAll.push(key); labels.push((multi && pc.room ? pc.room + ' · ' : '') + (M.WALL_NAME[pc.wall] || pc.wall)); ci = wallsAll.length - 1; }
          g += `<rect x="${x0 + pc.x * sc}" y="${(P.h - pc.y - pc.h) * sc}" width="${pc.w * sc}" height="${pc.h * sc}" fill="${pal[ci % pal.length]}" fill-opacity=".75" stroke="#fff" stroke-width=".8"/>`;
        });
        return g + `<text x="${x0 + sw / 2}" y="${P.h * sc + 11}" font-size="9" text-anchor="middle" fill="#76695e">${k + 1}</text>`;
      }).join('');
      return `<div class="svgbox"><h5>${esc(P.name)} — ${it.n} dana (+${it.zapas} zapas), qaldıq ≈ ${fmtA(it.waste)}</h5><svg viewBox="-1 -1 ${W + 2} ${P.h * sc + 16}" width="${W + 2}" height="${P.h * sc + 16}">${svg}</svg>${it.sheets.length > sh.length ? `<p class="note">+ taǵı ${it.sheets.length - sh.length} dana</p>` : ''}</div>`;
    }).join('');
    const leg = labels.map((l, i) => `<span><i style="background:${pal[i % pal.length]}"></i>${esc(l)}</span>`).join('');
    return html + `<div class="legend">${leg}<span><i class="w"></i>qaldıq</span></div>`;
  }

  window.NeoApp = { calc: M.calc, colsSVG, packSVG, fmtNum, fmtA, fmtSum, tgLink };
  route();

  // kesh xızmeti: server qáteleri qaytalanadı, obyektte internetsiz de ashıladı
  if ('serviceWorker' in navigator && VER && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js?v=' + VER).then(() => navigator.serviceWorker.ready).then((reg) => {
        const pre = [...new Set(Object.values(M.PANELS).filter((p) => p.tex && !p.custom && !/^(data|blob):/.test(p.tex)).map((p) => p.tex))]
          .concat(['vendor/jspdf.umd.min.js', 'vendor/pdf-font.js', 'pdf.js?v=' + VER], ['devor', 'kvartira', 'uy', 'obyekt'].map((t) => 'img/t-' + t + '.jpg'));
        setTimeout(() => { if (reg.active) reg.active.postMessage({ pre }); }, 6000);
      }).catch(() => { /* kesh xızmetisiz de isleydi */ });
    });
  }
})();
