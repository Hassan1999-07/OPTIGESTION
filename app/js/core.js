'use strict';
/* OptiGestion Pro — core: utilities, storage, data model, migration, business rules */
window.OG = window.OG || {};
(function (OG) {
  // ---------------------------------------------------------------- utils
  const U = OG.u = {};
  U.$ = (s, r = document) => r.querySelector(s);
  U.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  U.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.round2 = n => Math.round((Number(n) || 0) * 100 + Number.EPSILON * 100) / 100;
  U.num = v => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    const s = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.');
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  };
  U.money = (n, cur = true) => (Number(n) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/[\u202f\u00a0 ]/g, '\u202f') + (cur ? '\u00a0DH' : '');
  U.qty = n => { n = Number(n) || 0; return Number.isInteger(n) ? String(n) : n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }); };
  U.pad = (n, l = 2) => String(n).padStart(l, '0');
  U.isoDate = d => { d = d instanceof Date ? d : new Date(d); if (isNaN(d)) return ''; return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()); };
  U.today = () => U.isoDate(new Date());
  U.nowISO = () => new Date().toISOString();
  U.fmtDate = s => {
    if (!s) return '—';
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    const d = new Date(s); return isNaN(d) ? '—' : d.toLocaleDateString('fr-FR');
  };
  U.fmtDateTime = s => { const d = new Date(s); return isNaN(d) ? '—' : d.toLocaleDateString('fr-FR') + ' ' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };
  U.addDays = (iso, days) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + days); return U.isoDate(d); };
  U.addMonths = (iso, m) => { const d = new Date(iso + 'T12:00:00'); d.setMonth(d.getMonth() + m); return U.isoDate(d); };
  U.daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  U.uid = (p = '') => p + (window.crypto && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 16) : (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)));
  U.norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  U.digits = s => String(s || '').replace(/\D/g, '');
  U.monthKey = iso => String(iso || '').slice(0, 7);
  U.waNumber = phone => {
    let d = U.digits(phone);
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('212')) return d;
    if (d.startsWith('0') && d.length === 10) return '212' + d.slice(1);
    if (d.length === 9) return '212' + d;
    return d;
  };
  U.waLink = (phone, text) => { const n = U.waNumber(phone); return n.length >= 11 ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(text) : ''; };
  U.fill = (t, vars) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  U.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  U.csv = rows => '﻿' + rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n');
  U.download = (name, text, type = 'text/plain;charset=utf-8') => {
    const D = window.optigestionDesktop;
    if (D && D.saveFile) { // desktop: real "Save as" dialog
      return D.saveFile(name, text).then(r => { if (r && r.ok && OG.ui) OG.ui.toast('Fichier enregistré : ' + r.path); return r; })
        .catch(err => { if (OG.ui) OG.ui.toast('Enregistrement impossible : ' + err.message, 'error'); });
    }
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  U.safeLogo = v => { const s = String(v || ''); return /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(s) ? s : ''; };

  // ---------------------------------------------------------------- i18n (FR default, AR optional)
  OG.lang = 'fr';
  OG.AR = OG.AR || {};
  OG.t = s => (OG.lang === 'ar' && OG.AR[s]) ? OG.AR[s] : s;

  // ---------------------------------------------------------------- storage
  const bridge = OG.bridge = window.optigestionDesktop || null;
  let store;
  try {
    if (bridge && typeof bridge.initializeStorage === 'function') {
      const init = {};
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== null) init[k] = localStorage.getItem(k); } } catch (_) {}
      store = bridge.initializeStorage(init);
    } else store = window.localStorage;
  } catch (e) { OG.storageError = e.message; store = window.localStorage; }
  OG.store = store;

  const DB_KEY = OG.DB_KEY = 'ogp_db_v2';

  OG.defaultSettings = () => ({
    shop: { name: '', activity: "Opticien — Magasin d'optique", phone: '', phone2: '', email: '', address: '', city: '', ice: '', if: '', rc: '', patente: '', cnss: '', inpe: '', bank: '', logo: '', footer: '', stamp: '', signature: '', reviewUrl: '', stampMode: 'auto', stampShape: 'rond', stampColor: 'bleu', stampPhone: true, stampOnMutuelle: false },
    lensIndex: { t1: 2, i1: '1.50', t2: 4, i2: '1.60', t3: 6, i3: '1.67', i4: '1.74' },
    invoice: { tvaRate: 20, showTva: true, amountInWords: true, mentions: '', devisValidity: 30 },
    prefixes: { dossier: 'D', facture: 'FA', devis: 'DV', recu: 'RC', avoir: 'AV', fournisseur: 'BCF' },
    reminders: {
      lensDays: { journaliere: 1, bimensuelle: 15, mensuelle: 30, trimestrielle: 90, annuelle: 365 },
      controlMonths: 12,
      tplReady: 'Bonjour {client}, vos lunettes sont prêtes chez {magasin}. Vous pouvez passer les récupérer. Reste à payer : {reste}. Merci !',
      tplLens: 'Bonjour {client}, votre stock de lentilles arrive bientôt à sa fin. Souhaitez-vous que {magasin} prépare votre renouvellement ?',
      tplDebt: 'Bonjour {client}, petit rappel de {magasin} : il reste {reste} à régler sur votre dossier {dossier}. Merci.',
      tplControl: 'Bonjour {client}, cela fait plus d’un an depuis votre dernière ordonnance. {magasin} vous conseille un contrôle de la vue.',
      tplBirthday: 'Joyeux anniversaire {client} ! Toute l’équipe de {magasin} vous souhaite une excellente journée.',
      tplReadyAr: 'السلام عليكم {client}، نظاراتكم جاهزة عند {magasin}. يمكنكم المرور لاستلامها. الباقي للأداء: {reste}. شكرًا!',
      tplLensAr: 'السلام عليكم {client}، عدساتكم اللاصقة ستنتهي قريبًا. هل تريدون أن يحضّر لكم {magasin} التجديد؟',
      tplDebtAr: 'السلام عليكم {client}، تذكير من {magasin}: يتبقى {reste} للأداء في ملفكم رقم {dossier}. شكرًا.',
      tplControlAr: 'السلام عليكم {client}، مرّت أكثر من سنة على آخر وصفة طبية لكم. ينصحكم {magasin} بفحص النظر.',
      tplBirthdayAr: 'عيد ميلاد سعيد {client}! فريق {magasin} يتمنى لكم يومًا رائعًا.'
    },
    security: { autoLockMin: 15, pinAtStart: false },
    backup: { lastExport: null, folder: '' },
    ui: { lang: 'bi' },
    lowStockDefault: 1
  });

  function emptyDb() {
    return {
      schema: 2, createdAt: U.nowISO(), settings: OG.defaultSettings(), counters: {},
      users: [], clients: [], prescriptions: [], products: [], moves: [], sales: [], payments: [],
      expenses: [], suppliers: [], supplierInvoices: [], appointments: [], doctors: [], supplierCredits: [], consults: [], cheques: [], bankAccounts: [], bankMoves: [], commissionPays: [], tryonChoices: [], measures: [], audit: [], meta: {}
    };
  }
  function deepDefaults(target, def) {
    for (const [k, v] of Object.entries(def)) {
      if (target[k] === undefined || target[k] === null) target[k] = JSON.parse(JSON.stringify(v));
      else if (v && typeof v === 'object' && !Array.isArray(v) && typeof target[k] === 'object') deepDefaults(target[k], v);
    }
    return target;
  }
  function normalizeDb(db) {
    const e = emptyDb();
    for (const k of Object.keys(e)) if (Array.isArray(e[k]) && !Array.isArray(db[k])) db[k] = [];
    if (!db.settings || typeof db.settings !== 'object') db.settings = {};
    deepDefaults(db.settings, OG.defaultSettings());
    if (!db.counters || typeof db.counters !== 'object') db.counters = {};
    if (!db.meta || typeof db.meta !== 'object') db.meta = {};
    // a daily lens lasts 1 day (the first versions said 30 by mistake, which pushed renewals a month per lens)
    if (!db.meta.fixDailyLens) { const L = db.settings.reminders && db.settings.reminders.lensDays; if (L && Number(L.journaliere) === 30) L.journaliere = 1; db.meta.fixDailyLens = 1; }
    db.schema = 2;
    return db;
  }

  // ---------------------------------------------------------------- SQLite (2.38+)
  // The data stays in OG.db as before. At each save we compare every record with what was last
  // written and send only the changed ones, so a save stays small however big the shop grows.
  const SQ = OG.sql = { on: !!(store && store.sql), docs: new Map(), recs: new Map(), full: false, busy: Promise.resolve() };
  function keyedIds(a) {
    if (!Array.isArray(a) || !a.length) return null;
    const seen = new Set();
    for (const r of a) {
      if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
      const t = typeof r.id; if (t !== 'string' && t !== 'number') return null;
      const id = String(r.id); if (!id || seen.has(id)) return null;
      seen.add(id);
    }
    return seen;
  }
  function sqlLoad() {
    const L = store.sql.load();
    if (!L || !L.ok) throw new Error((L && L.error) || 'Lecture de la base impossible.');
    const db = {}; SQ.docs = new Map(); SQ.recs = new Map();
    for (const [k, j] of Object.entries(L.docs || {})) { db[k] = JSON.parse(j); SQ.docs.set(k, j); }
    for (const [coll, rows] of Object.entries(L.recs || {})) {
      const c = { j: new Map(), ord: new Map(), list: [], max: -1 }, arr = [];
      for (const [id, ord, j] of rows) { arr.push(JSON.parse(j)); c.j.set(id, j); c.ord.set(id, ord); c.list.push(id); if (ord > c.max) c.max = ord; }
      db[coll] = arr; SQ.recs.set(coll, c);
    }
    return Object.keys(db).length ? db : null;
  }
  function sqlDiff(db) {
    const out = { full: false, drops: [], docs: [], ords: [], puts: [], dels: [] };
    if (SQ.full) { out.full = true; SQ.docs = new Map(); SQ.recs = new Map(); }
    for (const k of Object.keys(db)) {
      const v = db[k]; if (v === undefined) continue;
      const ids = keyedIds(v);
      if (!ids) {
        if (SQ.recs.has(k)) { out.drops.push(k); SQ.recs.delete(k); }
        const s = JSON.stringify(v); if (SQ.docs.get(k) !== s) { SQ.docs.set(k, s); out.docs.push([k, s]); }
        continue;
      }
      if (SQ.docs.has(k)) { SQ.docs.delete(k); out.docs.push([k, null]); }
      let c = SQ.recs.get(k); if (!c) { c = { j: new Map(), ord: new Map(), list: [], max: -1 }; SQ.recs.set(k, c); }
      const list = v.map(r => String(r.id));
      const prev = c.list.filter(id => ids.has(id));
      let append = true; for (let i = 0; i < prev.length; i++) if (prev[i] !== list[i]) { append = false; break; }
      if (append) { for (let i = prev.length; i < list.length; i++) c.ord.set(list[i], ++c.max); }
      else { // the list was reordered: number it again
        for (let i = 0; i < list.length; i++) { const id = list[i]; if (c.ord.get(id) !== i) { c.ord.set(id, i); if (c.j.has(id)) out.ords.push([k, id, i]); } }
        c.max = list.length - 1;
      }
      for (let i = 0; i < v.length; i++) { const id = list[i], s = JSON.stringify(v[i]); if (c.j.get(id) !== s) { c.j.set(id, s); out.puts.push([k, id, c.ord.get(id), s]); } }
      if (c.j.size > ids.size) for (const id of [...c.j.keys()]) if (!ids.has(id)) { c.j.delete(id); c.ord.delete(id); out.dels.push([k, id]); }
      c.list = list;
    }
    for (const k of [...SQ.docs.keys()]) if (db[k] === undefined) { SQ.docs.delete(k); out.docs.push([k, null]); }
    for (const k of [...SQ.recs.keys()]) if (db[k] === undefined) { SQ.recs.delete(k); out.drops.push(k); }
    SQ.full = false;
    out.n = out.drops.length + out.docs.length + out.ords.length + out.puts.length + out.dels.length;
    return out;
  }
  function sqlFailed(e) {
    SQ.full = true; // the next save writes everything again
    OG.lastSaveError = e; console.error('Enregistrement impossible', e);
    if (OG.ui && OG.ui.toast) OG.ui.toast('Erreur d’enregistrement : ' + (e && e.message || e), 'error');
  }
  function sqlSave(sync) {
    const ops = sqlDiff(OG.db);
    if (!ops.n && !ops.full) return;
    if (sync) { const r = store.sql.saveSync(ops); if (!r || !r.ok) sqlFailed(new Error((r && r.error) || 'Écriture impossible')); else OG.lastSaveError = null; return; }
    // sent at once (not queued here): the main process writes them in the order they come
    SQ.busy = Promise.resolve(store.sql.save(ops)).then(r => { if (!r || !r.ok) throw new Error((r && r.error) || 'Écriture impossible'); OG.lastSaveError = null; }).catch(sqlFailed);
  }
  // put a whole other data set in place (restore of a backup)
  OG.replaceDb = function (newDb) {
    if (SQ.on) { OG.db = normalizeDb(newDb); OG.saveNow(); return; }
    OG.db = newDb; store.setItem(DB_KEY, JSON.stringify(newDb)); OG.loadDb();
  };

  OG.loadDb = function () {
    if (SQ.on) {
      try {
        const db = sqlLoad();
        if (db && typeof db === 'object') { OG.db = normalizeDb(db); return { migrated: false }; }
      } catch (e) { OG.dbError = 'Base de données illisible : ' + e.message; throw e; }
      const fresh = emptyDb(); OG.db = fresh;
      const report = OG.migrateLegacy(fresh);
      OG.db = normalizeDb(fresh);
      OG.saveNow();
      return { migrated: report.count > 0, report };
    }
    let raw = null;
    try { raw = store.getItem(DB_KEY); } catch (_) {}
    if (raw) {
      try { const db = JSON.parse(raw); if (db && typeof db === 'object' && !Array.isArray(db)) { OG.db = normalizeDb(db); return { migrated: false }; } } catch (e) { OG.dbError = 'Fichier de données illisible : ' + e.message; }
    }
    const db = emptyDb();
    OG.db = db;
    const report = OG.migrateLegacy(db);
    OG.db = normalizeDb(db);
    OG.saveNow();
    return { migrated: report.count > 0, report };
  };

  let saveTimer = null, snapTimer = null, lastSnap = 0;
  OG.save = function () {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(OG.saveNow, 250);
  };
  OG.saveNow = function () {
    clearTimeout(saveTimer); saveTimer = null;
    try {
      if (SQ.on) sqlSave(false);
      else { store.setItem(DB_KEY, JSON.stringify(OG.db)); OG.lastSaveError = null; }
    } catch (e) {
      OG.lastSaveError = e; console.error('Enregistrement impossible', e);
      if (OG.ui && OG.ui.toast) OG.ui.toast('Erreur d’enregistrement : ' + e.message, 'error');
    }
    scheduleSnapshot();
  };
  function scheduleSnapshot() {
    if (!bridge || typeof bridge.saveSnapshot !== 'function') return;
    // with SQLite each save is already safe on disk: the JSON copy is only a restore point, kept every 10 min at most
    if (SQ.on && snapTimer) return;
    clearTimeout(snapTimer);
    const wait = SQ.on ? Math.max(3000, lastSnap + 10 * 60e3 - Date.now()) : 3000;
    snapTimer = setTimeout(() => {
      snapTimer = null; lastSnap = Date.now();
      try {
        Promise.resolve(bridge.saveSnapshot({ storeId: 'default', createdAt: U.nowISO(), data: { [DB_KEY]: JSON.stringify(OG.db) } }))
          .catch(err => console.error('Sauvegarde automatique impossible', err));
      } catch (err) { console.error(err); }
    }, wait);
  }
  OG.flushHooks = []; // pages that keep unsaved work (the sale being typed) put it in the data before the last write
  OG.flush = function () {
    for (const f of OG.flushHooks) { try { if (f()) OG.save(); } catch (e) { console.error(e); } }
    if (SQ.on) { clearTimeout(saveTimer); saveTimer = null; try { sqlSave(true); } catch (e) { console.error(e); } }
    else if (saveTimer) OG.saveNow();
    if (typeof store.flush === 'function') { try { store.flush(); } catch (e) { console.error(e); } }
  };
  window.addEventListener('beforeunload', () => OG.flush());

  // ---------------------------------------------------------------- legacy migration (v1.x → v2)
  OG.migrateLegacy = function (db, src) {
    const get = k => { try { return store.getItem(k); } catch (_) { return null; } };
    const arr = k => { try { const v = JSON.parse(get(k) || 'null'); return Array.isArray(v) ? v : null; } catch (_) { return null; } };
    let active = get('opt_active_store_v1') || 'default';
    const pk = part => 'opt_store_' + active + '_' + part;
    const A_ = v => Array.isArray(v) ? v : [];
    const stock = src ? A_(src.stock) : (arr(pk('stock_v12')) || arr('opt_stock_v12') || []);
    const lstock = src ? A_(src.lentillesStock) : (arr(pk('lentilles_stock_v2')) || arr('opt_lentilles_stock_v2') || []);
    const sales = src ? A_(src.sales) : (arr(pk('sales_v12')) || arr('opt_sales_v12') || []);
    const expenses = src ? A_(src.expenses) : (arr(pk('expenses_v1')) || arr('opt_expenses_v1') || []);
    const debts = src ? A_(src.supplierDebts) : (arr(pk('supplier_debts_v1')) || []);
    let shop = {}; if (src) shop = src.shopSettings && typeof src.shopSettings === 'object' ? src.shopSettings : {}; else { try { shop = JSON.parse(get('opt_shop_settings_v1') || '{}') || {}; } catch (_) {} }
    const report = { count: stock.length + lstock.length + sales.length + expenses.length + debts.length, products: 0, clients: 0, sales: 0, payments: 0 };
    if (!report.count && !shop.shopName) return report;

    db.settings.shop.name = String(shop.shopName || '').slice(0, 120);
    db.settings.shop.phone = String(shop.shopPhone || '').slice(0, 40);
    db.settings.shop.address = String(shop.shopAddress || '').slice(0, 240);
    db.settings.shop.logo = U.safeLogo(shop.logo);

    const prodMap = new Map(), lensMap = new Map();
    for (const s of stock) {
      if (!s || typeof s !== 'object') continue;
      const p = OG.newProduct({ _db: db, category: 'monture', brand: s.brand || '', ref: s.ref || '', buy: U.num(s.buyPrice ?? s.price), sell: U.num(s.sellPrice ?? s.price), qty: Math.max(0, U.num(s.qty)) });
      db.products.push(p); prodMap.set(String(s.id), p.id); report.products++;
    }
    for (const s of lstock) {
      if (!s || typeof s !== 'object') continue;
      const per = Math.max(1, Math.round(U.num(s.perBoite)) || 6);
      const p = OG.newProduct({ _db: db, category: 'lentille', brand: s.brand || '', ref: s.ref || '', perBox: per, lensKind: 'mensuelle', buy: U.num(s.buyPrice ?? s.price), sell: U.num(s.sellPrice ?? s.price), qty: Math.max(0, U.num(s.totalLentilles)) });
      db.products.push(p); lensMap.set(String(s.id), p.id); report.products++;
    }
    const clientByKey = new Map();
    const sorted = sales.filter(s => s && typeof s === 'object').sort((a, b) => (Number(a.timestamp || a.id) || 0) - (Number(b.timestamp || b.id) || 0));
    const statusMap = { 'En cours': 'commande', 'Prêt': 'pret', 'Livré': 'livre' };
    for (const s of sorted) {
      const name = String(s.name || 'Client').trim() || 'Client';
      const phone = String(s.phone || '').trim();
      const key = U.norm(name) + '|' + U.digits(phone);
      let client = clientByKey.get(key);
      if (!client) {
        client = OG.newClient({ name, phone });
        db.clients.push(client); clientByKey.set(key, client); report.clients++;
      }
      const ts = Number(s.timestamp || s.id) || Date.now();
      const date = U.isoDate(new Date(ts > 1e11 ? ts : Date.now()));
      const sale = OG.newSale({ clientId: client.id, date, status: statusMap[s.status] || 'commande' });
      sale.legacyId = s.id; sale.stockApplied = true; sale.createdAt = new Date(ts).toISOString();
      const total = U.num(s.total);
      if (s.saleType === 'lentilles') {
        const d = s.lentillesDetails || {};
        const pid = s.lentilleId != null ? (lensMap.get(String(s.lentilleId)) || null) : null;
        const mode = ['boite', 'paire', 'unite'].includes(d.qtyType) ? d.qtyType : 'paire';
        sale.items.push({ id: U.uid('l'), productId: pid, category: 'lentille', label: (d.type && d.type !== '—') ? d.type : 'Lentilles de contact', qty: 1, unitMode: mode, unitPrice: total, unitCost: U.num(s.costOfGoods), discount: 0 });
        sale.lensKind = 'mensuelle';
        const rx = OG.newPrescription({ clientId: client.id, date, kind: 'lentilles' });
        for (const eye of ['od', 'og']) { const e = d[eye] || {}; rx[eye] = { sph: e.sph || '', cyl: e.cyl || '', axe: e.axe || '', add: '', ep: '', bc: e.bc || '', dia: e.diam || '' }; }
        if (OG.rxHasData(rx)) { db.prescriptions.push(rx); sale.prescriptionId = rx.id; }
      } else {
        const o = s.optics || {};
        const pid = s.montureId != null ? (prodMap.get(String(s.montureId)) || null) : null;
        const glassSale = U.num(s.glassSalePrice);
        const frameLabel = (o.monture && o.monture !== '—') ? o.monture : 'Monture';
        if (glassSale > 0 && glassSale <= total) {
          sale.items.push({ id: U.uid('l'), productId: pid, category: 'monture', label: frameLabel, qty: 1, unitPrice: U.round2(total - glassSale), unitCost: U.num(s.frameCost), discount: 0 });
          sale.items.push({ id: U.uid('l'), productId: null, category: 'verre', label: o.verres ? 'Verres : ' + o.verres : 'Verres correcteurs', qty: 1, unitPrice: glassSale, unitCost: U.num(s.glassCost), discount: 0 });
        } else {
          sale.items.push({ id: U.uid('l'), productId: pid, category: 'monture', label: frameLabel + (o.verres ? ' + verres ' + o.verres : ' + verres'), qty: 1, unitPrice: total, unitCost: U.num(s.costOfGoods), discount: 0 });
        }
        const rx = OG.newPrescription({ clientId: client.id, date, kind: 'lunettes' });
        for (const eye of ['od', 'og']) { const e = o[eye] || {}; rx[eye] = { sph: e.sph || '', cyl: e.cyl || '', axe: e.axe || '', add: e.add || '', ep: e.ep || '', bc: '', dia: '' }; }
        if (OG.rxHasData(rx)) { db.prescriptions.push(rx); sale.prescriptionId = rx.id; }
      }
      sale.number = OG.nextNumber('dossier', date, db);
      db.sales.push(sale); report.sales++;
      const paid = Math.min(U.num(s.acompte), total || U.num(s.acompte));
      if (paid > 0) {
        db.payments.push({ id: U.uid('pay'), saleId: sale.id, clientId: client.id, date, amount: U.round2(paid), method: s.payMode || 'Espèces', note: 'Acompte (import v1.4)', userId: null, createdAt: sale.createdAt });
        report.payments++;
      }
    }
    for (const e of expenses) {
      if (!e || typeof e !== 'object' || !(U.num(e.amount) > 0)) continue;
      db.expenses.push({ id: U.uid('exp'), date: /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : U.today(), category: e.category || 'Autre', amount: U.round2(U.num(e.amount)), note: e.note || '', method: 'Espèces', userId: null, createdAt: U.nowISO() });
    }
    const supByName = new Map();
    for (const d of debts) {
      if (!d || !d.name) continue;
      const k = U.norm(d.name);
      let sup = supByName.get(k);
      if (!sup) { sup = OG.newSupplier({ name: d.name, phone: d.phone || '' }); db.suppliers.push(sup); supByName.set(k, sup); }
      const inv = { id: U.uid('si'), supplierId: sup.id, ref: d.ref || '', date: d.date || U.today(), due: d.due || '', total: U.round2(U.num(d.total)), items: d.items || '', payments: [], createdAt: U.nowISO() };
      const pays = Array.isArray(d.payments) ? d.payments : [];
      const later = pays.reduce((a, p) => a + U.num(p.amount), 0);
      const initial = U.round2(U.num(d.paid) - later);
      if (initial > 0) inv.payments.push({ id: U.uid('sp'), date: d.date || U.today(), amount: initial, method: 'Espèces' });
      for (const p of pays) if (U.num(p.amount) > 0) inv.payments.push({ id: U.uid('sp'), date: p.date || U.today(), amount: U.round2(U.num(p.amount)), method: 'Espèces' });
      db.supplierInvoices.push(inv);
    }
    db.meta.migratedFrom = '1.4';
    db.meta.migratedAt = U.nowISO();
    db.audit.push({ id: U.uid('a'), at: U.nowISO(), userId: null, userName: 'Système', action: 'migration', entity: 'db', entityId: '', detail: `Import v1.4 : ${report.products} articles, ${report.clients} clients, ${report.sales} dossiers, ${report.payments} paiements` });
    return report;
  };

  // ---------------------------------------------------------------- factories
  OG.CATEGORIES = {
    monture: { label: 'Monture', long: 'Monture optique', stock: true },
    solaire: { label: 'Solaire', long: 'Lunettes de soleil', stock: true },
    lentille: { label: 'Lentilles', long: 'Lentilles de contact', stock: true },
    verre: { label: 'Verres', long: 'Verres correcteurs', stock: false },
    accessoire: { label: 'Accessoire', long: 'Accessoire / produit d’entretien', stock: true },
    service: { label: 'Service', long: 'Service / réparation', stock: false }
  };
  OG.LENS_KINDS = { journaliere: 'Journalière', bimensuelle: 'Bimensuelle', mensuelle: 'Mensuelle', trimestrielle: 'Trimestrielle', annuelle: 'Annuelle' };
  OG.STATUSES = {
    devis: { label: 'Devis', color: 'slate' },
    commande: { label: 'Commandé', color: 'blue' },
    labo: { label: 'Chez le labo', color: 'violet' },
    recu: { label: 'Reçu / montage', color: 'amber' },
    pret: { label: 'Prêt', color: 'green' },
    livre: { label: 'Livré', color: 'teal' },
    annule: { label: 'Annulé', color: 'red' }
  };
  OG.PIPELINE = ['commande', 'labo', 'recu', 'pret', 'livre'];
  OG.PAY_METHODS = ['Espèces', 'Carte bancaire', 'Chèque', 'Virement', 'Mutuelle / assurance'];
  OG.EXPENSE_CATS = ['Loyer', 'Salaires', 'Électricité / Eau', 'Téléphone / Internet', 'Transport', 'Fournitures', 'Maintenance', 'Marketing', 'Commissions', 'Impôts / taxes', 'Banque', 'Autre'];
  OG.INSURERS = ['AMO — CNSS', 'AMO — CNOPS', 'AMO Tadamon', 'FAR', 'MGPAP', 'Mutuelle privée', 'Assurance privée', 'Autre'];

  OG.newClient = o => Object.assign({ id: U.uid('c'), code: '', name: '', phone: '', phone2: '', email: '', birthDate: '', cin: '', gender: '', address: '', city: '', insurer: '', insuranceNo: '', notes: '', createdAt: U.nowISO(), deletedAt: null }, o);
  OG.newPrescription = o => Object.assign({ id: U.uid('rx'), clientId: '', date: U.today(), kind: 'lunettes', doctor: '', vision: 'Loin', od: OG.emptyEye(), og: OG.emptyEye(), notes: '', image: '', createdAt: U.nowISO() }, o);
  OG.emptyEye = () => ({ sph: '', cyl: '', axe: '', add: '', ep: '', bc: '', dia: '' });
  OG.rxHasData = rx => ['od', 'og'].some(e => rx[e] && Object.values(rx[e]).some(v => String(v || '').trim() !== ''));
  OG.newProduct = o => {
    const p = Object.assign({ id: U.uid('p'), category: 'monture', brand: '', ref: '', model: '', color: '', size: '', gender: '', barcode: '', supplierId: '', buy: 0, sell: 0, qty: 0, minQty: null, perBox: 6, lensKind: '', active: true, createdAt: U.nowISO() }, o);
    if (!p.barcode) p.barcode = OG.nextBarcode((o && o._db) || OG.db);
    delete p._db;
    return p;
  };
  OG.newSupplier = o => Object.assign({ id: U.uid('s'), name: '', type: 'fournisseur', phone: '', email: '', address: '', ice: '', notes: '', createdAt: U.nowISO() }, o);
  OG.newSale = o => Object.assign({
    id: U.uid('v'), number: '', clientId: '', date: U.today(), status: 'commande', prescriptionId: '', items: [], discount: 0,
    insurance: { mode: 'none', org: '', memberNo: '', amount: 0, status: 'a_deposer', depositedAt: '', paidAt: '' },
    lab: { supplierId: '', sentAt: '', expectedAt: '', receivedAt: '', ref: '' },
    promisedAt: '', deliveredAt: '', lensKind: '', reminderDoneAt: '', notes: '', invoiceNo: '', invoiceDate: '', devisNo: '',
    userId: null, createdAt: U.nowISO(), updatedAt: U.nowISO(), stockApplied: false, deletedAt: null
  }, o);

  // ---------------------------------------------------------------- numbering
  OG.nextNumber = function (type, dateISO, db = OG.db) {
    const year = String(dateISO || U.today()).slice(0, 4);
    const prefix = (db.settings && db.settings.prefixes && db.settings.prefixes[type]) || type.toUpperCase();
    const key = type + '_' + year;
    db.counters[key] = (Number(db.counters[key]) || 0) + 1;
    return prefix + '-' + year + '-' + U.pad(db.counters[key], 4);
  };
  OG.nextBarcode = function (db) {
    db = db || OG.db;
    if (!db) return '';
    db.counters.barcode = (Number(db.counters.barcode) || 0) + 1;
    const base = '20' + U.pad(db.counters.barcode, 10);
    return base + OG.ean13Check(base);
  };

  OG.ean13Check = d12 => { let s = 0; for (let i = 0; i < 12; i++) s += Number(d12[i]) * (i % 2 ? 3 : 1); return String((10 - s % 10) % 10); };
  OG.isEan13 = c => /^\d{13}$/.test(String(c || '')) && OG.ean13Check(String(c).slice(0, 12)) === String(c)[12];

  // ---------------------------------------------------------------- lookups
  OG.byId = (list, id) => (OG.db[list] || []).find(x => x.id === id) || null;
  OG.client = id => OG.byId('clients', id);
  OG.product = id => OG.byId('products', id);
  OG.supplier = id => OG.byId('suppliers', id);
  OG.sale = id => OG.byId('sales', id);
  OG.user = id => OG.byId('users', id);
  OG.activeSales = () => OG.db.sales.filter(s => !s.deletedAt);
  OG.realSales = () => OG.db.sales.filter(s => !s.deletedAt && s.status !== 'devis' && s.status !== 'annule');
  OG.salePayments = saleId => OG.db.payments.filter(p => p.saleId === saleId && !p.deletedAt);

  // ---------------------------------------------------------------- business rules
  OG.unitFactor = (item, product) => {
    if (item.category !== 'lentille') return 1;
    const per = Math.max(1, Number(product ? product.perBox : item.perBox) || 6);
    return item.unitMode === 'boite' ? per : item.unitMode === 'paire' ? 2 : 1;
  };
  OG.saleDiscount = s => U.round2((s.items || []).reduce((a, it) => a + Math.max(0, U.num(it.discount)), 0) + Math.max(0, U.num(s.discount)));
  OG.lineTotal = it => U.round2(U.num(it.qty) * U.num(it.unitPrice) - U.num(it.discount));
  OG.lineCost = it => U.round2(U.num(it.qty) * U.num(it.unitCost));
  OG.saleCalc = function (s) {
    const subtotal = U.round2((s.items || []).reduce((a, it) => a + OG.lineTotal(it), 0));
    const total = U.round2(Math.max(0, subtotal - U.num(s.discount)));
    const cost = U.round2((s.items || []).reduce((a, it) => a + OG.lineCost(it), 0));
    const tp = s.insurance && s.insurance.mode === 'tiers' ? Math.min(total, U.num(s.insurance.amount)) : 0;
    const clientPart = U.round2(total - tp);
    const pays = OG.salePayments(s.id);
    const paid = U.round2(pays.filter(p => p.kind !== 'insurance').reduce((a, p) => a + U.num(p.amount), 0));
    const insPaid = U.round2(pays.filter(p => p.kind === 'insurance').reduce((a, p) => a + U.num(p.amount), 0));
    const rest = U.round2(Math.max(0, clientPart - paid));
    const rate = U.num(OG.db.settings.invoice.tvaRate);
    const ht = U.round2(total / (1 + rate / 100));
    return { subtotal, total, cost, margin: U.round2(total - cost), tp, clientPart, paid, insPaid, insRest: U.round2(Math.max(0, tp - insPaid)), rest, ht, tva: U.round2(total - ht), rate, overpaid: U.round2(Math.max(0, paid - clientPart)) };
  };
  OG.rxMaxPower = rx => {
    let m = 0, sgn = 0;
    for (const e of ['od', 'og']) { const x = (rx && rx[e]) || {}, sp = U.num(String(x.sph ?? '').replace(',', '.').replace('−', '-')), cy = U.num(String(x.cyl ?? '').replace(',', '.').replace('−', '-'));
      for (const p of [sp, sp + cy]) if (Math.abs(p) > m) { m = Math.abs(p); sgn = Math.sign(p); } }
    return m * (sgn || 1);
  };
  OG.indexFor = rx => {
    const L = Object.assign({ t1: 2, i1: '1.50', t2: 4, i2: '1.60', t3: 6, i3: '1.67', i4: '1.74' }, OG.db.settings.lensIndex || {});
    const p = Math.abs(OG.rxMaxPower(rx)); if (!p) return '';
    return p <= U.num(L.t1) ? L.i1 : p <= U.num(L.t2) ? L.i2 : p <= U.num(L.t3) ? L.i3 : L.i4;
  };
  OG.clientBalance = function (clientId) {
    let total = 0, paid = 0, rest = 0;
    for (const s of OG.realSales().filter(s => s.clientId === clientId)) { const c = OG.saleCalc(s); total += c.clientPart; paid += c.paid; rest += c.rest; }
    return { total: U.round2(total), paid: U.round2(paid), rest: U.round2(rest) };
  };

  // stock: apply(+1)/revert(-1) a sale's lines to the stock
  OG.applySaleStock = function (sale, sign, reason) {
    for (const it of sale.items || []) {
      if (!it.productId) continue;
      const p = OG.product(it.productId);
      if (!p || !OG.CATEGORIES[p.category] || !OG.CATEGORIES[p.category].stock) continue;
      const delta = -sign * U.num(it.qty) * OG.unitFactor(it, p);
      if (!delta) continue;
      p.qty = U.round2(U.num(p.qty) + delta);
      OG.db.moves.push({ id: U.uid('m'), productId: p.id, date: U.today(), qty: delta, reason: reason || (sign > 0 ? 'vente' : 'retour'), ref: sale.number, userId: OG.session ? OG.session.userId : null, at: U.nowISO() });
    }
  };
  OG.stockShortages = function (sale, previous) {
    const need = new Map();
    for (const it of sale.items || []) {
      if (!it.productId) continue;
      const p = OG.product(it.productId);
      if (!p || !OG.CATEGORIES[p.category] || !OG.CATEGORIES[p.category].stock) continue;
      need.set(p.id, (need.get(p.id) || 0) + U.num(it.qty) * OG.unitFactor(it, p));
    }
    if (previous && previous.stockApplied) for (const it of previous.items || []) {
      if (!it.productId || !need.has(it.productId)) continue;
      need.set(it.productId, need.get(it.productId) - U.num(it.qty) * OG.unitFactor(it, OG.product(it.productId)));
    }
    const out = [];
    for (const [pid, q] of need) { const p = OG.product(pid); if (q > 0 && U.num(p.qty) < q) out.push({ product: p, need: q, have: U.num(p.qty) }); }
    return out;
  };
  // Frames and sunglasses are single pieces: selling the last one is normal, not an alert (unless a minimum is set on the article).
  // A minimum of 0 = no alert. Lenses: one box by default; other articles: the default of the settings.
  OG.lowStockLimit = p => {
    const set = !(p.minQty === null || p.minQty === undefined || p.minQty === '');
    if (set) return Number(p.minQty) || 0;
    if (['monture', 'solaire'].includes(p.category)) return 0;
    return p.category === 'lentille' ? Math.max(1, Number(p.perBox) || 6) : Number(OG.db.settings.lowStockDefault ?? 1);
  };
  OG.isLowStock = p => { const lim = OG.lowStockLimit(p); return lim > 0 && p.active !== false && !p.deletedAt && OG.CATEGORIES[p.category] && OG.CATEGORIES[p.category].stock && U.num(p.qty) <= lim; };
  OG.productLabel = p => p ? [p.brand, p.ref, p.model, p.color].filter(Boolean).join(' ').trim() || 'Article' : '';
  OG.stockText = p => {
    if (!p) return '';
    if (p.category === 'lentille') { const per = Math.max(1, Number(p.perBox) || 6); return U.qty(Math.floor(U.num(p.qty) / per)) + ' boîte(s) · ' + U.qty(p.qty) + ' lentille(s)'; }
    return U.qty(p.qty);
  };

  // ---------------------------------------------------------------- reminders
  OG.lensDueList = function () {
    const days = OG.db.settings.reminders.lensDays;
    const latest = new Map();
    for (const s of OG.realSales()) {
      if (!(s.items || []).some(i => i.category === 'lentille')) continue;
      const prev = latest.get(s.clientId);
      if (!prev || s.date > prev.date) latest.set(s.clientId, s);
    }
    const out = [];
    const t = U.today();
    for (const s of latest.values()) {
      if (s.reminderDoneAt) continue;
      const kind = s.lensKind || 'mensuelle';
      const lensItems = s.items.filter(i => i.category === 'lentille');
      // coverage: number of lenses per eye bought × lens duration
      let lenses = 0;
      for (const it of lensItems) lenses += U.num(it.qty) * OG.unitFactor(it, OG.product(it.productId));
      const perEye = Math.max(1, Math.floor(lenses / 2));
      const cover = Math.max(1, (Number(days[kind]) || 30)) * (kind === 'annuelle' ? 1 : perEye);
      const due = U.addDays(s.date, Math.min(cover, 400) - 5);
      if (due <= t) out.push({ sale: s, client: OG.client(s.clientId), due, kind });
    }
    return out.sort((a, b) => a.due.localeCompare(b.due));
  };
  OG.controlDueList = function () {
    const months = Number(OG.db.settings.reminders.controlMonths) || 12;
    const last = new Map();
    for (const rx of OG.db.prescriptions) { const p = last.get(rx.clientId); if (!p || rx.date > p.date) last.set(rx.clientId, rx); }
    const t = U.today(), out = [];
    for (const rx of last.values()) {
      const c = OG.client(rx.clientId); if (!c || c.deletedAt) continue;
      const due = U.addMonths(rx.date, months);
      if (due <= t && !(c.controlDoneFor === rx.id)) out.push({ client: c, rx, due });
    }
    return out.sort((a, b) => a.due.localeCompare(b.due));
  };
  OG.birthdaysToday = function () {
    const md = U.today().slice(5);
    return OG.db.clients.filter(c => !c.deletedAt && c.birthDate && String(c.birthDate).slice(5) === md);
  };
  OG.lateOrders = function () {
    const t = U.today();
    return OG.activeSales().filter(s => ['commande', 'labo', 'recu'].includes(s.status) && ((s.promisedAt && s.promisedAt < t) || (s.lab && s.lab.expectedAt && s.lab.expectedAt < t && s.status !== 'recu')));
  };

  // ---------------------------------------------------------------- audit & permissions
  OG.session = null;
  // Counter mode ("mode comptoir"): the app opens without a code; selling is free,
  // but changing or deleting important things asks for the administrator's code.
  // Copy that works in the desktop app (system clipboard through the main process), with browser fallbacks
  OG.copyText = async function (text) {
    text = String(text == null ? '' : text).trim();
    try { if (window.optigestionDesktop && window.optigestionDesktop.copyText) { await window.optigestionDesktop.copyText(text); return true; } } catch (_) {}
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
    try { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (_) { return false; }
  };
  OG.UNLOCK_MINUTES = 5;
  OG.counterMode = () => !!(OG.session && OG.session.counter && !(OG.session.until > Date.now()));
  OG.log = function (action, entity, entityId, detail) {
    const u = OG.session ? OG.user(OG.session.userId) : null;
    const name = OG.counterMode() ? 'Comptoir' : (u ? u.name : '—');
    OG.db.audit.push({ id: U.uid('a'), at: U.nowISO(), userId: u && !OG.counterMode() ? u.id : null, userName: name, action, entity, entityId: entityId || '', detail: String(detail || '').slice(0, 400) });
    if (OG.db.audit.length > 20000) OG.db.audit.splice(0, OG.db.audit.length - 20000);
  };
  OG.ROLES = { owner: 'Administrateur', opticien: 'Opticien', seller: 'Vendeur', caissier: 'Caissier' };
  // Per-employee rights (Pro). Everyone may sell, take payments, edit clients, view stock and print.
  OG.PERMS = [
    ['rx.edit', 'Modifier / supprimer les ordonnances'],
    ['discount', 'Accorder des remises'],
    ['stock.edit', 'Gérer le stock (articles, réceptions, BL)'],
    ['suppliers', 'Fournisseurs & achats'],
    ['cash', 'Caisse & dépenses (clôture, suppression)'],
    ['reports', 'Rapports & chiffres du magasin'],
    ['costs', 'Voir les prix d’achat et les marges'],
    ['delete', 'Annuler / supprimer (ventes, paiements, clients)'],
    ['export', 'Exporter / importer des fichiers']
  ];
  OG.ROLE_PERMS = {
    opticien: ['rx.edit', 'discount', 'stock.edit', 'suppliers', 'reports'],
    seller: ['rx.edit', 'discount'],
    caissier: ['discount', 'cash']
  };
  OG.ROLE_MAXDISC = { opticien: 0, seller: 10, caissier: 5 };
  const BASE_PERMS = new Set(['sale.create', 'sale.edit', 'sale.status', 'payment.add', 'client.edit', 'stock.view', 'docs.print', 'reminders']);
  const COUNTER_PERMS = new Set(['sale.create', 'sale.status', 'payment.add', 'client.edit', 'stock.view', 'docs.print', 'reminders']);
  OG.userPerms = u => !u ? [] : u.role === 'owner' ? OG.PERMS.map(p => p[0]) : (Array.isArray(u.perms) && OG.pro() ? u.perms : (OG.ROLE_PERMS[u.role] || OG.ROLE_PERMS.seller));
  // Max discount in % for this user (0 = no limit). Only enforced in Pro.
  OG.userMaxDisc = u => !u || u.role === 'owner' || !OG.pro() ? 0 : (u.maxDisc != null && u.maxDisc !== '' ? Number(u.maxDisc) || 0 : (OG.ROLE_MAXDISC[u.role] != null ? OG.ROLE_MAXDISC[u.role] : 10));
  OG.employee = () => !!OG.session && !OG.counterMode() && !OG.session.counter && (OG.user(OG.session.userId) || {}).role !== 'owner';
  OG._grant = 0;
  OG.can = function (perm) {
    if (!OG.session) return false;
    if (OG._grant > 0) return true;
    if (OG._pageGrant && OG.route && OG.route.name === OG._pageGrant && !OG.counterMode()) return true;
    if (OG.counterMode()) return COUNTER_PERMS.has(perm);
    const u = OG.user(OG.session.userId);
    if (!u || u.active === false) return false;
    if (u.role === 'owner') return true;
    if (BASE_PERMS.has(perm)) return true;
    if (perm === 'owner.only') return false;
    return OG.userPerms(u).includes(perm);
  };
  // Buttons for protected actions stay visible (they ask for the code when clicked);
  // purchase prices, costs and margins stay hidden without the 'costs' right.
  OG.isOwner = () => !!OG.session;
  OG.isAdmin = () => OG.can('owner.only');
  OG.seeCosts = () => OG.can('costs');

  // ---------------------------------------------------------------- crypto (PIN)
  const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  OG.randomHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
  OG.hashSecret = async function (secret, saltHex) {
    const salt = new Uint8Array(saltHex.match(/.{2}/g).map(h => parseInt(h, 16)));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(secret)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 120000 }, key, 256);
    return hex(bits);
  };
  OG.recoveryCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.getRandomValues(new Uint8Array(12)); return Array.from(b, x => a[x % a.length]).join('').replace(/(.{4})(?=.)/g, '$1-'); };

  // ---------------------------------------------------------------- amount in words (French)
  const UN = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
  function below100(n) {
    if (n < 20) return UN[n];
    const d = Math.floor(n / 10), r = n % 10;
    if (d === 7 || d === 9) return TENS[d] + (d === 7 && r === 1 ? ' et ' : '-') + UN[10 + r];
    if (r === 0) return d === 8 ? 'quatre-vingts' : TENS[d];
    if (r === 1 && d !== 8) return TENS[d] + ' et un';
    return TENS[d] + '-' + UN[r];
  }
  function below1000(n) {
    const c = Math.floor(n / 100), r = n % 100;
    let s = '';
    if (c > 0) s = (c === 1 ? 'cent' : UN[c] + ' cent' + (r === 0 ? 's' : ''));
    if (r > 0) s += (s ? ' ' : '') + below100(r);
    return s;
  }
  OG.numberToWords = function (n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'zéro';
    const parts = [];
    const billions = Math.floor(n / 1e9), millions = Math.floor((n % 1e9) / 1e6), thousands = Math.floor((n % 1e6) / 1000), rest = n % 1000;
    if (billions) parts.push(below1000(billions) + ' milliard' + (billions > 1 ? 's' : ''));
    if (millions) parts.push(below1000(millions) + ' million' + (millions > 1 ? 's' : ''));
    if (thousands) parts.push(thousands === 1 ? 'mille' : below1000(thousands).replace(/(cent|vingt)s$/, '$1') + ' mille');
    if (rest) parts.push(below1000(rest));
    return parts.join(' ');
  };
  OG.amountInWords = function (amount) {
    amount = U.round2(amount);
    const dh = Math.floor(amount), cts = Math.round((amount - dh) * 100);
    let s = OG.numberToWords(dh) + ' dirham' + (dh > 1 ? 's' : '');
    if (cts) s += ' et ' + OG.numberToWords(cts) + ' centime' + (cts > 1 ? 's' : '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
})(window.OG);
