// Teacher assignments with due dates. The start page shows a student their class work in <div id="assign">.
// assignments.html (the teacher page) uses the same list of assignable work and the same "finished" rule.
// classrooms/{code} is one teacher's class, with members and assignments under it. myClasses/{uid} lists a
// student's own classes. Nothing extra is saved when work is finished: it is read from progress/{uid}/work.
(function () {
'use strict';
var HOME = new URL('.', document.currentScript.src).href;
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
var day = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); };
var today = function () { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
var dueEnd = function (a) { return new Date(a.due + 'T23:59:59.999').getTime(); };
// A link is only followed if it points inside this site.
var safeGo = function (g) { return /^(#go=\w+|[a-z0-9-]+\/(#c\d+|#v=[a-z0-9-]+)?)$/.test(g) ? g : ''; };

// What a teacher can assign. A menu.js line is assignable if it is a shift type (set), or a module page
// whose saved rounds start with a known name: listed here, or given as did on its menu.js line.
// Free charting saves nothing, so it cannot be checked.
var DID = { 'phlebotomy/': 'Phlebotomy: ', 'ekg/': 'EKG: ', 'insurance/': 'Insurance: ', 'study/': 'CMAC study: ' };
function activities() {
  var out = [];
  (window.MENU || []).forEach(function (g) {
    g.items.forEach(function (x) {
      if (x.set && x.set !== 'free') out.push({ title: x.name, match: x.name, exact: true, go: '#go=' + x.set });
      else if (x.href && (x.did || DID[x.href])) out.push({ title: x.name, match: x.did || DID[x.href], exact: false, go: x.href });
    });
  });
  return out;
}
// Book chapters are CMAC study quizzes (study/data.js), for chapters that have questions.
function chapters() {
  var S = window.STUDY; if (!S) return [];
  var has = {}; S.topics.forEach(function (t) { t.questions.forEach(function (q) { has[q[5]] = true; }); });
  return S.chapters.map(function (n, i) { return has[i + 1] ? { title: 'Chapter ' + (i + 1) + ': ' + n, match: 'CMAC study: Chapter ' + (i + 1) + ', ', exact: false, go: 'study/#c' + (i + 1) } : null; }).filter(Boolean);
}
// Single patient visits (scenarios/visits.js). Each finished visit is saved under its own name.
function visits() {
  return (window.VISITS || []).map(function (v) { return { title: 'Patient visit: ' + v.n, match: 'Scenarios: ' + v.n, exact: true, go: 'scenarios/#v=' + v.id, name: v.n, about: v.why }; });
}
// Work counts if it was finished after the assignment was made. Returns { at: first finish, late, best: percent }.
function result(a, work) {
  var l = work.filter(function (w) { return w.done && w.at >= a.at && (a.exact ? w.what === a.match : String(w.what).indexOf(a.match) === 0); });
  if (!l.length) return null;
  var first = Math.min.apply(null, l.map(function (w) { return w.at; })), best = null;
  l.forEach(function (w) { var ok = 0, n = 0; (w.groups || []).forEach(function (g) { ok += g.ok; n += g.n; }); if (n) best = Math.max(best || 0, Math.round(ok / n * 100)); });
  return { at: first, late: first > dueEnd(a), best: best };
}
window.ASSIGN = { activities: activities, chapters: chapters, visits: visits, result: result, dueEnd: dueEnd, day: day, today: function () { return []; }, paint: function () {} };

var box = document.getElementById('assign');
if (!box) return;

// ---- the student's box on the start page ----
var who = '', data = null, work = [], run = 0, note = '', busy = false;
function db() { return ACCT.db(); }
function mine() { return db().collection('myClasses').doc(ACCT.id()).collection('classrooms'); }
function room(code) { return db().collection('classrooms').doc(code); }

// One class the student is in, or null if it was deleted or the teacher removed them.
function one(code) {
  var r = room(code);
  return Promise.all([r.get(), r.collection('members').doc(ACCT.id()).get()]).then(function (d) {
    if (!d[0].exists || !d[1].exists) { mine().doc(code).delete().catch(function () {}); return null; }
    var v = d[0].data();
    return r.collection('assignments').get().then(function (q) {
      return { code: code, name: v.name, teacher: v.teacherName, list: q.docs.map(function (x) { return x.data(); }) };
    });
  });
}
function load() {
  var my = ++run, me = ACCT.id();
  if (!me) { who = ''; data = null; note = ''; draw(); return Promise.resolve(); }
  return ACCT.ready.then(function () {
    if (my !== run || !db() || !ACCT.email()) return;
    return mine().get().then(function (q) { return Promise.all(q.docs.map(function (d) { return one(d.id); })); }).then(function (l) {
      var rooms = l.filter(Boolean), any = rooms.some(function (c) { return c.list.length; });
      return (any ? ACCT.recent() : Promise.resolve([])).then(function (w) { if (my !== run) return; who = me; data = rooms; work = w; draw(); });
    });
  }).catch(function () {
    // Offline, or the newest database rules are not published yet: show nothing rather than a broken box.
    if (my === run) { data = null; draw(); }
  });
}
function items() {
  var out = [];
  (data || []).forEach(function (c) {
    c.list.forEach(function (a) { out.push({ a: a, c: c, r: result(a, work) }); });
  });
  return out.sort(function (x, y) { return x.a.due < y.a.due ? -1 : x.a.due > y.a.due ? 1 : String(x.a.title).localeCompare(y.a.title); });
}
function row(x) {
  var a = x.a, over = !x.r && a.due < today(), go = safeGo(a.go);
  var state = x.r ? '<span class="asok">\u2713 Finished' + (x.r.late ? ' late' : '') + (x.r.best == null ? '' : ', best ' + x.r.best + '%') + '</span>' :
    over ? '<span class="asbad">Past due</span>' : a.due === today() ? '<span class="asbad">Due today</span>' : '';
  return '<li><span><b>' + esc(a.title) + '</b><small>Due ' + esc(day(a.due)) + ' &middot; ' + esc(x.c.name) + '</small></span>' + state +
    (go ? '<a href="' + HOME + esc(go) + '" data-go="' + esc(go) + '">' + (x.r ? 'Do it again' : 'Start') + '<span class="asvh"> ' + esc(a.title) + '</span></a>' : '') + '</li>';
}
// With one class already, joining another can replace it, which is how a student changes class.
function join() {
  return '<form class="asjoin"><label for="ascode">' + (data.length ? 'Code for the other class' : 'Type the class code from your teacher') + '</label><input id="ascode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
    (data.length === 1 ? '<button value="swap">Switch to this class</button><button class="quiet">Add as a second class</button>' : '<button>Join class</button>') + '</form>';
}
function draw() {
  var open = box.querySelector('details.asmore') && box.querySelector('details.asmore').open, typed = box.querySelector('#ascode'), keep = typed ? typed.value : '', focused = typed && typed === document.activeElement;
  var show = !!data && who === ACCT.id() && !!who;
  box.hidden = !show;
  if (!show) { box.innerHTML = ''; changed(); return; }
  var all = items(), week = Date.now() - 7 * 864e5, l = all.filter(function (x) { return !x.r || dueEnd(x.a) >= week; });
  var teacher = ACCT.teacher() ? '<a class="asteach" href="' + HOME + 'assignments.html">Class assignments (teachers)</a>' : '';
  var h = '';
  if (data.length) h = '<p class="asin">' + (data.length > 1 ? 'My classes: ' : 'My class: ') + data.map(function (c) { return '<b>' + esc(c.name) + '</b>, ' + esc(c.teacher); }).join('; ') + '</p><h2>My assignments</h2>' + (l.length ? '<ul>' + l.map(row).join('') + '</ul>' : '<p>Nothing assigned right now.</p>');
  h += '<p class="asmsg" role="status">' + esc(note) + '</p>';
  // A student with no class sees the code box right away. Teachers, and students who have a class, open it when they need it.
  if (!data.length && !ACCT.teacher()) h = '<h2>Which class are you in?</h2>' + join() + h;
  else h += '<details class="asmore"' + (open ? ' open' : '') + '><summary>' + (data.length ? 'Change or leave my class' : 'Join a class with a code') + '</summary>' +
    data.map(function (c) { return '<p>' + esc(c.name) + ', ' + esc(c.teacher) + ' <button type="button" class="quiet" data-leave="' + esc(c.code) + '">Leave<span class="asvh"> ' + esc(c.name) + '</span></button></p>'; }).join('') + join() + '</details>';
  box.innerHTML = h + teacher;
  var i = box.querySelector('#ascode'); i.value = keep; if (focused) i.focus();
  changed();
}
function changed() { dispatchEvent(new Event('assignments')); }
function say(m) { note = m; draw(); }

function doJoin(code, swap) {
  if (busy) return;
  code = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) { say('The class code is 6 letters and numbers.'); return; }
  var old = swap && data.length === 1 && data[0].code !== code ? data[0].code : '';
  busy = true;
  var me = ACCT.id(), r = room(code), m = r.collection('members').doc(me);
  r.get().then(function (d) {
    if (!d.exists) throw { say: 'No class has that code. Check it and try again.' };
    return m.get().then(function (had) {
      if (had.exists) return d;
      if (!d.data().open) throw { say: 'That class is not taking new students. Ask your teacher.' };
      return m.set({ name: ACCT.name(), email: ACCT.email(), at: Date.now() }).then(function () { return d; });
    });
  }).then(function (d) {
    return mine().doc(code).set({ at: Date.now() }).then(function () { return old && drop(old).catch(function () {}); }).then(function () { busy = false; note = 'You joined ' + d.data().name + '.'; var i = box.querySelector('#ascode'); if (i) i.value = ''; return load(); });
  }).catch(function (e) { busy = false; say((e && e.say) || 'Could not join. Check the internet and try again.'); });
}
function drop(code) { return room(code).collection('members').doc(ACCT.id()).delete().then(function () { return mine().doc(code).delete(); }); }
function leave(code) {
  drop(code).then(function () { note = 'You left the class.'; return load(); }, function () { say('Could not leave the class. Check the internet and try again.'); });
}
box.addEventListener('submit', function (e) { e.preventDefault(); doJoin(box.querySelector('#ascode').value, e.submitter && e.submitter.value === 'swap'); });
box.addEventListener('click', function (e) {
  var b = e.target.closest('[data-leave]');
  if (b) { if (b.dataset.sure) leave(b.dataset.leave); else { b.dataset.sure = '1'; b.textContent = 'Tap again to leave'; } return; }
  // Built-in shifts open on this page, without reloading it.
  var a = e.target.closest('[data-go^="#go="]');
  if (a) { e.preventDefault(); location.hash = a.dataset.go; }
});

var css = document.createElement('style');
css.textContent = '#assign{border:2px solid var(--line);border-radius:10px;padding:14px;margin:0 0 22px}#assign[hidden]{display:none}#vStart:has(#pickd:not([hidden])) #assign{display:none}' +
  '#assign ul{list-style:none;margin:10px 0;padding:0;display:grid;gap:8px}#assign li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;background:var(--soft);border-radius:8px;padding:10px 12px}#assign li>span:first-child{flex:1 1 220px}#assign li small{display:block;font-size:14px}' +
  '#assign li a{display:inline-block;background:var(--red);color:#fff;font-weight:600;border-radius:6px;padding:10px 16px;text-decoration:none}.asok{font-weight:600}.asbad{font-weight:800;color:var(--redink)}' +
  '#assign summary{cursor:pointer;min-height:44px;display:list-item;padding-top:10px;font-weight:600}#assign .asmore p{margin:6px 0}.asmsg{font-weight:600}.asmsg:empty{display:none}' +
  '.asjoin{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.asjoin label{flex-basis:100%}#assign .asjoin input{width:11em;text-transform:uppercase}.asteach{display:inline-block;margin-top:8px;color:inherit;font-weight:700}.asvh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}';
document.head.appendChild(css);

// Today's unfinished-or-finished list, for other parts of the start page.
window.ASSIGN.today = function () { return items().map(function (x) { return { title: x.a.title, due: x.a.due, done: !!x.r, href: safeGo(x.a.go) }; }); };
// Called when the start page is shown again: class data is kept, finished work is checked again.
window.ASSIGN.paint = function () {
  if (who !== ACCT.id()) { load(); return; }
  if (!data || !data.some(function (c) { return c.list.length; })) { draw(); return; }
  var me = who;
  ACCT.recent().then(function (w) { if (ACCT.id() === me) { work = w; draw(); } }, function () {});
};
var seen = '-', wasTeacher = false;
ACCT.onChange(function () {
  var k = ACCT.id() + ACCT.email();
  if (k !== seen) { seen = k; wasTeacher = ACCT.teacher(); note = ''; load(); } else if (wasTeacher !== ACCT.teacher()) { wasTeacher = ACCT.teacher(); draw(); }
});
seen = ACCT.id() + ACCT.email(); load();
})();
