// Teacher assignments in a real browser, against the Firestore and Auth emulators. Run it the same way as progress-flow.js.
// With OLD_RULES=1 and the emulator running the rules from before assignments, it checks that nothing breaks.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), SHOTS = process.env.SHOTS, FB = process.env.FIREBASE, PROJECT = 'clincal-day-simulator';
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
const DB = `http://127.0.0.1:8085/v1/projects/${PROJECT}/databases/(default)/documents`, own = { headers: { authorization: 'Bearer owner', 'content-type': 'application/json' } };
const seed = (c, id) => fetch(`${DB}/${c}?documentId=${id}`, { ...own, method: 'POST', body: '{"fields":{"at":{"integerValue":"1"}}}' });
(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await seed('teacherEmails', 'teach@school.org'); await seed('schoolDomains', 'school.org');
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch({ args: ['--no-proxy-server'] }), errs = [], invites = [];
  const open = async (email, name, at = '') => { const c = await b.newContext({ viewport: { width: 1180, height: 900 } }); await c.route(/fonts\.g/, r => r.abort());
    // A made-up admin stands in for the real one. Start the emulator with the same swap in firestore.rules (see README).
    await c.route(/\/account\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'account.js'), 'utf8').replace(/var ADMIN = '[0-9a-f]+'/, "var ADMIN = '" + require('crypto').createHash('sha256').update('boss@school.org').digest('hex') + "'") })); await c.route(/gstatic\.com\/firebasejs/, r => r.fulfill({ path: path.join(FB, path.basename(r.request().url())), contentType: 'text/javascript' }));
    // Stands in for the invite email script.
    await c.route(/\/firebase\/config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'firebase/config.js'), 'utf8') + "\nwindow.INVITE_URL = 'https://invite.test/exec';" }));
    await c.route(/invite\.test/, r => { invites.push(r.request().postDataJSON()); return r.fulfill({ json: { ok: true }, headers: { 'access-control-allow-origin': '*' } }); });
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.q = `?emu=127.0.0.1&temail=${email}&tname=${encodeURIComponent(name)}`; await p.goto(base + at + p.q); await p.waitForFunction(() => ACCT.db()); return p; };
  const shot = async (p, n) => { if (!SHOTS) return; await p.addStyleTag({ content: '.firebase-emulator-warning{display:none!important}' }); await p.mouse.move(0, 0); await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); };
  const signIn = async p => { await p.click('[data-acct-do=in]'); await p.waitForSelector('.acctic'); }, signOut = async p => { await p.click('.acctic'); await p.click('[data-acct-do=out]'); await p.waitForSelector('[data-acct-do=in]'); }, xp = p => p.evaluate(() => CDG.get(ACCT.id()).xp);
  const sent = p => p.waitForFunction(() => { const o = JSON.parse(localStorage.getItem('clinicday1_out') || '{}')[ACCT.id()]; return o && !Object.keys(o).length; });

  const fits = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const S = await open('ana@school.org', 'Ana Diaz'); await signIn(S);
  if (process.env.OLD_RULES) {
    await S.waitForSelector('#track li'); await S.waitForTimeout(1500); check('old rules: the start page has no assignment box', !await S.isVisible('#assign'));
    await S.evaluate(() => ACCT.round('EKG: Leads', [{ s: 'V1', ok: true }])); await sent(S); check('old rules: work still saves', !await S.textContent('.acctmsg'));
    const T = await open('teach@school.org', 'Ms Teach', 'assignments.html'); await signIn(T); await T.waitForFunction(() => /Publish the newest rules/.test(document.querySelector('#msg').textContent)); check('old rules: the teacher page says to publish the rules', true);
  } else {
    await S.waitForSelector('#assign:not([hidden])'); check('a student with no class is offered to join', /Which class are you in/.test(await S.textContent('#assign')) && await S.isVisible('#ascode'));
    const T = await open('teach@school.org', 'Ms Teach', 'assignments.html'); await signIn(T); await T.waitForSelector('#newc'); await T.fill('#cname', 'Period <2>'); await T.click('#newc button'); await T.waitForSelector('.code');
    const code = await T.textContent('.code'); check('the class gets a 6 character code', /^[A-Z0-9]{6}$/.test(code), code);
    const due = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    const give = async (label, d) => { await T.selectOption('#what', { label }); await T.fill('#due', d); await T.click('#newa button'); await T.waitForFunction(l => [...document.querySelectorAll('summary b')].some(b => b.textContent === l), label); };
    const titles = await T.locator('#what option').allTextContents(); check('activities and chapters can be assigned, free charting cannot', titles.includes('Vital signs') && titles.includes('EKG lab') && titles.some(t => /^Chapter 1: /.test(t)) && !titles.includes('Free charting'), titles.slice(0, 20).join());
    await give('EKG lab', due); await give('Vital signs', '2020-01-01'); const ch = titles.find(t => /^Chapter 1: /.test(t)); await give(ch, due);
    await S.fill('#ascode', 'zzzzzz'); await S.click('.asjoin button'); await S.waitForFunction(() => /No class has that code/.test(document.querySelector('#assign').textContent)); check('a wrong code is explained', true);
    await S.fill('#ascode', code.toLowerCase()); await S.click('.asjoin button'); await S.waitForSelector('#assign li'); check('after joining, the assignments show', await S.locator('#assign li').count() === 3); check('the class name is shown safely', /Period <2>/.test(await S.textContent('#assign')));
    check('past due is marked', /Past due/.test(await S.locator('#assign li', { hasText: 'Vital signs' }).textContent())); await shot(S, 'a-student');
    await S.setViewportSize({ width: 390, height: 800 }); check('the start page fits a phone', await fits(S)); await shot(S, 'a-student-phone'); await S.setViewportSize({ width: 1180, height: 900 });
    await S.locator('#assign li', { hasText: 'Vital signs' }).locator('a').click(); await S.waitForSelector('#pickd:not([hidden])'); check('Start opens a built-in activity', await S.isVisible('#pickd') && await S.textContent('#pickh') === 'Vital signs' && !await S.isVisible('#assign')); await S.click('#mback');
    await S.locator('#assign li', { hasText: 'Chapter 1' }).locator('a').click(); await S.waitForURL(/study\/#c1$/); await S.goto(base + 'study/' + S.q + '#c1'); await S.waitForFunction(() => ACCT.email()); check('Start opens the chapter quiz', /Chapter 1,/.test(await S.textContent('h1')));
    await S.click('[data-a=quiz], [data-a=all]'); for (let i = 0; i < 80 && await S.locator('[data-a=pick]').count(); i++) { await S.locator('[data-a=pick]').first().click(); await S.click('[data-a=next]'); } await sent(S);
    await S.evaluate(() => ACCT.round('EKG: Leads', [{ s: 'V1', ok: true }, { s: 'V2', ok: false }])); await sent(S);
    await S.goto(base + S.q); await S.waitForSelector('#assign li'); await S.waitForFunction(() => document.querySelectorAll('#assign .asok').length === 2);
    check('finished work is marked with the best score', /Finished, best 50%/.test(await S.locator('#assign li', { hasText: 'EKG lab' }).textContent())); await shot(S, 'a-done');
    check('other parts of the page can read the list', await S.evaluate(() => ASSIGN.today().filter(x => x.done).length) === 2);
    await T.click('#re'); await T.waitForSelector('details'); await T.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); await T.waitForTimeout(200);
    const sum = await T.locator('summary').allTextContents(); check('the teacher sees who finished', sum.some(s => /EKG lab.*1 of 1 finished/.test(s)) && sum.some(s => /Chapter 1.*1 of 1/.test(s)) && sum.some(s => /Vital signs.*0 of 1/.test(s)), sum.join('|'));
    check('past due and unfinished reads Missing', /Missing/.test(await T.locator('details', { hasText: 'Vital signs' }).textContent())); await shot(T, 'a-teacher'); await T.setViewportSize({ width: 390, height: 800 }); check('the teacher page fits a phone', await fits(T)); await T.setViewportSize({ width: 1180, height: 900 });
    await seed('teacherEmails', 't2@school.org'); const T2 = await open('t2@school.org', 'Mr Two', 'assignments.html'); await signIn(T2); await T2.waitForSelector('#newc'); check('another teacher does not see the class', !/Period/.test(await T2.textContent('main')));
    const N = await open('ben@school.org', 'Ben Lee'); await signIn(N); await N.waitForSelector('#assign:not([hidden])'); check('a student outside the class gets no assignments', await N.locator('#assign li').count() === 0);
    { // Single patient visits: several at once, and only the one finished counts.
      await T.click('#vis summary'); await T.fill('#due', due); await T.click('#newa button'); await T.waitForFunction(() => /tick a patient visit/.test(document.querySelector('#need').textContent)); check('assigning nothing is explained', true);
      const pick = async n => T.locator('.visits label', { hasText: n }).locator('input').check();
      await pick('Chest pain at the front desk'); await pick('Sprained ankle'); check('the count of picked visits shows', /2 picked/.test(await T.textContent('#nvis'))); await shot(T, 'v-pick');
      await T.setViewportSize({ width: 390, height: 800 }); check('the visit list fits a phone', await fits(T)); await T.setViewportSize({ width: 1180, height: 900 });
      await T.fill('#due', due); await T.click('#newa button'); await T.waitForFunction(() => [...document.querySelectorAll('summary b')].filter(b => /^Patient visit: /.test(b.textContent)).length === 2); check('two visits are assigned at once', true);
      await S.goto(base + S.q); await S.waitForSelector('#assign li'); const link = S.locator('#assign li', { hasText: 'Chest pain' }).locator('a'); check('the student gets a link to that visit', /scenarios\/#v=chest$/.test(await link.getAttribute('href')));
      await link.click(); await S.waitForURL(/scenarios\//); await S.goto(base + 'scenarios/' + S.q + '#v=chest'); await S.waitForFunction(() => ACCT.email()); check('Start opens that visit', /Chest pain at the front desk\. Step 1 of/.test(await S.textContent('#app .top')));
      const name = await S.evaluate(() => VISITS.find(v => v.id === 'chest').n); await S.evaluate(n => ACCT.round('Scenarios: ' + n, [{ s: 'a', ok: true }, { s: 'b', ok: true }]), name); await sent(S);
      await S.goto(base + S.q); await S.waitForSelector('#assign .asok'); check('the finished visit is marked, the other is not', /Finished, best 100%/.test(await S.locator('#assign li', { hasText: 'Chest pain' }).textContent()) && !/Finished/.test(await S.locator('#assign li', { hasText: 'Sprained ankle' }).textContent()));
      await T.click('#re'); await T.waitForFunction(() => [...document.querySelectorAll('summary')].some(x => /Chest pain.*1 of 1/.test(x.textContent))).catch(() => {}); const sum = await T.locator('summary').allTextContents(); check('the teacher sees who finished each visit', sum.some(x => /Chest pain.*1 of 1 finished/.test(x)) && sum.some(x => /Sprained ankle.*0 of 1/.test(x)), sum.join('|'));
    }
    await T.click('[data-kick]'); await T.click('[data-kick]'); await T.waitForFunction(() => /Nobody yet/.test(document.querySelector('#out').textContent)); await S.reload(); await S.waitForSelector('#assign:not([hidden])'); await S.waitForTimeout(800); check('a removed student loses the assignments', await S.locator('#assign li').count() === 0);
    await S.fill('#ascode', code); await S.click('.asjoin button'); await S.waitForSelector('#assign li'); check('a student sees which class they are in', /My class: Period <2>, Ms Teach/.test(await S.textContent('.asin')));
    // Changing class: joining another one can replace the first.
    await T.fill('#cname', 'Period 5'); await T.click('#newc button'); await T.waitForFunction(() => /Period 5/.test(document.querySelector('h2').textContent)); const code5 = await T.textContent('.code');
    await S.click('#assign summary'); await S.fill('#ascode', code5); await shot(S, 'a-change-class'); await S.click('.asjoin [value=swap]'); await S.waitForFunction(() => /My class: Period 5/.test(document.querySelector('.asin').textContent)); check('a student can switch class', !/Period <2>/.test(await S.textContent('#assign')));
    await S.fill('#ascode', code); await S.click('.asjoin .quiet'); await S.waitForFunction(() => /My classes: /.test(document.querySelector('.asin').textContent)); check('a student can be in two classes', /Period <2>/.test(await S.textContent('.asin')) && /Period 5/.test(await S.textContent('.asin')));
    await S.click(`[data-leave="${code5}"]`); await S.click(`[data-leave="${code5}"]`); await S.waitForFunction(() => !/Period 5/.test(document.querySelector('#assign').textContent)); await T.selectOption('#pick', code); await T.waitForFunction(c => document.querySelector('.code').textContent === c, code);
    await S.click('[data-leave]'); await S.click('[data-leave]'); await S.waitForFunction(() => !document.querySelector('.asin')); check('a student can leave', await S.locator('#assign li').count() === 0);
    await T.click('#lock'); await T.waitForFunction(() => /New students cannot join/.test(document.querySelector('#out').textContent)); await N.fill('#ascode', code); await N.click('.asjoin button'); await N.waitForFunction(() => /not taking new students/.test(document.querySelector('#assign').textContent)); check('a closed class takes no new students', true);
    await T.click('#delc'); await T.click('#delc'); await T.waitForFunction(() => document.querySelector('h2').textContent === 'Period 5'); await T.click('#delc'); await T.click('#delc'); await T.waitForFunction(() => /Class deleted/.test(document.querySelector('#msg').textContent)); check('a teacher can delete a class', true);
  }
  if (!process.env.OLD_RULES) { // Teachers see only their own classes, co-teachers see one class, and only the admin manages teachers.
    const has = (p, re) => p.waitForFunction(r => new RegExp(r).test(document.querySelector('main').textContent), re).then(() => true, () => false);
    const make = async (p, n) => { await p.waitForSelector('#newc'); await p.fill('#cname', n); await p.click('#newc button'); await p.waitForFunction(n => [...document.querySelectorAll('h2')].some(h => h.textContent === n), n); return p.textContent('.code'); };
    const join = async (p, code) => { await p.goto(base + p.q); await p.waitForSelector('#assign:not([hidden])'); if (!await p.isVisible('#ascode')) await p.click('#assign summary'); await p.fill('#ascode', code); await p.click('.asjoin button:last-of-type'); await p.waitForFunction(() => /You joined/.test(document.querySelector('#assign').textContent)); };
    const T = await open('teach@school.org', 'Ms Teach', 'assignments.html'); await signIn(T); const c1 = await make(T, 'Morning');
    const T2 = await open('t2@school.org', 'Mr Two', 'assignments.html'); await signIn(T2); const c2 = await make(T2, 'Afternoon');
    const A = await open('cat@school.org', 'Cat Ames'); await signIn(A); await join(A, c1); await A.evaluate(() => ACCT.round('EKG: Leads', [{ s: 'V1', ok: true }])); await sent(A);
    const B = await open('dee@school.org', 'Dee Boyd'); await signIn(B); await join(B, c2); await B.evaluate(() => ACCT.round('EKG: Leads', [{ s: 'V1', ok: false }])); await sent(B);
    const L = await open('eli@school.org', 'Eli Cole'); await signIn(L); await L.evaluate(() => ACCT.round('EKG: Leads', [{ s: 'V1', ok: true }])); await sent(L);
    await T.goto(base + 'board.html' + T.q); check('a teacher sees their own student', await has(T, 'Cat Ames')); const all = await T.textContent('main'); check('and no one from another class or from no class', !/Dee Boyd|Eli Cole|Ana Diaz/.test(all), all); await shot(T, 'r-board');
    check('a teacher who is not the admin cannot manage teachers', !await T.isVisible('#teachers'));
    await T.click('[data-open]'); await T.click('#del'); check('a listed teacher can still delete their student', await T.isVisible('#delY')); await T.click('#delN');
    // co-teacher: not on the teacher list
    const H = await open('helper@school.org', 'Hal Per', 'assignments.html'); await signIn(H); check('before being named, a helper is not let in', await has(H, 'not on the teacher list'));
    await T.goto(base + 'assignments.html' + T.q); await T.waitForSelector('#newco'); const co = async e => { await T.fill('#coemail', e); await T.click('#newco button'); };
    await co('cat@school.org'); check('a student cannot be named co-teacher', await has(T, 'is a student in this class'));
    await co('Helper@school.org'); check('the owner adds a co-teacher', await has(T, 'helper@school.org Remove')); check('and the co-teacher is emailed the class code', await has(T, 'helper@school.org was added. We emailed them an invite') && invites.some(q => q.to === 'helper@school.org' && q.code === c1)); await shot(T, 'r-co');
    await H.reload(); await H.waitForSelector('.code'); check('the co-teacher sees that class only', await H.textContent('.code') === c1 && !/Afternoon/.test(await H.textContent('main')));
    check('the co-teacher cannot make or delete classes or name co-teachers', !await H.locator('#newc, #delc, #newco').count());
    const due = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10); await H.selectOption('#what', { label: 'EKG lab' }); await H.fill('#due', due); await H.click('#newa button'); check('the co-teacher can assign', await has(H, 'EKG lab, due'));
    await H.goto(base + 'board.html' + H.q); check('the co-teacher sees the class progress', await has(H, 'Cat Ames') && !/Dee Boyd/.test(await H.textContent('main')));
    await H.click('[data-open]'); check('the co-teacher cannot delete a student record', !await H.isVisible('#del'));
    await H.goto(base + H.q); await H.waitForSelector('.tkteach:not([hidden])'); check('the co-teacher gets the teacher buttons, not the admin one', !await H.isVisible('.tkadmin'));
    await T.click('[data-uncot]'); await T.click('[data-uncot]'); await T.waitForFunction(() => !document.querySelector('[data-uncot]')); await H.goto(base + 'board.html' + H.q); check('removing a co-teacher ends their access', await has(H, 'not on the teacher list'));
    // admin
    const M = await open('boss@school.org', 'The Admin'); await signIn(M); await M.waitForSelector('.tkadmin:not([hidden])'); check('the admin has a Manage teachers button', true);
    await M.click('.tkadmin'); await M.goto(base + 'assignments.html' + M.q + '#addteacher'); await M.waitForSelector('#teachers:not([hidden]) li'); check('the admin sees every class', await has(M, '(?=[\\s\\S]*Morning)(?=[\\s\\S]*Afternoon)'), await M.textContent('main'));
    check('and can manage one that is not theirs', await M.locator('#delc').count() === 1 && await M.locator('#newco').count() === 1);
    await M.fill('#teachers input', 'New@school.org'); await M.click('#teachers form button'); check('the admin adds a teacher', await has(M, 'new@school.org can now sign in as a teacher'), await M.textContent('#teachers') + ' | ' + await M.textContent('#msg'));
    check('and the new teacher is emailed', await has(M, 'We emailed them an invite') && invites.some(q => q.to === 'new@school.org' && !q.code && q.token)); await shot(M, 'r-admin');
    await M.setViewportSize({ width: 390, height: 800 }); check('the teacher list fits a phone', await fits(M));
    const rm = M.locator('[data-remove="new@school.org"]'); await rm.click(); await rm.click(); check('the admin removes a teacher', await has(M, 'new@school.org is no longer a teacher'));
    check('the admin cannot remove themself', !await M.locator('[data-remove="boss@school.org"]').count());
    await M.goto(base + 'board.html' + M.q); check('the admin sees every student, in a class or not', await has(M, 'Cat Ames') && /Dee Boyd/.test(await M.textContent('main')) && /Eli Cole/.test(await M.textContent('main'))); await shot(M, 'r-board-admin');
  }
  check('no script errors', !errs.length, errs.join(' | ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
