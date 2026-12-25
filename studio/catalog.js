/* NEO Studio — bambuk panelleri katalogı.
   Toparlar: Reyka panellar, Aǵash, Mramor, Metalik, Mishkavina, Tekstil, Bir reńli, Shagren, Perlamutr
   (+ «Alyuminiy profil» — panel arasındaǵı stik, model.js STIK).
   Topar: id, name, tier (Standart / Premium / VIP), note.
   Hár dekor: id (ózgermes at), name (atı), code (artikul), tex (súwreti: bir panel listi, tik),
   w × h (panel ólshemi, metr), t (qalıńlıǵı, mm), color (ortasha reńi), rough (0 — jıltır, 1 — matovıy),
   metal (0..1, metall jıltırı), bump (relyef — súwretten), env (shaǵılısıw kúshi), price (1 dana baxası, so'm; null — kórsetilmeydi).
   Reyka (gezleme WPC panel): kind: 'reyka', w — bir reykanıń eni.

   Óz panellerińizdi qosıw: súwretin studio/tex/ papkasına salıń (tik, bir listtiń súwreti, mısalı 512 × 1176)
   hám tómendegi toparlardıń birine qatar qosıń. Házirgi súwretler tools/studio-textures.py menen jasalǵan
   úlgi dekorlar — haqıyqıy panellerińizdiń súwretleri menen almastırıń. */
window.NEO_PANELS = [
  { id: 'reyka', name: 'Reyka panellar', tier: 'Premium', note: 'Gezleme WPC reyka: dóńes, tolqın hám oyıqlı profiller — aktsent jolaqlar ushın', items: [
    { id: 'reyka-oak', name: 'Reyka emen', code: '', kind: 'reyka', tex: 'tex/reyka-oak.jpg', w: 0.16, h: 2.8, t: 22, color: '#987652', rough: 0.7, price: null },
    { id: 'reyka-walnut', name: 'Reyka jańǵaq', code: '', kind: 'reyka', tex: 'tex/reyka-walnut.jpg', w: 0.16, h: 2.8, t: 22, color: '#5a3e2a', rough: 0.68, price: null },
    { id: 'reyka-grey-oak', name: 'Reyka kúlreń', code: '', kind: 'reyka', tex: 'tex/reyka-grey-oak.jpg', w: 0.16, h: 2.8, t: 22, color: '#857f77', rough: 0.72, price: null },
    { id: 'reyka-black', name: 'Reyka qara', code: '', kind: 'reyka', tex: 'tex/reyka-black.jpg', w: 0.16, h: 2.8, t: 22, color: '#242424', rough: 0.6, price: null },
    { id: 'reyka-white', name: 'Reyka aq', code: '', kind: 'reyka', tex: 'tex/reyka-white.jpg', w: 0.16, h: 2.8, t: 22, color: '#d1cfcb', rough: 0.7, price: null },
    { id: 'reyka-wave-oak', name: 'Tolqın emen', code: '', kind: 'reyka', tex: 'tex/reyka-wave-oak.jpg', w: 0.15, h: 2.8, t: 22, color: '#8f6e4c', rough: 0.7, price: null },
    { id: 'reyka-wave-white', name: 'Tolqın aq', code: '', kind: 'reyka', tex: 'tex/reyka-wave-white.jpg', w: 0.15, h: 2.8, t: 22, color: '#c6c5c1', rough: 0.7, price: null },
    { id: 'reyka-wide-walnut', name: 'Keń reyka jańǵaq', code: '', kind: 'reyka', tex: 'tex/reyka-wide-walnut.jpg', w: 0.2, h: 2.8, t: 22, color: '#573c28', rough: 0.68, price: null },
    { id: 'reyka-groove-milk', name: 'Oyıqlı sút reń', code: '', kind: 'reyka', tex: 'tex/reyka-groove-milk.jpg', w: 0.2, h: 2.8, t: 12, color: '#e0d8c6', rough: 0.8, price: null },
    { id: 'reyka-graphite', name: 'Reyka grafit', code: '', kind: 'reyka', tex: 'tex/reyka-graphite.jpg', w: 0.12, h: 2.8, t: 22, color: '#323337', rough: 0.6, price: null }
  ] },
  { id: 'wood', name: 'Aǵash', tier: 'Premium', note: 'Tabiyǵıy aǵash naǵısı — jıllı hám jumsaq interyer ushın', items: [
    { id: 'wood-white-oak', name: 'Aq emen', code: '', tex: 'tex/wood-white-oak.jpg', w: 1.22, h: 2.8, t: 8, color: '#cebda3', rough: 0.72, price: null },
    { id: 'wood-natural-oak', name: 'Tábiyǵıy emen', code: '', tex: 'tex/wood-natural-oak.jpg', w: 1.22, h: 2.8, t: 8, color: '#ae865e', rough: 0.7, price: null },
    { id: 'wood-teak', name: 'Tik', code: '', tex: 'tex/wood-teak.jpg', w: 1.22, h: 2.8, t: 8, color: '#93643c', rough: 0.68, price: null },
    { id: 'wood-walnut', name: 'Jańǵaq', code: '', tex: 'tex/wood-walnut.jpg', w: 1.22, h: 2.8, t: 8, color: '#66472f', rough: 0.66, price: null },
    { id: 'wood-grey-oak', name: 'Kúlreń emen', code: '', tex: 'tex/wood-grey-oak.jpg', w: 1.22, h: 2.8, t: 8, color: '#968f87', rough: 0.74, price: null },
    { id: 'wood-wenge', name: 'Venge', code: '', tex: 'tex/wood-wenge.jpg', w: 1.22, h: 2.8, t: 8, color: '#372a22', rough: 0.66, price: null },
    { id: 'wood-birch', name: 'Qayın', code: '', tex: 'tex/wood-birch.jpg', w: 1.22, h: 2.8, t: 8, color: '#dbcbaf', rough: 0.72, price: null },
    { id: 'wood-smoked', name: 'Ístlengen emen', code: '', tex: 'tex/wood-smoked.jpg', w: 1.22, h: 2.8, t: 8, color: '#6b503a', rough: 0.68, price: null }
  ] },
  { id: 'marble', name: 'Mramor', tier: 'Premium', note: 'Jıltır mramor dekorı — TV zona, as úy hám vanna bólmesi ushın', items: [
    { id: 'marble-carrara', name: 'Karrara aq', code: '', tex: 'tex/marble-carrara.jpg', w: 1.22, h: 2.8, t: 5, color: '#e5e5e2', rough: 0.22, price: null },
    { id: 'marble-calacatta', name: 'Kalakatta altın', code: '', tex: 'tex/marble-calacatta.jpg', w: 1.22, h: 2.8, t: 5, color: '#eae5da', rough: 0.2, price: null },
    { id: 'marble-grey', name: 'Kúlreń mramor', code: '', tex: 'tex/marble-grey.jpg', w: 1.22, h: 2.8, t: 5, color: '#797b7e', rough: 0.24, price: null },
    { id: 'marble-marquina', name: 'Qara Markina', code: '', tex: 'tex/marble-marquina.jpg', w: 1.22, h: 2.8, t: 5, color: '#2a2a2b', rough: 0.18, price: null },
    { id: 'marble-verde', name: 'Jasıl mramor', code: '', tex: 'tex/marble-verde.jpg', w: 1.22, h: 2.8, t: 5, color: '#304f43', rough: 0.2, price: null },
    { id: 'onyx-beige', name: 'Bej oniks', code: '', tex: 'tex/onyx-beige.jpg', w: 1.22, h: 2.8, t: 5, color: '#e1cfb3', rough: 0.24, price: null },
    { id: 'marble-statuario', name: 'Statuario', code: '', tex: 'tex/marble-statuario.jpg', w: 1.22, h: 2.8, t: 5, color: '#e2e1de', rough: 0.2, price: null },
    { id: 'marble-travertine', name: 'Travertin', code: '', tex: 'tex/marble-travertine.jpg', w: 1.22, h: 2.8, t: 5, color: '#decfb4', rough: 0.5, price: null }
  ] },
  { id: 'metal', name: 'Metalik', tier: 'VIP', note: 'Metall jıltırı: altın, gúmis, bronza, shampan hám ayna-xrom — aktsent ushın', items: [
    { id: 'metal-gold', name: 'Altın metall', code: '', tex: 'tex/metal-gold.jpg', w: 1.22, h: 2.8, t: 5, color: '#caac6e', rough: 0.35, metal: 0.85, price: null },
    { id: 'metal-silver', name: 'Gúmis metall', code: '', tex: 'tex/metal-silver.jpg', w: 1.22, h: 2.8, t: 5, color: '#c5c8cb', rough: 0.35, metal: 0.85, price: null },
    { id: 'metal-bronze', name: 'Bronza metall', code: '', tex: 'tex/metal-bronze.jpg', w: 1.22, h: 2.8, t: 5, color: '#93714b', rough: 0.35, metal: 0.85, price: null },
    { id: 'metal-champagne', name: 'Shampan metall', code: '', tex: 'tex/metal-champagne.jpg', w: 1.22, h: 2.8, t: 5, color: '#d3c0a2', rough: 0.35, metal: 0.85, price: null },
    { id: 'metal-graphite', name: 'Grafit metall', code: '', tex: 'tex/metal-graphite.jpg', w: 1.22, h: 2.8, t: 5, color: '#55585d', rough: 0.38, metal: 0.8, price: null },
    { id: 'metal-mirror', name: 'Ayna-xrom', code: '', tex: 'tex/metal-mirror.jpg', w: 1.22, h: 2.8, t: 5, color: '#e0e1e3', rough: 0.06, metal: 0.85, env: 2, price: null }
  ] },
  { id: 'mishkavina', name: 'Mishkavina', tier: 'Standart', note: 'Jút toqıması sıyaqlı iri tekstura — tábiyǵıy, eko stil ushın', items: [
    { id: 'mesh-natural', name: 'Tábiyǵıy jút', code: '', tex: 'tex/mesh-natural.jpg', w: 1.22, h: 2.8, t: 5, color: '#877153', rough: 0.92, bump: true, price: null },
    { id: 'mesh-sand', name: 'Qum reń', code: '', tex: 'tex/mesh-sand.jpg', w: 1.22, h: 2.8, t: 5, color: '#9c917f', rough: 0.92, bump: true, price: null },
    { id: 'mesh-grey', name: 'Kúlreń toqıma', code: '', tex: 'tex/mesh-grey.jpg', w: 1.22, h: 2.8, t: 5, color: '#6f6e6a', rough: 0.92, bump: true, price: null },
    { id: 'mesh-graphite', name: 'Grafit toqıma', code: '', tex: 'tex/mesh-graphite.jpg', w: 1.22, h: 2.8, t: 5, color: '#38393b', rough: 0.9, bump: true, price: null }
  ] },
  { id: 'textile', name: 'Tekstil', tier: 'Premium', note: 'Gezleme hám teri sıyaqlı jumsaq kórinis — jatın bólme hám qonaq bólme ushın', items: [
    { id: 'texture-linen', name: 'Zıǵır mata', code: '', tex: 'tex/texture-linen.jpg', w: 1.22, h: 2.8, t: 5, color: '#b9ad9b', rough: 0.95, bump: true, price: null },
    { id: 'texture-leather', name: 'Teri', code: '', tex: 'tex/texture-leather.jpg', w: 1.22, h: 2.8, t: 5, color: '#ae9172', rough: 0.8, bump: true, price: null },
    { id: 'textile-herringbone', name: 'Shırshalı toqıma', code: '', tex: 'tex/textile-herringbone.jpg', w: 1.22, h: 2.8, t: 5, color: '#b0a494', rough: 0.9, bump: true, price: null },
    { id: 'textile-boucle', name: 'Buklé', code: '', tex: 'tex/textile-boucle.jpg', w: 1.22, h: 2.8, t: 5, color: '#ccc3b5', rough: 0.95, bump: true, price: null },
    { id: 'textile-silk', name: 'Jipek', code: '', tex: 'tex/textile-silk.jpg', w: 1.22, h: 2.8, t: 5, color: '#d2c2a9', rough: 0.5, price: null }
  ] },
  { id: 'solid', name: 'Bir reńli', tier: 'Standart', note: 'Matovıy bir reńli panel — tınısh fon', items: [
    { id: 'solid-white', name: 'Aq matovıy', code: '', tex: 'tex/solid-white.jpg', w: 1.22, h: 2.8, t: 5, color: '#f1efea', rough: 0.85, price: null },
    { id: 'solid-milk', name: 'Sút reń', code: '', tex: 'tex/solid-milk.jpg', w: 1.22, h: 2.8, t: 5, color: '#eae0ce', rough: 0.85, price: null },
    { id: 'solid-cappuccino', name: 'Kapuchino', code: '', tex: 'tex/solid-cappuccino.jpg', w: 1.22, h: 2.8, t: 5, color: '#b2997f', rough: 0.85, price: null },
    { id: 'solid-olive', name: 'Záytún', code: '', tex: 'tex/solid-olive.jpg', w: 1.22, h: 2.8, t: 5, color: '#767659', rough: 0.85, price: null },
    { id: 'solid-navy', name: 'Tereń kók', code: '', tex: 'tex/solid-navy.jpg', w: 1.22, h: 2.8, t: 5, color: '#2a394f', rough: 0.82, price: null },
    { id: 'solid-black', name: 'Qara matovıy', code: '', tex: 'tex/solid-black.jpg', w: 1.22, h: 2.8, t: 5, color: '#232323', rough: 0.8, price: null }
  ] },
  { id: 'shagren', name: 'Shagren', tier: 'Standart', note: 'Mayda relyefli matovıy bet: beton, tas hám dánesheli shagren', items: [
    { id: 'stone-concrete', name: 'Beton', code: '', tex: 'tex/stone-concrete.jpg', w: 1.22, h: 2.8, t: 5, color: '#8d8c88', rough: 0.9, bump: true, price: null },
    { id: 'stone-sand', name: 'Qumlı tas', code: '', tex: 'tex/stone-sand.jpg', w: 1.22, h: 2.8, t: 5, color: '#bca886', rough: 0.88, bump: true, price: null },
    { id: 'stone-slate', name: 'Slanec', code: '', tex: 'tex/stone-slate.jpg', w: 1.22, h: 2.8, t: 5, color: '#373b3e', rough: 0.8, price: null },
    { id: 'shagren-white', name: 'Aq shagren', code: '', tex: 'tex/shagren-white.jpg', w: 1.22, h: 2.8, t: 5, color: '#ddd9d2', rough: 0.8, bump: true, price: null },
    { id: 'shagren-beige', name: 'Bej shagren', code: '', tex: 'tex/shagren-beige.jpg', w: 1.22, h: 2.8, t: 5, color: '#c2b195', rough: 0.8, bump: true, price: null }
  ] },
  { id: 'pearl', name: 'Perlamutr', tier: 'VIP', note: 'Jumsaq perlamutr jıltırı — jaqtıǵa qaray reńi oynaydı', items: [
    { id: 'pearl-white', name: 'Aq perlamutr', code: '', tex: 'tex/pearl-white.jpg', w: 1.22, h: 2.8, t: 5, color: '#eae8e5', rough: 0.36, metal: 0.22, env: 1.3, price: null },
    { id: 'pearl-champagne', name: 'Shampan perlamutr', code: '', tex: 'tex/pearl-champagne.jpg', w: 1.22, h: 2.8, t: 5, color: '#e2d4b9', rough: 0.36, metal: 0.22, env: 1.3, price: null },
    { id: 'pearl-rose', name: 'Qızǵılt perlamutr', code: '', tex: 'tex/pearl-rose.jpg', w: 1.22, h: 2.8, t: 5, color: '#e6d1cd', rough: 0.36, metal: 0.22, env: 1.3, price: null },
    { id: 'pearl-graphite', name: 'Grafit perlamutr', code: '', tex: 'tex/pearl-graphite.jpg', w: 1.22, h: 2.8, t: 5, color: '#595a60', rough: 0.36, metal: 0.22, env: 1.3, price: null }
  ] }
];
