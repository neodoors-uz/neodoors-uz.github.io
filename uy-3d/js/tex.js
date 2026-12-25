/* Үй 3D — дийўал, пол ҳәм потолок қапламалары. Сүўретлер браузерде сызылады (canvas) ямаса floors/*.jpg тен алынады.
   UV — метрде: текстураның өлшеми (size, метр) repeat арқалы бериледи. */
import * as THREE from '../vendor/three.min.js';

// түр топарлары менюде усы тәртипте шығады
export const WALL_GROUPS = [['boyaw', 'Бояў'], ['tayhu', 'TAYHU панель'], ['bambuk', 'Бамбук панель'], ['oboy', 'Обой'], ['panel', 'Панель'], ['tas', 'Тас ҳәм кирпич'], ['kafel', 'Кафель']];
// бамбук панель топарлары (Neo Doors каталогы): сүўретлери bambuk/*.jpg — бир листтиң (1,22 × 2,8 м) ямаса бир рейканың сүўрети
export const BAMBUK = [['reyka', 'Рейка'], ['wood', 'Ағаш'], ['marble', 'Мрамор'], ['metal', 'Металлик'], ['mesh', 'Мешковина'], ['textile', 'Текстиль'], ['solid', 'Бир реңли'], ['shagren', 'Шагрень'], ['pearl', 'Перламутр']];
export const WALLS = {
  aq: { g: 'boyaw', n: 'Ақ', c: '#f3f0ea' }, sut: { g: 'boyaw', n: 'Сүт рең', c: '#ebe2d0' }, bej: { g: 'boyaw', n: 'Беж', c: '#dccdb6' }, qum: { g: 'boyaw', n: 'Қум', c: '#c9b292' },
  greyj: { g: 'boyaw', n: 'Жыллы сур', c: '#cfc8bd' }, sur: { g: 'boyaw', n: 'Сур', c: '#b9b9b6' }, grafit: { g: 'boyaw', n: 'Графит', c: '#4a4b4d' }, kok: { g: 'boyaw', n: 'Көк-сур', c: '#9fb1bd' },
  tengiz: { g: 'boyaw', n: 'Теңиз', c: '#31546b' }, jasil: { g: 'boyaw', n: 'Шалфей', c: '#a9b59a' }, zaytun: { g: 'boyaw', n: 'Зәйтүн', c: '#7d7f58' }, izumrud: { g: 'boyaw', n: 'Изумруд', c: '#24483f' },
  terra: { g: 'boyaw', n: 'Терракота', c: '#b96e4f' }, qizgilt: { g: 'boyaw', n: 'Қызғылт', c: '#dcb9ab' }, sari: { g: 'boyaw', n: 'Қыша', c: '#c9a24a' }, shokolad: { g: 'boyaw', n: 'Шоколад', c: '#5b4638' },
  jolaq: { g: 'oboy', n: 'Жолақлы', draw: 'stripes', size: 0.4, c: '#e6dfd0', c2: '#d6cbb6' }, jolaqk: { g: 'oboy', n: 'Жолақлы көк', draw: 'stripes', size: 0.4, c: '#dfe5e8', c2: '#b9c8d1' },
  romb: { g: 'oboy', n: 'Ромб', draw: 'diamond', size: 0.5, c: '#ece6da', c2: '#cdbf9f' }, rombq: { g: 'oboy', n: 'Ромб қара', draw: 'diamond', size: 0.5, c: '#3c4046', c2: '#b39a67' },
  gul: { g: 'oboy', n: 'Нағыслы', draw: 'damask', size: 0.6, c: '#e9e2d4', c2: '#d3c6ad' }, gulj: { g: 'oboy', n: 'Нағыслы жасыл', draw: 'damask', size: 0.6, c: '#aab59c', c2: '#93a086' },
  reyka: { g: 'panel', n: 'Рейка, емен', draw: 'slats', size: 0.3, c: '#b98f5e', rough: 0.55 }, reykag: { g: 'panel', n: 'Рейка, ғоза', draw: 'slats', size: 0.3, c: '#6b4a33', rough: 0.5 }, reykaq: { g: 'panel', n: 'Рейка, қара', draw: 'slats', size: 0.3, c: '#2b2a2a', rough: 0.5 },
  agash: { g: 'panel', n: 'Ағаш панель', img: 'walnut', size: 2, turn: 1, rough: 0.5 }, agashe: { g: 'panel', n: 'Емен панель', img: 'oak', size: 2, turn: 1, rough: 0.5 },
  molding: { g: 'panel', n: 'Молдинг, ақ', draw: 'molding', size: 1.2, sizeY: 2.7, c: '#efece5', fit: true }, moldingk: { g: 'panel', n: 'Молдинг, көк', draw: 'molding', size: 1.2, sizeY: 2.7, c: '#8fa3b1', fit: true },
  mramor: { g: 'tas', n: 'Мрамор', img: 'marble', size: 1.6, rough: 0.14 }, grafitt: { g: 'tas', n: 'Қара тас', img: 'graphite', size: 1.6, rough: 0.2 }, beton: { g: 'tas', n: 'Бетон', img: 'beton', size: 2.4, rough: 0.8 },
  kirpish: { g: 'tas', n: 'Ақ кирпич', draw: 'brick', size: 1.04, sizeY: 0.6, c: '#ece8e1', c2: '#d9d4cb' }, kirpishq: { g: 'tas', n: 'Қызыл кирпич', draw: 'brick', size: 1.04, sizeY: 0.6, c: '#a5563c', c2: '#cfc6b8' },
  kafel: { g: 'kafel', n: 'Ақ кафель', draw: 'tile', size: 0.6, sizeY: 0.6, c: '#f1f1ee', c2: '#cfd0cd', rough: 0.12, tw: 0.3, thh: 0.6 }, kafelk: { g: 'kafel', n: 'Көк кафель', draw: 'tile', size: 0.6, sizeY: 0.6, c: '#9db8c4', c2: '#e6ecee', rough: 0.12, tw: 0.3, thh: 0.6 },
  kafelb: { g: 'kafel', n: 'Беж кафель', draw: 'tile', size: 0.6, sizeY: 0.6, c: '#dfd2bd', c2: '#f1ece2', rough: 0.14, tw: 0.3, thh: 0.6 }, kafelq: { g: 'kafel', n: 'Қара кафель', draw: 'tile', size: 0.6, sizeY: 0.6, c: '#2f3133', c2: '#55585b', rough: 0.1, tw: 0.3, thh: 0.6 },
  'b-reyka-oak': { g: 'bambuk', sg: 'reyka', n: 'Рейка емен', bam: 'reyka-oak', size: 0.16, sizeY: 2.8, rough: 0.7, reyka: 1 }, 'b-reyka-walnut': { g: 'bambuk', sg: 'reyka', n: 'Рейка ғоза', bam: 'reyka-walnut', size: 0.16, sizeY: 2.8, rough: 0.68, reyka: 1 }, 'b-reyka-grey-oak': { g: 'bambuk', sg: 'reyka', n: 'Рейка сур', bam: 'reyka-grey-oak', size: 0.16, sizeY: 2.8, rough: 0.72, reyka: 1 }, 'b-reyka-black': { g: 'bambuk', sg: 'reyka', n: 'Рейка қара', bam: 'reyka-black', size: 0.16, sizeY: 2.8, rough: 0.6, reyka: 1 }, 'b-reyka-white': { g: 'bambuk', sg: 'reyka', n: 'Рейка ақ', bam: 'reyka-white', size: 0.16, sizeY: 2.8, rough: 0.7, reyka: 1 }, 'b-reyka-wave-oak': { g: 'bambuk', sg: 'reyka', n: 'Толқын емен', bam: 'reyka-wave-oak', size: 0.15, sizeY: 2.8, rough: 0.7, reyka: 1 }, 'b-reyka-wave-white': { g: 'bambuk', sg: 'reyka', n: 'Толқын ақ', bam: 'reyka-wave-white', size: 0.15, sizeY: 2.8, rough: 0.7, reyka: 1 }, 'b-reyka-wide-walnut': { g: 'bambuk', sg: 'reyka', n: 'Кең рейка ғоза', bam: 'reyka-wide-walnut', size: 0.2, sizeY: 2.8, rough: 0.68, reyka: 1 }, 'b-reyka-groove-milk': { g: 'bambuk', sg: 'reyka', n: 'Ойықлы сүт рең', bam: 'reyka-groove-milk', size: 0.2, sizeY: 2.8, rough: 0.8, reyka: 1 }, 'b-reyka-graphite': { g: 'bambuk', sg: 'reyka', n: 'Рейка графит', bam: 'reyka-graphite', size: 0.12, sizeY: 2.8, rough: 0.6, reyka: 1 },
  'b-wood-white-oak': { g: 'bambuk', sg: 'wood', n: 'Ақ емен', bam: 'wood-white-oak', size: 1.22, sizeY: 2.8, rough: 0.72 }, 'b-wood-natural-oak': { g: 'bambuk', sg: 'wood', n: 'Тәбийғый емен', bam: 'wood-natural-oak', size: 1.22, sizeY: 2.8, rough: 0.7 }, 'b-wood-teak': { g: 'bambuk', sg: 'wood', n: 'Тик', bam: 'wood-teak', size: 1.22, sizeY: 2.8, rough: 0.68 }, 'b-wood-walnut': { g: 'bambuk', sg: 'wood', n: 'Ғоза', bam: 'wood-walnut', size: 1.22, sizeY: 2.8, rough: 0.66 }, 'b-wood-grey-oak': { g: 'bambuk', sg: 'wood', n: 'Сур емен', bam: 'wood-grey-oak', size: 1.22, sizeY: 2.8, rough: 0.74 }, 'b-wood-wenge': { g: 'bambuk', sg: 'wood', n: 'Венге', bam: 'wood-wenge', size: 1.22, sizeY: 2.8, rough: 0.66 }, 'b-wood-birch': { g: 'bambuk', sg: 'wood', n: 'Қайың', bam: 'wood-birch', size: 1.22, sizeY: 2.8, rough: 0.72 }, 'b-wood-smoked': { g: 'bambuk', sg: 'wood', n: 'Ысланған емен', bam: 'wood-smoked', size: 1.22, sizeY: 2.8, rough: 0.68 },
  'b-marble-carrara': { g: 'bambuk', sg: 'marble', n: 'Каррара ақ', bam: 'marble-carrara', size: 1.22, sizeY: 2.8, rough: 0.22 }, 'b-marble-calacatta': { g: 'bambuk', sg: 'marble', n: 'Калакатта алтын', bam: 'marble-calacatta', size: 1.22, sizeY: 2.8, rough: 0.2 }, 'b-marble-grey': { g: 'bambuk', sg: 'marble', n: 'Сур мрамор', bam: 'marble-grey', size: 1.22, sizeY: 2.8, rough: 0.24 }, 'b-marble-marquina': { g: 'bambuk', sg: 'marble', n: 'Қара Маркина', bam: 'marble-marquina', size: 1.22, sizeY: 2.8, rough: 0.18 }, 'b-marble-verde': { g: 'bambuk', sg: 'marble', n: 'Жасыл мрамор', bam: 'marble-verde', size: 1.22, sizeY: 2.8, rough: 0.2 }, 'b-onyx-beige': { g: 'bambuk', sg: 'marble', n: 'Беж оникс', bam: 'onyx-beige', size: 1.22, sizeY: 2.8, rough: 0.24 }, 'b-marble-statuario': { g: 'bambuk', sg: 'marble', n: 'Статуарио', bam: 'marble-statuario', size: 1.22, sizeY: 2.8, rough: 0.2 }, 'b-marble-travertine': { g: 'bambuk', sg: 'marble', n: 'Травертин', bam: 'marble-travertine', size: 1.22, sizeY: 2.8, rough: 0.5 },
  'b-metal-gold': { g: 'bambuk', sg: 'metal', n: 'Алтын', bam: 'metal-gold', size: 1.22, sizeY: 2.8, rough: 0.35, metal: 0.85 }, 'b-metal-silver': { g: 'bambuk', sg: 'metal', n: 'Гүмис', bam: 'metal-silver', size: 1.22, sizeY: 2.8, rough: 0.35, metal: 0.85 }, 'b-metal-bronze': { g: 'bambuk', sg: 'metal', n: 'Бронза', bam: 'metal-bronze', size: 1.22, sizeY: 2.8, rough: 0.35, metal: 0.85 }, 'b-metal-champagne': { g: 'bambuk', sg: 'metal', n: 'Шампань', bam: 'metal-champagne', size: 1.22, sizeY: 2.8, rough: 0.35, metal: 0.85 }, 'b-metal-graphite': { g: 'bambuk', sg: 'metal', n: 'Графит металл', bam: 'metal-graphite', size: 1.22, sizeY: 2.8, rough: 0.38, metal: 0.8 }, 'b-metal-mirror': { g: 'bambuk', sg: 'metal', n: 'Айна-хром', bam: 'metal-mirror', size: 1.22, sizeY: 2.8, rough: 0.06, metal: 0.85 },
  'b-mesh-natural': { g: 'bambuk', sg: 'mesh', n: 'Тәбийғый жут', bam: 'mesh-natural', size: 1.22, sizeY: 2.8, rough: 0.92, bump: 1 }, 'b-mesh-sand': { g: 'bambuk', sg: 'mesh', n: 'Қум рең', bam: 'mesh-sand', size: 1.22, sizeY: 2.8, rough: 0.92, bump: 1 }, 'b-mesh-grey': { g: 'bambuk', sg: 'mesh', n: 'Сур тоқыма', bam: 'mesh-grey', size: 1.22, sizeY: 2.8, rough: 0.92, bump: 1 }, 'b-mesh-graphite': { g: 'bambuk', sg: 'mesh', n: 'Графит тоқыма', bam: 'mesh-graphite', size: 1.22, sizeY: 2.8, rough: 0.9, bump: 1 },
  'b-texture-linen': { g: 'bambuk', sg: 'textile', n: 'Зығыр мата', bam: 'texture-linen', size: 1.22, sizeY: 2.8, rough: 0.95, bump: 1 }, 'b-texture-leather': { g: 'bambuk', sg: 'textile', n: 'Тери', bam: 'texture-leather', size: 1.22, sizeY: 2.8, rough: 0.8, bump: 1 }, 'b-textile-herringbone': { g: 'bambuk', sg: 'textile', n: 'Шыршалы тоқыма', bam: 'textile-herringbone', size: 1.22, sizeY: 2.8, rough: 0.9, bump: 1 }, 'b-textile-boucle': { g: 'bambuk', sg: 'textile', n: 'Букле', bam: 'textile-boucle', size: 1.22, sizeY: 2.8, rough: 0.95, bump: 1 }, 'b-textile-silk': { g: 'bambuk', sg: 'textile', n: 'Жипек', bam: 'textile-silk', size: 1.22, sizeY: 2.8, rough: 0.5 },
  'b-solid-white': { g: 'bambuk', sg: 'solid', n: 'Ақ матовый', bam: 'solid-white', size: 1.22, sizeY: 2.8, rough: 0.85 }, 'b-solid-milk': { g: 'bambuk', sg: 'solid', n: 'Сүт рең', bam: 'solid-milk', size: 1.22, sizeY: 2.8, rough: 0.85 }, 'b-solid-cappuccino': { g: 'bambuk', sg: 'solid', n: 'Капучино', bam: 'solid-cappuccino', size: 1.22, sizeY: 2.8, rough: 0.85 }, 'b-solid-olive': { g: 'bambuk', sg: 'solid', n: 'Зәйтүн', bam: 'solid-olive', size: 1.22, sizeY: 2.8, rough: 0.85 }, 'b-solid-navy': { g: 'bambuk', sg: 'solid', n: 'Терең көк', bam: 'solid-navy', size: 1.22, sizeY: 2.8, rough: 0.82 }, 'b-solid-black': { g: 'bambuk', sg: 'solid', n: 'Қара матовый', bam: 'solid-black', size: 1.22, sizeY: 2.8, rough: 0.8 },
  'b-stone-concrete': { g: 'bambuk', sg: 'shagren', n: 'Бетон', bam: 'stone-concrete', size: 1.22, sizeY: 2.8, rough: 0.9, bump: 1 }, 'b-stone-sand': { g: 'bambuk', sg: 'shagren', n: 'Қумлы тас', bam: 'stone-sand', size: 1.22, sizeY: 2.8, rough: 0.88, bump: 1 }, 'b-stone-slate': { g: 'bambuk', sg: 'shagren', n: 'Сланец', bam: 'stone-slate', size: 1.22, sizeY: 2.8, rough: 0.8 }, 'b-shagren-white': { g: 'bambuk', sg: 'shagren', n: 'Ақ шагрень', bam: 'shagren-white', size: 1.22, sizeY: 2.8, rough: 0.8, bump: 1 }, 'b-shagren-beige': { g: 'bambuk', sg: 'shagren', n: 'Беж шагрень', bam: 'shagren-beige', size: 1.22, sizeY: 2.8, rough: 0.8, bump: 1 },
  'b-pearl-white': { g: 'bambuk', sg: 'pearl', n: 'Ақ перламутр', bam: 'pearl-white', size: 1.22, sizeY: 2.8, rough: 0.36, metal: 0.22 }, 'b-pearl-champagne': { g: 'bambuk', sg: 'pearl', n: 'Шампань перламутр', bam: 'pearl-champagne', size: 1.22, sizeY: 2.8, rough: 0.36, metal: 0.22 }, 'b-pearl-rose': { g: 'bambuk', sg: 'pearl', n: 'Қызғылт перламутр', bam: 'pearl-rose', size: 1.22, sizeY: 2.8, rough: 0.36, metal: 0.22 }, 'b-pearl-graphite': { g: 'bambuk', sg: 'pearl', n: 'Графит перламутр', bam: 'pearl-graphite', size: 1.22, sizeY: 2.8, rough: 0.36, metal: 0.22 },
  kaban: { g: 'kafel', n: 'Кабанчик', draw: 'tile', size: 0.4, sizeY: 0.3, c: '#f2f0ea', c2: '#c9c7c0', rough: 0.1, tw: 0.2, thh: 0.075, shift: true },
};
// TAYHU бамбук панельлери — дүкандағы ҳақыйқый каталог (TAYHU 3D менен бирдей, tayhu-3d/js/panels.js).
// Ҳәр панель 1,22 × 3 м, сүўрети tayhu/<код>.jpg. Қатар: [код, түри (TAYHU дағы индекс), { p — усынылатуғын екинши панель, r — бүдирлик, m — металл, bump — рельеф, n — ескертиў }]
export const TAYHU = [['nagis', 'Нағыслы'], ['agash', 'Ағаш'], ['tas', 'Тас'], ['bir', 'Бир реңли'], ['metal', 'Металлик'], ['oz', 'Өзим']];
const TAYHU_L = [
  ['B-340', 3, { p: 'b-224' }], ['B-342', 3, { p: 'b-224' }], ['B-343', 3, { p: 'b-224' }], ['B-263', 3, { p: 'b-224' }],
  ['B-264', 3, { p: 'b-224' }], ['B-4', 3, { p: 'b-224' }], ['B-258', 3, { p: 'b-316' }], ['B-260', 3, { p: 'b-316' }],
  ['B-288', 3, { p: 'b-316' }], ['B-255', 3, { p: 'b-330', r: 0.45, m: 0.2, bump: 1 }], ['B-259', 3, { p: 'b-224', r: 0.35 }], ['B-299', 3, { p: 'b-282', r: 0.45, m: 0.2, bump: 1 }],
  ['B-297', 3, { p: 'b-606', r: 0.45, m: 0.2, bump: 1 }], ['B-5', 0, { p: 'b-224' }], ['B-18', 0, { p: 'b-316' }], ['B-230', 0, { p: 'b-282' }],
  ['B-235', 0, { p: 'b-606' }], ['B-237', 0, { p: 'b-224' }], ['B-242', 0, { p: 'b-224' }], ['B-243', 0, { p: 'b-316' }],
  ['B-244', 0, { p: 'b-330' }], ['B-261', 0, { p: 'b-224' }], ['B-285', 0, { p: 'b-224' }], ['B-286', 0, { p: 'b-224' }],
  ['B-286-1', 0, { p: 'b-224' }], ['B-289', 0, { p: 'b-330' }], ['B-292', 0, { p: 'b-224' }], ['B-316', 0, { p: 'b-224' }],
  ['B-318', 0, { p: 'b-330' }], ['B-319', 0, { p: 'b-224' }], ['B-321', 0, { p: 'b-224' }], ['B-322', 0, { p: 'b-224' }],
  ['B-323', 0, { p: 'b-330' }], ['B-324', 0, { p: 'b-330' }], ['B-325', 0, { p: 'b-224' }], ['B-326', 0, { p: 'b-224' }],
  ['B-327', 0, { p: 'b-224' }], ['B-328', 0, { p: 'b-224' }], ['B-329', 0, { p: 'b-316' }], ['B-337', 0, { p: 'b-224' }],
  ['B-802', 0, { p: 'b-224' }], ['B-804', 0, { p: 'b-224' }], ['B-808', 0, { p: 'b-224' }], ['B-1118', 0, { p: 'b-606' }],
  ['B-29', 2, { p: 'b-316', r: 0.3 }], ['B-210', 2, { p: 'b-606', r: 0.3 }], ['B-302', 2, { p: 'b-316' }], ['B-112', 2, { p: 'b-330' }],
  ['B-232', 2, { p: 'b-606' }], ['B-229', 2, { p: 'b-282' }], ['B-227', 2, { p: 'b-316' }], ['B-10', 1, { p: 'b-243', r: 0.65 }],
  ['B-31', 1, { p: 'b-342', r: 0.65 }], ['B-209', 1, { p: 'b-342', r: 0.65 }], ['B-224', 1, { p: 'b-342', r: 0.65 }], ['B-277', 1, { p: 'b-243', r: 0.8, n: 'SOFT-TOUCH' }],
  ['B-278', 1, { p: 'b-243', r: 0.8, n: 'SOFT-TOUCH' }], ['B-280', 1, { p: 'b-243', r: 0.65, n: 'Қумлы' }], ['B-281', 1, { p: 'b-243', r: 0.42, m: 0.3, n: 'Қумлы · ZARLI' }], ['B-282', 1, { p: 'b-243', r: 0.8, n: 'SOFT-TOUCH' }],
  ['B-283', 1, { p: 'b-342', r: 0.8, n: 'SOFT-TOUCH' }], ['B-300', 1, { p: 'b-342', r: 0.65 }], ['B-312', 1, { p: 'b-243', r: 0.65 }], ['B-317', 1, { p: 'b-342', r: 0.65 }],
  ['B-330', 1, { p: 'b-342', r: 0.65 }], ['B-334', 1, { p: 'b-342', r: 0.65 }], ['B-336', 1, { p: 'b-342', r: 0.65 }], ['B-584', 1, { p: 'b-342', r: 0.65 }],
  ['B-606', 1, { p: 'b-342', r: 0.65 }], ['B-777', 1, { p: 'b-342', r: 0.65 }], ['B-266', 4, { p: 'b-330', r: 0.34, m: 0.75 }], ['B-265', 4, { p: 'b-330', r: 0.3, m: 0.7, bump: 1 }],
  ['B-268', 4, { p: 'b-330', r: 0.3, m: 0.65, bump: 1 }], ['B-267', 4, { p: 'b-224', r: 0.34, m: 0.6, bump: 1 }],
];
{ const fam = ['agash', 'bir', 'tas', 'nagis', 'metal'];
  for (const [code, f, o = {}] of TAYHU_L) WALLS['t-' + code.toLowerCase()] = { g: 'tayhu', sg: fam[f], n: code + (o.n ? ' · ' + o.n : ''), bam: code.toLowerCase(), dir: 'tayhu', pair: o.p, size: 1.22, sizeY: 3, rough: o.r ?? 0.5, metal: o.m || 0, bump: o.bump || 0 }; }
export const FLOORS = {
  oak: { n: 'Ламинат, емен', img: 'oak', size: 2, rough: 0.5 }, walnut: { n: 'Ламинат, ғоза', img: 'walnut', size: 2, rough: 0.48 }, wenge: { n: 'Ламинат, венге', img: 'wenge', size: 2, rough: 0.45 },
  grey: { n: 'Ламинат, сур', img: 'grey', size: 2, rough: 0.5 }, white: { n: 'Ламинат, ақ', img: 'white', size: 2, rough: 0.5 }, parket: { n: 'Паркет', img: 'parket', size: 1.5, rough: 0.35 },
  marble: { n: 'Мрамор', img: 'marble', size: 1.6, rough: 0.08 }, graphite: { n: 'Қара тас', img: 'graphite', size: 1.6, rough: 0.12 }, beton: { n: 'Бетон', img: 'beton', size: 2.4, rough: 0.6 },
  plitka: { n: 'Кафель, ақ', draw: 'tile', size: 1.2, sizeY: 1.2, c: '#eceae5', c2: '#bdbbb5', rough: 0.14, tw: 0.6, thh: 0.6 }, plitkas: { n: 'Кафель, сур', draw: 'tile', size: 1.2, sizeY: 1.2, c: '#9a9c9c', c2: '#6f7172', rough: 0.2, tw: 0.6, thh: 0.6 },
  shax: { n: 'Шахмат', draw: 'checker', size: 0.8, sizeY: 0.8, c: '#ecebe7', c2: '#2c2d2f', rough: 0.12 }, kovrolin: { n: 'Ковролин', draw: 'carpet', size: 1, c: '#b9ad9c', rough: 1 }, kovrolins: { n: 'Ковролин, сур', draw: 'carpet', size: 1, c: '#8e9093', rough: 1 },
};
export const CEILS = { aq: { n: 'Ақ, матовый', c: '#f6f5f1', rough: 0.95 }, glyanec: { n: 'Натяжной, глянец', c: '#f4f4f2', rough: 0.08 }, satin: { n: 'Натяжной, сатин', c: '#f2f0ea', rough: 0.4 }, qara: { n: 'Қара глянец', c: '#1d1e20', rough: 0.06 }, agash: { n: 'Ағаш', img: 'oak', size: 2, rough: 0.5 } };

function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`; };
const shade = (c, k) => { const p = hex(c); return `rgb(${p.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// бийиклик картасынан (ақ — жоқары) нормаль карта
function normalFrom(hc, k = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, out = canvas(w, h), g = out.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const at = (x, y) => src[(((y + h) % h) * w + (x + w) % w) * 4];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) / 255 * k, dy = (at(x, y + 1) - at(x, y - 1)) / 255 * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return out;
}
// жумсақ шуў (қайталанатуғын)
function noise(w, h, cell, seed, amp = 1) {
  const r = rnd(seed), gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), G = new Float32Array(gw * gh).map(() => r()), c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  const s = t => t * t * (3 - 2 * t);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx) % gw, y0 = Math.floor(fy) % gh, x1 = (x0 + 1) % gw, y1 = (y0 + 1) % gh, tx = s(fx - Math.floor(fx)), ty = s(fy - Math.floor(fy));
    const v = (G[y0 * gw + x0] * (1 - tx) + G[y0 * gw + x1] * tx) * (1 - ty) + (G[y1 * gw + x0] * (1 - tx) + G[y1 * gw + x1] * tx) * ty, q = Math.round((0.5 + (v - 0.5) * amp) * 255), i = (y * w + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = q; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
const speckle = (g, w, h, n, seed, a = 0.05) => { const r = rnd(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };

/* Ҳәр сызыўшы қайтарады: { map: canvas, height?: canvas (нормаль ушын), bump: күши } */
const DRAW = {
  stripes(o) {
    const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = o.c; g.fillRect(0, 0, 256, 256);
    g.fillStyle = o.c2; for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 8, 0, 24, 256); g.fillRect(i * 64 + 44, 0, 3, 256); }
    speckle(g, 256, 256, 2500, 7, 0.04); return { map: c };
  },
  diamond(o) {
    const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = o.c; g.fillRect(0, 0, 256, 256); g.strokeStyle = o.c2; g.lineWidth = 3;
    for (let i = -2; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 128, 256); g.moveTo(i * 64 + 128, 0); g.lineTo(i * 64, 256); g.stroke(); }
    g.fillStyle = o.c2; for (let y = 0; y <= 2; y++) for (let x = 0; x <= 4; x++) { g.beginPath(); g.arc(x * 64 + (y % 2 ? 32 : 0) * 0 + 32, y * 128, 5, 0, 7); g.fill(); g.beginPath(); g.arc(x * 64, y * 128 + 64, 5, 0, 7); g.fill(); }
    speckle(g, 256, 256, 2000, 9, 0.04); return { map: c };
  },
  damask(o) {
    const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = o.c; g.fillRect(0, 0, 256, 256); g.fillStyle = o.c2; g.strokeStyle = o.c2; g.lineWidth = 2.5;
    const motif = (x, y) => { g.save(); g.translate(x, y); for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(0, -52); g.bezierCurveTo(34, -40, 40, -6, 6, 6); g.bezierCurveTo(30, 12, 30, 40, 0, 52); g.bezierCurveTo(8, 30, 6, 16, 0, 8); g.bezierCurveTo(4, -12, 10, -30, 0, -52); g.fill(); g.beginPath(); g.arc(30, 0, 9, 0, 7); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.restore(); };
    for (const [x, y] of [[64, 64], [192, 64], [0, 192], [128, 192], [256, 192]]) motif(x, y);
    speckle(g, 256, 256, 2500, 4, 0.04); return { map: c };
  },
  slats(o) {
    const W = 256, H = 512, c = canvas(W, H), g = c.getContext('2d'), hc = canvas(W, H), hg = hc.getContext('2d'), r = rnd(11), n = 6, sw = W / n;
    hg.fillStyle = '#000'; hg.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const x = i * sw, k = 0.9 + r() * 0.2; g.fillStyle = shade(o.c, k); g.fillRect(x, 0, sw, H);
      for (let j = 0; j < 26; j++) { g.strokeStyle = `rgba(${r() < .5 ? '0,0,0' : '255,240,220'},${0.03 + r() * 0.07})`; g.lineWidth = 0.6 + r(); const gx = x + 3 + r() * (sw * 0.8 - 6); g.beginPath(); g.moveTo(gx, 0); g.bezierCurveTo(gx + r() * 5 - 2.5, H / 3, gx + r() * 5 - 2.5, H * 2 / 3, gx, H); g.stroke(); }
      g.fillStyle = shade(o.c, 0.22); g.fillRect(x + sw * 0.8, 0, sw * 0.2, H);
      const gr = hg.createLinearGradient(x, 0, x + sw * 0.8, 0); gr.addColorStop(0, '#666'); gr.addColorStop(0.12, '#fff'); gr.addColorStop(0.88, '#fff'); gr.addColorStop(1, '#666'); hg.fillStyle = gr; hg.fillRect(x, 0, sw * 0.8, H);
    }
    return { map: c, height: hc, bump: 5 };
  },
  molding(o) {
    const W = 256, H = 576, c = canvas(W, H), g = c.getContext('2d'), hc = canvas(W, H), hg = hc.getContext('2d');
    g.fillStyle = o.c; g.fillRect(0, 0, W, H); hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, H);
    const frame = (x, y, w, h) => { for (const [k, col, lw] of [[0, '#fff', 7], [0, '#404040', 2]]) { hg.strokeStyle = col; hg.lineWidth = lw; hg.strokeRect(x + k, y + k, w, h); } g.strokeStyle = shade(o.c, 0.9); g.lineWidth = 1.5; g.strokeRect(x - 4, y - 4, w + 8, h + 8); g.strokeStyle = shade(o.c, 1.05); g.strokeRect(x + 4, y + 4, w - 8, h - 8); };
    frame(28, 26, W - 56, 130); frame(28, 190, W - 56, 330);
    hg.fillStyle = '#fff'; hg.fillRect(0, H - 22, W, 22); // жоқарыда карниз (canvas y төменге, сүўрет flipY)
    return { map: c, height: hc, bump: 3 };
  },
  brick(o) {
    const W = 512, H = 296, c = canvas(W, H), g = c.getContext('2d'), hc = canvas(W, H), hg = hc.getContext('2d'), r = rnd(5), bw = W / 4, bh = H / 8, m = 5;
    g.fillStyle = o.c2; g.fillRect(0, 0, W, H); hg.fillStyle = '#222'; hg.fillRect(0, 0, W, H);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) {
      const px = x * bw + (y % 2 ? bw / 2 : 0), py = y * bh, k = 0.86 + r() * 0.26;
      for (const ox of [0, W]) { g.fillStyle = shade(o.c, k); g.fillRect(px + ox + m / 2, py + m / 2, bw - m, bh - m); hg.fillStyle = `rgb(${200 + r() * 55 | 0},0,0)`; hg.fillStyle = '#' + (210 + (r() * 40 | 0)).toString(16).repeat(3); hg.fillRect(px + ox + m / 2, py + m / 2, bw - m, bh - m); }
    }
    speckle(g, W, H, 9000, 3, 0.09); speckle(hg, W, H, 5000, 8, 0.18);
    return { map: c, height: hc, bump: 4 };
  },
  tile(o) {
    const px = 256, W = px, H = Math.round(px * (o.sizeY || o.size) / o.size), c = canvas(W, H), g = c.getContext('2d'), hc = canvas(W, H), hg = hc.getContext('2d'), r = rnd(21);
    const nx = Math.round(o.size / o.tw), ny = Math.round((o.sizeY || o.size) / o.thh), tw = W / nx, th = H / ny, m = 2.2;
    g.fillStyle = o.c2; g.fillRect(0, 0, W, H); hg.fillStyle = '#000'; hg.fillRect(0, 0, W, H);
    for (let y = 0; y < ny; y++) for (let x = -1; x < nx; x++) {
      const ox = o.shift && y % 2 ? tw / 2 : 0, k = 0.97 + r() * 0.06;
      for (const wrap of [0, W]) { g.fillStyle = shade(o.c, k); g.fillRect(x * tw + ox + wrap + m / 2, y * th + m / 2, tw - m, th - m); hg.fillStyle = '#fff'; hg.fillRect(x * tw + ox + wrap + m / 2 + 1, y * th + m / 2 + 1, tw - m - 2, th - m - 2); }
    }
    return { map: c, height: hc, bump: 1.6 };
  },
  checker(o) {
    const c = canvas(256, 256), g = c.getContext('2d'), hc = canvas(256, 256), hg = hc.getContext('2d'); hg.fillStyle = '#000'; hg.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? o.c2 : o.c; g.fillRect(x * 128, y * 128, 128, 128); hg.fillStyle = '#fff'; hg.fillRect(x * 128 + 1, y * 128 + 1, 126, 126); }
    return { map: c, height: hc, bump: 1 };
  },
  carpet(o) {
    const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = o.c; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 30000, 13, 0.16);
    return { map: c, height: noise(256, 256, 3, 31, 1), bump: 2.5 };
  },
};

const cache = new Map(), imgs = new Map();
let onLoad = () => {};
export const setOnLoad = f => { onLoad = f; };
let plaster = null;
function ctex(cv, o, srgb) {
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(1 / o.size, 1 / (o.sizeY || o.size)); return t;
}
function imgTex(name, o) {
  const key = name + (o.turn ? 'r' : '') + o.size;
  if (imgs.has(key)) return imgs.get(key);
  const t = new THREE.TextureLoader().load(`floors/${name}.jpg`, () => onLoad());
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / o.size, 1 / o.size);
  if (o.turn) { t.rotation = Math.PI / 2; }
  imgs.set(key, t); return t;
}
// қапламаның материалы. kind: 'wall' | 'floor' | 'ceil'
export function material(kind, id) {
  const tab = kind === 'wall' ? WALLS : kind === 'floor' ? FLOORS : CEILS, o = tab[id] || tab[Object.keys(tab)[0]], key = kind + ':' + id;
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshStandardMaterial({ roughness: o.rough ?? 0.9, metalness: 0 });
  if (o.bam) { // бамбук панель: сүўрет + (рейка ҳәм бүдирли бетлерде) сүўреттен алынған рельеф
    m.metalness = o.metal || 0; m.envMapIntensity = o.metal > 0.5 ? 1.5 : 1;
    const set = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / o.size, 1 / o.sizeY); t.anisotropy = 8; return t; };
    m.map = set(new THREE.TextureLoader().load(o.url || `${o.dir || 'bambuk'}/${o.bam}.jpg`, t => {
      if (o.reyka || o.bump) {
        const im = t.image, k = o.reyka ? 1 : 0.5, hc = canvas(Math.round(im.width * k), Math.round(im.height * k)), g = hc.getContext('2d'); g.drawImage(im, 0, 0, hc.width, hc.height);
        const d = g.getImageData(0, 0, hc.width, hc.height), p = d.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; g.putImageData(d, 0, 0);
        m.normalMap = set(new THREE.CanvasTexture(normalFrom(hc, o.reyka ? 3.2 : 1.1))); m.normalScale.set(1, 1); m.needsUpdate = true;
      }
      onLoad();
    }));
    m.map.colorSpace = THREE.SRGBColorSpace;
  } else if (o.img) m.map = imgTex(o.img, o);
  else if (o.draw) {
    const d = DRAW[o.draw](o); m.map = ctex(d.map, o, true);
    if (d.height) { m.normalMap = ctex(normalFrom(d.height, d.bump || 2), o, false); m.normalScale.set(1, 1); }
  } else {
    m.color.set(o.c);
    if (kind === 'wall') { // бояў: сыбаўдың жеңил бүдирлиги
      plaster ||= (() => { const t = new THREE.CanvasTexture(normalFrom(noise(256, 256, 3, 77, 1), 0.8)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.7, 1 / 0.7); return t; })();
      m.normalMap = plaster; m.normalScale.set(0.13, 0.13);
    }
  }
  m.userData.fin = id; m.userData.kind = kind; m.userData.fit = !!o.fit; m.userData.sizeY = o.sizeY || o.size || 1;
  cache.set(key, m); return m;
}
// менюдеги кишкене үлги: CSS background
const sw = new Map();
// өз панель қосылғанда ямаса өширилгенде: ески материалы ҳәм сүўрети умытылады
export function forget(id) { const k = 'wall:' + id, m = cache.get(k); if (m) { if (m.map) m.map.dispose(); if (m.normalMap) m.normalMap.dispose(); m.dispose(); cache.delete(k); } sw.delete(k); }
export function swatch(kind, id) {
  const key = kind + ':' + id; if (sw.has(key)) return sw.get(key);
  const tab = kind === 'wall' ? WALLS : kind === 'floor' ? FLOORS : CEILS, o = tab[id] || tab[Object.keys(tab)[0]]; let v;
  if (o.thumb) v = `url(${o.thumb}) center/cover`;
  else if (o.bam) v = `url(${o.dir || 'bambuk'}/m/${o.bam}.jpg) center/cover`;
  else if (o.img) v = `url(floors/${o.img}.jpg) center/${o.turn ? '260%' : '180%'}`;
  else if (o.draw) { const d = DRAW[o.draw](o).map, c = canvas(96, 96), g = c.getContext('2d'); const k = Math.max(96 / d.width, 96 / d.height) * (o.draw === 'brick' || o.draw === 'molding' ? 1 : 1.2); g.drawImage(d, 0, 0, d.width * k, d.height * k); v = `url(${c.toDataURL('image/jpeg', 0.8)}) center/cover`; }
  else v = o.c;
  sw.set(key, v); return v;
}
