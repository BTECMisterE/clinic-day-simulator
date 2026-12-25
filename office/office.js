// Office skills practice. Topics are built in data.js. Every answer is checked right away, and the first answer is final.
// Saved on this device only: best scores. XP goes through game/game.js when the student is signed in.
(function () {
'use strict';
var D = window.OFFICE, app = document.getElementById('app'), KEY = 'clinicday1_office', G = null;
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function $(s) { return app.querySelector(s); }
function all(s) { return [].slice.call(app.querySelectorAll(s)); }

// ---- saved data ----
// mem keeps the page working when the browser blocks storage.
var mem = null;
function load() { if (mem) return mem; var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!d || typeof d !== 'object') d = {}; if (!d.p || typeof d.p !== 'object') d.p = {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { mem = d; } }
function mine(d) { var k = ACCT.id() || 'guest', p = d.p[k]; if (!p || typeof p !== 'object') p = d.p[k] = {}; if (!p.best || typeof p.best !== 'object') p.best = {}; return p; }
function hud() { var n = ACCT.id(); if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 }); }
function focusHead() { var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); if (scrollY > 80) scrollTo(0, 0); }

// ---- start screen ----
function home() {
  G = null; var p = mine(load());
  app.innerHTML = '<div><h1 tabindex="-1" data-f>Office skills</h1><p>The paperwork, money, supplies and safety jobs that keep a clinic running.</p></div><div data-acct></div>' + (ACCT.id() ? '<p class="small">Your first finished round of each topic each day earns XP.</p>' : '') +
    '<div class="games">' + Object.keys(D).map(function (k) { var g = D[k], b = p.best[k]; return '<section class="game">' + art(k) + '<h2>' + g.n + '</h2><p>' + g.d + '</p><p class="best">' + g.ch + '. 6 tasks' + (b ? '. Your best: ' + b[0] + ' of ' + b[1] : '') + '</p><button type="button" data-a="play" data-v="' + k + '">Start ' + g.n.toLowerCase() + '</button></section>'; }).join('') + '</div>' +
    '<p class="small">Names, checks and numbers are made up, and most change every round. At work, follow your office’s own policy.</p>';
  ACCT.paint(); hud();
}
function art(k) {
  var i = { filing: '<path d="M52 30h34l8 10h58v62H52z" fill="#ffd9a0"/><path d="M52 54h100"/>', deposit: '<rect x="40" y="32" width="124" height="60" rx="5" fill="#cfe8cf"/><path d="M52 50h50M52 66h70M124 80h30"/><rect x="128" y="44" width="26" height="14" fill="#fff"/>', supplies: '<rect x="46" y="58" width="48" height="42" fill="#ffd9a0"/><rect x="104" y="58" width="48" height="42" fill="#8fc1ff"/><rect x="74" y="16" width="48" height="42" fill="#fff"/><path d="M90 58v14M98 16v14M128 58v14"/>', writing: '<rect x="62" y="12" width="80" height="96" rx="5" fill="#fff"/><path d="M76 34h30M76 52h52M76 68h52M76 90h26" stroke="#8b9098" stroke-width="5"/>', safety: '<path d="M102 12l46 48-46 48-46-48z" fill="#fff" stroke="#c8141e" stroke-width="6"/><path d="M102 38v28M102 78v6" stroke-width="8"/>' }[k];
  return '<svg viewBox="0 0 204 120" aria-hidden="true" stroke="#17171a" stroke-width="3">' + i + '</svg>';
}

// ---- one round ----
function start(k) { G = { k: k, L: D[k].make(), i: 0, R: [] }; step(); }
function step() {
  var s = G.L[G.i]; if (!s) return finish();
  G.done = false;
  if (s.order) do { G.o = mix(s.order); } while (G.o.join() === s.order.join()); else G.o = mix((s.o || s.tick || []).map(function (_, i) { return i; }));
  app.innerHTML = '<div class="case"><div class="top"><span>' + D[G.k].n + ': task ' + (G.i + 1) + ' of ' + G.L.length + '</span><button type="button" class="quiet" data-a="home">Leave activity</button></div>' +
    '<p class="ask" tabindex="-1" data-f>' + esc(s.q) + '</p>' + (s.doc || '') + '<div id="ans">' + answer(s) + '</div><div id="fb" aria-live="polite"></div></div>';
  if (s.order) files(); focusHead();
}
function answer(s) {
  var go = '<div class="row" style="margin-top:12px"><button type="button" data-a="check">Check my answer</button></div>';
  if (s.o) return '<div class="opts">' + G.o.map(function (i) { return '<button type="button" data-a="pick" data-v="' + i + '">' + esc(s.o[i][0]) + '</button>'; }).join('') + '</div>';
  if (s.tick) return '<div class="opts">' + G.o.map(function (i) { return '<button type="button" data-a="tick" data-v="' + i + '" aria-pressed="false">' + esc(s.tick[i][0]) + '</button>'; }).join('') + '</div>' + go;
  if (s.num) return '<div class="nums">' + s.num.map(function (x, i) { return '<label>' + esc(x[0]) + '<input id="n' + i + '" inputmode="decimal" autocomplete="off"></label>'; }).join('') + '</div>' + go;
  return '<ol class="files" id="files"></ol>' + go;
}
// The list to put in order. After a move the same button keeps the focus, so it can be pressed again.
function files(at, dir) {
  $('#files').innerHTML = G.o.map(function (x, i) { return '<li><span>' + esc(x) + '</span>' + [['up', -1, '↑'], ['down', 1, '↓']].map(function (d) { return '<button type="button" class="quiet" data-a="move" data-v="' + i + '" data-d="' + d[1] + '" aria-label="Move ' + esc(x) + ' ' + d[0] + '"' + (G.o[i + d[1]] === undefined ? ' disabled' : '') + '>' + d[2] + '</button>'; }).join('') + '</li>'; }).join('');
  if (at !== undefined) { var b = $('[data-v="' + at + '"][data-d="' + dir + '"]'); if (b.disabled) b = $('[data-v="' + at + '"][data-d="' + -dir + '"]'); b.focus(); }
}
var val = function (x) { return parseFloat(String(x).replace(/[$,\s]/g, '')); }, show = function (n) { return n % 1 ? n.toFixed(2) : String(n); };
function mark(v) {
  if (G.done) return;
  var s = G.L[G.i], ok, best, why;
  if (s.o) { ok = v === 0; best = s.o[0][0]; why = s.o[0][1]; all('[data-a=pick]').forEach(function (b) { var i = +b.dataset.v; if (i === 0) b.classList.add('good'); else if (i === v) b.classList.add('bad'); }); }
  else if (s.tick) { var on = all('[data-a=tick]'); if (!on.some(function (b) { return b.getAttribute('aria-pressed') === 'true'; })) return say('Choose at least one first.');
    ok = true; on.forEach(function (b) { var want = s.tick[+b.dataset.v][1], got = b.getAttribute('aria-pressed') === 'true'; if (want) b.classList.add('good'); else if (got) b.classList.add('bad'); if (want !== got) ok = false; }); best = s.tick.filter(function (x) { return x[1]; }).map(function (x) { return x[0]; }).join('; '); why = s.why; }
  else if (s.num) { var V = s.num.map(function (_, i) { return val($('#n' + i).value); }); if (V.some(isNaN)) return say('Fill in every box with a number.');
    ok = true; s.num.forEach(function (x, i) { var y = Math.abs(V[i] - x[1]) < 0.005; $('#n' + i).classList.add(y ? 'good' : 'bad'); if (!y) ok = false; }); best = s.num.map(function (x) { return x[0] + ': ' + show(x[1]); }).join('. '); why = s.why; }
  else { ok = G.o.join() === s.order.join(); all('#files li').forEach(function (l, i) { l.classList.add(G.o[i] === s.order[i] ? 'good' : 'bad'); }); best = s.order.map(function (x, i) { return (i + 1) + '. ' + x; }).join('  '); why = s.why; }
  G.done = true; all('#ans button, #ans input').forEach(function (e) { e.disabled = true; }); var c = $('[data-a=check]'); if (c) c.remove();
  var ref = 'Hartman p' + (/–|and/.test(s.pg) ? 'p' : '') + '. ' + s.pg;
  G.R.push({ s: s.s, ok: ok, a: D[G.k].a, why: 'Right answer: ' + best + (/[.?!]$/.test(best) ? ' ' : '. ') + 'Why: ' + why + ' (' + ref + ')' });
  $('#fb').innerHTML = '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + (ok ? 'Right' : 'Not quite') + '</b>' + (s.o && !ok ? '<p>' + esc(s.o[v][1]) + '</p>' : '') + (ok ? '' : '<p><strong>Right answer:</strong> ' + esc(best) + '</p>') + '<p>' + esc(why) + ' <span class="small">(' + ref + ')</span></p></div><div class="row" style="margin-top:12px"><button type="button" data-a="next">' + (G.i + 1 < G.L.length ? 'Next' : 'See results') + '</button></div>';
  var n = $('#fb button'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
}
function say(t) { $('#fb').innerHTML = '<div class="fb"><p>' + t + '</p></div>'; }
function finish() {
  var k = G.k, R = G.R, d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p.best[k], best = !b || right / R.length > b[0] / b[1], n = ACCT.id(), pct = right / R.length;
  if (best) p.best[k] = [right, R.length]; store(d);
  if (n) ACCT.round('Office skills: ' + D[k].n, R);
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per topic and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'office-' + day, i: k, mode: 'practice' }, { k: 'office' }, R);
  }
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + D[k].n + '</h1></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' + (pct === 1 ? 'Every task was right.' : pct >= 0.8 ? 'Strong work. Look over what you missed.' : 'Read the notes below, then try again.') + (best && b ? ' New best score.' : '') + '</p></div>' +
    '<ul class="score">' + R.map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">Go again</button><button type="button" class="quiet" data-a="home">All topics</button></div>';
  G = null; hud(); focusHead();
}

app.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a, v = b.dataset.v;
  if (a === 'home') { home(); focusHead(); } else if (a === 'play') start(v); else if (!G) return;
  else if (a === 'pick') mark(+v); else if (a === 'check') mark(); else if (a === 'next') { G.i++; step(); }
  else if (a === 'tick') b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
  else if (a === 'move') { var i = +v, j = i + +b.dataset.d, x = G.o[i]; G.o[i] = G.o[j]; G.o[j] = x; files(j, +b.dataset.d); }
});
app.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') mark(); });
window.OFFICE_T = { game: function () { return G; } };
ACCT.onChange(function () { if (!G && $('.games')) home(); });
home();
})();
