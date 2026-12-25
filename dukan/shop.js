/* Neo Doors — onlayn dúkan: katalog, izlew, saylanǵanlar, sebet hám buyırtpa (Telegramǵa jiberiledi) */
(() => {
  'use strict';
  const C = window.NEO_SHOP || {};
  // light copies of the door photos (tools/webp.py): m is 480 px for cards and banners, big is the full size
  const IT = (window.NEO_ITEMS || []).map(i => ({ ...i, src: i.img, img: '../' + i.img, th: '../' + i.img.replace('img/doors/', 'img/thumbs/'),
    m: '../' + i.img.replace('img/doors/', 'img/m/').replace(/\.jpg$/, '.webp'), big: '../' + i.img.replace(/\.jpg$/, '.webp') }));
  // browsers without WebP (very old iPhones) get the JPG instead
  document.addEventListener('error', e => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && /\.webp(\?|$)/.test(t.currentSrc || t.src) && !t.dataset.fb) {
      t.dataset.fb = '1'; t.removeAttribute('srcset');
      t.src = t.src.replace(/img\/(?:m|doors)\/(\d+)\.webp/, 'img/doors/$1.jpg');
    }
  }, true);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const byN = n => IT.find(i => i.n === +n);
  const app = $('#app');
  const PHONE = C.phone || ['+998 90 897 33 77', '+998908973377'];
  const HOURS = C.hours || 'Seysenbi–Jeksenbi: 09:00–18:00';
  const DELIVERY = C.delivery || 'Nókis boyınsha 1–2 kún ishinde';
  const ADDRESS = C.address || 'Nókis qalası, Aǵash Bazar bazarı, «Neo Doors» dúkanı';
  const NASIYA = C.nasiya === false ? '' : String(C.nasiya || 'Múddeti hám shártlerin menedjer aytadı');
  const TG = String(C.telegram || '').trim().replace(/^@/, '');
  // t.me/+998901234567 or t.me/username; ?text= fills in the message, the customer only presses Send
  const tgBase = () => /^\+?\d[\d\s-]{8,}$/.test(TG) ? 'https://t.me/+' + TG.replace(/\D/g, '') : 'https://t.me/' + encodeURIComponent(TG);
  const tgLink = txt => tgBase() + '?text=' + encodeURIComponent(txt);
  // the app's own scheme, for browsers that show the t.me page instead of opening the app
  const tgApp = txt => (/^\+?\d[\d\s-]{8,}$/.test(TG) ? 'tg://resolve?phone=' + TG.replace(/\D/g, '') : 'tg://resolve?domain=' + encodeURIComponent(TG)) + '&text=' + encodeURIComponent(txt);
  // phones: open Telegram in this tab — in-app browsers (Instagram, Telegram, Facebook) drop new windows
  const touch = matchMedia('(pointer: coarse)').matches;

  /* ---------------- inside Telegram (Mini App from the bot's menu button) ---------------- */
  const twa = (() => { const w = window.Telegram && window.Telegram.WebApp; return w && (w.initData || (w.platform && w.platform !== 'unknown')) ? w : null; })();
  if (/tgWebApp/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#/');
  if (twa) {
    document.documentElement.classList.add('in-tg');
    try { twa.ready(); twa.expand(); } catch (e) { /* old Telegram */ }
    try { twa.setHeaderColor('#161412'); twa.setBackgroundColor('#FBF9F4'); } catch (e) { /* old Telegram */ }
  }
  const tgUser = () => { const u = twa && twa.initDataUnsafe && twa.initDataUnsafe.user; return u ? [u.first_name, u.last_name].filter(Boolean).join(' ') : ''; };
  const openTg = url => { // t.me links: Telegram opens them itself, the Mini App stays
    if (twa && /^https:\/\/t\.me\//.test(url)) { try { twa.openTelegramLink(url); return true; } catch (e) { /* fall through */ } }
    return false;
  };
  const ENDPOINT = C.endpoint || '/.netlify/functions/order';
  let bot = null; // true once the server says it sends orders to Telegram by itself (TG_TOKEN + TG_CHAT set)
  const checkBot = () => bot !== null ? Promise.resolve(bot)
    : fetch(ENDPOINT, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => (bot = !!(j && j.telegram === 'configured'))).catch(() => (bot = false));
  const tgMode = () => bot !== true && !!TG;

  /* ---------------- icons ---------------- */
  const sv = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    bag: sv('<path d="M5 8h14l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>'),
    heart: sv('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>'),
    check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    nas: sv('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M12 14h2M16 14h2M8 17h2M12 17h2"/>'),
    cash: sv('<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'),
    ruler: sv('<path d="M3 15.5L15.5 3 21 8.5 8.5 21z"/><path d="M7 11.5l2 2M10 8.5l2 2M13 5.5l2 2"/>'),
    truck: sv('<rect x="2.5" y="7" width="12.5" height="10" rx="1.5"/><path d="M15 10h3.5l3 3.5V17H15z"/><circle cx="7" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/>'),
    tool: sv('<path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.6 2.6-2.5-.4-.4-2.5z"/>'),
    shop: sv('<path d="M4 9.5V20h16V9.5"/><path d="M3 9.5L5 4h14l2 5.5a2.5 2.5 0 0 1-4.5 1.3 2.5 2.5 0 0 1-4.5 0 2.5 2.5 0 0 1-4.5 0A2.5 2.5 0 0 1 3 9.5z"/><path d="M10 20v-5h4v5"/>'),
    phone: sv('<path d="M5 4h3.5l1.5 4.5-2 1.5a11 11 0 0 0 6 6l1.5-2 4.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5A15.5 15.5 0 0 1 3.5 5.5 1.5 1.5 0 0 1 5 4z"/>'),
    right: sv('<path d="M9 6l6 6-6 6"/>'),
    left: sv('<path d="M15 6l-6 6 6 6"/>'),
    trash: sv('<path d="M4.5 7h15M10 4h4M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>'),
    copy: sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>'),
    tg: '<svg viewBox="0 0 24 24" aria-hidden="true" class="fillic"><path d="M21 4.5L2.8 11.4c-1 .4-1 1.1.1 1.4l4.6 1.4 1.8 5.4c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8L22.9 5.6c.3-1.3-.5-1.9-1.9-1.1z"/></svg>',
    okBig: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M19 33l9 9 17-19"/></svg>',
    search: sv('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    zoom: sv('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M8 11h6M11 8v6"/>')
  };

  /* ---------------- categories ---------------- */
  const SER = [
    { k: 'rossiya-krashenye', t: 'Rossiya krashenye', d: 'Boyalǵan ishki esikler' },
    { k: 'eko-shpon', t: 'Eko shpon', d: 'Eko shpon qaplamalı ishki esikler' },
    { k: 'mestnye-krashenye', t: 'Mestnye krashenye', d: 'Jergilikli boyalǵan ishki esikler' },
    { k: 'bella', t: 'Bella', d: 'Ishki esikler seriyası' },
    { k: 'skinovyy', t: 'Skinovyy', d: 'Ishki esikler seriyası' }
  ];
  const CATS = [
    { k: 'sirtqi', t: 'Sirtqi esikler', d: 'Úy hám kvartiraǵa kiriw esikleri: sanlı qulıplı, klassikalıq hám zamanagóy dizayn.', f: i => i.s === 'entrance', cover: 4 },
    { k: 'ishki', t: 'Ishki esikler', d: 'Bólmeler ushın esikler: 5 seriya — boyalǵan, eko shpon, Bella hám Skinovyy.', f: i => i.s !== 'entrance', cover: 31 },
    ...SER.map(s => ({ k: s.k, t: s.t, d: s.d + '. Arnaulı ólshem hám tús boyınsha da buyırtpa beriw múmkin.', parent: 'ishki', f: i => i.s === s.k }))
  ];
  CATS.forEach(c => { c.items = IT.filter(c.f); c.img = (byN(c.cover) || c.items[0] || {}).th; });
  const catByK = k => CATS.find(c => c.k === k);
  const catOf = i => catByK(i.s === 'entrance' ? 'sirtqi' : i.s);
  const typeT = i => i.s === 'entrance' ? 'Sirtqi esik' : 'Ishki esik';
  const serT = i => i.s === 'entrance' ? 'Sirtqi esikler' : ((SER.find(s => s.k === i.s) || {}).t || '');
  const descOf = i => i.s === 'entrance' ? i.spec + '.' : `${typeT(i)}, ${serT(i)} seriyası. Arnaulı ólshem hám tús boyınsha da buyırtpa beriw múmkin.`;

  /* ---------------- prices (items.js: "price": 1250000) ---------------- */
  const priceOf = i => (i && typeof i.price === 'number' && i.price > 0) ? i.price : 0;
  const money = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0swm';
  const priceHtml = i => priceOf(i) ? `<b class="pr">${money(priceOf(i))}</b>` : '<span class="pr ask">Baxası soraw boyınsha</span>';

  /* ---------------- search: Latin, Karakalpak letters and Cyrillic all match ---------------- */
  const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ў: 'w', ф: 'f', х: 'x', ҳ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ә: 'a', і: 'i' };
  const norm = s => String(s).toLowerCase()
    .replace(/[а-яёғқңөүўҳәі]/g, c => CYR[c] ?? c)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  IT.forEach(i => { i.hay = ' ' + norm([i.name, i.code, i.spec, serT(i), typeT(i), 'model ' + i.n, pad(i.n)].join(' ')) + ' '; });
  const find = q => {
    const w = norm(q).split(' ').filter(Boolean);
    if (!w.length) return [];
    const hits = IT.filter(i => w.every(x => i.hay.includes(x)));
    const exact = norm(q);
    return hits.sort((a, b) => (norm(b.code) === exact) - (norm(a.code) === exact));
  };

  /* ---------------- storage ---------------- */
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const K = { cart: 'neo-dukan-cart', fav: 'neo-dukan-fav', me: 'neo-dukan-me', recent: 'neo-dukan-recent', last: 'neo-dukan-last' };
  let cart = (store.get(K.cart, []) || []).filter(l => l && byN(l.n) && l.q > 0).map(l => ({ n: +l.n, q: Math.min(99, l.q | 0), size: String(l.size || '') }));
  const fav = new Set((store.get(K.fav, []) || []).filter(n => byN(n)));
  let recent = (store.get(K.recent, []) || []).filter(n => byN(n));

  const lineKey = l => l.n + '|' + (l.size || '');
  const cartCount = () => cart.reduce((a, l) => a + l.q, 0);
  const qtyOf = n => cart.filter(l => l.n === +n).reduce((a, l) => a + l.q, 0);
  const saveCart = () => { store.set(K.cart, cart); onCart(); };
  const addLine = (n, q = 1, size = '') => {
    const l = cart.find(x => lineKey(x) === n + '|' + size);
    if (l) l.q = Math.min(99, l.q + q); else cart.push({ n: +n, q: Math.min(99, q), size });
    saveCart();
  };
  const setQ = (key, q) => {
    const l = cart.find(x => lineKey(x) === key);
    if (!l) return;
    if (q <= 0) cart = cart.filter(x => x !== l); else l.q = Math.min(99, q);
    saveCart();
  };
  const toggleFav = n => {
    n = +n;
    if (fav.has(n)) fav.delete(n); else fav.add(n);
    store.set(K.fav, [...fav]);
    $$(`[data-fav="${n}"]`).forEach(b => b.setAttribute('aria-pressed', fav.has(n)));
    counts();
    return fav.has(n);
  };
  const pushRecent = n => { recent = [n, ...recent.filter(x => x !== n)].slice(0, 12); store.set(K.recent, recent); };

  /* ---------------- small UI helpers ---------------- */
  let tt;
  const toast = (msg, link) => {
    const el = $('#toast');
    el.innerHTML = `<span>${esc(msg)}</span>${link ? `<a href="${link[1]}">${esc(link[0])}</a>` : ''}`;
    el.classList.add('on');
    clearTimeout(tt);
    tt = setTimeout(() => el.classList.remove('on'), 2800);
  };
  const counts = () => {
    const c = cartCount(), f = fav.size;
    $$('[data-count=cart]').forEach(e => { e.hidden = !c; e.textContent = c > 99 ? '99+' : c; });
    $$('[data-count=fav]').forEach(e => { e.hidden = !f; e.textContent = f; });
  };
  const stepper = (key, q, cls = '') => `<div class="step ${cls}" data-line="${esc(key)}">
      <button type="button" data-dec aria-label="Azaytıw">${q <= 1 ? IC.trash : '−'}</button><span aria-live="polite">${q}</span><button type="button" data-inc aria-label="Kóbeytiw" ${q >= 99 ? 'disabled' : ''}>+</button></div>`;
  const crumbs = list => `<nav class="crumbs" aria-label="Jol">${[['Bas bet', '#/'], ...list].map((x, k, a) => k < a.length - 1 && x[1] ? `<a href="${x[1]}">${esc(x[0])}</a>${IC.right}` : `<span>${esc(x[0])}</span>`).join('')}</nav>`;
  const empty = (title, text, btn, href, ic = IC.bag) => `<div class="wrap"><div class="empty"><span class="eic">${ic}</span><h1>${esc(title)}</h1><p>${esc(text)}</p><a class="btn red" href="${href}">${esc(btn)}</a></div></div>`;

  /* ---------------- product card ---------------- */
  const cta = i => {
    const def = cart.find(l => l.n === i.n && !l.size);
    if (def) return stepper(lineKey(def), def.q);
    const q = qtyOf(i.n);
    if (q) return `<a class="add in" href="#/sebet">${IC.check}Sebette · ${q}</a>`;
    return `<button class="add" type="button" data-add="${i.n}">${IC.bag}<span>Sebetke</span></button>`;
  };
  const card = i => `<article class="card" data-n="${i.n}">
      <a class="cimg" href="#/p/${i.n}" aria-label="${esc(i.name)}">
        <img src="${i.th}" srcset="${i.th} 240w, ${i.m} 480w" sizes="(max-width: 760px) 46vw, 230px" alt="" loading="lazy" decoding="async">
        <span class="tag">${esc(i.s === 'entrance' ? 'Sirtqi esik' : serT(i))}</span>
        ${NASIYA ? '<span class="ntag">Nasiya</span>' : ''}
      </a>
      <button class="fav" type="button" data-fav="${i.n}" aria-pressed="${fav.has(i.n)}" aria-label="Saylanǵanlarǵa qosıw">${IC.heart}</button>
      <a class="cbody" href="#/p/${i.n}">
        <span class="cname">${esc(i.name)}</span>
        <span class="cspec">${esc(i.spec)}</span>
        ${priceHtml(i)}
      </a>
      <div class="cta">${cta(i)}</div>
    </article>`;
  const grid = list => `<div class="grid">${list.map(card).join('')}</div>`;
  const rail = list => `<div class="rail">${list.map(card).join('')}</div>`;
  const shead = (t, href, more) => `<div class="shead"><h2>${esc(t)}</h2>${href ? `<a href="${href}">${esc(more || 'Hámmesi')}${IC.right}</a>` : ''}</div>`;
  const tile = c => `<a class="tile" href="#/c/${c.k}"><span class="timg"><img src="${c.img}" alt="" loading="lazy" decoding="async"></span><b>${esc(c.t)}</b><small>${c.items.length} model</small></a>`;

  /* ---------------- views ---------------- */
  const BANNERS = [
    ...(NASIYA ? [{ cls: 'b4', k: 'Nasiya', h: 'Esikti nasiyaǵa alıń', p: `Unaǵan esikti saylap, «Nasiyaǵa alıw» túymesin basıń. ${NASIYA}.`, btn: 'Esik saylaw', href: '#/katalog', imgs: [12, 3, 50] }] : []),
    { cls: 'b1', k: 'Sirtqi esikler · 20 model', h: 'Úyińiz ushın bekkem esik', p: 'Sanlı qulıplı, klassikalıq hám zamanagóy dizayndaǵı sirtqi esikler.', btn: 'Saylaw', href: '#/c/sirtqi', imgs: [1, 4, 8] },
    { cls: 'b2', k: 'Ishki esikler · 51 model', h: 'Hár bólmege say esik', p: 'Boyalǵan, eko shpon, Bella hám Skinovyy — 5 seriya, hár qıylı reńler.', btn: 'Saylaw', href: '#/c/ishki', imgs: [26, 31, 44] },
    { cls: 'b3', k: 'Onlayn buyırtpa', h: 'Buyırtpa — 1 minutta', p: 'Esikti sebetke salıń hám nomerińizdi qaldırıń. Menedjer ózi qońırau etedi.', btn: 'Qalay isleydi?', href: '#/qalay', imgs: [60, 5, 21] }
  ];
  const banners = () => `<section class="wrap banners" aria-roledescription="karusel" aria-label="Usınıslar">
      <div class="btrack" id="btrack">${BANNERS.map((b, k) => `<a class="slide ${b.cls}" href="${b.href}" aria-label="${esc(b.h)}">
        <div class="stx"><span class="kick">${esc(b.k)}</span><h2>${esc(b.h)}</h2><p>${esc(b.p)}</p><span class="sbtn">${esc(b.btn)}${IC.right}</span></div>
        <div class="sdoors">${b.imgs.map(n => `<img src="${byN(n).m}" alt="" ${k ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">`).join('')}</div>
      </a>`).join('')}</div>
      <button class="bnav l" type="button" data-act="ban-prev" aria-label="Aldıńǵı">${IC.left}</button>
      <button class="bnav r" type="button" data-act="ban-next" aria-label="Keyingi">${IC.right}</button>
      <div class="dots">${BANNERS.map((b, k) => `<button type="button" data-ban="${k}" aria-label="${k + 1}-usınıs"></button>`).join('')}</div>
    </section>`;

  const mix = list => { // round-robin over the interior series so the home grid shows all of them
    const by = SER.map(s => list.filter(i => i.s === s.k)), out = [];
    for (let r = 0; out.length < list.length; r++) by.forEach(g => { if (g[r]) out.push(g[r]); });
    return out;
  };
  const steps = () => `<div class="steps">
      <div><em>1</em><b>Modeldi saylań</b><span>Esikti saytta saylań, sebetke salıń.</span></div>
      <div><em>2</em><b>Nomerińizdi qaldırıń</b><span>Buyırtpa Neo Doors menedjerine Telegram arqalı keledi.</span></div>
      <div><em>3</em><b>Ólshew</b><span>Spesialist úyińizge kelip, esik ornın dál ólshep beredi.</span></div>
      <div><em>4</em><b>Jetkizip beriw hám ornatıw</b><span>${esc(DELIVERY)}. Barlıq ónimge kepillik beriledi.</span></div>
    </div>`;

  const V = {};
  V.home = () => {
    const ent = catByK('sirtqi'), inn = catByK('ishki');
    const rec = recent.map(byN).filter(Boolean);
    return {
      t: 'Neo Doors — onlayn dúkan',
      h: `${banners()}
        <section class="wrap sec"><div class="tiles">${CATS.map(tile).join('')}</div></section>
        ${rec.length ? `<section class="wrap sec">${shead('Siz kórgen modeller')}${rail(rec)}</section>` : ''}
        <section class="wrap sec">${shead('Sirtqi esikler', '#/c/sirtqi', `Hámmesi · ${ent.items.length}`)}${grid(ent.items.slice(0, 10))}
          <a class="more" href="#/c/sirtqi">Barlıq sirtqi esikler · ${ent.items.length}</a></section>
        <section class="wrap sec">${shead('Ishki esikler', '#/c/ishki', `Hámmesi · ${inn.items.length}`)}${grid(mix(inn.items).slice(0, 10))}
          <a class="more" href="#/c/ishki">Barlıq ishki esikler · ${inn.items.length}</a></section>
        <section class="wrap sec how">${shead('Qalay buyırtpa beriledi', '#/qalay', 'Tolıǵıraq')}${steps()}</section>`,
      on: startBanners
    };
  };

  V.cat = k => {
    const c = catByK(k);
    if (!c) return V.nf();
    const par = c.parent ? catByK(c.parent) : null;
    const subs = c.k === 'ishki' ? CATS.filter(x => x.parent === 'ishki') : par ? CATS.filter(x => x.parent === par.k) : [];
    const chips = subs.length ? `<div class="chips">${[par || c, ...subs].map((x, n) => `<a href="#/c/${x.k}" class="${x === c ? 'on' : ''}">${n ? esc(x.t) : 'Hámmesi'}<small>${x.items.length}</small></a>`).join('')}</div>` : '';
    return {
      t: c.t + ' — Neo Doors',
      h: `<div class="wrap">${crumbs(par ? [[par.t, '#/c/' + par.k], [c.t]] : [[c.t]])}
        <div class="phead"><h1>${esc(c.t)}</h1><span class="muted">${c.items.length} model</span></div>
        <p class="lead">${esc(c.d)}</p>${chips}${grid(c.items)}</div>`
    };
  };

  V.search = raw => {
    const q = decodeURIComponent(raw || '').trim();
    const hits = find(q);
    $('#sq').value = q;
    if (!hits.length) {
      return {
        t: 'Izlew — Neo Doors',
        h: `<div class="wrap">${crumbs([['Izlew']])}<div class="empty"><span class="eic">${IC.search}</span><h1>«${esc(q)}» boyınsha hesh nárse tabılmadı</h1>
          <p>Model nomerin (mısalı 17), kodın (P014) yamasa reńin (aq, qara, jańgaq) jazıp kóriń.</p><a class="btn red" href="#/">Barlıq esikler</a></div>
          <section class="sec">${shead('Sizge unawı múmkin')}${rail(IT.filter((x, n) => n % 7 === 0))}</section></div>`
      };
    }
    return {
      t: q + ' — izlew',
      h: `<div class="wrap">${crumbs([['Izlew']])}<div class="phead"><h1>«${esc(q)}»</h1><span class="muted">${hits.length} model tabıldı</span></div>${grid(hits)}</div>`
    };
  };

  /* product page: P holds the buy box state */
  let P = { n: 0, q: 1, custom: false, w: '', h: '', added: false };
  const sizeOf = () => P.custom ? `${P.w}×${P.h} mm` : '';
  const sizeOk = () => !P.custom || (+P.w >= 300 && +P.w <= 3000 && +P.h >= 1000 && +P.h <= 3500);
  const added = i => P.added && qtyOf(i.n) > 0;
  const buyBox = i => `
      <div class="bprice">${priceOf(i) ? `<b>${money(priceOf(i))}</b><small>1 dana ushın</small>` : '<b class="ask">Baxası soraw boyınsha</b><small>Anıq baxanı menedjer ólshem hám tússe qarap aytadı</small>'}</div>
      <div class="opt"><span class="olab">Ólshemi</span>
        <div class="seg" role="radiogroup" aria-label="Ólshemi">
          <button type="button" role="radio" aria-checked="${!P.custom}" data-size="m">Ólshewshi ólshep beredi</button>
          <button type="button" role="radio" aria-checked="${P.custom}" data-size="c">Ólshemim bar</button>
        </div>
        <div class="dims" ${P.custom ? '' : 'hidden'}>
          <label><span>Eni, mm</span><input id="dw" inputmode="numeric" maxlength="4" placeholder="800" value="${esc(P.w)}"></label>
          <i>×</i>
          <label><span>Biyikligi, mm</span><input id="dh" inputmode="numeric" maxlength="4" placeholder="2000" value="${esc(P.h)}"></label>
        </div>
      </div>
      <div class="opt"><span class="olab">Sanı</span>
        <div class="step pq"><button type="button" data-pq="-1" aria-label="Azaytıw" ${P.q <= 1 ? 'disabled' : ''}>−</button><span>${P.q}</span><button type="button" data-pq="1" aria-label="Kóbeytiw">+</button></div>
      </div>
      <div class="acts">
        ${added(i) ? `<a class="btn red" href="#/sebet">${IC.check}Sebette · ${qtyOf(i.n)} — ótiw</a>` : `<button class="btn red" type="button" data-act="buy-add">${IC.bag}Sebetke qosıw</button>`}
        ${NASIYA ? `<button class="btn nas" type="button" data-act="buy-nasiya">${IC.nas}Nasiyaǵa alıw</button>` : ''}
        <button class="btn line" type="button" data-act="buy-now">Házir buyırtpa beriw</button>
      </div>
      <ul class="perks">
        <li>${IC.ruler}<span>Spesialist úyińizge kelip, esik ornın dál ólshep beredi</span></li>
        <li>${IC.truck}<span>Jetkizip beriw: ${esc(DELIVERY)}</span></li>
        <li>${IC.tool}<span>Ornatıp beremiz, barlıq ónimge kepillik</span></li>
        ${NASIYA ? `<li>${IC.nas}<span>Nasiyaǵa alıw múmkin. ${esc(NASIYA)}</span></li>` : ''}
        <li>${IC.shop}<span>${esc(ADDRESS)}<br><a href="tel:${PHONE[1]}">${esc(PHONE[0])}</a></span></li>
      </ul>`;
  const mbar = i => `<div class="mbar">${priceOf(i) ? `<b>${money(priceOf(i))}</b>` : '<span>Baxası<br>soraw boyınsha</span>'}
      ${NASIYA ? '<button class="btn nas" type="button" data-act="buy-nasiya">Nasiya</button>' : ''}
      ${added(i) ? `<a class="btn red" href="#/sebet">Sebette · ${qtyOf(i.n)}</a>` : `<button class="btn red" type="button" data-act="buy-add">Sebetke qosıw</button>`}</div>`;
  const redrawBuy = () => {
    const i = byN(P.n); if (!i) return;
    const b = $('#pbuy'); if (!b) return;
    const f = document.activeElement && document.activeElement.id;
    b.innerHTML = buyBox(i);
    const m = $('.mbar'); if (m) m.outerHTML = mbar(i);
    if (f === 'dw' || f === 'dh') { const el = $('#' + f); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  };

  V.prod = n => {
    const i = byN(n);
    if (!i) return V.nf();
    if (P.n !== i.n) P = { n: i.n, q: 1, custom: false, w: '', h: '', added: false };
    pushRecent(i.n);
    const c = catOf(i), par = c.parent ? catByK(c.parent) : null;
    const same = IT.filter(x => x.s === i.s && x.n !== i.n);
    return {
      t: i.name + ' — Neo Doors',
      cls: 'on-prod',
      h: `<div class="wrap">${crumbs([...(par ? [[par.t, '#/c/' + par.k]] : []), [c.t, '#/c/' + c.k], [i.name]])}
        <div class="pp">
          <div class="pgal">
            <button class="pzoom" id="pzoom" type="button" aria-label="Úlken súwret"><img src="${i.big}" alt="${esc(i.name)}" fetchpriority="high"></button>
            <button class="fav big" type="button" data-fav="${i.n}" aria-pressed="${fav.has(i.n)}" aria-label="Saylanǵanlarǵa qosıw">${IC.heart}</button>
            <span class="zhint">${IC.zoom}Úlkeytiw ushın basıń</span>
          </div>
          <div class="pinfo">
            <a class="pser" href="#/c/${c.k}">${esc(c.t)}</a>
            <h1>${esc(i.name).replace(' — ', '&nbsp;— ')}</h1>
            <p class="pdesc">${esc(descOf(i))}</p>
            <dl class="ptab">
              <div><dt>Model</dt><dd>№ ${pad(i.n)}</dd></div>
              <div><dt>Kodı</dt><dd>${esc(i.code)}</dd></div>
              <div><dt>Túri</dt><dd>${typeT(i)}</dd></div>
              <div><dt>Seriya</dt><dd>${esc(serT(i))}</dd></div>
              <div><dt>Baxası</dt><dd>${priceOf(i) ? money(priceOf(i)) : 'soraw boyınsha'}</dd></div>
            </dl>
          </div>
          <aside class="pbuy" id="pbuy">${buyBox(i)}</aside>
        </div>
        ${same.length ? `<section class="sec">${shead('Usı seriyadan', '#/c/' + c.k)}${rail(same)}</section>` : ''}
      </div>${mbar(i)}`
    };
  };

  const lineHtml = l => {
    const i = byN(l.n);
    return `<div class="cline" data-line="${esc(lineKey(l))}">
        <a class="limg" href="#/p/${i.n}"><img src="${i.th}" alt="${esc(i.name)}" loading="lazy"></a>
        <div class="linfo">
          <a class="lname" href="#/p/${i.n}">${esc(i.name)}</a>
          <span class="lmeta">${typeT(i)} · ${esc(serT(i))}</span>
          <span class="lmeta">Ólshemi: ${l.size ? esc(l.size) : 'ólshewshi ólshep beredi'}</span>
          <div class="lrow">${stepper(lineKey(l), l.q)}<button class="ldel" type="button" data-del>${IC.trash}<span>Óshiriw</span></button></div>
        </div>
        <div class="lprice">${priceOf(i) ? money(priceOf(i) * l.q) : '<span class="ask">soraw boyınsha</span>'}</div>
      </div>`;
  };
  const totals = () => {
    const cnt = cartCount();
    const priced = cart.filter(l => priceOf(byN(l.n)));
    const sum = priced.reduce((a, l) => a + priceOf(byN(l.n)) * l.q, 0);
    const all = priced.length === cart.length;
    return `<dl class="tot">
        <div><dt>Tovarlar</dt><dd>${cnt} dana</dd></div>
        <div class="big"><dt>Jámi</dt><dd>${sum ? money(sum) + (all ? '' : '<small>+ qalǵanları soraw boyınsha</small>') : '<span class="ask">soraw boyınsha</span>'}</dd></div>
      </dl>`;
  };

  V.cart = () => {
    if (!cart.length) return { t: 'Sebet — Neo Doors', h: empty('Sebet bos', 'Unaǵan esiklerdi sebetke salıń — buyırtpanı bir minutta rásmiylestiresiz.', 'Esik saylaw', '#/') };
    return {
      t: 'Sebet — Neo Doors',
      h: `<div class="wrap"><div class="phead"><h1>Sebet</h1><span class="muted">${cartCount()} dana</span></div>
        <div class="cartg">
          <div class="clist">${cart.map(lineHtml).join('')}</div>
          <aside class="csum"><h3>Buyırtpańız</h3>${totals()}
            <a class="btn red" href="#/buyirtpa">Buyırtpa beriw</a>
            <p class="note">Buyırtpanı jibergennen keyin menedjer siz benen baylanısıp, baxası, ólshew hám jetkizip beriwdi kelisedi.</p>
          </aside>
        </div></div>`
    };
  };

  /* ---------------- checkout ---------------- */
  const digits = v => String(v || '').replace(/\D/g, '').replace(/^998(?=\d{9})/, '').slice(0, 9);
  const fmtPhone = v => { const d = digits(v); return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' '); };
  let formT0 = 0, wantPay = '';

  V.checkout = () => {
    if (!cart.length) return V.cart();
    const me = store.get(K.me, {}) || {};
    const pay = wantPay || me.pay || 'naq';
    formT0 = Date.now();
    return {
      t: 'Buyırtpa — Neo Doors',
      h: `<div class="wrap">${crumbs([['Sebet', '#/sebet'], ['Buyırtpa']])}
        <div class="phead"><h1>Buyırtpanı rásmiylestiriw</h1></div>
        <div class="cartg">
          <form class="co" id="coForm" novalidate>
            <fieldset class="box"><legend>Alıwshı</legend>
              <label class="fld"><span>Atıńız</span><input name="name" autocomplete="name" maxlength="60" placeholder="Atıńız hám familiyańız" value="${esc(me.name || tgUser())}"><em class="err">Atıńızdı jazıń</em></label>
              <label class="fld"><span>Telefon nomeri</span><span class="tel"><i>+998</i><input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="90 123 45 67" value="${esc(fmtPhone(me.phone || ''))}"></span><em class="err">Nomerdi tolıq jazıń: 9 san</em></label>
            </fieldset>
            <fieldset class="box"><legend>Alıw usılı</legend>
              <div class="ways">
                <label class="way"><input type="radio" name="method" value="delivery" ${me.method !== 'pickup' ? 'checked' : ''}><span><b>${IC.truck}Jetkizip beriw</b><small>${esc(DELIVERY)}</small></span></label>
                <label class="way"><input type="radio" name="method" value="pickup" ${me.method === 'pickup' ? 'checked' : ''}><span><b>${IC.shop}Dúkannan alıp ketiw</b><small>${esc(ADDRESS)}</small></span></label>
              </div>
              <label class="fld" id="addrF" ${me.method === 'pickup' ? 'hidden' : ''}><span>Mánzil</span><textarea name="address" rows="2" maxlength="200" placeholder="Rayon, kóshe, úy hám xana nomeri">${esc(me.address || '')}</textarea><em class="err">Mánzildi jazıń</em></label>
              <label class="chk"><input type="checkbox" name="install" checked><span>Ornatıp beriw kerek</span></label>
            </fieldset>
            ${NASIYA ? `<fieldset class="box"><legend>Tólew</legend>
              <div class="ways">
                <label class="way"><input type="radio" name="pay" value="naq" ${pay !== 'nasiya' ? 'checked' : ''}><span><b>${IC.cash}Tolıq tólew</b><small>Esik ushın bir ret tóleysiz</small></span></label>
                <label class="way"><input type="radio" name="pay" value="nasiya" ${pay === 'nasiya' ? 'checked' : ''}><span><b>${IC.nas}Nasiya</b><small>${esc(NASIYA)}</small></span></label>
              </div>
            </fieldset>` : ''}
            <fieldset class="box"><legend>Qosımsha</legend>
              <label class="fld"><span>Pikir yamasa soraw (ıqtıyarlı)</span><textarea name="note" rows="3" maxlength="500" placeholder="Mısalı: qońırau etiwge qolaylı waqıt, esiktiń reńi yamasa ashılıw tárepi"></textarea></label>
            </fieldset>
            <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
          </form>
          <aside class="csum">
            <h3>Buyırtpańız</h3>
            <ul class="mini">${cart.map(l => { const i = byN(l.n); return `<li><img src="${i.th}" alt=""><span><b>${esc(i.name)}</b><small>${l.size ? esc(l.size) : 'Ólshewshi ólsheydi'} · ${l.q} dana</small></span></li>`; }).join('')}</ul>
            ${totals()}
            <button class="btn red" type="submit" form="coForm" id="coSend"><span>Buyırtpanı jiberiw</span></button>
            <p class="note" id="coNote"></p>
            <div id="coFail"></div>
          </aside>
        </div></div>`,
      on: initCheckout
    };
  };

  const shortId = () => pad(new Date().getDate()) + '-' + Math.floor(Math.random() * 36 ** 4).toString(36).toUpperCase().padStart(4, '0');
  const phoneTxt = p => String(p).replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, '+998 $1 $2 $3 $4');
  const orderText = (o, id, links = true) => {
    // the same site lives at a long address too: links in the message always use the short one
    const site = (location.origin + location.pathname.replace(/[^/]*$/, '')).replace(/^https:\/\/abatshimbergenov037-cpu\.github\.io\/Neo-doors-ushin\//i, 'https://neodoors-uz.github.io/');
    const t = [
      `Sálem! Neo Doors saytınan buyırtpa${id ? ' № ' + id : ''}`,
      '',
      ...o.items.flatMap((x, k) => [`${k + 1}. ${x.name} (${x.type}, ${x.series}) — ${x.qty} dana, ólshemi: ${x.size || 'ólshewshi ólshep beredi'}`, ...(links ? [`    ${site}#/p/${x.n}`] : [])]),
      '',
      'Atım: ' + o.name,
      'Telefon: ' + phoneTxt(o.phone),
      'Alıw: ' + (o.method === 'pickup' ? 'dúkannan alıp ketemen' : 'jetkizip beriw — ' + o.address),
      'Ornatıw: ' + (o.install ? 'kerek' : 'kerek emes'),
      ...(o.pay ? ['Tólew: ' + (o.pay === 'nasiya' ? 'NASIYA' : 'tolıq tólew')] : []),
      ...(o.note ? ['Pikir: ' + o.note] : [])
    ].join('\n');
    return links && encodeURIComponent(t).length > 6000 ? orderText(o, id, false) : t;
  };
  const sendBtn = () => {
    const b = $('#coSend'); if (!b) return;
    const tg = tgMode();
    b.className = 'btn ' + (tg ? 'tg' : 'red');
    b.innerHTML = tg ? `${IC.tg}<span>Telegram arqalı jiberiw</span>` : '<span>Buyırtpanı jiberiw</span>';
    $('#coNote').textContent = (tg
      ? 'Túymeni basqanıńızda Telegram ashıladı — buyırtpa teksti tayın jazılıp turadı, tek «Jiberiw» túymesin basıń. Menedjer siz benen telefon arqalı baylanısadı. '
      : 'Buyırtpa Neo Doors menedjerine Telegram arqalı jetkiziledi. Menedjer siz benen telefon arqalı baylanısadı. ') + HOURS + '.';
  };

  const initCheckout = () => {
    const f = $('#coForm'); if (!f) return;
    const F = f.elements, ph = F.phone;
    ph.addEventListener('input', () => { ph.value = fmtPhone(ph.value); ph.closest('.fld').classList.remove('bad'); });
    ['name', 'address'].forEach(k => F[k].addEventListener('input', () => F[k].closest('.fld').classList.remove('bad')));
    f.addEventListener('change', e => {
      if (e.target.name === 'method') $('#addrF').hidden = e.target.value === 'pickup';
    });
    f.addEventListener('submit', submit);
    sendBtn();
    checkBot().then(sendBtn);
  };

  let sending = false;
  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    const f = e.target, F = f.elements; // F.name — the input, not the form's own name
    const name = F.name.value.trim(), d = digits(F.phone.value), method = F.method.value, address = F.address.value.trim();
    const pay = F.pay ? F.pay.value : '';
    const bad = [];
    if (name.length < 2) bad.push(F.name);
    if (d.length !== 9) bad.push(F.phone);
    if (method === 'delivery' && address.length < 3) bad.push(F.address);
    $$('.fld', f).forEach(x => x.classList.remove('bad'));
    if (bad.length) {
      bad.forEach(x => x.closest('.fld').classList.add('bad'));
      bad[0].focus();
      return;
    }
    const order = {
      name, phone: '+998' + d, method, address: method === 'pickup' ? '' : address, pay,
      install: F.install.checked, note: F.note.value.trim(), website: F.website.value, t: Date.now() - formT0,
      items: cart.map(l => { const i = byN(l.n); return { n: i.n, code: i.code, name: i.name, type: typeT(i), series: serT(i), qty: l.q, size: l.size, price: priceOf(i), img: i.src }; })
    };
    store.set(K.me, { name, phone: d, method, address, pay });
    wantPay = '';
    if (tgMode()) {
      const id = shortId(), txt = orderText(order, id), url = tgLink(txt);
      try { sessionStorage.setItem(K.last, JSON.stringify({ id, mode: 'tg', url, txt, phone: order.phone, items: order.items.map(x => x.n), method })); } catch (err) { /* ignore */ }
      cart = []; saveCart();
      // the order page goes into history first, so Back from Telegram lands on it
      history.pushState(null, '', '#/raxmet/' + id);
      render();
      if (openTg(url)) return;
      if (touch) { location.href = url; return; } // same tab, still inside the tap
      const w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (err) { /* ignore */ } } else location.href = url;
      return;
    }
    const btn = $('#coSend');
    sending = true; btn.disabled = true; btn.classList.add('busy');
    $('#coFail').innerHTML = '';
    let res = null;
    try {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order), signal: ac.signal });
      clearTimeout(to);
      res = await r.json().catch(() => null);
      if (!r.ok) res = null;
    } catch (err) { res = null; }
    sending = false; btn.disabled = false; btn.classList.remove('busy');
    if (res && res.ok) {
      try { sessionStorage.setItem(K.last, JSON.stringify({ id: res.id, phone: order.phone, items: order.items.map(x => x.n), method })); } catch (err) { /* ignore */ }
      cart = []; saveCart();
      location.hash = '#/raxmet/' + encodeURIComponent(res.id || 'ok');
      return;
    }
    failBox(order);
  }

  const failBox = order => {
    const txt = orderText(order);
    $('#coFail').innerHTML = `<div class="fail" role="alert"><b>Buyırtpa avtomat túrde jiberilmedi</b>
        <p>Baylanısta qátelik boldı. Buyırtpanı tómendegi usıllardıń biri menen jiberiń — sebetińiz saqlanıp tur.</p>
        ${TG ? `<a class="btn tg" href="${esc(tgLink(txt))}" ${touch ? '' : 'target="_blank" rel="noopener"'}>${IC.tg}Telegram arqalı jiberiw</a>` : ''}
        <a class="btn line" href="tel:${PHONE[1]}">${IC.phone}Qońırau etiw: ${esc(PHONE[0])}</a>
        <button class="btn line" type="button" data-act="copy-order">${IC.copy}Buyırtpa tekstin kóshiriw</button>
        <button class="btn ghost" type="submit" form="coForm">Qaytadan urınıp kóriw</button></div>`;
    $('#coFail').dataset.txt = txt;
    $('#coFail').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  V.thanks = id => {
    let last = null;
    try { last = JSON.parse(sessionStorage.getItem(K.last)); } catch (e) { /* ignore */ }
    const ph = last && last.phone ? phoneTxt(last.phone) : '';
    const more = `<section class="sec">${shead('Jáne qaraw múmkin')}${rail(IT.filter(x => !(last && last.items || []).includes(x.n)).filter((x, n) => n % 5 === 1))}</section>`;
    if (last && last.mode === 'tg' && last.url) {
      return {
        t: 'Telegramda jiberiń — Neo Doors',
        h: `<div class="wrap"><div class="done">
            <span class="tgc">${IC.tg}</span>
            <h1>Buyırtpańız tayın — Telegramda jiberiń</h1>
            <p class="oid">Buyırtpa nomeri: <b>№ ${esc(last.id)}</b></p>
            <ol class="tgsteps">
              <li><span><b>«Telegramda ashıw»</b> túymesin basıń</span></li>
              <li><span>Neo Doors chatı ashıladı, buyırtpa teksti jazılıp turadı</span></li>
              <li><span><b>«Jiberiw»</b> túymesin basıń</span></li>
            </ol>
            <div class="acts col">
              <a class="btn tg" href="${esc(last.url)}" ${touch ? '' : 'target="_blank" rel="noopener"'}>${IC.tg}Telegramda ashıw</a>
              <a class="btn line tgapp" href="${esc(tgApp(last.txt || ''))}">${IC.tg}Telegram qosımshasında ashıw</a>
              <button class="btn line" type="button" data-act="copy-last">${IC.copy}Tekstti kóshiriw</button>
            </div>
            <p class="muted">Telegram ashılmasa: tekstti kóshirip, Telegramda <b>${esc(PHONE[0])}</b> nomerine jiberiń yamasa qońırau etiń — <a href="tel:${PHONE[1]}"><b>${esc(PHONE[0])}</b></a>. ${esc(HOURS)}.</p>
            <p>Buyırtpa jiberilgennen keyin menedjer ${ph ? `<b>${esc(ph)}</b> nomerine` : 'sizge'} qońırau etip, baxası, ólshew hám jetkizip beriwdi kelisedi.</p>
          </div>${more}</div>`
      };
    }
    return {
      t: 'Raxmet! — Neo Doors',
      h: `<div class="wrap"><div class="done">
          <span class="okc">${IC.okBig}</span>
          <h1>Raxmet! Buyırtpańız qabıl etildi</h1>
          <p class="oid">Buyırtpa nomeri: <b>№ ${esc(decodeURIComponent(id))}</b></p>
          <p>Menedjer jaqın arada ${ph ? `<b>${esc(ph)}</b> nomerine` : 'sizge'} qońırau etip, baxası, ólshew hám jetkizip beriwdi kelisedi.</p>
          <p class="muted">${esc(HOURS)}</p>
          <div class="acts"><a class="btn red" href="#/">Bas betke qaytıw</a><a class="btn line" href="tel:${PHONE[1]}">${IC.phone}Dúkanǵa qońırau etiw</a></div>
        </div>${more}</div>`
    };
  };

  V.fav = () => {
    const list = [...fav].map(byN).filter(Boolean);
    if (!list.length) return { t: 'Saylanǵanlar — Neo Doors', h: empty('Saylanǵanlar bos', 'Unaǵan esiktegi ♡ belgisin basıń — ol usı jerde saqlanadı.', 'Esik saylaw', '#/', IC.heart) };
    return { t: 'Saylanǵanlar — Neo Doors', h: `<div class="wrap"><div class="phead"><h1>Saylanǵanlar</h1><span class="muted">${list.length} model</span></div>${grid(list)}</div>` };
  };

  V.katalog = () => ({
    t: 'Katalog — Neo Doors',
    h: `<div class="wrap"><div class="phead"><h1>Katalog</h1><span class="muted">${IT.length} model</span></div>
      <div class="klist">${CATS.map(c => `<a class="krow ${c.parent ? 'sub' : ''}" href="#/c/${c.k}"><img src="${c.img}" alt="" loading="lazy"><span><b>${esc(c.t)}</b><small>${c.items.length} model</small></span>${IC.right}</a>`).join('')}</div>
      <a class="krow flipk" href="../katalog.html"><span><b>Flipbook katalog</b><small>Betleri aylanatuǵın katalog</small></span>${IC.right}</a>
      <a class="krow flipk" href="../"><span><b>Neo Doors saytı</b><small>Dúkan haqqında, nasiya hám baylanıs</small></span>${IC.right}</a>
      ${C.instagram ? `<a class="krow flipk" href="https://www.instagram.com/${encodeURIComponent(C.instagram)}/" target="_blank" rel="noopener"><span><b>Instagram</b><small>@${esc(C.instagram)}</small></span>${IC.right}</a>` : ''}</div>`
  });

  V.how = () => ({
    t: 'Qalay buyırtpa beriledi — Neo Doors',
    h: `<div class="wrap">${crumbs([['Qalay buyırtpa beriledi']])}
      <div class="phead"><h1>Qalay buyırtpa beriledi</h1></div>
      <p class="lead">Saytta tańlaǵan esigińizdi bir minutta buyırtpa etesiz — qalǵanın biz isleymiz.</p>
      ${steps()}
      <div class="contact">
        <div><b>Dúkan</b><span>${esc(ADDRESS)}</span></div>
        <div><b>Telefon</b><a href="tel:${PHONE[1]}">${esc(PHONE[0])}</a></div>
        <div><b>Jumıs waqtı</b><span>${esc(HOURS)}</span></div>
      </div>
      <a class="btn red wide" href="#/">Esik saylawǵa ótiw</a></div>`
  });

  V.nf = () => ({ t: 'Tabılmadı — Neo Doors', h: empty('Bet tabılmadı', 'Bul bet joq yamasa ózgergen. Bas betten esik saylań.', 'Bas betke', '#/', IC.search) });

  /* ---------------- router ---------------- */
  const ROUTES = [
    [/^\/?$/, V.home], [/^\/c\/([\w-]+)$/, V.cat], [/^\/q\/(.*)$/, V.search], [/^\/p\/(\d+)$/, V.prod],
    [/^\/sebet$/, V.cart], [/^\/buyirtpa$/, V.checkout], [/^\/raxmet\/(.+)$/, V.thanks],
    [/^\/saylanganlar$/, V.fav], [/^\/katalog$/, V.katalog], [/^\/qalay$/, V.how]
  ];
  const TABS = { '/': 'home', '/katalog': 'cat', '/sebet': 'cart', '/saylanganlar': 'fav' };
  const stack = [];
  const scrolls = {};
  let cur = null, banTimer = 0;
  const path = () => (location.hash.replace(/^#/, '') || '/');

  const render = (soft = false) => {
    const h = path();
    let v = null;
    for (const [re, fn] of ROUTES) { const m = h.match(re); if (m) { v = fn(...m.slice(1)); break; } }
    if (!v) v = V.nf();
    clearInterval(banTimer);
    if (!soft) { clearTimeout(tt); $('#toast').classList.remove('on'); }
    app.innerHTML = v.h;
    document.title = v.t;
    document.body.className = v.cls || '';
    cur = h;
    if (twa && twa.BackButton) { try { if (h === '/') twa.BackButton.hide(); else twa.BackButton.show(); } catch (e) { /* old Telegram */ } }
    $$('[data-tab]').forEach(a => a.classList.toggle('on', TABS[h] === a.dataset.tab || (a.dataset.tab === 'cat' && /^\/(c|q|p)\//.test(h))));
    $$('#catRow a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + h));
    if (!/^\/q\//.test(h)) $('#sq').value = '';
    closeMenu();
    if (v.on) v.on();
    if (!soft) {
      const back = stack.length > 1 && stack[stack.length - 2] === h;
      if (back) stack.pop(); else stack.push(h);
      window.scrollTo(0, back ? (scrolls[h] || 0) : 0);
    }
  };
  const onCart = () => {
    counts();
    if (cur === '/sebet' || (cur === '/buyirtpa' && !cart.length)) { const y = scrollY; render(true); scrollTo(0, y); return; }
    $$('.card').forEach(c => { const i = byN(c.dataset.n); if (i) $('.cta', c).innerHTML = cta(i); });
    if (/^\/p\//.test(cur || '')) redrawBuy();
  };
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('scroll', () => { if (cur) scrolls[cur] = scrollY; }, { passive: true });
  addEventListener('hashchange', () => render());

  /* ---------------- banners ---------------- */
  function startBanners() {
    const tr = $('#btrack'); if (!tr) return;
    const dots = $$('.dots button');
    let k = 0;
    const show = j => { k = (j + BANNERS.length) % BANNERS.length; tr.scrollTo({ left: k * tr.clientWidth, behavior: 'smooth' }); };
    const mark = () => { k = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)); dots.forEach((d, j) => d.setAttribute('aria-current', j === k)); };
    tr.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    mark();
    const tick = () => { if (!document.hidden && !tr.matches(':hover')) show(k + 1); };
    const restart = () => { clearInterval(banTimer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) banTimer = setInterval(tick, 5500); };
    tr.addEventListener('pointerdown', restart);
    restart();
    tr._show = j => { show(j); restart(); };
    tr._k = () => k;
  }

  /* ---------------- header: categories row, menu, search ---------------- */
  $('#catRow').innerHTML = CATS.map(c => `<a href="#/c/${c.k}">${esc(c.t)}</a>`).join('') + '<a href="#/qalay">Qalay buyırtpa beriledi</a>';
  const menu = $('#catMenu'), catBtn = $('#catBtn');
  menu.innerHTML = `<div class="wrap mgrid">${CATS.map(c => `<a class="mi ${c.parent ? 'sub' : ''}" href="#/c/${c.k}"><img src="${c.img}" alt="" loading="lazy"><span><b>${esc(c.t)}</b><small>${c.items.length} model</small></span></a>`).join('')}</div>`;
  function closeMenu() { menu.hidden = true; catBtn.setAttribute('aria-expanded', 'false'); catBtn.classList.remove('open'); }
  catBtn.addEventListener('click', () => {
    if (matchMedia('(max-width: 760px)').matches) { location.hash = '#/katalog'; return; }
    const open = menu.hidden;
    menu.hidden = !open; catBtn.setAttribute('aria-expanded', open); catBtn.classList.toggle('open', open);
  });

  const sq = $('#sq'), sugg = $('#sugg');
  const showSugg = () => {
    const q = sq.value.trim();
    const hits = q ? find(q) : [];
    if (!q) { sugg.hidden = true; return; }
    sugg.innerHTML = hits.length
      ? hits.slice(0, 6).map(i => `<a href="#/p/${i.n}"><img src="${i.th}" alt=""><span><b>${esc(i.name)}</b><small>${typeT(i)} · ${esc(serT(i))}</small></span></a>`).join('') +
        `<button type="submit">${IC.search}Barlıq nátiyjeler · ${hits.length}</button>`
      : '<p>Hesh nárse tabılmadı</p>';
    sugg.hidden = false;
  };
  sq.addEventListener('input', showSugg);
  sq.addEventListener('focus', showSugg);
  sq.addEventListener('keydown', e => { if (e.key === 'Escape') { sugg.hidden = true; sq.blur(); } });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#search')) sugg.hidden = true;
    if (!e.target.closest('#catMenu,#catBtn')) closeMenu();
  });
  sugg.addEventListener('click', e => { if (e.target.closest('a')) { sugg.hidden = true; sq.blur(); } });
  $('#search').addEventListener('submit', e => {
    e.preventDefault();
    const q = sq.value.trim();
    sugg.hidden = true; sq.blur();
    if (q) location.hash = '#/q/' + encodeURIComponent(q);
  });

  /* ---------------- image viewer ---------------- */
  const viewer = $('#viewer');
  const openViewer = (src, alt) => { $('#vImg').src = src; $('#vImg').alt = alt || ''; try { viewer.showModal(); } catch (e) { viewer.setAttribute('open', ''); } };
  const closeViewer = () => { try { viewer.close(); } catch (e) { viewer.removeAttribute('open'); } };
  $('#vClose').onclick = closeViewer;
  viewer.addEventListener('click', e => { if (e.target === viewer || e.target.id === 'vImg') closeViewer(); });

  // desktop: the photo zooms in under the mouse
  app.addEventListener('pointermove', e => {
    const z = e.target.closest('#pzoom'); if (!z || e.pointerType !== 'mouse') return;
    const r = z.getBoundingClientRect(), img = $('img', z);
    img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    z.classList.add('zin');
  });
  app.addEventListener('pointerout', e => { const z = e.target.closest('#pzoom'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('zin'); });

  /* ---------------- clicks ---------------- */
  if (twa) {
    try { twa.BackButton.onClick(() => { if (stack.length > 1) history.back(); else location.hash = '#/'; }); } catch (e) { /* old Telegram */ }
    // links leaving the shop: t.me inside Telegram, other sites in the browser
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]'); if (!a) return;
      const href = a.href;
      if (/^https:\/\/t\.me\//.test(href)) { if (openTg(href)) e.preventDefault(); return; }
      if (/^https?:/.test(href) && new URL(href).origin !== location.origin) { try { twa.openLink(href); e.preventDefault(); } catch (err) { /* let the browser try */ } }
    }, true);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add],[data-inc],[data-dec],[data-del],[data-fav],[data-act],[data-size],[data-pq],[data-ban],#pzoom');
    if (!t) return;
    const d = t.dataset;
    if (t.id === 'pzoom') { const i = byN(P.n); if (i) openViewer(i.big, i.name); return; }
    if (d.add) { addLine(+d.add); toast('Sebetke qosıldı', ['Sebetke ótiw', '#/sebet']); return; }
    if ('inc' in d || 'dec' in d || 'del' in d) {
      const key = t.closest('[data-line]').dataset.line, l = cart.find(x => lineKey(x) === key);
      if (!l) return;
      setQ(key, 'del' in d ? 0 : l.q + ('inc' in d ? 1 : -1));
      return;
    }
    if (d.fav) { e.preventDefault(); toast(toggleFav(d.fav) ? 'Saylanǵanlarǵa qosıldı' : 'Saylanǵanlardan alındı', fav.size ? ['Kóriw', '#/saylanganlar'] : null); if (cur === '/saylanganlar') render(true); return; }
    if (d.size) { P.custom = d.size === 'c'; P.added = false; redrawBuy(); if (P.custom) $('#dw').focus(); return; }
    if (d.pq) { P.q = Math.max(1, Math.min(99, P.q + +d.pq)); P.added = false; redrawBuy(); return; }
    if (d.ban) { const tr = $('#btrack'); if (tr && tr._show) tr._show(+d.ban); return; }
    switch (d.act) {
      case 'ban-prev': case 'ban-next': { const tr = $('#btrack'); if (tr && tr._show) tr._show(tr._k() + (d.act === 'ban-next' ? 1 : -1)); return; }
      case 'buy-add': case 'buy-now': case 'buy-nasiya': {
        if (!sizeOk()) {
          toast('Ólshemdi millimetrde jazıń: eni 300–3000, biyikligi 1000–3500');
          const bad = !(+P.w >= 300 && +P.w <= 3000) ? '#dw' : '#dh';
          const el = $(bad); if (el) { el.closest('label').classList.add('bad'); el.focus(); }
          return;
        }
        if (d.act !== 'buy-add') { // straight to the order form; Nasiya preselects that payment
          if (!P.added) addLine(P.n, P.q, sizeOf());
          wantPay = d.act === 'buy-nasiya' ? 'nasiya' : '';
          location.hash = '#/buyirtpa'; return;
        }
        addLine(P.n, P.q, sizeOf());
        P.added = true; redrawBuy();
        toast('Sebetke qosıldı', ['Sebetke ótiw', '#/sebet']);
        return;
      }
      case 'copy-order': case 'copy-last': {
        let txt = '';
        if (d.act === 'copy-order') txt = $('#coFail').dataset.txt || '';
        else try { txt = (JSON.parse(sessionStorage.getItem(K.last)) || {}).txt || ''; } catch (err) { /* ignore */ }
        const ok = () => toast('Tekst kóshirildi');
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, () => prompt('Kóshiriń:', txt));
        else prompt('Kóshiriń:', txt);
      }
    }
  });
  app.addEventListener('input', e => {
    if (e.target.id === 'dw' || e.target.id === 'dh') {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
      P[e.target.id === 'dw' ? 'w' : 'h'] = e.target.value;
      e.target.closest('label').classList.remove('bad');
      if (P.added) { P.added = false; redrawBuy(); }
    }
  });

  /* ---------------- static bits ---------------- */
  const telA = a => { a.href = 'tel:' + PHONE[1]; };
  telA($('#tlPhone')); $('#tlPhone span').textContent = PHONE[0];
  telA($('#fPhone')); $('#fPhone').textContent = PHONE[0];
  $('#tlCity').textContent = C.city || 'Nókis';
  $('#tlDel').textContent = 'Jetkizip beriw: ' + DELIVERY;
  $('#fAddr').textContent = ADDRESS;
  $('#fHours').textContent = HOURS;
  $('#fYear').textContent = new Date().getFullYear();
  $('#fCats').innerHTML = CATS.filter(c => !c.parent).concat(CATS.filter(c => c.parent)).map(c => `<a href="#/c/${c.k}">${esc(c.t)}</a>`).join('');
  ['#fIg', '#tlIg'].forEach(q => { if (C.instagram) $(q).href = 'https://www.instagram.com/' + encodeURIComponent(C.instagram) + '/'; else $(q).hidden = true; });
  if (TG) { $('#fTg').href = tgBase(); $('#fTg').hidden = false; }

  counts();
  render();
})();
