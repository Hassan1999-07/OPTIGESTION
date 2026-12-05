'use strict';
/* OptiGestion Pro — interface languages.
   Modes: 'bi' (Français + عربي), 'fr', 'ar' (RTL).
   The UI is written in French; this module translates rendered text, placeholders,
   titles and <option>s from dictionaries (OG.LANGS.ar …). New languages = new dictionary. */
(function (OG) {
  const I = OG.i18n = {};
  OG.LANGS = OG.LANGS || {};
  I.mode = 'bi';
  I.collect = !!window.__i18nCollect;
  I.missing = new Map();
  const SKIP_SEL = '[data-i18n-skip],.ar-sub,.mono,.recovery,script,style,textarea,code,datalist,iframe,svg';
  const LETTER = /[A-Za-zÀ-ÿ]/;
  const NUM = /\d+(?:[.,:\/   \-]\d+)*/g;
  const memo = new WeakMap(); // text node -> { orig, set }

  function dict() { return OG.LANGS.ar || { exact: {}, prefix: [] }; }

  // ---------------------------------------------------------------- lookup
  function exact(t) { const d = dict().exact; return Object.prototype.hasOwnProperty.call(d, t) ? d[t] : null; }
  function lookup(t, depth = 0) {
    if (!t || !LETTER.test(t) || t.length > 400) return null;
    const tn = t.replace(/[\u00a0\u202f]/g, ' ');
    let r = exact(tn);
    if (r !== null) return r;
    // numbers -> {n} (numbers keep their original non-breaking spaces)
    const nums = t.match(NUM);
    if (nums) {
      r = exact(tn.replace(NUM, '{n}'));
      if (r !== null) { let i = 0; return r.replace(/\{n\}/g, () => nums[i++] ?? ''); }
    }
    // trailing punctuation
    const m = t.match(/^(.*?)(\s*[:?!…*.]+)$/s);
    if (m && m[1] && depth < 2) {
      const core = lookup(m[1], depth + 1);
      if (core !== null) return core + m[2].replace('?', '؟');
    }
    // known prefixes ("Dossier D-2026-0001", "Bonjour Amine"…)
    for (const [fr, ar] of dict().prefix) {
      if (t.startsWith(fr) && t.length > fr.length) {
        const rest = t.slice(fr.length);
        const tr = depth < 2 ? lookup(rest.trim(), depth + 1) : null;
        return ar + (tr !== null ? tr : rest);
      }
    }
    // "A · B" composites
    if (depth < 2 && t.includes(' · ')) {
      const parts = t.split(' · ');
      let any = false;
      const out = parts.map(p => { const x = lookup(p.trim(), depth + 1); if (x !== null) { any = true; return x; } return p; });
      if (any) return out.join(' · ');
    }
    if (I.collect && depth === 0) { const k = tn.replace(NUM, '{n}'); I.missing.set(k, (I.missing.get(k) || 0) + 1); }
    return null;
  }
  I.lookup = lookup;
  OG.t = s => { if (I.mode === 'fr') return s; const r = lookup(String(s).trim()); if (r === null) return s; return I.mode === 'ar' ? r : s + ' — ' + r; };
  OG.msg = (fr, ar) => I.mode === 'ar' ? ar : I.mode === 'bi' ? fr + '\n\n' + ar : fr;
  OG.tAr = s => { const r = lookup(String(s).trim()); return r === null ? s : r; };

  // ---------------------------------------------------------------- DOM application
  const SVGNS = 'http://www.w3.org/2000/svg', SKIP_NOSVG = SKIP_SEL.replace(',svg', '');
  function skip(el) { return !el || (el.closest && el.closest(SKIP_SEL)); }
  function skipText(p) { return p.namespaceURI === SVGNS ? !!p.closest(SKIP_NOSVG) : !!p.closest(SKIP_SEL); }
  function sub(text, inline) {
    const s = document.createElement('span');
    s.className = 'ar-sub' + (inline ? ' in' : ''); s.dir = 'rtl'; s.lang = 'ar'; s.setAttribute('data-i18n-skip', '');
    s.textContent = text; return s;
  }
  const INLINE_CTX = '.btn,.badge,.seg button,.tabs button,.cat,.icon-btn,.link,.legend,.kc-m,.pager,.toast,.ed,.nb,.chip-r,.who-line,.ac-new,option,.check,.quick-pay,.gres h6,.rep-list a,.sup-list a,.todo-i,.kpi small,.totals,.dl dd,.help';
  function doText(node) {
    const p = node.parentElement;
    if (!p || p.tagName === 'OPTION') return;
    const inSvg = p.namespaceURI === SVGNS;
    if (skipText(p)) return;
    let m = memo.get(node);
    if (!m || node.nodeValue !== m.set) { m = { orig: node.nodeValue, set: node.nodeValue }; memo.set(node, m); }
    const raw = m.orig, t = raw.trim();
    if (!t || !LETTER.test(t)) return;
    if (I.mode === 'fr') return;
    const ar = lookup(t);
    if (ar === null || ar === t) return;
    if (I.mode === 'ar') {
      const v = raw.replace(t, ar); node.nodeValue = v; m.set = v; return;
    }
    // bilingual: no Arabic line when it would only repeat data (names, numbers, codes)
    if (inSvg || (/[A-Za-z]/.test(ar) && exact(t.replace(/[\u00a0\u202f]/g, ' ')) === null)) return;
    // bilingual: keep French, add Arabic right after it
    const next = node.nextSibling;
    if (next && next.nodeType === 1 && next.classList && next.classList.contains('ar-sub')) return;
    const inline = !!p.closest(INLINE_CTX) || t.length > 90;
    node.parentNode.insertBefore(sub(ar, inline), node.nextSibling);
  }
  function doAttr(el, attr) {
    const key = 'data-i18n-' + attr;
    let orig = el.getAttribute(key);
    if (orig === null) { orig = el.getAttribute(attr); if (!orig) return; el.setAttribute(key, orig); }
    if (I.mode === 'fr') { el.setAttribute(attr, orig); return; }
    const ar = lookup(orig.trim());
    if (ar === null) { el.setAttribute(attr, orig); return; }
    el.setAttribute(attr, I.mode === 'ar' ? ar : (orig.length + ar.length < 70 ? orig + ' · ' + ar : ar));
  }
  function doOption(o) {
    if (skip(o.parentElement)) return;
    let orig = o.getAttribute('data-i18n-text');
    if (orig === null) { orig = o.textContent; o.setAttribute('data-i18n-text', orig); }
    if (I.mode === 'fr') { o.textContent = orig; return; }
    const ar = lookup(orig.trim());
    o.textContent = ar === null ? orig : I.mode === 'ar' ? ar : orig + ' — ' + ar;
  }
  I.apply = function (root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || (root.namespaceURI === SVGNS ? root.closest(SKIP_NOSVG) : skip(root))) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => !n.parentElement || skipText(n.parentElement) || n.parentElement.tagName === 'OPTION' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(doText);
    const els = [root, ...root.querySelectorAll('[placeholder],[title],[aria-label],option')];
    for (const el of els) {
      if (el.tagName === 'OPTION') { doOption(el); continue; }
      if (skip(el)) continue;
      if (el.hasAttribute('placeholder') || el.hasAttribute('data-i18n-placeholder')) doAttr(el, 'placeholder');
      if (el.hasAttribute('title') || el.hasAttribute('data-i18n-title')) doAttr(el, 'title');
      if (el.hasAttribute('aria-label') || el.hasAttribute('data-i18n-aria-label')) doAttr(el, 'aria-label');
    }
  };

  // ---------------------------------------------------------------- mode switch
  I.setMode = function (mode, persist = true) {
    if (!['bi', 'fr', 'ar'].includes(mode)) mode = 'bi';
    I.mode = mode; OG.lang = mode === 'ar' ? 'ar' : 'fr';
    const h = document.documentElement;
    h.dir = mode === 'ar' ? 'rtl' : 'ltr'; h.lang = mode === 'ar' ? 'ar' : 'fr';
    h.classList.remove('lang-bi', 'lang-fr', 'lang-ar'); h.classList.add('lang-' + mode);
    if (persist && OG.db && OG.db.settings) { OG.db.settings.ui.lang = mode; OG.db.meta.langChosen = true; OG.save(); }
    try { localStorage.setItem('ogp_lang', mode); } catch (_) {}
    // restore French originals, then re-translate everything on screen
    document.querySelectorAll('.ar-sub').forEach(s => s.remove());
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode, m = memo.get(n); if (m && n.nodeValue === m.set) { n.nodeValue = m.orig; m.set = m.orig; } }
    I.apply(document.body);
    document.querySelectorAll('.lang-sw button').forEach(b => b.classList.toggle('on', b.dataset.l === mode));
  };
  I.switcher = () => `<div class="lang-sw" data-i18n-skip role="group" aria-label="Langue"><button type="button" data-act="setLang" data-l="fr" class="${I.mode === 'fr' ? 'on' : ''}">FR</button><button type="button" data-act="setLang" data-l="bi" class="${I.mode === 'bi' ? 'on' : ''}">FR + ع</button><button type="button" data-act="setLang" data-l="ar" class="${I.mode === 'ar' ? 'on' : ''}">عربي</button></div>`;

  // ---------------------------------------------------------------- observer
  let pending = new Set(), scheduled = false;
  const flush = () => { scheduled = false; const list = [...pending]; pending.clear(); list.forEach(n => { if (n.isConnected) I.apply(n); }); };
  const obs = new MutationObserver(muts => {
    for (const mu of muts) for (const n of mu.addedNodes) {
      if (n.nodeType === 1 && n.classList && n.classList.contains('ar-sub')) continue;
      if (n.nodeType === 1 || n.nodeType === 3) pending.add(n);
    }
    if (pending.size && !scheduled) { scheduled = true; queueMicrotask(flush); }
  });
  I.start = function () {
    let mode = 'bi';
    try { mode = localStorage.getItem('ogp_lang') || 'bi'; } catch (_) {}
    if (OG.db && OG.db.settings && OG.db.meta && OG.db.meta.langChosen) mode = OG.db.settings.ui.lang || mode;
    I.setMode(mode, false);
    obs.observe(document.body, { childList: true, subtree: true });
  };
})(window.OG);
