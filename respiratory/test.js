// Plays every respiratory lab activity in a real browser. Run: npm i playwright, then node respiratory/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS, ALL = ['peak', 'spiro', 'ox', 'neb', 'mdi'];
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { // Remember the steps being played, so the test can answer like a student who knows them.
      let spec; Object.defineProperty(window, 'RESP', { get: () => spec, set: v => { spec = v; for (const k in v.STATIONS) { const make = v.STATIONS[k].make; v.STATIONS[k].make = () => (window.last = make()); } const rq = v.readQ; window.reads = []; v.readQ = () => { const q = rq(); window.reads.push(q); return q; }; } }); });
    await p.goto(base + 'respiratory/'); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, txt = p => p.locator('#app').innerText(), tap = (p, a, v) => p.click(`[data-a="${a}"]` + (v !== undefined ? `[data-v="${v}"]` : ''));
  const xp = p => p.evaluate(() => { const d = CDG._load().p.s7; return d ? d.xp : 0; });
  const click = async (p, text) => { const l = p.locator('[data-a=ans]'), i = await l.evaluateAll((e, t) => e.findIndex(x => x.dataset.v === t), text); if (i < 0) throw Error('no answer: ' + text); await l.nth(i).click(); };
  // Plays the step on screen, right or wrong on purpose.
  const play = async (p, s, wrong, clock) => {
    if (s.t === 'c') return click(p, s.o[wrong ? 1 : 0]);
    if (s.t === 'tap') return p.click(`.spot[data-v="${wrong ? Object.keys(s.flaws)[0] : s.good}"] circle`);
    if (s.t === 'time') { if (!clock) return click(p, s.o[wrong ? 1 : 0]); if (!wrong) await p.clock.runFor(Math.ceil((s.from + s.span / 3) / s.speed * 1000)); return tap(p, 'now'); }
    if (s.t === 'slide') { if (!wrong) { await p.focus('#rg'); await p.keyboard.press('Home'); } return tap(p, 'check'); }
    if (s.t === 'num') { for (let i = 0; i < s.n.length; i++) await p.fill(`[data-n="${i}"]`, String(s.n[i] + (wrong ? 40 : 0))); return tap(p, 'check'); }
    if (s.t === 'order') { const want = wrong ? [s.items[1], s.items[0], ...s.items.slice(2)] : s.items; for (const w of want) await p.locator('[data-a=ord]').filter({ has: p.locator('span', { hasText: new RegExp('^' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) }).click(); return tap(p, 'check'); }
    if (s.t === 'multi') { for (let i = 0; i < 5; i++) if ((s.kinds[i] === 'good') !== !!wrong) await tap(p, 'tile', i); return tap(p, 'check'); }
    throw Error('unknown step ' + s.t);
  };
  const station = async (p, k, o = {}) => {
    await tap(p, 'play', k); const c = await p.evaluate(() => window.last);
    for (let i = 0; i < c.steps.length; i++) {
      const s = c.steps[i]; if (o.shots && s.t !== 'c') await shot(p, o.shots + k + '-' + i + '-ask', true);
      await play(p, s, o.wrong, o.clock); const f = await p.textContent('#fb .fb'); if (o.wrong ? !/Not the best choice.*Best: .*Why: ./.test(f) : !/^Right.*Why: ./.test(f)) check(k + ' step ' + i + ' feedback', false, s.s + ' | ' + f);
      if (/undefined|NaN/.test(await txt(p))) check(k + ' step ' + i + ' text', false, await txt(p)); if (o.shots && (s.t !== 'c' || s.ox)) await shot(p, o.shots + k + '-' + i + '-done', true); await tap(p, 'next');
    }
    return { c, t: await txt(p) };
  };
  const p = await open({}, true); await shot(p, 'home', true); check('shows who is signed in', /^AD/.test(await p.textContent('.bar .acctic')));
  await p.click('#ut');
  for (const k of ALL) { const r = await station(p, k, { shots: 'd-' }); check(k + ': every step right with no clocks', r.t.includes(r.c.steps.length + ' of ' + r.c.steps.length), r.t); await tap(p, 'home'); }
  check('stations give XP', await xp(p) > 0); check('a perfect station earns the badge', await p.evaluate(() => !!CDG._load().p.s7.badges.breath));
  const x = await xp(p); await station(p, 'ox'); await tap(p, 'home'); check('same activity again today gives no more XP', await xp(p) === x);
  const rounds = Object.values(await p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1_out') || '{}').s7) || {});
  check('every round is saved with AMCA categories that add up', rounds.length === 6 && rounds.every(w => /^Respiratory: /.test(w.what) && w.done && w.groups.every(g => Object.keys(g.a).every(k => ['3.01', '3.03', '3.04', '3.06'].includes(k)) && Object.values(g.a).reduce((n, a) => n + a[1], 0) === g.n)), JSON.stringify(rounds.slice(0, 1)));
  // The saved name, the menu line, assignments, the study plan and the progress page agree.
  await p.goto(base); const hook = await p.evaluate(() => { const it = MENU.flatMap(g => g.items).find(i => i.href === 'respiratory/'), work = Object.values(JSON.parse(localStorage.getItem('clinicday1_out')).s7).map(w => Object.assign({ at: Date.now() }, w)); return { did: it && it.did, a: !!window.ASSIGN && ASSIGN.activities().find(a => a.go === 'respiratory/'), done: work.every(w => w.what.indexOf(it.did) === 0), res: window.ASSIGN && ASSIGN.result({ at: 0, match: it.did, exact: false, due: '2099-01-01' }, work) }; });
  check('teachers can assign it and finishing it counts', hook.a && hook.done && hook.res && hook.res.best === 100, JSON.stringify(hook));
  check('it is in the study plan', await p.evaluate(() => { const now = new Date(2027, 0, 4); let hit = false; for (let d = 0; d < 60; d++) if (PLAN.build([], new Date(+now + d * 864e5), '').items.some(i => i.href === 'respiratory/')) hit = true; return hit; }));
  await p.goto(base + 'my.html'); check('the progress page links to all three 3.03 labs', await p.evaluate(() => { const h = PROG.catTable(PROG.cats([]), true); return ['specimens/', 'phlebotomy/', 'respiratory/'].every(x => h.includes('href="' + x + '"')); }));
  // Every variation of every station is correct and winnable: play many wrong and right rounds.
  const seen = new Set(); await Promise.all(ALL.map(async k => { const q = await open(); await q.click('#ut');
    for (let r = 0; r < 14; r++) { const wrong = r % 2 === 1, g = await station(q, k, { wrong }), n = g.c.steps.length; if (!g.t.includes((wrong ? 0 : n) + ' of ' + n)) check(k + ' score on round ' + r, false, g.t); seen.add(k + g.c.steps.map(s => s.q + s.o).join().length); await tap(q, 'home'); } await q.context().close(); }));
  check('many station variations scored correctly', seen.size > 15, seen.size);
  const q = await open(); await q.click('#ut');
  for (const [k, n] of [['read', 10], ['read', 10], ['read', 10], ['know', 8], ['know', 8], ['know', 8]]) {
    await tap(q, 'play', k); for (let i = 0; i < n; i++) { const ask = await q.textContent('.ask'), v = await q.locator('[data-a=ans]').evaluateAll(e => e.map(x => x.dataset.v)); if (new Set(v).size !== v.length) check('choices are all different: ' + ask, false, v.join(' / '));
      const a = await q.evaluate(([t, v]) => { const l = reads.concat(RESP.KNOW).filter(x => x.q === t && x.o.length === v.length && x.o.every(o => v.includes(o))); const pic = (document.querySelector('.pic [aria-label]') || { getAttribute: () => '' }).getAttribute('aria-label'); return l.find(x => x.meter ? pic.includes('at ' + x.meter + '.') : x.ox ? pic.includes('Oxygen ' + x.ox[0] + ' ') : x.curve ? pic.includes({ good: 'levels off flat', cough: 'bumps', early: 'still climbing', slow: 'creeps', leak: 'sinks' }[x.curve]) : true).o[0]; }, [ask, v]);
      if (i === 0) await shot(q, k); await click(q, a); if (!/^Right/.test(await q.textContent('#fb .fb'))) check(k + ': ' + ask, false, a); await tap(q, 'next'); }
    check(k + ' round', (await txt(q)).includes(n + ' of ' + n), await txt(q)); await tap(q, 'home');
  }
  check('zones and limits hold for every made-up patient', await q.evaluate(() => { for (let i = 0; i < 3000; i++) { const s = RESP.STATIONS.peak.make().steps, m = s.find(x => x.meters), z = s.find(x => x.s === 'Zone and next step'), pc = s.find(x => x.unit === '%').n[0], top = Math.max(...m.n); if (!m.n.every(v => v >= 60 && v <= 700) || !s.find(x => x.s === 'Highest reading used').o[0].startsWith(top + ' ') || !z.o[0].startsWith(pc >= 80 ? 'Green' : pc >= 50 ? 'Yellow' : 'Red')) return false; for (const st of Object.values(RESP.STATIONS)) for (const x of st.make().steps) if (x.t === 'c' && new Set(x.o).size !== x.o.length) return false; const r = RESP.STATIONS.spiro.make().steps, p = r.find(x => x.unit === '%').n[0]; if ((p < 70) !== /below/.test(r.find(x => /normal/.test(x.s)).o[0]) || p > 80) return false; } return true; }));
  // Checks before an answer is graded.
  await tap(q, 'play', 'peak'); for (const s of await q.evaluate(() => last.steps)) { if (s.t === 'num') { await tap(q, 'check'); check('an empty reading is not graded', /Type a number/.test(await q.textContent('#need')) && !await q.locator('#fb .fb').count()); break; } await play(q, s); await tap(q, 'next'); } await tap(q, 'home');
  await tap(q, 'play', 'mdi'); for (const s of await q.evaluate(() => last.steps)) { if (s.t === 'order') { await tap(q, 'ord', 0); await tap(q, 'check'); check('an unfinished order is not graded', /left/.test(await q.textContent('#need')) && !await q.locator('#fb .fb').count()); await tap(q, 'ord', 0); check('a second tap takes the number away', await q.textContent('[data-a=ord][data-v="0"] i') === ''); break; } await play(q, s); await tap(q, 'next'); }
  // With clocks on: early, on time and too late.
  const t = await open(); await t.clock.install(); await t.reload();
  for (const k of ['ox', 'neb', 'mdi']) { const g = await station(t, k, { clock: true }); check(k + ': right with the clock running', g.t.includes(g.c.steps.length + ' of ' + g.c.steps.length), g.t); await tap(t, 'home'); }
  for (const k of ['ox', 'neb', 'mdi']) { await tap(t, 'play', k); for (const s of await t.evaluate(() => last.steps)) { if (s.t === 'time') { await t.clock.runFor(1500); await shot(t, k + '-early'); await t.clock.runFor((s.from + s.span / 2) / s.speed * 1000 - 1500); await shot(t, k + '-ready'); await t.clock.runFor(20000); break; } await play(t, s); await tap(t, 'next'); } check(k + ': waiting too long is a miss', /Too late/.test(await t.textContent('#fb'))); await tap(t, 'home'); }
  await tap(t, 'play', 'ox'); for (const s of await t.evaluate(() => last.steps)) { if (s.t === 'time') { await tap(t, 'now'); check('pressing early is a miss', /Too early/.test(await t.textContent('#fb'))); break; } await play(t, s); await tap(t, 'next'); }
  const m = await open({ viewport: { width: 375, height: 740 }, colorScheme: 'dark', hasTouch: true }), wide = async n => { if (!await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) check('no sideways scroll on a phone: ' + n, false); };
  await shot(m, 'phone-home', true); await wide('home'); await m.click('#ut'); await tap(m, 'guide'); await shot(m, 'phone-guide', true); await wide('guide'); await tap(m, 'home');
  for (const k of ALL) { do { if (await m.locator('.top [data-a=home]').count()) await tap(m, 'home'); await tap(m, 'play', k); } while (k === 'ox' && !await m.evaluate(() => last.steps.some(s => s.t === 'tap'))); for (const s of await m.evaluate(() => last.steps)) { await wide(k + ' ' + s.s); if (s.t !== 'c') await shot(m, 'phone-' + k + '-' + s.t, true); if (s.t === 'tap') { await m.focus(`.spot[data-v="${s.good}"]`); await m.keyboard.press('Enter'); check('spots work from the keyboard', /^Right/.test(await m.textContent('#fb .fb'))); } else await play(m, s); await wide(k + ' ' + s.s + ' answered'); await tap(m, 'next'); } await wide(k + ' score'); await tap(m, 'home'); }
  await m.goto(base); await m.click('.mi[href="respiratory/"]'); await m.waitForSelector('.games'); check('the practice menu opens the lab', true);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
