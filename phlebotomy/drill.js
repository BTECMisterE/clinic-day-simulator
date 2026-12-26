// Phlebotomy lab: four short games and a tube guide. Facts live in data.js.
// Saved on this device only: best scores and missed tubes. When the student is signed in, account.js saves
// each finished round and game/game.js adds XP.
(function () {
'use strict';
var D = window.PHLEB, T = D.TUBES, app = document.getElementById('app'), KEY = 'clinicday1_phleb';
var G = null, timers = [];
var GAMES = {
  match: { n: 'Tube match', d: 'A test, an additive or a tube pops up. Tap the match before the bar runs out. Tubes you miss come back.', len: '12 questions' },
  rack: { n: 'Order of draw', d: 'Fill the rack in the right order. A wrong tube shows what would carry over.', len: '5 racks' },
  draw: { n: 'Full blood draw', d: 'One patient from hello to bandage. Pick the arm, feel for the vein, set your angle and watch the tourniquet clock.', len: '1 patient' },
  what: { n: 'What now?', d: 'Fainting, bruises, no blood, wrong names. Pick the safe move.', len: '8 problems' }
};
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function pick(a) { return a[Math.random() * a.length | 0]; }
function $(s) { return app.querySelector(s); }
function byRank(a, b) { return T[a].rank - T[b].rank; }

// ---- saved data ----
// mem keeps the page working when the browser blocks storage.
var mem = null;
function load() { if (mem) return mem; var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!d || typeof d !== 'object') d = {}; if (!d.p || typeof d.p !== 'object') d.p = {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { mem = d; } }
function who() { return ACCT.id(); }
function mine(d) { var k = who() || 'guest', p = d.p[k]; if (!p || typeof p !== 'object') p = d.p[k] = {}; if (!p.best || typeof p.best !== 'object') p.best = {}; if (!p.miss || typeof p.miss !== 'object') p.miss = {}; return p; }
function untimed() { return !!load().untimed; }
function missed(id, right) { var d = load(), m = mine(d).miss; m[id] = Math.max(0, Math.min(5, (+m[id] || 0) + (right ? -1 : 1))); store(d); }

// ---- timers: every timer stops when the screen changes ----
function every(ms, f) { var t = setInterval(f, ms); timers.push(t); return t; }
function after(ms, f) { var t = setTimeout(f, ms); timers.push(t); return t; }
function stopAll() { timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); timers = []; }

// ---- pictures ----
function tubeSvg(id, fill) {
  var t = T[id], f = fill == null ? 0.7 : fill;
  if (t.bottle) return '<svg viewBox="0 0 44 120" aria-hidden="true"><rect x="13" y="6" width="18" height="16" rx="3" fill="' + t.cap + '" stroke="#17171a"/><path d="M15 22h14v14q9 6 9 18v54q0 6-6 6H12q-6 0-6-6V54q0-12 9-18z" fill="#fff" stroke="#6b6b72" stroke-width="2"/><rect x="8" y="' + (110 - 50 * f) + '" width="28" height="' + 50 * f + '" fill="#8e1b22"/></svg>';
  return '<svg viewBox="0 0 44 120" aria-hidden="true"><path d="M12 24h20v80q0 10-10 10t-10-10z" fill="#fff" stroke="#6b6b72" stroke-width="2"/>' + (f ? '<path d="M13 ' + (103 - 70 * f) + 'h18v' + 70 * f + 'q0 9-9 9t-9-9z" fill="#8e1b22"/>' : '') +
    '<rect x="8" y="4" width="28" height="24" rx="4" fill="' + t.cap + '" stroke="#17171a"/><rect x="14" y="52" width="16" height="34" fill="#fff" stroke="#b9b9be"/></svg>';
}
function tubeBtn(id, act, extra) { return '<button type="button" class="tb" data-a="' + act + '" data-v="' + id + '" ' + (extra || '') + '>' + tubeSvg(id, 0) + '<span>' + T[id].name + '</span></button>'; }
function fbBox(ok, head, text) { return '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + head + '</b>' + esc(text) + '</div>'; }
function topRow(left) { return '<div class="top">' + left + '<button type="button" class="quiet" data-a="home">Leave game</button></div>'; }
function focusHead() { var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); if (scrollY > 80) scrollTo(0, 0); }

// ---- start screen ----
function home() {
  stopAll(); G = null; var d = load(), p = mine(d), n = who();
  app.innerHTML = '<div><h1 tabindex="-1" data-f>Phlebotomy lab</h1><p>Drill tube colors, the order of draw and needle technique before you practice on a training arm.</p></div>' +
    '<div data-acct></div><div class="setup"><label><input type="checkbox" id="ut"' + (d.untimed ? ' checked' : '') + '> No clocks</label>' +
    (n ? '<span class="small">Your first finished round of each game each day earns XP.</span>' : '') + '</div>' +
    '<div class="games">' + Object.keys(GAMES).map(function (k) { var g = GAMES[k], b = p.best[k];
      return '<section class="game">' + art(k) + '<h2>' + g.n + '</h2><p>' + g.d + '</p><p class="best">' + g.len + (b ? '. Your best: ' + b[0] + ' of ' + b[1] : '') + '</p><button type="button" data-a="play" data-v="' + k + '">Play ' + g.n.replace('?', '') + '</button></section>'; }).join('') + '</div>' +
    '<div><button type="button" class="quiet" data-a="guide">Open the tube guide</button></div>' +
    '<p class="small">Labs differ. If your lab\'s chart says something else, follow the lab. Practice here does not replace supervised draws. Every patient is made up.</p>';
  ACCT.paint(); hud();
}
function art(k) {
  var s = function (ids) { return ids.map(function (id, i) { return '<g transform="translate(' + (i * 40) + ' 0)">' + tubeSvg(id).replace(/<\/?svg[^>]*>/g, '') + '</g>'; }).join(''); };
  if (k === 'match') return '<svg viewBox="0 0 204 120" aria-hidden="true">' + s(['blue', 'gold', 'green', 'lav', 'gray']) + '</svg>';
  if (k === 'rack') return '<svg viewBox="0 0 204 120" aria-hidden="true">' + s(['cult', 'blue', 'red']) + '<g fill="none" stroke="#8b9098" stroke-width="2" stroke-dasharray="6 5"><rect x="126" y="6" width="32" height="106" rx="6"/><rect x="166" y="6" width="32" height="106" rx="6"/></g></svg>';
  if (k === 'draw') return '<svg viewBox="0 0 204 120" aria-hidden="true"><path d="M0 62h204v58H0z" fill="#dba884"/><path d="M0 92h204" stroke="#5a78b5" stroke-width="16"/>' + needle(100, 90, 24, 46, true) + '</svg>';
  return '<svg viewBox="0 0 204 120" aria-hidden="true"><circle cx="102" cy="60" r="50" fill="#f2c94c" stroke="#17171a" stroke-width="3"/><path d="M102 30v36" stroke="#17171a" stroke-width="10" stroke-linecap="round"/><circle cx="102" cy="86" r="6" fill="#17171a"/></svg>';
}
function hud() { var n = who(); if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 }); }

// ---- results, shared by every game ----
// R is a list of {s: what was scored, ok, why}.
function finish(k, R) {
  stopAll(); var d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p.best[k], best = !b || right / R.length > b[0] / b[1];
  if (best) p.best[k] = [right, R.length]; store(d);
  var n = who();
  if (n) ACCT.round('Phlebotomy: ' + GAMES[k].n, R);
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per game and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'phleb-' + day, i: k, mode: 'practice' }, { k: k === 'draw' ? 'sk' : 'phleb' }, R);
    if (k === 'draw' && right === R.length) CDG.award(n, 'draw');
  }
  var pct = right / R.length, w = R.filter(function (r) { return !r.ok; });
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + GAMES[k].n + '</h1></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' +
    (pct === 1 ? 'Every one right.' : pct >= 0.8 ? 'Strong work. Fix the ones below and go again.' : 'Read the notes below, check the tube guide and try again.') + (best && b ? ' New best score.' : '') + '</p></div>' +
    (w.length || k === 'draw' ? '<ul class="score">' + (k === 'draw' ? R : w).map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' : '') +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">Play again</button><button type="button" class="quiet" data-a="guide">Tube guide</button><button type="button" class="quiet" data-a="home">All games</button></div>';
  G = null; hud(); focusHead();
}

// ---- tube guide ----
function guide() {
  stopAll(); G = null; var li = function (a) { return a.map(function (x) { return '<li>' + x + '</li>'; }).join(''); };
  app.innerHTML = '<div class="top"><h1 tabindex="-1" data-f>Tube guide</h1><button type="button" class="quiet" data-a="home">All games</button></div><p>Top to bottom is the order of draw. Red and gold share third place.</p>' +
    '<div class="scroll"><table><thead><tr><th>Order</th><th>Tube</th><th>Additive</th><th>Gentle inversions</th><th>Common tests</th><th>Why</th></tr></thead><tbody>' +
    Object.keys(T).map(function (id) { var t = T[id]; return '<tr><td>' + t.rank + '</td><td>' + tubeSvg(id) + '<br><b>' + t.name + '</b></td><td>' + t.add + '</td><td>' + t.invText + '</td><td>' + t.tests.join(', ') + '</td><td>' + t.why + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="cols"><section><h2>Numbers to know</h2><ul>' + li(['Tourniquet 3 to 4 inches above the site', 'Tourniquet on for 1 minute at most', 'Needle at 15 to 30 degrees, bevel up', 'Two tries, then get help', 'Two identifiers: full name and date of birth']) + '</ul></section>' +
    '<section><h2>Also seen</h2><ul>' + li(['Pink: EDTA, for blood bank tests', 'Royal blue: for trace metals. Ask the lab where it goes in the order', 'Light green: heparin with gel', 'Discard tube: before a light blue tube when you use a winged set']) + '</ul></section>' +
    '<section><h2>Stay away from</h2><ul>' + li(['The side of a mastectomy', 'An arm with a dialysis fistula', 'An arm with an IV running', 'Bruises, burns, scars and swelling', 'Anything that beats']) + '</ul></section></div>';
  focusHead();
}

// ---- game 1: tube match ----
var MATCH = ['blue', 'red', 'gold', 'green', 'lav', 'gray', 'cult'];
function matchQ(id) {
  // Red and gold are both serum tubes, so they are never offered against each other.
  var others = mix(MATCH.filter(function (x) { return x !== id && !(T[x].rank === T[id].rank); })).slice(0, 3), kind = pick(['test', 'test', 'add', 'inv']);
  if (kind === 'inv') return { id: id, kind: kind, q: 'How many gentle inversions for the ' + T[id].name.toLowerCase() + (T[id].bottle ? '?' : ' tube?'), show: id, o: ['0. Leave it still', '3 to 4', '5', '8 to 10'], a: T[id].invText };
  return { id: id, kind: kind, q: kind === 'test' ? pick(T[id].tests) : 'Additive: ' + T[id].add, sub: kind === 'test' ? 'Which tube does this test need?' : 'Which tube has this inside?', o: mix([id].concat(others)), a: id };
}
function startMatch() {
  var m = mine(load()).miss, weak = MATCH.slice().sort(function (a, b) { return (m[b] || 0) - (m[a] || 0); }).filter(function (x) { return m[x]; }).slice(0, 3);
  G = { k: 'match', R: [], q: mix(MATCH).concat(mix(MATCH.concat(weak)).slice(0, 5)), i: 0, streak: 0 }; nextMatch();
}
function nextMatch() {
  stopAll(); if (G.i >= G.q.length) return finish('match', G.R);
  var c = G.cur = matchQ(G.q[G.i]); G.done = false;
  app.innerHTML = topRow('<span>Question ' + (G.i + 1) + ' of ' + G.q.length + '</span><span>Streak: ' + G.streak + '</span>') + (untimed() ? '' : '<div class="timer"><i style="width:100%"></i></div>') +
    '<div><p class="ask" tabindex="-1" data-f>' + esc(c.q) + '</p><p>' + (c.sub || 'Tap the number.') + '</p></div>' + (c.show ? '<div style="height:120px;width:44px">' + tubeSvg(c.show) + '</div>' : '') +
    (c.kind === 'inv' ? '<div class="opts">' + c.o.map(function (o) { return '<button type="button" data-a="m" data-v="' + o + '">' + o + '</button>'; }).join('') + '</div>' : '<div class="tubes">' + c.o.map(function (o) { return tubeBtn(o, 'm'); }).join('') + '</div>') +
    '<div id="fb" aria-live="polite"></div>';
  focusHead();
  if (!untimed()) { var end = Date.now() + 12000, bar = $('.timer i'); every(100, function () { var l = end - Date.now(); bar.style.width = Math.max(0, l / 120) + '%'; if (l <= 0) ansMatch(null); }); }
}
function ansMatch(v) {
  if (G.done) return; G.done = true; stopAll(); var c = G.cur, ok = v === c.a, t = T[c.id];
  G.streak = ok ? G.streak + 1 : 0; missed(c.id, ok);
  var right = c.kind === 'inv' ? t.invText : t.name, label = c.kind === 'inv' ? 'Inversions, ' + t.name.toLowerCase() : c.q;
  G.R.push({ s: label, ok: ok, why: 'Answer: ' + right + '. ' + t.why });
  if (!ok && G.q.length < 15 && G.q.slice(G.i + 1).indexOf(c.id) < 0) G.q.push(c.id);
  app.querySelectorAll('[data-a=m]').forEach(function (b) { b.disabled = true; if (b.dataset.v === c.a) { b.classList.add('good'); b.style.opacity = 1; } else if (b.dataset.v === v) b.classList.add('bad'); });
  $('#fb').innerHTML = fbBox(ok, ok ? 'Right' : v === null ? 'Out of time. It is ' + right : 'Not quite. It is ' + right, c.kind === 'inv' ? (c.a === '3 to 4' ? 'Light blue needs the fewest. ' : '') + 'Turn the tube over gently. Never shake it.' : t.why) + '<div class="row" style="margin-top:12px"><button type="button" data-a="mn">Next</button></div>';
  $('[data-a=mn]').focus();
}

// ---- game 2: order of draw ----
function startRack() {
  var six = function () { return ['cult', 'blue', pick(['gold', 'red']), 'green', 'lav', 'gray']; }, r = [3, 4, 5, 4, 6].map(function (n) { return mix(six()).slice(0, n); });
  G = { k: 'rack', R: [], racks: r, i: 0 }; nextRack();
}
function nextRack() {
  stopAll(); if (G.i >= G.racks.length) return finish('rack', G.R);
  // Racks 4 and 5 give the tests only, so the student has to work out the tubes too.
  var ids = G.racks[G.i]; G.placed = []; G.slip = ''; G.blind = G.i >= 3; G.tests = ids.map(function (id) { return [pick(T[id].tests), id]; });
  G.shelf = G.blind ? mix(['cult', 'blue', ids.indexOf('red') >= 0 ? 'red' : 'gold', 'green', 'lav', 'gray']) : ids;
  drawRack('', true);
}
function drawRack(fb, first) {
  var ids = G.racks[G.i], done = G.placed.length === ids.length;
  app.innerHTML = topRow('<span>Rack ' + (G.i + 1) + ' of ' + G.racks.length + '</span>') +
    '<div><p class="ask" tabindex="-1" data-f>' + (G.blind ? 'Read the order. Tap only the tubes you need, first to last.' : 'Tap the tubes in the order you would draw them.') + '</p>' + (G.blind ? '<p>Lab order: <b>' + esc(G.tests.map(function (t) { return t[0]; }).join(', ')) + '</b></p>' : '') + '</div>' +
    '<div class="rack" aria-label="Your rack">' + ids.map(function (_, i) { var id = G.placed[i]; return id ? '<div class="tb" style="border:2px solid var(--line);border-radius:6px">' + tubeSvg(id, 0.7) + '<span>' + (i + 1) + '. ' + T[id].name + '</span></div>' : '<div class="slot">' + (i + 1) + '</div>'; }).join('') + '</div>' +
    '<div class="tubes">' + G.shelf.map(function (id) { return tubeBtn(id, 'r', G.placed.indexOf(id) >= 0 || done ? 'disabled' : ''); }).join('') + '</div><div id="fb" aria-live="polite">' + (fb || '') + '</div>' +
    (done ? '<div class="row"><button type="button" data-a="rn">' + (G.i + 1 < G.racks.length ? 'Next rack' : 'See your score') + '</button></div>' : '');
  if (first) focusHead(); else if (done) $('[data-a=rn]').focus(); else { var n = $('.tubes button:not(:disabled)'); if (n) n.focus({ preventScroll: true }); }
}
function tapRack(v) {
  var left = G.racks[G.i].filter(function (id) { return G.placed.indexOf(id) < 0; }).sort(byRank), want = left[0];
  if (v === want) {
    G.placed.push(v);
    if (left.length > 1) return drawRack();
    G.R.push({ s: 'Rack ' + (G.i + 1) + ': ' + G.placed.map(function (x) { return T[x].name; }).join(', '), ok: !G.slip, why: G.slip });
    return drawRack(fbBox(!G.slip, G.slip ? 'Rack filled, with a slip' : 'Clean rack', G.slip || 'No additive carried into the next tube.'));
  }
  var why = left.indexOf(v) < 0 ? 'No test on this order needs ' + (T[v].bottle ? 'culture bottles' : 'a ' + T[v].name.toLowerCase() + ' tube') + '.' : D.carry(v, want);
  if (!G.slip) G.slip = why;
  $('#fb').innerHTML = fbBox(false, 'Not that one yet', why); var b = $('.tubes [data-v=' + v + ']'); if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
}

// ---- game 4: what now ----
function startWhat() { G = { k: 'what', R: [], q: mix(D.TROUBLE).slice(0, 8), i: 0 }; nextWhat(); }
function nextWhat() {
  if (G.i >= G.q.length) return finish('what', G.R); var q = G.q[G.i]; G.done = false;
  app.innerHTML = topRow('<span>Problem ' + (G.i + 1) + ' of ' + G.q.length + '</span>') + '<div><p class="ask" tabindex="-1" data-f>' + esc(q[0]) + '</p><p>' + esc(q[1]) + '</p></div><div class="opts">' +
    mix(q[2]).map(function (o) { return '<button type="button" data-a="w" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div><div id="fb" aria-live="polite"></div>'; focusHead();
}
function ansWhat(v) {
  if (G.done) return; G.done = true; var q = G.q[G.i], ok = v === q[2][0]; G.R.push({ s: q[0], ok: ok, why: q[2][0] + '. ' + q[3] });
  app.querySelectorAll('[data-a=w]').forEach(function (b) { b.disabled = true; if (b.dataset.v === q[2][0]) b.classList.add('good'); else if (b.dataset.v === v) b.classList.add('bad'); });
  $('#fb').innerHTML = fbBox(ok, ok ? 'Right' : 'Not the safe choice', q[3]) + '<div class="row" style="margin-top:12px"><button type="button" data-a="wn">Next</button></div>'; $('[data-a=wn]').focus();
}

// ---- game 3: full blood draw ----
// Each scored step keeps its first mistake. mark(key, false, why) can only take a step from right to wrong.
var STEPS = { id: 'Two identifiers', arm: 'Safe arm', tubes: 'Right tubes for the order', tie: 'Tourniquet 3 to 4 inches above the site', vein: 'Best vein', dry: 'Site cleaned and air dried', angle: 'Needle at 15 to 30 degrees', bevel: 'Bevel up', depth: 'Into the vein, not through it', order: 'Order of draw', inv: 'Gentle inversions', tq: 'Tourniquet off in time', end: 'Safe finish and labels', safe: 'No unsafe choices' };
function mark(k, why, unsafe) { if (!G.bad[k]) G.bad[k] = why; if (unsafe && !G.bad.safe) G.bad.safe = why; }
function startDraw() {
  var last = G && G.k === 'draw' ? G.p : null, p = pick(D.PATIENTS.filter(function (x) { return x !== last && x.name !== startDraw.last; })); startDraw.last = p.name;
  G = { k: 'draw', p: p, bad: {}, st: 'id', arm: '', sel: [], inches: 0, tq: 0, vein: '', feel: '', finger: null, site: [470, 196], wet: 0, angle: 60 + (Math.random() * 25 | 0), bevel: false, d: 0, filled: [], cur: null, invs: 0, left: [], out: false, end: [], fb: '' };
  app.innerHTML = topRow('<span>Full blood draw</span><span class="clock" id="clk"></span>') + '<div class="draw"><div class="view" id="view"></div><div class="panel"><div class="req" id="req"></div><div id="pan" class="panel" aria-live="polite"></div></div></div>';
  stage('id');
}
function tqSec() { return G.tq ? Math.floor((Date.now() - G.tq) / 1000) : 0; }
function clock() {
  var c = $('#clk'); if (!c || !G) return; if (!G.tq || untimed()) { c.textContent = ''; return; } var s = tqSec();
  c.textContent = 'Tourniquet on: ' + s + ' s'; c.classList.toggle('late', s > 60);
  if (s > 60) mark('tq', 'It was on for more than 1 minute. Blood pools in the arm and changes the results.');
}
function offTq() { clock(); G.tq = 0; G.tqOff = true; clock(); }
function view() { $('#view').innerHTML = G.st === 'angle' || G.st === 'depth' ? sideView() : armView(); drawNeedle(); }
function stage(s, fb) {
  G.st = s; G.fb = fb || ''; var p = G.p;
  $('#req').innerHTML = '<b>' + esc(p.name) + (G.st === 'id' ? '' : ', born ' + p.dob) + '</b>Lab order: ' + esc(p.tests.map(function (t) { return t[0]; }).join(', ')) + (G.st === 'id' ? '' : '<br><span class="al">Chart alert: ' + esc(p.alert) + '</span>');
  view(); panel(); if (scrollY > 80 && innerWidth <= 860) $('#view').scrollIntoView({ block: 'start' });
}
function ask(h, body) { $('#pan').innerHTML = G.fb + '<h2 tabindex="-1" data-f>' + h + '</h2>' + body; var f = $('#pan [data-f]'); f.focus({ preventScroll: true }); }
function opts(act, list) { return '<div class="opts">' + list.map(function (o) { return '<button type="button" data-a="' + act + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
var good = function (t) { return fbBox(true, 'Good', t); }, no = function (t) { return fbBox(false, 'Careful', t); };

function panel() {
  var p = G.p, s = G.st;
  if (s === 'id') return ask('Your patient sits down. How do you check who this is?', opts('id', mix([['ok', 'Ask them to say their full name and date of birth'], ['yes', 'Ask, "Are you ' + esc(p.name) + '?"'], ['chair', 'Go by the name on the schedule']])));
  if (s === 'arm') return ask('Which arm will you use?', '<p>Read the chart alert first.</p>' + opts('arm', [['left', 'Patient\'s left arm'], ['right', 'Patient\'s right arm']]));
  if (s === 'tubes') return ask('Pick the tubes this order needs.', '<div class="tubes">' + G.shelf.map(function (id) { return tubeBtn(id, 'tsel', 'aria-pressed="' + (G.sel.indexOf(id) >= 0) + '"'); }).join('') + '</div><button type="button" data-a="tok">Check my tubes</button>');
  if (s === 'tie') return ask('Gloves on. Drag the tourniquet to the right spot above the bend of the elbow.', '<p class="small">Pull the orange band along the arm, or press the left and right arrow keys. Each mark on the ruler is one inch.</p><button type="button" data-a="tie">Tie it here</button>');
  if (s === 'vein') return ask('The patient makes a fist. Where will you draw?', '<p>Press on the arm to feel for a vein. The arrow keys move your fingertip too.</p>' + (G.feel ? '<div class="fb"><b>You feel</b>' + esc(G.feel) + '</div><button type="button" data-a="use">Draw here</button>' : ''));
  if (s === 'clean') return ask('Get the site ready.', opts('clean', [['ok', 'Clean it with an alcohol pad'], ['skip', 'Skip cleaning. The skin looks fine']]));
  if (s === 'dry') { ask('The skin is wet with alcohol. What next?', '<div class="timer" aria-hidden="true"><i id="wet" style="width:100%"></i></div><p class="small">Drying is sped up here. In the clinic it takes about 30 seconds.</p>' + opts('dry', [['go', 'Pick up the needle'], ['blow', 'Blow on it so it dries faster'], ['touch', 'Feel the vein one more time']])); return wetTimer(); }
  if (s === 'angle') return ask('Anchor the vein and set your needle.', '<label for="ra">Tilt the needle. Judge the angle by eye</label><input type="range" id="ra" min="5" max="90" value="' + G.angle + '" aria-valuetext="' + G.angle + ' degrees"><button type="button" class="quiet" data-a="bev" aria-pressed="' + G.bevel + '">Turn the bevel. Now facing ' + (G.bevel ? 'up' : 'down') + '</button><button type="button" data-a="ins">Ready to go in</button>');
  if (s === 'depth') return ask('Hold the button to go in. Let go when you see blood.', '<button type="button" id="adv" style="min-height:72px;touch-action:none;user-select:none;-webkit-user-select:none">Hold to advance the needle</button><p class="small">Short presses move it a little at a time.</p>');
  if (s === 'fill') return fillPanel();
  if (s === 'out') return ask(G.end.length ? 'What comes next?' : 'All tubes are full. Finish the draw in order.', opts('out', G.ends.filter(function (e) { return G.end.indexOf(e) < 0; }).map(function (e) { return [e, OUT[e][0]]; })));
}
function wetTimer() { every(100, function () { if (!G || G.st !== 'dry') return; G.wet = Math.max(0, G.wet - 0.02); var w = $('#wet'); if (w) w.style.width = G.wet * 100 + '%'; if (!G.wet && w && !w.dataset.d) { w.dataset.d = 1; view(); } }); }

function fillPanel() {
  if (G.cur && G.fillv < 1) return ask('Filling the ' + T[G.cur].name.toLowerCase() + (T[G.cur].bottle ? '' : ' tube'), '<p>Hold the needle still and let the vacuum do the work.</p>' + relBtn());
  if (G.cur) return ask('It is full and off the holder. Mix it.', '<div class="row"><button type="button" data-a="inv">Turn it over gently (' + G.invs + ')</button><button type="button" class="quiet" data-a="shake">Shake it hard</button></div><button type="button" class="quiet" data-a="invok">Set it in the rack</button>' + relBtn());
  ask(G.filled.length ? 'Next tube' : 'Blood is flowing. Which tube goes on first?', '<div class="tubes">' + G.left.map(function (id) { return tubeBtn(id, 'fill'); }).join('') + '</div>' + relBtn());
}
function relBtn() { return G.tq ? '<button type="button" class="quiet" data-a="rel">Fist open, tourniquet off</button>' : ''; }

var OUT = { tube: ['Take the last tube off the holder'], rel: ['Fist open, tourniquet off'], gauze: ['Gauze over the site, needle out, then press'], sharp: ['Lock the safety device and drop the needle in the sharps box'], label: ['Label the tubes now, with the patient watching'], band: ['Check that bleeding stopped, then bandage'],
  recap: ['Put the cap back on the needle', 'Never recap a used needle. That is a common way to get stuck.'], bench: ['Carry the tubes to the lab and label them there', 'Unlabeled tubes get mixed up. Label them before you or the patient leaves the chair.'] };

function act(a, v) {
  var p = G && G.p;
  if (a === 'id') { if (v !== 'ok') { mark('id', 'Ask for the full name and date of birth, and let the patient say them. People answer yes to the wrong name.'); return stage('id', no('Let the patient tell you. A nervous patient may say yes to any name. Try again.')); } return stage('arm', good('Full name and date of birth both match the order.')); }
  if (a === 'arm') {
    if (v === p.bad) { mark('arm', p.why, true); return stage('arm', no(p.why)); }
    G.arm = v; G.need = p.tests.map(function (t) { return t[1]; }); G.shelf = mix(['blue', 'gold', 'green', 'lav', 'gray']); return stage('tubes', good('The ' + v + ' arm is the safe side.')); }
  if (a === 'tsel') { var i = G.sel.indexOf(v); if (i < 0) G.sel.push(v); else G.sel.splice(i, 1); var b = $('.tubes [data-v=' + v + ']'); b.setAttribute('aria-pressed', i < 0); return; }
  if (a === 'tok') {
    var miss = p.tests.filter(function (t) { return G.sel.indexOf(t[1]) < 0; }), extra = G.sel.filter(function (x) { return G.need.indexOf(x) < 0; });
    G.need.forEach(function (x) { missed(x, G.sel.indexOf(x) >= 0); });
    if (miss.length || extra.length) { var w = miss.length ? miss[0][0] + ' needs a different tube. Think about the additive: ' + T[miss[0][1]].add.toLowerCase() + '.' : 'No test here needs the ' + T[extra[0]].name.toLowerCase() + ' tube.'; mark('tubes', p.tests.map(function (t) { return t[0] + ': ' + T[t[1]].name.toLowerCase(); }).join('. ') + '.'); G.fb = no(w); return panel(); }
    G.left = mix(G.need); G.pos = pick([8, 14, 60, 68]); return stage('tie', good('Those are the right tubes. Check that none are expired.')); }
  if (a === 'tie') {
    var inch = G.pos / 10; if (inch < 2.8 || inch > 4.2) { mark('tie', 'You tied it about ' + inch.toFixed(1) + ' inches above the site.'); G.fb = no(inch < 2.8 ? 'Too close to the site. The vein can collapse or bruise. Move it toward the shoulder.' : 'Too far away to fill the vein well. Move it closer to the elbow.'); return panel(); }
    G.tq = Date.now(); every(250, clock); clock(); return stage('vein', good(untimed() ? 'Snug, and easy to pull loose. It should stay on 1 minute at most.' : 'Snug, and easy to pull loose. The clock is running: 1 minute at most.')); }
  if (a === 'use' && !G.vein) { var none = 'You chose a spot with no vein under it. Find a bouncy vein first.'; mark('vein', none); G.fb = no(none); return panel(); }
  if (a === 'use') {
    var vn = D.VEINS.filter(function (x) { return x.id === G.vein; })[0]; if (!vn.ok) { mark('vein', vn.why, vn.unsafe); G.fb = no(vn.name + '. ' + vn.why); G.vein = G.feel = ''; G.finger = null; view(); return panel(); }
    G.site = nearest(G.finger, 'mc');
    return stage('clean', good(vn.name + '. ' + vn.why)); }
  if (a === 'clean') { if (v !== 'ok') { mark('dry', 'Always clean the site. Skin germs can follow the needle in.', true); G.fb = no('Skin germs can follow the needle in. Always clean the site.'); return panel(); } G.wet = 1; return stage('dry'); }
  if (a === 'dry') {
    if (v === 'blow') { mark('dry', 'Blowing puts germs on the clean skin. Let it air dry.'); G.wet = 1; return stage('dry', no('Blowing puts germs back on the skin. Clean it again and let it air dry.')); }
    if (v === 'touch') { mark('dry', 'Touching the site after cleaning means you clean it again.'); G.wet = 1; return stage('dry', no('Now it is not clean. Wipe it again and let it air dry.')); }
    if (G.wet > 0) { mark('dry', 'Wet alcohol stings and can break red cells. Wait until it is dry.'); return stage('dry', no('Still wet. Alcohol stings and can break red cells. Wait for it.')); }
    return stage('angle', good('Clean and dry.')); }
  if (a === 'bev') { G.bevel = !G.bevel; view(); G.fb = ''; panel(); var bb = $('[data-a=bev]'); if (bb) bb.focus(); return; }
  if (a === 'ins') {
    var g = G.angle, w2 = []; if (!G.bevel) { mark('bevel', 'The slanted opening faces up, so the sharp tip enters first.'); w2.push('Turn the bevel up, so the sharp tip enters first.'); }
    if (g < 15 || g > 30) { mark('angle', 'You set it at about ' + g + ' degrees.'); w2.push(g > 30 ? 'That is about ' + g + ' degrees. Too steep, and the needle can go right through the vein. Lower it.' : 'That is about ' + g + ' degrees. Too flat, and the needle can slide along the skin. Raise it.'); }
    if (w2.length) { G.fb = no(w2.join(' ')); return panel(); } G.d = 0; return stage('depth', good('About ' + g + ' degrees, bevel up.')); }
  if (a === 'fill') {
    var want = G.left.slice().sort(byRank)[0]; if (v !== want) { var c = D.carry(v, want); mark('order', c); missed(v, false); G.fb = no(c); return panel(); }
    G.cur = v; G.fillv = 0; G.invs = 0; G.fb = ''; panel(); var tm = every(80, function () { G.fillv = Math.min(1, G.fillv + 0.035); var f = $('#ft'); if (f) f.innerHTML = tubeSvg(G.cur, G.fillv * 0.75).replace(/<\/?svg[^>]*>/g, ''); if (G.fillv >= 1) { clearInterval(tm); panel(); } }); view(); return; }
  if (a === 'inv') { G.invs++; var e = $('[data-a=inv]'); e.textContent = 'Turn it over gently (' + G.invs + ')'; var f = $('#ft'); if (f) f.setAttribute('transform', ftPos(G.invs % 2)); return; }
  if (a === 'shake') { mark('inv', 'Shaking breaks red cells open. The lab would reject the tube.', true); G.fb = no('Never shake. It breaks red cells open and the lab rejects the tube. Turn it over gently.'); return panel(); }
  if (a === 'invok') {
    var r = T[G.cur].inv, nm = T[G.cur].name; if (G.invs < r[0]) { mark('inv', nm + ' needs ' + T[G.cur].invText + ' inversions.'); G.fb = no(G.invs + ' is not enough. ' + nm + ' needs ' + T[G.cur].invText + '.'); return panel(); }
    var fb = good(nm + ' mixed.'); if (G.invs > r[1] + 2) { mark('inv', nm + ' needs ' + T[G.cur].invText + ' inversions. You did ' + G.invs + '.'); fb = no(G.invs + ' is more than you need. ' + nm + ' takes ' + T[G.cur].invText + '.'); }
    G.filled.push(G.cur); G.left.splice(G.left.indexOf(G.cur), 1); G.cur = null;
    if (!G.left.length) { G.ends = mix(['tube', 'gauze', 'sharp', 'label', 'band', 'recap', 'bench'].concat(G.tq ? ['rel'] : [])); return stage('out', fb); } G.fb = fb; view(); return panel(); }
  if (a === 'rel') { offTq(); G.fb = good('Blood keeps flowing without it.'); view(); return panel(); }
  if (a === 'out') return outStep(v);
}
function outStep(v) {
  var e = G.end, has = function (x) { return e.indexOf(x) >= 0; }, bad = function (why, unsafe, k) { mark(k || 'end', why, unsafe); G.fb = no(why); panel(); };
  if (OUT[v][1]) return bad(OUT[v][1], true);
  if (v === 'gauze' && G.tq) return bad('The tourniquet is still on. Pull the needle now and blood leaks out and bruises the arm. Release it first.', true, 'tq');
  if (v === 'gauze' && !has('tube')) return bad('Take the tube off the holder first. The vacuum still pulls while the needle comes out.');
  if ((v === 'sharp' || v === 'label' || v === 'band') && !has('gauze')) return bad('The needle is still in the arm. That has to come first.');
  if ((v === 'label' || v === 'band') && !has('sharp')) return bad('There is an open needle in your hand. Lock it and drop it in the sharps box first.', true);
  if (v === 'rel') offTq(); if (v === 'gauze') G.out = true;
  e.push(v);
  if (has('label') && has('band')) return finish('draw', Object.keys(STEPS).filter(function (k) { return !(k === 'tq' && untimed() && !G.bad.tq); }).map(function (k) { return { s: STEPS[k], ok: !G.bad[k], why: G.bad[k] || '' }; }));
  stage('out', good({ tube: 'No more vacuum pulling on the vein.', rel: 'Pressure is off the vein.', gauze: 'Press firmly and keep the arm straight.', sharp: 'Never recap. Straight into the sharps box.', label: 'Name, date of birth or ID, date, time and your initials. Show the patient.', band: 'Bleeding has stopped.' }[v]));
}
// Needle depth: hold to advance. Vein runs from depth 40 to 80 in the side view.
var hold = 0;
function advance(n) {
  G.d += n; drawNeedle();
  if (G.d > 80) { release(); mark('depth', 'The needle went through the back of the vein. Blood leaks into the tissue and bruises.'); G.d = 0; stage('depth', no('Through the vein. In the clinic: tourniquet off, needle out, press, and start again at a new spot. Here, try again and stop at the first flash of blood.')); }
}
function press() { if (!G || G.st !== 'depth' || hold) return; hold = every(40, function () { advance(0.8); }); }
function release(ev) {
  if (!hold) return; clearInterval(hold); hold = 0; if (!ev || !G || G.st !== 'depth') return; settle();
}
function settle() { if (G.d >= 41) { G.st = 'fill'; stage('fill', good('Flash of blood. Hold it steady with your other hand on the holder.')); } }

// ---- draw pictures ----
// Side view of a needle with its sharp point at x, y. up = the slanted opening faces up. flash = blood in the hub.
function needle(x, y, ang, len, up, flash) {
  var flip = up === false ? -1 : 1, id = 'ndl' + ang + flip;
  return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d949c"/><stop offset=".3" stop-color="#f7f9fa"/><stop offset=".65" stop-color="#b4bbc2"/><stop offset="1" stop-color="#6c737b"/></linearGradient></defs>' +
    '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ang + ') scale(1 ' + flip + ')">' +
    '<path d="M' + -len + ' -7H-25Q-10 -4.5 0 0H' + -len + 'z" fill="url(#' + id + ')" stroke="#6c737b" stroke-width=".6"/>' +
    '<path d="M-26 -6.8Q-11 -4.6 -1 -.3Q-13 -1.6 -26 -6.8z" fill="#dfe4e8" stroke="#6c737b" stroke-width=".5"/><path d="M-23 -5.8Q-15 -4.6 -8 -2.3Q-15 -2.9 -23 -5.8z" fill="#3b4148"/>' +
    '<g transform="translate(' + -len + ' -3.5) scale(1 ' + flip + ')"><path d="M2 -4.5L-8 -7H-26V7H-8L2 4.5z" fill="' + (flash ? '#c8262c' : '#4fae78') + '" stroke="#2c6b48"/><path d="M-26 -11H-31V11H-26z" fill="#3f9466"/><rect x="-112" y="-16" width="81" height="32" rx="5" fill="#dfe9f1" fill-opacity=".85" stroke="#8fa2b3"/><path d="M-106 -10H-38" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M-31 0H-62" stroke="#8b9098" stroke-width="3"/><path d="M-112 -21v42" stroke="#8fa2b3" stroke-width="5" stroke-linecap="round"/></g></g>';
}
function sideView() {
  return '<svg viewBox="0 0 560 400" role="img" aria-label="Side view of the skin, the vein and the needle"><rect width="560" height="400" fill="#eef1f4"/><rect y="230" width="560" height="170" fill="#f0c7a4"/><rect y="230" width="560" height="14" fill="#d9a077"/><rect y="270" width="560" height="40" fill="#6d86c4"/><rect y="275" width="560" height="30" fill="#8e1b22"/>' +
    '<text x="12" y="258" font-size="14" fill="#5a3218">Skin</text><text x="12" y="296" font-size="14" fill="#fff">Vein</text>' + (G.st === 'angle' ? '<g stroke="#6b6b72" stroke-dasharray="4 6" fill="none"><path d="M300 230H70M300 230V40"/></g><text x="74" y="222" font-size="13" fill="#4a4a52">0&deg;</text><text x="308" y="52" font-size="13" fill="#4a4a52">90&deg;</text>' : '') + '<g id="ndl"></g>' + (G.st === 'angle' ? '<clipPath id="lens"><circle cx="470" cy="112" r="72"/></clipPath><circle cx="470" cy="112" r="72" fill="#fff"/><g id="tip" clip-path="url(#lens)"></g><circle cx="470" cy="112" r="72" fill="none" stroke="#4a4a52" stroke-width="4"/><text x="470" y="206" text-anchor="middle" font-size="14" fill="#4a4a52">Close-up of the tip</text>' : '') + '</svg>';
}
function drawNeedle() {
  var g = document.getElementById('ndl'); if (!g) return; var a = G.angle, r = a * Math.PI / 180, L = G.st === 'depth' ? G.d / Math.sin(r) : -4, x0 = G.st === 'depth' ? 250 : 300;
  g.innerHTML = needle(x0 + Math.cos(r) * L, 230 + Math.sin(r) * L, a, 130, G.bevel, G.st === 'depth' && G.d >= 40) + (G.st === 'depth' && G.d >= 40 ? '<text x="400" y="60" font-size="22" font-weight="800" fill="#a3161d">Flash!</text>' : '');
  // The close-up turns with the needle, so the tip stays in the circle.
  var c = document.getElementById('tip'); if (c) c.innerHTML = '<g transform="translate(' + (470 + Math.cos(r) * 48).toFixed(1) + ' ' + (112 + Math.sin(r) * 48).toFixed(1) + ') scale(3.4)">' + needle(0, 0, a, 130, G.bevel) + '</g>';
}
var SITE = 470, INCH = 44;
function ftPos(up) { return up ? 'translate(724 385) rotate(180)' : 'translate(680 265)'; }
// The tourniquet: G.pos is tenths of an inch above the site, 0 to 80. The shoulder is on the left.
function tqAt() { return 'translate(' + (SITE - G.pos / 10 * INCH).toFixed(1) + ' 0)'; }
function tqText() { return 'about ' + (G.pos / 10).toFixed(1) + ' inches above the bend of the elbow'; }
function moveTq(pos) {
  G.pos = Math.max(0, Math.min(80, Math.round(pos))); var b = $('#tqb'); if (!b) return;
  b.setAttribute('transform', tqAt()); b.setAttribute('aria-valuenow', G.pos / 10); b.setAttribute('aria-valuetext', tqText());
}
// What lies under the skin at the bend of the elbow, as points on the left arm. The artery is never drawn.
var UNDER = { mc: [[545, 169], [507, 180], [470, 196], [454, 206], [432, 221], [418, 231]], ce: [[400, 148], [430, 150], [500, 155], [545, 160]], ba: [[400, 255], [418, 254], [500, 250], [560, 245]], ar: [[470, 232], [520, 228], [560, 224]] };
function nearest(p, id) {
  var best = null, bd = 1e9, L = UNDER[id];
  for (var i = 0; i + 1 < L.length; i++) { var a = L[i], b = L[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))), q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = q; } }
  best.d = bd; return best;
}
// The student presses on the arm at p. Finds what is under the fingertip.
function feelAt(p) {
  G.finger = [Math.max(300, Math.min(640, p[0])), Math.max(138, Math.min(272, p[1]))]; G.vein = ''; G.fb = '';
  if (G.finger[0] < 405 || G.finger[0] > 560) G.feel = 'Firm muscle. You are away from the bend of the elbow, where the best veins are.';
  else {
    var id = Object.keys(UNDER).sort(function (a, b) { return nearest(G.finger, a).d - nearest(G.finger, b).d; })[0];
    if (nearest(G.finger, id).d <= 18) { G.vein = id; G.feel = D.VEINS.filter(function (v) { return v.id === id; })[0].feel; } else G.feel = 'Soft, with no bounce. There is no vein right here.';
  }
  view(); panel();
}
function armView() {
  // Seen from above, palm up. The left arm has the thumb at the top; the right arm is the mirror image.
  var f = G.arm === 'right', Y = function (y) { return f ? 400 - y : y; }, puffy = G.tq ? 0.5 : 0.12, at = G.site;
  // The view moves in on the elbow while the student feels for a vein.
  var s = '<svg viewBox="' + (G.st === 'vein' ? '290 120 360 160' : '0 0 900 400') + '" ' + (G.st === 'vein' ? 'class="press" ' : '') + 'role="' + (G.st === 'tie' ? 'group' : 'img') + '" aria-label="' + (G.arm ? 'Patient\'s ' + G.arm + ' arm, palm up' : 'Arm rest on the draw chair') + '"><rect width="900" height="400" fill="#c9cdd3"/><rect y="105" width="900" height="195" fill="#4f5a68"/><rect y="105" width="900" height="8" fill="#6d7a8a"/>';
  if (G.arm) {
    s += '<g' + (f ? ' transform="matrix(1 0 0 -1 0 400)"' : '') + '><path d="M0 96Q150 92 300 118Q400 134 470 134Q560 122 640 144Q700 154 742 158L752 252Q680 256 620 272Q540 292 470 276Q380 272 300 290Q150 312 0 308z" fill="#dba884" stroke="#a87350" stroke-width="2"/>' +
      '<path d="M738 158Q752 128 786 104Q804 96 808 110Q808 126 790 144L806 160L872 158Q886 160 884 171Q882 180 868 180L890 184Q900 188 898 197Q896 206 886 206L880 208Q890 214 886 223Q882 230 872 229L858 230Q868 238 862 246Q856 252 846 250L800 250Q770 256 748 252z" fill="#dba884" stroke="#a87350" stroke-width="2"/>' +
      '<path d="M0 96Q110 94 130 100Q142 200 130 306Q60 310 0 308z" fill="#7a8797"/><g fill="none" stroke="#5570b0" stroke-linecap="round" opacity="' + puffy + '"><path d="M180 150Q320 142 430 150Q560 158 730 186" stroke-width="9"/><path d="M180 262Q320 262 418 254Q560 246 730 226" stroke-width="9"/><path d="M560 166Q500 178 470 196Q440 216 380 256" stroke-width="13"/></g><path d="M462 140Q478 200 466 272" fill="none" stroke="#a87350" stroke-width="2" opacity=".6"/></g>';
    if (G.st === 'tie') s += '<g stroke="#17171a" stroke-width="2"><path d="M' + SITE + ' 340H' + (SITE - 8 * INCH) + '"/>' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return '<path d="M' + (SITE - i * INCH) + ' 332v16"/>'; }).join('') + '</g><text x="' + (SITE + 12) + '" y="346" font-size="17" fill="#17171a">Bend of the elbow</text>';
    if (G.st === 'tie' || G.tq) { var drag = G.st === 'tie'; s += '<g id="tqb" transform="' + tqAt() + '"' + (drag ? ' class="grab" role="slider" tabindex="0" aria-label="Tourniquet, inches above the bend of the elbow" aria-valuemin="0" aria-valuemax="8" aria-valuenow="' + G.pos / 10 + '" aria-valuetext="' + tqText() + '"' : '') + '>' +
      // The clear box makes the band wide enough for a fingertip.
      (drag ? '<rect x="-60" y="84" width="120" height="232" fill="transparent"/>' : '') + '<rect class="band" x="-11" y="104" width="22" height="192" rx="6" fill="#e06a1c"/><path d="M0 200l34 -16v14l-30 12z" fill="#c25410"/>' +
      (drag ? '<path d="M-20 140l-12 10 12 10M20 140l12 10-12 10" fill="none" stroke="#17171a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</g>'; }
    if (G.st === 'vein' && G.finger) s += '<g transform="translate(' + G.finger[0] + ' ' + Y(G.finger[1]) + ')"><ellipse rx="10" ry="12" fill="#e8f1fa" fill-opacity=".75" stroke="#17171a" stroke-width="2"/><circle r="2" fill="#17171a"/></g>';
    if (G.st === 'dry') s += '<circle cx="' + at[0] + '" cy="' + Y(at[1]) + '" r="34" fill="#fff" opacity="' + (G.wet > 0 ? 0.5 : 0.12) + '"/>';
    if ((G.st === 'fill' || G.st === 'out') && !G.out) s += '<g transform="translate(' + at[0] + ' ' + Y(at[1]) + ')"><ellipse rx="5" ry="3" fill="#a8704c"/><path d="M0 0L48 -5" stroke="#7d848c" stroke-width="5"/><path d="M0 -.6L48 -5.6" stroke="#f1f4f6" stroke-width="2"/><g transform="rotate(-6 48 -5)"><path d="M46 -9l8 -3h14v14h-14l-8 -3z" fill="#4fae78" stroke="#2c6b48"/><rect x="68" y="-20" width="84" height="30" rx="5" fill="#dfe9f1" fill-opacity=".9" stroke="#8fa2b3"/><path d="M152 -25v40" stroke="#8fa2b3" stroke-width="5" stroke-linecap="round"/></g></g>';
    if (G.out) s += '<rect x="' + (at[0] - 24) + '" y="' + (Y(at[1]) - 22) + '" width="48" height="44" rx="4" fill="#fff" stroke="#b9b9be"/>';
    if (G.st === 'fill' && G.cur) s += '<g id="ft" transform="' + ftPos(0) + '">' + tubeSvg(G.cur, G.fillv * 0.75).replace(/<\/?svg[^>]*>/g, '') + '</g>';
    G.filled.forEach(function (id, i) { s += '<g transform="translate(' + (20 + i * 44) + ' 285) scale(.9)">' + tubeSvg(id).replace(/<\/?svg[^>]*>/g, '') + '</g>'; });
  }
  return s + '</svg>';
}

// ---- events ----
var START = { match: startMatch, rack: startRack, draw: startDraw, what: startWhat };
app.addEventListener('click', function (e) {
  if (e.target.id === 'adv') { if (e.detail === 0 && !G.key) { advance(8); if (G.st === 'depth') settle(); } return; }
  var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a, v = b.dataset.v;
  if (a === 'home') { home(); focusHead(); } else if (a === 'guide') guide(); else if (a === 'play') { stopAll(); START[v](); }
  else if (a === 'm') ansMatch(v); else if (a === 'mn') { G.i++; nextMatch(); }
  else if (a === 'r') tapRack(v); else if (a === 'rn') { G.i++; nextRack(); }
  else if (a === 'w') ansWhat(v); else if (a === 'wn') { G.i++; nextWhat(); }
  else if (G && G.k === 'draw') { act(a, v); }
});
app.addEventListener('pointerdown', function (e) { if (e.target.id === 'adv') { e.preventDefault(); press(); } });
['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, release); }); addEventListener('blur', release);
app.addEventListener('keydown', function (e) { if (e.target.id === 'adv' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); G.key = true; press(); } });
addEventListener('keyup', function (e) { if (G) G.key = false; if (hold) { e.preventDefault(); release(e); } });
// Drag the tourniquet along the arm. The band stays under the pointer.
var tqDrag = null;
function armX(e) { var v = $('#view svg'), m = v.getScreenCTM(); return (e.clientX - m.e) / m.a; }
app.addEventListener('pointerdown', function (e) {
  if (!G || G.st !== 'tie' || e.button || !e.target.closest('#tqb')) return;
  e.preventDefault(); var b = $('#tqb'); b.focus({ preventScroll: true }); b.classList.add('on'); tqDrag = { id: e.pointerId, off: armX(e) - (SITE - G.pos / 10 * INCH) };
});
addEventListener('pointermove', function (e) { if (tqDrag && tqDrag.id === e.pointerId && G && G.st === 'tie') moveTq((SITE - armX(e) + tqDrag.off) / INCH * 10); });
['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function (e) { if (!tqDrag || tqDrag.id !== e.pointerId) return; tqDrag = null; var b = $('#tqb'); if (b) b.classList.remove('on'); }); });
// Without this, a touch screen treats the drag as a scroll and cuts it off.
app.addEventListener('touchstart', function (e) { if (e.target.closest('.grab')) e.preventDefault(); }, { passive: false });
app.addEventListener('pointerdown', function (e) {
  if (!G || G.st !== 'vein' || e.button || !e.target.closest('.press')) return;
  var m = $('#view svg').getScreenCTM(), y = (e.clientY - m.f) / m.d; feelAt([(e.clientX - m.e) / m.a, G.arm === 'right' ? 400 - y : y]);
});
addEventListener('keydown', function (e) {
  if (!G || G.st !== 'vein' || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  var d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!d) return;
  e.preventDefault(); var p = G.finger || [524, 200]; feelAt(G.finger ? [p[0] + d[0], p[1] + (G.arm === 'right' ? -d[1] : d[1])] : p);
});
// Arrow keys move the band the way they point, wherever the focus is on this step.
addEventListener('keydown', function (e) {
  if (!G || G.st !== 'tie' || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  var d = { ArrowLeft: 2, ArrowRight: -2 }[e.key]; if (d) { e.preventDefault(); moveTq(G.pos + d); }
});
app.addEventListener('contextmenu', function (e) { if (e.target.id === 'adv' || e.target.closest('.grab')) e.preventDefault(); });
app.addEventListener('input', function (e) {
  var t = e.target;
  if (t.id === 'ra') { G.angle = +t.value; t.setAttribute('aria-valuetext', G.angle + ' degrees'); drawNeedle(); }
});
app.addEventListener('change', function (e) {
  if (e.target.id === 'ut') { var d = load(); d.untimed = e.target.checked; store(d); }
});
ACCT.onChange(function () { if (G) hud(); else if ($('.games')) home(); });
home();
})();
