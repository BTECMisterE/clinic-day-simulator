// Plays every specimen lab activity in a real browser. Run: npm i playwright, then node specimens/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { // Remember the steps of the round being played, so the test can answer like a student who knows them.
      let spec; Object.defineProperty(window, 'SPEC', { get: () => spec, set: v => { spec = v; for (const k in v.STATIONS) { const make = v.STATIONS[k].make; v.STATIONS[k].make = () => (window.last = make()); } const rq = v.readQ; window.reads = []; v.readQ = () => { const q = rq(); window.reads.push(q); return q; }; } }); });
    await p.goto(base + 'specimens/'); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, txt = p => p.locator('#app').innerText(), tap = (p, a, v) => p.click(`[data-a="${a}"]` + (v ? `[data-v="${v}"]` : ''));
  const xp = p => p.evaluate(() => { const d = CDG._load().p.s7; return d ? d.xp : 0; });
  const click = async (p, text) => { const l = p.locator('[data-a=ans]'), i = await l.evaluateAll((e, t) => e.findIndex(x => x.dataset.v === t), text); if (i < 0) throw Error('no answer: ' + text); await l.nth(i).click(); };
  // Plays the step on screen, right or wrong on purpose.
  const play = async (p, s, wrong, clock) => {
    if (s.t === 'c') return click(p, s.o[wrong ? 1 : 0]);
    if (s.t === 'tap') { const t = s.pic === 'throat' ? (wrong ? ['tongue'] : ['tl', 'back', 'tr']) : (wrong ? ['index-mid'] : ['ring-side']); for (const v of t) await p.click(`.spot[data-v="${v}"] circle`); return; }
    if (s.t === 'time') { if (!clock) return click(p, s.o[wrong ? 1 : 0]); if (!wrong) await p.clock.runFor(Math.ceil((s.from + (s.to - s.from) / 3) / s.speed * 1000)); return tap(p, 'now'); }
    if (s.t === 'strip') { for (const i of s.bad) await tap(p, 'pad', String(i)); if (wrong) await tap(p, 'pad', String([0, 1, 2, 3].find(i => !s.bad.includes(i)))); return tap(p, 'check'); }
  };
  const station = async (p, k, o = {}) => {
    await tap(p, 'play', k); const c = await p.evaluate(() => window.last);
    for (let i = 0; i < c.steps.length; i++) { await play(p, c.steps[i], o.wrong, o.clock); const f = await p.textContent('#fb .fb'); if (o.wrong ? !/Not the best choice.*Why: ./.test(f) : !/Right.*Why: ./.test(f)) check(k + ' step ' + i + ' feedback', false, c.steps[i].s + ' | ' + f); if (i === 0 || c.steps[i].t !== 'c' || c.steps[i].cass || c.steps[i].meter || c.steps[i].card) await shot(p, k + '-' + i + (o.wrong ? '-wrong' : '')); await tap(p, 'next'); }
    return { c, t: await txt(p) };
  };
  const p = await open({}, true); await shot(p, 'home', true); check('shows who is signed in', /^AD/.test(await p.textContent('.bar .acctic')));
  await p.click('#ut');
  for (const k of ['urine', 'strep', 'flu', 'glucose', 'stool']) {
    const r = await station(p, k); check(k + ': every step right with no clocks', r.t.includes(r.c.steps.length + ' of ' + r.c.steps.length), r.t); await tap(p, 'home');
  }
  check('stations give XP', await xp(p) > 0); check('a clean station earns the badge', await p.evaluate(() => !!CDG._load().p.s7.badges.specimen));
  const x = await xp(p); await station(p, 'urine'); await tap(p, 'home'); check('same activity again today gives no more XP', await xp(p) === x);
  const sent = await p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1_out') || '{}').s7);
  const rounds = Object.values(sent || {}); check('every round is saved with AMCA categories', rounds.length === 6 && rounds.every(w => /^Specimens: /.test(w.what) && w.groups.every(g => g.a && Object.keys(g.a).every(k => k === '3.01' || k === '3.03'))), JSON.stringify(rounds.slice(0, 1)));
  // Every variation of every station is correct and winnable: play many wrong and right rounds.
  const q = await open(); await q.click('#ut'); const seen = new Set();
  for (let r = 0; r < 12; r++) for (const k of ['urine', 'strep', 'flu', 'glucose', 'stool']) {
    const wrong = r % 2 === 1, g = await station(q, k, { wrong }), n = g.c.steps.length; if (!g.t.includes((wrong ? 0 : n) + ' of ' + n)) check(k + ' score on round ' + r, false, g.t); seen.add(k + g.c.steps.length + (g.c.steps.find(s => s.meter) || {}).meter); await tap(q, 'home');
  }
  check('many station variations scored correctly', seen.size > 6, [...seen].join(' '));
  for (let r = 0; r < 4; r++) {
    await tap(q, 'play', 'read'); await q.evaluate(() => 0);
    for (let i = 0; i < 10; i++) { const ask = await q.textContent('.ask'), v = await q.locator('[data-a=ans]').evaluateAll(e => e.map(x => x.dataset.v)), pic = await q.evaluate(() => (document.querySelector('.pic [aria-label]') || { getAttribute: () => '' }).getAttribute('aria-label'));
      // Answer from the picture alone, the way a student reads it.
      let a; if (/cassette|Test cassette/.test(pic)) { const L = (pic.match(/Lines at ([CTAB and]+)/) || [, ''])[1], flu = v.some(x => /flu A/.test(x)); a = !/C/.test(L) ? 'Invalid' : flu ? (/A/.test(L) ? 'Positive for flu A' : /B/.test(L) ? 'Positive for flu B' : 'Negative for A and B') : /T/.test(L) ? 'Positive' : 'Negative'; }
      else if (/meter/.test(pic)) { const m = +pic.match(/\d+/)[0]; a = m > 400 ? 'Critical. Get the provider now' : m < 70 ? 'Low. Tell the provider now' : m > 99 ? 'High. Flag it for the provider' : 'Within the fasting range'; }
      else if (/stool/.test(pic)) a = /no blue/.test(pic) ? 'Negative' : 'Positive';
      else a = pic.match(/colored like (.*) on the chart/)[1];
      if (i < 3 && r === 0) await shot(q, 'read-' + i); await click(q, a); if (!/Right/.test(await q.textContent('#fb b'))) check('read the result: ' + ask, false, pic + ' | ' + a); await tap(q, 'next'); }
    check('read the result round ' + (r + 1), /10 of 10/.test(await txt(q)), await txt(q)); await tap(q, 'home');
  }
  for (let r = 0; r < 4; r++) {
    await tap(q, 'play', 'collect');
    for (let i = 0; i < 8; i++) { const ask = await q.textContent('.ask'); const a = await q.evaluate(t => SPEC.COLLECT.find(x => x.q === t).o[0], ask); await click(q, a); if (r === 0 && i === 0) await shot(q, 'collect'); await tap(q, 'next'); }
    check('collect and label round ' + (r + 1), /8 of 8/.test(await txt(q)), await txt(q)); await tap(q, 'home');
  }
  // With clocks on: pressing early, on time and too late.
  const t = await open(); await t.clock.install(); await t.reload();
  for (const k of ['urine', 'strep', 'stool']) { const g = await station(t, k, { clock: true }); check(k + ': right with the clock running', g.t.includes(g.c.steps.length + ' of ' + g.c.steps.length), g.t); await tap(t, 'home'); }
  const early = await station(t, 'urine', { clock: true, wrong: true }); check('pressing early is a miss', /Glucose read on time \(missed\)/.test(early.t), early.t); await tap(t, 'home');
  await tap(t, 'play', 'urine'); const u = await t.evaluate(() => window.last); for (const s of u.steps) { if (s.t === 'time') break; await play(t, s); await tap(t, 'next'); } await t.clock.runFor(20000); check('waiting too long is a miss', /Too late/.test(await t.textContent('#fb'))); await shot(t, 'late');
  const m = await open({ viewport: { width: 375, height: 740 }, colorScheme: 'dark', hasTouch: true }); const wide = async n => check('no sideways scroll on a phone: ' + n, await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await shot(m, 'phone-home'); await wide('home'); await m.click('#ut'); await tap(m, 'guide'); await shot(m, 'phone-guide', true); await wide('guide'); await tap(m, 'home');
  await tap(m, 'play', 'urine'); const mu = await m.evaluate(() => window.last); for (const s of mu.steps) { if (s.t === 'strip') { await tap(m, 'words'); await shot(m, 'phone-strip', true); await wide('strip'); } await play(m, s); await tap(m, 'next'); } await wide('score'); await tap(m, 'home');
  await tap(m, 'play', 'glucose'); const mg = await m.evaluate(() => window.last); for (const s of mg.steps) { if (s.t === 'tap') { await m.focus('.spot[data-v="middle-side"]'); await m.keyboard.press('Enter'); check('spots work from the keyboard', /Right/.test(await m.textContent('#fb'))); await shot(m, 'phone-hand', true); await wide('hand'); break; } await play(m, s); await tap(m, 'next'); }
  await m.goto(base); await m.click('.mi[href="specimens/"]'); await m.waitForSelector('.games'); check('the practice menu opens the lab', true);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
