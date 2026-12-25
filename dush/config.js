/* Neo Doors — dush kabina kalkulyatorı sazlawları. Baxa, telefon yamasa zazor ózgerse, usı jerde ózgertiń. */
window.NEO_DUSH = {
  phone: ['+998 90 897 33 77', '+998908973377'],
  hours: 'Seysenbi–Jeksenbi: 09:00–18:00',
  address: 'Nókis qalası, Aǵash Bazar bazarı, «Neo Doors» dúkanı',

  // Buyırtpalar keletuǵın Telegram: telefon nomeri ('+998908973377') yamasa Telegram atı ('neo_doors').
  telegram: '+998908973377',

  // Baxalar, swm. 0 turǵan jerde kalkulyator «soraw boyınsha» dep jazadı.
  // Bul jerdegi baxalar saytqa kirgen hámme adamǵa kórinedi.
  // (Bettiń tómenindegi «Baxalardı sazlaw» túymesi baxanı tek bir telefon yamasa kompyuterde saqlaydı.)
  prices: {
    g6: 0,       // 6 mm móldir kalyonıy ayna, 1 m²
    g8: 0,       // 8 mm, 1 m²
    g10: 0,      // 10 mm, 1 m²
    matte: 0,    // mat ayna: 1 m² qa qosımsha
    bronze: 0,   // bronza ayna: 1 m² qa qosımsha
    grey: 0,     // grafit ayna: 1 m² qa qosımsha
    hinge: 0,    // petlya, 1 dana
    handle: 0,   // tutqa, 1 dana
    profile: 0,  // alyuminiy profil, 1 m
    bar: 0,      // shtanga (tirew), 1 dana
    corner: 0,   // múyesh birikpesi (ayna–ayna 90°), 1 dana
    seal: 0,     // uplotnitel, 1 m
    slide: 0,    // sırǵıma sistema, 1 komplekt
    black: 0,    // qara furnitura: qosımsha, %
    gold: 0,     // altın reń furnitura: qosımsha, %
    install: 0   // ornatıw, 1 kabina
  },

  // Zazorlar, mm: ayna oyıqtan usınsha kishi kesiledi.
  gaps: {
    wall: 3,        // qozǵalmaytuǵın ayna menen diywal arası
    floor: 3,       // qozǵalmaytuǵın ayna menen pol arası
    glass: 2,       // eki ayna arası (múyeshte)
    hinge: 5,       // esik penen diywal arası (petlya tárepi)
    latch: 3,       // esiktiń jabılatuǵın tárepi
    doorBottom: 10, // esik astı (uplotnitel ushın)
    overlap: 50     // sırǵıma esik qozǵalmaytuǵın aynanıń ústine usınsha shıǵıp turadı
  }
};
