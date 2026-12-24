// Checks the practice menu in a real browser. Run: npm i playwright, then node menu.test.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async o => { const c = await b.newContext({ viewport: { width: 1180, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); if (o && o.as) await c.addInitScript(u => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('clinicday1_user', JSON.stringify({ uid: u, name: 'Ana ' + u })); } }, o.as); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, cur = p => p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1') || '{}'));
  let p = await open({ as: 's9' }); await shot(p, 'menu', true); const items = await p.evaluate(() => MENU.flatMap(g => g.items));
  for (const x of items.filter(x => x.href)) check('page exists: ' + x.href, (await p.request.get(base + x.href)).ok());
  check('every built-in shift type is on the menu', await p.evaluate(() => [...document.querySelector('#set').options].every(o => MENU.some(g => g.items.some(i => i.set === o.value)))));
  for (const x of items.filter(x => x.set)) {
    const q = await open(); await q.click(`[data-set=${x.set}]`); check(x.name + ': form names the choice', await q.textContent('#pickh') === x.name); if (x.set === 'pick') { await q.check('#sk_4'); await shot(q, 'menu-form'); }
    check(x.name + ': chapter list only when it matters', await q.isVisible('#skipc') === ['visit', 'chap', 'day'].includes(x.set)); await q.click('#f button:text("Start")'); check(x.name + ': starts', await q.isVisible('#vWork') && (await cur(q)).set === x.set); await q.context().close(); }
  await p.click('[data-set=bp]'); await p.click('#mback'); check('back returns to the menu', await p.isVisible('#menu') && !await p.isVisible('#f'));
  await p.click('[data-set=visit]'); await p.click('#f button:text("Start")'); await p.waitForSelector('#vWork:not([hidden])');
  await p.reload(); check('reload offers the saved shift beside the menu', await p.isVisible('#rs') && await p.isVisible('#menu')); await shot(p, 'menu-saved');
  await p.click('[data-set=bp]'); await p.click('#f button:text("Start")'); check('a different choice asks about the saved shift', /unfinished One patient visit/.test(await p.textContent('#skm'))); await shot(p, 'menu-ask');
  await p.click('#oldY'); check('continue opens the saved shift', (await cur(p)).set === 'visit');
  await p.click('#out'); check('sign out returns to the menu', await p.isVisible('#menu')); await p.click('[data-set=bp]'); await p.click('#f button:text("Start")'); await p.click('#oldN'); check('erase starts the new choice', (await cur(p)).set === 'bp');
  const as = u => p.evaluate(u => u ? localStorage.setItem('clinicday1_user', JSON.stringify({ uid: u, name: 'Ben' })) : localStorage.removeItem('clinicday1_user'), u);
  await as('s3'); await p.reload(); check('another student is not offered the saved shift', !await p.isVisible('#rs')); await p.click('[data-set=vital]'); await p.click('#f button:text("Start")'); check('another student does not lose the saved shift', (await cur(p)).n === 's3' && await p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1_ns9')).set === 'bp'));
  await p.click('#out'); check('save and exit offers the shift again', await p.isVisible('#rs')); await p.click('#rsno'); check('"not now" keeps the menu', await p.isVisible('#menu') && !await p.isVisible('#rs'));
  await as(null); await p.reload(); check('signed out: the sign-in button shows, no saved shift', await p.isVisible('[data-acct-do=in]') && !await p.isVisible('#rs')); await p.click('[data-set=bp]'); check('signed out: the form says nothing is saved', /not signed in/.test(await p.textContent('#who'))); await p.click('#mback');
  check('no student number is asked for', await p.locator('#num').count() === 0);
  { // Every graded step of a visit, such as the patient position in rooming, reaches the saved progress.
    const q = await open({ as: 's5' }); await q.click('[data-set=visit]'); await q.click('#f button:text("Start")');
    for (let i = 0; i < 40 && !await q.isVisible('#vEnd'); i++) await q.click(await q.isVisible('#nx') ? '#nx' : '#fin');
    const r = await q.evaluate(() => { const s = JSON.parse(localStorage.getItem('clinicday1')), w = Object.values(JSON.parse(localStorage.getItem('clinicday1_out')).s5)[0], all = s.res.flat(); return { done: w.done, all: all.length, sent: w.groups.reduce((a, g) => a + g.n, 0), missed: w.missed.length === all.filter(x => !x.ok).length, pos: w.missed.some(m => /right position for this exam/.test(m)), room: all.filter(x => x.g === 'S28').length === (w.groups.find(g => g.l === 'Patient intake') || {}).n }; });
    check('saved progress counts every step, patient position too', r.done && r.all === r.sent && r.missed && r.pos && r.room, JSON.stringify(r)); await q.context().close(); }
  await p.click('#tourB'); await p.waitForSelector('#tour:not([hidden])'); await p.click('#tx'); check('tour opens and closes to the menu', await p.isVisible('#menu'));
  const m = await open({ viewport: { width: 360, height: 760 }, colorScheme: 'dark' }); await shot(m, 'menu-phone', true); check('no sideways scroll on a phone', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
