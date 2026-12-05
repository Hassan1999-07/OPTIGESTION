'use strict';
/* OptiGestion Pro — VIP vision simulator: progressive lens zones, treatments (anti-reflection,
   blue light), photochromic & sun tints, polarisation. Uses real photos (the shop's own, or bundled ones). */
(function (OG) {
  const U = OG.u, ui = OG.ui, esc = U.esc, I = ui.icon, A = OG.act;
  const tr = s => (OG.i18n && OG.i18n.mode === 'ar') ? OG.tAr(s) : s;

  // y0: height where the side blur starts at the lens edge; yc: corridor height; corr / near: half widths of the clear corridor and reading zone
  // four progressive designs, from entry level to top of the range: the blur zones start at about mid-height on the edge; the higher the range, the narrower they are
  const DESIGNS = {
    standard: { label: 'Standard', range: 'Entrée de gamme', dots: 1, y0: 0.40, yc: 0.62, corr: 0.10, near: 0.20, blur: 1 },
    confort: { label: 'Confort', range: 'Milieu de gamme', dots: 2, y0: 0.44, yc: 0.64, corr: 0.145, near: 0.25, blur: 0.82 },
    premium: { label: 'Premium', range: 'Haut de gamme', dots: 3, y0: 0.47, yc: 0.66, corr: 0.195, near: 0.30, blur: 0.65 },
    elite: { label: 'Excellence', range: 'Très haut de gamme', dots: 4, y0: 0.50, yc: 0.68, corr: 0.245, near: 0.35, blur: 0.5 }
  };
  const TINTS = {
    gris: { label: 'Gris', rgb: [88, 90, 96] }, brun: { label: 'Brun (marron)', rgb: [122, 82, 46] }, vert: { label: 'Vert G-15', rgb: [72, 98, 72] },
    bleu: { label: 'Bleu saphir', rgb: [56, 86, 140] }, violet: { label: 'Améthyste', rgb: [110, 78, 140] }, ambre: { label: 'Ambre', rgb: [196, 128, 40] },
    rose: { label: 'Rose', rgb: [196, 112, 132] }, jaune: { label: 'Jaune', rgb: [222, 190, 58] }
  };
  const CATS = { 1: 0.22, 2: 0.38, 3: 0.52, 4: 0.66 };
  const TREATS = { ar: 'Antireflet', blue: 'Lumière bleue', miroir: 'Miroir', hydro: 'Hydrophobe', rayure: 'Anti-rayure', drive: 'Drive (conduite)', photo: 'Photochromique', sun: 'Solaire', polar: 'Polarisé' };
  const V = { glare: 0.7, design: 'premium', add: 2, zones: false, phone: true, treat: 'ar', sun: 0.8, tint: 'gris', cat: 3, grad: false, polar: true, scene: 'water', pscene: 'rue', arScene: 'interieur', pview: 'detail', corrLen: 'std', bifocal: '', cmp: false, couloir: true, reel: false };
  OG.VISION = V;

  // ---------------------------------------------------------------- scenes (cached offscreen canvases)
  // pictures kept for speed, with a memory limit: the oldest go first (resizing the window used to pile them up)
  const cache = (() => {
    const m = new Map(), LIMIT = 96 * 1048576; let bytes = 0;
    const size = v => { const c = v && (v.c || v); let b = c && c.width ? c.width * c.height * 4 : 0; if (v && v._d) b += v._d.length; return b; };
    return {
      has: k => m.has(k),
      get: k => { if (!m.has(k)) return undefined; const e = m.get(k); m.delete(k); m.set(k, e); return e.v; },
      set: (k, v) => {
        if (m.has(k)) { bytes -= m.get(k).b; m.delete(k); }
        const b = size(v); m.set(k, { v, b }); bytes += b;
        for (const [ok, e] of m) { if (bytes <= LIMIT || m.size <= 1) break; if (ok === k) continue; m.delete(ok); bytes -= e.b; }
        return this;
      },
      clear: () => { m.clear(); bytes = 0; },
      get size() { return m.size; }, get bytes() { return bytes; }
    };
  })();
  OG.visionCache = cache;
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function textLines(x, y, w, n, gap, col, h = 3) { return ctx => { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const lw = w * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + x))); ctx.fillRect(x, y + i * gap, lw, h); } }; }
  function sceneOffice(w, h) {
    const c = canvas(w, h), x = c.getContext('2d');
    // wall
    x.fillStyle = '#e9e2d6'; x.fillRect(0, 0, w, h);
    // window (far vision)
    const wy = h * 0.03, wh = h * 0.40, wx = w * 0.06, ww = w * 0.88;
    const sky = x.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, '#6fb2ee'); sky.addColorStop(1, '#cfe7fb'); x.fillStyle = sky; x.fillRect(wx, wy, ww, wh);
    x.fillStyle = '#9fb3c6'; for (let i = 0; i < 9; i++) { const bx = wx + i * ww / 9, bh = wh * (0.35 + 0.4 * Math.abs(Math.sin(i * 2.3))); x.fillRect(bx + 4, wy + wh - bh, ww / 9 - 6, bh); }
    x.fillStyle = '#e7f2ff'; for (let i = 0; i < 9; i++) { const bx = wx + i * ww / 9; for (let r = 0; r < 7; r++) for (let q = 0; q < 3; q++) if ((r + q + i) % 3) x.fillRect(bx + 10 + q * (ww / 9 - 20) / 3, wy + wh - 18 - r * 14, 6, 7); }
    // far sign with text (shows blur)
    x.fillStyle = '#0b6bcb'; x.fillRect(wx + ww * 0.30, wy + wh * 0.18, ww * 0.40, wh * 0.20);
    x.fillStyle = '#fff'; x.font = `bold ${Math.round(wh * 0.12)}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OPTIQUE · بصريات', wx + ww * 0.5, wy + wh * 0.28);
    x.strokeStyle = '#f7f3ec'; x.lineWidth = 8; x.strokeRect(wx, wy, ww, wh); x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.stroke();
    // desk + laptop (intermediate)
    const dy = h * 0.60; const desk = x.createLinearGradient(0, dy, 0, h); desk.addColorStop(0, '#b9875a'); desk.addColorStop(1, '#8c5f3a'); x.fillStyle = desk; x.fillRect(0, dy, w, h - dy);
    const lx = w * 0.18, ly = h * 0.43, lw = w * 0.64, lh = h * 0.24;
    x.fillStyle = '#2b2f36'; x.fillRect(lx - 8, ly - 8, lw + 16, lh + 16);
    const scr = x.createLinearGradient(0, ly, 0, ly + lh); scr.addColorStop(0, '#f7fbff'); scr.addColorStop(1, '#e5efff'); x.fillStyle = scr; x.fillRect(lx, ly, lw, lh);
    x.fillStyle = '#0b6bcb'; x.fillRect(lx, ly, lw, lh * 0.14);
    x.fillStyle = '#fff'; x.font = `bold ${Math.round(lh * 0.09)}px Arial`; x.textAlign = 'left'; x.fillText('OptiGestion Pro', lx + 10, ly + lh * 0.075);
    textLines(lx + 14, ly + lh * 0.24, lw * 0.6, 7, lh * 0.1, '#8592a6', Math.max(2, lh * 0.035))(x);
    x.fillStyle = '#3a3f47'; x.beginPath(); x.moveTo(lx - 30, ly + lh + 8); x.lineTo(lx + lw + 30, ly + lh + 8); x.lineTo(lx + lw + 60, ly + lh + 30); x.lineTo(lx - 60, ly + lh + 30); x.fill();
    // newspaper (near)
    const ny = h * 0.73, nx = w * 0.10, nw = w * 0.80, nh = h * 0.30;
    x.save(); x.translate(nx + nw / 2, ny + nh / 2); x.rotate(-0.03); x.fillStyle = '#fbfaf6'; x.shadowColor = '#0004'; x.shadowBlur = 12; x.fillRect(-nw / 2, -nh / 2, nw, nh); x.restore();
    x.fillStyle = '#1d232c'; x.font = `bold ${Math.round(nh * 0.12)}px Georgia, serif`; x.textAlign = 'left'; x.fillText('Le Matin — الصباح', nx + 16, ny + nh * 0.13);
    x.font = `${Math.max(8, Math.round(nh * 0.055))}px Georgia, serif`; x.fillStyle = '#333';
    const words = 'La vision de près demande une addition adaptée. Les verres progressifs offrent une vision nette de loin, à mi-distance et de près sans changer de lunettes.'.split(' ');
    for (let r = 0; r < 8; r++) { let s = ''; for (let k = 0; k < 14; k++) s += words[(r * 7 + k) % words.length] + ' '; x.fillText(s, nx + 16, ny + nh * 0.25 + r * nh * 0.085, nw - 30); }
    return c;
  }
  function sceneOutdoor(w, h, glare) {
    const c = canvas(w, h), x = c.getContext('2d');
    const sky = x.createLinearGradient(0, 0, 0, h * 0.48); sky.addColorStop(0, '#3f8fe0'); sky.addColorStop(1, '#bfe0fb'); x.fillStyle = sky; x.fillRect(0, 0, w, h * 0.48);
    const sun = x.createRadialGradient(w * 0.78, h * 0.14, 2, w * 0.78, h * 0.14, h * 0.22); sun.addColorStop(0, '#fffef2'); sun.addColorStop(0.25, '#fff4b8'); sun.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = sun; x.fillRect(0, 0, w, h * 0.5);
    x.fillStyle = '#7a93a8'; x.beginPath(); x.moveTo(0, h * 0.42); for (let i = 0; i <= 10; i++) x.lineTo(i * w / 10, h * (0.36 + 0.05 * Math.abs(Math.sin(i * 1.9)))); x.lineTo(w, h * 0.48); x.lineTo(0, h * 0.48); x.fill();
    const sea = x.createLinearGradient(0, h * 0.48, 0, h * 0.72); sea.addColorStop(0, '#2c78b8'); sea.addColorStop(1, '#3fa0c9'); x.fillStyle = sea; x.fillRect(0, h * 0.48, w, h * 0.24);
    // fish visible under the surface only without glare
    x.fillStyle = 'rgba(255,170,60,.85)'; for (let i = 0; i < 4; i++) { const fx = w * (0.2 + i * 0.18), fy = h * (0.6 + 0.03 * (i % 2)); x.beginPath(); x.ellipse(fx, fy, 14, 6, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(fx - 12, fy); x.lineTo(fx - 22, fy - 7); x.lineTo(fx - 22, fy + 7); x.fill(); }
    const sand = x.createLinearGradient(0, h * 0.72, 0, h); sand.addColorStop(0, '#ecd6a4'); sand.addColorStop(1, '#d9b87c'); x.fillStyle = sand; x.fillRect(0, h * 0.72, w, h * 0.28);
    x.fillStyle = '#555c66'; x.beginPath(); x.moveTo(w * 0.35, h); x.lineTo(w * 0.47, h * 0.74); x.lineTo(w * 0.53, h * 0.74); x.lineTo(w * 0.65, h); x.fill();
    x.fillStyle = '#f3f3f3'; for (let i = 0; i < 4; i++) { const t = i / 4; x.fillRect(w * 0.5 - 2 - t * 3, h * (0.76 + t * 0.24), 4 + t * 6, h * 0.04); }
    // palm
    x.strokeStyle = '#6b4b2a'; x.lineWidth = 9; x.beginPath(); x.moveTo(w * 0.12, h); x.quadraticCurveTo(w * 0.10, h * 0.7, w * 0.16, h * 0.46); x.stroke();
    x.fillStyle = '#2f7d3b'; for (let i = 0; i < 6; i++) { x.save(); x.translate(w * 0.16, h * 0.46); x.rotate(-2.6 + i * 0.75); x.beginPath(); x.ellipse(40, 0, 44, 9, 0.25, 0, 7); x.fill(); x.restore(); }
    // sign
    x.fillStyle = '#fff'; x.fillRect(w * 0.70, h * 0.62, w * 0.22, h * 0.12); x.fillStyle = '#d93838'; x.font = `bold ${Math.round(h * 0.05)}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PLAGE', w * 0.81, h * 0.68);
    x.fillStyle = '#7a5a3a'; x.fillRect(w * 0.805, h * 0.74, 5, h * 0.1);
    if (glare) {
      const g = x.createLinearGradient(0, h * 0.48, 0, h * 0.72); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,.15)');
      x.fillStyle = g; x.beginPath(); x.moveTo(w * 0.62, h * 0.48); x.lineTo(w * 0.94, h * 0.48); x.lineTo(w * 1.05, h * 0.72); x.lineTo(w * 0.40, h * 0.72); x.fill();
      x.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 160; i++) { const px = w * (0.35 + 0.6 * ((i * 37) % 100) / 100), py = h * (0.49 + 0.22 * ((i * 53) % 100) / 100); x.fillRect(px, py, 6 + (i % 5) * 3, 2); }
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(w * 0.47, h * 0.74); x.lineTo(w * 0.53, h * 0.74); x.lineTo(w * 0.62, h); x.lineTo(w * 0.38, h); x.fill();
    }
    return c;
  }
  function scene(kind, w, h) {
    const key = kind + ':' + Math.round(w) + 'x' + Math.round(h);
    if (!cache.has(key)) cache.set(key, kind === 'office' ? sceneOffice(w, h) : sceneOutdoor(w, h, kind === 'beachGlare'));
    return cache.get(key);
  }

  // ---------------------------------------------------------------- real photos
  // Three photo slots. The shop can use its own photos (Settings in the simulator);
  // bundled photos in img/vision/ are used otherwise, and the drawn scenes only as a last resort.
  const SLOTS = { street: 'Rue / extérieur (progressifs)', interior: 'Intérieur (antireflet, lumière bleue)', sun: 'Soleil et reflets (photochromique)', polar: 'Eau claire vue d’en haut (polarisé · pêche)', road: 'Route ensoleillée avec voiture (polarisé · route)' };
  const photos = {};
  function photoSrc(slot) { const own = (OG.db.settings.visionPhotos || {})[slot]; return own || (OG.VISION_BUNDLED || {})[slot] || ''; }
  function photo(slot) {
    const src = photoSrc(slot);
    if (!src) return null;
    let p = photos[slot];
    if (!p || p.src !== src) {
      p = photos[slot] = { src, img: new Image(), ok: false, failed: false };
      p.img.onload = () => { p.ok = true; cache.clear(); rep(); };
      p.img.onerror = () => { p.failed = true; };
      p.img.src = src;
    }
    return p.ok ? p.img : null;
  }
  OG.visionPhotoSlots = SLOTS;
  // the picture for a slot, cropped to cover w×h (falls back to a drawn scene)
  function view(slot, w, h, glare) {
    const key = 'v:' + slot + ':' + Math.round(w) + 'x' + Math.round(h) + (glare ? ':g' : '');
    if (cache.has(key)) return cache.get(key);
    const img = photo(slot) || (slot === 'road' ? photo('street') : null);
    let c;
    if (img) {
      c = canvas(w, h); const x = c.getContext('2d');
      const r = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * r, ih = img.naturalHeight * r;
      x.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      if (glare) addGlare(c);
    } else c = scene(slot === 'sun' ? (glare ? 'beachGlare' : 'beach') : 'office', w, h);
    cache.set(key, c);
    return c;
  }
  function blurred(src, px) {
    src._blur = src._blur || {};
    if (!src._blur[px]) { const c = canvas(src.width, src.height), x = c.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(src, 0, 0); src._blur[px] = c; }
    return src._blur[px];
  }
  // ---- pixel helpers for sun / polarised
  function lum(r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  function addGlare(c) { // stronger dazzle on bright, low-saturation areas (water, road)
    const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], g = p[i + 1], b = p[i + 2], L = lum(r, g, b) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
      const k = Math.max(0, L - 0.5) * 2.2 * (1 - sat * 0.6) + 0.12; // glare veil
      p[i] = r + (255 - r) * k; p[i + 1] = g + (255 - g) * k; p[i + 2] = b + (255 - b) * k;
    }
    x.putImageData(d, 0, 0);
  }
  // ---- glare that looks like real light, not like paint
  // smooth value noise (deterministic) used for ripples and shimmer
  function noise2(seed) {
    const P = new Uint8Array(512); let s0 = seed || 1; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
    const perm = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
    for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
    const G = Float32Array.from({ length: 256 }, () => r() * 2 - 1);
    const fade = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
      const a = G[P[P[X] + Y]], b = G[P[P[X + 1] + Y]], c = G[P[P[X] + Y + 1]], d = G[P[P[X + 1] + Y + 1]], u = fade(xf), v = fade(yf);
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    };
  }
  // Water seen without a polariser: the surface acts like a rippled mirror. Each ripple reflects a bit of sky
  // (more where we look at a grazing angle, i.e. further away) and the sun makes a path of glitter with a glow.
  // Only the water reflects: banks, stones and grass keep their colours.
  function surfaceGlare(src) {
    const W = src.width, H = src.height, c = canvas(W, H), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const d = x.getImageData(0, 0, W, H), p = d.data;
    // water mask: not green vegetation, not dry bright stone; softened
    const m = canvas(W, H), mx = m.getContext('2d'), md = mx.createImageData(W, H), mp = md.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], g = p[i + 1], b = p[i + 2], L = lum(r, g, b) / 255, sat = (Math.max(r, g, b) - Math.min(r, g, b)) / (Math.max(r, g, b) || 1);
      const veg = g > r * 1.12 && g > b * 1.25 && sat > 0.32 && L > 0.28, dry = L > 0.7 && sat < 0.2;
      mp[i] = mp[i + 1] = mp[i + 2] = veg || dry ? 0 : 255; mp[i + 3] = 255;
    }
    mx.putImageData(md, 0, 0);
    const ms = canvas(W, H), msx = ms.getContext('2d'); msx.filter = `blur(${Math.max(3, W / 90)}px)`; msx.drawImage(m, 0, 0);
    const mask = msx.getImageData(0, 0, W, H).data;
    const n1 = noise2(11), n2 = noise2(29), sc = 26 / W, sunX = 0.62, sunY = 0.18;
    const glow = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      const ty = y / H, graze = 0.7 + 0.27 * Math.pow(1 - ty, 1.2); // far away (top) = grazing = more mirror
      for (let xx = 0; xx < W; xx++) {
        const k = y * W + xx, i = k * 4, w = mask[i] / 255; if (w < 0.02) continue;
        // ripple slopes: elongated across the current, two scales
        const u = xx * sc, v = y * sc * 2.4;
        const sx = n1(u, v) * 0.9 + n2(u * 2.7, v * 2.7) * 0.45, sy = n1(u + 31.7, v + 7.1) * 0.9 + n2(u * 2.7 + 5, v * 2.7 + 9) * 0.45;
        const rip = Math.min(1, Math.max(0, 0.5 + 0.8 * sx)); const F = Math.min(0.97, graze * (0.62 + 0.45 * rip * rip)); // how much sky this ripple mirrors
        // reflected sky: pale blue-white, brighter toward the sun
        const toSun = Math.exp(-Math.pow((xx / W - sunX) / 0.22, 2) - Math.pow((ty - sunY) / 0.55, 2));
        const cl = 0.5 + 0.5 * n2(xx * sc * 0.25 + 40, y * sc * 0.6); // mirrored clouds
        const sr = 200 + 30 * cl + 25 * toSun, sg = 214 + 24 * cl + 17 * toSun, sb = 232 + 15 * cl + 8 * toSun;
        const a = Math.min(0.97, F * w * (0.25 + 1.05 * V.glare));
        p[i] = p[i] * (1 - a) + sr * a; p[i + 1] = p[i + 1] * (1 - a) + sg * a; p[i + 2] = p[i + 2] * (1 - a) + sb * a;
        // sun glitter: ripple facets that tilt exactly toward the sun
        const facet = Math.max(0, 1 - Math.hypot(sx - 0.35, sy + 0.1) * 2.6);
        const g = Math.pow(facet, 6) * toSun * 3.2 * w * (0.2 + 1.1 * V.glare);
        if (g > 0.02) glow[k] = Math.min(1.4, g);
      }
    }
    x.putImageData(d, 0, 0);
    // glitter: hard core plus a soft glow (light bleeding into the eye), added with « lighter »
    const gc = canvas(W, H), gx = gc.getContext('2d'), gd = gx.createImageData(W, H), gp = gd.data;
    for (let k = 0; k < glow.length; k++) { const v = Math.min(255, glow[k] * 255); gp[k * 4] = v; gp[k * 4 + 1] = v * 0.98; gp[k * 4 + 2] = v * 0.9; gp[k * 4 + 3] = 255; }
    gx.putImageData(gd, 0, 0);
    x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(gc, 0, 0);
    x.filter = `blur(${Math.max(4, W / 70)}px)`; x.globalAlpha = 0.9; x.drawImage(gc, 0, 0);
    x.filter = `blur(${Math.max(12, W / 22)}px)`; x.globalAlpha = 0.55; x.drawImage(gc, 0, 0); x.restore();
    return c;
  }
  // Road seen without a polariser: the asphalt far ahead shines like a sheet of light (the « mirage » of sunlit roads),
  // bright parts of the car flare; sky and trees stay natural.
  function roadGlare(src) {
    const W = src.width, H = src.height, c = canvas(W, H), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const d = x.getImageData(0, 0, W, H), p = d.data;
    const m = canvas(W, H), mx = m.getContext('2d'), md = mx.createImageData(W, H), mp = md.data;
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const i = (y * W + xx) * 4, r = p[i], g = p[i + 1], b = p[i + 2], L = lum(r, g, b) / 255, sat = (Math.max(r, g, b) - Math.min(r, g, b)) / (Math.max(r, g, b) || 1);
      const road = y > H * 0.45 && sat < 0.32 && L > 0.2 && L < 0.85 && !(g > r * 1.1 && g > b * 1.1);
      mp[i] = mp[i + 1] = mp[i + 2] = road ? 255 : 0; mp[i + 3] = 255;
    }
    mx.putImageData(md, 0, 0);
    const ms = canvas(W, H), msx = ms.getContext('2d'); msx.filter = `blur(${Math.max(3, W / 120)}px)`; msx.drawImage(m, 0, 0);
    const mask = msx.getImageData(0, 0, W, H).data, n1 = noise2(5), sc = 40 / W;
    const glow = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      const far = Math.max(0, 1 - (y / H - 0.42) / 0.5); // 1 near the horizon, 0 at the bottom
      for (let xx = 0; xx < W; xx++) {
        const k = y * W + xx, i = k * 4, w = mask[i] / 255;
        const L = lum(p[i], p[i + 1], p[i + 2]) / 255;
        if (L > 0.72 && y > H * 0.3) glow[k] = (L - 0.72) * 2.2; // chrome, windows, white lines flare
        if (w < 0.02) continue;
        const shimmer = 0.75 + 0.25 * n1(xx * sc * 0.35, y * sc * 3);
        const a = w * Math.min(0.92, (0.38 + 0.75 * Math.pow(far, 1.3)) * shimmer * (0.2 + 1.1 * V.glare));
        p[i] = p[i] * (1 - a) + 252 * a; p[i + 1] = p[i + 1] * (1 - a) + 250 * a; p[i + 2] = p[i + 2] * (1 - a) + 244 * a;
        glow[k] = Math.max(glow[k], a * a * 0.6);
      }
    }
    x.putImageData(d, 0, 0);
    const gc = canvas(W, H), gx = gc.getContext('2d'), gd = gx.createImageData(W, H), gp = gd.data;
    for (let k = 0; k < glow.length; k++) { const v = Math.min(255, glow[k] * 255); gp[k * 4] = v; gp[k * 4 + 1] = v; gp[k * 4 + 2] = v * 0.94; gp[k * 4 + 3] = 255; }
    gx.putImageData(gd, 0, 0);
    x.save(); x.globalCompositeOperation = 'lighter'; x.filter = `blur(${Math.max(6, W / 45)}px)`; x.globalAlpha = 0.7; x.drawImage(gc, 0, 0); x.restore();
    // the sun mirrored by the asphalt just ahead of the car: a blinding hot spot that spreads into the eye
    const hx = W * 0.5, hy = H * 0.66, kk = Math.min(1.3, V.glare / 0.7);
    x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = Math.min(1, kk);
    let g = x.createRadialGradient(hx, hy, 2, hx, hy, W * 0.55);
    g.addColorStop(0, 'rgba(255,253,245,1)'); g.addColorStop(0.12, 'rgba(255,250,238,.92)'); g.addColorStop(0.35, 'rgba(255,248,235,.55)'); g.addColorStop(0.7, 'rgba(255,248,235,.18)'); g.addColorStop(1, 'rgba(255,248,235,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // horizontal streak of light across the road (the eye's flare)
    x.translate(hx, hy); x.scale(1, 0.07);
    g = x.createRadialGradient(0, 0, 0, 0, 0, W * 0.62); g.addColorStop(0, 'rgba(255,255,250,.95)'); g.addColorStop(0.4, 'rgba(255,252,240,.45)'); g.addColorStop(1, 'rgba(255,250,240,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, W * 0.62, 0, 7); x.fill();
    x.restore();
    // veiling glare: the whole view loses contrast around the hot spot
    x.save(); x.globalCompositeOperation = 'soft-light'; x.fillStyle = `rgba(255,255,255,${(0.35 * kk).toFixed(2)})`; x.fillRect(0, 0, W, H); x.restore();
    return c;
  }
  function vivid(src) { // through a polariser: deeper sky, richer colours, no veil
    const c = canvas(src.width, src.height), x = c.getContext('2d'); x.filter = 'saturate(1.35) contrast(1.08) brightness(.96)'; x.drawImage(src, 0, 0); return c;
  }
  // Two panels like the lens makers' brochures: the scene fills the panel, the lens in the middle shows the effect.
  function paintPolar(x, W, H) {
    const water = V.scene === 'water', slot = water ? 'polar' : 'road';
    const gap = 14, pw = (W - gap) / 2, ph = H - 34;
    const panels = [[0, false], [pw + gap, true]];
    for (const [px, pol] of panels) {
      const key = 'pp:' + slot + ':' + Math.round(pw) + 'x' + Math.round(ph) + ':' + pol + ':' + V.tint + ':' + V.glare + ':' + (photos[slot] && photos[slot].ok);
      if (!cache.has(key)) {
        const c = canvas(pw, ph), cx = c.getContext('2d');
        const base = view(slot, pw, ph);
        const glare = water ? surfaceGlare(base) : roadGlare(base);
        cx.drawImage(glare, 0, 0); // outside the lens: what the naked eye sees
        const la = pw * 0.40, lb = ph * 0.30, lx = pw / 2, ly = ph * (water ? 0.62 : 0.55);
        cx.save(); lensPath(cx, lx, ly, la, lb); cx.clip();
        if (pol) { cx.drawImage(water ? polarise(base) : vivid(base), 0, 0); tint(cx, pw, ph, TINTS[V.tint].rgb.join(','), 0.22, false); }
        else { cx.drawImage(glare, 0, 0); tint(cx, pw, ph, TINTS[V.tint].rgb.join(','), 0.22, false); } // a plain sun lens darkens, but the glare is still there
        cx.restore();
        cx.save(); lensPath(cx, lx, ly, la, lb); cx.lineWidth = 2; cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.shadowColor = 'rgba(0,0,0,.35)'; cx.shadowBlur = 10; cx.stroke(); cx.restore();
        cache.set(key, c);
      }
      x.save(); x.beginPath(); x.roundRect(px, 0, pw, ph, 14); x.clip(); x.drawImage(cache.get(key), px, 0); x.restore();
    }
    x.save(); x.fillStyle = '#334155'; x.font = `bold ${Math.round(H * 0.042)}px "Segoe UI",Tahoma,Arial`; x.textAlign = 'center'; x.textBaseline = 'top';
    x.fillText(tr('Verre solaire normal'), pw / 2, ph + 8); x.fillText(tr('Verre polarisé'), pw + gap + pw / 2, ph + 8); x.restore();
  }
  function polarise(src) { // removes the glare reflected by water and road (lower part), deepens colours slightly
    const c = canvas(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0);
    const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H), p = d.data;
    const sm = canvas(W, H), smx = sm.getContext('2d'); smx.filter = 'blur(4px)'; smx.drawImage(src, 0, 0); const q = smx.getImageData(0, 0, W, H).data; // smooth glare map
    for (let y = 0; y < H; y++) {
      const t = y / H, wv = Math.min(1, Math.max(0, (t - 0.38) / 0.26)); // 0 in the sky, 1 on water / ground
      for (let i = y * W * 4, e = i + W * 4; i < e; i += 4) {
        let r = p[i], g = p[i + 1], b = p[i + 2];
        const L = lum(q[i], q[i + 1], q[i + 2]) / 255, mx = Math.max(q[i], q[i + 1], q[i + 2]), mn = Math.min(q[i], q[i + 1], q[i + 2]), sat = mx ? (mx - mn) / mx : 0;
        const spec = Math.max(0, L - 0.45) * 2.6 * (1 - sat * 0.6);
        const f = (1 - Math.min(0.62, spec) * wv) * (1 - 0.08 * (1 - wv));
        r *= f; g *= f; b *= f;
        const m = (r + g + b) / 3; r = m + (r - m) * 1.18; g = m + (g - m) * 1.18; b = m + (b - m) * 1.18;
        p[i] = 255 * Math.pow(Math.max(0, r) / 255, 0.92); p[i + 1] = 255 * Math.pow(Math.max(0, g) / 255, 0.92); p[i + 2] = 255 * Math.pow(Math.max(0, b) / 255, 0.92);
      }
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------- lens geometry
  function lensPath(x, cx, cy, a, b) {
    const m = 2.6; x.beginPath();
    for (let i = 0; i <= 120; i++) { const t = i / 120 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); const r = 1 / Math.pow(Math.pow(Math.abs(c) / a, m) + Math.pow(Math.abs(s) / b, m), 1 / m); const px = cx + r * c, py = cy + r * s; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.closePath();
  }
  function frameLayout(W, H) { const a = W * 0.205, b = H * 0.40; return { a, b, L: { cx: W * 0.27, cy: H * 0.47 }, R: { cx: W * 0.73, cy: H * 0.47 } }; }
  function lensLabels(x, g, H, labels) {
    x.save(); x.fillStyle = '#334155'; x.font = `bold ${Math.round(H * 0.045)}px "Segoe UI",Tahoma,Arial`; x.textAlign = 'center'; x.textBaseline = 'top';
    x.fillText(labels[0], g.L.cx, g.L.cy + g.b + 14); x.fillText(labels[1], g.R.cx, g.R.cy + g.b + 14); x.restore();
  }
  function drawFrame(x, W, H, g, labels) {
    x.save(); x.lineJoin = 'round';
    for (const p of [g.L, g.R]) { lensPath(x, p.cx, p.cy, g.a, g.b); x.lineWidth = 14; x.strokeStyle = '#1d2129'; x.stroke(); }
    x.beginPath(); x.moveTo(g.L.cx + g.a * 0.92, g.L.cy - g.b * 0.35); x.quadraticCurveTo(W / 2, g.L.cy - g.b * 0.62, g.R.cx - g.a * 0.92, g.R.cy - g.b * 0.35); x.lineWidth = 12; x.stroke();
    x.restore(); lensLabels(x, g, H, labels);
  }
  function drawRims(x, g) { // progressive view: lenses alone, like a lens brochure
    x.save();
    for (const p of [g.L, g.R]) { lensPath(x, p.cx, p.cy, g.a, g.b); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.95)'; x.stroke(); }
    x.restore();
  }
  function lensShadow(x, g) {
    x.save(); x.shadowColor = 'rgba(15,30,60,.35)'; x.shadowBlur = 26; x.shadowOffsetY = 10; x.fillStyle = '#dfe6ee';
    for (const p of [g.L, g.R]) { lensPath(x, p.cx, p.cy, g.a, g.b); x.fill(); }
    x.restore();
  }
  function intoLens(x, p, g, fn) {
    const w = g.a * 2, h = g.b * 2;
    x.save(); lensPath(x, p.cx, p.cy, g.a, g.b); x.clip(); x.translate(p.cx - g.a, p.cy - g.b); fn(x, w, h); x.restore();
  }

  // ---------------------------------------------------------------- progressive
  // Each side of the lens has a zone of blur and distortion ("aberrations"), bounded by a curve
  // that runs from the lens edge (height y0) into the corridor and down to the reading zone.
  // Premium: small zones low on the sides. Standard: large zones that rise high.
  function zoneCurve(w, h, d, side) {
    const cx = w / 2, s = side, y0 = h * d.y0, yc = h * d.yc, cw = w * d.corr, nw = w * d.near;
    const edge = s < 0 ? -4 : w + 4;
    return [[edge, y0], [cx + s * (w * 0.30), y0 + (yc - y0) * 0.15], [cx + s * cw * 1.6, yc - h * 0.04], [cx + s * cw, yc],
      [cx + s * cw * 0.9, yc + h * 0.10], [cx + s * nw * 0.9, h * 0.86], [cx + s * nw, h + 6]];
  }
  function tracePath(x, pts) { x.moveTo(pts[0][0], pts[0][1]); x.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); x.bezierCurveTo(pts[4][0], pts[4][1], pts[5][0], pts[5][1], pts[6][0], pts[6][1]); }
  function zonePath(x, w, h, d, side) {
    const pts = zoneCurve(w, h, d, side), edge = pts[0][0];
    tracePath(x, pts); x.lineTo(edge, h + 6); x.closePath();
  }
  // distorted copy: rows are shifted and stretched sideways, as through the lens periphery
  function warped(src, amp) {
    src._warp = src._warp || {};
    if (src._warp[amp]) return src._warp[amp];
    const w = src.width, h = src.height, c = canvas(w, h), x = c.getContext('2d');
    for (let y = 0; y < h; y += 2) {
      const t = y / h, off = amp * Math.sin(y / 23) + amp * 0.6 * Math.sin(y / 7.3), stretch = 1 + amp * 0.004 * (0.5 + t);
      x.drawImage(src, 0, y, w, 2, (w - w * stretch) / 2 + off, y + amp * 0.25 * Math.sin(y / 31), w * stretch, 2.4);
    }
    return (src._warp[amp] = c);
  }
  function phone(x, w, h, img) { // phone held in the reading zone
    const pw = w * 0.17, ph = pw * 1.95, px = w / 2 - pw / 2, py = h - ph * 0.82, r = pw * 0.14;
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 18; x.shadowOffsetY = 6;
    x.fillStyle = '#16191f'; x.beginPath(); x.roundRect(px, py, pw, ph, r); x.fill(); x.restore();
    const m = pw * 0.06; x.save(); x.beginPath(); x.roundRect(px + m, py + m, pw - 2 * m, ph - 2 * m, r * 0.7); x.clip();
    const sw = pw - 2 * m, sh = ph - 2 * m, rr = Math.max(sw / img.width, sh / img.height);
    x.drawImage(img, px + m + (sw - img.width * rr) / 2, py + m + (sh - img.height * rr) / 2, img.width * rr, img.height * rr);
    const gl = x.createLinearGradient(px, py, px + pw, py + ph); gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(0.4, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(px, py, pw, ph);
    x.restore();
    x.fillStyle = '#0b0d11'; x.beginPath(); x.arc(w / 2, py + m * 2.2, pw * 0.025, 0, 7); x.fill();
  }
  // ---- scenes for the progressive view: what the wearer looks at far away, at mid distance and up close
  const PSCENES = { rue: 'Rue', nuit: 'Nuit (conduite)', lecture: 'Lecture', ecran: 'Écran' };
  function night(src) { // the street photo at night: dark, bluish sky, street lamps and car lights
    if (src._night) return src._night;
    const w = src.width, h = src.height, c = canvas(w, h), x = c.getContext('2d');
    x.filter = 'brightness(0.30) saturate(0.55) contrast(1.15)'; x.drawImage(src, 0, 0); x.filter = 'none';
    x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgb(120,140,200)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
    const sky = x.createLinearGradient(0, 0, 0, h * 0.6); sky.addColorStop(0, 'rgba(4,8,22,.85)'); sky.addColorStop(1, 'rgba(4,8,22,0)'); x.fillStyle = sky; x.fillRect(0, 0, w, h * 0.6);
    const vx = w * 0.48, vy = h * 0.76, glow = (gx, gy, r, col, a) => { const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.18, `rgba(${col},${a * 0.6})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(gx - r, gy - r, r * 2, r * 2); };
    x.globalCompositeOperation = 'lighter';
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) { // street lamps getting smaller towards the vanishing point
      const t = Math.pow(0.62, i), lx = vx + side * w * 0.46 * t, ly = vy - h * 0.62 * t, rr = h * 0.16 * t + 4;
      glow(lx, ly, rr, '255,196,120', 0.95); glow(lx, ly, rr * 0.25, '255,250,235', 1);
      glow(lx + side * -w * 0.05 * t, vy + h * 0.22 * t, rr * 1.4, '255,170,90', 0.22); // light pool on the road
    }
    for (const dx of [-0.018, 0.018]) { glow(vx + w * dx - w * 0.03, vy - h * 0.005, h * 0.035, '255,250,230', 1); } // oncoming car
    for (const dx of [-0.012, 0.012]) glow(vx + w * dx + w * 0.045, vy + h * 0.004, h * 0.02, '255,40,30', 0.9); // tail lights
    x.globalCompositeOperation = 'source-over';
    return (src._night = c);
  }
  function dashboard(x, w, h) { // car dashboard at the bottom, the near target at night
    const top = h * 0.80; x.save();
    x.fillStyle = '#07090d'; x.beginPath(); x.moveTo(0, top + h * 0.06); x.quadraticCurveTo(w / 2, top - h * 0.05, w, top + h * 0.06); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    const gx = w * 0.5, gy = h * 0.93, r = h * 0.09;
    x.strokeStyle = 'rgba(120,200,255,.9)'; x.lineWidth = Math.max(2, r * 0.08); x.beginPath(); x.arc(gx, gy, r, Math.PI * 0.85, Math.PI * 2.15); x.stroke();
    x.fillStyle = '#bfe6ff'; x.font = `bold ${Math.round(r * 0.55)}px "Segoe UI",Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('80', gx, gy);
    x.font = `${Math.round(r * 0.22)}px "Segoe UI",Arial`; x.fillText('km/h', gx, gy + r * 0.45);
    x.fillStyle = '#0c2236'; x.fillRect(w * 0.70, h * 0.86, w * 0.2, h * 0.11); x.fillStyle = '#4fb3ff'; x.font = `bold ${Math.round(h * 0.03)}px "Segoe UI",Arial`; x.fillText('GPS 2,4 km', w * 0.8, h * 0.915);
    x.restore();
  }
  function book(x, w, h) { // open book / newspaper held for reading
    const top = h * 0.60, bw = w * 0.86, bx = (w - bw) / 2, bh = h * 0.46;
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 20; x.shadowOffsetY = 8;
    x.fillStyle = '#f7f3e8'; x.beginPath(); x.moveTo(bx, top + h * 0.03); x.quadraticCurveTo(bx + bw / 4, top - h * 0.01, w / 2, top + h * 0.02); x.quadraticCurveTo(bx + bw * 0.75, top - h * 0.01, bx + bw, top + h * 0.03); x.lineTo(bx + bw, top + bh); x.lineTo(bx, top + bh); x.closePath(); x.fill(); x.restore();
    const gut = x.createLinearGradient(w / 2 - bw * 0.06, 0, w / 2 + bw * 0.06, 0); gut.addColorStop(0, 'rgba(0,0,0,0)'); gut.addColorStop(0.5, 'rgba(0,0,0,.22)'); gut.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gut; x.fillRect(w / 2 - bw * 0.06, top, bw * 0.12, bh);
    const fs = Math.max(6, h * 0.026), words = 'Les verres progressifs permettent de voir net de loin, à mi-distance et de près avec une seule paire de lunettes. La zone de lecture se trouve en bas du verre, il suffit de baisser les yeux.'.split(' ');
    x.fillStyle = '#23262c'; x.textBaseline = 'top';
    for (const side of [0, 1]) {
      const px = side ? w / 2 + bw * 0.05 : bx + bw * 0.05, pw = bw / 2 - bw * 0.1;
      x.font = `bold ${Math.round(fs * 1.25)}px Georgia,serif`; x.fillText(side ? 'Chapitre 3' : 'La vision de près', px, top + h * 0.05, pw);
      x.font = `${Math.round(fs)}px Georgia,serif`;
      for (let l = 0; l < 11; l++) { let t = ''; for (let k = 0; k < 9; k++) t += words[(l * 5 + k + side * 13) % words.length] + ' '; x.fillText(t, px, top + h * 0.05 + fs * 1.9 + l * fs * 1.45, pw); }
    }
  }
  function screenDesk(x, w, h) { // computer screen at mid distance, keyboard below
    const sw = w * 0.56, sh = sw * 0.6, sx = (w - sw) / 2, sy = h * 0.40;
    x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 16; x.fillStyle = '#15181d'; x.fillRect(sx - sw * 0.03, sy - sw * 0.03, sw * 1.06, sh + sw * 0.06); x.restore();
    const g = x.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#f6f9fd'); g.addColorStop(1, '#e4ecf6'); x.fillStyle = g; x.fillRect(sx, sy, sw, sh);
    x.fillStyle = '#0b6bcb'; x.fillRect(sx, sy, sw, sh * 0.13); x.fillStyle = '#fff'; x.font = `bold ${Math.round(sh * 0.08)}px "Segoe UI",Arial`; x.textBaseline = 'middle'; x.fillText('Rendez-vous — Agenda', sx + sw * 0.04, sy + sh * 0.065);
    x.fillStyle = '#3a4352'; x.font = `${Math.round(sh * 0.062)}px "Segoe UI",Arial`; x.textBaseline = 'top';
    ['09:30  Contrôle de la vue — M. Alami', '11:00  Livraison progressifs — Mme Idrissi', '14:15  Lentilles — essai', '16:00  Réparation monture'].forEach((l, i) => x.fillText(l, sx + sw * 0.05, sy + sh * (0.22 + i * 0.17), sw * 0.9));
    x.fillStyle = '#2a2e35'; x.fillRect(w / 2 - sw * 0.06, sy + sh + sw * 0.03, sw * 0.12, h * 0.05);
    const ky = h * 0.84; x.fillStyle = '#d9dde3'; x.beginPath(); x.roundRect(w * 0.18, ky, w * 0.64, h * 0.13, 6); x.fill();
    x.fillStyle = '#aeb5bf'; for (let rr = 0; rr < 3; rr++) for (let k = 0; k < 14; k++) x.fillRect(w * 0.2 + k * w * 0.043, ky + h * 0.015 + rr * h * 0.036, w * 0.036, h * 0.028);
  }
  function sceneBase(w, h) {
    const k = V.pscene;
    if (k === 'nuit') return night(view('street', w, h));
    if (k === 'lecture' || k === 'ecran') return view('interior', w, h);
    return view('street', w, h);
  }
  function progLens(x, w, h, d) {
    const base = sceneBase(w, h);
    const key = 'prog:' + w + 'x' + h + ':' + JSON.stringify(d) + ':' + V.phone + ':' + V.zones + ':' + V.pscene + ':' + (photos.street && photos.street.ok) + (photos.interior && photos.interior.ok);
    if (!cache.has(key)) {
      const c = canvas(w, h), cx = c.getContext('2d');
      cx.drawImage(base, 0, 0);
      if (V.pscene === 'rue' && V.phone) phone(cx, w, h, base);
      else if (V.pscene === 'nuit') dashboard(cx, w, h);
      else if (V.pscene === 'lecture') book(cx, w, h);
      else if (V.pscene === 'ecran') screenDesk(cx, w, h);
      const sharp = canvas(w, h); sharp.getContext('2d').drawImage(c, 0, 0);
      // two layers: mild blur near the boundary, strong blur + distortion towards the lens edge
      const k = d.blur || 1, masks = [];
      for (const [amp, blur, inset] of [[Math.max(1, Math.round(3 * k)), 3.5 * k, 0], [Math.max(2, Math.round(8 * k)), 9 * k, 1]]) {
        const layer = canvas(w, h), lx = layer.getContext('2d');
        lx.filter = `blur(${blur}px)`; lx.drawImage(warped(sharp, amp), 0, 0); lx.filter = 'none';
        const mask = canvas(w, h), mx = mask.getContext('2d'); mx.filter = `blur(${Math.round((inset ? 22 : 10) * Math.min(1, w / 380))}px)`; mx.fillStyle = '#fff';
        for (const s of [-1, 1]) { mx.beginPath(); zonePath(mx, w, h, d, s); mx.fill(); }
        if (inset) { // fade the strong layer in towards the edges
          mx.filter = 'none'; mx.globalCompositeOperation = 'destination-in';
          const gr = mx.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(0.28, 'rgba(255,255,255,.2)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(0.72, 'rgba(255,255,255,.2)'); gr.addColorStop(1, '#fff');
          mx.fillStyle = gr; mx.fillRect(0, 0, w, h);
        }
        masks.push(mask);
        lx.globalCompositeOperation = 'destination-in'; lx.drawImage(mask, 0, 0);
        cx.drawImage(layer, 0, 0);
      }
      // dotted boundaries, as on lens makers' brochures
      cx.save(); cx.strokeStyle = 'rgba(255,255,255,.95)'; cx.lineWidth = Math.max(2, w * 0.006); cx.setLineDash([1, w * 0.016]); cx.lineCap = 'round';
      cx.shadowColor = 'rgba(0,0,0,.35)'; cx.shadowBlur = 2;
      for (const s of [-1, 1]) { cx.beginPath(); tracePath(cx, zoneCurve(w, h, d, s)); cx.stroke(); }
      cx.restore();
      if (V.zones) {
        // colour map: green = sharp, orange = slight blur, red = blur and distortion
        const heat = canvas(w, h), hx = heat.getContext('2d');
        hx.fillStyle = '#18b05a'; hx.fillRect(0, 0, w, h);
        const paintMask = (m, col) => { const l = canvas(w, h), lx2 = l.getContext('2d'); lx2.fillStyle = col; lx2.fillRect(0, 0, w, h); lx2.globalCompositeOperation = 'destination-in'; lx2.drawImage(m, 0, 0); hx.drawImage(l, 0, 0); };
        paintMask(masks[0], '#f59e0b'); paintMask(masks[1], '#e0262b'); paintMask(masks[1], '#e0262b');
        cx.save(); cx.globalAlpha = 0.42; cx.drawImage(heat, 0, 0); cx.restore();
        cx.save();
        cx.fillStyle = 'rgba(14,27,46,.78)'; cx.font = `bold ${Math.round(h * 0.05)}px "Segoe UI",Tahoma,Arial`; cx.textAlign = 'center';
        const lab = (t, y) => { const tw = cx.measureText(t).width + 18; cx.fillRect(w / 2 - tw / 2, y - h * 0.042, tw, h * 0.066); cx.fillStyle = '#fff'; cx.fillText(t, w / 2, y + h * 0.012); cx.fillStyle = 'rgba(14,27,46,.78)'; };
        lab(tr('Loin'), h * 0.14); lab(tr('Intermédiaire'), h * d.yc - h * 0.02); lab(tr('Près'), h * 0.93); cx.restore();
      }
      cache.set(key, c);
    }
    x.drawImage(cache.get(key), 0, 0);
  }
  function designFor(k) {
    const d = Object.assign({}, DESIGNS[k]);
    const extra = Math.max(0, V.add - 1.5) * 0.045; // higher addition -> zones come higher and the corridor narrows
    d.y0 = Math.max(0.2, d.y0 - extra); d.yc = Math.max(0.42, d.yc - extra * 0.6);
    d.corr *= Math.max(0.6, 1 - extra * 2); d.near *= Math.max(0.75, 1 - extra);
    return d;
  }

  // ---------------------------------------------------------------- progressive: detailed view (one big lens moved over the scene)
  // The client sees the whole scene; the lens can be dragged over it, the circle shows where the eye looks.
  // Zones (colour map), corridor lines, far→near animation, comparison of two ranges, bifocal.
  const CORR = { court: 14, std: 16, long: 18 };
  const LENS_MM = 60; // width of the lens shown, for the widths in mm
  function designX(k) { // design with the corridor length chosen
    const d = designFor(k), L = CORR[V.corrLen] || 16, f = L / 16;
    d.blur *= Math.pow(1 / f, 0.8); d.corr *= Math.pow(f, 0.6); d.near *= Math.pow(f, 0.3);
    d.yc = Math.min(0.78, d.yc + (L - 16) * 0.008); d.y0 = Math.max(0.2, d.y0 + (L - 16) * 0.01);
    d.L = L; return d;
  }
  OG.progDesignInfo = function (k) {
    const d = designX(k || V.design);
    return { near: Math.round(d.near * 2 * LENS_MM), inter: Math.round(d.corr * 2 * LENS_MM), far: d.y0 >= 0.44 ? 'tout le verre' : Math.round(LENS_MM * (0.62 + (d.y0 - 0.3) * 2)) + ' mm', L: d.L };
  };
  function zoneMasks(w, h, d) {
    const key = 'zm:' + w + 'x' + h + ':' + JSON.stringify(d);
    if (cache.has(key)) return cache.get(key);
    const out = [];
    for (const inset of [0, 1]) {
      const mask = canvas(w, h), mx = mask.getContext('2d'); mx.filter = `blur(${Math.round((inset ? 22 : 10) * Math.min(1, w / 380))}px)`; mx.fillStyle = '#fff';
      for (const s of [-1, 1]) { mx.beginPath(); zonePath(mx, w, h, d, s); mx.fill(); }
      if (inset) { mx.filter = 'none'; mx.globalCompositeOperation = 'destination-in'; const gr = mx.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(0.28, 'rgba(255,255,255,.2)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(0.72, 'rgba(255,255,255,.2)'); gr.addColorStop(1, '#fff'); mx.fillStyle = gr; mx.fillRect(0, 0, w, h); }
      out.push(mask);
    }
    const heat = canvas(w, h), hx = heat.getContext('2d'), tmp = canvas(w, h), tx = tmp.getContext('2d');
    hx.fillStyle = 'rgba(24,176,90,.28)'; hx.fillRect(0, 0, w, h);
    for (const [m, col] of [[out[0], '#f5c518'], [out[0], '#f59e0b'], [out[1], '#e0262b'], [out[1], '#e0262b']]) { tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, w, h); tx.fillStyle = col; tx.fillRect(0, 0, w, h); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(m, 0, 0); hx.drawImage(tmp, 0, 0); }
    const smooth = canvas(w, h), sx = smooth.getContext('2d'); sx.filter = 'blur(6px)'; sx.drawImage(heat, 0, 0);
    out.push(smooth);
    cache.set(key, out); return out;
  }
  function fullScene(W, H) { // the scene over the whole stage, with its near object
    const key = 'full:' + W + 'x' + H + ':' + V.pscene + ':' + V.phone + ':' + (photos.street && photos.street.ok) + (photos.interior && photos.interior.ok);
    if (cache.has(key)) return cache.get(key);
    const c = canvas(W, H), x = c.getContext('2d');
    x.drawImage(sceneBase(W, H), 0, 0);
    if (V.pscene === 'nuit') dashboard(x, W, H);
    else if (V.pscene === 'lecture') book(x, W, H);
    else if (V.pscene === 'ecran') screenDesk(x, W, H);
    else if (V.phone) { const g = detailGeom(W, H), pw = g.a * 1.5, ph = g.b * 2; x.save(); x.translate(g.cx - pw / 2, g.cy + g.b - ph + ph * 0.06); phone(x, pw, ph, sceneBase(W, H)); x.restore(); }
    cache.set(key, c); return c;
  }
  function layers(src, k) { // blurred + distorted copies of the whole scene, for a design's blur strength
    src._lay = src._lay || {};
    const kk = Math.round(k * 20) / 20;
    if (!src._lay[kk]) src._lay[kk] = [[Math.max(1, Math.round(3 * kk)), 3.5 * kk], [Math.max(2, Math.round(8 * kk)), 9 * kk]].map(([amp, bl]) => { const c = canvas(src.width, src.height), x = c.getContext('2d'); x.filter = `blur(${bl}px)`; x.drawImage(warped(src, amp), 0, 0); return c; });
    return src._lay[kk];
  }
  function detailGeom(W, H) { const b = H * 0.35, a = Math.min(W * 0.32, b * 1.45); return { a, b, cx: W / 2, cy: H * 0.45 }; }
  const DV = { lx: null, ly: null, gx: 0.5, gy: 0.3, anim: 0 };
  function lensImage(S, lx, ly, w, h, k) { // what is seen through the lens at (lx, ly), design k
    const c = canvas(w, h), x = c.getContext('2d');
    x.drawImage(S, lx, ly, w, h, 0, 0, w, h);
    if (V.bifocal) {
      const sy = h * 0.64, sw = w * 0.46, sx = w / 2 - sw / 2;
      x.save(); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + sw, sy); x.quadraticCurveTo(sx + sw, h * 0.95, w / 2, h * 0.97); x.quadraticCurveTo(sx, h * 0.95, sx, sy); x.closePath(); x.clip();
      const m = 1 + V.add * 0.04, scx = w / 2, scy = (sy + h) / 2, jump = h * 0.05; // magnified around the segment, and the image "jumps"
      x.drawImage(S, lx + scx - scx / m, ly + scy - scy / m + jump, w / m, h / m, 0, 0, w, h);
      x.restore();
      x.save(); x.strokeStyle = 'rgba(40,40,40,.55)'; x.lineWidth = 3; x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + sw, sy); x.quadraticCurveTo(sx + sw, h * 0.95, w / 2, h * 0.97); x.quadraticCurveTo(sx, h * 0.95, sx, sy); x.stroke(); x.restore();
      return c;
    }
    const d = designX(k), [mild, strong, heat] = zoneMasks(w, h, d), [M, F] = layers(S, d.blur || 1);
    for (const [L, m] of [[M, mild], [F, strong]]) { const t = canvas(w, h), tx = t.getContext('2d'); tx.drawImage(L, lx, ly, w, h, 0, 0, w, h); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(m, 0, 0); x.drawImage(t, 0, 0); }
    if (V.zones) { x.save(); x.globalAlpha = 0.62; x.drawImage(heat, 0, 0); x.restore(); }
    if (V.couloir && !V.reel) {
      x.save(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = Math.max(2, w * 0.005); x.setLineDash([1, w * 0.014]); x.lineCap = 'round'; x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 2;
      for (const s of [-1, 1]) { x.beginPath(); tracePath(x, zoneCurve(w, h, d, s)); x.stroke(); }
      x.restore();
    }
    return c;
  }
  function pill(x, t, cx, cy, fs) {
    x.save(); x.font = `600 ${fs}px "Segoe UI",Tahoma,Arial`; const tw = x.measureText(t).width + fs * 1.2, th = fs * 1.7;
    x.fillStyle = 'rgba(15,23,42,.78)'; x.beginPath(); x.roundRect(cx - tw / 2, cy - th / 2, tw, th, th / 2); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx, cy + 1); x.restore();
  }
  function paintDetail(x, W, H) {
    const S = fullScene(W, H), g = detailGeom(W, H), w = Math.round(g.a * 2), h = Math.round(g.b * 2);
    if (DV.lx === null || DV.W !== W) { DV.lx = W / 2; DV.ly = H * 0.45; DV.W = W; }
    DV.lx = Math.max(g.a, Math.min(W - g.a, DV.lx)); DV.ly = Math.max(g.b, Math.min(H - g.b, DV.ly));
    const lx = Math.round(DV.lx - g.a), ly = Math.round(DV.ly - g.b);
    // outside the lens: the scene, a little darker
    x.drawImage(S, 0, 0); x.fillStyle = 'rgba(8,14,28,.38)'; x.fillRect(0, 0, W, H);
    const keys = Object.keys(DESIGNS), other = V.cmpWith && V.cmpWith !== V.design ? V.cmpWith : keys[(keys.indexOf(V.design) + 1) % keys.length];
    const left = lensImage(S, lx, ly, w, h, V.design), right = V.cmp && !V.bifocal ? lensImage(S, lx, ly, w, h, other) : null;
    x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 30; x.shadowOffsetY = 10; x.fillStyle = '#000'; lensPath(x, DV.lx, DV.ly, g.a, g.b); x.fill(); x.restore();
    x.save(); lensPath(x, DV.lx, DV.ly, g.a, g.b); x.clip();
    if (right) { x.drawImage(left, 0, 0, w / 2, h, lx, ly, w / 2, h); x.drawImage(right, w / 2, 0, w / 2, h, lx + w / 2, ly, w / 2, h); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(DV.lx - 1, ly, 2, h); }
    else x.drawImage(left, lx, ly);
    const gl = x.createLinearGradient(lx, ly, lx + w, ly + h); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(0.35, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(lx, ly, w, h);
    // gaze
    const gx = lx + DV.gx * w, gy = ly + DV.gy * h, r = w * 0.075;
    x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 2.5; x.setLineDash([]); x.beginPath(); x.arc(gx, gy, r, 0, 7); x.stroke();
    x.lineWidth = 1.5; x.beginPath(); x.moveTo(gx - 6, gy); x.lineTo(gx + 6, gy); x.moveTo(gx, gy - 6); x.lineTo(gx, gy + 6); x.stroke();
    if (!V.reel) {
      const fs = Math.max(11, Math.round(h * 0.034)), d = designX(V.design);
      pill(x, tr('Loin'), DV.lx, ly + h * 0.13, fs);
      if (!V.bifocal) pill(x, tr('Intermédiaire'), DV.lx, ly + h * d.yc, fs);
      pill(x, tr('Près'), DV.lx, ly + h * (V.bifocal ? 0.82 : 0.9), fs);
    }
    x.restore();
    lensPath(x, DV.lx, DV.ly, g.a, g.b); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.95)'; x.stroke();
    if (right) { const fs = Math.max(12, Math.round(H * 0.028)), ty = Math.max(fs * 1.2, ly - fs * 1.3); pill(x, tr(DESIGNS[V.design].label), DV.lx - g.a * 0.45, ty, fs); pill(x, tr(DESIGNS[other].label), DV.lx + g.a * 0.45, ty, fs); }
    DV.geom = { lx, ly, w, h };
  }
  // add along the lens height (smooth rise from the fitting cross to the near point)
  function addAt(gy) {
    if (V.bifocal) return gy > 0.64 ? V.add : 0;
    const d = designX(V.design), fit = 0.36, near = fit + d.L / 36 * 0.95, t = Math.max(0, Math.min(1, (gy - fit) / (near - fit)));
    return V.add * t * t * (3 - 2 * t);
  }
  function profileSvg() {
    const W = 260, H = 120, pts = [];
    for (let i = 0; i <= 40; i++) { const gy = i / 40; pts.push([12 + gy * (W - 24), H - 14 - addAt(gy) / 3.5 * (H - 30)]); }
    const cy = DV.gy, px = 12 + cy * (W - 24), py = H - 14 - addAt(cy) / 3.5 * (H - 30);
    return `<svg viewBox="0 0 ${W} ${H}" class="pd-graph" style="direction:ltr"><line x1="12" y1="${H - 14}" x2="${W - 12}" y2="${H - 14}" stroke="#4b5b77"/><path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L')}" fill="none" stroke="#5aa9ff" stroke-width="2.5"/>
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="#fff" stroke="#5aa9ff" stroke-width="2"/><text x="12" y="${H - 2}" fill="#8da2c0" font-size="10">${tr('Haut du verre (loin)')}</text><text x="${W - 12}" y="${H - 2}" fill="#8da2c0" font-size="10" text-anchor="end">${tr('Bas (près)')}</text></svg>`;
  }
  function detailPanel() {
    const inf = OG.progDesignInfo(V.design), keys = Object.keys(DESIGNS), here = addAt(DV.gy);
    return `<div class="pd-panel">
      <div class="seg pd-type"><button class="${!V.bifocal ? 'on' : ''}" data-act="vsSet" data-k="bifocal" data-v="">${tr('Progressif')}</button><button class="${V.bifocal ? 'on' : ''}" data-act="vsSet" data-k="bifocal" data-v="1">${tr('Double foyer')}</button></div>
      ${V.bifocal ? `<p class="small muted">${tr('Double foyer : une zone de lecture nette en bas, mais pas de vision intermédiaire (écran, tableau de bord) et une ligne visible avec un « saut » d’image.')}</p>` : `
      <label class="pd-l">${tr('Gamme')} <b>${tr(DESIGNS[V.design].label)}</b></label>
      <input type="range" min="0" max="${keys.length - 1}" step="1" value="${keys.indexOf(V.design)}" data-input="vsGamme">
      <div class="pd-boxes"><div><span>${tr('Près, largeur nette')}</span><b>${inf.near} mm</b></div><div><span>${tr('Intermédiaire')}</span><b>${inf.inter} mm</b></div><div><span>${tr('Loin, largeur nette')}</span><b>${inf.far === 'tout le verre' ? tr('tout le verre') : inf.far}</b></div></div>
      <label class="pd-l">${tr('Couloir de progression')}</label>
      <div class="seg">${Object.entries(CORR).map(([k, L]) => `<button class="${V.corrLen === k ? 'on' : ''}" data-act="vsSet" data-k="corrLen" data-v="${k}">${tr({ court: 'Court', std: 'Standard', long: 'Long' }[k])} · ${L} mm</button>`).join('')}</div>`}
      <label class="pd-l">${tr('Addition')} <b>+${V.add.toFixed(2)} D</b></label>
      <input type="range" min="0.75" max="3.5" step="0.25" value="${V.add}" data-input="vsAddR">
      <div class="pd-dark"><div class="pd-t">${tr('Loin → près : la montée de l’addition')}</div><div class="pd-here">${tr('Ici')} : <b id="pdHere">+${here.toFixed(2)} D</b></div>${profileSvg()}
        ${V.bifocal ? '' : `<div class="small" style="color:#9fb1cc">${tr('Pente moyenne')} : ${(V.add / inf.L).toFixed(3)} D/mm</div>`}
        ${V.zones && !V.bifocal ? `<div class="pd-heat"><span>${tr('Flou latéral (astigmatisme non désiré)')}</span><i></i><small><b>0,50 D</b><b>1,00</b><b>2,00</b></small></div>` : ''}</div>
      <p class="small muted">${tr('Représentation schématique : les zones réelles dépendent du fabricant et du design.')}</p></div>`;
  }
  function detailBar() {
    const b = (k, ic, l, on) => `<button class="${on ? 'on' : ''}" data-act="vsTog" data-k="${k}"><i>${ic}</i><span>${tr(l)}</span></button>`;
    return `<div class="pd-bar">${b('zones', '◐', 'Zones', V.zones)}${b('reel', '◉', 'Vision réelle', V.reel)}${b('couloir', '⋮', 'Couloir', V.couloir && !V.reel)}${b('anim', '↓', 'Loin → près', DV.anim)}${V.bifocal ? '' : b('cmp', '↔', 'Comparer', V.cmp)}</div>`;
  }
  OG.progDetailHook = function (cv) { // pointer: drag the lens, the circle follows the eye
    let drag = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const inLens = (px, py) => { const g = DV.geom; return g && px >= g.lx && px <= g.lx + g.w && py >= g.ly && py <= g.ly + g.h; };
    const redraw = () => { paint(cv); const el = document.getElementById('pdHere'); if (el) el.textContent = '+' + addAt(DV.gy).toFixed(2) + ' D'; const gp = cv.closest('.pd-wrap') && cv.closest('.pd-wrap').querySelector('.pd-graph'); if (gp) gp.outerHTML = profileSvg(); };
    cv.onpointerdown = e => { const [px, py] = pos(e); drag = { px, py, lx: DV.lx, ly: DV.ly }; cv.setPointerCapture(e.pointerId); DV.anim = 0; };
    cv.onpointermove = e => {
      const [px, py] = pos(e);
      if (drag) { DV.lx = drag.lx + (px - drag.px); DV.ly = drag.ly + (py - drag.py); }
      else if (inLens(px, py)) { const g = DV.geom; DV.gx = (px - g.lx) / g.w; DV.gy = (py - g.ly) / g.h; } else return;
      if (!cv._raf) cv._raf = requestAnimationFrame(() => { cv._raf = 0; redraw(); });
    };
    cv.onpointerup = () => { drag = null; };
    OG._pdRedraw = redraw;
  };
  function animate() {
    DV.anim = 1; const t0 = performance.now();
    const step = now => { if (!DV.anim) return; const t = Math.min(1, (now - t0) / 3200); DV.gx = 0.5; DV.gy = 0.12 + t * 0.8; if (OG._pdRedraw) OG._pdRedraw(); if (t < 1) requestAnimationFrame(step); else DV.anim = 0; };
    requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------- treatments
  function reflections(x, w, h, strength) { // ghost image of the room behind, mirrored on the lens
    const ref = view('street', w, h);
    x.save(); x.globalAlpha = 0.55 * strength; x.globalCompositeOperation = 'screen';
    x.translate(w, 0); x.scale(-1, 1); x.filter = 'blur(2px) brightness(1.15)'; x.drawImage(ref, 0, 0); x.restore();
    x.save(); x.globalAlpha = 0.9 * strength;
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0.12, 'rgba(255,255,255,0)'); g.addColorStop(0.28, 'rgba(255,255,255,.5)'); g.addColorStop(0.36, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.restore();
  }
  function tint(x, w, h, rgb, alpha, gradient) {
    x.save(); x.globalCompositeOperation = 'multiply';
    if (gradient) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(0.55, `rgba(${rgb},${alpha * 0.55})`); g.addColorStop(1, `rgba(${rgb},${alpha * 0.08})`); x.fillStyle = g; }
    else x.fillStyle = `rgba(${rgb},${alpha})`;
    x.fillRect(0, 0, w, h); x.restore();
    x.save(); x.globalAlpha = alpha * 0.28; x.fillStyle = '#000'; if (gradient) { const g2 = x.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; } x.fillRect(0, 0, w, h); x.restore();
  }
  function blueGlow(x, w, h, s) {
    x.save(); x.globalCompositeOperation = 'screen';
    const g = x.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.55, w * 0.55); g.addColorStop(0, `rgba(80,150,255,${0.5 * s})`); g.addColorStop(1, 'rgba(80,150,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
    x.save(); x.globalCompositeOperation = 'soft-light'; x.fillStyle = `rgba(90,140,255,${0.35 * s})`; x.fillRect(0, 0, w, h); x.restore();
  }
  function polarView(w, h) { const k = 'pol:' + w + 'x' + h + ':' + (photos.sun && photos.sun.ok); if (!cache.has(k)) cache.set(k, polarise(view('sun', w, h))); return cache.get(k); }

  // ---------------------------------------------------------------- treatments seen from outside, in 3D
  // A lens in its rim, turned with the mouse: the reflections of the room move on it like on a real lens.
  // Without / with the treatment side by side: white reflections or the faint residual colour of the anti-reflection,
  // the blue-violet reflection of the blue filter, mirrors, water beading (hydrophobic), scratches, drive lenses.
  const MIRRORS = { argent: ['Argent', [170, 178, 190]], or: ['Or', [232, 186, 92]], bleu: ['Bleu', [70, 130, 235]], rouge: ['Rouge', [232, 84, 60]], vert: ['Vert', [70, 190, 120]], violet: ['Violet', [150, 95, 220]] };
  const AR_COLORS = { vert: ['Reflet vert', [110, 255, 150]], bleu: ['Reflet bleu', [120, 170, 255]], or: ['Reflet doré', [255, 205, 110]] };
  const EXT = { uv: 0, uvOn: false, yaw: 0.5, pitch: -0.18, t0: performance.now(), drag: false, raf: 0 };
  const EXT_KINDS = ['ar', 'blue', 'miroir', 'hydro', 'rayure', 'drive', 'sun', 'polar', 'photo'];
  function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  // Round uncut lens (as delivered by the lab) in a photo studio, rendered pixel by pixel:
  // front surface curved, reflections of two softboxes in front of it, transmission of the backdrop with a little refraction.
  function backdrop(W, H) {
    if (['sun', 'polar', 'photo'].includes(V.treat)) { // outdoor: the sea in the sun, with glare on the water
      const k = 'bdsun:' + W + 'x' + H + (photos.sun && photos.sun.ok); if (cache.has(k)) return cache.get(k);
      // the same view behind both lenses (fair comparison): the sea with the sun's glare on the water
      const c = canvas(W, H), x = c.getContext('2d'), half = Math.ceil(W / 2), src = view('sun', Math.round(half * 2.2), Math.round(H * 1.8), true);
      for (const ox of [0, half]) x.drawImage(src, src.width * 0.6 - half / 2, Math.min(src.height - H, src.height * 0.7 - H * 0.45), half, H, ox, 0, half, H);
      c._d = x.getImageData(0, 0, W, H).data; cache.set(k, c); return c;
    }
    const k = 'bd:' + W + 'x' + H; if (cache.has(k)) return cache.get(k);
    const c = canvas(W, H), x = c.getContext('2d');
    const g = x.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.5, Math.max(W, H) * 0.75); g.addColorStop(0, '#3b4a63'); g.addColorStop(0.55, '#1c2638'); g.addColorStop(1, '#0b111c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1; for (let i = -H; i < W; i += 26) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + H, 0); x.stroke(); } // fine pattern: shows the clarity through the lens
    const fl = x.createLinearGradient(0, H * 0.78, 0, H); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = fl; x.fillRect(0, H * 0.78, W, H * 0.22);
    const d = x.getImageData(0, 0, W, H); c._d = d.data; cache.set(k, c); return c;
  }
  const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  function studioLight(rx, ry, rz) { // what a reflected ray sees: two softboxes and a dim room in front of the lens
    if (rz <= 0) return 0.15;
    const az = Math.atan2(rx, rz), el = Math.atan2(ry, rz);
    const box = (a0, a1, e0, e1, s) => sstep(a0 - s, a0 + s, az) * (1 - sstep(a1 - s, a1 + s, az)) * sstep(e0 - s, e0 + s, el) * (1 - sstep(e1 - s, e1 + s, el));
    return 0.7 + 0.6 * (1 - sstep(-0.6, 0.5, el)) + 7 * box(-0.75, -0.12, -0.8, -0.22, 0.1) + 5 * box(0.22, 0.42, -0.85, 0.65, 0.08) + 3 * box(-0.3, 0.3, -1.3, -0.95, 0.12);
  }
  function rot(yaw, pitch) { // rotation matrix (rows), yaw around the vertical axis, then pitch
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [[cy, 0, sy], [sy * sp, cp, -cy * sp], [-sy * cp, sp, cy * cp]];
  }
  const OPT = { // reflection: F0 (share reflected head-on), colour of the reflection; transmission colour
    plain: { f0: 0.09, rc: [1, 1, 1], tc: [0.92, 0.94, 0.96] },
    ar: () => ({ f0: 0.022, rc: (AR_COLORS[V.arColor || 'vert'][1]).map(v => v / 255 * 1.6), tc: [1, 1, 1] }),
    blue: { f0: 0.05, rc: [0.62, 0.66, 1.6], tc: [1, 0.98, 0.9] },
    miroir: () => ({ f0: 0.6, rc: MIRRORS[V.mirror || 'argent'][1].map(v => v / 255 * 1.15), tc: [0.22, 0.22, 0.24] }),
    drive: { f0: 0.045, rc: [1.5, 0.95, 0.5], tc: [1, 0.82, 0.6] }
  };
  const FACES = {}; // canvases reused from one image to the next (no garbage to collect while turning)
  function lensFace(W, H, cx, cy, Rp, M, opt, slot) { // returns an offscreen canvas with the lens face (transparent around), computed at half size
    const S = Math.ceil(Rp * 2 + 4), Q = 2, SQ = Math.ceil(S / Q);
    let F0 = FACES[slot]; if (!F0 || F0.SQ !== SQ) { const cc = canvas(SQ, SQ); F0 = FACES[slot] = { SQ, c: cc, x: cc.getContext('2d') }; F0.img = F0.x.createImageData(SQ, SQ); }
    const c = F0.c, x = F0.x, img = F0.img, o = img.data; o.fill(0);
    const bd = backdrop(W, H)._d, Rc = Rp * 1.7, nz0 = M[2][2], k = Rp * 0.12;
    const x0 = Math.round(cx - S / 2), y0 = Math.round(cy - S / 2);
    if (Math.abs(nz0) < 0.02 || !bd) return { c, x0, y0, S };
    const f0 = opt.f0, rc = opt.rc, tc = opt.tc, back = nz0 < 0 ? -1 : 1, T = opt.tint, pol = opt.pol || 0, lk = opt.lk || 1;
    for (let j = 0; j < SQ; j++) for (let i = 0; i < SQ; i++) {
      const sx = x0 + i * Q - cx, sy = y0 + j * Q - cy;
      const pz = -(sx * M[0][2] + sy * M[1][2]) / nz0;
      const u = M[0][0] * sx + M[1][0] * sy + M[2][0] * pz, v = M[0][1] * sx + M[1][1] * sy + M[2][1] * pz;
      const rr = (u * u + v * v) / (Rp * Rp); if (rr > 1) continue;
      let lx = u / Rc, ly = v / Rc, lz = 1; const ln = 1 / Math.hypot(lx, ly, lz); lx *= ln; ly *= ln; lz *= ln;
      const nx = (M[0][0] * lx + M[0][1] * ly + M[0][2] * lz) * back, ny = (M[1][0] * lx + M[1][1] * ly + M[1][2] * lz) * back, nz = (M[2][0] * lx + M[2][1] * ly + M[2][2] * lz) * back;
      const cosT = Math.max(0, nz), F = f0 + (1 - f0) * Math.pow(1 - cosT, 5);
      const L = studioLight(2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1) * lk;
      const tx = Math.min(W - 1, Math.max(0, Math.round(x0 + i * Q - nx * k))), ty = Math.min(H - 1, Math.max(0, Math.round(y0 + j * Q - ny * k))), bi = (ty * W + tx) * 4;
      const edge = sstep(0.9, 1, rr), p = (j * SQ + i) * 4;
      let a = 0, gl = 1;
      if (T) { a = T.grad ? T.al * (1 - 0.8 * Math.max(0, Math.min(1, (v / Rp + 1) / 2))) : T.al; }
      if (pol) { const lum = (bd[bi] + bd[bi + 1] + bd[bi + 2]) / 765; gl = 1 - 0.85 * sstep(0.5, 0.85, lum) * pol; }
      for (let ch = 0; ch < 3; ch++) {
        let t = bd[bi + ch] * tc[ch] * gl;
        if (T) t = t * ((1 - a) + a * T.rgb[ch] / 255) * (1 - 0.55 * a);
        let col = t * (1 - F) * 0.97 + 255 * L * F * rc[ch];
        col = col * (1 - edge * 0.6) + 205 * edge * 0.6;
        o[p + ch] = col > 255 ? 255 : col;
      }
      o[p + 3] = 255 * (1 - sstep(0.97, 1, rr));
    }
    x.putImageData(img, 0, 0); return { c, x0, y0, S };
  }
  // water: drops that run down the treated lens, flat puddles that stick to the plain one
  const DROPS = { list: null, last: 0 };
  function dropsStep(dt) {
    const R = rnd((Math.random() * 1e6) | 0);
    if (!DROPS.list) DROPS.list = { on: [], off: [] };
    const D = DROPS.list;
    while (D.on.length < 22) D.on.push({ u: (R() - 0.5) * 1.6, v: -1.05 - R() * 0.15, r: 0.03 + R() * 0.05, vy: 0, wait: R() * 2.5 });
    D.on.forEach(d => { if (d.wait > 0) { d.wait -= dt; return; } d.vy = Math.min(1.3, d.vy + dt * (0.9 + d.r * 12)); d.v += d.vy * dt; d.u += Math.sin(d.v * 7 + d.r * 40) * dt * 0.05; });
    D.on = D.on.filter(d => d.v < 1.25);
    if (!D.off.length) { const R2 = rnd(5); for (let i = 0; i < 11; i++) D.off.push({ u: (R2() - 0.5) * 1.5, v: (R2() - 0.5) * 1.5, r: 0.12 + R2() * 0.2, e: 0.45 + R2() * 0.5, a: R2() * 3, vy: 0.004 + R2() * 0.01 }); }
    D.off.forEach(d => { d.v += d.vy * dt; if (d.v > 1.1) d.v = -1.1; });
  }
  function drawWater(x, cx, cy, Rp, M, on) {
    const D = DROPS.list; if (!D) return;
    x.save(); x.setTransform(...(() => { const t = x.getTransform(); return [t.a, t.b, t.c, t.d, t.e, t.f]; })());
    x.transform(M[0][0] * Rp, M[1][0] * Rp, M[0][1] * Rp, M[1][1] * Rp, cx, cy); // lens coordinates (-1..1) → screen
    x.beginPath(); x.arc(0, 0, 0.99, 0, 7); x.clip();
    if (on) for (const d of D.on) { if (d.wait > 0) continue;
      const tail = Math.min(0.35, d.vy * 0.09);
      const g = x.createLinearGradient(d.u, d.v - tail - d.r, d.u, d.v); g.addColorStop(0, 'rgba(200,220,240,0)'); g.addColorStop(1, 'rgba(200,220,240,.22)');
      x.fillStyle = g; x.beginPath(); x.ellipse(d.u, d.v - tail / 2, d.r * 0.35, tail / 2 + 0.001, 0, 0, 7); x.fill(); // short wet streak, dries at once
      const rg = x.createRadialGradient(d.u - d.r * 0.35, d.v - d.r * 0.4, d.r * 0.05, d.u, d.v, d.r);
      rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(0.3, 'rgba(210,228,245,.35)'); rg.addColorStop(0.85, 'rgba(120,150,190,.35)'); rg.addColorStop(1, 'rgba(20,30,50,.65)');
      x.fillStyle = rg; x.beginPath(); x.ellipse(d.u, d.v, d.r, d.r * (1 + d.vy * 0.12), 0, 0, 7); x.fill();
    } else {
      x.fillStyle = 'rgba(190,210,230,.10)'; x.fillRect(-1, -1, 2, 2); // water film
      for (const d of D.off) {
        const g = x.createRadialGradient(d.u, d.v, d.r * 0.2, d.u, d.v, d.r); g.addColorStop(0, 'rgba(210,225,240,.18)'); g.addColorStop(0.8, 'rgba(225,235,248,.30)'); g.addColorStop(1, 'rgba(255,255,255,.55)');
        x.fillStyle = g; x.beginPath(); x.ellipse(d.u, d.v, d.r, d.r * d.e, d.a, 0, 7); x.fill();
        x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 0.008; x.beginPath(); x.moveTo(d.u, d.v + d.r * d.e * 0.8); x.quadraticCurveTo(d.u + 0.02, d.v + d.r + 0.15, d.u - 0.01, d.v + d.r + 0.35); x.stroke();
      }
    }
    x.restore();
  }
  function drawScratches(x, cx, cy, Rp, M, yaw) {
    x.save(); x.transform(M[0][0] * Rp, M[1][0] * Rp, M[0][1] * Rp, M[1][1] * Rp, cx, cy); x.beginPath(); x.arc(0, 0, 0.99, 0, 7); x.clip();
    scratchLines(x, 0, 0, 1, 1, yaw, 0.006); x.restore();
  }
  function scratchLines(x, cx, cy, a, b, yaw, lw) {
    const R = rnd(11); x.save(); x.globalCompositeOperation = 'screen';
    for (let i = 0; i < 70; i++) { const px = cx + (R() - 0.5) * a * 1.8, py = cy + (R() - 0.5) * b * 1.8, l = a * (0.08 + R() * 0.35), an = R() * Math.PI;
      x.strokeStyle = `rgba(255,255,255,${(0.15 + 0.7 * Math.pow(Math.abs(Math.sin(an + yaw * 2.5)), 3)).toFixed(2)})`; x.lineWidth = (R() < 0.2 ? 1.6 : 0.8) * (lw || 1);
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(an) * l / 2 + (lw ? 0.01 : 4), py + Math.sin(an) * l / 2, px + Math.cos(an) * l, py + Math.sin(an) * l); x.stroke(); }
    x.restore();
  }
  function scratches(x, cx, cy, a, b, yaw) { scratchLines(x, cx, cy, a, b, yaw); } // used by the « through the lens » view
  function rollRot(roll, pitch) { // in-plane turn (for the polarised lens) then a small tilt
    const cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [[cr, -sr, 0], [sr * cp, cr * cp, -sp], [sr * sp, cr * sp, cp]];
  }
  function lens3d(x, W, H, cx, cy, Rp, kind, on) {
    const M = kind === 'polar' ? rollRot(EXT.yaw, -0.12) : rot(EXT.yaw, EXT.pitch), nz = M[2][2];
    const t = TINTS[V.tint];
    let base = kind === 'hydro' || kind === 'rayure' ? OPT.ar() : on ? (typeof OPT[kind] === 'function' ? OPT[kind]() : OPT[kind]) : OPT.plain;
    if (kind === 'sun') base = on ? { f0: 0.05, rc: [1, 1, 1], tc: [1, 1, 1], tint: { rgb: t.rgb, al: CATS[V.cat] * 1.25, grad: V.grad } } : OPT.plain;
    if (kind === 'polar') base = { f0: 0.05, rc: [1, 1, 1], tc: [1, 1, 1], tint: { rgb: t.rgb, al: CATS[3] * 1.25 }, pol: on ? Math.pow(Math.cos(EXT.yaw), 2) : 0 };
    if (kind === 'photo') base = on ? { f0: 0.04, rc: [1, 1, 1], tc: [1, 1, 1], tint: { rgb: t.rgb, al: 0.04 + 0.78 * EXT.uv } } : OPT.plain;
    if (['sun', 'polar', 'photo'].includes(kind)) base = Object.assign({}, base, { lk: 0.3 }); // outdoors: no studio lamps, just the sky
    // thickness: the edge seen when the lens turns
    const th = Rp * 0.06, ex = M[0][2] * th * Math.sign(nz || 1), ey = M[1][2] * th * Math.sign(nz || 1);
    x.save(); x.transform(M[0][0] * Rp, M[1][0] * Rp, M[0][1] * Rp, M[1][1] * Rp, cx - ex, cy - ey); x.beginPath(); x.arc(0, 0, 1, 0, 7); x.restore();
    x.fillStyle = kind === 'miroir' && on ? '#4a5563' : 'rgba(200,214,226,.85)'; x.fill();
    const f = lensFace(W, H, cx, cy, Rp, M, base, on ? 'R' : 'L'); x.imageSmoothingEnabled = true; x.drawImage(f.c, f.x0, f.y0, f.S, f.S);
    x.save(); x.transform(M[0][0] * Rp, M[1][0] * Rp, M[0][1] * Rp, M[1][1] * Rp, cx, cy); x.beginPath(); x.arc(0, 0, 1, 0, 7); x.restore();
    x.strokeStyle = 'rgba(235,242,250,.85)'; x.lineWidth = 1.5; x.stroke();
    if (kind === 'hydro') drawWater(x, cx, cy, Rp, M, on);
    if (kind === 'rayure' && !on) drawScratches(x, cx, cy, Rp, M, EXT.yaw);
    if (kind === 'polar') { // the polarising axis, turning with the lens
      x.save(); x.transform(M[0][0] * Rp, M[1][0] * Rp, M[0][1] * Rp, M[1][1] * Rp, cx, cy); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 0.012; x.setLineDash([0.04, 0.03]); x.beginPath(); x.moveTo(0, -0.92); x.lineTo(0, 0.92); x.stroke(); x.restore();
    }
  }
  // blue light tester (like the shop's pen tester): a blue beam goes through the plain lens and stops on the blue filter
  const TEST_YAW = 1.2;
  // a natural-looking eye (skin, lids, lashes, iris fibres), painted once and kept
  function eyeImage(ew, lit) {
    const key = 'eye:' + ew + ':' + (lit ? 1 : 0); if (cache.has(key)) return cache.get(key);
    const Wc = Math.round(ew * 1.45), Hc = Math.round(ew * 1.05), c = canvas(Wc, Hc), x = c.getContext('2d'), R = rnd(7);
    const cx = Wc / 2, cy = Hc * 0.54, hw = ew / 2, up = ew * 0.27, lo = ew * 0.2;
    // skin, fading into the background
    const sk = x.createRadialGradient(cx, cy, ew * 0.15, cx, cy, Wc * 0.5);
    sk.addColorStop(0, 'rgba(214,160,128,1)'); sk.addColorStop(0.55, 'rgba(196,140,108,.95)'); sk.addColorStop(1, 'rgba(160,110,85,0)');
    x.fillStyle = sk; x.beginPath(); x.ellipse(cx, cy, Wc * 0.5, Hc * 0.5, 0, 0, 7); x.fill();
    // brow shadow and lid crease
    const br = x.createLinearGradient(0, 0, 0, cy); br.addColorStop(0, 'rgba(90,55,40,.25)'); br.addColorStop(1, 'rgba(90,55,40,0)'); x.fillStyle = br; x.fillRect(0, 0, Wc, cy);
    x.strokeStyle = 'rgba(110,65,50,.45)'; x.lineWidth = ew * 0.012; x.beginPath(); x.moveTo(cx - hw * 1.02, cy - up * 0.35); x.bezierCurveTo(cx - hw * 0.5, cy - up * 1.75, cx + hw * 0.5, cy - up * 1.75, cx + hw * 1.05, cy - up * 0.55); x.stroke();
    // the eye opening (inner corner on the left, lower and rounder)
    const lidUp = () => { x.moveTo(cx - hw, cy + lo * 0.12); x.bezierCurveTo(cx - hw * 0.55, cy - up * 1.25, cx + hw * 0.45, cy - up * 1.3, cx + hw, cy - up * 0.1); };
    const lidLo = () => { x.bezierCurveTo(cx + hw * 0.55, cy + lo * 1.05, cx - hw * 0.45, cy + lo * 1.15, cx - hw, cy + lo * 0.12); };
    x.save(); x.beginPath(); lidUp(); lidLo(); x.closePath(); x.clip();
    const sc = x.createRadialGradient(cx, cy, ew * 0.05, cx, cy, hw * 1.05); sc.addColorStop(0, '#fbf8f4'); sc.addColorStop(0.6, '#ece4dc'); sc.addColorStop(1, '#c9a79a'); x.fillStyle = sc; x.fillRect(0, 0, Wc, Hc);
    x.strokeStyle = 'rgba(190,60,60,.22)'; x.lineWidth = Math.max(0.6, ew * 0.004); // a few small vessels
    for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1, sx = cx + side * hw * (0.95 - R() * 0.1), sy = cy + (R() - 0.5) * lo; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx - side * hw * 0.2, sy + (R() - 0.5) * lo * 0.6, sx - side * hw * (0.3 + R() * 0.15), sy + (R() - 0.5) * lo * 0.8); x.stroke(); }
    const ir = ew * 0.205, ix = cx + ew * 0.01, iy = cy - ew * 0.01;
    const ig = x.createRadialGradient(ix, iy, ir * 0.25, ix, iy, ir); ig.addColorStop(0, '#9b6a33'); ig.addColorStop(0.45, '#6e4520'); ig.addColorStop(0.85, '#4a2c12'); ig.addColorStop(1, '#2a1708');
    x.fillStyle = ig; x.beginPath(); x.arc(ix, iy, ir, 0, 7); x.fill();
    for (let i = 0; i < 160; i++) { // iris fibres
      const an = (i / 160) * Math.PI * 2 + R() * 0.03, r0 = ir * (0.3 + R() * 0.08), r1 = ir * (0.75 + R() * 0.22), l = 90 + R() * 80;
      x.strokeStyle = `rgba(${170 + R() * 60 | 0},${110 + R() * 50 | 0},${50 + R() * 30 | 0},${0.18 + R() * 0.25})`; x.lineWidth = Math.max(0.5, ew * 0.003);
      x.beginPath(); x.moveTo(ix + Math.cos(an) * r0, iy + Math.sin(an) * r0); x.quadraticCurveTo(ix + Math.cos(an + 0.06) * (r0 + r1) / 2, iy + Math.sin(an + 0.06) * (r0 + r1) / 2, ix + Math.cos(an) * r1, iy + Math.sin(an) * r1); x.stroke();
    }
    x.strokeStyle = 'rgba(25,14,6,.75)'; x.lineWidth = ir * 0.12; x.beginPath(); x.arc(ix, iy, ir * 0.95, 0, 7); x.stroke(); // limbal ring
    const pr = ir * (lit ? 0.26 : 0.4), pg = x.createRadialGradient(ix, iy, pr * 0.7, ix, iy, pr * 1.15); pg.addColorStop(0, '#030303'); pg.addColorStop(1, 'rgba(3,3,3,0)');
    x.fillStyle = pg; x.beginPath(); x.arc(ix, iy, pr * 1.15, 0, 7); x.fill();
    const sh = x.createLinearGradient(0, cy - up * 1.3, 0, cy - up * 0.1); sh.addColorStop(0, 'rgba(40,20,15,.55)'); sh.addColorStop(1, 'rgba(40,20,15,0)'); x.fillStyle = sh; x.fillRect(0, 0, Wc, cy); // shadow of the upper lid
    x.fillStyle = 'rgba(205,120,120,.55)'; x.beginPath(); x.ellipse(cx - hw * 0.93, cy + lo * 0.1, hw * 0.09, lo * 0.35, 0, 0, 7); x.fill(); // inner corner
    x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(ix + ir * 0.38, iy - ir * 0.38, ir * 0.14, ir * 0.11, -0.5, 0, 7); x.fill(); // the light in the eye
    x.restore();
    // lid edges
    x.lineCap = 'round'; x.strokeStyle = '#2a1712'; x.lineWidth = ew * 0.022; x.beginPath(); lidUp(); x.stroke();
    x.strokeStyle = 'rgba(150,80,70,.6)'; x.lineWidth = ew * 0.01; x.beginPath(); x.moveTo(cx + hw, cy - up * 0.1); lidLo(); x.stroke();
    // upper lashes, curving up and out
    x.strokeStyle = '#1a0f0b';
    for (let i = 0; i < 44; i++) {
      const t = 0.06 + 0.9 * (i / 43) + (R() - 0.5) * 0.01, mt = 1 - t;
      const px = mt * mt * mt * (cx - hw) + 3 * mt * mt * t * (cx - hw * 0.55) + 3 * mt * t * t * (cx + hw * 0.45) + t * t * t * (cx + hw);
      const py = mt * mt * mt * (cy + lo * 0.12) + 3 * mt * mt * t * (cy - up * 1.25) + 3 * mt * t * t * (cy - up * 1.3) + t * t * t * (cy - up * 0.1);
      const len = ew * (0.07 + 0.09 * Math.sin(t * Math.PI)) * (0.8 + R() * 0.4), out = (t - 0.4) * 1.3;
      x.lineWidth = ew * (0.006 + R() * 0.004); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + out * len * 0.3, py - len * 0.8, px + out * len * 0.9 + len * 0.15, py - len * 0.95); x.stroke();
    }
    for (let i = 0; i < 14; i++) { // a few short lower lashes
      const t = 0.25 + 0.65 * (i / 13), px = cx - hw + ew * t, py = cy + lo * (0.95 - Math.abs(t - 0.55) * 1.2), len = ew * 0.035 * (0.7 + R() * 0.5);
      x.lineWidth = ew * 0.004; x.strokeStyle = 'rgba(30,18,12,.7)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (t - 0.5) * len, py + len); x.stroke();
    }
    // soft oval edge: the skin melts into the background (no square corners)
    x.save(); x.globalCompositeOperation = 'destination-in'; x.translate(cx, cy); x.scale(1, Hc / Wc);
    const m = x.createRadialGradient(0, 0, Wc * 0.3, 0, 0, Wc * 0.5); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = m; x.fillRect(-Wc, -Wc, Wc * 2, Wc * 2); x.restore();
    const r = { c, cx, cy, ir }; cache.set(key, r); return r;
  }
  OG.eyeImage = eyeImage;
  function lensHalfWidth(M, Rp) { const a = M[0][0], b = M[1][0], c = M[0][1], d = M[1][1]; return Rp * Math.abs(a * d - c * b) / (Math.hypot(b, d) || 1); }
  function drawBlueTester(x, W, H, cy, Rp) {
    const M = rot(EXT.yaw, EXT.pitch), hw = lensHalfWidth(M, Rp), s = H / 500, now = performance.now() / 1000;
    const a = 0.88 + 0.12 * Math.sin(now * 23) * Math.sin(now * 7.3);
    const lx = W * 0.27, rx = W * 0.73, cardW = Math.max(14, W * 0.022), cardH = H * 0.2;
    const beam = (x1, x2, k) => {
      x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      for (const [w, c] of [[16, `rgba(50,80,255,${0.16 * a * k})`], [7, `rgba(80,115,255,${0.45 * a * k})`], [2.2, `rgba(205,218,255,${0.95 * a * k})`]]) { x.strokeStyle = c; x.lineWidth = w * s; x.beginPath(); x.moveTo(x1, cy); x.lineTo(x2, cy); x.stroke(); }
      x.restore();
    };
    const glow = (gx, r, k, rgb) => {
      x.save(); x.globalCompositeOperation = 'lighter';
      const g = x.createRadialGradient(gx, cy, 0, gx, cy, r); g.addColorStop(0, `rgba(235,240,255,${0.95 * k})`); g.addColorStop(0.25, `rgba(${rgb},${0.7 * k})`); g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(gx, cy, r, 0, 7); x.fill(); x.restore();
    };
    const eye = (ex, lit) => { // the client's eye, in front of the lens: the light gets in, or not
      const ew = Math.max(50, W * 0.085), e = eyeImage(Math.round(ew), lit);
      x.drawImage(e.c, ex - e.cx, cy - e.cy);
      if (lit) { glow(ex, e.ir * 1.15, a * 0.45, '70,110,255'); glow(ex, e.ir * 0.42, a * 0.9, '190,205,255'); }
    };
    // one tester for each lens: the pen on the left, the lens, the white card on the right
    const pen = (x0, x1) => { // a pen torch, button on top, light out of its tip (right end)
      const ph = Math.max(10, H * 0.045);
      x.save(); const g = x.createLinearGradient(0, cy - ph / 2, 0, cy + ph / 2); g.addColorStop(0, '#4b5563'); g.addColorStop(0.5, '#1f2937'); g.addColorStop(1, '#0b0f17');
      x.fillStyle = g; x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.beginPath(); x.roundRect(x0, cy - ph / 2, x1 - x0, ph, ph / 2); x.fill(); x.stroke();
      x.fillStyle = '#9ca3af'; x.fillRect(x1 - ph * 0.5, cy - ph * 0.42, ph * 0.18, ph * 0.84); // metal ring at the tip
      x.fillStyle = '#2563eb'; x.beginPath(); x.roundRect(x0 + (x1 - x0) * 0.35, cy - ph / 2 - ph * 0.22, (x1 - x0) * 0.18, ph * 0.3, 2); x.fill(); // the button
      x.restore(); glow(x1, 8 * s, a, '90,130,255');
    };
    const tester = (lcx, blocked) => {
      const p0 = lcx - W * 0.21, p1 = p0 + W * 0.065, cardX = lcx + W * 0.185;
      pen(p0, p1);
      if (!blocked) {
        beam(p1, lcx - hw, 1); beam(lcx - hw, lcx + hw, 1.15); beam(lcx + hw, cardX, 1);
        glow(lcx - hw, 10 * s, 0.35 * a, '90,130,255'); glow(lcx + hw, 8 * s, 0.25 * a, '90,130,255');
        eye(cardX, true); // the blue light gets into the eye
      } else {
        beam(p1, lcx - hw, 1);
        glow(lcx - hw, 26 * s, a, '120,90,255'); glow(lcx - hw, 9 * s, a, '160,140,255'); // stopped on the lens
        eye(cardX, false); // the eye stays protected
      }
    };
    tester(lx, false); tester(rx, true);
  }
  function paintExt(x, W, H) {
    x.drawImage(backdrop(Math.round(W), Math.round(H)), 0, 0, W, H);
    const Rp = Math.round(Math.min(W * 0.2, H * 0.36)), cy = Math.round(H * 0.45), Wr = Math.round(W), Hr = Math.round(H);
    const names = { ar: 'antireflet', blue: 'filtre lumière bleue', miroir: 'miroir', hydro: 'hydrophobe', rayure: 'anti-rayure', drive: 'verre drive' };
    if (Rp < 8) return;
    lens3d(x, Wr, Hr, Math.round(W * 0.27), cy, Rp, V.treat, false); lens3d(x, Wr, Hr, Math.round(W * 0.73), cy, Rp, V.treat, true);
    const testing = V.treat === 'blue' && V.tester;
    if (testing) drawBlueTester(x, W, H, cy, Rp);
    const tn = tr(TINTS[V.tint].label);
    const lab = { sun: [tr('Verre blanc'), tr('Solaire') + ' ' + tn + ' · ' + tr('Cat.') + ' ' + V.cat], polar: [tr('Solaire non polarisé'), tr('Polarisé') + ' — ' + tr('reflet de l’eau') + ' ' + (Math.pow(Math.cos(EXT.yaw), 2) > 0.6 ? tr('supprimé') : tr('revient'))], photo: [tr('Verre blanc'), tr('Photochromique') + ' ' + tn + ' · ' + Math.round(EXT.uv * 100) + '%'] }[V.treat] || [tr('Sans') + ' ' + tr(names[V.treat]), tr('Avec') + ' ' + tr(names[V.treat])];
    if (testing) lab.splice(0, 2, tr('Sans filtre : la lumière bleue entre dans l’œil'), tr('Filtre : l’œil est protégé'));
    x.save(); x.font = `bold ${Math.round(H * 0.036)}px "Segoe UI",Tahoma,Arial`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [tx, l] of [[W * 0.27, lab[0]], [W * 0.73, lab[1]]]) { const tw = x.measureText(l).width + 24, th = H * 0.06; x.fillStyle = 'rgba(15,23,42,.72)'; x.beginPath(); x.roundRect(tx - tw / 2, cy + Rp + 18, tw, th, th / 2); x.fill(); x.fillStyle = '#f1f5f9'; x.fillText(l, tx, cy + Rp + 18 + th / 2 + 1); }
    x.textBaseline = 'top';
    if (V.treat === 'photo') { const l = EXT.uvOn ? '☀ ' + tr('Dehors : le verre fonce') : '⌂ ' + tr('Dedans : le verre s’éclaircit'); x.font = `bold ${Math.round(H * 0.035)}px "Segoe UI",Tahoma,Arial`; const tw = x.measureText(l).width + 28, th = H * 0.065; x.fillStyle = 'rgba(15,23,42,.75)'; x.beginPath(); x.roundRect(W / 2 - tw / 2, H * 0.03, tw, th, th / 2); x.fill(); x.fillStyle = EXT.uvOn ? '#fde047' : '#e2e8f0'; x.textBaseline = 'middle'; x.fillText(l, W / 2, H * 0.03 + th / 2 + 1); x.textBaseline = 'top'; }
    x.font = `${Math.round(H * 0.028)}px "Segoe UI",Tahoma,Arial`; x.fillStyle = '#cbd5e1'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 5;
    x.fillText(testing ? tr('Sans filtre, la lumière bleue entre dans l’œil. Avec le filtre, elle s’arrête sur le verre.') : V.treat === 'polar' ? tr('Tournez le verre polarisé : de travers, le reflet de l’eau revient.') : tr('Faites tourner le verre avec la souris : le reflet de la lumière passe sur le verre.'), W / 2, H - H * 0.07);
    x.restore();
  }
  OG.extHook = function (cv) {
    let st = null;
    cv.style.cursor = 'grab'; cv.style.touchAction = 'none';
    cv.onpointerdown = e => { st = { x: e.clientX, y: e.clientY, yaw: EXT.yaw, pitch: EXT.pitch }; EXT.drag = true; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!st) return; EXT.yaw = st.yaw + (e.clientX - st.x) * 0.008; EXT.pitch = Math.max(-1.2, Math.min(1.2, st.pitch + (e.clientY - st.y) * 0.008)); };
    cv.onpointerup = cv.onpointercancel = () => { st = null; EXT.drag = false; EXT.idle = performance.now(); };
    cancelAnimationFrame(EXT.raf); let last = performance.now(), acc = 0;
    const loop = now => {
      if (!cv.isConnected || V.mode === 'prog' || !EXT_KINDS.includes(V.treat) || V.tview === 'through') return;
      EXT.raf = requestAnimationFrame(loop); // next frame first: an error can never stop the animation
      const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt;
      if (V.treat === 'blue' && V.tester) { // the test: lenses held sideways, still, the beam crossing them
        if (!EXT.drag) { const tgt = TEST_YAW + Math.PI * Math.round((EXT.yaw - TEST_YAW) / Math.PI); EXT.yaw += (tgt - EXT.yaw) * Math.min(1, dt * 5); EXT.pitch += (0 - EXT.pitch) * Math.min(1, dt * 5); }
      } else if (!EXT.drag && !V.noRot && now - (EXT.idle || 0) > 1800) { EXT.yaw += dt * (V.treat === 'polar' ? 0.35 : 0.55); EXT.pitch += (-0.18 - EXT.pitch) * dt; }
      if (V.treat === 'hydro') dropsStep(dt);
      if (V.treat === 'photo') {
        if (V.photoManual) { EXT.uvOn = V.sun >= EXT.uv; EXT.uv += Math.max(-dt * 0.8, Math.min(dt * 0.8, V.sun - EXT.uv)); } // follows the slider
        else { const ph = (now / 1000) % 14; EXT.uvOn = ph < 7; EXT.uv = Math.max(0, Math.min(1, EXT.uv + dt * (EXT.uvOn ? 0.32 : -0.22))); }
      }
      if (acc < 1 / 32) return; acc = 0; // about 30 images per second is enough and keeps the computer cool
      if (OG.ui.busy()) return; // a window is open or the user types: the 3D waits
      if (!cv.clientWidth || !cv.clientHeight) return;
      try { paint(cv); } catch (e) { console.warn('vision 3D', e); }
    };
    EXT.raf = requestAnimationFrame(loop);
  };
  // through the lens, for the new treatments
  function rainView(w, h, beads) {
    const k = 'rain:' + w + 'x' + h + ':' + beads + (photos.street && photos.street.ok);
    if (cache.has(k)) return cache.get(k);
    const base = view('street', w, h), c = canvas(w, h), x = c.getContext('2d'), R = rnd(3);
    if (!beads) { x.filter = 'blur(3px) contrast(.85) brightness(1.05)'; x.drawImage(base, 0, 0); x.filter = 'none'; x.fillStyle = 'rgba(230,236,244,.25)'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { const px = R() * w, py = R() * h, r = w * (0.06 + R() * 0.1); x.save(); x.beginPath(); x.ellipse(px, py, r, r * (0.5 + R() * 0.4), R() * 3, 0, 7); x.clip(); x.filter = 'blur(7px)'; x.drawImage(base, R() * 20 - 10, R() * 20 - 10); x.restore(); } }
    else { x.drawImage(base, 0, 0); for (let i = 0; i < 30; i++) { const r = w * (0.006 + R() * 0.012), px = R() * w, py = R() * h; x.save(); x.beginPath(); x.arc(px, py, r, 0, 7); x.clip(); x.translate(px, py); x.scale(-0.6, -0.6); x.translate(-px, -py); x.drawImage(base, 0, 0); x.restore(); } }
    cache.set(k, c); return c;
  }

  // ---------------------------------------------------------------- render one comparison
  OG._vs = { V, EXT, DV, paint: cv => paint(cv) }; // used to film the demo videos
  function paint(cv) {
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = x.createLinearGradient(0, 0, 0, H);
    if (V.mode === 'prog') { bg.addColorStop(0, '#1f4f8f'); bg.addColorStop(1, '#2d6bb5'); } else { bg.addColorStop(0, '#f4f7fb'); bg.addColorStop(1, '#e3eaf3'); }
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const g = frameLayout(W, H);
    let labels;
    if (V.mode === 'prog' && V.pview !== 'grid') { paintDetail(x, W, H); return; }
    if (V.mode === 'prog') {
      // the four designs side by side, entry level on the left, top of the range on the right
      const keys = Object.keys(DESIGNS), n = keys.length, slot = W / n;
      const a = Math.min(slot * 0.42, H * 0.36 / 0.8), b = a * 0.8, cy = H * 0.43;
      const fs = Math.max(12, Math.round(Math.min(H * 0.042, slot * 0.075)));
      keys.forEach((k, i) => {
        const p = { cx: slot * (i + 0.5), cy }, gg = { a, b, L: p, R: p };
        x.save(); x.shadowColor = 'rgba(10,25,55,.4)'; x.shadowBlur = 22; x.shadowOffsetY = 8; x.fillStyle = '#dfe6ee'; lensPath(x, p.cx, p.cy, a, b); x.fill(); x.restore();
        intoLens(x, p, gg, (c, w, h) => progLens(c, w, h, designFor(k)));
        lensPath(x, p.cx, p.cy, a, b); x.lineWidth = V.design === k ? 5 : 2.5; x.strokeStyle = V.design === k ? '#ffd24a' : 'rgba(255,255,255,.95)'; x.stroke();
        const d = DESIGNS[k], ty = cy + b + 14;
        x.save(); x.textAlign = 'center'; x.textBaseline = 'top'; x.fillStyle = '#fff';
        x.font = `bold ${fs}px "Segoe UI",Tahoma,Arial`; x.fillText(tr('Progressif') + ' ' + tr(d.label), p.cx, ty);
        x.font = `${Math.round(fs * 0.82)}px "Segoe UI",Tahoma,Arial`; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText(tr(d.range), p.cx, ty + fs * 1.35);
        const r = fs * 0.36, gap = r * 2.9, x0 = p.cx - gap * 1.5, yy = ty + fs * 2.75 + r;
        for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(x0 + j * gap, yy, r, 0, 7); if (j < d.dots) { x.fillStyle = '#fff'; x.fill(); } else { x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke(); } }
        x.restore();
      });
      return;
    } else if (EXT_KINDS.includes(V.treat) && V.tview !== 'through') { paintExt(x, W, H); return;
    } else if (V.treat === 'miroir') {
      const m = MIRRORS[V.mirror || 'argent'][1];
      intoLens(x, g.L, g, (c, w, h) => { c.drawImage(view('sun', w, h, true), 0, 0); });
      intoLens(x, g.R, g, (c, w, h) => { c.drawImage(view('sun', w, h, false), 0, 0); tint(c, w, h, '70,72,78', 0.55, false); c.fillStyle = `rgba(${m.join(',')},.10)`; c.fillRect(0, 0, w, h); });
      labels = [tr('Verre blanc'), tr('Solaire miroir') + ' ' + tr(MIRRORS[V.mirror || 'argent'][0])];
    } else if (V.treat === 'hydro') {
      intoLens(x, g.L, g, (c, w, h) => c.drawImage(rainView(w, h, false), 0, 0));
      intoLens(x, g.R, g, (c, w, h) => c.drawImage(rainView(w, h, true), 0, 0));
      labels = [tr('Sans hydrophobe'), tr('Avec hydrophobe')];
    } else if (V.treat === 'rayure') {
      intoLens(x, g.L, g, (c, w, h) => { c.drawImage(view('street', w, h), 0, 0); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(0, 0, w, h); scratches(c, w / 2, h / 2, w / 2, h / 2, 0.6); });
      intoLens(x, g.R, g, (c, w, h) => c.drawImage(view('street', w, h), 0, 0));
      labels = [tr('Verre rayé après un an'), tr('Avec anti-rayure')];
    } else if (V.treat === 'drive') {
      const nv = (w, h) => night(view('street', w, h));
      intoLens(x, g.L, g, (c, w, h) => { const n = nv(w, h); c.drawImage(n, 0, 0); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7; c.drawImage(blurred(n, Math.round(w * 0.035)), 0, 0); c.restore(); });
      intoLens(x, g.R, g, (c, w, h) => { const n = nv(w, h); c.filter = 'contrast(1.2) brightness(1.7)'; c.drawImage(n, 0, 0); c.filter = 'none'; c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(255,205,130,.4)'; c.fillRect(0, 0, w, h); c.restore(); });
      labels = [tr('Verre blanc la nuit'), tr('Verre drive')];
    } else if (V.treat === 'ar' && V.arScene === 'nuit') {
      // night driving: without anti-reflection the lights spread into halos and ghost images, with it they stay sharp
      const nv = (w, h) => night(view('street', w, h));
      intoLens(x, g.L, g, (c, w, h) => { const n = nv(w, h); c.drawImage(n, 0, 0); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; c.drawImage(blurred(n, Math.round(w * 0.035)), 0, 0); c.globalAlpha = 0.35; c.drawImage(n, w * 0.05, h * 0.07, w * 0.92, h * 0.92); c.globalAlpha = 0.18; c.drawImage(blurred(n, 3), -w * 0.04, -h * 0.05, w * 1.04, h * 1.04); c.restore(); c.fillStyle = 'rgba(255,240,220,.07)'; c.fillRect(0, 0, w, h); });
      intoLens(x, g.R, g, (c, w, h) => { const n = nv(w, h); c.drawImage(n, 0, 0); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.15; c.drawImage(blurred(n, Math.round(w * 0.02)), 0, 0); c.restore(); });
      labels = [tr('Sans antireflet'), tr('Avec antireflet')];
    } else if (V.treat === 'ar') {
      intoLens(x, g.L, g, (c, w, h) => { c.drawImage(view('interior', w, h), 0, 0); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, w, h); reflections(c, w, h, 1); });
      intoLens(x, g.R, g, (c, w, h) => { c.drawImage(view('interior', w, h), 0, 0); reflections(c, w, h, 0.06); });
      labels = [tr('Sans antireflet'), tr('Avec antireflet')];
    } else if (V.treat === 'blue') {
      intoLens(x, g.L, g, (c, w, h) => { c.drawImage(view('interior', w, h), 0, 0); blueGlow(c, w, h, 1); });
      intoLens(x, g.R, g, (c, w, h) => { c.drawImage(view('interior', w, h), 0, 0); tint(c, w, h, '255,236,190', 0.12, false); });
      labels = [tr('Sans filtre'), tr('Filtre lumière bleue')];
    } else if (V.treat === 'photo') {
      const t = TINTS[V.tint];
      intoLens(x, g.L, g, (c, w, h) => { c.drawImage(view('sun', w, h, true), 0, 0); });
      intoLens(x, g.R, g, (c, w, h) => { c.drawImage(view('sun', w, h, true), 0, 0); tint(c, w, h, t.rgb.join(','), 0.08 + 0.72 * V.sun, false); });
      labels = [tr('Verre blanc'), tr('Photochromique') + ' ' + tr(t.label) + ' · ' + Math.round(V.sun * 100) + '%'];
    } else if (V.treat === 'polar') {
      paintPolar(x, W, H);
      return;
    } else {
      const t = TINTS[V.tint], al = CATS[V.cat];
      const water = false;
      const glare = (w, h) => { const k = 'glare:' + w + 'x' + h; if (!cache.has(k)) cache.set(k, surfaceGlare(view('polar', w, h))); return cache.get(k); };
      const plain = (w, h) => water ? glare(w, h) : view('sun', w, h, true);
      const pol = (w, h) => { if (!water) return polarView(w, h); const k = 'polw:' + w + 'x' + h; if (!cache.has(k)) cache.set(k, polarise(view('polar', w, h))); return cache.get(k); };
      intoLens(x, g.L, g, (c, w, h) => { c.drawImage(plain(w, h), 0, 0); });
      intoLens(x, g.R, g, (c, w, h) => { c.drawImage(plain(w, h), 0, 0); tint(c, w, h, t.rgb.join(','), al, V.grad); });
      labels = [tr('Sans lunettes de soleil'), tr('Solaire') + ' ' + tr(t.label) + ' · ' + tr('Cat.') + ' ' + V.cat];
    }
    drawFrame(x, W, H, g, labels);
  }

  // ---------------------------------------------------------------- UI
  OG.visionBody = function (mode, ctx) {
    V.mode = mode;
    const pr = OG.db.settings.lensOptions || {};
    const price = k => pr[k] ? ' · ' + U.money(pr[k]) : '';
    let ctl = '';
    const views = `<div class="vs-ctl"><div class="seg">${[['detail', 'Vue détaillée'], ['grid', '4 gammes côte à côte']].map(([k, l]) => `<button class="${(V.pview || 'detail') === k ? 'on' : ''}" data-act="vsSet" data-k="pview" data-v="${k}">${tr(l)}</button>`).join('')}</div>
      <span class="small muted">${tr('Situation')} :</span><div class="seg">${Object.entries(PSCENES).map(([k, l]) => `<button class="${V.pscene === k ? 'on' : ''}" data-act="vsSet" data-k="pscene" data-v="${k}">${esc(tr(l))}</button>`).join('')}</div>
      ${V.pscene === 'rue' ? `<label class="check"><input type="checkbox" ${V.phone ? 'checked' : ''} data-change="vsPhone"> ${tr('Téléphone')}</label>` : ''}</div>`;
    if (mode === 'prog' && V.pview !== 'grid') {
      const addKey = 'prog_' + V.design;
      return `${views}<div class="pd-wrap"><div class="pd-left"><div class="vs-stage pd-stage"><canvas class="vs-cv"></canvas>${detailBar()}</div>
        <p class="vs-help">${tr('Faites glisser le verre sur l’image. Le cercle suit le regard : en haut on voit loin, au milieu l’écran, en bas on lit. Sur les côtés, l’image est floue et déformée.')}</p></div>${detailPanel()}</div>
        <div class="btn-row ls-actions">${ctx && ctx.onAddOption ? `<button class="btn primary" data-act="vsAdd2" data-k="${addKey}">${I('plus')} ${tr('Ajouter au dossier')}${price(addKey)}</button>` : ''}<button class="btn ghost" data-act="lsPrices">${I('tag')} Prix des verres</button><button class="btn ghost" data-act="vsPhotos">${I('camera')} Photos du simulateur</button></div>`;
    }
    if (mode === 'prog') {
      ctl = views + `<div class="vs-ctl"><span class="small muted">Pour le dossier :</span><div class="seg">${Object.entries(DESIGNS).map(([k, d]) => `<button class="${V.design === k ? 'on' : ''}" data-act="vsSet" data-k="design" data-v="${k}">${esc(d.label)}</button>`).join('')}</div>
        <label>Addition <select data-change="vsAdd">${[0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5].map(a => `<option value="${a}"${Math.abs(V.add - a) < 0.01 ? ' selected' : ''}>+${a.toFixed(2)}</option>`).join('')}</select></label>
        <label class="check"><input type="checkbox" ${V.zones ? 'checked' : ''} data-change="vsZones"> ${tr('Carte des zones (couleurs)')}</label>
</div>
        <div class="vs-ctl">${V.zones ? `<span class="vs-legend"><i style="background:#18b05a"></i>${tr('Net')} <i style="background:#f59e0b"></i>${tr('Léger flou')} <i style="background:#e0262b"></i>${tr('Flou et déformation')}</span>` : ''}</div>
        <p class="vs-help">Le haut du verre sert à voir de loin, le couloir au milieu pour l’écran, le bas pour lire. Sur les côtés, entre les pointillés, l’image est floue et déformée. De gauche à droite : de l’entrée de gamme au très haut de gamme. Plus le design est haut de gamme, plus ces zones sont petites et basses.</p>`;
    } else {
      ctl = `<div class="vs-ctl"><div class="seg">${Object.entries(TREATS).map(([k, l]) => `<button class="${V.treat === k ? 'on' : ''}" data-act="vsSet" data-k="treat" data-v="${k}">${esc(l)}</button>`).join('')}</div></div>`;
      if (V.treat === 'photo' || V.treat === 'sun' || V.treat === 'polar') ctl += `<div class="vs-ctl"><div class="vs-tints">${Object.entries(TINTS).map(([k, t]) => `<button class="vs-tint ${V.tint === k ? 'on' : ''}" data-act="vsSet" data-k="tint" data-v="${k}" title="${esc(t.label)}"><i style="background:rgb(${t.rgb.join(',')})"></i><span>${esc(t.label)}</span></button>`).join('')}</div></div>`;
      if (EXT_KINDS.includes(V.treat) && V.tview !== 'through') ctl += `<div class="vs-ctl"><button class="btn sm ${V.noRot ? '' : 'ghost'}" data-act="vsTogRot">${V.noRot ? '▶ ' + tr('Reprendre la rotation') : '⏸ ' + tr('Arrêter la rotation')}</button>${V.treat === 'blue' ? `<button class="btn sm ${V.tester ? '' : 'ghost'}" data-act="vsTester">${V.tester ? '⏹ ' + tr('Arrêter le test') : '🔦 ' + tr('Testeur lumière bleue')}</button>` : ''}${V.treat === 'photo' ? `<button class="btn sm ${V.photoManual ? '' : 'ghost'}" data-act="vsTogPhoto">${V.photoManual ? '▶ ' + tr('Remettre en automatique') : '⏸ ' + tr('Arrêter l’automatique')}</button>` : ''}</div>`;
      if (V.treat === 'photo') ctl += `<div class="vs-ctl"><label class="vs-range">${I('home')} ${tr('Intérieur')} <input type="range" min="0" max="1" step="0.01" value="${V.sun}" data-input="vsSun"> ${tr('Plein soleil')} ☀</label></div><p class="vs-help">Le verre est clair à l’intérieur et fonce tout seul au soleil (UV), dans la couleur choisie. Il redevient clair en quelques minutes.</p>`;
      if (V.treat === 'sun') ctl += `<div class="vs-ctl"><div class="seg">${[1, 2, 3, 4].map(c => `<button class="${V.cat === c ? 'on' : ''}" data-act="vsSet" data-k="cat" data-v="${c}">Cat. ${c}</button>`).join('')}</div><label class="check"><input type="checkbox" ${V.grad ? 'checked' : ''} data-change="vsGrad"> Dégradé</label></div><p class="vs-help">Catégorie 2 = soleil moyen, catégorie 3 = soleil fort (le plus courant), catégorie 4 = montagne / mer (interdit pour conduire).</p>`;
      if (V.treat === 'polar') ctl += `<div class="vs-ctl"><div class="seg"><button class="${V.scene === 'water' ? 'on' : ''}" data-act="vsSet" data-k="scene" data-v="water">Pêche / mer</button><button class="${V.scene === 'road' ? 'on' : ''}" data-act="vsSet" data-k="scene" data-v="road">Route</button></div>${V.tview === 'through' ? `<label class="vs-range">${tr('Reflet faible')} <input type="range" min="0" max="1" step="0.05" value="${V.glare}" data-change="vsGlare"> ${tr('Reflet très fort')} ☀</label>` : ''}</div><p class="vs-help">Le soleil se reflète sur l’eau et sur la route et éblouit. Le verre polarisé supprime ces reflets : sur l’eau on voit les poissons et le fond, sur la route on voit nettement les voitures.</p>`;
      if (EXT_KINDS.includes(V.treat)) ctl += `<div class="vs-ctl"><div class="seg">${[['ext', 'Vu de l’extérieur (3D)'], ['through', 'Vu à travers le verre']].map(([k, l]) => `<button class="${(V.tview === 'through') === (k === 'through') ? 'on' : ''}" data-act="vsSet" data-k="tview" data-v="${k}">${tr(l)}</button>`).join('')}</div>
        ${V.treat === 'miroir' ? `<div class="vs-tints">${Object.entries(MIRRORS).map(([k, [l, c]]) => `<button class="vs-tint ${(V.mirror || 'argent') === k ? 'on' : ''}" data-act="vsSet" data-k="mirror" data-v="${k}" title="${esc(tr(l))}"><i style="background:linear-gradient(135deg,rgb(${c.map(v => Math.min(255, v + 50)).join(',')}),rgb(${c.join(',')}),rgb(${c.map(v => v * 0.5 | 0).join(',')}))"></i><span>${esc(tr(l))}</span></button>`).join('')}</div>` : ''}
        ${V.treat === 'ar' && V.tview !== 'through' ? `<div class="seg">${Object.entries(AR_COLORS).map(([k, [l]]) => `<button class="${(V.arColor || 'vert') === k ? 'on' : ''}" data-act="vsSet" data-k="arColor" data-v="${k}">${tr(l)}</button>`).join('')}</div>` : ''}</div>`;
      const HELP = { miroir: 'Le miroir renvoie la lumière : moins d’éblouissement au soleil, et on ne voit plus les yeux de l’extérieur. Plusieurs couleurs possibles.', hydro: 'Le traitement hydrophobe fait perler l’eau : les gouttes glissent au lieu de s’étaler, le verre reste net sous la pluie et se nettoie plus facilement.', rayure: 'Le durci anti-rayure protège le verre organique : sans lui, les fines rayures accrochent la lumière et la vision devient voilée.', drive: 'Le verre drive (conduite) réduit l’éblouissement des phares la nuit et renforce les contrastes : routes, panneaux et tableau de bord plus nets.' };
      if (HELP[V.treat]) ctl += `<p class="vs-help">${tr(HELP[V.treat])}</p>`;
      if (V.treat === 'ar' && V.tview === 'through') ctl += `<div class="vs-ctl"><div class="seg"><button class="${V.arScene !== 'nuit' ? 'on' : ''}" data-act="vsSet" data-k="arScene" data-v="interieur">${tr('Intérieur')}</button><button class="${V.arScene === 'nuit' ? 'on' : ''}" data-act="vsSet" data-k="arScene" data-v="nuit">${tr('Nuit (conduite)')}</button></div></div>`;
      if (V.treat === 'ar') ctl += `<p class="vs-help">Sans antireflet, le verre renvoie la lumière : reflets gênants, fatigue le soir et en conduite, et vos yeux se voient mal sur les photos. Avec antireflet, la vision est plus claire et le verre presque invisible.</p>`;
      if (V.treat === 'blue') ctl += `<p class="vs-help">Le filtre lumière bleue réduit l’éblouissement des écrans (téléphone, ordinateur) et la fatigue visuelle. Le verre garde un très léger reflet bleu-violet.</p>`;
    }
    const addKey = mode === 'prog' ? 'prog_' + V.design : V.treat === 'photo' ? 'photo' : V.treat === 'sun' ? 'tint' : V.treat === 'polar' ? 'polar' : V.treat;
    return `${ctl}<div class="vs-stage"><canvas class="vs-cv"></canvas></div>
      <div class="btn-row ls-actions">${ctx && ctx.onAddOption ? `<button class="btn primary" data-act="vsAdd2" data-k="${addKey}">${I('plus')} Ajouter au dossier${price(addKey)}</button>` : ''}<button class="btn ghost" data-act="lsPrices">${I('tag')} Prix des verres</button><button class="btn ghost" data-act="vsPhotos">${I('camera')} Photos du simulateur</button></div>`;
  };
  OG.visionPaint = function (root) { const cv = root.querySelector('.vs-cv'); paint(cv); if (cv && V.mode === 'prog' && V.pview !== 'grid') OG.progDetailHook(cv); else if (cv && V.mode !== 'prog' && EXT_KINDS.includes(V.treat) && V.tview !== 'through') OG.extHook(cv); else if (cv) { cv.onpointerdown = cv.onpointermove = null; cv.style.cursor = ''; cv.style.touchAction = ''; } };
  OG.visionOptionLine = function (k) {
    const pr = OG.db.settings.lensOptions || {}, t = TINTS[V.tint];
    const labels = { prog_standard: 'Design progressif Standard', prog_confort: 'Design progressif Confort', prog_premium: 'Design progressif Premium', prog_elite: 'Design progressif Excellence', ar: 'Traitement antireflet', blue: 'Filtre lumière bleue', miroir: 'Traitement miroir ' + MIRRORS[V.mirror || 'argent'][0].toLowerCase(), hydro: 'Traitement hydrophobe', rayure: 'Durci anti-rayure', drive: 'Verre drive (conduite de nuit)', photo: 'Photochromique ' + t.label.toLowerCase(), polar: 'Solaire polarisé ' + t.label.toLowerCase() + ' cat. ' + V.cat, tint: 'Teinte solaire ' + t.label.toLowerCase() + ' cat. ' + V.cat + (V.grad ? ' dégradé' : '') };
    return { label: labels[k] || k, price: pr[k] || 0, cost: (OG.db.settings.lensOptionCosts || {})[k] || 0 };
  };
  OG.LENS_OPTION_KEYS = [['prog_standard', 'Progressif Standard (supplément)'], ['prog_confort', 'Progressif Confort (supplément)'], ['prog_premium', 'Progressif Premium (supplément)'], ['prog_elite', 'Progressif Excellence (supplément)'], ['ar', 'Antireflet'], ['blue', 'Filtre lumière bleue'], ['miroir', 'Miroir'], ['hydro', 'Hydrophobe'], ['rayure', 'Anti-rayure'], ['drive', 'Verre drive'], ['photo', 'Photochromique'], ['tint', 'Teinte solaire'], ['polar', 'Polarisé']];

  const rep = () => { if (OG.lensSimRepaint) OG.lensSimRepaint(); };
  A.vsGlare = (d, el) => { V.glare = Number(el.value); const cv = U.$('.vs-cv'); if (cv && V.tview === 'through') paint(cv); };
  A.vsSet = d => { V[d.k] = d.k === 'cat' ? Number(d.v) : d.v; rep(); };
  A.vsTog = d => { if (d.k === 'anim') { animate(); return; } if (d.k === 'reel') V.reel = !V.reel; else if (d.k === 'couloir') { V.couloir = !(V.couloir && !V.reel); V.reel = false; } else V[d.k] = !V[d.k]; rep(); };
  A.vsGamme = (d, el) => { V.design = Object.keys(DESIGNS)[Number(el.value)]; rep(); };
  A.vsAddR = (d, el) => { V.add = Number(el.value); rep(); };
  A.vsAdd = (d, el) => { V.add = Number(el.value); rep(); };
  A.vsZones = (d, el) => { V.zones = el.checked; rep(); };
  A.vsPhone = (d, el) => { V.phone = el.checked; rep(); };
  // ---- the shop's own photos
  function resizeToJpeg(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = canvas(im.width * s, im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.86)); }; im.onerror = () => rej(new Error('Image illisible.')); im.src = r.result; };
      r.onerror = () => rej(new Error('Fichier illisible.')); r.readAsDataURL(file);
    });
  }
  A.vsPhotos = () => {
    const own = OG.db.settings.visionPhotos || {};
    const m = ui.modal({
      title: 'Photos du simulateur', size: 'md',
      body: `<p class="muted small">Utilisez vos propres photos (prises en paysage, de jour). Elles restent sur cet ordinateur.</p>
        <div class="vs-photos">${Object.entries(SLOTS).map(([k, l]) => `<div class="vs-ph">${photoSrc(k) ? `<img src="${esc(photoSrc(k))}" alt="">` : '<span class="vs-noph">—</span>'}<div><b>${esc(l)}</b><div class="btn-row"><label class="btn sm">${I('upload')} Choisir<input type="file" accept="image/*" data-slot="${k}" hidden></label>${own[k] ? `<button class="btn sm ghost" data-reset="${k}">Photo d’origine</button>` : ''}</div></div></div>`).join('')}</div>`,
      footer: '<button class="btn primary" data-close>Terminé</button>'
    });
    m.el.querySelectorAll('input[data-slot]').forEach(inp => inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      try { const url = await resizeToJpeg(f); OG.db.settings.visionPhotos = Object.assign({}, OG.db.settings.visionPhotos, { [inp.dataset.slot]: url }); OG.log('settings', 'vision', inp.dataset.slot, 'Photo du simulateur'); OG.save(); m.close(); cache.clear(); rep(); A.vsPhotos(); }
      catch (e) { ui.toast(e.message, 'error'); }
    });
    m.el.querySelectorAll('[data-reset]').forEach(b => b.onclick = () => { const p = Object.assign({}, OG.db.settings.visionPhotos); delete p[b.dataset.reset]; OG.db.settings.visionPhotos = p; OG.save(); m.close(); cache.clear(); rep(); A.vsPhotos(); });
  };
  A.vsGrad = (d, el) => { V.grad = el.checked; rep(); };
  A.vsPolar = (d, el) => { V.polar = el.checked; rep(); };
  A.vsSun = (d, el) => { V.sun = Number(el.value); if (EXT_KINDS.includes(V.treat) && V.tview !== 'through' && !V.photoManual) { V.photoManual = true; rep(); return; } const cv = U.$('.vs-cv'); if (cv && V.tview === 'through') paint(cv); };
  A.vsTogRot = () => { V.noRot = !V.noRot; rep(); };
  A.vsTester = () => { V.tester = !V.tester; rep(); };
  A.vsTogPhoto = () => { V.photoManual = !V.photoManual; if (V.photoManual) V.sun = EXT.uv; rep(); };
})(window.OG);
