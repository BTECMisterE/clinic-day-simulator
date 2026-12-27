// Checks the practice menu in a real browser. Run: npm i playwright, then node menu.test.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async o => { const c = await b.newContext({ viewport: { width: 1180, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (o && o.as) await c.addInitScript(u => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('clinicday1_user', JSON.stringify({ uid: u, name: 'Ana ' + u })); } }, o.as); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base); return p; };
  const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); }, cur = p => p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1') || '{}'));
  let p = await open({ as: 's9' }); await shot(p, 'menu', true); const items = await p.evaluate(() => MENU.flatMap(g => g.items));
  for (const x of items.filter(x => x.href)) check('page exists: ' + x.href, (await p.request.get(base + x.href)).ok());
  check('every built-in shift type is on the menu', await p.evaluate(() => [...document.querySelector('#set').options].every(o => MENU.some(g => g.items.some(i => i.set === o.value)))));
  for (const x of items.filter(x => x.set)) {
    const q = await open(); await q.click(`[data-set=${x.set}]`); check(x.name + ': form names the choice', await q.textContent('#pickh') === x.name); if (x.set === 'pick') { await q.check('#sk_4'); await shot(q, 'menu-form'); }
    check(x.name + ': chapter list only when it matters', await q.isVisible('#skipc') === ['visit', 'chap', 'day'].includes(x.set)); await q.click('#f button:text("Start")'); check(x.name + ': starts', await q.isVisible('#vWork') && (await cur(q)).set === x.set); await q.context().close(); }
  await p.click('[data-set=bp]'); await p.click('#mback'); check('back returns to the menu', await p.isVisible('#menu') && !await p.isVisible('#f'));
  await p.click('[data-set=visit]'); await p.click('#f button:text("Start")'); await p.waitForSelector('#vWork:not([hidden])');
  const newTab = () => p.evaluate(() => sessionStorage.removeItem('openShift'));
  await p.reload(); check('reload in the same tab goes back to the open shift', await p.isVisible('#vWork') && !await p.isVisible('#vStart'));
  await newTab(); await p.reload(); check('a new tab offers the saved shift beside the menu', await p.isVisible('#rs') && await p.isVisible('#menu')); await shot(p, 'menu-saved');
  await p.click('[data-set=bp]'); await p.click('#f button:text("Start")'); check('a different choice asks about the saved shift', /unfinished One patient visit/.test(await p.textContent('#skm'))); await shot(p, 'menu-ask');
  await p.click('#oldY'); check('continue opens the saved shift', (await cur(p)).set === 'visit');
  await p.click('#out'); check('sign out returns to the menu', await p.isVisible('#menu')); await p.click('[data-set=bp]'); await p.click('#f button:text("Start")'); await p.click('#oldN'); check('erase starts the new choice', (await cur(p)).set === 'bp');
  const as = u => p.evaluate(u => u ? localStorage.setItem('clinicday1_user', JSON.stringify({ uid: u, name: 'Ben' })) : localStorage.removeItem('clinicday1_user'), u);
  await as('s3'); await p.reload(); check('another student in the same tab does not see the open shift', await p.isVisible('#menu') && !await p.isVisible('#rs')); await p.click('[data-set=vital]'); await p.click('#f button:text("Start")'); check('another student does not lose the saved shift', (await cur(p)).n === 's3' && await p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1_ns9')).set === 'bp'));
  await p.click('#out'); check('save and exit offers the shift again', await p.isVisible('#rs')); await p.click('#rsno'); check('"not now" keeps the menu', await p.isVisible('#menu') && !await p.isVisible('#rs'));
  await as(null); await p.reload(); check('signed out: the sign-in button shows, no saved shift', await p.isVisible('[data-acct-do=in]') && !await p.isVisible('#rs')); await p.click('[data-set=bp]'); check('signed out: the form says nothing is saved', /not signed in/.test(await p.textContent('#who'))); await p.click('#mback');
  check('no student number is asked for', await p.locator('#num').count() === 0);
  { // Every graded step of a visit, such as the patient position in rooming, reaches the saved progress.
    const q = await open({ as: 's5' }); await q.click('[data-set=visit]'); await q.click('#f button:text("Start")');
    for (let i = 0; i < 40 && !await q.isVisible('#vEnd'); i++) await q.click(await q.isVisible('#nx') ? '#nx' : '#fin');
    const r = await q.evaluate(() => { const s = JSON.parse(localStorage.getItem('clinicday1')), w = Object.values(JSON.parse(localStorage.getItem('clinicday1_out')).s5)[0], all = s.res.flat(); return { done: w.done, all: all.length, sent: w.groups.reduce((a, g) => a + g.n, 0), missed: w.missed.length === all.filter(x => !x.ok).length, pos: w.missed.some(m => /right position for this exam/.test(m)), room: all.filter(x => x.g === 'S98').length === (w.groups.find(g => g.l === 'Patient intake') || {}).n }; });
    check('saved progress counts every step, patient position too', r.done && r.all === r.sent && r.missed && r.pos && r.room, JSON.stringify(r)); await q.context().close(); }
  { // The server copy of menu.js differs from the cached one and answers slowly.
    const c = await b.newContext(), q = await c.newPage(); let loads = 0; q.on('load', () => loads++); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all'));
    await q.addInitScript(() => { const f = window.fetch; window.fetch = (u, o) => /menu\.js/.test(u) && o && o.cache === 'no-store' ? new Promise(r => setTimeout(() => r(new Response('newer')), 1500)) : f(u, o); });
    await q.goto(base); await q.click('[data-set=day]'); await q.click('#f button:text("Start")'); await q.waitForTimeout(3000);
    check('a new version does not reload over an open shift', loads === 1 && await q.isVisible('#vWork'));
    const c2 = await b.newContext(), q2 = await c2.newPage(); let l2 = 0; q2.on('load', () => l2++); await c2.route(/fonts\.g|gstatic/, r => r.abort()); await c2.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all'));
    await q2.addInitScript(() => { const f = window.fetch; window.fetch = (u, o) => /menu\.js/.test(u) && o && o.cache === 'no-store' ? Promise.resolve(new Response('newer')) : f(u, o); });
    await q2.goto(base); await q2.waitForTimeout(1500); check('a new version still refreshes the start page once', l2 === 2, l2);
  }
  { // An office pop-up arrives while a student is typing.
    const c = await b.newContext(), q = await c.newPage(); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); await q.clock.install(); q.setDefaultTimeout(6000);
    await q.goto(base); await q.click('[data-set=free]'); await q.click('#f button:text("Start")'); await q.click('#pane [data-c]');
    await q.click('#c_phone'); await q.clock.runFor(66000); check('pop-up opens over the chart', await q.isVisible('#pop'));
    await q.keyboard.press('End'); await q.keyboard.type(' 9'); await q.keyboard.press('Space');
    check('typing goes to the chart, not the pop-up', await q.isVisible('#pop') && (await q.inputValue('#c_phone')).includes(' 9'));
    const ask = await q.textContent('#pop p'); await q.click('#pop [data-po="0"]'); check('an answer shows its result in the pop-up', await q.isVisible('#pop') && await q.textContent('#pop p') !== ask);
    await q.click('#pop [data-po="ok"]'); check('Close puts the pop-up away and keeps the chart', !await q.isVisible('#pop') && await q.isVisible('#c_phone')); await c.close();
  }
  { // Every pop-up says right away whether the choice was the best one, and why.
    const c = await b.newContext(), q = await c.newPage(); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); await q.clock.install(); q.setDefaultTimeout(6000);
    await q.goto(base); await q.click('[data-set=free]'); await q.click('#f button:text("Start")'); const bad = [];
    for (let i = 0; i < 5; i++) for (const k of [0, 1]) { await q.evaluate(v => { const m = Math.random; Math.random = () => { Math.random = m; return v; }; }, (i + .5) / 5); await q.clock.fastForward(310000);
      await q.click(`#pop [data-po="${k}"]`); const t = await q.textContent('#pop .fb'); if (k ? !/Not the best choice.*Best choice: .*Why: ./.test(t) : !/Right.*Why: ./.test(t)) bad.push(i + '/' + k + ' ' + t);
      if (i === 1 && !(k ? /Best choice: Send the call to the receptionist/ : /Right.*You stay with your patient/).test(t)) bad.push('reschedule call goes to the receptionist ' + t); if (SHOTS && (i === 1 || i === 3)) await q.locator('#pop').screenshot({ path: path.join(SHOTS, 'pop-' + i + k + '.png') }); await q.click('#pop [data-po="ok"]'); }
    check('an answered family call is kept for the call note', !!(await cur(q)).ui.call);
    check('every pop-up gives feedback for both choices', !bad.length, bad.join(' | ')); await c.close();
  }
  { // A family member asks for lab results: on the list, the nurse or Dr. Patel gives them; not on the list, only a message.
    const c = await b.newContext(), q = await c.newPage(); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); await q.clock.install(); q.setDefaultTimeout(6000);
    await q.goto(base); await q.click('[data-set=free]'); await q.click('#f button:text("Start")');
    for (const [list, want, not] of [['Maria Okafor, Jordan Adler, Lee Brooks, Sam Patel', /Right.*is on the list.*nurse or Dr\. Patel.*scope of practice/, /can share/], ['None added yet', /Right.*is not on the list.*only take a message/, /nurse/]]) {
      await q.goto(base + 'menu.js'); await q.evaluate(l => { const s = JSON.parse(localStorage.getItem('clinicday1')); s.db.p.forEach(p => { p.h_auth = l; }); localStorage.setItem('clinicday1', JSON.stringify(s)); }, list); await q.goto(base);
      await q.evaluate(() => { const m = Math.random; Math.random = () => { Math.random = m; return 0; }; }); await q.clock.fastForward(310000); await q.click('#pop [data-po="0"]');
      const t = await q.textContent('#pop .fb'); check('lab results call, authorized list: ' + list.slice(0, 12), want.test(t) && !not.test(t), t); if (SHOTS) await q.locator('#pop').screenshot({ path: path.join(SHOTS, 'fam-' + list.slice(0, 4) + '.png') });
    }
    await c.close();
  }
  { // Chapter questions, scope of practice included: feedback at once, and the first answer is the one that counts.
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), q = await c.newPage(); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); q.setDefaultTimeout(6000);
    await q.goto(base); await q.click('[data-set=chap]'); await q.click('#f button:text("Start")');
    await q.click('#asks [data-q="2"]'); const t = await q.textContent('#asks .fb'); check('a wrong answer shows the best choice and why', /Not the best choice.*Best choice: .*Why: ./.test(t), t);
    check('the feedback is on screen', await q.evaluate(() => { const r = document.querySelector('#asks .fb').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
    check('the answer cannot be changed after the feedback', await q.isDisabled('#asks [data-q="0"]')); if (SHOTS) await q.screenshot({ path: path.join(SHOTS, 'cq-wrong.png') });
    await q.click('#fin'); check('the wrong answer is graded as missed', /: 0 of 1 /.test(await q.textContent('#rh'))); await q.click('#nx');
    await q.click('#asks [data-q="0"]'); check('a right answer says so', /Right.*Why: ./.test(await q.textContent('#asks .fb'))); await q.click('#fin'); check('the right answer is graded', /: 1 of 1 /.test(await q.textContent('#rh'))); await c.close();
  }
  { // Every question of every chapter can come up, shows its feedback, and counts in the score and the saved progress.
    const q = await open({ as: 's6' }), seen = new Set(), rounds = new Set(), key = s => s.tasks.map(t => t.ch + '.' + t.q).join();
    for (let i = 0; i < 8; i++) {
      if (i) { await q.click('#out'); await q.click('#rsno'); }
      await q.click('[data-set=chap]'); await q.click('#f button:text("Start")');
      if (i === 1) { await q.click('#oldY'); check('continue keeps the same questions', key(await cur(q)) === [...rounds][0]); await q.click('#out'); await q.click('#rsno'); await q.click('[data-set=chap]'); await q.click('#f button:text("Start")'); }
      if (i) await q.click('#oldN');
      (await cur(q)).tasks.forEach(t => seen.add(t.q)); rounds.add(key(await cur(q)));
    }
    check('starting again gives new questions each time', rounds.size === 8, rounds.size);
    check('all 6 questions of a chapter are in the mix', [0, 1, 2, 3, 4, 5].every(i => seen.has(i)), [...seen].join());
    // One long shift that holds every question once, answered right and wrong in turn.
    const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), at = src.indexOf('const CQ=['), sizes = new Function(src.slice(at, src.indexOf('\nconst CASES=', at)) + '\nreturn CQ')().map(c => c[2].length), total = sizes.reduce((x, y) => x + y, 0);
    await q.goto(base + 'menu.js'); await q.evaluate(sizes => { const s = JSON.parse(localStorage.getItem('clinicday1')), t = s.tasks[0]; s.tasks = sizes.flatMap((n, ch) => Array.from({ length: n }, (_, i) => Object.assign({}, t, { ch, q: i, ans: -1 }))); s.i = 0; s.res = []; s.fl = {}; s.rev = s.end = false; localStorage.setItem('clinicday1', JSON.stringify(s)); }, sizes);
    await q.goto(base); const w = await q.evaluate(() => {
      const $ = i => document.getElementById(i), bad = []; let n = 0;
      while ($('vEnd').hidden && n < 400) { const k = n % 2; document.querySelector(`#asks [data-q="${k}"]`).click(); const f = document.querySelector('#asks .fb').textContent; if (!(k ? /Not the best choice.*Best choice: .+Why: .+/ : /Right.*Why: .+/).test(f)) bad.push(n + ' ' + $('tt').textContent); $('fin').click(); $('nx').click(); n++; }
      const s = JSON.parse(localStorage.getItem('clinicday1')), all = s.res.flat(), x = Object.values(JSON.parse(localStorage.getItem('clinicday1_out')).s6).filter(v => v.done).pop();
      return { n, bad, all: all.length, ok: all.filter(v => v.ok).length, sent: x && x.groups.reduce((a, g) => a + g.n, 0), missed: x && x.missed.length, group: x && x.groups[0] };
    });
    check('every chapter question shows its feedback', w.n === total && !w.bad.length, JSON.stringify(w));
    check('score and saved progress count every chapter question', w.all === total && w.ok === Math.ceil(total / 2) && w.sent === total, JSON.stringify(w));
    await q.click('#out'); await q.click('#rsno'); await q.click('[data-set=chap]'); await q.click('#f button:text("Start")'); check('after a finished shift, a new one starts without asking', await q.isVisible('#vWork') && !(await cur(q)).end); await q.context().close();
  }
  { // The chart button in the exam room must not pass for a step card.
    const c = await b.newContext(), q = await c.newPage(); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); q.setDefaultTimeout(6000);
    await q.goto(base); await q.click('[data-set=pick]'); await q.check('#sk_4'); await q.click('#f button:text("Start")'); await q.goto(base + 'menu.js');
    await q.evaluate(() => { const s = JSON.parse(localStorage.getItem('clinicday1')); s.tasks[0].idv = s.tasks[0].took = true; localStorage.setItem('clinicday1', JSON.stringify(s)); });
    await q.goto(base); const look = x => q.locator(x).first().evaluate(e => getComputedStyle(e).backgroundColor);
    check('chart button looks different from a step', await look('#pane [data-go]') !== await look('#pane [data-st]')); if (SHOTS) for (const w of [1280, 390]) for (const m of ['light', 'dark']) { await q.setViewportSize({ width: w, height: 1000 }); await q.emulateMedia({ colorScheme: m }); await q.locator('#pane').screenshot({ path: path.join(SHOTS, 'steps-' + w + '-' + m + '.png') }); }
    await q.click('#pane [data-go]'); await q.click('#tabs [data-t=exam]'); check('steps are still there after a look at the chart', await q.isVisible('#pane [data-st]')); await c.close();
  }
  { // Every graded step counts toward one AMCA category, and every skill is saved under its own name.
    const ids = require('fs').readFileSync(path.join(__dirname, 'progress.js'), 'utf8').match(/id: '[\d.]+'/g).map(x => x.slice(5, -1)), seen = {}, odd = [], names = new Set(), SKN = await p.evaluate(() => document.querySelectorAll('#skp input[type=checkbox]').length);
    const runs = [['all'], ['visit'], ['room'], ['bp'], ['day'], ...[...Array(Math.ceil(SKN / 8)).keys()].map(i => ['pick', i * 8])]; await Promise.all(runs.map(async ([set, from]) => {
      const q = await open({ as: 'c' + set + (from || 0) }); await q.click(`[data-set=${set}]`); if (set === 'pick') for (let i = from; i < Math.min(SKN, from + 8); i++) await q.check('#sk_' + i); await q.click('#f button:text("Start")');
      for (let i = 0; i < 60 && !await q.isVisible('#vEnd'); i++) await q.click(await q.isVisible('#nx') ? '#nx' : '#fin');
      for (const g of await q.evaluate(() => Object.values(Object.values(JSON.parse(localStorage.getItem('clinicday1_out')))[0])[0].groups)) { let n = 0; for (const k in g.a) { n += g.a[k][1]; seen[k] = 1; if (!ids.includes(k)) odd.push(g.l + ' ' + k); } if (n !== g.n) odd.push(g.l + ' ' + n + ' of ' + g.n); if (set === 'pick') names.add(g.l); } await q.context().close(); }));
    check('every graded step has an AMCA category', !odd.length, odd.join(', ')); check('all ' + SKN + ' skills are saved under their own names', SKN === 97 && names.size === SKN && names.has('Venipuncture (blood draw)') && names.has('EKG lead placement'), [...names].join(', '));
    const all = await p.evaluate(() => fetch('index.html').then(r => r.text())), CQ = new Function(all.slice(all.indexOf('const CQ=['), all.indexOf('const CASES=')) + ';return CQ')(); check('every chapter question has an AMCA category', CQ.every(c => c[2].every(x => ids.includes(x[6]))));
    await p.goto(base + 'phlebotomy/'); await p.goto(base + '#go=vital'); check('a practice link opens its activity', await p.isVisible('#f') && await p.textContent('#pickh') === 'Vital signs'); await p.click('#mback'); }
  await p.click('#tourB'); await p.waitForSelector('#tour:not([hidden])'); await p.click('#tx'); check('tour opens and closes to the menu', await p.isVisible('#menu'));
  const m = await open({ viewport: { width: 360, height: 760 }, colorScheme: 'dark' }); await shot(m, 'menu-phone', true); check('no sideways scroll on a phone', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
