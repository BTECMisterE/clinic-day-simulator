// Plays every office skills topic in a real browser. Run: npm i playwright, then node office/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 860 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'office/'); return p; };
  const txt = p => p.locator('#app').innerText(), shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'office-' + n + '.png'), fullPage: true }); };
  const play = async (p, k, wrong) => {
    if (!await p.locator(`[data-a=play][data-v=${k}]`).count()) await p.click('[data-a=home]'); await p.click(`[data-a=play][data-v=${k}]`); const L = await p.evaluate(() => OFFICE_T.game().L);
    for (let i = 0; i < L.length; i++) { const s = L[i];
      if (s.o) await p.click(`[data-a=pick][data-v="${wrong ? 1 + i % 2 : 0}"]`);
      else {
        if (s.tick) { if (i % 2) { await p.click('[data-a=check]'); if (!/at least one/.test(await p.textContent('#fb'))) check('an empty answer is not graded', false); } for (let j = 0; j < s.tick.length; j++) if (s.tick[j][1] !== !!wrong) await p.click(`[data-a=tick][data-v="${j}"]`); }
        if (s.num) for (let j = 0; j < s.num.length; j++) await p.fill('#n' + j, wrong ? '1' : j % 2 ? String(s.num[j][1].toFixed(2)) : '$' + s.num[j][1].toLocaleString('en-US', { minimumFractionDigits: 2 }));
        if (s.order && !wrong) for (let j = 0; j < s.order.length; j++) for (let at = await p.evaluate(x => OFFICE_T.game().o.indexOf(x), s.order[j]); at > j; at--) await p.click(`[data-a=move][data-v="${at}"][data-d="-1"]`);
        if (SHOTS && !wrong) await shot(p, k + '-' + i); await p.click('[data-a=check]');
      }
      if (SHOTS && !wrong && s.o && s.doc) await shot(p, k + '-' + i);
      const f = await p.textContent('#fb'); if (!f.startsWith(wrong ? 'Not quite' : 'Right') || !f.includes('Hartman p')) check(k + ' feedback for ' + s.s, false, f); await p.click('[data-a=next]'); }
    return (await txt(p)).includes((wrong ? 0 : L.length) + ' of ' + L.length); };
  const p = await open({}, true), keys = await p.evaluate(() => Object.keys(OFFICE)); await shot(p, 'home');
  const bad = await p.evaluate(() => { const out = []; for (const k in OFFICE) for (let n = 0; n < 300; n++) OFFICE[k].make().forEach(s => { const kinds = ['o', 'order', 'num', 'tick'].filter(x => s[x]).length; if (kinds !== 1 || !s.pg || !s.s || (s.o ? s.o.length !== 3 || new Set(s.o.map(x => x[0])).size !== 3 : !s.why) || (s.order && new Set(s.order).size !== s.order.length) || (s.num && s.num.some(x => !(x[1] > 0))) || (s.tick && !s.tick.some(x => x[1]))) out.push(k + ': ' + s.s); if (/by number/.test(s.s) && s.order.some((x, i) => i && +x <= +s.order[i - 1])) out.push('number order'); if (/terminal/.test(s.s)) { const g = s.order.map(x => x.split('-').reverse().join('')); if (g.some((x, i) => x.length !== 6 || (i && x <= g[i - 1]))) out.push('terminal order ' + s.order); } if (/by name/.test(s.s) && [...s.order].sort().join() !== s.order.join()) out.push('name order ' + s.order); }); return [...new Set(out)]; });
  check('300 rounds of each topic are well formed', !bad.length, bad.join('; '));
  for (const k of keys) { check(k + ': all right is a perfect score', await play(p, k)); check(k + ': all wrong scores 0', await play(p, k, true)); }
  const xp = () => p.evaluate(() => CDG._load().p.s7.xp), x = await xp(); check('a round earns XP', x > 0); await play(p, 'filing'); check('a second round the same day adds no XP', await xp() === x);
  const work = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('clinicday1_out')).s7)), cats = new Set(work.flatMap(w => w.groups.flatMap(g => Object.keys(g.a)))); check('saved progress counts toward records, billing and office management', work.every(w => w.what.startsWith('Office skills: ')) && ['4.02', '4.04', '4.05'].every(c => cats.has(c)), [...cats].join());
  await p.goto(base); await p.click('.mi[href="office/"]'); await p.waitForSelector('.games'); check('the practice menu opens the page', true);
  const g = await open(); await play(g, 'filing'); check('a guest can practice and nothing is saved', !await g.evaluate(() => localStorage.getItem('clinicday1_out')));
  const d = await open({ viewport: { width: 360, height: 760 }, colorScheme: 'dark' }), fits = async n => { check('no sideways scroll on a phone: ' + n, await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot(d, 'phone-' + n); };
  await fits('home'); for (const k of ['filing', 'deposit', 'writing']) { await d.click(`[data-a=play][data-v=${k}]`); await fits(k); await d.click('[data-a=home]'); }
  check('every second practice link on the progress page has an address and a name', !/and: \[[^[]/.test(fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8')));
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
