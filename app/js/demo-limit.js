/* Démo du site : filigrane + temps limité par jour (le logiciel complet s’utilise en magasin, après l’essai gratuit). */
(function () {
  const isEmbed = /embed\.html$/.test(location.pathname);
  const key = 'og_demo_' + (isEmbed ? (new URLSearchParams(location.hash.slice(1)).get('t') || 'x') : 'app');
  const LIMIT = isEmbed ? 120 : 180; // secondes par jour
  const day = new Date().toISOString().slice(0, 10);
  let used = 0;
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); if (v && v.d === day) used = v.s || 0; } catch (_) {}
  const save = () => { try { localStorage.setItem(key, JSON.stringify({ d: day, s: used })); } catch (_) {} };
  const css = document.createElement('style');
  css.textContent = `.og-wm{position:fixed;inset:0;pointer-events:none;z-index:99998;overflow:hidden}
.og-wm span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-24deg);font:900 clamp(40px,11vw,130px)/1 Inter,system-ui,sans-serif;color:rgba(20,40,70,.10);white-space:nowrap;letter-spacing:4px}
.og-tag{position:fixed;right:10px;bottom:10px;z-index:99999;pointer-events:none;background:rgba(10,22,38,.82);color:#fff;font:700 12px Inter,system-ui,sans-serif;padding:6px 10px;border-radius:20px}
.og-end{position:fixed;inset:0;z-index:100000;background:rgba(10,22,38,.94);color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font-family:Inter,system-ui,sans-serif}
.og-end b{display:block;font-size:24px;margin-bottom:10px}.og-end p{margin:0 0 18px;color:#c9d6e3;font-size:16px;max-width:520px}
.og-end a{display:inline-block;background:#25D366;color:#06101c;font-weight:800;text-decoration:none;padding:14px 22px;border-radius:30px;font-size:17px}`;
  document.head.appendChild(css);
  const wm = document.createElement('div'); wm.className = 'og-wm'; wm.innerHTML = '<span>DÉMO · OptiGestion Pro</span>';
  const tag = document.createElement('div'); tag.className = 'og-tag';
  const end = () => {
    if (document.querySelector('.og-end')) return;
    const msg = encodeURIComponent('Bonjour, j’ai essayé la démo d’OptiGestion Pro sur le site. Je souhaite l’essai gratuit de 7 jours.');
    const e = document.createElement('div'); e.className = 'og-end';
    e.innerHTML = `<div><b>Fin de la démonstration</b><p>Pour l’utiliser dans votre magasin avec vos clients : essai gratuit 7 jours, installation offerte.</p><a href="https://wa.me/212656917505?text=${msg}" target="_blank" rel="noopener">Demander l’essai gratuit (WhatsApp)</a></div>`;
    document.body.appendChild(e); window.__ogEnd = e;
    try { document.querySelectorAll('video').forEach(v => { if (v.srcObject) v.srcObject.getTracks().forEach(t => t.stop()); }); } catch (_) {}
  };
  const start = () => {
    document.body.appendChild(wm); document.body.appendChild(tag);
    if (used >= LIMIT) { end(); setInterval(() => { const en = window.__ogEnd; if (en && !en.isConnected) document.body.appendChild(en); }, 1000); return; }
    const tick = () => {
      if (!wm.isConnected) document.body.appendChild(wm); if (!tag.isConnected) document.body.appendChild(tag);
      const en = window.__ogEnd; if (en && !en.isConnected) document.body.appendChild(en);
      if (document.visibilityState === 'visible') { used++; if (used % 5 === 0) save(); }
      const left = Math.max(0, LIMIT - used);
      tag.textContent = 'Démo · ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      if (left <= 0) { save(); end(); }
    };
    const iv = setInterval(tick, 1000); tick();
  };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
})();
