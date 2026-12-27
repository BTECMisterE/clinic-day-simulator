// Checks the privacy notice box and the new patient welcome packet prompt on Patient info. Run: npm i playwright, then node chart-forms.test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), errs = []; let p;
  const open = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:' + srv.address().port + '/'); };
  const cur = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('clinicday1')); return { t: s.tasks[s.i], i: s.i, res: s.res, p: s.db.p }; }), txt = s => p.locator(s).first().innerText();
  const shot = async (n, sel) => { if (SHOTS) await p.locator(sel).first().screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const goTo = async k => { for (let i = 0; i < 6 && (await cur()).t.k !== k; i++) { await p.click('#fin'); await p.click('#nx'); } return (await cur()).t; };
  const start = async () => { await open(); await p.click('[data-set=all]'); await p.click('#f button:text("Start")'); };
  await start();

  let t = await goTo('in'); check('the shift has a check-in', t.k === 'in');
  await p.click('#tabs [data-t=charts]'); await p.click(`[data-c="${t.pid}"]`); const old = (await cur()).p.find(x => x.id === t.pid).npp;
  check('Patient info shows the signed date, not the sample wording', (await txt('#nppbox')).includes(old) && !/Training notice/.test(await txt('#pane')), await txt('#nppbox'));
  check('an established patient gets no packet prompt', await p.locator('#pktbox').count() === 0); await shot('privacy-before', '#nppbox');
  await p.click('#asks [data-a=np]'); await p.click('#nppbox #npp'); check('the button records today', (await txt('#nppbox')).includes('signed: 01/04/2027'), await txt('#nppbox')); await shot('privacy-after', '#nppbox');
  await p.click('[data-ct=billing]'); check('Billing keeps payments only', await p.isVisible('#paid') && !/Notice of Privacy/.test(await txt('section[data-ctab=billing]')) && await p.locator('#npp').count() === 1);
  await p.click('#fin'); const row = (await cur()).res.at(-1).find(x => /^Had the privacy notice/.test(x.s)); check('check-in still scores the privacy notice', row && row.ok, JSON.stringify(row));

  await start();
  t = await goTo('nu'); check('the shift has a new patient', t.k === 'nu'); await p.click('#tabs [data-t=charts]'); await p.click('#newp');
  check('a new patient gets the packet prompt', /is the welcome packet complete/.test(await txt('#pktbox')) && /not yet/.test(await txt('#nppbox'))); await shot('packet-prompt', '#pktbox');
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'new-patient-page.png'), fullPage: true });
  await p.click('#pkt'); check('the packet is recorded', /completed: 01\/04\/2027/.test(await txt('#pktbox')) && (await cur()).p.some(x => x.nw && x.pkt === '01/04/2027'));
  check('no page errors', !errs.length, errs.join(' ; ')); await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(1); });
