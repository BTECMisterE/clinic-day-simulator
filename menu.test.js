// Checks the practice menu in a real browser. Run: npm i playwright, then node menu.test.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async o => { const c = await b.newContext({ viewport: { width: 1180, height: 900 }, ...o }); await c.route(/fonts\.g/, r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, cur = p => p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1') || '{}'));
  let p = await open(); await shot(p, 'menu', true); const items = await p.evaluate(() => MENU.flatMap(g => g.items));
  for (const x of items.filter(x => x.href)) check('page exists: ' + x.href, (await p.request.get(base + x.href)).ok());
  check('every built-in shift type is on the menu', await p.evaluate(() => [...document.querySelector('#set').options].every(o => MENU.some(g => g.items.some(i => i.set === o.value)))));
  for (const x of items.filter(x => x.set)) {
    const q = await open(); await q.click(`[data-set=${x.set}]`); check(x.name + ': form names the choice', await q.textContent('#pickh') === x.name); if (x.set === 'pick') { await q.check('#sk_4'); await shot(q, 'menu-form'); }
    check(x.name + ': chapter list only when it matters', await q.isVisible('#skipc') === ['visit', 'chap', 'day'].includes(x.set)); await q.fill('#num', '5'); await q.click('#f button:text("Sign in and start")'); check(x.name + ': starts', await q.isVisible('#vWork') && (await cur(q)).set === x.set); await q.context().close(); }
  await p.click('[data-set=bp]'); await p.click('#mback'); check('back returns to the menu', await p.isVisible('#menu') && !await p.isVisible('#f'));
  await p.click('[data-set=visit]'); await p.fill('#num', '9'); await p.press('#num', 'Enter'); await p.waitForSelector('#vWork:not([hidden])');
  await p.reload(); check('reload offers the saved shift beside the menu', await p.isVisible('#rs') && await p.isVisible('#menu')); await shot(p, 'menu-saved');
  await p.click('[data-set=bp]'); await p.fill('#num', '9'); await p.press('#num', 'Enter'); check('a different choice asks about the saved shift', /unfinished One patient visit/.test(await p.textContent('#skm'))); await shot(p, 'menu-ask');
  await p.click('#oldY'); check('continue opens the saved shift', (await cur(p)).set === 'visit');
  await p.click('#out'); check('sign out returns to the menu', await p.isVisible('#menu')); await p.click('[data-set=bp]'); await p.fill('#num', '9'); await p.press('#num', 'Enter'); await p.click('#oldN'); check('erase starts the new choice', (await cur(p)).set === 'bp');
  await p.reload(); await p.click('[data-set=vital]'); await p.fill('#num', '3'); await p.press('#num', 'Enter'); check('another student does not lose the saved shift', (await cur(p)).n === 3 && await p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1_n9')).set === 'bp'));
  await p.goto(base + 'phlebotomy/'); check('modules get the student number', await p.inputValue('#pn') === '3');
  await p.goto(base); await p.click('#rsno'); check('"not me" keeps the menu and clears the number', await p.isVisible('#menu') && !await p.isVisible('#rs') && await p.evaluate(() => !sessionStorage.getItem('labNum')));
  await p.click('#tourB'); await p.waitForSelector('#tour:not([hidden])'); await p.click('#tx'); check('tour opens and closes to the menu', await p.isVisible('#menu'));
  const m = await open({ viewport: { width: 360, height: 760 }, colorScheme: 'dark' }); await shot(m, 'menu-phone', true); check('no sideways scroll on a phone', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
