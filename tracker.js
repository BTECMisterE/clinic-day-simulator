// The side bar on the start page: the progress buttons, today's study plan (plan.js), then one bar for each AMCA category from the student's own saved work.
// It uses the same scores and levels as my.html (both come from progress.js). Signed-out visitors do not see it.
(function () {
'use strict';
var run = 0, wide = matchMedia('(min-width:1060px)'), esc = PROG.esc;
var ICON = { strong: '\u2713', mid: '\u25D0', weak: '!', none: '\u2013' }, WORD = { strong: 'Strong', mid: 'Getting there', weak: 'Needs work' };
function el() { return document.getElementById('track'); }
function row(r) {
  var none = r.level === 'none';
  return '<li><span class="tkn">' + esc(r.c.n) + '</span><span class="tkv">' + (none ? (r.n ? r.n + ' answered' : 'Not tried') : r.v + '% <span class="lv lv-' + r.level + '"><i title="' + WORD[r.level] + '" aria-hidden="true">' + ICON[r.level] + '</i><span class="tkw">' + WORD[r.level] + '</span></span>') + '</span>' +
    '<span class="tkb" aria-hidden="true"><span style="width:' + (none ? 0 : r.v) + '%"></span></span></li>';
}
function draw(work) {
  var st = PROG.cats(work);
  var box = el().querySelector('.tkbody'), n = function (k) { return st.filter(function (r) { return r.level === k; }).length; }, d = box.querySelector('details'), open = d && !wide.matches ? d.open : wide.matches;
  var sum = [n('strong') && n('strong') + ' strong', n('mid') && n('mid') + ' getting there', n('weak') && n('weak') + (n('weak') > 1 ? ' need work' : ' needs work')].filter(Boolean).join(', ') || 'Answer 5 questions in a subject to see your level';
  box.innerHTML = PLAN.html(work) + '<details' + (open ? ' open' : '') + '><summary><b>What I know by subject</b><span>' + sum + '</span></summary><ul>' + st.map(row).join('') + '</ul>' +
    '<p class="tkk"><span class="lv lv-strong"><i>' + ICON.strong + '</i>Strong</span> <span class="lv lv-mid"><i>' + ICON.mid + '</i>Getting there</span> <span class="lv lv-weak"><i>' + ICON.weak + '</i>Needs work</span></p></details>';
}
// Shows the side bar, or hides it when nobody is signed in or an activity is being set up.
function paint(hide) {
  var my = ++run, box = el();
  if (hide || !ACCT.id()) { box.hidden = true; if (!ACCT.id()) box.innerHTML = ''; return; }
  if (!box.querySelector('.tkbody')) box.innerHTML = '<a class="tkmine" href="my.html"><b>My strengths and progress</b><span>See what you do well and what to study next</span></a><a class="tkteach" href="board.html" hidden>Student progress (teachers)</a><a class="tkteach" href="board.html#missed" hidden>Most missed questions (teachers)</a><a class="tkteach tkadmin" href="assignments.html#addteacher" hidden>Manage teachers</a><a class="tkteach" href="teachers.html" hidden>Teacher tutorial</a><div class="tkbody"></div>';
  [].forEach.call(box.querySelectorAll('.tkteach'), function (a) { a.hidden = !(a.classList.contains('tkadmin') ? ACCT.admin() : ACCT.teacher()); }); box.hidden = false;
  ACCT.ready.then(function () { return my === run && ACCT.email() ? ACCT.recent() : null; }).then(function (w) { if (w && my === run) draw(w); }, function () { if (my === run) box.querySelector('.tkbody').innerHTML = ''; });
}
wide.addEventListener('change', function () { var d = el().querySelector('details'); if (d) d.open = wide.matches; });
var css = document.createElement('style');
css.textContent = '#home{display:grid;gap:22px;align-items:start}#track{order:-1;border:2px solid var(--line);border-radius:10px;padding:14px}#track .tkbody:not(:empty){margin-top:12px}' +
  '#track .tkmine,#track .tkteach{display:block;border-radius:8px;padding:12px 14px;color:#fff;text-align:center;text-decoration:none}#track .tkmine{background:#a3151d}#track .tkmine:hover,#track .tkmine:focus{background:#7d0f15}#track .tkmine b{display:block;font-size:19px;line-height:1.25}#track .tkmine span{display:block;font-size:14px;margin-top:2px}#track .tkteach{margin-top:8px;background:#1b5fae;font-weight:700}#track .tkteach:hover,#track .tkteach:focus{background:#134a8a}#track .tkteach[hidden]{display:none}' +
  '@media(min-width:1060px){#vStart .wrap:has(#track:not([hidden])){max-width:1240px}#home:has(#track:not([hidden])){grid-template-columns:minmax(0,1fr) 310px}#track{order:0}}' +
  '#track details{margin-top:16px}#track summary{cursor:pointer;min-height:44px}#track summary b{font-size:18px;font-weight:800}#track summary span{display:block;font-size:14px}#track ul{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:9px}' +
  '#track li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 10px;align-items:end;font-size:14px;line-height:1.25}.tkv{font-weight:600;white-space:nowrap}.tkb{grid-column:1/-1;height:8px;border-radius:4px;background:light-dark(#d9e5f3,#33404f);overflow:hidden}.tkb span{display:block;height:100%;border-radius:4px;background:light-dark(#1d5fa8,#8fc1ff)}' +
  '#track li .lv i{margin:0 0 0 4px}#track .lv-mid i{color:#17171a}.tkw{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.tkk{display:flex;flex-wrap:wrap;gap:4px 12px;margin:12px 0 8px;font-size:13px}';
document.head.appendChild(css);
window.TRACK = { paint: paint };
})();
