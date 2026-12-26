// Guided chart test: one teacher, four students and two patient actors share an in-memory stand-in for
// Firebase (fake-firebase.js), so it needs no server or emulator. Run: npm i jsdom, then node firebase/tests/live-guided.js
const fs = require('fs'), path = require('path');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
const REPO = path.join(__dirname, '..', '..');
const SHARED = { docs: { 'teacherEmails/teach@school.org': { at: 1 } } };
const FAKE = fs.readFileSync(path.join(__dirname, 'fake-firebase.js'));
const errs = [];
class Loader extends ResourceLoader {
  fetch(url) {
    const u = new URL(url);
    if (u.host === 'sdk.local') return Promise.resolve(u.pathname.endsWith('firebase-app-compat.js') ? FAKE : Buffer.from(''));
    if (u.host === 'localhost') return Promise.resolve(fs.readFileSync(path.join(REPO, u.pathname)));
    return Promise.resolve(Buffer.from(''));
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function page(name, q) {
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errs.push(name + ': ' + (e.message || e)));
  vc.on('error', e => errs.push(name + ' console: ' + e));
  const html = fs.readFileSync(path.join(REPO, 'live/index.html'), 'utf8');
  const dom = new JSDOM(html, { url: 'http://localhost/live/index.html?sdk=http://sdk.local/&emu=x' + q, runScripts: 'dangerously', resources: new Loader(), virtualConsole: vc, pretendToBeVisual: true,
    beforeParse(w) { w.__SHARED = SHARED; w.open = () => null; } });
  const p = { name, dom, w: dom.window, d: dom.window.document };
  await wait(p, 'h1');
  return p;
}
async function wait(p, sel, ms = 4000) { const t = Date.now(); while (Date.now() - t < ms) { const e = p.d.querySelector(sel); if (e) return e; await sleep(25); } throw new Error(p.name + ': timed out waiting for ' + sel + '\n' + p.d.body.textContent.slice(0, 600)); }
async function click(p, sel) { (await wait(p, sel)).click(); await sleep(60); }
async function fill(p, sel, v) { const e = await wait(p, sel); e.value = v; e.dispatchEvent(new p.w.Event('input', { bubbles: true })); e.dispatchEvent(new p.w.Event('change', { bubbles: true })); await sleep(30); }
const txt = (p, sel) => (p.d.querySelector(sel) || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim();
let fails = 0;
function check(label, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + label + (extra ? ' | ' + extra : '')); if (!ok) fails++; }
async function next(p) { await click(p, '#nextS'); }
async function student(name, role) {
  const p = await page(name, '&temail=' + name + '@students.school.org&tname=' + encodeURIComponent('Student ' + name.toUpperCase()));
  await click(p, '#gIn'); await wait(p, '#jc'); p.d.querySelector('#jc').value = Object.keys(SHARED.docs).filter(k => /^clinics\/[^/]+$/.test(k))[0].split('/')[1]; p.d.querySelector('#jr').value = role; p.d.querySelector('#joinF [type=submit]').click(); await wait(p, role === 'patient' ? '#actor' : '#board'); return p;
}

(async () => {
  const T = await page('teacher', '&teacher=1&temail=teach@school.org');
  await click(T, '#gIn'); await click(T, '#tNew'); await wait(T, '#next');
  const code = txt(T, 'h1').replace('Clinic ', '');
  await click(T, '#next'); await sleep(200);
  const FD = await student('fd', 'frontdesk'), RM = await student('rm', 'rooming'), MA = await student('ma', 'orders'), CO = await student('co', 'checkout');
  await sleep(200);

  // ---- Front desk ----
  check('front desk pop-up names the waiting patient', /Maya Ortiz is waiting at the front desk/.test(txt(FD, '#callout')), txt(FD, '#callout'));
  check('pop-up button says Call to the front desk', txt(FD, '#popGo') === 'Call to the front desk');
  check('rooming student gets no pop-up yet', /No patients are waiting/.test(txt(RM, '#callout')));
  check('board card button also says Call', txt(FD, '[data-act=take]') === 'Call to the front desk');
  await click(FD, '#popGo'); await wait(FD, '#flow');
  const fdSteps = [...FD.d.querySelectorAll('#flow [data-step]')].map(b => b.textContent.replace(/\s+/g, ' ').trim());
  check('front desk workflow has 8 steps', fdSteps.length === 8, fdSteps.join(' / '));
  check('step 1 is Greet and identify on Demographics', /Step 1 of 8 · Demographics/.test(txt(FD, '#prompt')) && /Greet and identify/.test(txt(FD, '#prompt h2')));
  check('Demographics tab is open with the Patient area highlighted', FD.d.querySelector('[data-tab=demo]').className.includes('on') && FD.d.querySelector('#a_ident.focus') !== null);
  check('journey strip shows front desk as here', /Front desk \(you are here\)/.test(txt(FD, '.journey')));
  await click(FD, '[data-ask=id]');
  check('patient answers name and DOB', /Maya Ortiz, born 04\/12\/2001/.test(txt(FD, '#asks')));
  check('step 1 shows a check in the workflow', /✓/.test(txt(FD, '[data-step="0"]')));
  await click(FD, '#hintB'); check('hint points at new or returning', /new or returning/.test(txt(FD, '#hintT')), txt(FD, '#hintT'));
  await next(FD);
  check('step 2 asks new or returning, shows visit history', /New or returning patient/.test(txt(FD, '#prompt h2')) && /last visit \d\d\/\d\d\/\d{4}/.test(txt(FD, '#a_ptype') + txt(FD, '#a_ident')), txt(FD, '#a_ident'));
  await fill(FD, '#f_ptType', 'returning');
  await next(FD); await click(FD, '[data-ask=chg]');
  check('contact step: patient says they moved', /72 Maple Ave/.test(txt(FD, '#asks')));
  check('phone and address prefilled from file', FD.d.querySelector('#f_addr').value === '18 Pine St, Bristol, CT');
  await fill(FD, '#f_addr', '72 Maple Ave, Bristol, CT');
  await next(FD);
  check('insurance step opens the Insurance tab', FD.d.querySelector('[data-tab=ins]').className.includes('on') && /Insurance and photo ID/.test(txt(FD, '#prompt h2')));
  await click(FD, '[data-ask=card]'); check('card shows copay $25', /copay \$25/.test(txt(FD, '#asks')));
  await click(FD, '[data-f=scan]');
  await next(FD); await fill(FD, '#f_copay', '25'); await fill(FD, '#f_payby', 'Card');
  await next(FD);
  check('privacy step opens Patient forms tab', FD.d.querySelector('[data-tab=forms]').className.includes('on'));
  const nppTxt = txt(FD, '#a_npp'); const m = nppTxt.match(/signed (\d\d)\/(\d\d)\/(\d{4})/);
  const ageDays = m ? (Date.now() - new Date(+m[3], +m[1] - 1, +m[2])) / 864e5 : -1;
  check('privacy notice shows an on-file date and today', m && /Today is/.test(nppTxt), nppTxt);
  check('returning patient gets no welcome packet prompt', !FD.d.querySelector('#a_packet'));
  await fill(FD, '#f_npp', ageDays > 365 ? 'signed' : 'current');
  await next(FD); await click(FD, '[data-f=consent]');
  // Clicking a tab directly, then going back with the workflow
  await click(FD, '[data-tab=labs]'); check('Lab work tab before Dr. Patel says not seen yet', /has not seen the patient yet/.test(txt(FD, '#tabBody')));
  check('prompt offers to go back to the step\'s tab', /Go to the Patient forms tab/.test(txt(FD, '#prompt')));
  await click(FD, '#goTab');
  await next(FD);
  check('last step review: everything done', !/Not done:/.test(txt(FD, '#prompt')) && txt(FD, '#hand') === 'Mark arrived and send to the waiting room', txt(FD, '#prompt'));
  check('workflow marks all 7 work steps done', FD.d.querySelectorAll('#flow button.ok').length === 7);
  await click(FD, '#hand'); await sleep(300);
  check('front desk scores 10 of 10', /You scored 10 of 10/.test(txt(FD, '#msg')), txt(FD, '#msg'));
  check('front desk back on board with no patient waiting', /No patients are waiting/.test(txt(FD, '#callout')));

  // ---- Rooming ----
  await sleep(100);
  check('rooming pop-up: in the waiting room', /Maya Ortiz is in the waiting room/.test(txt(RM, '#callout')) && txt(RM, '#popGo') === 'Call back to a room', txt(RM, '#callout'));
  await click(RM, '#popGo'); await wait(RM, '#flow');
  check('rooming workflow has 6 steps on Intake and vitals', RM.d.querySelectorAll('#flow [data-step]').length === 6 && RM.d.querySelector('[data-tab=intake]').className.includes('on'));
  await click(RM, '[data-tab=demo]'); check('rooming sees front desk entries read-only', /72 Maple Ave/.test(txt(RM, '#a_contact')) && !RM.d.querySelector('#f_addr') && /Returning patient/.test(txt(RM, '#a_ptype')));
  await click(RM, '[data-tab=forms]'); check('rooming sees privacy notice and consent recorded', /Consent to treatSigned/.test(txt(RM, '#a_consent')), txt(RM, '#a_consent'));
  await click(RM, '[data-step="0"]');
  await click(RM, '[data-ask=id]'); await next(RM);
  await click(RM, '[data-ask=cc]'); await fill(RM, '#f_cc', 'My throat is really sore and it hurts to swallow.'); await next(RM);
  await click(RM, '[data-ask=al]'); await click(RM, '[data-ask=med]'); await fill(RM, '#f_allergy', 'NKA'); await fill(RM, '#f_meds', 'daily vitamin'); await next(RM);
  for (const k of ['t', 'p', 'bp', 'o2', 'hw', 'pn']) await click(RM, `[data-ask=${k}]`);
  check('vitals step shows readings', /101.4 °F/.test(txt(RM, '#asks')) && /118/.test(txt(RM, '#asks')));
  const vit = { temp: '101.4', pulse: '96', resp: '18', sys: '118', dia: '76', spo2: '98', wt: '138', pain: '6', ht: '5 ft 4 in' };
  for (const k in vit) await fill(RM, '#f_' + k, vit[k]);
  await next(RM); await click(RM, '[data-f=flags][value=Temperature]'); await click(RM, '[data-f=flags][value=Pain]');
  await next(RM); check('rooming review all done', !/Not done:/.test(txt(RM, '#prompt')), txt(RM, '#prompt'));
  await click(RM, '#hand'); await sleep(300);
  check('rooming scores 13 of 13', /You scored 13 of 13/.test(txt(RM, '#msg')), txt(RM, '#msg'));

  // ---- Dr. Patel (teacher auto-fill) ----
  const sel = T.d.querySelector('#autoDoc'); sel.value = '1'; sel.dispatchEvent(new T.w.Event('change', { bubbles: true })); await sleep(400);
  check('teacher auto-filled the chart', /auto-filled/.test(txt(T, '#msg')), txt(T, '#msg'));

  // ---- Orders ----
  await sleep(100);
  check('orders pop-up', /has in-office orders waiting/.test(txt(MA, '#callout')) && txt(MA, '#popGo') === 'Start the orders');
  await click(MA, '#popGo'); await wait(MA, '#flow');
  check('orders opens Lab work tab with the order table', MA.d.querySelector('[data-tab=labs]').className.includes('on') && /Rapid strep test87880Dr. PatelOrdered/.test(txt(MA, '#a_labtable')), txt(MA, '#a_labtable'));
  await next(MA);
  check('order step is the strep test', /Rapid strep test/.test(txt(MA, '#prompt h2')) && MA.d.querySelector('#a_lab_strep.focus'));
  const good = ['Check the order', 'Wash hands', 'Swab the back', 'Run the test', 'Record the result'];
  for (const e of [...MA.d.querySelectorAll('[data-f=steps_strep]')]) if (good.some(g => e.parentElement.textContent.trim().startsWith(g))) { e.click(); await sleep(10); }
  await click(MA, '[data-ask=run_strep]'); await fill(MA, '#f_res_strep', 'Positive');
  check('lab table updates to Resulted after a tab change', (await (async () => { await click(MA, '[data-tab=sum]'); await click(MA, '[data-tab=labs]'); return /ResultedPositive/.test(txt(MA, '#a_labtable')); })()), txt(MA, '#a_labtable'));
  await next(MA); await click(MA, '#hand'); await sleep(300);
  check('orders scores 3 of 3', /You scored 3 of 3/.test(txt(MA, '#msg')), txt(MA, '#msg'));

  // ---- Checkout ----
  await sleep(100);
  await click(CO, '#popGo'); await wait(CO, '#flow');
  check('checkout starts on Visit and billing with Dr. Patel\'s note', CO.d.querySelector('[data-tab=bill]').className.includes('on') && /J02.0/.test(txt(CO, '#a_note')));
  await click(CO, '[data-tab=labs]'); check('checkout sees resulted strep', /ResultedPositive/.test(txt(CO, '#a_labtable')));
  await click(CO, '#goTab'); await next(CO);
  await fill(CO, '#f_icd', 'J02.0'); await next(CO);
  await click(CO, '[data-f=cpt][value="99213"]'); await click(CO, '[data-f=cpt][value="87880"]'); await next(CO);
  await click(CO, '[data-ask=fu]'); await fill(CO, '#f_follow', 'As needed'); await next(CO);
  await fill(CO, '#f_referral', 'None'); await next(CO);
  check('after-visit step is on Patient forms', CO.d.querySelector('[data-tab=forms]').className.includes('on') && CO.d.querySelector('#paperT'));
  await click(CO, '[data-f=avs]'); await next(CO);
  check('checkout review all done', !/Not done:/.test(txt(CO, '#prompt')));
  await click(CO, '#hand'); await sleep(300);
  check('checkout scores 6 of 6', /You scored 6 of 6/.test(txt(CO, '#msg')), txt(CO, '#msg'));
  await click(T, '#toScores'); await sleep(100);
  check('teacher scores table lists 4 students', T.d.querySelectorAll('.tbl tbody tr').length === 4, txt(T, '.tbl'));
  await click(T, '#toBoard');

  // ---- Skipping steps costs points, review lists them ----
  await click(T, '#next'); await sleep(200);
  await click(FD, '#popGo'); await wait(FD, '#flow');
  await click(FD, '[data-step="7"]');
  check('skipped steps show as Not done with links', FD.d.querySelectorAll('#prompt [data-step]').length >= 7, txt(FD, '#prompt').slice(0, 200));
  await click(FD, '#giveBack'); await sleep(200);
  check('giving the chart back puts it back in the pop-up', /is waiting at the front desk/.test(txt(FD, '#callout')));

  // ---- Teacher turns the workflow off, then on again while a student is in a chart ----
  const wf = T.d.querySelector('#wfT'); check('teacher bar has the workflow switch, on by default', wf && wf.value === '1');
  wf.value = '0'; wf.dispatchEvent(new T.w.Event('change', { bubbles: true })); await sleep(300);
  await click(FD, '#popGo'); await wait(FD, '#tabs');
  check('workflow off: no workflow list or step prompt', !FD.d.querySelector('#flow') && !FD.d.querySelector('#nextS') && FD.d.querySelector('.ehr.noflow'));
  check('workflow off: all front desk questions and the send button in one box', FD.d.querySelectorAll('#asks [data-ask]').length === 3 && txt(FD, '#hand') === 'Mark arrived and send to the waiting room');
  check('workflow off: no highlighted area', !FD.d.querySelector('.area.focus'));
  const wf2 = T.d.querySelector('#wfT'); wf2.value = '1'; wf2.dispatchEvent(new T.w.Event('change', { bubbles: true })); await sleep(300);
  check('workflow back on mid-chart: list returns and student is told', FD.d.querySelector('#flow') && /turned the step-by-step workflow on/.test(txt(FD, '#msg')), txt(FD, '#msg'));
  await click(FD, '#giveBack'); await sleep(200);

  // ---- Patient actors: new patient ----
  const S1 = await student('sr1', 'patient');
  await click(S1, '[data-case=c2]'); await click(S1, '#ready'); await sleep(150);
  const S2 = await student('sr2', 'patient');
  await click(S2, '[data-case=c3]'); await click(S2, '#ready'); await sleep(150);
  await click(T, '#next'); await sleep(200); await click(T, '#next'); await sleep(250); // first actor = established, second = new
  const cards = [...FD.d.querySelectorAll('.pc')].map(e => e.textContent);
  check('two actor charts on the board', cards.filter(c => /live patient/.test(c)).length === 2, cards.join(' | '));
  // Take the new-patient actor chart from the board
  const newCard = [...FD.d.querySelectorAll('.pc')].find(e => /live patient, new/.test(e.textContent));
  newCard.querySelector('[data-act=take]').click(); await wait(FD, '#flow');
  check('actor chart shows ask-out-loud lines, no answer buttons', FD.d.querySelectorAll('#asks [data-ask]').length === 0 && /Ask out loud/.test(txt(FD, '#asks')));
  await sleep(200); await click(S2, '[data-heard=id]'); await sleep(200);
  check('actor tap shows as answered on the student chart', /✓/.test(txt(FD, '#asks')) && /The patient answered/.test(txt(FD, '#asks')), txt(FD, '#asks'));
  await next(FD);
  check('new patient visit history says no earlier visits', /no earlier visits/.test(txt(FD, '#a_ident')));
  await next(FD); check('new patient contact step says only name and DOB on file', /Get contact information/.test(txt(FD, '#prompt h2')) && FD.d.querySelector('#f_addr').value === '');
  await click(FD, '[data-tab=forms]'); check('no welcome packet prompt until the patient is marked new', !FD.d.querySelector('#a_packet'));
  await click(FD, '[data-tab=demo]'); await fill(FD, '#f_ptType', 'new'); await click(FD, '[data-tab=forms]');
  check('new patient gets the welcome packet prompt', /Has the patient completed/.test(txt(FD, '#a_packet')) && /Welcome packet/.test(txt(FD, '#flow')), txt(FD, '#flow'));
  await click(FD, '[data-step="8"]'); await click(FD, '[data-tab=demo]'); await fill(FD, '#f_ptType', 'returning'); await click(FD, '[data-tab=forms]');
  check('changing the type on the last step keeps the student on the last step', !!FD.d.querySelector('#hand') && /Step 8 of 8/.test(txt(FD, '#prompt')), txt(FD, '#prompt'));
  await click(FD, '[data-tab=demo]'); await fill(FD, '#f_ptType', 'new'); await click(FD, '[data-tab=forms]'); await click(FD, '[data-f=packet]');
  check('the packet step is marked done', /Done: Welcome packet/.test(txt(FD, '#prompt')) || FD.d.querySelector('[data-step="5"]').className.includes('ok'));
  check('new patient privacy notice: none on file', /none \(new patient\)/.test(txt(FD, '#a_npp')));

  console.log('Rules stand-in denied:', JSON.stringify(SHARED.denied || []));
  console.log('Page errors:', JSON.stringify(errs));
  if ((SHARED.denied || []).length || errs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); console.log('Page errors:', JSON.stringify(errs)); process.exit(1); });
