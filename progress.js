// Strengths by AMCA exam category, worked out from a student's saved work.
// Used by my.html (a student's own progress) and board.html (the teacher's view of every student).
(function () {
'use strict';
// Categories and scored question counts: AMCA CMAC exam blueprint, 2021. Id 0 is ours: the blueprint does not list it.
// go: where to practice. An address is a module page. A word is a shift type in index.html (see menu.js).
var CATS = [
  { id: '1', n: 'Professionalism', q: 16, go: 'chap', on: 'Chapter questions' },
  { id: '2', n: 'Medical law and ethics', q: 6, go: 'chap', on: 'Chapter questions' },
  { id: '3.01', n: 'Infection control', q: 16, go: 'pick', on: 'Skills lab: handwashing, PPE, autoclave, skin prep' },
  { id: '3.02', n: 'EKG testing', q: 8, go: 'ekg/', on: 'EKG lab' },
  { id: '3.03', n: 'Specimens and diagnostic testing', q: 40, go: 'specimens/', on: 'Specimen testing lab', and: [['phlebotomy/', 'Phlebotomy lab'], ['respiratory/', 'Respiratory lab']] },
  { id: '3.04', n: 'Patient intake', q: 8, go: 'vital', on: 'Vital signs' },
  { id: '3.05', n: 'Assisting with exams and procedures', q: 13, go: 'pick', on: 'Skills lab: exams, dressings, crutches, minor surgery' },
  { id: '3.06', n: 'Giving medications', q: 11, go: 'medication/', on: 'Medication lab' },
  { id: '4.01', n: 'Office reception', q: 10, go: 'all', on: 'Front desk shift' },
  { id: '4.02', n: 'Medical records', q: 10, go: 'all', on: 'Front desk shift' },
  { id: '4.03', n: 'Care coordination and education', q: 5, go: 'education/', on: 'Patient education practice' },
  { id: '4.04', n: 'Billing and insurance', q: 11, go: 'insurance/', on: 'Insurance and billing desk' },
  { id: '4.05', n: 'Office management and safety', q: 6, go: 'office/', on: 'Office skills', and: [['./#go=pick', 'Skills lab: emergencies and safety']] },
  { id: '0', n: 'Body systems and medical terms', q: 0, go: 'chap', on: 'Chapter questions' }
];
// A module that does not label its steps counts toward its own category.
var MODULE = { 'Phlebotomy: ': '3.03', 'Specimens: ': '3.03', 'Respiratory: ': '3.03', 'EKG: ': '3.02', 'Medications: ': '3.06', 'Insurance: ': '4.04', 'Patient education: ': '4.03', 'Office skills: ': '4.05' };
var MIN = 5, RECENT = 30, STRONG = 80, WEAK = 60;
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
var day = function (t) { return t ? new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : ''; };
var pct = function (l) { var ok = 0, n = 0; l.forEach(function (x) { ok += x.ok; n += x.n; }); return n ? { v: Math.round(ok / n * 100), n: n } : { v: 0, n: 0 }; };

// Which categories one topic of one piece of work counts toward: { id: [right, asked] }.
function split(g) {
  if (g.a && typeof g.a === 'object') return g.a;
  for (var k in MODULE) if (String(g.l).indexOf(k) === 0) { var o = {}; o[MODULE[k]] = [g.ok, g.n]; return o; }
  return {};
}
// Only work done without hints counts. The score covers the latest answers, so old mistakes fade as a student improves.
// Change compares the earlier half of recent work with the later half.
function cats(work) {
  var by = {};
  work.slice().sort(function (a, b) { return a.at - b.at; }).forEach(function (w) {
    if (w.mode === 'practice') return;
    var sum = {};
    (w.groups || []).forEach(function (g) { var a = split(g); Object.keys(a).forEach(function (k) { var x = sum[k] = sum[k] || { ok: 0, n: 0, at: w.at }; x.ok += +a[k][0] || 0; x.n += +a[k][1] || 0; }); });
    Object.keys(sum).forEach(function (k) { if (sum[k].n > 0) (by[k] = by[k] || []).push(sum[k]); });
  });
  return CATS.map(function (c) {
    var l = by[c.id] || [], near = [], n = 0, i;
    for (i = l.length - 1; i >= 0 && n < RECENT; i--) { near.unshift(l[i]); n += l[i].n; }
    var now = pct(near), all = pct(l), r = { c: c, n: all.n, v: now.v, at: l.length ? l[l.length - 1].at : 0, level: all.n < MIN ? 'none' : now.v >= STRONG ? 'strong' : now.v < WEAK ? 'weak' : 'mid' };
    var last = [], m = 0; for (i = l.length - 1; i >= 0 && m < 2 * RECENT; i--) { last.unshift(l[i]); m += l[i].n; }
    var a = [], half = 0; for (i = 0; i < last.length - 1 && half < m / 2; i++) { a.push(last[i]); half += last[i].n; }
    var x = pct(a), y = pct(last.slice(a.length));
    if (x.n >= MIN && y.n >= MIN) r.was = x.v, r.is = y.v, r.dir = y.v - x.v >= 10 ? 'up' : x.v - y.v >= 10 ? 'down' : 'same';
    return r;
  });
}
var WORD = { strong: 'Strong', mid: 'Getting there', weak: 'Needs work', none: 'Not enough yet' };
var ICON = { strong: '\u2713', mid: '\u25D0', weak: '!', none: '\u2013' };
function level(r) { return '<span class="lv lv-' + r.level + '"><i aria-hidden="true">' + ICON[r.level] + '</i>' + WORD[r.level] + '</span>'; }
function meter(v, n) { return '<span class="mt" title="' + v + '% right, ' + n + ' answered"><span class="mtb"><span style="width:' + v + '%"></span></span><b>' + v + '%</b></span>'; }
function change(r) { return r.dir ? (r.dir === 'up' ? '\u2191 Going up' : r.dir === 'down' ? '\u2193 Slipping' : 'Steady') + ', ' + r.was + '% to ' + r.is + '%' : ''; }
function link(c) { return c.go ? '<a href="' + (/\/$/.test(c.go) ? c.go : './#go=' + c.go) + '">' + esc(c.on) + '</a>' + (c.and || []).map(function (a) { return '<br><a href="' + a[0] + '">' + esc(a[1]) + '</a>'; }).join('') : '<span class="small">Nothing in the simulator yet</span>'; }
// What to study next: the most exam questions still to win comes first.
function next(st) { return st.filter(function (r) { return r.c.q && (r.level === 'weak' || r.level === 'mid'); }).sort(function (a, b) { return (100 - b.v) * b.c.q - (100 - a.v) * a.c.q; }); }
function names(st, lv) { return st.filter(function (r) { return r.level === lv; }).sort(function (a, b) { return lv === 'strong' ? b.v - a.v : a.v - b.v; }).map(function (r) { return r.c.n; }); }

function catTable(st, links) {
  return '<div class="scroll"><table class="cats"><thead><tr><th>AMCA category</th><th>On the exam</th><th>Score now</th><th>Level</th><th>Change</th>' + (links ? '<th>Practice</th>' : '') + '</tr></thead><tbody>' + st.map(function (r) {
    return '<tr><td>' + esc(r.c.n) + '</td><td>' + (r.c.q ? r.c.q + ' of 160' : '<span class="small">Not its own category</span>') + '</td><td>' + (r.level === 'none' ? '<span class="small">' + (r.n ? r.n + ' answered' : 'Not tried') + '</span>' : meter(r.v, r.n)) + '</td><td>' + level(r) + '</td><td>' + change(r) + '</td>' + (links ? '<td>' + link(r.c) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>' +
    '<p class="small">Strong is ' + STRONG + '% or better. Needs work is under ' + WEAK + '%. A category needs ' + MIN + ' answers or steps before it gets a level. The score uses the latest ' + RECENT + ' or so. Practice with hints does not count.</p>';
}

// ---- topics: single skills and chapters ----
// A topic is Ready once the student passes it on their own (80% or better, nothing critical missed).
function topics(work) { var m = {}; work.forEach(function (w) { (w.groups || []).forEach(function (g) { var t = m[g.l] = m[g.l] || { own: 0, prac: 0, ready: false, best: 0, at: 0 }; t.at = Math.max(t.at, w.at); if (w.mode === 'practice') { t.prac++; return; } t.own++; t.best = Math.max(t.best, g.ok / g.n); if (g.p) t.ready = true; }); }); return m; }
function word(t) { return t.ready ? 'Ready' : t.own ? 'Review' : 'Practice only'; }
function cell(t) { return '<span class="' + (t.ready ? 'ready' : t.own ? 'review' : 'small') + '">' + word(t) + '</span>'; }
function topicTable(m) {
  var ks = Object.keys(m).sort(function (a, b) { return m[a].ready - m[b].ready || a.localeCompare(b, undefined, { numeric: true }); });
  return '<div class="scroll"><table><thead><tr><th>Topic</th><th>Status</th><th>Best</th><th>Tries without hints</th><th>Last</th></tr></thead><tbody>' + ks.map(function (k) { var t = m[k]; return '<tr><td>' + esc(k) + '</td><td>' + cell(t) + '</td><td>' + (t.own ? Math.round(t.best * 100) + '%' : '') + '</td><td>' + t.own + '</td><td>' + esc(day(t.at)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
}
function workTable(work) {
  return '<div class="scroll"><table><thead><tr><th>Date</th><th>Activity</th><th>Score</th><th>Time</th><th>Left page</th><th>Missed steps</th></tr></thead><tbody>' + work.map(function (w) { var ok = 0, n = 0; (w.groups || []).forEach(function (g) { ok += g.ok; n += g.n; });
    return '<tr><td>' + esc(day(w.at)) + '</td><td>' + esc(w.what) + (w.mode === 'practice' ? ' <span class="small">(practice, with hints)</span>' : '') + (w.done ? '' : ' <span class="small">(not finished)</span>') + '</td><td>' + ok + ' of ' + n + '</td><td>' + (w.secs ? Math.max(1, Math.round(w.secs / 60)) + ' min' : '') + '</td><td>' + (w.away || 0) + '</td><td>' + ((w.missed || []).length ? '<details><summary>' + w.missed.length + '</summary><ul>' + w.missed.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></details>' : 'None') + '</td></tr>'; }).join('') + '</tbody></table></div>';
}

var css = document.createElement('style');
css.textContent = '.lv{white-space:nowrap;font-weight:600}.lv i{display:inline-block;font-style:normal;width:20px;height:20px;line-height:20px;margin-right:6px;border-radius:50%;text-align:center;font-size:13px;background:#e4e5e8;color:#17171a}.lv-strong i{background:#22682a;color:#fff}.lv-mid i{background:#ffe08a}.lv-weak i{background:#a3161d;color:#fff}.lv-none{font-weight:400;color:#55555c}' +
  '.mt{display:inline-flex;align-items:center;gap:10px}.mtb{display:inline-block;width:120px;height:8px;border-radius:4px;background:#d9e5f3;overflow:hidden}.mtb span{display:block;height:100%;border-radius:4px;background:#1d5fa8}@media print{.mtb,.mtb span,.lv i{-webkit-print-color-adjust:exact;print-color-adjust:exact}}';
document.head.appendChild(css);

window.PROG = { CATS: CATS, cats: cats, next: next, names: names, level: level, meter: meter, change: change, link: link, catTable: catTable, topics: topics, word: word, topicTable: topicTable, workTable: workTable, esc: esc, day: day };
})();
