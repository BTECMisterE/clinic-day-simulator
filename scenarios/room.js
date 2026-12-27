// Supply room and patient visits. The facts live in data.js (cabinets and trays) and visits.js (the visits).
// Best scores and a half-finished visit are kept on this device. When the student is signed in, account.js saves each
// finished round and game/game.js adds XP. The first answer to each step is the one that counts.
(function () {
'use strict';
var D = window.ROOM, V = window.VISITS, app = document.getElementById('app'), KEY = 'clinicday1_room', G = null, S = null;
var GAMES = { pack: { n: 'Pack the tray', d: 'Read the order, open the cabinets and collect only what it calls for.' }, find: { n: 'Find the supply', d: 'Read what a supply does, then find it in the right cabinet.' } };
var AREA = { ppe: '3.01', vit: '3.04', lab: '3.03', spec: '3.03', test: '3.03', med: '3.06', cold: '3.06', em: '4.05' };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function $(s) { return app.querySelector(s); }
function visit(k) { return V.filter(function (v) { return v.id === k; })[0]; }
function title(k) { return (GAMES[k] || visit(k)).n; }
function name(i) { return D.ITEMS[i].n; }
function low(s) { return /^[A-Z][a-z]/.test(s) && !/^(Snellen|Monday)/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
function items(l) { return l.map(function (i) { return low(name(i)); }).join(', '); }

// ---- saved data. mem keeps the page working when the browser blocks storage. ----
var mem = null;
function load() { if (mem) return mem; var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!d || typeof d !== 'object') d = {}; if (!d.p || typeof d.p !== 'object') d.p = {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { mem = d; } }
function mine(d) { var k = ACCT.id() || 'guest', p = d.p[k]; if (!p || typeof p !== 'object') p = d.p[k] = {}; if (!p.best) p.best = {}; return p; }
// The visit left half finished, if the visit still has that step.
function saved(p) { var o = p.open, v = o && visit(o.k); return v && Array.isArray(o.R) && o.i > 0 && o.i < v.steps.length ? o : null; }
function hud() { var n = ACCT.id(); if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 }); }
function focusHead() { var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); if (scrollY > 80) scrollTo(0, 0); }

// ---- pictures ----
var PIC = {
  box: '<path d="M8 22h48v32H8z" fill="C" stroke="#333"/><path d="M8 22l6-10h36l6 10" fill="#fff" stroke="#333"/><path d="M22 20q10-14 20 0z" fill="C" stroke="#333"/><path d="M16 34h32v10H16z" fill="#fff"/>',
  bottle: '<path d="M26 6h12v9H26z" fill="#555"/><path d="M20 15h24q4 3 4 8v35H16V23q0-5 4-8z" fill="C" stroke="#333"/><path d="M20 30h24v16H20z" fill="#fff"/>',
  vial: '<path d="M23 8h18v9H23z" fill="C" stroke="#333"/><path d="M25 17h14v5q6 2 6 8v26H19V30q0-6 6-8z" fill="#eef6fb" stroke="#333"/><path d="M19 36h26v13H19z" fill="C"/>',
  tube: '<path d="M24 6h16v13H24z" fill="C" stroke="#333"/><path d="M26 19h12v33q0 7-6 7t-6-7z" fill="#eef6fb" stroke="#333"/><path d="M27 34h10v14H27z" fill="#fff" stroke="#999"/>',
  packet: '<path d="M12 10h40v44H12z" fill="C" stroke="#333"/><path d="M12 16h40M12 48h40" stroke="#333" stroke-dasharray="3 2"/><path d="M19 25h26v14H19z" fill="#fff" stroke="#999"/>',
  roll: '<path d="M32 12q22 0 22 20t-22 20H14v-8" fill="C" stroke="#333"/><ellipse cx="32" cy="32" rx="22" ry="20" fill="C" stroke="#333"/><ellipse cx="32" cy="32" rx="8" ry="7" fill="#fff" stroke="#333"/>',
  tool: '<path d="M12 50L38 24" stroke="#333" stroke-width="9" stroke-linecap="round"/><path d="M12 50L38 24" stroke="C" stroke-width="6" stroke-linecap="round"/><circle cx="44" cy="18" r="11" fill="C" stroke="#333"/><circle cx="44" cy="18" r="5" fill="#fff" stroke="#333"/>',
  machine: '<rect x="8" y="12" width="48" height="40" rx="6" fill="C" stroke="#333"/><rect x="14" y="18" width="36" height="18" rx="2" fill="#d7ecd0" stroke="#333"/><path d="M17 28h8l3-6 4 11 3-5h11" fill="none" stroke="#22682a" stroke-width="2"/><circle cx="20" cy="44" r="3" fill="#fff"/><circle cx="32" cy="44" r="3" fill="#fff"/><circle cx="44" cy="44" r="3" fill="#a3161d"/>',
  kit: '<path d="M24 14v-5h16v5" fill="none" stroke="#333" stroke-width="3"/><rect x="7" y="14" width="50" height="40" rx="4" fill="C" stroke="#333"/><rect x="17" y="24" width="30" height="20" fill="#fff"/><path d="M22 30h20M22 37h13" stroke="#555" stroke-width="2"/>',
  bag: '<path d="M14 14q18 6 36 0l4 42H10z" fill="C" stroke="#333"/><circle cx="32" cy="36" r="11" fill="#fff"/><path d="M32 29v7l-6 5M32 36l6 5" stroke="#333" stroke-width="3" fill="none"/>',
  cup: '<path d="M13 16h38l-6 40H19z" fill="C" stroke="#333"/><rect x="10" y="9" width="44" height="8" rx="2" fill="#fff" stroke="#333"/>',
  syringe: '<g transform="rotate(45 32 32)"><path d="M30 4h4v12h-4z" fill="#777"/><path d="M24 3h16v3H24z" fill="#333"/><path d="M25 15h14v28H25z" fill="C" stroke="#333"/><path d="M29 22h10M29 28h10M29 34h10" stroke="#333"/><path d="M32 43v18" stroke="#333" stroke-width="2"/></g>',
  cloth: '<path d="M8 20h48v34H8z" fill="C" stroke="#333"/><path d="M8 20l8-9h48l-8 9M8 31h48M8 42h48" fill="none" stroke="#333"/>',
  // Pictures for single items, by item id. Everything else uses its shape above.
  steth: '<path d="M18 8v14q0 12 11 12t11-12V8M29 34v8q0 12 11 12t11-12v-5" fill="none" stroke="C" stroke-width="4"/><circle cx="51" cy="32" r="7" fill="#dfe5ea" stroke="#333" stroke-width="2"/>',
  watch: '<path d="M24 4h16v56H24z" fill="#7a5a3c" stroke="#333"/><circle cx="32" cy="32" r="16" fill="#fff" stroke="C" stroke-width="4"/><path d="M32 32V22M32 32l7 4" stroke="#333" stroke-width="2"/><path d="M32 32l-6 9" stroke="#a3161d"/>',
  eye: '<path d="M6 22h52v12q0 10-12 10-9 0-14-9-5 9-14 9Q6 44 6 34z" fill="C" stroke="#333" stroke-width="2"/><path d="M6 26L1 22M58 26l5-4" stroke="#333" stroke-width="3"/>',
  occ: '<path d="M29 34h6v26h-6z" fill="#8b9098" stroke="#333"/><circle cx="32" cy="22" r="17" fill="C" stroke="#333"/>',
  oto: '<path d="M26 30h12v30H26z" fill="C" stroke="#333"/><path d="M20 14h22v16H20z" fill="#6b6b72" stroke="#333"/><path d="M42 16l16 4v5l-16 4z" fill="#17171a"/>',
  pen: '<g transform="rotate(35 32 32)"><path d="M8 27h38v10H8z" fill="C" stroke="#777"/><path d="M46 25h6v14h-6z" fill="#dfe5ea" stroke="#333"/><path d="M53 26l10-5v22l-10-5z" fill="#ffe08a"/></g>',
  hammer: '<path d="M30 24h5v36h-5z" fill="#8b9098" stroke="#333"/><path d="M14 10h36l-6 16H20z" fill="C" stroke="#333"/>',
  sciss: '<path d="M20 44L46 8M44 44L18 8" stroke="C" stroke-width="5"/><circle cx="16" cy="50" r="8" fill="none" stroke="#333" stroke-width="4"/><circle cx="48" cy="50" r="8" fill="none" stroke="#333" stroke-width="4"/>',
  specu: '<path d="M8 20q24-4 40 6v4q-18-5-40 0zM8 42q24 2 40-8v-3q-18 0-40 4z" fill="C" stroke="#333"/><path d="M46 28h8l4 28h-7z" fill="C" stroke="#333"/>',
  scrub: '<rect x="8" y="16" width="48" height="16" rx="6" fill="C" stroke="#333"/><path d="M13 32v14M19 32v14M25 32v14M31 32v14M37 32v14M43 32v14M50 32v14" stroke="#6b6b72" stroke-width="3"/>',
  brush: '<path d="M22 24v36M44 24v36" stroke="#8b9098" stroke-width="4"/><path d="M16 6h12v20H16z" fill="#c9dcea" stroke="#333"/><path d="M39 8q5-6 10 0l-2 18h-6z" fill="#d9b98a" stroke="#333"/>',
  fila: '<path d="M14 34h30v12H14z" fill="C" stroke="#333"/><path d="M42 36L52 8" stroke="#333" stroke-width="1.5"/>',
  peak: '<rect x="10" y="22" width="44" height="22" rx="5" fill="#fff" stroke="#333"/><path d="M2 27h9v12H2z" fill="C" stroke="#333"/><path d="M18 33h30M20 28v10M26 28v10M32 28v10M38 28v10M44 28v10" stroke="#333"/><path d="M29 26h5v14h-5z" fill="C"/>',
  space: '<rect x="12" y="20" width="36" height="24" rx="10" fill="C" stroke="#333"/><path d="M48 26h12v12H48zM4 26h9v12H4z" fill="#dfe5ea" stroke="#333"/>',
  crut: '<path d="M14 8h14M36 8h14M16 9l4 30v21M26 9l-4 30M38 9l4 30v21M48 9l-4 30M16 26h10M38 26h10" fill="none" stroke="#a07a4a" stroke-width="3.5"/>',
  walk: '<path d="M10 58l6-44h32l6 44M14 32h36M24 58l2-44M40 58l-2-44" fill="none" stroke="#6b6b72" stroke-width="3.5"/><path d="M12 12h12M40 12h12" stroke="#17171a" stroke-width="6"/>',
  chair: '<path d="M18 6v28h26l4 20M18 20h22" fill="none" stroke="C" stroke-width="5"/><circle cx="24" cy="44" r="15" fill="none" stroke="#333" stroke-width="3"/><circle cx="50" cy="56" r="5" fill="none" stroke="#333" stroke-width="3"/>',
  chart: '<path d="M14 4h36v56H14z" fill="#fff" stroke="#333" stroke-width="2"/><g font-family="Arial" font-weight="700" text-anchor="middle" fill="#17171a"><text x="32" y="24" font-size="19">E</text><text x="32" y="38" font-size="12">F P</text><text x="32" y="48" font-size="8">T O Z</text><text x="32" y="56" font-size="5">L P E D</text></g>',
  board: '<path d="M4 38h56v8H4z" fill="C" stroke="#333"/><path d="M4 16h7v30H4zM46 22h6v18h-6z" fill="#8a6d1d" stroke="#333"/><path d="M16 38v4M22 38v4M28 38v4M34 38v4M40 38v4" stroke="#333"/>',
  stand: '<path d="M18 8h28v32H18z" fill="C" stroke="#333"/><path d="M32 40v14M20 56h24M24 17h16M24 24h16M24 31h16" stroke="#333" stroke-width="3"/>'
};
function pic(i) { var x = D.ITEMS[i]; return '<svg viewBox="0 0 64 64" aria-hidden="true">' + (PIC[i] || PIC[x.pic]).replace(/"C"/g, '"' + x.c + '"') + '</svg>'; }
var SKIN = ['#f1cdb0', '#d9a679', '#a9714b', '#74482e'], HAIR = ['#b9b9be', '#2b2320', '#4a2c1a', '#17171a'];
function face(f) {
  if (!f) return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 24L32 8l26 16v34H6z" fill="#dcdde0" stroke="#333"/><path d="M26 58V40h12v18z" fill="#8a5a3c"/><path d="M29 18h6v5h5v6h-5v5h-6v-5h-5v-6h5z" fill="#a3161d"/></svg>';
  return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#dbe8f5"/><path d="M10 60q4-18 22-18t22 18q-22 10-44 0z" fill="#1d5fa8"/><path d="M27 38h10v9q-5 4-10 0z" fill="' + SKIN[f[0]] + '"/><ellipse cx="32" cy="28" rx="12" ry="14" fill="' + SKIN[f[0]] + '"/><path d="M19 27q-1-17 13-17t13 17q-4-9-13-9t-13 9z" fill="' + HAIR[f[1]] + '"/><circle cx="27" cy="29" r="1.6"/><circle cx="37" cy="29" r="1.6"/><path d="M27 35q5 3 10 0" fill="none" stroke="#333" stroke-width="1.5"/></svg>';
}

// ---- start screen ----
function best(p, k) { var b = p.best[k]; return b ? 'Your best: ' + b[0] + ' of ' + b[1] : 'Not done yet'; }
function home() {
  G = S = null; var d = load(), p = mine(d), o = saved(p), n = ACCT.id();
  app.innerHTML = '<div><h1 tabindex="-1" data-f>Supply room and patient visits</h1><p>Follow a patient from the front desk to checkout. When the order calls for supplies, go to the supply room and take what you need from the cabinets.</p></div>' +
    '<div data-acct></div>' + (o ? '<div class="setup"><span><b>You stopped in the middle of a visit:</b> ' + esc(title(o.k)) + ', step ' + (o.i + 1) + '</span><button type="button" data-a="resume">Continue the visit</button></div>' : '') +
    '<div class="folds">' + NAV.fold('scenarios', 'supply', 'Supply room', 'Pack a tray, find a supply or look in every cabinet', '<div class="games">' +
    '<section class="game"><div class="hd">' + pic('suture') + '<h3>' + GAMES.pack.n + '</h3></div><p>' + GAMES.pack.d + '</p><label>Which tray?<br><select id="which"><option value="">Mix of 5</option>' + Object.keys(D.TRAYS).sort(function (a, b) { return D.TRAYS[a].n.localeCompare(D.TRAYS[b].n); }).map(function (k) { return '<option value="' + k + '">' + esc(D.TRAYS[k].n) + '</option>'; }).join('') + '</select></label><p class="best">' + Object.keys(D.TRAYS).length + ' trays. ' + best(p, 'pack') + '</p><button type="button" data-a="play" data-v="pack">Pack the tray</button></section>' +
    '<section class="game"><div class="hd">' + pic('ox') + '<h3>' + GAMES.find.n + '</h3></div><p>' + GAMES.find.d + '</p><span></span><p class="best">8 supplies. ' + best(p, 'find') + '</p><button type="button" data-a="play" data-v="find">Find the supply</button></section></div>' +
    '<p style="margin-top:14px"><button type="button" class="quiet" data-a="guide">See what is in every cabinet</button></p>') +
    NAV.fold('scenarios', 'visits', 'Patient and clinic visits', V.length + ' visits, from the front desk to checkout', '<div class="visits">' + V.map(function (v) {
      return NAV.fold('visit', v.id, v.n, v.who + (v.age ? ', ' + v.age : ''), '<p>' + esc(v.why) + '</p><p class="tags">' + v.skills.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</p><p class="best">' + v.steps.length + ' steps. ' + best(p, v.id) + '</p><button type="button" data-a="play" data-v="' + v.id + '" aria-label="Start: ' + esc(v.n) + '">Start visit</button>', face(v.face));
    }).join('') + '</div>') + '</div>' +
    '<p class="small">' + (n ? 'Your first finished round of each activity each day earns XP. ' : '') + 'For class practice only. Every patient is made up. Follow your office policy and the provider’s orders. State law decides which medicines a medical assistant may give. In Connecticut it is mainly vaccines, with training and supervision rules.</p>';
  ACCT.paint(); hud();
}

// ---- playing ----
function start(k, o) {
  var steps;
  if (k === 'pack') { var w = $('#which') && $('#which').value || G && G.which || ''; steps = (w ? [w] : mix(Object.keys(D.TRAYS)).slice(0, 5)).map(function (t) { return { t: 'tray', k: t }; }); G = { which: w }; }
  else { steps = k === 'find' ? mix(Object.keys(D.ITEMS)).slice(0, 8).map(function (i) { return { t: 'find', i: i }; }) : visit(k).steps; G = {}; }
  G.k = k; G.steps = steps; G.i = o ? o.i : 0; G.R = o ? o.R : []; G.t0 = Date.now(); step();
}
function head() {
  var v = visit(G.k), s = G.steps[G.i];
  var h = '<div class="top"><span>' + esc(title(G.k)) + '. ' + (v ? 'Step ' : '') + (G.i + 1) + ' of ' + G.steps.length + '</span><button type="button" class="quiet" data-a="home">' + (v ? 'Save and leave' : 'Leave') + '</button></div>' +
    '<div class="dots" aria-hidden="true">' + G.steps.map(function (_, i) { return '<i' + (i <= G.i ? ' class="on"' : '') + '></i>'; }).join('') + '</div>';
  if (v) {
    var say = s.say && (s.say.charAt(0) === '(' ? '<p class="say nar">' + esc(s.say.replace(/^\(([^()]*)\)$/, '$1')) + '</p>' : '<p class="say">' + (s.by || v.by ? '<b class="small">' + esc(s.by || v.by) + '</b>' : '') + '“' + esc(s.say) + '”</p>');
    h += '<div class="vis">' + face(v.face) + '<div><b>' + esc(v.who + (v.age ? ', ' + v.age : '')) + '</b><span class="small">' + esc(v.why) + (v.al ? '. Allergies: ' + esc(v.al) : '') + '</span>' + (say ? '<div>' + say + '</div>' : '') + '</div></div>';
  }
  return h + (s.lead ? '<p>' + esc(s.lead) + '</p>' : '');
}
function step() {
  var s = G.steps[G.i], q = s.q, body = ''; G.done = false; S = null;
  if (s.t === 'c') body = '<div class="opts">' + mix(s.o).map(function (o) { return '<button type="button" data-a="ans" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
  else if (s.t === 'put') {
    q = 'Tap the steps in the order you do them.'; S = { seq: [] }; var l = s.l.map(function (_, i) { return i; }), m; do m = mix(l); while (m.join() === l.join());
    body = '<div class="put">' + m.map(function (i) { return '<button type="button" data-a="ord" data-v="' + i + '" aria-pressed="false"><i></i><span>' + esc(s.l[i]) + '</span></button>'; }).join('') + '</div><p class="small">Tap a step again to take its number off.</p><div><button type="button" data-a="ordck" disabled>Check the order</button></div>';
  } else if (s.t === 'flag') {
    q = 'Tap everything you need to report, then check.'; S = { on: [] };
    body = '<div class="flags">' + s.r.map(function (r, i) { return '<button type="button" data-a="flag" data-v="' + i + '" aria-pressed="false"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></button>'; }).join('') + '</div><div><button type="button" data-a="flagck">Check</button></div>';
  } else {
    var T = s.t === 'tray' && D.TRAYS[s.k];
    S = { tray: [], cab: '', ask: null, pk: null };
    if (T) { var can = T.need.filter(function (x) { return typeof x === 'string' && D.DATED.indexOf(x) >= 0; }); S.check = can[Math.random() * can.length | 0] || ''; }
    q = T ? s.q || 'Supply room: collect what this order needs' : D.ITEMS[s.i].use;
    body = (T ? '<div class="req"><b>Order</b>' + esc(T.order) + '</div>' : '<p>Which supply is it? Open a cabinet and tap it. Your first tap counts.</p>') + '<div id="room"></div>';
  }
  app.innerHTML = head() + '<p class="ask" tabindex="-1" data-f>' + esc(q) + '</p>' + body + '<div id="fb" aria-live="polite"></div>';
  if (s.t === 'tray' || s.t === 'find') room();
  focusHead();
}

// ---- the supply room ----
function room(foc) {
  var s = G.steps[G.i], find = s.t === 'find', c = D.CAB[S.cab], h;
  if (!c) h = '<div class="wall">' + D.CABS.map(function (x) { return '<button type="button" data-a="cab" data-v="' + x.id + '" style="--c:' + x.c + '"><b>' + x.l + '</b><span>' + esc(x.n) + '</span></button>'; }).join('') + '</div>';
  else h = '<div class="tabs" role="group" aria-label="Cabinets">' + D.CABS.map(function (x) { return '<button type="button" data-a="cab" data-v="' + x.id + '" title="' + esc(x.n) + '" aria-label="Cabinet ' + x.l + ', ' + esc(x.n) + '" aria-current="' + (x === c) + '">' + x.l + '</button>'; }).join('') + '</div>' +
    '<div class="shelf" style="--c:' + c.c + '"><div class="row"><h2 tabindex="-1" id="cabh">' + c.l + '. ' + esc(c.n) + '</h2><button type="button" class="quiet" data-a="shut">Close the cabinet</button></div>' +
    (S.ask ? packs() : '<div class="its">' + c.items.map(function (i) { var on = S.tray.indexOf(i) >= 0; return '<button type="button" data-a="item" data-v="' + i + '"' + (find ? '' : ' aria-pressed="' + on + '"') + '>' + pic(i) + '<span>' + esc(name(i)) + '</span>' + (on ? '<span class="in">On your tray</span>' : '') + '</button>'; }).join('') + '</div>') + '</div>';
  if (!find) h = '<div class="sup"><div>' + h + '</div><div class="tray"><h3>Your tray (' + S.tray.length + ')</h3>' + (S.tray.length ? '<ul>' + S.tray.map(function (i) { return '<li>' + esc(name(i)) + '<button type="button" class="quiet" data-a="put" data-v="' + i + '" aria-label="Put back ' + esc(name(i)) + '">Put back</button></li>'; }).join('') + '</ul>' : '<p class="small">Empty. Open a cabinet and tap what you need.</p>') + '<button type="button" data-a="ready"' + (S.tray.length && !S.ask ? '' : ' disabled') + '>I have everything</button></div></div>';
  $('#room').innerHTML = h;
  var f = foc && $(foc); if (f) f.focus({ preventScroll: true });
}
// Three packages of the same supply: only one is sealed, dry and in date.
function when(m) { var d = new Date(), t = new Date(d.getFullYear(), d.getMonth() + m, 1); return ('0' + (t.getMonth() + 1)).slice(-2) + '/' + t.getFullYear(); }
function packs() {
  var x = D.ITEMS[S.ask], art = function (k) { return '<svg viewBox="0 0 130 80" aria-hidden="true"><path d="M8 8h114v64H8z" fill="' + (k === 'wet' ? '#cfe3ee' : '#f6f6f2') + '" stroke="#333" stroke-width="2"/><path d="M8 18h114" stroke="#333" stroke-dasharray="4 3"/><path d="M30 30h70v22H30z" fill="' + x.c + '" stroke="#333"/>' + (k === 'torn' ? '<path d="M122 26l-22 10 14 6-20 12 28 4z" fill="#dcdde0" stroke="#333"/>' : k === 'wet' ? '<ellipse cx="38" cy="58" rx="20" ry="9" fill="#7fb4d0" opacity=".7"/><ellipse cx="88" cy="24" rx="14" ry="6" fill="#7fb4d0" opacity=".7"/>' : '') + '</svg>'; };
  return '<h3 tabindex="-1" id="pkh">Three are on the shelf. Which one do you take?</h3><p>' + esc(x.n) + '</p><div class="packs">' + S.packs.map(function (p) { return '<button type="button" data-a="pack" data-v="' + p[0] + '">' + art(p[0]) + '<b>Expires ' + p[1] + '</b><span>' + p[2] + '</span></button>'; }).join('') + '</div>';
}
function take(i) {
  if (S.tray.indexOf(i) >= 0) { S.tray.splice(S.tray.indexOf(i), 1); return room('[data-a=item][data-v="' + i + '"]'); }
  if (i === S.check && !S.pk) {
    S.ask = i; var hurt = Math.random() < 0.5 ? ['torn', when(14), 'The seal is torn'] : ['wet', when(14), 'The package has water stains'];
    S.packs = mix([['good', when(8), 'Sealed and dry'], ['old', when(-2), 'Sealed and dry'], hurt]); return room('#pkh');
  }
  S.tray.push(i); room('[data-a=item][data-v="' + i + '"]');
}
function choosePack(v) {
  var i = S.ask; S.pk = v; S.ask = null; S.tray.push(i); room('[data-a=item][data-v="' + i + '"]');
  $('#fb').innerHTML = '<div class="fb ' + (v === 'good' ? 'y' : 'n') + '"><b>' + (v === 'good' ? 'Good check' : 'Not safe to use') + '</b>' + (v === 'good' ? 'It is sealed, dry and in date.' : (v === 'old' ? 'That one is past its date. ' : 'A torn or wet package is not clean inside. ') + 'You swap it for the good one.') + '</div>';
}
// Compares the tray with the order. A list inside need means any one of those will do.
function judge(T, tray) {
  var has = function (i) { return tray.indexOf(i) >= 0; }, flat = [].concat.apply([], T.need);
  return {
    miss: T.need.filter(function (n) { return !(Array.isArray(n) ? n.some(has) : has(n)); }).map(function (n) { return [].concat(n); }),
    extra: tray.filter(function (i) { return flat.indexOf(i) < 0 && (T.ok || []).indexOf(i) < 0 && D.FINE.indexOf(i) < 0; })
  };
}
function ready() {
  var T = D.TRAYS[G.steps[G.i].k], j = judge(T, S.tray), full = T.need.map(function (n) { return [].concat(n).map(name).join(' or '); });
  G.R.push({ s: T.n + ': took everything needed', ok: !j.miss.length, why: 'This tray needs: ' + full.join(', ') + '.', a: T.a });
  G.R.push({ s: T.n + ': nothing that does not belong', ok: !j.extra.length, why: 'Left over: ' + items(j.extra) + '.', a: T.a });
  if (S.pk) G.R.push({ s: T.n + ': checked the package', ok: S.pk === 'good', why: 'Check the date, and look for tears and moisture, every time.', a: '3.01' });
  var where = function (l) { return l.map(function (i) { return name(i) + ' (cabinet ' + D.CAB[D.ITEMS[i].cab].l + ')'; }).join(' or '); };
  $('#room').innerHTML = '<div class="its">' + S.tray.map(function (i) { return '<button type="button" disabled class="' + (j.extra.indexOf(i) >= 0 ? 'bad' : 'good') + '">' + pic(i) + '<span>' + esc(name(i)) + '</span>' + (j.extra.indexOf(i) >= 0 ? '<span class="in">Not needed</span>' : '') + '</button>'; }).join('') + '</div>';
  done(!j.miss.length && !j.extra.length, (j.miss.length ? '<p><b>You still need:</b></p><ul>' + j.miss.map(function (m) { return '<li>' + esc(where(m)) + ': ' + esc(low(D.ITEMS[m[0]].use)) + '</li>'; }).join('') + '</ul>' : '') +
    (j.extra.length ? '<p><b>Put these back:</b></p><ul>' + j.extra.map(function (i) { return '<li>' + esc(name(i)) + ': ' + esc((T.no || {})[i] || 'not part of this order. It is for something else: ' + low(D.ITEMS[i].use) + '.') + '</li>'; }).join('') + '</ul>' : '') + '<p>Tip: ' + esc(T.tip) + '</p>', j.miss.length || j.extra.length ? 'Not quite' : 'Your tray is ready');
}
function found(b, v) {
  if (G.done) return; var i = G.steps[G.i].i, x = D.ITEMS[i], ok = v === i, c = D.CAB[x.cab];
  G.R.push({ s: x.n, ok: ok, why: 'It is in cabinet ' + c.l + '. ' + x.use + '.', a: AREA[x.cab] || '3.05' });
  S.cab = x.cab; room(); app.querySelectorAll('[data-a=item]').forEach(function (e) { e.disabled = true; if (e.dataset.v === i) e.classList.add('good'); else if (e.dataset.v === v) e.classList.add('bad'); });
  app.querySelectorAll('[data-a=cab],[data-a=shut]').forEach(function (e) { e.disabled = true; });
  done(ok, ok ? esc(x.n) + ', cabinet ' + c.l + '.' : 'You took ' + esc(low(name(v))) + ': ' + esc(low(D.ITEMS[v].use)) + '. The answer is ' + esc(low(x.n)) + ', in cabinet ' + c.l + '.');
}

// ---- answers ----
function done(ok, html, word) {
  G.done = true;
  if (visit(G.k)) { var d = load(), p = mine(d); if (G.i + 1 < G.steps.length) p.open = { k: G.k, i: G.i + 1, R: G.R }; else delete p.open; store(d); }
  $('#fb').innerHTML = '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + (word || (ok ? 'Right' : 'Not the best choice')) + '</b>' + html + '</div><div class="row" style="margin-top:12px"><button type="button" data-a="next">' + (G.i + 1 < G.steps.length ? 'Next' : 'See your score') + '</button></div>';
  var n = $('[data-a=next]'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
}
function choose(b) {
  if (G.done) return; var s = G.steps[G.i], v = b.dataset.v, ok = v === s.o[0];
  app.querySelectorAll('[data-a=ans]').forEach(function (x) { x.disabled = true; if (x.dataset.v === s.o[0]) x.classList.add('good'); else if (x === b) x.classList.add('bad'); });
  G.R.push({ s: s.s, ok: ok, why: 'Answer: ' + s.o[0] + '. ' + s.why, a: s.a });
  done(ok, (ok ? '' : 'Best: ' + esc(s.o[0]) + '. ') + 'Why: ' + esc(s.why));
}
function order(b) {
  if (G.done) return; var v = +b.dataset.v, at = S.seq.indexOf(v); if (at < 0) S.seq.push(v); else S.seq.splice(at, 1);
  app.querySelectorAll('[data-a=ord]').forEach(function (x) { var k = S.seq.indexOf(+x.dataset.v); x.setAttribute('aria-pressed', k >= 0); x.querySelector('i').textContent = k >= 0 ? k + 1 : ''; });
  $('[data-a=ordck]').disabled = S.seq.length < G.steps[G.i].l.length;
}
function checkOrder() {
  if (G.done) return; var s = G.steps[G.i], ok = S.seq.every(function (v, i) { return v === i; });
  app.querySelectorAll('[data-a=ord]').forEach(function (x) { x.disabled = true; var v = +x.dataset.v; x.classList.add(S.seq[v] === v ? 'good' : 'bad'); }); $('[data-a=ordck]').hidden = true;
  G.R.push({ s: s.s, ok: ok, why: s.why, a: s.a });
  done(ok, (ok ? '' : '<p>The right order:</p><ol>' + s.l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>') + 'Why: ' + esc(s.why), ok ? '' : 'Not in the right order');
}
function checkFlags() {
  if (G.done) return; var s = G.steps[G.i], ok = s.r.every(function (r, i) { return !!r[2] === S.on.indexOf(i) >= 0; }), bad = s.r.filter(function (r) { return r[2]; });
  app.querySelectorAll('[data-a=flag]').forEach(function (x) { var i = +x.dataset.v; x.disabled = true; if (s.r[i][2]) x.classList.add('good'); else if (S.on.indexOf(i) >= 0) x.classList.add('bad'); }); $('[data-a=flagck]').hidden = true;
  var list = bad.map(function (r) { return r[0] + ' ' + r[1]; }).join(', ');
  G.R.push({ s: s.s, ok: ok, why: 'Report: ' + list + '. ' + s.why, a: s.a });
  done(ok, 'Report: ' + esc(list) + '. ' + esc(s.why), ok ? '' : 'Not quite');
}

// ---- score ----
function finish() {
  var k = G.k, v = visit(k), R = G.R, d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p.best[k], top = !b || right / R.length > b[0] / b[1], n = ACCT.id(), w = G.which;
  if (top) p.best[k] = [right, R.length]; delete p.open; store(d);
  if (n) ACCT.round('Scenarios: ' + title(k), R, Math.round((Date.now() - G.t0) / 1000));
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per activity and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'room-' + day, i: k, mode: 'practice' }, { k: v ? 'sk' : 'room' }, R);
    if (v && right === R.length) CDG.award(n, 'visits');
  }
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + esc(title(k)) + '</h1></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' +
    (right === R.length ? 'Every step right.' : right >= R.length * 0.8 ? 'Strong work. Fix the ones below and go again.' : 'Read the notes below, then try again.') + (top && b ? ' New best score.' : '') + '</p></div>' +
    '<ul class="score">' + R.map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' +
    (v ? '<div><h2>Practice these skills hands-on</h2><ul>' + v.go.map(function (g) { return '<li><a href="' + (g[0].indexOf('./') ? '../' + g[0] : '../' + g[0].slice(2)) + '">' + esc(g[1]) + '</a></li>'; }).join('') + '</ul></div>' : '') +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">Play again</button><button type="button" class="quiet" data-a="home">All activities</button></div>';
  G = { which: w, over: true }; hud(); focusHead();
}

// ---- cabinet guide ----
function guide() {
  G = S = null;
  app.innerHTML = '<div class="top"><h1 tabindex="-1" data-f>What is in every cabinet</h1><button type="button" class="quiet" data-a="home">All activities</button></div>' + D.CABS.map(function (c) { return '<section class="cab" style="--c:' + c.c + '"><h3><b>' + c.l + '</b>' + esc(c.n) + '</h3><div class="scroll"><table><tbody>' + c.items.map(function (i) { return '<tr><td style="width:40%"><b>' + esc(name(i)) + '</b></td><td>' + esc(D.ITEMS[i].use) + '</td></tr>'; }).join('') + '</tbody></table></div></section>'; }).join('');
  focusHead();
}

app.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a, v = b.dataset.v;
  if (a === 'play') return start(v);
  if (a === 'resume') { var o = saved(mine(load())); return o ? start(o.k, o) : home(); }
  if (a === 'home') return home();
  if (a === 'guide') return guide();
  if (!G || G.over) return;
  if (a === 'next') { G.i++; return G.i < G.steps.length ? step() : finish(); }
  if (G.done) return;
  if (a === 'ans') return choose(b);
  if (a === 'ord') return order(b);
  if (a === 'ordck') return checkOrder();
  if (a === 'flag') { var i = +v, at = S.on.indexOf(i); if (at < 0) S.on.push(i); else S.on.splice(at, 1); return b.setAttribute('aria-pressed', at < 0); }
  if (a === 'flagck') return checkFlags();
  if (a === 'cab') { S.cab = v; S.ask = null; return room('#cabh'); }
  if (a === 'shut') { v = S.cab; S.cab = ''; S.ask = null; return room('[data-v="' + v + '"]'); }
  if (a === 'item') return G.steps[G.i].t === 'find' ? found(b, v) : take(v);
  if (a === 'put') { S.tray.splice(S.tray.indexOf(v), 1); return room('.tray h3'); }
  if (a === 'pack') return choosePack(v);
  if (a === 'ready') return ready();
});
ACCT.onChange(function () { if (!G && $('[data-acct]')) home(); });
home();
// An assignment links straight to one visit, such as scenarios/#v=chest. A half-finished one carries on.
var want = visit((location.hash.match(/^#v=([a-z0-9-]+)$/) || [])[1]);
if (want) { history.replaceState(null, '', location.pathname + location.search); var half = saved(mine(load())); start(want.id, half && half.k === want.id ? half : null); }
})();
