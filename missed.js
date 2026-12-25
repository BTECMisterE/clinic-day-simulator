// What a group of students misses most, for the teacher's Student progress page (board.html).
// CMAC study questions come from each student's right and wrong counts (study/study.js keeps them in the game record).
// Everything else comes from the missed steps saved with each finished activity. Work done with hints does not count.
(function () {
'use strict';
var esc = PROG.esc, SHOW = 25, S = window.STUDY, STUDY_WORK = /^(CMAC study: |CMAC practice exam|Full CMAC practice exam)/;
var names = function (l) { return l.map(function (s) { return s.name; }).sort().join(', '); };
var pct = function (a, b) { return Math.round(a / b * 100); };
var amca = function (id) { return (PROG.CATS.filter(function (c) { return c.id === String(id); })[0] || { n: '' }).n; };

// Steps whose text changes from patient to patient count as one, such as "Charted pulse: 86" and "Charted pulse: 72".
var plain = function (m) { return m.replace(/^(Charted [^:]+): .*$/, '$1').replace(/^Rack \d+: .*$/, 'Put a rack of tubes in the order of draw'); };

// Questions someone still gets wrong. A student who got it right on their last try no longer counts as missing it.
// only: '' for all, 'c5' for a book chapter, 'a3.03' for an AMCA category.
function questions(students, only) {
  var out = [];
  S.topics.forEach(function (t) {
    t.questions.forEach(function (q) {
      if (only && only !== 'c' + q[5] && only !== 'a' + t.amca) return;
      var tried = 0, right = 0, wrong = 0, who = [];
      students.forEach(function (s) {
        var m = s.study && s.study[q[0]]; if (!Array.isArray(m)) return;
        tried++; right += +m[0] || 0; wrong += +m[1] || 0; if (m[2]) who.push(s);
      });
      if (who.length) out.push({ q: q[1], a: q[2][q[3]], why: q[4], ch: q[5], cat: amca(t.amca), who: who, tried: tried, miss: pct(wrong, right + wrong) });
    });
  });
  return out.sort(function (a, b) { return b.who.length - a.who.length || b.miss - a.miss || a.q.localeCompare(b.q); });
}
// Missed steps in the labs, skills and shifts. Each step is counted under its own topic when the record says which one
// it was. Older shift records do not, so those steps are listed under the name of the whole shift.
function steps(students, since) {
  var by = {}, tried = {};
  students.forEach(function (s) {
    (s.work || []).forEach(function (w) {
      if (w.mode === 'practice' || w.at < since || STUDY_WORK.test(w.what)) return;
      var gs = w.groups || [], bad = gs.filter(function (g) { return g.ok < g.n; }), did = {};
      did[w.what] = 1; gs.forEach(function (g) { did[g.l] = 1; });
      Object.keys(did).forEach(function (k) { (tried['$' + k] = tried['$' + k] || {})[s.id] = 1; });
      (w.missed || []).forEach(function (m, i) {
        m = plain(m);
        var g = gs.filter(function (x) { return x.m && x.m.indexOf(i) >= 0; })[0] || (bad.length === 1 && bad[0]), on = g ? g.l : w.what, k = on + '\n' + m;
        var r = by[k] = by[k] || { on: on, s: m, who: [], times: 0 };
        r.times++; if (r.who.indexOf(s) < 0) r.who.push(s);
      });
    });
  });
  return Object.keys(by).map(function (k) { var r = by[k]; r.tried = Object.keys(tried['$' + r.on]).length; return r; })
    .sort(function (a, b) { return b.who.length - a.who.length || b.times - a.times || a.on.localeCompare(b.on) || a.s.localeCompare(b.s); });
}

function more(l, all, k) { return l.length > SHOW && !all ? '<p class="no-print"><button type="button" class="quiet" data-more="' + k + '">Show all ' + l.length + '</button></p>' : ''; }
function table(head, l, all, row) { return '<div class="scroll"><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + (all ? l : l.slice(0, SHOW)).map(row).join('') + '</tbody></table></div>'; }
function people(r) { return '<details><summary>' + r.who.length + ' of ' + r.tried + '</summary>' + esc(names(r.who)) + '</details>'; }
// o: { only, days, all: { q: true, s: true } } is what the teacher has picked on the page.
function since(o) { return o.days ? Date.now() - o.days * 864e5 : 0; }
function html(students, o) {
  var q = questions(students, o.only), s = steps(students, since(o)), opt = function (v, t, on) { return '<option value="' + v + '"' + (String(on) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; };
  var used = {}; S.topics.forEach(function (t) { t.questions.forEach(function (x) { used['c' + x[5]] = used['a' + t.amca] = 1; }); });
  return '<h2>CMAC study questions</h2><p class="small">Questions students got wrong the last time they answered them. A question drops off for a student once they get it right.</p>' +
    '<div class="tools no-print"><label>Show <select id="mOnly">' + opt('', 'every question', o.only) +
    '<optgroup label="AMCA category">' + PROG.CATS.filter(function (c) { return used['a' + c.id]; }).map(function (c) { return opt('a' + c.id, c.n, o.only); }).join('') + '</optgroup>' +
    '<optgroup label="Book chapter">' + S.chapters.map(function (n, i) { return used['c' + (i + 1)] ? opt('c' + (i + 1), 'Chapter ' + (i + 1) + ': ' + n, o.only) : ''; }).join('') + '</optgroup></select></label></div>' +
    (q.length ? table(['Question', 'Students missing it', 'Wrong answers', 'Where it fits'], q, o.all.q, function (r) {
      return '<tr><td><b>' + esc(r.q) + '</b><details><summary>Answer</summary><b>' + esc(r.a) + '</b><br>' + esc(r.why) + '</details></td><td>' + people(r) + '</td><td>' + r.miss + '%</td><td>Chapter ' + r.ch + '<br><span class="small">' + esc(r.cat) + '</span></td></tr>';
    }) + more(q, o.all.q, 'q') : '<p>No missed questions here yet.</p>') +
    '<h2>Skills, labs and shifts</h2><p class="small">Steps and questions missed without hints. The second number is how many students did that activity. Some activities pick questions at random, so not all of them saw each one.</p>' +
    '<div class="tools no-print"><label>From <select id="mDays">' + opt(0, 'any time', o.days) + opt(7, 'the last 7 days', o.days) + opt(30, 'the last 30 days', o.days) + '</select></label></div>' +
    (s.length ? table(['Missed', 'Students who missed it', 'Times', 'Activity'], s, o.all.s, function (r) { return '<tr><td><b>' + esc(r.s) + '</b></td><td>' + people(r) + '</td><td>' + r.times + '</td><td>' + esc(r.on) + '</td></tr>'; }) + more(s, o.all.s, 's') : '<p>No missed steps here yet.</p>');
}
// The same two lists for the spreadsheet, in full.
function rows(students, o) {
  return [['Type', 'Question or step', 'Answer', 'Students who missed it', 'Students who tried it', 'Wrong answers (%)', 'Times missed', 'Where it fits', 'Names']]
    .concat(questions(students, o.only).map(function (r) { return ['CMAC study', r.q, r.a, r.who.length, r.tried, r.miss, '', 'Chapter ' + r.ch + ', ' + r.cat, names(r.who)]; }))
    .concat(steps(students, since(o)).map(function (r) { return ['Activity', r.s, '', r.who.length, r.tried, '', r.times, r.on, names(r.who)]; }));
}
window.MISSED = { questions: questions, steps: steps, html: html, rows: rows };
})();
