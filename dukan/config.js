/* Neo Doors — onlayn dúkan sazlawları. Telefon, mánzil yamasa Telegram ózgerse, usı jerde ózgertiń. */
window.NEO_SHOP = {
  phone: ['+998 90 897 33 77', '+998908973377'],
  hours: 'Seysenbi–Jeksenbi: 09:00–18:00',
  city: 'Nókis',
  address: 'Nókis qalası, Aǵash Bazar bazarı, «Neo Doors» dúkanı',
  delivery: 'Nókis boyınsha 1–2 kún ishinde',
  instagram: 'neo_doors',

  // Nasiya: dúkanda «Nasiyaǵa alıw» túymesi, buyırtpada «Tólew: nasiya» tańlawı.
  // Bul tekst nasiya túymesi qasında kórinedi: shártlerin usı jerde jazıń. Nasiya kerek bolmasa: nasiya: false
  nasiya: 'Aldınnan 30%, qalǵanı 6 ay ishinde',

  // Buyırtpalar keletuǵın Telegram: telefon nomeri ('+998908973377') yamasa Telegram atı ('neo_doors').
  // Klient «Telegram arqalı jiberiw» basqanda usı chat buyırtpa teksti jazılǵan halda ashıladı,
  // klient tek «Jiberiw» túymesin basadı. Hesh qanday bot yamasa sazlaw kerek emes.
  telegram: '+998908973377',

  // Qálesez: avtomat bot (netlify/functions/order.js). Netlify-da TG_TOKEN hám TG_CHAT qoyılsa,
  // buyırtpa klienttiń Telegramısız, tuwrıdan-tuwrı botqa keledi (README-ni qarań).
  endpoint: '/.netlify/functions/order'
};
