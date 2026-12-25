/* Neo Doors — flipbook katalog: one door per page */
{
  const IT = window.NEO_ITEMS || [];
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const th = i => i.img.replace('img/doors/', 'img/thumbs/');
  // the pages show the WebP copy of each photo (tools/webp.py); the PDF build swaps the JPG back in
  const big = i => i.img.replace(/\.jpg$/, '.webp');
  // browsers without WebP (very old iPhones) get the JPG instead
  document.addEventListener('error', e => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && /\.webp(\?|$)/.test(t.currentSrc || t.src) && !t.dataset.fb) {
      t.dataset.fb = '1'; t.removeAttribute('srcset');
      t.src = t.src.replace(/img\/(?:m|doors)\/(\d+)\.webp/, 'img/doors/$1.jpg');
    }
  }, true);

  /* ---------------- content ---------------- */
  const SER = [
    { k: 'rossiya-krashenye', t: 'Rossiya krashenye', d: 'Boyalǵan ishki esikler' },
    { k: 'eko-shpon', t: 'Eko shpon', d: 'Eko shpon qaplamalı ishki esikler' },
    { k: 'mestnye-krashenye', t: 'Mestnye krashenye', d: 'Jergilikli boyalǵan ishki esikler' },
    { k: 'bella', t: 'Bella', d: 'Ishki esikler seriyası' },
    { k: 'skinovyy', t: 'Skinovyy', d: 'Ishki esikler seriyası' }
  ];
  const PH = [['+998 90 897 33 77', '+998908973377']];
  const HOURS = 'Seysenbi–Jeksenbi: 09:00–18:00';
  const IG = String((window.NEO_SHOP || {}).instagram || '').trim().replace(/^@/, '');
  const IGU = IG ? 'https://www.instagram.com/' + encodeURIComponent(IG) + '/' : '';
  const byN = n => IT.find(i => i.n === n);
  const ent = IT.filter(i => i.s === 'entrance');
  const inter = IT.filter(i => i.s !== 'entrance');
  SER.forEach(s => { s.items = IT.filter(i => i.s === s.k); });
  const serT = i => i.s === 'entrance' ? 'Sirtqi esikler' : (SER.find(s => s.k === i.s) || {}).t;
  const typeT = i => i.s === 'entrance' ? 'Sirtqi esik' : 'Ishki esik';

  /* ---------------- page plan: one door per page ---------------- */
  const plan = [{ t: 'cover' }, { t: 'about' }, { t: 'toc' }, { t: 'idx', ent: 1, items: ent }];
  ent.forEach(i => plan.push({ t: 'door', i }));
  plan.push({ t: 'div' });
  SER.forEach(s => {
    plan.push({ t: 'idx', s, items: s.items });
    s.items.forEach(i => plan.push({ t: 'door', i }));
  });
  plan.push({ t: 'steps' }, { t: 'contact' });
  if (plan.length % 2 === 0) plan.push({ t: 'steps' }); // keeps the back cover on a left page
  plan.push({ t: 'back' });
  const N = plan.length;

  const P = {};
  plan.forEach((pg, i) => {
    const n = i + 1;
    if (pg.t === 'idx' && pg.ent) P.ent = n;
    if (pg.t === 'idx' && pg.s) pg.s.p0 = n;
    if (pg.t === 'div') P.interior = n;
    if (pg.t === 'steps' && !P.steps) P.steps = n;
    if (pg.t === 'contact') P.contact = n;
    if (pg.t === 'door') pg.i.p = n;
  });
  const range = list => list[0].p + '–' + list[list.length - 1].p;

  /* ---------------- page templates ---------------- */
  const IC = {
    ok: '<svg viewBox="0 0 24 24"><path d="M8.5 12.5l2.5 2.5 4.5-5"/><circle cx="12" cy="12" r="9"/></svg>',
    truck: '<svg viewBox="0 0 24 24"><rect x="2.5" y="7" width="12.5" height="10" rx="1.5"/><path d="M15 10h3.5l3 3.5V17H15z"/><circle cx="7" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/></svg>',
    ruler: '<svg viewBox="0 0 24 24"><path d="M3 15.5L15.5 3 21 8.5 8.5 21z"/><path d="M7 11.5l2 2M10 8.5l2 2M13 5.5l2 2"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M4 20.5V9.5l8-6 8 6v11"/><path d="M9.5 20.5V14h5v6.5"/></svg>',
    zoom: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M8 11h6M11 8v6"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>'
  };
  const wm = '<span class="wm"><b>NEO</b>DOORS</span>';
  const ft = n => `<div class="ft"><b>${n}</b><span>Neo Doors · Esikler katalogı 2026</span></div>`;
  const tel = () => PH.map(p => `<a href="tel:${p[1]}">${p[0]}</a>`).join('');
  const tocRow = (title, note, page, sub) => {
    const nt = note ? `<small>${esc(note)}</small>` : '';
    return `<button class="tr${sub ? ' sub' : ''}" type="button" data-go="${page}"><b>${esc(title)}</b>${sub ? nt + `<i>${page}</i>` : `<i>${page}</i>` + nt}</button>`;
  };
  // size by length, then one step smaller while the widest word would not fit the text column,
  // so a code never breaks inside a word (MMA27 has wide capitals, "коричневый" is long)
  const wordW = w => [...w].reduce((a, c) => a + (/[MWМШЩЖЮ]/.test(c) ? 1.3 : 1), 0);
  const titleSize = s => {
    const fits = [5.2, 6.5, 9, 12]; // widest word, in letters, that '', m, s and xs hold
    const widest = Math.max(...s.split(/\s+/).map(wordW));
    let k = s.length <= 5 ? 0 : s.length <= 8 ? 1 : s.length <= 14 ? 2 : 3;
    while (k < 3 && widest > fits[k]) k++;
    return ['', 'm', 's', 'xs'][k];
  };

  const T = {
    cover: () => ({
      cls: 'dk cover', hard: 1,
      html: `<div class="bg"><img src="${big(byN(19))}" alt="" style="object-position:50% 40%"></div>
      <div class="cv">
        <div class="row"><img src="img/logo.webp" alt="Neo Doors"><div class="yr">Katalog<b>2026</b></div></div>
        <div class="ey">Nókis · Aǵash Bazar</div>
        <h1>Úy esikten <em>baslanadı</em></h1>
        <div class="sub">Sirtqi hám ishki esikler · ${IT.length} model</div>
        <div class="bt"><span>Sapalı. Bekkem. Esikler.</span><b>${PH[0][0]}</b></div>
      </div>`
    }),
    about: n => ({
      cls: '',
      html: `<div class="ab-img"><img src="${big(byN(1))}" alt="${esc(byN(1).name)}"></div>
      <div class="ab">
        <div class="ey">Neo Doors · Nókis</div>
        <h2>Esik — úyińizdiń <em>birinshi tásiri</em></h2>
        <p>Biz siz ushın isenimli, sapalı hám kórkem esiklerdi usınamız. Bul katalogta bar bolǵan modellerdiń bir bólimi — tolıq katalogtı shou-rumda kóriwińiz múmkin.</p>
        <div class="facts"><div><b>150+</b><span>katalogta model</span></div><div><b>1–2</b><span>kúnde jetkiziw</span></div><div><b>Kepillik</b><span>barlıq ónimge</span></div></div>
        <div class="svc">
          <div>${IC.ok}<p style="margin:0"><b>Kepillik</b><span>barlıq ónimge</span></p></div>
          <div>${IC.truck}<p style="margin:0"><b>Jetkiziw</b><span>Nókis boyınsha</span></p></div>
          <div>${IC.home}<p style="margin:0"><b>Arnaulı buyırtpa</b><span>ólshem hám tús boyınsha</span></p></div>
          <div>${IC.ruler}<p style="margin:0"><b>Ólshew hám ornatıw</b><span>spesialist úyińizge keledi</span></p></div>
        </div>
      </div>${ft(n)}`
    }),
    toc: n => ({
      cls: '',
      html: `<div class="toc"><h2>Mazmunı</h2>
        ${tocRow('Biz haqqımızda', '', 2)}
        ${tocRow('Sirtqi esikler', ent.length + ' model · ' + range(ent) + ' betler', P.ent)}
        ${tocRow('Ishki esikler', inter.length + ' model · ' + SER.length + ' seriya', P.interior)}
        ${SER.map(s => tocRow(s.t, s.items.length + ' model', s.p0, 1)).join('')}
        ${tocRow('Buyırtpa beriw', 'ólshew, jetkiziw, ornatıw', P.steps)}
        ${tocRow('Baylanıs', 'telefon, mánzil, jumıs waqtı', P.contact)}
      </div>
      <div class="mos">${[5, 12, 16, 31, 46].map(k => `<img src="${th(byN(k))}" alt="" loading="lazy">`).join('')}</div>${ft(n)}`
    }),
    // section index: every model of the section with its page number
    idx: (n, pg) => {
      const L = pg.items, c = L.length > 12 ? 5 : L.length > 8 ? 5 : L.length > 6 ? 4 : L.length > 4 ? 3 : 2;
      const head = pg.ent
        ? `<div class="ey">${L.length} model · ${range(L)} betler</div><h2>Sirtqi <em>esikler</em></h2><span class="led"></span><p>Úyińizdi qorǵaytuǵın bekkem metall esikler — zamanagóy hám klassikalıq dizaynda.</p>`
        : `<div class="ey">${L.length} model · ${range(L)} betler</div><h2>${esc(pg.s.t)}</h2><span class="led"></span><p>${esc(pg.s.d)}. Modeldi basıń — óz betine ótesiz.</p>`;
      return {
        cls: pg.ent ? 'dk' : 'cr',
        html: `<div class="ix">${wm}${head}</div>
        <div class="ixg" style="grid-template-columns:repeat(${c},minmax(0,1fr))">${L.map(i =>
          `<button class="it" type="button" data-go="${i.p}" aria-label="${esc(i.name)}, ${i.p}-bet"><img src="${th(i)}" alt="" loading="lazy"><span><b>${esc(i.code)}</b><i>${i.p}</i></span></button>`).join('')}</div>${ft(n)}`
      };
    },
    // one door per page, laid out like the reference: tall door photo, material close-up, title, spec table
    door: (n, pg) => {
      const i = pg.i, dark = i.s === 'entrance';
      const desc = dark ? i.spec + '.' : `${typeT(i)}, ${serT(i)} seriyası. Arnaulı ólshem hám tús boyınsha da buyırtpa beriw múmkin.`;
      return {
        cls: 'door' + (dark ? ' dr' : ''),
        html: `<div class="dt" style="background-image:url('${esc(big(i))}')"></div>
        ${wm}
        <button class="ph pc" type="button" data-n="${i.n}" aria-label="${esc(i.name)} — úlken súwret"><img src="${esc(big(i))}" alt="${esc(i.name)}" loading="lazy" decoding="async"><span class="zoom">${IC.zoom}</span></button>
        <button class="vb" type="button" data-v="${i.n}" aria-label="${esc(i.code)} — videosı">${IC.play}<span>Video</span></button>
        <div class="tx">
          <span class="ey">${esc(typeT(i))} · № ${pad(i.n)}</span>
          <h3 class="${titleSize(i.code)}">${esc(i.code)}</h3>
          ${dark ? '' : `<span class="sr">${esc(serT(i))}</span>`}
          <span class="led"></span>
          <p class="ds">${esc(desc)}</p>
          <dl>
            <div><dt>Kodı</dt><dd>${esc(i.code)}</dd></div>
            <div><dt>Túri</dt><dd>${esc(typeT(i))}</dd></div>
            <div><dt>Seriya</dt><dd>${esc(serT(i))}</dd></div>
            <div><dt>Baxası</dt><dd>${i.price > 0 ? String(i.price).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' swm' : 'soraw boyınsha'}</dd></div>
          </dl>
          <div class="tl">${PH[0][0]}<small>${HOURS}</small></div>
        </div>
        <span class="pn">${n}</span>`
      };
    },
    div: n => ({
      cls: 'dk dv',
      html: `<div class="bg"><img src="${big(byN(31))}" alt="" style="object-position:50% 30%"></div>
      <div class="dvc">${wm}
        <div class="ey">${inter.length} model · ${SER.length} seriya</div>
        <h2>Ishki <em>esikler</em></h2>
        <span class="led"></span>
        <div class="sl">${SER.map(s => tocRow(s.t, s.items.length + ' model', s.p0)).join('')}</div>
        ${ft(n)}
      </div>`
    }),
    steps: n => ({
      cls: 'cr',
      html: `<div class="st"><h2>Buyırtpa beriw <em>ańsat</em></h2>
        <p class="lead">Katalogtan unaǵan modeldi belgileń — qalǵanın biz isleymiz.</p>
        <div class="steps">
          <div><em>1</em><p style="margin:0"><b>Modeldi saylań</b><span>Usı katalogtan esikti saylań yamasa shou-rumǵa kelip tiri kóriń.</span></p></div>
          <div><em>2</em><p style="margin:0"><b>Ólshew</b><span>Spesialist úyińizge kelip, esik ornın dál ólshep beredi.</span></p></div>
          <div><em>3</em><p style="margin:0"><b>Jetkiziw</b><span>Nókis boyınsha 1–2 kún ishinde jetkizip beremiz.</span></p></div>
          <div><em>4</em><p style="margin:0"><b>Ornatıw hám kepillik</b><span>Esikti ornatamız, barlıq ónimge kepillik beriledi.</span></p></div>
        </div>
      </div>
      <div class="strip">${[26, 44, 60].map(k => `<img src="${big(byN(k))}" alt="" loading="lazy">`).join('')}</div>${ft(n)}`
    }),
    contact: n => ({
      cls: '',
      html: `<div class="ct"><h2>Baylanıs</h2>
        <p class="lead">Biz benen baylanısıń — stilińizge say esik saylap beremiz.</p>
        <div class="ph2">${tel()}<small>${HOURS}</small></div>
        <dl>
          <dt>Mánzil</dt><dd>Qaraqalpaqstan Respublikası, Nókis qalası, Aǵash Bazar bazarı, «Neo Doors» dúkanı</dd>
          <dt>Shou-rum</dt><dd>Kiriw aldında avtoturaq bar</dd>
          <dt>Sayt</dt><dd>neodoors-uz.github.io</dd>${IG ? `
          <dt>Instagram</dt><dd><a href="${IGU}" target="_blank" rel="noopener">@${esc(IG)}</a></dd>` : ''}
        </dl>
      </div>
      <div class="ct-img"><img src="${big(byN(44))}" alt="" loading="lazy"></div>${ft(n)}`
    }),
    back: () => ({
      cls: 'dk back', hard: 1,
      html: `<img class="lg" src="img/logo.webp" alt="Neo Doors">
      <p class="tg">Sapalı. Bekkem. Esikler.</p>
      <span class="led"></span>
      <div class="bk">${tel()}<span>${HOURS}</span><span>Nókis · Aǵash Bazar · «Neo Doors» dúkanı</span>${IG ? `<a class="ig" href="${IGU}" target="_blank" rel="noopener">Instagram · @${esc(IG)}</a>` : ''}</div>
      <div class="cp">© 2026 Neo Doors</div>`
    })
  };

  const R = plan.map((pg, i) => {
    const r = T[pg.t](i + 1, pg);
    r.side = i === 0 ? 'r' : (i % 2 ? 'l' : 'r');
    return r;
  });
  const pageHTML = () => R.map((r, i) =>
    `<div class="page ${r.side}${r.hard ? ' hard' : ''}"${r.hard ? ' data-density="hard"' : ''} data-p="${i + 1}"><div class="pg ${r.cls}">${r.html}</div></div>`
  ).join('');

  /* ---------------- viewer ---------------- */
  const stage = $('#stage'), book = $('#book'), pgi = $('#pgi');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RATIO = 600 / 877;
  const ZOOMS = [1, 1.6, 2.4];
  let pf = null, mode = null, cur = 0, zi = 0, auto = null, snd = true, shadow = null;
  try { snd = localStorage.getItem('neo-sound') !== '0'; } catch (e) { /* no storage */ }

  const fit = () => {
    const cs = getComputedStyle(stage);
    const aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const m = (aw < 600 || aw / ah < 1.0) ? 'portrait' : 'landscape';
    const pw = Math.max(120, Math.min(m === 'portrait' ? aw : aw / 2, ah * RATIO));
    return { m, w: Math.floor((m === 'portrait' ? 1 : 2) * pw * ZOOMS[zi]) };
  };
  const size = w => {
    book.style.width = w + 'px';
    book.style.maxWidth = 'none';
    book.style.minWidth = '0';
    book.style.minHeight = '0';
  };

  const build = start => {
    const f = fit();
    if (pf) {
      // tear down without removing #book (PageFlip.destroy() would delete it)
      try { pf.getRender().stopped = true; pf.getUI().destroy(); } catch (e) { /* already gone */ }
      pf = null;
    }
    book.removeAttribute('style');
    book.className = '';
    book.innerHTML = pageHTML();
    size(f.w);
    mode = f.m;
    pf = new St.PageFlip(book, {
      width: 600, height: 877, size: 'stretch',
      minWidth: mode === 'portrait' ? 100000 : 40, maxWidth: 5000, minHeight: 40, maxHeight: 8000,
      usePortrait: mode === 'portrait', showCover: true, autoSize: true,
      drawShadow: true, maxShadowOpacity: 0.5, flippingTime: reduce ? 250 : 900,
      mobileScrollSupport: false, clickEventForward: true, useMouseEvents: true,
      swipeDistance: 30, showPageCorners: !matchMedia('(pointer: coarse)').matches, disableFlipByClick: false, startPage: start
    });
    pf.loadFromHTML(book.querySelectorAll('.page'));
    size(f.w);
    book.classList.add(mode === 'portrait' ? 'pm' : 'lm');
    pf.update();
    shadow = document.createElement('div');
    shadow.className = 'bsh';
    book.prepend(shadow);
    const pan = document.createElement('div');
    pan.className = 'pan';
    book.appendChild(pan);
    bindPan(pan);
    pf.on('flip', e => { cur = e.data; sync(); });
    pf.on('changeState', e => { if (e.data === 'flipping') flipSound(); });
    cur = pf.getCurrentPageIndex();
    sync();
    if (!$('#tbar').hidden) renderStrip();
  };

  const relayout = () => {
    if (!pf) return;
    const f = fit();
    if (f.m !== mode) { build(cur); return; }
    size(f.w);
    pf.update();
    sync();
  };

  // pages visible now (1-based)
  const spread = i => {
    if (mode === 'portrait' || i === 0) return [i + 1];
    const s = i % 2 ? i : i - 1;
    return s + 1 >= N ? [N] : [s + 1, Math.min(s + 2, N)];
  };

  const sync = () => {
    const sp = spread(cur);
    pgi.value = sp.join('-') + '/' + N;
    const atStart = cur <= 0, atEnd = sp[sp.length - 1] >= N;
    ['#bFirst', '#bPrev', '#sPrev'].forEach(s => { $(s).disabled = atStart; });
    ['#bLast', '#bNext', '#sNext'].forEach(s => { $(s).disabled = atEnd; });
    try { history.replaceState(null, '', '#bet-' + sp[0]); } catch (e) { /* sandboxed */ }
    // drop shadow under the visible pages only
    if (shadow) {
      const half = mode === 'landscape' && sp.length === 1;
      shadow.style.left = half && sp[0] === 1 ? '50%' : '0';
      shadow.style.width = half ? '50%' : '100%';
    }
    $$('.ti').forEach(t => t.classList.toggle('cur', t.dataset.pages.split(',').some(p => sp.includes(+p))));
    $$('#sBody .te').forEach(t => t.classList.toggle('cur', sp.includes(+t.dataset.go)));
    preloadAround(sp[0]);
    if (atEnd && auto) toggleAuto(false);
  };

  /* ---- one-page (phone) turning ----
     StPageFlip redraws the turning page's clip-path on every frame. On phones (the Instagram
     browser included) painting could not keep up, so pieces of other pages flashed through and
     the page seemed to shake. In one-page mode a copy of the page instead swings about its
     left edge with a 3D transform, which the GPU animates without repainting anything. */
  let turning = null;
  const pageEl = i => { try { return pf.getPage(i).getElement(); } catch (e) { return null; } };
  const swing = (n, abs) => {
    if (turning) turning.done();
    if (!pf) return;
    const from = cur, to = Math.max(0, Math.min(N - 1, abs ? n : cur + n));
    if (to === from) return;
    const commit = () => { pf.turnToPage(to); cur = pf.getCurrentPageIndex(); sync(); };
    const el = pageEl(from), tg = pageEl(to), br = book.getBoundingClientRect(), r = el ? el.getBoundingClientRect() : null;
    if (reduce || zi > 0 || !tg || !r || !r.width) { commit(); return; }
    const fwd = to > from;
    // forward: the current page lifts away over the next one; back: the previous page swings in
    const c = (fwd ? el : tg).cloneNode(true);
    c.removeAttribute('style');
    c.classList.remove('stf__item');
    c.classList.add('swing');
    Object.assign(c.style, { left: (r.left - br.left) + 'px', top: (r.top - br.top) + 'px', width: r.width + 'px', height: r.height + 'px' });
    c.querySelectorAll('img').forEach(im => { im.loading = 'eager'; });
    const shade = document.createElement('div');
    shade.className = 'swing-shade';
    c.appendChild(shade);
    book.appendChild(c);
    flipSound();
    if (fwd) commit(); // hidden under the copy
    const flat = 'perspective(1800px) rotateY(0deg)', up = 'perspective(1800px) rotateY(-90deg)';
    const opt = { duration: 460, easing: fwd ? 'cubic-bezier(.4,0,.7,.7)' : 'cubic-bezier(.2,.5,.35,1)', fill: 'forwards' };
    const anim = c.animate(fwd ? [{ transform: flat }, { transform: up }] : [{ transform: up }, { transform: flat }], opt);
    shade.animate(fwd ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], opt);
    let over = false;
    const t = {
      done: () => {
        if (over) return;
        over = true;
        if (turning === t) turning = null;
        if (!fwd) commit();
        requestAnimationFrame(() => c.remove());
      }
    };
    turning = t;
    anim.onfinish = t.done;
  };

  const go = p => {
    if (!pf) return;
    const i = Math.max(0, Math.min(N - 1, p - 1));
    if (spread(cur).includes(i + 1)) return;
    if (mode === 'portrait' && zi === 0 && Math.abs(i - cur) <= 6) swing(i, true);
    else if (zi > 0 || Math.abs(i - cur) > 6) { pf.turnToPage(i); cur = pf.getCurrentPageIndex(); sync(); }
    else pf.flip(i);
  };
  const next = () => { if (!pf) return; if (mode === 'portrait') swing(1); else pf.flipNext(); };
  const prev = () => { if (!pf) return; if (mode === 'portrait') swing(-1); else pf.flipPrev(); };

  /* ---- page sound (synthesised paper swish, no audio file) ---- */
  let ac = null;
  const flipSound = () => {
    if (!snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, len = 0.42, sr = ac.sampleRate;
      const buf = ac.createBuffer(1, Math.floor(sr * len), sr), d = buf.getChannelData(0);
      for (let k = 0; k < d.length; k++) { const x = k / d.length; d[k] = (Math.random() * 2 - 1) * ((1 - x) ** 2) * Math.min(1, x * 14); }
      const src = ac.createBufferSource(); src.buffer = buf;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7;
      bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.32);
      const g = ac.createGain(); g.gain.value = 0.32;
      src.connect(bp).connect(g).connect(ac.destination);
      src.start(t);
    } catch (e) { /* audio not allowed */ }
  };

  /* ---- autoplay ---- */
  const toggleAuto = on => {
    if (on === undefined) on = !auto;
    clearInterval(auto); auto = null;
    if (on) {
      if (spread(cur).includes(N)) go(1);
      auto = setInterval(next, 3800);
    }
    $('#bAuto').setAttribute('aria-pressed', String(!!on));
  };

  /* ---- zoom (one button cycles, like the reference) ---- */
  const setZoom = k => {
    zi = (k + ZOOMS.length) % ZOOMS.length;
    stage.classList.toggle('z', zi > 0);
    $('#bZoom').classList.toggle('on', zi > 0);
    const cx = stage.scrollLeft + stage.clientWidth / 2, cy = stage.scrollTop + stage.clientHeight / 2;
    const ow = book.offsetWidth || 1;
    relayout();
    const r = book.offsetWidth / ow;
    stage.scrollLeft = cx * r - stage.clientWidth / 2;
    stage.scrollTop = cy * r - stage.clientHeight / 2;
  };

  // when zoomed, drag pans the page; a tap still opens a door or a link
  function bindPan(el) {
    let sx = 0, sy = 0, moved = 0, id = null;
    el.addEventListener('pointerdown', e => { id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = 0; el.setPointerCapture(id); el.classList.add('drag'); });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      moved += Math.abs(dx) + Math.abs(dy);
      stage.scrollLeft -= dx; stage.scrollTop -= dy;
      sx = e.clientX; sy = e.clientY;
    });
    const end = e => {
      if (e.pointerId !== id) return;
      id = null; el.classList.remove('drag');
      if (moved < 8) {
        el.style.display = 'none';
        const t = document.elementFromPoint(e.clientX, e.clientY);
        el.style.display = '';
        const a = t && t.closest('.pc,[data-go],a');
        if (a) a.click();
      }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  /* ---- image preloading: nearby pages first ---- */
  const loaded = new Set();
  const want = [];
  let busy = 0;
  const pump = () => {
    while (busy < 4 && want.length) {
      const src = want.shift();
      if (loaded.has(src)) continue;
      loaded.add(src); busy++;
      const im = new Image();
      im.onload = im.onerror = () => { busy--; pump(); };
      im.src = src;
    }
  };
  const srcsOf = p => { const r = R[p - 1]; return r ? [...new Set([...r.html.matchAll(/src="([^"]+)"/g)].map(m => m[1]))] : []; };
  const preloadAround = p => {
    const list = [];
    for (let k = p - 2; k <= p + 5; k++) list.push(...srcsOf(k));
    want.unshift(...list.filter(s => !loaded.has(s)));
    pump();
  };

  /* ---- thumbnails strip ---- */
  const tbar = $('#tbar'), strip = $('#tStrip');
  const groups = () => {
    if (mode === 'portrait') return R.map((r, i) => [i + 1]);
    const g = [[1]];
    for (let p = 2; p < N; p += 2) g.push([p, p + 1].filter(x => x < N));
    g.push([N]);
    return g;
  };
  const tPage = p => {
    const r = R[p - 1];
    return `<div class="tbx ${r.side}"><div class="pg ${r.cls}" inert aria-hidden="true">${r.html.replace(/img\/doors\/(\d+)\.webp/g, 'img/thumbs/$1.jpg')}</div></div>`;
  };
  function renderStrip() {
    strip.innerHTML = groups().map(g =>
      `<div class="ti" role="button" tabindex="0" data-go="${g[0]}" data-pages="${g.join(',')}" aria-label="${g.join('-')}-bet"><div class="pair">${g.map(tPage).join('')}</div><span>${g.join('-')}</span></div>`
    ).join('');
    sync();
    const c = strip.querySelector('.ti.cur');
    if (c) c.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  const toggleStrip = show => {
    if (show === undefined) show = tbar.hidden;
    tbar.hidden = !show;
    $('#bThumbs').classList.toggle('on', show);
    if (show) { closeSide(); renderStrip(); }
  };

  /* ---- side panel: contents & search ---- */
  const side = $('#side'), q = $('#q'), sBody = $('#sBody');
  let view = 'toc';
  const tocList = [
    ['h', 'Muqaba', 1], ['h', 'Biz haqqımızda', 2], ['h', 'Mazmunı', 3],
    ['h', 'Sirtqi esikler', P.ent], ...ent.map(i => ['s', i.code, i.p]),
    ['h', 'Ishki esikler', P.interior],
    ...SER.flatMap(s => [['h', s.t, s.p0], ...s.items.map(i => ['s', i.code, i.p])]),
    ['h', 'Buyırtpa beriw', P.steps], ['h', 'Baylanıs', P.contact], ['h', 'Artqı muqaba', N]
  ];
  const norm = s => String(s).toLowerCase().replace(/ё/g, 'е');
  const renderSide = () => {
    const v = norm(q.value.trim()).replace(/^№\s*/, '');
    if (view === 'toc') {
      const rows = tocList.filter(r => !v || norm(r[1]).includes(v));
      $('#qn').textContent = '';
      sBody.innerHTML = rows.map(([k, t, p]) => `<button class="te ${k}" type="button" data-go="${p}"><span>${esc(t)}</span><i>${p}</i></button>`).join('');
    } else {
      const hits = v ? IT.filter(i => norm([i.n, pad(i.n), i.name, i.code, i.spec, serT(i)].join(' ')).includes(v)) : [];
      $('#qn').innerHTML = v ? `Nátiyje: <b>${hits.length}</b>` : 'Model atın yamasa nomerin jazıń';
      sBody.innerHTML = hits.map(i =>
        `<button class="res" type="button" data-hit="${i.n}"><img src="${esc(th(i))}" alt="" loading="lazy"><span><b>${esc(i.code)}</b><small>№ ${pad(i.n)} · ${esc(serT(i))}</small></span><i>${i.p}-bet</i></button>`
      ).join('');
    }
    sync();
  };
  const openSide = (v, keepQuery) => {
    if (side.classList.contains('open') && view === v && !keepQuery) { closeSide(); return; }
    toggleStrip(false);
    view = v;
    side.classList.toggle('search', v === 'search');
    side.classList.add('open');
    side.setAttribute('aria-hidden', 'false');
    $('#sTitle').textContent = v === 'toc' ? 'Mazmunı' : 'Izlew';
    q.placeholder = v === 'toc' ? 'Mazmunı' : 'Model izlew';
    if (!keepQuery) q.value = '';
    $('#bToc').classList.toggle('on', v === 'toc');
    renderSide();
    if (v === 'toc') { const c = sBody.querySelector('.te.cur'); if (c) c.scrollIntoView({ block: 'center' }); }
  };
  const closeSide = () => {
    side.classList.remove('open');
    side.setAttribute('aria-hidden', 'true');
    $('#bToc').classList.remove('on');
  };
  const narrow = () => innerWidth <= 760;

  const flash = n => {
    setTimeout(() => {
      book.querySelectorAll(`.pc[data-n="${n}"] img`).forEach(c => {
        c.animate([{ filter: 'brightness(1.25)' }, { filter: 'none' }], { duration: 900, iterations: 2 });
      });
    }, 950);
  };

  /* ---- lightbox ---- */
  const lb = $('#lb');
  let lbN = 1;
  const showItem = n => {
    const i = byN(n); if (!i) return;
    lbN = n;
    $('#lbImg').src = big(i);
    $('#lbImg').alt = i.name;
    $('#lbNo').textContent = '№ ' + pad(i.n) + ' · ' + i.p + '-bet';
    $('#lbName').textContent = i.code;
    $('#lbSer').textContent = typeT(i) + ' · ' + serT(i);
    $('#lbSpec').textContent = i.s === 'entrance' ? i.spec : '';
    $('#lbBuy').href = 'dukan/#/p/' + i.n;
    $('#lbPrev').disabled = n <= 1;
    $('#lbNext').disabled = n >= IT.length;
  };
  const openDlg = d => { try { if (!d.open) d.showModal(); } catch (e) { d.setAttribute('open', ''); } };
  const closeDlg = d => { try { d.close(); } catch (e) { d.removeAttribute('open'); } };
  const openItem = n => { showItem(n); if (auto) toggleAuto(false); openDlg(lb); };

  /* ---- a door's video (videolar/neo-doors-NN.mp4: full door, handle close-up, contacts) ---- */
  const vd = $('#vd'), vdV = $('#vdV');
  const openVideo = n => {
    const i = byN(n); if (!i) return;
    if (auto) toggleAuto(false);
    closeDlg(lb);
    const f = 'videolar/neo-doors-' + pad(i.n);
    $('#vdT').textContent = i.code + ' · № ' + pad(i.n);
    $('#vdDl').href = f + '.mp4';
    $('#vdDl').setAttribute('download', 'Neo-Doors-' + pad(i.n) + '.mp4');
    vdV.poster = 'videolar/p/' + pad(i.n) + '.jpg';
    vdV.src = f + '.mp4';
    openDlg(vd);
    const pl = vdV.play();
    if (pl && pl.catch) pl.catch(() => { /* the browser wants a tap on play first */ });
  };
  // stop the video and its download when the window closes (✕, Escape or a tap outside)
  vd.addEventListener('close', () => { vdV.pause(); vdV.removeAttribute('src'); vdV.load(); });
  vdV.addEventListener('error', () => { if (vd.open && vdV.getAttribute('src')) toast('Videonı ashıp bolmadı'); });

  /* ---- share: link, QR code, messengers ---- */
  const sh = $('#sh');
  const shareUrl = () => {
    // the same site lives at a long address too: a shared link always uses the short one
    const base = location.href.split('#')[0].replace(/^https:\/\/abatshimbergenov037-cpu\.github\.io\/Neo-doors-ushin\//i, 'https://neodoors-uz.github.io/');
    return $('#shPage').checked ? base + '#bet-' + spread(cur)[0] : base;
  };
  const fillShare = () => {
    const u = shareUrl(), t = 'Neo Doors — esikler katalogı';
    $('#shUrl').value = u;
    $('#soTg').href = 'https://t.me/share/url?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(t);
    $('#soWa').href = 'https://wa.me/?text=' + encodeURIComponent(t + ' ' + u);
    $('#soFb').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(u);
    try {
      const qr = qrcode(0, 'M');
      qr.addData(u); qr.make();
      $('#qr').innerHTML = qr.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
    } catch (e) { $('#qr').textContent = ''; }
  };

  /* ---- toast ---- */
  let tt = null;
  const toast = msg => {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600);
  };

  /* ---- easy page turning ----
     StPageFlip only turns a page when the gesture starts on a page corner, and ignores
     gestures that start on a button (the door photo covers most of a page), so swipes
     often did nothing. Here a swipe or drag anywhere turns the page, a tap on the page
     turns toward that side, and taps on photos and links still open them. A gesture
     that starts on a corner with the mouse is left to StPageFlip, which curls the page under it. */
  const G = { on: false, x: 0, y: 0, t: 0, ctl: false, touch: false, done: false, swiped: 0 };
  const flipArea = () => {
    const el = book.querySelector('.stf__block') || book, b = el.getBoundingClientRect(), r = pf.getBoundsRect();
    return { l: b.left + r.left, t: b.top + r.top, w: r.width, h: r.height, pw: r.pageWidth };
  };
  const onCorner = (x, y) => {
    try {
      const a = flipArea(), s = Math.hypot(a.pw, a.h) / 5, px = x - a.l, py = y - a.t;
      return px > 0 && py > 0 && px < a.w && py < a.h && (px < s || px > a.w - s) && (py < s || py > a.h - s);
    } catch (e) { return false; }
  };
  const turn = (dir, y) => {
    if (!pf) return;
    if (auto) toggleAuto(false);
    if (mode === 'portrait') { swing(dir); return; }
    let c = 'bottom';
    try { const a = flipArea(); if (y < a.t + a.h / 2) c = 'top'; } catch (e) { /* keep bottom */ }
    if (dir > 0) pf.flipNext(c); else pf.flipPrev(c);
  };
  const gStart = (x, y, target, e, touch) => {
    if (!pf || zi > 0 || target.closest('.pan')) return;
    const ctl = !!target.closest('button,a,input');
    if (!ctl && !touch && onCorner(x, y)) return; // mouse on a corner: StPageFlip curls the page
    e.stopPropagation(); // keep StPageFlip from starting its own gesture
    Object.assign(G, { on: true, x, y, t: Date.now(), ctl, touch, done: false });
  };
  const gMove = (x, y, e) => {
    if (!G.on) return;
    // a finger on the book never scrolls or bounces the page (on iPhones that made the
    // whole catalog wobble while a page was turning)
    if (G.touch && e.cancelable) e.preventDefault();
    if (G.done) return;
    const dx = x - G.x, dy = y - G.y;
    if (!G.touch && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) && e.cancelable) e.preventDefault();
    if (Math.abs(dx) >= 45 && Math.abs(dx) > 1.2 * Math.abs(dy)) { G.done = true; G.swiped = Date.now(); turn(dx < 0 ? 1 : -1, G.y); }
  };
  const gEnd = (x, y) => {
    if (!G.on) return;
    G.on = false;
    if (G.done) return;
    const dx = x - G.x, dy = y - G.y;
    if (Math.abs(dx) >= 25 && Math.abs(dx) > Math.abs(dy)) { G.swiped = Date.now(); turn(dx < 0 ? 1 : -1, G.y); return; }
    // a click on the page itself (not on a photo or a link) turns toward that side;
    // phones use swipes and the arrows instead, so reading taps never turn a page
    if (!G.ctl && !G.touch && Math.abs(dx) < 10 && Math.abs(dy) < 10 && Date.now() - G.t < 700) {
      try { const a = flipArea(); G.swiped = Date.now(); turn(x < a.l + a.w / 2 ? -1 : 1, y); } catch (e) { /* not ready */ }
    }
  };
  book.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (e.touches.length === 1 && t) gStart(t.clientX, t.clientY, e.target, e, true); else G.on = false; }, { capture: true, passive: true });
  book.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    if (Date.now() - G.t < 800 && G.touch) { e.stopPropagation(); return; } // mouse events a phone emulates after a tap
    gStart(e.clientX, e.clientY, e.target, e, false);
    if (G.on && !e.target.closest('input')) e.preventDefault(); // no text selection while dragging
  }, true);
  addEventListener('touchmove', e => { const t = e.changedTouches[0]; if (t) gMove(t.clientX, t.clientY, e); }, { passive: false });
  addEventListener('mousemove', e => gMove(e.clientX, e.clientY, e));
  addEventListener('touchend', e => { const t = e.changedTouches[0]; if (t) gEnd(t.clientX, t.clientY); });
  addEventListener('touchcancel', () => { G.on = false; });
  addEventListener('mouseup', e => gEnd(e.clientX, e.clientY));
  // a swipe that started on a photo must not also open it
  book.addEventListener('click', e => {
    if (Date.now() - G.swiped < 600) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  /* ---------------- events ---------------- */
  // Instagram: the address comes from dukan/config.js; without one the links are hidden
  $$('[data-ig-link]').forEach(a => { if (IG) a.href = IGU; else a.hidden = true; });
  $$('[data-ig-name]').forEach(b => { b.textContent = '@' + IG; });
  if (IG) $('#bIg').title = 'Instagram: @' + IG;
  book.addEventListener('click', e => {
    const v = e.target.closest('.vb');
    if (v) { openVideo(+v.dataset.v); return; }
    const c = e.target.closest('.pc');
    if (c) { openItem(+c.dataset.n); return; }
    const g = e.target.closest('[data-go]');
    if (g) go(+g.dataset.go);
  });
  strip.addEventListener('click', e => { const t = e.target.closest('.ti'); if (t) go(+t.dataset.go); });
  strip.addEventListener('keydown', e => { const t = e.target.closest('.ti'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(+t.dataset.go); } });
  $('#tClose').onclick = () => toggleStrip(false);
  sBody.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) { go(+g.dataset.go); if (narrow()) closeSide(); return; }
    const h = e.target.closest('[data-hit]');
    if (h) { const it = byN(+h.dataset.hit); go(it.p); flash(it.n); if (narrow()) closeSide(); }
  });
  $('#sClose').onclick = closeSide;
  q.addEventListener('input', renderSide);
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const r = sBody.querySelector('.res,.te'); if (r) r.click(); }
    if (e.key === 'Escape') closeSide();
  });
  const hq = $('#hq');
  hq.addEventListener('input', () => { q.value = hq.value; openSide('search', true); });
  hq.addEventListener('keydown', e => {
    if (e.key === 'Enter') { q.value = hq.value; openSide('search', true); const r = sBody.querySelector('.res'); if (r) r.click(); }
    if (e.key === 'Escape') closeSide();
  });
  $('#mSearch').onclick = () => { openSide('search'); setTimeout(() => q.focus(), 60); };

  $('#bFirst').onclick = () => go(1);
  $('#bLast').onclick = () => go(N);
  $('#bPrev').onclick = $('#sPrev').onclick = prev;
  $('#bNext').onclick = $('#sNext').onclick = next;
  $('#bThumbs').onclick = () => toggleStrip();
  $('#bToc').onclick = () => openSide('toc');
  $('#bZoom').onclick = () => setZoom(zi + 1);
  $('#bAuto').onclick = () => toggleAuto();
  const sb = $('#bSound');
  sb.setAttribute('aria-pressed', String(snd));
  sb.onclick = () => {
    snd = !snd;
    sb.setAttribute('aria-pressed', String(snd));
    try { localStorage.setItem('neo-sound', snd ? '1' : '0'); } catch (e) { /* no storage */ }
    toast(snd ? 'Bet dawısı qosıldı' : 'Bet dawısı óshirildi');
  };
  const fb = $('#bFull');
  if (!document.fullscreenEnabled) fb.disabled = true;
  fb.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => toast('Tolıq ekran bul jerde islemeydi'));
  };
  $$('.b-share').forEach(b => { b.onclick = () => { fillShare(); openDlg(sh); }; });
  $('#bPdf').addEventListener('click', () => toast('PDF katalog júklenip atır (~11 MB)…'));
  $('#shPage').addEventListener('change', fillShare);
  $('#shClose').onclick = () => closeDlg(sh);
  sh.addEventListener('click', e => { if (e.target === sh) closeDlg(sh); });
  $('#shCopy').onclick = () => {
    const u = $('#shUrl').value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(u).then(() => toast('Silteme kóshirildi'), () => { $('#shUrl').select(); toast('Siltemeni belgilep kóshiriń'); });
    } else { $('#shUrl').select(); toast('Siltemeni belgilep kóshiriń'); }
  };

  pgi.addEventListener('focus', () => { pgi.dataset.old = pgi.value; pgi.value = ''; });
  pgi.addEventListener('blur', () => { if (!pgi.value) sync(); });
  pgi.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const v = parseInt(pgi.value, 10);
      pgi.blur();
      if (v >= 1) go(v); else sync();
    }
    if (e.key === 'Escape') { pgi.value = ''; pgi.blur(); }
  });

  $('#lbClose').onclick = () => closeDlg(lb);
  $('#lbPrev').onclick = () => showItem(lbN - 1);
  $('#lbNext').onclick = () => showItem(lbN + 1);
  $('#lbGo').onclick = () => { const it = byN(lbN); closeDlg(lb); go(it.p); };
  lb.addEventListener('click', e => { if (e.target === lb) closeDlg(lb); });
  $('#lbVid').onclick = () => openVideo(lbN);
  $('#vdClose').onclick = () => closeDlg(vd);
  vd.addEventListener('click', e => { if (e.target === vd) closeDlg(vd); });

  document.addEventListener('keydown', e => {
    if (lb.open) {
      if (e.key === 'ArrowLeft' && lbN > 1) showItem(lbN - 1);
      if (e.key === 'ArrowRight' && lbN < IT.length) showItem(lbN + 1);
      return;
    }
    if (sh.open || vd.open || e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
    else if (e.key === 'Home') go(1);
    else if (e.key === 'End') go(N);
    else if (e.key === 'Escape') { closeSide(); toggleStrip(false); }
    else if (e.key === '+' || e.key === '=') setZoom(Math.min(zi + 1, ZOOMS.length - 1));
    else if (e.key === '-') setZoom(Math.max(zi - 1, 0));
  });

  // stop autoplay as soon as the reader takes over
  ['#bFirst', '#bLast', '#bPrev', '#bNext', '#sPrev', '#sNext'].forEach(s => $(s).addEventListener('pointerdown', () => auto && toggleAuto(false)));
  book.addEventListener('pointerdown', () => auto && toggleAuto(false));

  let rt = null;
  const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(relayout, 120); });
  ro.observe(stage);

  const fromHash = () => { const m = /^#bet-(\d+)$/.exec(location.hash); return m ? Math.max(1, Math.min(N, +m[1])) : 1; };
  addEventListener('hashchange', () => { const p = fromHash(); if (!spread(cur).includes(p)) go(p); });

  /* ---------------- start ---------------- */
  build(fromHash() - 1);

  // loader: wait for the pages on screen, showing real progress
  const h0 = fromHash();
  const first = [...new Set([...srcsOf(h0), ...srcsOf(h0 + 1), ...srcsOf(h0 - 1)])];
  let done = 0;
  const ld = $('#ld'), ldb = $('#ldb'), ldt = $('#ldt');
  const finish = () => {
    if (ld.classList.contains('hide')) return;
    ld.classList.add('hide');
    // then the next few spreads, not the whole book: the rest loads as the reader gets near (preloadAround)
    setTimeout(() => { ld.remove(); for (let k = h0 + 2; k <= h0 + 12; k++) want.push(...srcsOf(k)); pump(); }, 450);
    // on phones, say once how to turn the pages
    if (matchMedia('(pointer: coarse)').matches) {
      let seen = false;
      try { seen = localStorage.getItem('neo-swipe') === '1'; localStorage.setItem('neo-swipe', '1'); } catch (e) { /* storage blocked */ }
      if (!seen) setTimeout(() => toast('← Betti sıpırıp aylandırıń →'), 700);
    }
  };
  const tick = () => {
    done++;
    ldb.style.width = Math.round(done / first.length * 100) + '%';
    ldt.textContent = 'Katalog ashılıp atır… ' + done + ' / ' + first.length;
    if (done >= first.length) finish();
  };
  if (!first.length) finish();
  first.forEach(s => { loaded.add(s); const im = new Image(); im.onload = im.onerror = tick; im.src = s; });
  setTimeout(finish, 8000);
}
