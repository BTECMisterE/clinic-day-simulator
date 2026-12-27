// Checks every rooming case, then rooms patients in a real browser. Run: npm i playwright, then node rooming.test.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); if (!e && /index\.html$/.test(p)) b = String(b).replace('let S=null;', 'let S=null;window.T_ = f => eval(f);'); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const c = await b.newContext({ viewport: { width: 1280, height: 1000 } }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base);
  const run = (f, a) => p.evaluate(([f, a]) => T_('(' + f + ')')(a), [String(f), a]);

  // The words and codes in each case.
  const words = await run(() => { const out = [], ids = RECORDS.BASE.map(x => x.id); if (new Set(ids).size < ids.length) out.push('two histories share a name');
    const cc = CASES.map(x => x.cc); if (new Set(cc).size < cc.length) out.push('two cases share a reason');
    CASES.forEach((x, i) => { const w = i + ' ' + (x.id || ''), h = RECORDS.room(i); if (x.id && x.id !== h.id) out.push(w + ': history belongs to ' + h.id);
      for (const k of ['cc', 'hpi', 'pq', 'ql', 'rg', 'tm', 'meds', 'al', 'gh']) if (!x[k] || /—|undefined/.test(x[k])) out.push(w + ': ' + k);
      if (!x.k.test(x.cc)) out.push(w + ': reason'); if (!x.mk.every(m => m.test(x.meds))) out.push(w + ': medicines'); if (!x.ak.test(x.al)) out.push(w + ': allergy'); if (!FD.rx[1].includes(x.rx)) out.push(w + ': reaction');
      if (!FD.seat[1][x.ps ?? 0] || !FD.wear[1][x.gw]) out.push(w + ': position or gown'); if (!(x.pain >= 0 && x.pain <= 10)) out.push(w + ': pain');
      if (x.id) { // Every prescription in the chart is one the patient names, and the store-bought one is not in the chart.
        const drug = h.meds === 'None prescribed' ? [] : h.meds.split(/, (?=[A-Za-z])/).map(m => m.split(' ')[0]).filter(m => !/^(one)$/i.test(m)); drug.forEach(d => { const n = d === 'Insulin' || d === 'insulin' ? 'insulin' : d; if (!x.meds.toLowerCase().includes(n.toLowerCase())) out.push(w + ': does not mention ' + d); });
        if (x.mk.every(m => m.test(h.meds))) out.push(w + ': nothing left to ask about medicines');
        const L = ROOMING.options(i - 12).map(o => o[0]); if (new Set(L).size < L.length || !L.includes(x.dx) || !x.nr.every(n => L.includes(n)) || L.length < 12) out.push(w + ': code list ' + L); } });
    return out; });
  check('all rooming cases are complete and agree with their charts', !words.length, words.join('\n   '));

  // Who shows up, over many shifts.
  const who = await run(() => { const keep = S, out = new Set(), left = new Set(CASES.map((_, i) => i)), FEM = 'Maria,Grace,Tanya,Priya,Keisha,Hana,Rosa,Amara,Nina,Leah,Mei,Joan,Elena'.split(',');
    for (let sd = 0; sd < 4000; sd++) { S = build('1', 'learn', sd % 5 ? 'visit' : 'day', [], sd); const t = S.tasks.find(x => x.k === 'room'), x = CASES[t.cs], q = P(t.pid), w = t.cs + ' ' + (x.id || ''), a = 2026 - q.dob.split('/')[2], [lo, hi] = RECORDS.room(t.cs).age; left.delete(t.cs);
      if (a < lo || a > hi) out.add(w + ': age ' + a); if (x.fem && !FEM.includes(q.first) || x.male && FEM.includes(q.first)) out.add(w + ': ' + q.first);
      for (const [k, [m, n]] of Object.entries(x.vt || {})) if (t.v[k] < m - .01 || t.v[k] > n + .01) out.add(w + ': ' + k + ' ' + t.v[k]); if (['pulse', 'resp', 'sys', 'dia'].some(k => t.v[k] % 2)) out.add(w + ': odd reading'); if (t.v.sys - t.v.dia < 16) out.add(w + ': pressure ' + t.v.sys + '/' + t.v.dia);
      const s = S.tasks.filter(y => y.k === 'sk' && y.pid === t.pid)[0]; if (x.no && s && x.no.test(SK[s.sk].n)) out.add(w + ': skill ' + SK[s.sk].n); }
    S = keep; return [CASES.length, [...out], [...left]]; });
  check(who[0] + ' cases: each comes up, with a fitting age, sex and readings', !who[1].length && !who[2].length, [...who[1], 'never: ' + who[2]].join('\n   '));

  // A student rooms patients on the screen: right answers earn every intake step, and the review agrees.
  await p.click('[data-set=visit]'); await p.click('#f button:text("Start")');
  const start = id => run(id => { const n = CASES.findIndex(x => x.id === id); let sd = 0; do S = build('guest', 'learn', 'visit', [], sd++); while (S.tasks.find(x => x.k === 'room').cs !== n); S.i = S.tasks.findIndex(x => x.k === 'room'); T().plan = 0; show(); return n; }, id);
  for (const id of ['gallbladder', 'heavyperiod', 'stream', 'pregtest', 'ra', 'yearly']) {
    await start(id); const pid = await run(() => T().pid);
    await p.click('[data-t=charts]'); if (await p.locator('#back').count()) await p.click('#back'); await p.click(`[data-c="${pid}"]`); await p.click('[data-ct=billing]');
    const dx = await run(() => CASES[T().cs].dx), n = await p.locator('#c_dx option').count(); await p.selectOption('#c_dx', dx); await p.selectOption('#c_cpt', '99213'); await p.selectOption('#c_hcpcs', await run(() => SUPC[T().cs] || 'None'));
    if (SHOTS) await p.locator('[data-ctab=billing]').screenshot({ path: path.join(SHOTS, 'coding-' + id + '.png') });
    const r = await run(() => { const t = T(), x = CASES[t.cs], q = P(t.pid); t.said.push('who', 'pos', 'wear', 'cc', 'hpi', 'prov', 'qual', 'rad', 'pain', 'time', 'med', 'al', 'safe'); t.pick = { pos: x.ps ?? 0, wear: x.gw };
      q.res = { cc: x.cc, pain: String(x.pain), meds: x.meds, al: x.al, rx: x.rx, seat: FD.seat[1][x.ps ?? 0], wear: FD.wear[1][x.gw] }; const steps = CHECK.room(t).filter(s => /^(Confirmed name|Put the patient|Asked about|Charted the reason|Charted pain|Coded)/.test(s[1])).map(s => [s[1], !!s[3]()]);
      return [steps, fieldRows(t).filter(f => q.res[f.k] !== undefined).map(f => [f.k, f.st])]; });
    check(id + ': ' + n + ' codes to choose from, right answers earn all ' + r[0].length + ' intake steps', n > 11 && r[0].length === 6 && r[0].every(s => s[1]), JSON.stringify(r[0]));
    check(id + ': the review marks right answers correct', r[1].length === 7 && r[1].every(f => f[1] === 'ok'), JSON.stringify(r[1]));
    const bad = await run(() => { const t = T(), q = P(t.pid), x = CASES[t.cs]; q.res = { cc: 'zzz', pain: '11', meds: 'zzz', al: 'zzz', rx: x.rx === 'Rash' ? 'Hives' : 'Rash', seat: FD.seat[1][8], wear: FD.wear[1][2] }; q.dx = x.nr[0]; t.pick = { pos: 8 };
      return [...CHECK.room(t).filter(s => /^(Put the patient|Charted the reason|Charted pain|Coded)/.test(s[1])).map(s => !!s[3]()), ...fieldRows(t).filter(f => q.res[f.k] !== undefined).map(f => f.st === 'ok')]; });
    check(id + ': wrong answers do not count', bad.length === 11 && !bad.some(Boolean), JSON.stringify(bad));
  }
  // Rooming practice: four patients, four cases, nothing shared between them.
  const four = await run(() => { const keep = S, out = new Set(); for (let sd = 0; sd < 1500; sd++) { S = build('1', 'learn', 'room', [], sd); const L = S.tasks, names = L.map(t => nm(P(t.pid)));
      if (L.length !== 4 || L.some(t => t.k !== 'room')) out.add('tasks'); if (new Set(L.map(t => t.cs)).size < 4) out.add('same case twice'); if (new Set(names).size < 4) out.add('same name twice'); if (new Set(L.flatMap(t => [t.pid, t.tw])).size < 8) out.add('shared chart');
      L.forEach(t => { const x = CASES[t.cs], q = P(t.pid), w = P(t.tw), a = 2026 - q.dob.split('/')[2], [lo, hi] = RECORDS.room(t.cs).age; if (a < lo || a > hi) out.add('age ' + t.cs); if ((x.fem || x.male) && RECORDS.FEM.includes(q.first) !== !!x.fem) out.add('sex ' + t.cs);
        if (nm(w) !== nm(q) || w.dob === q.dob) out.add('second chart'); rec(q); if (S.db.rk[q.id].k !== RECORDS.room(t.cs).id) out.add('history ' + t.cs); if (CHECK.room(t).some(s => /in-basket/.test(s[1]))) out.add('in basket'); }); }
    S = keep; return [...out]; });
  check('rooming practice: 4 different patients, cases and charts', !four.length, four.join(', '));
  const c2 = await b.newContext({ viewport: { width: 1280, height: 1000 } }); await c2.route(/fonts\.g|gstatic/, r => r.abort()); await c2.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); const q = await c2.newPage(); q.setDefaultTimeout(6000); q.on('pageerror', e => errs.push(e.message)); await q.goto(base); await q.click('[data-set=room]'); if (SHOTS) await q.screenshot({ path: path.join(SHOTS, 'room-start.png') }); await q.click('#f button:text("Start")');
  const seen = []; for (let i = 0; i < 4; i++) { seen.push(await q.innerText('#tt')); if (!i && SHOTS) await q.screenshot({ path: path.join(SHOTS, 'room-1.png') }); await q.click('#fin'); if (!await q.isVisible('#vRev')) await q.click('#fin'); await q.click('#nx'); }
  check('rooming practice: the button plays all 4 and then ends', seen.every((s, i) => s.includes((i + 1) + ' of 4')) && await q.isVisible('#vEnd'), seen.join(', '));
  await c2.clearCookies(); await q.evaluate(() => localStorage.clear()); await q.goto(base); await q.setViewportSize({ width: 360, height: 760 }); check('rooming practice: the start page fits a phone', await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (SHOTS) await q.locator('[data-set=room]').screenshot({ path: path.join(SHOTS, 'room-card.png') });
  // One of the first 12 still works the same way.
  await run(() => { let sd = 0; do S = build('guest', 'learn', 'visit', [], sd++); while (S.tasks.find(x => x.k === 'room').cs !== 5); S.i = S.tasks.findIndex(x => x.k === 'room'); show(); });
  check('the first 12 cases keep their own code list', await run(() => dxList(T()) === CODE_OPTS.dx && /pick.*stirrups|Best here: Lithotomy/.test(CHECK.room(T())[2][2])));
  check('no page errors', !errs.length, errs.join(' | ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
