/* Données : un seul dictionnaire clé -> { u: date de modification, v: valeur }.
   v = null marque une suppression, pour qu'elle se propage aux autres appareils.
   Fusion : pour chaque clé, la modification la plus récente gagne.

   Clés : cfg:*  defi:wN  quest:DATE:id  plan:DATE  log:ID  drone:ID  batt:ID
          rep:ID  heat:ID  extra:ID  chk:liste:i */

const Store = (function () {
  'use strict';

  const KEY = 'fpv.data.v1';
  const DEF = { race: '2027-06-05', quad: '', t1: 14, t2: 20, circ: '', rates: '', angle: '' };
  const self = { onChange: null, state: { app: 'fpv-course', v: 1, items: {} }, saveError: false };

  /* ---------------- dates ---------------- */
  const pd = s => { const a = String(s).split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); };
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  const today = () => ymd(new Date());

  /* ---------------- persistance ---------------- */
  const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && ymd(pd(s)) === s;

  function valid(k, it) {
    // Les clés servent d'attributs HTML : une sauvegarde importée ne doit pas pouvoir en injecter.
    if (!/^[\w:.-]+$/.test(k)) return false;
    if (!it || typeof it !== 'object' || !Number.isFinite(it.u) || !('v' in it)) return false;
    if (it.v === null) return true;
    if (/^(log|drone|batt|rep|heat|plan|extra):/.test(k) && (typeof it.v !== 'object' || Array.isArray(it.v))) return false;
    if (/^(log|rep|heat|extra):/.test(k) && !isDate(it.v.date)) return false;
    if (k.startsWith('log:') && !Object.hasOwn(Program.TYPES, it.v.type)) return false;
    if (/^(drone|batt|rep|heat):/.test(k) && typeof it.v.name !== 'string') return false;
    if (/^(plan|extra):/.test(k) && !Object.hasOwn(Program.SESSIONS, it.v.id)) return false;
    if (k === 'cfg:race' && (!isDate(it.v) || it.v <= Program.START)) return false;
    return true;
  }

  function clean(o) {
    if (!o || o.app !== 'fpv-course' || !o.items || typeof o.items !== 'object') throw new Error('Ce fichier n’est pas une sauvegarde de l’app');
    const items = {};
    for (const k of Object.keys(o.items)) if (valid(k, o.items[k])) items[k] = { u: o.items[k].u, v: o.items[k].v };
    return { app: 'fpv-course', v: 1, items: items };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) self.state = clean(JSON.parse(raw));
    } catch (e) { /* illisible : on garde un état vide */ }
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(self.state)); self.saveError = false; }
    catch (e) { self.saveError = true; }
  }

  function mergeWith(remote) {
    const r = clean(remote), items = Object.assign({}, self.state.items);
    for (const k of Object.keys(r.items)) {
      const a = items[k], b = r.items[k];
      if (!a || b.u > a.u || (b.u === a.u && JSON.stringify(b.v) > JSON.stringify(a.v))) items[k] = b;
    }
    return { app: 'fpv-course', v: 1, items: items };
  }

  function applyState(s) { self.state = clean(s); persist(); }

  /* ---------------- lecture / écriture ---------------- */
  function get(k) { const it = self.state.items[k]; return it ? it.v : null; }

  function set(k, v) {
    const old = self.state.items[k];
    if (!old && v === null) return;
    self.state.items[k] = { u: Math.max(Date.now(), old ? old.u + 1 : 0), v: v };
    persist();
    if (self.onChange) self.onChange();
  }

  function list(prefix) {
    return Object.keys(self.state.items).filter(k => k.startsWith(prefix + ':') && self.state.items[k].v !== null)
      .map(k => Object.assign({}, self.state.items[k].v, { key: k }));
  }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const cfg = k => { const v = get('cfg:' + k); return v === null ? DEF[k] : v; };
  const logs = () => list('log').sort((a, b) => (a.date + (a.at || '')).localeCompare(b.date + (b.at || '')));

  function reset() { // les suppressions sont datées : la remise à zéro se propage aussi
    for (const k of Object.keys(self.state.items)) self.state.items[k] = { u: Math.max(Date.now(), self.state.items[k].u + 1), v: null };
    persist();
    if (self.onChange) self.onChange();
  }

  /* ---------------- programme ---------------- */
  const weekOf = date => Math.floor(diff(Program.START, date) / 7) + 1;
  const total = () => Math.max(4, weekOf(cfg('race')));
  const weekStart = w => addDays(Program.START, (w - 1) * 7);
  const dow = date => (pd(date).getDay() + 6) % 7;

  function phaseOf(w) {
    const T = total();
    if (w > T - 3) return 3;
    if (w > T - 10) return 2;
    return w <= 6 ? 0 : 1;
  }

  function defiOf(w) {
    const T = total(), n = Program.DEFIS.length;
    if (w >= T) return n - 1;
    if (w > T - 3) return n - 1 - (T - w);
    return Math.min(w - 1, n - 4);
  }

  /* Séance prévue par le programme, sans les changements du pilote. */
  function baseSlot(date) {
    const w = weekOf(date), d = dow(date), k = diff(cfg('race'), date);
    if (k === 0) return 'race';
    if (k === -1) return 'eve';
    if (k > 0) return 'after';
    if (w < 1) return 'rest';
    if (d === 5 && (w === +cfg('t1') || w === +cfg('t2'))) return 'test';
    return Program.WEEK[phaseOf(w)][d];
  }

  const locked = date => diff(cfg('race'), date) >= -1; // veille et jour J ne bougent pas

  function slot(date) {
    const o = locked(date) ? null : get('plan:' + date);
    const id = o ? o.id : baseSlot(date);
    return Object.assign({ id: id, changed: !!o, short: !!(o && o.short) }, Program.SESSIONS[id]);
  }

  function setPlan(date, id, short) {
    set('plan:' + date, id === baseSlot(date) && !short ? null : { id: id, short: !!short });
  }

  function swap(a, b) {
    const x = slot(a), y = slot(b);
    setPlan(a, y.id, y.short); setPlan(b, x.id, x.short);
  }

  /* Étapes prêtes à afficher : version courte et objectifs de la semaine appliqués. */
  function steps(id, date, short) {
    const w = Math.max(1, weekOf(date)), p = /^p(\d)/.exec(id);
    let k = 0;
    if (p) { let f = 1; while (f < w && phaseOf(f) !== +p[1]) f++; k = Math.max(0, w - f); }
    const val = s => s.tgt ? (short && s.shortTgt) || s.tgt[Math.min(k, s.tgt.length - 1)] : 0;
    return Program.SESSIONS[id].steps.filter(s => !short || s.s).map(s => {
      const t = val(s);
      return Object.assign({}, s, { min: short ? s.s : s.m, target: t, d: s.d.map(x => x.replace('{tgt}', t)) });
    });
  }

  function goal(id, date, short) {
    const st = steps(id, date, short).find(s => s.target);
    return Program.SESSIONS[id].goal.replace('{tgt}', st ? st.target : 3);
  }

  const minutes = (id, date, short) => steps(id, date, short).reduce((a, s) => a + s.min, 0);

  /* Vols dehors ajoutés en plus du programme. Le journal les relie par log.extra
     (clé du vol, ou 'x' s'il n'était pas planifié) : ils ne valident pas la séance du jour. */
  function extras(date) {
    const L = list('log');
    return list('extra').filter(x => !date || x.date === date).map(x => Object.assign(x, { done: L.some(e => e.extra === x.key) }));
  }

  /* Une semaine est franchie avec 4 jours d'entraînement, ou tous ceux prévus s'il y en a moins. */
  function week(w) {
    const st = weekStart(w), days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(st, i));
    const L = list('log'), done = new Set(L.map(e => e.date)), main = new Set(L.filter(e => !e.extra).map(e => e.date));
    const planned = days.filter(d => slot(d).t !== 'rest').length;
    const n = days.filter(d => done.has(d)).length, need = Math.max(1, Math.min(4, planned));
    return { w: w, days: days, planned: planned, done: n, need: need, passed: n >= need, doneSet: main };
  }

  /* ---------------- quêtes ---------------- */
  function quests(date) {
    const t = slot(date).t, pool = Object.keys(Program.QUESTS).filter(id => id !== 'first' && Program.QUESTS[id].on.includes(t));
    const n = Math.max(0, diff(Program.START, date)), out = t === 'rest' ? [] : ['first'];
    for (let i = 0; out.length < 3 && i < pool.length; i++) {
      const id = pool[(n * 2 + i) % pool.length];
      if (!out.includes(id)) out.push(id);
    }
    return out.map(id => Object.assign({ id: id, done: !!get('quest:' + date + ':' + id) }, Program.QUESTS[id]));
  }

  /* Aligne les quêtes automatiques sur le journal de ce jour. */
  function checkQuests(date) {
    const l = list('log').filter(e => e.date === date);
    for (const id of Object.keys(Program.QUESTS)) {
      const q = Program.QUESTS[id], k = 'quest:' + date + ':' + id;
      if (!q.auto) continue;
      const ok = l.length > 0 && q.auto(l);
      if (!ok && get(k)) set(k, null);
      else if (ok && !get(k) && quests(date).some(x => x.id === id)) set(k, true);
    }
  }

  /* ---------------- statistiques ---------------- */
  const circKey = e => (e.circ || '').trim().toLowerCase();

  function logXP(e) {
    return 20 + Math.floor((+e.min || 0) / 5) + (e.type === 'out' ? 30 : 0) + (e.type === 'test' || e.type === 'race' ? 100 : 0);
  }

  function stats() {
    const L = logs(), best = {}, prKeys = new Set();
    const s = { n: L.length, simMin: 0, min: 0, out: 0, tests: 0, maxRun: 0, metro: false, prs: 0, xp: 0, reg: null, best: best, prKeys: prKeys };
    s.defis = list('defi').length;
    s.quests = list('quest').length;
    for (const e of L) {
      const m = +e.min || 0, b = +e.best, b3 = +e.best3, c = circKey(e);
      s.xp += logXP(e); s.min += m;
      if (e.type === 'sim') s.simMin += m;
      if (e.type === 'out') s.out++;
      if (e.type === 'test' || e.type === 'race') s.tests++;
      s.maxRun = Math.max(s.maxRun, +e.run || 0);
      if (b && b3) { s.reg = Math.max(0, (b3 / 3 / b - 1) * 100); if (b3 / 3 <= b * 1.05) s.metro = true; }
      if (c && b) {
        if (best[c] != null && b < best[c]) { s.prs++; s.xp += 25; prKeys.add(e.key); }
        if (best[c] == null || b < best[c]) best[c] = b;
      }
    }
    s.xp += s.defis * 50 + s.quests * 10;
    const ds = [...new Set(L.map(e => e.date))].sort();
    let run = 0; s.longest = 0;
    for (let i = 0; i < ds.length; i++) {
      const g = i ? diff(ds[i - 1], ds[i]) : 9;
      run = g <= 2 ? run + g : 1; // un jour de repos ne casse pas la série
      s.longest = Math.max(s.longest, run);
    }
    s.streak = ds.length && diff(ds[ds.length - 1], today()) <= 2 ? run : 0;
    s.gates = 0;
    for (let w = 1, T = total(); w <= T; w++) if (week(w).passed) s.gates++;
    s.rank = 0;
    Program.RANKS.forEach((r, i) => { if (s.xp >= r[0]) s.rank = i; });
    s.badges = Program.BADGES.map(b => ({ h: b[0], d: b[1], val: Math.min(b[2](s), b[3]), max: b[3], on: b[2](s) >= b[3] }));
    return s;
  }

  /* Résume les compteurs d'une séance guidée pour préremplir le bilan.
     ev : liste d'étapes, chacune une liste de { k: 'o' | 'x', t: secondes }. */
  function summarize(ev, cnts) {
    const r = { run: 0, crash: 0, best: 0, best3: 0, heats: 0, heatsOk: 0, laps: 0, counted: false };
    ev.forEach((l, i) => {
      const c = cnts[i];
      let run = 0, last = [];
      for (const e of l || []) {
        if (c === 'laps' || c === 'time' || c === 'heats') r.counted = true;
        if (c === 'heats') { r.heats++; if (e.k === 'o') r.heatsOk++; else r.crash++; continue; }
        if (c === 'reps') continue;
        if (e.k === 'x') { r.crash++; run = 0; last = []; continue; }
        r.laps++; run++; r.run = Math.max(r.run, run);
        if (e.t) {
          if (!r.best || e.t < r.best) r.best = e.t;
          last = last.concat(e.t).slice(-3);
          if (last.length === 3) { const t = last[0] + last[1] + last[2]; if (!r.best3 || t < r.best3) r.best3 = t; }
        } else last = [];
      }
    });
    r.best3 = Math.round(r.best3 * 100) / 100;
    return r;
  }

  load();
  return Object.assign(self, { pd, ymd, addDays, diff, today, isDate, persist, mergeWith, applyState, clean, get, set, list, uid, cfg, logs, reset,
    weekOf, total, weekStart, dow, phaseOf, defiOf, baseSlot, locked, slot, setPlan, swap, steps, goal, minutes, week, extras,
    quests, checkQuests, logXP, stats, summarize, circKey,
    exportJSON: pretty => JSON.stringify(self.state, null, pretty ? 2 : 0) });
})();
