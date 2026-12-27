// Live clinic: one shared clinic for the whole class.
// Charts move front desk > rooming > Dr. Patel (teacher) > orders > checkout, live on every device.
// Only fictional patients are stored. See firebase/README.md.
(function () {
  'use strict';
  var L = window.LIVE;
  // Test switches (emulator, local SDK copy) work on a developer's own computer only.
  var Q = new URLSearchParams(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.search : '');
  var SDK = Q.get('sdk') || 'https://www.gstatic.com/firebasejs/10.12.2/';
  var STAGES = [
    ['scheduled', 'Front desk: check in', 'frontdesk'],
    ['arrived', 'Waiting room: room the patient', 'rooming'],
    ['roomed', 'Ready for Dr. Patel', 'teacher'],
    ['orders', 'Orders to do', 'orders'],
    ['checkout', 'Checkout', 'checkout'],
    ['done', 'Done', '']
  ];
  var ROLES = [['frontdesk', 'Front desk (check-in)'], ['rooming', 'Rooming MA (vitals)'], ['orders', 'Clinical MA (in-office orders)'], ['checkout', 'Checkout'], ['any', 'Float: any student stage'], ['patient', 'Patient actor (seniors)']];
  var SECTION = { scheduled: 'checkin', arrived: 'rooming', orders: 'orderwork', checkout: 'checkout' };
  var NEXT = { scheduled: 'arrived', arrived: 'roomed', orders: 'checkout', checkout: 'done' };
  var SLOW_MIN = 8;
  // What a student does to start work on a chart at each station.
  var CALL = { scheduled: 'Call to the front desk', arrived: 'Call back to a room', orders: 'Start the orders', checkout: 'Call to checkout' };
  var WAITING = { scheduled: 'is waiting at the front desk', arrived: 'is in the waiting room', orders: 'has in-office orders waiting', checkout: 'is ready for checkout' };

  var db, auth, uid = null;
  var st = { view: 'start', teacher: false, code: '', clinic: null, me: null, visits: {}, open: null, draft: null, msg: '', unsub: [] };
  var app = document.getElementById('app');
  var saveTimer = null, autoTimer = null;

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function low(s) { return String(s == null ? '' : s).toLowerCase().trim(); }
  function dig(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function caseOf(v) { if (v.persona) return hydrate(v.persona); return L.CASES.find(function (c) { return c.id === v.caseId; }) || null; }
  function nameOf(v) { var ci = v.checkin || {}; if (v.actorUid && (ci.first || ci.last) && v.stage !== 'scheduled') return ((ci.first || '') + ' ' + (ci.last || '')).trim(); return ((v.chart && v.chart.first !== undefined && (v.chart.first + ' ' + v.chart.last)) || (v.actorUid ? 'New patient (actor ' + (v.actorNum || '') + ')' : 'Patient')).trim(); }
  function stageLabel(k) { var s = STAGES.find(function (x) { return x[0] === k; }); return s ? s[1] : k; }
  function mins(t) { return Math.max(0, Math.floor((Date.now() - (t || Date.now())) / 60000)); }
  function seeded(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function shuffled(arr, seed) { var r = seeded(seed), a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function roleOk(stage) { if (!st.me) return false; var need = (STAGES.find(function (x) { return x[0] === stage; }) || [])[2]; return need && need !== 'teacher' && (st.me.role === 'any' || st.me.role === need); }
  function setMsg(m, bad) { st.msg = m ? { text: m, bad: !!bad } : ''; var el = $('msg'); if (el) { el.textContent = m || ''; el.className = 'msg' + (bad ? ' bad' : ''); } }
  function load(src) { return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = SDK + src; s.onload = ok; s.onerror = function () { bad(new Error('blocked')); }; document.head.appendChild(s); }); }
  // The code is what lets people in, so it has to be hard to guess: 6 of 32 characters, about a billion codes.
  function newCode() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; crypto.getRandomValues(new Uint8Array(6)).forEach(function (n) { s += a[n % 32]; }); return s; }
  function clinicRef(c) { return db.collection('clinics').doc(c || st.code); }
  function visitRef(id) { return clinicRef().collection('visits').doc(id); }
  function errText(e) { return (e && e.code === 'permission-denied') ? 'Not allowed.' : ((e && e.message) || String(e)); }

  // ---------- connect ----------
  function connect() {
    var cfg = window.FIREBASE_CONFIG;
    if (!cfg) return Promise.reject(new Error('Firebase is not set up (firebase/config.js).'));
    return load('firebase-app-compat.js').then(function () { return load('firebase-auth-compat.js'); }).then(function () { return load('firebase-firestore-compat.js'); }).then(function () {
      firebase.initializeApp(cfg);
      auth = firebase.auth(); db = firebase.firestore();
      var emu = Q.get('emu');
      if (emu) { db.useEmulator(emu, 8085); auth.useEmulator('http://' + emu + ':9099'); }
      else db.settings({ experimentalAutoDetectLongPolling: true });
      return new Promise(function (ok, bad) {
        var first = true;
        var stop = auth.onAuthStateChanged(function (u) {
          if (u) { stop(); ok(u); return; }
          if (first) { first = false; auth.signInAnonymously().catch(bad); }
        });
      });
    }).then(function (u) { uid = u.uid; });
  }

  // ---------- start screen ----------
  function viewStart() {
    var saved = {}; try { saved = JSON.parse(localStorage.getItem('liveclinic') || '{}'); } catch (e) {}
    var g = gUser();
    app.innerHTML =
      '<h1>Live clinic</h1><p class="lead">The whole class runs one clinic together. Each patient\'s chart moves from the front desk to rooming, to Dr. Patel, to in-office orders, to checkout, and shows up on everyone\'s screen as it moves.</p>' +
      '<p id="msg" class="msg" role="status"></p>' +
      (!g ? '<div class="card signin"><h2>Sign in</h2><p class="small">Students and teachers: sign in with your Google account.</p><button type="button" id="gIn">Sign in with Google</button></div>' :
      '<p class="small">Signed in as <b>' + esc(g.displayName || g.email) + '</b> (' + esc(g.email) + ') · <button type="button" class="link" id="gOut">Sign out</button></p>' +
      '<div class="two"><div><div class="card" id="mine" hidden></div><form class="card" id="joinF"><h2>Join a clinic</h2>' +
      '<label for="jc">Clinic code from your teacher</label><input id="jc" class="jcode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<label for="jr">Your job right now</label><select id="jr">' + ROLES.map(function (r) { return '<option value="' + r[0] + '"' + (saved.role === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>' +
      '<button type="submit">Join the clinic</button><p class="small">Never type a real patient\'s name or information.</p></form></div>' +
      '<div class="card" id="teachF" hidden><h2>Teacher</h2><p class="small">You play Dr. Patel. See also: <a href="../board.html">student progress</a>.</p><div id="tArea"></div></div></div>') +
      '<p class="small"><a href="../">Back to the Clinic Day Simulator</a> · <a href="tutorial.html">How the live clinic works</a> · <a href="paperwork.html">Patient paperwork to print</a> · <a href="../firebase/test.html">Test the connection</a></p>';
    if ($('gIn')) $('gIn').addEventListener('click', googleIn);
    if ($('gOut')) $('gOut').addEventListener('click', function () {
      setMsg('Signing out...');
      auth.signOut().then(function () { return auth.signInAnonymously(); }).then(function (u) { uid = u.user.uid; st.teacherOk = false; setMsg(''); render(); }, function (e) { setMsg(errText(e), 1); });
    });
    if (g) { $('joinF').addEventListener('submit', function (e) { e.preventDefault(); join($('jc').value, $('jr').value); }); loadJoined(); loadTeacherArea(); }
    if (st.msg) setMsg(st.msg.text, st.msg.bad);
  }
  function remember(o) { var s = {}; try { s = JSON.parse(localStorage.getItem('liveclinic') || '{}'); } catch (e) {} Object.assign(s, o); try { localStorage.setItem('liveclinic', JSON.stringify(s)); } catch (e) {} }
  function myEmail() { var g = gUser(); return g ? g.email.toLowerCase() : ''; }
  function myName() { var g = gUser(); return ((g && (g.displayName || g.email.split('@')[0])) || '').trim().slice(0, 40); }
  // Clinics this account has joined, from joined/{uid}/clinics, so a student can get back in from any computer.
  // Deleted clinics and ones more than 7 days old drop off the list.
  function loadJoined() {
    var me = uid, col = db.collection('joined').doc(me).collection('clinics');
    col.get().then(function (qs) {
      return Promise.all(qs.docs.map(function (d) {
        var gone = function () { d.ref.delete().catch(function () {}); return null; };
        return clinicRef(d.id).get().then(function (c) {
          if (!c.exists || Date.now() - (c.data().createdAt || 0) > 7 * 864e5) return gone();
          return clinicRef(d.id).collection('members').doc(me).get().then(function (m) { return m.exists ? { code: d.id, c: c.data(), m: m.data() } : gone(); });
        }).catch(function (e) { return e && e.code === 'permission-denied' ? gone() : null; });
      }));
    }).then(function (rows) {
      rows = rows.filter(Boolean).sort(function (a, b) { return (b.m.at || 0) - (a.m.at || 0); });
      var l = $('mine'); if (!l || me !== uid || !rows.length) return;
      l.innerHTML = '<h2>Go back to your clinic</h2><ul class="clist">' + rows.map(function (r, i) {
        var job = ROLES.filter(function (x) { return x[0] === r.m.role; })[0];
        return '<li><button type="button" data-rejoin="' + i + '"' + (i ? ' class="quiet"' : '') + '>Rejoin ' + esc(r.c.teacherName || 'clinic') + ' \u00b7 ' + esc(r.code) + '</button> <span class="small">' + esc(job ? job[1] : '') + ', started ' + esc(new Date(r.c.createdAt || 0).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + '</span></li>';
      }).join('') + '</ul><p class="small">You keep your job and any chart you were working on.</p>';
      l.hidden = false;
      l.querySelectorAll('[data-rejoin]').forEach(function (b) { b.addEventListener('click', function () { var r = rows[+b.getAttribute('data-rejoin')]; enter(r.code, r.m.num, r.m.role); }); });
    }).catch(function () {});
  }

  function enter(code, num, role) { st.code = code; st.me = { num: num, role: role }; st.teacher = false; remember({ role: role }); listen(); }
  function join(code, role) {
    var num = myName(), me = uid;
    code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z0-9]{4,8}$/.test(code)) return setMsg('Type the clinic code from your teacher.', 1);
    setMsg('Joining...');
    clinicRef(code).collection('members').doc(me).set({ num: num, role: role, at: Date.now(), email: myEmail() }).then(function () {
      db.collection('joined').doc(me).collection('clinics').doc(code).set({ at: Date.now() }).catch(function () {});
      enter(code, num, role);
    }).catch(function (e) { setMsg(e && e.code === 'permission-denied' ? 'Could not join. Check the code with your teacher. The clinic may also be closed to new students.' : 'Could not join: ' + errText(e), 1); });
  }

  // ---------- teacher sign-in (Google) ----------
  // A teacher is a Google account whose email is listed in Firestore teacherEmails (see firebase/README.md).
  function gUser() { var u = auth && auth.currentUser; return u && !u.isAnonymous && u.email ? u : null; }
  function googleIn() {
    setMsg('Opening Google sign-in...');
    var p;
    if (Q.get('emu') && Q.get('temail')) {
      // Local testing only: the Auth emulator accepts a made-up Google token.
      p = auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify({ sub: 'g-' + Q.get('temail'), email: Q.get('temail'), email_verified: true, name: Q.get('tname') || '' })));
    } else {
      var prov = new firebase.auth.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
      p = auth.signInWithPopup(prov);
    }
    p.then(function (r) { uid = r.user.uid; setMsg(''); render(); }, function (e) {
      var c = e && e.code;
      setMsg(c === 'auth/popup-blocked' ? 'The sign-in window was blocked. Allow pop-ups for this site and try again.' :
        c === 'auth/operation-not-allowed' ? 'Google sign-in is not turned on in Firebase yet (Authentication > Sign-in method > Google).' :
        c === 'auth/unauthorized-domain' ? 'This website is not on the Firebase authorized domains list.' :
        (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') ? '' : 'Could not sign in: ' + ((e && (e.code || e.message)) || e), 1);
    });
  }
  function isListedTeacher() {
    var g = gUser(); if (!g) return Promise.resolve(false);
    return db.collection('teacherEmails').doc(g.email.toLowerCase()).get().then(function (d) { return d.exists; }, function () { return false; });
  }
  function loadTeacherArea() {
    isListedTeacher().then(function (ok) {
      st.teacherOk = ok;
      var el = $('tArea'); if (!el) return;
      if (!ok) return;
      $('teachF').hidden = false;
      el.innerHTML = '<button type="button" id="tNew">Start a new clinic</button><h3>Your clinics</h3><div id="tList"><p class="small">Loading...</p></div>' +
        '<details><summary>Add another teacher</summary><label for="tAdd">Their Google email</label><input id="tAdd" type="email" autocomplete="off"><button type="button" class="quiet" id="tAddB">Add teacher</button></details>';
      $('tNew').addEventListener('click', function () { teacherStart(null); });
      $('tAddB').addEventListener('click', function () {
        var e = low($('tAdd').value);
        if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]+$/.test(e)) return setMsg('Type a full email address.', 1);
        db.collection('teacherEmails').doc(e).set({ addedBy: gUser().email.toLowerCase(), at: Date.now() }).then(function () { $('tAdd').value = ''; setMsg(e + ' can now sign in as a teacher.'); }, function (x) { setMsg('Could not add: ' + errText(x), 1); });
      });
      db.collection('clinics').where('teacherUid', '==', uid).get().then(function (qs) {
        var rows = qs.docs.map(function (d) { return Object.assign({ code: d.id }, d.data()); }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        var l = $('tList'); if (!l) return;
        l.innerHTML = rows.length ? '<ul class="clist">' + rows.map(function (c) {
          return '<li><button type="button" class="quiet" data-go="' + esc(c.code) + '">Open ' + esc(c.code) + '</button> <button type="button" class="link small" data-del="' + esc(c.code) + '">Delete</button> <span class="small">started ' + esc(new Date(c.createdAt || 0).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + (c.open === false ? ' · closed to new students' : '') + '</span></li>';
        }).join('') + '</ul>' : '<p class="small">No clinics yet.</p>';
        l.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { teacherStart(b.getAttribute('data-go')); }); });
        l.querySelectorAll('[data-del]').forEach(function (b) { b.addEventListener('click', function () {
          var code = b.getAttribute('data-del'), li = b.parentElement;
          li.insertAdjacentHTML('beforeend', '<div class="delask">Delete clinic ' + esc(code) + ' and all its charts and scores? This cannot be undone. <button type="button" class="yes">Yes, delete</button> <button type="button" class="quiet no">Cancel</button></div>');
          b.disabled = true;
          li.querySelector('.no').addEventListener('click', function () { li.querySelector('.delask').remove(); b.disabled = false; });
          li.querySelector('.yes').addEventListener('click', function () {
            li.querySelector('.delask').textContent = 'Deleting...';
            deleteClinic(code).then(function () { setMsg('Clinic ' + code + ' deleted.'); loadTeacherArea(); }, function (e) { setMsg('Could not delete ' + code + ': ' + errText(e), 1); loadTeacherArea(); });
          });
        }); });
      }, function (e) { var l = $('tList'); if (l) l.innerHTML = '<p class="msg bad">Could not load your clinics: ' + esc(errText(e)) + '</p>'; });
    });
  }
  // Deletes a clinic's charts, members and patient characters, then the clinic itself.
  function deleteClinic(code) {
    var ref = clinicRef(code);
    var wipe = function (name) {
      return ref.collection(name).get().then(function (qs) {
        var docs = qs.docs, chunks = [];
        for (var i = 0; i < docs.length; i += 400) chunks.push(docs.slice(i, i + 400));
        return chunks.reduce(function (p, ch) { return p.then(function () { var b = db.batch(); ch.forEach(function (d) { b.delete(d.ref); }); return b.commit(); }); }, Promise.resolve());
      });
    };
    return wipe('visits').then(function () { return wipe('personas'); }).then(function () { return wipe('members'); }).then(function () { return ref.delete(); });
  }
  function ensureTeacher() {
    if (!gUser()) { setMsg('Sign in with Google first.', 1); return Promise.resolve(false); }
    return isListedTeacher().then(function (ok) { if (!ok) setMsg('This Google account is not on the teacher list.', 1); return ok; });
  }
  function teacherStart(existing) {
    setMsg('Checking...');
    ensureTeacher().then(function (ok) {
      if (!ok) return;
      st.teacher = true; st.me = null;
      if (existing) {
        return clinicRef(existing).get().then(function (d) {
          if (!d.exists) throw new Error('That clinic is gone. Start a new one.');
          st.code = existing; listen();
        });
      }
      return makeClinic(5);
    }).catch(function (e) { setMsg(errText(e), 1); });
  }
  function makeClinic(tries) {
    var c = newCode();
    return clinicRef(c).get().then(function (d) { return d.exists; }, function () { return true; }).then(function (taken) {
      if (taken) { if (tries > 0) return makeClinic(tries - 1); throw new Error('Could not make a code. Try again.'); }
      var now = Date.now();
      return clinicRef(c).set({ teacherUid: uid, teacherName: myName(), open: true, createdAt: now, expiresAt: firebase.firestore.Timestamp.fromMillis(now + 7 * 864e5), next: 0, title: 'Patel Family Medicine' }).then(function () {
        st.code = c; listen();
      });
    });
  }

  // ---------- live data ----------
  function listen() {
    st.unsub.forEach(function (f) { f(); }); st.unsub = [];
    st.personas = {};
    st.view = (!st.teacher && st.me && st.me.role === 'patient') ? 'actor' : 'board'; st.msg = ''; render();
    var onP = function (qs) { qs.docChanges().forEach(function (ch) { if (ch.type === 'removed') delete st.personas[ch.doc.id]; else st.personas[ch.doc.id] = Object.assign({ id: ch.doc.id }, ch.doc.data()); }); if (st.view === 'actor') renderActor(); if (st.view === 'board' && st.teacher) renderBoard(); };
    var pcol = clinicRef().collection('personas'), perr = function (e) { setMsg('Could not load patient characters: ' + errText(e), 1); };
    if (st.teacher) st.unsub.push(pcol.onSnapshot(onP, perr));
    else if (st.me && st.me.role === 'patient') { st.unsub.push(pcol.where('claimedBy', '==', null).onSnapshot(onP, perr)); st.unsub.push(pcol.where('claimedBy', '==', uid).onSnapshot(onP, perr)); }
    st.unsub.push(clinicRef().onSnapshot(function (d) { var was = flowOn(); st.clinic = d.data() || null; if (st.view === 'board') render(); else if (st.view === 'work' && st.open && guided(st.openStage) && was !== flowOn()) { var v = st.visits[st.open]; if (v) { viewGuided(v); setMsg(flowOn() ? 'Your teacher turned the step-by-step workflow on.' : 'Your teacher turned the workflow off. Use the tabs to find each part of the chart.'); } } }, function (e) { setMsg('Lost the clinic: ' + errText(e), 1); }));
    st.unsub.push(clinicRef().collection('visits').onSnapshot(function (qs) {
      qs.docChanges().forEach(function (ch) { if (ch.type === 'removed') delete st.visits[ch.doc.id]; else st.visits[ch.doc.id] = Object.assign({ id: ch.doc.id }, ch.doc.data()); });
      onVisits();
    }, function (e) { setMsg('Lost the live connection: ' + errText(e), 1); }));
    if (st.teacher) st.unsub.push(clinicRef().collection('members').onSnapshot(function (qs) { st.members = qs.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); }); if (st.view === 'board') renderBoard(); }));
  }
  // Auto Dr. Patel: sign any chart that reaches the provider stage with the patient's planned answer.
  var autoBusy = {};
  function autoSign(v) {
    var c = caseOf(v); if (!c || !c.plan || autoBusy[v.id]) return Promise.resolve(false);
    var p = c.plan, sec = { dx: p.dx, em: p.em, note: p.note || '', orders: (p.orders || []).slice(), referral: p.referral || 'None', follow: p.follow, auto: true, by: uid, num: 'teacher', at: Date.now() };
    if (p.rx && p.rx.drug) sec.rx = p.rx;
    var next = sec.orders.length ? 'orders' : 'checkout';
    autoBusy[v.id] = 1;
    return visitRef(v.id).update({ provider: sec, stage: next, stageAt: Date.now(), updatedAt: Date.now() }).then(function () { delete autoBusy[v.id]; return true; }, function (e) { delete autoBusy[v.id]; setMsg('Could not auto-fill ' + nameOf(v) + ': ' + errText(e), 1); return false; });
  }
  function runAutoDoc() {
    if (!st.teacher || !st.autoDoc) return;
    Object.values(st.visits).forEach(function (v) { if (v.stage === 'roomed' && v.caseId !== 'blank') autoSign(v).then(function (ok) { if (ok) setMsg('Dr. Patel auto-filled ' + nameOf(v) + ' and sent it on.'); }); });
  }
  function onVisits() {
    runAutoDoc();
    if (st.view === 'work' && st.open) {
      var v = st.visits[st.open];
      var stillMine = v && (st.teacher ? v.stage === st.openStage : (v.heldBy === uid && v.stage === st.openStage));
      if (!stillMine) { st.view = 'board'; st.open = null; render(); setMsg('That chart moved on or was taken back by the teacher.', 1); return; }
      if (guided(st.openStage)) { renderAsks(); renderFlow(); } else renderPanel();
      return;
    }
    if (st.view === 'board') renderBoard();
    if (st.view === 'scores') render();
    if (st.view === 'actor') renderActor();
  }

  // ---------- board ----------
  function render() {
    clearTimeout(saveTimer);
    if (st.view === 'start') return viewStart();
    if (st.view === 'work') return viewWork();
    if (st.view === 'scores') return viewScores();
    if (st.view === 'actor') return viewActor();
    if (st.view === 'editor') return viewEditor();
    app.innerHTML = '<div class="top"><div><h1>Clinic ' + esc(st.code) + '</h1><p class="small">' + (st.teacher ? 'You are Dr. Patel.' : esc(st.me.num) + ' · <label class="inl" for="rr">Job</label> <select id="rr" class="inl">' + ROLES.map(function (r) { return '<option value="' + r[0] + '"' + (st.me.role === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>') + '</p></div>' +
      '<div class="row"><button type="button" class="quiet" id="toScores">' + (st.teacher ? 'Class scores' : 'My scores') + '</button><button type="button" class="quiet" id="leave">' + (st.teacher ? 'All my clinics' : 'Leave') + '</button></div></div>' +
      (st.teacher ? '<div class="codebox">' + ((st.clinic || {}).open === false ? '<span>Closed to new students. Students who already joined can still come back.</span>' : '<span>Students: open Live clinic, sign in and type this code</span><b>' + esc(st.code) + '</b>') + '</div>' + teacherBar() : '') + '<p id="msg" class="msg" role="status"></p>' + (st.teacher ? '' : '<div id="callout"></div>') + '<div id="board" class="board"></div>';
    if ($('rr')) $('rr').addEventListener('change', function () { var r = this.value; clinicRef().collection('members').doc(uid).set({ num: st.me.num, role: r, at: Date.now(), email: myEmail() }).then(function () { st.me.role = r; remember({ role: r }); renderBoard(); }, function (e) { setMsg('Could not change job: ' + errText(e), 1); }); });
    $('toScores').addEventListener('click', function () { st.view = 'scores'; render(); });
    $('leave').addEventListener('click', function () { st.unsub.forEach(function (f) { f(); }); st.unsub = []; clearInterval(autoTimer); autoTimer = null; st.autoMin = 0; st.teacher = false; st.code = ''; st.visits = {}; st.view = 'start'; st.msg = ''; render(); });
    if (st.teacher) wireTeacherBar();
    if (st.msg) setMsg(st.msg.text, st.msg.bad);
    renderBoard();
  }
  function renderBoard() {
    var el = $('board'); if (!el) return;
    var vs = Object.values(st.visits).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    el.innerHTML = STAGES.map(function (s) {
      var list = vs.filter(function (v) { return v.stage === s[0]; });
      return '<section class="col"><h2>' + esc(s[1]) + ' <span class="count">' + list.length + '</span></h2>' + (list.map(cardHtml).join('') || '<p class="small empty">No one here.</p>') + '</section>';
    }).join('');
    el.querySelectorAll('[data-act]').forEach(function (b) { b.addEventListener('click', function () { act(b.dataset.act, b.dataset.id); }); });
    if (st.teacher) renderActorsPanel(); else renderCallout();
    if (st.teacher && $('mem')) $('mem').textContent = (st.members || []).length + ' student' + ((st.members || []).length === 1 ? '' : 's') + ' joined';
  }
  // The patient who is waiting for this student's job pops up above the board.
  function nextForMe() {
    var vs = Object.values(st.visits);
    var mine = vs.filter(function (v) { return v.heldBy === uid && SECTION[v.stage]; })[0];
    if (mine) return { v: mine, mine: true };
    var free = vs.filter(function (v) { return !v.heldBy && roleOk(v.stage); }).sort(function (a, b) { return (a.stageAt || 0) - (b.stageAt || 0); });
    return free.length ? { v: free[0], more: free.length - 1 } : null;
  }
  function renderCallout() {
    var el = $('callout'); if (!el || !st.me) return;
    var n = nextForMe(), key = n ? n.v.id + n.v.stage : '';
    document.title = (n && !n.mine ? '(1) ' : '') + 'Live clinic · Clinic Day Simulator';
    if (!n) { el.className = 'callout idle'; el.innerHTML = '<b>No patients are waiting for your job right now.</b> <span class="small">When one is ready, they pop up here.</span>'; st.lastPop = ''; return; }
    var v = n.v, nm = esc(nameOf(v));
    el.className = 'callout' + (key !== st.lastPop ? ' pop' : ''); st.lastPop = key;
    el.innerHTML = n.mine ? '<div><big>You still have ' + nm + '\'s chart.</big><br><span class="small">' + esc(stageLabel(v.stage)) + '</span></div><button type="button" id="popGo">Keep working</button>'
      : '<div><span class="small">Your next patient</span><br><big>' + nm + ' ' + WAITING[v.stage] + '.</big><br><span class="small">Born ' + esc((v.chart && v.chart.dob) || '-') + ' · waiting ' + mins(v.stageAt) + ' min' + (n.more ? ' · ' + n.more + ' more after this one' : '') + '</span></div><button type="button" id="popGo">' + esc(CALL[v.stage]) + '</button>';
    $('popGo').addEventListener('click', function () { act(n.mine ? 'work' : 'take', v.id); });
  }
  function cardHtml(v) {
    var m = mins(v.stageAt), slow = v.stage !== 'done' && m >= SLOW_MIN, held = v.heldBy, mine = held === uid, btn = '';
    if (st.teacher) {
      if (v.stage === 'roomed') btn = '<button type="button" data-act="provider" data-id="' + v.id + '">See patient as Dr. Patel</button>' + (v.caseId !== 'blank' ? '<button type="button" class="quiet" data-act="autodoc" data-id="' + v.id + '">Auto-fill and send on</button>' : '');
      btn += '<button type="button" class="quiet" data-act="view" data-id="' + v.id + '">View chart</button>';
      if (v.stage !== 'scheduled') btn += '<button type="button" class="quiet" data-act="back" data-id="' + v.id + '">Move back a stage</button>';
      if (held) btn += '<button type="button" class="quiet" data-act="release" data-id="' + v.id + '">Free this chart</button>';
    } else if (mine) btn = '<button type="button" data-act="work" data-id="' + v.id + '">Keep working</button>';
    else if (!held && roleOk(v.stage)) btn = '<button type="button" data-act="take" data-id="' + v.id + '">' + esc(CALL[v.stage] || 'Take this patient') + '</button>';
    return '<article class="pc' + (slow ? ' slow' : '') + (mine ? ' mine' : '') + '"><b>' + esc(nameOf(v)) + '</b><span class="small">Born ' + esc(v.chart && v.chart.dob || '-') + (v.caseId === 'blank' ? ' · role play' : '') + (v.actorUid ? ' · live patient, ' + (v.newPt ? 'new' : 'established') : '') + '</span>' +
      '<span class="small">' + (v.stage === 'done' ? 'Visit closed' : m + ' min here') + (held ? ' · with ' + esc(v.heldNum) : '') + '</span>' + (btn ? '<div class="row">' + btn + '</div>' : '') + '</article>';
  }
  function act(a, id) {
    var v = st.visits[id]; if (!v) return;
    if (a === 'autodoc') { autoSign(v).then(function (ok) { if (ok) setMsg(nameOf(v) + ' auto-filled and sent on.'); }); return; }
    if (a === 'take') {
      visitRef(id).update({ heldBy: uid, heldNum: st.me.num }).then(function () { openWork(id, v.stage); }, function () { setMsg('Someone else took ' + nameOf(v) + ' first. Pick another patient.', 1); });
    } else if (a === 'work') openWork(id, v.stage);
    else if (a === 'provider') openWork(id, 'roomed');
    else if (a === 'view') { st.view = 'work'; st.open = id; st.openStage = v.stage; st.readOnly = true; render(); }
    else if (a === 'release') visitRef(id).update({ heldBy: null, heldNum: null });
    else if (a === 'back') {
      var order = STAGES.map(function (s) { return s[0]; }), i = order.indexOf(v.stage), prev = order[i - 1];
      if (v.stage === 'checkout' && !((v.provider || {}).orders || []).length) prev = 'roomed';
      var upd = { stage: prev, stageAt: Date.now(), heldBy: null, heldNum: null };
      visitRef(id).update(upd).then(function () { setMsg(nameOf(v) + ' moved back to ' + stageLabel(prev) + '.'); });
    }
  }
  function openWork(id, stage) { st.view = 'work'; st.open = id; st.openStage = stage; st.readOnly = false; var v = st.visits[id]; var sec = stage === 'roomed' ? 'provider' : SECTION[stage]; st.draft = JSON.parse(JSON.stringify((v && v[sec]) || {})); delete st.draft.score; if (v && guided(stage)) openGuided(v); render(); }

  // ---------- teacher controls ----------
  function teacherBar() {
    var c = st.clinic || {};
    return '<div class="tbar card"><button type="button" id="next">Send next patient</button>' +
      '<label class="inl" for="auto">Auto arrival</label><select id="auto" class="inl"><option value="0">Off</option><option value="3">Every 3 min</option><option value="5">Every 5 min</option><option value="8">Every 8 min</option></select>' +
      '<label class="inl" for="autoDoc">Dr. Patel</label><select id="autoDoc" class="inl"><option value="0">I see each patient</option><option value="1">Auto-fill every chart</option></select>' +
      '<label class="inl" for="wfT">Student charts</label><select id="wfT" class="inl"><option value="1">Step-by-step workflow</option><option value="0">Chart only, no workflow</option></select>' +
      '<button type="button" class="quiet" id="mkP">Create a patient character</button>' +
      '<button type="button" class="quiet" id="paperB">Print paperwork</button>' +
      '<button type="button" class="quiet" id="blank">Blank visit (role play)</button>' +
      '<button type="button" class="quiet" id="openT">' + (c.open === false ? 'Let students join again' : 'Stop new students joining') + '</button>' +
      '<span class="small" id="mem"></span></div><div id="actors"></div>';
  }
  function wireTeacherBar() {
    $('next').addEventListener('click', function () { sendPatient(); });
    $('autoDoc').value = st.autoDoc ? '1' : '0';
    $('autoDoc').addEventListener('change', function () { st.autoDoc = this.value === '1'; setMsg(st.autoDoc ? 'Dr. Patel will auto-fill each chart with its planned diagnosis and orders. Role-play visits still need you.' : 'You will see each patient as Dr. Patel.'); runAutoDoc(); });
    $('wfT').value = flowOn() ? '1' : '0';
    $('wfT').addEventListener('change', function () { var on = this.value === '1'; clinicRef().update({ workflow: on }).then(function () { setMsg(on ? 'Students now see the step-by-step workflow in each chart.' : 'Students now see the chart tabs only, with no workflow list or step prompts.'); }, function (e) { setMsg('Could not change the workflow setting: ' + errText(e), 1); }); });
    $('mkP').addEventListener('click', function () { st.editFrom = null; st.view = 'editor'; render(); });
    $('paperB').addEventListener('click', function () { openPaperwork(null); });
    $('auto').value = String(st.autoMin || 0);
    $('auto').addEventListener('change', function () { st.autoMin = +this.value; clearInterval(autoTimer); autoTimer = null; if (st.autoMin) { autoTimer = setInterval(sendPatient, st.autoMin * 60000); setMsg('A new patient will arrive every ' + st.autoMin + ' minutes while this page stays open.'); } else setMsg('Auto arrival is off.'); });
    $('blank').addEventListener('click', function () {
      var nmv = prompt('Fictional patient name for the role play (first and last):', ''); if (!nmv) return;
      var parts = nmv.trim().split(/\s+/); sendPatient({ first: parts[0], last: parts.slice(1).join(' '), dob: '', phone: '', addr: '', plan: 'Self-pay', member: '' });
    });
    $('openT').addEventListener('click', function () { clinicRef().update({ open: !((st.clinic || {}).open !== false) }); });
  }
  function sendPatient(blankChart) {
    if (!blankChart) { var rp = readyPersonas()[0]; if (rp) return sendActor(rp); }
    var c = st.clinic || {}, n = (c.next || 0), cs = blankChart ? null : L.CASES[n % L.CASES.length], round = Math.floor(n / L.CASES.length);
    var chart = blankChart || Object.assign({}, cs.chart);
    if (!blankChart && round) chart.last = chart.last + '-' + (['', 'Reyes', 'Novak', 'Hale', 'Ward'][round % 5] || round);
    var now = Date.now();
    var doc = { n: n + 1, caseId: blankChart ? 'blank' : cs.id, chart: chart, stage: 'scheduled', stageAt: now, createdAt: now, heldBy: null, heldNum: null, expiresAt: firebase.firestore.Timestamp.fromMillis(now + 7 * 864e5) };
    return clinicRef().collection('visits').add(doc).then(function () { return clinicRef().update({ next: n + (blankChart ? 0 : 1) }); }).then(function () { setMsg(nameOf(doc) + ' is at the front desk.'); }, function (e) { setMsg('Could not add a patient: ' + errText(e), 1); });
  }

  // ---------- work view ----------
  function viewWork() {
    var v = st.visits[st.open]; if (!v) { st.view = 'board'; return render(); }
    var stage = st.openStage;
    if (guided(stage)) return viewGuided(v);
    app.innerHTML = '<div class="top"><div><h1>' + esc(nameOf(v)) + '</h1><p class="small">' + esc(stageLabel(stage)) + (st.readOnly ? ' · view only' : '') + '</p></div><div class="row">' +
      '<button type="button" class="quiet" id="toBoard">Back to the board' + (st.readOnly || st.teacher ? '' : ' (keep this chart)') + '</button>' +
      (st.readOnly || st.teacher ? '' : '<button type="button" class="quiet" id="giveBack">Give this chart back</button>') + '</div></div>' +
      '<p id="msg" class="msg" role="status"></p>' + (st.readOnly || stage === 'roomed' ? '' : '<div class="hintbar"><button type="button" class="quiet" id="hintB">Hint: what do I do next?</button> <span id="hintT" class="hint" role="status"></span></div>') + '<div class="work"><aside id="panel" class="card"></aside><div id="form"></div></div>';
    $('toBoard').addEventListener('click', function () { flushSave().then(function () { st.view = 'board'; st.open = null; render(); }); });
    if ($('giveBack')) $('giveBack').addEventListener('click', function () { flushSave().then(function () { return visitRef(v.id).update({ heldBy: null, heldNum: null }); }).then(function () { st.view = 'board'; st.open = null; render(); }); });
    renderPanel();
    if (st.readOnly) $('form').innerHTML = summaryHtml(v, true);
    else { $('form').innerHTML = FORMS[stage].html(v); FORMS[stage].wire(v); }
    if ($('hintB')) $('hintB').addEventListener('click', function () { var t = nextStep(st.visits[st.open] || v, stage); st.draft.hints = (st.draft.hints || 0) + 1; queueSave(); $('hintT').textContent = t; });
  }
  function renderPanel() {
    var v = st.visits[st.open], el = $('panel'); if (!v || !el) return;
    var c = caseOf(v), stage = st.openStage, d = st.draft || {};
    var h = '<h2>Patient</h2>';
    if (!c) { h += '<p class="small">Role-play patient. Ask your classmate or teacher, who is playing the patient, for the answers.</p>'; }
    else if (!st.readOnly) {
      var asks = (PANEL[stage] || function () { return []; })(c, v);
      if (v.actorUid) h += '<p class="small">A classmate is playing this patient. Ask and measure everything out loud. The patient gives you every answer and reading. Write it in the chart yourself.</p>';
      else h += asks.map(function (a) { var on = (d.asked || []).indexOf(a[0]) >= 0, said = v.actorUid ? '<i>Ask the patient out loud and listen.</i>' : a[2]; return '<div class="ask"><button type="button" class="quiet" data-ask="' + a[0] + '">' + esc(a[1]) + '</button>' + (on ? '<p class="say">' + said + '</p>' : '') + '</div>'; }).join('');
    }
    h += '<h3>Chart so far</h3>' + summaryHtml(v, false);
    el.innerHTML = h;
    el.querySelectorAll('[data-ask]').forEach(function (b) { b.addEventListener('click', function () { st.draft.asked = st.draft.asked || []; if (st.draft.asked.indexOf(b.dataset.ask) < 0) st.draft.asked.push(b.dataset.ask); queueSave(); renderPanel(); }); });
  }

  // What the patient (or the test kit) says at each stage.
  var PANEL = {
    scheduled: function (c, v) {
      var card = c.now.plan === 'Self-pay' ? 'No insurance card. Paying today.' : '<b>Insurance card</b><br>' + esc(c.now.plan) + '<br>Member ID ' + esc(c.now.member) + '<br>Office visit copay $' + L.PLANS[c.now.plan].copay;
      return [['id', 'Ask for name and date of birth', esc(c.chart.first + ' ' + c.chart.last) + ', born ' + esc(c.chart.dob) + '.'],
        (v && v.actorUid && v.newPt) ? ['chg', 'Ask for phone number and home address', 'Phone ' + esc(c.now.phone) + '. Address ' + esc(c.now.addr) + '.'] : ['chg', 'Ask if their address, phone or insurance changed', '“' + esc(c.now.changeSay) + '”'],
        ['card', 'Ask for photo ID and insurance card', 'The patient hands you a photo ID.<br>' + card]];
    },
    arrived: function (c) {
      var v = c.vit, m = c.more || {}, extra = [];
      if (m.worse) extra.push(['ows', 'Ask what makes it better or worse', '“' + esc(m.worse) + '”']);
      if (m.feels) extra.push(['oql', 'Ask what it feels like', '“' + esc(m.feels) + '”']);
      if (m.where) extra.push(['org', 'Ask where it is and if it spreads', '“' + esc(m.where) + '”']);
      if (m.when) extra.push(['otm', 'Ask when it happens', '“' + esc(m.when) + '”']);
      if (m.pmh) extra.push(['hx', 'Ask about health history', 'Past problems: ' + esc(m.pmh) + '. Surgeries: ' + esc(m.psh || 'None') + '. Family: ' + esc(m.fam || 'None') + '.']);
      return [['id', 'Confirm name and date of birth', esc(c.chart.first + ' ' + c.chart.last) + ', born ' + esc(c.chart.dob) + '.'],
        ['cc', 'Ask why they came in today', '“' + esc(c.cc) + ' ' + esc(c.hpi) + '”'],
        ['al', 'Ask about allergies', '“' + esc(c.allergy) + '”'],
        ['med', 'Ask what medicines they take', '“' + esc(c.meds) + '”'],
        ['pn', 'Ask about pain, 0 to 10', '“About a ' + v.pain + '.”'],
        ['t', 'Take the temperature', 'Thermometer reads <b>' + v.temp + ' °F</b>.'],
        ['p', 'Count the pulse and breaths', 'Pulse <b>' + v.pulse + '</b> per minute, respirations <b>' + v.resp + '</b> per minute.'],
        ['bp', 'Take the blood pressure', 'You hear the first sound at <b>' + v.sys + '</b> and the last at <b>' + v.dia + '</b>.'],
        ['o2', 'Put on the pulse oximeter', 'SpO2 reads <b>' + v.spo2 + '%</b>.'],
        ['hw', 'Measure height and weight', 'Height <b>' + v.ht + '</b>, weight <b>' + v.wt + ' lb</b>.']].reduce(function (out, l) { out.push(l); if (l[0] === 'cc') out.push.apply(out, extra); return out; }, []);
    },
    orders: function (c, v) {
      return ((v.provider || {}).orders || []).map(function (k) { var o = L.ORDERS[k]; return ['run_' + k, 'Run the ' + o.name.toLowerCase(), 'Result: <b>' + esc((c.results || {})[k] || (o.options ? o.options[o.options.length - 1] : 'normal')) + '</b>' + (o.unit ? ' (' + esc(o.unit) + ')' : '')]; });
    },
    checkout: function (c) { return [['fu', 'Ask when they can come back', '“Any weekday morning works for me.”']]; },
    roomed: function (c) { return [['ex', 'Examine the patient (notes for you)', 'Suggested: ' + esc(c.plan.note)]]; }
  };

  function summaryHtml(v, full) {
    var out = '', ci = v.checkin, ro = v.rooming, pr = v.provider, ow = v.orderwork, co = v.checkout;
    var ch = v.chart || {};
    out += '<dl class="sum"><dt>On file</dt><dd>' + (ch.plan ? esc([ch.phone, ch.addr, ch.plan + (ch.member ? ' ' + ch.member : '')].filter(Boolean).join(' · ')) : 'New patient: name and date of birth only.') + '</dd>';
    if (ci) out += '<dt>Check-in' + by(ci) + '</dt><dd>' + esc([ci.first ? ci.first + ' ' + (ci.last || '') + ', born ' + (ci.dob || '?') : '', ci.phone, ci.addr, ci.plan + ' ' + (ci.member || ''), ci.copay !== undefined && ci.copay !== '' ? 'Paid $' + ci.copay : '', ci.ptType ? (ci.ptType === 'new' ? 'New patient' : 'Returning patient') : '', ci.npp === 'signed' ? 'Privacy notice signed today' : ci.npp === 'current' ? 'Privacy notice on file' : '', ci.consent ? 'Consent signed' : '', ci.packet ? 'Welcome packet complete' : ''].filter(Boolean).join(' · ')) + '</dd>';
    if (ro) out += '<dt>Rooming' + by(ro) + '</dt><dd>' + esc(ro.cc || '') + '<br>Allergies: ' + esc(ro.allergy || '-') + ' · Meds: ' + esc(ro.meds || '-') + '<br>T ' + esc(ro.temp || '-') + ' · P ' + esc(ro.pulse || '-') + ' · R ' + esc(ro.resp || '-') + ' · BP ' + esc((ro.sys || '-') + '/' + (ro.dia || '-')) + ' · SpO2 ' + esc(ro.spo2 || '-') + ' · Wt ' + esc(ro.wt || '-') + ' · Pain ' + esc(ro.pain || '-') + (ro.flags && ro.flags.length ? '<br><b class="flag">Flagged for Dr. Patel: ' + esc(ro.flags.join(', ')) + '</b>' : '') + '</dd>';
    if (pr) out += '<dt>Dr. Patel' + (pr.auto ? ' (auto-filled)' : '') + '</dt><dd>Diagnosis: ' + esc(dxName(pr.dx)) + ' (' + esc(pr.dx || '') + ')<br>Visit level: ' + esc(pr.em || '-') + ' ' + esc(((L.EM.find(function (e) { return e[0] === pr.em; }) || [])[1]) || '') + '<br>' + esc(pr.note || '') + '<br>Orders: ' + esc(((pr.orders || []).map(function (k) { return L.ORDERS[k].name; }).join(', ')) || 'none in office') + '<br>Referral: ' + esc(pr.referral || 'None') + ' · Follow-up: ' + esc(pr.follow || '-') + '</dd>';
    if (ow) out += '<dt>Orders done' + by(ow) + '</dt><dd>' + esc(Object.keys(ow.res || {}).map(function (k) { return L.ORDERS[k].name + ': ' + ow.res[k]; }).join(' · ')) + '</dd>';
    if (co) out += '<dt>Checkout' + by(co) + '</dt><dd>' + esc([co.icd, (co.cpt || []).join(', '), 'Follow-up ' + (co.follow || '-'), co.referral && co.referral !== 'None' ? 'Referral sent: ' + co.referral : ''].filter(Boolean).join(' · ')) + '</dd>';
    out += '</dl>';
    if (full) out += scoreList(v);
    return out;
  }
  function by(sec) { return sec && sec.num ? ' <span class="small">(' + esc(sec.num) + (sec.score ? ', ' + sec.score.got + '/' + sec.score.of : '') + ')</span>' : ''; }
  function dxName(code) { var d = L.DX.find(function (x) { return x[0] === code; }); return d ? d[1] : (code || ''); }
  function scoreList(v) {
    return ['checkin', 'rooming', 'orderwork', 'checkout'].filter(function (k) { return v[k] && v[k].score; }).map(function (k) {
      var s = v[k].score; return '<h3>' + { checkin: 'Check-in', rooming: 'Rooming', orderwork: 'Orders', checkout: 'Checkout' }[k] + ': ' + s.got + ' of ' + s.of + ' (' + esc(v[k].num) + (v[k].hints ? ', ' + v[k].hints + ' hint' + (v[k].hints > 1 ? 's' : '') : '') + ')</h3><ul class="items">' + s.items.map(function (i) { return '<li class="' + (i.ok ? 'ok' : 'no') + '">' + (i.ok ? 'Done: ' : 'Missed: ') + esc(i.t) + '</li>'; }).join('') + '</ul>';
    }).join('');
  }

  // ---------- saving ----------
  function sectionKey() { return st.openStage === 'roomed' ? 'provider' : SECTION[st.openStage]; }
  function payload() { var d = Object.assign({}, st.draft); d.by = uid; d.num = st.teacher ? 'teacher' : st.me.num; d.at = Date.now(); return d; }
  function queueSave() { if (st.readOnly) return; clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, 1200); }
  function flushSave() {
    clearTimeout(saveTimer);
    if (st.readOnly || !st.open || !st.draft) return Promise.resolve();
    var upd = {}; upd[sectionKey()] = payload(); upd.updatedAt = Date.now();
    return visitRef(st.open).update(upd).catch(function (e) { setMsg('Could not save: ' + errText(e), 1); });
  }
  function handOn(score, nextStage) {
    var v = st.visits[st.open], sec = payload();
    if (score) sec.score = score;
    var upd = { stage: nextStage, stageAt: Date.now(), updatedAt: Date.now() };
    upd[sectionKey()] = sec;
    if (!st.teacher) { upd.heldBy = null; upd.heldNum = null; }
    clearTimeout(saveTimer);
    var id = st.open;
    st.view = 'board'; st.open = null; st.msg = ''; render(); setMsg('Sending the chart on...');
    Promise.resolve().then(function () { return visitRef(id).update(upd); }).then(function () {
      setMsg(nameOf(v) + ' moved to ' + stageLabel(nextStage) + (score ? '. You scored ' + score.got + ' of ' + score.of + '. See My scores for details.' : '.'));
    }, function (e) { setMsg('Could not hand on the chart: ' + errText(e), 1); });
  }
  function bind(root) {
    root.querySelectorAll('[data-f]').forEach(function (el) {
      var k = el.dataset.f;
      if (el.type === 'checkbox' && el.dataset.list) { el.checked = (st.draft[k] || []).indexOf(el.value) >= 0; el.addEventListener('change', function () { var a = (st.draft[k] || []).filter(function (x) { return x !== el.value; }); if (el.checked) a.push(el.value); st.draft[k] = a; queueSave(); }); }
      else if (el.type === 'checkbox') { el.checked = !!st.draft[k]; el.addEventListener('change', function () { st.draft[k] = el.checked; queueSave(); }); }
      else { if (st.draft[k] !== undefined) el.value = st.draft[k]; el.addEventListener('input', function () { st.draft[k] = el.value; queueSave(); }); el.addEventListener('change', function () { st.draft[k] = el.value; queueSave(); }); }
    });
  }
  function field(k, label, attrs) { return '<label for="f_' + k + '">' + label + '</label><input id="f_' + k + '" data-f="' + k + '" ' + (attrs || '') + '>'; }
  function select(k, label, opts) { return '<label for="f_' + k + '">' + label + '</label><select id="f_' + k + '" data-f="' + k + '"><option value="">Choose</option>' + opts.map(function (o) { var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[0] + '  ' + o[1] : o; return '<option value="' + esc(val) + '">' + esc(lab) + '</option>'; }).join('') + '</select>'; }
  function checks(k, label, opts) { return '<fieldset><legend>' + label + '</legend>' + opts.map(function (o, i) { var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o; return '<label class="ck"><input type="checkbox" data-f="' + k + '" data-list="1" value="' + esc(val) + '"> ' + esc(lab) + '</label>'; }).join('') + '</fieldset>'; }
  function box(k, label) { return '<label class="ck"><input type="checkbox" data-f="' + k + '"> ' + label + '</label>'; }
  function asked(k) { var v = st.visits[st.open]; if (v && v.actorUid) return (((v.heard || {})[st.openStage]) || []).indexOf(k) >= 0; return (st.draft.asked || []).indexOf(k) >= 0; }
  function near(a, b, tol) { var x = parseFloat(a); return !isNaN(x) && Math.abs(x - b) <= tol + 1e-9; }
  function score(items) { return { got: items.filter(function (i) { return i[0]; }).length, of: items.length, items: items.map(function (i) { return { ok: !!i[0], t: i[1] }; }) }; }

  // ---------- stage forms ----------
  var FORMS = {};
  var VITALS = [['temp', 'Temperature (°F)', 0.1], ['pulse', 'Pulse (per minute)', 2], ['resp', 'Respirations (per minute)', 1], ['sys', 'Blood pressure, top number', 2], ['dia', 'Blood pressure, bottom number', 2], ['spo2', 'SpO2 (%)', 1], ['wt', 'Weight (lb)', 1], ['pain', 'Pain (0 to 10)', 0]];
  var FLAGS = ['Temperature', 'Pulse', 'Respirations', 'Blood pressure', 'SpO2', 'Pain'];
  function abnormal(vit) {
    var N = L.NORMAL, out = [], o = function (k) { return vit[k] < N[k][0] || vit[k] > N[k][1]; };
    if (o('temp')) out.push('Temperature'); if (o('pulse')) out.push('Pulse'); if (o('resp')) out.push('Respirations');
    if (o('sys') || o('dia')) out.push('Blood pressure'); if (o('spo2')) out.push('SpO2'); if (o('pain')) out.push('Pain');
    return out;
  }
  FORMS.roomed = {
    html: function (v) {
      var c = caseOf(v);
      return '<form class="card" id="wf"><h2>Dr. Patel: assessment and orders</h2>' +
        (c ? '<button type="button" class="quiet" id="sugg">Use the suggested plan</button>' : '') +
        select('dx', 'Diagnosis (ICD-10-CM)', L.DX) + select('em', 'Visit level (E/M code for checkout to bill)', L.EM) +
        '<label for="f_note">Assessment and plan note</label><textarea id="f_note" data-f="note" rows="3"></textarea>' +
        checks('orders', 'In-office orders for the clinical MA', Object.keys(L.ORDERS).map(function (k) { return [k, L.ORDERS[k].name + ' (' + L.ORDERS[k].code + ')']; })) +
        select('referral', 'Referral or send-out', L.REFERRALS) + select('follow', 'Follow-up', L.FOLLOWUPS) +
        '<button type="button" id="hand">Sign and send on</button></form>';
    },
    wire: function (v) {
      bind($('wf'));
      if ($('sugg')) $('sugg').addEventListener('click', function () { var p = caseOf(v).plan; Object.assign(st.draft, { dx: p.dx, em: p.em, note: p.note, orders: p.orders.slice(), referral: p.referral, follow: p.follow }); $('form').innerHTML = FORMS.roomed.html(v); FORMS.roomed.wire(v); queueSave(); });
      $('hand').addEventListener('click', function () {
        var d = st.draft; if (!d.dx || !d.follow) return setMsg('Pick a diagnosis and a follow-up first.', 1);
        d.orders = d.orders || []; d.referral = d.referral || 'None';
        handOn(null, d.orders.length ? 'orders' : 'checkout');
      });
    }
  };
  var CPTS = function () { var a = L.EM.map(function (e) { return [e[0], e[0] + ' ' + e[1]]; }); Object.keys(L.ORDERS).forEach(function (k) { var o = L.ORDERS[k]; a.push([o.code, o.code + ' ' + o.name]); if (o.supply) a.push([o.supply, o.supply + ' Albuterol, inhalation solution, per 1 mg (HCPCS)']); }); a.push(['36415', '36415 Routine venipuncture']); a.push(['90471', '90471 Immunization administration']); return a; };
  // Scoring for each student stage. The guided chart calls these when the student sends the chart on.
  FORMS.scheduled = {
    finish: function (v) {
      var c = caseOf(v), d = st.draft, items = null;
      if (c) {
        var n = c.now, cop = L.PLANS[n.plan].copay, h = history(v), isNew = isNewPt(v);
        items = [[asked('id'), 'Checked two identifiers: name and date of birth'],
          [d.ptType === (isNew ? 'new' : 'returning'), isNew ? 'Marked as a new patient (no earlier visits)' : 'Marked as a returning patient (last visit ' + h.last + ')'],
          [asked('chg'), (v.actorUid && v.newPt) ? 'Asked for the phone number and address' : 'Asked if the address, phone or insurance had changed'],
          [dig(d.phone) === dig(n.phone), 'Phone is current: ' + n.phone],
          [low(d.addr).indexOf(low(n.addr.split(',')[0])) === 0, 'Address is current: ' + n.addr],
          [d.plan === n.plan && low(d.member) === low(n.member), 'Insurance matches the card: ' + n.plan + (n.member ? ' ' + n.member : '')],
          [d.copay !== undefined && d.copay !== '' && Number(d.copay) === cop, 'Collected the right copay: $' + cop],
          [!!d.scan && asked('card'), 'Asked for and scanned the ID and insurance card'],
          [d.npp === (h.due ? 'signed' : 'current'), h.due ? 'Had the patient sign the privacy notice acknowledgment (' + (isNew ? 'new patient' : 'last signed ' + h.npp + ', over a year ago') + ')' : 'Kept the privacy notice on file (signed ' + h.npp + ', within the last year)'],
          [!!d.consent, 'Consent to treat signed']].concat(isNew ? [[!!d.packet, 'Checked that the new patient completed the welcome packet']] : []);
      }
      handOn(items && score(items), 'arrived');
    }
  };
  FORMS.arrived = {
    finish: function (v) {
      var c = caseOf(v), d = st.draft, items = null;
      if (c) {
        var vit = c.vit, ab = abnormal(vit), fl = (d.flags || []).slice().sort();
        items = [[asked('id'), 'Confirmed name and date of birth before starting'],
          [c.ccKey.test(d.cc || '') && asked('cc'), 'Charted the reason for the visit in the patient\'s words'],
          [c.allergyKey.test(d.allergy || '') && asked('al'), 'Charted allergies: ' + c.allergy],
          [c.medKey.every(function (r) { return r.test(d.meds || ''); }) && asked('med'), 'Charted medicines: ' + c.meds]];
        VITALS.forEach(function (x) { items.push([near(d[x[0]], vit[x[0]], x[2]), x[1] + ' is ' + vit[x[0]]]); });
        items.push([fl.join('|') === ab.slice().sort().join('|'), ab.length ? 'Flagged for Dr. Patel: ' + ab.join(', ') : 'Flagged nothing, since every reading was normal']);
      }
      handOn(items && score(items), 'roomed');
    }
  };
  FORMS.orders = {
    finish: function (v) {
      var c = caseOf(v), d = st.draft, items = [];
      d.res = {};
      ((v.provider || {}).orders || []).forEach(function (k) {
        var o = L.ORDERS[k], picked = d['steps_' + k] || [], good = o.steps.map(function (s, i) { return s[1] ? k + i : null; }).filter(Boolean), bad = o.steps.map(function (s, i) { return s[1] ? null : k + i; }).filter(Boolean);
        var truth = (c && c.results[k]) || (o.options ? o.options[o.options.length - 1] : '');
        d.res[k] = d['res_' + k] || '';
        items.push([good.every(function (g) { return picked.indexOf(g) >= 0; }), o.name + ': did every needed step']);
        items.push([!bad.some(function (b) { return picked.indexOf(b) >= 0; }), o.name + ': skipped the unsafe or wrong steps (' + o.steps.filter(function (s) { return !s[1]; }).map(function (s) { return s[0].toLowerCase(); }).join('; ') + ')']);
        items.push([asked('run_' + k) && (o.kind === 'number' ? near(d.res[k], parseFloat(truth), 0) : low(d.res[k]).replace(/\s/g, '') === low(truth).replace(/\s/g, '')), o.name + ': recorded the result, ' + truth]);
      });
      handOn(c ? score(items) : null, 'checkout');
    }
  };
  FORMS.checkout = {
    finish: function (v) {
      var c = caseOf(v), d = st.draft, p = v.provider || {};
      var want = [p.em].filter(Boolean); (p.orders || []).forEach(function (k) { want.push(L.ORDERS[k].code); if (L.ORDERS[k].supply) want.push(L.ORDERS[k].supply); });
      var got = (d.cpt || []).slice().sort().join('|');
      var items = [[low(d.icd).replace(/\s/g, '').toUpperCase() === String(p.dx || '').toUpperCase(), 'Diagnosis code ' + p.dx + ' (' + dxName(p.dx) + ')'],
        [(d.cpt || []).indexOf(p.em) >= 0, 'Visit level ' + p.em + ' (' + ((L.EM.find(function (e) { return e[0] === p.em; }) || [])[1] || '') + ')'],
        [got === want.slice().sort().join('|'), 'Billed exactly the codes for this visit: ' + want.join(', ')],
        [d.follow === p.follow, 'Booked follow-up: ' + p.follow],
        [(d.referral || 'None') === (p.referral || 'None'), (p.referral && p.referral !== 'None') ? 'Sent the referral: ' + p.referral : 'Sent no referral, since none was ordered'],
        [!!d.avs, 'Gave the after-visit summary']];
      handOn(c || p.dx ? score(items) : null, 'done');
    }
  };

  // ---------- guided chart ----------
  // Students work in a chart with tabs, like an office EHR. The workflow on the left lists each step
  // for their station in order; clicking a step opens the tab and the part of the chart where it is done.
  var TABS = [['sum', 'Summary'], ['demo', 'Demographics'], ['ins', 'Insurance'], ['forms', 'Patient forms'], ['intake', 'Intake and vitals'], ['labs', 'Lab work'], ['bill', 'Visit and billing']];
  var STATION = { scheduled: 'Front desk check-in', arrived: 'Rooming', orders: 'In-office orders', checkout: 'Checkout' };
  var DAY = 864e5;
  function dayStr(t) { var x = new Date(t); return ('0' + (x.getMonth() + 1)).slice(-2) + '/' + ('0' + x.getDate()).slice(-2) + '/' + x.getFullYear(); }
  function isNewPt(v) { var c = caseOf(v); return v.actorUid ? !!v.newPt : !!(c && c.isNew); }
  // Visit history and privacy notice date for a returning patient. Made from the visit ID, so every screen shows the same dates.
  // About half of returning patients signed the privacy notice more than a year ago and need to sign it again.
  function history(v) {
    if (isNewPt(v)) return { last: '', npp: '', due: true };
    var r = seeded(v.id + 'history'), base = v.createdAt || Date.now(), last = base - Math.floor(30 + r() * 290) * DAY, old = r() < 0.5;
    return { last: dayStr(last), npp: dayStr(old ? base - Math.floor(400 + r() * 300) * DAY : last), due: old };
  }
  var STUB = { chart: { first: '', last: '', dob: '' }, now: { plan: 'Self-pay', phone: '', addr: '', changeSay: '' }, cc: '', hpi: '', allergy: '', meds: '', vit: {}, results: {}, plan: { note: '', orders: [] } };
  function isSeen(k) { return !!(st.seen || {})[st.open + st.openStage + k]; }
  function endStep(t, btn) { return { t: t, tab: 'sum', end: true, btn: btn, say: 'Check the workflow list. Go back to anything marked Not done, then send the chart on. Your score shows after you send it.' }; }
  var STEPS = {
    scheduled: function (v) {
      var live = !!(v.actorUid && v.newPt), d = st.draft;
      return [
        { k: 'greet', t: 'Greet and identify', tab: 'demo', area: 'ident', asks: ['id'], say: 'Call the patient to the desk. Smile, say your name, and ask for their full name and date of birth. Check both against the chart.', done: function () { return asked('id'); } },
        { k: 'ptype', t: 'New or returning patient', tab: 'demo', area: 'ptype', say: 'Look at the visit history. A new patient has had no visit with this office in the last 3 years. Mark the patient new or returning.', done: function () { return !blank('ptType'); } },
        { k: 'contact', t: live ? 'Get contact information' : 'Update contact information', tab: 'demo', area: 'contact', asks: ['chg'], say: live ? 'Only the name and date of birth are on file. Ask for the phone number and home address and type them in.' : 'Ask if their address, phone number or insurance changed since the last visit. Fix anything that changed.', done: function () { return asked('chg') && !blank('phone') && !blank('addr'); } },
        { k: 'card', t: 'Insurance and photo ID', tab: 'ins', area: 'card', asks: ['card'], say: 'Ask for a photo ID and the insurance card. Make the plan and member ID match the card, then scan the ID and both sides of the card.', done: function () { return asked('card') && !blank('plan') && (d.plan === 'Self-pay' || !blank('member')) && !!d.scan; } },
        { k: 'pay', t: 'Collect the copay', tab: 'ins', area: 'pay', say: 'The copay is printed on the insurance card. A self-pay patient pays the office visit fee. Collect it and record how they paid.', done: function () { return !blank('copay') && !blank('payby'); } },
      ].concat(d.ptType === 'new' ? [
        { k: 'packet', t: 'Welcome packet', tab: 'forms', area: 'packet', say: 'This is a new patient. Make sure they have completed the whole welcome packet: registration form, health history form, privacy notice, and consent to treat. Look for blank lines and missing signatures.', done: function () { return !!d.packet; } }
      ] : [], [
        { k: 'npp', t: 'Privacy notice', tab: 'forms', area: 'npp', say: 'Find the date the patient last signed the Notice of Privacy Practices acknowledgment. New patients sign it. Returning patients sign again when it was signed more than a year ago.', done: function () { return !blank('npp'); } },
        { k: 'consent', t: 'Consent to treat', tab: 'forms', area: 'consent', say: 'Have the patient read and sign the consent to treat and financial agreement.', done: function () { return !!d.consent; } },
        endStep('Mark arrived', 'Mark arrived and send to the waiting room')]);
    },
    arrived: function () {
      return [
        { k: 'call', t: 'Call back and identify', tab: 'intake', area: 'cc', asks: ['id'], say: 'Call the patient from the waiting room by first and last name. Walk them to an exam room, wash your hands, introduce yourself, and confirm their name and date of birth.', done: function () { return asked('id'); } },
        { k: 'cc', t: 'Reason for the visit', tab: 'intake', area: 'cc', asks: ['cc'], say: 'Ask why they came in today. Write it in the patient\'s own words.', done: function () { return asked('cc') && !blank('cc'); } },
        { k: 'hx', t: 'Allergies and medicines', tab: 'intake', area: 'hx', asks: ['al', 'med'], say: 'Ask about allergies and the reaction each one causes. Then ask about every medicine, including vitamins and over-the-counter ones.', done: function () { return asked('al') && asked('med') && !blank('allergy') && !blank('meds'); } },
        { k: 'vit', t: 'Vital signs', tab: 'intake', area: 'vit', asks: ['t', 'p', 'bp', 'o2', 'hw', 'pn'], say: 'Take each measurement and type the reading in as you go. Ask for the pain level from 0 to 10.', done: function () { return ['t', 'p', 'bp', 'o2', 'hw', 'pn'].every(asked) && VITALS.every(function (x) { return !blank(x[0]); }); } },
        { k: 'flags', t: 'Flag readings for Dr. Patel', tab: 'intake', area: 'flags', say: 'Compare each reading with the normal adult ranges. Check the box for anything outside the range so Dr. Patel knows.', done: function () { return isSeen('flags'); } },
        endStep('Send to Dr. Patel', 'Patient is ready for Dr. Patel')];
    },
    orders: function (v) {
      var out = [{ k: 'read', t: 'Read the orders', tab: 'labs', area: 'labtable', say: 'Read what Dr. Patel ordered. Confirm the patient\'s name and date of birth before each test.', done: function () { return isSeen('read'); } }];
      ((v.provider || {}).orders || []).forEach(function (k) {
        var o = L.ORDERS[k];
        out.push({ k: 'lab_' + k, t: o.name, tab: 'labs', area: 'lab_' + k, asks: ['run_' + k], say: 'Check only the steps you would do for the ' + o.name.toLowerCase() + ', and leave out anything unsafe. Then run it and record the result.', done: function () { return (st.draft['steps_' + k] || []).length > 0 && asked('run_' + k) && !blank('res_' + k); } });
      });
      out.push(endStep('Send to checkout', 'Orders done, send to checkout'));
      return out;
    },
    checkout: function () {
      return [
        { k: 'note', t: 'Read Dr. Patel\'s note', tab: 'bill', area: 'note', say: 'Read the diagnosis, the visit level, what was done in the office, the follow-up and any referral.', done: function () { return isSeen('note'); } },
        { k: 'icd', t: 'Diagnosis code', tab: 'bill', area: 'icd', say: 'Look up Dr. Patel\'s diagnosis in the ICD-10-CM code book and enter the code.', done: function () { return !blank('icd'); } },
        { k: 'cpt', t: 'Procedure codes', tab: 'bill', area: 'cpt', say: 'Check the visit level code, plus a code for each test or treatment done today. The Lab work tab shows what was done.', done: function () { return (st.draft.cpt || []).length > 0; } },
        { k: 'fu', t: 'Book the follow-up', tab: 'bill', area: 'fu', asks: ['fu'], say: 'Ask when the patient can come back, and book the follow-up Dr. Patel ordered.', done: function () { return asked('fu') && !blank('follow'); } },
        { k: 'ref', t: 'Referral or send-out', tab: 'bill', area: 'ref', say: 'Send any referral or outside lab Dr. Patel ordered. Choose None if there is none.', done: function () { return !blank('referral'); } },
        { k: 'avs', t: 'After-visit summary', tab: 'forms', area: 'avs', say: 'Print the appointment card, education sheet and prescription. Give them to the patient and go over the after-visit summary together.', done: function () { return !!st.draft.avs; } },
        endStep('Close the visit', 'Close the visit')];
    }
  };
  // The teacher can turn the workflow list and step prompts off from the teacher bar. It is on unless turned off.
  function flowOn() { return !st.clinic || st.clinic.workflow !== false; }
  function guided(stage) { return !st.readOnly && !st.teacher && !!STEPS[stage]; }
  // The list can grow or shrink while a student works (a new patient adds the welcome packet), so the current step is kept by name.
  function stepKey(s) { return s.end ? 'end' : s.k; }
  function stepList() {
    var v = st.visits[st.open], steps = v ? STEPS[st.openStage](v) : [];
    if (steps.length && st.stepKey) { var at = steps.findIndex(function (s) { return stepKey(s) === st.stepKey; }); st.step = at >= 0 ? at : Math.min(st.step, steps.length - 1); }
    return steps;
  }
  function firstOpenStep(steps) { for (var i = 0; i < steps.length; i++) if (steps[i].end || !steps[i].done()) return i; return steps.length - 1; }
  function goStep(i) {
    var steps = stepList(); i = Math.max(0, Math.min(steps.length - 1, i));
    st.step = i; st.stepKey = stepKey(steps[i]); st.tab = steps[i].tab;
    st.seen = st.seen || {}; st.seen[st.open + st.openStage + steps[i].k] = 1;
    renderChart(true);
  }
  function openGuided(v) {
    if (v.stage === 'scheduled' && !(v.actorUid && v.newPt) && !st.draft.phone && !st.draft.addr && !st.draft.plan) { var ch = v.chart || {}; st.draft.phone = ch.phone; st.draft.addr = ch.addr; st.draft.plan = ch.plan; st.draft.member = ch.member; }
    var steps = STEPS[st.openStage](v), i = firstOpenStep(steps);
    st.step = i; st.stepKey = stepKey(steps[i]); st.tab = steps[i].tab; st.seen = st.seen || {}; st.seen[st.open + st.openStage + steps[i].k] = 1;
  }
  function journeyHtml(v) {
    var order = ['scheduled', 'arrived', 'roomed', 'orders', 'checkout'], names = ['Front desk', 'Rooming', 'Dr. Patel', 'Orders', 'Checkout'], at = order.indexOf(st.openStage);
    return '<ol class="journey" aria-label="Where this patient is in the visit">' + order.map(function (s, i) { return '<li class="' + (i < at ? 'past' : i === at ? 'now' : '') + '">' + (i < at ? '✓ ' : '') + names[i] + (i === at ? ' (you are here)' : '') + '</li>'; }).join('') + '</ol>';
  }
  function viewGuided(v) {
    var stage = st.openStage;
    app.innerHTML = '<div class="top"><div><h1>' + esc(nameOf(v)) + '</h1><p class="small">Born ' + esc((v.chart && v.chart.dob) || '-') + ' · ' + esc(STATION[stage]) + (v.actorUid ? ' · a classmate is playing this patient' : '') + '</p>' + journeyHtml(v) + '</div><div class="row">' +
      '<button type="button" class="quiet" id="toBoard">Back to the board (keep this chart)</button><button type="button" class="quiet" id="giveBack">Give this chart back</button></div></div>' +
      '<p id="msg" class="msg" role="status"></p><div class="hintbar"><button type="button" class="quiet" id="hintB">Hint: what do I do next?</button> <span id="hintT" class="hint" role="status"></span></div>' +
      '<div class="ehr' + (flowOn() ? '' : ' noflow') + '">' + (flowOn() ? '<nav class="card flow" id="flow" aria-label="Workflow"></nav>' : '') + '<section class="chartbox"><div id="prompt" class="prompt"></div><div class="tabs" role="tablist" id="tabs"></div><div id="tabBody" class="tabbody"></div></section></div>';
    $('toBoard').addEventListener('click', function () { flushSave().then(function () { st.view = 'board'; st.open = null; render(); }); });
    $('giveBack').addEventListener('click', function () { flushSave().then(function () { return visitRef(v.id).update({ heldBy: null, heldNum: null }); }).then(function () { st.view = 'board'; st.open = null; render(); }); });
    $('hintB').addEventListener('click', function () { var t = nextStep(st.visits[st.open] || v, stage); st.draft.hints = (st.draft.hints || 0) + 1; queueSave(); $('hintT').textContent = t; });
    $('tabBody').addEventListener('input', renderFlow); $('tabBody').addEventListener('change', renderFlow);
    if (st.msg) setMsg(st.msg.text, st.msg.bad);
    renderChart(true);
  }
  function renderFlow() {
    var el = $('flow'); if (!el) return;
    var steps = stepList();
    el.innerHTML = '<h2>' + esc(STATION[st.openStage]) + '</h2><p class="small">Work down the list. Click any step to go to that part of the chart.</p><ol class="flowlist">' + steps.map(function (s, i) {
      var ok = !s.end && s.done();
      return '<li><button type="button" class="' + (i === st.step ? 'cur' : 'quiet') + (ok ? ' ok' : '') + '" data-step="' + i + '"' + (i === st.step ? ' aria-current="step"' : '') + '><span class="dot">' + (ok ? '✓' : (i + 1)) + '</span> ' + esc(s.t) + '<span class="where">' + esc(tabName(s.tab)) + '</span></button></li>';
    }).join('') + '</ol>';
    el.querySelectorAll('[data-step]').forEach(function (b) { b.addEventListener('click', function () { goStep(+b.dataset.step); }); });
  }
  function tabName(t) { return (TABS.find(function (x) { return x[0] === t; }) || [t, t])[1]; }
  function renderPrompt() {
    var el = $('prompt'), v = st.visits[st.open]; if (!el || !v) return;
    if (!flowOn()) return renderFreePrompt(el, v);
    var steps = stepList(), s = steps[st.step], h = '<p class="small">Step ' + (st.step + 1) + ' of ' + steps.length + ' · ' + esc(tabName(s.tab)) + ' tab</p><h2>' + esc(s.t) + '</h2><p class="saytxt">' + esc(s.say) + '</p>';
    if (st.tab !== s.tab) h += '<p><button type="button" class="quiet" id="goTab">Go to the ' + esc(tabName(s.tab)) + ' tab for this step</button></p>';
    if (s.asks) h += '<div id="asks">' + s.asks.map(function (k) { return '<div class="ask" id="ask_' + k + '"></div>'; }).join('') + '</div>';
    if (s.end) {
      var open = steps.filter(function (x) { return !x.end && !x.done(); });
      h += '<ul class="review">' + steps.map(function (x, i) { if (x.end) return ''; var ok = x.done(); return '<li class="' + (ok ? 'ok' : 'no') + '">' + (ok ? 'Done: ' : 'Not done: ') + esc(x.t) + (ok ? '' : ' <button type="button" class="link" data-step="' + i + '">Go to this step</button>') + '</li>'; }).join('') + '</ul>' +
        (open.length ? '<p class="small">You can still send the chart on, but anything not done costs points.</p>' : '<p class="small">Every step is done. Check your work, then send the chart on.</p>') +
        '<button type="button" id="hand">' + esc(s.btn) + '</button>';
    }
    h += '<div class="navrow">' + (st.step > 0 ? '<button type="button" class="quiet" id="prevS">Back: ' + esc(steps[st.step - 1].t) + '</button>' : '<span></span>') + (s.end ? '' : '<button type="button" id="nextS">Next: ' + esc(steps[st.step + 1].t) + '</button>') + '</div>';
    el.innerHTML = h;
    if ($('goTab')) $('goTab').addEventListener('click', function () { st.tab = s.tab; renderChart(true); });
    if ($('prevS')) $('prevS').addEventListener('click', function () { goStep(st.step - 1); });
    if ($('nextS')) $('nextS').addEventListener('click', function () { goStep(st.step + 1); });
    el.querySelectorAll('[data-step]').forEach(function (b) { b.addEventListener('click', function () { goStep(+b.dataset.step); }); });
    if ($('hand')) $('hand').addEventListener('click', function () { FORMS[st.openStage].finish(st.visits[st.open] || v); });
    renderAsks();
  }
  // Workflow turned off: every question for the station in one box, and the send-on button.
  function allAsks() { var a = []; stepList().forEach(function (x) { (x.asks || []).forEach(function (k) { a.push(k); }); }); return a; }
  function renderFreePrompt(el, v) {
    var end = stepList().filter(function (x) { return x.end; })[0];
    el.innerHTML = '<h2>' + esc(STATION[st.openStage]) + ': patient</h2><p class="saytxt small">Use the tabs to find each part of the chart. Ask the patient what you need, then send the chart on when you are done.</p>' +
      '<div id="asks">' + allAsks().map(function (k) { return '<div class="ask" id="ask_' + k + '"></div>'; }).join('') + '</div><button type="button" id="hand">' + esc(end.btn) + '</button>';
    $('hand').addEventListener('click', function () { FORMS[st.openStage].finish(st.visits[st.open] || v); });
    renderAsks();
  }
  // The questions to ask and the patient's answers for the current step.
  function renderAsks() {
    var v = st.visits[st.open], s = flowOn() ? stepList()[st.step] : { asks: allAsks() }; if (!v || !s || !s.asks) return;
    var c = caseOf(v), lines = (PANEL[st.openStage] || function () { return []; })(c || STUB, v), d = st.draft;
    s.asks.forEach(function (k) {
      var el = $('ask_' + k), l = lines.find(function (x) { return x[0] === k; }); if (!el || !l) return;
      var on = asked(k);
      if (v.actorUid) el.innerHTML = '<p class="askline' + (on ? ' heard' : '') + '">' + (on ? '✓ ' : '') + esc(l[1]) + (on ? '<br><span class="small">The patient answered. Write what they told you in the chart.</span>' : '<br><span class="small">Ask out loud. The patient taps it on their screen when they answer.</span>') + '</p>';
      else {
        el.innerHTML = '<button type="button" class="' + (on ? '' : 'quiet') + '" data-ask="' + k + '">' + (on ? '✓ ' : '') + esc(l[1]) + '</button>' + (on ? '<p class="say">' + (c ? l[2] : 'Listen to your classmate\'s answer.') + '</p>' : '');
        el.querySelector('[data-ask]').addEventListener('click', function () { d.asked = d.asked || []; if (d.asked.indexOf(k) < 0) d.asked.push(k); queueSave(); renderAsks(); renderFlow(); });
      }
    });
  }
  function renderTabs() {
    var el = $('tabs'); if (!el) return;
    var s = stepList()[st.step];
    el.innerHTML = TABS.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (t[0] === st.tab) + '" class="' + (t[0] === st.tab ? 'on' : 'quiet') + (flowOn() && s && s.tab === t[0] ? ' here' : '') + '" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('');
    el.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { st.tab = b.dataset.tab; renderChart(false); }); });
  }
  function renderChart(scroll) {
    var v = st.visits[st.open], body = $('tabBody'); if (!v || !body) return;
    renderFlow(); renderPrompt(); renderTabs();
    body.innerHTML = tabHtml(st.tab, v);
    bind(body);
    if ($('paperT')) $('paperT').addEventListener('click', function () { openPaperwork(v); });
    if ($('cbq')) { var list = function () { var q = low($('cbq').value); $('cbl').innerHTML = L.DX.filter(function (x) { return !q || low(x[1]).indexOf(q) >= 0; }).map(function (x) { return '<li><b>' + esc(x[0]) + '</b> ' + esc(x[1]) + '</li>'; }).join(''); }; $('cbq').addEventListener('input', list); list(); }
    var s = stepList()[st.step], a = flowOn() && s && s.tab === st.tab && s.area && $('a_' + s.area);
    if (a) { a.classList.add('focus'); if (scroll && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' }); }
  }
  // Read-only lines for parts of the chart that another station fills in.
  function ro(label, val) { return '<p class="ro"><span class="small">' + esc(label) + '</span><br>' + (val === undefined || val === null || val === '' ? '<i class="small">Not filled in yet</i>' : esc(val)) + '</p>'; }
  function pick(k, label, opts) { return '<label for="f_' + k + '">' + label + '</label><select id="f_' + k + '" data-f="' + k + '"><option value="">Choose</option>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
  function area(id, title, inner) { return '<fieldset class="area" id="a_' + id + '"><legend>' + esc(title) + '</legend>' + inner + '</fieldset>'; }
  function tabHtml(tab, v) {
    var stage = st.openStage, ch = v.chart || {}, ci = stage === 'scheduled' ? st.draft : (v.checkin || {}), ro2 = stage === 'arrived' ? st.draft : (v.rooming || {}), pr = v.provider, h = history(v);
    var fd = stage === 'scheduled', rm = stage === 'arrived', ma = stage === 'orders', co = stage === 'checkout', ow = ma ? st.draft : (v.orderwork || {}), ck = co ? st.draft : (v.checkout || {});
    if (tab === 'sum') return '<div class="card">' + summaryHtml(v, false) + '</div>';
    if (tab === 'demo') return area('ident', 'Patient', '<p><b>' + esc(((ch.first || '') + ' ' + (ch.last || '')).trim() || nameOf(v)) + '</b> · born ' + esc(ch.dob || '-') + '</p>' +
        '<p class="small">Visit history: ' + (h.last ? 'last visit ' + esc(h.last) : 'no earlier visits with this office') + '</p>') +
      area('ptype', 'New or returning patient', fd ? pick('ptType', 'Patient type', [['new', 'New patient'], ['returning', 'Returning patient']]) : ro('Patient type', ci.ptType === 'new' ? 'New patient' : ci.ptType === 'returning' ? 'Returning patient' : '')) +
      area('contact', 'Contact information', '<p class="small">On file: ' + esc([ch.phone, ch.addr].filter(Boolean).join(' · ') || 'nothing yet (new patient)') + '</p>' + (fd ? field('phone', 'Phone') + field('addr', 'Address') : ro('Phone', ci.phone) + ro('Address', ci.addr)));
    if (tab === 'ins') return area('card', 'Insurance and photo ID', '<p class="small">On file: ' + esc(ch.plan ? ch.plan + (ch.member ? ' · ' + ch.member : '') : 'nothing yet (new patient)') + '</p>' +
        (fd ? select('plan', 'Insurance plan', Object.keys(L.PLANS)) + field('member', 'Member ID') + box('scan', 'Scanned the photo ID and both sides of the insurance card') : ro('Insurance plan', ci.plan) + ro('Member ID', ci.member) + ro('ID and card scanned', ci.scan ? 'Yes' : ''))) +
      area('pay', 'Copay', fd ? field('copay', 'Copay collected today ($)', 'inputmode="decimal"') + select('payby', 'Paid by', ['Card', 'Cash', 'Check', 'Nothing due']) : ro('Copay collected', ci.copay !== undefined && ci.copay !== '' ? '$' + ci.copay + (ci.payby ? ' by ' + ci.payby.toLowerCase() : '') : ''));
    if (tab === 'forms') return (ci.ptType === 'new' ? area('packet', 'New patient welcome packet', fd ? '<p class="small">Has the patient completed the registration form, health history form, privacy notice, and consent to treat?</p>' + box('packet', 'I checked the welcome packet. Every form is complete and signed.') : ro('Welcome packet', ci.packet ? 'Complete' : '')) : '') +
      area('npp', 'Notice of Privacy Practices', '<p class="small">Acknowledgment on file: ' + (h.npp ? 'signed ' + esc(h.npp) : 'none (new patient)') + '<br>Today is ' + esc(dayStr(Date.now())) + '. Office rule: every patient signs at their first visit and again once a year.</p>' +
        (fd ? pick('npp', 'Privacy notice today', [['signed', 'Signed today'], ['current', 'Still current, signed within the last year']]) : ro('Privacy notice today', ci.npp === 'signed' ? 'Signed today' : ci.npp === 'current' ? 'Still current' : ''))) +
      area('consent', 'Consent to treat', fd ? box('consent', 'Patient signed the consent to treat and financial agreement today') : ro('Consent to treat', ci.consent ? 'Signed' : '')) +
      area('print', 'Forms to print', '<p class="small">The privacy notice, consent, appointment card, education sheet and prescription for this patient.</p><button type="button" class="quiet" id="paperT">Open this patient\'s paperwork</button>') +
      area('avs', 'After-visit summary (checkout)', co ? box('avs', 'Gave the after-visit summary and went over it with the patient') : ro('After-visit summary', ck.avs ? 'Given' : ''));
    if (tab === 'intake') return area('cc', 'Reason for the visit', rm ? '<label for="f_cc">Reason for the visit, in the patient\'s own words</label><textarea id="f_cc" data-f="cc" rows="2"></textarea>' : ro('Reason for the visit', ro2.cc)) +
      area('hx', 'Allergies and medicines', rm ? field('allergy', 'Allergies and reaction') + field('meds', 'Current medicines') : ro('Allergies', ro2.allergy) + ro('Medicines', ro2.meds)) +
      area('vit', 'Vital signs', rm ? '<div class="grid">' + VITALS.map(function (x) { return '<div>' + field(x[0], x[1], 'inputmode="decimal"') + '</div>'; }).join('') + '<div>' + field('ht', 'Height') + '</div></div>' :
        '<div class="grid">' + VITALS.map(function (x) { return '<div>' + ro(x[1], ro2[x[0]]) + '</div>'; }).join('') + '<div>' + ro('Height', ro2.ht) + '</div></div>') +
      area('flags', 'Readings to flag for Dr. Patel', rm ? checks('flags', 'Out of the normal adult range', FLAGS) : ro('Flagged', (ro2.flags || []).join(', ') || (v.rooming ? 'None' : '')));
    if (tab === 'labs') {
      var ords = (pr && pr.orders) || [], res = ma ? {} : (ow.res || {});
      if (ma) ords.forEach(function (k) { res[k] = st.draft['res_' + k]; });
      var t = !pr ? '<p class="small">Dr. Patel has not seen the patient yet. Orders show here after the visit with Dr. Patel.</p>' :
        '<table class="tbl"><thead><tr><th>Test</th><th>Code</th><th>Ordered by</th><th>Status</th><th>Result</th></tr></thead><tbody>' +
        (ords.length ? ords.map(function (k) { var o = L.ORDERS[k], r = res[k]; return '<tr><td>' + esc(o.name) + '</td><td>' + esc(o.code) + '</td><td>Dr. Patel</td><td>' + (r ? 'Resulted' : 'Ordered') + '</td><td>' + esc(r || '-') + (r && o.unit ? ' <span class="small">(' + esc(o.unit) + ')</span>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="5">No in-office tests ordered.</td></tr>') +
        (pr.referral && pr.referral !== 'None' ? '<tr><td>' + esc(pr.referral) + '</td><td>-</td><td>Dr. Patel</td><td>' + (ck.referral && ck.referral !== 'None' ? 'Sent' : 'To send at checkout') + '</td><td>-</td></tr>' : '') + '</tbody></table>';
      return area('labtable', 'Ordered and resulted labs', t) + (ma ? ords.map(function (k) {
        var o = L.ORDERS[k], steps = shuffled(o.steps.map(function (s, i) { return [k + i, s[0]]; }), v.id + k);
        var r = o.kind === 'pick' ? select('res_' + k, 'Result', o.options) : field('res_' + k, 'Result' + (o.unit ? ' (' + o.unit + ')' : ''));
        return area('lab_' + k, o.name + ' (' + o.code + ')', checks('steps_' + k, 'Steps you did', steps) + r);
      }).join('') : '');
    }
    if (tab === 'bill') {
      var note = pr ? '<div class="sbill"><b>From Dr. Patel</b><br>Diagnosis: ' + esc(dxName(pr.dx)) + ' (' + esc(pr.dx || '-') + ')<br>Visit level: ' + esc(pr.em || '-') + ' ' + esc(((L.EM.find(function (e) { return e[0] === pr.em; }) || [])[1]) || '') + '<br>Done in the office: ' + esc(((pr.orders || []).map(function (k) { return L.ORDERS[k].name; }).join(', ')) || 'nothing') + '<br>Follow-up: ' + esc(pr.follow || '-') + ' · Referral: ' + esc(pr.referral || 'None') + (pr.note ? '<br>Note: ' + esc(pr.note) : '') + '</div>' : '<p class="small">Dr. Patel has not seen the patient yet.</p>';
      return area('note', 'Dr. Patel\'s note', note) + (co ?
        area('icd', 'Diagnosis code', '<details class="book"><summary>ICD-10-CM code book</summary><input id="cbq" placeholder="Search a word, like throat"><ul id="cbl"></ul></details>' + field('icd', 'Diagnosis code (ICD-10-CM)', 'autocomplete="off"')) +
        area('cpt', 'Procedure and supply codes', checks('cpt', 'Codes to bill (CPT and HCPCS)', CPTS())) +
        area('fu', 'Follow-up', select('follow', 'Follow-up booked', L.FOLLOWUPS)) +
        area('ref', 'Referral or send-out', select('referral', 'Referral or send-out sent', L.REFERRALS)) :
        area('billing', 'Checkout', ro('Diagnosis code', ck.icd) + ro('Codes billed', (ck.cpt || []).join(', ')) + ro('Follow-up booked', ck.follow) + ro('Referral sent', ck.referral)));
    }
    return '';
  }

  // ---------- paperwork ----------
  // Opens the printable packet. Characters are handed over through this browser's storage.
  function openPaperwork(v) {
    var ps = Object.values(st.personas || {}).map(function (p) { return p.persona; });
    var id = '';
    if (v && v.persona) { ps = [v.persona]; id = 'p0'; } else if (v && v.caseId) id = v.caseId;
    try { localStorage.setItem('livePaperPersonas', JSON.stringify(ps)); } catch (e) {}
    window.open('paperwork.html' + (id ? '?id=' + encodeURIComponent(id) : ''), '_blank');
  }

  // ---------- hints ----------
  // Says what to do next without giving the answer. Each use is counted and shown to the teacher.
  function blank(k) { return st.draft[k] === undefined || String(st.draft[k]).trim() === ''; }
  function nextStep(v, stage) {
    var live = !!(v.actorUid && v.newPt), d = st.draft, steps = [];
    if (stage === 'scheduled') steps = [
      [!asked('id'), 'Greet the patient and check two identifiers: ask for their full name and date of birth.'],
      [blank('ptType'), 'Look at the visit history on the Demographics tab and mark the patient new or returning.'],
      [!asked('chg'), live ? 'Ask for their phone number and home address.' : 'Ask if their address, phone number or insurance has changed since the last visit.'],
      [blank('phone') || blank('addr'), 'Make sure the phone and address in the chart are current.'],
      [!asked('card'), 'Ask for a photo ID and the insurance card.'],
      [blank('plan') || (d.plan !== 'Self-pay' && blank('member')), 'Enter the insurance plan and member ID from the card.'],
      [blank('copay'), 'Collect the copay. The amount is printed on the insurance card.'],
      [!d.scan, 'Scan the ID and both sides of the card, then check that box.'],
      [blank('npp'), 'On the Patient forms tab, check when the privacy notice was last signed. New patients, and anyone who signed more than a year ago, sign it today.'],
      [d.ptType === 'new' && !d.packet, 'This is a new patient. Make sure they have completed the welcome packet, then check that box on the Patient forms tab.'],
      [!d.consent, 'Have the patient sign the consent to treat, then check that box on the Patient forms tab.']];
    else if (stage === 'arrived') {
      steps = [[!asked('id'), 'Before anything else, confirm the patient\'s name and date of birth.'],
        [!asked('cc') || blank('cc'), 'Ask why they came in today and write it in their own words.'],
        [!asked('al') || blank('allergy'), 'Ask about allergies and what reaction they cause.'],
        [!asked('med') || blank('meds'), 'Ask what medicines they take, including vitamins and over-the-counter ones.'],
        [!asked('pn') || blank('pain'), 'Ask them to rate their pain from 0 to 10.']];
      [['t', 'temp', 'Take the temperature.'], ['p', 'pulse', 'Count the pulse for a full minute.'], ['p', 'resp', 'Count the respirations without telling the patient.'], ['bp', 'sys', 'Take the blood pressure.'], ['bp', 'dia', 'Record both blood pressure numbers.'], ['o2', 'spo2', 'Put on the pulse oximeter.'], ['hw', 'wt', 'Measure height and weight.']].forEach(function (x) { steps.push([!asked(x[0]) || blank(x[1]), x[2]]); });
      steps.push([!d.flagHint, 'Compare each reading with the normal adult ranges. Check the box for anything outside the range so Dr. Patel knows.']);
      d.flagHint = true;
    } else if (stage === 'orders') {
      ((v.provider || {}).orders || []).forEach(function (k) { var o = L.ORDERS[k]; steps.push([!(d['steps_' + k] || []).length, 'Read Dr. Patel\'s order, then check only the steps you would do for the ' + o.name.toLowerCase() + '. Leave out anything unsafe.']); steps.push([!asked('run_' + k) || blank('res_' + k), 'Run the ' + o.name.toLowerCase() + ' and record the result.']); });
    } else if (stage === 'checkout') steps = [
      [blank('icd'), 'Read Dr. Patel\'s diagnosis in the chart, then find its ICD-10-CM code in the code book.'],
      [!(d.cpt || []).length, 'Pick the office visit level, plus a code for each test or treatment done today.'],
      [blank('follow') || !asked('fu'), 'Ask when the patient can come back and book the follow-up Dr. Patel ordered.'],
      [blank('referral'), 'Check whether Dr. Patel ordered a referral or a send-out test. Choose None if not.'],
      [!d.avs, 'Give the after-visit summary and go over it with the patient.']];
    var next = steps.find(function (x) { return x[0]; });
    return next ? next[1] : 'Everything looks filled in. Check your work, then go to the last step in the workflow and send the chart on.';
  }

  // ---------- scores ----------
  function viewScores() {
    var vs = Object.values(st.visits).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); }), rows = [];
    vs.forEach(function (v) { ['checkin', 'rooming', 'orderwork', 'checkout'].forEach(function (k) { var s = v[k]; if (s && s.score && (st.teacher || s.by === uid)) rows.push({ num: s.num, v: v, k: k, s: s.score, h: s.hints || 0 }); }); });
    var lab = { checkin: 'Check-in', rooming: 'Rooming', orderwork: 'Orders', checkout: 'Checkout' };
    var h = '<div class="top"><h1>' + (st.teacher ? 'Class scores' : 'My scores') + '</h1><div class="row">' + (st.teacher ? '<button type="button" class="quiet" id="csv">Download CSV</button>' : '') + '<button type="button" id="toBoard">Back to the board</button></div></div>';
    if (st.teacher) {
      var by = {}; rows.forEach(function (r) { var b = by[r.num] = by[r.num] || { got: 0, of: 0, n: 0 }; b.got += r.s.got; b.of += r.s.of; b.n++; });
      h += '<table class="tbl"><thead><tr><th>Student</th><th>Stages done</th><th>Points</th><th>Percent</th></tr></thead><tbody>' + Object.keys(by).sort().map(function (n) { var b = by[n]; return '<tr><td>' + esc(n) + '</td><td>' + b.n + '</td><td>' + b.got + ' of ' + b.of + '</td><td>' + Math.round(100 * b.got / b.of) + '%</td></tr>'; }).join('') + '</tbody></table>';
    }
    h += rows.length ? rows.map(function (r) { return '<details class="card"><summary><b>' + esc(nameOf(r.v)) + '</b> · ' + lab[r.k] + (st.teacher ? ' · ' + esc(r.num) : '') + ' · ' + r.s.got + ' of ' + r.s.of + (r.h ? ' · ' + r.h + ' hint' + (r.h > 1 ? 's' : '') : '') + '</summary><ul class="items">' + r.s.items.map(function (i) { return '<li class="' + (i.ok ? 'ok' : 'no') + '">' + (i.ok ? 'Done: ' : 'Missed: ') + esc(i.t) + '</li>'; }).join('') + '</ul></details>'; }).join('') : '<p>No finished stages yet.</p>';
    app.innerHTML = h;
    $('toBoard').addEventListener('click', function () { st.view = 'board'; render(); });
    if ($('csv')) $('csv').addEventListener('click', function () {
      var lines = [['clinic', 'student', 'patient', 'stage', 'got', 'of', 'hints', 'missed']].concat(rows.map(function (r) { return [st.code, r.num, nameOf(r.v), lab[r.k], r.s.got, r.s.of, r.h, r.s.items.filter(function (i) { return !i.ok; }).map(function (i) { return i.t; }).join('; ')]; }));
      var csv = lines.map(function (l) { return l.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'live-clinic-' + st.code + '.csv'; a.click();
    });
  }

  // ---------- patient actors (seniors) ----------
  var STOP = ['have', 'with', 'that', 'this', 'from', 'they', 'been', 'were', 'will', 'just', 'very', 'when', 'what', 'your', 'into', 'than', 'then', 'there', 'about', 'really', 'since', 'days', 'week', 'weeks', 'today', 'feel', 'feels', 'keep', 'keeps'];
  function words(t) { var seen = {}; return (low(t).match(/[a-z]{4,}/g) || []).filter(function (w) { if (seen[w] || STOP.indexOf(w) >= 0) return false; seen[w] = 1; return true; }); }
  function anyOf(ws, fb) { return ws.length ? new RegExp(ws.join('|'), 'i') : fb; }
  // Turns a stored character into the shape the scoring code uses.
  function hydrate(p) {
    var c = JSON.parse(JSON.stringify(p));
    c.now = c.now || {}; ['addr', 'phone', 'plan', 'member'].forEach(function (k) { if (!c.now[k] && c.now[k] !== '') c.now[k] = c.chart[k]; });
    if (!L.PLANS[c.now.plan]) c.now.plan = 'Self-pay';
    c.now.changeSay = c.now.changeSay || 'No, nothing has changed.';
    c.ccKey = anyOf(words(c.cc), /./);
    c.allergyKey = /\b(no|none|nka|nkda)\b/i.test(c.allergy || '') ? /no|nka|none/i : anyOf(words(c.allergy), /./);
    c.medKey = /^\s*(none|no)\b/i.test(c.meds || '') ? [/none|no/i] : String(c.meds || '').split(/,|;|\band\b/i).map(function (m) { var w = words(m)[0]; return w ? new RegExp(w, 'i') : null; }).filter(Boolean);
    c.results = c.results || {}; c.plan = c.plan || { orders: [] }; c.plan.orders = c.plan.orders || [];
    return c;
  }
  function fromCase(cs) { return { chart: cs.chart, now: { addr: cs.now.addr, phone: cs.now.phone, plan: cs.now.plan, member: cs.now.member, changeSay: cs.now.changeSay }, isNew: cs.isNew, cc: cs.cc, hpi: cs.hpi, meds: cs.meds, allergy: cs.allergy, vit: cs.vit, plan: cs.plan, results: cs.results, more: cs.more || null }; }
  function allCases() { return L.CASES.concat(L.MORE || []); }
  function personaName(p) { return p && p.persona && p.persona.chart ? (p.persona.chart.first + ' ' + p.persona.chart.last) : 'Patient'; }
  function readyPersonas() { return Object.values(st.personas || {}).filter(function (p) { return p.ready && !p.sent && p.claimedBy; }).sort(function (a, b) { return (a.readyAt || 0) - (b.readyAt || 0); }); }
  function sendActor(p) {
    var now = Date.now();
    // Half the live patients come as new patients, half as established patients, alternating.
    var sentBefore = Object.values(st.visits).filter(function (x) { return x.actorUid; }).length, isNew = sentBefore % 2 === 1;
    var persona = JSON.parse(JSON.stringify(p.persona)), em = (persona.plan || {}).em || '', lvl = em.slice(-1);
    if (persona.plan && /^992[01]\d$/.test(em)) persona.plan.em = (isNew ? '9920' : '9921') + lvl;
    persona.isNew = isNew;
    var ch = persona.chart, chart = isNew ? { first: ch.first, last: ch.last, dob: ch.dob } : ch;
    var doc = { n: 0, caseId: 'custom', personaId: p.id, persona: persona, newPt: isNew, chart: chart, actorUid: p.claimedBy, actorNum: p.claimedNum, stage: 'scheduled', stageAt: now, createdAt: now, heldBy: null, heldNum: null, expiresAt: firebase.firestore.Timestamp.fromMillis(now + 7 * 864e5) };
    return clinicRef().collection('visits').add(doc).then(function () { return clinicRef().collection('personas').doc(p.id).update({ sent: true, ready: false }); })
      .then(function () { setMsg(personaName(p) + ' (' + p.claimedNum + ') is at the front desk as ' + (isNew ? 'a new' : 'an established') + ' patient.'); }, function (e) { setMsg('Could not send the patient: ' + errText(e), 1); });
  }
  function renderActorsPanel() {
    var el = $('actors'); if (!el) return;
    var ps = Object.values(st.personas || {}).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    var seniors = (st.members || []).filter(function (m) { return m.role === 'patient'; }).length;
    var stat = function (p) { return p.sent ? 'In the clinic' : p.ready ? 'Ready, waiting to be sent' : p.claimedBy ? esc(p.claimedNum) + ' is getting ready' : 'Free for a senior to pick'; };
    el.innerHTML = '<details class="card"' + (st.actorsOpen ? ' open' : '') + ' id="actD"><summary><b>Patient actors</b> · ' + seniors + ' senior' + (seniors === 1 ? '' : 's') + ' joined as patients · ' + readyPersonas().length + ' ready</summary>' +
      (ps.length ? '<ul class="items plain">' + ps.map(function (p) { return '<li><b>' + esc(personaName(p)) + '</b> · ' + stat(p) + (p.ready && !p.sent ? ' <button type="button" data-send="' + p.id + '">Send to front desk</button>' : '') + (!p.claimedBy || p.sent ? ' <button type="button" class="quiet" data-del="' + p.id + '">Remove</button>' : ' <button type="button" class="quiet" data-free="' + p.id + '">Take back</button>') + '</li>'; }).join('') + '</ul>' : '<p class="small">No characters yet. Create some, or seniors can pick a built-in patient or make their own.</p>') +
      '<p class="small">Send next patient and auto arrival send ready seniors first, before built-in patients.</p></details>';
    $('actD').addEventListener('toggle', function () { st.actorsOpen = this.open; });
    el.querySelectorAll('[data-send]').forEach(function (b) { b.addEventListener('click', function () { sendActor(st.personas[b.dataset.send]); }); });
    el.querySelectorAll('[data-del]').forEach(function (b) { b.addEventListener('click', function () { clinicRef().collection('personas').doc(b.dataset.del).delete(); }); });
    el.querySelectorAll('[data-free]').forEach(function (b) { b.addEventListener('click', function () { clinicRef().collection('personas').doc(b.dataset.free).update({ claimedBy: null, claimedNum: null, ready: false }); }); });
  }

  // Senior's screen.
  function myPersona() { return Object.values(st.personas || {}).find(function (p) { return p.claimedBy === uid; }) || null; }
  function myVisit() { return Object.values(st.visits).filter(function (v) { return v.actorUid === uid; }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })[0] || null; }
  function viewActor() {
    app.innerHTML = '<div class="top"><div><h1>Clinic ' + esc(st.code) + '</h1><p class="small">' + esc(st.me.num) + ' · Patient actor</p></div><div class="row"><button type="button" class="quiet" id="leave">Leave</button></div></div><p id="msg" class="msg" role="status"></p><div id="actor"></div>';
    $('leave').addEventListener('click', function () { st.unsub.forEach(function (f) { f(); }); st.unsub = []; st.visits = {}; st.view = 'start'; st.msg = ''; render(); });
    if (st.msg) setMsg(st.msg.text, st.msg.bad);
    renderActor();
  }
  // The actor's digital photo ID and insurance card, to show the front desk on this screen. Fictional and marked as training.
  var PCOL = { 'Harbor Health PPO': '#1f5f8b', 'Evergreen HMO': '#2e7d4f', 'Sunrise Medicare Advantage': '#b3541e', 'Connecticut Medicaid': '#5b3f8c' },
    PPHONE = { 'Harbor Health PPO': '800-555-0110', 'Evergreen HMO': '800-555-0120', 'Sunrise Medicare Advantage': '800-555-0130', 'Connecticut Medicaid': '800-555-0140' };
  function idNo(c) { var h = 0, s = c.chart.first + c.chart.last + c.chart.dob; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 900000; return 'TR-' + (100000 + h); }
  function cardsHtml(c) {
    var n = c.now, ch = c.chart, col = PCOL[n.plan] || '#444';
    var id = '<div class="idcard"><div class="bar">BRISTOL TECH TRAINING ID<span>Not a government ID</span></div><div class="in"><div class="ph" aria-hidden="true">&#128100;</div><div>' +
      '<small>Name</small><b>' + esc(String(ch.last).toUpperCase() + ', ' + ch.first) + '</b><small>Date of birth</small><b>' + esc(ch.dob) + '</b><small>Address</small><b>' + esc(n.addr) + '</b><small>ID no.</small><b>' + idNo(c) + '</b></div></div><div class="tr">TRAINING ONLY</div></div>';
    var ins = n.plan === 'Self-pay' ? '<div class="idcard"><div class="bar" style="background:#666">No insurance card</div><div class="in"><div>You have no insurance. Say you will pay today. The office visit is <b>$' + ((L.PLANS[n.plan] || {}).copay || 0) + '</b>.</div></div></div>' :
      '<div class="idcard ins"><div class="bar" style="background:' + col + '">' + esc(n.plan) + '</div><div class="in"><div><small>Member name</small><b>' + esc(ch.first + ' ' + ch.last) + '</b><small>Member ID</small><b>' + esc(n.member) + '</b><small>Date of birth</small><b>' + esc(ch.dob) + '</b>' +
      '<small>Office visit copay</small><b>$' + ((L.PLANS[n.plan] || {}).copay || 0) + '</b><small>Member services</small><b>' + (PPHONE[n.plan] || '800-555-0100') + '</b></div></div><div class="tr">TRAINING CARD. NOT VALID FOR CARE.</div></div>';
    return '<div class="idc">' + id + ins + '</div>';
  }
  function characterCard(c, noCards) {
    var v = c.vit, n = c.now, m = c.more || {};
    var row = function (t, d) { return d ? '<dt>' + t + '</dt><dd>' + d + '</dd>' : ''; };
    return '<div class="card"><h2>Your character: ' + esc(c.chart.first + ' ' + c.chart.last) + '</h2>' +
      (noCards ? '' : '<p class="small">Your ID and insurance card. When the front desk asks for them, turn your screen so they can read the cards.</p>' + cardsHtml(c)) +
      '<dl class="sum">' +
      row('Date of birth', esc(c.chart.dob) + (m.age ? ' (age ' + m.age + ')' : '')) + row('Sex', esc(m.sex || '')) +
      row('Phone and address today', esc(n.phone) + ' · ' + esc(n.addr)) +
      row('If asked whether anything changed', '“' + esc(n.changeSay) + '”') +
      row('Why you came in', '“' + esc(c.cc) + '” ' + esc(c.hpi || '')) +
      row('What makes it better or worse', m.worse ? '“' + esc(m.worse) + '”' : '') + row('What it feels like', m.feels ? '“' + esc(m.feels) + '”' : '') +
      row('Where it is', m.where ? '“' + esc(m.where) + '”' : '') + row('When it happens', m.when ? '“' + esc(m.when) + '”' : '') +
      row('Pain, 0 to 10', esc(v.pain)) +
      row('Allergies', '“' + esc(c.allergy) + '”') + row('Medicines', '“' + esc(c.meds) + '”') +
      row('Past health problems', esc(m.pmh || '')) + row('Past surgeries', esc(m.psh || '')) + row('Family history', esc(m.fam || '')) + row('Smoking and alcohol', esc(m.soc || '')) +
      '<dt>How to act</dt><dd>Stay in character. Only answer what you are asked. If a student forgets to ask something, do not tell them. Your screen shows each reading when they measure it.</dd></dl></div>';
  }
  function renderActor() {
    var el = $('actor'); if (!el) return;
    var p = myPersona(), v = myVisit();
    if (v && v.stage !== 'done') {
      var c = caseOf(v), stage = v.stage, heard = ((v.heard || {})[stage]) || [];
      var lines = (PANEL[stage] || function () { return []; })(c, v);
      var feed = stage === 'roomed' ? '<p>Dr. Patel (your teacher) will come to talk with you.</p>' : !v.heldBy ? '<p>Wait. No student has taken your chart yet.</p>' :
        '<p>' + esc(v.heldNum) + ' has your chart. When they ask or measure something, tap it and give them the answer. Do not tap anything they did not do.</p>' +
        lines.map(function (l) { var on = heard.indexOf(l[0]) >= 0; return '<div class="ask"><button type="button" class="' + (on ? '' : 'quiet') + '" data-heard="' + l[0] + '"' + (on ? ' disabled' : '') + '>' + (on ? 'Done: ' : '') + esc(l[1].replace(/^Ask /, 'They asked ').replace(/^Take /, 'They took ').replace(/^Count /, 'They counted ').replace(/^Put on /, 'They put on ').replace(/^Measure /, 'They measured ').replace(/^Confirm /, 'They confirmed ').replace(/^Run /, 'They ran ')) + '</button>' + (on ? '<p class="say">Say: ' + l[2] + '</p>' : '') + '</div>'; }).join('');
      var show = stage === 'scheduled' ? '<p class="showme">When the front desk asks for your ID and insurance card, show them these on your screen.</p>' + cardsHtml(c) : '';
      el.innerHTML = '<div class="card"><h2>Where you are: ' + esc(stageLabel(stage)) + '</h2>' + show + feed + '</div>' + characterCard(c, stage === 'scheduled');
      el.querySelectorAll('[data-heard]').forEach(function (b) { b.addEventListener('click', function () { var h = Object.assign({}, v.heard || {}); h[stage] = (h[stage] || []).concat([b.dataset.heard]); visitRef(v.id).update({ heard: h }).catch(function (e) { setMsg('Could not save: ' + errText(e), 1); }); }); });
      return;
    }
    if (v && v.stage === 'done' && (!p || p.sent)) {
      el.innerHTML = '<div class="card"><h2>Your visit is finished</h2><p>Thank you. You can play another patient.</p><button type="button" id="again">Play another patient</button></div>';
      $('again').addEventListener('click', function () { var del = p ? clinicRef().collection('personas').doc(p.id).delete().catch(function () {}) : Promise.resolve(); del.then(function () { st.actorDone = v.id; st.visits[v.id].actorUid = null; renderActor(); }); });
      return;
    }
    if (p && !p.sent) {
      var c2 = hydrate(p.persona);
      el.innerHTML = '<div class="card"><h2>' + (p.ready ? 'You are ready. Wait for your teacher to send you to the front desk.' : 'Read your character, then tell your teacher you are ready.') + '</h2><div class="row">' +
        (p.ready ? '<button type="button" class="quiet" id="notReady">Not ready yet</button>' : '<button type="button" id="ready">I am ready</button>') +
        '<button type="button" class="quiet" id="change">Pick a different patient</button></div></div>' + characterCard(c2);
      if ($('ready')) $('ready').addEventListener('click', function () { clinicRef().collection('personas').doc(p.id).update({ ready: true }).catch(function (e) { setMsg(errText(e), 1); }); });
      if ($('notReady')) $('notReady').addEventListener('click', function () { clinicRef().collection('personas').doc(p.id).update({ ready: false }); });
      $('change').addEventListener('click', function () { var r = clinicRef().collection('personas').doc(p.id); (p.owner === uid ? r.delete() : r.update({ claimedBy: null, claimedNum: null, ready: false })).catch(function (e) { setMsg(errText(e), 1); }); });
      return;
    }
    var free = Object.values(st.personas || {}).filter(function (x) { return !x.claimedBy; });
    el.innerHTML = '<div class="card"><h2>Pick a patient to play</h2>' +
      (free.length ? '<h3>Made by your teacher</h3>' + free.map(function (x) { return '<div class="ask"><button type="button" class="quiet" data-take="' + x.id + '">' + esc(personaName(x)) + ': ' + esc(x.persona.cc || '') + '</button></div>'; }).join('') : '') +
      '<h3>Built-in patients</h3>' + L.CASES.map(function (cs) { return '<div class="ask"><button type="button" class="quiet" data-case="' + cs.id + '">' + esc(cs.chart.first + ' ' + cs.chart.last) + ': ' + esc(cs.cc) + '</button></div>'; }).join('') +
      ((L.MORE || []).length ? '<details class="more"' + (st.moreOpen ? ' open' : '') + ' id="moreD"><summary><b>All ' + L.MORE.length + ' practice patients</b> from the simulator, by body system</summary><label for="moreQ">Search</label><input id="moreQ" placeholder="A word, like cough or knee" value="' + esc(st.moreQ || '') + '"><div id="moreL"></div></details>' : '') +
      '<h3>Or</h3><button type="button" id="own">Make up my own patient</button></div>';
    el.querySelectorAll('[data-take]').forEach(function (b) { b.addEventListener('click', function () { clinicRef().collection('personas').doc(b.dataset.take).update({ claimedBy: uid, claimedNum: st.me.num }).catch(function () { setMsg('Someone else picked that patient. Pick another.', 1); }); }); });
    var wireCases = function (root) { root.querySelectorAll('[data-case]').forEach(function (b) { b.addEventListener('click', function () { savePersona(fromCase(allCases().find(function (c) { return c.id === b.dataset.case; }))); }); }); };
    wireCases(el);
    if ($('moreD')) {
      var drawMore = function () {
        var q = low($('moreQ').value), groups = {};
        L.MORE.filter(function (cs) { return !q || low(cs.cc + ' ' + cs.more.system + ' ' + cs.chart.first + ' ' + cs.chart.last).indexOf(q) >= 0; }).forEach(function (cs) { (groups[cs.more.system] = groups[cs.more.system] || []).push(cs); });
        $('moreL').innerHTML = Object.keys(groups).sort().map(function (g) { return '<h4>' + esc(g) + '</h4>' + groups[g].map(function (cs) { return '<div class="ask"><button type="button" class="quiet" data-case="' + cs.id + '">' + esc(cs.chart.first + ' ' + cs.chart.last) + ', ' + cs.more.age + ': ' + esc(cs.cc) + '</button></div>'; }).join(''); }).join('') || '<p class="small">No patient matches that word.</p>';
        wireCases($('moreL'));
      };
      $('moreD').addEventListener('toggle', function () { st.moreOpen = this.open; });
      $('moreQ').addEventListener('input', function () { st.moreQ = this.value; drawMore(); });
      drawMore();
    }
    $('own').addEventListener('click', function () { st.editFrom = null; st.view = 'editor'; render(); });
  }
  function savePersona(persona) {
    var now = Date.now(), d = st.teacher ? { owner: uid, persona: persona, claimedBy: null, claimedNum: null, ready: false, sent: false, createdAt: now }
      : { owner: uid, persona: persona, claimedBy: uid, claimedNum: st.me.num, ready: false, sent: false, createdAt: now };
    return clinicRef().collection('personas').add(d).catch(function (e) { setMsg('Could not save the patient: ' + errText(e), 1); throw e; });
  }

  // Character editor for the teacher and for seniors.
  function viewEditor() {
    var base = st.editFrom ? fromCase(st.editFrom) : null, B = function (path, def) { var o = base; path.split('.').forEach(function (k) { o = o == null ? o : o[k]; }); return o == null ? (def || '') : o; };
    var f = function (id, label, val, attrs) { return '<div><label for="e_' + id + '">' + label + '</label><input id="e_' + id + '" value="' + esc(val) + '" ' + (attrs || '') + '></div>'; };
    var sel = function (id, label, opts, val) { return '<div><label for="e_' + id + '">' + label + '</label><select id="e_' + id + '"><option value="">Choose</option>' + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[0] + '  ' + o[1] : o; return '<option value="' + esc(v) + '"' + (v === val ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select></div>'; };
    var plans = Object.keys(L.PLANS), V = B('vit', {});
    app.innerHTML = '<div class="top"><h1>' + (st.teacher ? 'Create a patient character' : 'Make up your patient') + '</h1><div class="row"><button type="button" class="quiet" id="eBack">Cancel</button></div></div>' +
      '<p id="msg" class="msg" role="status"></p><p class="small">Fictional people only. Never use a real person\'s name or information.</p>' +
      '<form id="ef" class="card"><label for="e_tpl">Start from a built-in patient (optional)</label><select id="e_tpl"><option value="">Blank</option>' + allCases().map(function (c) { return '<option value="' + c.id + '"' + (st.editFrom && st.editFrom.id === c.id ? ' selected' : '') + '>' + esc(c.chart.first + ' ' + c.chart.last + ': ' + c.cc) + '</option>'; }).join('') + '</select>' +
      '<h3>What the office has on file</h3><div class="grid">' + f('first', 'First name', B('chart.first')) + f('last', 'Last name', B('chart.last')) + f('dob', 'Date of birth (MM/DD/YYYY)', B('chart.dob')) + f('phone', 'Phone', B('chart.phone')) + f('addr', 'Address', B('chart.addr')) + sel('plan', 'Insurance plan', plans, B('chart.plan')) + f('member', 'Member ID', B('chart.member')) + '</div>' +
      '<h3>What changed (leave blank if nothing did)</h3><div class="grid">' + f('nphone', 'New phone', base && base.now.phone !== base.chart.phone ? base.now.phone : '') + f('naddr', 'New address', base && base.now.addr !== base.chart.addr ? base.now.addr : '') + sel('nplan', 'New insurance plan', plans, base && base.now.plan !== base.chart.plan ? base.now.plan : '') + f('nmember', 'New member ID', base && base.now.member !== base.chart.member ? base.now.member : '') + '</div>' +
      f('say', 'What the patient says when asked if anything changed', B('now.changeSay', 'No, nothing has changed.')) +
      '<h3>Why they came in</h3>' + f('cc', 'Reason, in the patient\'s words', B('cc')) + f('hpi', 'More detail if asked', B('hpi')) + f('allergy', 'Allergies and reaction (or: No known allergies.)', B('allergy')) + f('meds', 'Medicines (or: None.)', B('meds')) +
      '<h3>Readings the rooming student will get</h3><div class="grid">' + [['temp', 'Temperature °F'], ['pulse', 'Pulse'], ['resp', 'Respirations'], ['sys', 'BP top number'], ['dia', 'BP bottom number'], ['spo2', 'SpO2 %'], ['wt', 'Weight lb'], ['pain', 'Pain 0-10']].map(function (x) { return f(x[0], x[1], V[x[0]] == null ? '' : V[x[0]], 'inputmode="decimal"'); }).join('') + f('ht', 'Height', V.ht || '') + '</div>' +
      '<h3>Suggested plan for Dr. Patel (the answer key)</h3><div class="grid">' + sel('dx', 'Diagnosis', L.DX, B('plan.dx')) + sel('em', 'Visit level', L.EM, B('plan.em')) + sel('ref', 'Referral', L.REFERRALS, B('plan.referral', 'None')) + sel('fu', 'Follow-up', L.FOLLOWUPS, B('plan.follow')) + '</div>' +
      f('note', 'Dr. Patel\'s note', B('plan.note')) +
      '<h3>Prescription (optional)</h3><div class="grid">' + f('rxd', 'Medicine and strength', B('plan.rx.drug')) + f('rxs', 'Directions', B('plan.rx.sig')) + f('rxq', 'Quantity', B('plan.rx.qty')) + f('rxr', 'Refills', B('plan.rx.refills')) + '</div>' +
      '<fieldset><legend>In-office orders and their results</legend>' + Object.keys(L.ORDERS).map(function (k) { var o = L.ORDERS[k], on = (B('plan.orders', []) || []).indexOf(k) >= 0, r = (B('results', {}) || {})[k] || ''; return '<label class="ck"><input type="checkbox" id="eo_' + k + '"' + (on ? ' checked' : '') + '> ' + esc(o.name) + '</label>' + (o.kind === 'pick' ? '<select id="er_' + k + '"><option value="">Result</option>' + o.options.map(function (x) { return '<option' + (x === r ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '<input id="er_' + k + '" placeholder="Result' + (o.unit ? ' (' + esc(o.unit) + ')' : '') + '" value="' + esc(r) + '">'); }).join('') + '</fieldset>' +
      '<button>Save patient</button></form>';
    $('eBack').addEventListener('click', function () { st.view = st.teacher ? 'board' : 'actor'; render(); });
    $('e_tpl').addEventListener('change', function () { st.editFrom = allCases().find(function (c) { return c.id === $('e_tpl').value; }) || null; viewEditor(); });
    $('ef').addEventListener('submit', function (e) {
      e.preventDefault();
      var g = function (id) { return ($('e_' + id).value || '').trim(); }, vit = {};
      var bad = [];
      ['temp', 'pulse', 'resp', 'sys', 'dia', 'spo2', 'wt', 'pain'].forEach(function (k) { var x = parseFloat(g(k)); if (isNaN(x)) bad.push(k); vit[k] = x; }); vit.ht = g('ht');
      if (!g('first') || !g('last') || !/^\d\d\/\d\d\/\d{4}$/.test(g('dob'))) bad.unshift('name and date of birth');
      if (!g('plan') || !g('cc') || !g('allergy') || !g('meds') || !g('dx') || !g('em') || !g('fu')) bad.push('plan, reason, allergies, medicines, diagnosis, visit level and follow-up');
      var orders = Object.keys(L.ORDERS).filter(function (k) { return $('eo_' + k).checked; }), results = {};
      orders.forEach(function (k) { var r = ($('er_' + k).value || '').trim(); if (!r) bad.push('result for ' + L.ORDERS[k].name); results[k] = r; });
      if (bad.length) return setMsg('Please fill in: ' + bad.join(', ') + '.', 1);
      var chart = { first: g('first'), last: g('last'), dob: g('dob'), phone: g('phone'), addr: g('addr'), plan: g('plan'), member: g('member') };
      var persona = { chart: chart, now: { phone: g('nphone') || chart.phone, addr: g('naddr') || chart.addr, plan: g('nplan') || chart.plan, member: g('nmember') || (g('nplan') ? '' : chart.member), changeSay: g('say') || 'No, nothing has changed.' },
        isNew: /^9920/.test(g('em')), cc: g('cc'), hpi: g('hpi'), allergy: g('allergy'), meds: g('meds'), vit: vit,
        plan: { dx: g('dx'), em: g('em'), orders: orders, referral: g('ref') || 'None', follow: g('fu'), note: g('note'), rx: g('rxd') ? { drug: g('rxd'), sig: g('rxs'), qty: g('rxq'), refills: g('rxr') } : null }, results: results };
      savePersona(persona).then(function () { st.view = st.teacher ? 'board' : 'actor'; render(); setMsg(chart.first + ' ' + chart.last + ' is saved.' + (st.teacher ? ' A senior can pick this patient now.' : '')); });
    });
  }

  // ---------- go ----------
  setInterval(function () { if (st.view === 'board') renderBoard(); }, 30000);
  app.innerHTML = '<p class="msg">Connecting...</p>';
  // The first practice patients load a moment later; show them once they arrive (unless the actor is typing a search).
  if (L.moreReady) L.moreReady.then(function () { if (st.view === 'actor' && !(document.activeElement && document.activeElement.id === 'moreQ')) renderActor(); });
  connect().then(function () { st.view = 'start'; render(); }, function (e) {
    app.innerHTML = '<h1>Live clinic</h1><p class="msg bad">Could not connect to the live clinic server. ' + esc(e && e.message === 'blocked' ? 'The school network may be blocking it.' : (e && e.message) || '') + '</p><p>The rest of the simulator still works. <a href="../">Back to the Clinic Day Simulator</a> · <a href="../firebase/test.html">Run the connection test</a></p>';
  });
})();
