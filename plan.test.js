// Checks the daily study plan in a real browser. Run: npm i playwright, then node plan.test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (url = '', o = {}, signed = true) => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (signed) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + url); return p; };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  let p = await open();
  // The plan itself, with made-up work.
  const run = (now, work, set = '') => p.evaluate(([now, work, set]) => PLAN.build(work, new Date(now), set), [now, work, set]);
  const w = (at, id, ok, n, what = 'x') => ({ at: Date.parse(at), what, mode: 'shift', groups: [{ l: 'x', ok, n, a: { [id]: [ok, n] } }] });
  let r = await run('2026-12-28T09:00', []);
  check('a new student gets three things, the biggest subject first', r.items.length === 3 && r.items[0].cat === 'Specimens and diagnostic testing' && new Set(r.items.map(x => x.cat)).size === 3, JSON.stringify(r.items));
  check('no exam day set: counts down to April without naming a day', r.countdown === '94 days until April, your CMAC exam month', r.countdown);
  check('in April with no day set', (await run('2027-04-10T09:00', [])).countdown === 'April is your CMAC exam month');
  check('after April with no day set, no countdown', (await run('2027-05-02T09:00', [])).countdown === '');
  check('with a day set', (await run('2027-04-13T23:00', [], '2027-04-14')).countdown === 'Your CMAC exam is tomorrow' && /^105 days until your CMAC exam on April 14$/.test((await run('2026-12-30T09:00', [], '2027-04-14')).countdown));
  const old = [w('2026-12-20T09:00', '3.03', 19, 20), w('2026-12-20T10:00', '3.06', 1, 10)];
  r = await run('2026-12-28T09:00', old);
  check('a strong subject drops off the top and a weak one rises', r.items[0].cat !== 'Specimens and diagnostic testing' && (await run('2026-12-28T09:00', [w('2026-12-20T09:00', '3.06', 0, 10), w('2026-12-20T09:00', '3.03', 20, 20)])).items[0].cat !== 'Specimens and diagnostic testing');
  const first = r.items[0].cat, id = await p.evaluate(n => PROG.CATS.find(c => c.n === n).id, first);
  const after = await run('2026-12-28T15:00', old.concat(w('2026-12-28T11:00', id, 10, 10)));
  check('work done today ticks the item and the list stays put', after.items.map(x => x.cat).join() === r.items.map(x => x.cat).join() && after.items[0].done && !after.items[1].done, JSON.stringify(after.items));
  check('too little work does not tick it', !(await run('2026-12-28T15:00', old.concat(w('2026-12-28T11:00', id, 2, 2)))).items[0].done);
  const seen = new Set(); for (let d = 1; d <= 7; d++) (await run(`2027-01-0${d}T09:00`, [])).items.forEach(x => seen.add(x.cat));
  check('a week covers at least seven subjects', seen.size >= 7, seen.size);
  check('Friday near the exam has a practice exam', /Practice exam/.test((await run('2027-03-05T09:00', [])).items[2].name) && !/Practice exam/.test((await run('2027-01-08T09:00', [])).items[2].name));
  const hrefs = new Set(); for (let d = 10; d < 28; d++) (await run(`2027-01-${d}T09:00`, [])).items.forEach(x => hrefs.add(x.href));
  for (const h of hrefs) check('link works: ' + h, h.startsWith('./#go=') ? await p.evaluate(k => MENU.some(g => g.items.some(i => i.set === k)), h.slice(6)) : (await p.request.get(base + h.split('#')[0])).ok());
  // On the pages.
  await p.evaluate(() => localStorage.setItem('clinicday1_seen', JSON.stringify({ who: 's7', at: Date.now(), m: {} })));
  // With no server here, hand the side bar its saved work directly.
  const stub = q => q.addInitScript(() => { let a; Object.defineProperty(window, 'ACCT', { configurable: true, get: () => a, set: v => { v.ready = Promise.resolve(true); v.email = () => 'ana@example.com'; v.recent = () => Promise.resolve([]); a = v; } }); });
  for (const [n, o] of [['computer', {}], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true }], ['dark', { colorScheme: 'dark' }]]) {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' })));
    const q = await c.newPage(); q.on('pageerror', e => errs.push(e.message)); await stub(q); await q.goto(base); await q.waitForSelector('.plan li'); await shot(q, 'plan-' + n);
    check(n + ': three items in the side bar, nothing spills sideways', await q.locator('#track .plan li').count() === 3 && await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (n === 'computer') {
      const quiz = await q.getAttribute('.plan a[href^="study/#amca="]', 'href').catch(() => null);
      if (quiz) { await q.click(`.plan a[href="${quiz}"]`); await q.waitForSelector('.ask'); check('a quiz link opens a 10-question quiz', /Question 1 of 10/.test(await q.textContent('#app'))); await q.reload(); await q.waitForSelector('h1'); check('reload goes to the study start screen', !await q.locator('.ask').count()); }
      else check('a quiz link is on the plan', false);
      await q.goto(base); await q.waitForSelector('.plan li'); await q.evaluate(() => { location.hash = '#go=vital'; }); check('a shift link opens its form and hides the plan', await q.isVisible('#pickd') && !await q.isVisible('.plan'));
    }
    await c.close();
  }
  p = await open('', {}, false); check('signed out: no plan', !await p.isVisible('.plan'));
  p = await open('study/#amca=3.06', {}, false); check('the quiz link works signed out too', /Question 1 of 10/.test(await p.textContent('#app')));
  check('no page errors', !errs.length, errs.join(' | '));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
