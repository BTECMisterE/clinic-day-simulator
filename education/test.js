// Plays every patient education case in a real browser. Run: npm i playwright, then node education/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 860 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'education/'); return p; };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); }, txt = p => p.locator('#app').innerText();
  // Plays one round. Answers with the best choice, or with a wrong one. Returns the case id.
  const play = async (p, k, wrong, snap) => {
    if (!await p.locator(`[data-a=play][data-v=${k}]`).count()) await p.click('[data-a=home]');
    await p.click(`[data-a=play][data-v=${k}]`); const c = await p.evaluate(() => TEACH_T.game().c);
    for (let i = 0; i < c.steps.length; i++) {
      await p.click(`[data-a=pick][data-v="${wrong ? 1 + i % 2 : 0}"]`);
      const f = await p.textContent('#fb'), s = c.steps[i];
      if (wrong ? !(f.startsWith('Not the best choice') && f.includes(s.o[1 + i % 2][1]) && f.includes(s.o[0][1])) : !(f.startsWith('Best choice') && f.includes(s.o[0][1]))) check(c.id + ' feedback ' + i, false, f);
      if (!await p.isDisabled('[data-a=pick][data-v="0"]')) check(c.id + ' first answer is final', false);
      if (snap && i === 1) await shot(p, snap);
      await p.click('[data-a=next]');
    }
    const t = await txt(p); check(c.id + (wrong ? ': all wrong scores 0' : ': all best is perfect'), t.includes((wrong ? '0' : c.steps.length) + ' of ' + c.steps.length), t.slice(0, 200));
    return c.id;
  };
  const p = await open({}, true); await shot(p, 'edu-home'); check('shows who is signed in', /^AD/.test(await p.textContent('.bar .acctic')));
  const all = await p.evaluate(() => Object.entries(TEACH).map(([k, g]) => [k, g.cases.map(c => c.id)]));
  const data = await p.evaluate(() => Object.values(TEACH).flatMap(g => g.cases.flatMap(c => c.steps)));
  check('every step has 3 different choices, each with a reason', data.every(s => s.o.length === 3 && new Set(s.o.map(o => o[0])).size === 3 && s.o.every(o => o[1])));
  const longest = data.filter(s => s.o[0][0].length > Math.max(s.o[1][0].length, s.o[2][0].length)).length;
  check('the best choice is not given away by its length', longest / data.length < 0.34, longest + ' of ' + data.length);
  for (const [k, ids] of all) { const got = []; for (let i = 0; i < ids.length; i++) got.push(await play(p, k, false, i ? null : 'edu-right-' + k)); check(k + ': every patient comes up before any repeats', new Set(got).size === ids.length, got.join()); await play(p, k, true, k === 'home' ? 'edu-wrong' : null); if (k === 'home') await shot(p, 'edu-results'); }
  const xp = () => p.evaluate(() => CDG._load().p.s7.xp), x = await xp(); check('a round earns XP', x > 0); await play(p, 'home'); check('a second round the same day adds no XP', await xp() === x);
  const work = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('clinicday1_out')).s7));
  check('saved progress counts toward care coordination (4.03)', work.length > 0 && work.every(w => w.what.startsWith('Patient education: ') && w.groups[0].a['4.03'][1] === w.groups[0].n), JSON.stringify(work[0]));
  await p.click('[data-a=home]'); await p.click('[data-a=guide]'); check('the how-to-teach guide opens', /Teach-back/.test(await txt(p))); await shot(p, 'edu-guide');
  await p.goto(base); await p.click('.mi[href="education/"]'); await p.waitForSelector('.games'); check('the practice menu opens the module', true);
  const g = await open(); await play(g, 'diet'); check('a guest can practice and nothing is saved', !await g.evaluate(() => localStorage.getItem('clinicday1_out')));
  const d = await open({ viewport: { width: 360, height: 760 }, colorScheme: 'dark', hasTouch: true }), fits = async n => { check('no sideways scroll on a phone: ' + n, await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot(d, 'edu-phone-' + n); };
  await fits('home'); await d.click('[data-a=play][data-v=refer]'); await d.click('[data-a=pick][data-v="1"]'); await fits('choice');
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
