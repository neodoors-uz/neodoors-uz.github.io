/* Үй 3D — AI фото: 3D көринис сүўретин AI тири фотодай етип қайта сызады.
   NEO Studio (studio/app.js) менен бирдей хызмет:
   - әдетте гилтсиз: Puter.js (бийпул AI хызмети, ҳәр пайдаланыўшының өз аккаунты, айлық бийпул лимит);
   - қәлесе өз Google AI гилти менен (тек усы браузерде сақланады).
   Гилт (API key) БУЛ ФАЙЛҒА ЖАЗЫЛМАЙДЫ — файл ҳәммеге көринеди. */
const CFG = { puterModel: 'gemini-3.1-flash-image', puterQuality: '1K', model: '', dailyLimit: 30 };
const API = 'https://generativelanguage.googleapis.com/v1beta/', PUTER_JS = 'https://js.puter.com/v2/', K = 'uy3d.ai';
const st = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } };
const put = o => { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { /* толы */ } };
const today = () => new Date().toISOString().slice(0, 10);

export const aiKey = () => String(st().key || '').trim();
export const aiSetKey = k => put(Object.assign(st(), { key: String(k || '').trim().slice(0, 200) }));
export const aiLeft = () => { const n = st().n || {}; return Math.max(0, CFG.dailyLimit - (n.d === today() ? +n.c || 0 : 0)); };
const use = () => { const a = st(), n = a.n && a.n.d === today() ? a.n : { d: today(), c: 0 }; n.c++; a.n = n; put(a); };
const limitErr = () => new Error(`Бүгинги лимит таўсылды (${CFG.dailyLimit} сүўрет). Ертең қайта урынып көриң.`);

// сүўрет қатнасы: AI қабыллайтуғын қатнаслардың ең жақыны
export const RATIOS = [['16:9', 16 / 9], ['3:2', 1.5], ['4:3', 4 / 3], ['1:1', 1], ['3:4', 0.75], ['2:3', 2 / 3], ['9:16', 9 / 16]];
export const nearRatio = r => RATIOS.reduce((b, x) => (Math.abs(Math.log(x[1] / r)) < Math.abs(Math.log(b[1] / r)) ? x : b));

// 3D көринис ямаса фото → үстинен қаралған тегис сызылма (detect.js оқый алатуғын түрде)
const PLAN_PROMPT = [
  'This image shows a house or apartment layout that is NOT a flat floor plan: it may be a 3D render, a perspective or isometric cutaway view, a photo of a model, or a rough sketch.',
  'Convert it into a clean, strictly top-down (orthographic, seen from directly above) 2D architectural floor plan of the same house.',
  'Keep the same number of rooms, the same room arrangement and the same proportions. Every room must be fully enclosed by walls.',
  'Drawing style, follow exactly: pure white background; all walls are thick solid black straight bands, only horizontal or vertical, with clean right-angle corners that join without gaps; outer walls slightly thicker than inner walls.',
  'Each door is a short gap in the wall with one thin quarter-circle swing arc. Each window is a short gap in an outer wall filled with two thin parallel lines.',
  'Do NOT draw furniture, floor textures, colours, grey shading, shadows, hatching, text, labels, dimensions, arrows, a compass, a title or a frame.',
  'The plan is centred, not rotated, and fills most of the image with a white margin around it.',
].join(' ');
export function aiPrompt(o) {
  if (o.plan) return PLAN_PROMPT;
  const what = o.house ? 'a cutaway overview (dollhouse view from above, no ceiling) of a house with several furnished rooms' : 'a furnished interior room';
  return [
    `Using the attached reference image — a simple real-time 3D visualization of ${what} — create an ultra-realistic professional ${o.house ? 'photograph of a physical architectural scale model of this house' : 'interior photograph of this room'}. The result must look like a real DSLR photograph, not AI-generated and not a render.`,
    // ең баслысы: бөлме, мебель ҳәм қапламалар өзгермейди
    'IDENTITY OF THE SPACE — highest priority: preserve the reference exactly. The same camera position, viewing angle, framing and perspective; the same room shape and proportions; every wall, window, door and opening in the same place and of the same size; every piece of furniture in the same position, with the same shape, size and colour. Do not add, remove, move, resize or redesign anything structural or any furniture.',
    'FINISHES: keep the wall, floor and ceiling finishes exactly as in the reference — the same paint colours, wallpaper patterns, decorative wall panels (the same wood grain, marble veins, vertical slat rhythm and panel joints), tiles, and the same floor material, plank direction and colour. Do not repaint or replace any finish.',
    o.house ? 'PHOTOGRAPHY: shot on a full-frame DSLR with a 50mm lens at f/8, ISO 100, on a tripod; the whole model in sharp focus; looks like an unedited RAW photo by a professional architectural photographer.'
      : 'PHOTOGRAPHY: shot on a full-frame DSLR with a wide-angle lens matching the perspective of the reference, at f/8, ISO 100, on a tripod; everything in sharp focus from foreground to background; looks like an unedited RAW photo by a professional architectural photographer for an interior design magazine.',
    o.evening ? 'LIGHTING: cosy evening. Warm 2700K light from the ceiling lamps, floor lamps and table lamps that are present in the reference, soft pools of light on walls and floor, gentle falloff into darker corners, deep blue dusk sky outside the windows, faint reflections of the room in the window glass. Realistic soft shadows under and behind furniture.'
      : 'LIGHTING: natural daylight only, entering through the windows that are present in the reference; soft directional light with gentle falloff across the room, sunlight patches on the floor where the reference shows them, realistic soft contact shadows under and behind furniture, ambient occlusion in corners, light bouncing off the floor and walls. No studio glow, no HDR look.',
    o.house ? '' : 'WINDOWS: the view outside stays natural and slightly overexposed, as in a real photo exposed for the interior; the curtains that are present in the reference softly glowing with backlight.',
    'MATERIALS AND DETAIL: true-to-life materials with authentic micro-texture — visible wood grain and plank joints, a subtle sheen and soft reflections on the floor, woven upholstery fabric with natural creases and seams, soft folds in curtains and bedding, carpet pile, real leaves on plants, accurate reflections on glass, metal and ceramics, slight natural imperfections and signs of a lived-in home.',
    'COLOUR AND QUALITY: true-to-life colours, accurate white balance, neutral natural colour grading, realistic contrast and dynamic range, subtle fine sensor grain, 8K resolution, highly detailed, completely natural and photorealistic.',
    o.alt ? 'VARIATION: use a different styling of the small decor accessories only (books, vases, cushions, plants), while the walls, finishes and furniture layout stay unchanged.' : '',
    'AVOID: cartoon, illustration, painting, CGI, 3D render or game-engine look, flat or plastic-looking surfaces, over-smoothed textures, oversaturated colours, HDR halos, over-sharpening, lens distortion, warped or bent lines, changed layout, different or extra furniture, changed wall or floor finishes, people, animals, text, watermark, logo.',
  ].filter(Boolean).join(' ');
}

/* ---------- Puter.js: гилтсиз AI ---------- */
let puterP = null;
export function puterLoad() {
  if (window.puter && window.puter.ai) return Promise.resolve(window.puter);
  if (!puterP) puterP = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = PUTER_JS; s.async = true;
    s.onload = () => (window.puter && window.puter.ai ? res(window.puter) : rej(new Error('AI хызмети жүкленбеди')));
    s.onerror = () => rej(new Error('AI хызмети жүкленбеди — интернетти тексерип, қайта урынып көриң.'));
    document.head.appendChild(s);
  }).catch(e => { puterP = null; throw e; });
  return puterP;
}
export const puterIn = () => { try { return !!(window.puter && window.puter.auth.isSignedIn()); } catch (e) { return false; } };
// биринши рет: киши айнада бийпул аккаунт өзи ашылады. Тек пайдаланыўшы түймени басқанда шақырылады
export async function puterSignIn() { try { await window.puter.auth.signIn({ attempt_temp_user_creation: true }); } catch (e) { throw puterError(e); } }
function puterError(e) {
  // Puter қәтеси ҳәр түрли келеди: {error:'код', msg}, {message, code}, {error:{...}} ямаса Error
  const o = e && typeof e.error === 'object' && e.error ? e.error : (e || {});
  const msg = String((typeof e === 'string' ? e : o.message || o.msg || (e && (e.message || e.msg))) || '');
  let raw = ''; try { raw = JSON.stringify(e) || ''; } catch (x) { /* */ }
  const all = (raw + ' ' + msg + ' ' + (e && e.status ? e.status : '')).toLowerCase();
  const err = new Error(
    /insufficient_funds|402|funds|balance|allowance|upgrade/.test(all) ? 'Бул айға бийпул AI лимити таўсылды. Кейинирек урынып көриң ямаса «Өз Google гилтим» арқалы ислең.'
      : /popup_blocked/.test(all) ? 'Киши айна ашылмады — браузерде pop-up айналарға рухсат берип, түймени қайта басың.'
        : /auth_window_closed/.test(all) ? 'Кириў айнасы жабылып қалды — түймени қайта басың.'
          : /verification_required/.test(all) ? 'AI хызмети тастыйықлаў сорады — ашылған айнада тастыйықлап, қайта басың.'
            : /moderation|flagged/.test(all) ? 'AI бул сүўретти сызбады — «Қайта урыныў» ды басың.'
              : /upstream|timeout|unavailable|5\d\d/.test(all) ? 'AI сервери жуўап бермеди — бир аздан соң қайта урынып көриң.'
                : 'AI фото шықпады' + (msg ? ': ' + msg.slice(0, 160) : ' — қайта урынып көриң.'));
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
  const pt = await puterLoad(), [ar] = nearRatio(o.ratio), [w, h] = ar.split(':').map(Number);
  const req = m => pt.ai.txt2img(Object.assign({ prompt: aiPrompt(o), input_image: jpeg, input_image_mime_type: 'image/jpeg', ratio: { w, h } }, m));
  let img;
  try { img = await req({ model: CFG.puterModel, quality: CFG.puterQuality }); } catch (e) {
    // модель аты өзгерген болса — стандарт Gemini модели менен қайта
    if (/model|quality|bad_request/i.test(JSON.stringify((e && (e.error || e)) || '')) && !/funds|moderation|flagged/i.test(JSON.stringify(e || ''))) { try { img = await req({ provider: 'gemini' }); } catch (e2) { throw puterError(e2); } } else throw puterError(e);
  }
  const src = img && (img.src || (typeof img === 'string' ? img : ''));
  if (!src) throw new Error('AI сүўрет қайтармады — қайта урынып көриң.');
  try { return await toDataUrl(src); } catch (e) { return src; }
}

/* ---------- өз Google гилти менен ---------- */
function keyError(status, j) {
  const msg = String((j && j.error && j.error.message) || '');
  const e = new Error(
    /api key not valid|api_key_invalid|invalid api key/i.test(msg) || status === 401 ? 'Гилт қәте — Google AI Studio дан гилтти қайтадан көширип қойың.'
      : status === 403 ? 'Бул гилтке рухсат жоқ (Google AI Studio да «Generative Language API» қосылмаған болыўы мүмкин).'
        : status === 429 || /quota|billing|exceeded/i.test(msg) ? 'Google лимити таўсылды ямаса төлем қосылмаған. Google AI Studio да төлем (billing) сазлаўын тексериң.'
          : /location|region|not supported in your/i.test(msg) ? 'Google бул елде AI сүўрет хызметин бермейди (регион шеклеўи).'
            : (status >= 500 ? 'Google сервери жуўап бермеди — бир аздан соң қайта урынып көриң.' : 'AI фото шықпады') + (msg ? ': ' + msg.slice(0, 160) : ''));
  e.key = /api key|api_key|401/i.test(msg) || status === 401; e.status = status; return e;
}
let picked = '';
async function pickModel(key) {
  if (CFG.model) return CFG.model; if (picked) return picked;
  const r = await fetch(API + 'models?pageSize=200', { headers: { 'x-goog-api-key': key } }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw keyError(r.status, j);
  const list = (j.models || []).filter(m => /image/i.test(m.name) && !/imagen|embed/i.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
  const pref = ['gemini-2.5-flash-image', 'gemini-3-pro-image-preview', 'gemini-2.5-flash-image-preview'];
  return (picked = pref.find(x => list.includes(x)) || list.find(x => /flash/.test(x)) || list[0] || 'gemini-2.5-flash-image');
}
async function keyGenerate(jpeg, o) {
  const key = aiKey(), model = await pickModel(key), [ar] = nearRatio(o.ratio);
  const body = withAr => JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: aiPrompt(o) }, { inline_data: { mime_type: 'image/jpeg', data: jpeg.split(',')[1] } }] }],
    generationConfig: Object.assign({ responseModalities: ['IMAGE', 'TEXT'], temperature: o.plan ? 0.3 : o.alt ? 1 : 0.5 }, withAr ? { imageConfig: { aspectRatio: ar } } : {}),
  });
  const call = withAr => fetch(`${API}models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: body(withAr) });
  let r = await call(true), j = await r.json().catch(() => ({}));
  if (r.status === 400 && /imageConfig|aspect/i.test(JSON.stringify(j))) { r = await call(false); j = await r.json().catch(() => ({})); }
  if (!r.ok) throw keyError(r.status, j);
  const c = (j.candidates || [])[0] || {}, im = ((c.content || {}).parts || []).map(x => x.inlineData || x.inline_data).find(d => d && d.data);
  if (!im) throw new Error(c.finishReason && c.finishReason !== 'STOP' ? `AI сүўрет бермеди (${c.finishReason}). «Және бир вариант» ты басың.` : 'AI сүўрет қайтармады — қайта урынып көриң.');
  return `data:${im.mimeType || im.mime_type || 'image/png'};base64,${im.data}`;
}

/* jpeg — 3D көринистиң dataURL и; o: { ratio, evening, house, alt } ямаса { ratio, plan: true }. Қайтарады: таяр сүўреттиң dataURL и */
export async function aiGenerate(jpeg, o) {
  if (aiLeft() <= 0) throw limitErr();
  const url = aiKey() ? await keyGenerate(jpeg, o) : await puterGenerate(jpeg, o);
  use(); return url;
}
