// Medication lab: read the order, check the rights, do the math, pick the syringe and site, chart it. Facts live in data.js.
// Saved on this device only: best scores. XP goes through game/game.js when the student is signed in.
// A first answer is final, and every graded step counts toward AMCA category 3.06.
(function () {
'use strict';
var D = window.MED, app = document.getElementById('app'), KEY = 'clinicday1_med', AMCA = '3.06', G = null;
var GAMES = {
  full: { n: 'Give a medication', d: 'One patient from order to chart: check the rights, do the math, draw it up, pick the site and document.', len: '1 patient', icon: 'chart' },
  order: { n: 'Read the order', d: 'Abbreviations, missing parts, spoken orders and refills.', len: '10 orders', icon: 'order' },
  rights: { n: 'Seven rights', d: 'Compare the order, the label, the patient and the chart. Catch what is wrong before it reaches them.', len: '8 checks', icon: 'check' },
  math: { n: 'Dose math', d: 'Tablets, liquids, injections and doses by weight. Type your answer.', len: '8 problems', icon: 'math' },
  site: { n: 'Syringe and site', d: 'Needle angle, gauge and length, injection sites and drawing up.', len: '10 questions', icon: 'syringe' },
  drugs: { n: 'Common medicines', d: 'Drug classes, what they treat and warnings to know.', len: '10 questions', icon: 'pill' },
  safe: { n: 'Storage and safety', d: 'Controlled drugs, vaccines, reactions, errors and disposal.', len: '8 questions', icon: 'lock' },
  chart: { n: 'Chart it', d: 'Turn what happened into a complete medication record.', len: '1 record and 3 questions', icon: 'pen' }
};
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function pick(a) { return a[Math.random() * a.length | 0]; }
function $(s) { return app.querySelector(s); }
var num = function (n) { return Number(Math.round(n * 1000) / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 }); };
var plural = function (n, u) { return num(n) + ' ' + (u === 'tablets' && n <= 1 ? 'tablet' : u === 'units' && n === 1 ? 'unit' : u); };

// ---- saved data. mem keeps the page working when the browser blocks storage ----
var mem = null;
function load() { if (mem) return mem; var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!d || typeof d !== 'object') d = {}; if (!d.p || typeof d.p !== 'object') d.p = {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { mem = d; } }
function who() { return ACCT.id(); }
function mine(d) { var k = who() || 'guest', p = d.p[k]; if (!p || typeof p !== 'object') p = d.p[k] = {}; if (!p.best || typeof p.best !== 'object') p.best = {}; return p; }

// ---- dose math ----
var TO = { 'g>mg': 1000, 'mg>mcg': 1000, 'mg>g': 0.001, 'mcg>mg': 0.001 };
var round6 = function (n) { return Math.round(n * 1e6) / 1e6; };
// Builds one problem: {kind, s: score line, ask, sub, a: number, unit, why}
function problem(kind, x) {
  var a, f;
  if (kind === 'tab') {
    f = x[2] === x[4] ? 1 : TO[x[4] + '>' + x[2]]; var want = round6(x[3] * f); a = round6(want / x[1]);
    return { kind: kind, s: 'Tablets: ' + x[0] + ' ' + x[3] + ' ' + x[4], ask: 'How many tablets do you give?', sub: 'Order: ' + x[0] + ' ' + num(x[3]) + ' ' + x[4] + ' PO. On hand: ' + num(x[1]) + ' ' + x[2] + ' tablets' + (x[5] ? ', scored' : '') + '.', a: a, unit: 'tablets',
      why: (f === 1 ? '' : num(x[3]) + ' ' + x[4] + ' = ' + num(want) + ' ' + x[2] + '. ') + 'Ordered ÷ on hand: ' + num(want) + ' ' + x[2] + ' ÷ ' + num(x[1]) + ' ' + x[2] + ' = ' + plural(a, 'tablets') + '.' + (x[5] ? ' Only a scored tablet may be split.' : '') };
  }
  if (kind === 'liquid') {
    a = round6(x[3] / x[1] * x[2]);
    return { kind: kind, s: 'Liquid: ' + x[0] + ' ' + x[3] + ' mg', ask: 'How many mL do you give?', sub: 'Order: ' + x[0] + ' ' + num(x[3]) + ' mg PO. On hand: ' + num(x[1]) + ' mg per ' + x[2] + ' mL.', a: a, unit: 'mL', why: '(Ordered ÷ on hand) × volume: (' + num(x[3]) + ' mg ÷ ' + num(x[1]) + ' mg) × ' + x[2] + ' mL = ' + num(a) + ' mL.' };
  }
  if (kind === 'shot') {
    a = round6(x[4] / x[1] * x[3]);
    return { kind: kind, s: 'Injection: ' + x[0] + ' ' + x[4] + ' ' + x[2], ask: 'How many mL do you draw up?', sub: 'Order: ' + x[0] + ' ' + num(x[4]) + ' ' + x[2] + ' ' + x[5] + '. Vial: ' + num(x[1]) + ' ' + x[2] + ' per ' + x[3] + ' mL.', a: a, unit: 'mL',
      why: num(x[4]) + ' ' + x[2] + ' ÷ ' + num(x[1]) + ' ' + x[2] + ' per mL = ' + num(a) + ' mL.' + (x[0] === 'Heparin' ? ' Heparin is high-alert, so a second qualified person checks it.' : '') };
  }
  if (kind === 'weight') {
    var kg = x.kg || pick(x[5]), lb = Math.round(kg * 22) / 10, day = round6(kg * x[1]), mg = x[2] ? round6(day / x[2]) : day; a = round6(mg / x[3] * x[4]);
    return { kind: kind, s: 'By weight: ' + x[0], ask: 'How many mL is one dose?', sub: 'Child weighs ' + lb + ' lb. Order: ' + x[0] + ' ' + x[1] + ' mg/kg' + (x[2] ? '/day PO, divided into ' + x[2] + ' equal doses' : ' PO, one dose') + '. On hand: ' + x[3] + ' mg per ' + x[4] + ' mL.', a: a, unit: 'mL',
      why: lb + ' lb ÷ 2.2 = ' + kg + ' kg. ' + kg + ' kg × ' + x[1] + ' mg = ' + num(day) + ' mg' + (x[2] ? ' a day, ÷ ' + x[2] + ' = ' + num(mg) + ' mg a dose' : '') + '. (' + num(mg) + ' mg ÷ ' + x[3] + ' mg) × ' + x[4] + ' mL = ' + num(a) + ' mL.' };
  }
  var rule = { 'g>mg': '1 g = 1,000 mg', 'mg>g': '1,000 mg = 1 g', 'mg>mcg': '1 mg = 1,000 mcg', 'mcg>mg': '1,000 mcg = 1 mg', 'tsp>mL': '1 tsp = 5 mL', 'tbsp>mL': '1 tbsp = 15 mL', 'fl oz>mL': '1 fl oz = 30 mL', 'L>mL': '1 L = 1,000 mL', 'lb>kg': '2.2 lb = 1 kg. Divide pounds by 2.2', 'kg>lb': '1 kg = 2.2 lb. Multiply kilograms by 2.2' }[x[1] + '>' + x[2]];
  return { kind: kind, s: 'Convert ' + x[1] + ' to ' + x[2], ask: num(x[0]) + ' ' + x[1] + ' is how many ' + x[2] + '?', sub: '', a: x[3], unit: x[2], why: rule + '. ' + num(x[0]) + ' ' + x[1] + ' = ' + num(x[3]) + ' ' + x[2] + '.' };
}
// Reads a typed dose: "7.5", "7.5 mL", "1/2", "1 1/2". NaN when it is not a number in the asked unit.
var ALIAS = { tablets: 'tablets|tablet|tabs|tab', mL: 'ml|cc', units: 'units|unit', mg: 'mg', g: 'g', mcg: 'mcg', kg: 'kg', lb: 'lbs|lb' };
function parseDose(s, unit) {
  s = String(s).toLowerCase().replace(/,(?=\d{3}(\D|$))/g, '').replace(/(\d)\s*½/g, '$1 1/2').replace(/½/g, '1/2').trim().replace(new RegExp('\\s*(' + (ALIAS[unit] || unit.toLowerCase()) + ')\\.?$'), '');
  var m = s.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/); if (m) return +m[3] ? (+m[1] || 0) + m[2] / m[3] : NaN;
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
}
var styleNote = function (s) { return /(^|\s)\.\d/.test(s) ? ' Write a zero before the decimal point (0.5, not .5).' : /\d\.\d*0(?!\d)/.test(s) ? ' Leave off the zero at the end of a decimal (2, not 2.0).' : ''; };

// ---- pictures ----
var ICONS = {
  chart: '<path d="M70 16h64v88H70zM88 8h28v16H88zM84 48h36M84 66h36M84 84h24"/>',
  order: '<path d="M62 14h80v92H62zM78 40h48M78 58h48M78 76h28"/>',
  check: '<circle cx="102" cy="60" r="46"/><path d="M80 62l16 16 30-34"/>',
  math: '<path d="M54 40h36M72 22v36M114 40h36M56 76l32 32M88 76l-32 32M114 84h36M114 100h36"/>',
  syringe: '<path d="M24 60h30M54 44h96v32H54zM150 60h24M174 40v40M74 44v14M94 44v14M114 44v14"/>',
  pill: '<rect x="44" y="40" width="116" height="40" rx="20"/><path d="M102 40v40"/>',
  lock: '<path d="M68 54h68v52H68zM82 54V36a20 20 0 0 1 40 0v18M102 72v16"/>',
  pen: '<path d="M60 100l8-28 60-60 20 20-60 60zM114 26l20 20"/>'
};
function art(k) { return '<svg viewBox="0 0 204 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">' + ICONS[k] + '</svg>'; }
// Skin layers with a needle at the given angle from the skin. The tip stops in the layer that angle is for.
function anglePic(deg) {
  var depth = { 10: 58, 45: 86, 90: 136 }[deg], rad = deg * Math.PI / 180, L = 120, tx = 190, x0 = tx - Math.cos(rad) * L, y0 = depth - Math.sin(rad) * L;
  return '<div class="pic"><svg viewBox="0 -90 320 250" role="img" aria-label="Cross section of skin with a needle at ' + deg + ' degrees to the skin">' +
    '<rect y="48" width="320" height="16" fill="#e8b48f"/><rect y="64" width="320" height="46" fill="#f6dc8f"/><rect y="110" width="320" height="50" fill="#c9635f"/>' +
    '<g font-size="11" fill="#17171a" font-weight="600"><text x="6" y="60">Skin</text><text x="6" y="92">Fat</text><text x="6" y="140">Muscle</text></g>' +
    '<path d="M' + x0 + ' ' + y0 + 'L' + tx + ' ' + depth + '" stroke="#4a4a52" stroke-width="3"/><path d="M' + (x0 - Math.cos(rad) * 36) + ' ' + (y0 - Math.sin(rad) * 36) + 'L' + x0 + ' ' + y0 + '" stroke="#1d5fa8" stroke-width="15"/></svg></div>';
}
function bodyPic() {
  var skin = '#e3b592', edge = '#a87350';
  return '<div class="pic body"><svg viewBox="30 20 240 400" role="img" aria-label="Front view of a person with six lettered spots, A to F">' +
    '<g fill="' + skin + '" stroke="' + edge + '" stroke-width="2"><circle cx="150" cy="58" r="30"/><path d="M136 86h28v14l48 10q18 6 22 30l18 100-20 6-24-92-6 34 6 62q4 14 0 26l-8 140h-26l-12-118h-4l-12 118H104l-8-140q-4-12 0-26l6-62-6-34-24 92-20-6 18-100q4-24 22-30l48-10z"/></g>' +
    '<path d="M100 232q50 16 100 0v34l-44 10-6-10-6 10-44-10z" fill="#7a8797"/>' +
    D.SITES.map(function (s) { return '<g><circle cx="' + s[2] + '" cy="' + s[3] + '" r="12" fill="#fff" stroke="#17171a" stroke-width="2"/><text x="' + s[2] + '" y="' + (s[3] + 5) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#17171a">' + s[0] + '</text></g>'; }).join('') + '</svg></div>';
}
// A syringe filled to k steps. Marks are drawn from data.js; numbers every "label".
function syringeSVG(key, k) {
  var S = D.SYRINGES[key], n = Math.round(S.max / S.step), x0 = 40, w = 480, x = function (i) { return x0 + w * i / n; }, per = Math.round(S.label / S.step), mid = Math.round(S.mid / S.step), m = '', i;
  for (i = 0; i <= n; i++) { var big = i % per === 0, h = big ? 22 : i % mid === 0 ? 16 : 9; m += '<path d="M' + x(i) + ' 30v' + h + '"/>'; if (big) m += '<text x="' + x(i) + '" y="98" text-anchor="middle" stroke="none" fill="#17171a">' + num(i * S.step) + '</text>'; }
  return '<svg viewBox="0 0 600 106" aria-hidden="true"><rect x="' + x0 + '" y="30" width="' + w + '" height="48" fill="#fff"/><rect x="' + x0 + '" y="30" width="' + (w * k / n) + '" height="48" fill="#a9d4f5"/>' +
    '<g stroke="#17171a" stroke-width="1.5" font-size="13" font-weight="600">' + m + '</g><rect x="' + x0 + '" y="30" width="' + w + '" height="48" fill="none" stroke="#17171a" stroke-width="2"/>' +
    '<path d="M' + x0 + ' 46H24v16h16M24 54H4" fill="none" stroke="#17171a" stroke-width="3"/><rect x="' + x(k) + '" y="31" width="9" height="46" fill="#17171a"/><path d="M' + (x(k) + 9) + ' 54H' + (x(k) + 62) + 'M' + (x(k) + 62) + ' 34v40" stroke="#4a4a52" stroke-width="7" fill="none"/></svg>';
}

// ---- shared screens ----
function fbBox(ok, head, text) { return '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + esc(head) + '</b>' + esc(text) + '</div>'; }
function focusHead() { var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); if (scrollY > 80) scrollTo(0, 0); }
function hud() { var n = who(); if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 }); }
function home() {
  G = null; var p = mine(load()), n = who();
  app.innerHTML = '<div><h1 tabindex="-1" data-f>Medication lab</h1><p>Practice giving medicine safely: order, seven rights, dose, syringe, site and chart.</p></div>' +
    '<div data-acct></div>' + (n ? '<p class="small">Your first finished round of each activity each day earns XP.</p>' : '') +
    '<div class="games">' + Object.keys(GAMES).map(function (k) { var g = GAMES[k], b = p.best[k]; return '<section class="game">' + art(g.icon) + '<h2>' + g.n + '</h2><p>' + g.d + '</p><p class="best">' + g.len + (b ? '. Your best: ' + b[0] + ' of ' + b[1] : '') + '</p><button type="button" data-a="play" data-v="' + k + '">Start ' + g.n.replace(/^./, function (c) { return c.toLowerCase(); }) + '</button></section>'; }).join('') + '</div>' +
    '<div><button type="button" class="quiet" data-a="guide">Open the medication guide</button></div>' +
    '<p class="small">For class practice only. Every patient and order is made up, and nothing here is advice for a real patient. State law decides which medicines a medical assistant may give. In Connecticut it is mainly vaccines, with training and supervision rules. Ask your teacher.</p>';
  ACCT.paint(); hud();
}
// R is a list of {s: what was scored, ok, why, a: AMCA category}.
function finish() {
  var k = G.k, R = G.R.slice(); if (k === 'full') R.push({ s: 'No unsafe choices', ok: !G.unsafe, why: G.unsafe || '', a: AMCA });
  var d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p.best[k], best = !b || right / R.length > b[0] / b[1], n = who();
  if (best) p.best[k] = [right, R.length]; store(d);
  if (n) ACCT.round('Medications: ' + GAMES[k].n, R);
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per activity and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'med-' + day, i: k, mode: 'practice' }, { k: k === 'full' ? 'sk' : 'med' }, R);
  }
  var pct = right / R.length, w = k === 'full' ? R : R.filter(function (r) { return !r.ok; });
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + GAMES[k].n + '</h1></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' + (pct === 1 ? 'Every one right.' : pct >= 0.8 ? 'Strong work. Fix the ones below and go again.' : 'Read the notes below, check the medication guide and try again.') + (best && b ? ' New best score.' : '') + '</p></div>' +
    (w.length ? '<ul class="score">' + w.map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' : '') +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">Practice again</button><button type="button" class="quiet" data-a="guide">Medication guide</button><button type="button" class="quiet" data-a="home">All activities</button></div>';
  G = null; hud(); focusHead();
}

// ---- guide ----
function table(head, rows) { return '<div class="scroll"><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
function guide() {
  G = null; var li = function (a) { return '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
  app.innerHTML = '<div class="top"><h1 tabindex="-1" data-f>Medication guide</h1><button type="button" class="quiet" data-a="home">All activities</button></div>' +
    '<div class="cols"><section><h2>Seven rights</h2>' + li(D.RIGHTS) + '<p class="small">Also check allergies every time.</p></section>' +
    '<section><h2>Order words</h2>' + li(['PO: by mouth', 'SL: under the tongue', 'IM: into a muscle', 'subcut: into the fat under the skin', 'ID: into the skin', 'BID: 2 times a day. TID: 3 times. QID: 4 times', 'q6h: every 6 hours', 'PRN: as needed. STAT: right away', 'ac: before meals. pc: after meals', 'NKDA: no known drug allergies']) + '</section>' +
    '<section><h2>Dose math</h2>' + li(['Tablets: ordered ÷ on hand', 'Liquids: (ordered ÷ on hand) × volume', 'By weight: pounds ÷ 2.2 = kg, then mg/kg × kg', '1 g = 1,000 mg. 1 mg = 1,000 mcg', '1 tsp = 5 mL. 1 tbsp = 15 mL. 1 fl oz = 30 mL', 'Check that both amounts use the same unit', 'Write 0.5, never .5. Write 2, never 2.0']) + '</section></div>' +
    '<h2>Injections</h2>' + table(['Route', 'Angle', 'Gauge', 'Length', 'Amount', 'Sites'], ['ID', 'SC', 'IM'].map(function (k) { var r = D.ROUTES[k]; return [r.n, r.say, r.gauge, r.len, r.vol, r.sites]; })) +
    '<p class="small">The bigger the gauge number, the thinner the needle. Deltoid is for age 3 and up. Under 3, use the vastus lateralis. For the CMAC, pull back on the plunger after an IM needle goes in. CDC says not to for vaccines, so follow office policy at work. Never recap a used needle.</p>' +
    '<h2>Common medicines</h2>' + table(['Medicine', 'Class', 'Used for'], D.DRUGS) +
    '<div class="cols"><section><h2>Storage and law</h2>' + li(['Controlled drugs: double locked and counted', 'DEA oversees controlled substances. FDA approves drugs', 'Refrigerated vaccines: 2 to 8 degrees Celsius', 'Keep oral and topical medicines apart', 'Only a licensed provider prescribes or approves refills']) + '</section><section><h2>Chart every dose</h2>' + li(['Medicine, dose, route and site', 'Date and time, and who gave it', 'Lot number, expiration date and manufacturer', 'Ordering provider', 'How the patient did, and any teaching', 'For vaccines: the VIS edition date and the date given to the patient']) + '</section></div>';
  focusHead();
}

// ---- question screens ----
// An item is {card, pic, ask, sub, part}. A part is one graded answer:
//   choice: {o: [[value, text]], a, why, s}   num: {type: 'num', a, unit, why, s}
//   draw:   {type: 'draw', syr, a, why, s}    chart: {type: 'chart', fields, s}
// unsafe: true, or a list of values, marks a wrong answer that could hurt the patient.
function start(k, items) { G = { k: k, items: items, i: 0, R: [] }; nextItem(); }
var same = function (a) { return a.map(function (x) { return [x, x]; }); };
function nextItem() {
  if (G.i >= G.items.length) return finish(); var it = G.items[G.i], p = it.part; G.done = false; G.k_ = 0;
  var body = '';
  if (p.type === 'num') body = '<form class="numf" id="numf" novalidate><label for="dose">Your answer in ' + p.unit + '</label><div class="row"><input id="dose" inputmode="decimal" autocomplete="off" maxlength="14"><button type="submit">Check</button></div></form>';
  else if (p.type === 'draw') { var S = D.SYRINGES[p.syr], n = Math.round(S.max / S.step); body = '<div class="syr"><b>' + S.n + '</b><div id="syrpic">' + syringeSVG(p.syr, 0) + '</div><div class="row"><button type="button" class="quiet" data-a="step" data-v="-1" aria-label="Push the plunger in one mark">−</button><input type="range" id="plunger" min="0" max="' + n + '" value="0" step="1" aria-label="Plunger" aria-valuetext="0 ' + S.unit + '"><button type="button" class="quiet" data-a="step" data-v="1" aria-label="Pull the plunger out one mark">+</button></div><div class="row"><button type="button" data-a="drew">Check the syringe</button></div></div>'; }
  else if (p.type === 'chart') body = '<form class="chartf" id="chartf" novalidate>' + p.fields.map(function (f, i) { return '<label for="c' + i + '">' + esc(f.n) + '</label><select id="c' + i + '"><option value="">Choose</option>' + mix(f.o).map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select>'; }).join('') + '<div class="row"><button type="submit">Sign the record</button></div></form>';
  else body = '<div class="opts">' + p.o.map(function (o) { return '<button type="button" data-a="ans" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  app.innerHTML = '<div class="top"><span>' + (G.k === 'full' ? 'Step ' : 'Question ') + (G.i + 1) + ' of ' + G.items.length + '</span><button type="button" class="quiet" data-a="home">Leave activity</button></div>' +
    (it.card || '') + (it.pic || '') + '<div><p class="ask" tabindex="-1" data-f>' + esc(it.ask) + '</p>' + (it.sub ? '<p>' + esc(it.sub) + '</p>' : '') + '</div><div class="panel" id="part">' + body + '<div class="res" aria-live="polite"></div></div>';
  focusHead();
}
function grade(ok, why, unsafe, head) {
  var p = G.items[G.i].part; G.done = true;
  if (p.type !== 'chart' || G.k === 'full') G.R.push({ s: p.s, ok: ok, why: p.fix || why, a: AMCA });
  if (!ok && unsafe) G.unsafe = G.unsafe || p.s + ': ' + (p.fix || why);
  var res = $('#part .res');
  res.innerHTML = fbBox(ok, head || (ok ? 'Right' : 'Not this one'), why) + '<div class="row" style="margin-top:12px"><button type="button" data-a="next">' + (G.i + 1 < G.items.length ? 'Next' : 'See your score') + '</button></div>';
  var b = $('[data-a=next]'); b.focus({ preventScroll: true }); res.scrollIntoView({ block: 'nearest' });
}
function answer(v) {
  if (G.done) return; var p = G.items[G.i].part, ok = v === p.a;
  app.querySelectorAll('[data-a=ans]').forEach(function (b) { b.disabled = true; if (b.dataset.v === p.a) b.classList.add('good'); else if (b.dataset.v === v) b.classList.add('bad'); });
  grade(ok, (!ok && p.no && p.no[v]) || p.why, p.unsafe === true || (p.unsafe || []).indexOf(v) >= 0);
}
function typed() {
  if (G.done) return; var p = G.items[G.i].part, box = $('#dose'), raw = box.value, v = parseDose(raw, p.unit);
  if (isNaN(v)) { $('#part .res').innerHTML = fbBox(false, 'Type a number', 'For example 2, 0.5 or 7.5. The answer is in ' + p.unit + '.'); box.focus(); return; }
  var ok = Math.abs(v - p.a) < 1e-6; box.disabled = true; $('#numf button').disabled = true;
  grade(ok, (ok ? '' : 'The answer is ' + plural(p.a, p.unit) + '. ') + p.why + styleNote(raw), true);
}
function setPlunger(k) {
  var p = G.items[G.i].part, S = D.SYRINGES[p.syr], r = $('#plunger'); G.k_ = Math.max(0, Math.min(+r.max, k)); r.value = G.k_;
  r.setAttribute('aria-valuetext', num(G.k_ * S.step) + ' ' + S.unit); $('#syrpic').innerHTML = syringeSVG(p.syr, G.k_);
}
function drew() {
  if (G.done) return; var p = G.items[G.i].part, S = D.SYRINGES[p.syr], got = round6(G.k_ * S.step);
  if (!G.k_) { $('#part .res').innerHTML = fbBox(false, 'The syringe is empty', 'Pull the plunger to the dose first.'); return; }
  app.querySelectorAll('.syr button,.syr input').forEach(function (b) { b.disabled = true; });
  var ok = Math.abs(got - p.a) < 1e-6; grade(ok, 'You drew ' + plural(got, S.unit) + '. ' + (ok ? '' : 'The dose is ' + plural(p.a, S.unit) + '. ') + p.why, true);
}
function signed() {
  if (G.done) return; var p = G.items[G.i].part, sel = [].slice.call(app.querySelectorAll('#chartf select'));
  var empty = sel.filter(function (s) { return !s.value; })[0];
  if (empty) { $('#part .res').innerHTML = fbBox(false, 'Not finished', 'Fill in every line before you sign.'); empty.focus(); return; }
  var bad = [];
  p.fields.forEach(function (f, i) { var ok = sel[i].value === f.o[0]; sel[i].disabled = true; sel[i].className = ok ? 'good' : 'bad'; if (!ok) bad.push(f.n + ': ' + f.o[0]); if (G.k !== 'full') G.R.push({ s: 'Charted: ' + f.n.toLowerCase(), ok: ok, why: f.n + ': ' + f.o[0] + '. ' + f.why, a: AMCA }); });
  $('#chartf button').disabled = true;
  grade(!bad.length, bad.length ? 'Should read: ' + bad.join('. ') + '.' : 'Complete and accurate.', false, bad.length ? 'The record has ' + bad.length + (bad.length > 1 ? ' mistakes' : ' mistake') : 'Right');
}

// ---- the simple activities ----
// q: [question, [right, wrong...], why]
function ask(q, extra) { return Object.assign({ ask: q[0], part: { o: same(mix(q[1])), a: q[1][0], why: q[2], fix: q[1][0] + '. ' + q[2], s: q[0] } }, extra || {}); }
function card(rows) { return '<dl class="req">' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>'; }
function startOrder() {
  start('order', mix(D.ORDERS).slice(0, 10).map(function (q) { return { card: '<p class="req">' + esc(q[1]) + '</p>', ask: q[0], part: { o: same(mix(q[2])), a: q[2][0], why: q[3], fix: q[2][0] + '. ' + q[3], s: q[0] + ' (' + q[1] + ')' } }; }));
}
function startRights() {
  // Always one clear-to-give and one allergy, so students cannot assume something is wrong.
  var clear = mix(D.CHECKS.filter(function (c) { return c.a === 'none'; })), al = mix(D.CHECKS.filter(function (c) { return c.a === 'allergy'; })), other = mix(D.CHECKS.filter(function (c) { return c.a !== 'none' && c.a !== 'allergy'; }));
  var list = mix([clear[0], al[0]].concat(other.slice(0, 6)));
  var o = same(D.RIGHTS.map(function (r) { return r; })).map(function (x) { return [x[0], x[1] + ' is wrong']; }).concat([['allergy', 'Allergy: stop and tell the provider'], ['none', 'Nothing is wrong. Give it.']]);
  start('rights', list.map(function (c) {
    var say = c.a === 'none' ? 'Nothing is wrong' : c.a === 'allergy' ? 'Allergy' : c.a;
    return { card: card([['Order', c.order], ['Label', c.label], ['Patient', c.you], ['Chart', c.chart], ['Now', c.now]]), ask: 'Before you go on, what do you find?', part: { o: o, a: c.a, why: c.why, fix: say + '. ' + c.why, s: 'Rights check: ' + c.order, unsafe: c.a === 'none' ? [] : ['none'] } };
  }));
}
function numItem(q) { return { ask: q.ask, sub: q.sub, part: { type: 'num', a: q.a, unit: q.unit, why: q.why, fix: q.sub + ' Answer: ' + plural(q.a, q.unit) + '. ' + q.why, s: q.s } }; }
function mathSet() {
  var two = function (a) { return mix(a).slice(0, 2); };
  return two(D.TABS).map(function (x) { return problem('tab', x); }).concat(two(D.LIQUIDS).map(function (x) { return problem('liquid', x); }), problem('shot', pick(D.SHOTS)), two(D.WEIGHT).map(function (x) { return problem('weight', x); }), problem('unit', pick(D.UNITS)));
}
function startMath() { start('math', mix(mathSet()).map(numItem)); }
var DRAWS = { one: [0.1, 0.3, 0.5, 0.75, 0.25], three: [0.5, 1.5, 2, 2.4, 0.8], insulin: [4, 7, 12, 18, 26], oral: [2.5, 3.75, 6, 7.5, 9] };
function drawItem(syr, a, why) { var S = D.SYRINGES[syr]; return { ask: 'Draw up ' + plural(a, S.unit) + '.', sub: 'Move the plunger until its front edge sits on the mark.', part: { type: 'draw', syr: syr, a: a, why: why || 'Read the dose at the front edge of the plunger, at eye level.', s: 'Draw up ' + plural(a, S.unit) + ' in a ' + S.n } }; }
function startSite() {
  var items = [];
  var route = pick(['ID', 'SC', 'IM']), R = D.ROUTES[route];
  items.push({ pic: anglePic(R.angle), ask: 'Which injection is this?', part: { o: ['ID', 'SC', 'IM'].map(function (k) { return [k, D.ROUTES[k].n]; }), a: route, why: R.n + ' goes in at ' + R.say + '.', s: 'Know the angle: ' + R.n } });
  var other = pick(['ID', 'SC', 'IM'].filter(function (k) { return k !== route; })), O = D.ROUTES[other];
  items.push({ ask: 'What angle do you use for ' + (other === 'IM' ? 'an intramuscular' : other === 'ID' ? 'an intradermal' : 'a subcutaneous') + ' injection?', part: { o: same(['About 10 degrees', 'About 45 degrees', 'About 90 degrees']), a: 'About ' + O.angle + ' degrees', why: O.n + ': ' + O.say + '. Usual needle: ' + O.gauge + ', ' + O.len + '.', s: 'Angle for ' + O.n } });
  mix(D.SITES).slice(0, 3).forEach(function (s) { items.push({ pic: bodyPic(), ask: 'Which letter is this site: ' + s[1] + '?', part: { o: same(['A', 'B', 'C', 'D', 'E', 'F']), a: s[0], why: s[1] + ' is ' + s[0] + '.', s: 'Find the site: ' + s[1] } }); });
  mix(D.EQUIP).slice(0, 3).forEach(function (q) { items.push(ask(q)); });
  var ks = mix(Object.keys(DRAWS)).slice(0, 2); ks.forEach(function (k) { items.push(drawItem(k, pick(DRAWS[k]))); });
  start('site', mix(items));
}
function startDrugs() {
  var classes = D.DRUGS.map(function (d) { return d[1]; }).filter(function (c, i, a) { return a.indexOf(c) === i; }), uses = D.DRUGS.map(function (d) { return d[2]; });
  var list = mix(D.DRUGS), items = [];
  list.slice(0, 4).forEach(function (d) { items.push(ask(['What class of drug is ' + d[0] + '?', [d[1]].concat(mix(classes.filter(function (c) { return c !== d[1]; })).slice(0, 3)), d[0] + ' is a ' + d[1] + '.'])); });
  // Wrong uses never share a word with the right one, so two answers cannot both be true.
  list.slice(4, 8).forEach(function (d) {
    var words = function (s) { return s.toLowerCase().match(/pressure|heart|pain|diabetes|asthma|swelling|kidney|seizure|cholesterol|thyroid|reflux|depression|fever/g) || []; }, mineW = words(d[2]), wrong = [];
    mix(uses).forEach(function (u) { if (wrong.length < 3 && wrong.indexOf(u) < 0 && !words(u).some(function (w) { return mineW.indexOf(w) >= 0; })) wrong.push(u); });
    items.push(ask(['What is ' + d[0] + ' used for?', [d[2]].concat(wrong), d[0] + ' (' + d[1] + ') is used for: ' + d[2].toLowerCase() + '.']));
  });
  mix(D.SAFETY_DRUGS).slice(0, 2).forEach(function (q) { items.push(ask(q)); });
  start('drugs', mix(items));
}
function startSafe() { start('safe', mix(D.SAFE).slice(0, 8).map(function (q) { return ask(q); })); }

// ---- full case and charting ----
var ROUTE_TXT = { PO: 'By mouth (PO)', IM: 'Intramuscular (IM)', SC: 'Subcutaneous (subcut)', ID: 'Intradermal (ID)' };
// Per case: two wrong readings of the order, then three ways to chart the dose (right first).
var EXTRA = {
  ibu: { mean: ['600 mg into a muscle, one dose now', '600 mg by mouth every day'], dose: ['600 mg (3 tablets)', '200 mg (1 tablet)', '3 mg'] },
  apap: { mean: ['15 mg total by mouth, one dose now', '15 mg for each pound by mouth, one dose now'], dose: ['240 mg (7.5 mL)', '15 mg (7.5 mL)', '240 mL'] },
  tdap: { mean: ['0.5 mL under the skin, one dose today', '5 mL into a muscle, one dose today'], dose: ['0.5 mL', '5 mL', '0.5 mg'] },
  infant: { mean: ['0.5 mL into the skin, one dose today', '0.5 mL by mouth, one dose today'], dose: ['0.5 mL', '5 mL', '0.5 mg'] },
  dex: { mean: ['8 mL into a muscle, one dose now', '8 mg into the skin, one dose now'], dose: ['8 mg (2 mL)', '2 mg (8 mL)', '8 mL'] },
  mmr: { mean: ['0.5 mL into a muscle, one dose today', '5 mL under the skin, one dose today'], dose: ['0.5 mL', '5 mL', '0.5 mg'] },
  ins: { mean: ['6 mL under the skin after lunch', '6 units into a muscle, before lunch'], dose: ['6 units', '6 mL', '0.6 units'] },
  ppd: { mean: ['0.1 mL into a muscle, one test today', '1 mL into the skin, one test today'], dose: ['0.1 mL', '1 mL', '0.1 units'] }
};
var LOTS = { ibu: 'IB4471', apap: 'AC9027', tdap: 'TD5580', infant: 'DP2216', dex: 'DX7734', mmr: 'MR3092', ins: 'RI6615', ppd: 'PD1408' };
function labelText(l) { return l[0] + ', ' + l[1] + ', expires ' + l[2]; }
function event(c) { return { lot: LOTS[c.id], exp: c.labels[0][2], maker: pick(['Northfield Labs', 'Harbor Pharma', 'Cedar Biologics']), time: pick(['9:20 AM', '10:15 AM', '11:05 AM', '1:40 PM']) }; }
function chartFields(c, e) {
  var routes = Object.keys(ROUTE_TXT).filter(function (k) { return k !== c.route; }).slice(0, 2).map(function (k) { return ROUTE_TXT[k]; });
  var f = [
    { n: 'Medicine', o: [c.drug].concat(c.labels.slice(1).map(function (l) { return l[0]; }).filter(function (x) { return x !== c.drug; }).slice(0, 2)), why: 'Chart the exact name from the vial or package.' },
    { n: 'Dose given', o: EXTRA[c.id].dose, why: 'Include the unit.' },
    { n: 'Route', o: [ROUTE_TXT[c.route]].concat(routes), why: 'Chart the route you used.' }];
  if (c.site) f.push({ n: 'Site', o: ['Left ' + c.site.toLowerCase(), c.site, mix(D.SITES.filter(function (s) { return s[1] !== c.site; }))[0][1]], why: 'Say which side and which site, so the next person can rotate or check it.' });
  f.push({ n: 'Time', o: [e.time + ', when it was given', '8:00 AM, when the visit started', 'End of the day, with the other charting'], why: 'Chart the real time, right after giving it.' },
    { n: 'Lot number', o: [e.lot, e.lot.split('').reverse().join(''), 'Not needed'], why: 'A recall is traced by lot number.' },
    { n: 'Expiration date', o: [e.exp, '03/2025', 'Not needed'], why: 'Copy it from the package you used.' },
    { n: 'Manufacturer', o: [e.maker, 'Dr. Patel', 'Not needed'], why: 'The maker is part of the record.' },
    { n: 'Ordered by', o: ['Dr. Patel', 'The medical assistant', 'The patient'], why: 'Only a licensed provider orders medication.' },
    { n: 'Patient response', o: [c.say, 'Fine, probably', 'Nothing to chart'], why: 'Chart what you saw and what you told them.' });
  return f;
}
function happened(c, e) {
  return card([['Patient', c.name + ', born ' + c.dob], ['You gave', EXTRA[c.id].dose[0] + ' of ' + c.drug + (c.site ? ', left ' + c.site.toLowerCase() : '') + ', ' + ROUTE_TXT[c.route].toLowerCase()], ['Time given', e.time], ['Package', 'Lot ' + e.lot + ', expires ' + e.exp + ', made by ' + e.maker], ['Ordered by', 'Dr. Patel'], ['Afterward', c.say]]);
}
function startChart() {
  var c = pick(D.CASES), e = event(c);
  var items = [{ card: happened(c, e), ask: 'Complete the medication record.', part: { type: 'chart', fields: chartFields(c, e), s: 'Medication record' } }];
  mix(D.CHARTQ).slice(0, 3).forEach(function (q) { items.push(ask(q)); });
  start('chart', items);
}
var lastCase = '';
function fullItems(c) {
  var e = event(c), out = [], kid = /month|^[0-9] years/.test(c.age), inj = c.route !== 'PO';
  var head = card([['Patient', c.name + ', born ' + c.dob + ', ' + c.age + (c.weight ? ', ' + c.weight : '')], ['Reason', c.dx], ['Allergies', c.allergy], ['Order from Dr. Patel', c.order]]);
  // add(score line, question, [right, wrong...], why, unsafe)
  function add(s, q, o, why, unsafe, extra) { out.push(Object.assign({ card: head, ask: q, part: { o: same(mix(o)), a: o[0], why: why, s: s, unsafe: unsafe ? true : [] } }, extra || {})); }
  add('Read the order', 'What does the order tell you to do?', [c.mean].concat(EXTRA[c.id].mean), c.order + ' means ' + c.mean + '.', true);
  add('Right patient', 'How do you make sure you have the right patient?', [kid ? 'Ask the parent for the child\'s full name and date of birth, and match both to the order' : 'Ask them to say their full name and date of birth, and match both to the order', 'Ask, "Are you ' + c.name + '?"', 'Check the room number on the schedule'], 'Use two identifiers, and let them say it.', true);
  add('Checked allergies', 'What about allergies?', ['Ask out loud about drug and food allergies, and compare with the chart', 'Trust the chart and do not ask', 'Ask only if the medicine is an antibiotic'], 'Ask before every dose. Charts can be out of date.', true);
  add('Right reason', 'Why is this patient getting it?', [cap(c.reason)].concat(mix(D.CASES.filter(function (x) { return x.id !== c.id; })).slice(0, 2).map(function (x) { return cap(x.reason); })), 'It fits the reason for the visit: ' + c.dx.toLowerCase() + '.', false);
  var no = {}; c.labels.slice(1).forEach(function (l) { no[labelText(l)] = 'Not that one: it is ' + l[3] + '.'; });
  add('Right medication', 'Which one do you take from the cabinet?', c.labels.map(labelText), 'Name, strength and expiration date all check out. Read the label 3 times: when you take it, when you prepare it and before you give it.', true);
  out[out.length - 1].part.no = no; out[out.length - 1].part.fix = labelText(c.labels[0]);
  var sub = 'Label: ' + labelText(c.labels[0]) + '.';
  out.push({ card: head, ask: c.calc.q, sub: sub, part: { type: 'num', a: c.calc.a, unit: c.calc.unit, why: c.calc.work, s: 'Right dose: the math' } });
  if (inj) add('Picked the syringe and needle', 'Which equipment do you use?', c.equip, c.equip[0] + '. ' + D.ROUTES[c.route].n + ' usually takes ' + D.ROUTES[c.route].gauge + ', ' + D.ROUTES[c.route].len + '.', false);
  if (c.draw) { var d = drawItem(c.draw[0], c.draw[1], c.draw[0] === 'oral' ? 'Use an oral syringe, never a kitchen spoon.' : 'Check it against the order before you leave the counter.'); d.card = head; d.ask = 'Draw up your dose.'; d.part.s = 'Right dose: drawn up'; out.push(d); }
  if (c.second) add('Second check for a high-alert drug', 'It is drawn up. What next?', ['Have a second qualified person check the order, vial and syringe', 'Go straight in, since you checked it yourself', 'Ask the patient if it looks right'], 'Insulin is high-alert.', true);
  if (c.vaccine) add('Gave the vaccine information first', 'What happens before the shot?', ['Give the Vaccine Information Statement, answer questions, screen for reasons not to vaccinate and get consent', 'Give the shot, then hand over the information', 'Nothing, if they have had vaccines before'], 'The VIS comes first. Questions you cannot answer go to the provider.', true);
  if (c.site) add('Right site', 'Where do you give it?', [c.site].concat(mix(D.SITES.map(function (s) { return s[1]; }).filter(function (s) { return s !== c.site && !(c.route === 'IM' && kid === false && /Vastus|Ventro|Deltoid/.test(s)) && !(c.route === 'SC' && /Abdomen|Back or side|Vastus/.test(s)) && !(c.route === 'IM' && kid && /Vastus/.test(s)); })).slice(0, 3)), c.route === 'ID' ? 'The inner forearm is easy to see and read.' : c.route === 'SC' ? 'There is a fat layer there for a subcutaneous shot.' : kid ? 'Under age 3, use the thigh muscle.' : c.site === 'Deltoid' ? 'A small adult dose goes in the deltoid.' : 'A larger volume goes in a large muscle, and this site is away from major nerves.', true, { pic: bodyPic() });
  if (inj) add('Right angle', 'At what angle does the needle go in?', ['About ' + D.ROUTES[c.route].angle + ' degrees'].concat([10, 45, 90].filter(function (a) { return a !== D.ROUTES[c.route].angle; }).map(function (a) { return 'About ' + a + ' degrees'; })), D.ROUTES[c.route].say + '.', false);
  var tech = c.route === 'PO' ? (kid ? ['Squirt it slowly into the side of the mouth, a little at a time', 'Squirt it all quickly to the back of the throat', 'Mix it into a full bottle of milk', 'Slow and to the side lowers the risk of choking.'] : ['Watch them swallow it, with water', 'Leave the cup on the counter for later', 'Put the tablets in their hand to take at home', 'Stay until it is swallowed.']) :
    c.route === 'ID' ? ['Pull the skin tight, bevel up, inject slowly until a small wheal forms, and do not rub', 'Pinch up the fat, inject quickly, then massage', 'Push deep so no bump shows', 'The wheal shows the medicine is in the skin.'] :
    c.route === 'SC' ? ['Pinch up the tissue, insert the needle quickly, then inject slowly', 'Stretch the skin and push to the muscle', 'Inject while still cleaning the wet skin', 'Pinching lifts the fat away from the muscle.'] :
    c.vaccine ? ['Insert with a quick dart-like motion, inject, remove at the same angle and turn on the safety device', 'Insert slowly, then change the angle while injecting', 'Recap the needle before setting it down', 'Quick in, steady, and out at the same angle.'] :
    ['Pull back on the plunger to check for blood, then inject slowly', 'Inject as fast as possible without checking', 'If you see blood, inject anyway', 'The study guide has you check for blood on IM shots. If you see it, start over with a new syringe and site.'];
  add('Gave it correctly', 'How do you give it?', tech.slice(0, 3), tech[3], true);
  add('Finished safely', inj ? 'The needle is out. What now?' : 'The dose is down. What now?', inj ? [(c.vaccine ? 'Sharps container, gloves off, wash hands, and watch them for 15 minutes' : 'Sharps container, gloves off, wash hands, and watch them for a reaction'), 'Recap the needle and drop it in the trash', 'Send them out right away'] : ['Wash your hands and watch for a reaction before they leave', 'Send them out right away', 'Put the leftover medicine back in the bottle'], inj ? 'Used needles go straight into sharps. Reactions can start fast.' : 'Reactions can start fast, and poured medicine never goes back.', true);
  out.push({ card: head + happened(c, e), ask: 'Chart it.', part: { type: 'chart', fields: chartFields(c, e), s: 'Right documentation' } });
  return out;
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function startFull() {
  var c = pick(D.CASES.filter(function (x) { return x.id !== lastCase; })); lastCase = c.id;
  start('full', fullItems(c)); G.caseId = c.id;
}

// ---- events ----
var START = { full: startFull, order: startOrder, rights: startRights, math: startMath, site: startSite, drugs: startDrugs, safe: startSafe, chart: startChart };
app.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a, v = b.dataset.v;
  if (a === 'home') { home(); focusHead(); } else if (a === 'guide') guide(); else if (a === 'play') { START[v](); focusHead(); }
  else if (!G) return; else if (a === 'ans') answer(v); else if (a === 'next') { G.i++; nextItem(); }
  else if (a === 'step') setPlunger(G.k_ + +v); else if (a === 'drew') drew();
});
app.addEventListener('input', function (e) { if (G && e.target.id === 'plunger') setPlunger(+e.target.value); });
app.addEventListener('submit', function (e) { e.preventDefault(); if (!G) return; if (e.target.id === 'numf') typed(); else signed(); });
ACCT.onChange(function () { if (!G && $('.games')) home(); });
// For test.js.
window.MEDLAB = { problem: problem, parseDose: parseDose, styleNote: styleNote, current: function () { return G && G.items[G.i] && G.items[G.i].part; } };
home();
})();
