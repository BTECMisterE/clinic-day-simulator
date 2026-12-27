// Google sign-in and saved progress, shared by the start page and every practice module.
// Signed in: XP, badges and finished work go to Firestore under the student's Google account.
// Not signed in: everything still works, but nothing is saved for the teacher.
// Needs firebase/config.js and game/game.js. The page needs a .bar at the top for the initials icon.
// Put <div data-acct></div> where the sign-in box should show.
(function () {
'use strict';
var ADMIN = 'afffde5acb98dd589090e82a800226693b51e19c0d03565e315b5d9abb776bc6';
var HOME = new URL('.', document.currentScript.src).href, USER = 'clinicday1_user', OUT = 'clinicday1_out', SEEN = 'clinicday1_seen', SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
// Emulator and test sign-in work on a developer's own computer only.
var Q = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? new URLSearchParams(location.search) : new URLSearchParams();
var auth = null, db = null, user = null, teacher = false, admin = false, pulled = false, pulling = false, cbs = [], note = '', timer = null;
var asked = Promise.resolve(false); // settles to true for a teacher once the database has answered

function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

// The last signed-in student, so pages know who it is before Firebase answers or when it is offline.
var c = read(USER); if (c && typeof c.uid === 'string' && c.uid) user = { uid: c.uid, name: String(c.name || 'Student') };

function id() { return user ? user.uid : ''; }
function changed() { paint(); cbs.forEach(function (f) { f(); }); }
function say(m) { if (note !== m) { note = m; paint(); } }

// ---- connect ----
function load(src) { return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = SDK + src; s.onload = ok; s.onerror = function () { bad(new Error('blocked')); }; document.head.appendChild(s); }); }
function connect() {
  if (!window.FIREBASE_CONFIG) return Promise.reject(new Error('no config'));
  return load('firebase-app-compat.js').then(function () { return Promise.all([load('firebase-auth-compat.js'), load('firebase-firestore-compat.js')]); }).then(function () {
    firebase.initializeApp(window.FIREBASE_CONFIG); auth = firebase.auth(); db = firebase.firestore();
    if (Q.get('emu')) { db.useEmulator(Q.get('emu'), 8085); auth.useEmulator('http://' + Q.get('emu') + ':9099'); }
    else db.settings({ experimentalAutoDetectLongPolling: true });
    return new Promise(function (ok) { auth.onAuthStateChanged(function (u) { onUser(u); ok(true); }); });
  });
}
// The live clinic signs visitors in anonymously. That does not count as signed in here.
function onUser(u) {
  var was = id(), g = u && !u.isAnonymous && u.email ? u : null;
  user = g ? { uid: g.uid, name: ((g.displayName || g.email.split('@')[0]) + '').trim().slice(0, 80), email: g.email.toLowerCase() } : null;
  write(USER, user && { uid: user.uid, name: user.name });
  if (was !== id()) pulled = false;
  if ((read(SEEN) || {}).who !== id()) write(SEEN, null);
  teacher = false; admin = false; note = ''; changed(); sync(); checkTeacher();
}
// Is the signed-in person a teacher, and the admin? The admin is matched by the SHA-256 of the email, the same
// way firebase/firestore.rules does it. Only the database rules protect anything: this decides what to show.
function isAdmin(email) {
  if (!window.crypto || !crypto.subtle) return Promise.resolve(false);
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(email)).then(function (b) { return [].map.call(new Uint8Array(b), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('') === ADMIN; });
}
// listed: on the teacher list, so can make classes. teacher: listed, or a co-teacher of some class.
// The admin is put on the teacher list the first time they sign in, so the database treats them as a teacher.
function role() {
  if (!user || !db) return Promise.resolve({ teacher: false, listed: false, admin: false });
  var email = user.email, at = db.collection('teacherEmails').doc(email);
  return isAdmin(email).then(function (boss) {
    return at.get().then(function (d) {
      var yes = { teacher: true, listed: true, admin: boss };
      if (d.exists) return yes;
      if (boss) return at.set({ addedBy: email, at: Date.now() }).then(function () { return yes; }, function () { return yes; });
      return db.collection('classrooms').where('coTeachers', 'array-contains', email).limit(1).get().then(function (q) { return !q.empty; }, function () { return false; })
        .then(function (co) { return { teacher: co, listed: false, admin: false }; });
    });
  });
}
// Approved teachers get buttons to the teacher pages (tracker.js). The database rules protect the pages themselves.
function checkTeacher() {
  if (!user) { asked = Promise.resolve(false); return; } var me = user.uid;
  asked = role().then(function (r) { if (id() === me && r.teacher) { teacher = true; admin = r.admin; changed(); } return r.teacher; }, function () { return false; });
}
var ready = connect().catch(function () { say('Could not reach Google. Check the internet, then reload the page.'); return false; });

function signIn() {
  if (!auth) { say('Still connecting. Try again in a moment.'); return; }
  say('Opening Google sign-in...');
  var p;
  if (Q.get('emu') && Q.get('temail')) p = auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify({ sub: 'g-' + Q.get('temail'), email: Q.get('temail'), email_verified: true, name: Q.get('tname') || '' })));
  else { var prov = new firebase.auth.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' }); p = auth.signInWithPopup(prov); }
  p.catch(function (e) {
    var k = e && e.code;
    say(k === 'auth/popup-blocked' ? 'The sign-in window was blocked. Allow pop-ups for this site and try again.' :
      (k === 'auth/popup-closed-by-user' || k === 'auth/cancelled-popup-request') ? '' : 'Could not sign in: ' + (k || (e && e.message) || e));
  });
}
function signOut() {
  if (!auth) { say('Could not sign out while offline. Try again when the internet is back.'); return; }
  // Send anything still waiting first, but never hold up signing out for long.
  Promise.race([sync(), new Promise(function (r) { setTimeout(r, 3000); })]).then(function () { return auth.signOut(); });
}

// ---- saving ----
function doc() { return db.collection('progress').doc(user.uid); }
function failed(e) {
  say(e && e.code === 'permission-denied' ? 'Your progress is not saving online yet. It is kept on this device. Tell your teacher.' : 'Your progress is not saved online yet. It will send when the internet is back.');
}
// Bring in progress from other computers once, then send ours. Work that has not gone out stays in OUT.
function sync() {
  if (!db || !user || !user.email || !window.CDG) return Promise.resolve();
  var me = user.uid;
  if (!pulled) {
    if (pulling) return Promise.resolve();
    pulling = true;
    return doc().get().then(function (d) {
      pulling = false; if (id() !== me) return sync();
      var far = null; try { far = d.exists ? JSON.parse(d.data().game) : null; } catch (e) {}
      if (far) CDG.merge(me, far);
      pulled = true; changed(); return sync();
    }, function (e) { pulling = false; if (id() !== me) return sync(); failed(e); });
  }
  var g = CDG.get(me), mine = (read(OUT) || {})[me] || {};
  // Nothing done yet: do not add an empty record (this also keeps teachers off the student list).
  if (!g.xp && !Object.keys(mine).length) { say(''); return Promise.resolve(); }
  var jobs = [doc().set({ name: user.name, email: user.email, xp: Math.round(g.xp), game: JSON.stringify(g), updatedAt: Date.now() })];
  Object.keys(mine).forEach(function (k) {
    var sent = JSON.stringify(mine[k]);
    jobs.push(doc().collection('work').doc(k).set(mine[k]).then(function () {
      var o = read(OUT) || {}; if (o[me] && JSON.stringify(o[me][k]) === sent) { delete o[me][k]; write(OUT, o); }
    }));
  });
  return Promise.all(jobs).then(function () { if (id() === me) say(''); }, function (e) { if (id() === me) failed(e); });
}
function soon() { clearTimeout(timer); timer = setTimeout(sync, 800); }
addEventListener('online', sync);
document.addEventListener('visibilitychange', function () { if (document.hidden && timer) { clearTimeout(timer); timer = null; sync(); } });

// Saves one piece of work: a shift or one round of a module. Saving again with the same key updates it.
// who: the student it belongs to. w: { at, what, mode: 'shift' or 'practice', done, secs, away, groups: [{ l: topic, ok, n, p: passed, a: { category: [right, asked] }, m: [places in missed that belong to this topic] }], missed: [text] }
function record(who, key, w) {
  if (!who || who !== id()) return;
  var o = read(OUT) || {}; (o[who] = o[who] || {})[key] = {
    at: w.at || Date.now(), what: String(w.what).slice(0, 120), mode: w.mode === 'practice' ? 'practice' : 'shift', done: !!w.done, secs: Math.round(w.secs || 0), away: w.away || 0,
    groups: (w.groups || []).slice(0, 80).map(function (g) { var o = { l: String(g.l).slice(0, 160), ok: g.ok, n: g.n, p: !!g.p }; if (g.a) o.a = g.a; if (g.m && g.m.length) o.m = g.m; return o; }),
    missed: (w.missed || []).slice(0, 100).map(function (m) { return String(m).slice(0, 300); })
  };
  write(OUT, o); see(o[who][key], key); soon();
}
// Adds up scored steps by AMCA category. The ids are in progress.js. Each step's a field holds its id.
function byCat(R) { var o = null; R.forEach(function (r) { if (r.a == null) return; o = o || {}; var x = o[r.a] = o[r.a] || [0, 0]; if (r.ok) x[0]++; x[1]++; }); return o; }
// For modules: one finished round. R is the list of scored steps, { s: text, ok, a: AMCA category }.
// Leave a out when the whole module belongs to one category, and list the module in progress.js instead.
function round(what, R, secs) {
  var ok = R.filter(function (r) { return r.ok; }).length;
  record(id(), 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), { what: what, mode: 'shift', done: true, secs: secs, groups: [{ l: what, ok: ok, n: R.length, p: ok / R.length >= 0.8, a: byCat(R) }], missed: R.filter(function (r) { return !r.ok; }).map(function (r) { return r.s; }) });
}

// ---- the initials icon and the sign-in box ----
// Signed in: an icon with the person's initials sits at the left of the page's .bar. It opens a pop-up with who is signed in.
// Signed out: the [data-acct] box on the page asks them to sign in, because nothing is saved until they do.
var open = false;
function initials(n) {
  var c = n.split(','); if (c.length === 2) n = c[1] + ' ' + c[0];
  var w = n.split(/\s+/).map(function (x) { return x.replace(/[^\p{L}\p{N}]/gu, ''); }).filter(Boolean), one = function (x) { return Array.from(x)[0].toUpperCase(); };
  return w.length ? one(w[0]) + (w.length > 1 ? one(w[w.length - 1]) : '') : '?';
}
function icon() {
  var bar = document.querySelector('.bar'); if (!bar) return;
  var el = bar.querySelector('.acctw');
  if (!user) { open = false; if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('span'); el.className = 'acctw'; bar.insertBefore(el, bar.firstChild);
    el.innerHTML = '<button type="button" class="acctic" aria-controls="acctpop"></button><span class="acctpop" id="acctpop" role="group" aria-label="Your account"></span>';
  }
  var b = el.firstChild, p = el.lastChild, out = p.querySelector('[data-acct-do]') === document.activeElement;
  b.innerHTML = esc(initials(user.name)) + (note ? '<i aria-hidden="true">!</i>' : '');
  b.setAttribute('aria-label', 'Your account: ' + user.name + (note ? '. ' + note : '')); b.setAttribute('aria-expanded', open); b.title = user.name;
  p.hidden = !open;
  p.innerHTML = '<span>Signed in as <b>' + esc(user.name) + '</b></span>' + (user.email ? '<span class="accte">' + esc(user.email) + '</span>' : '') +
    '<span role="status">' + (note ? '<b>' + esc(note) + '</b>' : 'Your progress is saved to your Google account.') + '</span><button type="button" data-acct-do="out">Sign out</button>';
  if (out && open) p.lastChild.focus();
}
function toggle(on) { if (open !== on) { open = on; icon(); } }
function paint() {
  icon();
  [].forEach.call(document.querySelectorAll('[data-acct]'), function (el) {
    // Signed in, the box holds only a problem to report, and is hidden when there is none.
    el.classList.toggle('acctin', !!user); el.hidden = !!user && !note;
    el.innerHTML = (user ? '' : '<span>' + (el.dataset.acct === 'teacher' ? 'Sign in with your teacher Google account.' : '<b>Sign in with any Google account to save your progress.</b> The teachers who run this site can see your name, email and scores. Without it you can still practice, but you earn no XP and your teacher will not see your work.') + '</span> <button type="button" data-acct-do="in">Sign in with Google</button>') +
      '<span class="acctmsg" role="status">' + esc(note) + '</span>';
  });
}
document.addEventListener('click', function (e) { var t = e.target; if (!t.closest) return; if (t.closest('.acctic')) toggle(!open); else if (!t.closest('.acctpop')) toggle(false); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { toggle(false); document.querySelector('.acctic').focus(); } });
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-acct-do]'); if (b) { if (b.dataset.acctDo === 'in') signIn(); else signOut(); } });
var css = document.createElement('style');
css.textContent = '[data-acct]{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;border:2px solid var(--line,#b9b9be);border-radius:10px;padding:10px 14px;margin:0 0 18px}[data-acct][hidden]{display:none}[data-acct].acctin{border:0;padding:0}[data-acct] span{flex:0 1 auto}' +
  '[data-acct] .acctmsg{flex-basis:100%;font-weight:600}[data-acct] .acctmsg:empty{display:none}' +
  '.bar .acctw{position:relative;display:inline-block;vertical-align:middle;margin:-7px 12px -7px 0}.bar .acctic{position:relative;box-sizing:border-box;width:38px;height:38px;min-height:0;padding:0;border:2px solid #fff;border-radius:50%;background:#1b5fae;color:#fff;font:700 15px/1 Archivo,Arial,sans-serif;cursor:pointer}.bar .acctic::after{content:"";position:absolute;inset:-6px}.bar .acctic:hover{background:#134a8a}.bar .acctic:focus-visible{outline:3px solid #8fc1ff;outline-offset:2px}' +
  '.bar .acctic i{position:absolute;top:-7px;right:-7px;width:18px;height:18px;border-radius:50%;background:#ffe08a;color:#17171a;font:800 13px/18px Arial,sans-serif}' +
  '.bar .acctpop{position:absolute;top:calc(100% + 10px);left:0;z-index:60;display:grid;gap:6px;box-sizing:border-box;width:290px;max-width:calc(100vw - 32px);padding:14px 16px;border:2px solid #b9b9be;border-radius:10px;background:#fff;color:#17171a;font-size:15px;font-weight:400;line-height:1.4;overflow-wrap:anywhere;box-shadow:0 8px 24px rgba(0,0,0,.25)}.bar .acctpop[hidden]{display:none}.bar .accte{color:#55555c;font-size:14px}' +
  '.bar .acctpop button{justify-self:start;margin-top:4px;min-height:40px;padding:7px 14px;border:2px solid #17171a;border-radius:6px;background:#fff;color:#17171a;font:600 15px/1.3 Archivo,Arial,sans-serif;cursor:pointer}';
document.head.appendChild(css);

// The signed-in student's own saved work, newest first, with anything still waiting to be sent.
function work() {
  var me = id(); if (!db || !user || !user.email) return Promise.reject(new Error('offline'));
  return doc().collection('work').get().then(function (q) {
    var m = {}; q.docs.forEach(function (d) { m[d.id] = d.data(); }); Object.assign(m, (read(OUT) || {})[me] || {});
    if (id() === me) write(SEEN, { v: 2, who: me, at: Date.now(), m: Object.keys(m).reduce(function (o, k) { o[k] = slim(m[k]); return o; }, {}) });
    return list(m);
  });
}
function list(m) { return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.at - a.at; }); }
// The same work with only what the scores need. It comes from a copy on this device, so opening the start page
// does not read every record again. The copy is refreshed from the server after 12 hours, or when my.html opens.
var HOLD = 12 * 3600 * 1000;
function slim(w) { return { at: w.at, what: w.what, done: w.done, mode: w.mode, groups: (w.groups || []).map(function (g) { return { l: g.l, ok: g.ok, n: g.n, a: g.a }; }) }; }
function see(w, k) { var s = read(SEEN); if (s && s.who === id()) { s.m[k] = slim(w); write(SEEN, s); } }
function recent() {
  var s = read(SEEN);
  return s && s.v === 2 && s.who === id() && Date.now() - s.at < HOLD ? Promise.resolve(list(s.m)) : work();
}

window.ACCT = { teacher: function () { return teacher; }, known: function () { return asked; }, admin: function () { return admin; }, role: role, work: work, recent: recent, byCat: byCat, id: id, name: function () { return user ? user.name : ''; }, email: function () { return (user && user.email) || ''; }, token: function () { return auth.currentUser.getIdToken(); }, ready: ready, db: function () { return db; }, onChange: function (f) { cbs.push(f); }, changed: soon, record: record, round: round, problem: function () { return note; }, paint: paint, sync: sync };
paint();
})();
