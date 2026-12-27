// Checks the Main Menu drop-down and the sections that hide their choices. Run: npm i playwright, then node nav.test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  // as: 'student' or 'teacher' stands in for the server's answer.
  const open = async (url = '', o = {}, as) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort());
    if (as) await c.addInitScript(t => { localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' })); let a; Object.defineProperty(window, 'ACCT', { configurable: true, get: () => a, set: v => { v.ready = Promise.resolve(true); v.email = () => 'ana@example.com'; v.db = () => ({}); v.recent = v.work = () => Promise.resolve([{ at: Date.now(), what: 'x', mode: 'shift', done: true, secs: 9, groups: [{ l: 'x', ok: 5, n: 6, a: { '3.03': [5, 6] } }], missed: [] }]); v.known = () => new Promise(r => setTimeout(() => r(t), 200)); v.teacher = v.admin = () => t; a = v; } }); }, as === 'teacher');
    const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(url + ' ' + e.message)); await p.goto(base + url); return p;
  };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  let p = await open(); const mods = await p.evaluate(() => MENU.flatMap(g => g.items).filter(x => x.href).map(x => x.href)), groups = await p.evaluate(() => MENU.length);
  check('the start page shows only the main sections', await p.locator('#menu summary:visible').count() === groups && !await p.locator('.mi:visible').count());
  await p.click('#menu summary >> nth=0'); check('a tap shows the choices', await p.locator('.mi:visible').count() === await p.evaluate(() => MENU[0].items.length));
  await p.click('#menu summary >> nth=1'); check('opening one section closes the other', await p.locator('.mi:visible').count() === await p.evaluate(() => MENU[1].items.length));
  await p.reload(); check('the open section is still open after a visit elsewhere', await p.locator('#menu details[open]').count() === 1 && await p.isVisible('[data-set=free]'));
  await p.click('[data-set=free]'); await p.click('#mback'); check('Back to the Main Menu lands on the choice', await p.evaluate(() => document.activeElement.dataset.set === 'free'));
  await p.click('.navb'); await p.click('.navp summary >> nth=0'); await p.click('.navp a:text-is("Vital signs")'); await p.waitForSelector('#f'); check('a shift opens from the drop-down', await p.isVisible('#f') && await p.textContent('#pickh') === 'Vital signs' && !await p.isVisible('.navp'));
  await p.click('#f button:text("Start")'); check('no drop-down during a shift, Save and exit instead', !await p.isVisible('.navb') && await p.isVisible('#out')); await p.click('#out'); check('the drop-down is back after the shift', await p.isVisible('.navb')); await p.context().close();
  for (const u of [...mods, 'my.html', 'board.html', 'assignments.html']) {
    p = await open(u); const over = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(u + ': one Main Menu button, no second link', await p.locator('.navb').count() === 1 && !await p.locator('.bar > a[href="./"], .bar > a[href="../"]').count());
    await p.click('.navb'); const l = await p.locator('.navp a').evaluateAll(e => e.map(x => x.href.split('#')[0])), bad = []; for (const h of new Set(l)) if (!(await p.request.get(h)).ok()) bad.push(h); check(u + ': every link works', l.length > 20 && !bad.length, bad.join());
    await p.keyboard.press('Escape'); check(u + ': Escape closes it', !await p.isVisible('.navp')); await p.click('.navb'); await p.mouse.click(1270, 890); check(u + ': a click outside closes it', !await p.isVisible('.navp'));
    if (mods.includes(u)) {
      check(u + ': activities start hidden', await p.locator('#app .fold').count() > 1 && !await p.locator('[data-a=play]:visible, [data-a=topic]:visible, [data-a=exam]:visible').count());
      const n = await p.locator('#app > * > .fold > summary').count(), cut = [];
      for (const w of [1280, 360]) { await p.setViewportSize({ width: w, height: 800 }); for (let i = 0; i < n; i++) { const s = p.locator('#app > * > .fold > summary').nth(i); if (!await s.evaluate(e => e.parentNode.open)) await s.click(); await p.waitForTimeout(60);
        const wrong = await p.evaluate(() => [...document.querySelectorAll('.fold[open] button, .fold[open] p, .fold[open] h3')].filter(e => e.offsetParent).filter(e => { const r = e.getBoundingClientRect(), f = e.closest('.fold').getBoundingClientRect(); return r.right > f.right + 1 || r.left < f.left - 1 || r.width < 60; }).map(e => e.textContent.slice(0, 30)));
        if (wrong.length || await over() > 1) cut.push(w + ' ' + i + ' ' + wrong.join('/')); if (i === 0) await shot(p, 'fold-' + u.replace(/\W/g, '') + w); } }
      check(u + ': every section opens and fits, computer and phone', n > 1 && !cut.length, cut.join(', '));
    } await p.context().close();
  }
  p = await open('', { viewport: { width: 360, height: 740 }, colorScheme: 'dark' }, 'student'); await p.waitForSelector('.plan li'); await p.click('.navb'); check('the drop-down fits a phone', await p.evaluate(() => { const r = document.querySelector('.navp').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; })); await shot(p, 'nav-phone-dark');
  check('a student has no teacher tools', !await p.locator('.navp :text("Teacher tools")').count() && !await p.isVisible('.tktools')); await p.context().close();
  p = await open('', {}, 'student'); await p.waitForSelector('.plan li'); check('a student sees the plan and the subject bars', await p.isVisible('#track :text("What I know by subject")')); await p.context().close();
  p = await open('', {}, 'teacher'); let flash = false; for (let i = 0; i < 12; i++) { flash = flash || await p.locator('.plan, #track :text("What I know by subject")').count() > 0; await p.waitForTimeout(50); }
  check('a teacher never sees the plan or the subject bars', !flash && await p.isVisible('.tktools')); await p.click('.tktools summary'); check('teacher tools open, with the admin page for the admin', await p.isVisible('.tktools a[href="board.html"]') && await p.isVisible('.tktools a[href="assignments.html#addteacher"]')); await shot(p, 'teacher-start');
  await p.click('.navb'); check('the drop-down has the teacher tools', await p.isVisible('.navp summary:text("Teacher tools")')); await p.context().close();
  p = await open('my.html', {}, 'teacher'); await p.waitForSelector('.cards'); check('a teacher has no plan on the strengths page', !await p.locator('.plan').count()); await p.context().close();
  p = await open('my.html', {}, 'student'); await p.waitForSelector('.cards'); check('a student has the plan on the strengths page', await p.isVisible('.plan')); await p.context().close();
  check('no page errors', !errs.length, errs.join(' | ')); await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
