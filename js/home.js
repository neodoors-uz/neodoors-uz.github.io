/* Neo Doors — bas bet: doors come from js/items.js, shop details from dukan/config.js */
(() => {
  'use strict';
  const IT = window.NEO_ITEMS || [];
  const C = window.NEO_SHOP || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // light copies of the door photos (tools/webp.py): 480 px for cards, full size for sharp screens
  const mid = i => i.img.replace('img/doors/', 'img/m/').replace(/\.jpg$/, '.webp');
  const big = i => i.img.replace(/\.jpg$/, '.webp');
  // browsers without WebP (very old iPhones) get the JPG instead
  document.addEventListener('error', e => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && /\.webp(\?|$)/.test(t.currentSrc || t.src) && !t.dataset.fb) {
      t.dataset.fb = '1'; t.removeAttribute('srcset');
      t.src = t.src.replace(/img\/(?:m|doors)\/(\d+)\.webp/, 'img/doors/$1.jpg');
    }
  }, true);
  const pad = n => String(n).padStart(2, '0');
  const set = (sel, v) => { if (v) $$(sel).forEach(e => { e.textContent = v; }); };

  const SER = [
    { k: 'rossiya-krashenye', t: 'Rossiya krashenye' },
    { k: 'eko-shpon', t: 'Eko shpon' },
    { k: 'mestnye-krashenye', t: 'Mestnye krashenye' },
    { k: 'bella', t: 'Bella' },
    { k: 'skinovyy', t: 'Skinovyy' }
  ].filter(s => IT.some(i => i.s === s.k));
  const ent = IT.filter(i => i.s === 'entrance');
  const inn = IT.filter(i => i.s !== 'entrance');
  const serT = i => (SER.find(s => s.k === i.s) || {}).t || '';

  /* ---------- shop details: one source for the whole site (dukan/config.js) ---------- */
  if (C.phone) {
    $$('[data-phone]').forEach(a => { a.href = 'tel:' + C.phone[1]; });
    set('[data-phone-text]', C.phone[0]);
  }
  set('[data-city]', C.city);
  set('[data-address]', C.address);
  set('[data-hours]', C.hours);
  set('[data-delivery]', C.delivery);
  const tg = String(C.telegram || '').trim().replace(/^@/, '');
  if (tg) $$('[data-tg]').forEach(a => { a.href = /^\+?\d[\d\s-]{8,}$/.test(tg) ? 'https://t.me/+' + tg.replace(/\D/g, '') : 'https://t.me/' + encodeURIComponent(tg); });
  else $$('[data-tg]').forEach(a => { a.hidden = true; });
  const ig = String(C.instagram || '').trim().replace(/^@/, '');
  if (ig) {
    const url = 'https://www.instagram.com/' + encodeURIComponent(ig) + '/';
    $$('[data-ig]').forEach(a => { a.href = url; a.textContent = '@' + ig; });
    $$('[data-ig-link]').forEach(a => { a.href = url; });
  } else $$('[data-ig],[data-ig-link]').forEach(a => { (a.closest('.info > div') || a).hidden = true; });
  $('#yr').textContent = new Date().getFullYear();

  // instalments: the terms are free text; draw the split only when they read like "30% … 6 ay"
  if (C.nasiya === false) $$('[data-nasiya-row]').forEach(e => { e.hidden = true; });
  else if (C.nasiya) {
    const txt = String(C.nasiya);
    set('[data-nasiya]', txt);
    const pct = /(\d{1,2})\s*%/.exec(txt), mon = /(\d{1,2})\s*ay/i.exec(txt);
    if (pct && mon && +mon[1] <= 12) {
      $('#splitPct').textContent = pct[1] + '%';
      $('#splitBar').style.width = pct[1] + '%';
      $('#splitMonths').innerHTML = Array.from({ length: +mon[1] }, (_, k) => `<span>${k + 1}</span>`).join('');
      $('#splitNote').textContent = `qalǵanı — ${mon[1]} ay ishinde`;
      $('#split').hidden = false;
    }
  }

  if (!IT.length) return;

  /* ---------- counts ---------- */
  const N = { all: IT.length, ent: ent.length, inn: inn.length, ser: SER.length };
  $$('[data-count]').forEach(e => { e.textContent = N[e.dataset.count]; });

  /* ---------- door cards ---------- */
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 7l5 5-5 5"/></svg>';
  const card = i => `<a class="dc" href="dukan/#/p/${i.n}">
      <span class="ph"><img src="${mid(i)}" srcset="${mid(i)} 480w, ${big(i)} 700w" sizes="(max-width: 760px) 160px, 280px" alt="${esc(i.name)}" loading="lazy" decoding="async" width="700" height="933"><span class="no">№ ${pad(i.n)}</span><span class="go">${arrow}</span></span>
      <b>${esc(i.code || i.name)}</b><small>${esc(i.s === 'entrance' ? i.spec : serT(i) + ' seriyası')}</small></a>`;

  // hero captions follow the list, so a renamed model is renamed here too
  $$('[data-leaf]').forEach(a => {
    const i = IT.find(x => x.n === +a.dataset.leaf);
    if (!i) return;
    $('img', a).alt = i.name;
    $('.cap b', a).textContent = i.code || i.name;
    $('.cap small', a).textContent = i.s === 'entrance' ? 'Sirtqi esik' : 'Ishki esik';
  });

  /* ---------- entrance rail ---------- */
  const rail = $('#railEnt');
  rail.innerHTML = ent.map(card).join('') +
    `<a class="dc all" href="dukan/#/c/sirtqi"><span class="ph"><span class="allin"><b>${ent.length}</b>Barlıq sirtqi esikler${arrow}</span></span></a>`;
  const rb = $$('[data-rail]');
  const railState = () => {
    const max = rail.scrollWidth - rail.clientWidth - 2;
    rb[0].disabled = rail.scrollLeft <= 2;
    rb[1].disabled = rail.scrollLeft >= max;
  };
  rb.forEach(b => b.addEventListener('click', () => rail.scrollBy({ left: +b.dataset.rail * Math.max(280, rail.clientWidth * 0.7), behavior: 'smooth' })));
  rail.addEventListener('scroll', railState, { passive: true });
  addEventListener('resize', railState);
  railState();

  /* ---------- interior doors by series ---------- */
  const mix = list => { // one from each series in turn, so "all" shows every series
    const by = SER.map(s => list.filter(i => i.s === s.k)), out = [];
    for (let r = 0; out.length < list.length; r++) by.forEach(g => { if (g[r]) out.push(g[r]); });
    return out;
  };
  const TABS = [{ k: 'ishki', t: 'Hámmesi', items: mix(inn) }, ...SER.map(s => ({ ...s, items: inn.filter(i => i.s === s.k) }))];
  const tabs = $('#tabs'), grid = $('#gridInn'), more = $('#moreInn');
  tabs.innerHTML = TABS.map((t, k) => `<button class="tab" type="button" role="tab" data-tab="${k}" aria-selected="${!k}" tabindex="${k ? -1 : 0}">${esc(t.t)}<small>${t.items.length}</small></button>`).join('');
  const show = k => {
    const t = TABS[k];
    $$('.tab', tabs).forEach((b, n) => { b.setAttribute('aria-selected', n === k); b.tabIndex = n === k ? 0 : -1; });
    grid.innerHTML = t.items.slice(0, 8).map(card).join('');
    more.href = 'dukan/#/c/' + t.k;
    more.firstChild.textContent = k ? `${t.t} · ${t.items.length} model` : `Barlıq ishki esikler · ${t.items.length}`;
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) show(+b.dataset.tab); });
  tabs.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const all = $$('.tab', tabs), cur = all.findIndex(b => b.getAttribute('aria-selected') === 'true');
    const next = (cur + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length;
    show(next); all[next].focus(); e.preventDefault();
  });
  show(0);

  /* ---------- header ---------- */
  const hd = $('#hd'), menuBtn = $('#menuBtn');
  const stuck = () => hd.classList.toggle('stuck', scrollY > 12);
  addEventListener('scroll', stuck, { passive: true });
  stuck();
  const menu = on => { hd.classList.toggle('open', on); menuBtn.setAttribute('aria-expanded', on); };
  menuBtn.addEventListener('click', () => menu(!hd.classList.contains('open')));
  $('#nav').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  /* ---------- sections ease in as they are reached ---------- */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const els = $$('.sec-hd, .rail, .doorway, .tabs, .grid, .more, .steps li, .nasiya-grid > *, .tile, .contact-grid > *');
    const io = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => { if (e.getBoundingClientRect().top > innerHeight * 0.9) { e.classList.add('rv'); io.observe(e); } });
  }
})();
