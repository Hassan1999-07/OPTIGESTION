'use strict';
/* OptiGestion Pro — VIP lens simulator: thickness & weight by refractive index, 2D profile, 3D view.
   Estimates from standard optics (sag formula, Vogel base curves, superellipse frame shape).
   Real values depend on the laboratory's design; differences between indices are what matters. */
(function (OG) {
  const U = OG.u, ui = OG.ui, esc = U.esc, I = ui.icon, A = OG.act;

  const INDICES = [
    { k: '150', n: 1.50, name: '1.50', label: 'Organique standard', abbe: 58, dens: 1.32, ct: 2.0, flat: 1.00 },
    { k: '156', n: 1.56, name: '1.56', label: 'Aminci', abbe: 37, dens: 1.28, ct: 1.8, flat: 0.95 },
    { k: '159', n: 1.59, name: '1.59', label: 'Polycarbonate (incassable)', abbe: 31, dens: 1.20, ct: 1.5, flat: 0.90 },
    { k: '160', n: 1.60, name: '1.60', label: 'Aminci', abbe: 42, dens: 1.30, ct: 1.5, flat: 0.90 },
    { k: '167', n: 1.67, name: '1.67', label: 'Très aminci', abbe: 32, dens: 1.35, ct: 1.4, flat: 0.85 },
    { k: '174', n: 1.74, name: '1.74', label: 'Ultra aminci', abbe: 33, dens: 1.46, ct: 1.3, flat: 0.80 },
    { k: '190', n: 1.90, name: '1.9', label: 'Minéral (verre)', abbe: 30, dens: 4.02, ct: 1.6, flat: 0.75, mineral: true }
  ];
  const FRAMES = { cercle: { label: 'Cerclée (plastique / métal)', edge: 0.8 }, nylor: { label: 'Nylor (demi-cerclée)', edge: 1.6 }, percee: { label: 'Percée (sans monture)', edge: 2.0 } };
  OG.LENS_INDICES = INDICES;

  // ---------------------------------------------------------------- optics
  const pd = v => { const s = String(v ?? '').trim().replace('−', '-').replace(',', '.'); if (!s || /^pl/i.test(s)) return 0; const n = Number(s); return Number.isFinite(n) ? n : 0; };
  function sag(F, n, h) { // signed sag (mm) of a surface of power F (D) at height h (mm)
    if (!F) return 0;
    const r = (n - 1) * 1000 / Math.abs(F);
    const s = h >= r ? r : r - Math.sqrt(r * r - h * h);
    return Math.sign(F) * s;
  }
  function shapeR(a, b, m, th) { // superellipse radius at angle th
    const c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th));
    return 1 / Math.pow(Math.pow(c / a, m) + Math.pow(s / b, m), 1 / m);
  }
  // power along a meridian (direction th, radians, 0 = horizontal) for a sphero-cylinder
  const powerAt = (S, C, axDeg, th) => S + C * Math.pow(Math.sin(th - axDeg * Math.PI / 180), 2);

  // Frame outline in mm: points {gx, gy} around the boxing centre, gx > 0 toward the nose, gy > 0 upward.
  // lens designs: flatter front (aspheric) and a little thinner; sharper on the sides
  const DESIGNS = {
    sph: { name: 'Sphérique', flat: 1, tf: 1, sharp: 2, dist: 1, demo: 1.9 },
    asph: { name: 'Asphérique', flat: 0.72, tf: 0.93, sharp: 3, dist: 0.45, demo: 1.0 },
    dasph: { name: 'Double asphérique', flat: 0.62, tf: 0.88, sharp: 4, dist: 0.2, demo: 0.3 }
  };
  function superPts(A, B, n = 120) { const a = A / 2, b = B / 2, out = []; for (let i = 0; i < n; i++) { const th = i / n * Math.PI * 2, R = shapeR(a, b, 2.6, th); out.push({ gx: R * Math.cos(th), gy: R * Math.sin(th) }); } return out; }
  function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const p = pts[i], q = pts[j]; if ((p.gy > y) !== (q.gy > y) && x < (q.gx - p.gx) * (y - p.gy) / (q.gy - p.gy) + p.gx) c = !c; } return c; }

  // side: 'od' (wearer's right eye = left of the picture, nose toward +x) or 'og' (mirror)
  function lensModel(eye, idx, frame, opt) {
    const S = pd(eye.sph), C = pd(eye.cyl), AX = pd(eye.axe);
    const se = S + C / 2;
    const design = opt.design || (opt.asph ? 'asph' : 'sph'), DS = DESIGNS[design] || DESIGNS.sph;
    const bcNom = Math.min(10, Math.max(0.5, se >= 0 ? se + 6 : se / 2 + 6)) * idx.flat * DS.flat;
    const r1 = 530 / bcNom;                         // front radius kept by the lab (mm)
    const F1 = (idx.n - 1) * 1000 / r1;              // real front power for this index
    const pts = frame.shape && frame.shape.length > 8 ? frame.shape : superPts(frame.A, frame.B);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    pts.forEach(p => { x0 = Math.min(x0, p.gx); x1 = Math.max(x1, p.gx); y0 = Math.min(y0, p.gy); y1 = Math.max(y1, p.gy); });
    const a = (x1 - x0) / 2, b = (y1 - y0) / 2;
    const dec = Math.max(-8, Math.min(8, (frame.A + frame.DBL) / 2 - frame.ep)); // optical centre shift toward the nose
    const sd = (opt.side || 'od') === 'og' ? -1 : 1;  // picture orientation, for the cylinder axis (TABO, seen from the front)
    const thick0 = (x, y) => { const h = Math.hypot(x, y), th = Math.atan2(y, x); const P = powerAt(S, C, AX, th); return -sag(F1, idx.n, h) - sag(P - F1, idx.n, h); };
    const rel = (gx, gy) => DS.tf * thick0(sd * (gx - dec), gy);      // thickness relative to the optical centre (aspheric designs: a little thinner)
    const frontSag = (gx, gy) => sag(F1, idx.n, Math.hypot(gx, gy)); // drawing: front curve centred on the frame
    const rim = []; let needEdge = -Infinity;
    pts.forEach(p => { const d = rel(p.gx, p.gy); rim.push({ gx: p.gx, gy: p.gy, d }); needEdge = Math.max(needEdge, -d); });
    const edgeMin = FRAMES[frame.type] ? FRAMES[frame.type].edge : 0.8;
    const ctMin = Math.max(idx.ct * (frame.type === 'percee' ? 1.1 : 1), 0);
    const tc = Math.max(ctMin, edgeMin + needEdge);
    let eMax = 0, eMin = Infinity, iMax = 0;
    rim.forEach((p, i) => { p.t = tc + p.d; if (p.t > eMax) { eMax = p.t; iMax = i; } eMin = Math.min(eMin, p.t); });
    let vol = 0; const st = 1;
    for (let gx = x0; gx <= x1; gx += st) for (let gy = y0; gy <= y1; gy += st) { if (!inPoly(pts, gx, gy)) continue; vol += Math.max(0.3, tc + rel(gx, gy)) * st * st; }
    const weight = vol / 1000 * idx.dens;
    const maxT = Math.max(tc, eMax);
    // how big the eye looks from the front: power factor × shape factor (vertex to the eye's entrance pupil ≈ 15 mm)
    const mag = 1 / (1 - 0.015 * se) / (1 - (tc / 1000 / idx.n) * F1);
    return { design, mag, idx, S, C, AX, se, F1, r1, tc, eMax, eMin, iMax, maxT, weight, rim, dec, a, b, B: y1 - y0, thick0, rel, frontSag, plus: se > 0.25 };
  }
  OG.lensModel = lensModel;

  function recommend(se) {
    const p = Math.abs(se);
    if (p < 2) return '150'; if (p < 3.5) return '156'; if (p < 5) return '160'; if (p < 7) return '167'; return '174';
  }

  // ---------------------------------------------------------------- drawing: side profile (horizontal meridian, true scale)
  function profileSvg(models, sel) {
    const W = 620, rowH = 64, pad = 40, scale = 5; // px per mm
    const tt = x => (OG.i18n && OG.i18n.mode === 'ar' && OG.t ? OG.t(x) : x);
    let g = '', cx0 = W / 2 + 40, dec = models[0] ? models[0].dec : 0, a0 = models[0] ? models[0].a : 25;
    // which side is which: temple on the left, nose on the right; the pupil = optical centre (thinnest point of a minus lens)
    const Xg = gx => cx0 + gx * scale * 0.92, H = pad * 2 + models.length * rowH;
    g += `<text x="${Xg(-a0).toFixed(1)}" y="14" class="pf-side">◀ ${esc(tt('Côté tempe'))}</text><text x="${Xg(a0).toFixed(1)}" y="14" text-anchor="end" class="pf-side">${esc(tt('Côté nez'))} ▶</text>`;
    g += `<line x1="${Xg(dec).toFixed(1)}" y1="22" x2="${Xg(dec).toFixed(1)}" y2="${H - 6}" class="pf-pup"/><text x="${Xg(dec).toFixed(1)}" y="32" text-anchor="middle" class="pf-pupt">${esc(tt('Pupille (centre optique)'))}</text>`;
    models.forEach((md, i) => {
      const y0 = pad + i * rowH + 18;
      const pts = [];
      for (let gx = -md.a; gx <= md.a + 0.01; gx += 0.5) {
        const front = md.frontSag(gx, 0);
        const t = md.tc + md.rel(gx, 0);
        pts.push([gx, front, front + t]);
      }
      const minF = Math.min(...pts.map(p => p[1]));
      const cx = cx0;
      const X = gx => cx + gx * scale * 0.92, Y = z => y0 + (z - minF) * scale * 0.9;
      const front = pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`), back = pts.slice().reverse().map(p => `${X(p[0]).toFixed(1)},${Y(p[2]).toFixed(1)}`);
      const on = md.idx.k === sel;
      g += `<text x="8" y="${y0 + 14}" class="pf-l ${on ? 'on' : ''}">${md.idx.name}</text><text x="8" y="${y0 + 30}" class="pf-s">${md.maxT.toFixed(1)} mm</text>`;
      g += `<polygon points="${front.join(' ')} ${back.join(' ')}" class="pf-lens ${on ? 'on' : ''}"/>`;
      if (on) { const l = pts[0], r = pts[pts.length - 1]; g += `<text x="${(X(l[0]) - 6).toFixed(1)}" y="${(Y((l[1] + l[2]) / 2) + 4).toFixed(1)}" text-anchor="end" class="pf-e">${(l[2] - l[1]).toFixed(1)}</text><text x="${(X(r[0]) + 6).toFixed(1)}" y="${(Y((r[1] + r[2]) / 2) + 4).toFixed(1)}" class="pf-e">${(r[2] - r[1]).toFixed(1)}</text>`; }
    });
    return `<svg class="pf" viewBox="0 0 ${W + 30} ${H}" role="img" aria-label="Profil des verres">${g}</svg>`;
  }

  // ---------------------------------------------------------------- frame shapes from the try-on catalogue (true outline of each model)
  const SHAPES = {};          // id -> { pts (mm at the model's calibre), A, B } once the photo is measured
  const catalogue = () => [...((OG.db && OG.db.meta && OG.db.meta.tryonFrames) || []), ...(window.OG_TRYON_FRAMES || [])].filter(f => Array.isArray(f.lens) && f.lens.length > 8);
  function resample(pts, n) {
    const L = [0]; for (let i = 1; i <= pts.length; i++) { const p = pts[i - 1], q = pts[i % pts.length]; L.push(L[i - 1] + Math.hypot(q.gx - p.gx, q.gy - p.gy)); }
    const tot = L[pts.length], out = []; let j = 0;
    for (let k = 0; k < n; k++) { const d = k / n * tot; while (L[j + 1] < d) j++; const p = pts[j], q = pts[(j + 1) % pts.length], u = (d - L[j]) / ((L[j + 1] - L[j]) || 1); out.push({ gx: p.gx + (q.gx - p.gx) * u, gy: p.gy + (q.gy - p.gy) * u }); }
    for (let pass = 0; pass < 2; pass++) { const c = out.map(p => ({ ...p })); out.forEach((p, i) => { const a = c[(i + n - 1) % n], b = c[(i + 1) % n]; p.gx = (a.gx + 2 * c[i].gx + b.gx) / 4; p.gy = (a.gy + 2 * c[i].gy + b.gy) / 4; }); }
    return out;
  }
  function measureShape(f) {
    if (SHAPES[f.id] || !f.src) return SHAPES[f.id];
    SHAPES[f.id] = { loading: true };
    const im = new Image();
    im.onload = () => {
      const W = im.naturalWidth, H = im.naturalHeight;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      f.lens.forEach(([u, v]) => { x0 = Math.min(x0, u * W); x1 = Math.max(x1, u * W); y0 = Math.min(y0, v * H); y1 = Math.max(y1, v * H); });
      const k = (f.A || 52) / (x1 - x0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const raw = f.lens.map(([u, v]) => ({ gx: (u * W - cx) * k, gy: -(v * H - cy) * k })); // picture-left lens = OD: the nose is toward +x
      const dbl = (W / 2 - x1) * 2 * k;                       // bridge of the photographed frame (the right lens is the mirror)
      const pts = resample(raw, 72);
      const sh = { pts, A: f.A || 52, B: (y1 - y0) * k, DBL: dbl, img: im, W, H, cxL: cx, cyL: cy, mmPx: k, x1px: x1 };
      try { measureRim(sh, f); } catch (e) { console.warn('rim', e); }
      try { lightTexture(sh); } catch (_) {}
      SHAPES[f.id] = sh;
      if (SIM.frame.model === f.id) { SIM.frame.B = Math.round(SHAPES[f.id].B); if (!SIM.sizeFixed && dbl > 10 && dbl < 28) SIM.frame.DBL = Math.round(dbl); if (SIM.repaint) SIM.repaint(); }
    };
    im.onerror = () => { SHAPES[f.id] = { failed: true }; };
    im.src = f.src;
    return SHAPES[f.id];
  }
  // Along the outward normal of each outline point, how far the frame goes on the photo, and its colour there.
  function lightTexture(sh) { // the same photo, at most 900 px wide: drawing pieces of it is several times faster
    const k = Math.min(1, 900 / sh.W); if (k >= 1) return;
    const c = document.createElement('canvas'); c.width = Math.round(sh.W * k); c.height = Math.round(sh.H * k); c.getContext('2d').drawImage(sh.img, 0, 0, c.width, c.height);
    sh.tex = c; sh.texK = k;
  }
  function measureRim(sh, f) {
    const cv = document.createElement('canvas'); cv.width = sh.W; cv.height = sh.H;
    const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(sh.img, 0, 0);
    const D = c.getImageData(0, 0, sh.W, sh.H).data;
    const px = (gx, gy) => { const u = Math.round(sh.cxL + gx / sh.mmPx), v = Math.round(sh.cyL - gy / sh.mmPx); if (u < 0 || v < 0 || u >= sh.W || v >= sh.H) return null; const o = (v * sh.W + u) * 4; return [D[o], D[o + 1], D[o + 2], D[o + 3]]; };
    const P = sh.pts, n = P.length; let area = 0; P.forEach((p, i) => { const q = P[(i + 1) % n]; area += p.gx * q.gy - q.gx * p.gy; });
    const ori = area > 0 ? 1 : -1, half = (sh.W / 2 - sh.cxL) * sh.mmPx; // nose side: never past the middle of the photo
    sh.rimW = []; sh.rimC = [];
    P.forEach((p, i) => {
      const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; let tx = b.gx - a.gx, ty = b.gy - a.gy; const l = Math.hypot(tx, ty) || 1; const nx = ori * ty / l, ny = -ori * tx / l;
      let seen = false, last = 0, gap = 0, rs = 0, gs = 0, bs = 0, cnt = 0;
      for (let d = -0.4; d <= 14; d += 0.2) {
        const x = p.gx + nx * d, y = p.gy + ny * d; if (x > half) break;
        const q = px(x, y); if (!q) break;
        if (q[3] > 90) { seen = true; last = d; gap = 0; if (d > 0) { rs += q[0]; gs += q[1]; bs += q[2]; cnt++; } }
        else if (seen && (gap += 0.2) > 0.6) break;
        else if (!seen && d > 2.5) break;
      }
      sh.rimW.push(Math.max(0.5, last)); sh.rimC.push(cnt ? [rs / cnt | 0, gs / cnt | 0, bs / cnt | 0] : null);
    });
    // a light smoothing so a stray pixel does not make a spike
    sh.rimW = sh.rimW.map((w, i) => { const v = [sh.rimW[(i + n - 1) % n], w, sh.rimW[(i + 1) % n]].sort((x, y) => x - y)[1]; return v; });
    // colour of the bridge: opaque pixels of the middle column
    let r = 0, g = 0, bb = 0, k = 0; const u = Math.round(sh.W / 2);
    for (let v = 0; v < sh.H; v++) { const o = (v * sh.W + u) * 4; if (D[o + 3] > 120) { r += D[o]; g += D[o + 1]; bb += D[o + 2]; k++; } }
    sh.bridgeC = k ? [r / k | 0, g / k | 0, bb / k | 0] : null;
    // the bridge, column by column between the two lenses: its opaque runs on the photo
    const lensR = sh.x1px, Bpx = sh.B / sh.mmPx, stepU = Math.max(1, Math.round(0.6 / sh.mmPx));
    sh.bridge = [];
    for (let u = Math.floor(lensR); u <= Math.ceil(sh.W - lensR); u += stepU) {
      const runs = []; let st = -1, gap = 0;
      const vA = Math.max(0, Math.round(sh.cyL - 0.95 * Bpx)), vB = Math.min(sh.H - 1, Math.round(sh.cyL + 0.7 * Bpx));
      for (let v = vA; v <= vB + 1; v++) {
        const on = v <= vB && D[(v * sh.W + u) * 4 + 3] > 90;
        if (on) { if (st < 0) st = v; gap = 0; }
        else if (st >= 0 && (++gap > 2 || v > vB)) { const e = v - gap; if (e - st >= 2) runs.push([st, e]); st = -1; gap = 0; }
      }
      sh.bridge.push({ u, runs: runs.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).slice(0, 2).sort((a, b) => a[0] - b[0]) });
    }
    sh.hingeY = f.hinge != null ? -(f.hinge * sh.H - sh.cyL) * sh.mmPx : null;   // height of the hinge (mm, + = up)
  }
  function frameShape() { // outline at the chosen calibre, or null (standard shape)
    const id = SIM.frame.model; if (!id) return null;
    const f = catalogue().find(x => x.id === id); if (!f) return null;
    const sh = measureShape(f); if (!sh || !sh.pts) return null;
    const k = SIM.frame.A / sh.A; return sh.pts.map(p => ({ gx: p.gx * k, gy: p.gy * k }));
  }
  const frameLook = () => {
    const f = SIM.frame.model && catalogue().find(x => x.id === SIM.frame.model);
    const type = SIM.frame.type;
    if (type === 'percee') return { kind: 'percee', color: f ? f.temple : '#b9b9b6', metal: true };
    if (!f) return { kind: type, color: '#2b2f36', metal: false };
    const sh = SHAPES[f.id];
    return { kind: type, color: f.temple || '#222', metal: !!f.metal, photo: sh && sh.img ? sh : null };
  };

  // ---------------------------------------------------------------- drawing: 3D spectacles (canvas, painter's algorithm)
  const hex = c => { const m = String(c || '').match(/^#?([0-9a-f]{6})$/i); const v = m ? parseInt(m[1], 16) : 0x333333; return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  function buildGlasses(mOD, mOG, look, A, DBL) {
    const prims = [];
    const RIM = look.kind === 'percee' ? null : look.metal ? { w: 1.1, d: 1.6 } : { w: 3.4, d: 3.8 }; // real sizes: acetate ≈ 3–4 mm, metal wire ≈ 1–2 mm
    const base = hex(look.color);
    const lensSide = (md, sideSign) => {          // sideSign: -1 = OD on the left of the picture, +1 = OG
      const cx = sideSign * (A + DBL) / 2;
      const W = (gx, gy, z) => [cx - sideSign * gx, gy, z];   // OD: nose toward +x ; OG mirrored
      const rim = md.rim, n = rim.length;
      // outward normals of the outline
      let area = 0; rim.forEach((p, i) => { const q = rim[(i + 1) % n]; area += p.gx * q.gy - q.gx * p.gy; });
      const ori = area > 0 ? 1 : -1;
      const nrm = rim.map((p, i) => { const a = rim[(i + n - 1) % n], b = rim[(i + 1) % n]; let tx = b.gx - a.gx, ty = b.gy - a.gy; const l = Math.hypot(tx, ty) || 1; return [ori * ty / l, -ori * tx / l]; });
      const zF = rim.map(p => -md.frontSag(p.gx, p.gy));              // front surface at the edge
      const zB = rim.map((p, i) => zF[i] - p.t);                      // back surface at the edge
      const bev = rim.map((p, i) => zF[i] - Math.min(1.2, p.t * 0.3)); // bevel line held by the rim
      // lens surfaces: rings from the optical centre outward
      const RINGS = [0, 0.45, 0.8, 1];
      const ocx = md.dec, surf = (back) => RINGS.map(f => rim.map(p => { const gx = ocx + (p.gx - ocx) * f, gy = p.gy * f; const zf = -md.frontSag(gx, gy); return W(gx, gy, back ? zf - (md.tc + md.rel(gx, gy)) : zf); }));
      const fr = surf(false), bk = surf(true);
      for (let r = 0; r < RINGS.length - 1; r++) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        prims.push({ k: 'glass', p: [fr[r][i], fr[r][j], fr[r + 1][j], fr[r + 1][i]], face: 1 });
        prims.push({ k: 'glass', p: [bk[r][i], bk[r][j], bk[r + 1][j], bk[r + 1][i]], face: -1 });
      }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; prims.push({ k: 'edge', p: [W(rim[i].gx, rim[i].gy, zF[i]), W(rim[j].gx, rim[j].gy, zF[j]), W(rim[j].gx, rim[j].gy, zB[j]), W(rim[i].gx, rim[i].gy, zB[i])], t: (rim[i].t + rim[j].t) / 2 }); }
      // rim (full, or top half for nylor)
      const ph = look.photo && look.photo.rimW && look.photo.rimW.length === n ? look.photo : null, sc = ph ? A / ph.A : 1;
      const uv = ph ? (gx, gy) => [(sideSign < 0 ? ph.cxL : ph.W - ph.cxL) + sideSign * -1 * (gx / sc) / ph.mmPx, ph.cyL - (gy / sc) / ph.mmPx] : null;
      if (RIM) {
        const inn = rim.map((p, i) => [p.gx - nrm[i][0] * 0.5, p.gy - nrm[i][1] * 0.5]);
        const out = rim.map((p, i) => { const w = ph ? ph.rimW[i] * sc : RIM.w; return [p.gx + nrm[i][0] * w, p.gy + nrm[i][1] * w]; });
        const zf = bev.map(z => z + RIM.d / 2), zb = bev.map(z => z - RIM.d / 2);
        const topOnly = look.kind === 'nylor', yCut = -0.05 * md.B;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          if (topOnly && (rim[i].gy < yCut || rim[j].gy < yCut)) { prims.push({ k: 'nylon', p: [W(rim[i].gx, rim[i].gy, bev[i]), W(rim[j].gx, rim[j].gy, bev[j])] }); continue; }
          const I0 = W(inn[i][0], inn[i][1], zf[i]), I1 = W(inn[j][0], inn[j][1], zf[j]), O0 = W(out[i][0], out[i][1], zf[i]), O1 = W(out[j][0], out[j][1], zf[j]);
          const Ib0 = W(inn[i][0], inn[i][1], zb[i]), Ib1 = W(inn[j][0], inn[j][1], zb[j]), Ob0 = W(out[i][0], out[i][1], zb[i]), Ob1 = W(out[j][0], out[j][1], zb[j]);
          if (ph) {
            const t = [uv(...inn[i]), uv(...inn[j]), uv(...out[j]), uv(...out[i])], col = ph.rimC[i] || ph.rimC[j];
            prims.push({ k: 'rim', p: [I0, I1, O1, O0], uv: t, face: 1 }, { k: 'rim', p: [O0, O1, Ob1, Ob0], col }, { k: 'rim', face: -1, p: [Ib1, Ib0, Ob0, Ob1], uv: [t[1], t[0], t[3], t[2]] }, { k: 'rim', p: [I1, I0, Ib0, Ib1], col });
          } else prims.push({ k: 'rim', p: [I0, I1, O1, O0] }, { k: 'rim', p: [O0, O1, Ob1, Ob0] }, { k: 'rim', p: [Ib1, Ib0, Ob0, Ob1] }, { k: 'rim', p: [I1, I0, Ib0, Ib1] });
        }
      }
      // hinge point (outer side, upper third) and nose point (inner side, upper third)
      const pick = (want) => { let best = 0, bv = -Infinity; rim.forEach((p, i) => { const v = want * p.gx + 0.6 * p.gy; if (p.gy > -0.1 * md.B && v > bv) { bv = v; best = i; } }); return best; };
      let ih = pick(-1); const inose = pick(1);
      const off = RIM ? RIM.w : 0.5;
      let hinge = W(rim[ih].gx - off, rim[ih].gy, bev[ih] - (RIM ? 0 : 1));
      if (ph && ph.hingeY != null) { // the temple leaves the frame exactly where the photo shows its hinge
        const hy = ph.hingeY * sc; let bd = Infinity;
        rim.forEach((p, i) => { if (p.gx < 0) { const d = Math.abs(p.gy - hy) - p.gx * 0.02; if (d < bd) { bd = d; ih = i; } } });
        const w = Math.max(off, ph.rimW[ih] * sc);
        hinge = W(rim[ih].gx + nrm[ih][0] * w - 0.4, hy, bev[ih] - (RIM ? 0 : 1));
      }
      const nose = W(rim[inose].gx + off * 0.5, rim[inose].gy, bev[inose]);
      let zs = 0; bev.forEach(z => zs += z); const zPlane = zs / n + (RIM ? RIM.d / 2 : 0.5);
      return { hinge, nose, zPlane };
    };
    const L = lensSide(mOD, -1), R = lensSide(mOG, 1);
    // bar between two points with a square cross-section (bridge, temples)
    const bcol = look.photo && look.photo.bridgeC, tcol = hex(look.color), G0 = hex(look.color);
    const bar = (a, b, w, h, k = 'rim', col = null) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map(v => v / l);
      let up = [0, 1, 0]; if (Math.abs(u[1]) > 0.9) up = [1, 0, 0];
      const s1 = [u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]]; const l1 = Math.hypot(...s1); s1.forEach((v, i) => s1[i] = v / l1);
      const s2 = [u[1] * s1[2] - u[2] * s1[1], u[2] * s1[0] - u[0] * s1[2], u[0] * s1[1] - u[1] * s1[0]];
      const C = (p, x, y) => [p[0] + s1[0] * x + s2[0] * y, p[1] + s1[1] * x + s2[1] * y, p[2] + s1[2] * x + s2[2] * y];
      const ca = [C(a, -w, -h), C(a, w, -h), C(a, w, h), C(a, -w, h)], cb = [C(b, -w, -h), C(b, w, -h), C(b, w, h), C(b, -w, h)];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; prims.push({ k, p: [ca[i], ca[j], cb[j], cb[i]], col }); }
    };
    const bw = RIM ? (look.metal ? 0.8 : 2.0) : 0.9, bh = RIM ? (look.metal ? 0.8 : 2.2) : 0.9;
    // bridge: a gentle arch between the two nose points
    const N = 8; let prev = L.nose;
    const phb = look.photo && look.photo.bridge && look.photo.bridge.length > 2 ? look.photo : null;
    if (phb) {
      const sc = A / phb.A, x1 = phb.x1px, span = phb.W - 2 * x1, dep = RIM ? RIM.d * 0.8 : 1.2, zc = (L.nose[2] + R.nose[2]) / 2;
      const X = u => -DBL / 2 + (u - x1) / span * DBL, Y = v => -(v - phb.cyL) * phb.mmPx * sc;
      const cols = phb.bridge, c0 = phb.bridgeC || G0;
      for (let i = 0; i + 1 < cols.length; i++) {
        const a = cols[i], b = cols[i + 1]; if (!a.runs.length || a.runs.length !== b.runs.length) continue;
        a.runs.forEach((ra, k) => {
          const rb = b.runs[k];
          const F = (u, v) => [X(u), Y(v), zc + dep / 2], Bk = (u, v) => [X(u), Y(v), zc - dep / 2];
          const uv = [[a.u, ra[0]], [b.u, rb[0]], [b.u, rb[1]], [a.u, ra[1]]];
          prims.push({ k: 'rim', p: uv.map(([u, v]) => F(u, v)), uv, face: 1 });
          prims.push({ k: 'rim', face: -1, p: [Bk(b.u, rb[0]), Bk(a.u, ra[0]), Bk(a.u, ra[1]), Bk(b.u, rb[1])], uv: [uv[1], uv[0], uv[3], uv[2]] });
          prims.push({ k: 'rim', p: [F(a.u, ra[0]), F(b.u, rb[0]), Bk(b.u, rb[0]), Bk(a.u, ra[0])], col: c0 }, { k: 'rim', p: [F(b.u, rb[1]), F(a.u, ra[1]), Bk(a.u, ra[1]), Bk(b.u, rb[1])], col: c0 });
        });
      }
    }
    if (!phb) for (let i = 1; i <= N; i++) { const u = i / N; const p = [L.nose[0] + (R.nose[0] - L.nose[0]) * u, L.nose[1] + (R.nose[1] - L.nose[1]) * u + Math.sin(u * Math.PI) * 2.5, L.nose[2] + (R.nose[2] - L.nose[2]) * u + Math.sin(u * Math.PI) * 1.2]; bar(prev, p, bw, bh, 'rim', bcol); prev = p; }
    // temples: straight back with a slight outward angle, the tip bends down
    const tw = look.metal ? 0.7 : 1.5, th = look.metal ? 1.0 : 2.6;
    [[L.hinge, -1], [R.hinge, 1]].forEach(([h, sg]) => {
      const p1 = [h[0] + sg * 2.5, h[1], h[2] - 5], p2 = [h[0] + sg * 9, h[1] - 2, h[2] - 100], p3 = [h[0] + sg * 10, h[1] - 18, h[2] - 132];
      bar(h, p1, tw * 1.4, th * 1.2, 'rim', tcol); bar(p1, p2, tw, th, 'rim', tcol); bar(p2, p3, tw, th * 0.9, 'rim', tcol);
    });
    return { prims, base, zPlane: (L.zPlane + R.zPlane) / 2, look };
  }

  function draw3d(canvas, mOD, mOG, view) {
    if (!canvas || !mOD || !mOG) return;
    const dpr = window.devicePixelRatio || 1, Wc = canvas.clientWidth, Hc = canvas.clientHeight;
    if (!Wc || !Hc) return;
    if (canvas.width !== Math.round(Wc * dpr)) { canvas.width = Math.round(Wc * dpr); canvas.height = Math.round(Hc * dpr); }
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, Wc, Hc);
    const look = frameLook(), key = [mOD.idx.k, mOD.tc, mOD.eMax, mOG.tc, mOG.eMax, SIM.frame.A, SIM.frame.DBL, SIM.frame.model, SIM.frame.type, mOD.rim.length, !!look.photo].join('|');
    canvas._g = canvas._g && canvas._g.key === key ? canvas._g : Object.assign(buildGlasses(mOD, mOG, look, SIM.frame.A, SIM.frame.DBL), { key });
    const G = canvas._g;
    const k = Math.min(Wc / 172, Hc / 92);                     // fixed scale: a bigger calibre gives bigger glasses
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    const pivotZ = -28, f = 650;
    const P = q => { const x = q[0], y = q[1], z = q[2] - pivotZ; const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; const s = f / (f - z2); return [Wc / 2 + x1 * k * s, Hc * 0.5 - y1 * k * s, z2]; };
    const light = [-0.35, 0.55, 0.76];
    const items = [];
    const nzF = P([0, 0, 1])[2] - P([0, 0, 0])[2];   // > 0: the front of the glasses faces us
    for (const pr of G.prims) {
      // (no culling: hidden faces are covered by the painter's order)
      if (pr.k === 'ring') { const o = pr.outer.map(P), i = pr.inner.map(P); let z = 0; o.forEach(v => z += v[2]); items.push({ pr, o, i, r: pr.ref.map(x => [x.uv, P(x.w)]), z: z / o.length + 0.05 }); continue; }
      const q = pr.p.map(P);
      let z = 0; q.forEach(v => z += v[2]); z /= q.length;
      if (pr.k === 'glass') z -= 0.8;                         // the glass stays under the rim drawn at the same depth
      items.push({ pr, q, z });
    }
    const ph = G.look && G.look.photo;   // the textured 3D frame is the same from every side (no flat picture on top)
    items.sort((a, b) => a.z - b.z);
    const [br, bg, bb] = G.base;
    for (const it of items) {
      const q = it.q, pr = it.pr;
      if (pr.k === 'ring' && ph) {
        const [[[u0, v0], p0], [[u1, v1], p1], [[u2, v2], p2]] = it.r, den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (Math.abs(den) < 1e-6) continue;
        const [x0, y0] = p0, [x1, y1] = p1, [x2, y2] = p2;
        const m11 = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / den, m12 = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / den;
        const m21 = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / den, m22 = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / den;
        ctx.save(); ctx.beginPath();
        it.o.forEach((v, k) => k ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.closePath();
        it.i.forEach((v, k) => k ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.closePath();
        const c0 = (ph.rimC && ph.rimC[0]) || G.base; ctx.fillStyle = `rgb(${c0[0]},${c0[1]},${c0[2]})`; ctx.fill('evenodd'); ctx.clip('evenodd');
        ctx.transform(m11, m21, m12, m22, x0 - m11 * u0 - m12 * v0, y0 - m21 * u0 - m22 * v0);
        const T = ph.tex || ph.img; ctx.drawImage(T, 0, 0, T.width || T.naturalWidth, T.height || T.naturalHeight, 0, 0, ph.W, ph.H);
        ctx.restore();
        const shade = 0.28 * (1 - Math.min(1, Math.abs(nzF))); if (shade > 0.01) { ctx.beginPath(); it.o.forEach((v, k) => k ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.closePath(); it.i.forEach((v, k) => k ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.closePath(); ctx.fillStyle = `rgba(0,0,0,${shade.toFixed(3)})`; ctx.fill('evenodd'); }
        continue;
      }
      if (pr.k === 'photo') { const h = it.half; ctx.save(); ctx.globalAlpha = h.a; ctx.transform((h.ux[0] - h.o[0]) / h.sw, (h.ux[1] - h.o[1]) / h.sw, (h.vy[0] - h.o[0]) / ph.H, (h.vy[1] - h.o[1]) / ph.H, h.o[0], h.o[1]); ctx.drawImage(ph.img, h.sx, 0, h.sw, ph.H, 0, 0, h.sw, ph.H); ctx.restore(); continue; }
      if (pr.k === 'nylon') { ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); ctx.strokeStyle = 'rgba(40,40,40,.55)'; ctx.lineWidth = 0.8; ctx.stroke(); continue; }
      // normal in screen space for the shading
      const ux = q[1][0] - q[0][0], uy = q[1][1] - q[0][1], uz = q[1][2] - q[0][2], vx = q[3][0] - q[0][0], vy = q[3][1] - q[0][1], vz = q[3][2] - q[0][2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const lam = Math.abs(nx * light[0] - ny * light[1] + nz * light[2]);
      ctx.beginPath(); q.forEach((v, i) => i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.closePath();
      if (pr.k === 'glass') { ctx.fillStyle = 'rgba(175,210,240,.11)'; ctx.fill(); }
      else if (pr.k === 'edge') { // polished glass edge: light, a bright reflection when it faces the light, no visible seams
        const hl = Math.pow(lam, 6), w = 0.78 + 0.22 * lam;
        ctx.fillStyle = `rgb(${Math.min(255, 196 * w + 70 * hl) | 0},${Math.min(255, 220 * w + 50 * hl) | 0},${Math.min(255, 238 * w + 30 * hl) | 0})`; ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.9; ctx.stroke(); }
      else if (pr.uv && ph) {
        const tri = (a, b, c) => { const [x0, y0] = q[a], [x1, y1] = q[b], [x2, y2] = q[c], [u0, v0] = pr.uv[a], [u1, v1] = pr.uv[b], [u2, v2] = pr.uv[c];
          const den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (Math.abs(den) < 1e-6) return;
          const m11 = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / den, m12 = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / den;
          const m21 = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / den, m22 = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / den;
          const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3, g = (x, y) => [x + (x - cx) * 0.06 + Math.sign(x - cx) * 0.4, y + (y - cy) * 0.06 + Math.sign(y - cy) * 0.4]; // a hair larger: no seams
          ctx.save(); ctx.beginPath(); ctx.moveTo(...g(x0, y0)); ctx.lineTo(...g(x1, y1)); ctx.lineTo(...g(x2, y2)); ctx.closePath(); ctx.clip();
          ctx.transform(m11, m21, m12, m22, x0 - m11 * u0 - m12 * v0, y0 - m21 * u0 - m22 * v0);
          const us = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 2), vs = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - 2), ue = Math.min(ph.W, Math.ceil(Math.max(u0, u1, u2)) + 2), ve = Math.min(ph.H, Math.ceil(Math.max(v0, v1, v2)) + 2);
          if (ue > us && ve > vs) { const T = ph.tex || ph.img, K = ph.tex ? ph.texK : 1; ctx.drawImage(T, us * K, vs * K, (ue - us) * K, (ve - vs) * K, us, vs, ue - us, ve - vs); }
          ctx.restore(); };
        // what is behind the photo's transparent pixels: the frame colour, then the photo, then the light
        const c0 = pr.col || (ph.rimC && ph.rimC[0]) || G.base; ctx.fillStyle = `rgb(${c0[0]},${c0[1]},${c0[2]})`;
        ctx.fill(); tri(0, 1, 2); tri(0, 2, 3);
        const sh = 0.32 * (1 - lam); if (sh > 0.01) { ctx.beginPath(); q.forEach((v, i) => i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.closePath(); ctx.fillStyle = `rgba(0,0,0,${sh.toFixed(3)})`; ctx.fill(); }
      }
      else { const [cr, cg, cb] = pr.col || G.base; const w = 0.35 + 0.75 * lam, spec = pr.k === 'rim' ? Math.pow(lam, 18) * 120 : 0; ctx.fillStyle = `rgb(${Math.min(255, cr * w + spec) | 0},${Math.min(255, cg * w + spec) | 0},${Math.min(255, cb * w + spec) | 0})`; ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6; ctx.stroke(); }
    }
    // thickest edge of each lens
    [[mOD, -1, 'OD'], [mOG, 1, 'OG']].forEach(([md, sg, lab]) => {
      const p = md.rim[md.iMax]; if (!p || !(md.eMax > 0)) return;
      const cx = sg * (SIM.frame.A + SIM.frame.DBL) / 2, z = -md.frontSag(p.gx, p.gy) - p.t / 2, s = P([cx - sg * p.gx, p.gy, z]);
      ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.font = '600 12px system-ui,sans-serif'; const txt = lab + ' ' + md.eMax.toFixed(1) + ' mm', w = ctx.measureText(txt).width + 10;
      const x = Math.max(2, Math.min(Wc - w - 2, s[0] < Wc / 2 ? s[0] - w - 6 : s[0] + 6)), y = Math.max(2, s[1] - 22);
      ctx.fillStyle = 'rgba(15,23,42,.82)'; ctx.beginPath(); ctx.arc(s[0], s[1], 3, 0, 7); ctx.fill(); ctx.fillRect(x, y, w, 18); ctx.fillStyle = '#fff'; ctx.fillText(txt, x + 5, y + 13);
    });
  }

  // ---------------------------------------------------------------- drawing: the lens alone, turning (cut to the frame shape)
  function drawLens(canvas, md, view) {
    if (!canvas || !md) return;
    const dpr = window.devicePixelRatio || 1, Wc = canvas.clientWidth, Hc = canvas.clientHeight; if (!Wc || !Hc) return;
    if (canvas.width !== Math.round(Wc * dpr)) { canvas.width = Math.round(Wc * dpr); canvas.height = Math.round(Hc * dpr); }
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, Wc, Hc);
    const k = Math.min(Wc, Hc) / (Math.max(md.a, md.b) * 2 + 16);
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    const P = (x, y, z) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; return [Wc / 2 + x1 * k, Hc / 2 - y1 * k, z2]; };
    // the whole lens: curved front and back surfaces (rings from the centre) and the edge
    const RINGS = [0, 0.3, 0.6, 0.85, 1], n = md.rim.length;
    const zF = (gx, gy) => -md.frontSag(gx, gy), zB = (gx, gy) => zF(gx, gy) - Math.max(0.3, md.tc + md.rel(gx, gy));
    const zMid = (zF(0, 0) + zB(0, 0)) / 2;
    const ring = (f, back) => md.rim.map(p => { const gx = p.gx * f, gy = p.gy * f; return P(gx, gy, (back ? zB(gx, gy) : zF(gx, gy)) - zMid); });
    const F = RINGS.map(f => ring(f, false)), Bk = RINGS.map(f => ring(f, true));
    const items = [];
    const quad = (q, kind, t) => { let z = 0; q.forEach(v => z += v[2]); items.push({ q, kind, t, z: z / 4 }); };
    for (let r = 0; r < RINGS.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad([F[r][i], F[r][j], F[r + 1][j], F[r + 1][i]], 'face'); quad([Bk[r][i], Bk[r][j], Bk[r + 1][j], Bk[r + 1][i]], 'face'); }
    const L = RINGS.length - 1;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad([F[L][i], F[L][j], Bk[L][j], Bk[L][i]], 'edge', (md.rim[i].t + md.rim[j].t) / 2); }
    items.sort((a, b) => a.z - b.z);
    const tMax = md.maxT || 1;
    for (const it of items) {
      ctx.beginPath(); it.q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      if (it.kind === 'face') { ctx.fillStyle = 'rgba(120,170,225,.16)'; ctx.fill(); }
      else { const sh = 0.55 + 0.45 * Math.min(1, it.t / tMax); ctx.fillStyle = `rgb(${Math.round(40 + 60 * (1 - sh))},${Math.round(110 + 40 * (1 - sh))},${Math.round(190 + 40 * sh)})`; ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.8; ctx.stroke(); }
    }
    // outline of the lens as seen (front surface rim) and a soft light
    const nz = P(0, 0, 1)[2] - P(0, 0, 0)[2], near = nz >= 0 ? F : Bk, rim = near[L];
    const c0 = near[0][0], grd = ctx.createRadialGradient(c0[0] - md.a * k * 0.3, c0[1] - md.b * k * 0.4, 4, c0[0], c0[1], md.a * k * 1.2);
    grd.addColorStop(0, 'rgba(255,255,255,.45)'); grd.addColorStop(0.4, 'rgba(200,225,250,.12)'); grd.addColorStop(1, 'rgba(110,160,215,.08)');
    ctx.beginPath(); rim.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = grd; ctx.fill(); ctx.strokeStyle = 'rgba(20,70,130,.5)'; ctx.lineWidth = 1.1; ctx.stroke();
  }


  // ---------------------------------------------------------------- component
  const SIM = { tab: 'thick', eye: 'od', sel: '', design: 'sph', frame: { A: 52, B: 38, DBL: 18, type: 'cercle', epOD: 31, epOG: 31, model: 'std-papillon-ecaille' }, rx: null, view: { yaw: 0.6, pitch: 0.22 }, raf: 0, ctx: null };

  function prices() { const p = OG.db.settings.lensPrices || {}; return p; }
  function compute() {
    const rx = SIM.rx || { od: OG.emptyEye(), og: OG.emptyEye() };
    const eye = rx[SIM.eye] || OG.emptyEye();
    const shape = frameShape();
    const frame = Object.assign({}, SIM.frame, { shape, ep: SIM.eye === 'od' ? SIM.frame.epOD : SIM.frame.epOG });
    const oe = SIM.eye === 'od' ? 'og' : 'od';
    const models = INDICES.map(ix => lensModel(eye, ix, frame, { design: SIM.design, side: SIM.eye }));
    const other = INDICES.map(ix => lensModel(rx[oe] || OG.emptyEye(), ix, Object.assign({}, frame, { ep: SIM.eye === 'od' ? SIM.frame.epOG : SIM.frame.epOD }), { design: SIM.design, side: oe }));
    // "Le verre seul": the round-cornered lens as before, not cut to the frame
    const std = INDICES.map(ix => lensModel(eye, ix, Object.assign({}, frame, { shape: null, B: SIM.frame.B, ep: (SIM.frame.A + SIM.frame.DBL) / 2 }), { design: SIM.design, side: SIM.eye }));
    return { models, other, std, se: models[0].se };
  }

  const t = s => (OG.i18n && OG.i18n.mode === 'ar' && OG.t ? OG.t(s) : s);
  function designCard(eye0, sel) {
    const shape = frameShape();
    const frame = Object.assign({}, SIM.frame, { shape, ep: SIM.eye === 'od' ? SIM.frame.epOD : SIM.frame.epOG });
    const P = Math.round((sel.se || 0) * 4) / 4;   // the correction entered at the top of the simulator
    const eye = Object.assign(OG.emptyEye(), { sph: (P > 0 ? '+' : '') + P.toFixed(2) });
    const D = Object.keys(DESIGNS).map(k => lensModel(eye, sel.idx, frame, { design: k, side: SIM.eye })); SIM._dz = D;
    const quick = [-10, -6, -3, 0, 3, 6, 10];
    const pct = m => { const v = (m - 1) * 100; return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + ' %'; };
    const stars = n => '★'.repeat(n) + '☆'.repeat(4 - n);
    return `<div class="card ls-design"><div class="card-h"><h2>${I('eye')} <span>Sphérique · Asphérique · Double asphérique</span> <bdi>${sel.idx.name}</bdi></h2><span class="muted small">${t('L’œil vu de face à travers le verre')}</span></div>
      <div class="ls-pw"><label class="check small"><input type="checkbox" data-change="lsDemo" ${SIM.demo !== false ? 'checked' : ''}> ${t('Accentuer la différence (démonstration)')}</label></div>
      <div class="ls-dz">${D.map((m, i) => { const k = Object.keys(DESIGNS)[i], d = DESIGNS[k]; return `<figure class="${SIM.design === k ? 'on' : ''}" data-act="lsDesignPick" data-k="${k}"><canvas class="ls-eye" data-i="${i}" data-mag="${(SIM.demo !== false ? 1 + (m.mag - 1) * d.demo : m.mag).toFixed(4)}" data-dist="${(0.014 * P * d.dist * (SIM.demo !== false ? d.demo * 1.4 : 1)).toFixed(4)}"></canvas>${SIM.demo !== false ? `<span class="ls-demo">${t('effet accentué')}</span>` : ''}
        <figcaption><b>${esc(t(d.name))}</b>
        <span><i>${t('Taille de l’œil')}</i><bdi>${pct(m.mag)}</bdi></span>
        <span><i>${t('Bord')}</i><bdi>${m.eMax.toFixed(1)} mm</bdi></span><span><i>${t('Centre')}</i><bdi>${m.tc.toFixed(1)} mm</bdi></span>
        <span><i>${t('Déformation sur les bords')}</i><bdi>${Math.abs(P) < 1 ? '—' : t(d.dist > 0.8 ? 'Forte' : d.dist > 0.3 ? 'Moyenne' : 'Faible')}</bdi></span>
        <span><i>${t('Galbe')}</i><bdi>${m.F1.toFixed(1)} D</bdi></span><span><i>${t('Netteté sur les côtés')}</i><bdi class="stars">${stars(d.sharp)}</bdi></span></figcaption></figure>`; }).join('')}</div>
      ${SIM.demo !== false ? `<p class="small"><b>${t('Démonstration :')}</b> ${t('sur les images, la différence entre les trois designs est accentuée pour bien la montrer au client. Les chiffres sous chaque image sont les valeurs réelles.')}</p>` : ''}
      <p class="small muted">${t('La taille de l’œil dépend surtout de la puissance du verre (myope : plus petit, hypermétrope : plus grand). Le design asphérique, plus plat et plus fin, réduit un peu cet effet — surtout pour les verres positifs — et donne une vision plus nette sur les côtés.')}</p></div>`;
  }
  // Both eyes behind the chosen frame (its real photo when there is one); through each lens the face is
  // smaller (minus) or bigger (plus) than around it: the eyes, the eyebrows and the side of the face "jump" at the rim.
  function drawEyeDemo(cv, mag, dist = 0, md = null) {
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H || !OG.eyeImage) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const x = cv.getContext('2d', { willReadFrequently: true }); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const f = SIM.frame.model && catalogue().find(z => z.id === SIM.frame.model), ph = f && SHAPES[f.id] && SHAPES[f.id].img ? SHAPES[f.id] : null;
    // layout in mm: the frame front is about 2A + DBL wide
    const A = ph ? ph.A : SIM.frame.A, front = ph ? ph.W * ph.mmPx : 2 * A + SIM.frame.DBL + 12;
    const k = W * 0.96 / front, ox = W / 2, oy = H * 0.42;                 // px per mm, centre of the frame on the canvas
    let lensC, poly;
    if (ph) {
      const toC = (u, v) => [ox + (u - ph.W / 2) * ph.mmPx * k, oy + (v - ph.cyL) * ph.mmPx * k];
      const od = ph.pts.map(p => toC(ph.cxL + p.gx / ph.mmPx, ph.cyL - p.gy / ph.mmPx)), og = ph.pts.map(p => toC(ph.W - (ph.cxL + p.gx / ph.mmPx), ph.cyL - p.gy / ph.mmPx));
      poly = [od, og]; lensC = [toC(ph.cxL, ph.cyL), toC(ph.W - ph.cxL, ph.cyL)];
    } else {
      const pts = superPts(SIM.frame.A, SIM.frame.B, 80), c = (SIM.frame.A + SIM.frame.DBL) / 2;
      poly = [pts.map(p => [ox + (-c + p.gx) * k, oy - p.gy * k]), pts.map(p => [ox + (c - p.gx) * k, oy - p.gy * k])];
      lensC = [[ox - c * k, oy], [ox + c * k, oy]];
    }
    // pupils: a little toward the nose and above the middle of the lens
    const FA = SIM.face && SIM.face.img && SIM.face.img.complete && SIM.face.a ? SIM.face : null;
    let pd = Math.min(62, Math.abs(lensC[1][0] - lensC[0][0]) / k - 2);
    if (FA) { const r = SIM.rx || {}, ep = U.num(r.od && r.od.ep) + U.num(r.og && r.og.ep), dpx = Math.hypot(FA.b.x - FA.a.x, FA.b.y - FA.a.y); pd = ep >= 50 && ep <= 80 ? ep : FA.irisD ? dpx * 12.5 / FA.irisD : 63; pd = Math.max(50, Math.min(76, pd)); }
    const eyes = [[ox - pd / 2 * k, lensC[0][1] - 2 * k], [ox + pd / 2 * k, lensC[1][1] - 2 * k]];
    const ew = Math.round(25 * k), E = OG.eyeImage(ew, false);
    // a natural eyebrow: thin arched line of short hairs, thicker near the nose, tapering at the temple
    const brow = (ex, ey, side) => {
      let seed = side > 0 ? 7 : 3; const R = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      const P0 = [ex - side * 9 * k, ey + 1.5 * k], P1 = [ex + side * 4 * k, ey - 4 * k], P2 = [ex + side * 17 * k, ey]; // ey here = the line of the brow
      const at = t => [(1 - t) * (1 - t) * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) * (1 - t) * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]];
      x.lineCap = 'round';
      for (let n = 0; n < 150; n++) {
        const t = R(), [bx, by] = at(t), th = (2.4 - 1.8 * t) * k, off = (R() - 0.5) * th;
        const len = (1.6 + R() * 1.4) * k, ang = side > 0 ? -0.35 - t * 0.5 : Math.PI + 0.35 + t * 0.5;
        x.strokeStyle = `rgba(${55 + R() * 25 | 0},${34 + R() * 15 | 0},${24 + R() * 10 | 0},${0.35 + R() * 0.35})`; x.lineWidth = Math.max(0.6, 0.18 * k);
        x.beginPath(); x.moveTo(bx, by + off); x.lineTo(bx + Math.cos(ang) * len, by + off + Math.sin(ang) * len * 0.6); x.stroke();
      }
    };
    // the brows sit just above the top of the frame
    const topAt = (pp, ex) => { let m = Infinity; pp.forEach(([px, py]) => { if (Math.abs(px - ex) < 14 * k) m = Math.min(m, py); }); return m; };
    const browY = eyes.map(([ex], i) => Math.min(eyes[i][1] - 13 * k, topAt(poly[i], ex) - (ph ? 6 : 5) * k));
    const nose = () => { // bridge, sides, tip and nostrils
      const top = oy - 4 * k, tip = eyes[0][1] + 36 * k, w = 8.5 * k;
      const sd = x.createLinearGradient(ox - w * 1.6, 0, ox + w * 1.6, 0); sd.addColorStop(0, 'rgba(140,85,60,0)'); sd.addColorStop(0.3, 'rgba(140,85,60,.18)'); sd.addColorStop(0.5, 'rgba(255,235,220,.10)'); sd.addColorStop(0.7, 'rgba(140,85,60,.18)'); sd.addColorStop(1, 'rgba(140,85,60,0)');
      x.fillStyle = sd; x.beginPath(); x.moveTo(ox - w * 0.55, top); x.quadraticCurveTo(ox - w * 0.75, tip - 10 * k, ox - w * 1.25, tip); x.lineTo(ox + w * 1.25, tip); x.quadraticCurveTo(ox + w * 0.75, tip - 10 * k, ox + w * 0.55, top); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(120,70,50,.35)'; x.lineWidth = Math.max(1, 0.45 * k);
      [-1, 1].forEach(sg => { x.beginPath(); x.moveTo(ox + sg * w * 0.5, top + 6 * k); x.quadraticCurveTo(ox + sg * w * 0.8, tip - 12 * k, ox + sg * w * 1.05, tip - 4 * k); x.stroke(); // side of the nose
        x.beginPath(); x.moveTo(ox + sg * w * 1.05, tip - 4 * k); x.bezierCurveTo(ox + sg * w * 1.55, tip - 2 * k, ox + sg * w * 1.4, tip + 3 * k, ox + sg * w * 0.75, tip + 2.5 * k); x.stroke(); }); // wings
      const hl = x.createRadialGradient(ox, tip - 1 * k, 0.5 * k, ox, tip - 1 * k, 5 * k); hl.addColorStop(0, 'rgba(255,232,215,.45)'); hl.addColorStop(1, 'rgba(255,232,215,0)'); x.fillStyle = hl; x.beginPath(); x.arc(ox, tip - 1 * k, 5 * k, 0, 7); x.fill(); // tip
      x.fillStyle = 'rgba(70,35,25,.55)'; [-1, 1].forEach(sg => { x.beginPath(); x.ellipse(ox + sg * 3.2 * k, tip + 2.6 * k, 2.1 * k, 1.0 * k, sg * 0.35, 0, 7); x.fill(); }); // nostrils
    };
    const photoFace = () => {
      x.fillStyle = '#e8edf2'; x.fillRect(0, 0, W, H);
      const a = FA.a, b = FA.b, ang = Math.atan2(b.y - a.y, b.x - a.x), sc = (eyes[1][0] - eyes[0][0]) / Math.hypot(b.x - a.x, b.y - a.y);
      x.save(); x.translate((eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]); x.rotate(-ang); x.scale(sc, sc); x.translate(-(a.x + b.x) / 2, -(a.y + b.y) / 2); x.drawImage(SIM.faceToon ? toon(FA) : FA.img, 0, 0); x.restore();
    };
    const face = FA ? photoFace : () => {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d8a183'); g.addColorStop(1, '#c98f72'); x.fillStyle = '#e8edf2'; x.fillRect(0, 0, W, H);
      x.fillStyle = g; x.beginPath(); x.moveTo(W * 0.10, -10); x.bezierCurveTo(W * 0.02, H * 0.35, W * 0.05, H * 0.8, W * 0.14, H + 10); x.lineTo(W * 0.86, H + 10); x.bezierCurveTo(W * 0.95, H * 0.8, W * 0.98, H * 0.35, W * 0.90, -10); x.closePath(); x.fill(); // the face, its sides behind the outer part of the lenses
      nose();
      eyes.forEach(([ex, ey], i) => {
        brow(ex, browY[i], i ? 1 : -1);
        x.save(); if (i) { x.translate(ex, ey); x.scale(-1, 1); x.translate(-ex, -ey); } x.drawImage(E.c, ex - E.cx, ey - E.cy); x.restore();
      });
    };
    face();
    {
      const Wd = cv.width, Hd = cv.height, src = x.getImageData(0, 0, Wd, Hd), out = x.getImageData(0, 0, Wd, Hd);
      const mask = document.createElement('canvas'); mask.width = Wd; mask.height = Hd; const mc = mask.getContext('2d'); mc.setTransform(dpr, 0, 0, dpr, 0, 0);
      poly.forEach((pp, i) => { mc.fillStyle = `rgb(${i + 1},0,0)`; mc.beginPath(); pp.forEach(([px, py], j) => j ? mc.lineTo(px, py) : mc.moveTo(px, py)); mc.closePath(); mc.fill(); });
      const M = mc.getImageData(0, 0, Wd, Hd).data, S = src.data, O = out.data;
      const R = poly.map((pp, i) => { const [ex, ey] = eyes[i]; let r = 1; pp.forEach(([px, py]) => { r = Math.max(r, Math.hypot(px - ex, py - ey)); }); return r * dpr; });
      for (let py = 0; py < Hd; py++) for (let px = 0; px < Wd; px++) {
        const o = (py * Wd + px) * 4, li = M[o] - 1; if (li < 0 || li > 1 || M[o + 3] < 128) continue;
        const ex = eyes[li][0] * dpr, ey = eyes[li][1] * dpr, dx = px - ex, dy = py - ey, rr = (dx * dx + dy * dy) / (R[li] * R[li]);
        const m = mag * (1 + dist * rr * 1.6); // dist < 0 for minus (barrel), > 0 for plus (pincushion)
        const sx = Math.round(ex + dx / m), sy = Math.round(ey + dy / m);
        if (sx < 0 || sy < 0 || sx >= Wd || sy >= Hd) continue;
        const so = (sy * Wd + sx) * 4; O[o] = S[so]; O[o + 1] = S[so + 1]; O[o + 2] = S[so + 2]; O[o + 3] = 255;
      }
      x.putImageData(out, 0, 0);
      poly.forEach(pp => { x.fillStyle = 'rgba(190,220,245,.08)'; x.beginPath(); pp.forEach(([px, py], j) => j ? x.lineTo(px, py) : x.moveTo(px, py)); x.closePath(); x.fill(); });
    }
    if (ph) x.drawImage(ph.img, ox - ph.W / 2 * ph.mmPx * k, oy - ph.cyL * ph.mmPx * k, ph.W * ph.mmPx * k, ph.H * ph.mmPx * k); // the real frame on top

    else poly.forEach(pp => { x.strokeStyle = '#2b2f36'; x.lineWidth = 3.4 * k; x.beginPath(); pp.forEach(([px, py], j) => j ? x.lineTo(px, py) : x.moveTo(px, py)); x.closePath(); x.stroke(); });
  }

  function frameModels() {
    const list = catalogue();
    const b = (id, inner, title) => `<button type="button" class="ls-model ${SIM.frame.model === id ? 'on' : ''}" data-act="lsModel" data-id="${esc(id)}" title="${esc(title)}">${inner}</button>`;
    return b('', `<span class="ls-model-std">▭</span><small>${t('Standard')}</small>`, t('Forme standard')) + list.map(f => b(f.id, `<img src="${f.src}" alt=""><small>${esc(f.name || '')}</small>`, (f.name || '') + (f.A ? ' · ' + f.A : ''))).join('');
  }
  function tabs() {
    return `<div class="tabs ls-tabs">${[['thick', 'Épaisseur 1.50 → 1.9'], ['prog', 'Progressif : loin · près'], ['treat', 'Traitements & teintes']].map(([k, l]) => `<button class="${SIM.tab === k ? 'on' : ''}" data-act="lsTab" data-k="${k}">${l}</button>`).join('')}</div>`;
  }
  function body(ctx) {
    if (SIM.tab !== 'thick') return tabs() + OG.visionBody(SIM.tab, ctx);
    return tabs() + bodyThick(ctx);
  }
  function bodyThick(ctx) {
    const { models, other, std, se } = compute();
    const rec = recommend(Math.abs(se) >= Math.abs(other[0].se) ? se : other[0].se);
    if (!SIM.sel) SIM.sel = rec;
    const base = models[0], baseO = other[0], pr = prices();
    const md = models.find(m => m.idx.k === SIM.sel) || models[0];
    const eyeBtn = e => `<button class="${SIM.eye === e ? 'on' : ''}" data-act="lsEye" data-e="${e}">${e === 'od' ? 'OD — œil droit' : 'OG — œil gauche'}</button>`;
    const rxv = SIM.rx ? SIM.rx[SIM.eye] : OG.emptyEye();
    const pct = (v, b) => b > 0 ? Math.round((1 - v / b) * 100) : 0;
    const cards = models.map((m, i) => {
      const o = other[i], wt = m.weight + o.weight, wb = base.weight + baseO.weight;
      const thin = pct(m.maxT, base.maxT), light = pct(wt, wb);
      return `<button class="ls-card ${m.idx.k === SIM.sel ? 'on' : ''}" data-act="lsSel" data-k="${m.idx.k}">
        ${m.idx.k === rec ? '<span class="ls-rec">Conseillé</span>' : ''}
        <div class="ls-n">${m.idx.name}</div><div class="ls-lab">${esc(m.idx.label)}</div>
        <div class="ls-big">${m.maxT.toFixed(1)} <small>mm</small></div><div class="ls-sub">${m.plus ? 'au centre' : 'au bord'}</div>
        <div class="ls-bar"><i style="width:${Math.max(6, m.maxT / Math.max(...models.map(x => x.maxT)) * 100)}%"></i></div>
        <div class="ls-row"><span>Poids paire</span><b>${wt.toFixed(1)} g</b></div>
        ${i ? `<div class="ls-row good"><span>vs 1.50</span><b>${thin >= 0 ? '−' + thin : '+' + (-thin)} % épaisseur · ${light >= 0 ? '−' + light : '<span style="color:#b45309">+' + (-light)} % poids${light < 0 ? '</span>' : ''}</b></div>` : '<div class="ls-row"><span>Référence</span><b>—</b></div>'}
        <div class="ls-row"><span>Abbe</span><b>${m.idx.abbe}</b></div>
        <div class="ls-price">${pr[m.idx.k] ? U.money(pr[m.idx.k]) : '<span class="muted">Prix ?</span>'}</div></button>`;
    }).join('');
    const sel = md;
    return `<div class="ls-top">
        <div class="seg">${eyeBtn('od')}${eyeBtn('og')}</div>
        <div class="ls-rx"><span>SPH <b>${esc(rxv.sph || '0.00')}</b></span><span>CYL <b>${esc(rxv.cyl || '—')}</b></span><span>AXE <b>${esc(rxv.axe || '—')}</b></span><span>EP <b>${SIM.eye === 'od' ? SIM.frame.epOD : SIM.frame.epOG}</b></span>${ctx.editRx ? `<button class="btn xs ghost" data-act="lsRx">${I('edit')} Modifier</button>` : ''}</div>
        <div class="ls-frame">
          <label>Calibre<input type="number" min="38" max="70" value="${SIM.frame.A}" data-change="lsFrame" data-k="A"></label>
          <label>Hauteur<input type="number" min="22" max="60" value="${Math.round(md.B)}" data-change="lsFrame" data-k="B" ${frameShape() ? 'disabled title="Selon la forme de la monture"' : ''}></label>
          <label>Pont<input type="number" min="10" max="26" value="${SIM.frame.DBL}" data-change="lsFrame" data-k="DBL"></label>
          <label>Monture<select data-change="lsFrame" data-k="type">${Object.entries(FRAMES).map(([k, f]) => `<option value="${k}"${SIM.frame.type === k ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select></label>
          <label>Design<select data-change="lsDesign">${Object.entries(DESIGNS).map(([k, d]) => `<option value="${k}" ${SIM.design === k ? 'selected' : ''}>${d.name}</option>`).join('')}</select></label>
        </div></div>
      <div class="ls-cards">${cards}</div>
      <div class="card ls-3d"><div class="card-h"><h2>${I('eye')} <span>Vue 3D de la monture</span> <bdi>${SIM.frame.A}□${SIM.frame.DBL}</bdi></h2><span class="muted small">${t('Glissez pour tourner')} · ${t('le verre est coupé à la forme exacte de la monture')}</span></div>
        <div class="ls-models">${frameModels()}</div>
        <div class="ls-3d-pair"><figure><canvas id="ls3dA"></canvas><figcaption class="ls-cap"><bdi>1.50</bdi> · ${t('bord')} <bdi>${Math.max(base.eMax, baseO.eMax).toFixed(1)} mm</bdi> · ${t('centre')} <bdi>${base.tc.toFixed(1)} mm</bdi></figcaption></figure><figure class="on"><canvas id="ls3dB"></canvas><figcaption class="ls-cap"><bdi>${sel.idx.name}</bdi> · ${t('bord')} <bdi>${Math.max(sel.eMax, other[models.indexOf(sel)].eMax).toFixed(1)} mm</bdi> · ${t('centre')} <bdi>${sel.tc.toFixed(1)} mm</bdi></figcaption></figure></div>
        <div class="btn-row ls-3d-tools"><button class="btn xs ghost" data-act="ls3dView" data-v="front">${t('Face')}</button><button class="btn xs ghost" data-act="ls3dView" data-v="side">${t('Profil')}</button><button class="btn xs ghost" data-act="ls3dView" data-v="top">${t('Dessus')}</button><button class="btn xs ghost" data-act="ls3dView" data-v="spin">${SIM.auto === false ? t('Faire tourner') : t('Arrêter')}</button></div></div>
      ${designCard((SIM.rx && SIM.rx[SIM.eye]) || OG.emptyEye(), sel)}
      <div class="ls-viz">
        <div class="card ls-lens1"><div class="card-h"><h2>${I('eye')} <span>Le verre seul</span> <bdi>${sel.idx.name}</bdi></h2><span class="muted small">Glissez pour tourner</span></div>
          <div class="ls-3d-pair"><figure><canvas id="ls1A"></canvas><figcaption class="ls-cap"><bdi>1.50 · ${std[0].maxT.toFixed(1)} mm</bdi></figcaption></figure><figure class="on"><canvas id="ls1B"></canvas><figcaption class="ls-cap"><bdi>${sel.idx.name} · ${std[models.indexOf(sel)].maxT.toFixed(1)} mm</bdi></figcaption></figure></div></div>
        <div class="card"><div class="card-h"><h2>Profil horizontal (échelle réelle)</h2></div>${profileSvg(models, SIM.sel)}
          <dl class="dl ls-dl"><dt>Centre</dt><dd>${sel.tc.toFixed(1)} mm</dd><dt>Bord max</dt><dd>${sel.eMax.toFixed(1)} mm</dd><dt>Bord min</dt><dd>${sel.eMin.toFixed(1)} mm</dd><dt>Décentrement</dt><dd>${sel.dec.toFixed(1)} mm</dd></dl>
          <p class="small"><b>Plus loin de la pupille = plus épais (verre de myope). Plus près = plus fin.</b></p>
          <p class="muted small">Estimation selon les formules optiques standard. Les valeurs exactes dépendent du laboratoire et du design du verre ; l’écart entre les indices reste représentatif.</p></div>
      </div>
      <div class="btn-row ls-actions">${ctx.onAdd ? `<button class="btn primary" data-act="lsAdd">${I('plus')} Ajouter les verres ${sel.idx.name} au dossier</button>` : ''}<button class="btn ghost" data-act="lsPrices">${I('tag')} Prix des verres</button><button class="btn ghost" data-act="lsPrint">${I('print')} Imprimer la comparaison</button></div>`;
  }

  function mount(root, ctx) {
    SIM.ctx = ctx;
    const paint = () => {
      OG.ui.swapHtml(root, body(ctx));
      if (SIM.tab !== 'thick') { cancelAnimationFrame(SIM.raf); OG.visionPaint(root); return; }
      const { models } = compute();
      const sel = models.find(m => m.idx.k === SIM.sel) || models[0];
      const ca = root.querySelector('#ls3dA'), cb = root.querySelector('#ls3dB');
      const { other, std } = compute(); const iS = models.indexOf(sel);
      const pair = i => SIM.eye === 'od' ? [models[i], other[i]] : [other[i], models[i]];
      if (!SIM.face && !SIM.faceLoading && window.OG_LENS_FACE) { SIM.faceLoading = true; const F = window.OG_LENS_FACE; loadImg(F.src).then(img => { SIM.face = { img, src: F.src, a: F.a, b: F.b, irisD: 0 }; SIM.repaint(); }).catch(() => {}).finally(() => { SIM.faceLoading = false; }); } // the face of the simulator
      root.querySelectorAll('canvas.ls-eye').forEach(c => drawEyeDemo(c, Number(c.dataset.mag) || 1, Number(c.dataset.dist) || 0, SIM._dz && SIM._dz[Number(c.dataset.i)]));
      const la = root.querySelector('#ls1A'), lb = root.querySelector('#ls1B');
      if (!SIM.view1) SIM.view1 = { yaw: 0.9, pitch: 0.35 };
      const redrawF = () => { draw3d(ca, ...pair(0), SIM.view); draw3d(cb, ...pair(iS), SIM.view); };
      const redrawL = () => { drawLens(la, std[0], SIM.view1); drawLens(lb, std[iS], SIM.view1); };
      redrawF(); redrawL(); SIM._redraw = () => { redrawF(); redrawL(); }; SIM._rF = redrawF; SIM._rL = redrawL;
      // each group turns on its own: the frame (top) and the lenses alone (bottom)
      const drag = (el, V, stop, redraw) => {
        let st = null;
        el.onpointerdown = e => { st = { x: e.clientX, y: e.clientY, yaw: V().yaw, pitch: V().pitch }; el.setPointerCapture(e.pointerId); stop(); };
        el.onpointermove = e => { if (!st) return; V().yaw = st.yaw + (e.clientX - st.x) * 0.01; V().pitch = Math.max(-1.3, Math.min(1.3, st.pitch + (e.clientY - st.y) * 0.01)); redraw(); };
        el.onpointerup = () => { st = null; };
      };
      [ca, cb].forEach(c => c && drag(c, () => SIM.view, () => { SIM.auto = false; }, redrawF));
      [la, lb].forEach(c => c && drag(c, () => SIM.view1, () => { SIM.auto1 = false; }, redrawL));
      cancelAnimationFrame(SIM.raf);
      SIM.auto = SIM.auto !== false; SIM.auto1 = SIM.auto1 !== false;
      let lastSpin = 0; const spin = now => { if (!ca || !ca.isConnected) return; SIM.raf = requestAnimationFrame(spin); if ((!SIM.auto && !SIM.auto1) || OG.ui.busy() || now - lastSpin < 40) return; lastSpin = now; const seen = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && !document.hidden; }; /* only what is on screen turns */ if (SIM.auto && seen(ca)) { SIM.view.yaw += 0.01; redrawF(); } if (SIM.auto1 && seen(la)) { SIM.view1.yaw += 0.012; redrawL(); } }; // 30 images/s, paused while typing
      SIM.raf = requestAnimationFrame(spin);
    };
    SIM.repaint = paint; OG.lensSimRepaint = paint; OG._lensSIM = SIM;
    paint();
  }

  function initFrom(rx, opts = {}) {
    SIM.rx = rx ? JSON.parse(JSON.stringify(rx)) : { od: OG.emptyEye(), og: OG.emptyEye(), kind: 'lunettes' };
    SIM.sel = ''; SIM.selByUser = false; SIM.auto = true; SIM.tab = opts.tab || (SIM.rx.vision === 'Progressif' ? 'prog' : 'thick');
    const add = pd(SIM.rx.od.add) || pd(SIM.rx.og.add); if (add > 0 && OG.VISION) OG.VISION.add = Math.min(3.5, Math.max(0.75, Math.round(add * 4) / 4));
    const ep = e => { const v = pd(SIM.rx[e] && SIM.rx[e].ep); return v > 20 && v < 45 ? v : v > 45 && v < 80 ? v / 2 : 31; };
    SIM.frame.epOD = ep('od'); SIM.frame.epOG = ep('og');
    SIM.sizeFixed = false;
    if (opts.size) { const m = String(opts.size).match(/(\d{2})\D+(\d{2})/); if (m) { SIM.frame.A = Number(m[1]); SIM.frame.DBL = Number(m[2]); SIM.frame.B = Math.round(Number(m[1]) * 0.74); SIM.sizeFixed = true; } }
  }

  // open as a modal (from the sale form or a dossier)
  OG.openLensSim = function (rx, opts = {}) {
    if (!OG.vipTop()) { ui.toast('Le simulateur de verres fait partie de l’édition VIP.', 'info'); return; }
    initFrom(rx, opts);
    const m = ui.modal({ title: 'Simulateur de verres', size: 'xl', cls: 'ls-modal', body: '<div class="ls"></div>' });
    mount(m.el.querySelector('.ls'), { onAdd: opts.onAdd ? (k) => { opts.onAdd(k); m.close(); } : null, onAddOption: opts.onAddOption || null, editRx: false });
  };

  // page (free simulation, for counter demonstrations)
  OG.pages.lenses = {
    title: 'Simulateur de verres', tier: 'VIP',
    render() { if (!SIM.rx) initFrom(null, { tab: SIM.tab }); return OG.pageHead('Simulateur de verres', 'Montrez au client l’épaisseur selon l’indice, les zones de vision du progressif, les traitements et les teintes.', `<button class="btn ghost" data-act="lsReset">${I('x')} Nouvelle simulation</button>`) + '<div class="ls ls-page"></div>'; },
    after() { mount(U.$('.ls-page'), { onAdd: null, editRx: true }); }
  };

  // ---------------------------------------------------------------- actions
  A.lsTab = d => { SIM.tab = d.k; SIM.repaint(); };
  A.vsAdd2 = d => { if (SIM.ctx && SIM.ctx.onAddOption) SIM.ctx.onAddOption(d.k); };
  A.lsEye = d => { SIM.eye = d.e; SIM.repaint(); };
  A.lsSel = d => { SIM.sel = d.k; SIM.selByUser = true; SIM.repaint(); };
  A.lsModel = d => { SIM.frame.model = d.id || ''; const f = d.id && catalogue().find(x => x.id === d.id); if (f) { const sh = SHAPES[f.id]; if (!SIM.sizeFixed && f.A) SIM.frame.A = f.A; if (!SIM.sizeFixed && sh && sh.DBL > 10 && sh.DBL < 28) SIM.frame.DBL = Math.round(sh.DBL); if (f.shape === 'percee') SIM.frame.type = 'percee'; else if (SIM.frame.type === 'percee') SIM.frame.type = 'cercle'; } SIM.repaint(); };
  A.ls3dView = d => { const V = { front: [0.0, 0.05], side: [Math.PI / 2 - 0.12, 0.08], top: [0.25, 1.15] }; if (d.v === 'spin') SIM.auto = SIM.auto === false; else { SIM.auto = false; SIM.view.yaw = V[d.v][0]; SIM.view.pitch = V[d.v][1]; } SIM.repaint(); };
  A.lsAsph = (d, el) => { SIM.design = el.checked ? 'asph' : 'sph'; SIM.repaint(); };
  A.lsEyeP = (d, el) => { const v = U.num(el.value); if (Number.isFinite(v)) { SIM.eyeP = Math.max(-20, Math.min(20, Math.round(v * 4) / 4)); SIM.repaint(); } };
  A.lsEyePq = d => { SIM.eyeP = d.v === '' || d.v == null ? null : Number(d.v); SIM.repaint(); };
  // a photo turned into a drawing: smoothed colours in a few flat shades, dark outlines (made once per photo)
  function toon(F) {
    if (F.toon) return F.toon;
    const W = F.img.naturalWidth, H = F.img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
    g.filter = 'blur(2px)'; g.drawImage(F.img, 0, 0); g.filter = 'none';
    const d = g.getImageData(0, 0, W, H), p = d.data, L = new Float32Array(W * H);
    for (let i = 0, j = 0; i < p.length; i += 4, j++) L[j] = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
    const q = v => Math.round(v / 36) * 36 + 10;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const j = y * W + x, o = j * 4;
      const gx = L[j - W + 1] + 2 * L[j + 1] + L[j + W + 1] - L[j - W - 1] - 2 * L[j - 1] - L[j + W - 1], gy = L[j + W - 1] + 2 * L[j + W] + L[j + W + 1] - L[j - W - 1] - 2 * L[j - W] - L[j - W + 1];
      const e = Math.min(1, Math.max(0, (Math.hypot(gx, gy) - 70) / 120)), k = 1 - 0.75 * e;
      p[o] = Math.min(255, q(p[o]) * k); p[o + 1] = Math.min(255, q(p[o + 1]) * k); p[o + 2] = Math.min(255, q(p[o + 2]) * k);
    }
    g.putImageData(d, 0, 0); F.toon = c; return c;
  }
  // ---- the client's own face
  const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image')); im.src = src; });
  async function facePupils(img) {
    try {
      if (!OG.faceLandmarker) return null;
      const lm = await OG.faceLandmarker(() => {});
      const W0 = img.naturalWidth, H0 = img.naturalHeight, kk = Math.min(1, 1280 / Math.max(W0, H0));
      const c = document.createElement('canvas'); c.width = Math.round(W0 * kk); c.height = Math.round(H0 * kk); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.videoWidth = c.width; c.videoHeight = c.height;
      const r = lm.detectForVideo(c, OG.lmTs ? OG.lmTs() : performance.now()), L = r && r.faceLandmarks && r.faceLandmarks[0];
      if (!L || L.length < 474) return null;
      const P = i => ({ x: L[i].x * W0, y: L[i].y * H0 });
      let a = P(468), b = P(473); if (a.x > b.x) [a, b] = [b, a];
      const irisD = (Math.hypot(P(469).x - P(471).x, P(469).y - P(471).y) + Math.hypot(P(474).x - P(476).x, P(474).y - P(476).y)) / 2;
      return { a, b, irisD };
    } catch (e) { console.warn(e); return null; }
  }
  function clickPupils(img) { // when the face reader is not there: two clicks on the photo
    return new Promise(resolve => {
      const cv = document.createElement('canvas'), mw = Math.min(860, window.innerWidth - 80), sc = mw / img.naturalWidth; cv.width = mw; cv.height = Math.round(img.naturalHeight * sc); cv.style.cursor = 'crosshair'; cv.style.maxWidth = '100%';
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0, cv.width, cv.height); const pts = [];
      const box = document.createElement('div'); box.innerHTML = `<p>${t('Cliquez au centre de la pupille de gauche sur la photo, puis de celle de droite.')}</p>`; box.appendChild(cv);
      const m = ui.modal({ title: t('Placer les pupilles'), body: box, size: 'lg', onClose: () => resolve(pts.length === 2 ? { a: pts[0], b: pts[1], irisD: 0 } : null) });
      cv.onclick = e => { const r = cv.getBoundingClientRect(), p = { x: (e.clientX - r.left) / r.width * img.naturalWidth, y: (e.clientY - r.top) / r.height * img.naturalHeight }; pts.push(p); g.fillStyle = '#22c55e'; g.beginPath(); g.arc(p.x * sc, p.y * sc, 6, 0, 7); g.fill(); if (pts.length === 2) setTimeout(() => m.close(), 250); };
    });
  }
  async function setFace(src) {
    let img; try { img = await loadImg(src); } catch (_) { ui.toast(t('Photo illisible.'), 'error'); return; }
    let f = await facePupils(img);
    if (!f) { ui.toast(t('Visage non trouvé automatiquement : placez les pupilles à la main.'), 'info'); f = await clickPupils(img); }
    if (!f) return;
    if (f.a.x > f.b.x) [f.a, f.b] = [f.b, f.a];
    SIM.face = { img, src, a: f.a, b: f.b, irisD: f.irisD || 0 }; SIM.faceOff = false; SIM.repaint();
  }
  const shrink = (img, max = 1280) => { const k = Math.min(1, max / Math.max(img.naturalWidth || img.videoWidth, img.naturalHeight || img.videoHeight)); const c = document.createElement('canvas'); c.width = Math.round((img.naturalWidth || img.videoWidth) * k); c.height = Math.round((img.naturalHeight || img.videoHeight) * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.88); };
  A.lsFaceCam = async () => {
    let st; try { st = await OG.openCamera({ w: 1280, h: 720 }); } catch (e) { ui.toast(OG.cameraError(e) || t('Caméra introuvable ou refusée.'), 'error'); return; }
    const v = document.createElement('video'); v.srcObject = st; v.muted = true; v.playsInline = true; v.style.width = '100%'; v.style.borderRadius = '12px'; v.style.transform = 'scaleX(-1)';
    const box = document.createElement('div'); box.innerHTML = `<p class="small muted">${t('Le client regarde la caméra, de face, sans lunettes, bien éclairé.')}</p>`; box.appendChild(v);
    let shot = null;
    const m = ui.modal({ title: t('Photo du client'), body: box, size: 'lg', footer: `<button class="btn ghost" data-close>${t('Annuler')}</button><button class="btn primary" id="lsShot">${I('camera')} ${t('Prendre la photo')}</button>`, onClose: () => { st.getTracks().forEach(tr => tr.stop()); if (shot) setFace(shot); } });
    await v.play().catch(() => {});
    m.el.querySelector('#lsShot').onclick = () => { shot = shrink(v); m.close(); };
  };
  A.lsFaceFile = async () => { const f = await ui.pickFile('image/png,image/jpeg,image/webp'); if (!f) return; const src = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); }); let im; try { im = await loadImg(src); } catch (_) { return; } setFace(shrink(im)); };
  A.lsFaceKeep = () => { if (!SIM.face) return; OG.db.settings.lensFace = { src: SIM.face.src, a: SIM.face.a, b: SIM.face.b, irisD: SIM.face.irisD, frame: SIM.frame.model || '' }; /* the frame chosen with it comes back with it */ OG.db.settings.lensFaceToon = !!SIM.faceToon; OG.save(); ui.toast(t('Visage gardé : il s’affichera par défaut dans le simulateur.')); SIM.repaint(); };
  A.lsFaceDef = async () => { const d = OG.db.settings.lensFace; if (!d || !d.src) return; try { SIM.face = { img: await loadImg(d.src), src: d.src, a: d.a, b: d.b, irisD: d.irisD || 0 }; SIM.faceToon = !!OG.db.settings.lensFaceToon; if (d.frame && catalogue().some(f => f.id === d.frame)) A.lsModel({ id: d.frame }); else SIM.repaint(); } catch (_) {} };
  A.lsDemo = (d, el) => { SIM.demo = el.checked; SIM.repaint(); };
  A.lsFaceToon = (d, el) => { SIM.faceToon = el.checked; OG.db.settings.lensFaceToon = el.checked; OG.save(); SIM.repaint(); };
  A.lsFaceOff = () => { SIM.face = null; SIM.faceOff = true; SIM.repaint(); };
  A.lsDesignPick = d => { SIM.design = DESIGNS[d.k] ? d.k : 'sph'; SIM.repaint(); };
  A.lsDesign = (d, el) => { SIM.design = DESIGNS[el.value] ? el.value : 'sph'; SIM.repaint(); };
  A.lsFrame = (d, el) => { SIM.frame[d.k] = d.k === 'type' ? el.value : U.num(el.value); if (d.k === 'A') SIM.sizeFixed = true; setTimeout(() => SIM.repaint(), 0); }; // after the click on the next field has given it the focus
  A.lsReset = () => { initFrom(null); SIM.repaint(); A.lsRx(); };
  A.lsRx = async () => {
    const r = SIM.rx, f = [];
    for (const e of ['od', 'og']) for (const [k, l] of [['sph', 'Sphère'], ['cyl', 'Cylindre'], ['axe', 'Axe'], ['ep', 'Écart pup.']]) f.push({ name: e + '_' + k, label: e.toUpperCase() + ' ' + l, value: r[e][k], col: 3 });
    const v = await ui.form({ title: 'Correction du client', size: 'lg', submit: 'Simuler', fields: f });
    if (!v) return;
    for (const e of ['od', 'og']) for (const k of ['sph', 'cyl', 'axe', 'ep']) r[e][k] = ['sph', 'cyl'].includes(k) ? OG.fmtDiopter(v[e + '_' + k]) : v[e + '_' + k];
    const keep = SIM.selByUser ? SIM.sel : ''; initFrom(r); SIM.sel = keep; SIM.selByUser = !!keep; SIM.repaint(); // the index chosen by the client stays
  };
  A.lsAdd = () => { if (SIM.ctx && SIM.ctx.onAdd) SIM.ctx.onAdd(SIM.sel); };
  A.lsPrices = async () => {
    const p = prices();
    const op = OG.db.settings.lensOptions || {};
    const v = await ui.form({ title: 'Prix de vente des verres (la paire)', size: 'lg', intro: '<p class="muted small">Ces prix s’affichent dans le simulateur et sont utilisés quand vous ajoutez les verres au dossier.</p>', fields: INDICES.map(ix => ({ name: 'p' + ix.k, label: ix.name + ' — ' + ix.label, type: 'money', value: p[ix.k] || '', col: 4 })).concat(INDICES.map(ix => ({ name: 'c' + ix.k, label: 'Coût ' + ix.name, type: 'money', value: (OG.db.settings.lensCosts || {})[ix.k] || '', col: 4 }))).concat([{ type: 'html', html: '<h3>Options et traitements (prix de la paire)</h3>' }]).concat((OG.LENS_OPTION_KEYS || []).map(([k, l]) => ({ name: 'o_' + k, label: l, type: 'money', value: op[k] || '', col: 3 }))) });
    if (!v) return;
    OG.db.settings.lensOptions = {}; (OG.LENS_OPTION_KEYS || []).forEach(([k]) => { if (v['o_' + k] > 0) OG.db.settings.lensOptions[k] = U.round2(v['o_' + k]); });
    OG.db.settings.lensPrices = {}; OG.db.settings.lensCosts = {};
    INDICES.forEach(ix => { if (v['p' + ix.k] > 0) OG.db.settings.lensPrices[ix.k] = U.round2(v['p' + ix.k]); if (v['c' + ix.k] > 0) OG.db.settings.lensCosts[ix.k] = U.round2(v['c' + ix.k]); });
    OG.log('settings', 'settings', '', 'Prix des verres'); OG.saveNow(); SIM.repaint();
  };
  A.lsPrint = () => {
    const { models, other } = compute();
    const c = SIM.rx, shop = OG.db.settings.shop;
    const row = (m, o) => `<tr><td><b>${m.idx.name}</b> ${esc(m.idx.label)}</td><td class="r">${m.maxT.toFixed(1)} mm</td><td class="r">${o.maxT.toFixed(1)} mm</td><td class="r">${(m.weight + o.weight).toFixed(1)} g</td><td class="r">${m.idx.abbe}</td><td class="r">${prices()[m.idx.k] ? U.money(prices()[m.idx.k]) : '—'}</td></tr>`;
    const odM = SIM.eye === 'od' ? models : other, ogM = SIM.eye === 'od' ? other : models;
    const html = `<div class="dh"><div class="shop"><div><b>${esc(shop.name || '')}</b><small>${esc(shop.phone || '')}</small></div></div><div class="ttl"><h1>COMPARATIF DES VERRES</h1><p>${U.fmtDate(U.today())}</p></div></div>
      <p>Correction : OD ${esc(c.od.sph || '0')} ${esc(c.od.cyl || '')} ${c.od.axe ? esc(c.od.axe) + '°' : ''} · OG ${esc(c.og.sph || '0')} ${esc(c.og.cyl || '')} ${c.og.axe ? esc(c.og.axe) + '°' : ''} · Monture ${SIM.frame.A}-${SIM.frame.DBL}</p>
      <table><tr><th>Indice</th><th class="r">Épaisseur max OD</th><th class="r">Épaisseur max OG</th><th class="r">Poids de la paire</th><th class="r">Abbe</th><th class="r">Prix</th></tr>${odM.map((m, i) => row(m, ogM[i])).join('')}</table>
      <p class="small muted">Valeurs estimées à titre indicatif. Les épaisseurs exactes sont confirmées par le laboratoire.</p>`;
    OG.printHtml(html, { title: 'Comparatif des verres' });
  };

  // used by the sale form
  OG.lensLine = function (k, vision) {
    const ix = INDICES.find(x => x.k === k) || INDICES[0];
    const prog = vision === 'Progressif';
    return { label: `Verres ${prog ? 'progressifs' : 'unifocaux'} ${ix.name} ${ix.label.toLowerCase()} — paire`, price: (OG.db.settings.lensPrices || {})[k] || 0, cost: (OG.db.settings.lensCosts || {})[k] || 0 };
  };
})(window.OG);
