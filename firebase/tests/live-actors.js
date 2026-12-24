const { chromium } = require('playwright');
const URL = 'http://127.0.0.1:8000/live/?emu=127.0.0.1&sdk=http://127.0.0.1:8001/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-proxy-server'] });
  const errs = [];
  async function page(name, q = '') { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(name + ' console: ' + m.text()); }); await p.goto(URL + q); await p.waitForSelector('h1'); return p; }
  const T = await page('teacher', '&teacher=1&temail=teach@school.org');
  await T.click('#gIn'); await T.waitForSelector('#tNew'); await T.click('#tNew');
  await T.waitForSelector('#next'); const code = (await T.textContent('h1')).replace('Clinic ', '').trim();
  // teacher creates a character from a template, changing the name
  await T.click('#mkP'); await T.waitForSelector('#ef'); await T.selectOption('#e_tpl', 'c5'); await T.waitForTimeout(200);
  await T.fill('#e_first', 'Nora'); await T.fill('#e_last', 'Quinn'); await T.click('#ef button'); await T.waitForSelector('#next'); await T.waitForTimeout(500);
  console.log('teacher after save:', await T.textContent('#msg'));
  async function student(name, num, role) { const p = await page(name, '&temail=' + name + '@students.school.org&tname=' + encodeURIComponent('Student ' + num)); await p.click('#gIn'); await p.fill('#jc', code.toLowerCase()); await p.selectOption('#jr', role); await p.click('#joinF [type=submit]'); await p.waitForTimeout(1200); return p; }
  const S1 = await student('sr1', '201', 'patient'), S2 = await student('sr2', '202', 'patient'), FD = await student('fd', '101', 'frontdesk');
  console.log('sr2 sees teacher char:', await S2.locator('[data-take]').count());
  await S2.click('[data-take]'); await S2.waitForSelector('#ready'); 
  await S1.click('[data-case=c1]'); await S1.waitForSelector('#ready'); await S1.click('#ready'); await S1.waitForTimeout(500);
  console.log('sr1 screen:', (await S1.textContent('#actor')).slice(0, 90));
  await T.click('#actD summary'); await T.waitForSelector('[data-send]'); console.log('teacher panel:', (await T.textContent('#actors')).slice(0, 220));
  await T.click('#next'); await T.waitForTimeout(800); console.log('teacher:', await T.textContent('#msg'));
  await FD.waitForSelector('[data-act=take]'); await FD.click('[data-act=take]'); await FD.waitForSelector('#flow');
  console.log('fd ask buttons (want 0):', await FD.locator('[data-ask]').count()); await S1.waitForSelector('[data-heard=id]'); await S1.click('[data-heard=id]'); await S1.waitForTimeout(400); await S1.click('[data-heard=chg]'); await S1.waitForTimeout(400); await S1.click('[data-heard=card]'); await FD.waitForTimeout(400);
  console.log('fd asks (step 1):', (await FD.textContent('#asks')).slice(0, 260));
  await FD.waitForTimeout(2000); console.log('sr1 feed:', (await S1.textContent('#actor')).slice(0, 300));
  await S1.screenshot({ path: '/tmp/actor.png', fullPage: true });
  // Guided chart: each field is on its own tab.
  await FD.click('[data-tab=demo]'); await FD.selectOption('#f_ptType', 'returning'); await FD.fill('#f_phone', '860-555-0142'); await FD.fill('#f_addr', '72 Maple Ave, Bristol, CT');
  await FD.click('[data-tab=ins]'); await FD.selectOption('#f_plan', 'Harbor Health PPO'); await FD.fill('#f_member', 'HHP448210'); await FD.check('[data-f=scan]'); await FD.fill('#f_copay', '25'); await FD.selectOption('#f_payby', 'Card');
  await FD.click('[data-tab=forms]'); console.log('fd privacy notice:', await FD.textContent('#a_npp')); await FD.selectOption('#f_npp', 'signed'); await FD.check('[data-f=consent]');
  await FD.click('[data-step="7"]');
  await FD.click('#hand'); await FD.waitForTimeout(1200); console.log('fd:', await FD.textContent('#msg'));
  console.log('teacher board:', (await T.textContent('#board')).slice(0, 200)); console.log('sr1 now:', (await S1.textContent('#actor')).slice(0, 120));
  await S2.click('#ready'); await S2.waitForTimeout(500); await T.click('#next'); await T.waitForTimeout(800); console.log('teacher 2:', await T.textContent('#msg'));
  await FD.waitForSelector('[data-act=take]'); await FD.click('[data-act=take]'); await FD.waitForSelector('#flow');
  console.log('fd2 workflow:', (await FD.textContent('#flow')).slice(0, 200)); await FD.click('[data-tab=demo]'); console.log('fd2 on file:', (await FD.textContent('#tabBody')).slice(0, 200));
  console.log('ERRORS', errs); await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
