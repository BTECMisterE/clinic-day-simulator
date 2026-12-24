// EKG lab: six short activities and a guide. Facts live in data.js.
// Saved on this device only: best scores. XP goes through game/game.js when a student number is set.
(function () {
'use strict';
var D = window.EKG, app = document.getElementById('app'), KEY = 'clinicday1_ekg', G = null;
var GAMES = {
  place: { n: 'Lead placement', d: 'Put all ten electrodes on the patient. Count the ribs to find each spot.', len: '10 electrodes' },
  waves: { n: 'Waves and boxes', d: 'Name the parts of a beat, count boxes and follow the signal through the heart.', len: '12 questions' },
  trace: { n: 'Fix the tracing', d: 'The tracing looks wrong. Say what the problem is, then fix it.', len: '7 tracings' },
  rhythm: { n: 'Rhythm strips', d: 'Spot the pattern and decide how fast the provider needs to know.', len: '8 strips' },
  full: { n: 'Full 12-lead EKG', d: 'One patient from hello to chart. Some patients need a change from the standard way.', len: '1 patient' },
  what: { n: 'What now?', d: 'Chest pain, Holter monitors, stress tests and special patients. Pick the safe move.', len: '8 problems' }
};
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function pick(a) { return a[Math.random() * a.length | 0]; }
function $(s) { return app.querySelector(s); }

// ---- saved data. mem keeps the page working when the browser blocks storage ----
var mem = null;
function load() { if (mem) return mem; var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!d || typeof d !== 'object') d = {}; if (!d.p || typeof d.p !== 'object') d.p = {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { mem = d; } }
// The number is shared with the phlebotomy lab, so students type it once.
function num() { var n = 0; try { n = +sessionStorage.getItem('labNum') || 0; } catch (e) {} return n >= 1 && n <= 31 ? n : 0; }
function mine(d) { var k = num() || 'guest', p = d.p[k]; if (!p || typeof p !== 'object') p = d.p[k] = {}; if (!p.best || typeof p.best !== 'object') p.best = {}; return p; }

// ---- heart signals: each makes a function of time (seconds) that returns millivolts ----
function bump(t, d) { return t > 0 && t < d ? Math.sin(Math.PI * t / d) : 0; }
function qrs(t, d) { // straight lines, so boxes can be counted exactly
  if (t <= 0 || t >= d) return 0; var x = t / d, p = [[0, 0], [0.2, -0.12], [0.45, 1.05], [0.75, -0.25], [1, 0]];
  for (var i = 1; i < 5; i++) if (x <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return 0;
}
// o: pr, qd (QRS length), st (ST level), ta (T height), gap (ST length), td (T length)
function ventricle(t, o) {
  var d = o.qd || 0.08, st = o.st || 0, g = o.gap || 0.1, td = o.td || 0.17, ta = o.ta == null ? 0.28 : o.ta, v = qrs(t, d);
  if (st && t > d * 0.75 && t < d + g + td) { var a = t - d * 0.75, L = d * 0.25 + g + td; v = a < 0.02 ? -0.25 + (st + 0.25) * a / 0.02 : st * (t < d + g ? 1 : 1 - (t - d - g) / td); if (a > L) v = 0; }
  return v + ta * Math.pow(bump(t - d - g, td), 1.5);
}
function beats(qs, ps, o) { o = o || {}; return function (t) { var v = 0; ps.forEach(function (p) { v += 0.15 * bump(t - p, 0.1); if (o.spike && t > p - 0.03 && t < p - 0.018) v += 0.6; }); qs.forEach(function (q) { v += ventricle(t - q, o); }); return v; }; }
function noise(k, f0, f1) { var s = []; for (var i = 0; i < k; i++) s.push([f0 + Math.random() * (f1 - f0), Math.random() * 6.28]); return function (t) { return s.reduce(function (a, x) { return a + Math.sin(6.283 * x[0] * t + x[1]); }, 0) / Math.sqrt(k); }; }
// n beats spread evenly over sec seconds
function even(n, sec, o) { var rr = sec / n, qs = [], ps = [], pr = o && o.pr || 0.16; for (var i = 0; i < n; i++) { var q = rr * (i + 0.5); qs.push(q); ps.push(q - pr); } return beats(qs, ps, o); }
var SIG = {
  nsr: function () { var n = pick([7, 8]); return { n: n, f: even(n, 6) }; },
  brady: function () { var n = pick([4, 5]); return { n: n, f: even(n, 6) }; },
  tachy: function () { var n = pick([12, 13]); return { n: n, f: even(n, 6, { pr: 0.14, gap: 0.05, td: 0.13 }) }; },
  afib: function () { var n = pick([9, 10]), g = [], t = 0.2, qs = [], w = noise(4, 5, 9), sum = 0, i; for (i = 0; i < n; i++) { g.push([0.45, 0.62, 0.95, 0.5, 0.78][i % 5] + Math.random() * 0.08); } g = mix(g); sum = g.reduce(function (a, b) { return a + b; }); for (i = 0; i < n; i++) { qs.push(t); t += g[i] * 5.8 / sum; } var b = beats(qs, [], { gap: 0.06, td: 0.14, ta: 0.16 }); return { n: n, f: function (x) { return b(x) + 0.055 * w(x); } }; },
  third: function () { var ps = [], qs = [0.75, 2.45, 4.15, 5.8 - 0.05], i; for (i = 0; i < 9; i++) ps.push(0.1 + i * 0.69); return { f: beats(qs, ps, { qd: 0.14, ta: 0.3 }) }; },
  vt: function () { // one wide beat, repeated 3 times a second: fast up, slower down, a dip, then back
    var p = [[0, -0.15], [0.12, 0.05], [0.34, 1.15], [0.6, -0.65], [0.78, -0.5], [1, -0.15]];
    return { f: function (t) { var x = (t * 3 + 0.4) % 1, i = 1; while (x > p[i][0]) i++; var u = (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (1 - Math.cos(Math.PI * u)) / 2; } }; },
  vf: function () { var a = noise(5, 3, 7), b = noise(2, 0.3, 0.8); return { f: function (t) { return 0.36 * a(t) * (1 + 0.45 * b(t)); } }; },
  asys: function () { var a = noise(2, 0.1, 0.25); return { f: function (t) { return 0.025 * a(t); } }; },
  ste: function () { return { f: even(7, 6, { st: 0.35, ta: 0.3 }) }; },
  std: function () { return { f: even(7, 6, { st: -0.25, ta: 0.2 }) }; },
  pace: function () { return { f: even(7, 6, { spike: true, pr: 0.18 }) }; }
};
// Artifact pictures: a clean 3-second tracing with the problem added.
function traceSig(k) {
  var b = even(4, 3), a, r;
  if (k === 'tremor') { a = noise(6, 18, 42); r = noise(2, 0.6, 1.6); return { f: function (t) { return b(t) + 0.1 * a(t) * (1 + 0.4 * r(t)); } }; }
  if (k === 'wander') return { f: function (t) { return b(t) * 0.8 + 0.62 * Math.sin(2.3 * t + 0.6); } };
  if (k === 'ac') return { f: function (t) { return b(t) + 0.09 * Math.sin(6.283 * 60 * t); } };
  if (k === 'broken') return { gaps: [[0.62, 0.8], [1.95, 2.2]], f: function (t) { if (t > 0.45 && t < 1.05) return t < 0.62 ? 1.2 : -0.9; if (t > 1.8 && t < 2.45) return t < 1.95 ? -0.8 : t < 2.3 ? 1.25 : -0.4; return b(t); } };
  if (k === 'flip') return { lead: 'I', f: function (t) { return -0.8 * b(t); } };
  if (k === 'gain') return { cal: 0.5, f: function (t) { return b(t) * 0.5; } };
  return { lead: k === 'I' ? 'I' : 'II', f: b };
}

// ---- pictures ----
var GRID = '<defs><pattern id="g1" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="#f3b9bd" stroke-width=".07"/></pattern><pattern id="g5" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="url(#g1)"/><path d="M5 0H0V5" fill="none" stroke="#e0868d" stroke-width=".18"/></pattern></defs>';
function path(s, sec, x0, base) { var p = '', on = false, step = 1 / 500; for (var t = 0; t <= sec; t += step) { var gap = (s.gaps || []).some(function (g) { return t > g[0] && t < g[1]; }); if (gap) { on = false; continue; } p += (on ? 'L' : 'M') + (x0 + t * 25).toFixed(2) + ' ' + (base - 10 * s.f(t)).toFixed(2); on = true; } return p; }
// One small box is one unit, so 25 units is one second at standard speed.
function strip(s, sec, label, cal) {
  var c = cal ? 10 : 0, w = sec * 25 + c, h = 35, base = 20, k = (s.cal || 1) * 10, foot = cal ? '<text x="1" y="34" font-size="2.2" fill="#4a4a52">25 mm/s</text>' : '';
  return '<div class="strip' + (sec > 4 ? ' long' : '') + '"' + (sec > 4 ? ' tabindex="0" role="group" aria-label="EKG strip, scrolls sideways on small screens"' : '') + '><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '">' + GRID + '<rect width="' + w + '" height="' + h + '" fill="#fff8f8"/><rect width="' + w + '" height="' + h + '" fill="url(#g5)"/>' +
    (cal ? '<path d="M2.5 ' + base + 'V' + (base - k) + 'h5V' + base + 'h2.5" fill="none" stroke="#17171a" stroke-width=".35"/>' : '') + '<path d="' + path(s, sec, c, base) + '" fill="none" stroke="#17171a" stroke-width=".35" stroke-linejoin="round"/><text x="' + (c + 1) + '" y="4" font-size="3" font-weight="800" fill="#17171a">' + (s.lead || 'II') + '</text>' + foot + '</svg></div>';
}
// One large beat. PR and QRS lengths are whole small boxes. marks = letters for the parts.
function beatPic(pr, qd, marks) {
  var f = beats([0.2 + pr], [0.2], { qd: qd, gap: 0.12, td: 0.2 }), s = 1.04, q = 5 + pr * 25, e = q + qd * 25, o = '';
  if (marks) { var R = { P: [5, 7.5, 12], PR: [5, q, 27], QRS: [q, e, 4], ST: [e, e + 3, 27], T: [e + 3, e + 8, 10] };
    Object.keys(marks).forEach(function (k) { var r = R[k], y = r[2], up = y > 20 ? -1 : 1; o += '<path d="M' + r[0] + ' ' + (y + up) + 'V' + y + 'H' + r[1] + 'v' + up + '" fill="none" stroke="#1d5fa8" stroke-width=".25"/><text x="' + (r[0] + r[1]) / 2 + '" y="' + (up < 0 ? y + 2.6 : y - 0.7) + '" text-anchor="middle" font-size="2.6" font-weight="800" fill="#1d5fa8">' + marks[k] + '</text>'; }); }
  else o = '<g stroke="#1d5fa8" stroke-width=".18" stroke-dasharray=".5 .4"><path d="M5 5V26M' + q + ' 5V26M' + e + ' 5V26"/></g>';
  return '<div class="strip"><svg viewBox="0 0 26 31" style="max-height:min(52vh,430px)" role="img" aria-label="One heartbeat on EKG paper, enlarged">' + GRID + '<rect width="26" height="31" fill="#fff8f8"/><rect width="26" height="31" fill="url(#g5)"/><path d="' + path({ f: f }, s, 0, 20) + '" fill="none" stroke="#17171a" stroke-width=".28" stroke-linejoin="round"/>' + o + '</svg></div>';
}
// The board: a practice mannequin. B = {list, sel, on, ans, nums}
function board(B) {
  var chest = B.sel && !D.EL[B.sel].limb, tap = !!B.sel, skin = '#e3b592', edge = '#a87350', r = '', y, n;
  for (n = 1; n <= 7; n++) { y = n === 1 ? 194 : 225 + 38 * (n - 2); var q = 'M318 ' + y + 'C355 ' + (y + 14) + ' 410 ' + (y + 16) + ' ' + (n < 3 ? 440 : 474) + ' ' + (y - 22); r += '<path d="' + q + '"/><path d="' + q + '" transform="matrix(-1 0 0 1 600 0)"/>'; }
  var s = '<svg viewBox="' + (chest ? '176 176 326 262' : '40 40 520 690') + '" style="max-height:min(72vh,640px)" role="group" aria-label="Practice mannequin facing you. Its right side is on your left."><rect width="600" height="760" fill="#dfe6ea"/>' +
    '<g fill="' + skin + '" stroke="' + edge + '" stroke-width="2"><path d="M172 176Q120 190 112 260L76 500Q70 540 88 560Q106 562 112 530L160 330z"/><path d="M428 176Q480 190 488 260L524 500Q530 540 512 560Q494 562 488 530L440 330z"/><path d="M268 140V160Q250 172 172 178Q124 188 120 236Q128 300 122 366Q130 470 140 570H460Q470 470 478 366Q472 300 480 236Q476 188 428 178Q350 172 332 160V140z"/><ellipse cx="300" cy="98" rx="46" ry="56"/></g>' +
    '<path d="M136 540Q300 560 464 540L462 590H138z" fill="#7a8797"/><rect y="592" width="600" height="168" fill="#c9d3d9"/><text x="300" y="614" text-anchor="middle" font-size="16" fill="#17171a">Lower legs</text><g fill="' + skin + '" stroke="' + edge + '" stroke-width="2"><path d="M204 622h56l-8 84q-2 18 -20 18t-20-18z"/><path d="M340 622h56l-8 84q-2 18 -20 18t-20-18z"/></g>' +
    '<g fill="none" stroke="#f7ecdf" stroke-width="13" stroke-linecap="round" opacity=".8">' + r + '</g><path d="M282 184h36l-3 40q6 90 0 176l-15 20l-15-20q-6-86 0-176z" fill="#f7ecdf" stroke="#c9a98c"/><path d="M280 226h40" stroke="#8a5a38" stroke-width="3"/><g fill="none" stroke="#f7ecdf" stroke-width="11" stroke-linecap="round"><path d="M322 186Q380 168 460 182"/><path d="M278 186Q220 168 140 182"/></g>' +
    '<g stroke="#8a5a38" stroke-width="1.5" stroke-dasharray="5 5" opacity=".7"><path d="M394 180V430M206 180V430"/></g><text x="186" y="196" font-size="11" fill="#17171a">Patient\'s right</text><text x="420" y="196" font-size="11" fill="#17171a">Patient\'s left</text>';
  if (B.nums) for (n = 2; n <= 6; n++) s += '<text x="300" y="' + (229 + 38 * (n - 2)) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#8a3b12">' + n + '</text>';
  Object.keys(D.SPOTS).forEach(function (id) {
    var p = D.SPOTS[id], el = Object.keys(B.on).filter(function (k) { return B.on[k] === id; })[0], limb = p[1] > 450;
    if (el) { var L = limb ? 21 : 12; s += '<g><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + L + '" fill="' + D.EL[el].c + '" stroke="#17171a" stroke-width="1.5"/><text x="' + p[0] + '" y="' + (p[1] + L * 0.36) + '" text-anchor="middle" font-size="' + (limb ? 17 : 11) + '" font-weight="800" fill="' + D.EL[el].t + '">' + el + '</text></g>'; }
    else if (tap && limb === !chest) s += '<g class="spot" data-a="spot" data-v="' + id + '" role="button" tabindex="0" aria-label="Place ' + B.sel + ' here: ' + esc(p[2]) + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (limb ? 34 : 17) + '" fill="transparent" stroke="none"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (limb ? 18 : 10) + '" fill="#fff" fill-opacity=".85" stroke="#17171a" stroke-width="2"/></g>';
  });
  return s + '</svg>';
}
function chips(B) { return '<div class="chips">' + B.list.map(function (k) { var e = D.EL[k]; return '<button type="button" class="chip" data-a="chip" data-v="' + k + '" aria-pressed="' + (B.sel === k) + '" style="background:' + e.c + ';color:' + e.t + '"' + (B.on[k] ? ' disabled' : '') + '>' + k + '</button>'; }).join('') + '</div>'; }
function newBoard(list, ans) { return { list: list, sel: list[0], on: {}, ans: ans || {}, nums: false, bad: {} }; }
// Tries to put the chosen electrode on a spot. Returns [ok, message].
function tryPlace(B, id) {
  var k = B.sel, want = B.ans[k] || k;
  if (k === 'V3' && !B.on.V4) { B.bad.V3 = B.bad.V3 || 'V3 goes halfway between V2 and V4, so place V4 first.'; B.sel = 'V4'; return [false, 'V3 goes halfway between V2 and V4, so place V4 first.']; }
  if (id === want) { B.on[k] = id; B.sel = B.list.filter(function (x) { return !B.on[x]; })[0] || null; return [true, k + ' is on. ' + (want === k ? D.EL[k].where + '.' : 'For ages 2 to 12, V4 goes on the right side. (p. 432)')]; }
  var w = D.SPOTS[id][3] + ' ';
  if (B.ans[k]) w += 'Look at the patient\'s age. For ages 2 to 12, V4 moves to the right side of the chest, same space and line.';
  else if (id === 'V4R') w += 'The patient faces you, so their left is on your right.';
  else if (D.EL[k].limb) w += 'The patient faces you, so left and right are flipped. ' + k + ' goes on the patient\'s ' + (k[0] === 'R' ? 'right ' : 'left ') + (k[1] === 'A' ? 'arm.' : 'leg.');
  else w += k + ' goes here: ' + D.EL[k].where.replace(/^[A-Z]/, function (c) { return c.toLowerCase(); }) + '.';
  B.bad[k] = B.bad[k] || w; return [false, w];
}

// ---- shared screens ----
function fbBox(ok, head, text) { return '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + esc(head) + '</b>' + esc(text) + '</div>'; }
var good = function (t) { return fbBox(true, 'Good', t); }, no = function (t) { return fbBox(false, 'Careful', t); };
function topRow(left) { return '<div class="top"><span>' + left + '</span><button type="button" class="quiet" data-a="home">Leave activity</button></div>'; }
function focusHead() { var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); if (scrollY > 80) scrollTo(0, 0); }
function opts(act, list) { return '<div class="opts">' + list.map(function (o) { return '<button type="button" data-a="' + act + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
// Colors the answer buttons. Shows the right one in green and a wrong pick with a dashed line.
function reveal(box, right, v) { box.querySelectorAll('button').forEach(function (b) { b.disabled = true; if (b.dataset.v === right) b.classList.add('good'); else if (b.dataset.v === v) b.classList.add('bad'); }); }
function hud() { var n = num(); if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 }); }
function art(k) {
  if (k === 'place') return '<svg viewBox="176 210 326 215" aria-hidden="true">' + board({ list: [], on: { V1: 'V1', V2: 'V2', V3: 'V3', V4: 'V4', V5: 'V5', V6: 'V6' } }).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg>';
  var w = { waves: [even(1, 1), 1], trace: [traceSig('wander').f, 2.6], rhythm: [SIG.vt().f, 2.6], full: [even(3, 2.6), 2.6] }[k];
  if (w) return '<svg viewBox="0 0 ' + (w[1] * 25) + ' 32" aria-hidden="true">' + GRID + '<rect width="100%" height="32" fill="#fff8f8"/><rect width="100%" height="32" fill="url(#g5)"/><path d="' + path({ f: w[0] }, w[1], 0, 18) + '" fill="none" stroke="#17171a" stroke-width=".6"/></svg>';
  return '<svg viewBox="0 0 204 120" aria-hidden="true"><circle cx="102" cy="60" r="50" fill="#f2c94c" stroke="#17171a" stroke-width="3"/><path d="M102 30v36" stroke="#17171a" stroke-width="10" stroke-linecap="round"/><circle cx="102" cy="86" r="6" fill="#17171a"/></svg>';
}
function home() {
  G = null; var p = mine(load()), n = num();
  app.innerHTML = '<div><h1 tabindex="-1" data-f>EKG lab</h1><p>Practice placing electrodes, getting a clean tracing and knowing when to get the provider.</p></div>' +
    '<div class="setup"><label>Your number <input type="number" id="pn" min="1" max="31" inputmode="numeric" value="' + (n || '') + '" placeholder="1 to 31"></label><span class="small" id="pmsg">' + (n ? 'Playing as number ' + n + '. Your first finished round of each activity each day earns XP.' : 'Add your number to earn XP, or practice without it.') + '</span></div>' +
    '<div class="games">' + Object.keys(GAMES).map(function (k) { var g = GAMES[k], b = p.best[k]; return '<section class="game">' + art(k) + '<h2>' + g.n + '</h2><p>' + g.d + '</p><p class="best">' + g.len + (b ? '. Your best: ' + b[0] + ' of ' + b[1] : '') + '</p><button type="button" data-a="play" data-v="' + k + '">Start ' + g.n.replace('?', '').replace(/^./, function (c) { return c.toLowerCase(); }) + '</button></section>'; }).join('') + '</div>' +
    '<div><button type="button" class="quiet" data-a="guide">Open the EKG guide</button></div><p class="small">Medical assistants do not interpret EKGs. You learn these patterns so you can get a clean tracing and know when to call the provider. Follow your office policy. Strips are drawn for practice, and every patient is made up.</p>';
  hud();
}
// R is a list of {s: what was scored, ok, why}.
function finish(k, R) {
  var d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p.best[k], best = !b || right / R.length > b[0] / b[1], n = num();
  if (best) p.best[k] = [right, R.length]; store(d);
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per activity and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'ekg-' + day, i: k, mode: 'practice' }, { k: k === 'full' || k === 'place' ? 'sk' : 'ekg' }, R);
    if (k === 'full' && right === R.length && CDG.award) CDG.award(n, 'trace');
  }
  var pct = right / R.length, all = k === 'full' || k === 'place', w = all ? R : R.filter(function (r) { return !r.ok; });
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + GAMES[k].n + '</h1></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' + (pct === 1 ? 'Every one right.' : pct >= 0.8 ? 'Strong work. Fix the ones below and go again.' : 'Read the notes below, check the EKG guide and try again.') + (best && b ? ' New best score.' : '') + '</p></div>' +
    (w.length ? '<ul class="score">' + w.map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' : '') +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">Practice again</button><button type="button" class="quiet" data-a="guide">EKG guide</button><button type="button" class="quiet" data-a="home">All activities</button></div>';
  G = null; hud(); focusHead();
}

// ---- guide ----
function guide() {
  G = null; var li = function (a) { return '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
  app.innerHTML = '<div class="top"><h1 tabindex="-1" data-f>EKG guide</h1><button type="button" class="quiet" data-a="home">All activities</button></div>' +
    '<h2>Ten electrodes</h2><p>Memory aid: white on the right, smoke (black) over fire (red). Place V4 before V3.</p><div class="scroll"><table><thead><tr><th>Electrode</th><th>Wire</th><th>Where</th></tr></thead><tbody>' + ['V1', 'V2', 'V4', 'V3', 'V5', 'V6', 'RA', 'LA', 'RL', 'LL'].map(function (k) { return '<tr><td><b>' + k + '</b></td><td>' + D.EL[k].color + '</td><td>' + D.EL[k].where + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="cols"><section><h2>One beat</h2>' + li(['P wave: the atria contract', 'QRS complex: the ventricles contract', 'T wave: the ventricles relax', 'PR interval: 0.12 to 0.20 second, or 3 to 5 small boxes', 'QRS: under 0.12 second, or less than 3 small boxes']) + '</section><section><h2>Paper</h2>' + li(['Speed 25 mm per second', 'Small box 0.04 second, large box 0.20 second', 'Gain 10 mm per millivolt, so the calibration mark is 10 mm tall', 'Rate: count the QRS complexes in 6 seconds (30 large boxes) and multiply by 10']) + '</section><section><h2>Change the standard way for</h2>' + li(['Over 6 months pregnant: tilt to the left', 'Trouble breathing when flat: semi-Fowler\'s', 'Amputation: closer to the torso, and mirror the other side', 'Scar or implant: beside it, never on it', 'Ages 2 to 12: V4 moves to the right side (V4R)', 'Under 2 or dextrocardia: chest electrodes on the right, in a mirror image', 'Write every change on the tracing and in the chart']) + '</section></div>' +
    '<h2>Tracing problems</h2><div class="scroll"><table><thead><tr><th>Tracing</th><th>Problem</th><th>Fixes</th></tr></thead><tbody>' + Object.keys(D.TRACE).filter(function (k) { return k !== 'clean'; }).map(function (k) { var t = D.TRACE[k]; return '<tr><td>' + strip(traceSig(k), 3, t.look, true) + '</td><td><b>' + t.n + '</b><br>' + t.look + '</td><td>' + li(t.scenes.map(function (s) { return s[1]; })) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<h2>Patterns to know</h2><div class="scroll"><table><thead><tr><th>Strip</th><th>Pattern</th><th>What you do</th></tr></thead><tbody>' + Object.keys(D.RHY).map(function (k) { var r = D.RHY[k]; return '<tr><td>' + strip(SIG[k](), 3, r.n) + '</td><td><b>' + r.n + '</b><br>' + r.tip + '</td><td>' + r.scenes.map(function (s) { return (r.scenes.length > 1 ? s[0] + ' ' : '') + D.ACT[s[1]] + '.'; }).join('<br>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  focusHead();
}

// ---- activity 1: lead placement ----
function startPlace() { G = { k: 'place', B: newBoard(['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'RA', 'LA', 'RL', 'LL']), fb: '' };
  app.innerHTML = topRow('Lead placement') + '<div class="draw"><div class="view" id="view"></div><div class="panel" id="pan"></div></div>'; drawPlace(); focusHead(); }
function boardPanel(B, fb) { return '<h2 tabindex="-1" data-f>' + (B.sel ? 'Where does ' + B.sel + ' go?' : 'All on') + '</h2>' + (B.sel ? '<p>Pick an electrode, then tap its spot. The line on the sternum marks where rib 2 meets it.</p>' : '') + chips(B) + '<div aria-live="polite">' + fb + '</div><button type="button" class="quiet" data-a="nums" aria-pressed="' + B.nums + '">' + (B.nums ? 'Hide' : 'Show') + ' rib numbers</button>'; }
function drawPlace() { $('#view').innerHTML = board(G.B); $('#pan').innerHTML = boardPanel(G.B, G.fb) + (G.B.sel ? '' : '<button type="button" data-a="pdone">See your score</button>'); }
function placeScore(B) { return B.list.map(function (k) { return { s: k + ' placed right the first time', ok: !B.bad[k], why: B.bad[k] || '' }; }); }

// ---- question lists: waves, tracing, rhythm and what now share one screen ----
// An item is {pic, ask, sub, parts: [{q, o: [[value, text]], a, why, s}]}. Parts are asked one after the other.
function startList(k, items) { G = { k: k, items: items, i: 0, j: 0, R: [] }; nextItem(); }
function nextItem() {
  if (G.i >= G.items.length) return finish(G.k, G.R); var it = G.items[G.i]; G.j = 0;
  app.innerHTML = topRow('Question ' + (G.i + 1) + ' of ' + G.items.length) + (it.pic || '') + '<div><p class="ask" tabindex="-1" data-f>' + esc(it.ask) + '</p>' + (it.sub ? '<p>' + esc(it.sub) + '</p>' : '') + '</div><div id="parts" class="panel"></div>'; addPart(); focusHead();
}
function addPart() { var it = G.items[G.i], p = it.parts[G.j], e = document.createElement('section'); e.className = 'panel'; e.innerHTML = (p.q ? '<h3 tabindex="-1">' + esc(p.q) + '</h3>' : '') + opts('ans', p.o) + '<div class="res" aria-live="polite"></div>'; $('#parts').appendChild(e); G.done = false; }
function answer(v) {
  if (G.done) return; G.done = true; var it = G.items[G.i], p = it.parts[G.j], ok = v === p.a, box = $('#parts').lastElementChild, more = G.j + 1 < it.parts.length;
  G.R.push({ s: p.s, ok: ok, why: p.fix || p.why }); reveal(box.querySelector('.opts'), p.a, v);
  box.querySelector('.res').innerHTML = fbBox(ok, ok ? 'Right' : 'Not this one', p.why) + (more ? '' : '<div class="row" style="margin-top:12px"><button type="button" data-a="next">' + (G.i + 1 < G.items.length ? 'Next' : 'See your score') + '</button></div>');
  if (more) { G.j++; addPart(); var l = $('#parts').lastElementChild; (l.querySelector('h3') || l.querySelector('button')).focus({ preventScroll: true }); l.scrollIntoView({ block: 'nearest' }); } else { var b = $('[data-a=next]'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
}
var same = function (a) { return a.map(function (x) { return [x, x]; }); };
function startWaves() {
  var it = mix(['P', 'PR', 'QRS', 'ST', 'T']).slice(0, 3).map(function (k) {
    var L = mix(['A', 'B', 'C', 'D', 'E']), m = {}; Object.keys(D.PARTS).forEach(function (x, i) { m[x] = L[i]; });
    return { pic: beatPic(0.2, 0.08, m), ask: 'Which letter marks the ' + D.PARTS[k][0] + '?', parts: [{ o: same(['A', 'B', 'C', 'D', 'E']), a: m[k], why: D.PARTS[k][1], s: 'Find the ' + D.PARTS[k][0] }] };
  });
  var sec = function (n) { return (n * 0.04).toFixed(2) + ' second'; }, n = pick([3, 4, 5, 7, 8]), q = pick([2, 4]);
  var pw = n + ' small boxes times 0.04 is ' + sec(n) + '. Normal is 0.12 to 0.20 second. ' + (n > 5 ? 'A long PR can be a sign of heart block. (p. 443)' : '');
  it.push({ pic: beatPic(n * 0.04, 0.08), ask: 'How long is this PR interval?', sub: 'Count small boxes from the first dashed line to the second. Each is 0.04 second.', parts: [{ o: same([3, 4, 5, 7, 8].map(function (x) { return sec(x) + (x > 5 ? ', too long' : ', normal'); })), a: sec(n) + (n > 5 ? ', too long' : ', normal'), why: pw, s: 'Measure the PR interval' }] });
  it.push({ pic: beatPic(0.16, q * 0.04), ask: 'How long is this QRS complex?', sub: 'Count small boxes from the second dashed line to the third.', parts: [{ o: same([2, 4, 6].map(function (x) { return sec(x) + (x > 2 ? ', wide' : ', normal'); })), a: sec(q) + (q > 2 ? ', wide' : ', normal'), why: q + ' small boxes times 0.04 is ' + sec(q) + '. Normal is under 0.12 second.' + (q > 2 ? ' A wide QRS can mean the beat starts in the ventricles. (p. 443)' : ''), s: 'Measure the QRS complex' }] });
  var r = SIG[pick(['nsr', 'brady', 'tachy'])](), c = r.n, near = [c * 10, c * 10 + 20, c, Math.max(10, c * 5)].sort(function (a, b) { return a - b; });
  it.push({ pic: strip(r, 6, '6-second EKG strip'), ask: 'This strip is 6 seconds long. What is the heart rate?', sub: 'Count the tall QRS complexes and multiply by 10.', parts: [{ o: near.map(function (x) { return [String(x), x + ' beats per minute']; }), a: String(c * 10), why: c + ' QRS complexes times 10 is ' + c * 10 + '.', s: 'Heart rate from a 6-second strip' }] });
  mix(D.FACTS).slice(0, 6).forEach(function (f) { it.push({ ask: f[0], parts: [{ o: same(mix(f[1])), a: f[1][0], why: f[2], fix: f[1][0] + '. ' + f[2], s: f[0] }] }); });
  startList('waves', mix(it));
}
function startTrace() {
  var ks = Object.keys(D.TRACE), extra = pick(['tremor', 'wander', 'ac']), list = mix(ks.filter(function (k) { return k !== 'gain' && k !== 'broken'; }).concat(pick(['gain', 'broken']), extra)), used = {};
  startList('trace', list.map(function (k) {
    var t = D.TRACE[k], sc = pick(t.scenes.filter(function (s) { return s !== used[k]; })); used[k] = sc;
    var wrong = mix(ks.filter(function (x) { return x !== k; })).slice(0, 3);
    return { pic: strip(traceSig(k), 3, 'EKG tracing. ' + t.look, true), ask: 'What is wrong with this tracing?', sub: sc[0], parts: [
      { o: mix([k].concat(wrong)).map(function (x) { return [x, D.TRACE[x].n]; }), a: k, why: t.n + '. ' + t.look, s: 'Name it: ' + t.n.toLowerCase() },
      { q: k === 'clean' ? 'What do you do next?' : 'How do you fix it?', o: same(mix([sc[1]].concat(sc[2]))), a: sc[1], why: sc[3], fix: sc[1] + '. ' + sc[3], s: (k === 'clean' ? 'Next step: ' : 'Fix it: ') + t.n.toLowerCase() }] };
  }));
}
function startRhythm() {
  // Normal rhythm and the two that need CPR are always in the round.
  var ks = Object.keys(D.RHY), list = mix(['nsr', 'vf', 'asys'].concat(mix(ks.filter(function (k) { return ['nsr', 'vf', 'asys'].indexOf(k) < 0; })).slice(0, 5)));
  startList('rhythm', list.map(function (k) {
    var r = D.RHY[k], sc = pick(r.scenes), wrong = mix(ks.filter(function (x) { return x !== k && r.not.indexOf(x) < 0; })).slice(0, 3), acts = Object.keys(D.ACT);
    return { pic: strip(SIG[k](), 6, '6-second EKG strip'), ask: 'Which pattern is this?', sub: sc[0], parts: [
      { o: mix([k].concat(wrong)).map(function (x) { return [x, D.RHY[x].n]; }), a: k, why: r.n + '. ' + r.tip, s: 'Spot it: ' + r.n },
      { q: 'What do you do?', o: acts.map(function (a) { return [a, D.ACT[a]]; }), a: sc[1], why: { usual: 'Nothing here needs an emergency call, but the provider still reads every tracing.', now: 'The provider needs to see this now. You report what you see, and you do not name a diagnosis to the patient.', code: 'No response and no pulse is an emergency. Follow your office emergency plan.', wire: 'An awake, talking patient does not have a flat line. Look for a loose electrode or wire, and still get the provider. (p. 445)' }[sc[1]], fix: D.ACT[sc[1]] + '. The scene: ' + sc[0], s: 'Act on it: ' + r.n }] };
  }));
}
function startWhat() { startList('what', mix(D.TROUBLE).slice(0, 8).map(function (q) { return { ask: q[0], sub: q[1], parts: [{ o: same(mix(q[2])), a: q[2][0], why: q[3], fix: q[2][0] + ' ' + q[3], s: q[0] }] }; })); }

// ---- activity 5: full 12-lead ----
// Each step keeps its first mistake. A wrong pick explains itself and the student tries again.
// Step: {s: score line, q, sub, o: [right, wrong, ...], why: after the right pick, bad: {wrong text: why}, no: why for any wrong pick, unsafe: [wrong texts], pic}
function fullSteps(p) {
  var t = D.TRACE[p.art], sc = t.scenes[p.scene], strp = p.strip === 'ste', out = [
    { s: 'Two identifiers', q: 'You walk in. How do you check who this is?', o: ['Ask them' + (p.v4 ? ' and the parent' : '') + ' to say the full name and date of birth', 'Ask, "Are you ' + p.name + '?"', 'Go by the name on the schedule'], why: 'Both match the order. Wash your hands.', no: 'Let them say it. A nervous patient may say yes to any name.' },
    { s: 'Explained the test', q: p.v4 ? 'The parent asks, "Does it put electricity in her?"' : 'The patient asks, "Does that thing shock me?"', o: ['"No. It only records the heart\'s own signals. It is painless and takes a few minutes."', '"Just a little. You get used to it."', '"Ask the doctor."'], why: 'Clear and calm. A relaxed patient makes a cleaner tracing. (p. 435)', no: 'An EKG sends no electricity into the body. Tell them it is painless.' },
    { s: 'Gown and privacy', q: 'What do you ask them to change?', o: ['Undress from the waist up, gown open in the front, while you step out', 'Undress from the waist up, gown open in the back', 'Keep the shirt on and work under it'], why: 'Open in front gets you to the chest. Keep them covered as much as you can. (p. 435)', no: 'You need to reach the bare chest from the front.' },
    { s: 'Right position', q: 'How do you position this patient?', sub: 'Read the chart note first.', o: p.pos[0], why: p.pos[1], no: 'Not for this patient. ' + p.pos[1], unsafe: p.pos[0][0] !== FLAT ? [FLAT] : [] },
    { s: 'Right patient in the machine', q: 'You turn the machine on. The screen says "LOPEZ, R." What do you do?', o: ['Clear it and enter this patient\'s name, date of birth and ID', 'Start now and fix the name on the printout', 'Leave it. The provider will know'], why: 'Check the screen again before you press start. (p. 435)', no: 'A tracing under the wrong name can hurt two patients.', unsafe: ['Start now and fix the name on the printout', 'Leave it. The provider will know'] },
    { s: 'Skin ready', q: p.skin[0] + ' What do you do?', o: p.skin[1], why: p.skin[2], no: p.skin[2], unsafe: /pacemaker/.test(p.skin[0]) ? [p.skin[1][1]] : [] },
    { s: 'Limb electrodes', q: 'Where do the four limb electrodes go?', o: p.limb[0], why: p.limb[1], no: p.limb[1] },
    { s: 'Chest electrodes', board: true },
    { s: 'Coached the patient', q: 'Everything is on. What do you say before you start?', o: ['"Lie still, breathe normally and try not to talk."', '"Take a deep breath and hold it."', '"Tell me about your day while this runs."'], why: 'Any movement shows up on the tracing. (p. 435, 441)', no: 'Movement, talking and big breaths all distort the tracing.' },
    { s: 'Named the tracing problem', q: 'Something is off. What is it?', sub: sc[0], pic: p.art, o: [t.n].concat(mix(Object.keys(D.TRACE).filter(function (k) { return k !== p.art && k !== 'clean' && k !== 'gain'; })).slice(0, 2).map(function (k) { return D.TRACE[k].n; }).concat(D.TRACE.clean.n)), why: t.look, no: 'Look again. ' + t.look },
    { s: 'Fixed the tracing', q: 'How do you fix it?', sub: sc[0], pic: p.art, o: [sc[1]].concat(sc[2]), why: sc[3], no: 'That does not fix the cause. ' + sc[3] },
    { s: 'Got it to the provider', q: 'The new tracing is clean. What do you do with it?', sub: strp ? 'The part after each QRS sits well above the baseline.' : p.strip === 'pace' ? 'You see a thin spike before each P wave.' : 'You see one P wave before every QRS, evenly spaced.', pic: 'final',
      o: strp ? [D.ACT.now, D.ACT.usual, 'Tell the patient they are having a heart attack'] : ['Label it and give it to the provider to read', 'Throw it out if it looks normal', 'Tell the patient the result and file it'],
      why: strp ? 'A raised ST segment with chest pressure cannot wait. (p. 444, 445)' : p.strip === 'pace' ? 'Spikes are expected with a pacemaker. The provider reads every tracing. (p. 443)' : 'The provider reads every tracing, even one that looks normal. (p. 425)', no: strp ? 'A raised ST segment is a sign of a heart attack. Get the provider now, and leave the diagnosis to them.' : 'The provider must read it, and only the provider gives results.', unsafe: strp ? [D.ACT.usual, 'Tell the patient they are having a heart attack'] : ['Throw it out if it looks normal', 'Tell the patient the result and file it'] },
    { s: 'Stayed in scope', q: p.v4 ? 'The parent asks, "So is her heart okay?"' : 'The patient asks, "So how does it look?"', o: ['"The provider will read it and go over it with you."', '"It looks fine to me."', '"I saw something, but I can\'t say what."'], why: 'You got a good tracing. Reading it is the provider\'s job. (p. 425)', no: 'Do not interpret or hint. The provider explains the result.', unsafe: ['"It looks fine to me."'] },
    { s: 'Finished and charted', q: strp ? 'The provider is with the patient. What goes in your note?' : 'The provider has the tracing. You take off the electrodes, clean the wires and wash your hands. What goes in the chart?', o: ['Date, time, "12-lead EKG", how they tolerated it, your initials, and: ' + p.doc, D.NOTE, 'Your opinion of the rhythm'], why: 'Always document what you changed, because it can change how the tracing looks. (p. 430)', no: 'Leave out your opinion, and include anything special: ' + p.doc + '.' }];
  return out;
}
var FLAT = 'Lying flat on their back';
function startFull() {
  var p = pick(D.PATIENTS.filter(function (x) { return x.name !== startFull.last; })); startFull.last = p.name;
  G = { k: 'full', p: p, steps: fullSteps(p), i: 0, bad: {}, fb: '', B: newBoard(['V1', 'V2', 'V3', 'V4', 'V5', 'V6'], p.v4 ? { V4: p.v4 } : null) }; G.B.sel = null;
  app.innerHTML = topRow('Full 12-lead EKG') + '<div class="draw"><div class="panel"><div class="req"><b>' + esc(p.name) + ', born ' + p.dob + '</b>Order: resting 12-lead EKG<br><span class="al">Chart: ' + esc(p.chart) + '</span></div><div class="view" id="view"></div></div><div class="panel" id="pan"></div></div>'; drawFull();
}
function drawFull() {
  var st = G.steps[G.i], v;
  if (st.board && !G.B.sel) G.B.sel = 'V1';
  if (!st.o2 && st.o) st.o2 = mix(st.o);
  if (st.pic === 'final') v = G.final = G.final || strip(G.p.strip ? { f: SIG[G.p.strip]().f } : { f: even(4, 3) }, 3, 'Clean EKG tracing', true); else if (st.pic) v = G.trc = G.trc || strip(traceSig(st.pic), 3, 'EKG tracing with a problem', true); else v = board(G.B);
  $('#view').innerHTML = v; $('#view').style.background = st.pic ? '#fff' : '';
  $('#pan').innerHTML = '<span class="small">Step ' + (G.i + 1) + ' of ' + G.steps.length + '</span>' + (st.board ? boardPanel(G.B, G.fb) : '<div aria-live="polite">' + G.fb + '</div><h2 tabindex="-1" data-f>' + esc(st.q) + '</h2>' + (st.sub ? '<p>' + esc(st.sub) + '</p>' : '') + opts('fa', same(st.o2)));
}
function fullNext(fb) { G.i++; G.fb = good(fb); if (G.i >= G.steps.length) return finish('full', G.steps.map(function (s) { return { s: s.s, ok: !G.bad[s.s], why: G.bad[s.s] || '' }; }).concat({ s: 'No unsafe choices', ok: !G.unsafe, why: G.unsafe || '' })); drawFull(); focusHead(); }
function fullAnswer(v) {
  var st = G.steps[G.i]; if (v === st.o[0]) { if (st.s === 'Limb electrodes' && !/torso|thigh/.test(v)) ['RA', 'LA', 'RL', 'LL'].forEach(function (k) { G.B.on[k] = k; }); return fullNext(st.why); }
  G.bad[st.s] = G.bad[st.s] || st.no; if ((st.unsafe || []).indexOf(v) >= 0) G.unsafe = G.unsafe || st.no; G.fb = no(st.no); drawFull(); focusHead();
}

// ---- events ----
var START = { place: startPlace, waves: startWaves, trace: startTrace, rhythm: startRhythm, full: startFull, what: startWhat };
function redraw() { if (G.k === 'place') drawPlace(); else drawFull(); }
function onBoard(a, v) {
  var B = G.B; if (a === 'nums') { B.nums = !B.nums; redraw(); return $('[data-a=nums]').focus(); }
  if (a === 'chip') { B.sel = v; G.fb = ''; redraw(); return $('.chip[data-v=' + v + ']').focus(); }
  var r = tryPlace(B, v); G.fb = r[0] ? good(r[1]) : no(r[1]);
  if (G.k === 'full' && !B.sel) { var k = Object.keys(B.bad)[0]; if (k) G.bad['Chest electrodes'] = B.bad[k]; return fullNext('All six chest electrodes are on.'); }
  redraw(); var h = $('#pan [data-f]'); if (h) h.focus({ preventScroll: true });
}
function act(b) {
  if (b.disabled) return; var a = b.dataset.a, v = b.dataset.v;
  if (a === 'home') { home(); focusHead(); } else if (a === 'guide') guide(); else if (a === 'play') { START[v](); focusHead(); }
  else if (!G) return; else if (a === 'ans') answer(v); else if (a === 'next') { G.i++; nextItem(); }
  else if (a === 'fa') fullAnswer(v); else if (a === 'pdone') finish('place', placeScore(G.B)); else onBoard(a, v);
}
app.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b) act(b); });
app.addEventListener('keydown', function (e) { var b = e.target.closest('.spot'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(b); } });
app.addEventListener('change', function (e) { if (e.target.id !== 'pn') return; var n = +e.target.value; try { if (n >= 1 && n <= 31 && n % 1 === 0) sessionStorage.setItem('labNum', n); else sessionStorage.removeItem('labNum'); } catch (x) {} home(); if (e.target.value && !num()) $('#pmsg').textContent = 'Use a number from 1 to 31.'; });
home();
})();
