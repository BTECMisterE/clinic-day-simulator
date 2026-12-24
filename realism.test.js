// Plays the hands-on parts of the exam room in a real browser. Run: npm i playwright, then node realism.test.js
// Name a part to run it alone: node realism.test.js vitals (or people). Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS, part = n => !process.argv[2] || process.argv[2] === n;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); if (o.clock) await p.clock.install(); await p.goto(base); return p; };
  const shot = async (p, n, sel) => { if (SHOTS) await (sel ? p.locator(sel).first() : p).screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const cur = p => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('clinicday1')); return { t: s.tasks[s.i], i: s.i, res: s.res, s }; }), txt = (p, s) => p.locator(s).first().innerText();
  const begin = async (p, set, mode) => { await p.click(`[data-set=${set}]`); if (mode) await p.selectOption('#mode', mode); await p.click('#f button:text("Start")'); };
  const valve = (p, v) => p.locator('#valve').fill(String(v)), needle = p => p.evaluate(() => { const l = document.querySelector('#ndl line'), a = Math.atan2(l.x2.baseVal.value - 150, 150 - l.y2.baseVal.value) * 180 / Math.PI; return (a + 140) / 280 * 300; });
  const pumpTo = async (p, n) => { for (let i = 0; i < 30 && await needle(p) < n - 6; i++) { await p.click('[data-vt=sq]'); await p.clock.runFor(300); } };
  const row = (R, re) => (R.find(x => re.test(x.s)) || {}).ok;

  if (part('vitals')) { // Blood pressure by hand, done right on the first arm and wrong on the second.
    const p = await open({ clock: 1 }); await begin(p, 'bp'); let v = (await cur(p)).t.v;
    await p.click('[data-vt="bf:thumb"]'); await pumpTo(p, v.sys + 8); await p.clock.runFor(500); check('the wrist pulse stops above the top number', /pulse is gone/.test(await txt(p, '#vtb')), await txt(p, '#vtb'));
    await valve(p, 100); await p.clock.runFor(15000); check('the cuff empties', /rest the arm/.test(await txt(p, '#bcnt')), await txt(p, '#bcnt'));
    await valve(p, 0); await p.click('[data-vt=rest]'); await p.clock.runFor(4000); await p.click('[data-vt="st:inner"]'); await pumpTo(p, v.sys + 30); await shot(p, 'vitals-bp', '.inst');
    await valve(p, 30); await p.clock.runFor(3000); check('a small turn lets the needle fall slowly', /open a little/.test(await txt(p, '#vlab'))); await p.clock.runFor(90000);
    check('the reading is finished', /Write both numbers/.test(await txt(p, '#bcnt')), await txt(p, '#bcnt'));
    await p.fill('#n_sys', String(v.sys)); await p.fill('#n_dia', String(v.dia)); await p.click('#cpv'); const off = v.sys > 120 || v.dia > 80 || v.sys < 90 || v.dia < 60; await p.click(`[data-rep=${off ? 'tell' : 'ok'}]`); await p.click('#fin');
    let R = (await cur(p)).res[0]; check('a careful reading earns every step', R.length === 8 && R.every(x => x.ok), JSON.stringify(R.filter(x => !x.ok).map(x => x.s)));
    await p.click('#nx'); v = (await cur(p)).t.v; await p.click('[data-vt="st:outer"]'); await pumpTo(p, v.sys + 30); await valve(p, 60); await p.clock.runFor(30000);
    check('a misplaced stethoscope hears nothing', /heard no beats/.test(await txt(p, '#bcnt')), await txt(p, '#bcnt')); await p.click('#fin'); R = (await cur(p)).res[1];
    check('the misplaced stethoscope, missing rest and fast valve are marked', row(R, /^Placed/) === false && row(R, /^Rested/) === false && row(R, /^Let the air/) === false); await p.context().close(); }

  if (part('vitals')) { // Pulse and breathing against the watch.
    const p = await open({ clock: 1 }); await begin(p, 'visit'); await p.click('#fin'); await p.click('#nx'); await p.click('#fin'); await p.click('#nx'); const t = (await cur(p)).t; check('second skill is rooming', t.k === 'room');
    await p.click('[data-vt=p60]'); check('the watch needs fingers on the wrist', /Put your fingertips/.test(await txt(p, '#cnt'))); await p.click('[data-vt="pf:little"]'); await p.click('[data-vt=p60]'); check('no beat on the little-finger side', /do not feel a beat/.test(await txt(p, '#cnt')));
    await p.click('[data-vt="pf:thumb"]'); await shot(p, 'vitals-pulse', '.inst:has(#cnt)'); await p.evaluate(() => { window.hits = 0; new MutationObserver(m => m.forEach(x => { if (x.target.classList.contains('beat') && !/beat/.test(x.oldValue)) hits++; })).observe(document.querySelector('[data-vt="pf:thumb"]'), { attributes: true, attributeFilter: ['class'], attributeOldValue: true }); });
    await p.click('[data-vt=p60]'); await p.clock.runFor(61000); check('one minute shows the right number of beats', Math.abs(await p.evaluate(() => hits) - t.v.pulse) <= 1, await p.evaluate(() => hits) + ' of ' + t.v.pulse);
    await p.click('[data-vt=told]'); await p.click('[data-vt=r60]'); await p.clock.runFor(61000); check('telling the patient is saved', (await cur(p)).t.rt === true); await p.click('[data-vt=keep]');
    await p.evaluate(() => { window.rise = 0; let was = 1, up = 0; const c = document.querySelector('#chest'); new MutationObserver(() => { const s = +c.getAttribute('transform').match(/scale\(([\d.]+)/)[1]; if (s > was && !up) up = 1; if (s < was && up) { up = 0; rise++; } was = s; }).observe(c, { attributes: true }); });
    await shot(p, 'vitals-breathing', '.inst:has(#rcnt)'); await p.click('[data-vt=r60]'); await p.clock.runFor(60100); check('one minute shows the right number of breaths', Math.abs(await p.evaluate(() => rise) - t.v.resp) <= 1, await p.evaluate(() => rise) + ' of ' + t.v.resp);
    await p.click('#fin'); const R = (await cur(p)).res.at(-1); check('full-minute counts are marked done', row(R, /^Counted the pulse/) && row(R, /^Counted the breaths/)); await p.context().close(); }

  // Patients who react: play each kind of patient, first poorly, then well.
  const room = async (kind, o) => { for (let i = 0; i < 40; i++) { const p = await open(o); await begin(p, 'visit'); for (let k = 0; k < 2; k++) { await p.click('#fin'); await p.click('#nx'); } if ((await cur(p)).t.per === kind) return p; await p.context().close(); } throw new Error('no ' + kind + ' patient'); };
  const say = async (p, topics) => { for (const k of topics) { await p.click(`[data-w=t${k}]`); await p.click('[data-w=w0]'); if (await p.locator('[data-w=f0]').count()) await p.click('[data-w=f0]'); } };
  const ALL = ['cc', 'hpi', 'prov', 'qual', 'rad', 'pain', 'time', 'med', 'al', 'safe'];
  if (part('people')) for (const kind of ['anx', 'hoh', 'vague']) {
    const p = await room(kind); await shot(p, 'people-' + kind); await p.click('[data-w=tmed]'); await shot(p, 'people-wording'); await p.click('[data-w=w0]');
    check(kind + ': holds back until the student responds to them', /Not yet/.test(await txt(p, '#asks .fb')) && !(await cur(p)).t.said.includes('med'), await txt(p, '#asks .fb'));
    await p.click('[data-w=a1]'); check(kind + ': a poor response explains why', /Not the best/.test(await txt(p, '#asks .fb'))); await p.click('[data-w=a0]'); check(kind + ': a good response opens them up', /Right/.test(await txt(p, '#asks .fb')) && !await p.locator('[data-w=a0]').count());
    await p.click('[data-w=tal]'); await p.click('[data-w=w1]'); check(kind + ': a leading question gets less', /Not the best/.test(await txt(p, '#asks .fb')) && !(await cur(p)).t.said.includes('al')); await p.click('[data-w=back]');
    if (kind === 'vague') { await p.click('[data-w=tcc]'); await p.click('[data-w=w0]'); await shot(p, 'people-followup'); await p.click('[data-w=f1]'); check('vague: moving on does not count as an answer', !(await cur(p)).t.said.includes('cc')); await p.reload(); check('vague: a reload keeps the question open', await p.isVisible('[data-w=f0]')); await p.click('[data-w=f0]'); }
    await say(p, kind === 'vague' ? ALL.slice(1) : ALL); check(kind + ': every topic can be answered', (await cur(p)).t.said.length === 10); await p.click('[data-a=who]'); check(kind + ': name and date of birth', (await cur(p)).t.said.includes('who')); await p.click('#fin');
    const R = (await cur(p)).res.at(-1); check(kind + ': scoring', row(R, /^Noticed/) === false && row(R, /^Worded/) === (kind !== 'vague') && row(R, /^Asked about/) === true && row(R, /^Confirmed name/) === true, JSON.stringify(R.slice(0, 6).map(x => [x.s.slice(0, 20), x.ok]))); await p.context().close(); }
  if (part('people')) { const p = await room('anx', { viewport: { width: 360, height: 760 }, colorScheme: 'dark' }); await p.click('[data-w=a2]'); await shot(p, 'people-phone', '.talk'); check('phone: no sideways scroll in rooming', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.context().close(); }

  if (part('vitals')) { const m = await open({ viewport: { width: 360, height: 760 }, colorScheme: 'dark' }); await begin(m, 'bp'); await shot(m, 'vitals-bp-phone', '.inst'); check('no sideways scroll on a phone', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await m.context().close(); }
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
