/* Neo Doors dizayn — súwretke panel salatuǵın WebGL2 sızıwshı.
   Hár bet (diywal, pol, potolok, esik) súwrettegi 4 noqat penen beriledi. Gomografiya (perspektiva
   túrlendiriwi) hár pikseldi bettiń metrdegi kordinatasına aylandıradı, sonda panel listleri, reykalar,
   laminat taxtaları hám plitkalar shader ishinde ólshemi boyınsha sızıladı. Súwrettegi jaqtılıq hám
   kóleńke (`shade` teksturası) jańa materialǵa kóshiriledi. */
(function () {
  'use strict';

  /* ---------------- 3x3 matrices (row-major arrays of 9) ---------------- */

  // unit square (0,0) (1,0) (1,1) (0,1) -> quad p[0..3]
  function sq2quad(p) {
    const [x0, y0] = p[0], [x1, y1] = p[1], [x2, y2] = p[2], [x3, y3] = p[3];
    const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    let g = 0, h = 0;
    if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) {
      const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
      const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
      g = (sx * dy2 - dx2 * sy) / den;
      h = (dx1 * sy - sx * dy1) / den;
    }
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0,
            y1 - y0 + g * y1, y3 - y0 + h * y3, y0,
            g, h, 1];
  }

  function inv3(m) {
    const [a, b, c, d, e, f, g, h, i] = m;
    const A = e * i - f * h, B = -(d * i - f * g), Cc = d * h - e * g;
    const det = a * A + b * B + c * Cc || 1e-12;
    return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det,
            B / det, (a * i - c * g) / det, -(a * f - c * d) / det,
            Cc / det, -(a * h - b * g) / det, (a * e - b * d) / det];
  }

  function app3(m, x, y) {
    const X = m[0] * x + m[1] * y + m[2], Y = m[3] * x + m[4] * y + m[5], Z = m[6] * x + m[7] * y + m[8];
    return [X / Z, Y / Z, Z];
  }

  // image px -> unit square, scaled so that w > 0 inside the quad
  function quadInverse(p) {
    let m = inv3(sq2quad(p));
    const cx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, cy = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4;
    const z = m[6] * cx + m[7] * cy + m[8];
    if (z < 0) m = m.map(v => -v);
    return m;
  }

  function isConvex(p) {
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4];
      const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cr) < 1e-6) return false;
      const s = Math.sign(cr);
      if (sign && s !== sign) return false;
      sign = s;
    }
    return true;
  }

  // real width/height ratio of the rectangle the quad shows. The focal length comes from the
  // two vanishing points when both are finite and sensible, otherwise a typical phone lens.
  function aspectOf(p, imgW, imgH) {
    const H = sq2quad(p);
    const cx = imgW / 2, cy = imgH / 2;
    const h1 = [H[0] - cx * H[6], H[3] - cy * H[6], H[6]];
    const h2 = [H[1] - cx * H[7], H[4] - cy * H[7], H[7]];
    const L = Math.max(imgW, imgH);
    let f = 0.8 * L;
    const zz = h1[2] * h2[2];
    if (Math.abs(zz) > 1e-12) {
      const f2 = -(h1[0] * h2[0] + h1[1] * h2[1]) / zz;
      if (f2 > 0) {
        const ff = Math.sqrt(f2);
        if (ff > 0.45 * L && ff < 2.5 * L) f = ff;
      }
    }
    const n1 = Math.hypot(h1[0] / f, h1[1] / f, h1[2]);
    const n2 = Math.hypot(h2[0] / f, h2[1] / f, h2[2]);
    return n1 / n2;
  }

  /* ---------------- lighting map ----------------
     lum: Float32Array of linear luminance (sw x sh). Returns Uint8Array: blurred luminance inside the
     surface (holes left out) divided by its median, 0..3 stored as 0..255. */
  function boxBlur(src, w, h, r) {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    const d = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      let acc = 0;
      const row = y * w;
      for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / d;
        acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / d;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
    return out;
  }

  let maskCv = null;
  function shadeMap(lum, sw, sh, scale, pts, holes) {
    if (!maskCv) maskCv = document.createElement('canvas');
    maskCv.width = sw; maskCv.height = sh;
    const c = maskCv.getContext('2d', { willReadFrequently: true });
    c.clearRect(0, 0, sw, sh);
    const poly = q => { c.beginPath(); q.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * scale, y * scale)); c.closePath(); c.fill(); };
    c.fillStyle = '#fff';
    poly(pts);
    c.globalCompositeOperation = 'destination-out';
    holes.forEach(poly);
    c.globalCompositeOperation = 'source-over';
    const a = c.getImageData(0, 0, sw, sh).data;
    const n = sw * sh, m = new Float32Array(n), lm = new Float32Array(n);
    const vals = [];
    for (let i = 0; i < n; i++) {
      const k = a[i * 4 + 3] / 255;
      m[i] = k; lm[i] = lum[i] * k;
      if (k > 0.5 && (i & 3) === 0) vals.push(lum[i]);
    }
    const out = new Uint8Array(n);
    if (vals.length < 8) { out.fill(85); return out; }
    vals.sort((x, y) => x - y);
    const med = Math.max(vals[vals.length >> 1], 1e-4);
    const r = Math.max(2, Math.round(Math.max(sw, sh) * 0.011));
    let bl = boxBlur(lm, sw, sh, r), bm = boxBlur(m, sw, sh, r);
    bl = boxBlur(bl, sw, sh, r); bm = boxBlur(bm, sw, sh, r);
    for (let i = 0; i < n; i++) {
      const v = bm[i] > 0.02 ? bl[i] / bm[i] / med : 1;
      out[i] = Math.max(0, Math.min(255, Math.round(Math.min(3, Math.max(0.12, v)) * 85)));
    }
    return out;
  }

  /* ---------------- WebGL ---------------- */
  const VS = `#version 300 es
in vec2 aPos;
uniform vec2 uImg;
out vec2 vPx;
void main(){ vPx = aPos; gl_Position = vec4(aPos.x / uImg.x * 2.0 - 1.0, 1.0 - aPos.y / uImg.y * 2.0, 0.0, 1.0); }`;

  const FS_PHOTO = `#version 300 es
precision highp float;
in vec2 vPx; uniform vec2 uImg; uniform sampler2D uPhoto; out vec4 o;
void main(){ o = vec4(texture(uPhoto, vPx / uImg).rgb, 1.0); }`;

  const FS = `#version 300 es
precision highp float;
in vec2 vPx;
uniform vec2 uImg;
uniform mat3 uHi;
uniform int uNH;
uniform mat3 uHole[8];
uniform vec2 uSize;
uniform vec2 uOff;
uniform int uLay;      // 0 tegis, 1 panel, 2 reyka, 3 laminat, 4 plitka, 5 súwret (esik)
uniform vec2 uCell;    // panel / taxta (uzın, en) / plitka ólshemi, m
uniform vec2 uTexM;    // tekstura neshe metrdi qaplaydı
uniform int uOrient;
uniform int uPat;      // 0 birdey, 1 kitap, 2 aralas
uniform int uJoint;    // 0 joq, 1 jińishke sızıq, 2 profil
uniform vec3 uJCol;
uniform float uJW;     // birikpe eni, m
uniform vec3 uSlat;    // reyka eni, aralıq, dóńgelek(1)/tegis(0)
uniform vec3 uColor;
uniform int uHasTex;
uniform vec4 uCrop;
uniform sampler2D uTex;
uniform sampler2D uShade;
uniform float uLight;
uniform float uBright;
uniform float uSplit;
uniform int uKind;     // 0 diywal, 1 pol, 2 potolok, 3 esik, 4 perde
uniform vec4 uTrim;    // plintus biyikligi, karniz biyikligi (m), molding sanı, LED (diywal ústi)
uniform vec3 uPlC;
uniform vec3 uCoC;
uniform vec3 uMoC;
uniform vec4 uMold[16];  // molding ramkaları, m: x0, y0, x1, y1 (y polden)
uniform vec4 uCeil;    // spot aralıǵı (0 joq), eki qabat eni (0 joq), LED, -
uniform vec4 uCurt;    // búrme eni, kóriniwi (opacity), tyul (1) / perde (0), -
uniform sampler2D uPhoto;
out vec4 o;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float inq(vec2 uv, vec2 fw){ vec2 d = min(uv, 1.0 - uv) / max(fw, vec2(1e-7)); return clamp(min(d.x, d.y) + 0.5, 0.0, 1.0); }
// coverage of a line of half width hw at distance d, pixel footprint fw (all in m)
float ln(float d, float hw, float fw){ float h = max(hw, 0.5 * fw); return (1.0 - smoothstep(h - 0.5 * fw, h + 0.5 * fw, d)) * min(1.0, hw * 2.0 / max(fw, 1e-7) + 0.35); }
// coverage of the band y < h, pixel footprint fw
float below(float y, float h, float fw){ return 1.0 - smoothstep(h - 0.5 * fw, h + 0.5 * fw, y); }
const vec3 WARM = vec3(1.0, 0.78, 0.52);

vec3 tex(vec2 tm, vec2 gx, vec2 gy){
  if (uHasTex == 0) return uColor;
  return lin(textureGrad(uTex, tm / uTexM, gx / uTexM, gy / uTexM).rgb) * uColor;
}

void main(){
  vec3 q = uHi * vec3(vPx, 1.0);
  vec2 uv = q.xy / q.z;
  float a = q.z > 0.0 ? inq(uv, fwidth(uv)) : 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uNH) break;
    vec3 h = uHole[i] * vec3(vPx, 1.0);
    vec2 hu = h.xy / h.z;
    vec2 hf = fwidth(hu);
    if (h.z > 0.0) a *= 1.0 - inq(hu, hf);
  }
  if (vPx.x < uSplit) a = 0.0;

  // y is measured from the bottom edge: panels are put up from the floor, a cut strip stays at the top
  vec2 s = vec2(uv.x, 1.0 - uv.y) * uSize;
  vec2 p = (uOrient == 1 ? s.yx : s) + uOff;
  vec2 gx = dFdx(p), gy = dFdy(p);
  vec2 fw = abs(gx) + abs(gy);
  vec2 fs = abs(dFdx(s)) + abs(dFdy(s));
  float fm = max(fs.x, fs.y);
  vec3 c;
  vec3 em = vec3(0.0);   // light of lamps: added after the photo's lighting

  if (uLay == 6) {
    // perde / tyul: vertical folds
    // folds of uneven width: broad rounded crests, narrow dark valleys
    float ph = 6.28318 * s.x / uCurt.x;
    ph += 1.1 * sin(ph * 0.31 + 1.3) + 0.5 * sin(ph * 0.83 + 4.1) + 0.25 * sin(ph * 2.1 + 0.7);
    float f = 0.5 + 0.5 * sin(ph);
    float fade = 1.0 - smoothstep(0.15, 0.5, fm / uCurt.x);   // far away the folds blur together
    float pr = uCurt.z > 0.5 ? 0.84 + 0.2 * mix(0.6, f, fade) : 0.55 + 0.5 * mix(0.6, pow(f, 0.55), fade);
    pr *= 1.0 - 0.12 * below(uSize.y - s.y, 0.06, fs.y);          // gathered heading
    pr *= 1.0 - 0.25 * ln(abs(s.y - 0.06), 0.002, fs.y);           // hem
    pr *= 0.86 + 0.14 * smoothstep(0.0, 0.05, min(s.x, uSize.x - s.x));
    c = uColor * pr;
  } else if (uLay == 5) {
    vec2 t = uCrop.xy + clamp(uv, 0.0, 1.0) * uCrop.zw;
    c = lin(texture(uTex, t).rgb);
  } else if (uLay == 1 || uLay == 4) {
    vec2 cell = floor(p / uCell);
    vec2 f = p - cell * uCell;
    vec2 tp = f;
    if (uLay == 4) {
      vec2 r = vec2(hash(cell + 0.31), hash(cell.yx + 7.7));
      tp = r * max(uTexM - uCell, vec2(0.0)) + f;
      if (hash(cell + 3.3) > 0.5) tp = uTexM - tp;
    } else if (uPat == 1) {
      if (mod(cell.x, 2.0) >= 1.0) tp.x = uCell.x - tp.x;
      if (mod(cell.y, 2.0) >= 1.0) tp.y = uCell.y - tp.y;
    } else if (uPat == 2) {
      if (hash(cell + 0.37) > 0.5) tp.x = uCell.x - tp.x;
      if (hash(cell + 5.13) > 0.5) tp.y = uCell.y - tp.y;
    }
    c = tex(tp, gx, gy);
    if (uLay == 4) c *= 0.96 + 0.08 * hash(cell + 9.1);
    vec2 d = min(f, uCell - f);
    if (uJoint == 1) {
      float l = max(ln(d.x, uJW * 0.5, fw.x), ln(d.y, uJW * 0.5, fw.y));
      c = mix(c, c * 0.3, l * 0.75);
    } else if (uJoint == 2) {
      float lx = ln(d.x, uJW * 0.5, fw.x), ly = ln(d.y, uJW * 0.5, fw.y);
      float k = clamp(min(d.x, d.y) / max(uJW * 0.5, 1e-5), 0.0, 1.0);
      vec3 jc = uJCol * (1.12 - 0.35 * k * k);
      c = mix(c, jc, max(lx, ly));
    } else if (uJoint == 3) {   // plitka shovı
      float l = max(ln(d.x, uJW * 0.5, fw.x), ln(d.y, uJW * 0.5, fw.y));
      c = mix(c, uJCol, l);
    }
  } else if (uLay == 2) {
    float P = uSlat.x + uSlat.y;
    float k = floor(p.x / P);
    float x = p.x - k * P;
    vec2 tp = vec2(p.x, p.y + hash(vec2(k, 2.7)) * uTexM.y);
    vec3 base = tex(tp, gx, gy);
    float t = clamp((x - uSlat.y) / uSlat.x, 0.0, 1.0);
    float sh;
    if (uSlat.z > 0.5) { float n = 2.0 * t - 1.0; sh = 0.62 + 0.45 * sqrt(max(0.0, 1.0 - n * n)) - 0.12 * n; }
    else sh = 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.06, t)) - 0.12 * smoothstep(0.94, 1.0, t);
    float gd = min(abs(x - uSlat.y * 0.5), P - x + uSlat.y * 0.5);
    float g = ln(gd, uSlat.y * 0.5, fw.x);
    c = mix(base * sh, base * 0.12, g);
    float avg = (uSlat.x * 0.9 + uSlat.y * 0.12) / P;
    c = mix(c, base * avg, smoothstep(0.35, 0.9, fw.x / P));
  } else if (uLay == 3) {
    float L = uCell.x, Wd = uCell.y;
    float row = floor(p.y / Wd);
    float px = p.x + hash(vec2(row, 7.1)) * L;
    float col = floor(px / L);
    float al = px - col * L, ac = p.y - row * Wd;
    vec2 r = vec2(hash(vec2(col, row) + 0.5), hash(vec2(row, col) + 3.3));
    vec2 tp = vec2(r.x * max(uTexM.x - Wd, 0.0) + ac, r.y * max(uTexM.y - L, 0.0) + al);
    c = tex(tp, gx.yx, gy.yx) * (0.9 + 0.2 * hash(vec2(col, row) + 1.7));
    float l = max(ln(min(al, L - al), 0.0007, fw.x), ln(min(ac, Wd - ac), 0.0007, fw.y));
    c = mix(c, c * 0.35, l * 0.8);
  } else {
    // flat: a texture is mirrored at its edges, so no seam shows where it repeats
    vec2 tp = p;
    if (uHasTex == 1) { vec2 k = mod(floor(p / uTexM), 2.0); vec2 f = p - floor(p / uTexM) * uTexM; tp = mix(f, uTexM - f, k); }
    c = uHasTex == 1 ? tex(tp, gx, gy) : uColor;
  }

  float W = uSize.x, H = uSize.y;
  if (uKind == 0) {
    // moldings: raised frames
    for (int i = 0; i < 16; i++) {
      if (float(i) >= uTrim.z) break;
      vec4 r = uMold[i];
      vec2 ce = (r.xy + r.zw) * 0.5, hs = (r.zw - r.xy) * 0.5;
      vec2 qd = abs(s - ce) - hs;
      float sd = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0);
      float mw = 0.03;
      float cov = ln(abs(sd), mw * 0.5, fm);
      if (cov > 0.0) {
        float t = clamp(sd / mw + 0.5, 0.0, 1.0);
        float pr = 0.78 + 0.34 * sin(3.14159 * t) - 0.12 * smoothstep(0.9, 1.0, t);
        c = mix(c, uMoC * pr, cov);
      }
      c *= 1.0 - 0.14 * ln(abs(sd - 0.019), 0.003, fm);   // thin shadow outside the frame
    }
    // plinth
    if (uTrim.x > 0.0) {
      float y = s.y, h = uTrim.x, t = clamp(y / h, 0.0, 1.0);
      float pr = mix(0.92, 1.06, smoothstep(0.72, 0.82, t)) * (1.0 - 0.22 * smoothstep(0.95, 1.0, t)) * (1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.05, t)));
      c *= 1.0 - 0.2 * exp(-max(y - h, 0.0) / 0.012) * step(h, y);
      c = mix(c, uPlC * pr, below(y, h, fs.y));
    }
    // cornice under the ceiling
    if (uTrim.y > 0.0) {
      float y = H - s.y, h = uTrim.y, t = clamp(y / h, 0.0, 1.0);
      float pr = t < 0.12 ? 0.98 : t < 0.66 ? mix(0.7, 0.97, (t - 0.12) / 0.54) : 1.05 - 0.9 * (t - 0.83) * (t - 0.83);
      pr *= 1.0 - 0.3 * smoothstep(0.96, 1.0, t);
      c *= 1.0 - 0.22 * exp(-max(y - h, 0.0) / 0.02) * step(h, y);
      c = mix(c, uCoC * pr, below(y, h, fs.y));
    }
  }
  float spot = 0.0;
  if (uKind == 2) {
    float dE = min(min(s.x, W - s.x), min(s.y, H - s.y));
    float e = uCeil.y;
    if (e > 0.0) {
      // two levels: a lowered box around the edges, the middle higher with hidden LED light
      float di = dE - e;
      c *= 1.0 - 0.5 * ln(abs(di), 0.005, fm);
      if (di > 0.0) {
        if (uCeil.z > 0.5) em += WARM * 0.5 * exp(-di / 0.22);
        else c *= 1.0 - 0.14 * exp(-di / 0.06);
      }
    } else if (uCeil.z > 0.5) em += WARM * 0.35 * exp(-dE / 0.25);
    if (uCeil.x > 0.0) {
      float sp = uCeil.x, d;
      if (e > 0.0) {
        // spots along the middle of the lowered box
        vec2 lo = vec2(e * 0.5), hi = vec2(W, H) - e * 0.5;
        vec2 L = max(hi - lo, vec2(0.01));
        vec2 n = max(vec2(1.0), floor(L / sp + 0.5)), st = L / n;
        vec2 k = clamp(floor((s - lo) / st + 0.5), vec2(0.0), n) * st + lo;
        d = min(min(length(s - vec2(k.x, lo.y)), length(s - vec2(k.x, hi.y))), min(length(s - vec2(lo.x, k.y)), length(s - vec2(hi.x, k.y))));
      } else {
        vec2 n = max(vec2(1.0), floor(vec2(W, H) / sp + 0.5)), ce = vec2(W, H) / n;
        vec2 k = clamp(floor(s / ce), vec2(0.0), n - 1.0);
        d = length(s - (k + 0.5) * ce);
      }
      float r = 0.04;
      spot = below(d, r, fm);
      float ring = below(d, r + 0.012, fm) - spot;
      c = mix(c, vec3(0.62), ring);
      c *= 1.0 - spot;
      em += WARM * (0.09 * exp(-d / 0.09) * (1.0 - spot));
    }
  }

  float sh = texture(uShade, vPx / uImg).r * 3.0;
  float lit = mix(1.0, sh, uLight) * uBright;
  if (uLay == 6) {
    // fabric lets light through: brighter in front of the window
    vec3 bk = lin(texture(uPhoto, vPx / uImg).rgb);
    float lb = dot(bk, vec3(0.2126, 0.7152, 0.0722));
    c = uCurt.z > 0.5 ? c * (0.28 + 1.2 * lb) : c * lit + c * 0.2 * lb;
    a *= uCurt.y;
  } else c *= lit;
  if (uKind == 0 && uTrim.w > 0.0) em += WARM * 0.22 * exp(-(H - s.y) / 0.32);
  float eb = clamp(uBright, 0.6, 1.2);
  c += em * eb + vec3(1.0, 0.93, 0.82) * 2.6 * spot;
  // soft shoulder: bright light on a white panel does not burn out to flat white
  vec3 k = max(c - 0.7, 0.0);
  c = min(c, vec3(0.7)) + k / (1.0 + k / 0.34);
  if (a <= 0.002) discard;
  o = vec4(pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)), a);
}`;

  function create(canvas) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
    if (!gl) return null;
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const maxAniso = aniso ? Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;

    function prog(fs) {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
        const s = gl.createShader(t);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      });
      gl.bindAttribLocation(p, 0, 'aPos');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, '');
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    }
    const P0 = prog(FS_PHOTO), P1 = prog(FS);
    const buf = gl.createBuffer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    function mkTex(src, opts) {
      opts = opts || {};
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const wrap = opts.clamp ? gl.CLAMP_TO_EDGE : gl.REPEAT;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      if (maxAniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
      return t;
    }

    let photo = null, imgW = 1, imgH = 1;
    const one = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, one);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

    function shadeTex(old, data, w, h) {
      const t = old || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    const Z4 = [0, 0, 0, 0], ONE3 = [1, 1, 1];
    const colMajor = m => new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);

    function rect(x0, y0, x1, y1) {
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1]), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // items: [{pts, holes, lay:{...uniforms}, tex, shade, light, bright}]
    function draw(items, split) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.1, 0.1, 0.1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!photo) return;
      gl.bindVertexArray(vao);
      gl.disable(gl.BLEND);
      gl.useProgram(P0.p);
      gl.uniform2f(P0.u.uImg, imgW, imgH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, photo);
      gl.uniform1i(P0.u.uPhoto, 0);
      rect(0, 0, imgW, imgH);

      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(P1.p);
      const u = P1.u;
      gl.uniform2f(u.uImg, imgW, imgH);
      gl.uniform1f(u.uSplit, split || -1e9);
      gl.uniform1i(u.uTex, 0);
      gl.uniform1i(u.uShade, 1);
      gl.uniform1i(u.uPhoto, 2);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, photo);
      const mold = new Float32Array(64);
      for (const it of items) {
        if (!isConvex(it.pts)) continue;
        gl.uniformMatrix3fv(u.uHi, false, colMajor(quadInverse(it.pts)));
        const holes = it.holes.filter(isConvex).slice(0, 8);
        gl.uniform1i(u.uNH, holes.length);
        if (holes.length) {
          const arr = new Float32Array(72);
          holes.forEach((h, i) => arr.set(colMajor(quadInverse(h)), i * 9));
          gl.uniformMatrix3fv(u.uHole, false, arr);
        }
        const L = it.lay;
        gl.uniform2f(u.uSize, it.size[0], it.size[1]);
        gl.uniform2f(u.uOff, L.off[0], L.off[1]);
        gl.uniform1i(u.uLay, L.lay);
        gl.uniform2f(u.uCell, L.cell[0], L.cell[1]);
        gl.uniform2f(u.uTexM, L.texM[0], L.texM[1]);
        gl.uniform1i(u.uOrient, L.orient);
        gl.uniform1i(u.uPat, L.pat);
        gl.uniform1i(u.uJoint, L.joint);
        gl.uniform3fv(u.uJCol, L.jcol);
        gl.uniform1f(u.uJW, L.jw);
        gl.uniform3fv(u.uSlat, L.slat);
        gl.uniform3fv(u.uColor, L.color);
        gl.uniform1i(u.uHasTex, it.tex ? 1 : 0);
        gl.uniform4fv(u.uCrop, L.crop);
        gl.uniform1f(u.uLight, it.light);
        gl.uniform1f(u.uBright, it.bright);
        gl.uniform1i(u.uKind, L.kind || 0);
        gl.uniform4fv(u.uTrim, L.trim || Z4);
        gl.uniform3fv(u.uPlC, L.plc || ONE3);
        gl.uniform3fv(u.uCoC, L.coc || ONE3);
        gl.uniform3fv(u.uMoC, L.moc || ONE3);
        if (L.mold && L.mold.length) {
          mold.fill(0);
          L.mold.slice(0, 16).forEach((r, i) => mold.set(r, i * 4));
          gl.uniform4fv(u.uMold, mold);
        }
        gl.uniform4fv(u.uCeil, L.ceil || Z4);
        gl.uniform4fv(u.uCurt, L.curt || Z4);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, it.tex || one);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, it.shade || one);
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        it.pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
        x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1);
        x1 = Math.min(imgW, Math.ceil(x1) + 1); y1 = Math.min(imgH, Math.ceil(y1) + 1);
        if (x1 > x0 && y1 > y0) rect(x0, y0, x1, y1);
      }
    }

    return {
      gl,
      setPhoto(src, w, h) {
        if (photo) gl.deleteTexture(photo);
        photo = mkTex(src, { clamp: true });
        imgW = w; imgH = h;
      },
      texture: (src, opts) => mkTex(src, opts),
      free: t => t && gl.deleteTexture(t),
      shadeTex,
      draw,
    };
  }

  window.NeoGL = { create, sq2quad, inv3, app3, quadInverse, isConvex, aspectOf, shadeMap };
})();
