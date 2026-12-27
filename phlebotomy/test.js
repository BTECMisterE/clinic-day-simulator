// Plays every phlebotomy game in a real browser. Run: npm i playwright, then node phlebotomy/test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async (o = {}, as) => { const c = await b.newContext({ viewport: { width: 1180, height: 820 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); if (as) await c.addInitScript(() => localStorage.setItem('clinicday1_user', JSON.stringify({ uid: 's7', name: 'Ana Diaz' }))); const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base + 'phlebotomy/'); return p; };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); }, txt = p => p.locator('#app').innerText(), tap = (p, a, v) => p.click(`[data-a="${a}"]` + (v ? `[data-v="${v}"]` : ''));
  const xp = p => p.evaluate(() => { const d = CDG._load().p.s7; return d ? d.xp : 0; });
  const solveMatch = async p => { for (let i = 0; i < 20 && await p.locator('.ask').count(); i++) {
    const a = await p.evaluate(() => { const q = document.querySelector('.ask').textContent, T = PHLEB.TUBES; for (const k in T) { if (q.includes('inversions') && q.toLowerCase().includes('the ' + T[k].name.toLowerCase())) return T[k].invText; if (T[k].tests.includes(q) || q === 'Additive: ' + T[k].add) return k; } });
    await tap(p, 'm', a); await tap(p, 'mn'); } };
  const tqNow = p => p.getAttribute('#tqb', 'aria-valuenow').then(Number), inch = p => p.evaluate(() => 44 * document.querySelector('#view svg').getScreenCTM().a);
  // Moves the band to 3.5 inches: by keyboard, by finger on a touch screen, or by mouse.
  const setTq = async (p, o) => {
    await p.locator('#tqb').scrollIntoViewIfNeeded(); const from = await tqNow(p), box = await p.locator('#tqb .band').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2, dx = (from - 3.5) * await inch(p);
    if (o.key) { for (let i = 0; i < 40 && Math.abs(await tqNow(p) - 3.5) > 0.15; i++) await p.keyboard.press(await tqNow(p) < 3.5 ? 'ArrowLeft' : 'ArrowRight'); check('arrow keys move the tourniquet', Math.abs(await tqNow(p) - 3.5) < 0.2); return; }
    if (o.touch) { const c = await p.context().newCDPSession(p), send = (type, px) => c.send('Input.dispatchTouchEvent', { type, touchPoints: px === undefined ? [] : [{ x: px, y }] }); await send('touchStart', x + 12); for (let i = 1; i <= 6; i++) await send('touchMove', x + 12 + dx * i / 6); await send('touchEnd'); check('a finger drags the tourniquet', Math.abs(await tqNow(p) - 3.5) < 0.2, await tqNow(p)); return; }
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y, { steps: 6 }); const b2 = await p.locator('#tqb .band').boundingBox(); check('the tourniquet stays under the mouse', Math.abs(b2.x + b2.width / 2 - (x + dx)) < 3); await p.mouse.up();
    const at = await tqNow(p); await p.mouse.move(x, y); check('it stays put after letting go', at === await tqNow(p) && Math.abs(at - 3.5) < 0.2, at);
  };
  const solveDraw = async (p, o = {}) => {
    await tap(p, 'id', 'ok'); const pt = await p.evaluate(() => PHLEB.PATIENTS.find(x => document.querySelector('#req').textContent.includes(x.name)));
    if (o.bad) { await tap(p, 'arm', pt.bad); check('unsafe arm is refused', /Careful/.test(await txt(p))); } await tap(p, 'arm', pt.bad === 'left' ? 'right' : 'left');
    await shot(p, 'draw-tubes'); for (const t of pt.tests) await tap(p, 'tsel', t[1]); await tap(p, 'tok');
    await setTq(p, o); await shot(p, 'draw-tie-' + (pt.bad === 'left' ? 'right' : 'left')); await tap(p, 'tie');
    const right = pt.bad === 'left', press = async (x, y) => { const q = await p.evaluate(([x, y]) => { const m = document.querySelector('#view svg').getScreenCTM(); return [m.e + x * m.a, m.f + y * m.d]; }, [x, right ? 400 - y : y]); await p.mouse.click(q[0], q[1]); };
    check('no draw site is marked before the student feels for one', !await p.locator('#view svg text, #view svg circle, [data-a=use]').count()); await shot(p, 'draw-ask');
    if (o.bad) { await press(520, 229); check('the artery beats', /beats/.test(await txt(p))); await tap(p, 'use'); check('artery is refused', /artery/.test(await txt(p))); }
    if (o.key) { await p.keyboard.press('ArrowUp'); check('soft tissue has no vein', /no vein right here/.test(await txt(p))); for (let i = 0; i < 6 && !/does not roll/.test(await txt(p)); i++) await p.keyboard.press(right ? 'ArrowDown' : 'ArrowUp'); check('arrow keys find the vein', /does not roll/.test(await txt(p))); } else await press(480, 193);
    await shot(p, 'draw-vein'); await tap(p, 'use'); await tap(p, 'clean', 'ok'); await p.waitForFunction(() => document.querySelector('#wet').dataset.d); await tap(p, 'dry', 'go');
    if (o.bad) { await tap(p, 'ins'); check('steep needle and bevel down are caught', /Too steep/.test(await txt(p)) && /bevel up/.test(await txt(p))); }
    await p.fill('#ra', '22'); await shot(p, 'draw-bevel-down'); await tap(p, 'bev'); await shot(p, 'draw-angle'); await tap(p, 'ins'); const h = p.locator('#adv');
    if (o.bad) { await h.hover(); await p.mouse.down(); await p.waitForFunction(() => /Through the vein/.test(document.body.textContent), null, { timeout: 9000 }); await p.mouse.up(); check('going through the vein is caught', true); }
    if (o.key) { await h.focus(); await p.keyboard.down(' '); await p.waitForTimeout(2600); await shot(p, 'draw-flash'); await p.keyboard.up(' '); } else { await h.hover(); await p.mouse.down(); await p.waitForFunction(() => /Flash/.test(document.body.textContent)); await p.waitForTimeout(150); await shot(p, 'draw-flash'); await p.mouse.up(); }
    const order = ['cult', 'blue', 'red', 'gold', 'green', 'lav', 'gray'].filter(k => pt.tests.some(t => t[1] === k)), n = { blue: 4, gold: 5 };
    if (o.bad) { await tap(p, 'fill', order[order.length - 1]); check('wrong order is caught', /Careful/.test(await txt(p))); }
    for (const id of order) { await tap(p, 'fill', id); await p.waitForSelector('[data-a=inv]'); for (let i = 0; i < (n[id] || 8); i++) await tap(p, 'inv'); await shot(p, 'draw-fill'); await tap(p, 'invok'); }
    if (o.bad) { await tap(p, 'out', 'tube'); await tap(p, 'out', 'gauze'); check('needle out with the tourniquet on is caught', /tourniquet is still on/.test(await txt(p))); await tap(p, 'out', 'recap'); check('recapping is caught', /Never recap/.test(await txt(p))); await tap(p, 'out', 'rel'); }
    else { await tap(p, 'out', 'rel'); await tap(p, 'out', 'tube'); }
    for (const x of ['gauze', 'sharp', 'label', 'band']) { await shot(p, 'draw-out'); await tap(p, 'out', x); } };

  const signIn = () => open({}, true);
  // Each part has its own browser profile, so they all run at once.
  await Promise.all([(async () => {
  let p = await open(); check('signed out: offers Google sign-in', await p.isVisible('[data-acct-do=in]')); p = await signIn(); await shot(p, 'home'); check('shows who is signed in', /^AD/.test(await p.textContent('.bar .acctic')));
  await tap(p, 'play', 'match'); await shot(p, 'match'); await solveMatch(p); check('tube match: all right', /12 of 12/.test(await txt(p)), await txt(p)); const x1 = await xp(p); check('tube match gives XP', x1 > 0); check('the round waits to be sent', await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('clinicday1_out')).s7)[0].groups[0].ok === 12));
  await tap(p, 'play', 'match'); await solveMatch(p); check('same game again today gives no more XP', await xp(p) === x1);
  await tap(p, 'play', 'match'); await p.waitForFunction(() => /Out of time/.test(document.body.textContent), null, { timeout: 14000 }); check('clock runs out', true);
  })(), (async () => {
  const p = await open();
  await tap(p, 'play', 'rack'); for (let i = 0; i < 5; i++) { const ids = await p.evaluate(() => { const T = PHLEB.TUBES, all = [...document.querySelectorAll('.tubes [data-v]')].map(e => e.dataset.v), l = (document.querySelector('.ask + p b') || {}).textContent; return all.filter(k => !l || T[k].tests.some(t => l.includes(t))).sort((a, b) => T[a].rank - T[b].rank); });
    if (i === 0) { await tap(p, 'r', ids[1]); check('wrong tube explains the carryover', /Not that one yet/.test(await txt(p))); await shot(p, 'rack'); } for (const id of ids) await tap(p, 'r', id); if (i === 4) await shot(p, 'rack-end'); await tap(p, 'rn'); } check('order of draw: one slip costs one rack', /4 of 5/.test(await txt(p)), await txt(p));
  await tap(p, 'home'); await tap(p, 'play', 'what'); await shot(p, 'what'); while (await p.locator('.ask').count()) { const a = await p.evaluate(() => PHLEB.TROUBLE.find(t => t[0] === document.querySelector('.ask').textContent)[2][0]); await p.locator('.opts button').filter({ hasText: a }).first().click(); await tap(p, 'wn'); } check('what now: all right', /8 of 8/.test(await txt(p)));
  })(), (async () => {
  const p = await signIn();
  await tap(p, 'play', 'draw'); await solveDraw(p); await shot(p, 'draw-end'); check('clean draw: every step right', /14 of 14/.test(await txt(p)), await txt(p)); check('clean draw earns the badge', await p.evaluate(() => !!CDG._load().p.s7.badges.draw));
  })(), (async () => {
  const p = await signIn();
  await tap(p, 'play', 'draw'); await solveDraw(p, { bad: true }); check('messy draw loses the right steps', /5 of 14/.test(await txt(p)), await txt(p)); await shot(p, 'draw-messy');
  await tap(p, 'guide'); await shot(p, 'guide'); check('tube guide lists 7 tubes', await p.locator('tbody tr').count() === 7);
  })(), (async () => {
  const p = await open({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  await tap(p, 'play', 'draw'); await tap(p, 'id', 'ok'); const pt = await p.evaluate(() => PHLEB.PATIENTS.find(x => document.querySelector('#req').textContent.includes(x.name)));
  await tap(p, 'arm', pt.bad === 'left' ? 'right' : 'left'); for (const t of pt.tests) await tap(p, 'tsel', t[1]); await tap(p, 'tok');
  check('no separate slider on the tourniquet step', await p.locator('input[type=range]').count() === 0); await tap(p, 'tie'); check('a wrong spot is refused', /Too (close|far)/.test(await txt(p)));
  await setTq(p, { touch: true }); await shot(p, 'phone-tie'); await tap(p, 'tie'); check('the right spot is accepted after a touch drag', /Snug/.test(await txt(p)));
  })(), (async () => {
  const p = await open({ viewport: { width: 390, height: 800 }, colorScheme: 'dark', hasTouch: true }); await shot(p, 'phone-home'); await p.check('#ut'); await tap(p, 'play', 'draw'); await solveDraw(p, { key: true }); check('no clocks and keyboard needle: 13 of 13', /13 of 13/.test(await txt(p)), await txt(p)); check('no sideways scroll on a phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await tap(p, 'home'); await tap(p, 'play', 'match'); check('no clock bar when clocks are off', await p.locator('.timer').count() === 0); await shot(p, 'phone-match');
  await p.goto(base); await shot(p, 'start'); await p.click('.mi[href="phlebotomy/"]'); await p.waitForSelector('.games'); check('practice menu opens the lab', true);
  })()]);
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
