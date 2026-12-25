/* NEO Studio — PDF smeta (jsPDF): muqaba, úsh variant, smeta, diywallar boyınsha, raskroy. */
(() => {
  'use strict';
  const M = window.NeoModel;
  const A = () => window.NeoApp;
  const PW = 210, PH = 297, MX = 15;
  const INK = [31, 25, 21], MUTED = [118, 105, 94], GOLD = [154, 120, 69], LINE = [229, 218, 204], SOFT = [246, 241, 233];
  const thumbCache = {};

  function loadImg(src) {
    // qáte bolsa (servis 503 h.t.b.) 3 ret qaytadan urınamız
    return new Promise((res) => {
      let n = 0;
      const go = () => { const i = new Image(); i.onload = () => res(i); i.onerror = () => { if (++n >= 4 || /^(data|blob):/.test(src)) return res(null); setTimeout(go, 500 * n * n); }; i.src = n ? src + (src.includes('?') ? '&' : '?') + 'r=' + n : src; };
      go();
    });
  }
  async function thumb(P) {
    if (thumbCache[P.id]) return thumbCache[P.id];
    let url = null;
    if (P.tex) {
      const img = await loadImg(P.tex);
      if (img) {
        const c = document.createElement('canvas');
        c.width = 90; c.height = 206;
        const x = c.getContext('2d');
        if (P.kind === 'reyka') { for (let k = 0; k < 3; k++) x.drawImage(img, k * 30, 0, 30, 206); } else x.drawImage(img, 0, 0, 90, 206);
        url = c.toDataURL('image/jpeg', 0.85);
      }
    }
    thumbCache[P.id] = url;
    return url;
  }
  const hexRgb = (h) => { const s = String(h || '#cccccc').replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) || 200); };

  async function make(o) {
    const { P, vi, ri, eng, profile, cfg } = o;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const F = window.NEO_PDF_FONT;
    doc.addFileToVFS('DejaVuSans.ttf', F.regular);
    doc.addFont('DejaVuSans.ttf', 'DV', 'normal');
    doc.addFileToVFS('DejaVuSans-Bold.ttf', F.bold);
    doc.addFont('DejaVuSans-Bold.ttf', 'DV', 'bold');
    const N = A().fmtNum, FA = A().fmtA, FS = A().fmtSum;
    const font = (sz, b, col) => { doc.setFont('DV', b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...(col || INK)); };
    const room = P.rooms[ri] || P.rooms[0];
    const style = P.style;
    const brand = cfg.brand || 'NEO';
    const today = new Date().toLocaleDateString('ru-RU');
    const contact = [profile.name, profile.phone || cfg.phone, profile.tg ? (String(profile.tg).startsWith('@') || /^\+?\d/.test(profile.tg) ? profile.tg : '@' + profile.tg) : ''].filter(Boolean).join(' · ');

    // ---- súwretler ----
    // 3D islemese de (eski telefon) PDF súwretsiz tayarlanadı
    const shots = [];
    let inside = null, top = null, house = null;
    const multi = P.rooms.filter((r) => r.zone !== 'devor').length > 1;
    if (eng) {
      const prevView = eng.view;
      // pútkil úy: barlıq bólmeler bir planda
      if (multi && eng.setHouse) { try { await eng.setHouse(P.rooms, vi, style); house = eng.snapshot(1500, 940, 'house'); } catch (e) { house = null; } }
      for (let v = 0; v < 3; v++) {
        await eng.setRoom(room, v, style, true);
        shots[v] = eng.snapshot(1500, 940, 'over');
      }
      await eng.setRoom(room, vi, style, true);
      inside = room.zone === 'devor' ? null : eng.snapshot(1200, 800, 'in');
      top = room.zone === 'devor' ? null : eng.snapshot(1200, 800, 'top');
      if (prevView === 'house' && multi) await eng.setHouse(P.rooms, vi, style);
      else eng.setViewLimits(prevView === 'house' ? 'over' : prevView);
      eng.dirty = true;
    }

    let y = 0;
    const header = (title) => {
      doc.setFillColor(28, 23, 20);
      doc.rect(0, 0, PW, 14, 'F');
      font(9, true, [244, 238, 230]);
      doc.text(brand.toUpperCase() + '  ·  ' + (cfg.title || 'NEO Studio'), MX, 9);
      font(9, false, [211, 186, 146]);
      doc.text(title || today, PW - MX, 9, { align: 'right' });
      y = 24;
    };
    const ensure = (h, title) => { if (y + h > PH - 16) { doc.addPage(); header(title); } };
    const H2 = (t) => { ensure(14); font(14, true); doc.text(t, MX, y); y += 3; doc.setDrawColor(...GOLD); doc.setLineWidth(0.5); doc.line(MX, y, MX + 18, y); y += 6; };
    const para = (t, sz = 9, col = MUTED) => { font(sz, false, col); const lines = doc.splitTextToSize(t, PW - 2 * MX); ensure(lines.length * sz * 0.45 + 2); doc.text(lines, MX, y); y += lines.length * sz * 0.42 + 2.5; };

    /* ===== 1-bet: muqaba ===== */
    header(today);
    font(9, true, GOLD);
    doc.text('DIZAYN JOYBARI HÁM SMETA', MX, y); y += 9;
    font(22, true);
    const tl = doc.splitTextToSize(P.name, PW - 2 * MX);
    doc.text(tl, MX, y); y += tl.length * 9;
    const T = M.TYPES[P.type] || { name: '' };
    const dims = room.zone === 'devor' ? `Bos diywal ${N(room.dims.L, 2)} × ${N(room.dims.H, 2)} m` : `${T.name}, ${room.name}: ${N(room.dims.L, 1)} × ${N(room.dims.W, 1)} m, shift ${N(room.dims.H, 2)} m`;
    font(10.5, false, MUTED);
    doc.text(dims + (P.rooms.length > 1 ? ` · joybarda ${P.rooms.length} bólme` : ''), MX, y); y += 5.5;
    if (P.client) { doc.text('Klient: ' + P.client, MX, y); y += 5.5; }
    doc.text('Stil: ' + (M.STYLES[style] || {}).name + ' · Variant: ' + M.VARIANTS[vi], MX, y); y += 6;
    const iw = PW - 2 * MX, ih = iw * 0.625;
    const cover = P.render || shots[vi];
    try { doc.addImage(cover, 'JPEG', MX, y, iw, ih, undefined, 'FAST'); } catch (e) { /* súwretsiz */ }
    y += ih + 4;
    if (inside && top && !P.render) {
      const sw = (iw - 4) / 2, sh = sw * 2 / 3;
      try { doc.addImage(inside, 'JPEG', MX, y, sw, sh, undefined, 'FAST'); doc.addImage(top, 'JPEG', MX + sw + 4, y, sw, sh, undefined, 'FAST'); } catch (e) { /* */ }
      font(8, false, MUTED);
      doc.text('Ishinen', MX, y + sh + 4); doc.text('Joqarıdan', MX + sw + 4, y + sh + 4);
      y += sh + 9;
    } else if (P.render) {
      font(8, false, MUTED); doc.text('Dizaynerdiń renderi. 3D kórinis hám variantlar — keyingi bette.', MX, y); y += 6;
    }
    const c = A().calc(P, vi);
    doc.setFillColor(...SOFT);
    doc.roundedRect(MX, y, iw, 20, 3, 3, 'F');
    font(9, true, GOLD); doc.text(M.VARIANTS[vi].toUpperCase() + ' VARIANTI', MX + 5, y + 7);
    font(12, true); doc.text(M.summary(c) + (c.stik ? ` · stik ${c.stik.pieces} dana` : ''), MX + 5, y + 14.5);
    if (c.anyPrice) { font(12, true); doc.text(FS(c.sum) + (c.priced ? '' : '*'), PW - MX - 5, y + 14.5, { align: 'right' }); }
    y += 26;
    if (contact) { font(9, true); doc.text('Baylanıs:', MX, y); font(9, false, MUTED); doc.text(contact, MX + 18, y); }

    /* ===== 2-bet: úsh variant ===== */
    doc.addPage(); header(room.name);
    H2('Úsh variant — ' + room.name);
    const vw = 112, vh = vw * 0.627;
    for (let v = 0; v < 3; v++) {
      const cv = A().calc(P, v, P.rooms.indexOf(room));
      try { doc.addImage(shots[v], 'JPEG', MX, y, vw, vh, undefined, 'FAST'); } catch (e) { /* */ }
      if (v === vi) { doc.setDrawColor(...GOLD); doc.setLineWidth(0.8); doc.rect(MX, y, vw, vh); }
      const tx = MX + vw + 6;
      font(13, true); doc.text(M.VARIANTS[v] + (v === vi ? '  ✓' : ''), tx, y + 6);
      font(9, false, MUTED); doc.text(M.summary(cv), tx, y + 12);
      let yy = y + 19;
      cv.items.slice(0, 5).forEach((it) => {
        doc.setFillColor(...hexRgb(it.panel.color)); doc.rect(tx, yy - 3, 3.2, 3.2, 'F');
        font(8.5, false); doc.text(doc.splitTextToSize(`${it.panel.name} — ${it.count} dana`, PW - MX - tx - 5)[0], tx + 5, yy);
        yy += 5;
      });
      if (cv.stik) { font(8.5, false, MUTED); doc.text(`Stik: ${(M.STIK[cv.stik.color] || { name: 'reńli' }).name}, ${cv.stik.pieces} dana`, tx, yy); }
      y += vh + 7;
    }

    /* ===== pútkil úy ===== */
    if (house) {
      doc.addPage(); header('Pútkil úy');
      H2('Pútkil úy — barlıq bólmeler');
      try { doc.addImage(house, 'JPEG', MX, y, iw, ih, undefined, 'FAST'); } catch (e) { /* */ }
      y += ih + 7;
      P.rooms.forEach((r, i) => {
        if (r.zone === 'devor') return;
        const cr = A().calc(P, vi, i);
        ensure(8, 'Pútkil úy');
        font(10, true); doc.text(doc.splitTextToSize(r.name, 62)[0], MX, y);
        font(9, false, MUTED); doc.text(`${N(r.dims.L, 1)} × ${N(r.dims.W, 1)} m · ${FA(r.dims.L * r.dims.W)} · ${M.summary(cr)}`, MX + 64, y);
        y += 4; doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(MX, y, PW - MX, y); y += 4.5;
      });
    }

    /* ===== 3-bet: smeta ===== */
    doc.addPage(); header('Smeta');
    H2(`${M.VARIANTS[vi]} variantı smetası${P.rooms.length > 1 ? ' — barlıq bólmeler' : ''}`);
    const showPrice = c.anyPrice;
    const cols = showPrice ? [MX, MX + 14, 128, 150, 172] : [MX, MX + 14, 140, 166];
    const thead = () => {
      doc.setFillColor(...SOFT); doc.rect(MX, y - 4.5, PW - 2 * MX, 7, 'F');
      font(8, true, MUTED);
      doc.text('Atı', cols[1], y); doc.text('Sanı', showPrice ? cols[3] - 2 : cols[3] - 2, y, { align: 'right' }); doc.text('Maydanı', showPrice ? cols[4] - 2 : PW - MX, y, { align: 'right' });
      if (showPrice) doc.text('Baxası', PW - MX, y, { align: 'right' });
      y += 6;
    };
    thead();
    const pr = cfg.prices || {};
    for (const it of c.items) {
      const P2 = it.panel;
      const where = it.walls.map((w) => (P.rooms.length > 1 ? w.room + ': ' : '') + w.name + ' ' + FA(w.area)).join('; ');
      const lines = doc.splitTextToSize(where, (showPrice ? cols[3] - 24 : cols[3] - 24) - cols[1]);
      const rh = Math.max(18, 10 + lines.length * 3.6 + 4);
      if (y + rh > PH - 18) { doc.addPage(); header('Smeta'); thead(); }
      const th = await thumb(P2);
      if (th) { try { doc.addImage(th, 'JPEG', MX, y - 3, 9, 16, undefined, 'FAST'); } catch (e) { /* */ } } else { doc.setFillColor(...hexRgb(P2.color)); doc.rect(MX, y - 3, 9, 16, 'F'); }
      font(10, true); doc.text(P2.name, cols[1], y);
      font(8, false, MUTED);
      doc.text(`${P2.code ? P2.code + ' · ' : ''}${N(P2.w * 1000)} × ${N(P2.h * 1000)} mm${P2.t ? ' · ' + P2.t + ' mm' : ''}`, cols[1], y + 4);
      doc.text(lines, cols[1], y + 8);
      doc.text(`${it.n} + ${it.zapas} zapas · qaldıq ≈ ${FA(it.waste)}`, cols[1], y + 8 + lines.length * 3.6);
      font(10, true);
      doc.text(it.count + ' dana', showPrice ? cols[3] - 2 : cols[3] - 2, y, { align: 'right' });
      font(10, false);
      doc.text(FA(it.area), showPrice ? cols[4] - 2 : PW - MX, y, { align: 'right' });
      if (showPrice) doc.text(P2.price ? N(P2.price * it.count) : '—', PW - MX, y, { align: 'right' });
      y += rh;
      doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(MX, y - 4, PW - MX, y - 4);
    }
    const extra = [];
    if (c.stik) extra.push([`Stik (profil) — ${(M.STIK[c.stik.color] || { name: 'reńli' }).name}`, `${c.stik.joints} jik · ${N(c.stik.meters, 1)} m`, c.stik.pieces, pr.stik ? pr.stik * c.stik.pieces : null, M.stikColor(c.stik.color)]);
    if (c.glue) extra.push(['Montaj jelimi (suyıq mıx)', `≈ ${N(1 / (+cfg.gluePerSheet || 0.5))} panelge 1 dana`, c.glue, pr.glue ? pr.glue * c.glue : null, '#cfc6b8']);
    extra.forEach(([n, s, k, sum, col]) => {
      ensure(12, 'Smeta');
      doc.setFillColor(...hexRgb(col)); doc.rect(MX, y - 3, 9, 8, 'F');
      font(10, true); doc.text(n, cols[1], y); font(8, false, MUTED); doc.text(s, cols[1], y + 4);
      font(10, true); doc.text(k + ' dana', cols[3] - 2, y, { align: 'right' });
      if (showPrice) { font(10, false); doc.text(sum ? N(sum) : '—', PW - MX, y, { align: 'right' }); }
      y += 12;
      doc.setDrawColor(...LINE); doc.line(MX, y - 4, PW - MX, y - 4);
    });
    ensure(16, 'Smeta');
    doc.setFillColor(...SOFT); doc.rect(MX, y - 4.5, PW - 2 * MX, 8, 'F');
    font(10.5, true);
    doc.text('Jámi', cols[1], y + 0.5);
    doc.text((c.panelsN + c.reykaN) + ' dana', cols[3] - 2, y + 0.5, { align: 'right' });
    doc.text(FA(c.area), showPrice ? cols[4] - 2 : PW - MX, y + 0.5, { align: 'right' });
    if (showPrice) doc.text(FS(c.sum) + (c.priced ? '' : '*'), PW - MX, y + 0.5, { align: 'right' });
    y += 10;
    para(`Zapas: +${Math.round((cfg.zapas == null ? 0.1 : cfg.zapas) * 100)}% (keminde 1 dana).${showPrice && !c.priced ? ' * Baxası belgisiz pozíciyalar jámige qosılmaǵan.' : ''}${pr.montaj ? ` Ornatıw ${FS(pr.montaj)} / m² qosılǵan.` : ''}`);
    para('Esap: diywal panel enine bólinedi, ayna hám esik alıp taslanadı; jińishke bólekler hám qaldıqlar bir dekordaǵı diywallar arasında bir panelden kesiledi. Anıq ólshemdi ornatıwdan aldın ólshewshi tekseredi.');

    // diywallar boyınsha
    y += 2;
    H2(P.rooms.length > 1 ? 'Bólmeler hám diywallar boyınsha' : 'Diywallar boyınsha');
    c.rooms.forEach((rc) => rc.perWall.filter((w) => w.items.length).forEach((w) => {
      ensure(8 + w.items.length * 5, 'Smeta');
      font(9.5, true); doc.text(`${P.rooms.length > 1 ? rc.room.name + ' · ' : ''}${w.name} ${N(w.len, 2)} × ${N(w.H, 2)} m · ${FA(w.area)}`, MX, y); y += 5;
      w.items.forEach((it) => { font(9, false, MUTED); doc.text(M.panel(it.p).name, MX + 4, y); doc.text(it.count + ' dana', PW - MX, y, { align: 'right' }); y += 4.6; });
      y += 2;
    }));

    // úsh variant salıstırıw
    const all = [0, 1, 2].map((v) => A().calc(P, v));
    ensure(34, 'Smeta');
    y += 2;
    H2('Úsh variant salıstırıw');
    const cx = [MX + 60, MX + 100, MX + 140];
    font(8.5, true, MUTED); M.VARIANTS.forEach((v, i) => doc.text(v, cx[i], y, { align: 'right' })); y += 5;
    [['Panel', (x) => String(x.panelsN)], ['Reyka', (x) => String(x.reykaN)], ['Maydanı, m²', (x) => N(x.area, 1)]].concat(all.some((x) => x.anyPrice) ? [['Baxası', (x) => (x.sum ? N(x.sum / 1e6, 1) + ' mln' : '—')]] : []).forEach(([n, f]) => {
      font(9, false, MUTED); doc.text(n, MX, y);
      all.forEach((x, i) => { font(9, i === vi, INK); doc.text(f(x), cx[i], y, { align: 'right' }); });
      y += 5;
    });

    /* ===== raskroy ===== */
    if (c.items.length) {
      doc.addPage(); header('Raskroy');
      H2('Panel baǵanaları — hár diywalda qalay kesiledi');
      c.rooms.forEach((rc) => rc.perWall.filter((w) => w.items.length).forEach((w) => {
        const sc = Math.min((PW - 2 * MX) / w.len, 38 / w.H);
        const Wp = w.len * sc, Hp = w.H * sc;
        ensure(Hp + 12, 'Raskroy');
        font(9, true); doc.text(`${P.rooms.length > 1 ? rc.room.name + ' · ' : ''}${w.name} — ${N(w.len, 2)} × ${N(w.H, 2)} m`, MX, y); y += 3;
        doc.setDrawColor(201, 187, 166); doc.setFillColor(243, 238, 230); doc.rect(MX, y, Wp, Hp, 'FD');
        w.cols.forEach((sg) => {
          const P2 = M.panel(sg.p);
          const col = hexRgb(P2.color).map((v) => Math.round(v * 0.55 + 255 * 0.45));
          sg.cols.forEach((cl, i) => {
            doc.setFillColor(...col); doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.3);
            doc.rect(MX + cl.c0 * sc, y, (cl.c1 - cl.c0) * sc, Hp, 'FD');
            if (P2.kind !== 'reyka' && (cl.c1 - cl.c0) * sc > 3) { font(6.5, false, INK); doc.text(N(cl.c1 - cl.c0, 2), MX + (cl.c0 + cl.c1) / 2 * sc, y + Hp / 2, { align: 'center', angle: 90 }); }
          });
        });
        (rc.ops[w.wall] || []).forEach((o) => {
          doc.setFillColor(255, 255, 255); doc.setDrawColor(138, 122, 102); doc.setLineDashPattern([1, 0.8], 0);
          doc.rect(MX + o.u0 * sc, y + Hp - o.v1 * sc, (o.u1 - o.u0) * sc, (o.v1 - o.v0) * sc, 'FD');
          doc.setLineDashPattern([], 0);
          font(6.5, false, MUTED); doc.text(o.kind === 'door' ? 'esik' : 'ayna', MX + (o.u0 + o.u1) / 2 * sc, y + Hp - (o.v0 + o.v1) / 2 * sc + 1, { align: 'center' });
        });
        y += Hp + 8;
      }));
      ensure(30, 'Raskroy');
      H2('Raskroy sxeması — panel listleri');
      const pal = [[201, 168, 107], [143, 167, 160], [184, 139, 122], [154, 160, 184], [163, 179, 138], [196, 160, 181]];
      const keys = [], labels = [];
      const multi = c.rooms.length > 1;
      c.items.forEach((it) => {
        const P2 = it.panel;
        const sc = 34 / P2.h, sw = P2.w * sc, gap = P2.kind === 'reyka' ? 1.2 : 3;
        const per = Math.max(1, Math.floor((PW - 2 * MX + gap) / (sw + gap)));
        const rows = Math.ceil(it.sheets.length / per);
        ensure(12 + Math.min(rows, 3) * (34 + 6), 'Raskroy');
        font(9, true); doc.text(`${P2.name} — ${it.n} dana (+${it.zapas} zapas), qaldıq ≈ ${FA(it.waste)}`, MX, y); y += 3;
        it.sheets.forEach((s, k) => {
          const col = k % per;
          if (k && col === 0) { y += 34 + 6; ensure(40, 'Raskroy'); }
          const x0 = MX + col * (sw + gap);
          doc.setFillColor(255, 255, 255); doc.setDrawColor(185, 171, 151); doc.setLineWidth(0.2);
          doc.rect(x0, y, sw, P2.h * sc, 'FD');
          s.parts.forEach((pc) => {
            const key = (pc.room || '') + pc.wall;
            let ci = keys.indexOf(key); if (ci < 0) { keys.push(key); labels.push((multi && pc.room ? pc.room + ' · ' : '') + (M.WALL_NAME[pc.wall] || pc.wall)); ci = keys.length - 1; }
            doc.setFillColor(...pal[ci % pal.length]); doc.setDrawColor(255, 255, 255);
            doc.rect(x0 + pc.x * sc, y + (P2.h - pc.y - pc.h) * sc, pc.w * sc, pc.h * sc, 'FD');
          });
        });
        y += 34 + 9;
      });
      // reń belgileri
      ensure(10, 'Raskroy');
      let lx = MX;
      font(7.5, false, MUTED);
      labels.concat(['qaldıq']).forEach((l, i) => {
        const tw = doc.getTextWidth(l) + 9;
        if (lx + tw > PW - MX) { lx = MX; y += 5; ensure(6, 'Raskroy'); }
        if (i < labels.length) { doc.setFillColor(...pal[i % pal.length]); doc.setDrawColor(255, 255, 255); }
        else { doc.setFillColor(255, 255, 255); doc.setDrawColor(185, 171, 151); }
        doc.setLineWidth(0.2);
        doc.rect(lx, y - 2.6, 3.2, 3.2, 'FD');
        doc.text(l, lx + 4.4, y);
        lx += tw;
      });
    }

    // tómengi qatar
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(MX, PH - 12, PW - MX, PH - 12);
      font(7.5, false, MUTED);
      doc.text((contact || brand) + '  ·  ' + (cfg.title || 'NEO Studio'), MX, PH - 7.5);
      doc.text(`${i} / ${n}`, PW - MX, PH - 7.5, { align: 'right' });
    }
    const slug = String(P.name || 'smeta').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'smeta';
    const fname = `${slug}-${M.VARIANTS[vi].toLowerCase()}-smeta.pdf`;
    if (o.out === 'blob') return { blob: doc.output('blob'), name: fname };
    doc.save(fname);
    return null;
  }

  window.NeoPDF = { make };
})();
