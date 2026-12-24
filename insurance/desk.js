// Insurance and billing desk: four activities and a guide. Facts live in data.js.
// Saved on this device only: best scores and which cases were played. XP goes through game/game.js when a student number is set.
(function () {
'use strict';
var D = window.DESK, app = document.getElementById('app'), KEY = 'clinicday1_desk', G = null;
var GAMES = {
  code: { n: 'Code the visit', d: 'Read the visit note. Pick the diagnosis, service and supply codes, then link them.', len: '3 visits' },
  auth: { n: 'Prior auth desk', d: 'Take one order from the plan rules to an answer: records, request, follow-up, denial or approval.', len: '1 patient' },
  claim: { n: 'Claims desk', d: 'Catch mistakes before the claim goes out. Then read the plan’s answers and fix denials.', len: '9 tasks' },
  cost: { n: 'Who pays what', d: 'Work out the write-off, deductible, coinsurance and what the patient owes.', len: '4 bills and 2 questions' }
};
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function pick(a) { return a[Math.random() * a.length | 0]; }
function $(s) { return app.querySelector(s); }
function $$(s) { return [].slice.call(app.querySelectorAll(s)); }
function usd(n) { return '$' + (n % 1 ? n.toFixed(2) : n); }

// ---- saved data ----
// mem keeps the page working when the browser blocks storage.
var mem = null;
function load() { if (mem) return mem; var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!d || typeof d !== 'object') d = {}; if (!d.p || typeof d.p !== 'object') d.p = {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { mem = d; } }
function num() { var n = 0; try { n = +sessionStorage.getItem('labNum') || 0; } catch (e) {} return n >= 1 && n <= 31 ? n : 0; }
function mine(d) { var k = num() || 'guest', p = d.p[k]; if (!p || typeof p !== 'object') p = d.p[k] = {}; ['best', 'seen'].forEach(function (x) { if (!p[x] || typeof p[x] !== 'object') p[x] = {}; }); return p; }
// Cases this student has played least come first.
function fresh(list, n) { var s = mine(load()).seen; return mix(list).sort(function (a, b) { return (s[a.id] || 0) - (s[b.id] || 0); }).slice(0, n); }
function saw(id) { var d = load(), s = mine(d).seen; s[id] = (+s[id] || 0) + 1; store(d); }

// ---- shared pieces ----
function fbBox(ok, head, html) { return '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + head + '</b>' + html + '</div>'; }
function topRow(left) { return '<div class="top"><span>' + left + '</span><button type="button" class="quiet" data-a="home">Leave activity</button></div>'; }
function focusHead() { var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); if (scrollY > 80) scrollTo(0, 0); }
function doc(title, rows, extra) { return '<div class="req"><b>' + esc(title) + '</b>' + (rows.length ? '<dl>' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' : '') + (extra || '') + '</div>'; }
function say(ok, head, html, go) { $('#fb').innerHTML = fbBox(ok, head, html) + '<div class="row" style="margin-top:12px"><button type="button" data-a="' + go + '">Next</button></div>'; var b = $('#fb button'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
function score(s, ok, why) { G.R.push({ s: s, ok: !!ok, why: why }); }
function optBtns(list, act) { return '<div class="opts">' + list.map(function (o) { return '<button type="button" data-a="' + act + '" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>'; }
function mark(act, right, chosen) { $$('[data-a=' + act + ']').forEach(function (b) { b.disabled = true; if (b.dataset.v === right) b.classList.add('good'); else if (b.dataset.v === chosen) b.classList.add('bad'); }); }

// ---- start screen ----
function home() {
  G = null; var p = mine(load()), n = num();
  app.innerHTML = '<div><h1 tabindex="-1" data-f>Insurance and billing desk</h1><p>Practice the money side of a visit, from the order to the last statement.</p></div>' +
    '<div class="setup"><label>Your number <input type="number" id="pn" min="1" max="31" inputmode="numeric" value="' + (n || '') + '" placeholder="1 to 31"></label>' +
    '<span class="small" id="pmsg">' + (n ? 'Working as number ' + n + '. Your first finished round of each activity each day earns XP.' : 'Add your number to earn XP, or practice without it.') + '</span></div>' +
    '<div class="games">' + Object.keys(GAMES).map(function (k) { var g = GAMES[k], b = p.best[k];
      return '<section class="game">' + art(k) + '<h2>' + g.n + '</h2><p>' + g.d + '</p><p class="best">' + g.len + (b ? '. Your best: ' + b[0] + ' of ' + b[1] : '') + '</p><button type="button" data-a="play" data-v="' + k + '">Start ' + g.n.toLowerCase() + '</button></section>'; }).join('') + '</div>' +
    '<div><button type="button" class="quiet" data-a="guide">Open the insurance guide</button></div>' +
    '<p class="small">Every patient, plan, price and approval number is made up. Plan rules here are for training. At work, follow the plan’s own rules and the current code books.</p>';
  if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 });
}
function art(k) {
  var o = '<svg viewBox="0 0 204 120" aria-hidden="true">', ink = ' stroke="#17171a" stroke-width="3"';
  if (k === 'code') return o + '<rect x="20" y="12" width="74" height="96" rx="5" fill="#fff"' + ink + '/><path d="M32 34h50M32 50h50M32 66h34" stroke="#8b9098" stroke-width="5"/><path d="M98 60h20m-8-8 8 8-8 8" fill="none"' + ink + '/><rect x="124" y="22" width="68" height="32" rx="6" fill="#ffd23f"' + ink + '/><rect x="124" y="66" width="68" height="32" rx="6" fill="#8fc1ff"' + ink + '/><text x="158" y="44" text-anchor="middle" font-size="17" font-weight="800" fill="#17171a">J02.0</text><text x="158" y="88" text-anchor="middle" font-size="17" font-weight="800" fill="#17171a">87880</text></svg>';
  if (k === 'auth') return o + '<rect x="30" y="16" width="112" height="88" rx="6" fill="#fff"' + ink + '/><path d="M44 38h84M44 54h84M44 70h46" stroke="#8b9098" stroke-width="5"/><circle cx="146" cy="78" r="29" fill="#2e7d32"' + ink + '/><path d="m132 78 10 11 18-22" fill="none" stroke="#fff" stroke-width="7"/></svg>';
  if (k === 'claim') return o + '<rect x="26" y="10" width="104" height="100" rx="5" fill="#fff" stroke="#a3161d" stroke-width="3"/><path d="M26 34h104M26 58h104M26 82h104M78 10v72" stroke="#a3161d" stroke-width="2"/><circle cx="138" cy="64" r="26" fill="#8fc1ff" fill-opacity=".55"' + ink + '/><path d="m157 83 22 23" stroke="#8b9098" stroke-width="9" stroke-linecap="round"/></svg>';
  return o + '<path d="M22 28h160v26H22z" fill="#8b9098"' + ink + '/><path d="M22 62h104v26H22z" fill="#8fc1ff"' + ink + '/><path d="M126 62h56v26h-56z" fill="#ffd23f"' + ink + '/><g font-size="15" font-weight="800" fill="#17171a" text-anchor="middle"><text x="102" y="47">Charge</text><text x="74" y="81">Plan</text><text x="154" y="81">Patient</text></g></svg>';
}

// ---- results, shared by every activity ----
function finish(k) {
  var R = G.R, d = load(), p = mine(d), right = R.filter(function (r) { return r.ok; }).length, b = p.best[k], best = !b || right / R.length > b[0] / b[1], n = num();
  if (best) p.best[k] = [right, R.length]; store(d);
  if (n && window.CDG) {
    var t = new Date(), day = t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    // A fixed id per activity and day means replays do not add XP. Practice mode is half XP.
    CDG.onTask({ n: n, gid: 'desk-' + day, i: k, mode: 'practice' }, { k: 'desk' }, R);
    if (right === R.length && CDG.award) CDG.award(n, 'claim');
  }
  var pct = right / R.length;
  app.innerHTML = '<div><h1 tabindex="-1" data-f>' + GAMES[k].n + '</h1></div><div><span class="big">' + right + ' of ' + R.length + '</span><p>' +
    (pct === 1 ? 'Every one right.' : pct >= 0.8 ? 'Strong work. Fix the ones below and go again.' : 'Read the notes below, check the guide and try again.') + (best && b ? ' New best score.' : '') + '</p></div>' +
    '<ul class="score">' + R.map(function (r) { return '<li class="' + (r.ok ? 'y' : '') + '"><b>' + esc(r.s) + (r.ok ? '' : ' (missed)') + '</b>' + (r.ok ? '' : '<span>' + esc(r.why) + '</span>') + '</li>'; }).join('') + '</ul>' +
    '<div class="row"><button type="button" data-a="play" data-v="' + k + '">Go again</button><button type="button" class="quiet" data-a="guide">Insurance guide</button><button type="button" class="quiet" data-a="home">All activities</button></div>';
  G = null; if (window.CDG) CDG.hud(n ? { n: n } : { demo: 1 }); focusHead();
}

// ---- guide ----
function guide() {
  G = null; var li = function (a) { return a.map(function (x) { return '<li>' + x + '</li>'; }).join(''); }, tb = function (h, rows) { return '<div class="scroll"><table><thead><tr>' + h.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td>' + (i ? esc(c) : '<b>' + esc(c) + '</b>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; };
  app.innerHTML = '<div class="top"><h1 tabindex="-1" data-f>Insurance guide</h1><button type="button" class="quiet" data-a="home">All activities</button></div>' +
    '<div class="cols"><section><h2>Three code sets</h2><ul>' + li(['<b>ICD-10-CM</b> says why: the diagnosis', '<b>CPT</b> says what was done: visits, tests, procedures', '<b>HCPCS Level II</b> says what was used: drugs, splints, crutches. It starts with a letter']) + '</ul></section>' +
    '<section><h2>Coding rules used here</h2><ul>' + li(['Code what is known. Never code "possible" or "rule out" in an office visit', 'Do not add a symptom that is part of the diagnosis', 'New patient: not seen in this practice for 3 years', 'The provider sets the visit level. You do not', '<b>25</b>: a separate office visit on the same day as a procedure. It goes on the visit code', '<b>RT</b> and <b>LT</b>: right side and left side']) + '</ul></section>' +
    '<section><h2>Prior approval steps</h2><ol>' + li(['Check active coverage', 'Look up the plan’s rule', 'Gather only the records needed', 'Send the request and log the reference number', 'Follow up until there is an answer', 'Record the number, dates, place and units', 'Denied? Tell the provider the reason and the deadline']) + '</ol><p class="small">Medicare Advantage and Medicaid plans must answer urgent requests within 72 hours and routine ones within 7 calendar days. Other plans set their own times.</p></section>' +
    '<section><h2>Who pays, in order</h2><ol>' + li(['Charge minus allowed amount = write-off (in network)', 'The patient pays what is left of the deductible', 'The patient pays coinsurance on the rest', 'Stop at the out-of-pocket maximum', 'The plan pays what remains of the allowed amount']) + '</ol></section></div>' +
    '<h2>Words to know</h2>' + tb(['Term', 'What it means'], D.TERMS) + '<h2>Claim form boxes</h2>' + tb(['Box', 'What goes there'], D.BOXES) + '<h2>Reading the plan’s answer</h2><p>CO means the office handles it. Do not bill the patient. PR means the patient owes it.</p>' + tb(['Code', 'Reason', 'What to do'], D.REMITS.map(function (r) { return [r[1], r[0], r[2]]; })) +
    '<h2>Training plans</h2>' + tb(['Plan', 'Approval', 'Referral', 'Approvals last'], Object.keys(D.PLANS).map(function (k) { var p = D.PLANS[k]; return [k, p.need, p.ref, p.days + ' days']; }));
  focusHead();
}

// ---- activity 1: code the visit ----
function name(c) { var l = D.DX.concat(D.SVC); for (var i = 0; i < l.length; i++) if (l[i][0] === c) return l[i][1]; }
function startCode() { G = { k: 'code', R: [], q: fresh(D.VISITS, 3), i: 0 }; nextCode(); }
function nextCode() {
  if (G.i >= G.q.length) return finish('code');
  var v = G.v = G.q[G.i]; G.dx = []; G.svc = []; G.tab = 'DX'; G.done = false; saw(v.id);
  app.innerHTML = topRow('Visit ' + (G.i + 1) + ' of 3') + '<h2 tabindex="-1" data-f>Code this visit</h2><div class="split"><div class="file">' +
    doc('Visit note, 01/04/2027', [['Patient', v.who], ['Last seen', v.last], ['Reason', v.why]], '<ul>' + v.note.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>') +
    '<p class="small">Pick every code this visit needs and nothing extra. Then set the side or modifier, the units and the diagnosis each line is for.</p></div>' +
    '<div class="panel"><div class="tabs"><button type="button" class="quiet" data-a="tab" data-v="DX">Diagnoses</button><button type="button" class="quiet" data-a="tab" data-v="SVC">Services and supplies</button></div>' +
    '<label class="fld">Search by code or word<input type="text" id="find" autocomplete="off"></label><div class="codes" id="codes" role="group" aria-label="Codes"></div><h3>Your claim</h3><div id="mine" class="panel"></div><div><button type="button" data-a="chk">Check my codes</button></div></div></div><div id="fb" aria-live="polite"></div>';
  list(); chosen(); focusHead();
}
function list() {
  var q = $('#find').value.trim().toLowerCase(), has = function (c) { return G.dx.indexOf(c) >= 0 || G.svc.some(function (x) { return x.c === c; }); };
  $$('[data-a=tab]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === G.tab); });
  var L = D[G.tab].filter(function (x) { return !q || (x[0] + ' ' + x[1]).toLowerCase().indexOf(q) >= 0; });
  $('#codes').innerHTML = L.map(function (x) { return '<button type="button" data-a="add" data-v="' + x[0] + '" aria-pressed="' + has(x[0]) + '"><b>' + x[0] + '</b><span>' + esc(x[1]) + '</span></button>'; }).join('') || '<p style="padding:12px">No match in this list. Try another word or the other list.</p>';
}
function sel(attr, opts, v) { return '<select ' + attr + '>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
function chosen() {
  var rm = function (c) { return '<button type="button" class="quiet" data-a="add" data-v="' + c + '" aria-label="Remove ' + c + '">Remove</button>'; };
  $('#mine').innerHTML = G.dx.length + G.svc.length === 0 ? '<p>No codes yet.</p>' : G.dx.map(function (c) { return '<div class="line"><div class="row" style="align-items:center;justify-content:space-between"><span><b>' + c + '</b> ' + esc(name(c)) + '</span>' + rm(c) + '</div></div>'; }).join('') +
    G.svc.map(function (x, i) { return '<div class="line"><div class="row" style="align-items:center;justify-content:space-between"><span><b>' + x.c + '</b> ' + esc(name(x.c)) + '</span>' + rm(x.c) + '</div><div class="row"><label>Modifier' + sel('data-i="' + i + '" data-k="m"', [['', 'None'], ['25', '25'], ['RT', 'RT (right)'], ['LT', 'LT (left)']], x.m) + '</label><label>Units<input type="number" min="1" max="99" value="' + x.u + '" data-i="' + i + '" data-k="u"></label><label>For diagnosis' + sel('data-i="' + i + '" data-k="d"', [['', 'Choose']].concat(G.dx.map(function (c) { return [c, c]; })), x.d) + '</label></div></div>'; }).join('');
}
function toggle(c) {
  if (G.done) return; var a = D.DX.some(function (x) { return x[0] === c; }), i;
  if (a) { i = G.dx.indexOf(c); if (i >= 0) { G.dx.splice(i, 1); G.svc.forEach(function (x) { if (x.d === c) x.d = ''; }); } else G.dx.push(c); }
  else { i = G.svc.map(function (x) { return x.c; }).indexOf(c); if (i >= 0) G.svc.splice(i, 1); else G.svc.push({ c: c, m: '', u: 1, d: '' }); }
  var y = $('#codes').scrollTop, back = document.activeElement && document.activeElement.closest('#codes'); list(); chosen(); $('#codes').scrollTop = y;
  var b = back ? $('#codes [data-v="' + c + '"]') : $('#find'); if (b) b.focus({ preventScroll: true });
}
function checkCode() {
  if (G.done) return; if (!G.dx.length || !G.svc.length) { $('#fb').innerHTML = fbBox(false, 'Not ready yet', 'Pick at least one diagnosis and one service.'); $('#fb').scrollIntoView({ block: 'nearest' }); return; }
  G.done = true; var v = G.v, need = Object.keys(v.svc), got = G.svc.map(function (x) { return x.c; }), trap = [];
  var same = function (a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) >= 0; }); };
  G.dx.concat(got).forEach(function (c) { if (v.trap[c]) trap.push(c + ': ' + v.trap[c]); });
  var hit = G.svc.filter(function (x) { return v.svc[x.c]; }), full = hit.length === need.length;
  var mu = full && hit.every(function (x) { var w = v.svc[x.c]; return (x.m === (w.m || '') || (w.any && x.m === '25')) && +x.u === (w.u || 1); }), ln = full && hit.every(function (x) { return x.d === v.svc[x.c].d; });
  var who = v.who.split(',')[0] + ': ', sv = need.map(function (c) { var w = v.svc[c]; return c + (w.m ? '-' + w.m : '') + (w.u ? ' x ' + w.u : ''); }).join(', '), t = trap.join(' '), okD = same(G.dx, v.dx), okS = same(got, need);
  score(who + 'diagnosis codes', okD, 'Answer: ' + v.dx.join(', ') + '. ' + trap.filter(function (x) { return G.dx.indexOf(x.split(':')[0]) >= 0; }).join(' '));
  score(who + 'service and supply codes', okS, 'Answer: ' + need.join(', ') + '. ' + trap.filter(function (x) { return got.indexOf(x.split(':')[0]) >= 0; }).join(' '));
  score(who + 'modifiers and units', mu, 'Answer: ' + sv + '.');
  score(who + 'linked each service to its diagnosis', ln, 'Answer: ' + need.map(function (c) { return c + ' for ' + v.svc[c].d; }).join(', ') + '.');
  $$('.panel button, .panel input, .panel select').forEach(function (b) { b.disabled = true; });
  var n = [okD, okS, mu, ln].filter(Boolean).length;
  say(n === 4, n === 4 ? 'Clean claim' : n + ' of 4 parts right', (t ? '<p>' + esc(t) + '</p>' : '') + '<p>Diagnosis: ' + v.dx.map(function (c) { return '<b>' + c + '</b> ' + esc(name(c)); }).join(', ') + '</p><ul>' + need.map(function (c) { var w = v.svc[c]; return '<li><b>' + c + (w.m ? '-' + w.m : '') + '</b> ' + esc(name(c)) + (w.u ? ', ' + w.u + ' units' : '') + ', for ' + w.d + '</li>'; }).join('') + '</ul>' + (need.some(function (c) { return v.svc[c].any; }) ? '<p>Some plans also want modifier 25 on the visit when an EKG is done. Either way counts here.</p>' : ''), 'cn');
}

// ---- activity 2: prior auth desk ----
var FIELDS = { member: 'Member number', dob: 'Date of birth', cpt: 'Procedure code', dx: 'Diagnosis code', units: 'Number of visits' };
function startAuth() { var c = fresh(D.AUTH, 1)[0]; saw(c.id); G = { k: 'auth', R: [], c: c, i: 0, file: [] }; nextAuth(); }
function nextAuth() {
  var c = G.c, s = G.s = c.steps[G.i], p = D.PLANS[c.plan]; if (!s) return finish('auth'); G.done = false;
  var body = s.k === 'one' ? optBtns(mix(s.o), 'pa') :
    s.k === 'all' ? '<div class="opts">' + mix(s.o).map(function (o) { return '<label><input type="checkbox" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>'; }).join('') + '</div><div><button type="button" data-a="pall">Send these records</button></div>' :
    s.f.map(function (f) { return '<label class="fld">' + FIELDS[f] + '<input type="text" data-fld="' + f + '" autocomplete="off" spellcheck="false"' + (f === 'dob' ? ' placeholder="MM/DD/YYYY"' : '') + '></label>'; }).join('') + '<div><button type="button" data-a="pform">Send the request</button></div>';
  app.innerHTML = topRow('Step ' + (G.i + 1) + ' of ' + c.steps.length) + '<div class="split"><div class="file"><h2>Patient file</h2>' +
    doc('Insurance card', [['Name', c.who], ['Birth date', c.dob], ['Plan', c.plan], ['Member', c.member]]) + doc('Order from ' + c.by, [['Order', c.order], ['Codes', c.cpt + ', for ' + c.dx], ['Priority', c.need]]) +
    doc(c.plan + ' rules', [['Approval', p.need], ['Referral', p.ref], ['Approvals last', p.days + ' days']]) + G.file.map(function (r) { return doc(r[0], [], '<p>' + esc(r[1]) + '</p>'); }).join('') + '</div>' +
    '<div class="panel"><p class="ask" tabindex="-1" data-f>' + esc(s.q) + '</p>' + body + '<div id="fb" aria-live="polite"></div></div></div>';
  focusHead();
}
function doneAuth(ok, right) { G.done = true; var s = G.s; score(s.s, ok, s.why || right); if (s.res) G.file.push(s.res); say(ok, ok ? 'Right' : 'Not quite', '<p>' + esc(s.why || right) + '</p>' + (s.res ? '<p><b>New in the file: ' + esc(s.res[0]) + '</b>' + esc(s.res[1]) + '</p>' : ''), 'pn2'); }
var tidy = function (f, v) { v = String(v).trim().toUpperCase(); if (f === 'dob') { var m = v.match(/^(\d{1,2})\D(\d{1,2})\D(\d{4})$/) || v.match(/^(\d\d)(\d\d)(\d{4})$/); return m ? +m[1] + '/' + +m[2] + '/' + m[3] : v; } return v.replace(/[^A-Z0-9]/g, ''); };
function sendForm() {
  if (G.done) return; var c = G.c, bad = [], blank = $$('[data-fld]').filter(function (i) { return !i.value.trim(); }); if (blank.length) { blank[0].focus(); $('#fb').innerHTML = fbBox(false, 'Something is blank', 'Plans send back requests with empty boxes. Fill in every one.'); return; }
  $$('[data-fld]').forEach(function (i) { var f = i.dataset.fld, want = f === 'units' ? '8' : c[f], ok = tidy(f, i.value) === tidy(f, want); i.disabled = true; i.parentNode.classList.add(ok ? 'good' : 'bad'); if (!ok) bad.push(FIELDS[f] + ' should be ' + want); });
  $('[data-a=pform]').disabled = true; doneAuth(!bad.length, bad.length ? bad.join('. ') + '. One wrong character can get a request sent back.' : 'Every box matches the file.');
}
function sendAll() {
  if (G.done) return; var s = G.s, good = s.o.slice(0, s.n), on = $$('.opts input:checked'); if (!on.length) { $('#fb').innerHTML = fbBox(false, 'Nothing is checked', 'Check at least one record.'); return; }
  $$('.opts input').forEach(function (i) { i.disabled = true; var g = good.indexOf(i.value) >= 0; if (g) i.parentNode.classList.add('good'); else if (i.checked) i.parentNode.classList.add('bad'); });
  $('[data-a=pall]').disabled = true; doneAuth(on.length === good.length && on.every(function (i) { return good.indexOf(i.value) >= 0; }));
}

// ---- activity 3: claims desk ----
// Each mistake: [box it is in, change the claim, what to say]. It returns false when it does not fit that claim.
var SLIPS = {
  member: ['1a', function (c) { var m = c.member; for (var i = m.length - 1; i > 3; i--) if (m[i] !== m[i - 1]) { c.member = m.slice(0, i - 1) + m[i] + m[i - 1] + m.slice(i + 1); return true; } }, 'Two digits in the member number are switched. The plan would not find this patient.'],
  dob: ['3', function (c) { c.dob = c.dob.replace(/\d{4}$/, function (y) { return +y + 1; }); return true; }, 'The birth year does not match the card.'],
  rel: ['6', function (c) { c.rel = c.rel === 'Self' ? 'Spouse' : 'Self'; return true; }, 'The relationship does not match who holds the policy.'],
  pa: ['23', function (c) { if (!c.pa) return false; c.pa = ''; return true; }, 'This service needs an approval number, and box 23 is empty.'],
  side: ['21', function (c) { if (c.dx[0] !== 'M25.561') return false; c.dx = ['M25.562']; return true; }, 'The note says right knee. This code is for the left knee.'],
  link: ['24E', function (c) { var i = c.lines.length - 1; if (c.dx.length > 1) i = 1; c.lines[i][2] = c.lines[i][2] === 'A' ? 'B' : 'A'; c.slipLine = i; return true; }, ''],
  units: ['24G', function (c) { for (var i = 0; i < c.lines.length; i++) if (c.lines[i][3] > 1) { c.lines[i][3] = 1; c.slipLine = i; return true; } return false; }, 'The units do not match the note.'],
  total: ['28', function (c) { c.total += 100; return true; }, 'The total does not equal the lines added up.']
};
function startClaim() {
  var used = [], clean = Math.random() * 4 | 0;
  var q = mix(D.CLAIMS).map(function (base, i) {
    var c = JSON.parse(JSON.stringify(base)); c.total = c.lines.reduce(function (a, l) { return a + l[4]; }, 0); c.base = base; c.slip = null; if (i === clean) return c;
    mix(Object.keys(SLIPS)).some(function (k) { if (used.indexOf(k) >= 0 || !SLIPS[k][1](c)) return false; used.push(k); c.slip = k; return true; }); return c;
  });
  G = { k: 'claim', R: [], q: q, r: mix(D.REMITS).slice(0, 4), i: 0 }; nextClaim();
}
function nextClaim() {
  G.done = false; if (G.i < 4) return scrub(); if (G.i === 4) return life(); if (G.i > 8) return finish('claim');
  var r = G.cur = G.r[G.i - 5];
  app.innerHTML = topRow('Task ' + (G.i + 1) + ' of 9') + '<div>' + doc('Answer from the plan: ' + r[1], [], '<p>' + esc(r[0]) + '</p>') + '</div><p class="ask" tabindex="-1" data-f>What do you do?</p>' + optBtns(mix([r[2]].concat(r[3])), 'rem') + '<div id="fb" aria-live="polite"></div>'; focusHead();
}
function scrub() {
  var c = G.cur = G.q[G.i], b = c.base, bx = function (id, label, val, cls, ln) { return '<button type="button" class="' + (cls || '') + '" data-a="box" data-v="' + id + (ln == null ? '' : ':' + ln) + '"><small>' + (id === '28' || +id[0] ? id + ' ' : '') + label + '</small>' + (val === '' ? '(empty)' : esc(val)) + '</button>'; };
  app.innerHTML = topRow('Task ' + (G.i + 1) + ' of 9') + '<div><h2 tabindex="-1" data-f>Check this claim before it goes out</h2><p>Compare it with the card and the note. Tap the one box that is wrong, or send it if it is clean.</p></div><div class="split"><div class="file">' +
    doc('Insurance card', [['Patient', b.first + ' ' + b.last], ['Birth date', b.dob], ['Plan', b.plan], ['Member', b.member], ['Policy holder', b.sub]]) +
    doc('Visit note, ' + b.date, [['Diagnosis', b.dx.map(function (x) { return x + ' ' + name(x); }).join('. ')]], '<p>' + esc(b.note) + '</p>' + (b.pa ? '<p>Precert approval on file: ' + b.pa + '</p>' : '<p>No precert needed for this visit.</p>')) + '</div>' +
    '<div class="panel"><div class="form">' + bx('1a', 'Member number', c.member, 'w3') + bx('2', 'Patient name', c.last + ', ' + c.first, 'w3') + bx('3', 'Birth date', c.dob) + bx('4', 'Policy holder', c.sub) + bx('6', 'Relationship', c.rel) +
    bx('21', 'Diagnosis', c.dx.map(function (x, i) { return 'AB'[i] + '. ' + x; }).join('  '), 'w3') + bx('23', 'Approval number', c.pa || '', 'w3') +
    c.lines.map(function (l, i) { return '<div class="ln w6">' + bx('24D', 'Code', l[0] + (l[1] ? '-' + l[1] : ''), '', i) + bx('24E', 'Link', l[2], '', i) + bx('24G', 'Units', l[3], '', i) + bx('24A', 'Date', c.date.slice(0, 5), '', i) + bx('24F', 'Charge', usd(l[4]), '', i) + '</div>'; }).join('') + bx('28', 'Total charge', usd(c.total), 'w6') + '</div>' +
    '<div><button type="button" data-a="box" data-v="clean">Send it. Nothing is wrong</button></div><div id="fb" aria-live="polite"></div></div></div>'; focusHead();
}
function tapBox(v) {
  if (G.done) return; G.done = true; var c = G.cur, s = SLIPS[c.slip], want = s ? s[0] + (c.slipLine == null ? '' : ':' + c.slipLine) : 'clean', ok = v === want;
  var why = !s ? 'Every box matches the card and the note.' : 'Box ' + s[0] + '. ' + (c.slip === 'link' ? (c.dx.length > 1 ? 'The knee injection must point to B, the knee arthritis. It points to the blood pressure.' : 'It points to diagnosis B, and this claim has only A.') : s[2]);
  mark('box', want, v); score('Claim for ' + c.first + ' ' + c.last + (s ? ': found the mistake' : ': sent a clean claim'), ok, why);
  say(ok, ok ? (s ? 'You caught it' : 'Clean claim, sent') : s ? 'The mistake is in box ' + s[0] : 'This claim was clean', '<p>' + why.replace(/^Box \w+\. /, '') + '</p>', 'cl');
}
function life() {
  G.put = []; G.slips = 0; G.lo = mix(D.LIFE);
  app.innerHTML = topRow('Task 5 of 9') + '<div><p class="ask" tabindex="-1" data-f>Put the life of a claim in order</p><p>Tap what happens first, then next.</p></div><ol id="put"></ol>' + optBtns(G.lo, 'life') + '<div id="fb" aria-live="polite"></div>'; focusHead();
}
function tapLife(v, b) {
  if (G.done) return;
  if (v !== D.LIFE[G.put.length]) { G.slips++; $('#fb').innerHTML = fbBox(false, 'Not that one yet', 'What has to be finished before this can happen?'); return; }
  G.put.push(v); b.disabled = true; b.classList.add('good'); $('#fb').innerHTML = ''; $('#put').innerHTML = G.put.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
  if (G.put.length < 6) { var n = $$('[data-a=life]').filter(function (x) { return !x.disabled; })[0]; if (n) n.focus({ preventScroll: true }); return; }
  G.done = true; score('Put the life of a claim in order', !G.slips, 'Order: ' + D.LIFE.join(', then ') + '.'); say(!G.slips, G.slips ? 'Now it is in order' : 'Right the first time', '<p>Most denials start in the first step, when coverage or approval was not checked.</p>', 'cl');
}

// ---- activity 4: who pays what ----
// Money for one bill. allowed = deductible part + coinsurance base.
function bill(t) {
  var al = 20 * (5 + (Math.random() * 11 | 0)), b = { t: t, al: al, ch: al + 10 * (2 + (Math.random() * 7 | 0)), pct: pick([10, 20, 30]), ded: 0, copay: 0, cap: 0 };
  if (t === 'copay') b.copay = pick([15, 20, 25, 30]); if (t === 'ded') b.ded = al + 50 * (1 + (Math.random() * 8 | 0)); if (t === 'split') b.ded = 20 * (1 + (Math.random() * (al / 20 - 2) | 0));
  if (t === 'cap') { b.al = al = al * 5; b.ch = al + 200; b.pct = pick([20, 30]); b.cap = pick([25, 40, 60]); } if (t === 'oon') b.pct = 40;
  var dp = Math.min(b.ded, b.al), co = t === 'copay' ? 0 : (b.al - dp) * b.pct / 100, pat = t === 'copay' ? b.copay : t === 'cap' ? Math.min(co, b.cap) : dp + co;
  b.a = { w: t === 'oon' ? 0 : b.ch - b.al, d: dp, c: co, p: t === 'oon' ? pat + b.ch - b.al : pat, i: b.al - pat }; return b;
}
var LAB = { w: 'Write-off by the office', d: 'Patient pays toward the deductible', c: 'Patient’s coinsurance', p: 'Total the patient owes', i: 'Plan pays' };
var BILLT = { copay: 'Office visit with a copay', ded: 'Deductible not met', split: 'Deductible partly met', cap: 'Close to the yearly limit', oon: 'Out-of-network office' };
function startCost() { G = { k: 'cost', R: [], q: ['copay', 'split', pick(['ded', 'oon']), 'cap'].map(bill), t: mix(D.TALK).slice(0, 2), i: 0 }; nextCost(); }
function nextCost() {
  G.done = false; if (G.i > 5) return finish('cost');
  if (G.i > 3) { var t = G.cur = G.t[G.i - 4]; app.innerHTML = topRow('Question ' + (G.i + 1) + ' of 6') + '<p class="ask" tabindex="-1" data-f>' + esc(t[0]) + '</p>' + optBtns(mix(t[1]), 'talk') + '<div id="fb" aria-live="polite"></div>'; return focusHead(); }
  var b = G.cur = G.q[G.i], rows = [['Office charge', usd(b.ch)], ['Plan’s allowed amount', usd(b.al)], ['Network', b.t === 'oon' ? 'Out of network. Planned visit, not an emergency' : 'In network']];
  if (b.t === 'copay') rows.push(['Copay', usd(b.copay)], ['Deductible', 'Does not apply to office visits']); else rows.push(['Deductible left', b.ded ? usd(b.ded) : '$0, already met'], ['Coinsurance', 'Patient pays ' + b.pct + '% after the deductible']);
  if (b.cap) rows.push(['Left until the out-of-pocket maximum', usd(b.cap)]);
  G.f = b.t === 'copay' ? ['w', 'p', 'i'] : b.t === 'cap' ? ['w', 'c', 'p', 'i'] : ['w', 'd', 'c', 'p', 'i'];
  app.innerHTML = topRow('Bill ' + (G.i + 1) + ' of 4') + '<h2 tabindex="-1" data-f>' + BILLT[b.t] + '</h2><div class="split"><div class="file">' + doc('This bill', rows) +
    (b.t === 'oon' ? '<p class="small">This office has no contract with the plan, so it does not write anything off. The patient agreed to this in writing before the visit.</p>' : '') + '</div><div class="panel">' +
    G.f.map(function (f) { return '<label class="fld">' + LAB[f] + (f === 'c' && b.cap ? ', before the yearly limit' : '') + ' ($)<input type="text" inputmode="decimal" data-m="' + f + '" autocomplete="off"></label>'; }).join('') + '<div><button type="button" data-a="pay">Check my math</button></div><div id="fb" aria-live="polite"></div></div></div>'; focusHead();
}
function checkPay() {
  if (G.done) return; var b = G.cur, a = b.a, ok = {}, blank = $$('[data-m]').filter(function (i) { return !/^\$?\s*\d[\d,]*(\.\d{1,2})?$/.test(i.value.trim()); });
  if (blank.length) { blank[0].focus(); $('#fb').innerHTML = fbBox(false, 'One more thing', 'Type a dollar amount in every box. Use 0 if nothing is owed.'); return; } G.done = true;
  $$('[data-m]').forEach(function (i) { var f = i.dataset.m; ok[f] = Math.abs(+i.value.replace(/[$,\s]/g, '') - a[f]) < 0.005; i.disabled = true; i.parentNode.classList.add(ok[f] ? 'good' : 'bad'); });
  $('[data-a=pay]').disabled = true;
  var L = [b.t === 'oon' ? 'No contract, so no write-off: $0' : 'Write-off: ' + usd(b.ch) + ' charge − ' + usd(b.al) + ' allowed = ' + usd(a.w)];
  if (b.t === 'copay') L.push('Patient owes the copay: ' + usd(a.p)); else {
    if (!b.cap) L.push('Deductible: ' + usd(b.ded) + ' left, and the allowed amount is ' + usd(b.al) + ', so ' + usd(a.d) + ' goes to it');
    L.push('Coinsurance: ' + b.pct + '% of ' + usd(b.al - a.d) + ' = ' + usd(a.c));
    L.push(b.cap ? 'The patient has only ' + usd(b.cap) + ' left before the yearly limit, so the patient owes ' + usd(a.p) : b.t === 'oon' ? 'Patient owes ' + usd(a.d) + ' + ' + usd(a.c) + ' + the ' + usd(b.ch - b.al) + ' over the allowed amount = ' + usd(a.p) : 'Patient owes: ' + usd(a.d) + ' + ' + usd(a.c) + ' = ' + usd(a.p));
  }
  L.push('Plan pays the rest of the allowed amount: ' + usd(a.i));
  var n = BILLT[b.t] + ': ', all = G.f.every(function (f) { return ok[f]; });
  score(n + 'write-off', ok.w, L[0] + '.'); score(n + 'what the patient owes', G.f.every(function (f) { return f === 'w' || f === 'i' || ok[f]; }), L.slice(1, -1).join('. ') + '.'); score(n + 'what the plan pays', ok.i, L[L.length - 1] + '.');
  say(all, all ? 'All correct' : 'Here is how it works', '<ol>' + L.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>', 'pn3');
}

// ---- clicks ----
app.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a, v = b.dataset.v;
  if (a === 'home') { home(); focusHead(); } else if (a === 'guide') guide();
  else if (a === 'play') ({ code: startCode, auth: startAuth, claim: startClaim, cost: startCost })[v]();
  else if (!G) return;
  else if (a === 'tab') { G.tab = v; $('#find').value = ''; list(); } else if (a === 'add') toggle(v); else if (a === 'chk') checkCode(); else if (a === 'cn') { G.i++; nextCode(); }
  else if (a === 'pa') { if (G.done) return; mark('pa', G.s.o[0], v); doneAuth(v === G.s.o[0]); } else if (a === 'pall') sendAll(); else if (a === 'pform') sendForm(); else if (a === 'pn2') { G.i++; nextAuth(); }
  else if (a === 'box') tapBox(v); else if (a === 'life') tapLife(v, b); else if (a === 'cl') { G.i++; nextClaim(); }
  else if (a === 'rem') { if (G.done) return; G.done = true; var r = G.cur, ok = v === r[2]; mark('rem', r[2], v); score('Answered ' + r[1], ok, r[2] + '. ' + r[4]); say(ok, ok ? 'Right' : 'Not quite', '<p>' + esc(r[4]) + '</p>', 'cl'); }
  else if (a === 'pay') checkPay(); else if (a === 'talk') { if (G.done) return; G.done = true; var t = G.cur, k = v === t[1][0]; mark('talk', t[1][0], v); score(t[0], k, t[1][0] + ' ' + t[2]); say(k, k ? 'Right' : 'Not quite', '<p>' + esc(t[2]) + '</p>', 'pn3'); }
  else if (a === 'pn3') { G.i++; nextCost(); }
});
app.addEventListener('input', function (e) { if (e.target.id === 'find') list(); });
app.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || !G || G.done) return; if (e.target.dataset.m) { e.preventDefault(); checkPay(); } else if (e.target.dataset.fld) { e.preventDefault(); sendForm(); } });
app.addEventListener('change', function (e) {
  var t = e.target; if (t.dataset.k && G) { G.svc[t.dataset.i][t.dataset.k] = t.value; return; }
  if (t.id === 'pn') { var n = +t.value; try { if (n >= 1 && n <= 31 && n % 1 === 0) sessionStorage.setItem('labNum', n); else sessionStorage.removeItem('labNum'); } catch (x) {} home(); if (t.value && !num()) $('#pmsg').textContent = 'Use a number from 1 to 31.'; }
});
window.DESK_T = { bill: bill, game: function () { return G; } };
home();
})();
