// Shared by the teacher pages (board.html and assignments.html).
// A teacher may read a student's saved work only if that student is in one of the teacher's own classes. The database
// rules check this through teacherStudents/{teacher}/students/{student}, which names the class that links the two.
// The rules still require the student to be in that class, so an old entry gives no access.
(function () {
'use strict';
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

// Records which class each of these students is in. uids maps a student's account id to a class code.
// Database rules from before this change refuse the write, and let teachers read without it, so a failure is ignored.
function link(uids) {
  var mine = ACCT.db().collection('teacherStudents').doc(ACCT.id()).collection('students');
  return Promise.all(Object.keys(uids).map(function (u) { return mine.doc(u).set({ code: uids[u] }).catch(function () {}); }));
}

// The classes this person can manage, as database documents: every class for the admin, otherwise the ones they
// own or co-teach. A search can be refused (a co-teacher owns none, or the newest rules are not published yet),
// which just means none from that search.
function rooms(admin) {
  var all = ACCT.db().collection('classrooms');
  var find = function (q) { return q.get().then(function (r) { return r.docs; }, function (e) { if (e && e.code === 'permission-denied') return null; throw e; }); };
  return Promise.all([find(admin ? all : all.where('teacherUid', '==', ACCT.id())), admin ? [] : find(all.where('coTeachers', 'array-contains', ACCT.email()))]).then(function (r) {
    // Under older database rules the admin may not list every class, so fall back to their own.
    if (admin && !r[0]) return rooms(false);
    if (!r[0] && !r[1]) { var e = new Error('refused'); e.code = 'permission-denied'; throw e; }
    var seen = {};
    return (r[0] || []).concat(r[1] || []).filter(function (d) { if (seen[d.id]) return false; seen[d.id] = true; return true; });
  });
}

// Asks the invite script (mail/invite.gs) to email someone just added: a teacher, or with a class code a co-teacher.
// Resolves with a sentence to show, which is empty when the script is not set up. It never rejects.
function invite(to, code) {
  if (!window.INVITE_URL) return Promise.resolve('');
  var failed = 'The invite email did not send, so let them know yourself.';
  // A plain-text body keeps the browser from asking the script for permission first, which it cannot answer.
  return ACCT.token().then(function (t) { return fetch(window.INVITE_URL, { method: 'POST', body: JSON.stringify({ token: t, to: to, code: code || '' }) }); })
    .then(function (r) { return r.json(); })
    .then(function (r) { return r.ok ? 'We emailed them an invite.' : r.error === 'already sent' ? 'They were emailed an invite within the last hour.' : failed; }, function () { return failed; });
}

// The box where the admin adds and removes teachers, drawn into el. It stays hidden for everyone else.
var drawn = '';
function panel(el) {
  var me = ACCT.id() + ACCT.email();
  if (me === drawn) return; drawn = me; el.hidden = true; el.innerHTML = '';
  if (!ACCT.id()) return;
  ACCT.ready.then(function () {
    if (!ACCT.db() || !ACCT.email() || me !== drawn) return;
    return ACCT.role().then(function (r) {
      if (!r.admin || me !== drawn) return;
      var list = ACCT.db().collection('teacherEmails');
      el.innerHTML = '<h2 id="addteacher">Teachers</h2><p class="small">Only you can add and remove teachers. Each teacher makes their own classes and sees only the students in them. You see everything.</p>' +
        '<form class="tools"><label>Their Google email<input type="email" autocomplete="off" required></label><button>Add teacher</button></form><p role="status"></p><ul></ul>';
      el.hidden = false;
      var say = el.querySelector('[role=status]'), input = el.querySelector('input'), ul = el.querySelector('ul');
      var offline = function () { say.textContent = 'That did not save. Check the internet and try again.'; };
      var fill = function () {
        return list.get().then(function (q) {
          ul.innerHTML = q.docs.map(function (x) { return x.id; }).sort().map(function (e) {
            return '<li>' + esc(e) + (e === ACCT.email() ? ' <span class="small">(you, admin)</span>' : ' <button type="button" class="quiet" data-remove="' + esc(e) + '">Remove<span class="vh"> ' + esc(e) + '</span></button>') + '</li>';
          }).join('');
        }, function () {});
      };
      el.querySelector('form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var e = input.value.trim().toLowerCase();
        if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]+$/.test(e)) { say.textContent = 'Type a full email address.'; return; }
        list.get().then(function (q) {
          if (q.docs.some(function (x) { return x.id === e; })) { say.textContent = e + ' is already a teacher.'; return; }
          return list.doc(e).set({ addedBy: ACCT.email(), at: Date.now() }).then(function () { input.value = ''; say.textContent = e + ' can now sign in as a teacher.'; var done = say.textContent; invite(e).then(function (m) { if (m && say.textContent === done) say.textContent = done + ' ' + m; }); return fill(); });
        }).catch(offline);
      });
      ul.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-remove]'); if (!b) return;
        if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to remove'; return; }
        var e = b.dataset.remove;
        list.doc(e).delete().then(function () { say.textContent = e + ' is no longer a teacher.'; return fill(); }, offline);
      });
      return fill().then(function () { if (location.hash === '#addteacher') el.scrollIntoView(); });
    });
  }).catch(function () {});
}
window.TEACH = { link: link, rooms: rooms, panel: panel, invite: invite };
})();
