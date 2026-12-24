// Patient education practice. Cases live in data.js. Every choice is answered right away, and the first answer is final.
// Saved on this device only: best scores and which cases were played. XP goes through game/game.js when the student is signed in.
(function () {
'use strict';
var D = window.TEACH, app = document.getElementById('app'), KEY = 'clinicday1_teach', G = null;
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function $(s) { return app.querySelector(s); }

// ---- saved data ----
// mem keeps the page working when the browser blocks storage.
var mem = null;
function load() { if (mem) return mem; var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!d || typeof d !== 'object') d = {}; if (!d.p || typeof d.p !== 'object') d.p = {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { mem = d; } }
function mine(d) { var k = ACCT.id() || 'guest', p = d.p[k]; if (!p || typeof p !== 'object') p = d.p[k] = {}; ['best', 'seen'].forEach(function (x) { if (!p[x] || typeof p[x] !== 'object') p[x] = {}; }); return p; }
function hud() { var n = ACCT.id(); if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 }); }
function focusHead() { var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); if (scrollY > 80) scrollTo(0, 0); }

// ---- start screen ----
function home() {
  G = null; var p = mine(load()), n = ACCT.id();
  app.innerHTML = '<div><h1 tabindex="-1" data-f>Patient education practice</h1><p>Teach what the provider ordered, check that the patient understood and know what to pass on.</p></div>' +
    '<div data-acct></div>' + (n ? '<p class="small">Your first finished round of each topic each day earns XP.</p>' : '') +
    '<div class="games">' + Object.keys(D).map(function (k) { var g = D[k], b = p.best[k], c = g.cases.length;
      return '<section class="game">' + art(k) + '<h2>' + g.n + '</h2><p>' + g.d + '</p><p class="best">' + (c > 1 ? c + ' patients, one each round' : c + ' review, ' + g.cases[0].steps.length + ' choices') + (b ? '. Your best: ' + b[0] + ' of ' + b[1] : '') + '</p><button type="button" data-a="play" data-v="' + k + '">Start ' + g.n.toLowerCase() + '</button></section>'; }).join('') + '</div>' +
    '<div><button type="button" class="quiet" data-a="guide">How to teach a patient</button></div>' +
    '<p class="small">Every patient and order is made up. At work, teach only what your provider ordered, using your office’s approved materials.</p>';
  ACCT.paint(); hud();
}
function art(k) {
  var i = { home: '<rect x="64" y="34" width="76" height="52" rx="24" fill="#ffd9a0"/><path d="M84 60h36M90 50v20M102 50v20M114 50v20" />', diet: '<circle cx="102" cy="60" r="42" fill="#fff"/><path d="M102 18v84M102 60h42"/><path d="M102 18a42 42 0 0 0 0 84z" fill="#9ed39e"/><path d="M102 60h42a42 42 0 0 1-42 42z" fill="#ffd23f"/>', refer: '<rect x="30" y="34" width="54" height="52" rx="6" fill="#fff"/><rect x="134" y="34" width="54" height="52" rx="6" fill="#8fc1ff"/><path d="M90 60h36m-12-12 12 12-12 12" fill="none"/>', self: '<circle cx="102" cy="42" r="20" fill="#8fc1ff"/><path d="M62 104c0-26 18-38 40-38s40 12 40 38z" fill="#8fc1ff"/>', paper: '<rect x="62" y="12" width="80" height="96" rx="5" fill="#fff"/><path d="M76 34h52M76 52h52M76 70h52M76 88h30" stroke="#8b9098" stroke-width="5"/>' }[k];
  return '<svg viewBox="0 0 204 120" aria-hidden="true" stroke="#17171a" stroke-width="3">' + i + '</svg>';
}

// ---- one round: one patient, one choice at a time ----
function start(k) {
  var d = load(), seen = mine(d).seen, c = mix(D[k].cases).sort(function (a, b) { return (seen[a.id] || 0) - (seen[b.id] || 0); })[0];
  seen[c.id] = (+seen[c.id] || 0) + 1; store(d);
  G = { k: k, c: c, i: 0, R: [] }; step();
}
function step() {
  var c = G.c, s = c.steps[G.i]; if (!s) return finish();
  G.done = false; G.o = mix([0, 1, 2]);
  app.innerHTML = '<div class="case"><div class="top"><span>Choice ' + (G.i + 1) + ' of ' + c.steps.length + '</span><button type="button" class="quiet" data-a="home">Leave activity</button></div>' +
    '<h2>' + esc(c.who) + '</h2><div class="req"><b>' + (G.k === 'paper' ? 'Your task' : 'Provider’s order') + '</b><ul>' + c.order.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
    (s.say ? '<p class="says">' + esc(s.say) + '</p>' : '') + '<p class="ask" tabindex="-1" data-f>' + esc(s.q) + '</p>' +
    '<div class="opts">' + G.o.map(function (i) { return '<button type="button" data-a="pick" data-v="' + i + '">' + esc(s.o[i][0]) + '</button>'; }).join('') + '</div><div id="fb" aria-live="polite"></div></div>';
  focusHead();
}
function pickOne(v) {
  if (G.done) return; G.done = true;
  var s = G.c.steps[G.i], ok = v === 0, best = s.o[0];
  [].forEach.call(app.querySelectorAll('[data-a=pick]'), function (b) { b.disabled = true; var i = +b.dataset.v; if (i === 0) b.classList.add('good'); else if (i === v) b.classList.add('bad'); });
  G.R.push({ s: s.s, ok: ok, a: '4.03', why: 'Best choice: ' + best[0] + (/[.?!]”?$/.test(best[0]) ? ' ' : '. ') + 'Why: ' + best[1] });
  $('#fb').innerHTML = '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + (ok ? 'Best choice' : 'Not the best choice') + '</b><p>' + esc(s.o[v][1]) + '</p>' +
    (ok ? '' : '<p><strong>Better:</strong> ' + esc(best[0]) + '<br>' + esc(best[1]) + '</p>') + '</div><div class="row" style="margin-top:12px"><button type="button" data-a="next">' + (G.i + 1 < G.c.steps.length ? 'Next' : 'See results') + '</button></div>';
  var n = $('#fb button'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
}
function finish() {
  var k = G.k, R = G.R, d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p.best[k], best = !b || right / R.length > b[0] / b[1], n = ACCT.id();
  if (best) p.best[k] = [right, R.length]; store(d);
  if (n) ACCT.round('Patient education: ' + D[k].n, R);
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per topic and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'teach-' + day, i: k, mode: 'practice' }, { k: 'teach' }, R);
  }
  var pct = right / R.length;
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + D[k].n + '</h1><p>' + esc(G.c.who) + '</p></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' +
    (pct === 1 ? 'Every one was the best choice.' : pct >= 0.8 ? 'Strong work. Look over what you missed.' : 'Read the notes below, then try again.') + (best && b ? ' New best score.' : '') + '</p></div>' +
    '<ul class="score">' + R.map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">' + (D[k].cases.length > 1 ? 'Next patient' : 'Go again') + '</button><button type="button" class="quiet" data-a="home">All topics</button></div>';
  G = null; hud(); focusHead();
}
function guide() {
  G = null;
  app.innerHTML = '<div class="top"><h1 tabindex="-1" data-f>How to teach a patient</h1><button type="button" class="quiet" data-a="home">All topics</button></div><ol class="steps">' +
    window.TEACH_GUIDE.map(function (x) { return '<li><b>' + esc(x[0]) + '.</b> ' + esc(x[1]) + '</li>'; }).join('') + '</ol>';
  focusHead();
}

app.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a, v = b.dataset.v;
  if (a === 'home') { home(); focusHead(); } else if (a === 'guide') guide(); else if (a === 'play') start(v);
  else if (!G) return; else if (a === 'pick') pickOne(+v); else if (a === 'next') { G.i++; step(); }
});
window.TEACH_T = { game: function () { return G; } };
ACCT.onChange(function () { if (!G && $('.games')) home(); });
home();
})();
