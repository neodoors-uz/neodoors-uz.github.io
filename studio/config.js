/* NEO Studio — sazlawlar. Telefon, Telegram yamasa baxalar ózgerse, usı jerde ózgertiń.
   Dúkannıń telefonı hám Telegramı ../dukan/config.js faylınan alınadı (NEO_SHOP). */
window.NEO_STUDIO = {
  brand: 'NEO DOORS',               // joqarıdaǵı hám PDF-tegi at
  title: 'NEO Studio',              // programmanıń atı
  tagline: 'bambuk panel 3D konfiguratorı',

  // Smeta: zapas (panel sanına qosıladı) hám stik (profil) uzınlıǵı
  zapas: 0.10,                      // +10%, keminde 1 dana
  stikLen: 2.8,                     // bir stik (profil) uzınlıǵı, metr
  gluePerSheet: 0.5,                // montaj jelimi: 1 panelge neshe dana (0.5 = 2 panelge 1 dana)

  // Baxalar (so'm). Bos qaldırılsa (null) smetada baxa kórsetilmeydi — tek sanı hám m².
  // Panellerdiń baxası studio/catalog.js ishinde, hár paneldiń qatarında: price: 450000
  prices: {
    stik: null,                     // 1 stik (profil)
    glue: null,                     // 1 dana montaj jelimi
    montaj: null                    // ornatıw, 1 m² ushın
  },

  // Katalog betindegi qásiyetler (chip). Óz panellerińizge saylap ózgertiń; kerek bolmasa: features: []
  features: ['Tez ornatıladı', 'Kútiwi ańsat', '3D-de aldınnan kóriw', 'Anıq smeta hám raskroy', 'Nókis boyınsha jetkerip beriw'],

  // ✨ AI render. Ádette kalitsiz isleydi — Puter.js (bepul AI xızmeti, hár paydalanıwshınıń óz akkauntı, ayına bepul limit).
  // Óz Google kalitińiz bolsa, ol «AI render» oynasında yamasa Profil betinde kirgiziledi (tek sol brauzerde saqlanadı).
  // Kalit (API key) BUL JERGE JAZILMAYDI — bul fayl hámmege kórinedi.
  ai: {
    puterModel: 'gemini-3.1-flash-image', // kalitsiz rejimdegi AI modeli
    puterQuality: '1K',             // súwret ólshemi: '1K' yamasa '2K'
    model: '',                      // Google kaliti menen: bos — eń jaqsı súwret modeli avtomat saylanadı
    dailyLimit: 30                  // bir qurılmadan kúnine neshe AI súwret
  },

  // Joybarlar ushın Telegram (klient «Dizaynerge jazıw» basqanda). Profil betinde ózgertiwge boladı.
  telegram: (window.NEO_SHOP && window.NEO_SHOP.telegram) || '',
  phone: (window.NEO_SHOP && window.NEO_SHOP.phone && window.NEO_SHOP.phone[0]) || ''
};
