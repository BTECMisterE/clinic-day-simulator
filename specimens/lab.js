// Specimen testing lab: five test stations, two quizzes and a lab guide. Facts live in data.js.
// Saved on this device only: best scores. When the student is signed in, account.js saves each finished round
// and game/game.js adds XP. The first answer to each step is the one that counts.
(function () {
'use strict';
var D = window.SPEC, app = document.getElementById('app'), KEY = 'clinicday1_spec', G = null, timers = [];
var QUIZ = { read: { n: 'Read the result', d: 'Cassettes, meter screens, stool cards and dipstick pads. Say what each one shows.', len: '10 results' }, collect: { n: 'Collect and label', d: 'Patient instructions, labels, storage and drug screen rules.', len: '8 questions' } };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function $(s) { return app.querySelector(s); }
function meta(k) { return D.STATIONS[k] || QUIZ[k]; }

// ---- saved data. mem keeps the page working when the browser blocks storage. ----
var mem = null;
function load() { if (mem) return mem; var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!d || typeof d !== 'object') d = {}; if (!d.p || typeof d.p !== 'object') d.p = {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { mem = d; } }
function mine(d) { var k = ACCT.id() || 'guest', p = d.p[k]; if (!p || typeof p !== 'object') p = d.p[k] = {}; return p; }
function hud() { var n = ACCT.id(); if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 }); }
function stopAll() { timers.forEach(clearInterval); timers = []; }
function focusHead() { var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); if (scrollY > 80) scrollTo(0, 0); }

// ---- pictures ----
function svg(w, h, label, body) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '">' + body + '</svg>'; }
function text(x, y, s, size, extra) { return '<text x="' + x + '" y="' + y + '" font-family="Arial,sans-serif" font-size="' + (size || 14) + '" font-weight="700" text-anchor="middle" fill="#17171a" ' + (extra || '') + '>' + s + '</text>'; }
function cassette(kind, res) {
  var marks = kind === 'flu' ? ['C', 'B', 'A'] : ['C', 'T'], on = { C: res !== 'bad', T: res === 'pos', A: res === 'a', B: res === 'b' };
  if (res === 'bad') on.T = on.A = Math.random() < 0.5;   // an invalid test can still show a test line
  var faint = res === 'pos' && Math.random() < 0.4;
  var body = '<rect x="4" y="4" width="252" height="112" rx="16" fill="#f1f1f3" stroke="#6b6b72" stroke-width="2"/><rect x="28" y="34" width="132" height="52" rx="6" fill="#fff" stroke="#8b9098"/><circle cx="212" cy="60" r="22" fill="#fff" stroke="#8b9098" stroke-width="2"/><circle cx="212" cy="60" r="10" fill="#e5cfd3"/>' + text(212, 102, 'S', 13);
  marks.forEach(function (m, i) { var x = kind === 'flu' ? 58 + i * 36 : 70 + i * 52; body += text(x, 28, m, 14) + (on[m] ? '<rect x="' + (x - 3) + '" y="38" width="6" height="44" fill="#a8243f" opacity="' + (faint && m !== 'C' ? 0.35 : 1) + '"/>' : ''); });
  var seen = marks.filter(function (m) { return on[m]; });
  return svg(260, 120, 'Test cassette. ' + (seen.length ? 'Lines at ' + seen.join(' and ') + (faint ? ', the T line faint' : '') : 'No lines') + '.', body);
}
function meter(v) { return svg(220, 130, 'Glucose meter reading ' + v + ' milligrams per deciliter', '<rect x="20" y="4" width="180" height="122" rx="18" fill="#2b2d33"/><rect x="40" y="22" width="140" height="76" rx="6" fill="#cfe0c3"/>' + text(110, 74, v, 42) + text(110, 90, 'mg/dL', 12) + '<circle cx="110" cy="112" r="7" fill="#8b9098"/>'); }
function card(res) {
  var box = function (x) { return '<rect x="' + x + '" y="30" width="80" height="62" fill="#f6efdc" stroke="#6b6b72"/>' + (res === 'pos' ? '<ellipse cx="' + (x + 40) + '" cy="61" rx="32" ry="20" fill="#2c6fb7" opacity=".75"/>' : '') + '<ellipse cx="' + (x + 40) + '" cy="61" rx="23" ry="13" fill="#9a7a4a"/>'; };
  return svg(260, 116, 'Back of a stool test card. ' + (res === 'pos' ? 'A blue ring shows around the smears.' : 'The paper around both smears has no blue.'), '<rect x="4" y="4" width="252" height="108" rx="8" fill="#e3c98f" stroke="#6b6b72" stroke-width="2"/>' + box(34) + box(146) + text(74, 22, 'A') + text(186, 22, 'B'));
}
function padOne(i, hi) { var P = D.PADS[i], a = P[2 + hi]; return '<span class="pad" style="background:' + a[1] + ';width:64px;height:64px;margin:0 0 10px" role="img" aria-label="Test pad colored like ' + esc(a[0]) + ' on the chart"></span>' + chartKey([i]); }
function chartKey(rows) {
  return '<div class="chart" aria-label="Color chart from the strip bottle">' + rows.map(function (i) { var P = D.PADS[i]; return '<div><b>' + P[0] + ' (' + (P[1] === 120 ? '2 min' : P[1] + ' s') + ')</b>' + [P[2], P[3]].map(function (a, j) { return '<span><i style="background:' + a[1] + '"></i>' + a[0] + (j || /normal/.test(a[0]) ? '' : ' (normal)') + '</span>'; }).join('') + '</div>'; }).join('') + '</div>';
}
function throatPic() {
  var s = [['tl', 118, 118, 'left tonsil'], ['back', 180, 100, 'back of the throat'], ['tr', 242, 118, 'right tonsil'], ['roof', 180, 44, 'roof of the mouth'], ['cl', 50, 135, 'left cheek'], ['cr', 310, 135, 'right cheek'], ['tongue', 180, 182, 'tongue'], ['teeth', 180, 232, 'lower teeth']];
  var body = '<ellipse cx="180" cy="130" rx="170" ry="122" fill="#c4616b"/><ellipse cx="180" cy="128" rx="146" ry="104" fill="#7e2330"/><path d="M70 70Q180 0 290 70Q240 62 205 72Q190 75 180 100Q170 75 155 72Q120 62 70 70" fill="#e59aa0"/><ellipse cx="180" cy="102" rx="52" ry="36" fill="#a63d4a"/><ellipse cx="118" cy="118" rx="20" ry="32" fill="#d9737c"/><ellipse cx="242" cy="118" rx="20" ry="32" fill="#d9737c"/><path d="M88 216Q90 138 180 146Q270 138 272 216Q180 250 88 216" fill="#e58089"/><g fill="#fdfbf4" stroke="#8b9098">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<rect x="' + (100 + i * 20) + '" y="' + (222 + (i < 2 || i > 5 ? -7 : 0)) + '" width="18" height="20" rx="4"/>'; }).join('') + '</g>';
  return { w: 360, h: 260, label: 'Open mouth', body: body, spots: s, good: ['tl', 'back', 'tr'] };
}
function handPic() {
  var f = [['little', 66, 70, 'little finger'], ['ring', 126, 34, 'ring finger'], ['middle', 188, 22, 'middle finger'], ['index', 250, 40, 'index finger']], body = '<g fill="#dba884" stroke="#8a5a3c" stroke-width="2">';
  f.forEach(function (x) { body += '<rect x="' + (x[1] - 24) + '" y="' + (x[2] - 16) + '" width="48" height="' + (186 - x[2]) + '" rx="24"/>'; });
  body += '<rect x="42" y="140" width="236" height="120" rx="46"/><rect x="262" y="166" width="94" height="48" rx="24" transform="rotate(-28 262 190)"/></g>';
  var s = [];
  f.forEach(function (x) { s.push([x[0] + '-mid', x[1], x[2] + 4, 'center of the ' + x[3] + ' tip'], [x[0] + '-side', x[1] + (x[0] === 'little' || x[0] === 'ring' ? -19 : 19), x[2] + 16, 'side of the ' + x[3] + ' tip']); });
  s.push(['thumb', 336, 138, 'thumb tip']);
  return { w: 360, h: 265, label: 'Palm of the left hand', body: body, spots: s, good: ['ring-side', 'middle-side'], r: 13 };
}
function tapPic(p) {
  return '<svg viewBox="0 0 ' + p.w + ' ' + p.h + '" role="group" aria-label="' + p.label + '">' + p.body + p.spots.map(function (s) { return '<g class="spot" role="button" tabindex="0" data-a="spot" data-v="' + s[0] + '" aria-label="' + s[3] + '"><title>' + s[3] + '</title><circle cx="' + s[1] + '" cy="' + s[2] + '" r="' + (p.r || 19) + '"/></g>'; }).join('') + '</svg>';
}

// ---- start screen ----
function home() {
  stopAll(); G = null; var d = load(), p = mine(d), n = ACCT.id();
  var tile = function (k) { var g = meta(k), b = p[k]; return '<section class="game">' + art(k) + '<h3>' + g.n + '</h3><p>' + g.d + '</p><p class="best">' + (g.len || 'One patient, start to chart') + (b ? '. Your best: ' + b[0] + ' of ' + b[1] : '') + '</p><button type="button" data-a="play" data-v="' + k + '">' + (D.STATIONS[k] ? 'Start ' + g.n.toLowerCase() : 'Start practice') + '</button></section>'; };
  app.innerHTML = '<div><h1 tabindex="-1" data-f>Specimen testing lab</h1><p>Run the waived tests a medical assistant runs: check the patient, check the kit, collect, time it, read it and report it.</p></div>' +
    '<div data-acct></div><div class="row"><label><input type="checkbox" id="ut"' + (d.untimed ? ' checked' : '') + '> No clocks</label>' + (n ? '<span class="small">Your first finished round of each activity each day earns XP.</span>' : '') + '</div>' +
    '<div class="folds">' + NAV.fold('specimens', 'stations', 'Test stations', 'Run one test from start to chart', '<div class="games">' + Object.keys(D.STATIONS).map(tile).join('') + '</div>') +
    NAV.fold('specimens', 'quick', 'Quick practice', 'Read results, collect and label', '<div class="games">' + Object.keys(QUIZ).map(tile).join('') + '</div>') + '</div>' +
    '<div><button type="button" class="quiet" data-a="guide">Open the lab guide</button></div>' +
    '<p class="small">Kits differ. Follow the insert that comes with the kit and your office policy. Practice here does not replace supervised testing. Every patient is made up. Blood draws are in the <a href="../phlebotomy/">Phlebotomy lab</a>.</p>';
  ACCT.paint(); hud();
}
function art(k) {
  if (k === 'urine') return svg(204, 100, '', D.PADS.map(function (P, i) { return '<rect x="' + (10 + i * 18) + '" y="38" width="15" height="24" fill="' + P[3][1] + '" stroke="#17171a"/>'; }).join(''));
  if (k === 'strep') return cassette('strep', 'pos'); if (k === 'flu') return cassette('flu', 'a'); if (k === 'glucose') return meter(92); if (k === 'stool') return card('pos');
  if (k === 'read') return cassette('strep', 'neg');
  return svg(204, 100, '', '<path d="M70 24h64l-8 70H78z" fill="#fff" stroke="#6b6b72" stroke-width="2"/><path d="M75 62h54l-4 30H79z" fill="#f2d25a"/><rect x="66" y="10" width="72" height="16" rx="4" fill="#a3161d"/><rect x="82" y="40" width="40" height="18" fill="#fff" stroke="#17171a"/><path d="M87 46h30M87 52h22" stroke="#17171a"/>');
}

// ---- playing a station or quiz: a list of steps ----
function start(k) {
  var st = D.STATIONS[k], c = st ? st.make() : null, steps = c ? c.steps : k === 'read' ? read10() : mix(D.COLLECT).slice(0, 8);
  G = { k: k, c: c, steps: steps, i: 0, R: [] }; step();
}
function read10() { var out = [], seen = {}, i; for (i = 0; out.length < 10 && i < 300; i++) { var q = D.readQ(); if (!seen[q.s]) { seen[q.s] = 1; out.push(q); } } return out; }
function picture(s) {
  var h = s.cass ? cassette(s.cass[0], s.cass[1]) : s.meter != null ? meter(s.meter) : s.card ? card(s.card) : s.one ? padOne(s.one[0], s.one[1]) : '';
  return h ? '<div class="pic">' + h + '</div>' : '';
}
function choices(list) { return '<div class="opts">' + mix(list).map(function (o) { return '<button type="button" data-a="ans" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>'; }
function step() {
  stopAll(); var s = G.steps[G.i]; G.done = false; G.sel = [];
  var body = '', q = s.q;
  if (s.t === 'c') body = picture(s) + choices(s.o);
  else if (s.t === 'tap') { G.pic = s.pic === 'throat' ? throatPic() : handPic(); body = '<div class="pic">' + tapPic(G.pic) + '</div>'; }
  else if (s.t === 'time') {
    if (load().untimed) { q = s.q + ' When is the right time?'; body = choices(s.o); }
    else body = '<div class="pic"><div class="clock" id="clk">0:00</div><p class="small">The clock runs fast here. Press the button when it is time.</p></div><div><button type="button" data-a="now">It is time</button></div>';
  } else if (s.t === 'strip') {
    q = 'Match the strip to the chart. Tap every pad that is NOT normal, then check.';
    body = '<div class="strip">' + D.PADS.map(function (P, i) { var hi = s.bad.indexOf(i) >= 0 ? 1 : 0; return '<button type="button" data-a="pad" data-v="' + i + '" aria-pressed="false"><span class="pad" style="background:' + P[2 + hi][1] + '"></span>' + P[0] + '<span class="val" hidden>' + P[2 + hi][0] + '</span></button>'; }).join('') + '</div>' +
      chartKey(D.PADS.map(function (_, i) { return i; })) + '<div class="row"><button type="button" data-a="check">Check the strip</button><button type="button" class="quiet" data-a="words">Show colors as words</button></div>';
  }
  app.innerHTML = '<div class="top"><span>' + meta(G.k).n + '. Step ' + (G.i + 1) + ' of ' + G.steps.length + '</span><button type="button" class="quiet" data-a="home">Leave</button></div>' +
    (G.c ? '<div class="req"><b>' + esc(G.c.name) + '</b>Order: ' + esc(G.c.order) + '</div>' : '') +
    '<p class="ask" tabindex="-1" data-f>' + esc(q) + '</p>' + body + '<div id="fb" aria-live="polite"></div>';
  focusHead();
  if (s.t === 'time' && !load().untimed) {
    var t0 = Date.now(), clk = $('#clk');
    timers.push(setInterval(function () { var t = G.secs = Math.floor((Date.now() - t0) / 1000 * s.speed); clk.textContent = Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); if (t > s.to) answer(false, 'Too late. '); }, 50));
    G.secs = 0;
  }
}
// Records the first answer to a step and shows why.
function answer(ok, lead) {
  if (G.done) return; G.done = true; stopAll(); var s = G.steps[G.i];
  var right = s.t === 'c' ? s.o[0] : s.t === 'time' ? s.o[0] : s.t === 'strip' ? (s.bad.length ? s.bad.map(function (i) { return D.PADS[i][0] + ' ' + D.PADS[i][3][0]; }).join(', ') : 'every pad is normal') : '';
  G.R.push({ s: s.s, ok: ok, why: (right ? 'Answer: ' + right + '. ' : '') + s.why, a: s.a || '3.03' });
  app.querySelectorAll('[data-a=ans],[data-a=pad],[data-a=now],[data-a=check]').forEach(function (b) { b.disabled = true; });
  $('#fb').innerHTML = '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + (ok ? 'Right' : (lead || '') + 'Not the best choice') + '</b>' + (ok || !right ? '' : 'Best: ' + esc(right) + '. ') + 'Why: ' + esc(s.why) + (s.note ? '<p><b>Next:</b> ' + esc(s.note) + '</p>' : '') + '</div>' +
    '<div class="row" style="margin-top:12px"><button type="button" data-a="next">' + (G.i + 1 < G.steps.length ? 'Next' : 'See your score') + '</button></div>';
  var n = $('[data-a=next]'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
}
function choose(b) {
  var s = G.steps[G.i], v = b.dataset.v, right = s.o[0]; if (G.done) return;
  app.querySelectorAll('[data-a=ans]').forEach(function (x) { if (x.dataset.v === right) x.classList.add('good'); else if (x === b) x.classList.add('bad'); });
  answer(v === right);
}
function tapSpot(el) {
  if (G.done) return; var s = G.steps[G.i], v = el.getAttribute('data-v'), P = G.pic, good = P.good.indexOf(v) >= 0;
  el.classList.add(good ? 'done' : 'no');
  if (good && !s.one) { if (G.sel.indexOf(v) < 0) G.sel.push(v); if (G.sel.length < P.good.length) { $('#fb').innerHTML = '<div class="fb y">Good. ' + (P.good.length - G.sel.length) + ' more to swab.</div>'; return; } }
  if (!good) P.good.forEach(function (g) { $('.spot[data-v="' + g + '"]').classList.add('done'); });
  answer(good);
}
function checkStrip() {
  var bad = G.steps[G.i].bad, ok = G.sel.length === bad.length && bad.every(function (i) { return G.sel.indexOf(i) >= 0; });
  app.querySelectorAll('[data-a=pad]').forEach(function (b) { var i = +b.dataset.v; if (bad.indexOf(i) >= 0) b.classList.add('good'); else if (G.sel.indexOf(i) >= 0) b.classList.add('bad'); });
  answer(ok);
}

// ---- score ----
function finish() {
  stopAll(); var k = G.k, R = G.R, d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p[k], best = !b || right / R.length > b[0] / b[1];
  if (best) p[k] = [right, R.length]; store(d);
  var n = ACCT.id();
  if (n) ACCT.round('Specimens: ' + meta(k).n, R);
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per activity and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'spec-' + day, i: k, mode: 'practice' }, { k: D.STATIONS[k] ? 'sk' : 'spec' }, R);
    if (D.STATIONS[k] && right === R.length) CDG.award(n, 'specimen');
  }
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + meta(k).n + '</h1></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' +
    (right === R.length ? 'Every step right.' : right >= R.length * 0.8 ? 'Strong work. Fix the ones below and go again.' : 'Read the notes below, check the lab guide and try again.') + (best && b ? ' New best score.' : '') + '</p></div>' +
    '<ul class="score">' + R.map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">Play again</button><button type="button" class="quiet" data-a="guide">Lab guide</button><button type="button" class="quiet" data-a="home">All activities</button></div>';
  G = null; hud(); focusHead();
}

// ---- lab guide ----
function guide() {
  stopAll(); G = null; var li = function (a) { return a.map(function (x) { return '<li>' + x + '</li>'; }).join(''); };
  app.innerHTML = '<div class="top"><h1 tabindex="-1" data-f>Lab guide</h1><button type="button" class="quiet" data-a="home">All activities</button></div>' +
    '<div class="cols"><section><h2>Every test</h2><ol>' + li(['Check the order', 'Two identifiers', 'Ask if they followed the instructions', 'Check the expiration date', 'Run quality control', 'Wash hands, put on gloves', 'Collect and label', 'Time it by the insert', 'Chart it and tell the provider']) + '</ol></section>' +
    '<section><h2>Read times in this lab</h2><ul>' + li(['Dipstick: 30 seconds to 2 minutes, by pad', 'Rapid strep: 5 minutes', 'Rapid flu: 10 minutes', 'Urine pregnancy: 3 minutes', 'Stool card: wait 3 to 5 minutes, develop, read within 60 seconds']) + '</ul></section>' +
    '<section><h2>Glucose, mg/dL</h2><ul>' + li(['Fasting normal: 77 to 99', 'Fasting means 8 to 12 hours without food', 'Over 400 is critical', 'A low reading is urgent too']) + '</ul></section>' +
    '<section><h2>Before you collect</h2><ul>' + li(['Stool card: no red meat or large vitamin C doses for 3 days. Ask about ibuprofen and similar drugs', 'Urine: test within an hour or refrigerate', 'Capillary: side of the middle or ring finger, wipe the first drop, do not squeeze']) + '</ul></section></div>' +
    '<h2>Urine strip color chart</h2>' + chartKey(D.PADS.map(function (_, i) { return i; })) + '<p class="small">Colors are simplified for practice. Use the chart on your own bottle.</p>';
  focusHead();
}

app.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.getAttribute('data-a'), v = b.getAttribute('data-v');
  if (a === 'play') return start(v);
  if (a === 'home') return home();
  if (a === 'guide') return guide();
  if (!G) return;
  if (a === 'ans') return choose(b);
  if (a === 'spot') return tapSpot(b);
  if (a === 'now') { var s = G.steps[G.i], early = G.secs < s.from; return answer(!early && G.secs <= s.to, early ? 'Too early. ' : ''); }
  if (a === 'pad') { if (G.done) return; var i = +v, at = G.sel.indexOf(i); if (at < 0) G.sel.push(i); else G.sel.splice(at, 1); return b.setAttribute('aria-pressed', at < 0); }
  if (a === 'words') { app.querySelectorAll('.val').forEach(function (x) { x.hidden = false; }); return; }
  if (a === 'check') return checkStrip();
  if (a === 'next') { G.i++; return G.i < G.steps.length ? step() : finish(); }
});
app.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('spot')) { e.preventDefault(); tapSpot(e.target); } });
app.addEventListener('change', function (e) { if (e.target.id === 'ut') { var d = load(); d.untimed = e.target.checked; store(d); } });
ACCT.onChange(function () { if (!G && $('[data-acct]')) home(); });
home();
})();
