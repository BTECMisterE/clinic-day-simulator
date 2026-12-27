// Plays CMAC study in a real browser. Run: npm i playwright, then node study/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 860 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'study/'); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, txt = p => p.locator('#app').innerText(), tap = (p, a, v) => p.click(`[data-a="${a}"]` + (v === undefined ? '' : `[data-v="${v}"]`));
  const xp = p => p.evaluate(() => { const d = CDG._load().p.s7; return d ? d.xp : 0; }), study = p => p.evaluate(() => CDG._load().p.s7.study), out = p => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('clinicday1_out') || '{}').s7 || {}));
  // Picks the right answer, or a wrong one.
  const pick = async (p, right) => { const a = await p.evaluate(() => { const q = document.querySelector('.ask').textContent; return STUDY.topics.flatMap(t => t.questions).find(x => x[1] === q)[3]; }); await tap(p, 'pick', right ? a : (a + 1) % 4); };
  const quiz = async (p, wrong = 0) => { for (let i = 0; await p.locator('.ask').count(); i++) { await pick(p, i >= wrong); await tap(p, 'next'); } };
  const topicNo = (p, name) => p.evaluate(n => STUDY.topics.findIndex(t => t.name === n), name);

  await Promise.all([(async () => { // the question list
    const p = await open(), r = await p.evaluate(() => { const T = STUDY.topics, q = T.flatMap(t => t.questions); return { n: q.length, ids: new Set(q.map(x => x[0])).size, text: new Set(q.map(x => x[1])).size, w: T.reduce((a, t) => a + t.weight, 0), am: new Set(T.map(t => t.amca)).size, bad: q.filter(x => (x.length !== 6 && x.length !== 7) || !STUDY.chapters[x[5] - 1] || (x[6] && !/^(H\d+|A\d[\d.]+)$/.test(x[6])) || x[2].length !== 4 || new Set(x[2]).size !== 4 || !x[2][x[3]] || !x[4]).map(x => x[0]) }; });
    check('582 complete questions, no repeats, weights add to 100', r.n === 582 && r.ids === 582 && r.text === 582 && r.w === 100 && r.am === 14 && !r.bad.length, JSON.stringify(r));
    check('signed out: offers Google sign-in', await p.isVisible('[data-acct-do=in]')); await tap(p, 'topic', 0); await tap(p, 'quiz'); await pick(p, false); await p.reload();
    check('signed out: progress lasts while the tab is open', /tried 1 of 582/.test(await txt(p))); check('signed out: nothing goes in the game record', await p.evaluate(() => !Object.keys(CDG._load().p).length));
  })(), (async () => { // quizzes
    const p = await open({}, true); await shot(p, 'home', true); check('shows who is signed in', /^AD/.test(await p.textContent('.bar .acctic')));
    const i = await topicNo(p, 'Infection Control'); await tap(p, 'topic', i); await shot(p, 'topic'); await tap(p, 'quiz'); await pick(p, false); check('a wrong answer shows the right one and why', /Not quite. The answer is:/.test(await txt(p))); await shot(p, 'quiz-wrong');
    check('choices lock after an answer', await p.locator('.opts button:enabled').count() === 0); await tap(p, 'next'); await quiz(p, 1); check('topic quiz score', /8 of 10/.test(await txt(p)), await txt(p)); await shot(p, 'quiz-end');
    const x1 = await xp(p), o = await out(p); check('topic quiz gives XP', x1 > 0); check('the round waits to be sent', o.length === 1 && o[0].what === 'CMAC study: Infection Control' && o[0].groups[0].ok === 8 && o[0].groups[0].p && o[0].missed.length === 2, JSON.stringify(o));
    await tap(p, 'quiz'); check('the next set uses new questions', await p.evaluate(() => { const q = document.querySelector('.ask').textContent, id = STUDY.topics.flatMap(t => t.questions).find(x => x[1] === q)[0]; return !CDG._load().p.s7.study.q[id]; }));
    await quiz(p); check('same kind again today gives no more step XP', await xp(p) - x1 <= 40 && Object.keys((await study(p)).q).length === 20);
    await tap(p, 'topic'); await tap(p, 'home'); check('home counts tried and missed', /tried 20 of 582/.test(await txt(p)) && /2 questions to fix/.test(await txt(p)));
    await tap(p, 'missed'); await quiz(p, 1); check('review keeps what is still wrong', /1 of 2/.test(await txt(p)) && await p.isVisible('[data-a=missed]')); await tap(p, 'missed'); await quiz(p); check('review ends when all are fixed', /1 of 1/.test(await txt(p)) && !await p.isVisible('[data-a=missed]'));
    await tap(p, 'home'); await tap(p, 'weak'); check('weak areas asks 20', /of 20/.test(await txt(p))); await tap(p, 'home');
    await tap(p, 'topic', i); await tap(p, 'flash'); const q1 = await p.textContent('.flash strong'); await shot(p, 'flash'); await tap(p, 'flip'); check('a card turns over', await p.textContent('.flash strong') !== q1); await tap(p, 'flip'); check('and back', await p.textContent('.flash strong') === q1); await tap(p, 'fnext'); check('next card', /Card 2 of 42/.test(await txt(p)));
    await p.reload(); check('progress is still there after a reload', /tried 20 of 582/.test(await txt(p)));
  })(), (async () => { // book chapters
    const p = await open({}, true); check('all 26 book chapters are listed', await p.locator('.topic[data-v^=c]').count() === 26);
    await tap(p, 'topic', 'c14'); await shot(p, 'chapter'); await tap(p, 'quiz'); await pick(p, false); check('a new question says where to check the answer', /Check it: (Medical Assisting: The Basics, page|AMCA CMAC Study Guide, section) \d/.test(await txt(p)) || await p.evaluate(() => { const q = document.querySelector('.ask').textContent; return !STUDY.topics.flatMap(t => t.questions).find(x => x[1] === q)[6]; })); await shot(p, 'chapter-wrong');
    await tap(p, 'next'); await quiz(p); const o = await out(p), ids = Object.keys((await study(p)).q);
    check('a chapter quiz asks only that chapter', ids.length === 10 && await p.evaluate(l => STUDY.topics.flatMap(t => t.questions).filter(q => l.includes(q[0])).every(q => q[5] === 14), ids));
    check('a chapter round is saved by chapter and exam topic', o.length === 1 && /^CMAC study: Chapter 14, /.test(o[0].what), JSON.stringify(o)); await tap(p, 'topic', 'c14'); await tap(p, 'tmiss'); await quiz(p); check('missed questions can be reviewed by chapter', /1 of 1/.test(await txt(p)));
    await tap(p, 'topic', 'c14'); await tap(p, 'flash'); check('chapter flashcards', /Card 1 of 13/.test(await txt(p)));
  })(), (async () => { // short exam: leave, come back, submit
    const p = await open({}, true); await tap(p, 'exam', 'short');
    const mixOf = async () => p.evaluate(() => { const x = JSON.parse(localStorage.getItem('clinicday1_exam')).s7; return STUDY.topics.map(t => x.ids.filter(i => t.questions.some(q => q[0] === i)).length); });
    const m = await mixOf(); check('50 questions, weighted by topic', m.reduce((a, n) => a + n) === 50 && m[0] === 5 && m[2] >= 12 && Math.min(...m.slice(0, 13)) >= 1 && m[13] === 0, m); check('the clock runs', /4[23]:\d\d left/.test(await txt(p)));
    await pick(p, true); check('no feedback during the exam', !/Right|Not quite/.test(await txt(p))); await shot(p, 'exam'); await tap(p, 'xnext'); await pick(p, true); const q2 = await p.textContent('.ask');
    await p.reload(); check('a reload keeps the exam', /unfinished exam/.test(await txt(p)) && /2 of 50 answered/.test(await txt(p))); await shot(p, 'home-open'); await tap(p, 'resume'); check('it opens at the same question with the answer kept', await p.textContent('.ask') === q2 && await p.locator('.opts [aria-pressed=true]').count() === 1);
    for (let i = 2; i < 45; i++) { await tap(p, 'xnext'); await pick(p, i < 40); } await tap(p, 'sheet'); check('answer check counts blanks', /5 questions not answered/.test(await txt(p))); await shot(p, 'sheet');
    await tap(p, 'jump', 45); check('a number opens its question', /Question 46 of 50/.test(await txt(p))); await tap(p, 'sheet'); await tap(p, 'submit');
    check('exam score', /80%/.test(await txt(p)) && /40 of 50 right/.test(await txt(p)) && await p.locator('.rev li').count() === 50, (await txt(p)).slice(0, 200)); await shot(p, 'exam-end');
    const o = await out(p), s = await study(p); check('exam is saved for the teacher and in past exams', o.length === 1 && o[0].what === 'CMAC practice exam' && o[0].missed.length === 10 && s.ex.length === 1 && s.ex[0][1] === 40, JSON.stringify(s.ex));
    check('a long round earns XP for 20 questions at most', await xp(p) <= 100 + 40 * 3, await xp(p)); await tap(p, 'home'); check('past exams are listed', /Past exams/.test(await txt(p)) && !/unfinished/.test(await txt(p)));
  })(), (async () => { // full exam, clock
    const c = await b.newContext(); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.clock.install(); await p.goto(base + 'study/');
    await tap(p, 'exam', 'full'); check('full exam: 175 questions, 2 hours 30 minutes', /of 175/.test(await txt(p)) && /2:\d\d:\d\d left/.test(await txt(p)), await txt(p));
    await p.clock.fastForward(60 * 60000); await p.clock.runFor(1000); check('an hour later', /1:29:\d\d left/.test(await txt(p)), (await txt(p)).slice(0, 80)); await tap(p, 'home'); await p.clock.fastForward(60 * 60000); await tap(p, 'resume'); await p.clock.runFor(1000); check('the clock stops while away', /1:29:\d\d left/.test(await txt(p)), (await txt(p)).slice(0, 80));
    await p.clock.fastForward(91 * 60000); await p.clock.runFor(1000); check('time out submits the exam', /Time ran out/.test(await txt(p)));
    await tap(p, 'home'); await p.check('#nc'); await tap(p, 'exam', 'short'); check('no clock when clocks are off', await p.textContent('.clock') === ''); await tap(p, 'home'); await tap(p, 'drop'); check('an open exam can be deleted', await p.isVisible('[data-a=exam]'));
  })(), (async () => { // two computers
    const p = await open({}, true), r = await p.evaluate(() => { CDG.saveStudy('s7', { q: { inf1: [1, 0, 0], inf2: [0, 3, 1] }, ex: [[5, 1, 2, 'short', 9]] }); CDG.merge('s7', { xp: 90, study: { q: { inf1: [2, 2, 0], ecg1: [1, 0, 0] }, ex: [[3, 2, 2, 'short', 9], [5, 1, 2, 'short', 9]] } }); const s = CDG.get('s7').study; CDG.merge('s7', { xp: 500 }); return [s, CDG.get('s7').study, CDG.get('s7').xp]; });
    check('progress from two computers joins', JSON.stringify(r[0].q.inf1) === '[2,2,0]' && r[0].q.inf2[1] === 3 && r[0].q.ecg1[0] === 1 && r[0].ex.length === 2 && JSON.stringify(r[0]) === JSON.stringify(r[1]) && r[2] === 500, JSON.stringify(r));
    check('a full record fits the 40,000 character limit in the database rules', await p.evaluate(() => { const q = {}, ex = []; STUDY.topics.forEach(t => t.questions.forEach(x => { q[x[0]] = [99, 99, 1]; })); for (let i = 0; i < 20; i++) ex.push([Date.now() + i, 175, 175, 'short', 9000]); CDG.saveStudy('s7', { q, ex }); const g = CDG.get('s7'); for (let i = 0; i < 300; i++) g.seen.push('study-2026-12-24:missed' + i); return JSON.stringify(g).length; }) < 25000);
  })(), (async () => { // phone
    const p = await open({ viewport: { width: 390, height: 800 }, colorScheme: 'dark', hasTouch: true }), wide = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); let ok = await wide(); await shot(p, 'phone-home', true); await tap(p, 'topic', 0); ok = ok && await wide(); await tap(p, 'quiz'); await pick(p, true); ok = ok && await wide(); await shot(p, 'phone-quiz');
    await tap(p, 'topic'); await tap(p, 'home'); await tap(p, 'exam', 'full'); await tap(p, 'sheet'); ok = ok && await wide(); await shot(p, 'phone-sheet'); check('no sideways scroll on a phone', ok);
    await p.goto(base); await p.click('.mi[href="study/"]'); await p.waitForSelector('.topics'); check('practice menu opens CMAC study', true);
  })()]);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
