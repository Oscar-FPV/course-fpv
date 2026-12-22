/* Interface : onglets, page du jour, séance guidée, fenêtres. */
(function () {
  'use strict';

  const P = Program, S = Store;
  const $ = s => document.querySelector(s);
  const view = $('#view'), sheet = $('#sheet');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const pl = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
  const fmt = (d, o) => S.pd(d).toLocaleDateString('fr-FR', o);
  const dLong = d => cap(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }));
  const dShort = d => fmt(d, { day: 'numeric', month: 'short' });
  const dur = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const num = (n, k) => Number(n).toFixed(k).replace('.', ',');
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  /* « 54,98 » ou « 1:02,3 » -> secondes. NaN si illisible, 0 si vide. */
  function parseT(s) {
    s = String(s || '').trim().replace(',', '.');
    if (!s) return 0;
    const m = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(s);
    return m ? Math.round(((+m[1] || 0) * 60 + +m[2]) * 100) / 100 : NaN;
  }
  const lap = t => !t ? '' : t >= 60 ? Math.floor(t / 60) + ':' + num(t % 60, 2).padStart(5, '0') : num(t, 2) + ' s';

  const ARCH = 'M6 40V19a16 16 0 0 1 32 0v21h-8V19a8 8 0 0 0-16 0v21z';
  const ICON = {
    jour: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2M12 1v3M12 20v3M1 12h3M20 12h3"/>',
    programme: '<path d="M5 21V10a4 4 0 0 1 8 0v11M13 14a3 3 0 0 1 6 0v7M2 21h20"/>',
    progres: '<path d="M3 20h18M5 16l5-6 4 3 6-8"/>',
    journal: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/>',
    fiches: '<path d="M4 18C4 8 20 16 20 6M17 6h6M20 3v6"/><circle cx="4" cy="19" r="2"/>',
    materiel: '<path d="M9 9l6 6M15 9l-6 6"/><circle cx="6" cy="6" r="3.5"/><circle cx="18" cy="6" r="3.5"/><circle cx="6" cy="18" r="3.5"/><circle cx="18" cy="18" r="3.5"/>',
    course: '<path d="M5 22V3h14l-3 5 3 5H5"/>',
    reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    plus: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };
  const TABS = [['jour', 'Aujourd’hui'], ['programme', 'Programme'], ['progres', 'Progrès'], ['journal', 'Journal'],
    ['fiches', 'Fiches'], ['materiel', 'Matériel'], ['course', 'Jour J'], ['reglages', 'Réglages']];
  const ico = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';

  const ui = { week: 0, gear: 'listes', ftype: '', fcirc: '', chart: '' };
  let breathTimer = null, keepSheet = false;

  /* ---------------- routage ---------------- */
  const route = () => { const a = location.hash.replace(/^#\/?/, '').split('/'); return { n: VIEWS[a[0]] ? a[0] : 'jour', a: a[1] || '' }; };

  function render(top) {
    const r = route();
    stopBreath();
    const f = document.activeElement, sig = !top && f && view.contains(f) && f.dataset.act ? ['act', 'v', 'id', 'k', 'w', 'key', 'date'].filter(k => k in f.dataset).map(k => '[data-' + k + '="' + CSS.escape(f.dataset[k]) + '"]').join('') : '';
    document.body.classList.toggle('running', r.n === 'seance' && !!run);
    view.innerHTML = VIEWS[r.n](r.a);
    nbsp(view);
    const main4 = ['jour', 'programme', 'progres', 'journal'];
    $('#nav').innerHTML = '<div class="brand">Course FPV</div>' + TABS.map((t, i) =>
      '<a class="nav-a' + (i > 3 ? ' deep' : '') + '" href="#/' + t[0] + '"' + (r.n === t[0] ? ' aria-current="page"' : '') + '>' + ico(t[0]) + '<span>' + (t[0] === 'jour' ? 'Aujourd’hui' : t[1]) + '</span></a>').join('') +
      '<a class="nav-a more" href="#/plus"' + (!main4.includes(r.n) ? ' aria-current="page"' : '') + '>' + ico('plus') + '<span>Plus</span></a>';
    const t = TABS.find(x => x[0] === r.n);
    document.title = (t ? t[1] + ' · ' : '') + 'Course FPV';
    if (r.n === 'progres') bindChart();
    if (sig) { const e = view.querySelector(sig); if (e) e.focus({ preventScroll: true }); }
    if (top) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
  }
  const go = h => { if (location.hash === h) render(true); else location.hash = h; };

  /* Espaces insécables du français, sur le texte affiché seulement (jamais dans les champs). */
  function nbsp(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, t = n.data;
      if (n.parentNode.closest('textarea,select')) continue;
      const v = t.replace(/ ([»:;?!%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=(?:min|h|s|j|km\/h|XP|m)\b)/g, '$1\u00a0');
      if (v !== t) n.data = v;
    }
  }

  /* ---------------- éléments communs ---------------- */
  function chk(on, text, act, data, xp, dis) {
    return '<label class="chk' + (on ? ' on' : '') + '"><input type="checkbox"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + ' data-act="' + act + '" ' + data + '><span class="t">' + text + '</span>' + (xp ? '<span class="xp">+' + xp + ' XP</span>' : '') + '</label>';
  }
  const defiBox = w => '<div class="hd"><h2>Défi de la semaine</h2></div>' + chk(!!S.get('defi:w' + w), esc(P.DEFIS[S.defiOf(w)]), 'defi', 'data-w="' + w + '"', 50);
  const bar = p => '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, p)).toFixed(1) + '%"></i></div>';
  const seg = (act, cur, opts) => '<div class="seg" role="group">' + opts.map(o => '<button type="button" data-act="' + act + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === cur) + '">' + o[1] + '</button>').join('') + '</div>';
  const opts = (l, cur) => l.map(o => { const v = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(v[0]) + '"' + (String(v[0]) === String(cur) ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; }).join('');

  function rankBar(s) {
    const a = P.RANKS[s.rank], b = P.RANKS[s.rank + 1];
    return { name: a[1], pct: b ? (s.xp - a[0]) / (b[0] - a[0]) * 100 : 100, next: b ? (b[0] - s.xp) + ' XP avant « ' + b[1] + ' »' : 'Rang maximal' };
  }

  /* ---------------- vols dehors ajoutés ---------------- */
  const exDots = d => { const l = S.extras(d); return l.length ? '<span class="dot plus k-out' + (l.every(x => x.done) ? ' done' : '') + '"></span>' : ''; };

  function extraCard(x) {
    const s = P.SESSIONS[x.id], today = S.today();
    return '<section class="extra"><p class="sm mute">En plus du programme</p><h2>' + esc(s.h) + '</h2><p class="kind k-out">Dehors · ' + dur(S.minutes(x.id, x.date)) + '</p>' +
      (x.done ? '<p>Vol noté.</p>' : '<p>' + esc(S.goal(x.id, x.date)) + '</p><p class="sm mute" style="margin-top:6px">À emporter : ' + esc(s.gear.join(', ')) + '</p><div class="acts" style="margin-top:12px">' +
      (x.date < today ? '<button class="btn go" data-act="exlog" data-key="' + x.key + '">Noter ce vol</button>' : run ? '' : '<button class="btn go" data-act="exstart" data-key="' + x.key + '">' + (x.date === today ? 'Démarrer ce vol' : 'Voler maintenant') + '</button>') +
      '<button class="btn ghost" data-act="extra" data-key="' + x.key + '">Changer la date ou retirer</button></div>') + '</section>';
  }

  function openExtra(key, date) {
    const v = key ? S.get(key) : { date: date && date > S.today() ? date : S.today(), id: 'p' + S.phaseOf(Math.max(1, S.weekOf(S.today()))) + 'd5' };
    if (!v) return;
    open(key ? 'Modifier le vol dehors' : 'Ajouter un vol dehors', '<form class="f" data-form="extra" data-key="' + (key || '') + '" novalidate><p class="w mute">Il s’ajoute à ta semaine, sans toucher aux séances prévues.</p>' +
      '<label class="w">Séance<select name="id">' + opts(P.OUTS.map(i => [i, P.SESSIONS[i].h + ' · ' + dur(S.minutes(i, v.date))]), v.id) + '</select></label>' +
      '<label class="w">Date<input type="date" name="date" value="' + esc(v.date) + '"></label><p class="err w" role="alert"></p>' +
      (key ? '<button class="btn go w">Enregistrer</button><button type="button" class="btn ghost bad w" data-act="del" data-key="' + key + '">Retirer ce vol</button>' :
        (run ? '' : '<button type="button" class="btn go w" data-act="exnow">Démarrer maintenant</button>') + '<button class="btn w">Planifier à cette date</button><button type="button" class="btn ghost w" data-act="exdone">Déjà volé, je note</button>') + '</form>');
  }

  /* ---------------- page du jour ---------------- */
  function viewDay(arg) {
    const today = S.today(), date = S.isDate(arg) ? arg : today, isToday = date === today;
    const w = S.weekOf(date), T = S.total(), s = S.stats(), rk = rankBar(s), left = S.diff(today, S.cfg('race'));
    const sl = S.slot(date), mine = S.logs().filter(e => e.date === date), main = mine.some(e => !e.extra), exs = S.extras(date), wk = S.week(w);
    const ph = P.PHASES[S.phaseOf(Math.min(Math.max(w, 1), T))];

    let h = '<header class="osd"><div><div class="j">' + (left > 0 ? 'J−' + left : left === 0 ? 'Jour J' : 'Terminé') + '</div><div class="sm mute">' + (left > 0 ? 'avant la course' : 'course du ' + dShort(S.cfg('race'))) + '</div></div>' +
      '<div class="rk">' + rk.name + '<div class="sm mute" style="font-weight:400">' + rk.next + '</div></div>' + bar(rk.pct) + '</header>';

    h += '<nav class="strip" aria-label="Jours de la semaine">' + wk.days.map(d => {
      const x = S.slot(d), dn = wk.doneSet.has(d), ex = exDots(d);
      return '<a href="#/jour' + (d === today ? '' : '/' + d) + '" class="' + (d === today ? 'today ' : '') + (d === date ? 'sel' : '') + '"' + (d === date ? ' aria-current="date"' : '') + ' aria-label="' + esc(dLong(d) + ', ' + x.h + (dn ? ', fait' : '') + (ex ? ', vol dehors ajouté' : '')) + '">' +
        fmt(d, { weekday: 'short' }).replace('.', '') + '<b>' + S.pd(d).getDate() + '</b><span class="dot k-' + x.t + (dn ? ' done' : '') + '"></span>' + ex + '</a>';
    }).join('') + '</nav>';

    const mins = S.minutes(sl.id, date, sl.short), st = S.steps(sl.id, date, sl.short);
    h += '<div class="cols"><div>';
    h += '<p class="mute">' + (isToday ? 'Aujourd’hui, ' + dLong(date).toLowerCase() : dLong(date)) + '</p><h1>' + esc(sl.h) + '</h1>' +
      '<p class="kind k-' + sl.t + '" style="margin-top:6px">' + P.TYPES[sl.t] + (mins ? ' · ' + dur(mins) : '') + '</p>' +
      (sl.changed && sl.id !== S.baseSlot(date) ? '<p class="sm mute">Séance modifiée. Prévu au départ : ' + esc(P.SESSIONS[S.baseSlot(date)].h) + '.</p>' : '') +
      '<p class="why">' + esc(sl.why) + '</p>';

    if (mine.length) {
      h += '<div class="done-box"><h2>' + (mine.length > 1 ? mine.length + ' séances notées' : 'Séance notée') + '</h2>' + mine.map(e => logItem(e, s)).join('') +
        (isToday ? '<p class="sm mute" style="margin-top:10px">Demain : ' + esc(S.slot(S.addDays(date, 1)).h.toLowerCase()) + '.</p>' : '') + '</div>';
    }
    h += '<div class="goal"><b>Objectif</b>' + esc(S.goal(sl.id, date, sl.short)) + '</div>';

    if (run) h += '<div class="cta"><a class="btn go" href="#/seance">Reprendre la séance en cours</a></div>';
    else if (st.length && date >= today && !(main && isToday)) h += '<div class="cta"><button class="btn go" data-act="start" data-id="' + sl.id + '" data-date="' + date + '" data-short="' + (sl.short ? 1 : '') + '">' + (isToday ? 'Démarrer la séance' : 'Faire cette séance maintenant') + '</button></div>';
    const canEdit = !S.locked(date) && w >= 1, hasShort = st.length && sl.id !== 'test' && !S.locked(date);
    h += '<div class="acts">' + (hasShort ? seg('len', sl.short ? '1' : '0', [['0', 'Complète'], ['1', 'Courte · ' + dur(S.minutes(sl.id, date, true))]]).replace('role="group"', 'role="group" aria-label="Durée" data-date="' + date + '"') : '') +
      (canEdit ? '<button class="btn ghost" data-act="change" data-date="' + date + '">Déplacer ou remplacer</button>' : '') + '<button class="btn ghost" data-act="extra" data-date="' + date + '">Ajouter un vol dehors</button></div>' + exs.map(extraCard).join('');

    if (st.length) {
      if (sl.gear) h += '<section><h2>À emporter</h2><ul class="gear" style="margin-top:8px">' + sl.gear.map(g => '<li>' + esc(g) + '</li>').join('') + '</ul><a class="link" href="#/materiel">Ouvrir la liste complète</a></section>';
      h += '<section><h2>Déroulé</h2><div class="len" aria-hidden="true">' + st.map(x => '<i class="' + (x.cnt ? 'w' : '') + '" style="flex:' + x.min + '"></i>').join('') + '</div>' +
        '<p class="sm mute">En bleu, les étapes où tu comptes tes résultats.</p><ol class="steps">' + st.map(x =>
        '<li><div class="m">' + x.min + '<small>min</small></div><div><h3>' + esc(x.n) + '</h3>' + consignes(x) + '</div></li>').join('') + '</ol></section>';
    }
    if (date <= today) h += '<button class="link" data-act="log" data-date="' + date + '" data-t="' + sl.t + '" data-m="' + (mins || 30) + '">' + (mine.length ? 'Noter une autre séance' : sl.t === 'rest' ? 'J’ai volé quand même, noter' : 'Noter sans passer par le guide') + '</button>';
    h += '</div><aside>';

    if (w >= 1) {
      const q = S.quests(date);
      h += '<section><div class="hd"><h2>Quêtes du jour</h2><span class="mono mute">' + q.filter(x => x.done).length + '/' + q.length + '</span></div>' +
        q.map(x => x.sheet && !x.done ? '<a class="chk" href="#/fiches"><input type="checkbox" disabled tabindex="-1" aria-hidden="true"><span class="t">' + esc(x.h) + '</span><span class="xp">+10 XP</span></a>'
          : chk(x.done, esc(x.h) + (x.auto ? '<br><span class="sm mute">Se valide avec le journal</span>' : ''), 'quest', 'data-date="' + date + '" data-id="' + x.id + '"', 10, !!(x.auto || x.sheet) || date > today)).join('') + '</section>';
      if (w <= T) h += '<section>' + defiBox(w) + '</section><section><div class="hd"><h2>Porte ' + w + ' sur ' + T + '</h2><span class="mono mute">' + Math.min(wk.done, wk.need) + '/' + wk.need + '</span></div>' + bar(wk.done / wk.need * 100) +
        '<p class="sm mute" style="margin-top:8px">' + (wk.passed ? 'Porte franchie cette semaine.' : 'Encore ' + pl(wk.need - wk.done, 'jour') + ' d’entraînement pour franchir la porte.') + ' Phase ' + ph.n.toLowerCase() + ' : ' + ph.g.charAt(0).toLowerCase() + ph.g.slice(1) + '</p></section>';
    }
    return h + '</aside></div>';
  }

  function consignes(x) {
    return '<ul class="do">' + x.d.map(d => '<li>' + esc(d) + '</li>').join('') + '</ul>' + (x.tip ? '<p class="tip">' + esc(x.tip) + '</p>' : '') +
      (x.ex ? '<button class="link" data-act="fiche" data-id="' + x.ex + '">Fiche : ' + esc(P.SHEETS[x.ex].h) + '</button>' : '');
  }

  function logItem(e, s) {
    const a = [e.min ? dur(+e.min) : '', e.circ, +e.best ? 'meilleur ' + lap(+e.best) : '', +e.run ? pl(+e.run, 'tour') + ' sans crash' : '', e.crash !== '' && e.crash != null ? pl(+e.crash, 'crash') : ''].filter(Boolean).join(' · ');
    return '<button class="item" data-act="edit" data-key="' + esc(e.key) + '"><span class="d"><b>' + S.pd(e.date).getDate() + '</b>' + fmt(e.date, { month: 'short' }) + '</span><span class="grow"><b class="k-' + e.type + '">' + esc(e.h || P.TYPES[e.type] || '') + (s && s.prKeys.has(e.key) ? ' · record' : '') + '</b><small>' + esc(a) + (e.note ? '<br>' + esc(e.note) : '') + '</small></span></button>';
  }

  /* ---------------- programme ---------------- */
  function viewProgram() {
    const T = S.total(), cur = Math.min(Math.max(S.weekOf(S.today()), 1), T);
    if (!ui.week) ui.week = cur;
    const w = ui.week = Math.min(Math.max(ui.week, 1), T), wk = S.week(w), st = S.stats();
    let h = '<h1>Ton parcours</h1><p class="mute" style="margin-top:6px">' + pl(st.gates, 'porte') + (st.gates > 1 ? ' franchies' : ' franchie') + ' sur ' + T + '. Quatre jours d’entraînement dans la semaine et tu passes à travers.</p>' + map(T, cur, w);
    h += '<div class="cols block"><div><div class="row"><div class="grow"><h2>Semaine ' + w + ' · ' + P.PHASES[S.phaseOf(w)].n + '</h2><p class="sm mute">' + dShort(wk.days[0]) + ' au ' + dShort(wk.days[6]) + '</p></div>' +
      '<button class="btn" data-act="wk" data-v="' + (w - 1) + '" aria-label="Semaine précédente"' + (w < 2 ? ' disabled' : '') + '>‹</button><button class="btn" data-act="wk" data-v="' + (w + 1) + '" aria-label="Semaine suivante"' + (w >= T ? ' disabled' : '') + '>›</button></div>';
    h += '<div style="margin-top:8px">' + wk.days.map(d => {
      const x = S.slot(d), m = S.minutes(x.id, d, x.short), dn = wk.doneSet.has(d);
      return '<a class="item' + (d === S.today() ? ' now' : '') + '" href="#/jour' + (d === S.today() ? '' : '/' + d) + '"><span class="d">' + fmt(d, { weekday: 'short' }) + '<b>' + S.pd(d).getDate() + '</b></span><span class="grow"><b>' + esc(x.h) + '</b><small><span class="k-' + x.t + '">' + P.TYPES[x.t] + '</span>' + (m ? ' · ' + dur(m) : '') + (x.short ? ' · courte' : '') + (x.changed ? ' · modifiée' : '') + '</small></span><span class="dot k-' + x.t + (dn ? ' done' : '') + '" role="img" aria-label="' + (dn ? 'Fait' : 'À faire') + '"></span></a>' + S.extras(d).map(e => '<a class="item sub" href="#/jour' + (d === S.today() ? '' : '/' + d) + '"><span class="d">+</span><span class="grow"><b>' + esc(P.SESSIONS[e.id].h) + '</b><small><span class="k-out">Dehors</span> · en plus du programme</small></span><span class="dot k-out' + (e.done ? ' done' : '') + '" role="img" aria-label="' + (e.done ? 'Fait' : 'À faire') + '"></span></a>').join('');
    }).join('') + '</div>';
    h += '<button class="btn wide" style="margin-top:14px" data-act="extra" data-date="' + wk.days[0] + '">Ajouter un vol dehors</button>';
    if (wk.days.some(d => S.get('plan:' + d))) h += '<button class="link" data-act="unplan" data-w="' + w + '">Rétablir le programme d’origine de la semaine</button>';
    h += '</div><aside><section>' + defiBox(w) + '</section><section><h2>Les 4 phases</h2><dl class="time" style="margin-top:6px">' + P.PHASES.map(p => '<dt>' + p.n + '</dt><dd>' + p.g + '</dd>').join('') + '</dl></section></aside></div>';
    return h;
  }

  function map(T, cur, sel) {
    const W = Math.max(280, view.clientWidth - parseFloat(getComputedStyle(view).paddingLeft) * 2 || 340);
    const cols = W < 480 ? 5 : W < 760 ? 7 : 8, rows = Math.ceil(T / cols), rh = 104, pad = 34, H = rows * rh + 6;
    const gx = (W - pad * 2) / (cols - 1), pos = i => { const r = Math.floor(i / cols), c = i % cols; return [pad + (r % 2 ? cols - 1 - c : c) * gx, r * rh + 74]; };
    const path = n => { // jusqu'à la porte n incluse
      let d = 'M' + pos(0).join(' ');
      for (let i = 1; i < n; i++) {
        const a = pos(i - 1), b = pos(i);
        d += a[1] === b[1] ? 'L' + b.join(' ') : 'C' + (a[0] + (a[0] > W / 2 ? 34 : -34)) + ' ' + a[1] + ' ' + (b[0] + (b[0] > W / 2 ? 34 : -34)) + ' ' + b[1] + ' ' + b.join(' ');
      }
      return d;
    };
    let h = '<div class="map" style="height:' + H + 'px"><svg class="road" aria-hidden="true" fill="none" stroke-linecap="round"><path d="' + path(T) + '" stroke="var(--line)" stroke-width="3" stroke-dasharray="1 8"/><path d="' + path(cur) + '" stroke="var(--acc)" stroke-width="3"/></svg>', ph = -1;
    for (let i = 0; i < T; i++) {
      const w = i + 1, k = S.week(w), p = pos(i), c = k.passed ? 'ok' : w < cur ? 'miss' : '';
      if (S.phaseOf(w) !== ph) { ph = S.phaseOf(w); const right = p[0] > W - 90; h += '<span class="phl" style="left:' + p[0] + 'px;top:' + p[1] + 'px' + (right ? ';transform:translate(calc(-100% + 26px),-68px)' : '') + '">' + P.PHASES[ph].n + '</span>'; }
      h += '<button class="gate ' + c + (w === cur ? ' cur' : '') + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px" data-act="wk" data-v="' + w + '" aria-pressed="' + (w === sel) + '" aria-label="Semaine ' + w + (k.passed ? ', franchie' : ', ' + k.done + ' sur ' + k.need) + (w === cur ? ', en cours' : '') + '"><svg viewBox="0 0 44 42" aria-hidden="true"><path d="' + ARCH + '"/>' +
        (w === cur ? '<g class="drone"><path d="M11 20l22 12M33 20l-22 12" style="stroke:var(--ink);stroke-width:3"/><g fill="var(--ink)" stroke="var(--bg)" stroke-width="1.5"><circle cx="11" cy="20" r="5"/><circle cx="33" cy="20" r="5"/><circle cx="11" cy="32" r="5"/><circle cx="33" cy="32" r="5"/></g></g>' : '') + '</svg><span>' + (w === T ? 'Course' : w) + '</span></button>';
    }
    return h + '</div>';
  }

  /* ---------------- progrès ---------------- */
  function viewProgress() {
    const s = S.stats(), rk = rankBar(s);
    const circs = [...new Map(S.logs().filter(e => +e.best && e.circ).map(e => [S.circKey(e), e.circ])).entries()];
    if (!circs.some(c => c[0] === ui.chart)) ui.chart = circs.length ? circs[circs.length - 1][0] : '';
    let h = '<h1>Ta progression</h1><section style="margin-top:18px"><div class="hd"><h2>' + rk.name + '</h2><span class="mono">' + s.xp + ' XP</span></div>' + bar(rk.pct) + '<p class="sm mute" style="margin-top:6px">' + rk.next + '</p></section>';
    h += '<div class="kpis">' + [
      [s.reg == null ? '–' : num(s.reg, 1) + '<small> %</small>', 'd’écart entre ton meilleur tour et tes 3 meilleurs d’affilée. Vise moins de 5 %.'],
      [s.maxRun, 'tours d’affilée sans crash, ton record'],
      [num(s.simMin / 60, 1) + '<small> h</small>', 'de simulateur, et ' + pl(s.out, 'sortie') + ' dehors'],
      [s.streak + '<small> j</small>', 'de série en cours, record ' + s.longest + ' j']
    ].map(k => '<div class="kpi"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>').join('') + '</div>';
    h += '<div class="two block"><section><div class="hd"><h2>Chronos</h2>' + (circs.length ? '<select data-ch="chart" aria-label="Circuit" style="width:auto;max-width:60%;margin:0">' + opts(circs, ui.chart) + '</select>' : '') + '</div>' + chart() + '</section>' +
      '<section><div class="hd"><h2>Volume par semaine</h2></div>' + volume() + '</section></div>';
    h += '<section><div class="hd"><h2>Badges</h2><span class="mono mute">' + s.badges.filter(b => b.on).length + '/' + s.badges.length + '</span></div><div class="badges">' + s.badges.map(b =>
      '<div class="badge' + (b.on ? ' on' : '') + '"><svg viewBox="0 0 44 42" aria-hidden="true"><path d="' + ARCH + '"/></svg><div class="grow"><b>' + b.h + '</b><small>' + b.d + (b.on ? '' : b.max > 1 ? ' · ' + b.val + '/' + b.max : '') + '</small>' + (b.on || b.max < 2 ? '' : bar(b.val / b.max * 100)) + '</div></div>').join('') + '</div></section>';
    return h + '<section><details><summary>Comment gagner de l’XP</summary><p>20 par séance, plus 1 par tranche de 5 min. Bonus : 30 dehors, 100 en course, 25 par record battu, 50 par défi de la semaine et 10 par quête du jour.</p></details></section>';
  }

  const points = () => S.logs().filter(e => +e.best && S.circKey(e) === ui.chart);

  function chart() {
    const p = points();
    if (!p.length) return '<div class="empty">Note une séance avec un circuit et un meilleur tour : ta courbe apparaîtra ici.</div>';
    const W = 560, H = 220, L = 52, R = 12, T = 12, B = 26, vals = p.flatMap(e => [+e.best, +e.best3 / 3]).filter(Boolean);
    let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo) * .12 || 1; lo -= pad; hi += pad;
    const x = i => p.length < 2 ? (L + W - R) / 2 : L + i * (W - L - R) / (p.length - 1), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const line = (f, c) => { const q = p.map((e, i) => f(e) ? [x(i), y(f(e))] : 0).filter(Boolean); return '<polyline fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round" points="' + q.map(a => a.map(n => n.toFixed(1)).join()).join(' ') + '"/>' + q.map(a => '<circle cx="' + a[0].toFixed(1) + '" cy="' + a[1].toFixed(1) + '" r="4" fill="' + c + '" stroke="var(--bg)" stroke-width="2"/>').join(''); };
    let g = ''; for (let i = 0; i < 4; i++) { const v = lo + pad + (hi - lo - 2 * pad || 0) * i / 3; if (i && hi - lo === 2) break; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + num(v, 1) + '</text>'; }
    const last = p[p.length - 1];
    return '<div class="chart" id="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Évolution des chronos, dernier meilleur tour ' + lap(+last.best) + '">' + g + (p.length > 1 ? '<text x="' + L + '" y="' + (H - 6) + '">' + dShort(p[0].date) + '</text>' : '') + '<text x="' + (p.length > 1 ? W - R : x(0)) + '" y="' + (H - 6) + '" text-anchor="' + (p.length > 1 ? 'end' : 'middle') + '">' + dShort(last.date) + '</text>' +
      line(e => +e.best3 / 3, 'var(--c2)') + line(e => +e.best, 'var(--c1)') + '</svg></div><div class="legend"><span><i style="background:var(--c1)"></i>Meilleur tour (s)</span><span><i style="background:var(--c2)"></i>Moyenne des 3 meilleurs d’affilée (s)</span></div><p class="sm mute">La courbe descend quand tu vas plus vite.</p>' +
      '<details><summary>Voir les chiffres</summary><table><thead><tr><th>Date</th><th>Meilleur</th><th>3 tours</th></tr></thead><tbody>' + p.map(e => '<tr><td>' + dShort(e.date) + '</td><td class="mono">' + lap(+e.best) + '</td><td class="mono">' + lap(+e.best3) + '</td></tr>').join('') + '</tbody></table></details>';
  }

  function bindChart() {
    const box = $('#chart'); if (!box) return;
    const svg = box.querySelector('svg'), p = points();
    const fit = () => { // redessine les textes à l'échelle réelle
      const k = svg.clientWidth / 560; svg.querySelectorAll('text').forEach(t => { t.setAttribute('transform', 'translate(' + t.getAttribute('x') + ' 0) scale(' + 1 / k + ' 1) translate(' + -t.getAttribute('x') + ' 0)'); });
      svg.querySelectorAll('circle').forEach(c => { c.setAttribute('transform', 'translate(' + c.getAttribute('cx') + ' 0) scale(' + 1 / k + ' 1) translate(' + -c.getAttribute('cx') + ' 0)'); });
    };
    fit();
    const tip = document.createElement('div'); tip.className = 'tipbox'; tip.hidden = true; box.append(tip);
    const show = ev => {
      const r = svg.getBoundingClientRect(), u = (ev.clientX - r.left) / r.width * 560, i = p.length < 2 ? 0 : Math.max(0, Math.min(p.length - 1, Math.round((u - 52) / 496 * (p.length - 1)))), e = p[i];
      tip.innerHTML = dShort(e.date) + '<br>Meilleur ' + lap(+e.best) + (+e.best3 ? '<br>Moyenne ' + lap(+e.best3 / 3) : ''); tip.hidden = false;
      const px = (p.length < 2 ? 300 : 52 + i * 496 / (p.length - 1)) / 560 * r.width, hw = tip.offsetWidth / 2;
      tip.style.left = Math.max(hw, Math.min(r.width - hw, px)) + 'px';
    };
    box.addEventListener('pointermove', show); box.addEventListener('pointerdown', show); box.addEventListener('pointerleave', () => { tip.hidden = true; });
  }

  function volume() {
    const T = S.total(), cur = S.weekOf(S.today()), m = Array(T).fill(0);
    S.logs().forEach(e => { const w = S.weekOf(e.date); if (w >= 1 && w <= T) m[w - 1] += +e.min || 0; });
    const tgt = m.map((_, i) => S.week(i + 1).days.reduce((a, d) => { const x = S.slot(d); return a + S.minutes(x.id, d, x.short); }, 0));
    const mx = Math.max(60, ...m, ...tgt), H = 170, bw = 100 / T;
    return '<div class="chart"><svg viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" style="height:' + H + 'px" role="img" aria-label="Minutes volées par semaine, comparées au volume prévu">' + m.map((v, i) =>
      '<g><title>Semaine ' + (i + 1) + ' : ' + dur(v) + ' sur ' + dur(tgt[i]) + ' prévues</title><rect x="' + (i * bw + bw * .1) + '" width="' + bw * .8 + '" y="' + (H - tgt[i] / mx * H) + '" height="' + tgt[i] / mx * H + '" fill="var(--line)"/><rect x="' + (i * bw + bw * .1) + '" width="' + bw * .8 + '" y="' + (H - v / mx * H) + '" height="' + v / mx * H + '" fill="var(--c1)"/></g>').join('') + '</svg></div>' +
      '<div class="row sm mute" style="justify-content:space-between;margin-top:6px"><span>S1</span><span>S' + T + '</span></div><div class="legend"><span><i style="background:var(--c1);height:10px"></i>Volé</span><span><i style="background:var(--line);height:10px"></i>Prévu</span></div>' +
      (cur >= 1 && cur <= T ? '<p class="sm" style="margin-top:8px">Cette semaine : <b>' + dur(m[cur - 1]) + '</b> sur ' + dur(tgt[cur - 1]) + ' prévues.</p>' : '');
  }

  /* ---------------- journal ---------------- */
  function viewJournal() {
    const all = S.logs().reverse(), s = S.stats(), circs = [...new Map(all.filter(e => e.circ).map(e => [S.circKey(e), e.circ])).entries()];
    if (ui.fcirc && !circs.some(c => c[0] === ui.fcirc)) ui.fcirc = '';
    const l = all.filter(e => (!ui.ftype || e.type === ui.ftype) && (!ui.fcirc || S.circKey(e) === ui.fcirc));
    let h = '<div class="row wrap"><h1 class="grow">Journal</h1><button class="btn go" data-act="log">Noter une séance</button></div>';
    if (!all.length) return h + '<div class="empty" style="margin-top:18px">Aucune séance pour l’instant. La première te donne ton premier badge.</div>';
    h += '<div class="f" style="margin:18px 0"><label>Type<select data-ch="ftype">' + opts([['', 'Tous'], ...LOGTYPES], ui.ftype) + '</select></label><label>Circuit<select data-ch="fcirc">' + opts([['', 'Tous'], ...circs], ui.fcirc) + '</select></label></div>';
    let mo = '';
    l.forEach(e => { const m = cap(fmt(e.date, { month: 'long', year: 'numeric' })); if (m !== mo) { h += (mo ? '</section>' : '') + '<section><h2>' + m + '</h2>'; mo = m; } h += logItem(e, s); });
    return h + (l.length ? '</section>' : '<div class="empty">Aucune séance avec ces filtres.</div>') + '<section><button class="btn" data-act="csv">Exporter en CSV</button></section>';
  }

  /* ---------------- fiches ---------------- */
  function fig(id, anim) {
    const f = P.SHEETS[id], g = f.svg;
    if (!g) return '<svg class="fig" viewBox="0 0 320 170" aria-hidden="true"><path class="p" d="M20 120C60 120 70 45 105 45S190 120 300 120"/><text x="50" y="146">4 s</text><text x="185" y="146">6 s</text></svg>';
    return '<svg class="fig" viewBox="0 0 320 170" role="img" aria-label="Schéma : ' + esc(f.h) + '"><defs><marker id="a-' + id + (anim ? 'x' : '') + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--sim)"/></marker></defs>' +
      (g.ground ? '<line class="gr" x1="0" x2="320" y1="148" y2="148"/>' : '') + (g.dash ? '<path class="da" d="' + g.dash + '"/>' : '') + '<path class="p" d="' + g.p + '" marker-end="url(#a-' + id + (anim ? 'x' : '') + ')"/>' +
      (g.bar ? '<line class="g" x1="' + g.bar[0] + '" x2="' + (g.bar[0] + g.bar[2]) + '" y1="' + g.bar[1] + '" y2="' + g.bar[1] + '"/>' : '') +
      (g.g || []).map(a => '<line class="g" x1="' + a[0] + '" x2="' + a[0] + '" y1="' + (a[1] - 18) + '" y2="' + (a[1] + 18) + '" transform="rotate(' + a[2] + ' ' + a[0] + ' ' + a[1] + ')"/>').join('') +
      (g.o || []).map(a => '<circle class="o" cx="' + a[0] + '" cy="' + a[1] + '" r="6"/>').join('') + (g.l || []).map(a => '<text x="' + a[0] + '" y="' + a[1] + '">' + a[2] + '</text>').join('') +
      (anim && !calm() ? '<circle r="6" fill="var(--ink)" stroke="var(--sim)" stroke-width="3"><animateMotion dur="4s" repeatCount="indefinite" path="' + g.p + '"/></circle>' : '') + '</svg>';
  }

  const viewSheets = () => '<h1>Fiches exercices</h1><p class="mute" style="margin-top:6px">Le bon geste, les erreurs fréquentes et le critère pour passer à la suite.</p><div class="cards" style="margin-top:20px">' +
    Object.keys(P.SHEETS).map(id => '<button class="card" data-act="fiche" data-id="' + id + '">' + fig(id) + '<b>' + P.SHEETS[id].h + '</b><small>' + P.SHEETS[id].k + '</small></button>').join('') + '</div>';

  function openFiche(id) {
    const f = P.SHEETS[id];
    open(f.h, fig(id, true) + (f.view ? '<p class="sm mute" style="margin-top:6px">' + f.view + '</p>' : '') + '<p style="margin:14px 0">' + f.d + '</p><h3>Le geste</h3><ol class="nums">' + f.steps.map(x => '<li>' + x + '</li>').join('') + '</ol>' +
      '<h3 style="margin-top:16px">Erreurs fréquentes</h3><ul class="do">' + f.err.map(x => '<li>' + x + '</li>').join('') + '</ul><div class="goal"><b>C’est acquis quand</b>' + f.ok + '</div>' + (f.breath ? '<a class="btn wide" href="#/course" data-act="close">Ouvrir le guide de respiration</a>' : ''));
    const d = S.today(), q = S.quests(d).find(x => x.sheet);
    if (q && !q.done && S.weekOf(d) >= 1) reward(() => S.set('quest:' + d + ':' + q.id, true), 'Quête réussie');
  }

  /* ---------------- matériel ---------------- */
  const BST = ['Bonne', 'Faible', 'À recycler'], DST = ['Prêt', 'À vérifier', 'En réparation'];
  const checklist = n => { const l = P.CHECK[n], k = l.filter((_, i) => S.get('chk:' + n + ':' + i)).length; return '<div class="hd"><h2>' + { sortie: 'Avant une sortie', course: 'Pour une course', routine: 'Le matin de la course' }[n] + '</h2><span class="mono mute">' + k + '/' + l.length + '</span></div>' + l.map((x, i) => chk(!!S.get('chk:' + n + ':' + i), esc(x), 'chk', 'data-k="chk:' + n + ':' + i + '"')).join('') + (k ? '<button class="link" data-act="unchk" data-v="' + n + '">Tout décocher</button>' : ''); };

  function viewGear() {
    let h = '<h1>Matériel</h1><div style="margin:16px 0 22px">' + seg('gear', ui.gear, [['listes', 'Listes'], ['drones', 'Drones'], ['batt', 'Batteries'], ['rep', 'Atelier']]) + '</div>';
    if (ui.gear === 'listes') return h + '<div class="two"><section>' + checklist('sortie') + '</section><section>' + checklist('course') + '</section></div>';
    if (ui.gear === 'drones') {
      const l = S.list('drone');
      return h + '<div class="two"><section><div class="hd"><h2>Mes drones</h2><button class="btn" data-act="form" data-f="drone">Ajouter</button></div>' + (l.length ? l.map(d => '<button class="item" data-act="form" data-f="drone" data-key="' + d.key + '"><span class="grow"><b>' + esc(d.name) + '</b><small>' + esc([d.video, d.state, d.note].filter(Boolean).join(' · ')) + '</small></span></button>').join('') : '<div class="empty">Ajoute ton drone principal et celui de secours.</div>') + '</section>' +
        '<section><h2>Réglages communs</h2><p class="sm mute" style="margin:6px 0 12px">Les mêmes sur le simulateur et sur tous tes drones, toute la saison.</p><div class="f"><label class="w">Rates<textarea rows="3" data-cfg="rates" placeholder="Par exemple : RC rate, super rate, expo">' + esc(S.cfg('rates')) + '</textarea></label><label>Angle de caméra (°)<input data-cfg="angle" inputmode="numeric" value="' + esc(S.cfg('angle')) + '"></label><label>Drone du jour J<select data-cfg="quad">' + opts([['', 'Pas encore décidé'], ['analog', 'Analogique'], ['hd', 'HD']], S.cfg('quad')) + '</select></label></div></section></div>';
    }
    if (ui.gear === 'batt') {
      const l = S.list('batt').sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }));
      return h + '<section><div class="hd"><h2>Mes batteries</h2><button class="btn" data-act="form" data-f="batt">Ajouter</button></div>' + (l.length ? '<div class="list">' + l.map(b => '<div class="row"><button class="item" style="border:0" data-act="form" data-f="batt" data-key="' + b.key + '"><span class="grow"><b>' + esc(b.name) + '</b><small>' + esc([b.state, b.note].filter(Boolean).join(' · ')) + '</small></span><span class="mono">' + pl(+b.cycles || 0, 'cycle') + '</span></button><button class="btn" data-act="cycle" data-key="' + b.key + '" aria-label="Ajouter un cycle à ' + esc(b.name) + '">+1</button></div>').join('') + '</div>' : '<div class="empty">Numérote tes batteries et ajoute-les ici pour suivre leurs cycles.</div>') + '</section>';
    }
    const l = S.list('rep').sort((a, b) => b.date.localeCompare(a.date));
    return h + '<section><div class="hd"><h2>Réparations</h2><button class="btn" data-act="form" data-f="rep">Ajouter</button></div>' + (l.length ? l.map(r => '<button class="item" data-act="form" data-f="rep" data-key="' + r.key + '"><span class="d"><b>' + S.pd(r.date).getDate() + '</b>' + fmt(r.date, { month: 'short' }) + '</span><span class="grow"><b>' + esc(r.name) + '</b><small>' + esc([r.min ? r.min + ' min' : '', r.note].filter(Boolean).join(' · ')) + '</small></span></button>').join('') : '<div class="empty">Note ici chaque pièce changée. Tu sauras quoi emporter en rechange.</div>') + '</section>';
  }

  const FORMS = {
    drone: { h: 'Drone', del: 'ce drone', f: [['name', 'Nom', 'text', 1], ['video', 'Vidéo', ['Analogique', 'HD']], ['state', 'État', DST], ['note', 'Note', 'area']] },
    batt: { h: 'Batterie', del: 'cette batterie', f: [['name', 'Nom ou numéro', 'text', 1], ['cycles', 'Cycles', 'num'], ['state', 'État', BST], ['note', 'Note', 'area']] },
    rep: { h: 'Réparation', del: 'cette réparation', f: [['name', 'Pièce ou panne', 'text', 1], ['date', 'Date', 'date', 1], ['min', 'Durée (min)', 'num'], ['note', 'Note', 'area']] },
    heat: { h: 'Manche', del: 'cette manche', f: [['name', 'Nom de la manche', 'text', 1], ['date', 'Date', 'date', 1], ['done', 'Résultat', ['Finie', 'Abandon']], ['place', 'Place', 'num'], ['best', 'Meilleur tour (s)', 'time'], ['note', 'Note', 'area']] }
  };
  function openForm(kind, key) {
    const F = FORMS[kind], v = key ? S.get(key) : { date: S.today(), cycles: 0, name: kind === 'heat' ? 'Manche ' + (S.list('heat').filter(x => x.date === S.today()).length + 1) : '' };
    if (!v) return;
    open(F.h, '<form class="f" data-form="' + kind + '" data-key="' + (key || '') + '" novalidate>' + F.f.map(x => {
      const a = 'name="' + x[0] + '"', val = esc(x[2] === 'time' ? (+v[x[0]] ? lap(+v[x[0]]).replace(' s', '') : '') : v[x[0]]);
      const c = Array.isArray(x[2]) ? '<select ' + a + '>' + opts(x[2], v[x[0]]) + '</select>' : x[2] === 'area' ? '<textarea rows="2" ' + a + '>' + val + '</textarea>' : '<input ' + a + ' value="' + val + '"' + (x[2] === 'date' ? ' type="date"' : x[2] === 'num' ? ' type="number" min="0" inputmode="numeric"' : x[2] === 'time' ? ' inputmode="decimal"' : ' maxlength="80"') + '>';
      return '<label class="' + (x[2] === 'area' || x[0] === 'name' ? 'w' : '') + '">' + x[1] + c + '</label>';
    }).join('') + '<p class="err w" role="alert"></p><button class="btn go w">Enregistrer</button>' + (key ? '<button type="button" class="btn ghost bad w" data-act="del" data-key="' + key + '">Supprimer ' + F.del + '</button>' : '') + '</form>');
  }

  /* ---------------- jour J ---------------- */
  function viewRace() {
    const race = S.cfg('race'), left = S.diff(S.today(), race), l = S.list('heat').sort((a, b) => b.date.localeCompare(a.date) || (b.at || '').localeCompare(a.at || '')), ok = l.filter(x => x.done === 'Finie').length;
    return '<h1>Jour J</h1><p class="mute" style="margin-top:6px">' + dLong(race) + (left > 0 ? ', dans ' + pl(left, 'jour') : left ? '' : ', c’est aujourd’hui') + '. La finale se gagne en finissant toutes ses manches.</p>' +
      '<div class="two block"><div><section><h2>Respiration</h2><p class="sm mute" style="margin-top:4px">Une minute : inspire 4 secondes, expire 6 secondes, six fois.</p><div class="breath"><div id="bz"></div><p id="bt" aria-live="polite">Prêt</p></div><button class="btn go wide" id="bb" data-act="breath">Commencer</button></section>' +
      '<section><h2>Rituel avant chaque manche</h2><dl class="time" style="margin-top:6px">' + P.RITUAL.map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl></section></div>' +
      '<div><section><div class="hd"><h2>Mes manches</h2><button class="btn" data-act="form" data-f="heat">Ajouter</button></div>' + (l.length ? '<p class="sm mute">' + ok + (ok > 1 ? ' finies' : ' finie') + ' sur ' + l.length + ', soit ' + Math.round(ok / l.length * 100) + ' %.</p>' + l.map(x => '<button class="item" data-act="form" data-f="heat" data-key="' + x.key + '"><span class="d"><b>' + S.pd(x.date).getDate() + '</b>' + fmt(x.date, { month: 'short' }) + '</span><span class="grow"><b>' + esc(x.name) + '</b><small>' + esc([x.done, x.place ? 'place ' + x.place : '', +x.best ? lap(+x.best) : '', x.note].filter(Boolean).join(' · ')) + '</small></span></button>').join('') : '<div class="empty">Note ici chaque manche des courses tests et du jour J.</div>') + '</section>' +
      '<section>' + checklist('routine') + '</section></div></div>';
  }
  function stopBreath() { clearInterval(breathTimer); breathTimer = null; }
  function breathe() {
    const z = $('#bz'), t = $('#bt'), b = $('#bb');
    if (breathTimer) { stopBreath(); z.style.cssText = ''; t.textContent = 'Prêt'; b.textContent = 'Commencer'; return; }
    let s = 0; b.textContent = 'Arrêter';
    const tick = () => {
      if (s >= 60) { stopBreath(); t.textContent = 'À toi de voler'; b.textContent = 'Recommencer'; z.style.cssText = ''; return; }
      const c = s % 10;
      if (c === 0) { t.textContent = 'Inspire'; z.style.transitionDuration = '4s'; z.style.transform = 'scale(1)'; }
      if (c === 4) { t.textContent = 'Expire'; z.style.transitionDuration = '6s'; z.style.transform = 'scale(.45)'; }
      s++;
    };
    tick(); breathTimer = setInterval(tick, 1000);
  }

  /* ---------------- réglages ---------------- */
  function viewSettings() {
    const on = Sync.enabled;
    return '<h1>Réglages</h1><div class="two block"><div><section><h2>Course</h2><div class="f" style="margin-top:12px"><label class="w">Date de la course<input type="date" data-cfg="race" min="' + S.addDays(P.START, 21) + '" value="' + S.cfg('race') + '"></label><label>Course test n°1 (semaine)<input type="number" min="0" max="60" inputmode="numeric" data-cfg="t1" value="' + esc(S.cfg('t1')) + '"></label><label>Course test n°2 (semaine)<input type="number" min="0" max="60" inputmode="numeric" data-cfg="t2" value="' + esc(S.cfg('t2')) + '"></label><p class="sm mute w">Mets 0 pour retirer une course test. Elle est placée le samedi.</p><label class="w">Circuit de référence<input data-cfg="circ" maxlength="60" placeholder="Prérempli quand tu notes une séance" value="' + esc(S.cfg('circ')) + '"></label></div></section>' +
      '<section><h2>Affichage</h2><p class="sm mute" style="margin:4px 0 10px">Le mode plein soleil reste lisible au terrain. Ce choix ne concerne que cet appareil.</p>' + seg('theme', document.documentElement.dataset.theme || 'osd', [['osd', 'Cockpit'], ['sun', 'Plein soleil']]) + '</section></div><div>' +
      '<section><h2>Synchronisation</h2>' + (on ? '<p style="margin:8px 0" id="sync-line">' + syncLine() + '</p><div class="acts"><button class="btn go" data-act="sync">Synchroniser</button><button class="btn ghost" data-act="unsync">Déconnecter cet appareil</button></div>' :
        '<p class="mute" style="margin:6px 0">À faire une fois sur ton téléphone et une fois sur ton PC, avec le même compte GitHub.</p><ol class="nums"><li>Crée un jeton avec la seule permission « gist ». Le lien ci-dessous la coche pour toi.</li><li>Copie le jeton et colle-le ici.</li></ol><a class="btn wide" href="' + Sync.tokenUrl + '" target="_blank" rel="noopener">Créer le jeton sur GitHub</a><form data-form="sync" style="margin-top:12px"><label class="lab">Jeton<input type="password" name="token" autocomplete="off" placeholder="ghp_…"></label><p class="err" role="alert"></p><button class="btn go wide" style="margin-top:10px">Connecter cet appareil</button></form><p class="sm mute" style="margin-top:10px">Le jeton reste sur cet appareil. Tes données vont dans un gist secret : il n’est pas listé, mais toute personne ayant son lien peut le lire.</p>') + '</section>' +
      '<section><h2>Sauvegarde</h2><p class="sm mute" style="margin:4px 0 10px">Un fichier avec toutes tes données, sans le jeton.</p><div class="acts"><button class="btn" data-act="export">Exporter</button><button class="btn" data-act="import">Importer</button><button class="btn ghost bad" data-act="reset">Tout effacer</button></div><input type="file" id="file" accept=".json,application/json" hidden></section></div></div>';
  }
  function syncLine() {
    if (Sync.status === 'syncing') return 'Synchronisation en cours…';
    if (Sync.status === 'error') return 'Échec : ' + esc(Sync.lastError);
    return 'Connecté' + (Sync.login ? ' avec ' + esc(Sync.login) : '') + (Sync.lastSyncAt ? '. Dernière synchro : ' + new Date(Sync.lastSyncAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '') + '.';
  }

  const viewMore = () => '<h1>Plus</h1><div style="margin-top:14px">' + [['fiches', 'Figures, trajectoires et respiration'], ['materiel', 'Listes, drones, batteries, réparations'], ['course', 'Rituel, respiration et résultats des manches'], ['reglages', 'Course, synchronisation, sauvegarde']].map(x => '<a class="item nav-a" style="flex-direction:row;height:auto;justify-content:flex-start;color:inherit;font-size:16px" href="#/' + x[0] + '">' + ico(x[0]) + '<span class="grow"><b>' + TABS.find(t => t[0] === x[0])[1] + '</b><small>' + x[1] + '</small></span></a>').join('') + '</div>';

  /* ---------------- séance guidée ---------------- */
  const RUN = 'fpv.run.v1';
  let run = null, wake = null;
  try {
    run = JSON.parse(localStorage.getItem(RUN) || 'null');
    if (run && (!Object.hasOwn(P.SESSIONS, run.id) || !Array.isArray(run.ev) || !Array.isArray(run.el) || !S.isDate(run.date))) run = null;
  } catch (e) { run = null; }

  const saveRun = () => { try { run ? localStorage.setItem(RUN, JSON.stringify(run)) : localStorage.removeItem(RUN); } catch (e) {} };
  const runSteps = () => S.steps(run.id, run.plan, run.short);
  const elapsed = i => run.el[i] + (run.since && i === run.i ? (Date.now() - run.since) / 1000 : 0);
  const CNT = { laps: ['Tour propre', 'Crash ou touche'], time: ['Tour propre', 'Crash ou touche'], heats: ['Manche finie', 'Manche perdue'], reps: ['Réussi', 'Raté'] };

  async function keepAwake(on) {
    try {
      if (on && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); if (!run || !run.since) keepAwake(false); }
      if (!on && wake) { const w = wake; wake = null; await w.release(); }
    } catch (e) { /* refusé : sans gravité */ }
  }
  function pause() { if (run && run.since) { run.el[run.i] += (Date.now() - run.since) / 1000; run.since = 0; } }
  function start(id, date, short, extra) {
    const n = S.steps(id, date, short).length;
    run = { id: id, plan: date, date: S.today(), short: !!short, extra: extra || '', i: 0, since: Date.now(), el: Array(n).fill(0), ev: Array.from({ length: n }, () => []) };
    saveRun(); keepAwake(true); go('#/seance');
  }
  function toStep(i) { pause(); run.i = i; run.since = Date.now(); saveRun(); keepAwake(true); render(true); }

  function viewRun() {
    if (!run) return '<h1>Aucune séance en cours</h1><p style="margin:12px 0">Ouvre la page du jour pour en démarrer une.</p><a class="btn go" href="#/jour">Voir ma séance du jour</a>';
    const st = runSteps(), x = st[run.i], ev = run.ev[run.i], n = st.length;
    let h = '<div class="run"><div class="top"><span>Étape ' + (run.i + 1) + '/' + n + '</span><span class="mute" id="tot"></span><button class="btn ghost" data-act="quit">Quitter</button></div>' +
      '<div class="len" style="margin:14px 0 0" aria-hidden="true">' + st.map((s, i) => '<i style="flex:' + s.min + ';background:' + (i < run.i ? 'var(--acc)' : i === run.i ? 'var(--ink)' : 'var(--raise)') + '"></i>').join('') + '</div>' +
      '<div class="scope"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 100H60M340 100H400M60 100v8M340 100v8M40 55H70M330 55H360M40 145H70M330 145H360"/></svg><h1>' + esc(x.n) + '</h1><div class="clock" id="clock" role="timer"></div><button class="btn' + (run.since ? '' : ' go') + '" data-act="toggle">' + (run.since ? 'Pause' : 'Reprendre') + '</button></div>';
    if (x.cnt) {
      const o = ev.filter(e => e.k === 'o').length, k = ev.length - o; let streak = 0, best = 0, sets = 0;
      ev.forEach(e => { streak = e.k === 'o' ? streak + 1 : 0; best = Math.max(best, streak); if (x.target && streak && streak % x.target === 0) sets++; });
      const total = x.cnt === 'heats'; // manches : on compte le total joué, pas la série
      if (x.target && x.target <= 20) { const f = total ? Math.min(ev.length, x.target) : streak && streak % x.target === 0 ? x.target : streak % x.target; h += '<div class="pips" aria-hidden="true">' + Array.from({ length: x.target }, (_, i) => '<i class="' + (i < f && !(total && ev[i].k === 'x') ? 'on' : '') + '"' + (total && ev[i] && ev[i].k === 'x' ? ' style="background:var(--bad)"' : '') + '></i>').join('') + '</div>'; }
      h += '<p class="row sm" style="margin-bottom:10px;min-height:36px"><span class="grow">' + (total ? o + ' sur ' + ev.length + (x.target ? ', objectif ' + x.target : '') : 'Série en cours : <b class="mono">' + streak + (x.target ? '/' + x.target : '') + '</b> · record ' + best + (sets ? ' · ' + (sets > 1 ? sets + ' séries réussies' : '1 série réussie') : '')) + '</span>' + (ev.length ? '<button class="link" data-act="undo">Annuler le dernier</button>' : '') + '</p>';
      if (x.cnt === 'time') { const q = S.summarize([ev], ['time']); h += '<form class="addt" data-form="lap"><input name="t" inputmode="decimal" autocomplete="off" style="margin:0" placeholder="Temps du tour, ex. 54,98" aria-label="Temps du tour"><button class="btn go">Ajouter</button></form><p class="err" id="lap-err" role="alert"></p>' + (q.best ? '<p class="mono sm" style="margin-bottom:10px">Meilleur ' + lap(q.best) + (q.best3 ? ' · 3 tours ' + lap(q.best3) : '') + '</p>' : ''); }
      h += '<div class="count"><button class="hit o" data-act="hit" data-v="o"><b>' + o + '</b>' + CNT[x.cnt][0] + (x.cnt === 'time' ? ' sans temps' : '') + '</button><button class="hit x" data-act="hit" data-v="x"><b>' + k + '</b>' + CNT[x.cnt][1] + '</button></div>';
    }
    h += '<div style="margin-top:18px">' + consignes(x) + '</div><div class="foot">' + (run.i ? '<button class="btn" data-act="step" data-v="' + (run.i - 1) + '">Retour</button>' : '') + (run.i < n - 1 ? '<button class="btn go" data-act="step" data-v="' + (run.i + 1) + '">Étape suivante : ' + esc(st[run.i + 1].n) + '</button>' : '<button class="btn go" data-act="finish">Terminer et faire le bilan</button>') + '</div></div>';
    setTimeout(tick);
    return h;
  }
  function tick() {
    const c = $('#clock'); if (!c || !run) return;
    const st = runSteps(), left = st[run.i].min * 60 - elapsed(run.i);
    c.textContent = left >= 0 ? mmss(Math.ceil(left)) : '+' + mmss(-left);
    c.classList.toggle('over', left < 0);
    $('#tot').textContent = mmss(run.el.reduce((a, _, i) => a + elapsed(i), 0));
  }
  setInterval(tick, 250);

  function finish() {
    pause(); saveRun(); keepAwake(false);
    const st = runSteps(), q = S.summarize(run.ev, st.map(s => s.cnt));
    // Un minuteur oublié ne doit pas gonfler la durée ; des étapes passées à la main non plus la réduire à zéro.
    const real = Math.round(st.reduce((a, s, i) => a + Math.min(run.el[i], s.min * 120), 0) / 60), planned = st.reduce((a, s) => a + s.min, 0);
    const ses = P.SESSIONS[run.id];
    openLog({ date: run.date, type: ses.t, h: ses.h, min: real >= 5 ? real : planned, best: q.best, best3: q.best3, run: q.laps ? q.run : '', crash: q.counted ? q.crash : '', heats: q.heats, heatsOk: q.heatsOk, extra: run.extra || '', fromRun: true });
  }

  /* ---------------- fenêtre et bilan ---------------- */
  function open(title, html) {
    sheet.innerHTML = '<div class="hd"><h2 id="sheet-h">' + esc(title) + '</h2><button class="shut" data-act="close" aria-label="Fermer">×</button></div><div class="in">' + html + '</div>';
    nbsp(sheet);
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  const close = () => { if (sheet.open) sheet.close(); };

  const LOGTYPES = [['sim', 'Simulateur'], ['out', 'Dehors'], ['prep', 'Préparation'], ['test', 'Course test'], ['race', 'Course']];
  const scale = (n, l, a, b, v) => '<fieldset class="w"><legend class="lab">' + l + '</legend><div class="scale">' + [1, 2, 3, 4, 5].map(i => '<label><input type="radio" name="' + n + '" value="' + i + '"' + (+v === i ? ' checked' : '') + '><span>' + i + '</span></label>').join('') + '</div><div class="row sm mute" style="justify-content:space-between;margin-top:4px"><span>' + a + '</span><span>' + b + '</span></div></fieldset>';
  let draft = null;
  function openLog(e) {
    draft = e;
    const circs = [...new Set(S.logs().map(x => x.circ).filter(Boolean))], t = v => +v ? lap(+v).replace(' s', '') : '';
    open(e.key ? 'Modifier la séance' : e.fromRun ? 'Bilan : ' + e.h : 'Noter une séance', '<form class="f" data-form="log" novalidate>' +
      (e.heats ? '<p class="w">' + pl(e.heatsOk, 'manche') + (e.heatsOk > 1 ? ' finies' : ' finie') + ' sur ' + e.heats + '.</p>' : '') +
      '<label>Date<input type="date" name="date" max="' + S.today() + '" value="' + esc(e.date) + '"></label><label>Type<select name="type">' + opts(LOGTYPES, e.type) + '</select></label>' +
      '<label>Durée (min)<input type="number" name="min" min="0" max="600" inputmode="numeric" value="' + esc(e.min) + '"></label><label>Circuit<input name="circ" list="circs" maxlength="60" value="' + esc(e.circ != null ? e.circ : e.type === 'sim' ? S.cfg('circ') : '') + '"></label><datalist id="circs">' + circs.map(c => '<option value="' + esc(c) + '">').join('') + '</datalist>' +
      '<label>Meilleur tour (s)<input name="best" inputmode="decimal" autocomplete="off" placeholder="54,98" value="' + t(e.best) + '"></label><label>3 tours d’affilée, total (s)<input name="best3" inputmode="decimal" autocomplete="off" placeholder="168,40" value="' + t(e.best3) + '"></label>' +
      '<label>Tours d’affilée sans crash<input type="number" name="run" min="0" inputmode="numeric" value="' + esc(e.run) + '"></label><label>Crashs<input type="number" name="crash" min="0" inputmode="numeric" value="' + esc(e.crash) + '"></label>' +
      scale('feel', 'Ressenti', 'Difficile', 'Excellent', e.feel) + scale('stress', 'Stress', 'Détendu', 'Très tendu', e.stress) +
      '<label class="w">Note<textarea name="note" rows="3" maxlength="600" placeholder="Ce qui a marché, où tu perds du temps">' + esc(e.note) + '</textarea></label><p class="err w" role="alert"></p><button class="btn go w">Enregistrer</button>' +
      (e.key ? '<button type="button" class="btn ghost bad w" data-act="del" data-key="' + e.key + '">Supprimer cette séance</button>' : '') + '</form>');
  }

  function saveLog(f) {
    const d = Object.fromEntries(new FormData(f)), best = parseT(d.best), best3 = parseT(d.best3), n = k => d[k] === '' ? '' : Math.max(0, Math.round(+d[k]) || 0);
    const err = !S.isDate(d.date) ? 'Choisis une date.' : d.date > S.today() ? 'La date est dans le futur.' : isNaN(best) || isNaN(best3) ? 'Écris les temps comme 54,98 ou 1:02,30.' :
      best && best3 && best3 < best * 3 - .02 ? 'Trois tours ne peuvent pas être plus rapides que trois fois ton meilleur tour. Vérifie les deux temps.' : '';
    if (err) { f.querySelector('.err').textContent = err; return; }
    const e = draft, key = e.key || 'log:' + S.uid(), old = e.key ? S.get(e.key) : null;
    const v = { date: d.date, at: old ? old.at : new Date().toISOString(), type: d.type, h: e.h && d.type === e.type ? e.h : '', min: n('min') || 0, circ: d.circ.trim(), best: best || '', best3: best3 || '', run: n('run'), crash: n('crash'), heats: e.heats || 0, heatsOk: e.heatsOk || 0, feel: d.feel || '', stress: d.stress || '', extra: e.extra || '', note: d.note.trim() };
    const wasRun = e.fromRun;
    close();
    if (wasRun) { run = null; saveRun(); }
    const first = !old;
    reward(() => { S.set(key, v); const x = v.extra && S.get(v.extra); if (x && x.date !== v.date) S.set(v.extra, Object.assign({}, x, { date: v.date })); S.checkQuests(v.date); if (old && old.date !== v.date) S.checkQuests(old.date); }, first ? 'Séance enregistrée' : 'Séance modifiée', first ? S.logXP(v) : 0);
    if (wasRun) { keepSheet = true; go('#/jour'); } else render();
  }

  /* Applique un changement, puis montre ce qu'il a fait gagner. */
  function reward(fn, title, logXp) {
    const a = S.stats(); fn(); const b = S.stats(), xp = b.xp - a.xp;
    if (S.saveError) { toast('Sauvegarde impossible : la mémoire du navigateur est pleine ou bloquée'); return; }
    const li = [];
    if (logXp) li.push(['Séance', '+' + logXp]);
    if (b.prs > a.prs) li.push(['Record battu', '+' + 25 * (b.prs - a.prs)]);
    if (b.quests > a.quests) li.push([b.quests - a.quests > 1 ? b.quests - a.quests + ' quêtes réussies' : 'Quête réussie', '+' + 10 * (b.quests - a.quests)]);
    if (b.defis > a.defis) li.push(['Défi de la semaine', '+50']);
    const extra = [];
    if (b.gates > a.gates) extra.push(['Porte de la semaine franchie', b.gates + '/' + S.total()]);
    b.badges.forEach((x, i) => { if (x.on && !a.badges[i].on) extra.push(['Badge « ' + x.h + ' »', 'débloqué']); });
    if (b.rank > a.rank) extra.push(['Nouveau rang', P.RANKS[b.rank][1]]);
    if (!logXp && !extra.length) { toast(title + (xp > 0 ? ' · +' + xp + ' XP' : '')); return; }
    const rk = rankBar(b);
    open(b.rank > a.rank ? 'Nouveau rang : ' + rk.name : title, '<div class="win"><svg class="big" viewBox="0 0 44 42" aria-hidden="true"><path d="' + ARCH + '"/></svg><p class="xpn">+' + xp + '</p><p class="mute">XP gagnés</p><ul>' + li.concat(extra).map(x => '<li><span>' + esc(x[0]) + '</span><span>' + esc(x[1]) + '</span></li>').join('') + '</ul>' + bar(rk.pct) + '<p class="sm mute" style="margin:8px 0 18px">' + rk.next + '</p><button class="btn go wide" data-act="close">Continuer</button></div>');
  }

  let toastT;
  function toast(m) { const t = $('#toast'); (sheet.open ? sheet : document.body).append(t); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }
  sheet.addEventListener('close', () => document.body.append($('#toast')));

  /* Premier appui : demande confirmation. Deuxième : exécute. */
  function sure(b, text) {
    if (b.dataset.armed) return true;
    const old = b.textContent; b.dataset.armed = 1; b.textContent = text;
    setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = old; } }, 4000);
    return false;
  }

  function openChange(date) {
    const wk = S.week(S.weekOf(date)), cur = S.slot(date), ph = P.WEEK[S.phaseOf(S.weekOf(date))];
    const row = (act, v, a, b) => '<button class="item" data-act="' + act + '" data-date="' + date + '" data-v="' + v + '"><span class="grow"><b>' + esc(a) + '</b><small>' + esc(b) + '</small></span></button>';
    const ids = [...new Set((cur.t === 'out' ? ['altout'] : []).concat('free', 'rest', ph))].filter(i => i !== cur.id);
    open(dLong(date), '<p class="mute">Prévu : ' + esc(cur.h) + '</p>' + (cur.changed ? '<button class="btn wide" style="margin-top:12px" data-act="replace" data-date="' + date + '" data-v="' + S.baseSlot(date) + '">Revenir au programme</button>' : '') +
      '<section><h3>Échanger avec un autre jour</h3>' + wk.days.filter(d => d !== date && !S.locked(d)).map(d => row('swap', d, dLong(d), S.slot(d).h)).join('') + '</section><section><h3>Remplacer par</h3>' + ids.map(i => row('replace', i, P.SESSIONS[i].h, P.TYPES[P.SESSIONS[i].t] + (P.SESSIONS[i].steps.length ? ' · ' + dur(S.minutes(i, date)) : ''))).join('') + '</section>');
  }

  async function download(name, text, type) {
    const file = new File([text], name, { type: type });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function csv() {
    const q = v => { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }, fr = v => v === '' || v == null ? '' : String(v).replace('.', ',');
    const rows = [['Date', 'Type', 'Séance', 'Minutes', 'Circuit', 'Meilleur tour (s)', '3 tours (s)', 'Tours sans crash', 'Crashs', 'Ressenti', 'Stress', 'Note']].concat(S.logs().map(e => [e.date, P.TYPES[e.type], e.h, e.min, e.circ, fr(e.best), fr(e.best3), e.run, e.crash, e.feel, e.stress, e.note]));
    download('journal-fpv.csv', '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n'), 'text/csv');
  }

  const VIEWS = { jour: viewDay, programme: viewProgram, progres: viewProgress, journal: viewJournal, fiches: viewSheets, materiel: viewGear, course: viewRace, reglages: viewSettings, plus: viewMore, seance: viewRun };

  /* ---------------- actions ---------------- */
  const ACT = {
    close: () => close(),
    start: (b, d) => start(d.id, d.date, !!d.short),
    len: (b, d) => { const date = b.parentNode.dataset.date; S.setPlan(date, S.slot(date).id, d.v === '1'); render(); },
    change: (b, d) => openChange(d.date),
    swap: (b, d) => { S.swap(d.date, d.v); close(); render(); toast('Séances échangées'); },
    replace: (b, d) => { S.setPlan(d.date, d.v); close(); render(); toast('Programme mis à jour'); },
    unplan: (b, d) => { S.week(+d.w).days.forEach(x => S.set('plan:' + x, null)); render(); toast('Programme d’origine rétabli'); },
    wk: (b, d) => { ui.week = +d.v; const y = scrollY; render(); scrollTo(0, y); },
    log: (b, d) => openLog({ date: d.date || S.today(), type: LOGTYPES.some(t => t[0] === d.t) ? d.t : 'sim', min: d.m || 60 }),
    extra: (b, d) => openExtra(d.key, d.date),
    exnow: b => { const id = b.form.elements.id.value; close(); start(id, S.today(), false, 'x'); },
    exdone: b => { const id = b.form.elements.id.value, t = b.form.date.value; openLog({ date: S.isDate(t) && t <= S.today() ? t : S.today(), type: 'out', h: P.SESSIONS[id].h, min: S.minutes(id, S.today()), extra: 'x' }); },
    exstart: (b, d) => { const x = S.get(d.key); if (x) start(x.id, S.today(), false, d.key); },
    exlog: (b, d) => { const x = S.get(d.key); if (x) openLog({ date: x.date, type: 'out', h: P.SESSIONS[x.id].h, min: S.minutes(x.id, x.date), extra: d.key }); },
    edit: (b, d) => openLog(Object.assign({}, S.get(d.key), { key: d.key })),
    del: (b, d) => { if (!sure(b, 'Appuie encore pour supprimer')) return; const v = S.get(d.key); S.set(d.key, null); if (d.key.startsWith('log:')) S.checkQuests(v.date); close(); render(); toast('Supprimé'); },
    fiche: (b, d) => { openFiche(d.id); },
    gear: (b, d) => { ui.gear = d.v; render(); },
    form: (b, d) => openForm(d.f, d.key),
    cycle: (b, d) => { const v = S.get(d.key); S.set(d.key, Object.assign({}, v, { cycles: (+v.cycles || 0) + 1 })); render(); },
    unchk: (b, d) => { P.CHECK[d.v].forEach((_, i) => S.set('chk:' + d.v + ':' + i, null)); render(); },
    breath: () => breathe(),
    theme: (b, d) => { setTheme(d.v); render(); },
    csv: () => csv(),
    export: () => download('course-fpv-' + S.today() + '.json', S.exportJSON(true), 'application/json'),
    import: () => $('#file').click(),
    reset: b => { if (!sure(b, Sync.enabled ? 'Effacer sur tous les appareils ?' : 'Appuie encore pour tout effacer')) return; S.reset(); run = null; saveRun(); render(); toast('Données effacées'); },
    sync: () => Sync.sync(true).then(ok => { toast(ok ? 'Synchronisé' : 'Échec : ' + (Sync.lastError || 'réessaie dans un instant')); }),
    unsync: b => { if (!sure(b, 'Confirmer la déconnexion')) return; Sync.disconnect(); render(); },
    toggle: () => { if (run.since) { pause(); keepAwake(false); } else { run.since = Date.now(); keepAwake(true); } saveRun(); render(); },
    step: (b, d) => toStep(+d.v),
    hit: (b, d) => { run.ev[run.i].push({ k: d.v }); hitDone(d.v); },
    undo: () => { run.ev[run.i].pop(); saveRun(); render(); },
    finish: () => finish(),
    quit: () => { pause(); saveRun(); keepAwake(false); open('Quitter la séance ?', '<p>Elle est en pause. Tu peux la reprendre plus tard depuis la page du jour.</p><div style="display:grid;gap:10px;margin-top:16px"><button class="btn go" data-act="leave">Garder en pause</button><button class="btn" data-act="finish">Arrêter ici et faire le bilan</button><button class="btn ghost bad" data-act="abandon">Abandonner sans noter</button></div>'); render(); },
    leave: () => { close(); go('#/jour'); },
    abandon: b => { if (!sure(b, 'Appuie encore : les compteurs seront perdus')) return; run = null; saveRun(); close(); go('#/jour'); }
  };
  function hitDone(k) {
    saveRun(); render();
    const x = runSteps()[run.i], ev = run.ev[run.i]; let s = 0; ev.forEach(e => { s = e.k === 'o' ? s + 1 : 0; });
    if (k === 'o' && x.target && x.cnt !== 'heats' && s % x.target === 0) toast('Série de ' + x.target + ' réussie');
  }

  document.addEventListener('click', ev => {
    if (ev.target === sheet) { close(); return; }
    const b = ev.target.closest('[data-act]');
    if (!b || b.matches('input')) return;
    ACT[b.dataset.act](b, b.dataset);
  });

  document.addEventListener('change', ev => {
    const t = ev.target, d = t.dataset;
    if (d.act === 'quest') { reward(() => S.set('quest:' + d.date + ':' + d.id, t.checked ? true : null), t.checked ? 'Quête réussie' : 'Quête annulée'); render(); }
    else if (d.act === 'defi') { reward(() => S.set('defi:w' + d.w, t.checked ? true : null), t.checked ? 'Défi réussi' : 'Défi annulé'); render(); }
    else if (d.act === 'chk') { S.set(d.k, t.checked ? true : null); render(); }
    else if (d.ch) { ui[d.ch] = t.value; render(); }
    else if (d.cfg) {
      let v = t.value.trim();
      if (d.cfg === 'race' && (!S.isDate(v) || v < S.addDays(P.START, 21))) { toast('Choisis une date après le ' + dShort(S.addDays(P.START, 20))); t.value = S.cfg('race'); return; }
      if (d.cfg === 't1' || d.cfg === 't2') { v = Math.max(0, Math.min(60, Math.round(+v) || 0)); t.value = v; }
      S.set('cfg:' + d.cfg, v); ui.week = 0; toast('Enregistré');
    } else if (t.id === 'file' && t.files[0]) {
      const f = t.files[0]; t.value = '';
      f.text().then(x => { S.applyState(S.mergeWith(JSON.parse(x))); Sync.schedule(); render(); toast(S.saveError ? 'Sauvegarde impossible sur cet appareil' : 'Sauvegarde importée'); })
        .catch(e => toast(e instanceof SyntaxError ? 'Ce fichier est illisible' : e.message));
    }
  });

  document.addEventListener('submit', ev => {
    ev.preventDefault();
    const f = ev.target, k = f.dataset.form;
    if (k === 'log') return saveLog(f);
    if (k === 'extra') {
      const id = f.elements.id.value, date = f.date.value;
      if (!S.isDate(date) || date < S.today()) { f.querySelector('.err').textContent = 'Choisis aujourd’hui ou une date à venir. Pour un vol passé, note-le directement.'; return; }
      S.set(f.dataset.key || 'extra:' + S.uid(), { id: id, date: date }); close(); render(); toast('Vol dehors prévu ' + (date === S.today() ? 'aujourd’hui' : 'le ' + dShort(date))); return;
    }
    if (k === 'lap') {
      const t = parseT(f.t.value);
      if (!t) { $('#lap-err').textContent = 'Écris le temps comme 54,98 ou 1:02,30.'; return; }
      run.ev[run.i].push({ k: 'o', t: t }); hitDone('o'); const i = $('.addt input'); if (i) i.focus(); return;
    }
    if (k === 'sync') {
      const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Connexion…';
      Sync.connect(f.token.value).then(() => { render(); toast(Sync.lastError ? 'Connecté, mais la synchro a échoué' : 'Synchronisation activée'); }, e => { b.disabled = false; b.textContent = 'Connecter cet appareil'; f.querySelector('.err').textContent = e.message; });
      return;
    }
    const d = Object.fromEntries(new FormData(f)); d.name = d.name.trim();
    const bad = !d.name ? 'Donne un nom.' : 'date' in d && !S.isDate(d.date) ? 'Choisis une date.' : 'best' in d && isNaN(parseT(d.best)) ? 'Écris le temps comme 54,98 ou 1:02,30.' : '';
    if (bad) { f.querySelector('.err').textContent = bad; return; }
    if ('best' in d) d.best = parseT(d.best) || '';
    const key = f.dataset.key || k + ':' + S.uid(), old = S.get(key);
    if (k === 'heat') d.at = old ? old.at : new Date().toISOString();
    S.set(key, d); close(); render(); toast(S.saveError ? 'Sauvegarde impossible sur cet appareil' : 'Enregistré');
  });

  /* ---------------- thème, synchro, démarrage ---------------- */
  function setTheme(v) {
    if (v === 'sun') document.documentElement.dataset.theme = 'sun'; else delete document.documentElement.dataset.theme;
    $('meta[name=theme-color]').content = v === 'sun' ? '#f3f5f2' : '#141b1f';
    try { localStorage.setItem('fpv.theme', v); } catch (e) {}
  }
  let saved = 'osd'; try { saved = localStorage.getItem('fpv.theme') || 'osd'; } catch (e) {}
  setTheme(saved);

  const typing = () => { const a = document.activeElement; return a && view.contains(a) && a.matches('input:not([type=checkbox]),textarea,select'); };
  const refresh = () => { if (!typing() && !breathTimer) { const y = scrollY; render(); scrollTo(0, y); } };
  Sync.onPulled = refresh;
  Sync.onStatus = () => { const l = $('#sync-line'); if (l) l.innerHTML = syncLine(); };

  let day = S.today(), width = innerWidth, rz;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (run && run.since) keepAwake(true);
    if (S.today() !== day) { day = S.today(); ui.week = 0; refresh(); }
  });
  addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; clearTimeout(rz); rz = setTimeout(refresh, 150); });
  addEventListener('hashchange', () => { if (keepSheet) keepSheet = false; else close(); render(true); });

  render();
  Sync.init();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
