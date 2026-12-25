// The Most missed view and the class filter on board.html, against the emulators. Run it the same way as progress-flow.js.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), SHOTS = process.env.SHOTS, FB = process.env.FIREBASE, PROJECT = 'clincal-day-simulator';
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
const DB = `http://127.0.0.1:8085/v1/projects/${PROJECT}/databases/(default)/documents`, own = { headers: { authorization: 'Bearer owner', 'content-type': 'application/json' } };
const seed = (c, id) => fetch(`${DB}/${c}?documentId=${id}`, { ...own, method: 'POST', body: '{"fields":{"at":{"integerValue":"1"}}}' });
(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await seed('teacherEmails', 'teach@school.org'); await seed('schoolDomains', 'school.org');
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch({ args: ['--no-proxy-server'] }), errs = [];
  const open = async (email, name, at = '', hash = '') => { const c = await b.newContext({ viewport: { width: 1180, height: 900 } }); await c.route(/fonts\.g/, r => r.abort()); await c.route(/gstatic\.com\/firebasejs/, r => r.fulfill({ path: path.join(FB, path.basename(r.request().url())), contentType: 'text/javascript' }));
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.q = `?emu=127.0.0.1&temail=${email}&tname=${encodeURIComponent(name)}`; await p.goto(base + at + p.q + hash); await p.waitForFunction(() => ACCT.db()); await p.click('[data-acct-do=in]'); await p.waitForSelector('.acctic'); return p; };
  const shot = async (p, n) => { if (!SHOTS) return; await p.addStyleTag({ content: '.firebase-emulator-warning{display:none!important}' }); await p.mouse.move(0, 0); await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); };
  const fits = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), out = p => p.innerText('#out');
  const sent = p => p.waitForFunction(() => { const o = JSON.parse(localStorage.getItem('clinicday1_out') || '{}')[ACCT.id()]; return o && !Object.keys(o).length; });

  const T = await open('teach@school.org', 'Ms Teach', 'assignments.html'), codes = {};
  for (const n of ['Period 2', 'Period 5']) { await T.waitForSelector('#newc'); await T.fill('#cname', n); await T.click('#newc button'); await T.waitForFunction(n => (document.querySelector('h2') || {}).textContent === n, n); codes[n] = await T.textContent('.code'); }
  // Each student: [name, class, study counts by question number, EKG steps missed].
  const PEOPLE = [['Ana Diaz', 'Period 2', { 0: [0, 2, 1], 1: [1, 1, 0] }, ['V1 <spot>']], ['Ben Lee', 'Period 2', { 0: [1, 1, 1] }, ['V1 <spot>', 'V4']], ['Cy Moss', 'Period 5', { 0: [3, 0, 0], 2: [0, 1, 1] }, []], ['Di Park', '', {}, ['V4']]];
  for (const [name, room, marks, miss] of PEOPLE) {
    const p = await open(name.split(' ')[0].toLowerCase() + '@school.org', name); await p.waitForSelector('#assign:not([hidden])');
    if (room) { await p.fill('#ascode', codes[room]); await p.click('.asjoin button'); await p.waitForSelector('.asin'); }
    await p.evaluate(async ([marks, miss]) => { await new Promise(ok => { const s = document.createElement('script'); s.src = 'study/data.js'; s.onload = ok; document.head.append(s); });
      const ids = STUDY.topics.flatMap(t => t.questions.map(q => q[0])), q = {}; Object.keys(marks).forEach(i => { q[ids[i]] = marks[i]; }); CDG.saveStudy(ACCT.id(), { q, ex: [] });
      ACCT.round('CMAC study: x', [{ s: 'Study item', ok: false }]); ACCT.round('EKG: Leads', ['V1 <spot>', 'V4', 'V6'].map(s => ({ s, ok: !miss.includes(s) }))); }, [marks, miss]);
    await sent(p); await p.context().close();
  }
  // A real shift: missed steps are saved under their own skill.
  const E = await open('eve@school.org', 'Eve Ray'); await E.click('[data-set=vital]'); await E.click('#f button:text("Start")'); await E.click('#fin'); if (await E.isVisible('#fin')) await E.click('#fin'); await E.waitForSelector('#vRev:not([hidden])'); await sent(E);
  const rec = await E.evaluate(async () => (await ACCT.work())[0]); check('a shift saves which topic each missed step belongs to', rec.missed.length > 0 && rec.groups.flatMap(g => g.m || []).length === rec.missed.length, JSON.stringify(rec).slice(0, 300));

  await T.goto(base + T.q); await T.waitForSelector('.tkteach[href="board.html#missed"]:not([hidden])'); check('the start page links to it for teachers', true); check('a student does not see the link', !await E.isVisible('.tkteach'));
  await T.goto(base + 'board.html' + T.q + '#missed'); await T.waitForSelector('#mOnly'); let t = await out(T); const q0 = await T.evaluate(() => STUDY.topics[0].questions.slice(0, 3).map(q => q[1]));
  check('the link opens Most missed', await T.getAttribute('[data-view=missed]', 'aria-pressed') === 'true');
  const rows = i => T.locator('#out table').nth(i).locator('tbody tr').allInnerTexts();
  let r = await rows(0); check('the most missed question is first, with students and share wrong', r[0].includes(q0[0]) && /2 of 3/.test(r[0]) && /43%/.test(r[0]), r[0]);
  check('a question answered right since is left out', !t.includes(q0[1])); check('study rounds are not listed twice', !/Study item/.test(t));
  r = await rows(1); check('missed steps show who did the activity', r.some(x => /V1 <spot>/.test(x) && /2 of 4/.test(x)) && r.some(x => /V4/.test(x) && /2 of 4/.test(x)), r.join('|')); check('charted values are left off, so the step counts once', r.some(x => /^Charted pulse \(beats per minute\)\s/.test(x)), r.join('|')); await T.click('#out table summary'); await T.locator('#out table').first().locator('tr').nth(1).locator('details').nth(1).locator('summary').click(); check('names are listed', /Ana Diaz, Ben Lee/.test(await out(T))); await shot(T, 'm-all');
  await T.selectOption('#scope', { label: 'Period 5 (1)' }); await T.waitForFunction(() => /1 of 1/.test(document.querySelector('#out').innerText)); t = await out(T); check('one class shows only its own misses', t.includes(q0[2]) && !t.includes(q0[0]) && !/V4/.test(t));
  await T.selectOption('#mOnly', 'c26'); check('the chapter filter works', /No missed questions here yet/.test(await out(T))); await T.selectOption('#mOnly', '');
  await T.click('[data-view=cats]'); check('the class filter covers the other views', await T.locator('#scope').inputValue() === '=' + codes['Period 5']); await T.click('[data-view=class]'); check('the student list is one class', await T.locator('[data-open]').count() === 1);
  await T.reload(); await T.waitForSelector('#scope'); check('the class choice is remembered', await T.locator('#scope').inputValue() === '=' + codes['Period 5']);
  await T.selectOption('#scope', 'school'); await T.click('[data-view=class]'); await T.waitForFunction(() => document.querySelectorAll('[data-open]').length === 5); check('the list says which class each student is in', /Ana Diaz\s+Period 2/.test(await out(T))); await shot(T, 'm-students');
  await T.click('[data-view=missed]'); const [d] = await Promise.all([T.waitForEvent('download'), T.click('#csv')]); const csv = fs.readFileSync(await d.path(), 'utf8'); check('the spreadsheet has the missed list', d.suggestedFilename() === 'most-missed.csv' && csv.includes('"Ana Diaz, Ben Lee"'));
  await T.setViewportSize({ width: 390, height: 800 }); check('it fits a phone', await fits(T)); await shot(T, 'm-phone');
  check('no script errors', !errs.length, errs.join(' | ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
