// Checks every past record, then opens charts in a real browser. Run: npm i playwright, then node records.test.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); if (!e && /index\.html$/.test(p)) b = String(b).replace('let S=null;', 'let S=null;window.T_ = f => eval(f);'); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const c = await b.newContext({ viewport: { width: 1280, height: 1000 } }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base);
  const shot = async (n, sel) => { if (SHOTS) await p.locator(sel).first().screenshot({ path: path.join(SHOTS, n + '.png') }); };
  // Every shift type, many times over, straight from the page's own builder. The test server lets this test see inside index.html's script.
  const bad = await p.evaluate(f => T_('(' + f + ')()'), String(() => {
    const out = new Set(), D = s => { const [m, d, y] = s.split('/').map(Number); return new Date(y, m - 1, d); }, date = (s, w, day) => { if (s === 'Hospital record') return; const t = D(s); if (isNaN(t)) out.add(w + ': bad date ' + s); if (t >= new Date(2027, 0, 4)) out.add(w + ': not in the past ' + s); if (day && (t.getDay() % 6 === 0 || RECORDS.CLOSED.includes(s))) out.add(w + ': office closed ' + s); };
    let seen = new Set(), n = 0; const keep = S;
    const sets = [['visit'], ['day'], ['all'], ['vital'], ['bp'], ['oops'], ['room'], ['free'], ...SK.map((_, i) => ['pick', [i]])];
    for (const [set, picks] of sets) for (let sd = 0; sd < (set === 'pick' ? 4 : set === 'visit' ? 900 : 40); sd++) {
      S = build('1', 'learn', set, picks || [], sd * 97 + 3); const dup = {};
      S.db.p.forEach(x => {
        const R = rec(x), k = S.db.rk[x.id], w = set + ' ' + (picks || '') + ' ' + k.k; n++; seen.add(k.k); const all = JSON.stringify(R);
        if (/undefined|NaN|null|\{fam\}|—/.test(all)) out.add(w + ': broken text ' + all.match(/.{30}(undefined|NaN|null|\{fam\}|—)/));
        for (const [L, nm, i] of [[R.v, 'visit', 0], [R.r, 'result', 0], [R.c, 'call', 0], [R.f, 'referral', 0]]) { L.forEach(y => date(y[i], w + ' ' + nm, 1)); const t = L.filter(y => y[0] !== 'Hospital record').map(y => +D(y[0])); if (t.some((v, j) => j && v > t[j - 1])) out.add(w + ': ' + nm + ' order'); }
        const born = D(x.dob); R.v.forEach(y => { if (D(y[0]) < born) out.add(w + ': visit before birth ' + y[0]); }); R.r.forEach(y => { if (y[0] !== 'Hospital record' && D(y[0]) < born) out.add(w + ': result before birth'); });
        const listed = R.h.auth; R.c.forEach(y => { if (y.length > 6 && !!y[6] !== listed.includes(y[1])) out.add(w + ': call does not fit the HIPAA list'); });
        for (const f in HSEL) if (!HSEL[f].some(o => o[0] === hval(x, f))) out.add(w + ': ' + f + ' is not a choice: ' + hval(x, f));
        if (R.h.sex === 'M' && RECORDS.BASE.some(y => y.fem && y.id === k.k)) out.add(w + ': female record');
        if (x.orders && x.orders.length && !R.v.some(y => y[7].includes(x.orders[0].text)) && k.k !== 'baby') out.add(w + ': order has no visit');
        (dup[x.first + x.last] = dup[x.first + x.last] || []).push(k.k);
      });
      Object.values(dup).forEach(d => { if (d.length > 1 && new Set(d).size < d.length && d[0] !== 'baby') out.add(set + ': same-name charts match ' + d); });
      S.tasks.forEach(t => { if (t.k === 'room') { const R = rec(P(t.pid)), c = CASES[t.cs]; if (!c.ak.test(R.h.all) && !/^No known/.test(R.h.all) && !(/ACE/.test(R.h.all) && /ACE/.test(c.al))) out.add('case ' + t.cs + ': allergy ' + R.h.all); } });
    }
    S = keep; const ids = RECORDS.BASE.map(x => x.id).concat('baby').filter(x => !seen.has(x)); if (ids.length) out.add('never used: ' + ids);
    return [n, [...out]];
  }));
  check('every record in ' + bad[0] + ' charts is complete, dated on open days and fits its patient', !bad[1].length, bad[1].slice(0, 12).join('\n   '));

  // Every rooming case has answers a student can really pick, and picking them earns the coding and allergy steps.
  const cases = await p.evaluate(f => T_('(' + f + ')()'), String(() => { const keep = S, out = [], left = new Set(CASES.map((_, i) => i));
    for (let sd = 0; sd < 4000 && left.size; sd++) { S = build('1', 'learn', 'visit', [], sd); const t = S.tasks.find(x => x.k === 'room'), c = CASES[t.cs], x = P(t.pid); if (!left.delete(t.cs)) continue;
      for (const [k, v] of [['dx', DXC[t.cs]], ['hcpcs', SUPC[t.cs] || 'None']]) if (!(k === 'dx' ? dxList(t) : CODE_OPTS[k]).some(o => o[0] === v)) out.push(t.cs + ' ' + k + ' ' + v); if (!FD.rx[1].includes(c.rx)) out.push(t.cs + ' reaction ' + c.rx);
      const row = re => CHECK.room(t).find(r => re.test(r[1]))[3](); if (row(/^Coded/)) out.push(t.cs + ' coded while blank'); Object.assign(x, { dx: DXC[t.cs], cpt: '99213', hcpcs: SUPC[t.cs] || 'None' }); x.res = { pain: c.pain, meds: c.meds, al: c.al, rx: c.rx };
      if (!row(/^Coded/)) out.push(t.cs + ' coding cannot be earned'); if (!row(/^Charted pain/)) out.push(t.cs + ' allergy step cannot be earned'); }
    S = keep; return [...out, ...[...left].map(i => i + ' never came up')]; }));
  check('all rooming cases can earn the coding and allergy steps', !cases.length, cases.join(', '));

  await p.click('[data-set=visit]'); await p.click('#f button:text("Start")');
  const open = async id => { await p.click('[data-t=charts]'); if (await p.locator('#back').count()) await p.click('#back'); await p.click(`[data-c="${id}"]`); }, tab = k => p.click(`[data-ct=${k}]`), txt = s => p.locator(s).first().innerText();
  const pid = await p.evaluate(() => T_('T().pid')); await open(pid); await tab('info'); await shot('history', '[data-ctab=info]'); await tab('results'); check('past results show in a table', await p.locator('.prt tr').count() > 1); await shot('results', '[data-ctab=results]');
  await tab('notes'); check('past visits can be opened', await p.locator('.pv').count() > 1 && /Assessment/.test(await txt('.pv'))); await p.locator('.pv summary').nth(1).click(); check('an older visit opens', await p.locator('.pv').nth(1).evaluate(e => e.open)); await shot('notes', '[data-ctab=notes]');
  const hist = () => p.locator('[data-ctab=notes]').textContent(), before = await hist(); await tab('info'); await p.fill('#c_last', 'Changed'); await p.locator('#c_last').blur(); await tab('notes'); check('fixing a name does not change the history', await hist() === before);
  await p.reload(); if (await p.locator('#rsy').isVisible()) await p.click('#rsy'); await open(pid); await tab('notes'); check('a reload keeps the same history', await hist() === before);
  await p.click('#back'); await p.click('#newp'); await tab('info'); const filled = await p.evaluate(() => [...document.querySelectorAll('[id^=c_h]')].filter(x => x.value).map(x => x.id)); check('a new patient’s history starts empty', !filled.length, filled.join());
  check('a new patient’s allergies say not asked yet', /not asked yet/.test(await txt('.palg'))); await tab('results'); check('a new patient has no past results', /Nothing on file/.test(await txt('[data-ctab=results]'))); await tab('notes'); check('a new patient has no past visits', !await p.locator('.pv').count()); await shot('new-patient', '[data-ctab=notes]');
  await tab('info'); await p.fill('#c_hall', 'Peanuts'); await p.locator('#c_hall').blur(); await tab('results'); check('what the student types is kept', /Peanuts/.test(await txt('.palg')));
  await open(pid); await p.setViewportSize({ width: 360, height: 760 }); for (const k of ['info', 'results', 'notes']) { await tab(k); check('phone: no sideways scroll on ' + k, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
  check('no page errors', !errs.length, errs.join(' | ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
