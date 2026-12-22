'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
function load() {
  const mem = {};
  const ctx = vm.createContext({ console, localStorage: { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } } });
  vm.runInContext(src('program.js') + src('store.js') + ';globalThis.S=Store;globalThis.P=Program;', ctx);
  return ctx;
}
const log = (S, id, o) => S.set('log:' + id, Object.assign({ date: '2026-12-21', type: 'sim', min: 60, circ: '', best: '', best3: '', run: '', crash: '', note: '' }, o));
const j = x => JSON.parse(JSON.stringify(x));

test('calendrier : 24 semaines, phases, veille et jour J', () => {
  const { S } = load();
  assert.equal(S.total(), 24);
  assert.deepEqual([1, 6, 7, 14, 15, 21, 22, 24].map(S.phaseOf), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(S.slot('2026-12-22').id, 'p0d1');
  assert.equal(S.slot('2027-03-27').id, 'test');
  assert.equal(S.slot('2027-06-04').id, 'eve');
  assert.equal(S.slot('2027-06-05').id, 'race');
});

test('contenu : fiches liées existantes, version courte toujours plus courte', () => {
  const { S, P } = load();
  for (const [id, s] of Object.entries(P.SESSIONS)) {
    for (const x of s.steps) if (x.ex) assert.ok(P.SHEETS[x.ex], id + ' ' + x.ex);
    if (s.steps.length) assert.ok(S.minutes(id, '2026-12-21', true) <= S.minutes(id, '2026-12-21', false), id);
    assert.ok(!S.goal(id, '2026-12-21').includes('{'));
  }
  assert.equal(S.steps('p0d0', '2026-12-21')[1].target, 3);
  assert.equal(S.steps('p0d0', '2027-01-25')[1].target, 10);
});

test('échange de deux séances puis retour au programme', () => {
  const { S } = load();
  S.swap('2026-12-22', '2026-12-26');
  assert.equal(S.slot('2026-12-22').id, 'p0d5');
  assert.equal(S.slot('2026-12-26').id, 'p0d1');
  S.swap('2026-12-22', '2026-12-26');
  assert.equal(S.slot('2026-12-22').changed, false);
});

test('XP, records, série et porte de la semaine', () => {
  const { S } = load();
  ['21', '22', '24', '25'].forEach((d, i) => log(S, 'a' + i, { date: '2026-12-' + d, circ: 'Test', best: 60 - i, best3: 183, run: 5 }));
  const s = S.stats();
  assert.equal(s.prs, 3);
  assert.equal(s.xp, 4 * 32 + 3 * 25);
  assert.equal(s.longest, 5);
  assert.equal(s.gates, 1);
});

test('quêtes automatiques validées puis retirées avec la séance', () => {
  const { S } = load();
  log(S, 'q', { note: 'x', run: 6, crash: 1, best: 55 });
  S.checkQuests('2026-12-21');
  assert.ok(S.get('quest:2026-12-21:first'));
  S.set('log:q', null);
  S.checkQuests('2026-12-21');
  assert.equal(S.stats().quests, 0);
});

test('bilan : séries, meilleurs 3 tours consécutifs, crash qui coupe la suite', () => {
  const { S } = load();
  const o = t => ({ k: 'o', t }), x = { k: 'x' };
  const r = S.summarize([[o(60), o(55), x, o(56), o(57), o(58), o(54)], [{ k: 'o' }, x]], ['time', 'heats']);
  assert.deepEqual([r.run, r.crash, r.best, r.best3, r.heatsOk, r.heats], [4, 2, 54, 169, 1, 2]);
});

test('fusion : le plus récent gagne, dans les deux sens, suppressions comprises', () => {
  const a = load().S, b = load().S;
  log(a, 'x', {}); b.applyState(b.mergeWith(j(a.state)));
  b.set('log:x', null); log(b, 'y', { min: 30 });
  const ab = a.mergeWith(j(b.state)), ba = b.mergeWith(j(a.state));
  a.applyState(ab); b.applyState(ba);
  assert.equal(a.logs().length, 1);
  assert.deepEqual(Object.keys(a.state.items).sort(), Object.keys(b.state.items).sort());
  assert.equal(b.logs()[0].min, 30);
});

test('import : fichier étranger refusé, entrées invalides ignorées', () => {
  const { S } = load();
  assert.throws(() => S.mergeWith({ foo: 1 }));
  const m = S.mergeWith({ app: 'fpv-course', items: { 'log:"><img>': { u: 1, v: { date: '2026-12-21', type: 'sim' } }, 'log:a': { u: 1, v: { date: 'hier', type: 'sim' } }, 'plan:2026-12-22': { u: 1, v: { id: 'constructor' } }, 'cfg:race': { u: 1, v: 'x' }, 'cfg:circ': { u: 1, v: 'ok' } } });
  assert.deepEqual(Object.keys(m.items), ['cfg:circ']);
});

test('synchro : deux appareils partagent leurs séances par le gist', async () => {
  const files = {}; let gist = false;
  const device = () => {
    const mem = {}, ctx = vm.createContext({ console, setTimeout: () => 0, clearTimeout() {}, document: { addEventListener() {} }, window: { addEventListener() {} },
      localStorage: { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } },
      fetch: async (u, o) => {
        const p = u.replace('https://api.github.com', ''), m = (o && o.method) || 'GET', ok = x => ({ ok: true, status: 200, json: async () => x });
        if (p === '/user') return ok({ login: 'pilote' });
        if (p.startsWith('/gists?')) return ok(gist ? [{ id: 'g', files }] : []);
        if (m !== 'GET') { const b = JSON.parse(o.body); for (const f in b.files) files[f] = b.files[f]; gist = true; }
        return ok({ id: 'g', files });
      } });
    vm.runInContext(src('program.js') + src('store.js') + src('sync.js') + ';globalThis.S=Store;globalThis.Y=Sync;', ctx);
    return ctx;
  };
  const a = device(), b = device();
  log(a.S, 'tel', {}); log(b.S, 'pc', {});
  await a.Y.connect('t'); await b.Y.connect('t'); await a.Y.sync(true);
  assert.equal(a.S.logs().length, 2);
  assert.equal(b.S.logs().length, 2);
  assert.ok(!JSON.stringify(files).includes('"token"'));
});

test('vol dehors ajouté : ne valide pas la séance du jour, compte pour la porte et l’XP', () => {
  const { S, P } = load();
  for (const id of P.OUTS) assert.equal(P.SESSIONS[id].t, 'out');
  S.set('extra:a', { id: 'outfree', date: '2026-12-23' });
  assert.equal(S.extras('2026-12-23')[0].done, false);
  log(S, 'v', { date: '2026-12-23', type: 'out', extra: 'extra:a' });
  assert.equal(S.extras('2026-12-23')[0].done, true);
  assert.equal(S.slot('2026-12-23').id, 'rest');
  assert.equal(S.week(1).doneSet.has('2026-12-23'), false);
  assert.equal(S.week(1).done, 1);
  assert.equal(S.stats().out, 1);
});
