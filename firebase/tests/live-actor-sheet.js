// Patient actors: pick any of the practice patients and see the digital ID and insurance card on their own screen.
const { chromium } = require('playwright');
const URL = 'http://127.0.0.1:8000/live/?emu=127.0.0.1&sdk=http://127.0.0.1:8001/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-proxy-server'] });
  const errs = [];
  async function page(name, q = '') { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(name + ' console: ' + m.text()); }); await p.goto(URL + q); await p.waitForSelector('h1'); return p; }
  const T = await page('teacher', '&teacher=1&temail=teach@school.org');
  await T.click('#gIn'); await T.waitForSelector('#tNew'); await T.click('#tNew');
  await T.waitForSelector('#next'); const code = (await T.textContent('h1')).replace('Clinic ', '').trim();
  async function student(name, num, role) { const p = await page(name, '&temail=' + name + '@students.school.org&tname=' + encodeURIComponent('Student ' + num)); await p.click('#gIn'); await p.fill('#jc', code.toLowerCase()); await p.selectOption('#jr', role); await p.click('#joinF [type=submit]'); await p.waitForTimeout(1200); return p; }
  const S = await student('sr1', '201', 'patient'), FD = await student('fd', '101', 'frontdesk');
  await S.waitForSelector('#moreD'); await S.click('#moreD summary');
  console.log('practice patients:', await S.locator('#moreL [data-case]').count(), '| summary:', await S.textContent('#moreD summary'));
  await S.fill('#moreQ', 'knee'); await S.waitForTimeout(200); console.log('knee matches:', await S.locator('#moreL [data-case]').count());
  await S.locator('#moreL [data-case]').first().click(); await S.waitForSelector('#ready');
  console.log('cards before ready:', await S.locator('.idcard').count());
  await S.screenshot({ path: '/tmp/actor-sheet.png', fullPage: true });
  console.log('sheet:', (await S.textContent('#actor')).replace(/\s+/g, ' ').slice(0, 900));
  await S.click('#ready'); await S.waitForTimeout(500);
  await T.click('#next'); await T.waitForTimeout(1000); console.log('teacher:', await T.textContent('#msg'));
  await FD.waitForSelector('[data-act=take]'); await FD.click('[data-act=take]'); await FD.waitForSelector('#flow'); await FD.waitForTimeout(800);
  await S.waitForSelector('.showme'); console.log('actor at desk shows cards:', await S.locator('.idcard').count());
  await S.screenshot({ path: '/tmp/actor-desk.png' });
  const mem = (await S.textContent('.idcard.ins')) || ''; const id = (mem.match(/Member ID([A-Z]{3}\d{6})/) || [])[1];
  console.log('member id on actor card:', id, '| front desk screen shows it:', id ? (await FD.content()).includes(id) : 'n/a', '| front desk has idcard:', await FD.locator('.idcard').count());
  // Rooming: extra symptom questions show for the actor.
  console.log('ERRORS', errs); await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
