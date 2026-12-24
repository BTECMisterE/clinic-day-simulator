// Google sign-in and saved progress in a real browser, against the Firestore and Auth emulators.
// Run from a folder with playwright and firebase installed, with the emulators up (ports 8085 and 9099, project clincal-day-simulator):
//   FIREBASE=/path/to/node_modules/firebase node firebase/tests/progress-flow.js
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
  const open = async (email, name, at = '') => { const c = await b.newContext({ viewport: { width: 1180, height: 900 } }); await c.route(/fonts\.g/, r => r.abort()); await c.route(/gstatic\.com\/firebasejs/, r => r.fulfill({ path: path.join(FB, path.basename(r.request().url())), contentType: 'text/javascript' }));
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.q = `?emu=127.0.0.1&temail=${email}&tname=${encodeURIComponent(name)}`; await p.goto(base + at + p.q); await p.waitForFunction(() => ACCT.db()); return p; };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); };
  const signIn = async p => { await p.click('[data-acct-do=in]'); await p.waitForSelector('[data-acct-do=out]'); }, xp = p => p.evaluate(() => CDG.get(ACCT.id()).xp);
  const sent = p => p.waitForFunction(() => { const o = JSON.parse(localStorage.getItem('clinicday1_out') || '{}')[ACCT.id()]; return o && !Object.keys(o).length; });

  const A = await open('ana@school.org', 'Ana <Diaz>'); await shot(A, 'p-out'); await signIn(A); await shot(A, 'p-in');
  { const r = await A.locator('.acctmine').boundingBox(); check('students get a large progress button', r && r.width > 600 && r.height > 50, JSON.stringify(r)); await A.setViewportSize({ width: 390, height: 800 }); await shot(A, 'p-in-phone'); check('the start page fits a phone', await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await A.setViewportSize({ width: 1180, height: 900 });
    await A.click('.acctmine'); await A.waitForURL(/my\.html$/); check('it opens their own page', true); await A.goto(base + A.q); await A.waitForFunction(() => ACCT.email()); }
  check('name is shown safely', /Ana <Diaz>/.test(await A.textContent('[data-acct]')));
  await A.click('[data-set=vital]'); await shot(A, 'p-form'); await A.click('#f button:text("Start")'); check('shift belongs to the account', await A.evaluate(() => JSON.parse(localStorage.getItem('clinicday1')).n === ACCT.id()));
  await A.click('#fin'); if (await A.isVisible('#fin')) await A.click('#fin'); await A.waitForSelector('#vRev:not([hidden])'); await sent(A); check('a finished task is sent', true);
  for (let i = 0; i < 10 && !await A.isVisible('#vEnd'); i++) { await A.click('#nx'); if (await A.isVisible('#fin')) { await A.click('#fin'); if (await A.isVisible('#fin')) await A.click('#fin'); } }
  await A.waitForSelector('#vEnd:not([hidden])'); check('report says the work is saved', /Your work is saved/.test(await A.textContent('#ch'))); await shot(A, 'p-end'); await sent(A);
  const x1 = await xp(A); check('finished shift gives XP', x1 > 0, x1); await A.waitForTimeout(1500);

  const A2 = await open('ana@school.org', 'Ana <Diaz>'); await signIn(A2); await A2.waitForFunction(x => CDG.get(ACCT.id()).xp === x, x1); check('XP follows the student to another computer', true);
  await A2.goto(base + 'phlebotomy/' + A2.q); await A2.waitForFunction(() => ACCT.email()); check('modules know the student', /Signed in as Ana/.test(await A2.textContent('[data-acct]')));
  await A2.evaluate(() => ACCT.round('Phlebotomy: Tube match', [{ s: 'Lavender', ok: true }, { s: 'Gold <b>', ok: false }])); await sent(A2); check('a module round is sent', true);
  await A2.click('[data-acct-do=out]'); await A2.waitForSelector('[data-acct-do=in]'); check('sign out clears the student', await A2.evaluate(() => !ACCT.id() && !localStorage.getItem('clinicday1_user')));

  { // Strengths by AMCA category: made-up work for one student, spread over six weeks.
    const C = await open('cam@school.org', 'Cam Roy'); await C.goto(base + 'my.html' + C.q); await signIn(C); await C.waitForFunction(() => /Nothing saved yet/.test(document.querySelector('#msg').textContent)); check('my progress explains when it is empty', true);
    await C.evaluate(() => { const w = 6048e5, add = (k, ago, mode, a) => ACCT.record(ACCT.id(), k, { at: Date.now() - ago * w, what: 'Front desk shift', mode, done: true, secs: 300, groups: [{ l: 'Topic ' + k, ok: 1, n: 2, p: false, a }], missed: ['One <step>'] });
      add('w1', 6, 'shift', { 3.04: [4, 10], 4.01: [3, 10], 1: [9, 10] }); add('w2', 1, 'shift', { 3.04: [9, 10], 4.01: [4, 10], 1: [10, 10] }); add('w3', 0, 'practice', { 4.02: [10, 10] }); add('w4', 0, 'shift', { 3.06: [1, 2] }); ACCT.round('EKG: Rhythm strips', [1, 1, 0, 0, 1, 0].map((ok, i) => ({ s: 'Strip ' + i, ok: !!ok }))); });
    await sent(C); await C.reload(); await C.waitForSelector('.cats'); const t = await C.locator('.cards').innerText(), row = n => C.locator('.cats tr', { hasText: n }).innerText(); await shot(C, 'p-my');
    check('strong category is listed', /My strengths[\s\S]*Professionalism: 95%[\s\S]*Study next/.test(t), t); check('weak category comes with a practice link', /Study next[\s\S]*Office reception: 35%/.test(t) && await C.locator('.cards a[href="./#go=all"]').count() > 0, t);
    check('improvement shows', /Going up, 40% to 90%/.test(await row('Patient intake')), await row('Patient intake')); check('hints do not count', /Not tried/.test(await row('Medical records'))); check('two answers are not enough for a level', /2 answered[\s\S]*Not enough yet/.test(await row('Giving medications'))); check('modules count toward their category', /50%/.test(await row('EKG testing')));
    await C.setViewportSize({ width: 390, height: 800 }); check('no sideways scroll on a phone', await C.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot(C, 'p-my-phone'); }
  const G = await open('ben@school.org', 'Ben Lee'); await G.click('[data-set=bp]'); await G.click('#f button:text("Start")'); check('can practice without signing in', await G.evaluate(() => JSON.parse(localStorage.getItem('clinicday1')).n === 'guest')); await G.click('#fin'); if (await G.isVisible('#fin')) await G.click('#fin');
  check('no XP when not signed in', await G.evaluate(() => !JSON.parse(localStorage.getItem('clinicday1_game') || '{"p":{}}').p.guest));
  await G.goto(base + G.q); await G.waitForFunction(() => ACCT.db()); check('a reload keeps a guest shift open', await G.isVisible('#vRev'));
  await G.evaluate(() => document.querySelector('[data-acct-do=in]').click()); await G.waitForFunction(() => ACCT.email()); await sent(G); check('signing in mid-shift saves it to the account', await G.evaluate(() => JSON.parse(localStorage.getItem('clinicday1')).n === ACCT.id()));
  await G.reload(); check('and a reload still comes back to it', await G.isVisible('#vRev')); await G.evaluate(() => ACCT.ready); await G.click('#out'); await G.click('[data-acct-do=out]'); await G.waitForSelector('[data-acct-do=in]'); check('signing out hides the saved shift', !await G.isVisible('#rs'));
  const L = await open('kid@gmail.com', 'Outsider'); await signIn(L); await L.waitForFunction(() => /not saving online/.test(document.querySelector('.acctmsg').textContent)); check('a personal account is told it cannot save', true); await shot(L, 'p-gmail');
  await L.goto(base + 'board.html' + L.q); await L.waitForFunction(() => /not on the teacher list/.test(document.querySelector('#msg').textContent)); check('others cannot open the teacher page', true);

  await L.goto(base + L.q); await L.waitForFunction(() => ACCT.email()); await L.waitForTimeout(1500); check('students do not see the teacher button', !await L.isVisible('.acctbtn'));
  const H = await open('teach@school.org', 'Teacher'); check('signed out shows no teacher button', !await H.isVisible('.acctbtn')); await signIn(H); await H.waitForSelector('.acctbtn'); await shot(H, 'p-teacher-button');
  await H.click('.acctbtn'); await H.waitForURL(/board\.html$/); check('approved teachers get a button to Student progress', true); await H.goto(base + H.q); await H.waitForSelector('.acctbtn'); await H.click('[data-acct-do=out]'); await H.waitForSelector('[data-acct-do=in]'); check('the teacher button goes away after signing out', !await H.isVisible('.acctbtn')); await H.context().close();
  const T = await open('teach@school.org', 'Teacher', 'board.html'); await signIn(T); await T.waitForSelector('[data-open]'); const row = await T.textContent('tbody'); check('teacher sees the student and XP', row.includes('Ana <Diaz>') && row.includes(String(x1)), row); await shot(T, 'p-board');
  await T.click('[data-view=cats]'); const cr = await T.locator('tbody tr', { hasText: 'Office reception' }).innerText(); check('class view names who needs work', /Cam Roy/.test(cr), cr); await shot(T, 'p-cats'); await T.click('[data-view=class]'); await T.click('[data-open]:text("Cam")'); check('student page shows strengths', /Going up/.test(await T.textContent('.cats'))); await shot(T, 'p-cam'); await T.click('#back');
  await T.click('[data-view=topics]'); check('topics list who needs review', /Tube match.*Ana/s.test(await T.textContent('tbody'))); await shot(T, 'p-topics'); await T.click('[data-view=board]'); await shot(T, 'p-leader');
  const [dl] = await Promise.all([T.waitForEvent('download'), T.click('#csv')]); check('spreadsheet has the student', /Ana <Diaz>/.test(fs.readFileSync(await dl.path(), 'utf8')));
  await T.click('[data-view=class]'); await T.click('[data-open]:text("Ana")'); check('student page shows the work', /Vital signs/.test(await T.textContent('#out')) && /Phlebotomy/.test(await T.textContent('#out'))); await shot(T, 'p-student');
  await T.click('#del'); await T.click('#delY'); await T.waitForFunction(() => /Deleted/.test(document.querySelector('#msg').textContent)); await T.click('#re'); await T.waitForFunction(() => /Ben Lee/.test(document.querySelector('#out').textContent) && !/Ana/.test(document.querySelector('#out').textContent)); check('teacher can delete a student', true);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
