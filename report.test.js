// Checks the "Report a problem" button on every page. Run: npm i playwright, then node report.test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
const find = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.name[0] === '.' || e.name === 'node_modules' ? [] : e.isDirectory() ? find(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch();
  const open = async (f, w = 1180) => {
    const c = await b.newContext({ viewport: { width: w, height: 800 } }); await c.route(/fonts\.g|gstatic|docs\.google/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all'));
    await c.addInitScript(() => { if (!localStorage.getItem('clinicday1_user')) localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' })); window.open = u => { window.sent = u; return null; }; });
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(base + f); return p;
  };
  const sent = async p => { const u = new URL(await p.evaluate(() => window.sent)).searchParams; return { who: u.get('entry.1449324794'), what: u.get('entry.1907294216'), where: u.get('entry.1163963976') }; };
  for (const f of find('')) {
    const main = f === 'index.html', p = await open(f), btn = p.getByRole('button', { name: 'Report a problem' });
    check(f + ': one button', await btn.count() === 1, await btn.count()); if (await btn.count() !== 1) continue;
    await btn.click(); await p.getByLabel('What went wrong').fill('Test & check #1'); await p.getByRole('button', { name: 'Send report' }).click();
    const s = await sent(p), page = main ? 'Clinic day' : (await p.title()).split(/ [·-] /)[0] + ' (' + f + ')', alt = page.replace('index.html', '');
    check(f + ': report names the page', s.what === 'Test & check #1' && (s.where.includes('Page: ' + page) || s.where.includes('Page: ' + alt)), JSON.stringify(s));
    check(f + ': report names the student', s.who === 'Ana Diaz', s.who);
    if (!main) { await p.keyboard.press('Escape'); check(f + ': Escape closes it', await btn.isVisible()); await p.emulateMedia({ media: 'print' }); check(f + ': not printed', !await btn.isVisible()); }
    check(f + ': no page errors', !p.errs.length, p.errs.join(' ; '));
    await p.context().close();
    const m = await open(f, 390); const over = await m.evaluate(() => { const h = document.querySelector('#report'); if (!h) return 0; const w = document.documentElement.scrollWidth; h.remove(); return w - document.documentElement.scrollWidth; }); check(f + ': adds no sideways scroll on a phone', over <= 0, over); await m.context().close();
  }
  // Which activity is open, script errors, and typing that must not reach the page.
  const p = await open('ekg/', 390); await p.evaluate(() => { window.keys = 0; addEventListener('keydown', () => window.keys++); setTimeout(() => { throw new Error('boom'); }, 0); });
  await p.locator('[data-a="play"], .games button').first().click(); const h = (await p.locator('h1:visible, h2[data-f]:visible').first().innerText()).trim();
  await p.getByRole('button', { name: 'Report a problem' }).click(); await p.getByLabel('What went wrong').pressSequentially('abc 1'); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'report-phone.png') });
  await p.getByRole('button', { name: 'Send report' }).click(); const s = await sent(p);
  check('report names the open activity', h !== 'EKG lab' && s.where.includes('Screen: ' + h), h + ' | ' + s.where); check('report includes script errors', /boom/.test(s.where), s.where); check('typing stays in the box', await p.evaluate(() => window.keys) === 0);
  if (SHOTS) for (const [f, n] of [['phlebotomy/', 'lab'], ['live/', 'live'], ['assignments.html', 'assignments'], ['live/paperwork.html', 'paperwork']]) { const q = await open(f); await q.screenshot({ path: path.join(SHOTS, 'report-' + n + '.png') }); }
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
