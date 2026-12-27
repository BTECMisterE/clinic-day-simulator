// Respiratory lab: five stations, two quizzes and a lab guide. Facts live in data.js.
// Saved on this device only: best scores. When the student is signed in, account.js saves each finished round
// and game/game.js adds XP. The first answer to each step is the one that counts.
(function () {
'use strict';
var D = window.RESP, app = document.getElementById('app'), KEY = 'clinicday1_resp', G = null, timers = [];
var QUIZ = { read: { n: 'Read the result', d: 'Spirometry curves, peak flow meters, asthma zones and oximeter screens.', len: '10 results' }, know: { n: 'Know the facts', d: 'Hold times, lung volumes, nebulizer types, inhalers and home care.', len: '8 questions' } };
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
// A peak flow meter lying on its side, 60 to 700 L/min. Small lines are 20 apart.
var MIN = 60, MAX = 700;
function px(v) { return 40 + (v - MIN) / (MAX - MIN) * 380; }
function flow(v) {
  var b = '<rect x="2" y="34" width="24" height="44" rx="6" fill="#c9cbd0" stroke="#6b6b72" stroke-width="2"/><rect x="22" y="12" width="416" height="88" rx="14" fill="#f1f1f3" stroke="#6b6b72" stroke-width="2"/><rect x="' + px(MIN) + '" y="72" width="380" height="10" rx="5" fill="#8b9098"/>';
  for (var t = MIN; t <= MAX; t += 20) { var big = t % 100 === 0; b += '<path d="M' + px(t) + ' 66v' + (big ? -18 : -9) + '" stroke="#17171a" stroke-width="' + (big ? 2.4 : 1.2) + '"/>' + (big ? text(px(t), 40, t, 15) : ''); }
  return svg(442, 106, 'Peak flow meter. The marker is at ' + v + '.', b + '<g id="mk" transform="translate(' + px(v) + ' 0)"><path d="M0 64l7 12v14h-14V76z" fill="#c4202a" stroke="#5e0c10"/></g>');
}
// Volume against time for one blow. fvc: the height of the flat top, in liters.
function vol(kind, t, fvc) {
  var g = function (x) { return x <= 0 ? 0 : fvc * (1 - Math.exp(-x / 0.8)); };
  if (kind === 'slow') return fvc / (1 + Math.exp(-(t - 2.2) / 0.45)) - fvc / (1 + Math.exp(2.2 / 0.45));
  if (kind === 'cough') { var cut = [[0.3, 0.6], [0.95, 1.3]], u = t; cut.forEach(function (x) { u -= Math.max(0, Math.min(t, x[1]) - x[0]); }); return g(u); }
  if (kind === 'leak') return g(t) - Math.max(0, t - 2.3) * fvc * 0.09;
  return g(t);
}
function curve(kind, fvc, label) {
  fvc = fvc || 4; var end = kind === 'early' ? 1.3 : 6.4, x = function (t) { return 34 + t * 34; }, y = function (v) { return 142 - v * 24; }, b = '', i, d = '';
  for (i = 0; i <= 5; i++) b += '<path d="M34 ' + y(i) + 'H262" stroke="#d6d8dc"/>' + text(24, y(i) + 4, i, 11);
  for (i = 0; i <= 6; i++) b += '<path d="M' + x(i) + ' 142V22" stroke="#e6e7ea"/>' + text(x(i), 156, i, 11);
  for (i = 0; i <= end + 0.001; i += 0.05) d += (d ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(vol(kind, i, fvc)).toFixed(1);
  var SEE = { good: 'It rises fast and levels off flat.', cough: 'It has bumps in the first second, then levels off.', early: 'It ends after about one second while still climbing.', slow: 'It creeps up slowly for two seconds before it climbs.', leak: 'It rises fast, then sinks lower and lower.' }[kind];
  return svg(270, 178, (label ? label + '. ' : '') + 'Volume in liters against time in seconds. ' + SEE, '<rect width="270" height="178" rx="6" fill="#fff"/>' + b + '<path d="M34 22V142H262" fill="none" stroke="#17171a" stroke-width="1.5"/><path d="' + d + '" fill="none" stroke="#1d5fa8" stroke-width="3.5" stroke-linejoin="round"/>' + text(34, 14, 'Liters', 11) + text(148, 173, 'Seconds', 11));
}
function oxi(v, pulse, bars) {
  var b = '<rect x="4" y="4" width="252" height="122" rx="20" fill="#2b2d33"/><rect x="22" y="20" width="216" height="90" rx="6" fill="#10151c"/>', T = function (x, y, s, z, f) { return text(x, y, s, z).replace('#17171a', f); }, i;
  for (i = 0; i < 5; i++) b += '<rect x="32" y="' + (92 - i * 14) + '" width="16" height="10" fill="' + (i < bars ? '#5fe08a' : '#39404b') + '"/>';
  return svg(260, 130, 'Pulse oximeter. Oxygen ' + v + ' percent, pulse ' + pulse + ', ' + (bars > 3 ? 'strong' : 'weak') + ' signal.', b + T(108, 80, v, 50, '#7fd6ff') + T(108, 100, '%SpO2', 12, '#7fd6ff') + T(196, 76, pulse, 32, '#5fe08a') + T(196, 100, 'pulse', 12, '#5fe08a'));
}
// The medicine cup: left is how much is still in it, 1 down to 0.
function cup(left) {
  var h = Math.max(0, left) * 44, m = left > 0 ? '<g fill="#b9c4d2" opacity=".8"><circle cx="160" cy="34" r="13"/><circle cx="182" cy="24" r="16"/><circle cx="206" cy="32" r="12"/><circle cx="228" cy="22" r="9"/></g>' : '';
  return svg(260, 150, left > 0 ? 'Nebulizer cup with medicine in it and mist flowing.' : 'Nebulizer cup, empty. No mist.', m + '<path d="M88 40h44v-14h22v24h-22v10H88z" fill="#e2e5ea" stroke="#6b6b72" stroke-width="2"/><path d="M80 60h60l-8 66H88z" fill="#fff" stroke="#6b6b72" stroke-width="2"/>' + (h ? '<path d="M' + (88 - h * 0.12 + 1) + ' ' + (124 - h) + 'H' + (132 + h * 0.12 - 1) + 'L131 124H89z" fill="#9cc9ee"/>' : '') + '<path d="M110 126v14H10" fill="none" stroke="#8b9098" stroke-width="7"/>');
}
function hold() { return svg(260, 110, 'A patient holding their breath.', '<circle cx="130" cy="58" r="44" fill="#dba884" stroke="#8a5a3c" stroke-width="2"/><circle cx="114" cy="50" r="4"/><circle cx="146" cy="50" r="4"/><path d="M118 78h24" stroke="#17171a" stroke-width="4" stroke-linecap="round"/><circle cx="98" cy="70" r="10" fill="#e5988b"/><circle cx="162" cy="70" r="10" fill="#e5988b"/>'); }
// The back of the right hand, so the nails show. Each finger but one has something in the way.
function handPic(s) {
  var f = [['index', 66, 40], ['middle', 128, 22], ['ring', 190, 34], ['little', 250, 70]], b = '<g fill="#dba884" stroke="#8a5a3c" stroke-width="2">', over = '', sp = [];
  f.forEach(function (x) { b += '<rect x="' + (x[1] - 24) + '" y="' + (x[2] - 16) + '" width="48" height="' + (186 - x[2]) + '" rx="24"/>'; });
  b += '<rect x="42" y="140" width="232" height="120" rx="46"/><rect x="-26" y="166" width="94" height="48" rx="24" transform="rotate(28 40 190)"/></g>';
  f.forEach(function (x) {
    var w = s.flaws[x[0]], nail = '<rect x="' + (x[1] - 12) + '" y="' + (x[2] - 8) + '" width="24" height="28" rx="10" ';
    over += w === 'a bandage' ? '<rect x="' + (x[1] - 26) + '" y="' + (x[2] - 18) + '" width="52" height="58" rx="22" fill="#f6efdc" stroke="#8b9098" stroke-width="2"/><path d="M' + (x[1] - 25) + ' ' + (x[2] + 2) + 'l50 -10M' + (x[1] - 25) + ' ' + (x[2] + 20) + 'l50 -10" stroke="#8b9098"/>' : nail + 'fill="' + (w ? '#3a1030' : '#f6d5c6') + '" stroke="#8a5a3c"/>';
    sp.push([x[0], x[1], x[2] + 8, x[0] + ' finger, ' + (w || 'bare nail')]);
  });
  return { w: 320, h: 265, label: 'Back of the right hand', body: b + over, spots: sp, good: [s.good], r: 24 };
}
function tapPic(p) {
  return '<svg viewBox="0 0 ' + p.w + ' ' + p.h + '" role="group" aria-label="' + p.label + '">' + p.body + p.spots.map(function (s) { return '<g class="spot" role="button" tabindex="0" data-a="spot" data-v="' + s[0] + '" aria-label="' + s[3] + '"><title>' + s[3] + '</title><circle cx="' + s[1] + '" cy="' + s[2] + '" r="' + p.r + '"/></g>'; }).join('') + '</svg>';
}

// ---- start screen ----
function home() {
  stopAll(); G = null; var d = load(), p = mine(d), n = ACCT.id();
  var tile = function (k) { var g = meta(k), b = p[k]; return '<section class="game">' + art(k) + '<h3>' + g.n + '</h3><p>' + g.d + '</p><p class="best">' + (g.len || 'One patient, start to chart') + (b ? '. Your best: ' + b[0] + ' of ' + b[1] : '') + '</p><button type="button" data-a="play" data-v="' + k + '">' + (D.STATIONS[k] ? 'Start ' + g.n.toLowerCase() : 'Start practice') + '</button></section>'; };
  app.innerHTML = '<div><h1 tabindex="-1" data-f>Respiratory lab</h1><p>Coach the breath, read the number and know when to get the provider: peak flow, spirometry, pulse oximetry, nebulizers and inhalers.</p></div>' +
    '<div data-acct></div><div class="row"><label><input type="checkbox" id="ut"' + (d.untimed ? ' checked' : '') + '> No clocks</label>' + (n ? '<span class="small">Your first finished round of each activity each day earns XP.</span>' : '') + '</div>' +
    '<div class="folds">' + NAV.fold('respiratory', 'stations', 'Stations', 'Coach one patient from start to chart', '<div class="games">' + Object.keys(D.STATIONS).map(tile).join('') + '</div>') +
    NAV.fold('respiratory', 'quick', 'Quick practice', 'Short question sets', '<div class="games">' + Object.keys(QUIZ).map(tile).join('') + '</div>') + '</div>' +
    '<div><button type="button" class="quiet" data-a="guide">Open the lab guide</button></div>' +
    '<p class="small">Devices differ. Follow the maker\'s directions and your office policy. Practice here does not replace supervised training. Every patient and order is made up. State law decides which medicines a medical assistant may give. In Connecticut it is mainly vaccines, so breathing medicines here are practice for the CMAC. Ask your teacher.</p>';
  ACCT.paint(); hud();
}
function art(k) { return k === 'peak' ? flow(420) : k === 'spiro' ? curve('good') : k === 'ox' ? oxi(98, 72, 5) : k === 'neb' ? cup(0.8) : k === 'mdi' ? svg(204, 100, '', '<path d="M84 8h36v30H84z" fill="#c9cbd0" stroke="#6b6b72" stroke-width="2"/><path d="M78 30h48v62H52V66h26z" fill="#1d5fa8" stroke="#17375e" stroke-width="2"/><path d="M52 68H36v22h16z" fill="#8fc1ff" stroke="#17375e" stroke-width="2"/>') : k === 'read' ? curve('cough') : svg(204, 100, '', '<g fill="#e59aa0" stroke="#8a3c46" stroke-width="2"><path d="M94 34c-30-6-46 30-42 56 14 6 34 2 42-6z"/><path d="M110 34c30-6 46 30 42 56-14 6-34 2-42-6z"/></g><path d="M102 6v34M102 32l-14 16M102 32l14 16" stroke="#6b6b72" stroke-width="7" fill="none" stroke-linecap="round"/>'); }

// ---- playing a station or quiz: a list of steps ----
function start(k) {
  var st = D.STATIONS[k], c = st ? st.make() : null, steps = c ? c.steps : k === 'read' ? read10() : mix(D.KNOW).slice(0, 8);
  G = { k: k, c: c, steps: steps, i: 0, R: [] }; step();
}
function read10() { var out = [], seen = {}, i; for (i = 0; out.length < 10 && i < 400; i++) { var q = D.readQ(); if (!seen[q.s]) { seen[q.s] = 1; out.push(q); } } return out; }
function picture(s) { var h = s.curve ? curve(s.curve) : s.meter ? flow(s.meter) : s.ox ? oxi(s.ox[0], s.ox[1], 5) : ''; return h ? '<div class="pic">' + h + '</div>' : ''; }
function choices(list) { return '<div class="opts">' + mix(list).map(function (o) { return '<button type="button" data-a="ans" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>'; }
var CHECK = '<div><button type="button" data-a="check">Check</button></div>';
function step() {
  stopAll(); var s = G.steps[G.i], q = s.q, body = '', run = s.t === 'time' && !load().untimed; G.done = false; G.sel = [];
  if (s.t === 'c') body = picture(s) + choices(s.o);
  else if (s.t === 'tap') { G.pic = handPic(s); body = '<div class="pic">' + tapPic(G.pic) + '</div>'; }
  else if (s.t === 'slide') body = '<div class="pic">' + flow(s.from) + '</div><input type="range" id="rg" min="' + MIN + '" max="' + MAX + '" step="10" value="' + s.from + '" aria-label="Marker position">' + CHECK;
  else if (s.t === 'num') body = '<div class="nums">' + s.n.map(function (_, i) { return '<div>' + (s.meters ? '<div class="pic">' + flow(s.meters[i]) + '</div>' : '') + '<label>' + (s.meters ? 'Blow ' + (i + 1) : 'Your answer') + ' <input inputmode="decimal" autocomplete="off" data-n="' + i + '"> ' + s.unit + '</label></div>'; }).join('') + '</div>' + CHECK + '<p class="small" id="need" role="status"></p>';
  else if (s.t === 'order') { G.show = mix(s.items); if (G.show.join() === s.items.join()) G.show.reverse(); body = '<div class="opts steps">' + G.show.map(function (x, i) { return '<button type="button" data-a="ord" data-v="' + i + '" aria-pressed="false"><i aria-hidden="true"></i><span>' + esc(x) + '</span></button>'; }).join('') + '</div><p class="small" id="need" role="status">Tap a step again to take its number away.</p>' + CHECK; }
  else if (s.t === 'multi') body = '<div class="tiles">' + s.kinds.map(function (k, i) { return '<button type="button" data-a="tile" data-v="' + i + '" aria-pressed="false"><b>Blow ' + (i + 1) + '</b>' + curve(k, s.fvc * (1 - (i % 3) * 0.012), 'Blow ' + (i + 1)) + '<span class="val" hidden>' + D.BLOWS[k][0] + '. ' + D.BLOWS[k][1] + '</span></button>'; }).join('') + '</div><p class="small" id="need" role="status"></p>' + CHECK;
  else if (s.t === 'time') { if (run) body = '<div class="pic"><div id="scr"></div><div class="clock" id="clk"' + (s.screen === 'ox' ? ' hidden' : '') + '>0:00</div><p class="small">' + (s.screen === 'neb' ? 'The clock runs fast here. ' : '') + 'Press the button when it is time.</p></div><div><button type="button" data-a="now">It is time</button></div>'; else { q = s.q + ' When is the right time?'; body = choices(s.o); } }
  app.innerHTML = '<div class="top"><span>' + meta(G.k).n + '. Step ' + (G.i + 1) + ' of ' + G.steps.length + '</span><button type="button" class="quiet" data-a="home">Leave</button></div>' +
    (G.c ? '<div class="req"><b>' + esc(G.c.name) + '</b>Order: ' + esc(G.c.order) + '</div>' : '') +
    '<p class="ask" tabindex="-1" data-f>' + esc(q) + '</p>' + body + '<div id="fb" aria-live="polite"></div>';
  focusHead();
  if (run) {
    var t0 = Date.now(), clk = $('#clk'), last = null, tick = function () {
      var t = G.secs = (Date.now() - t0) / 1000 * s.speed, f = Math.floor(t); clk.textContent = Math.floor(f / 60) + ':' + ('0' + f % 60).slice(-2);
      var n = s.screen === 'ox' ? Math.floor(t * 2) : s.screen === 'neb' ? Math.floor(t / 15) : 0;   // redraw only when the picture changes
      if (n !== last) { last = n; $('#scr').innerHTML = screen(s, t, n); }
      if (t > s.from + s.span) answer(false, 'Too late. ');
    };
    tick(); timers.push(setInterval(tick, 50));
  }
}
function screen(s, t, n) {
  if (s.screen === 'hold') return hold();
  if (s.screen === 'neb') return cup(t >= s.from ? 0 : 1 - t / s.from * 0.9);
  if (t >= s.from) return oxi(s.v, s.pulse, 5);
  return oxi(s.v - [9, 2, 14, 5, 11, 7][n % 6], s.pulse + [22, -14, 35, 8, -20, 27][n % 6], n % 3);
}
// The best answer in words, for the feedback and the score list.
function best(s) {
  return s.t === 'c' || s.t === 'time' ? s.o[0] : s.t === 'num' ? s.n.map(function (v) { return v + (s.unit === '%' ? '%' : ' ' + s.unit); }).join(', ') : s.t === 'order' ? s.items.map(function (x, i) { return (i + 1) + ') ' + x; }).join('; ') :
    s.t === 'multi' ? s.kinds.map(function (k, i) { return k === 'good' ? 'blow ' + (i + 1) : ''; }).filter(Boolean).join(', ') : s.t === 'slide' ? 'the lowest setting' : 'the ' + s.good + ' finger';
}
// Records the first answer to a step and shows why.
function answer(ok, lead) {
  if (G.done) return; G.done = true; stopAll(); var s = G.steps[G.i], right = best(s).replace(/[.]$/, '');
  G.R.push({ s: s.s, ok: ok, why: 'Answer: ' + right + '. ' + s.why, a: s.a || '3.03' });
  app.querySelectorAll('[data-a=ans],[data-a=ord],[data-a=tile],[data-a=now],[data-a=check],input').forEach(function (b) { b.disabled = true; });
  $('#fb').innerHTML = '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + (ok ? 'Right' : (lead || '') + 'Not the best choice') + '</b>' + (ok ? '' : 'Best: ' + esc(right) + '. ') + 'Why: ' + esc(s.why) + (s.note ? '<p><b>Next:</b> ' + esc(s.note) + '</p>' : '') + '</div>' +
    '<div class="row" style="margin-top:12px"><button type="button" data-a="next">' + (G.i + 1 < G.steps.length ? 'Next' : 'See your score') + '</button></div>';
  var n = $('[data-a=next]'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
}
function choose(b) {
  var s = G.steps[G.i], v = b.dataset.v, right = s.o[0]; if (G.done) return;
  app.querySelectorAll('[data-a=ans]').forEach(function (x) { if (x.dataset.v === right) x.classList.add('good'); else if (x === b) x.classList.add('bad'); });
  answer(v === right);
}
function tapSpot(el) {
  if (G.done) return; var good = G.pic.good.indexOf(el.getAttribute('data-v')) >= 0; el.classList.add(good ? 'done' : 'no');
  if (!good) $('.spot[data-v="' + G.pic.good[0] + '"]').classList.add('done');
  answer(good);
}
// Taps on a step or a curve turn it on or off. Steps show their number.
function toggle(b) {
  if (G.done) return; var i = +b.dataset.v, at = G.sel.indexOf(i); if (at < 0) G.sel.push(i); else G.sel.splice(at, 1); b.setAttribute('aria-pressed', at < 0);
  if (b.dataset.a === 'ord') app.querySelectorAll('[data-a=ord]').forEach(function (x) { var n = G.sel.indexOf(+x.dataset.v); x.firstChild.textContent = n < 0 ? '' : n + 1; x.setAttribute('aria-label', G.show[+x.dataset.v] + (n < 0 ? '' : ', step ' + (n + 1))); });
}
function check() {
  if (G.done) return; var s = G.steps[G.i], ok;
  if (s.t === 'slide') ok = +$('#rg').value === MIN;
  else if (s.t === 'num') {
    var el = [].slice.call(app.querySelectorAll('[data-n]')), v = el.map(function (x) { return /\d/.test(x.value) ? parseFloat(x.value.replace(',', '.')) : NaN; }), gap = v.findIndex(isNaN);
    if (gap >= 0) { $('#need').textContent = 'Type a number' + (el.length > 1 ? ' for every blow' : '') + ' first.'; return el[gap].focus(); }
    // A ratio typed as 0.75 means 75%.
    ok = true; el.forEach(function (x, i) { var n = s.unit === '%' && v[i] > 0 && v[i] <= 1 ? v[i] * 100 : v[i], y = Math.abs(n - s.n[i]) <= s.tol; x.classList.add(y ? 'good' : 'bad'); if (!y) ok = false; });
  } else if (s.t === 'order') {
    if (G.sel.length < s.items.length) { $('#need').textContent = 'Number every step first. ' + (s.items.length - G.sel.length) + ' left.'; return; }
    ok = G.sel.every(function (x, i) { return G.show[x] === s.items[i]; });
    app.querySelectorAll('[data-a=ord]').forEach(function (b) { b.classList.add(s.items.indexOf(G.show[+b.dataset.v]) === G.sel.indexOf(+b.dataset.v) ? 'good' : 'bad'); });
  } else {
    if (!G.sel.length) { $('#need').textContent = 'Tap the blows that count first.'; return; }
    ok = s.kinds.every(function (k, i) { return (k === 'good') === (G.sel.indexOf(i) >= 0); });
    app.querySelectorAll('[data-a=tile]').forEach(function (b) { var i = +b.dataset.v; if (s.kinds[i] === 'good') b.classList.add('good'); else if (G.sel.indexOf(i) >= 0) b.classList.add('bad'); b.querySelector('.val').hidden = false; });
  }
  answer(ok);
}

// ---- score ----
function finish() {
  stopAll(); var k = G.k, R = G.R, d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p[k], best = !b || right / R.length > b[0] / b[1];
  if (best) p[k] = [right, R.length]; store(d);
  var n = ACCT.id();
  if (n) ACCT.round('Respiratory: ' + meta(k).n, R);
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per activity and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'resp-' + day, i: k, mode: 'practice' }, { k: D.STATIONS[k] ? 'sk' : 'resp' }, R);
    if (D.STATIONS[k] && right === R.length) CDG.award(n, 'breath');
  }
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + meta(k).n + '</h1></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' +
    (right === R.length ? 'Every step right.' : right >= R.length * 0.8 ? 'Strong work. Fix the ones below and go again.' : 'Read the notes below, check the lab guide and try again.') + (best && b ? ' New best score.' : '') + '</p></div>' +
    '<ul class="score">' + R.map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">Play again</button><button type="button" class="quiet" data-a="guide">Lab guide</button><button type="button" class="quiet" data-a="home">All activities</button></div>';
  G = null; hud(); focusHead();
}

// ---- lab guide ----
function guide() {
  stopAll(); G = null; var li = function (a) { return a.map(function (x) { return '<li>' + x + '</li>'; }).join(''); }, Z = D.ZONES;
  app.innerHTML = '<div class="top"><h1 tabindex="-1" data-f>Lab guide</h1><button type="button" class="quiet" data-a="home">All activities</button></div>' +
    '<div class="cols"><section><h2>Peak flow</h2><ol>' + li(['Marker to the lowest setting', 'Stand or sit up straight', 'Deep breath, tight seal, one hard fast blast', 'Three good blows', 'Record the highest, not the average']) + '</ol></section>' +
    '<section><h2>Asthma zones</h2><ul>' + li(['green', 'yellow', 'red'].map(function (k) { return '<b>' + Z[k][0] + '</b>, ' + Z[k][1] + '. ' + Z[k][2] + '.'; })) + '</ul><p>Personal best is the highest reading over 14 days.</p></section>' +
    '<section><h2>Spirometry</h2><ul>' + li(['FVC: all the air blown out after a full breath in', 'FEV1: the air out in the first second', 'FEV1/FVC: about 70 to 80%. Low may mean obstruction', 'At least three acceptable blows', 'About 15 minutes, or up to 30 with a bronchodilator', 'No smoking, caffeine or heavy meal for several hours before']) + '</ul></section>' +
    '<section><h2>Pulse oximetry</h2><ul>' + li(['Bare, warm, clean finger or toe. If neither works, ear lobe or bridge of the nose', 'Wait for the beep or blink', 'Normal is 95 to 100%', 'Below 95%, notify the provider right away']) + '</ul></section>' +
    '<section><h2>Nebulizer</h2><ul>' + li(['Jet: compressed air', 'Ultrasonic: high-frequency vibration', 'Mesh: pushed through a fine mesh', 'Check pulse, breathing and oxygen before and after', 'Slow, deep breaths through the mouth', 'Chart the drug, dose, time it took and response']) + '</ul></section>' +
    '<section><h2>Inhaler</h2><ul>' + li(['Shake, uncap and check the mouthpiece', 'Press and breathe in slowly', 'Hold for 10 seconds', 'Wait about 1 minute between puffs', 'Rinse and spit after a corticosteroid']) + '</ul></section></div>' +
    '<h2>Hold before spirometry</h2><div class="scroll"><table><thead><tr><th>Medicine type</th><th>Example</th><th>Hold</th></tr></thead><tbody>' + D.HOLD.map(function (h) { return '<tr><td>' + h[0] + '</td><td>' + h[2] + '</td><td>' + h[1] + ' hours</td></tr>'; }).join('') + '</tbody></table></div><p class="small">Only the provider tells a patient to hold a medicine.</p>' +
    '<h2>Spirometry curves</h2><div class="games">' + Object.keys(D.BLOWS).map(function (k) { return '<figure class="pic" style="margin:0">' + curve(k) + '<figcaption><b>' + D.BLOWS[k][0] + '.</b> ' + D.BLOWS[k][1] + '</figcaption></figure>'; }).join('') + '</div><p class="small">Curves are simplified for practice.</p>';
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
  if (a === 'now') { var s = G.steps[G.i], early = G.secs < s.from; return answer(!early, early ? 'Too early. ' : ''); }
  if (a === 'ord' || a === 'tile') return toggle(b);
  if (a === 'check') return check();
  if (a === 'next') { G.i++; return G.i < G.steps.length ? step() : finish(); }
});
app.addEventListener('keydown', function (e) {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('spot')) { e.preventDefault(); tapSpot(e.target); }
  if (e.key === 'Enter' && e.target.matches('[data-n]')) { e.preventDefault(); check(); }
});
app.addEventListener('input', function (e) { if (e.target.id === 'rg') { $('#mk').setAttribute('transform', 'translate(' + px(+e.target.value) + ' 0)'); } });
app.addEventListener('change', function (e) { if (e.target.id === 'ut') { var d = load(); d.untimed = e.target.checked; store(d); } });
ACCT.onChange(function () { if (!G && $('[data-acct]')) home(); });
home();
})();
