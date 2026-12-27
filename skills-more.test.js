// Does every skill in skills-more.js in a real browser, once the right way and a few the wrong way. Run: npm i playwright, then node skills-more.test.js
// Set SHOTS=/some/folder to save screenshots.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' | ' + x)); if (!ok) fails++; };
const srv = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
global.window = {}; require('./skills-more.js'); const MORE = window.SK_MORE, OLD = 32;
// A plain chart note for each skill that needs one. The checks have to accept ordinary wording.
const NOTES = { 'Skin prep for a procedure': 'Prepped left forearm for mole removal.', 'Sterile dressing change': 'Changed dressing on right lower leg. Wound clean and dry.', 'Assisting with minor surgery or a biopsy': 'Assisted with left shoulder biopsy. Specimen labeled.', 'Assisting with a pelvic exam and Pap test': 'Assisted with Pap test. Slides labeled and sent to lab.', 'Assisting with joint aspiration': 'Assisted with aspiration of right knee. Bandage applied.', 'Assisting with an EMG': 'Assisted with EMG of right arm. Patient tolerated it well.', 'Walking with a walker': 'Patient walked 30 feet with walker.', 'Fitting and using crutches': 'Fitted crutches. Patient showed the gait.', 'Wheelchair transfer': 'Transferred patient to exam table. No dizziness.', 'Passive range of motion': 'Range of motion to right arm. No pain.', 'Applying cold or heat': 'Cold pack to left ankle, 20 minutes.', 'Elastic bandage wrap': 'Wrapped right ankle. Toes warm.', 'Teaching a 24-hour urine collection': 'Taught 24-hour urine collection.', 'Throat culture': 'Throat culture collected and labeled.', 'Sputum specimen': 'Sputum collected, labeled and sent to lab.', 'Allergy scratch test': '', 'Blood draw with a syringe': 'Blood drawn from left arm with syringe. 2 tubes labeled.', 'Capillary puncture': 'Finger stick, right ring finger. 1 microtube.', 'Holter monitor': 'Holter monitor started. Diary explained.', 'Sublingual or buccal medicine': 'Nitroglycerin 0.4 mg given under the tongue.', 'Nasal spray': 'Fluticasone, 1 spray each nostril.', 'Eye drops': 'Artificial tears, 1 drop in right eye.', 'Eye ointment': 'Erythromycin ointment to left eye.', 'Ear drops': '5 drops in left ear.', 'Topical medicine': 'Hydrocortisone cream to right forearm.', 'Medicine patch': 'Nitroglycerin patch on chest. Old patch removed.', 'Rectal suppository': 'Acetaminophen 650 mg suppository given.', 'Vaginal medicine': 'Miconazole vaginal suppository given.', 'Intradermal injection': 'PPD 0.1 mL, left forearm.', 'Subcutaneous injection': 'MMR vaccine 0.5 mL, back of left arm.', 'Intramuscular injection': 'Vitamin B12 1 mL IM, left deltoid.' };
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), errs = [];
  const open = async o => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...o }); await c.route(/fonts\.g|gstatic/, r => r.abort()); await c.addInitScript(() => sessionStorage.setItem('clinicday1_open', 'all')); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(base); return p; };
  const start = async (p, ids) => { await p.click('[data-set=pick]'); for (const i of ids) await p.check('#sk_' + i); await p.click('#f button:text("Start")'); };

  // ---- the list itself ----
  check('the list stays under the numbers kept for rooming', OLD + MORE.length <= 98, OLD + MORE.length);
  const bad = MORE.filter(q => { const s = q.sup.concat(q.no), st = q.st.flat(); return !(q.n && q.c && q.pg && q.a && window.SK_GROUPS.includes(q.grp) && q.x.length === 2 && q.x.every(x => x.length === 2)) || new Set(s).size !== s.length || new Set(st).size !== st.length || (q.patient !== 0 && !q.f.length && !q.note); });
  check('every skill has its page, category, group, two unsafe choices and something to grade', !bad.length, bad.map(q => q.n).join(', '));
  check('no two skills share a name', new Set(MORE.map(q => q.n)).size === MORE.length);

  // ---- every skill, done right, by clicking what a student clicks ----
  const groups = []; for (let i = 0; i < MORE.length; i += 8) groups.push(MORE.slice(i, i + 8).map((q, j) => OLD + i + j));
  const seen = new Set(), wrong = []; await Promise.all(groups.map(async ids => {
    const p = await open(); await start(p, ids);
    for (let n = 0; n < ids.length; n++) {
      const t = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('clinicday1')); return s.tasks[s.i]; }), q = MORE[t.sk - OLD]; seen.add(q.n);
      const rep = window.SK_OFF(q.f, t.v).length || (q.f.includes('temp') && (t.v.temp < 97.8 || t.v.temp > 99.1)) || (q.f.includes('sys') && (t.v.sys > 120 || t.v.dia > 80)) ? 'tell' : 'ok';
      if (t.ord) { await p.click('[data-a=dob]'); await p.click('[data-t=charts]'); await p.click(`[data-c="${t.pid}"]`); await p.click('[data-ct=orders]'); if (q.ord && !(await p.textContent('#pane')).includes(q.ord)) wrong.push(q.n + ': order text'); await p.click('[data-ordgo]'); }
      await p.evaluate(s => { const all = [...document.querySelectorAll('[data-sup]')].map(x => x.dataset.sup); all.filter(x => s.includes(x)).forEach(x => [...document.querySelectorAll('[data-sup]')].find(e => e.dataset.sup === x).click()); document.querySelector('#take').click(); }, q.sup);
      await p.evaluate(ids => ids.forEach(c => document.querySelector(`[data-st="${c}"]`).click()), q.st.flatMap((x, i) => Array.isArray(x) ? x.map((_, j) => i + '.' + j) : [i + '.0'])); await p.click('#subst');
      if (SHOTS && q.tool.length) await p.locator('#pane .inst').first().screenshot({ path: path.join(SHOTS, 'tool-' + q.tool[0] + '.png') });
      for (const f of q.f) { const e = p.locator('#n_' + f); if (await e.evaluate(x => x.tagName) === 'SELECT') await e.selectOption(String(t.v[f])); else await e.fill(String(t.v[f])); }
      if (q.f.length) { await p.click('#cpv'); await p.click(`[data-rep=${rep}]`); }
      if (q.note) { await p.fill('#n_x', '10:05 ' + NOTES[q.n]); await p.click('#cpn'); await p.click('#sn'); }
      await p.click('#fin'); const R = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('clinicday1')); return s.res[s.i]; });
      const miss = R.filter(x => !x.ok); if (miss.length) wrong.push(q.n + ': ' + miss.map(x => x.s.slice(0, 70)).join(' / ')); await p.click('#nx');
    }
    check('the shift with skills ' + ids[0] + ' to ' + ids.at(-1) + ' ends', await p.isVisible('#vEnd')); await p.context().close();
  }));
  check('all ' + MORE.length + ' skills were played', seen.size === MORE.length, seen.size); check('done right, every skill earns every step', !wrong.length, '\n  ' + wrong.join('\n  '));

  { // Done wrong: an unsafe step, the wrong supplies, and a false "nothing to report".
    const p = await open(), i = OLD + MORE.findIndex(q => q.n === 'Orthostatic blood pressure'); await p.click('[data-set=pick]'); await p.selectOption('#mode', 'shift'); await p.check('#sk_' + i); await p.click('#f button:text("Start")'); await p.click('#skipid'); const q = MORE[i - OLD]; for (const x of q.no) await p.click(`[data-sup="${x}"]`); await p.click('#take'); await p.click('[data-st=x0]'); await p.click('[data-rep=ok]'); await p.click('#fin');
    const R = await p.evaluate(() => JSON.parse(localStorage.getItem('clinicday1')).res[0]), row = re => (R.find(x => re.test(x.s)) || {}).ok; check('an unsafe choice, missing steps and a missed report are marked', row(/unsafe/) === false && row(/^Completed all/) === false && row(/^Told Dr\. Patel/) === false, JSON.stringify(R.map(x => [x.s.slice(0, 40), x.ok])));
    check('the review names the book page', /Hartman pp\. 179/.test(await p.textContent('#rl'))); await p.context().close(); }

  { // The walker and cane teach the weaker leg first, and the review says how the AMCA guide words it.
    const p = await open(), w = OLD + MORE.findIndex(q => q.n === 'Walking with a walker'); await start(p, [19, w, 0]); const notes = {};
    for (let i = 0; i < 3; i++) { await p.click('#fin'); notes[await p.textContent('#rh')] = /AMCA exam: .*stronger leg.*weaker leg first/.test(await p.textContent('#rl')); if (SHOTS && /cane/.test(await p.textContent('#rh'))) await p.screenshot({ path: path.join(SHOTS, 'gait-note.png'), fullPage: true }); await p.click('#nx'); }
    check('only the cane and walker reviews have the exam note', Object.entries(notes).every(([k, v]) => v === /cane|walker/i.test(k)) && Object.keys(notes).length === 3, JSON.stringify(notes)); await p.context().close(); }

  { // The picker: headings, search, count.
    const p = await open(); await p.click('[data-set=pick]'); check('every skill is in the list once', await p.locator('#skp input[type=checkbox]').count() === OLD + MORE.length); await p.fill('#skq', 'crutch'); check('search narrows the list', await p.locator('#skp label:visible:has(input[type=checkbox])').count() === 1); await p.check('#skp input[type=checkbox]:visible'); await p.fill('#skq', 'zzz'); check('search with no match says so', /No skill matches/.test(await p.textContent('#skn')));
    await p.press('#skq', 'Enter'); check('Enter in the search box does not start', await p.isVisible('#skq')); await p.fill('#skq', ''); check('the count is shown', /1 of 8/.test(await p.textContent('#skn'))); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'picker.png') }); await p.context().close();
    const m = await open({ viewport: { width: 360, height: 760 }, colorScheme: 'dark' }); await m.click('[data-set=pick]'); if (SHOTS) await m.screenshot({ path: path.join(SHOTS, 'picker-phone.png') }); const pi = OLD + MORE.findIndex(q => q.n === 'Positioning and draping'); await m.check('#sk_' + pi); await m.click('#f button:text("Start")'); await m.click('#skipid'); await m.click('[data-sup]'); await m.click('#take'); if (SHOTS) await m.locator('#pane .inst').first().screenshot({ path: path.join(SHOTS, 'positions-phone.png') }); check('no sideways scroll on a phone', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await m.context().close(); }
  check('no page errors', !errs.length, errs.join('; ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
