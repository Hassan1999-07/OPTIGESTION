'use strict';
/* OptiGestion Pro — UI toolkit: icons, toast, modals, forms, router, actions, charts */
(function (OG) {
  const U = OG.u, esc = U.esc;
  const ui = OG.ui = {};

  // ---------------------------------------------------------------- icons
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
    cart: '<path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6 6 0 0 1 3.5 5.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
    truck: '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    wallet: '<path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-3v3M16 13h2"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z"/>',
    msg: '<path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z"/><path d="M9 10c0 3 2 5 5 5l1.2-1.3-1.8-1-1 .6a3 3 0 0 1-1.7-1.7l.6-1-1-1.8z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
    alert: '<path d="M12 3 2 20h20zM12 10v4M12 17v.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    glasses: '<circle cx="6" cy="14" r="4"/><circle cx="18" cy="14" r="4"/><path d="M10 14h4M2 14l1.5-6M22 14l-1.5-6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9zM7.5 7.5h.01"/>',
    barcode: '<path d="M4 5v14M7 5v14M10 5v10M14 5v14M17 5v10M20 5v14"/>',
    heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    arrowLeft: '<path class="flip" d="M19 12H5M11 18l-6-6 6-6"/>',
    money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    flask: '<path d="M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4a1.5 1.5 0 0 0 1.3-2l-6-10V3"/><path d="M7 15h10"/>'
  };
  ui.icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  // ---------------------------------------------------------------- toast
  ui.toast = function (msg, kind = 'success') {
    let box = U.$('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + kind;
    t.innerHTML = ui.icon(kind === 'error' ? 'alert' : kind === 'info' ? 'bell' : 'check') + '<span></span>';
    t.querySelector('span').textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), kind === 'error' ? 5200 : 3200);
    setTimeout(() => t.remove(), kind === 'error' ? 5600 : 3600);
  };

  // ---------------------------------------------------------------- modal
  let modalStack = [];
  ui.modal = function ({ title, body, footer, size = 'md', onClose, cls = '' }) {
    const ov = document.createElement('div');
    ov.className = 'modal-ov';
    ov.innerHTML = `<div class="modal ${size} ${cls}" role="dialog" aria-modal="true"><div class="modal-h"><h3></h3><button class="icon-btn" data-close aria-label="Fermer">${ui.icon('x')}</button></div><div class="modal-b"></div><div class="modal-f"></div></div>`;
    ov.querySelector('h3').textContent = title || '';
    const b = ov.querySelector('.modal-b'); if (typeof body === 'string') b.innerHTML = body; else if (body) b.appendChild(body);
    const f = ov.querySelector('.modal-f'); if (footer) f.innerHTML = footer; else f.remove();
    const close = (res) => { if (!ov.isConnected) return; ov.remove(); modalStack = modalStack.filter(m => m !== api); if (onClose) onClose(res); };
    ov.addEventListener('mousedown', e => { if (e.target === ov) ov.dataset.down = '1'; });
    ov.addEventListener('mouseup', e => { if (e.target === ov && ov.dataset.down === '1') close(); ov.dataset.down = ''; });
    ov.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => close(); });
    document.body.appendChild(ov);
    const api = { el: ov, body: b, close };
    modalStack.push(api);
    setTimeout(() => { const f1 = ov.querySelector('[autofocus],input:not([type=hidden]):not([readonly]),select,textarea'); if (f1) f1.focus(); }, 30);
    return api;
  };
  // true while a window is open or the user is typing: animations pause so typing stays smooth on slow computers
  ui.modalOpen = () => modalStack.length > 0;
  ui.busy = () => modalStack.length > 0 || !!(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'range');
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalStack.length) { modalStack[modalStack.length - 1].close(); } });

  ui.confirm = function (message, { title = 'Confirmation', ok = 'Confirmer', danger = false, detail = '' } = {}) {
    return new Promise(res => {
      const m = ui.modal({
        title, size: 'sm',
        body: `<p class="confirm-msg">${esc(message)}</p>${detail ? `<p class="muted small">${esc(detail)}</p>` : ''}`,
        footer: `<button class="btn ghost" data-no>Annuler</button><button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(ok)}</button>`,
        onClose: r => res(r === true)
      });
      m.el.querySelector('[data-no]').onclick = () => m.close(false);
      m.el.querySelector('[data-yes]').onclick = () => m.close(true);
      setTimeout(() => m.el.querySelector('[data-yes]').focus(), 40);
    });
  };

  // fields: {name,label,type,value,options,required,col,placeholder,min,max,step,help,attrs}
  // replace the content of a block without losing the field being typed in: the live field itself is kept
  // (same element, so the focus, the caret and the text as typed stay) and only the rest is redrawn
  ui.swapHtml = function (el, html) {
    const a = document.activeElement, inside = a && el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    if (!inside) { el.innerHTML = html; return; }
    const attrs = ['data-path', 'data-k', 'data-i', 'data-e', 'name'].filter(k => a.hasAttribute(k));
    const key = a.tagName.toLowerCase() + attrs.map(k => `[${k}="${CSS.escape(a.getAttribute(k))}"]`).join('');
    const tpl = document.createElement('div'); tpl.innerHTML = html;
    const twin = attrs.length ? tpl.querySelector(key) : null;
    if (!twin) { el.innerHTML = tpl.innerHTML; return; }
    let start = null, end = null; try { start = a.selectionStart; end = a.selectionEnd; } catch (_) {}
    twin.replaceWith(a);
    el.replaceChildren(...tpl.childNodes);
    a.focus({ preventScroll: true });
    try { if (start !== null) a.setSelectionRange(start, end); } catch (_) {}
  };
  ui.field = function (f) {
    const id = 'f_' + f.name + '_' + Math.random().toString(36).slice(2, 7);
    const req = f.required ? ' required' : '';
    const val = f.value ?? '';
    const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : '';
    const at = f.attrs || '';
    let input;
    if (f.type === 'select') {
      const opts = (f.options || []).map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
      input = `<select id="${id}" name="${esc(f.name)}"${req} ${at}>${opts}</select>`;
    } else if (f.type === 'textarea') input = `<textarea id="${id}" name="${esc(f.name)}" rows="${f.rows || 3}"${req}${ph} ${at}>${esc(val)}</textarea>`;
    else if (f.type === 'checkbox') return `<label class="check ${f.col ? 'c' + f.col : ''}"><input type="checkbox" name="${esc(f.name)}"${val ? ' checked' : ''} ${at}> <span>${esc(f.label)}</span></label>`;
    else if (f.type === 'html') return `<div class="${f.col ? 'c' + f.col : 'c12'}">${f.html}</div>`;
    else {
      const type = f.type === 'money' ? 'number' : (f.type || 'text');
      const extra = f.type === 'money' ? ' min="0" step="0.01" inputmode="decimal"' : (type === 'number' ? ` step="${f.step ?? 'any'}"${f.min !== undefined ? ` min="${f.min}"` : ''}${f.max !== undefined ? ` max="${f.max}"` : ''}` : '');
      input = `<input id="${id}" type="${type}" name="${esc(f.name)}" value="${esc(val)}"${req}${ph}${extra}${f.maxlength ? ` maxlength="${f.maxlength}"` : ''} ${at}>`;
    }
    return `<div class="fg ${f.col ? 'c' + f.col : 'c12'}"><label for="${id}">${esc(f.label || '')}${f.required ? ' <i class="req">*</i>' : ''}</label>${input}${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}</div>`;
  };
  ui.readForm = function (root) {
    const out = {};
    U.$$('input[name],select[name],textarea[name]', root).forEach(el => {
      if (el.type === 'checkbox') out[el.name] = el.checked;
      else if (el.type === 'number') out[el.name] = el.value === '' ? '' : U.num(el.value);
      else out[el.name] = el.value.trim();
    });
    return out;
  };
  ui.form = function ({ title, fields, submit = 'Enregistrer', size = 'md', intro = '', onSubmit, onRender }) {
    return new Promise(res => {
      const body = `${intro ? `<div class="intro">${intro}</div>` : ''}<form class="grid12" novalidate>${fields.map(ui.field).join('')}<button type="submit" hidden></button></form><p class="form-err" role="alert"></p>`;
      let done = false;
      const m = ui.modal({ title, body, size, footer: `<button class="btn ghost" data-no>Annuler</button><button class="btn primary" data-yes>${esc(submit)}</button>`, onClose: () => { if (!done) res(null); } });
      const form = m.el.querySelector('form'), err = m.el.querySelector('.form-err'), yes = m.el.querySelector('[data-yes]');
      m.el.querySelector('[data-no]').onclick = () => m.close();
      const go = async e => {
        if (e) e.preventDefault();
        err.textContent = '';
        for (const f of fields) {
          if (!f.required) continue;
          const el = form.querySelector(`[name="${f.name}"]`);
          if (el && !String(el.value).trim()) { err.textContent = 'Champ obligatoire : ' + f.label; el.focus(); return; }
        }
        const vals = ui.readForm(form);
        yes.disabled = true;
        try {
          const r = onSubmit ? await onSubmit(vals, m) : undefined;
          if (typeof r === 'string') { err.textContent = r; return; }
          if (r === false) return;
          done = true; m.close(); res(vals);
        } catch (ex) { console.error(ex); err.textContent = ex.message || String(ex); }
        finally { yes.disabled = false; }
      };
      form.addEventListener('submit', go); yes.onclick = go;
      if (onRender) onRender(m.el, m);
    });
  };
  ui.prompt = async function (title, label, value = '', type = 'text', extra = {}) {
    const r = await ui.form({ title, size: 'sm', fields: [Object.assign({ name: 'v', label, value, type, required: true }, extra)] });
    return r ? r.v : null;
  };

  // ---------------------------------------------------------------- small widgets
  ui.badge = (text, color = 'slate') => `<span class="badge b-${color}">${esc(text)}</span>`;
  ui.status = st => { const s = OG.STATUSES[st] || { label: st, color: 'slate' }; return ui.badge(s.label, s.color); };
  ui.empty = (text, icon = 'list', action = '') => `<div class="empty">${ui.icon(icon)}<p>${esc(text)}</p>${action}</div>`;
  ui.kpi = (label, value, { icon = 'chart', tone = 'blue', sub = '', act = '' } = {}) => `<div class="kpi t-${tone}" ${act}><div class="kpi-ic">${ui.icon(icon)}</div><div><span>${esc(label)}</span><strong>${value}</strong>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  ui.table = function (headers, rows, { cls = '', empty = 'Aucune donnée' } = {}) {
    if (!rows.length) return ui.empty(empty);
    return `<div class="tbl-wrap"><table class="tbl ${cls}"><thead><tr>${headers.map(h => `<th${h.startsWith('#') ? ' class="r"' : ''}>${esc(h.replace(/^#/, ''))}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  };
  ui.pager = function (total, page, per, act) {
    const pages = Math.max(1, Math.ceil(total / per));
    if (pages <= 1) return '';
    return `<div class="pager"><button class="btn sm ghost" data-act="${act}" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>‹ Précédent</button><span>Page ${page} / ${pages} · ${total} éléments</span><button class="btn sm ghost" data-act="${act}" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Suivant ›</button></div>`;
  };
  ui.vipLock = (feature, tier = 'PRO') => `<div class="vip-lock">${ui.icon('crown')}<h3>${esc(feature)}</h3><p>${tier === 'VIP' ? 'Cette fonction fait partie de l’édition <b>VIP</b>.' : 'Cette fonction fait partie des éditions <b>Plus</b> et <b>VIP</b>.'}</p><p class="muted">Contactez votre fournisseur pour changer d’édition. Vos données actuelles seront conservées.</p>${window.optigestionDesktop ? `<button class="btn wa" data-act="upgradeWa" data-v="${tier}" data-f="${esc(feature)}">${ui.icon('whatsapp')} Demander l’édition ${tier === 'VIP' ? 'VIP' : 'Plus'}</button>` : ''}</div>`;

  // ---------------------------------------------------------------- charts (SVG)
  ui.barChart = function (data, { height = 220, money = true, color = 'var(--primary)', color2 = '', key2 = '' } = {}) {
    if (!data.length) return ui.empty('Pas encore de données');
    const W = 640, H = height, pad = { l: 56, r: 10, t: 14, b: 30 };
    const max = Math.max(1, ...data.map(d => Math.max(d.value, key2 ? d[key2] || 0 : 0)));
    const nice = niceMax(max);
    const bw = (W - pad.l - pad.r) / data.length;
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (H - pad.t - pad.b) * (1 - i / 4), v = nice * i / 4;
      g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y}" y2="${y}" class="grid"/><text x="${pad.l - 6}" y="${y + 4}" text-anchor="end" class="axis">${shortNum(v)}</text>`;
    }
    data.forEach((d, i) => {
      const x = pad.l + i * bw, ih = H - pad.t - pad.b;
      const two = key2 ? 2 : 1, w = Math.max(4, Math.min(34, bw * 0.62 / two));
      const h1 = ih * d.value / nice;
      const x1 = x + bw / 2 - (w * two) / 2;
      g += `<rect x="${x1}" y="${pad.t + ih - h1}" width="${w}" height="${Math.max(0, h1)}" rx="3" fill="${color}"><title>${esc(d.label)} : ${money ? U.money(d.value) : U.qty(d.value)}</title></rect>`;
      if (key2) { const h2 = ih * (d[key2] || 0) / nice; g += `<rect x="${x1 + w + 2}" y="${pad.t + ih - h2}" width="${w}" height="${Math.max(0, h2)}" rx="3" fill="${color2}"><title>${esc(d.label)} : ${money ? U.money(d[key2] || 0) : d[key2]}</title></rect>`; }
      g += `<text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle" class="axis">${esc(d.label)}</text>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img">${g}</svg>`;
  };
  ui.hbars = function (data, { money = true, max = 8 } = {}) {
    data = data.slice(0, max);
    if (!data.length) return ui.empty('Pas encore de données');
    const top = Math.max(1, ...data.map(d => d.value));
    return `<div class="hbars">${data.map(d => `<div class="hb"><div class="hb-l"><span>${esc(d.label)}</span><b>${money ? U.money(d.value) : U.qty(d.value)}</b></div><div class="hb-t"><i style="width:${Math.max(2, 100 * d.value / top)}%"></i></div></div>`).join('')}</div>`;
  };
  function niceMax(m) { const p = Math.pow(10, Math.floor(Math.log10(m))); const f = m / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function shortNum(v) { return v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'M' : v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(Math.round(v)); }

  // ---------------------------------------------------------------- actions & router
  OG.act = {};
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = OG.act[el.dataset.act];
    if (!fn) { console.warn('Action inconnue', el.dataset.act); return; }
    if (el.tagName === 'A') e.preventDefault();
    if (OG.counterMode && OG.counterMode() && OG.PROTECTED_ACTS.has(el.dataset.act)) {
      OG.askOwner().then(ok => { if (ok) run(); });
      return;
    }
    if (OG.employee && OG.employee() && OG.PROTECTED_ACTS.has(el.dataset.act)) {
      const need = OG.actPerm(el.dataset.act);
      if (!OG.can(need)) { OG.askApproval(OG.permLabel(need)).then(ok => { if (ok) OG.withGrant(run); }); return; }
    }
    if (OG.touchUnlock) OG.touchUnlock();
    run();
    function run() {
    try { const r = fn(el.dataset, el, e); if (r && r.catch) r.catch(err => { console.error(err); ui.toast(err.message || String(err), 'error'); }); }
    catch (err) { console.error(err); ui.toast(err.message || String(err), 'error'); }
    }
  });
  // Actions that ask for the administrator's code in counter mode.
  OG.PROTECTED_ACTS = new Set(('payDel payRefund saleCancel saleDelete salesCsv ' +
    'clientsCsv clientsImport clientDelete rxEdit rxDel prodAdd prodEdit prodMove prodTrash prodRestore prodPurge saleReturn imGo imUndo stockCsv stockImport stockReceive stockScan ' +
    'supAdd supEdit supInvAdd supPay supInvDel supOrder cashClose expDel ' +
    'setSaveShop setLogo setLogoDel setImg setImgDel setSaveInvoice setSaveMsg setSaveSec newRecovery backupExport backupFolder backupFolderOff ' +
    'odConnect odDisconnect odRestore backupFolderNow backupRestore backupRecover resetAll licActivate demoLoad rpCsv auditCsv userAdd userEdit userPin lsPrices').split(' '));
  // Right needed by each protected action for a logged-in employee (Pro).
  // Opens the webcam, falling back to simpler settings and to the other cameras when one fails
  // ("Timeout starting video source" = the camera is busy, slow to wake up, or refuses the requested size).
  OG.note = text => { try { OG.bridge && OG.bridge.note && OG.bridge.note(text); } catch (_) {} };
  OG.openCamera = async function (want = {}) {
    const md = navigator.mediaDevices;
    if (!md || !md.getUserMedia) throw Object.assign(new Error('NO_CAMERA'), { name: 'NotFoundError' });
    const tries = [
      { width: { ideal: want.w || 1280 }, height: { ideal: want.h || 720 }, facingMode: 'user' },
      { width: { ideal: 640 }, height: { ideal: 480 } },
      true
    ];
    let last;
    const attempt = async v => { try { return await md.getUserMedia({ video: v, audio: false }); } catch (e) { last = e; if (/NotAllowed|Security/i.test(e.name)) throw e; return null; } };
    for (const v of tries) { const st = await attempt(v); if (st) return st; }
    // try each camera one by one (a laptop can have an IR / virtual camera listed first)
    try {
      const cams = (await md.enumerateDevices()).filter(d => d.kind === 'videoinput');
      for (const c of cams) { const st = await attempt({ deviceId: { exact: c.deviceId } }); if (st) return st; }
    } catch (_) {}
    // a busy camera often frees itself after a moment
    await new Promise(r => setTimeout(r, 1500));
    const st = await attempt(true); if (st) return st;
    throw last || new Error('NO_CAMERA');
  };
  OG.cameraError = function (e) {
    const s = String((e && e.name) || '') + ' ' + String((e && e.message) || e || '');
    if (/NotAllowed|Permission|Security/i.test(s)) return OG.t('Caméra refusée : autorisez-la dans Windows (Paramètres → Confidentialité → Caméra → « Autoriser les applications de bureau »).');
    if (/NotFound|NO_CAMERA|Requested device not found|Overconstrained/i.test(s)) return OG.t('Aucune caméra trouvée : branchez une webcam puis réessayez.');
    if (/Timeout|NotReadable|Abort|Could not start|in use/i.test(s)) return OG.t('La caméra est occupée ou ne répond pas. Fermez les autres logiciels qui l’utilisent (WhatsApp, Zoom, Teams, Skype, Caméra Windows, navigateur), débranchez et rebranchez la webcam, puis réessayez.');
    return '';
  };
  OG.actPerm = function (a) {
    if (/^(payDel|payRefund|saleCancel|saleDelete|saleReturn|clientDelete|supInvDel|supCreditDel|dupMerge)$/.test(a)) return 'delete';
    if (/^im[A-Z]/.test(a)) return 'export';
    if (/Csv$|Import$|^backupExport$/.test(a)) return 'export';
    if (/^rx(Edit|Del)$/.test(a)) return 'rx.edit';
    if (/^(prod|stock)/.test(a)) return 'stock.edit';
    if (/^sup/.test(a)) return 'suppliers';
    if (/^(cashClose|expDel)$/.test(a)) return 'cash';
    if (a === 'lsPrices') return 'stock.edit';
    return 'owner.only';
  };
  OG.permLabel = p => { const r = (OG.PERMS || []).find(x => x[0] === p); return r ? OG.t(r[1]) : OG.t('Action réservée à l’administrateur'); };
  // Run fn with every right granted (one-time approval by the administrator); covers async work until it settles.
  OG.withGrant = function (fn) {
    OG._grant++;
    let r; try { r = fn(); } catch (e) { OG._grant--; throw e; }
    if (r && r.then) r.then(() => OG._grant--, () => OG._grant--); else OG._grant--;
    return r;
  };
  ['input', 'change'].forEach(type => document.addEventListener(type, e => {
    const el = e.target.closest(`[data-${type}]`);
    if (!el) return;
    const fn = OG.act[el.dataset[type]];
    if (fn) { try { fn(el.dataset, el, e); } catch (err) { console.error(err); ui.toast(err.message, 'error'); } }
  }));

  OG.pages = {};
  OG.route = { name: 'dashboard', params: {} };
  OG.go = function (name, params = {}) {
    const page = OG.pages[name];
    if (!page) return;
    const needsCode = (page.perm && !OG.can(page.perm)) || (name === 'sale' && params.id && OG.counterMode());
    if (needsCode && OG.counterMode()) { OG.askOwner().then(ok => { if (ok) OG.go(name, params); }); return; }
    const granted = OG._pageGrant === name;
    const empNeed = !granted && OG.employee && OG.employee() ? [page.perm, page.empPerm].find(p => p && !OG.can(p)) : null;
    if (empNeed) { OG.askApproval(OG.permLabel(empNeed)).then(ok => { if (ok) { OG._pageGrant = name; OG.go(name, params); } }); return; }
    if (!granted) OG._pageGrant = null;
    if (page.perm && !granted && !OG.can(page.perm)) { ui.toast('Accès réservé à l’administrateur.', 'error'); return; }
    if (OG.formGuard && !OG.formGuard()) return;
    OG.formGuard = null;
    OG.route = { name, params };
    OG.render();
    const main = U.$('#main'); if (main) main.scrollTop = 0;
  };
  OG.render = function () {
    const { name, params } = OG.route, page = OG.pages[name];
    U.$$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.page === (page.nav || name)));
    const main = U.$('#main');
    const need = page.tier || (page.vip ? 'PRO' : '');
    if (need && OG.tier() < OG.TIERS[need]) { main.innerHTML = `<div class="page">${ui.vipLock(page.title, need)}</div>`; return; }
    try { main.innerHTML = `<div class="page page-${name}">${page.render(params)}</div>`; if (page.after) page.after(params); }
    catch (e) { console.error(e); main.innerHTML = `<div class="page"><div class="card"><h2>Erreur d’affichage</h2><p>${esc(e.message)}</p></div></div>`; }
    OG.refreshBadges && OG.refreshBadges();
    OG.updBand && OG.updBand();
  };
  OG.act.go = d => OG.go(d.page, Object.assign({}, d));
  OG.pageHead = (title, sub = '', actions = '') => `<div class="ph"><div><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="ph-a">${actions}</div></div>`;

  // ---------------------------------------------------------------- edition
  OG.edition = 'STANDARD';
  OG.TIERS = { STANDARD: 0, PRO: 1, VIP: 2 };
  OG.EDITION_NAMES = { STANDARD: 'Essentiel', PRO: 'Plus', VIP: 'VIP' };
  OG.tier = () => OG.TIERS[OG.edition] || 0;
  OG.pro = () => OG.tier() >= 1;          // WhatsApp, mutuelles, utilisateurs, rapports avancés
  OG.vip = OG.pro;                        // (ancien nom : fonctions « Pro et plus »)
  OG.vipTop = () => OG.tier() >= 2;       // simulateurs et essayage virtuel

  // ---------------------------------------------------------------- image helper (compress)
  ui.readImage = function (file, maxSide = 1400, quality = 0.82) {
    return new Promise((res, rej) => {
      if (!file) return res('');
      if (!/^image\//.test(file.type)) return rej(new Error('Le fichier doit être une image.'));
      const fr = new FileReader();
      fr.onerror = () => rej(new Error('Lecture impossible'));
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, maxSide / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height);
          const keepAlpha = /png|webp|gif/.test(file.type);
          res(c.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', quality));
        };
        img.onerror = () => rej(new Error('Image invalide'));
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  };
  ui.pickFile = function (accept) {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none';
      i.onchange = () => { res(i.files[0] || null); i.remove(); };
      document.body.appendChild(i); i.click();
    });
  };
})(window.OG);
