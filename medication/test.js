// Checks the dose math, then plays every medication lab activity in a real browser.
// Run: npm i playwright, then node medication/test.js. Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
global.window = {}; require('./data.js'); const D = window.MED;

// Every answer worked out again here, in whole micrograms and microliters, so a slip in lab.js cannot agree with itself.
const UG = { g: 1e6, mg: 1e3, mcg: 1, units: 1 };
const expected = {
  tab: x => (x[3] * UG[x[4]]) / (x[1] * UG[x[2]]),
  liquid: x => (x[3] * x[2] * 1000) / x[1] / 1000,
  shot: x => (x[4] * x[3] * 1000) / x[1] / 1000,
  weight: (x, kg) => (kg * x[1] / (x[2] || 1)) * x[4] / x[3]
};
// The mark a dose has to land on to be measurable: half a tablet, a quarter mL by mouth, a hundredth mL by needle.
const onMark = (a, step) => Math.abs(a / step - Math.round(a / step)) < 1e-6;

(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 860 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'medication/'); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, txt = p => p.locator('#app').innerText(), tap = (p, a, v) => p.click(`[data-a="${a}"]` + (v ? `[data-v="${v}"]` : ''));

  const m = await open();
  const all = [].concat(D.TABS.map(x => ['tab', x]), D.LIQUIDS.map(x => ['liquid', x]), D.SHOTS.map(x => ['shot', x]));
  D.WEIGHT.forEach(x => x[5].forEach(kg => all.push(['weight', x, kg])));
  const bad = [];
  for (const [kind, x, kg] of all) {
    const got = await m.evaluate(([kind, x, kg]) => { if (kg) x.kg = kg; return MEDLAB.problem(kind, x); }, [kind, x, kg]), want = expected[kind](x, kg), name = got.s + (kg ? ' at ' + kg + ' kg' : '');
    if (!(Math.abs(got.a - want) < 1e-9)) bad.push(name + ': ' + got.a + ' should be ' + want);
    if (kind === 'tab' && !(onMark(want, x[5] ? 0.5 : 1) && want <= 3)) bad.push(name + ': ' + want + ' tablets cannot be given');
    if ((kind === 'liquid' || kind === 'weight') && !(onMark(want, 0.25) && want <= 20)) bad.push(name + ': ' + want + ' mL cannot be measured');
    if (kind === 'shot' && !(onMark(want, 0.1) && want <= 3)) bad.push(name + ': ' + want + ' mL is wrong for one injection');
  }
  check(all.length + ' dose problems: right answer and measurable', !bad.length, bad.join(' | '));
  const conv = { 'g>mg': 1000, 'mg>g': 1 / 1000, 'mg>mcg': 1000, 'mcg>mg': 1 / 1000, 'tsp>mL': 5, 'tbsp>mL': 15, 'fl oz>mL': 30, 'L>mL': 1000, 'lb>kg': 1 / 2.2, 'kg>lb': 2.2 };
  check('unit changes are right', D.UNITS.every(u => Math.abs(u[0] * conv[u[1] + '>' + u[2]] - u[3]) < 1e-9), D.UNITS.filter(u => !(Math.abs(u[0] * conv[u[1] + '>' + u[2]] - u[3]) < 1e-9)).join(' | '));
  check('every case draws a dose that matches its math and lands on a mark', D.CASES.every(c => !c.draw || (c.draw[1] === c.calc.a && onMark(c.draw[1], D.SYRINGES[c.draw[0]].step) && c.draw[1] <= D.SYRINGES[c.draw[0]].max)));
  const reads = [['7.5', 'mL', 7.5], ['7.5 mL', 'mL', 7.5], ['1/2', 'tablets', 0.5], ['1 1/2 tabs', 'tablets', 1.5], ['1½', 'tablets', 1.5], ['.5', 'mL', 0.5], ['1,000', 'mg', 1000], ['2 tablets', 'tablets', 2], ['500 mg', 'mL', null], ['', 'mL', null], ['1/0', 'mL', null], ['7,5', 'mL', null], ['abc', 'mg', null], ['-2', 'mL', null]];
  const got = await m.evaluate(l => l.map(x => { const v = MEDLAB.parseDose(x[0], x[1]); return isNaN(v) ? null : v; }), reads);
  check('typed doses are read correctly', reads.every((r, i) => r[2] === got[i]), JSON.stringify(got));
  check('zero habits are pointed out', await m.evaluate(() => /before the decimal/.test(MEDLAB.styleNote('.5')) && /end of a decimal/.test(MEDLAB.styleNote('2.0 mL')) && /end of a decimal/.test(MEDLAB.styleNote('0.50')) && !MEDLAB.styleNote('0.5') && !MEDLAB.styleNote('10') && !MEDLAB.styleNote('1.05')));

  // Answers whatever is on screen. right = false answers every graded step wrong.
  const step = async (p, right) => {
    const part = await p.evaluate(() => MEDLAB.current());
    if (part.type === 'num') { await p.fill('#dose', String(right ? part.a : part.a + 1)); await p.press('#dose', 'Enter'); }
    else if (part.type === 'draw') { const k = await p.evaluate(s => D = MED.SYRINGES[s], part.syr), n = Math.round(part.a / k.step) + (right ? 0 : 1); await p.fill('#plunger', String(n)); await tap(p, 'drew'); }
    else if (part.type === 'chart') { for (let i = 0; i < part.fields.length; i++) await p.selectOption('#c' + i, { label: part.fields[i].o[right ? 0 : 1] }); await p.click('#chartf button'); }
    else { const v = right ? part.a : (part.unsafe && part.unsafe !== true && part.unsafe[0]) || part.o.find(o => o[0] !== part.a)[0]; await p.locator('[data-a=ans]').evaluateAll((e, v) => e.find(x => x.dataset.v === v).click(), v); }
    return part.type || 'choice';
  };
  const play = async (p, k, right, name) => { const types = new Set(); for (let i = 0; i < 25 && await p.locator('#part').count(); i++) { if (name && i < 16) await shot(p, name + '-' + i); types.add(await step(p, right)); if (name && i < 16) await shot(p, name + '-' + i + 'a'); await tap(p, 'next'); } return types; };
  const score = async p => (await txt(p)).match(/(\d+) of (\d+)/).slice(1).map(Number);

  const p = await open({}, true); await shot(p, 'home', true);
  for (const k of ['order', 'rights', 'math', 'site', 'drugs', 'safe', 'chart']) {
    for (let r = 0; r < 4; r++) { await tap(p, 'play', k); await play(p, k, true, r ? '' : k); const s = await score(p); check(k + ' round ' + (r + 1) + ': all right ' + s.join('/'), s[0] === s[1] && s[1] >= 4, await txt(p)); await tap(p, 'home'); }
    await tap(p, 'play', k); await play(p, k, false); const s = await score(p); check(k + ': wrong answers are all missed ' + s.join('/'), s[0] === 0, await txt(p)); await tap(p, 'home');
  }
  const seen = new Set();
  for (let r = 0; r < 60 && seen.size < D.CASES.length; r++) { await tap(p, 'play', 'full'); const who = await p.locator('.req dd').first().innerText(), fresh = !seen.has(who); await play(p, 'full', true, fresh ? 'full' + seen.size : ''); if (fresh) { const s = await score(p); check('full case, ' + who.split(',')[0] + ': every step right ' + s.join('/'), s[0] === s[1], await txt(p)); seen.add(who); } await tap(p, 'home'); }
  check('every patient was played', seen.size === D.CASES.length, [...seen].join());
  await tap(p, 'play', 'full'); await play(p, 'full', false); await shot(p, 'full-missed', true); const s = await score(p); check('a careless full case is missed and flagged unsafe', s[0] === 0 && /No unsafe choices \(missed\)/.test(await txt(p)), await txt(p));
  const saved = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('clinicday1_out')).s7));
  check('finished rounds are saved under AMCA 3.06', saved.length > 7 && saved.every(w => w.what.startsWith('Medications: ') && w.groups[0].a['3.06'][1] === w.groups[0].n), JSON.stringify(saved[0]));
  check('XP is earned', await p.evaluate(() => CDG._load().p.s7.xp > 0));
  await tap(p, 'guide'); await shot(p, 'guide', true); check('guide lists the seven rights', await p.locator('.cols').first().locator('section').first().locator('li').count() === 7);

  const ph = await open({ viewport: { width: 375, height: 740 }, colorScheme: 'dark', hasTouch: true }), wide = async n => check('no sideways scroll on a phone: ' + n, await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await wide('home'); await shot(ph, 'phone-home'); await tap(ph, 'guide'); await wide('guide'); await tap(ph, 'home');
  for (const k of ['rights', 'site', 'full', 'chart']) { await tap(ph, 'play', k); for (let i = 0; i < 25 && await ph.locator('#part').count(); i++) { const ok = await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth); if (!ok) { await wide(k + ' step ' + i); await shot(ph, 'phone-wide-' + k + i, true); } await step(ph, true); await tap(ph, 'next'); } await wide(k); await tap(ph, 'home'); }
  await tap(ph, 'play', 'full'); await shot(ph, 'phone-full', true);
  await ph.goto(base); await ph.click('.mi[href="medication/"]'); await ph.waitForSelector('.games'); check('the practice menu opens the lab', true);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
