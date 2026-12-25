/* NEO Studio — 3D bólme (three.js r128): diywallar, ayna hám esik, panel, reyka, stik, mebel, ólshemler, kórinisler. */
(() => {
  'use strict';
  const M = window.NeoModel;
  const T3 = window.THREE;
  if (!T3) return;
  const V3 = (x, y, z) => new T3.Vector3(x, y, z);

  /* ---------------- diywal koordinatası ----------------
     u — bólme ishinen diywalǵa qaraǵanda shep múyeshten, v — joqarıǵa, n — bólmege qaray */
  function frame(room, w) {
    const L = +room.dims.L, W = room.zone === 'devor' ? 0 : +room.dims.W;
    switch (w) {
      case 'back': return { o: V3(-L / 2, 0, -W / 2), u: V3(1, 0, 0), n: V3(0, 0, 1), len: L };
      case 'front': return { o: V3(L / 2, 0, W / 2), u: V3(-1, 0, 0), n: V3(0, 0, -1), len: L };
      case 'left': return { o: V3(-L / 2, 0, W / 2), u: V3(0, 0, -1), n: V3(1, 0, 0), len: W };
      default: return { o: V3(L / 2, 0, -W / 2), u: V3(0, 0, 1), n: V3(-1, 0, 0), len: W };
    }
  }
  const wallPoint = (f, u, n, y = 0) => f.o.clone().addScaledVector(f.u, u).addScaledVector(f.n, n).setY(y);
  const faceRot = (v) => Math.atan2(v.x, v.z); // jergilikli +z → v baǵdarı

  /* ---------------- materiallar ---------------- */
  // súwretti júklew: qáte bolsa (503 h.t.b.) 3 ret qaytadan, keshti aylanıp ótip
  function loadImg(url, tries = 4) {
    return new Promise((res) => {
      let n = 0;
      const go = () => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => res(img);
        img.onerror = () => { if (++n >= tries) return res(null); setTimeout(go, 500 * n * n); };
        img.src = n ? url + (url.includes('?') ? '&' : '?') + 'r=' + n + Date.now().toString(36) : url;
      };
      go();
    });
  }
  const std = (color, rough = 0.8, metal = 0, extra) => new T3.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal, envMapIntensity: metal > 0.5 ? 0.9 : 0.22 }, extra || {}));

  function textCanvas(text, opt = {}) {
    const fs = opt.size || 64;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    ctx.font = `700 ${fs}px Manrope, system-ui, sans-serif`;
    const w = Math.ceil(ctx.measureText(text).width) + fs;
    c.width = w; c.height = Math.ceil(fs * 1.6);
    ctx.font = `700 ${fs}px Manrope, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (opt.bg) { ctx.fillStyle = opt.bg; const r = c.height / 2; ctx.beginPath(); ctx.moveTo(r, 0); ctx.arcTo(w, 0, w, c.height, r); ctx.arcTo(w, c.height, 0, c.height, r); ctx.arcTo(0, c.height, 0, 0, r); ctx.arcTo(0, 0, w, 0, r); ctx.fill(); }
    ctx.fillStyle = opt.color || '#8a6a3d';
    ctx.fillText(text, w / 2, c.height / 2 + 2);
    return c;
  }

  class Engine {
    constructor(host, opts = {}) {
      this.host = host;
      this.opts = opts;
      this.view = 'over';
      this.light = 'day';
      this.showFurn = true;
      this.showStik = true;
      this.texCache = {};
      this.dirty = true;
      this.alive = true;
      const r = (this.renderer = new T3.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }));
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.outputEncoding = T3.sRGBEncoding;
      r.toneMapping = T3.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.0;
      r.shadowMap.enabled = true;
      r.shadowMap.type = T3.PCFSoftShadowMap;
      r.setClearColor(0x000000, 0);
      host.appendChild(r.domElement);
      r.domElement.className = 'gl';
      // telefonda yad jetispese WebGL toqtaydı — xabar beremiz, qaytsa qayta sızamız
      r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; if (this.opts.onLost) this.opts.onLost(true); });
      r.domElement.addEventListener('webglcontextrestored', () => { this.lost = false; this.dirty = true; this.miniDirty = true; if (this.opts.onLost) this.opts.onLost(false); });
      this.maxAniso = Math.min(8, r.capabilities.getMaxAnisotropy());

      const sc = (this.scene = new T3.Scene());
      try {
        const pm = new T3.PMREMGenerator(r);
        this.envTex = pm.fromScene(new T3.RoomEnvironment(), 0.04).texture;
        sc.environment = this.envTex;
        pm.dispose();
      } catch (e) { /* env joq bolsa da isleydi */ }
      this.cam = new T3.PerspectiveCamera(38, 1, 0.05, 400);
      this.ctl = new T3.OrbitControls(this.cam, r.domElement);
      this.ctl.enableDamping = true;
      this.ctl.dampingFactor = 0.09;
      this.ctl.screenSpacePanning = true;
      this.ctl.addEventListener('change', () => (this.dirty = true));

      this.hemi = new T3.HemisphereLight(0xfff8ef, 0xcdbfae, 0.35);
      sc.add(this.hemi);
      this.sun = new T3.DirectionalLight(0xfff1dc, 1.6);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      this.sun.shadow.bias = -0.0004;
      this.sun.shadow.normalBias = 0.025;
      sc.add(this.sun, this.sun.target);
      this.fill = new T3.PointLight(0xfff4e6, 0.25, 0, 2);
      sc.add(this.fill);
      this.root = new T3.Group();
      sc.add(this.root);

      // tańlaw: diywaldı basıw — dekor; mebeldi basıw — tańlaw, súyrep orın almastırıw
      this.ray = new T3.Raycaster();
      this.keys = new Set();
      this.fobjs = [];
      this.items = [];
      let down = null;
      const el = r.domElement;
      el.style.touchAction = 'none';
      // host-qa capture: OrbitControls-tan aldın isleydi, mebel súyrelse kamera qozǵalmaydı
      host.addEventListener('pointerdown', (e) => {
        if (e.target !== el || (e.button !== undefined && e.button > 0)) return;
        down = { x: e.clientX, y: e.clientY, t: Date.now() };
        if (this.view === '360' || this.room == null) return;
        const h = this.hitFurn(e);
        if (!h) return;
        const o = this.fobjs[h.i];
        const p = this.planeAt(e, h.point.y);
        if (!o || !p) return;
        this.drag = { i: h.i, sx: e.clientX, sy: e.clientY, y: h.point.y, ox: o.position.x - p.x, oz: o.position.z - p.z, moved: false, id: e.pointerId };
        this.ctl.enabled = false;
        try { el.setPointerCapture(e.pointerId); } catch (er) { /* */ }
        if (this.sel !== h.i) this.selectFurn(h.i);
      }, true);
      el.addEventListener('pointermove', (e) => { if (this.drag && e.pointerId === this.drag.id) this.dragMove(e); });
      const endDrag = (e) => {
        const d = this.drag;
        this.drag = null;
        this.ctl.enabled = true;
        try { el.releasePointerCapture(e.pointerId); } catch (er) { /* */ }
        if (d.moved) this.furnChanged();
        down = null;
      };
      el.addEventListener('pointercancel', (e) => { if (this.drag) endDrag(e); });
      el.addEventListener('pointerup', (e) => {
        if (this.drag) { endDrag(e); return; }
        if (!down) return;
        const d = Math.hypot(e.clientX - down.x, e.clientY - down.y);
        down = null;
        if (d > 6 || this.view === '360') return;
        if (this.sel != null) this.selectFurn(null);
        if (this.view === 'in' && this.floorMesh) { // poldı basıw — sol jerge barıw
          this.ray.setFromCamera(this.ndc(e), this.cam);
          const fh = this.ray.intersectObject(this.floorMesh);
          const wh = this.ray.intersectObjects(this.pickables, true);
          if (fh.length && (!wh.length || wh[0].distance > fh[0].distance)) { this.walkTo(fh[0].point.x, fh[0].point.z); return; }
        }
        this.pick(e);
      });
      // W A S D / strelkalar — ishinen júriw
      this.onKey = (e) => {
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
        const k = (e.key || '').toLowerCase();
        if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'ц', 'ф', 'ы', 'в'].includes(k)) return;
        if (e.type === 'keyup') { this.keys.delete(k); return; }
        if (this.view !== 'in' || !this.host.isConnected) return;
        e.preventDefault();
        this.keys.add(k);
      };
      this.onBlur = () => this.keys.clear();
      window.addEventListener('keydown', this.onKey);
      window.addEventListener('keyup', this.onKey);
      window.addEventListener('blur', this.onBlur);
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(host);
      this.resize();
      let last = performance.now();
      const loop = () => {
        if (!this.alive) return;
        requestAnimationFrame(loop);
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (this.paused || this.lost) return;
        if (this.view === 'in' && (this.walk || this.keys.size)) this.walkStep(dt);
        const moved = this.ctl.update();
        if (moved && this.view === 'in') this.miniDirty = true;
        if (this.miniDirty) this.drawMini();
        if (this.pulse) { const k = (Date.now() - this.pulse.t0) / 1000; this.pulse.mat.opacity = k < 1.2 ? 0.1 + 0.18 * Math.abs(Math.sin(k * Math.PI * 1.6)) : 0.12; this.dirty = true; }
        if (moved || this.dirty) { this.updateWalls(); r.render(sc, this.cam); this.dirty = false; }
      };
      loop();
    }

    resize() {
      const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
      this.renderer.setSize(w, h, false);
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
      if (this.house) this.sizeLabels();
      this.dirty = true;
    }

    dispose() {
      this.alive = false;
      this.ro.disconnect();
      window.removeEventListener('keydown', this.onKey);
      window.removeEventListener('keyup', this.onKey);
      window.removeEventListener('blur', this.onBlur);
      this.clear();
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }

    /* ---------------- teksturalar ---------------- */
    tex(url, opts = {}) {
      const key = url + (opts.floor ? '#f' : '');
      if (this.texCache[key]) return this.texCache[key];
      // GitHub Pages geyde 503 qaytaradı — 3 ret qaytadan urınamız, sátsizlik keshte qalmaydı
      const p = loadImg(url).then((img) => {
        if (!img) { delete this.texCache[key]; return null; }
        const t = new T3.Texture(img);
        t.needsUpdate = true;
        t.encoding = T3.sRGBEncoding;
        t.wrapS = t.wrapT = T3.RepeatWrapping;
        t.anisotropy = this.maxAniso;
        return t;
      });
      this.texCache[key] = p;
      return p;
    }

    floorTex(kind) {
      const key = 'floor:' + kind;
      if (this.texCache[key]) return this.texCache[key];
      const src = { oak: 'tex/wood-natural-oak.jpg', light: 'tex/wood-white-oak.jpg', herring: 'tex/wood-teak.jpg', dark: 'tex/wood-grey-oak.jpg' }[kind] || 'tex/wood-natural-oak.jpg';
      const p = loadImg(src).then((img) => new Promise((res) => {
        if (!img) { delete this.texCache[key]; return res(null); }
        {
          // parket: 2.4 × 2.4 m, taqtay 0.2 × 1.2 m, araları jıljıǵan
          const S = 1536, c = document.createElement('canvas');
          c.width = c.height = S;
          const x = c.getContext('2d');
          const px = S / 2.4, pw = 0.2 * px, pl = 1.2 * px;
          let seed = 7;
          const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
          for (let i = 0; i < 12; i++) {
            const off = (i % 3) * pl / 3 + rnd() * 40;
            for (let j = -1; j < 3; j++) {
              const y0 = j * pl + off;
              const sx = rnd() * (img.width - pw * img.width / (1.22 * px)), sy = rnd() * img.height * 0.5;
              x.save();
              x.beginPath(); x.rect(i * pw, y0, pw, pl); x.clip();
              x.filter = `brightness(${0.93 + rnd() * 0.1}) saturate(1.05)`;
              x.drawImage(img, sx, sy, img.width * 0.2 / 1.22, img.height * 1.2 / 2.8, i * pw, y0, pw, pl);
              x.restore();
              x.fillStyle = 'rgba(40,25,15,.35)';
              x.fillRect(i * pw, y0, pw, 2);
            }
            x.fillStyle = 'rgba(40,25,15,.3)';
            x.fillRect(i * pw, 0, 1.5, S);
          }
          const t = new T3.CanvasTexture(c);
          t.encoding = T3.sRGBEncoding;
          t.wrapS = t.wrapT = T3.RepeatWrapping;
          t.anisotropy = this.maxAniso;
          res(t);
        }
      }));
      this.texCache[key] = p;
      return p;
    }

    /* ---------------- tazalaw ---------------- */
    clear() {
      this.root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map && m.map.isCanvasTexture && !m.map.shared) m.map.dispose(); m.dispose(); });
      });
      this.root.clear();
      this.walls = {};
      this.pickables = [];
      this.lampMesh = null;
      this.pulse = null;
      if (this.selBox) { this.scene.remove(this.selBox); this.selBox.geometry.dispose(); this.selBox = null; }
      this.sel = null;
      this.fobjs = [];
    }

    /* ---------------- bólmeni qurıw ---------------- */
    async setRoom(room, vi, style, keepCam) {
      const token = (this.token = (this.token || 0) + 1);
      const V = room.variants[vi] || room.variants[0];
      const ids = new Set();
      Object.values(V.walls).forEach((w) => (w.segs || []).forEach((s) => s.p && ids.add(s.p)));
      const S = M.STYLES[style] || M.STYLES.modern;
      const texs = {};
      await Promise.all([...ids].map(async (id) => { const P = M.panel(id); if (P) texs[id] = await this.tex(P.tex); }));
      const floor = await this.floorTex(S.floor);
      if (token !== this.token) return; // jańası baslandı
      if (this.house) this.leaveHouse();
      const sameDims = this.room && this.room.dims.L === room.dims.L && this.room.dims.W === room.dims.W && this.room.dims.H === room.dims.H && this.room.zone === room.zone && this.room.accent === room.accent;
      this.clear();
      this.room = JSON.parse(JSON.stringify(room));
      this.vi = vi;
      this.style = style;
      this.S = S;
      this.build(room, V, texs, floor, S);
      if (!keepCam || !sameDims) this.setView(this.view, true);
      this.applyLight();
      this.dirty = true;
      if (this.opts.onBuilt) this.opts.onBuilt();
    }

    /* ---------------- pútkil úy: barlıq bólmeler bir planda (diywallar kesilgen «qorshaw» kórinis) ---------------- */
    houseLayout(rooms) {
      const G = 0.24; // eki diywaldıń qalıńlıǵı
      const list = [];
      rooms.forEach((r, i) => { if (r && r.zone !== 'devor' && r.dims) list.push({ i, L: +r.dims.L, W: +r.dims.W }); });
      if (!list.length) return { list: [], X: 0, Z: 0 };
      const area = list.reduce((a, x) => a + (x.L + G) * (x.W + G), 0);
      const rowMax = Math.max(Math.max(...list.map((x) => x.L)), Math.sqrt(area) * 1.3);
      const out = [];
      let x = 0, z = 0, rowD = 0;
      list.forEach((r) => {
        if (x > 0 && x + r.L > rowMax + 0.01) { x = 0; z += rowD + G; rowD = 0; }
        out.push({ i: r.i, x: x + r.L / 2, z: z + r.W / 2, L: r.L, W: r.W });
        x += r.L + G;
        rowD = Math.max(rowD, r.W);
      });
      const X = Math.max(...out.map((o) => o.x + o.L / 2)), Z = Math.max(...out.map((o) => o.z + o.W / 2));
      out.forEach((o) => { o.x -= X / 2; o.z -= Z / 2; });
      return { list: out, X, Z };
    }

    async setHouse(rooms, vi, style) {
      const token = (this.token = (this.token || 0) + 1);
      const S = M.STYLES[style] || M.STYLES.modern;
      const lay = this.houseLayout(rooms);
      if (!lay.list.length) return;
      const ids = new Set();
      lay.list.forEach((o) => { const r = rooms[o.i], V = r.variants[vi] || r.variants[0]; Object.values(V.walls).forEach((w) => (w.segs || []).forEach((sg) => sg.p && ids.add(sg.p))); });
      const texs = {};
      await Promise.all([...ids].map(async (id) => { const P = M.panel(id); if (P) texs[id] = await this.tex(P.tex); }));
      const floor = await this.floorTex(S.floor);
      if (token !== this.token) return;
      if (this.sel != null) this.selectFurn(null);
      this.clear();
      this.hl = null; this.pulse = null;
      const main = this.root;
      const cut = Math.max(1.6, Math.min(2.1, Math.min(...lay.list.map((o) => +rooms[o.i].dims.H)) - 0.6));
      const hw = [], floors = [], labels = [];
      lay.list.forEach((o) => {
        const room = rooms[o.i], V = room.variants[vi] || room.variants[0];
        const sub = new T3.Group();
        sub.position.set(o.x, 0, o.z);
        sub.userData.ri = o.i;
        main.add(sub);
        this.root = sub;
        this.walls = {};
        try { this.build(room, V, texs, floor, S); } catch (e) { console.warn(e); }
        Object.values(this.walls).forEach((g) => hw.push({ g, f: g.userData.f, off: sub.position.clone() }));
        [this.dims, this.dimsT, this.ceiling, this.lampMesh].forEach((x) => { if (x) x.visible = false; });
        if (this.floorMesh) { this.floorMesh.userData.ri = o.i; floors.push(this.floorMesh); }
        // bólme atı hám maydanı
        const c = textCanvas(room.name + ' · ' + fmtA(o.L * o.W), { size: 52, color: '#3a2f27', bg: 'rgba(255,255,255,.9)' });
        const t = new T3.CanvasTexture(c);
        t.encoding = T3.sRGBEncoding;
        const sp = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false }));
        sp.userData.ar = c.width / c.height;
        sp.position.set(0, cut - 0.15, 0);
        sp.renderOrder = 20;
        labels.push(sp);
        sub.add(sp);
      });
      this.root = main;
      this.room = null; this.walls = {}; this.pickables = []; this.fobjs = []; this.items = [];
      this.floorMesh = null; this.ceiling = null; this.lampMesh = null; this.dims = null; this.dimsT = null; this.furn = null;
      this.vi = vi; this.style = style; this.S = S;
      this.house = { lay, hw, floors, labels, cut, H: Math.max(...lay.list.map((o) => +rooms[o.i].dims.H)) };
      this.renderer.clippingPlanes = [new T3.Plane(V3(0, -1, 0), cut)];
      // jarıq: pútkil úyge
      const R = Math.max(lay.X, lay.Z, 4);
      this.sun.position.set(R * 0.45, R * 1.5, R * 0.8);
      this.sun.target.position.set(0, 0, 0);
      const sc = this.sun.shadow.camera;
      sc.left = sc.bottom = -R * 0.85; sc.right = sc.top = R * 0.85; sc.near = 0.5; sc.far = R * 5;
      sc.updateProjectionMatrix();
      this.fill.position.set(0, 2.4, 0);
      this.hasWindow = true;
      this.view = 'house';
      this.setView('house', true);
      this.applyLight();
      this.dirty = true;
      if (this.opts.onBuilt) this.opts.onBuilt();
    }
    sizeLabels() {
      if (!this.house) return;
      const hh = this.snapH || this.host.clientHeight || 600;
      const px = this.noPad ? 26 : hh < 420 ? 13 : 19; // ekranda jazıw biyikligi
      const s = (px / hh) * 2 * Math.tan((this.cam.fov * Math.PI) / 360);
      this.house.labels.forEach((sp) => sp.scale.set(s * sp.userData.ar, s, 1));
    }
    leaveHouse() {
      this.house = null;
      this.renderer.clippingPlanes = [];
      if (this.view === 'house') this.view = 'over';
    }
    pickHouse(e) {
      this.ray.setFromCamera(this.ndc(e), this.cam);
      const h = this.ray.intersectObjects(this.house.floors, false);
      let ri = h.length ? h[0].object.userData.ri : null;
      if (ri == null) { // diywal ústin basqanda: eń jaqın bólme
        const g = new T3.Vector3();
        if (this.ray.ray.intersectPlane(new T3.Plane(V3(0, 1, 0), 0), g)) {
          let best = 0.6;
          this.house.lay.list.forEach((o) => { const d = Math.max(Math.abs(g.x - o.x) - o.L / 2, Math.abs(g.z - o.z) - o.W / 2, 0); if (d < best) { best = d; ri = o.i; } });
        }
      }
      if (ri != null && this.opts.onRoom) this.opts.onRoom(ri);
    }

    build(room, V, texs, floorTex, S) {
      const L = +room.dims.L, H = +room.dims.H;
      const solo = room.zone === 'devor';
      const W = solo ? 1.6 : +room.dims.W;
      const T = 0.12;
      const ops = M.openings(room);
      const root = this.root;

      // pol
      const fl = new T3.Mesh(new T3.PlaneGeometry(L, W), std(0xffffff, 0.62, 0, { map: null }));
      if (floorTex) { const t = floorTex.clone(); t.needsUpdate = true; t.repeat.set(L / 2.4, W / 2.4); fl.material.map = t; }
      else fl.material.color.set('#b08d68');
      fl.rotation.x = -Math.PI / 2;
      if (solo) fl.position.z = W / 2;
      fl.receiveShadow = true;
      root.add(fl);
      this.floorMesh = fl;
      // poldıń qalıńlıǵı (sırttan kórinedi)
      const slab = new T3.Mesh(new T3.BoxGeometry(L + 2 * T, 0.12, W + (solo ? T : 2 * T)), std('#e9e2d7', 0.95));
      slab.position.set(0, -0.061, solo ? (W - T) / 2 : 0);
      slab.receiveShadow = true;
      root.add(slab);

      // shift
      if (!solo) {
        const ce = new T3.Mesh(new T3.PlaneGeometry(L, W), std('#f7f5f1', 0.95));
        ce.rotation.x = Math.PI / 2;
        ce.position.y = H;
        root.add(ce);
        this.ceiling = ce;
      } else this.ceiling = null;

      const walls = M.wallsOf(room);
      walls.forEach((w) => {
        const f = frame(room, w);
        if (solo) f.o.z = 0;
        const g = new T3.Group();
        const m = new T3.Matrix4().makeBasis(f.u, V3(0, 1, 0), f.n);
        m.setPosition(f.o);
        g.matrixAutoUpdate = false;
        g.matrix.copy(m);
        g.userData = { wall: w, f };
        root.add(g);
        this.walls[w] = g;
        const spec = V.walls[w] || { segs: [{ f: 1, p: null }], paint: S.paint };
        const wo = ops[w] || [];
        this.buildWall(g, w, f, room, spec, wo, texs, H, T, S, V);
      });

      // shift karnizi hám LED
      if (!solo) {
        const corn = std('#fbfaf7', 0.9);
        walls.forEach((w) => {
          const g = this.walls[w], len = g.userData.f.len;
          const c = new T3.Mesh(new T3.BoxGeometry(len, 0.09, 0.09), corn);
          c.position.set(len / 2, H - 0.045, 0.045);
          g.add(c);
          const led = new T3.Mesh(new T3.BoxGeometry(len - 0.1, 0.015, 0.01), new T3.MeshBasicMaterial({ color: 0xffd9a0 }));
          led.position.set(len / 2, H - 0.1, 0.1);
          led.userData.led = true;
          g.add(led);
        });
        // shift shırası
        const lamp = new T3.Mesh(new T3.CylinderGeometry(0.28, 0.28, 0.04, 40), std('#ffffff', 0.4, 0, { emissive: '#fff2dc', emissiveIntensity: 0.6 }));
        lamp.position.set(0, H - 0.02, 0);
        lamp.userData.lamp = true;
        root.add(lamp);
        this.lampMesh = lamp;
      }

      // mebel: bólmede saqlanǵan dizim (room.fi) bolsa — sonnan, bolmasa zona úlgisinen jasaladı
      this.furn = new T3.Group();
      root.add(this.furn);
      this.fm = mats(S);
      this.mcache = new Map();
      this.items = [];
      this.fobjs = [];
      if (!solo) {
        if (Array.isArray(room.fi)) this.items = room.fi.map((x) => JSON.parse(JSON.stringify(x)));
        else if (room.showFurn !== false && L * W <= 100.5 && room.furn && room.furn !== 'none') {
          const tmp = new T3.Group();
          try { buildFurniture(tmp, room, S, ops, this.fm); } catch (e) { console.warn(e); }
          this.items = tmp.children.filter((o) => o.userData.fk).map(itemOf);
          disposeTree(tmp);
          if (this.opts.onFurn) this.opts.onFurn(this.items.map((x) => JSON.parse(JSON.stringify(x))), room.id);
        }
        this.items.forEach((it, i) => this.itemObj(it, i));
      }
      this.furn.visible = this.showFurn && room.showFurn !== false;

      // ólshemler
      this.dims = new T3.Group();
      root.add(this.dims);
      this.buildDims(L, W, H, solo);

      // jarıq ornı
      const winWall = room.win && room.win.wall !== 'none' && ops[room.win.wall] && ops[room.win.wall].length ? room.win.wall : null;
      const ff = winWall ? frame(room, winWall) : null;
      const R = Math.max(L, W, H);
      if (ff) {
        const c = wallPoint(ff, ff.len / 2, 0, H * 0.6);
        this.sun.position.copy(c).addScaledVector(ff.n, -R * 1.4).add(V3(0, R * 0.9, 0)).addScaledVector(ff.u, R * 0.35);
        this.sun.target.position.set(0, 0, 0).addScaledVector(ff.n, 0.1);
      } else {
        this.sun.position.set(R * 0.6, R * 1.6, R * 1.1);
        this.sun.target.position.set(0, 0, 0);
      }
      const sc = this.sun.shadow.camera;
      sc.left = sc.bottom = -R * 0.9; sc.right = sc.top = R * 0.9; sc.near = 0.5; sc.far = R * 5;
      sc.updateProjectionMatrix();
      this.fill.position.set(0, H * 0.85, 0);
      this.hasWindow = !!ff;
    }

    buildWall(g, w, f, room, spec, wo, texs, H, T, S, V) {
      const len = f.len;
      // diywal (tesikleri menen)
      const sh = new T3.Shape();
      sh.moveTo(-T, 0); sh.lineTo(len + T, 0); sh.lineTo(len + T, H + 0.001); sh.lineTo(-T, H + 0.001); sh.lineTo(-T, 0);
      wo.forEach((o) => {
        const p = new T3.Path();
        p.moveTo(o.u0, Math.max(o.v0, 0.0005)); p.lineTo(o.u0, o.v1); p.lineTo(o.u1, o.v1); p.lineTo(o.u1, Math.max(o.v0, 0.0005)); p.lineTo(o.u0, Math.max(o.v0, 0.0005));
        sh.holes.push(p);
      });
      const wg = new T3.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false });
      const wm = new T3.Mesh(wg, std(spec.paint || S.paint, 0.93));
      wm.position.z = -T;
      wm.castShadow = wm.receiveShadow = true;
      wm.userData = { wall: w, seg: -1 };
      g.add(wm);
      this.pickables.push(wm);
      // diywal ústi (sırttan kesik kórinedi)
      const capM = std('#d9d0c3', 0.95);
      const cap = new T3.Mesh(new T3.BoxGeometry(len + 2 * T, 0.005, T), capM);
      cap.position.set(len / 2, H + 0.003, -T / 2);
      g.add(cap);

      // panel bólekleri
      const srs = M.segRanges(room, w, spec);
      const stikCol = M.stikColor(V.stik);
      let maxT = 0;
      srs.forEach((sr, k) => {
        const P = sr.p && M.panel(sr.p);
        if (!P) return;
        const t = Math.max(0.005, (P.t || 5) / 1000);
        maxT = Math.max(maxT, t);
        const rects = freeRects(sr.a, sr.b, H, wo);
        const geo = rectGeo(rects, sr.a, P.w, P.h, t);
        const tx = texs[sr.p];
        const mat = std(tx ? '#ffffff' : P.color, P.rough != null ? P.rough : 0.7, P.metal || 0, { envMapIntensity: (P.metal > 0.5 ? 0.9 : P.rough < 0.4 ? 0.3 : 0.25) * (+P.env || 1) });
        if (tx) { mat.map = tx; tx.shared = true; }
        // relyef: reyka profili hám toqıma/shagren betleri súwretten
        if ((P.kind === 'reyka' || P.bump) && tx) { mat.bumpMap = tx; mat.bumpScale = P.kind === 'reyka' ? 0.012 : 0.005; }
        const pm = new T3.Mesh(geo, mat);
        pm.receiveShadow = true;
        pm.castShadow = false;
        pm.userData = { wall: w, seg: k };
        g.add(pm);
        this.pickables.push(pm);
        // panel qırları (qalıńlıǵı): bólektiń shetlerinde
        const edgeM = std(P.color, 0.8);
        [sr.a, sr.b].forEach((u, j) => {
          const ok = (j === 0 && (k === 0 || !srs[k - 1].p)) || (j === 1 && (k === srs.length - 1 || !srs[k + 1].p));
          if (!ok || u <= 0.001 || u >= len - 0.001) return;
          const e = new T3.Mesh(new T3.BoxGeometry(0.004, H, t), edgeM);
          e.position.set(u + (j ? -0.002 : 0.002), H / 2, t / 2);
          g.add(e);
        });
        // shegaralar: stik yamasa jińishke sızıq
        const joints = [];
        if (P.kind !== 'reyka') for (let u = sr.a + P.w; u < sr.b - 0.01; u += P.w) joints.push(u);
        if (k > 0 && srs[k - 1].p) joints.push(sr.a);
        const sm = stikCol ? std(stikCol, 0.32, 0.75) : new T3.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 });
        const sw = stikCol ? 0.01 : 0.0022, sd = stikCol ? 0.006 : 0.001;
        joints.forEach((u) => {
          vSpans(u, H, wo).forEach(([a, b]) => {
            const s = new T3.Mesh(new T3.BoxGeometry(sw, b - a, sd), sm);
            s.position.set(u, (a + b) / 2, t + sd / 2);
            s.userData.stik = !!stikCol;
            g.add(s);
          });
        });
        if (P.kind !== 'reyka') for (let v = P.h; v < H - 0.01; v += P.h) {
          hSpans(sr.a, sr.b, v, wo).forEach(([a, b]) => {
            const s = new T3.Mesh(new T3.BoxGeometry(b - a, sw, sd), sm);
            s.position.set((a + b) / 2, v, t + sd / 2);
            s.userData.stik = !!stikCol;
            g.add(s);
          });
        }
      });

      // plintus
      const skM = std(S.floor === 'dark' ? '#2e2a27' : '#f4f1ec', 0.6);
      hSpans(0, len, 0.03, wo).forEach(([a, b]) => {
        if (b - a < 0.02) return;
        const s = new T3.Mesh(new T3.BoxGeometry(b - a, 0.07, 0.014), skM);
        s.position.set((a + b) / 2, 0.035, maxT + 0.007);
        s.castShadow = false;
        s.receiveShadow = true;
        g.add(s);
      });

      // ayna hám esik
      wo.forEach((o) => (o.kind === 'window' ? this.buildWindow(g, o, T, H) : this.buildDoor(g, o, T, maxT, S)));
    }

    buildWindow(g, o, T, H) {
      const w = o.u1 - o.u0, h = o.v1 - o.v0, cx = (o.u0 + o.u1) / 2, cy = (o.v0 + o.v1) / 2;
      const fm = std('#f6f6f4', 0.45);
      const fz = -T * 0.55, fw = 0.06, fd = 0.07;
      const add = (bw, bh, x, y) => { const b = new T3.Mesh(new T3.BoxGeometry(bw, bh, fd), fm); b.position.set(x, y, fz); b.castShadow = true; g.add(b); };
      add(w, fw, cx, o.v0 + fw / 2); add(w, fw, cx, o.v1 - fw / 2); add(fw, h, o.u0 + fw / 2, cy); add(fw, h, o.u1 - fw / 2, cy);
      if (w > 1.0) add(fw * 0.8, h, cx, cy);
      const gl = new T3.Mesh(new T3.PlaneGeometry(w - fw, h - fw), new T3.MeshStandardMaterial({ color: 0xdfeaf2, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false }));
      gl.position.set(cx, cy, fz);
      g.add(gl);
      // sırtta — aspan (jaqtı fon)
      const sky = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: 0xe9f1f8 }));
      sky.position.set(cx, cy, -T - 0.004);
      sky.userData.sky = true;
      g.add(sky);
      // podokonnik
      const sill = new T3.Mesh(new T3.BoxGeometry(w + 0.12, 0.03, T * 0.6 + 0.1), std('#fbfaf8', 0.5));
      sill.position.set(cx, o.v0 - 0.015, -T * 0.3 + 0.05);
      sill.receiveShadow = true;
      g.add(sill);
      // perde
      const ch = Math.min(H - 0.1, o.v1 + 0.35);
      const cm = std('#f3efe8', 0.95, 0, { side: T3.DoubleSide, transparent: true, opacity: 0.93 });
      [-1, 1].forEach((s) => {
        const pw = Math.min(0.5, w * 0.25 + 0.14);
        const geo = new T3.PlaneGeometry(pw, ch - 0.02, 24, 1);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / pw) * Math.PI * 7) * 0.035);
        geo.computeVertexNormals();
        const c = new T3.Mesh(geo, cm);
        c.position.set(s < 0 ? o.u0 - pw * 0.3 : o.u1 + pw * 0.3, (ch - 0.02) / 2 + 0.02, 0.16);
        c.castShadow = true;
        g.add(c);
      });
      const rod = new T3.Mesh(new T3.CylinderGeometry(0.012, 0.012, w + 0.8, 12), std('#2b2b2b', 0.4, 0.6));
      rod.rotation.z = Math.PI / 2;
      rod.position.set(cx, ch, 0.16);
      g.add(rod);
    }

    buildDoor(g, o, T, pt, S) {
      const w = o.u1 - o.u0, h = o.v1 - o.v0, cx = (o.u0 + o.u1) / 2;
      const dark = S.floor === 'dark';
      const leafM = std(dark ? '#3b3430' : '#f1eee8', 0.55);
      const frM = std(dark ? '#2e2825' : '#f7f5f1', 0.55);
      const jw = 0.04;
      // karobka
      [[jw, h, o.u0 + jw / 2, h / 2], [jw, h, o.u1 - jw / 2, h / 2], [w, jw, cx, h - jw / 2]].forEach(([bw, bh, x, y]) => {
        const b = new T3.Mesh(new T3.BoxGeometry(bw, bh, T + 0.004), frM);
        b.position.set(x, y, -T / 2);
        g.add(b);
      });
      // nalichnik
      const nw = 0.07, nt = 0.014;
      [[nw, h + nw, o.u0 - nw / 2, (h + nw) / 2], [nw, h + nw, o.u1 + nw / 2, (h + nw) / 2], [w + 2 * nw, nw, cx, h + nw / 2]].forEach(([bw, bh, x, y]) => {
        const b = new T3.Mesh(new T3.BoxGeometry(bw, bh, nt), frM);
        b.position.set(x, y, pt + nt / 2);
        b.castShadow = true;
        g.add(b);
      });
      // polotno
      const lw = w - 2 * jw - 0.006, lh = h - jw - 0.008;
      const leaf = new T3.Mesh(new T3.BoxGeometry(lw, lh, 0.04), leafM);
      leaf.position.set(cx, lh / 2 + 0.004, -0.03);
      leaf.castShadow = true;
      g.add(leaf);
      // polotnodaǵı naǵıs
      const inl = std(dark ? '#2c2623' : '#e6e1d8', 0.6);
      [[0.62, 0.72], [0.62, 0.28]].forEach(([fy, fh]) => {
        const p = new T3.Mesh(new T3.BoxGeometry(lw * 0.7, lh * 0.36, 0.006), inl);
        p.position.set(cx, lh * fy - 0.02 + (fy > 0.5 ? 0.02 : 0) + (fh - 0.5) * 0, -0.007);
        g.add(p);
      });
      const hd = new T3.Mesh(new T3.BoxGeometry(0.13, 0.025, 0.05), std('#1f1f1f', 0.35, 0.8));
      hd.position.set(o.u1 - jw - 0.12, 1.0, 0.0);
      g.add(hd);
    }

    buildDims(L, W, H, solo) {
      let g = this.dims;
      const col = 0xb59a6e;
      const lm = new T3.LineBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
      const seg = (a, b) => { const geo = new T3.BufferGeometry().setFromPoints([a, b]); g.add(new T3.Line(geo, lm)); };
      const R = Math.max(L, W, H);
      const off = Math.max(0.35, R * 0.07), tk = Math.max(0.08, R * 0.018);
      const label = (txt, p) => {
        const c = textCanvas(txt, { size: 56, color: '#8a6d3e' });
        const t = new T3.CanvasTexture(c);
        t.encoding = T3.sRGBEncoding;
        const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
        const hh = Math.max(0.2, R * 0.045);
        s.scale.set(hh * c.width / c.height, hh, 1);
        s.position.copy(p);
        s.renderOrder = 10;
        g.add(s);
      };
      const fz = solo ? W + off : W / 2 + off;
      seg(V3(-L / 2, 0, fz), V3(L / 2, 0, fz));
      seg(V3(-L / 2, 0, fz - tk), V3(-L / 2, 0, fz + tk));
      seg(V3(L / 2, 0, fz - tk), V3(L / 2, 0, fz + tk));
      label(fmtM(L), V3(0, 0, fz + off * 0.75));
      if (!solo) {
        // eni — qaptal diywaldıń joqarǵı qırı boylap (aldınan qaraǵanda diywal jasırmaydı)
        const rx = L / 2 + off * 0.7;
        seg(V3(rx, H, -W / 2), V3(rx, H, W / 2));
        seg(V3(rx - tk, H, -W / 2), V3(rx + tk, H, -W / 2));
        seg(V3(rx - tk, H, W / 2), V3(rx + tk, H, W / 2));
        label(fmtM(W), V3(rx + off * 0.8, H, 0));
      }
      const hx = L / 2 + off * 0.6, hz = solo ? 0 : W / 2;
      seg(V3(hx, 0, hz), V3(hx, H, hz));
      seg(V3(hx - tk, H, hz), V3(hx + tk, H, hz));
      label(fmtM(H), V3(hx + off * 0.9, H / 2, hz));
      // tóbeden kóriniske: uzınlıq hám eni diywallardıń ústinde
      if (!solo) {
        g = this.dimsT = new T3.Group();
        this.root.add(g);
        const y = H + 0.02, z = W / 2 + off, x = L / 2 + off;
        seg(V3(-L / 2, y, z), V3(L / 2, y, z));
        seg(V3(-L / 2, y, z - tk), V3(-L / 2, y, z + tk));
        seg(V3(L / 2, y, z - tk), V3(L / 2, y, z + tk));
        label(fmtM(L), V3(0, y, z + off * 0.75));
        seg(V3(x, y, -W / 2), V3(x, y, W / 2));
        seg(V3(x - tk, y, -W / 2), V3(x + tk, y, -W / 2));
        seg(V3(x - tk, y, W / 2), V3(x + tk, y, W / 2));
        label(fmtM(W), V3(x + off * 0.8, y, 0));
      } else this.dimsT = null;
    }

    /* ---------------- diywallardı kórsetiw/jasırıw (kamera tárepindegiler) ---------------- */
    updateWalls() {
      const cp = this.cam.position;
      if (this.house) {
        this.house.hw.forEach(({ g, f, off }) => {
          const c = f.o.clone().addScaledVector(f.u, f.len / 2).add(off);
          g.visible = f.n.dot(cp.clone().sub(c)) > -0.05;
        });
        return;
      }
      if (!this.walls || !this.room) return;
      const inside = this.view === 'in' || this.view === '360';
      Object.values(this.walls).forEach((g) => {
        const f = g.userData.f;
        const c = f.o.clone().addScaledVector(f.u, f.len / 2);
        const vis = inside || this.room.zone === 'devor' || f.n.dot(cp.clone().sub(c)) > -0.05;
        if (g.visible !== vis) { g.visible = vis; }
      });
      if (this.ceiling) this.ceiling.visible = inside;
      if (this.lampMesh) this.lampMesh.visible = inside;
      if (this.dimsT) {
        this.dimsT.visible = this.view === 'top';
        this.dimsT.scale.x = cp.x < 0 ? -1 : 1;
        this.dimsT.scale.z = cp.z < 0 ? -1 : 1;
      }
      if (this.dims) {
        this.dims.visible = this.view === 'over' || (this.view === 'top' && !this.dimsT);
        // ólshem sızıqları kamera tárepine ótedi — diywal artında qalmasın
        this.dims.scale.x = cp.x < 0 ? -1 : 1;
        if (this.room.zone !== 'devor') this.dims.scale.z = cp.z < 0 ? -1 : 1;
      }
    }

    /* ---------------- kórinisler ---------------- */
    setView(v, instant) {
      this.view = v;
      this.walk = null;
      if (this.keys) this.keys.clear();
      this.miniDirty = true;
      if (this.house) {
        if (v !== 'house') return; // bólme qurılıp atır — sońınan usı kórinis qollanıladı
        const ctl = this.ctl, cam = this.cam, { X, Z } = this.house.lay;
        cam.fov = 38;
        // joqarıdaǵı variant tabları astında qalmasın: kórinetuǵın bólimge sıyǵızamız
        const hh = this.host.clientHeight || 1;
        const top = this.noPad ? 0 : M.clamp(this.opts.safeTop ? +this.opts.safeTop() || 0 : 0, 0, hh * 0.4);
        const R = 0.5 * Math.sqrt(X * X + Z * Z + this.house.cut * this.house.cut);
        const dir = V3(0.22, 1.35, 1).normalize();
        const tn = Math.tan((cam.fov * Math.PI) / 360);
        const up = V3(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize(); // ekrannıń «joqarısı»
        const right = up.clone().cross(dir).normalize();
        const tgt = V3(0, 0.4, 0);
        let dist = R / Math.sin((cam.fov * Math.PI) / 360);
        // plannıń múyeshlerin ekranǵa túsirip, kórinetuǵın bólimge dál sıyǵızamız
        const pts = [];
        [-X / 2, X / 2].forEach((x) => [-Z / 2, Z / 2].forEach((z) => [0, this.house.cut].forEach((y) => pts.push(V3(x, y, z)))));
        const fx = 0.94, fy = 0.92 * (hh - top) / hh, yc = -top / hh;
        for (let it = 0; it < 3; it++) {
          cam.position.copy(tgt).addScaledVector(dir, dist);
          cam.lookAt(tgt);
          cam.updateMatrixWorld();
          cam.updateProjectionMatrix();
          let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
          pts.forEach((p) => { const q = p.clone().project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
          dist *= Math.max((x1 - x0) / (2 * fx), (y1 - y0) / (2 * fy));
          // ortası: kórinetuǵın bólimniń ortasına
          tgt.addScaledVector(up, ((y0 + y1) / 2 - yc) * dist * tn).addScaledVector(right, ((x0 + x1) / 2) * dist * tn * (cam.aspect || 1));
        }
        cam.position.copy(tgt).addScaledVector(dir, dist);
        ctl.target.copy(tgt);
        this.sizeLabels();
        ctl.enableZoom = true; ctl.enablePan = true; ctl.rotateSpeed = 0.8; ctl.minPolarAngle = 0; ctl.maxPolarAngle = Math.PI * 0.46;
        ctl.minAzimuthAngle = -Infinity; ctl.maxAzimuthAngle = Infinity;
        ctl.minDistance = R * 0.4; ctl.maxDistance = R * 5;
        cam.near = 0.05;
        cam.updateProjectionMatrix();
        ctl.update();
        this.dirty = true;
        return;
      }
      const room = this.room;
      if (!room) return;
      const L = +room.dims.L, H = +room.dims.H, solo = room.zone === 'devor';
      const W = solo ? 1.6 : +room.dims.W;
      const ctl = this.ctl, cam = this.cam;
      const af = frame(room, room.accent || 'back');
      if (solo) af.o.z = 0;
      const D = solo ? W : M.wallLen(room, room.accent === 'back' || room.accent === 'front' ? 'left' : 'back');
      ctl.enableZoom = true; ctl.enablePan = true; ctl.rotateSpeed = 0.8; ctl.minPolarAngle = 0; ctl.maxPolarAngle = Math.PI * 0.495;
      ctl.minDistance = 0.01; ctl.maxDistance = 400; ctl.minAzimuthAngle = -Infinity; ctl.maxAzimuthAngle = Infinity;
      if (v === 'top' && !solo) {
        // tóbeden: tik tómenge, aktsent diywal ekrannıń joqarısında, barlıq diywallar kórinedi
        cam.fov = 38;
        const t = Math.tan((cam.fov * Math.PI) / 360), asp = cam.aspect || 1;
        const pad = Math.max(0.9, Math.max(L, W) * 0.14);
        const dist = Math.max(D / 2 + pad, (af.len / 2 + pad) / asp) / t + H;
        const tgt = V3(0, 0, 0);
        cam.position.copy(tgt).addScaledVector(af.n, 0.002).add(V3(0, dist, 0));
        ctl.target.copy(tgt);
        ctl.minDistance = dist * 0.35; ctl.maxDistance = dist * 3;
      } else if (v === 'over' || v === 'top') {
        cam.fov = 38;
        const R = 0.5 * Math.sqrt(L * L + W * W + H * H);
        const asp = Math.min(1, cam.aspect || 1);
        const dist = (R / Math.sin((cam.fov * Math.PI) / 360)) * (asp < 1 ? 1.12 / Math.pow(Math.max(0.5, asp), 0.85) : 1.12);
        const tgt = solo ? V3(0, H * 0.45, W * 0.3) : V3(0, H * 0.3, 0);
        let dir;
        if (solo) dir = af.n.clone().multiplyScalar(1.4).add(V3(0, 0.38, 0)).addScaledVector(af.u, 0.32).normalize();
        // aldınan, sál qaptaldan: úsh diywal (aktsent hám eki qaptal) birden kórinedi
        else dir = af.n.clone().multiplyScalar(1.3).add(V3(0, 1.05, 0)).addScaledVector(af.u, 0.3 * this.camSide()).normalize();
        cam.position.copy(tgt).addScaledVector(dir, dist);
        ctl.target.copy(tgt);
        ctl.minDistance = R * 0.5; ctl.maxDistance = R * 6;
      } else {
        // ishinen: qarama-qarsı diywal qasınan aktsent diywalǵa qaraw; 360 — bólme ortasınan
        cam.fov = v === '360' ? 72 : 62;
        const eye = Math.min(1.55, H * 0.55);
        const pos = v === '360' ? V3(0, eye, 0) : wallPoint(af, af.len * 0.5, Math.max(0.6, D - 0.45), eye).addScaledVector(af.u, -af.len * 0.12);
        const look = wallPoint(af, af.len / 2, 0, Math.min(H * 0.45, 1.3));
        const dir = look.clone().sub(pos).normalize();
        cam.position.copy(pos);
        ctl.target.copy(pos).addScaledVector(dir, 0.05);
        ctl.enableZoom = false; ctl.enablePan = false; ctl.rotateSpeed = -0.35; ctl.minPolarAngle = Math.PI * 0.18; ctl.maxPolarAngle = Math.PI * 0.82;
        ctl.minDistance = ctl.maxDistance = 0.05;
      }
      cam.near = 0.03;
      cam.updateProjectionMatrix();
      ctl.update();
      this.dirty = true;
    }

    // kamera qaysı tárepte turadı: sol táreptegi diywal jasırınadı — kóbirek panelli diywal kórinip tursın
    camSide() {
      const room = this.room, V = room.variants[this.vi] || room.variants[0];
      const acc = room.accent || 'back';
      const f = frame(room, acc);
      const ops = M.openings(room);
      const sides = M.WALLS.filter((w) => w !== acc && w !== M.OPP[acc]);
      const score = (w) => {
        const spec = V.walls[w];
        const pan = spec ? M.segRanges(room, w, spec).reduce((s, r) => s + (r.p ? r.b - r.a : 0), 0) / Math.max(0.1, M.wallLen(room, w)) : 0;
        return pan * 10 + (ops[w].some((o) => o.kind === 'window') ? 1 : 0) - (ops[w].some((o) => o.kind === 'door') ? 0.5 : 0);
      };
      // +u tárepindegi diywal
      const plus = sides.find((w) => frame(room, w).n.dot(f.u) < -0.5);
      const minus = sides.find((w) => w !== plus);
      return score(plus) > score(minus) ? -1 : 1;
    }

    zoomBy(k) {
      if (this.view === 'in' || this.view === '360') { this.cam.fov = M.clamp(this.cam.fov * k, 30, 90); this.cam.updateProjectionMatrix(); this.dirty = true; return; }
      const off = this.cam.position.clone().sub(this.ctl.target).multiplyScalar(k);
      const d = M.clamp(off.length(), this.ctl.minDistance, this.ctl.maxDistance);
      this.cam.position.copy(this.ctl.target).add(off.setLength(d));
      this.dirty = true;
    }

    /* ---------------- jarıq ---------------- */
    setLight(l) { this.light = l; this.applyLight(); }
    applyLight() {
      const ev = this.light === 'evening';
      this.hemi.intensity = ev ? 0.16 : 0.45;
      this.sun.intensity = ev ? 0 : this.hasWindow ? 1.0 : 0.75;
      this.sun.castShadow = !ev;
      this.fill.intensity = ev ? 0.9 : 0;
      this.fill.color.set(ev ? '#ffd29a' : '#fff4e6');
      this.renderer.toneMappingExposure = ev ? 0.85 : 0.9;
      if (this.scene.environment !== undefined) this.scene.environment = ev ? null : this.envTex;
      this.root.traverse((o) => {
        if (o.userData.led) o.visible = ev;
        if (o.userData.sky) o.material.color.set(ev ? '#1e2a3a' : '#e9f1f8');
        if (o.userData.lamp) o.material.emissiveIntensity = ev ? 1.6 : 0.4;
        if (o.userData.glow) { o.material.emissive.set(ev ? '#ffd9a0' : '#000000'); o.material.emissiveIntensity = ev ? 1.2 : 0; }
      });
      if (ev && !this.eveLights) {
        this.eveLights = new T3.Group();
        this.scene.add(this.eveLights);
      }
      if (this.eveLights) {
        this.eveLights.clear();
        if (ev && this.house) {
          this.house.lay.list.forEach((o) => {
            const p = new T3.PointLight(0xffc98a, 0.55, Math.max(5, Math.max(o.L, o.W) * 1.4), 1.6);
            p.position.set(o.x, Math.min(2.2, this.house.cut + 0.3), o.z);
            this.eveLights.add(p);
          });
        } else if (ev && this.room) {
          const H = +this.room.dims.H;
          // LED karniz jarıǵı — diywallardı jumsaq jaqtılandıradı
          M.wallsOf(this.room).forEach((w) => {
            const f = frame(this.room, w);
            const p = new T3.PointLight(0xffc98a, 0.32, Math.max(4, f.len), 1.6);
            p.position.copy(wallPoint(f, f.len / 2, 0.35, H - 0.25));
            this.eveLights.add(p);
          });
        }
      }
      this.dirty = true;
    }

    setFurniture(on) { this.showFurn = on; if (this.furn) this.furn.visible = on && (!this.room || this.room.showFurn !== false); if (!on && this.sel != null) this.selectFurn(null); this.dirty = true; }
    setStik(on) { this.showStik = on; this.root.traverse((o) => { if (o.userData.stik !== undefined && o.userData.stik) o.visible = on; }); this.dirty = true; }

    /* ---------------- tańlaw ---------------- */
    pick(e) {
      if (this.house) return this.pickHouse(e);
      const r = this.renderer.domElement.getBoundingClientRect();
      const p = new T3.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(p, this.cam);
      const vis = this.pickables.filter((m) => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
      const hits = this.ray.intersectObjects(vis.concat(this.showFurn && this.furn ? [this.furn] : []), true);
      if (!hits.length) return;
      const h = hits[0].object;
      if (!h.userData || !h.userData.wall) return; // mebel
      let seg = h.userData.seg;
      if (seg < 0) { // boyalǵan jer: qaysı bólek ekenin u boyınsha tabamız
        const g = this.walls[h.userData.wall];
        const loc = g.worldToLocal(hits[0].point.clone());
        const srs = M.segRanges(this.room, h.userData.wall, (this.room.variants[this.vi] || {}).walls ? this.room.variants[this.vi].walls[h.userData.wall] : null);
        const s = srs.find((x) => loc.x >= x.a - 1e-3 && loc.x <= x.b + 1e-3);
        seg = s ? s.i : 0;
      }
      if (this.opts.onPick) this.opts.onPick(h.userData.wall, seg);
    }

    highlight(wall) {
      if (this.hl) { this.hl.parent && this.hl.parent.remove(this.hl); this.hl.geometry.dispose(); this.hl.material.dispose(); this.hl = null; this.pulse = null; }
      if (!wall || !this.walls || !this.walls[wall]) { this.dirty = true; return; }
      const g = this.walls[wall], f = g.userData.f, H = +this.room.dims.H;
      const m = new T3.MeshBasicMaterial({ color: 0xd9b26a, transparent: true, opacity: 0.2, depthWrite: false });
      const hl = new T3.Mesh(new T3.PlaneGeometry(f.len, H), m);
      hl.position.set(f.len / 2, H / 2, 0.035);
      hl.renderOrder = 5;
      g.add(hl);
      this.hl = hl;
      this.pulse = { t0: Date.now(), mat: m };
      this.dirty = true;
    }

    /* ---------------- mebel: tańlaw, súyrew, buriw, qosıw ---------------- */
    // zattıń óz reńi (c), gezleme túri (fb) hám stili (st) bolsa — sol materiallar
    itemMats(it) {
      const c = it.c && typeof it.c === 'object' ? it.c : null, fb = it.fb || '', st = it.st || '';
      let m = this.fm;
      if (c || fb) {
        const key = JSON.stringify([c, fb]);
        m = this.mcache.get(key);
        if (!m) {
          m = Object.assign({}, this.fm);
          const S = this.S || M.STYLES.modern;
          if ((c && c.fabric) || fb) { const f = (c && c.fabric) || S.fabric; m.fabric = fabMat(f, fb); m.fabric2 = fabMat(shade(f, -0.12), fb); m.seat = m.fabric; if (fb === 'teri') m.leather = m.fabric; }
          if (c && c.wood) m.wood = m.cab = std(c.wood, 0.58);
          if (c && c.metal) m.metal = m.frame = m.chrome = metalMat(c.metal);
          if (c && c.rug) m.rug = std(c.rug, 1.0);
          this.mcache.set(key, m);
        }
      }
      return st ? Object.assign({}, m, { st }) : m;
    }
    itemObj(it, i) {
      const make = F[it.k];
      if (typeof make !== 'function') return null;
      let o;
      try { o = make(this.itemMats(it), ...(it.a || []).map((x) => (x === null ? undefined : x))); } catch (e) { console.warn(e); return null; }
      o.position.set(+it.x || 0, +it.y || 0, +it.z || 0);
      o.rotation.y = +it.r || 0;
      if (Array.isArray(it.s)) o.scale.set(+it.s[0] || 1, +it.s[1] || 1, +it.s[2] || 1);
      o.userData.fi = i;
      o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      if (this.light === 'evening') o.traverse((c) => { if (c.userData.glow) { c.material.emissive.set('#ffd9a0'); c.material.emissiveIntensity = 1.2; } });
      if (this.fobjs[i]) { this.furn.remove(this.fobjs[i]); disposeTree(this.fobjs[i]); }
      this.fobjs[i] = o;
      this.furn.add(o);
      this.dirty = true;
      return o;
    }
    rebuildFurn() {
      this.fobjs.forEach((o) => { if (o) { this.furn.remove(o); disposeTree(o); } });
      this.fobjs = [];
      this.items.forEach((it, i) => this.itemObj(it, i));
    }
    furnChanged() {
      if (this.room) this.room.fi = this.items.map((x) => JSON.parse(JSON.stringify(x)));
      if (this.opts.onFurn) this.opts.onFurn(this.items.map((x) => JSON.parse(JSON.stringify(x))), this.room && this.room.id);
      this.miniDirty = true;
    }
    selectFurn(i) {
      if (this.selBox) { this.scene.remove(this.selBox); this.selBox.geometry.dispose(); this.selBox = null; }
      this.sel = i != null && this.fobjs[i] ? i : null;
      if (this.sel != null) {
        this.selBox = new T3.BoxHelper(this.fobjs[i], 0xc9973f);
        this.selBox.material.depthTest = false;
        this.selBox.renderOrder = 20;
        this.scene.add(this.selBox);
      }
      if (this.opts.onFurnSelect) this.opts.onFurnSelect(this.sel, this.sel != null ? Object.assign({}, this.items[this.sel]) : null);
      this.dirty = true;
    }
    furnAct(act, val, val2) {
      const i = this.sel;
      if (i == null || !this.items[i]) return;
      const it = this.items[i], H = +this.room.dims.H;
      if (act === 'rot90') it.r = r3((it.r || 0) + Math.PI / 2);
      else if (act === 'rot15') it.r = r3((it.r || 0) + Math.PI / 12);
      else if (act === 'size') it.a = sizeArgs(it.k, +val, H, it.a);
      else if (act === 'model') { it.a = (it.a || []).slice(); it.a[2] = val; }
      else if (act === 'swap') { // basqa modelge almastırıw: ornı, buwıwı hám reńleri saqlanadı
        const info = M.furn(val);
        if (!info || val === it.k) return;
        const sz = it.a && typeof it.a[0] === 'number' ? it.a[0] : null;
        it.k = val;
        if (info.ceil) it.a = [H];
        else if (info.sizes) it.a = sizeArgs(val, sz == null ? info.sizes[Math.floor((info.sizes.length - 1) / 2)] : info.sizes.reduce((p, q) => (Math.abs(q - sz) < Math.abs(p - sz) ? q : p)), H);
        else it.a = [];
        delete it.st;
      } else if (act === 'style') { if (val) it.st = val; else delete it.st; }
      else if (act === 'color') { it.c = Object.assign({}, it.c, { [val]: val2 }); }
      else if (act === 'fab') { if (val) it.fb = val; else delete it.fb; }
      else if (act === 'copy') {
        const c = JSON.parse(JSON.stringify(it));
        const lim = this.roomLim();
        c.x = r3(M.clamp(c.x + 0.4, -lim.x, lim.x)); c.z = r3(M.clamp(c.z + 0.4, -lim.z, lim.z));
        this.items.push(c);
        this.itemObj(c, this.items.length - 1);
        this.furnChanged();
        this.selectFurn(this.items.length - 1);
        return;
      } else if (act === 'del') {
        this.items.splice(i, 1);
        this.rebuildFurn();
        this.furnChanged();
        this.selectFurn(null);
        return;
      }
      this.itemObj(it, i);
      this.furnChanged();
      this.selectFurn(i);
    }
    addFurn(k) {
      const info = M.furn(k);
      if (!info || !this.room || this.room.zone === 'devor') return;
      const H = +this.room.dims.H;
      const it = { k, a: defArgs(k, H), x: 0, y: 0, z: 0, r: 0 };
      this.room.showFurn = true;
      this.showFurn = true;
      this.furn.visible = true;
      if (info.wall) { // diywalǵa ilinedi: tiykarǵı diywaldıń ortası
        const f = frame(this.room, this.room.accent || 'back');
        const p = wallPoint(f, f.len / 2, 0.06, info.y || 1.4);
        Object.assign(it, { x: r3(p.x), y: r3(p.y), z: r3(p.z), r: r3(faceRot(f.n)) });
      }
      this.items.push(it);
      this.itemObj(it, this.items.length - 1);
      this.furnChanged();
      this.selectFurn(this.items.length - 1);
    }
    roomLim() { return { x: +this.room.dims.L / 2 - 0.05, z: +this.room.dims.W / 2 - 0.05 }; }
    ndc(e) {
      const r = this.renderer.domElement.getBoundingClientRect();
      return new T3.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    }
    hitFurn(e) {
      if (!this.opts.edit || !this.furn || !this.furn.visible || !this.fobjs.length) return null;
      this.ray.setFromCamera(this.ndc(e), this.cam);
      const hits = this.ray.intersectObjects(this.fobjs.filter(Boolean), true);
      if (!hits.length) return null;
      // diywal aldında bolsa, mebel emes
      const wh = this.ray.intersectObjects(this.pickables.filter((m) => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; }), true);
      if (wh.length && wh[0].distance < hits[0].distance - 0.01) return null;
      let o = hits[0].object;
      while (o && o.userData.fi == null) o = o.parent;
      return o ? { i: o.userData.fi, point: hits[0].point } : null;
    }
    planeAt(e, y) {
      this.ray.setFromCamera(this.ndc(e), this.cam);
      const p = new T3.Vector3();
      return this.ray.ray.intersectPlane(new T3.Plane(new T3.Vector3(0, 1, 0), -y), p) ? p : null;
    }
    dragMove(e) {
      const d = this.drag;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
      d.moved = true;
      const it = this.items[d.i], o = this.fobjs[d.i];
      const p = this.planeAt(e, d.y);
      if (!p || !it || !o) return;
      const info = M.furn(it.k);
      if (info && info.wall) { // televizor, ayna — eń jaqın diywalǵa jabısadı
        const q = V3(p.x + d.ox, 0, p.z + d.oz);
        let best = null;
        M.wallsOf(this.room).forEach((w) => {
          const f = frame(this.room, w), rel = q.clone().sub(f.o);
          const dist = Math.abs(rel.dot(f.n));
          if (!best || dist < best.dist) best = { f, u: rel.dot(f.u), dist };
        });
        const f = best.f, w = wallPoint(f, M.clamp(best.u, 0.35, f.len - 0.35), 0.06, it.y);
        it.x = r3(w.x); it.z = r3(w.z); it.r = r3(faceRot(f.n));
        o.rotation.y = it.r;
      } else {
        const lim = this.roomLim();
        it.x = r3(M.clamp(p.x + d.ox, -lim.x, lim.x));
        it.z = r3(M.clamp(p.z + d.oz, -lim.z, lim.z));
      }
      o.position.x = it.x; o.position.z = it.z;
      if (this.selBox) this.selBox.update();
      this.miniDirty = true;
      this.dirty = true;
    }

    /* ---------------- ishinen júriw (W A S D, poldı basıw) hám kishi karta ---------------- */
    walkLim() { return { x: +this.room.dims.L / 2 - 0.3, z: +this.room.dims.W / 2 - 0.3 }; }
    walkBy(dx, dz) {
      const lim = this.walkLim();
      const c = this.cam.position, t = this.ctl.target;
      const nx = M.clamp(c.x + dx, -lim.x, lim.x), nz = M.clamp(c.z + dz, -lim.z, lim.z);
      t.x += nx - c.x; t.z += nz - c.z;
      c.x = nx; c.z = nz;
      this.miniDirty = true;
      this.dirty = true;
    }
    walkTo(x, z) {
      const lim = this.walkLim();
      this.walk = { x0: this.cam.position.x, z0: this.cam.position.z, x1: M.clamp(x, -lim.x, lim.x), z1: M.clamp(z, -lim.z, lim.z), t0: performance.now() };
    }
    walkStep(dt) {
      if (this.walk) {
        const w = this.walk, k = Math.min(1, (performance.now() - w.t0) / 650), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const x = w.x0 + (w.x1 - w.x0) * e, z = w.z0 + (w.z1 - w.z0) * e;
        this.walkBy(x - this.cam.position.x, z - this.cam.position.z);
        if (k >= 1) this.walk = null;
      }
      if (this.keys.size) {
        const f = this.ctl.target.clone().sub(this.cam.position); f.y = 0;
        if (f.lengthSq() < 1e-8) return;
        f.normalize();
        const rgt = V3(-f.z, 0, f.x);
        let mx = 0, mz = 0;
        const has = (...k) => k.some((x) => this.keys.has(x));
        if (has('w', 'arrowup', 'ц')) { mx += f.x; mz += f.z; }
        if (has('s', 'arrowdown', 'ы')) { mx -= f.x; mz -= f.z; }
        if (has('d', 'arrowright', 'в')) { mx += rgt.x; mz += rgt.z; }
        if (has('a', 'arrowleft', 'ф')) { mx -= rgt.x; mz -= rgt.z; }
        const sp = 1.7 * dt;
        if (mx || mz) { const l = Math.hypot(mx, mz); this.walkBy(mx / l * sp, mz / l * sp); this.walk = null; }
      }
    }
    setMinimap(cv) {
      this.mini = cv;
      this.miniDirty = true;
      if (!cv) return;
      cv.addEventListener('click', (e) => {
        const g = this.miniGeo;
        if (!g || this.view !== 'in') return;
        const r = cv.getBoundingClientRect();
        const px = (e.clientX - r.left) * (cv.width / r.width), py = (e.clientY - r.top) * (cv.height / r.height);
        this.walkTo((px - g.ox) / g.k - g.L / 2, (py - g.oy) / g.k - g.W / 2);
      });
    }
    drawMini() {
      const cv = this.mini;
      if (!cv || !this.room || this.view !== 'in') return;
      this.miniDirty = false;
      const x = cv.getContext('2d'), Wc = cv.width, Hc = cv.height;
      const L = +this.room.dims.L, W = +this.room.dims.W;
      const k = Math.min((Wc - 24) / L, (Hc - 24) / W), ox = (Wc - L * k) / 2, oy = (Hc - W * k) / 2;
      this.miniGeo = { k, ox, oy, L, W };
      const X = (wx) => ox + (wx + L / 2) * k, Y = (wz) => oy + (wz + W / 2) * k;
      x.clearRect(0, 0, Wc, Hc);
      x.fillStyle = '#f7f2ea'; x.fillRect(ox, oy, L * k, W * k);
      // panelli diywallar
      const V = this.room.variants[this.vi] || this.room.variants[0];
      M.wallsOf(this.room).forEach((w) => {
        const f = frame(this.room, w);
        M.segRanges(this.room, w, V.walls[w]).forEach((sr) => {
          if (!sr.p) return;
          const P = M.panel(sr.p);
          const a = wallPoint(f, sr.a, 0.04), b = wallPoint(f, sr.b, 0.04);
          x.strokeStyle = P ? P.color : '#a88'; x.lineWidth = 5;
          x.beginPath(); x.moveTo(X(a.x), Y(a.z)); x.lineTo(X(b.x), Y(b.z)); x.stroke();
        });
      });
      x.strokeStyle = '#1c1714'; x.lineWidth = 2.5; x.strokeRect(ox, oy, L * k, W * k);
      // mebel
      const bx = new T3.Box3();
      x.fillStyle = 'rgba(176,150,116,.55)';
      this.fobjs.forEach((o) => { if (!o) return; bx.setFromObject(o); if (bx.isEmpty()) return; x.fillRect(X(bx.min.x), Y(bx.min.z), (bx.max.x - bx.min.x) * k, (bx.max.z - bx.min.z) * k); });
      // kamera
      const c = this.cam.position, d = this.ctl.target.clone().sub(c); d.y = 0; d.normalize();
      const a = Math.atan2(d.z, d.x), fov = 0.75;
      x.fillStyle = 'rgba(201,151,63,.28)';
      x.beginPath(); x.moveTo(X(c.x), Y(c.z));
      x.arc(X(c.x), Y(c.z), 46, a - fov, a + fov); x.closePath(); x.fill();
      x.fillStyle = '#b5873a'; x.beginPath(); x.arc(X(c.x), Y(c.z), 6, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke();
    }

    /* ---------------- mebel súwretleri (qosıw oynası ushın) ---------------- */
    furnThumbs(keys, w = 200, h = 150) {
      const S = this.S || M.STYLES.modern, m = this.fm || mats(S), r = this.renderer, out = {};
      const sc = new T3.Scene();
      sc.environment = this.envTex || null;
      sc.add(new T3.HemisphereLight(0xffffff, 0xd8cfc2, 0.7));
      const dl = new T3.DirectionalLight(0xffffff, 0.9); dl.position.set(2, 4, 3); sc.add(dl);
      const cam = new T3.PerspectiveCamera(30, w / h, 0.01, 100);
      const pr = r.getPixelRatio();
      const clip = r.clippingPlanes;
      r.clippingPlanes = [];
      r.setPixelRatio(1);
      r.setSize(w, h, false);
      r.setClearColor(0xf4efe7, 1);
      keys.forEach((k) => {
        const info = M.furn(k);
        let o;
        try {
          o = F[k](m, ...defArgs(k, info && info.ceil ? 1.4 : 2.8));
        } catch (e) { return; }
        sc.add(o);
        const b = new T3.Box3().setFromObject(o), c = b.getCenter(new T3.Vector3()), sz = b.getSize(new T3.Vector3());
        const R = Math.max(0.25, sz.length() / 2);
        const dist = R / Math.sin((cam.fov * Math.PI) / 360) * 0.92;
        cam.position.copy(c).add(V3(0.55, 0.5, 1).normalize().multiplyScalar(dist));
        cam.lookAt(c);
        r.render(sc, cam);
        out[k] = r.domElement.toDataURL('image/jpeg', 0.85);
        sc.remove(o);
        disposeTree(o);
      });
      r.setClearColor(0x000000, 0);
      r.setPixelRatio(pr);
      r.clippingPlanes = clip;
      this.resize();
      r.render(this.scene, this.cam);
      return out;
    }

    /* ---------------- HD render: házirgi kamera, úlken ólshem, anıq sayalar ---------------- */
    renderHD(w = 2400) {
      const r = this.renderer, hw = this.host.clientWidth || 1, hh = this.host.clientHeight || 1;
      const max = Math.min(4096, r.capabilities.maxTextureSize || 4096);
      w = Math.min(w, max);
      const h = Math.min(max, Math.round(w * hh / hw));
      const pr = r.getPixelRatio();
      this.updateWalls();
      const hide = [this.selBox, this.hl, this.dims, this.dimsT].filter(Boolean), vis = hide.map((o) => o.visible);
      hide.forEach((o) => (o.visible = false));
      const sm = this.sun.shadow;
      const setShadow = (n) => { sm.mapSize.set(n, n); if (sm.map) { sm.map.dispose(); sm.map = null; } };
      setShadow(4096);
      r.setPixelRatio(1);
      r.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
      r.setClearColor(0xf3ede4, 1);
      r.render(this.scene, this.cam);
      const url = r.domElement.toDataURL('image/jpeg', 0.92);
      r.setClearColor(0x000000, 0);
      setShadow(2048);
      hide.forEach((o, i) => (o.visible = vis[i]));
      r.setPixelRatio(pr);
      this.resize();
      r.render(this.scene, this.cam);
      return { url, w, h };
    }

    /* ---------------- súwret ---------------- */
    snapshot(w = 1600, h = 1000, view) {
      const r = this.renderer;
      const prev = { pr: r.getPixelRatio(), w: this.host.clientWidth, h: this.host.clientHeight, view: this.view, pos: this.cam.position.clone(), tgt: this.ctl.target.clone(), fov: this.cam.fov, hl: this.hl };
      if (this.hl) this.hl.visible = false;
      const selV = this.selBox && this.selBox.visible;
      if (this.selBox) this.selBox.visible = false;
      r.setPixelRatio(1);
      r.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
      this.noPad = true; this.snapH = h;
      if (view) this.setView(view, true);
      this.noPad = false; this.snapH = 0;
      this.updateWalls();
      r.setClearColor(0xf3ede4, 1); // JPEG-te móldir fon qara bolıp ketpesin
      r.render(this.scene, this.cam);
      const url = r.domElement.toDataURL('image/jpeg', 0.9);
      r.setClearColor(0x000000, 0);
      r.setPixelRatio(prev.pr);
      this.view = prev.view;
      this.cam.position.copy(prev.pos);
      this.ctl.target.copy(prev.tgt);
      this.cam.fov = prev.fov;
      if (view) this.setViewLimits(prev.view);
      this.resize();
      if (this.hl) this.hl.visible = true;
      if (this.selBox) this.selBox.visible = selV;
      this.ctl.update();
      this.updateWalls();
      r.render(this.scene, this.cam);
      return url;
    }
    setViewLimits(v) { // kamera ornın ózgertpey tek sheklerin qaytarıw
      const pos = this.cam.position.clone(), tgt = this.ctl.target.clone(), fov = this.cam.fov;
      this.setView(v, true);
      this.cam.position.copy(pos); this.ctl.target.copy(tgt); this.cam.fov = fov; this.cam.updateProjectionMatrix();
    }
  }

  const fmtM = (n) => Number(n).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m';
  const fmtA = (n) => Number(n).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m²';

  /* ---------------- geometriya járdemshileri ---------------- */
  // [a,b] × [0,H] tesiklersiz tórtmúyeshlerge
  function freeRects(a, b, H, ops) {
    const xs = [a, b];
    ops.forEach((o) => { if (o.u0 > a && o.u0 < b) xs.push(o.u0); if (o.u1 > a && o.u1 < b) xs.push(o.u1); });
    xs.sort((x, y) => x - y);
    const out = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i], x1 = xs[i + 1];
      if (x1 - x0 < 1e-4) continue;
      let sp = [[0, H]];
      ops.forEach((o) => {
        if (o.u0 < x1 - 1e-6 && o.u1 > x0 + 1e-6) {
          const nx = [];
          sp.forEach(([s, e]) => { if (o.v1 <= s || o.v0 >= e) nx.push([s, e]); else { if (o.v0 > s) nx.push([s, o.v0]); if (o.v1 < e) nx.push([o.v1, e]); } });
          sp = nx;
        }
      });
      sp.forEach(([s, e]) => { if (e - s > 1e-4) out.push([x0, x1, s, e]); });
    }
    return out;
  }
  function rectGeo(rects, a, pw, ph, z) {
    const pos = [], uv = [], nor = [], idx = [];
    rects.forEach(([x0, x1, y0, y1]) => {
      const i = pos.length / 3;
      [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => { pos.push(x, y, z); uv.push((x - a) / pw, y / ph); nor.push(0, 0, 1); });
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    });
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }
  function vSpans(u, H, ops) {
    let sp = [[0, H]];
    ops.forEach((o) => {
      if (o.u0 < u - 1e-6 && o.u1 > u + 1e-6) {
        const nx = [];
        sp.forEach(([s, e]) => { if (o.v1 <= s || o.v0 >= e) nx.push([s, e]); else { if (o.v0 > s) nx.push([s, o.v0]); if (o.v1 < e) nx.push([o.v1, e]); } });
        sp = nx;
      }
    });
    return sp.filter(([s, e]) => e - s > 0.01);
  }
  function hSpans(a, b, v, ops) {
    let sp = [[a, b]];
    ops.forEach((o) => {
      if (o.v0 < v && o.v1 > v) {
        const nx = [];
        sp.forEach(([s, e]) => { if (o.u1 <= s || o.u0 >= e) nx.push([s, e]); else { if (o.u0 > s) nx.push([s, o.u0]); if (o.u1 < e) nx.push([o.u1, e]); } });
        sp = nx;
      }
    });
    return sp.filter(([s, e]) => e - s > 0.01);
  }

  /* ================= MEBEL ================= */
  function rbox(w, h, d, mat, r = 0.02) {
    const rr = Math.max(0, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
    const geo = rr > 0.003 && T3.RoundedBoxGeometry ? new T3.RoundedBoxGeometry(w, h, d, 2, rr) : new T3.BoxGeometry(w, h, d);
    return new T3.Mesh(geo, mat);
  }
  function at(o, x, y, z, ry) { o.position.set(x, y, z); if (ry) o.rotation.y = ry; return o; }
  function cyl(rt, rb, h, mat, seg = 24) { return new T3.Mesh(new T3.CylinderGeometry(rt, rb, h, seg), mat); }

  function mats(S) {
    const m = {
      fabric: std(S.fabric, 0.96),
      fabric2: std(shade(S.fabric, -0.12), 0.96),
      wood: std(S.wood, 0.6),
      white: std('#f3f1ec', 0.55),
      black: std('#1e1e1e', 0.4, 0.5),
      metal: std('#b89a62', 0.3, 0.9),
      chrome: std('#c9ccd0', 0.14, 1.0),
      leather: std('#2a2522', 0.45),
      linen: std('#f5f2ec', 0.95),
      green: std('#4f6b3c', 0.85),
      green2: std('#6b8a4d', 0.85),
      pot: std('#d9d3c9', 0.7),
      screen: std('#0d0e10', 0.18, 0.2),
      marble: std('#ece9e3', 0.2),
      glass: new T3.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.25 }),
      mirror: std('#e7ecef', 0.04, 1.0),
      shadeM: std('#fbf4e6', 0.9, 0, { emissive: '#000000', side: T3.DoubleSide }),
      rug: std(shade(S.fabric, 0.12), 1.0),
      rugP: std('#ffffff', 1.0, 0, { map: rugTex() })
    };
    // reńi ózgeretuǵın bólekler: frame — qara metall karkas, cab — korpus (aq), seat — ofis kreslo qaplaması
    m.frame = m.black; m.cab = m.white; m.seat = m.black;
    return m;
  }
  // gezleme túri: '' gezleme, barxat, teri, buklé
  function fabMat(hex, fb) {
    if (fb === 'teri') return std(hex, 0.42, 0, { envMapIntensity: 0.45 });
    if (fb === 'barxat') return std(shade(hex, -0.03), 0.7, 0, { envMapIntensity: 0.3 });
    if (fb === 'bukle') return std(shade(hex, 0.04), 1.0);
    return std(hex, 0.96);
  }
  function metalMat(hex) {
    const c = new T3.Color(hex), hsl = {};
    c.getHSL(hsl);
    if (hsl.l < 0.2) return std(hex, 0.38, 0.55);
    if (hsl.s < 0.08) return std(hex, 0.14, 1.0);
    return std(hex, 0.3, 0.9);
  }
  // naǵıslı gilem: aq fon, simmetriyalı qara-qońır daqlar (bir ret jasaladı)
  let RUG = null;
  function rugTex() {
    if (RUG) return RUG;
    const S = 512, c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = '#efebe4'; x.fillRect(0, 0, S, S);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const blobs = [];
    for (let i = 0; i < 46; i++) blobs.push([rnd() * S / 2, rnd() * S, 6 + rnd() * 34, rnd()]);
    [1, -1].forEach((m) => blobs.forEach(([bx, by, r, t]) => {
      const cx = m > 0 ? bx : S - bx;
      x.fillStyle = t < 0.55 ? 'rgba(52,40,32,.85)' : t < 0.8 ? 'rgba(120,98,80,.6)' : 'rgba(190,175,158,.7)';
      x.beginPath();
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, rr = r * (0.55 + rnd() * 0.8); x.lineTo(cx + Math.cos(a) * rr * 1.4, by + Math.sin(a) * rr); }
      x.closePath(); x.fill();
    }));
    x.strokeStyle = 'rgba(60,48,40,.5)'; x.lineWidth = 6; x.strokeRect(10, 10, S - 20, S - 20);
    RUG = new T3.CanvasTexture(c);
    RUG.encoding = T3.sRGBEncoding;
    RUG.shared = true;
    return RUG;
  }
  // mebel bólegin jasaw hám onıń argumentlerin belgilew (keyin ózgertiw ushın)
  const FT = new Proxy({}, { get: (t, k) => (m, ...a) => { const o = F[k](m, ...a); o.userData.fk = { k, a: a.map((x) => (x && typeof x === 'object' ? null : x)) }; return o; } });
  const r3 = (n) => Math.round(n * 1000) / 1000;
  function itemOf(o) {
    const it = { k: o.userData.fk.k, a: o.userData.fk.a, x: r3(o.position.x), y: r3(o.position.y), z: r3(o.position.z), r: r3(o.rotation.y) };
    if (Math.abs(o.scale.x - 1) + Math.abs(o.scale.y - 1) + Math.abs(o.scale.z - 1) > 1e-3) it.s = [r3(o.scale.x), r3(o.scale.y), r3(o.scale.z)];
    return it;
  }
  // ólshem variantı → jasaw argumentleri
  function sizeArgs(k, sz, H, a) {
    switch (k) {
      case 'rug': return [sz, Math.round(sz * 72) / 100, (a && a[2]) || 'p'];
      case 'bed': return [sz, sz < 1.2 ? 2.0 : 2.1];
      case 'wardrobe': return [sz, Math.min(2.3, H - 0.2)];
      case 'shelf': return [sz, Math.min(2.0, H - 0.3)];
      case 'counter': return [sz, true];
      case 'shag': return [sz, Math.round(sz * 72) / 100];
      case 'whiteboard': return [sz, Math.round(sz * 55) / 100];
      default: return [sz];
    }
  }
  // jańa qoyılǵanda: ortasha ólshem; shiftten asılatuǵınlar — bólme biyikligi
  function defArgs(k, H) {
    const info = M.furn(k);
    if (info && info.ceil) return [H];
    const sz = info && info.sizes ? info.sizes[Math.floor((info.sizes.length - 1) / 2)] : null;
    return sz != null ? sizeArgs(k, sz, H) : [];
  }
  function disposeTree(o) {
    o.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
  }
  function shade(hex, k) {
    const c = new T3.Color(hex);
    const hsl = {};
    c.getHSL(hsl);
    c.setHSL(hsl.h, hsl.s, M.clamp(hsl.l + k, 0, 1));
    return '#' + c.getHexString();
  }

  // bólshekler (jergilikli: aldı +z, ortası polda). m.st — stil variantı (bolsa)
  const box = (w, h, d, mat) => new T3.Mesh(new T3.BoxGeometry(w, h, d), mat);
  const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
  function legs4(g, mat, x, z, h, r = 0.018, seg = 8) {
    [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(cyl(r, r * 0.8, h, mat, seg), s * x, h / 2, t * z))));
  }
  // stullardı stol átirapına qoyıw: hár biri ortaǵa qaraydı
  function faceCenter(o, x, z) { o.position.set(x, 0, z); o.rotation.y = Math.atan2(-x, -z); return o; }

  const F = {
    sofa(m, w = 2.3, d = 0.92) {
      const g = new T3.Group();
      const corner = m.st === 'corner', ext = corner ? 0.75 : 0;
      g.add(at(rbox(w, 0.24, d, m.fabric2, 0.04), 0, 0.2, 0));
      const n = w > 2 ? 3 : 2, cw = (w - 0.4) / n;
      for (let i = 0; i < n; i++) g.add(at(rbox(cw - 0.02, 0.16, d - 0.28, m.fabric, 0.06), -w / 2 + 0.2 + cw * (i + 0.5), 0.39, 0.1));
      g.add(at(rbox(w - 0.36, 0.42, 0.24, m.fabric, 0.08), 0, 0.6, -d / 2 + 0.14));
      g.add(at(rbox(0.2, 0.56, d, m.fabric, 0.07), -w / 2 + 0.1, 0.36, 0));
      g.add(at(rbox(0.2, 0.56, d + ext, m.fabric, 0.07), w / 2 - 0.1, 0.36, ext / 2));
      if (corner) { // shezlong bólegi: oń tárepte aldıǵa shıǵadı
        const cx = w / 2 - 0.2 - cw / 2;
        g.add(at(rbox(cw, 0.24, ext + 0.04, m.fabric2, 0.03), cx, 0.2, d / 2 + ext / 2 - 0.02));
        g.add(at(rbox(cw - 0.02, 0.16, ext + 0.12, m.fabric, 0.06), cx, 0.39, d / 2 + ext / 2 - 0.04));
      }
      [[-0.55, 0.2], [0.6, -0.15]].forEach(([x, r]) => { const p = rbox(0.42, 0.36, 0.12, m.linen, 0.05); p.rotation.set(-0.25, r, 0); g.add(at(p, x * w / 2.3, 0.62, -d / 2 + 0.33)); });
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(cyl(0.02, 0.015, 0.08, m.wood, 8), s * (w / 2 - 0.08), 0.04, t < 0 ? -d / 2 + 0.08 : d / 2 + (s > 0 ? ext : 0) - 0.08))));
      return g;
    },
    chesterfield(m, w = 2.2) {
      const g = new T3.Group(), d = 0.95;
      g.add(at(rbox(w, 0.3, d, m.fabric2, 0.04), 0, 0.25, 0));
      const n = w > 2 ? 3 : 2, cw = (w - 0.5) / n;
      for (let i = 0; i < n; i++) g.add(at(rbox(cw - 0.02, 0.14, d - 0.3, m.fabric, 0.05), -w / 2 + 0.25 + cw * (i + 0.5), 0.47, 0.1));
      g.add(at(rbox(w - 0.3, 0.4, 0.22, m.fabric, 0.04), 0, 0.6, -d / 2 + 0.13));
      [-1, 1].forEach((s) => {
        g.add(at(rbox(0.26, 0.42, d, m.fabric, 0.03), s * (w / 2 - 0.13), 0.4, 0));
        const roll = cyl(0.15, 0.15, d + 0.02, m.fabric, 24);
        roll.rotation.x = Math.PI / 2;
        g.add(at(roll, s * (w / 2 - 0.13), 0.64, 0));
      });
      // kapitone (túymeler)
      const cols = Math.max(4, Math.floor((w - 0.5) / 0.2));
      for (let r = 0; r < 2; r++) for (let i = 0; i < cols; i++) {
        const b = new T3.Mesh(new T3.SphereGeometry(0.014, 8, 6), m.fabric2);
        g.add(at(b, -w / 2 + 0.35 + (i + (r ? 0.5 : 0)) * (w - 0.7) / cols, 0.58 + r * 0.13, -d / 2 + 0.245));
      }
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(new T3.Mesh(new T3.SphereGeometry(0.045, 12, 8), m.wood), s * (w / 2 - 0.1), 0.05, t * (d / 2 - 0.1)))));
      return g;
    },
    modularSofa(m, w = 2.8) {
      const g = new T3.Group(), d = 1.0;
      const n = Math.max(2, Math.round(w / 0.95)), mw = w / n;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + mw * (i + 0.5);
        g.add(at(rbox(mw - 0.012, 0.36, d, m.fabric2, 0.07), x, 0.18, 0));
        g.add(at(rbox(mw - 0.05, 0.12, d - 0.3, m.fabric, 0.05), x, 0.42, 0.12));
        g.add(at(rbox(mw - 0.05, 0.38, 0.24, m.fabric, 0.09), x, 0.55, -d / 2 + 0.14));
      }
      [-1, 1].forEach((s) => g.add(at(rbox(0.16, 0.24, d, m.fabric2, 0.06), s * (w / 2 + 0.07), 0.3, 0)));
      [[-0.3, 0.15], [0.25, -0.2]].forEach(([x, r]) => { const p = rbox(0.45, 0.4, 0.13, m.linen, 0.06); p.rotation.set(-0.2, r, 0); g.add(at(p, x * w / 2, 0.62, -d / 2 + 0.34)); });
      return g;
    },
    armchair(m) {
      const g = new T3.Group();
      g.add(at(rbox(0.82, 0.22, 0.82, m.fabric2, 0.04), 0, 0.2, 0));
      g.add(at(rbox(0.56, 0.15, 0.6, m.fabric, 0.05), 0, 0.38, 0.08));
      g.add(at(rbox(0.82, 0.42, 0.2, m.fabric, 0.07), 0, 0.58, -0.31));
      g.add(at(rbox(0.14, 0.5, 0.82, m.fabric, 0.06), -0.34, 0.34, 0));
      g.add(at(rbox(0.14, 0.5, 0.82, m.fabric, 0.06), 0.34, 0.34, 0));
      legs4(g, m.wood, 0.34, 0.34, 0.09);
      return g;
    },
    wingChair(m) {
      const g = new T3.Group();
      g.add(at(rbox(0.78, 0.18, 0.78, m.fabric2, 0.03), 0, 0.33, 0));
      g.add(at(rbox(0.56, 0.12, 0.62, m.fabric, 0.05), 0, 0.48, 0.06));
      g.add(at(rbox(0.72, 0.8, 0.16, m.fabric, 0.05), 0, 0.82, -0.31));
      [-1, 1].forEach((s) => {
        g.add(at(rbox(0.12, 0.22, 0.7, m.fabric, 0.05), s * 0.33, 0.53, 0.02));
        const wg = rbox(0.12, 0.46, 0.36, m.fabric, 0.05);
        wg.rotation.y = s * 0.18;
        g.add(at(wg, s * 0.34, 0.95, -0.18));
      });
      legs4(g, m.wood, 0.32, 0.32, 0.24, 0.022);
      return g;
    },
    tubChair(m) {
      const g = new T3.Group();
      const A = Math.PI * 1.3;
      const back = new T3.Mesh(new T3.TorusGeometry(0.34, 0.075, 14, 40, A), m.fabric);
      back.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - A / 2);
      back.scale.set(1, 1, 2.7);
      g.add(at(back, 0, 0.62, 0));
      g.add(at(cyl(0.36, 0.35, 0.26, m.fabric2, 36), 0, 0.27, 0));
      g.add(at(cyl(0.3, 0.3, 0.1, m.fabric, 36), 0, 0.44, 0.02));
      legs4(g, m.wood, 0.22, 0.22, 0.14, 0.02);
      return g;
    },
    chair(m, seatM) {
      const g = new T3.Group();
      g.add(at(rbox(0.46, 0.06, 0.46, seatM || m.fabric, 0.02), 0, 0.46, 0));
      g.add(at(rbox(0.46, 0.44, 0.05, seatM || m.fabric, 0.02), 0, 0.72, -0.21));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.03, 0.45, 0.03, m.wood), s * 0.2, 0.225, t * 0.2))));
      return g;
    },
    softChair(m) {
      const g = new T3.Group();
      g.add(at(rbox(0.5, 0.1, 0.5, m.fabric, 0.04), 0, 0.48, 0.01));
      const b = rbox(0.48, 0.5, 0.08, m.fabric, 0.04);
      b.rotation.x = -0.12;
      g.add(at(b, 0, 0.78, -0.22));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => { const l = cyl(0.016, 0.012, 0.44, m.wood, 8); if (t < 0) l.rotation.x = 0.1; g.add(at(l, s * 0.2, 0.22, t * 0.2)); }));
      return g;
    },
    coffee(m, w = 1.1) {
      const g = new T3.Group();
      if (m.st === 'round') {
        g.add(at(cyl(w / 2, w / 2, 0.04, m.wood, 48), 0, 0.42, 0));
        g.add(at(rot(new T3.Mesh(new T3.TorusGeometry(w / 2 - 0.08, 0.012, 8, 48), m.metal), Math.PI / 2), 0, 0.06, 0));
        for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const l = cyl(0.012, 0.012, 0.4, m.metal, 6); g.add(at(l, Math.cos(a) * (w / 2 - 0.08), 0.2, Math.sin(a) * (w / 2 - 0.08))); }
      } else {
        const d = Math.round(w * 56) / 100;
        g.add(at(rbox(w, 0.04, d, m.wood, 0.012), 0, 0.42, 0));
        g.add(at(box(w - 0.08, 0.02, d - 0.08, m.wood), 0, 0.12, 0));
        [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.022, 0.4, 0.022, m.metal), s * (w / 2 - 0.04), 0.2, t * (d / 2 - 0.04)))));
      }
      g.add(at(rbox(0.22, 0.03, 0.16, m.fabric, 0.01), 0.18, 0.455, 0.05));
      g.add(at(cyl(0.05, 0.06, 0.18, m.white, 16), -0.2, 0.53, -0.05));
      return g;
    },
    tvstand(m, w = 1.8) {
      const g = new T3.Group();
      g.add(at(rbox(w, 0.42, 0.42, m.wood, 0.015), 0, 0.31, 0));
      for (let i = 1; i < 3; i++) g.add(at(box(0.004, 0.36, 0.005, m.black), -w / 2 + (w / 3) * i, 0.31, 0.212));
      [-1, 1].forEach((s) => g.add(at(box(0.03, 0.1, 0.3, m.black), s * (w / 2 - 0.1), 0.05, 0)));
      g.add(at(rbox(0.6, 0.07, 0.1, m.black, 0.02), 0, 0.555, 0.05));
      return g;
    },
    tv(m, w = 1.45) {
      const g = new T3.Group();
      g.add(at(box(w, w * 0.57, 0.035, m.black), 0, 0, 0));
      g.add(at(new T3.Mesh(new T3.PlaneGeometry(w - 0.02, w * 0.57 - 0.02), m.screen), 0, 0, 0.0182));
      return g;
    },
    rug(m, w = 2.4, d = 1.7, md = 'p') {
      if (md === 's') return at(rbox(w, 0.035, d, m.rug, 0.015), 0, 0.018, 0);
      return at(rbox(w, 0.012, d, m.rugP, 0.004), 0, 0.006, 0);
    },
    shag(m, w = 2.4, d = 1.7) { return at(rbox(w, 0.035, d, m.rug, 0.015), 0, 0.018, 0); },
    pendant(m, H = 2.8) {
      const g = new T3.Group();
      const st = m.st || '';
      const drop = Math.min(st === 'tube' ? 0.7 : 0.9, H * 0.3);
      g.add(at(cyl(0.006, 0.006, drop, m.frame, 6), 0, H - drop / 2, 0));
      g.add(at(cyl(0.07, 0.07, 0.02, m.frame, 16), 0, H - 0.01, 0));
      const y = H - drop;
      if (st === 'globe') {
        const b = new T3.Mesh(new T3.SphereGeometry(0.16, 28, 18), m.shadeM.clone());
        b.userData.glow = true;
        g.add(at(cyl(0.03, 0.03, 0.05, m.metal, 12), 0, y - 0.02, 0));
        g.add(at(b, 0, y - 0.18, 0));
      } else if (st === 'tube') {
        g.add(at(cyl(0.075, 0.075, 0.36, m.metal, 24), 0, y - 0.18, 0));
        const l = new T3.Mesh(new T3.CircleGeometry(0.065, 24), m.shadeM.clone());
        l.rotation.x = Math.PI / 2; l.userData.glow = true;
        g.add(at(l, 0, y - 0.362, 0));
      } else if (st === 'cone') {
        const c = new T3.Mesh(new T3.ConeGeometry(0.22, 0.3, 32, 1, true), m.metal.clone());
        c.material.side = T3.DoubleSide;
        g.add(at(c, 0, y - 0.15, 0));
        const l = new T3.Mesh(new T3.CircleGeometry(0.2, 32), m.shadeM.clone());
        l.rotation.x = Math.PI / 2; l.userData.glow = true;
        g.add(at(l, 0, y - 0.29, 0));
      } else {
        const sh = new T3.Mesh(new T3.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.shadeM.clone());
        sh.material.side = T3.DoubleSide;
        sh.userData.glow = true;
        g.add(at(sh, 0, y - 0.02, 0));
      }
      return g;
    },
    crystal(m, H = 2.8) {
      const g = new T3.Group();
      const drop = Math.min(0.55, H * 0.18), y = H - drop;
      const glass = std('#ffffff', 0.02, 0, { transparent: true, opacity: 0.55, envMapIntensity: 1.6 });
      g.add(at(cyl(0.01, 0.01, drop, m.metal, 6), 0, H - drop / 2, 0));
      g.add(at(cyl(0.09, 0.09, 0.03, m.metal, 20), 0, H - 0.015, 0));
      g.add(at(cyl(0.05, 0.03, 0.34, glass, 16), 0, y - 0.17, 0));
      [[0.4, y - 0.3, 8], [0.24, y - 0.12, 6]].forEach(([R, yy, n]) => {
        const ring = new T3.Mesh(new T3.TorusGeometry(R, 0.01, 8, 48), m.metal);
        ring.rotation.x = Math.PI / 2;
        g.add(at(ring, 0, yy, 0));
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
          const arm = cyl(0.006, 0.006, R, m.metal, 6);
          arm.rotation.z = Math.PI / 2; arm.rotation.y = -a;
          g.add(at(arm, x / 2, yy, z / 2));
          g.add(at(cyl(0.018, 0.018, 0.04, m.metal, 10), x, yy + 0.02, z));
          const bulb = new T3.Mesh(new T3.SphereGeometry(0.03, 12, 8), m.shadeM.clone());
          bulb.scale.y = 1.6; bulb.userData.glow = true;
          g.add(at(bulb, x, yy + 0.08, z));
          for (let k = 0; k < 2; k++) {
            const dr = new T3.Mesh(new T3.OctahedronGeometry(0.022), glass);
            dr.scale.y = 1.7;
            g.add(at(dr, Math.cos(a + 0.35) * R, yy - 0.06 - k * 0.07, Math.sin(a + 0.35) * R));
          }
        }
      });
      const tip = new T3.Mesh(new T3.OctahedronGeometry(0.05), glass);
      tip.scale.y = 1.8;
      g.add(at(tip, 0, y - 0.42, 0));
      return g;
    },
    bench(m, w = 1.1) {
      const g = new T3.Group();
      g.add(at(rbox(w, 0.1, 0.4, m.fabric, 0.03), 0, 0.42, 0));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.03, 0.37, 0.03, m.metal), s * (w / 2 - 0.06), 0.185, t * 0.15))));
      return g;
    },
    bolster(m, w = 1.2) {
      const g = new T3.Group();
      g.add(at(rbox(w - 0.1, 0.1, 0.42, m.fabric, 0.04), 0, 0.42, 0));
      g.add(at(rbox(w, 0.05, 0.44, m.wood, 0.01), 0, 0.345, 0));
      [-1, 1].forEach((s) => {
        const b = cyl(0.085, 0.085, 0.42, m.fabric2, 20);
        b.rotation.x = Math.PI / 2;
        g.add(at(b, s * (w / 2 - 0.12), 0.55, 0));
      });
      legs4(g, m.wood, w / 2 - 0.06, 0.17, 0.32, 0.022);
      return g;
    },
    pouf(m) { const g = new T3.Group(); g.add(at(cyl(0.24, 0.26, 0.4, m.fabric2, 28), 0, 0.2, 0)); return g; },
    lamp(m, h = 1.6) {
      const g = new T3.Group();
      g.add(at(cyl(0.16, 0.18, 0.02, m.frame), 0, 0.01, 0));
      g.add(at(cyl(0.012, 0.012, h, m.frame, 8), 0, h / 2, 0));
      const sh = cyl(0.17, 0.22, 0.28, m.shadeM.clone(), 28);
      sh.material.side = T3.DoubleSide;
      sh.userData.glow = true;
      g.add(at(sh, 0, h + 0.05, 0));
      return g;
    },
    plant(m, h = 1.2) {
      const g = new T3.Group();
      g.add(at(cyl(0.2, 0.15, 0.42, m.pot, 24), 0, 0.21, 0));
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.12 + (i % 3) * 0.05;
        const leaf = new T3.Mesh(new T3.SphereGeometry(0.16 + (i % 2) * 0.05, 12, 8), i % 2 ? m.green : m.green2);
        leaf.scale.set(1, 1.5, 0.5);
        g.add(at(leaf, Math.cos(a) * r, 0.55 + (i / 9) * (h - 0.6), Math.sin(a) * r));
      }
      g.add(at(cyl(0.015, 0.02, h - 0.4, std('#5a4630', 0.9), 6), 0, 0.42 + (h - 0.4) / 2, 0));
      return g;
    },
    bed(m, w = 1.8, l = 2.1) {
      const g = new T3.Group();
      const st = m.st || '';
      if (st === 'wood') {
        g.add(at(rbox(w + 0.14, 0.24, l + 0.04, m.wood, 0.015), 0, 0.2, 0));
        const hb = rbox(w + 0.2, 0.95, 0.06, m.wood, 0.01);
        g.add(at(hb, 0, 0.6, -l / 2 - 0.02));
        const k = Math.round((w + 0.2) / 0.12), gr = std(shade('#' + m.wood.color.getHexString(), -0.14), 0.7);
        for (let i = 1; i < k; i++) g.add(at(box(0.006, 0.8, 0.008, gr), -(w + 0.2) / 2 + i * (w + 0.2) / k, 0.62, -l / 2 + 0.012));
        legs4(g, m.wood, w / 2, l / 2 - 0.02, 0.1, 0.03);
      } else {
        g.add(at(rbox(w + 0.1, 0.3, l, m.fabric2, 0.03), 0, 0.17, 0));
        if (st === 'classic') {
          const hb = rbox(w + 0.36, 1.3, 0.14, m.fabric, 0.07);
          g.add(at(hb, 0, 0.66, -l / 2 - 0.03));
          for (let r = 0; r < 3; r++) for (let i = 0; i < Math.floor(w / 0.22); i++) {
            const b = new T3.Mesh(new T3.SphereGeometry(0.014, 8, 6), m.fabric2);
            g.add(at(b, -w / 2 + 0.12 + (i + (r % 2 ? 0.5 : 0)) * 0.22, 0.78 + r * 0.17, -l / 2 + 0.045));
          }
          g.add(at(rbox(w + 0.24, 0.5, 0.1, m.fabric, 0.05), 0, 0.3, l / 2 + 0.02));
          legs4(g, m.metal, w / 2, l / 2 - 0.04, 0.04, 0.03);
        } else {
          g.add(at(rbox(w + 0.3, 1.15, 0.1, m.fabric, 0.03), 0, 0.6, -l / 2 - 0.02));
        }
      }
      g.add(at(rbox(w, 0.22, l - 0.1, m.linen, 0.05), 0, 0.43, 0.03));
      g.add(at(rbox(w + 0.04, 0.06, l * 0.55, m.fabric, 0.03), 0, 0.55, l * 0.2));
      g.add(at(rbox(w + 0.06, 0.03, 0.4, m.fabric2, 0.01), 0, 0.59, l * 0.3));
      [-1, 1].forEach((s) => { const p = rbox(w * 0.4, 0.16, 0.36, m.linen, 0.06); p.rotation.x = -0.3; g.add(at(p, s * w * 0.23, 0.62, -l / 2 + 0.3)); });
      return g;
    },
    nightstand(m) {
      const g = new T3.Group();
      const st = m.st || '';
      let top = 0.49;
      if (st === 'classic') {
        g.add(at(rbox(0.52, 0.46, 0.4, m.cab, 0.01), 0, 0.37, 0));
        g.add(at(rbox(0.56, 0.03, 0.44, m.cab, 0.01), 0, 0.615, 0));
        [0.27, 0.47].forEach((y) => { g.add(at(box(0.46, 0.003, 0.005, m.black), 0, y + 0.1, 0.202)); g.add(at(rot(cyl(0.012, 0.012, 0.02, m.metal, 10), Math.PI / 2), 0, y, 0.21)); });
        [-1, 1].forEach((s) => [-1, 1].forEach((t) => { const l = cyl(0.018, 0.01, 0.14, m.metal, 8); l.rotation.z = s * 0.15; g.add(at(l, s * 0.22, 0.07, t * 0.16)); }));
        top = 0.63;
      } else if (st === 'wood') {
        g.add(at(rbox(0.5, 0.36, 0.4, m.wood, 0.015), 0, 0.38, 0));
        g.add(at(box(0.44, 0.15, 0.02, std('#2c241e', 0.8)), 0, 0.33, 0.192));
        legs4(g, m.wood, 0.2, 0.15, 0.2, 0.016);
        top = 0.56;
      } else {
        g.add(at(rbox(0.5, 0.44, 0.42, m.wood, 0.015), 0, 0.27, 0));
        g.add(at(box(0.42, 0.004, 0.005, m.black), 0, 0.3, 0.212));
      }
      g.add(at(cyl(0.05, 0.08, 0.26, m.white, 16), 0, top + 0.13, 0));
      const sh = cyl(0.12, 0.15, 0.2, m.shadeM.clone(), 24);
      sh.userData.glow = true;
      g.add(at(sh, 0, top + 0.35, 0));
      return g;
    },
    wardrobe(m, w = 1.8, h = 2.3) {
      const g = new T3.Group();
      g.add(at(rbox(w, h, 0.6, m.cab, 0.01), 0, h / 2, 0));
      const n = Math.max(2, Math.round(w / 0.6));
      for (let i = 1; i < n; i++) g.add(at(box(0.004, h - 0.06, 0.004, m.black), -w / 2 + (w / n) * i, h / 2, 0.302));
      if (m.st === 'mirror') for (let i = 0; i < n; i += 2) g.add(at(new T3.Mesh(new T3.PlaneGeometry(w / n - 0.12, h - 0.3), m.mirror), -w / 2 + (w / n) * (i + 0.5), h / 2, 0.303));
      for (let i = 0; i < n; i++) g.add(at(box(0.012, 0.25, 0.02, m.metal), -w / 2 + (w / n) * (i + 0.5) + (i % 2 ? -1 : 1) * (w / n / 2 - 0.05), h * 0.5, 0.31));
      return g;
    },
    table(m, w = 1.4, d = 0.8, h = 0.75, top) {
      const g = new T3.Group();
      g.add(at(rbox(w, 0.04, d, top || m.wood, 0.01), 0, h - 0.02, 0));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.04, h - 0.04, 0.04, m.black), s * (w / 2 - 0.08), (h - 0.04) / 2, t * (d / 2 - 0.08)))));
      return g;
    },
    dining(m, w = 1.6) {
      const g = new T3.Group(), d = 0.9;
      g.add(at(rbox(w, 0.045, d, m.wood, 0.012), 0, 0.735, 0));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.06, 0.71, 0.06, m.wood), s * (w / 2 - 0.1), 0.355, t * (d / 2 - 0.1)))));
      const k = Math.max(1, Math.floor((w - 0.1) / 0.62));
      for (let i = 0; i < k; i++) {
        const x = -((k - 1) * 0.62) / 2 + i * 0.62;
        g.add(at(F.softChair(m), x, 0, -d / 2 - 0.1));
        g.add(at(F.softChair(m), x, 0, d / 2 + 0.1, Math.PI));
      }
      if (w >= 2.0) [-1, 1].forEach((s) => g.add(at(F.softChair(m), s * (w / 2 + 0.12), 0, 0, -s * Math.PI / 2)));
      g.add(at(cyl(0.07, 0.05, 0.2, m.white, 16), 0, 0.86, 0));
      return g;
    },
    roundDining(m, dm = 1.2) {
      const g = new T3.Group();
      g.add(at(cyl(dm / 2, dm / 2, 0.04, m.wood, 48), 0, 0.735, 0));
      g.add(at(cyl(0.07, 0.09, 0.7, m.wood, 16), 0, 0.36, 0));
      g.add(at(cyl(0.3, 0.32, 0.03, m.wood, 32), 0, 0.015, 0));
      const n = dm < 1.1 ? 4 : dm < 1.3 ? 5 : 6, R = dm / 2 + 0.12;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / n; g.add(faceCenter(F.softChair(m), Math.sin(a) * R, Math.cos(a) * R)); }
      return g;
    },
    roundTable(m, r = 0.4, h = 0.75) {
      const g = new T3.Group();
      g.add(at(cyl(r, r, 0.035, m.marble, 32), 0, h - 0.018, 0));
      g.add(at(cyl(0.04, 0.04, h - 0.04, m.black, 10), 0, (h - 0.04) / 2, 0));
      g.add(at(cyl(0.22, 0.24, 0.025, m.black, 24), 0, 0.012, 0));
      return g;
    },
    banquetTable(m, dm = 1.8) {
      const g = new T3.Group();
      g.add(at(cyl(dm / 2 + 0.03, dm / 2 + 0.14, 0.74, m.linen, 56), 0, 0.37, 0));
      g.add(at(cyl(dm / 2 + 0.04, dm / 2 + 0.04, 0.02, m.linen, 56), 0, 0.75, 0));
      g.add(at(cyl(0.06, 0.08, 0.26, m.glass, 16), 0, 0.89, 0));
      for (let i = 0; i < 7; i++) { const a = i * 0.9; const f = new T3.Mesh(new T3.SphereGeometry(0.06, 10, 8), i % 2 ? std('#f2e6e8', 0.8) : m.green2); g.add(at(f, Math.cos(a) * 0.07, 1.04 + (i % 3) * 0.03, Math.sin(a) * 0.07)); }
      const n = dm < 1.7 ? 8 : 10, R = dm / 2 + 0.3;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, c = new T3.Group();
        c.add(at(rbox(0.44, 0.46, 0.44, m.linen, 0.03), 0, 0.23, 0));
        c.add(at(rbox(0.42, 0.5, 0.06, m.linen, 0.03), 0, 0.71, -0.2));
        c.add(at(box(0.44, 0.08, 0.065, m.metal), 0, 0.62, -0.2));
        g.add(faceCenter(c, Math.sin(a) * R, Math.cos(a) * R));
        const pl = cyl(0.13, 0.13, 0.012, m.white, 24);
        g.add(at(pl, Math.sin(a) * (dm / 2 - 0.2), 0.765, Math.cos(a) * (dm / 2 - 0.2)));
      }
      return g;
    },
    counter(m, w, withTop = true) {
      const g = new T3.Group();
      g.add(at(rbox(w, 0.82, 0.58, m.white, 0.008), 0, 0.41 + 0.04, 0));
      g.add(at(box(w - 0.02, 0.08, 0.5, m.black), 0, 0.04, -0.02));
      const n = Math.max(2, Math.round(w / 0.6));
      for (let i = 1; i < n; i++) g.add(at(box(0.004, 0.78, 0.004, std('#cfcac2', 0.6)), -w / 2 + (w / n) * i, 0.45, 0.292));
      if (withTop) g.add(at(rbox(w + 0.02, 0.04, 0.62, m.marble, 0.008), 0, 0.885, 0.01));
      return g;
    },
    desk(m, w = 1.5, d = 0.75) {
      const g = new T3.Group();
      g.add(at(rbox(w, 0.04, d, m.wood, 0.01), 0, 0.74, 0));
      g.add(at(rbox(0.04, 0.72, d - 0.04, m.white, 0.005), -w / 2 + 0.03, 0.36, 0));
      g.add(at(rbox(0.42, 0.6, d - 0.06, m.white, 0.005), w / 2 - 0.23, 0.42, 0));
      g.add(at(box(0.5, 0.3, 0.02, m.black), -0.15, 0.95, -d / 2 + 0.12));
      return g;
    },
    officeChair(m) {
      const g = new T3.Group();
      g.add(at(rbox(0.5, 0.08, 0.5, m.seat, 0.03), 0, 0.48, 0));
      g.add(at(rbox(0.46, 0.55, 0.06, m.seat, 0.03), 0, 0.82, -0.23));
      g.add(at(cyl(0.025, 0.025, 0.4, m.black, 8), 0, 0.25, 0));
      g.add(at(cyl(0.3, 0.3, 0.03, m.black, 5), 0, 0.05, 0));
      return g;
    },
    shelf(m, w = 1.6, h = 2.0, d = 0.38) {
      const g = new T3.Group();
      [-1, 1].forEach((s) => g.add(at(box(0.03, h, d, m.wood), s * (w / 2 - 0.015), h / 2, 0)));
      const n = 5;
      for (let i = 0; i < n; i++) {
        const y = 0.05 + (h - 0.1) * i / (n - 1);
        g.add(at(box(w, 0.025, d, m.wood), 0, y, 0));
        if (i < n - 1) for (let k = 0; k < 4; k++) { const bw = 0.1 + ((i + k) % 3) * 0.06; g.add(at(rbox(bw, 0.24 + (k % 2) * 0.06, d * 0.7, [m.white, m.fabric, m.black, m.fabric2][(i + k) % 4], 0.01), -w / 2 + 0.2 + k * (w - 0.3) / 4, y + 0.14 + (k % 2) * 0.03, 0)); }
      }
      return g;
    },
    dresser(m) {
      const g = new T3.Group();
      g.add(at(rbox(1.0, 0.04, 0.45, m.wood, 0.01), 0, 0.76, 0));
      g.add(at(rbox(0.96, 0.16, 0.42, m.wood, 0.01), 0, 0.66, 0));
      [-0.25, 0.25].forEach((x) => g.add(at(box(0.12, 0.012, 0.02, m.metal), x, 0.66, 0.215)));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => { const l = cyl(0.014, 0.01, 0.58, m.metal, 8); g.add(at(l, s * 0.45, 0.29, t * 0.18)); }));
      g.add(at(box(0.03, 0.34, 0.03, m.metal), 0, 0.95, -0.17));
      const fr = new T3.Mesh(new T3.TorusGeometry(0.3, 0.018, 10, 48), m.metal);
      g.add(at(fr, 0, 1.38, -0.17));
      g.add(at(new T3.Mesh(new T3.CircleGeometry(0.29, 48), m.mirror), 0, 1.38, -0.16));
      [[-0.3, '#e9d8d0', 0.1], [-0.22, '#d7c9a6', 0.13], [0.32, '#ffffff', 0.08]].forEach(([x, c, h]) => g.add(at(cyl(0.025, 0.03, h, std(c, 0.15, 0, { transparent: true, opacity: 0.85 }), 12), x, 0.78 + h / 2, 0.05)));
      return g;
    },
    mirror(m, w = 0.8, h = 1.0, round) {
      const g = new T3.Group();
      if (round) {
        g.add(at(rot(cyl(w / 2 + 0.02, w / 2 + 0.02, 0.025, m.metal, 48), Math.PI / 2), 0, 0, 0));
        g.add(at(new T3.Mesh(new T3.CircleGeometry(w / 2, 48), m.mirror), 0, 0, 0.014));
      } else {
        g.add(at(box(w + 0.04, h + 0.04, 0.025, m.metal), 0, 0, 0));
        g.add(at(new T3.Mesh(new T3.PlaneGeometry(w, h), m.mirror), 0, 0, 0.014));
      }
      return g;
    },
    seatRow(m, w = 1.9) {
      const g = new T3.Group();
      const n = Math.max(2, Math.round(w / 0.62)), sw = w / n;
      g.add(at(box(w, 0.05, 0.08, m.frame), 0, 0.36, -0.02));
      [-1, 1].forEach((s) => { g.add(at(box(0.05, 0.36, 0.05, m.frame), s * (w / 2 - 0.12), 0.18, -0.02)); g.add(at(box(0.06, 0.03, 0.5, m.frame), s * (w / 2 - 0.12), 0.015, -0.02)); });
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + sw * (i + 0.5);
        g.add(at(rbox(sw - 0.08, 0.07, 0.46, m.fabric, 0.03), x, 0.44, 0.02));
        const b = rbox(sw - 0.1, 0.42, 0.06, m.fabric, 0.03);
        b.rotation.x = -0.12;
        g.add(at(b, x, 0.72, -0.22));
        g.add(at(box(0.025, 0.36, 0.025, m.frame), x, 0.6, -0.27));
      }
      for (let i = 0; i <= n; i++) g.add(at(box(0.05, 0.03, 0.38, m.frame), -w / 2 + sw * i, 0.62, 0.0));
      return g;
    },
    vitrina(m, w = 1.3) {
      const g = new T3.Group(), h = 1.9, d = 0.45;
      g.add(at(box(w, 0.1, d, m.black), 0, 0.05, 0));
      g.add(at(box(w, 0.04, d, m.black), 0, h - 0.02, 0));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.02, h - 0.14, 0.02, m.metal), s * (w / 2 - 0.01), h / 2 + 0.03, t * (d / 2 - 0.01)))));
      const glass = std('#e8f1f2', 0.04, 0, { transparent: true, opacity: 0.18, envMapIntensity: 1.4, depthWrite: false });
      g.add(at(box(w - 0.02, h - 0.14, d - 0.02, glass), 0, h / 2 + 0.03, 0));
      const shelf = std('#dfeaea', 0.05, 0, { transparent: true, opacity: 0.35 });
      [0.55, 0.95, 1.35].forEach((y, i) => {
        g.add(at(box(w - 0.04, 0.01, d - 0.04, shelf), 0, y, 0));
        for (let k = 0; k < 3; k++) {
          const x = -w / 2 + (k + 0.5) * w / 3;
          g.add(at(k % 2 ? cyl(0.05, 0.06, 0.18, [m.white, m.metal, m.fabric][(i + k) % 3], 16) : rbox(0.14, 0.12, 0.14, [m.fabric, m.white, m.metal][(i + k) % 3], 0.01), x, y + (k % 2 ? 0.095 : 0.065), 0));
        }
      });
      return g;
    },
    clothesRack(m, w = 1.4) {
      const g = new T3.Group(), h = 1.6;
      [-1, 1].forEach((s) => { g.add(at(cyl(0.015, 0.015, h, m.metal, 8), s * w / 2, h / 2, 0)); g.add(at(box(0.04, 0.03, 0.45, m.metal), s * w / 2, 0.06, 0)); });
      const bar = cyl(0.013, 0.013, w, m.metal, 8);
      bar.rotation.z = Math.PI / 2;
      g.add(at(bar, 0, h, 0));
      g.add(at(rbox(w - 0.04, 0.03, 0.4, m.wood, 0.008), 0, 0.12, 0));
      const cols = [m.fabric, m.linen, m.fabric2, m.black, std('#c9b79c', 0.95), m.white];
      const k = Math.max(3, Math.floor((w - 0.2) / 0.11));
      for (let i = 0; i < k; i++) {
        const x = -w / 2 + 0.12 + i * (w - 0.24) / Math.max(1, k - 1), len = 0.75 + ((i * 7) % 4) * 0.08;
        g.add(at(rbox(0.04, len, 0.42, cols[i % cols.length], 0.015), x, h - 0.05 - len / 2, 0));
      }
      [[-0.3, '#6e5a48'], [0.05, '#2f2b28'], [0.35, '#c7b8a6']].forEach(([x, c]) => g.add(at(rbox(0.12, 0.1, 0.28, std(c, 0.7), 0.03), x * w / 1.4, 0.2, 0)));
      return g;
    },
    whiteboard(m, w = 1.8, h = 1.0) {
      const g = new T3.Group();
      const alu = std('#c6c9cc', 0.3, 0.8);
      g.add(at(box(w, h, 0.025, alu), 0, 0, 0));
      g.add(at(new T3.Mesh(new T3.PlaneGeometry(w - 0.04, h - 0.04), std('#fbfbfa', 0.22)), 0, 0, 0.0128));
      g.add(at(box(w * 0.6, 0.025, 0.06, alu), 0, -h / 2 - 0.01, 0.03));
      [['#2b4a7a', -0.3, 0.18, 0.5], ['#2b4a7a', -0.35, 0.06, 0.35], ['#b23b3b', 0.2, -0.1, 0.4], ['#2b2b2b', -0.25, -0.22, 0.25]].forEach(([c, x, y, l]) => g.add(at(box(l * w / 1.8, 0.012, 0.002, std(c, 0.6)), x * w / 1.8, y * h, 0.0135)));
      return g;
    },
    barberChair(m) {
      const g = new T3.Group();
      g.add(at(cyl(0.3, 0.32, 0.04, m.chrome, 32), 0, 0.02, 0));
      g.add(at(cyl(0.07, 0.09, 0.3, m.chrome, 16), 0, 0.19, 0));
      g.add(at(rbox(0.58, 0.14, 0.54, m.leather, 0.04), 0, 0.42, 0));
      g.add(at(rbox(0.56, 0.1, 0.5, m.leather, 0.04), 0, 0.53, 0.02));
      const b = rbox(0.52, 0.66, 0.12, m.leather, 0.05);
      b.rotation.x = -0.18;
      g.add(at(b, 0, 0.86, -0.27));
      g.add(at(rbox(0.26, 0.14, 0.1, m.leather, 0.04), 0, 1.28, -0.35));
      g.add(at(box(0.03, 0.16, 0.03, m.chrome), 0, 1.18, -0.35));
      [-1, 1].forEach((s) => { g.add(at(rbox(0.08, 0.06, 0.5, m.leather, 0.02), s * 0.33, 0.68, 0.02)); g.add(at(box(0.03, 0.14, 0.03, m.chrome), s * 0.33, 0.58, 0.2)); g.add(at(box(0.03, 0.14, 0.03, m.chrome), s * 0.33, 0.58, -0.15)); });
      g.add(at(box(0.42, 0.025, 0.16, m.chrome), 0, 0.2, 0.42));
      const bar = box(0.03, 0.3, 0.03, m.chrome);
      bar.rotation.x = -0.7;
      g.add(at(bar, 0, 0.3, 0.32));
      return g;
    },
    massageTable(m) {
      const g = new T3.Group();
      g.add(at(rbox(1.9, 0.1, 0.7, m.fabric, 0.04), 0, 0.72, 0));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.05, 0.67, 0.05, m.wood), s * 0.85, 0.335, t * 0.28))));
      [-1, 1].forEach((t) => g.add(at(box(1.7, 0.04, 0.03, m.wood), 0, 0.2, t * 0.28)));
      const hr = new T3.Mesh(new T3.TorusGeometry(0.12, 0.045, 10, 28), m.fabric);
      hr.rotation.x = Math.PI / 2;
      hr.scale.set(1, 1.2, 1);
      g.add(at(hr, 1.1, 0.74, 0));
      g.add(at(box(0.04, 0.04, 0.2, m.wood), 1.0, 0.68, 0));
      const tw = cyl(0.06, 0.06, 0.5, m.linen, 16);
      tw.rotation.x = Math.PI / 2;
      g.add(at(tw, -0.75, 0.83, 0));
      return g;
    },
    dentalChair(m) {
      const g = new T3.Group();
      g.add(at(rbox(0.5, 0.12, 0.9, m.white, 0.03), 0, 0.06, 0));
      g.add(at(rbox(0.34, 0.3, 0.4, m.white, 0.04), 0, 0.27, -0.05));
      g.add(at(rbox(0.6, 0.12, 0.55, m.fabric, 0.05), 0, 0.5, 0));
      const lr = rbox(0.5, 0.1, 0.62, m.fabric, 0.05);
      lr.rotation.x = 0.38;
      g.add(at(lr, 0, 0.4, 0.55));
      const bk = rbox(0.58, 0.1, 0.78, m.fabric, 0.05);
      bk.rotation.x = 0.55;
      g.add(at(bk, 0, 0.72, -0.6));
      const hd = rbox(0.28, 0.09, 0.26, m.fabric, 0.04);
      hd.rotation.x = 0.4;
      g.add(at(hd, 0, 1.0, -1.08));
      [-1, 1].forEach((s) => g.add(at(rbox(0.07, 0.06, 0.4, m.white, 0.02), s * 0.34, 0.66, -0.05)));
      g.add(at(cyl(0.03, 0.03, 1.9, m.white, 10), 0.5, 0.95, -0.3));
      g.add(at(box(0.04, 0.04, 0.9, m.white), 0.5, 1.88, 0.12));
      const lh = rbox(0.32, 0.08, 0.14, m.white, 0.03);
      lh.rotation.x = 0.5;
      g.add(at(lh, 0.3, 1.82, 0.55));
      const ll = new T3.Mesh(new T3.PlaneGeometry(0.26, 0.08), m.shadeM.clone());
      ll.rotation.x = Math.PI / 2 + 0.5; ll.userData.glow = true;
      g.add(at(ll, 0.3, 1.77, 0.57));
      g.add(at(rbox(0.36, 0.03, 0.26, m.white, 0.01), 0.55, 0.9, 0.35));
      g.add(at(cyl(0.02, 0.02, 0.4, m.white, 8), 0.55, 0.7, 0.35));
      return g;
    },
    treadmill(m) {
      const g = new T3.Group();
      g.add(at(rbox(0.8, 0.18, 1.8, m.black, 0.03), 0, 0.12, 0));
      g.add(at(box(0.56, 0.01, 1.6, std('#2c2d2f', 0.9)), 0, 0.215, -0.02));
      [-1, 1].forEach((s) => {
        const u = box(0.06, 1.15, 0.06, m.black);
        u.rotation.x = -0.18;
        g.add(at(u, s * 0.36, 0.72, 0.72));
        const hr = box(0.04, 0.04, 0.5, std('#9ea2a6', 0.3, 0.8));
        g.add(at(hr, s * 0.36, 1.05, 0.45));
      });
      const con = rbox(0.82, 0.08, 0.32, m.black, 0.03);
      con.rotation.x = 0.55;
      g.add(at(con, 0, 1.3, 0.78));
      const scr = new T3.Mesh(new T3.PlaneGeometry(0.34, 0.16), std('#1b3a4a', 0.2, 0, { emissive: '#204a60', emissiveIntensity: 0.6 }));
      scr.rotation.x = 0.55 - Math.PI / 2;
      g.add(at(scr, 0, 1.345, 0.76));
      return g;
    },
    gymBench(m) {
      const g = new T3.Group();
      g.add(at(rbox(0.3, 0.1, 1.2, m.leather, 0.04), 0, 0.45, 0.1));
      g.add(at(box(0.08, 0.06, 1.1, m.frame), 0, 0.37, 0.1));
      [[-0.4], [0.6]].forEach(([z]) => { g.add(at(box(0.06, 0.34, 0.06, m.frame), 0, 0.17, z)); g.add(at(box(0.5, 0.04, 0.06, m.frame), 0, 0.02, z)); });
      const steel = std('#a8acb0', 0.25, 0.9);
      [-1, 1].forEach((s) => { g.add(at(box(0.05, 1.25, 0.05, m.frame), s * 0.5, 0.625, -0.55)); g.add(at(box(0.05, 0.03, 0.5, m.frame), s * 0.5, 0.015, -0.55)); g.add(at(box(0.04, 0.04, 0.1, steel), s * 0.5, 1.08, -0.5)); });
      const bar = cyl(0.014, 0.014, 1.7, steel, 10);
      bar.rotation.z = Math.PI / 2;
      g.add(at(bar, 0, 1.12, -0.5));
      [-1, 1].forEach((s) => [0, 1].forEach((k) => { const p = cyl(0.2 - k * 0.04, 0.2 - k * 0.04, 0.035, m.black, 28); p.rotation.z = Math.PI / 2; g.add(at(p, s * (0.64 + k * 0.04), 1.12, -0.5)); }));
      return g;
    },
    kidsTable(m) {
      const g = new T3.Group();
      g.add(at(rbox(0.8, 0.03, 0.55, m.wood, 0.01), 0, 0.5, 0));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(cyl(0.022, 0.022, 0.49, m.white, 10), s * 0.34, 0.245, t * 0.22))));
      [['#9ec7d9', -1], ['#f2b8a2', 1]].forEach(([c, t]) => {
        const ch = new T3.Group(), mt = std(c, 0.7);
        ch.add(at(rbox(0.3, 0.03, 0.3, mt, 0.01), 0, 0.3, 0));
        ch.add(at(rbox(0.3, 0.24, 0.03, mt, 0.01), 0, 0.45, -0.14));
        legs4(ch, m.white, 0.12, 0.12, 0.29, 0.014);
        g.add(at(ch, 0, 0, t * 0.42, t > 0 ? Math.PI : 0));
      });
      g.add(at(rbox(0.2, 0.01, 0.28, m.white, 0.003), -0.12, 0.52, 0));
      [['#d9534f', 0.1], ['#4a7bd0', 0.14], ['#e2b33c', 0.18]].forEach(([c, x]) => g.add(at(rot(cyl(0.006, 0.006, 0.12, std(c, 0.6), 6), 0, 0, Math.PI / 2), x, 0.52, 0.05)));
      return g;
    },
    tapchan(m) {
      const g = new T3.Group(), W = 2.0, D = 1.6;
      g.add(at(rbox(W, 0.1, D, m.wood, 0.01), 0, 0.4, 0));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.08, 0.35, 0.08, m.wood), s * (W / 2 - 0.04), 0.175, t * (D / 2 - 0.04)))));
      // panjara: artqı hám eki qaptal
      const rail = (len, x, z, ry) => {
        const r = new T3.Group();
        r.add(at(box(len, 0.04, 0.04, m.wood), 0, 0.82, 0));
        const k = Math.floor(len / 0.2);
        for (let i = 0; i <= k; i++) r.add(at(box(0.025, 0.37, 0.025, m.wood), -len / 2 + i * len / k, 0.635, 0));
        g.add(at(r, x, 0, z, ry));
      };
      rail(W, 0, -D / 2 + 0.02, 0);
      rail(D, -W / 2 + 0.02, 0, Math.PI / 2);
      rail(D, W / 2 - 0.02, 0, Math.PI / 2);
      g.add(at(rbox(W - 0.1, 0.06, D - 0.1, m.fabric, 0.02), 0, 0.48, 0));
      for (let i = 0; i < 4; i++) { const p = rbox(0.42, 0.3, 0.13, m.fabric2, 0.06); p.rotation.x = -0.25; g.add(at(p, -0.7 + i * 0.47, 0.65, -D / 2 + 0.14)); }
      [-1, 1].forEach((s) => { const p = cyl(0.08, 0.08, 0.55, m.fabric2, 16); p.rotation.x = Math.PI / 2; g.add(at(p, s * (W / 2 - 0.15), 0.59, 0.1)); });
      g.add(at(rbox(0.9, 0.04, 0.6, m.wood, 0.01), 0, 0.77, 0.15));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.add(at(box(0.04, 0.26, 0.04, m.wood), s * 0.38, 0.64, 0.15 + t * 0.24))));
      [[-0.15, 0], [0.12, 0.08], [0.2, -0.1]].forEach(([x, z], i) => g.add(at(cyl(i ? 0.035 : 0.06, i ? 0.03 : 0.05, i ? 0.05 : 0.1, m.white, 14), x, 0.79 + (i ? 0.025 : 0.05), 0.15 + z)));
      return g;
    },
    reception(m, w = 2.4) {
      const g = new T3.Group();
      g.add(at(rbox(w, 1.05, 0.6, m.white, 0.01), 0, 0.525, 0));
      g.add(at(rbox(w + 0.06, 0.04, 0.34, m.wood, 0.01), 0, 1.07, 0.16));
      g.add(at(box(w - 0.1, 0.05, 0.01, m.metal), 0, 0.2, 0.301));
      return g;
    },
    bath(m) {
      const g = new T3.Group();
      g.add(at(rbox(1.7, 0.56, 0.78, m.white, 0.08), 0, 0.28, 0));
      g.add(at(rbox(1.55, 0.1, 0.62, std('#e7ecef', 0.2), 0.06), 0, 0.52, 0));
      return g;
    },
    vanity(m) {
      const g = new T3.Group();
      g.add(at(rbox(1.0, 0.5, 0.48, m.wood, 0.01), 0, 0.6, 0));
      g.add(at(rbox(1.02, 0.03, 0.5, m.marble, 0.008), 0, 0.865, 0));
      g.add(at(rbox(0.45, 0.12, 0.34, m.white, 0.05), 0, 0.92, 0.02));
      g.add(at(cyl(0.012, 0.012, 0.2, m.metal, 8), 0, 0.98, -0.16));
      return g;
    }
  };

  // diywalǵa jaqın qoyıw: u — diywal boyınsha, n — diywaldan, face: 'in' (bólmege qaraydı) yamasa 'wall' (diywalǵa qaraydı)
  function place(group, room, wall, u, n, obj, face = 'in', y = 0) {
    const f = frame(room, wall);
    obj.position.copy(wallPoint(f, u, n, y));
    obj.rotation.y = faceRot(face === 'in' ? f.n : f.n.clone().negate());
    group.add(obj);
    return obj;
  }

  function buildFurniture(G, room, S, ops, m) {
    const F = FT; // hár bólek belgilenedi
    const acc = room.accent || 'back';
    const af = frame(room, acc);
    const aLen = af.len;
    const sides = M.WALLS.filter((w) => w !== acc && w !== M.OPP[acc]);
    const D = M.wallLen(room, sides[0]);
    const H = +room.dims.H;
    const blocked = (w) => ops[w] && ops[w].length > 0;
    const sideFree = sides.find((w) => !blocked(w));
    const pt = 0.03; // panel qalıńlıǵı + bos
    const c = aLen / 2;
    const kind = room.furn;
    if (kind === 'living') {
      const tw = Math.min(1.8, aLen * 0.42);
      place(G, room, acc, c, pt + 0.22, F.tvstand(m, tw));
      place(G, room, acc, c, pt + 0.02, F.tv(m, Math.min(1.45, aLen * 0.3)), 'in', 1.3);
      if (D >= 2.8) {
        const sw = Math.min(2.4, aLen * 0.5);
        const sn = M.clamp(D * 0.68, 2.2, D - 0.55);
        place(G, room, acc, c, sn, F.sofa(m, sw), 'wall');
        place(G, room, acc, c, sn - 1.05, F.coffee(m));
        place(G, room, acc, c, sn - 0.75, F.rug(m, Math.min(2.8, aLen * 0.6), Math.min(2.0, D * 0.5)));
        if (aLen >= 3.8) { const a = place(G, room, acc, c + sw / 2 + 0.75, sn - 1.0, F.armchair(m), 'wall'); a.rotation.y += 0.9; }
        if (aLen >= 3.4) place(G, room, acc, c - sw / 2 - 0.35, sn + 0.05, F.lamp(m));
      }
      if (aLen >= 3) place(G, room, acc, aLen - 0.4, 0.4, F.plant(m));
    } else if (kind === 'bedroom') {
      const bw = aLen >= 3.4 ? 1.8 : 1.4;
      if (D >= 2.8) {
        place(G, room, acc, c, pt + 0.12 + 1.05, F.bed(m, bw), 'in');
        place(G, room, acc, c, pt + 0.12 + 1.15, F.rug(m, Math.min(aLen * 0.75, bw + 1.2), 1.8));
        if (aLen >= bw + 1.3) { place(G, room, acc, c - bw / 2 - 0.42, pt + 0.25, F.nightstand(m)); place(G, room, acc, c + bw / 2 + 0.42, pt + 0.25, F.nightstand(m)); }
      }
      if (sideFree && M.wallLen(room, sideFree) >= 2.4 && aLen >= 3.2) {
        const sl = M.wallLen(room, sideFree);
        place(G, room, sideFree, sl * 0.6, 0.32, F.wardrobe(m, Math.min(2.0, sl * 0.45), Math.min(2.3, H - 0.2)));
      }
    } else if (kind === 'kitchen') {
      place(G, room, acc, c, pt + 0.3, F.counter(m, Math.max(1.2, aLen - 0.1)));
      if (D >= 2.6) {
        const tn = M.clamp(D * 0.62, 1.6, D - 0.9);
        place(G, room, acc, c, tn, F.table(m, 1.4, 0.85));
        [[-0.4, -0.6], [0.4, -0.6]].forEach(([x]) => place(G, room, acc, c + x, tn - 0.62, F.chair(m), 'wall').rotation.y += Math.PI);
        [[-0.4], [0.4]].forEach(([x]) => place(G, room, acc, c + x, tn + 0.62, F.chair(m), 'wall'));
      }
    } else if (kind === 'hall') {
      place(G, room, acc, c, pt + 0.2, F.counter(m, Math.min(1.4, aLen * 0.4), true)).scale.set(1, 0.95, 0.6);
      place(G, room, acc, c, pt + 0.03, F.mirror(m, 0.75, 0, true), 'in', 1.55);
      if (aLen > 2.6) place(G, room, acc, aLen - 0.4, 0.35, F.plant(m, 1.0));
    } else if (kind === 'kids') {
      if (sideFree) { const sl = M.wallLen(room, sideFree); place(G, room, sideFree, Math.min(sl - 1.1, sl * 0.62), pt + 0.5, F.bed(m, 0.9, 2.0)); }
      place(G, room, acc, c, pt + 0.38, F.desk(m, 1.2, 0.6));
      place(G, room, acc, c, pt + 0.9, F.chair(m), 'wall');
      place(G, room, acc, c, Math.min(D * 0.55, 2), F.rug(m, 1.6, 1.4));
    } else if (kind === 'office') {
      if (D >= 3) {
        place(G, room, acc, c, pt + 1.15, F.desk(m, 1.6, 0.8), 'wall');
        place(G, room, acc, c, pt + 0.5, F.officeChair(m), 'in');
        [-0.45, 0.45].forEach((x) => place(G, room, acc, c + x, pt + 1.95, F.chair(m), 'wall'));
      }
      if (sideFree) { const sl = M.wallLen(room, sideFree); place(G, room, sideFree, sl / 2, 0.22, F.shelf(m, Math.min(1.8, sl * 0.5), Math.min(2.1, H - 0.3))); }
      if (aLen >= 3) place(G, room, acc, aLen - 0.4, 0.4, F.plant(m));
    } else if (kind === 'office2') {
      const nx = Math.max(1, Math.floor((aLen - 1.2) / 1.9)), ny = Math.max(1, Math.floor((D - 1.6) / 2.2));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const u = (aLen - (nx - 1) * 1.9) / 2 + i * 1.9, n = 1.4 + j * 2.2;
        place(G, room, acc, u, n, F.desk(m, 1.4, 0.7), 'wall');
        place(G, room, acc, u, n - 0.6, F.officeChair(m), 'in');
      }
    } else if (kind === 'conference') {
      const tl = Math.min(aLen - 2, 4.2);
      if (D >= 3.5 && tl > 1.5) {
        const t = place(G, room, acc, c, D * 0.55, F.table(m, 1.2, tl), 'in');
        const k = Math.floor(tl / 0.75);
        for (let i = 0; i < k; i++) {
          const off = -tl / 2 + 0.4 + i * (tl - 0.8) / Math.max(1, k - 1);
          place(G, room, acc, c - 0.95, D * 0.55 + off, F.officeChair(m), 'in').rotation.y += Math.PI / 2 * (acc === 'back' ? -1 : -1);
          place(G, room, acc, c + 0.95, D * 0.55 + off, F.officeChair(m), 'in').rotation.y += Math.PI / 2;
        }
        t.rotation.y += Math.PI / 2;
      }
      place(G, room, acc, c, pt + 0.02, F.tv(m, Math.min(2.0, aLen * 0.3)), 'in', 1.45);
    } else if (kind === 'reception') {
      place(G, room, acc, c, pt + 1.3, F.reception(m, Math.min(2.6, aLen * 0.42)), 'wall');
      place(G, room, acc, c, pt + 0.5, F.officeChair(m), 'in');
      if (sideFree && D >= 3.2) { const sl = M.wallLen(room, sideFree); place(G, room, sideFree, sl / 2, 0.55, F.sofa(m, Math.min(2.2, sl * 0.45))); }
      if (aLen >= 3) { place(G, room, acc, 0.45, 0.45, F.plant(m)); place(G, room, acc, aLen - 0.45, 0.45, F.plant(m)); }
    } else if (kind === 'cafe') {
      const sp = 2.1;
      const nx = Math.max(1, Math.floor((aLen - 1.4) / sp)), ny = Math.max(1, Math.floor((D - 1.6) / sp));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const u = (aLen - (nx - 1) * sp) / 2 + i * sp, n = 1.5 + j * sp;
        place(G, room, acc, u, n, F.roundTable(m, 0.42));
        place(G, room, acc, u, n - 0.6, F.chair(m), 'in');
        place(G, room, acc, u, n + 0.6, F.chair(m), 'wall');
      }
    } else if (kind === 'shop') {
      sides.forEach((w) => { if (blocked(w)) return; const sl = M.wallLen(room, w); const k = Math.max(1, Math.floor((sl - 1) / 1.7)); for (let i = 0; i < k; i++) place(G, room, w, (sl - (k - 1) * 1.7) / 2 + i * 1.7, 0.22, F.shelf(m, 1.6, Math.min(2.2, H - 0.3), 0.42)); });
      place(G, room, acc, c, pt + 1.1, F.reception(m, Math.min(2.2, aLen * 0.35)), 'wall');
    } else if (kind === 'salon') {
      const k = Math.max(1, Math.floor((aLen - 0.8) / 1.3));
      for (let i = 0; i < k; i++) {
        const u = (aLen - (k - 1) * 1.3) / 2 + i * 1.3;
        place(G, room, acc, u, pt + 0.03, F.mirror(m, 0.6, 1.0), 'in', 1.4);
        place(G, room, acc, u, pt + 0.25, F.counter(m, 0.9, true)).scale.set(1, 0.9, 0.5);
        place(G, room, acc, u, pt + 0.95, F.barberChair(m), 'wall');
      }
    } else if (kind === 'class') { // doska hám partalar qatarı
      place(G, room, acc, c, pt + 0.02, F.whiteboard(m, Math.min(2.4, aLen * 0.4), Math.min(2.4, aLen * 0.4) * 0.55), 'in', 1.45);
      place(G, room, acc, c - Math.min(2.4, aLen * 0.4) / 2 - 0.6, pt + 0.7, F.desk(m, 1.2, 0.6), 'wall');
      const cols = Math.max(1, Math.floor((aLen - 0.8) / 1.6)), rows = Math.max(1, Math.floor((D - 2.6) / 1.3));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const u = (aLen - (cols - 1) * 1.6) / 2 + i * 1.6, n = 2.4 + j * 1.3;
        place(G, room, acc, u, n, F.table(m, 1.2, 0.55), 'in');
        [-0.3, 0.3].forEach((x) => place(G, room, acc, u + x, n + 0.45, F.chair(m), 'wall'));
      }
    } else if (kind === 'gym') { // júgiriw jolaqları diywalǵa qarap, ortada trenajer orınlıqları
      const k = Math.max(1, Math.min(6, Math.floor((aLen - 1) / 1.15)));
      for (let i = 0; i < k; i++) place(G, room, acc, (aLen - (k - 1) * 1.15) / 2 + i * 1.15, pt + 1.35, F.treadmill(m), 'wall');
      const b = Math.max(1, Math.min(4, Math.floor((aLen - 1) / 2.2)));
      if (D >= 5) for (let i = 0; i < b; i++) place(G, room, acc, (aLen - (b - 1) * 2.2) / 2 + i * 2.2, Math.min(D - 1.2, 4.2), F.gymBench(m), 'in');
      if (aLen >= 3) { place(G, room, acc, 0.45, 0.45, F.plant(m)); place(G, room, acc, aLen - 0.45, 0.45, F.plant(m)); }
    } else if (kind === 'bath') {
      place(G, room, acc, c, pt + 0.26, F.vanity(m));
      place(G, room, acc, c, pt + 0.03, F.mirror(m, 0.7, 0.9), 'in', 1.55);
      if (sideFree) { const sl = M.wallLen(room, sideFree); if (sl >= 1.8) place(G, room, sideFree, sl - 0.9, pt + 0.4, F.bath(m)); }
    }
  }

  window.NeoEngine = Engine;
  window.NeoEngine.frame = frame;
})();
