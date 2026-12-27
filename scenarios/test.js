// Plays every visit, every tray and Find the supply in a real browser. Run: npm i playwright, then node scenarios/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'scenarios/'); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, txt = p => p.locator('#app').innerText();
  const tap = (p, a, v) => p.click(`[data-a="${a}"]` + (v === undefined ? '' : `[data-v="${v}"]`));
  const xp = p => p.evaluate(() => { const d = CDG._load().p.s7; return d ? d.xp : 0; });
  const p = await open({}, true); await shot(p, 'home', true);
  const { V, T, cabOf, ids } = await p.evaluate(() => ({ V: VISITS, T: ROOM.TRAYS, cabOf: Object.fromEntries(Object.values(ROOM.ITEMS).map(i => [i.id, i.cab])), ids: Object.keys(ROOM.ITEMS) }));
  const use = await p.evaluate(() => Object.fromEntries(Object.values(ROOM.ITEMS).map(i => [i.use, i.id])));
  check('every supply has its own description', Object.keys(use).length === ids.length);
  // Facts: every id exists, no item is both needed and wrong, every step has a category that progress.js knows.
  const cats = await p.evaluate(async () => (await (await fetch('../progress.js')).text()).match(/id: '([\d.]+)'/g).map(x => x.slice(5, -1)));
  const badT = Object.entries(T).filter(([, t]) => { const n = t.need.flat(), o = t.ok || [], x = Object.keys(t.no || {}); return [...n, ...o, ...x].some(i => !cabOf[i]) || x.some(i => n.includes(i) || o.includes(i)) || !cats.includes(t.a) || !t.tip; }).map(x => x[0]);
  check('tray facts are consistent', !badT.length, badT.join());
  const badV = V.flatMap(v => v.steps.filter(s => s.t === 'tray' ? !T[s.k] : !cats.includes(s.a) || !s.why || (s.t === 'c' && new Set(s.o).size !== s.o.length) || (s.t === 'flag' && !s.r.some(r => r[2]))).map(s => v.id + ' ' + (s.s || s.k)));
  check('visit facts are consistent', !badV.length, badV.join());
  const covered = new Set(V.flatMap(v => v.steps.map(s => s.a || T[s.k].a))); check('visits touch every AMCA category', cats.filter(c => c !== '0').every(c => covered.has(c)), [...covered].join());
  for (const x of [...new Set(V.flatMap(v => v.go.map(g => g[0])))].filter(x => !x.startsWith('./'))) check('hands-on link works: ' + x, (await p.request.get(base + x)).ok());
  // Collects a list of supplies the way a student does.
  const collect = async (p, l, pack = 'good') => { for (const i of l) { await tap(p, 'cab', cabOf[i]); await tap(p, 'item', i); if (await p.isVisible('.packs')) { if (SHOTS && !collect.s) { collect.s = 1; await shot(p, 'package'); } await tap(p, 'pack', pack); } } };
  const first = t => t.need.map(n => [].concat(n)[0]);
  const play = async (p, s, wrong) => {
    if (s.t === 'tray') { await collect(p, wrong ? first(T[s.k]).slice(1).concat(ids.find(i => !T[s.k].need.flat().includes(i) && !(T[s.k].ok || []).includes(i) && !['sani', 'gloves', 'wipes', 'paper'].includes(i))) : first(T[s.k]), wrong ? 'old' : 'good'); return tap(p, 'ready'); }
    if (s.t === 'c') { const i = await p.locator('[data-a=ans]').evaluateAll((e, t) => e.findIndex(x => x.dataset.v === t), s.o[wrong ? 1 : 0]); return p.locator('[data-a=ans]').nth(i).click(); }
    if (s.t === 'put') { const l = s.l.map((_, i) => i); if (wrong) l.reverse(); for (const i of l) await tap(p, 'ord', i); return tap(p, 'ordck'); }
    if (s.t === 'flag') { for (let i = 0; i < s.r.length; i++) if (!!s.r[i][2] !== !!wrong) await tap(p, 'flag', i); return tap(p, 'flagck'); }
  };
  const run = async (p, v, wrong) => {
    for (let i = 0; i < v.steps.length; i++) {
      const s = v.steps[i]; await play(p, s, wrong); const ok = await p.locator('#fb .fb').evaluate(e => e.classList.contains('y'));
      if (ok === !!wrong) check(v.id + ' step ' + i, false, await p.textContent('#fb'));
      if (v.id === 'physical') await shot(p, 'physical-' + i + (wrong ? '-wrong' : ''), true); await tap(p, 'next');
    }
    return txt(p);
  };
  for (const v of V) {
    await tap(p, 'play', v.id); let t = await run(p, v), m = t.match(/(\d+) of (\d+)/); check(v.n + ': all right', m && m[1] === m[2] && /Every step right/.test(t), t.slice(0, 200)); if (v.id === 'physical') await shot(p, 'score', true); await tap(p, 'home');
  }
  check('a perfect visit earns the badge', await p.evaluate(() => !!CDG._load().p.s7.badges.visits)); const x = await xp(p); check('visits give XP', x > 0);
  await tap(p, 'play', 'ear'); await run(p, V.find(v => v.id === 'ear')); check('same visit again today gives no more XP', await xp(p) === x); await tap(p, 'home');
  const sent = Object.values(await p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1_out') || '{}').s7) || {});
  check('every visit is saved with AMCA categories', sent.length === V.length + 1 && sent.every(w => /^Scenarios: /.test(w.what) && w.groups.every(g => Object.values(g.a).reduce((s, a) => s + a[1], 0) === g.n)), sent.length);
  const q = await open();
  for (const v of V) { await tap(q, 'play', v.id); const t = await run(q, v, true); if (!/^\s*0 of \d+/m.test(t)) check(v.n + ': all wrong scores 0', false, t.slice(0, 160)); await tap(q, 'home'); } check('wrong answers never count as right', true);
  for (const k of Object.keys(T)) {
    await q.selectOption('#which', k); await tap(q, 'play', 'pack'); await collect(q, first(T[k]).concat(T[k].ok || []).concat('sani')); await tap(q, 'ready');
    if (!/ready/.test(await q.textContent('#fb'))) check('tray ' + k, false, await q.textContent('#fb')); await tap(q, 'next'); await tap(q, 'home');
  } check('every tray accepts its needed and allowed supplies', true);
  await tap(q, 'play', 'pack'); check('a mixed round has 5 trays', /1 of 5/.test(await txt(q))); await tap(q, 'home');
  for (let r = 0; r < 3; r++) { await tap(q, 'play', 'find'); for (let i = 0; i < 8; i++) { const id = use[await q.textContent('.ask')]; await tap(q, 'cab', cabOf[id]); await tap(q, 'item', id); if (!r && !i) await shot(q, 'find', true); await tap(q, 'next'); } check('find the supply round ' + (r + 1), /8 of 8/.test(await txt(q)), await txt(q)); await tap(q, 'home'); }
  await tap(q, 'play', 'find'); { const id = use[await q.textContent('.ask')], w = ids.find(i => i !== id); await tap(q, 'cab', cabOf[w]); await tap(q, 'item', w); check('a wrong supply shows where the right one is', /The answer is .*cabinet/.test(await q.textContent('#fb'))); }
  // Putting things back, and coming back to a half-finished visit.
  await q.goto(base + 'scenarios/'); await tap(q, 'play', 'physical'); const ph = V.find(v => v.id === 'physical'); for (let i = 0; i < 2; i++) { await play(q, ph.steps[i], i === 1); await tap(q, 'next'); }
  await tap(q, 'cab', 'vit'); await tap(q, 'item', 'bp'); await tap(q, 'item', 'chart'); await q.click('.tray [data-v=chart]'); check('put back takes it off the tray', /Your tray \(1\)/.test(await q.textContent('.tray')));
  await q.reload(); check('a half-finished visit is offered again', /step 3/.test(await q.textContent('.setup'))); await tap(q, 'resume'); check('it continues at the same step', /Step 3 of/.test(await txt(q)));
  for (let i = 2; i < ph.steps.length; i++) { await play(q, ph.steps[i]); await tap(q, 'next'); } check('the earlier miss still counts', /Two identifiers \(missed\)/.test(await txt(q))); await tap(q, 'home'); check('a finished visit is not offered again', await q.locator('.setup').count() === 0);
  const m = await open({ viewport: { width: 375, height: 740 }, colorScheme: 'dark', hasTouch: true }), wide = async n => check('no sideways scroll on a phone: ' + n, await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await wide('home'); await tap(m, 'guide'); await wide('guide'); await tap(m, 'home'); await tap(m, 'play', 'physical'); await shot(m, 'phone-choice', true); for (let i = 0; i < 2; i++) { await play(m, ph.steps[i]); await tap(m, 'next'); }
  await shot(m, 'phone-wall', true); await wide('cabinets'); await tap(m, 'cab', 'lab'); await shot(m, 'phone-shelf', true); await wide('shelf'); await play(m, ph.steps[2], true); await shot(m, 'phone-feedback', true); await wide('feedback'); await tap(m, 'next'); await wide('order'); await play(m, ph.steps[3]); await tap(m, 'next'); await wide('values');
  await m.goto(base); await m.click('.mi[href="scenarios/"]'); await m.waitForSelector('.games'); check('the Main Menu opens the page', true);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
