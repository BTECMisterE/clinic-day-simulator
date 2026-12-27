// CMAC study: topic quizzes, flashcards, weak-area practice and practice exams. Questions live in data.js.
// Signed in: progress by question is kept in the game record (CDG.saveStudy), so account.js carries it to other
// computers, and each finished round goes to the teacher page. Signed out: kept only until the tab closes.
(function () {
'use strict';
var app = document.getElementById('app'), T = window.STUDY.topics, Q = [], BY = {}, G = null, clock = null;
T.forEach(function (t) { t.questions.forEach(function (q) { var o = { id: q[0], q: q[1], c: q[2], a: q[3], why: q[4], ch: q[5], src: q[6], t: t }; Q.push(o); BY[o.id] = o; }); });
// A set is a list of questions to practice: a topic (its number in T) or a book chapter ('c' and its number).
var CH = window.STUDY.chapters.map(function (n, i) { return { v: 'c' + (i + 1), name: 'Chapter ' + (i + 1) + ', ' + n, head: 'Medical Assisting: The Basics', list: Q.filter(function (q) { return q.ch === i + 1; }) }; });
function set(v) { var t = T[v]; return t ? { v: v, name: t.name, head: t.domain, list: ofTopic(t), exam: t.weight } : CH[+v.slice(1) - 1]; }
// An assignment links straight to a book chapter, such as study/#c5. This runs once the start screen is drawn.
document.addEventListener('DOMContentLoaded', function () { var go = (location.hash.match(/^#(c\d+)$/) || [])[1]; if (go && CH[+go.slice(1) - 1]) topic(go); });
var DOMAINS = T.map(function (t) { return t.domain; }).filter(function (d, i, a) { return a.indexOf(d) === i; });
// The real exam is 175 questions in 150 minutes. The short one runs at the same pace.
var EXAMS = { short: { n: 'CMAC practice exam', len: 50, min: 43 }, full: { n: 'Full CMAC practice exam', len: 175, min: 150 } };
var OPEN = 'clinicday1_exam', NOCLOCK = 'clinicday1_study_noclock', GUEST = 'study_guest';
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function $(s) { return app.querySelector(s); }
function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

// ---- saved data ----
// mem keeps the page working when the browser blocks storage.
var mem = {};
function read(s, k) { try { var v = s().getItem(k); if (v) return JSON.parse(v); } catch (e) {} return mem[k] || null; }
function write(s, k, v) { try { if (v == null) s().removeItem(k); else s().setItem(k, JSON.stringify(v)); delete mem[k]; } catch (e) { mem[k] = v; } }
var local = function () { return localStorage; }, tab = function () { return sessionStorage; };
function who() { return ACCT.id(); }
// { q: { question id: [times right, times wrong, 1 if the last answer was wrong] }, ex: [[when, right, questions, 'short' or 'full', seconds]] }
function saved() { var s = (who() ? CDG.get(who()).study : read(tab, GUEST)) || {}; return { q: s.q || {}, ex: s.ex || [] }; }
function save(s) { if (who()) CDG.saveStudy(who(), s); else write(tab, GUEST, s); }
function mark(s, id, ok) { var m = s.q[id] || [0, 0, 0]; s.q[id] = [m[0] + (ok ? 1 : 0), m[1] + (ok ? 0 : 1), ok ? 0 : 1]; }
// Mastered: answered right at least once, and right at least as often as wrong.
function known(m) { return !!m && m[0] > 0 && m[0] >= m[1]; }
function mastery(s, list) { return pct(list.filter(function (q) { return known(s.q[q.id]); }).length, list.length); }
function ofTopic(t) { return Q.filter(function (q) { return q.t === t; }); }
function missed(s, list) { return list.filter(function (q) { return s.q[q.id] && s.q[q.id][2]; }); }
// One unfinished exam per student. Guests' exams stay in the tab.
function openExam() {
  var x = who() ? (read(local, OPEN) || {})[who()] : read(tab, OPEN);
  return x && Array.isArray(x.ids) && EXAMS[x.kind] && x.ids.every(function (id) { return BY[id]; }) ? x : null;
}
function keepExam(x) { if (!who()) return write(tab, OPEN, x); var o = read(local, OPEN) || {}; if (x) o[who()] = x; else delete o[who()]; write(local, OPEN, o); }

// ---- shared pieces ----
function draw(html, narrow) { app.className = narrow ? 'q' : ''; app.innerHTML = html; var h = $('[data-f]'); if (h) h.focus({ preventScroll: true }); scrollTo(0, 0); }
function btn(a, text, v, quiet) { return '<button type="button"' + (quiet ? ' class="quiet"' : '') + ' data-a="' + a + '"' + (v == null ? '' : ' data-v="' + esc(v) + '"') + '>' + text + '</button>'; }
function meter(p) { return '<span class="meter"><i style="width:' + p + '%"></i></span>'; }
function opts(q, order, cls, off) { return '<div class="opts">' + order.map(function (c, i) { return '<button type="button" data-a="pick" data-v="' + c + '"' + (cls ? cls(c) : '') + (off ? ' disabled' : '') + '><b>' + 'ABCDE'[i] + '</b><span>' + esc(q.c[c]) + '</span></button>'; }).join('') + '</div>'; }
function order(q) { return mix(q.c.map(function (x, i) { return i; })); }
// Where to check the answer, for questions that have a source.
function src(q) { return q.src ? ' Check it: ' + (q.src[0] === 'H' ? 'Medical Assisting: The Basics, page ' : 'AMCA CMAC Study Guide, section ') + q.src.slice(1) + '.' : ''; }
function fb(ok, head, text) { return '<div class="fb ' + (ok ? 'y' : 'n') + '"><b>' + head + '</b>' + esc(text) + '</div>'; }
function hud() { CDG.hud(who() ? { n: who() } : { demo: 1 }); }
// Sends a finished round to the teacher page and adds XP: once a day for each kind, counted as 20 questions at most.
function reward(kind, name, R, secs) {
  if (!who()) return;
  ACCT.round(name, R, secs); var t = new Date();
  CDG.onTask({ n: who(), gid: 'study-' + t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(), i: kind, mode: 'practice', max: 20 }, { k: 'study' }, R);
  hud();
}

// ---- start screen ----
function home() {
  stop(); G = null; var s = saved(), x = openExam(), miss = missed(s, Q).length, tried = Q.filter(function (q) { return s.q[q.id]; }).length, m = mastery(s, Q);
  draw('<div><h1 tabindex="-1" data-f>CMAC study</h1><p>' + Q.length + ' practice questions, sorted by the topics on the AMCA Clinical Medical Assistant exam and by the chapters in your book.</p></div><div data-acct></div>' +
    '<div class="box"><p><b>' + m + '% mastered.</b> You have tried ' + tried + ' of ' + Q.length + ' questions.</p>' + meter(m) + (who() ? '<p class="small">Your first finished round of each kind each day earns XP.</p>' : '') + '</div>' +
    (x ? '<div class="box"><h2>You have an unfinished exam</h2><p>' + EXAMS[x.kind].n + ': ' + x.ans.filter(function (a) { return a !== null; }).length + ' of ' + x.ids.length + ' answered' + (x.left === null ? '' : ', ' + Math.max(1, Math.round(x.left / 60)) + ' min left') + '. The clock is stopped.</p><div class="row">' + btn('resume', 'Continue exam') + btn('drop', 'Delete it', null, 1) + '</div></div>' : '') +
    '<div class="folds">' +
    (x ? '' : NAV.fold('study', 'exams', 'Practice exams', '50 or 175 questions, timed like the real exam', '<div class="cards"><section class="card"><h3>Practice exam</h3><p>50 questions in 43 minutes, the same pace as the real exam. Topics are weighted the way the CMAC weights them.</p>' + btn('exam', 'Start practice exam', 'short') + '</section>' +
      '<section class="card"><h3>Full practice exam</h3><p>175 questions in 2 hours 30 minutes. You can save it and finish another day.</p>' + btn('exam', 'Start full exam', 'full') + '</section></div>' +
      '<label class="check"><input type="checkbox" id="nc"' + (read(local, NOCLOCK) ? ' checked' : '') + '> No clock on exams</label>')) +
    NAV.fold('study', 'weak', 'Weak areas and missed questions', miss ? plural(miss, 'missed question') + ' to fix' : 'Practice what you need most', '<div class="cards"><section class="card"><h3>Weak areas</h3><p>20 questions picked from what you missed, have not tried or get wrong most.</p>' + btn('weak', 'Practice weak areas') + '</section>' +
      '<section class="card"><h3>Missed questions</h3><p>' + (miss ? 'You have ' + plural(miss, 'question') + ' to fix. Get one right and it leaves this list.' : 'Nothing to fix right now.') + '</p>' + (miss ? btn('missed', 'Review missed questions') : '') + '</section></div>') +
    NAV.fold('study', 'topics', 'By exam topic', plural(T.length, 'topic') + ', with flashcards and quizzes', DOMAINS.map(function (d) { return '<section style="margin-bottom:14px"><h3>' + esc(d) + '</h3><div class="topics" style="margin-top:8px">' + T.map(function (t, i) { return t.domain === d ? tile(s, set(i)) : ''; }).join('') + '</div></section>'; }).join('')) +
    NAV.fold('study', 'chapters', 'By book chapter', 'Medical Assisting: The Basics (Hartman)', '<div class="topics">' + CH.map(function (c) { return tile(s, c); }).join('') + '</div>') +
    (s.ex.length ? NAV.fold('study', 'past', 'Past exams', plural(s.ex.length, 'finished exam'), '<ul class="list">' + s.ex.slice().reverse().map(function (e) { return '<li><span>' + EXAMS[e[3]].n + ', ' + new Date(e[0]).toLocaleDateString([], { month: 'short', day: 'numeric' }) + '</span><b>' + pct(e[1], e[2]) + '% (' + e[1] + ' of ' + e[2] + ')</b></li>'; }).join('') + '</ul>') : '') + '</div>' +
    '<p class="small">These are independent study questions, not real exam questions. If one disagrees with your textbook or teacher, go with them.</p>');
  ACCT.paint(); hud();
}
function part(x) { return plural(x.list.length, 'question') + (x.exam ? ', ' + x.exam + '% of the exam' : x.exam === 0 ? ', not in practice exams' : ''); }
function tile(s, x) { var p = mastery(s, x.list); return '<button type="button" class="topic" data-a="topic" data-v="' + x.v + '"><span>' + esc(x.name) + '</span><span>' + p + '%</span><span class="small">' + part(x) + '</span>' + meter(p) + '</button>'; }
function topic(i) {
  stop(); G = null; var t = set(i), l = t.list, s = saved(), m = mastery(s, l), miss = missed(s, l).length;
  draw('<div class="top"><span>' + esc(t.head) + '</span>' + btn('home', 'All topics', null, 1) + '</div><h1 tabindex="-1" data-f>' + esc(t.name) + '</h1>' +
    '<div class="box"><p><b>' + m + '% mastered.</b> ' + part(t) + '.</p>' + meter(m) + '</div>' +
    '<div class="row">' + (l.length > 10 ? btn('quiz', '10-question quiz', i) : '') + btn('all', 'All ' + l.length + ' questions', i, l.length > 10) + btn('flash', 'Flashcards', i, 1) + (miss ? btn('tmiss', 'Review missed (' + miss + ')', i, 1) : '') + '</div>', 1);
}

// ---- quizzes: feedback after every question ----
function quiz(kind, name, list, again, back) { G = { k: kind, name: name, list: list.map(function (q) { return { q: q, o: order(q) }; }), i: 0, R: [], again: again, back: back, at: Date.now() }; ask(); }
// The short quiz takes the least-practiced questions first, so repeats work through the whole topic.
function topicQuiz(i, n) {
  var s = saved(), l = mix(set(i).list), tries = function (q) { var m = s.q[q.id]; return m ? m[0] + m[1] : 0; };
  if (n) l = l.sort(function (a, b) { return tries(a) - tries(b); }).slice(0, n);
  quiz('topic', 'CMAC study: ' + set(i).name, mix(l), [n ? 'quiz' : 'all', i], ['topic', i]);
}
function weak() {
  var s = saved(), by = T.map(function (t) { return mastery(s, ofTopic(t)); });
  var l = Q.map(function (q) { var m = s.q[q.id], need = 100 - by[T.indexOf(q.t)] + Math.random() * 25; need += !m ? 80 : m[2] ? 200 : m[1] > m[0] ? 120 : m[1] ? 0 : -60; return { q: q, need: need }; });
  quiz('weak', 'CMAC study: Weak areas', mix(l.sort(function (a, b) { return b.need - a.need; }).slice(0, 20).map(function (x) { return x.q; })), ['weak'], ['home']);
}
function review(i) { var l = missed(saved(), i == null ? Q : set(i).list); if (!l.length) return i == null ? home() : topic(i); quiz('missed', 'CMAC study: Missed questions', mix(l), i == null ? ['missed'] : ['tmiss', i], i == null ? ['home'] : ['topic', i]); }
function ask() {
  var c = G.list[G.i];
  draw('<div class="top"><span>Question ' + (G.i + 1) + ' of ' + G.list.length + '</span><span>' + G.R.filter(function (r) { return r.ok; }).length + ' right</span>' + btn(G.back[0], 'Leave quiz', G.back[1], 1) + '</div>' + meter(pct(G.i, G.list.length)) +
    '<p class="ask" tabindex="-1" data-f>' + esc(c.q.q) + '</p>' + opts(c.q, c.o) + '<div id="fb" aria-live="polite"></div><div class="row" id="nx"></div>', 1);
}
function answer(v) {
  var c = G.list[G.i], q = c.q, ok = v === q.a, s = saved(); if (G.R.length > G.i) return;
  mark(s, q.id, ok); save(s); G.R.push({ s: q.q, ok: ok, a: q.t.amca, q: q });
  $('.opts').outerHTML = opts(q, c.o, function (x) { return x === q.a ? ' class="good"' : x === v ? ' class="bad"' : ''; }, 1);
  $('#fb').innerHTML = fb(ok, ok ? 'Right' : 'Not quite. The answer is: ' + esc(q.c[q.a]), q.why + src(q));
  $('#nx').innerHTML = btn('next', G.i + 1 < G.list.length ? 'Next question' : 'See your score'); $('#nx button').focus();
}
function quizEnd() {
  var g = G, ok = g.R.filter(function (r) { return r.ok; }).length, w = g.R.filter(function (r) { return !r.ok; }), p = pct(ok, g.R.length), more = g.k !== 'missed' || missed(saved(), g.back[0] === 'topic' ? set(g.back[1]).list : Q).length;
  G = null; reward(g.k, g.name, g.R, (Date.now() - g.at) / 1000);
  draw('<h1 tabindex="-1" data-f>' + esc(g.name.replace('CMAC study: ', '')) + '</h1><div><span class="big">' + ok + ' of ' + g.R.length + '</span><p>' + (p === 100 ? 'Every one right.' : p >= 80 ? 'Strong work. Look over the ones below.' : 'Read the notes below, then try again.') + '</p></div>' +
    '<div class="row">' + (more ? btn(g.again[0], g.k === 'missed' ? 'Review what is left' : g.again[0] === 'all' ? 'Go again' : 'New set', g.again[1]) : '') + btn(g.back[0], 'Back', g.back[1], 1) + '</div>' +
    (w.length ? '<h2>Missed</h2><ul class="rev">' + w.map(function (r) { return '<li><b>' + esc(r.s) + '</b><p>Answer: ' + esc(r.q.c[r.q.a]) + '. ' + esc(r.q.why + src(r.q)) + '</p></li>'; }).join('') + '</ul>' : ''), 1);
}

// ---- flashcards ----
function flash(i) { G = { k: 'flash', list: mix(set(i).list), i: 0, t: i, back: false }; card(); }
function card() {
  var q = G.list[G.i];
  draw('<div class="top"><span>Card ' + (G.i + 1) + ' of ' + G.list.length + '</span>' + btn('topic', 'Leave cards', G.t, 1) + '</div>' +
    '<button type="button" class="flash" data-a="flip" data-f>' + (G.back ? '<strong>' + esc(q.c[q.a]) + '</strong><span>' + esc(q.why + src(q)) + '</span><span class="small">Tap to see the question</span>' : '<strong>' + esc(q.q) + '</strong>' +
      // Some questions make no sense without their choices.
      (/^(which|an example)\b|which (equivalent|test)/i.test(q.q) ? '<span>' + q.c.map(esc).join('<br>') + '</span>' : '') + '<span class="small">Tap to see the answer</span>') + '</button>' +
    '<div class="row">' + (G.i ? btn('prev', 'Previous', null, 1) : '') + (G.i + 1 < G.list.length ? btn('fnext', 'Next card') : btn('flash', 'Shuffle and start again', G.t)) + '</div>', 1);
}

// ---- practice exams: no feedback until the end ----
// Splits len questions by topic weight. Leftover places go to the topics that were rounded down the most.
function build(len) {
  var n = T.map(function (t) { return Math.floor(t.weight * len / 100); }), left = len - n.reduce(function (a, b) { return a + b; }, 0);
  T.map(function (t, i) { return [t.weight * len / 100 - n[i], i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, left).forEach(function (x) { n[x[1]]++; });
  return mix(T.reduce(function (a, t, i) { return a.concat(mix(ofTopic(t)).slice(0, n[i])); }, []));
}
function startExam(kind) {
  var l = build(EXAMS[kind].len);
  runExam({ kind: kind, ids: l.map(function (q) { return q.id; }), ord: l.map(order), ans: l.map(function () { return null; }), i: 0, left: read(local, NOCLOCK) ? null : EXAMS[kind].min * 60, used: 0 });
}
function runExam(x) { G = { k: 'exam', x: x, at: Date.now() }; keepExam(x); clock = setInterval(tick, 1000); examQ(); }
// Counts time since the last tick, so a slowed-down background tab still keeps right time.
function count() { var x = G.x, now = Date.now(), s = Math.max(0, (now - G.at) / 1000); G.at = now; x.used += s; if (x.left !== null) x.left = Math.max(0, x.left - s); }
function tick() { if (!G || G.k !== 'exam') return stop(); count(); var x = G.x; if (Math.floor(x.used) % 10 === 0) keepExam(x); if (x.left === 0) return submit(true); showClock(); }
function stop() { if (clock) clearInterval(clock); clock = null; if (G && G.k === 'exam') { count(); keepExam(G.x); } }
addEventListener('pagehide', function () { if (G && G.k === 'exam') { count(); keepExam(G.x); } });
function showClock() { var e = $('.clock'), l = G.x.left; if (!e || l === null) return; l = Math.ceil(l); e.textContent = (l >= 3600 ? Math.floor(l / 3600) + ':' + ('0' + Math.floor(l % 3600 / 60)).slice(-2) : Math.floor(l / 60)) + ':' + ('0' + l % 60).slice(-2) + ' left'; e.classList.toggle('late', l < 300); }
function examTop(t) { return '<div class="top"><span>' + t + '</span><span class="clock"></span>' + btn('home', 'Save and leave', null, 1) + '</div>'; }
function examQ() {
  var x = G.x, q = BY[x.ids[x.i]], last = x.i + 1 === x.ids.length;
  draw(examTop('Question ' + (x.i + 1) + ' of ' + x.ids.length) + meter(pct(x.i, x.ids.length)) + '<p class="ask" tabindex="-1" data-f>' + esc(q.q) + '</p>' +
    opts(q, x.ord[x.i], function (c) { return ' aria-pressed="' + (x.ans[x.i] === c) + '"'; }) +
    '<div class="row">' + (x.i ? btn('xprev', 'Previous', null, 1) : '') + btn(last ? 'sheet' : 'xnext', last ? 'Check and submit' : 'Next') + (last ? '' : btn('sheet', 'All questions', null, 1)) + '</div>', 1);
  showClock();
}
function sheet() {
  var x = G.x, un = x.ans.filter(function (a) { return a === null; }).length;
  draw(examTop(EXAMS[x.kind].n) + '<h1 tabindex="-1" data-f>Check your answers</h1><p>' + (un ? plural(un, 'question') + ' not answered (dashed below). Blank answers count as wrong.' : 'Every question is answered.') + ' Tap a number to go back to it.</p>' +
    '<div class="nums">' + x.ans.map(function (a, i) { return '<button type="button" data-a="jump" data-v="' + i + '"' + (a === null ? ' aria-label="Question ' + (i + 1) + ', not answered"' : ' class="done" aria-label="Question ' + (i + 1) + ', answered"') + '>' + (i + 1) + '</button>'; }).join('') + '</div><div class="row">' + btn('submit', 'Submit exam') + '</div>', 1);
  showClock();
}
function submit(late) {
  var x = G.x, s = saved(), name = EXAMS[x.kind].n;
  if (!late) count(); clearInterval(clock); clock = null; G = null; keepExam(null);
  var R = x.ids.map(function (id, i) { var q = BY[id], ok = x.ans[i] === q.a; mark(s, id, ok); return { s: q.q, ok: ok, a: q.t.amca, q: q, v: x.ans[i] }; }), ok = R.filter(function (r) { return r.ok; }).length;
  s.ex = s.ex.concat([[Date.now(), ok, R.length, x.kind, Math.round(x.used)]]).slice(-20); save(s); reward('exam', name, R, x.used);
  var line = function (n, l) { var a = l.filter(function (r) { return r.ok; }).length; return l.length ? '<li><span>' + esc(n) + '</span><b>' + pct(a, l.length) + '% (' + a + ' of ' + l.length + ')</b></li>' : ''; };
  draw('<h1 tabindex="-1" data-f>' + name + '</h1><div><span class="big">' + pct(ok, R.length) + '%</span><p>' + (late ? 'Time ran out. ' : '') + ok + ' of ' + R.length + ' right in ' + Math.max(1, Math.round(x.used / 60)) + ' min.</p></div>' +
    '<div class="row">' + btn('weak', 'Practice weak areas') + btn('home', 'Back to CMAC study', null, 1) + '</div>' +
    '<h2>By topic</h2>' + DOMAINS.map(function (d) { var ts = T.filter(function (t) { return t.domain === d && t.weight; }), of = function (t) { return R.filter(function (r) { return r.q.t === t; }); }; return !ts.length ? '' : '<section>' + (ts.length > 1 ? '<h3>' + esc(d) + '</h3>' : '') + '<ul class="list">' + ts.map(function (t) { return line(t.name, of(t)); }).join('') + '</ul></section>'; }).join('') +
    '<h2>Every question</h2><ul class="rev">' + R.map(function (r, i) { return '<li><b>' + (i + 1) + '. ' + esc(r.s) + '</b>' + fb(r.ok, r.ok ? 'Right: ' + esc(r.q.c[r.q.a]) : (r.v === null ? 'Not answered' : 'You chose: ' + esc(r.q.c[r.v])) + '<br>Answer: ' + esc(r.q.c[r.q.a]), r.q.why + src(r.q)) + '</li>'; }).join('') + '</ul>', 1);
}

// ---- clicks ----
var DO = {
  home: home, topic: topic, quiz: function (i) { topicQuiz(i, 10); }, all: function (i) { topicQuiz(i); }, tmiss: review, missed: function () { review(); }, weak: weak, flash: flash,
  next: function () { G.i++; if (G.i < G.list.length) ask(); else quizEnd(); },
  flip: function () { G.back = !G.back; card(); }, fnext: function () { G.i++; G.back = false; card(); }, prev: function () { G.i--; G.back = false; card(); },
  exam: startExam, resume: function () { var x = openExam(); if (x) runExam(x); else home(); }, drop: function () { keepExam(null); home(); },
  xnext: function () { G.x.i++; examQ(); }, xprev: function () { G.x.i--; examQ(); }, jump: function (i) { G.x.i = i; examQ(); }, sheet: sheet, submit: function () { submit(false); },
  pick: function (v) { if (G.k !== 'exam') return answer(v); G.x.ans[G.x.i] = v; keepExam(G.x); app.querySelectorAll('[data-a=pick]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.v === v); }); }
};
app.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var v = b.dataset.v; DO[b.dataset.a](v == null ? undefined : isNaN(v) ? v : +v); });
app.addEventListener('change', function (e) { if (e.target.id === 'nc') write(local, NOCLOCK, e.target.checked ? 1 : null); });
// Signing in or out, or progress arriving from another computer, redraws the start screen but never interrupts a round.
// The daily study plan links here as #amca=3.06, which opens a 10-question quiz on that category.
function fromPlan() {
  var m = location.hash.match(/^#amca=([\d.]+)$/); if (!m) return false;
  var i = T.map(function (t) { return String(t.amca); }).indexOf(m[1]); if (i < 0) return false;
  history.replaceState(null, '', location.pathname + location.search); topicQuiz(i, 10); return true;
}
ACCT.onChange(function () { if (!G && $('[data-acct]')) { var y = scrollY; home(); scrollTo(0, y); } });
if (!fromPlan()) home();
})();
