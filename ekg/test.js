// Plays every EKG lab activity in a real browser. Run: npm i playwright, then node ekg/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 860 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'ekg/'); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, txt = p => p.locator('#app').innerText(), tap = (p, a, v) => p.click(`[data-a="${a}"]` + (v ? `[data-v="${v}"]` : ''));
  const xp = p => p.evaluate(() => { const d = CDG._load().p.s7; return d ? d.xp : 0; });
  const chest = async (p, v4) => { for (const k of ['V1', 'V2', 'V4', 'V3', 'V5', 'V6']) { await tap(p, 'chip', k); await tap(p, 'spot', k === 'V4' && v4 || k); } };
  const click = async (p, a, text) => { const i = await p.locator(`[data-a=${a}]:not(:disabled)`).evaluateAll((e, t) => e.findIndex(x => x.dataset.v === t), text); if (i < 0) throw Error('no answer: ' + text); await p.locator(`[data-a=${a}]:not(:disabled)`).nth(i).click(); };
  // Answers a list activity from the facts in data.js, the way a student who knows them would.
  const solve = async (p, k) => { for (let i = 0; i < 20 && await p.locator('#parts').count(); i++) {
    if (i < 3) await shot(p, k + '-' + i);
    for (let j = 0; j < 2 && !await p.locator('[data-a=next]').count(); j++) {
      const a = await p.evaluate(k => { const E = EKG, q = document.querySelector('.ask').textContent, sub = (document.querySelector('.ask + p') || {}).textContent, o = [...document.querySelectorAll('[data-a=ans]:not(:disabled)')].map(x => x.dataset.v), lab = (document.querySelector('.strip svg') || { getAttribute: () => '' }).getAttribute('aria-label');
        const hit = k === 'what' ? E.TROUBLE.find(t => t[0] === q)[2][0] : null; if (hit) return hit; const f = E.FACTS.find(t => t[0] === q); if (f) return f[1][0];
        if (k === 'trace') { const key = Object.keys(E.TRACE).find(x => lab.includes(E.TRACE[x].look)); return o.includes(key) ? key : E.TRACE[key].scenes.find(s => s[0] === sub)[1]; }
        if (k === 'rhythm') { const key = Object.keys(E.RHY).find(x => E.RHY[x].scenes.some(s => s[0] === sub)); return o.includes(key) ? key : E.RHY[key].scenes.find(s => s[0] === sub)[1]; }
        const lets = [...document.querySelectorAll('.strip text')].map(t => [t.textContent, +t.getAttribute('x'), +t.getAttribute('y')]);
        const m = q.match(/marks the (.*)\?/); if (m) { const top = lets.filter(l => l[2] < 20).sort((x, y) => x[1] - y[1]), low = lets.filter(l => l[2] > 20).sort((x, y) => x[1] - y[1]); return { 'P wave': top[0], 'QRS complex': top[1], 'T wave': top[2], 'PR interval': low[0], 'ST segment': low[1] }[m[1]][0]; }
        const xs = (document.querySelector('.strip g[stroke-dasharray] path') || { getAttribute: () => '' }).getAttribute('d').match(/M[\d.]+/g);
        if (xs) { const n = xs.map(x => +x.slice(1)), w = /PR/.test(q) ? n[1] - n[0] : n[2] - n[1]; return o.find(x => x.startsWith((w * 0.04).toFixed(2))); }
        // Heart rate: count the tall peaks in the drawn line.
        const ys = document.querySelector('.strip svg > path').getAttribute('d').match(/ [\d.]+/g).map(Number); let c = 0, up = false; ys.forEach(y => { if (y < 13 && !up) { up = true; c++; } if (y > 16) up = false; }); return String(c * 10); }, k);
      await click(p, 'ans', a); } await tap(p, 'next'); } };
  const full = async (p, o = {}) => {
    const pt = await p.evaluate(() => EKG.PATIENTS.find(x => document.querySelector('.req').textContent.includes(x.name)));
    for (let i = 0; i < 14; i++) {
      await shot(p, 'full-' + i); if (await p.locator('.chip').count()) { if (o.bad) { await tap(p, 'spot', 'r2'); check('a spot that is too high is explained', /2nd space, which is too high/.test(await txt(p))); } await chest(p, pt.v4); continue; }
      const bank = await p.evaluate(pt => { const E = EKG, t = E.TRACE[pt.art], s = t.scenes[pt.scene]; return [pt.pos[0][0], pt.skin[1][0], pt.limb[0][0], t.n, s[1], pt.strip === 'ste' ? E.ACT.now : 'Label it']; }, pt);
      const all = await p.locator('[data-a=fa]').evaluateAll(e => e.map(x => x.dataset.v)), right = all.find(v => bank.includes(v)) || all.find(v => /^Ask them|^"No\. It only|open in the front|^Clear it|^Label it|breathe normally|^"The provider will read|^Date, time, "12-lead EKG", how/.test(v));
      if (!right) throw Error('no right answer in ' + all.join(' | ')); if (o.bad && i !== 8) await click(p, 'fa', all.find(v => v !== right)); await click(p, 'fa', right); }
    return pt; };
  await Promise.all([(async () => {
    const p = await open({}, true); await shot(p, 'home', true); check('shows who is signed in', /^AD/.test(await p.textContent('.bar .acctic')));
    await tap(p, 'play', 'place'); await shot(p, 'place'); await chest(p); await shot(p, 'place-limbs'); for (const k of ['RA', 'LA', 'RL', 'LL']) await tap(p, 'spot', k); await shot(p, 'place-done'); await tap(p, 'pdone'); check('lead placement: 10 of 10', /10 of 10/.test(await txt(p)), await txt(p)); const x = await xp(p); check('lead placement gives XP', x > 0);
    await tap(p, 'play', 'place'); await tap(p, 'spot', 'V2'); await tap(p, 'nums'); await shot(p, 'place-wrong'); await tap(p, 'spot', 'V1'); await tap(p, 'spot', 'V2'); await tap(p, 'spot', 'V3'); check('V3 before V4 is explained', /place V4 first/.test(await txt(p))); await tap(p, 'spot', 'V4'); for (const k of ['V3', 'V5', 'V6']) await tap(p, 'spot', k); await tap(p, 'spot', 'LA'); check('switched arms are explained', /left and right are flipped/.test(await txt(p))); for (const k of ['RA', 'LA', 'RL', 'LL']) await tap(p, 'spot', k); await tap(p, 'pdone'); check('three slips cost three points', /7 of 10/.test(await txt(p)), await txt(p)); check('same activity again today gives no more XP', await xp(p) === x);
  })(), ...['waves', 'trace', 'rhythm', 'what'].map(async k => {
    const p = await open(), n = { waves: 12, trace: 14, rhythm: 16, what: 8 }[k]; for (let r = 0; r < 4; r++) { await tap(p, 'play', k); await solve(p, k); const t = await txt(p); check(k + ' round ' + (r + 1) + ': all right', t.includes(n + ' of ' + n), t); if (r < 3) await tap(p, 'home'); }
    await tap(p, 'play', k); const v = await p.locator('[data-a=ans]').count(); check(k + ': at least three choices', v >= 3); }), (async () => {
    const p = await open({}, true); await tap(p, 'play', 'full'); const seen = new Set();
    for (let r = 0; r < 25 && seen.size < 6; r++) { const q = await full(p), t = await txt(p); if (!seen.has(q.name)) check('full EKG, ' + q.name + ': every step right', /15 of 15/.test(t), t); seen.add(q.name); if (r === 0) check('clean full EKG earns the badge', await p.evaluate(() => !!CDG._load().p.s7.badges.trace)); await tap(p, 'play', 'full'); }
    check('every patient was played', seen.size === 6, [...seen].join());
  })(), (async () => {
    const p = await open(); await tap(p, 'play', 'full'); await full(p, { bad: true }); await shot(p, 'full-messy', true); check('messy full EKG loses the missed steps', /1 of 15/.test(await txt(p)), await txt(p)); await tap(p, 'guide'); await shot(p, 'guide', true); check('guide lists 10 electrodes', await p.locator('table').first().locator('tbody tr').count() === 10);
  })(), (async () => {
    const p = await open({ viewport: { width: 375, height: 740 }, colorScheme: 'dark', hasTouch: true }); await shot(p, 'phone-home'); const wide = async n => check('no sideways scroll on a phone: ' + n, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await wide('home'); await tap(p, 'play', 'place'); await shot(p, 'phone-place', true); await wide('placement'); await p.focus('.spot[data-v=V1]'); await p.keyboard.press('Enter'); check('spots work from the keyboard', /V1 is on/.test(await txt(p))); await tap(p, 'home'); await tap(p, 'play', 'rhythm'); await shot(p, 'phone-rhythm', true); await wide('rhythm'); await tap(p, 'home'); await tap(p, 'guide'); await wide('guide');
    await p.goto(base); await p.click('.mi[href="ekg/"]'); await p.waitForSelector('.games'); check('the practice menu opens the lab', true);
  })()]);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
