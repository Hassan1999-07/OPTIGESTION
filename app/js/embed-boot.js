/* Site web : un seul simulateur du logiciel, affiché dans la page (sans menus). #t=thick|design|prog|treat */
(function () {
  try {
    const q = new URLSearchParams(location.hash.slice(1)); const t = q.get('t') || 'thick';
    try { OG.loadDb(); } catch (_) { OG.db = OG.db || { settings: {} }; }
    try { OG.i18n.start(); } catch (_) {}
    OG.edition = 'VIP';
    document.body.dataset.t = t;
    const sph = q.get('sph') || (t === 'thick' || t === 'design' ? '-4' : '+1.5');
    const r = { od: OG.emptyEye(), og: OG.emptyEye() }; r.od.sph = sph; r.og.sph = sph; r.od.add = '2'; r.og.add = '2';
    if (t !== 'tryon') { const um = OG.ui.modal; let mm = null; OG.ui.modal = o => (mm = um(o)); try { OG.openLensSim(r, {}); } finally { OG.ui.modal = um; } if (mm) mm.close(); }
    const box = document.createElement('div'); box.className = 'embed-box'; box.id = 'main';
    document.body.appendChild(box); OG.go(t === 'tryon' ? 'tryon' : 'lenses');
    const tab = { thick: 'thick', design: 'thick', prog: 'prog', treat: 'treat' }[t];
    if (tab && tab !== 'thick') { const b = [...document.querySelectorAll('.ls-tabs [data-act=lsTab]')].find(x => x.dataset.k === tab); if (b) b.click(); }
    // keep the page height known by the site
    let last = 0; const post = () => { const h = Math.ceil(box.getBoundingClientRect().height) + 4; if (Math.abs(h - last) > 2) { last = h; try { parent.postMessage({ ogEmbed: t, h }, '*'); } catch (_) {} } };
    new ResizeObserver(post).observe(document.body); setInterval(post, 800); post();
  } catch (e) { document.body.innerHTML = '<p style="padding:20px;font:16px sans-serif">Simulateur indisponible.</p>'; console.error(e); }
})();
