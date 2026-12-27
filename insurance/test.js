// Plays every insurance desk activity in a real browser. Run: npm i playwright, then node insurance/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 860 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'insurance/'); return p; };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); }, txt = p => p.locator('#app').innerText(), tap = (p, a, v) => p.click(`[data-a="${a}"]` + (v === undefined ? '' : `[data-v="${v}"]`));
  const game = (p, f) => p.evaluate(f), xp = p => p.evaluate(() => { const d = CDG._load().p.s7; return d ? d.xp : 0; });
  const choose = (p, a, v) => p.click(`[data-a="${a}"][data-v="${String(v).replace(/"/g, '\\"')}"]`);
  const play = async (p, k) => { if (!await p.locator(`[data-a=play][data-v=${k}]`).count()) await tap(p, 'home'); await tap(p, 'play', k); };

  // Every visit can earn 4 of 4 with the answers in data.js.
  const code = async (p, bad) => {
    const v = await game(p, () => DESK_T.game().v);
    if (bad) { await tap(p, 'add', 'R51.9'); await tap(p, 'tab', 'SVC'); await tap(p, 'add', '36415'); await tap(p, 'chk'); return tap(p, 'cn'); }
    for (const d of v.dx) await tap(p, 'add', d);
    await tap(p, 'tab', 'SVC'); let i = 0;
    for (const c in v.svc) { const w = v.svc[c]; await p.fill('#find', c); await p.locator('#codes').locator(`[data-v="${c}"]`).click(); if (w.m) await p.selectOption(`[data-i="${i}"][data-k=m]`, w.m); if (w.u) await p.fill(`[data-i="${i}"][data-k=u]`, String(w.u)); await p.locator(`[data-i="${i}"][data-k=u]`).blur(); await p.selectOption(`[data-i="${i}"][data-k=d]`, w.d); i++; }
    if (v.id === 'knee') await shot(p, 'code'); await tap(p, 'chk'); check('visit ' + v.id + ' scores clean', /Clean claim/.test(await txt(p)), await txt(p)); await tap(p, 'cn');
  };
  const auth = async (p, bad) => { for (let s; (s = await game(p, () => { const g = DESK_T.game(); return g && { ...g.s, c: g.c, i: g.i }; }));) {
    if (s.k === 'one') await choose(p, 'pa', s.o[bad ? 1 : 0]);
    else if (s.k === 'all') { for (const o of s.o.slice(0, bad ? 1 : s.n)) await p.locator('.opts label').filter({ hasText: o }).click(); await tap(p, 'pall'); }
    else { for (const f of s.f) await p.fill(`[data-fld=${f}]`, bad ? 'X' : f === 'units' ? '8' : f === 'dob' ? s.c.dob.replace(/^0/, '') : s.c[f].toLowerCase()); await tap(p, 'pform'); }
    if (s.i === 3) await shot(p, 'auth-' + s.c.id); await tap(p, 'pn2'); } };
  const claim = async (p, bad) => { for (let i = 0; i < 9; i++) {
    if (i < 4) { const want = await game(p, () => { const c = DESK_T.game().cur, k = c.slip, x = c.slipLine; const m = { member: '1a', dob: '3', rel: '6', pa: '23', side: '21', link: '24E', units: '24G', total: '28' }; return k ? m[k] + (x == null ? '' : ':' + x) : 'clean'; }); await tap(p, 'box', bad ? '2' : want); if (!i) await shot(p, 'claim'); }
    else if (i === 4) { const L = await p.evaluate(() => DESK.LIFE); if (bad) await choose(p, 'life', L[3]); for (const x of L) await choose(p, 'life', x); }
    else await choose(p, 'rem', await p.evaluate(b => b ? DESK_T.game().cur[3][0] : DESK_T.game().cur[2], !!bad));
    await tap(p, 'cl'); } };
  const cost = async (p, bad) => { for (let i = 0; i < 6; i++) {
    if (i < 4) { const g = await game(p, () => { const g = DESK_T.game(); return { f: g.f, a: g.cur.a }; }); for (const f of g.f) await p.fill(`[data-m=${f}]`, String(bad ? g.a[f] + 1 : g.a[f])); await tap(p, 'pay'); if (i === 1) await shot(p, 'cost'); }
    else await choose(p, 'talk', await p.evaluate(b => DESK_T.game().cur[1][b ? 1 : 0], !!bad)); await tap(p, 'pn3'); } };

  // Independent parts run side by side.
  await Promise.all([(async () => {
  const p = await open({}, true); await shot(p, 'home'); check('shows who is signed in', /^AD/.test(await p.textContent('.bar .acctic')));
  const m = await p.evaluate(() => { const bad = []; for (const t of ['copay', 'ded', 'split', 'cap', 'oon']) for (let i = 0; i < 3000; i++) { const b = DESK_T.bill(t), a = b.a, ok = Object.values(a).every(x => x >= 0 && Math.abs(x * 100 - Math.round(x * 100)) < 1e-6) && Math.abs(a.w + a.p + a.i - b.ch) < 1e-6 && (t !== 'cap' || (a.p === b.cap && a.c > b.cap)) && (t !== 'split' || (a.d > 0 && a.c > 0)) && (t !== 'ded' || (a.i === 0 && a.d === b.al)); if (!ok) bad.push(JSON.stringify(b)); } return bad; });
  check('15,000 random bills add up to the charge', !m.length, m[0]);
  await play(p, 'code'); await tap(p, 'chk'); check('empty claim is not graded', /Not ready yet/.test(await txt(p))); for (let i = 0; i < 3; i++) await code(p); check('coding: perfect round', /12 of 12/.test(await txt(p)));
  const x1 = await xp(p); check('perfect round earns XP and the badge', x1 > 0 && await p.evaluate(() => !!CDG._load().p.s7.badges.claim)); await play(p, 'code'); for (let i = 0; i < 3; i++) await code(p); check('a second round the same day adds no XP', await xp(p) === x1);
  for (let r = 0; r < 2; r++) { await play(p, 'code'); for (let i = 0; i < 3; i++) await code(p); }
  check('all 10 visits come up in 4 rounds', await p.evaluate(() => Object.keys(JSON.parse(localStorage.clinicday1_desk).p.s7.seen).length) === 10);
  await play(p, 'code'); for (let i = 0; i < 3; i++) await code(p, true); check('coding: wrong codes score 0', /0 of 12/.test(await txt(p)), await txt(p));
  await p.goto(base); await p.click('.mi[href="insurance/"]'); await p.waitForSelector('.games'); check('the practice menu opens the desk', true);
  })(), (async () => {
  const q = await open(), ids = await q.evaluate(() => DESK.AUTH.map(a => a.id)); for (let i = 0; i < ids.length; i++) { await play(q, 'auth'); const n = await game(q, () => DESK_T.game().c.steps.length), id = await game(q, () => DESK_T.game().c.id); await auth(q); check('prior auth ' + id + ': perfect', (await txt(q)).includes(n + ' of ' + n), await txt(q)); }
  await play(q, 'auth'); await auth(q, true); check('prior auth: all wrong scores 0', /\n0 of \d/.test(await txt(q)), await txt(q));
  })(), (async () => {
  const q = await open();
  for (let i = 0; i < 12; i++) { await play(q, 'claim'); await claim(q); if (!/9 of 9/.test(await txt(q))) check('claims round ' + i, false, await txt(q)); } check('claims desk: 12 perfect rounds', true); await play(q, 'claim'); await claim(q, true); check('claims desk: all wrong scores 0', /\n0 of 9/.test(await txt(q)), await txt(q)); await shot(q, 'claim-end');
  })(), (async () => {
  const q = await open();
  for (let i = 0; i < 6; i++) { await play(q, 'cost'); await cost(q); if (!/14 of 14/.test(await txt(q))) check('cost round ' + i, false, await txt(q)); } check('who pays what: 6 perfect rounds', true); await play(q, 'cost'); await cost(q, true); check('who pays what: all wrong scores 0', /\n0 of 14/.test(await txt(q)), await txt(q));
  await tap(q, 'guide'); await shot(q, 'guide'); check('guide lists every denial', await q.evaluate(() => DESK.REMITS.every(r => document.querySelector('#app').textContent.includes(r[1]))));
  })(), (async () => {
  const d = await open({ viewport: { width: 360, height: 760 }, colorScheme: 'dark', hasTouch: true }), fits = async n => { check('no sideways scroll on a phone: ' + n, await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot(d, 'phone-' + n); };
  await fits('home'); for (const k of ['code', 'auth', 'claim', 'cost']) { await play(d, k); await fits(k); await tap(d, 'home'); } await tap(d, 'guide'); await fits('guide');
  })()]);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
