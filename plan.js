// The exam countdown plan: a short list for today, built from the student's own saved work.
// Shown in the side bar of the start page (tracker.js) and at the top of my.html. Needs progress.js and menu.js.
(function () {
'use strict';
// The day of the CMAC exam, such as '2027-04-14'. While this is '', students see only that the test is in April 2027.
var EXAM_DATE = '';
var MONTH = new Date(2027, 3, 1), DAY = 864e5, MIN = 5, esc = PROG.esc;

// A day as a whole number, on the student's own calendar, so daylight saving time cannot shift it.
function num(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }
function examDay(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; }
function count(now, set) {
  var d = examDay(set), left = num(d || MONTH) - num(now);
  if (d) return left > 1 ? left + ' days until your CMAC exam on ' + d.toLocaleDateString([], { month: 'long', day: 'numeric' }) : left === 1 ? 'Your CMAC exam is tomorrow' : left === 0 ? 'Your CMAC exam is today. Good luck!' : '';
  return left > 1 ? left + ' days until April, your CMAC exam month' : now < new Date(2027, 4, 1) ? 'April is your CMAC exam month' : '';
}
// Ways to practice one category: a 10-question quiz in CMAC study, plus every Main Menu entry that names the
// category in its amca field (see menu.js). A new module joins the plan by adding that field.
function ways(id) {
  var l = [{ href: 'study/#amca=' + id, name: '10-question quiz' }];
  (window.MENU || []).forEach(function (g) { g.items.forEach(function (x) {
    if (x.amca && [].concat(x.amca).indexOf(id) >= 0) l.push({ href: x.href || './#go=' + x.set, name: x.name });
  }); });
  return l;
}
// Today's three things. It is worked out from work saved before today, so the list stays the same all day.
// First: the category with the most exam questions still to win. Then two more from the next six, taking turns.
function build(work, now, set) {
  var today = num(now), before = [], done = [];
  work.forEach(function (w) { (num(new Date(w.at)) < today ? before : done).push(w); });
  var did = {}; PROG.cats(done).forEach(function (r) { if (r.n >= MIN) did[r.c.id] = true; });
  var rank = PROG.cats(before).filter(function (r) { return r.c.q; }).map(function (r) {
    // A category with too few answers counts as half known. A strong one still comes back now and then.
    return { r: r, need: r.c.q * (r.level === 'none' ? 0.5 : Math.max(0.1, 1 - r.v / 100)) };
  }).sort(function (a, b) { return b.need - a.need; });
  var next = rank.slice(1, 7), pick = [rank[0], next[today * 2 % 6], next[(today * 2 + 1) % 6]];
  var items = pick.map(function (p, i) {
    var w = ways(p.r.c.id), a = w[(today + i) % w.length];
    return { href: a.href, name: a.name, cat: p.r.c.n, why: p.r.c.q + ' exam questions, ' + (p.r.level === 'none' ? 'not enough answers yet' : 'you are at ' + p.r.v + '%'), done: !!did[p.r.c.id] };
  });
  // In the last eight weeks, Friday's third item is a timed practice exam.
  var left = num(examDay(set) || MONTH) - today;
  if (now.getDay() === 5 && left <= 56 && count(now, set)) items[2] = { href: 'study/', name: 'Practice exam, 50 questions', cat: 'All subjects', why: '43 minutes, like the real exam', done: done.some(function (w) { return w.what === 'CMAC practice exam' || w.what === 'Full CMAC practice exam'; }) };
  return { countdown: count(now, set), items: items };
}
function html(work) {
  var p = build(work, new Date(), EXAM_DATE), n = p.items.filter(function (x) { return x.done; }).length;
  return '<section class="plan" aria-labelledby="planh"><h2 id="planh">Today\u2019s study plan</h2>' + (p.countdown ? '<p class="plcount">' + esc(p.countdown) + '</p>' : '') + '<ul>' +
    p.items.map(function (x) { return '<li' + (x.done ? ' class="pldone"' : '') + '><a href="' + esc(x.href) + '"><i aria-hidden="true">' + (x.done ? '\u2713' : '') + '</i><span><b>' + esc(x.cat) + '</b><span>' + esc(x.name) + '</span><small>' + (x.done ? 'Done today' : esc(x.why)) + '</small></span></a></li>'; }).join('') +
    '</ul>' + (n === p.items.length ? '<p class="plall">All done for today.</p>' : '') + '</section>';
}
var css = document.createElement('style');
css.textContent = '.plan li{display:block}#track .plan li{display:block}.plan h2{margin:0;font-size:18px;font-weight:800}.plan p{margin:2px 0 0;font-size:14px;font-weight:600}.plan ul{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:8px}.plan li{margin:0}' +
  '.plan a{display:grid;grid-template-columns:22px minmax(0,1fr);gap:10px;align-items:start;min-height:44px;padding:8px 10px;border:2px solid var(--line,#b9b9be);border-radius:8px;color:inherit;text-decoration:none;line-height:1.3}.plan a:hover,.plan a:focus-visible{border-color:#1b5fae}' +
  '.plan i{box-sizing:border-box;width:22px;height:22px;border:2px solid currentColor;border-radius:4px;font-style:normal;font-weight:800;line-height:18px;text-align:center}.plan .pldone i{background:#22682a;border-color:#22682a;color:#fff}' +
  '.plan a b,.plan a span span,.plan a small{display:block}.plan a b{font-size:15px}.plan a span span{font-size:14px}.plan a small{font-size:13px;opacity:.85}.plan .plall{margin-top:8px}';
document.head.appendChild(css);
window.PLAN = { build: build, count: count, html: html };
})();
