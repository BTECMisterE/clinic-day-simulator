const { chromium } = require('playwright');
const URL = 'http://127.0.0.1:8000/live/?emu=127.0.0.1&sdk=http://127.0.0.1:8001/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-proxy-server'] });
  const errs = [];
  async function page(name, q = '') {
    const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
    await p.goto(URL + q); await p.waitForSelector('h1'); return p;
  }
  // Not on the teacher list: Google sign-in works but no teacher tools.
  const X = await page('notschool', '&temail=kid@gmail.com');
  await X.click('#gIn'); await X.fill('#jc', 'WRONG2'); await X.click('#joinF [type=submit]'); await X.waitForSelector('#msg.bad'); console.log('wrong code:', await X.textContent('#msg'), '| teacher box hidden:', await X.locator('#teachF').isHidden());
  const T = await page('teacher', '&teacher=1&temail=teach@school.org');
  await T.click('#gIn'); await T.waitForSelector('#tNew'); await T.click('#tNew');
  await T.waitForSelector('#next'); const code = (await T.textContent('h1')).replace('Clinic ', '').trim(); console.log('code', code);
  await T.click('#leave'); await T.waitForSelector('[data-go]'); console.log('my clinics:', await T.textContent('#tList'));
  await T.reload(); await T.waitForSelector('[data-go]'); console.log('after reload still signed in:', await T.textContent('#teachF p.small'));
  await T.click('[data-go="' + code + '"]'); await T.waitForSelector('#next');
  await T.click('#next'); await T.waitForTimeout(800);
  async function student(name, num, role) { const p = await page(name, '&temail=' + name + '@students.school.org&tname=' + encodeURIComponent('Student ' + num)); await p.click('#gIn'); await p.fill('#jc', code.toLowerCase()); await p.selectOption('#jr', role); await p.click('#joinF [type=submit]'); await p.waitForSelector('#board'); return p; }
  let FD = await student('fd', '101', 'frontdesk'), RM = await student('rm', '102', 'rooming'), MA = await student('ma', '103', 'orders'), CO = await student('co', '104', 'checkout');
  // Disconnected: the front desk student takes a chart, then comes back on another computer after the clinic closed to new students.
  await FD.waitForSelector('[data-act=take]'); await FD.click('[data-act=take]'); await FD.waitForSelector('#flow'); await T.screenshot({ path: '/tmp/code.png' }); await T.click('#openT'); await T.waitForSelector('text=Closed to new students'); await FD.context().close();
  const FD2 = await page('fd2', '&temail=fd@students.school.org&tname=Student%20101'); await FD2.click('#gIn'); await FD2.waitForSelector('[data-rejoin]'); await FD2.screenshot({ path: '/tmp/rejoin.png' }); console.log('rejoin list:', await FD2.textContent('#mine')); await FD2.click('[data-rejoin]'); await FD2.waitForSelector('#popGo'); console.log('after rejoin:', await FD2.textContent('#callout'), '| job', await FD2.inputValue('#rr'));
  await X.fill('#jc', code); await X.click('#joinF [type=submit]'); await X.waitForSelector('#msg.bad'); console.log('closed to new:', await X.textContent('#msg')); await T.click('#openT'); await T.waitForSelector('.codebox b');
  await X.click('#joinF [type=submit]'); await X.waitForSelector('#board'); console.log('personal account joins with the code'); await X.context().close(); FD = FD2; await FD.click('#leave'); await FD.click('[data-rejoin]'); await FD.waitForSelector('#popGo'); await FD.click('#popGo'); await FD.waitForSelector('#flow');
  console.log('rm sees take?', await RM.locator('[data-act=take]').count());
  await FD.click('#hintB'); console.log('hint1:', await FD.textContent('#hintT'));
  // Guided chart: walk the front desk workflow with Next.
  await FD.click('[data-ask=id]'); await FD.click('#nextS'); await FD.selectOption('#f_ptType', 'returning'); await FD.click('#nextS');
  await FD.click('[data-ask=chg]'); await FD.fill('#f_addr', '72 Maple Ave, Bristol, CT'); await FD.click('#nextS');
  await FD.click('[data-ask=card]'); await FD.check('[data-f=scan]'); await FD.click('#nextS');
  await FD.fill('#f_copay', '25'); await FD.selectOption('#f_payby', 'Card'); await FD.click('#nextS');
  const npp = (await FD.textContent('#a_npp')).match(/signed (\d\d)\/(\d\d)\/(\d{4})/); const old = npp && (Date.now() - new Date(+npp[3], +npp[1] - 1, +npp[2])) / 864e5 > 365;
  await FD.selectOption('#f_npp', old ? 'signed' : 'current'); await FD.click('#nextS');
  await FD.check('[data-f=consent]'); await FD.click('#nextS'); console.log('fd review:', await FD.textContent('#prompt'));
  await FD.click('#hand'); await FD.waitForSelector('#board'); await FD.waitForTimeout(600); console.log('fd:', await FD.textContent('#msg'));
  await RM.waitForSelector('[data-act=take]'); await RM.click('[data-act=take]'); await RM.waitForSelector('#flow');
  await RM.click('[data-ask=id]'); await RM.click('#nextS');
  await RM.click('[data-ask=cc]'); await RM.fill('#f_cc', 'My throat is really sore and it hurts to swallow.'); await RM.click('#nextS');
  await RM.click('[data-ask=al]'); await RM.click('[data-ask=med]'); await RM.fill('#f_allergy', 'NKA'); await RM.fill('#f_meds', 'daily vitamin'); await RM.click('#nextS');
  for (const k of ['t', 'p', 'bp', 'o2', 'hw', 'pn']) await RM.click(`[data-ask=${k}]`);
  const vit = { temp: '101.4', pulse: '96', resp: '18', sys: '118', dia: '76', spo2: '98', wt: '138', pain: '6', ht: '5 ft 4 in' };
  for (const k in vit) await RM.fill('#f_' + k, vit[k]);
  await RM.click('#nextS'); await RM.check('[data-f=flags][value=Temperature]'); await RM.check('[data-f=flags][value=Pain]'); await RM.click('#nextS');
  await RM.click('#hand'); await RM.waitForSelector('#board'); await RM.waitForTimeout(600); console.log('rm:', await RM.textContent('#msg'));
  // Teacher uses Auto-fill instead of writing the provider part.
  await T.selectOption('#autoDoc', '1'); await T.waitForTimeout(1500); console.log('teacher:', await T.textContent('#msg'));
  await MA.waitForSelector('[data-act=take]'); await MA.click('[data-act=take]'); await MA.waitForSelector('#flow'); await MA.click('#nextS');
  const labels = await MA.$$eval('[data-f=steps_strep]', els => els.map(e => [e.value, e.parentElement.textContent.trim()]));
  const good = ['Check the order', 'Wash hands', 'Swab the back', 'Run the test', 'Record the result'];
  for (const [v, t] of labels) if (good.some(g => t.startsWith(g))) await MA.check(`[data-f=steps_strep][value=${v}]`);
  await MA.click('[data-ask=run_strep]'); await MA.selectOption('#f_res_strep', 'Positive');
  await MA.click('#nextS'); await MA.click('#hand'); await MA.waitForSelector('#board'); await MA.waitForTimeout(600); console.log('ma:', await MA.textContent('#msg'));
  await CO.waitForSelector('[data-act=take]'); await CO.click('[data-act=take]'); await CO.waitForSelector('#flow'); console.log('superbill:', await CO.textContent('.sbill'));
  await CO.fill('#f_icd', 'J02.0'); await CO.check('[data-f=cpt][value="99213"]'); await CO.check('[data-f=cpt][value="87880"]');
  await CO.click('[data-step="3"]'); await CO.click('[data-ask=fu]'); await CO.selectOption('#f_follow', 'As needed'); await CO.selectOption('#f_referral', 'None');
  await CO.click('[data-tab=forms]'); await CO.check('[data-f=avs]'); await CO.click('[data-step="6"]');
  await CO.screenshot({ path: '/tmp/checkout.png', fullPage: true });
  await CO.click('#hintB'); console.log('hint co:', await CO.textContent('#hintT')); await CO.click('#hand'); await CO.waitForSelector('#board'); await CO.waitForTimeout(600); console.log('co:', await CO.textContent('#msg'));
  await T.waitForTimeout(800); await T.screenshot({ path: '/tmp/board.png', fullPage: true });
  await T.click('#toScores'); await T.waitForSelector('.tbl'); console.log('scores:', await T.textContent('.tbl'));
  await T.screenshot({ path: '/tmp/scores.png', fullPage: true });
  await RM.click('#toScores'); await RM.waitForTimeout(300); console.log('rm my scores:', (await RM.textContent('#app')).slice(0, 200));
  await T.reload(); await T.waitForSelector(`[data-del="${code}"]`); await T.click(`[data-del="${code}"]`); await T.click('.delask .yes'); await T.waitForSelector('text=deleted.');
  await CO.reload(); await CO.waitForSelector('#jc'); await CO.waitForTimeout(1500); console.log('deleted clinic offers no rejoin:', await CO.locator('#mine').isHidden());
  console.log('ERRORS', errs);
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
