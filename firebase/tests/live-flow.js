const { chromium } = require('playwright');
const URL = 'http://127.0.0.1:8000/live/?emu=127.0.0.1&sdk=http://127.0.0.1:8001/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-proxy-server'] });
  const errs = [];
  async function page(name, q = '') {
    const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
    await p.goto(URL + q); await p.waitForSelector('h1'); return p;
  }
  // Not on the teacher list: Google sign-in works but no teacher tools.
  const X = await page('notschool', '&temail=kid@gmail.com');
  await X.click('#gIn'); await X.waitForSelector('#openList .msg'); console.log('not school:', await X.textContent('#openList'), '| teacher box hidden:', await X.locator('#teachF').isHidden());
  const T = await page('teacher', '&teacher=1&temail=teach@school.org');
  await T.click('#gIn'); await T.waitForSelector('#tNew'); await T.click('#tNew');
  await T.waitForSelector('#next'); const code = (await T.textContent('h1')).replace('Clinic ', '').trim(); console.log('code', code);
  await T.click('#leave'); await T.waitForSelector('[data-go]'); console.log('my clinics:', await T.textContent('#tList'));
  await T.reload(); await T.waitForSelector('[data-go]'); console.log('after reload still signed in:', await T.textContent('#teachF p.small'));
  await T.click('[data-go="' + code + '"]'); await T.waitForSelector('#next');
  await T.click('#next'); await T.waitForTimeout(800);
  async function student(name, num, role) { const p = await page(name, '&temail=' + name + '@students.school.org&tname=' + encodeURIComponent('Student ' + num)); await p.click('#gIn'); await p.waitForSelector(`[data-join="${code}"]`); await p.selectOption('#jr', role); await p.click(`[data-join="${code}"]`); await p.waitForSelector('#board'); return p; }
  const FD = await student('fd', '101', 'frontdesk'), RM = await student('rm', '102', 'rooming'), MA = await student('ma', '103', 'orders'), CO = await student('co', '104', 'checkout');
  await FD.waitForSelector('[data-act=take]'); console.log('rm sees take?', await RM.locator('[data-act=take]').count());
  await FD.click('[data-act=take]'); await FD.waitForSelector('#wf'); await FD.click('#hintB'); console.log('hint1:', await FD.textContent('#hintT'));
  for (const k of ['id', 'chg', 'card']) await FD.click(`[data-ask=${k}]`);
  await FD.fill('#f_addr', '72 Maple Ave, Bristol, CT'); await FD.fill('#f_copay', '25'); await FD.selectOption('#f_payby', 'Card');
  await FD.check('[data-f=scan]'); await FD.check('[data-f=consent]');
  await FD.click('#hand'); await FD.waitForSelector('#board'); await FD.waitForTimeout(600); console.log('fd:', await FD.textContent('#msg'));
  await RM.waitForSelector('[data-act=take]'); await RM.click('[data-act=take]'); await RM.waitForSelector('#wf');
  for (const k of ['id', 'cc', 'al', 'med', 'pn', 't', 'p', 'bp', 'o2', 'hw']) await RM.click(`[data-ask=${k}]`);
  await RM.fill('#f_cc', 'My throat is really sore and it hurts to swallow.'); await RM.fill('#f_allergy', 'NKA'); await RM.fill('#f_meds', 'daily vitamin');
  const vit = { temp: '101.4', pulse: '96', resp: '18', sys: '118', dia: '76', spo2: '98', wt: '138', pain: '6', ht: '5 ft 4 in' };
  for (const k in vit) await RM.fill('#f_' + k, vit[k]);
  await RM.check('[data-f=flags][value=Temperature]'); await RM.check('[data-f=flags][value=Pain]');
  await RM.click('#hand'); await RM.waitForSelector('#board'); await RM.waitForTimeout(600); console.log('rm:', await RM.textContent('#msg'));
  await T.waitForSelector('[data-act=provider]'); await T.click('[data-act=provider]'); await T.waitForSelector('#sugg'); await T.click('#sugg');
  await T.screenshot({ path: '/tmp/provider.png', fullPage: true });
  await T.click('#hand'); await T.waitForSelector('#board'); await T.waitForTimeout(600); console.log('teacher:', await T.textContent('#msg'));
  await MA.waitForSelector('[data-act=take]'); await MA.click('[data-act=take]'); await MA.waitForSelector('#wf');
  const labels = await MA.$$eval('[data-f=steps_strep]', els => els.map(e => [e.value, e.parentElement.textContent.trim()]));
  const good = ['Check the order', 'Wash hands', 'Swab the back', 'Run the test', 'Record the result'];
  for (const [v, t] of labels) if (good.some(g => t.startsWith(g))) await MA.check(`[data-f=steps_strep][value=${v}]`);
  await MA.click('[data-ask=run_strep]'); await MA.selectOption('#f_res_strep', 'Positive');
  await MA.click('#hand'); await MA.waitForSelector('#board'); await MA.waitForTimeout(600); console.log('ma:', await MA.textContent('#msg'));
  await CO.waitForSelector('[data-act=take]'); await CO.click('[data-act=take]'); await CO.waitForSelector('#wf');
  await CO.fill('#f_icd', 'J02.0'); await CO.check('[data-f=cpt][value="99213"]'); await CO.check('[data-f=cpt][value="87880"]');
  await CO.selectOption('#f_follow', 'As needed'); await CO.selectOption('#f_referral', 'None'); await CO.check('[data-f=avs]');
  await CO.screenshot({ path: '/tmp/checkout.png', fullPage: true });
  await CO.click('#hintB'); console.log('hint co:', await CO.textContent('#hintT')); await CO.click('#hand'); await CO.waitForSelector('#board'); await CO.waitForTimeout(600); console.log('co:', await CO.textContent('#msg'));
  await T.waitForTimeout(800); await T.screenshot({ path: '/tmp/board.png', fullPage: true });
  await T.click('#toScores'); await T.waitForSelector('.tbl'); console.log('scores:', await T.textContent('.tbl'));
  await T.screenshot({ path: '/tmp/scores.png', fullPage: true });
  await RM.click('#toScores'); await RM.waitForTimeout(300); console.log('rm my scores:', (await RM.textContent('#app')).slice(0, 200));
  console.log('ERRORS', errs);
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
