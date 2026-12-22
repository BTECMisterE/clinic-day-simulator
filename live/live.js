// Live clinic: one shared clinic for the whole class.
// Charts move front desk > rooming > Dr. Patel (teacher) > orders > checkout, live on every device.
// Only fictional patients are stored. See firebase/README.md.
(function () {
  'use strict';
  var L = window.LIVE;
  var Q = new URLSearchParams(location.search);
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
  function code4() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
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
      (!g ? '<div class="card signin"><h2>Sign in</h2><p class="small">Students and teachers: sign in with your school Google account.</p><button type="button" id="gIn">Sign in with Google</button></div>' :
      '<p class="small">Signed in as <b>' + esc(g.displayName || g.email) + '</b> (' + esc(g.email) + ') · <button type="button" class="link" id="gOut">Sign out</button></p>' +
      '<div class="two"><div class="card" id="joinF"><h2>Join a clinic</h2>' +
      '<label for="jr">Your job right now</label><select id="jr">' + ROLES.map(function (r) { return '<option value="' + r[0] + '"' + (saved.role === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>' +
      '<h3>Open clinics</h3><div id="openList"><p class="small">Loading...</p></div>' +
      '<p class="small">Never type a real patient\'s name or information.</p></div>' +
      '<div class="card" id="teachF" hidden><h2>Teacher</h2><p class="small">You play Dr. Patel.</p><div id="tArea"></div></div></div>') +
      '<p class="small"><a href="../">Back to the Clinic Day Simulator</a> · <a href="tutorial.html">How the live clinic works</a> · <a href="paperwork.html">Patient paperwork to print</a> · <a href="../firebase/test.html">Test the connection</a></p>';
    if ($('gIn')) $('gIn').addEventListener('click', googleIn);
    if ($('gOut')) $('gOut').addEventListener('click', function () {
      setMsg('Signing out...');
      auth.signOut().then(function () { return auth.signInAnonymously(); }).then(function (u) { uid = u.user.uid; st.teacherOk = false; setMsg(''); render(); }, function (e) { setMsg(errText(e), 1); });
    });
    if (g) { loadOpenClinics(saved); loadTeacherArea(); }
    if (st.msg) setMsg(st.msg.text, st.msg.bad);
  }
  function remember(o) { var s = {}; try { s = JSON.parse(localStorage.getItem('liveclinic') || '{}'); } catch (e) {} Object.assign(s, o); try { localStorage.setItem('liveclinic', JSON.stringify(s)); } catch (e) {} }
  function myEmail() { var g = gUser(); return g ? g.email.toLowerCase() : ''; }
  function myName() { var g = gUser(); return ((g && (g.displayName || g.email.split('@')[0])) || '').trim().slice(0, 40); }
  function loadOpenClinics(saved) {
    db.collection('clinics').where('open', '==', true).get().then(function (qs) {
      var rows = qs.docs.map(function (d) { return Object.assign({ code: d.id }, d.data()); }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      var l = $('openList'); if (!l) return;
      l.innerHTML = rows.length ? '<ul class="clist">' + rows.map(function (c) {
        return '<li><button type="button" data-join="' + esc(c.code) + '"' + (c.code === saved.code ? '' : ' class="quiet"') + '>Join ' + esc(c.teacherName || 'clinic') + ' · ' + esc(c.code) + '</button> <span class="small">started ' + esc(new Date(c.createdAt || 0).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + '</span></li>';
      }).join('') + '</ul><button type="button" class="link small" id="reList">Refresh the list</button>' : '<p class="small">No clinic is open yet. Wait for your teacher to start one, then <button type="button" class="link" id="reList">refresh the list</button>.</p>';
      l.querySelectorAll('[data-join]').forEach(function (b) { b.addEventListener('click', function () { join(b.getAttribute('data-join'), $('jr').value); }); });
      if ($('reList')) $('reList').addEventListener('click', function () { l.innerHTML = '<p class="small">Loading...</p>'; loadOpenClinics(saved); });
    }, function (e) {
      var l = $('openList'); if (!l) return;
      l.innerHTML = '<p class="msg bad">' + (e && e.code === 'permission-denied' ? esc(myEmail()) + ' is not a school account. Sign out and sign in with your school Google account.' : 'Could not load clinics: ' + esc(errText(e))) + '</p>';
    });
  }

  function join(code, role) {
    var num = myName();
    setMsg('Joining...');
    clinicRef(code).collection('members').doc(uid).set({ num: num, role: role, at: Date.now(), email: myEmail() }).then(function () {
      st.code = code; st.me = { num: num, role: role }; st.teacher = false; remember({ code: code, role: role });
      listen();
    }).catch(function (e) { setMsg(e && e.code === 'permission-denied' ? 'Could not join. The clinic may be closed, or this is not a school account.' : 'Could not join: ' + errText(e), 1); });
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
          return '<li><button type="button" class="quiet" data-go="' + esc(c.code) + '">Open ' + esc(c.code) + '</button> <span class="small">started ' + esc(new Date(c.createdAt || 0).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + (c.open === false ? ' · closed to new students' : '') + '</span></li>';
        }).join('') + '</ul>' : '<p class="small">No clinics yet.</p>';
        l.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { teacherStart(b.getAttribute('data-go')); }); });
      }, function (e) { var l = $('tList'); if (l) l.innerHTML = '<p class="msg bad">Could not load your clinics: ' + esc(errText(e)) + '</p>'; });
    });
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
    var c = code4();
    return clinicRef(c).get().then(function (d) { return d.exists; }, function () { return true; }).then(function (taken) {
      if (taken) { if (tries > 0) return makeClinic(tries - 1); throw new Error('Could not make a code. Try again.'); }
      var now = Date.now();
      return clinicRef(c).set({ teacherUid: uid, teacherName: myName(), open: true, createdAt: now, expiresAt: firebase.firestore.Timestamp.fromMillis(now + 7 * 864e5), next: 0, title: 'Patel Family Medicine' }).then(function () {
        st.code = c; remember({ tcode: c }); listen();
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
    st.unsub.push(clinicRef().onSnapshot(function (d) { st.clinic = d.data() || null; if (st.view === 'board') render(); }, function (e) { setMsg('Lost the clinic: ' + errText(e), 1); }));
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
      renderPanel(); return;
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
    app.innerHTML = '<div class="top"><div><h1>Clinic ' + esc(st.code) + '</h1><p class="small">' + (st.teacher ? 'You are Dr. Patel. Students join with code <b>' + esc(st.code) + '</b>.' : esc(st.me.num) + ' · <label class="inl" for="rr">Job</label> <select id="rr" class="inl">' + ROLES.map(function (r) { return '<option value="' + r[0] + '"' + (st.me.role === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>') + '</p></div>' +
      '<div class="row"><button type="button" class="quiet" id="toScores">' + (st.teacher ? 'Class scores' : 'My scores') + '</button><button type="button" class="quiet" id="leave">' + (st.teacher ? 'All my clinics' : 'Leave') + '</button></div></div>' +
      (st.teacher ? teacherBar() : '') + '<p id="msg" class="msg" role="status"></p><div id="board" class="board"></div>';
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
    if (st.teacher) renderActorsPanel();
    if (st.teacher && $('mem')) $('mem').textContent = (st.members || []).length + ' student' + ((st.members || []).length === 1 ? '' : 's') + ' joined';
  }
  function cardHtml(v) {
    var m = mins(v.stageAt), slow = v.stage !== 'done' && m >= SLOW_MIN, held = v.heldBy, mine = held === uid, btn = '';
    if (st.teacher) {
      if (v.stage === 'roomed') btn = '<button type="button" data-act="provider" data-id="' + v.id + '">See patient as Dr. Patel</button>' + (v.caseId !== 'blank' ? '<button type="button" class="quiet" data-act="autodoc" data-id="' + v.id + '">Auto-fill and send on</button>' : '');
      btn += '<button type="button" class="quiet" data-act="view" data-id="' + v.id + '">View chart</button>';
      if (v.stage !== 'scheduled') btn += '<button type="button" class="quiet" data-act="back" data-id="' + v.id + '">Move back a stage</button>';
      if (held) btn += '<button type="button" class="quiet" data-act="release" data-id="' + v.id + '">Free this chart</button>';
    } else if (mine) btn = '<button type="button" data-act="work" data-id="' + v.id + '">Keep working</button>';
    else if (!held && roleOk(v.stage)) btn = '<button type="button" data-act="take" data-id="' + v.id + '">Take this patient</button>';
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
  function openWork(id, stage) { st.view = 'work'; st.open = id; st.openStage = stage; st.readOnly = false; var v = st.visits[id]; var sec = stage === 'roomed' ? 'provider' : SECTION[stage]; st.draft = JSON.parse(JSON.stringify((v && v[sec]) || {})); delete st.draft.score; render(); }

  // ---------- teacher controls ----------
  function teacherBar() {
    var c = st.clinic || {};
    return '<div class="tbar card"><button type="button" id="next">Send next patient</button>' +
      '<label class="inl" for="auto">Auto arrival</label><select id="auto" class="inl"><option value="0">Off</option><option value="3">Every 3 min</option><option value="5">Every 5 min</option><option value="8">Every 8 min</option></select>' +
      '<label class="inl" for="autoDoc">Dr. Patel</label><select id="autoDoc" class="inl"><option value="0">I see each patient</option><option value="1">Auto-fill every chart</option></select>' +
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
      var v = c.vit;
      return [['id', 'Confirm name and date of birth', esc(c.chart.first + ' ' + c.chart.last) + ', born ' + esc(c.chart.dob) + '.'],
        ['cc', 'Ask why they came in today', '“' + esc(c.cc) + ' ' + esc(c.hpi) + '”'],
        ['al', 'Ask about allergies', '“' + esc(c.allergy) + '”'],
        ['med', 'Ask what medicines they take', '“' + esc(c.meds) + '”'],
        ['pn', 'Ask about pain, 0 to 10', '“About a ' + v.pain + '.”'],
        ['t', 'Take the temperature', 'Thermometer reads <b>' + v.temp + ' °F</b>.'],
        ['p', 'Count the pulse and breaths', 'Pulse <b>' + v.pulse + '</b> per minute, respirations <b>' + v.resp + '</b> per minute.'],
        ['bp', 'Take the blood pressure', 'You hear the first sound at <b>' + v.sys + '</b> and the last at <b>' + v.dia + '</b>.'],
        ['o2', 'Put on the pulse oximeter', 'SpO2 reads <b>' + v.spo2 + '%</b>.'],
        ['hw', 'Measure height and weight', 'Height <b>' + v.ht + '</b>, weight <b>' + v.wt + ' lb</b>.']];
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
    if (ci) out += '<dt>Check-in' + by(ci) + '</dt><dd>' + esc([ci.first ? ci.first + ' ' + (ci.last || '') + ', born ' + (ci.dob || '?') : '', ci.phone, ci.addr, ci.plan + ' ' + (ci.member || ''), ci.copay !== undefined && ci.copay !== '' ? 'Paid $' + ci.copay : ''].filter(Boolean).join(' · ')) + '</dd>';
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
  FORMS.scheduled = {
    html: function (v) {
      var live = !!(v.actorUid && v.newPt);
      if (!live && !st.draft.phone && !st.draft.addr && !st.draft.plan) { var c = v.chart || {}; st.draft.phone = c.phone; st.draft.addr = c.addr; st.draft.plan = c.plan; st.draft.member = c.member; }
      return '<form class="card" id="wf"><h2>Check in</h2><p class="small">' + (live ? 'New patient. The office only has the name and date of birth from when they booked. Ask for everything else and type it in.' : 'The chart shows what the office has on file. Ask the patient, then fix anything that changed.') + '</p>' +
        field('phone', 'Phone') + field('addr', 'Address') + select('plan', 'Insurance plan', Object.keys(L.PLANS)) + field('member', 'Member ID') +
        field('copay', 'Copay collected today ($)', 'inputmode="decimal"') + select('payby', 'Paid by', ['Card', 'Cash', 'Check', 'Nothing due']) +
        box('scan', 'Scanned the photo ID and both sides of the insurance card') + box('consent', 'Patient signed the privacy notice and consent to treat') +
        '<button type="button" id="hand">Mark arrived and send to the waiting room</button></form>';
    },
    wire: function (v) {
      bind($('wf'));
      $('hand').addEventListener('click', function () {
        var c = caseOf(v), d = st.draft, items = null;
        if (c) {
          var n = c.now, cop = L.PLANS[n.plan].copay;
          items = [[asked('id'), 'Checked two identifiers: name and date of birth'],
            [asked('chg'), (v.actorUid && v.newPt) ? 'Asked for the phone number and address' : 'Asked if the address, phone or insurance had changed']];
          items = items.concat([
            [dig(d.phone) === dig(n.phone), 'Phone is current: ' + n.phone],
            [low(d.addr).indexOf(low(n.addr.split(',')[0])) === 0, 'Address is current: ' + n.addr],
            [d.plan === n.plan && low(d.member) === low(n.member), 'Insurance matches the card: ' + n.plan + (n.member ? ' ' + n.member : '')],
            [d.copay !== undefined && d.copay !== '' && Number(d.copay) === cop, 'Collected the right copay: $' + cop],
            [!!d.scan && asked('card'), 'Asked for and scanned the ID and insurance card'],
            [!!d.consent, 'Privacy notice and consent signed']]);
        }
        handOn(items && score(items), 'arrived');
      });
    }
  };
  var VITALS = [['temp', 'Temperature (°F)', 0.1], ['pulse', 'Pulse (per minute)', 2], ['resp', 'Respirations (per minute)', 1], ['sys', 'Blood pressure, top number', 2], ['dia', 'Blood pressure, bottom number', 2], ['spo2', 'SpO2 (%)', 1], ['wt', 'Weight (lb)', 1], ['pain', 'Pain (0 to 10)', 0]];
  var FLAGS = ['Temperature', 'Pulse', 'Respirations', 'Blood pressure', 'SpO2', 'Pain'];
  function abnormal(vit) {
    var N = L.NORMAL, out = [], o = function (k) { return vit[k] < N[k][0] || vit[k] > N[k][1]; };
    if (o('temp')) out.push('Temperature'); if (o('pulse')) out.push('Pulse'); if (o('resp')) out.push('Respirations');
    if (o('sys') || o('dia')) out.push('Blood pressure'); if (o('spo2')) out.push('SpO2'); if (o('pain')) out.push('Pain');
    return out;
  }
  FORMS.arrived = {
    html: function () {
      return '<form class="card" id="wf"><h2>Room the patient</h2><p class="small">Ask and measure on the left, then chart it here.</p>' +
        '<label for="f_cc">Reason for the visit, in the patient\'s own words</label><textarea id="f_cc" data-f="cc" rows="2"></textarea>' +
        field('allergy', 'Allergies and reaction') + field('meds', 'Current medicines') +
        '<div class="grid">' + VITALS.map(function (x) { return '<div>' + field(x[0], x[1], 'inputmode="decimal"') + '</div>'; }).join('') + '<div>' + field('ht', 'Height') + '</div></div>' +
        checks('flags', 'Tell Dr. Patel about these readings (out of the normal adult range)', FLAGS) +
        '<button type="button" id="hand">Patient is ready for Dr. Patel</button></form>';
    },
    wire: function (v) {
      bind($('wf'));
      $('hand').addEventListener('click', function () {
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
      });
    }
  };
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
  FORMS.orders = {
    html: function (v) {
      var ords = (v.provider || {}).orders || [];
      return '<form class="card" id="wf"><h2>In-office orders</h2><p class="small">For each order, check only the steps you would do. Then run it on the left and record the result.</p>' +
        ords.map(function (k) {
          var o = L.ORDERS[k], steps = shuffled(o.steps.map(function (s, i) { return [k + i, s[0]]; }), v.id + k);
          var res = o.kind === 'pick' ? select('res_' + k, 'Result', o.options) : field('res_' + k, 'Result' + (o.unit ? ' (' + o.unit + ')' : ''));
          return '<section class="ord"><h3>' + esc(o.name) + '</h3>' + checks('steps_' + k, 'Steps you did', steps) + res + '</section>';
        }).join('') + '<button type="button" id="hand">Orders done, send to checkout</button></form>';
    },
    wire: function (v) {
      bind($('wf'));
      $('hand').addEventListener('click', function () {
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
      });
    }
  };
  var CPTS = function () { var a = L.EM.map(function (e) { return [e[0], e[0] + ' ' + e[1]]; }); Object.keys(L.ORDERS).forEach(function (k) { var o = L.ORDERS[k]; a.push([o.code, o.code + ' ' + o.name]); if (o.supply) a.push([o.supply, o.supply + ' Albuterol, inhalation solution, per 1 mg (HCPCS)']); }); a.push(['36415', '36415 Routine venipuncture']); a.push(['90471', '90471 Immunization administration']); return a; };
  FORMS.checkout = {
    html: function (v) {
      var pr = (v && v.provider) || {};
      return '<form class="card" id="wf"><h2>Checkout</h2><p class="small">Use Dr. Patel\'s note to code the visit and book the follow-up.</p>' +
        '<div class="sbill"><b>From Dr. Patel</b><br>Diagnosis: ' + esc(dxName(pr.dx)) + ' (' + esc(pr.dx || '-') + ')<br>Visit level: ' + esc(pr.em || '-') + ' ' + esc(((L.EM.find(function (e) { return e[0] === pr.em; }) || [])[1]) || '') + '<br>Done in the office: ' + esc(((pr.orders || []).map(function (k) { return L.ORDERS[k].name; }).join(', ')) || 'nothing') + '<br>Follow-up: ' + esc(pr.follow || '-') + ' · Referral: ' + esc(pr.referral || 'None') + '</div>' +
        '<details class="book"><summary>ICD-10-CM code book</summary><input id="cbq" placeholder="Search a word, like throat"><ul id="cbl"></ul></details>' +
        field('icd', 'Diagnosis code (ICD-10-CM)', 'autocomplete="off"') +
        checks('cpt', 'Procedure and supply codes to bill (CPT and HCPCS)', CPTS()) +
        select('follow', 'Follow-up booked', L.FOLLOWUPS) + select('referral', 'Referral or send-out sent', L.REFERRALS) +
        box('avs', 'Gave the after-visit summary and reviewed it with the patient') +
        '<p class="small"><button type="button" class="quiet" id="paperC">Open this patient\'s paperwork</button> Print the appointment card, education sheet and prescription to hand to the patient.</p>' +
        '<button type="button" id="hand">Close the visit</button></form>';
    },
    wire: function (v) {
      bind($('wf'));
      $('paperC').addEventListener('click', function () { openPaperwork(v); });
      var list = function () { var q = low($('cbq').value); $('cbl').innerHTML = L.DX.filter(function (x) { return !q || low(x[1]).indexOf(q) >= 0; }).map(function (x) { return '<li><b>' + esc(x[0]) + '</b> ' + esc(x[1]) + '</li>'; }).join(''); };
      $('cbq').addEventListener('input', list); list();
      $('hand').addEventListener('click', function () {
        var c = caseOf(v), d = st.draft, p = v.provider || {}, ow = v.orderwork || {};
        var want = [p.em].filter(Boolean); (p.orders || []).forEach(function (k) { want.push(L.ORDERS[k].code); if (L.ORDERS[k].supply) want.push(L.ORDERS[k].supply); });
        var got = (d.cpt || []).slice().sort().join('|');
        var items = [[low(d.icd).replace(/\s/g, '').toUpperCase() === String(p.dx || '').toUpperCase(), 'Diagnosis code ' + p.dx + ' (' + dxName(p.dx) + ')'],
          [(d.cpt || []).indexOf(p.em) >= 0, 'Visit level ' + p.em + ' (' + ((L.EM.find(function (e) { return e[0] === p.em; }) || [])[1] || '') + ')'],
          [got === want.slice().sort().join('|'), 'Billed exactly the codes for this visit: ' + want.join(', ')],
          [d.follow === p.follow, 'Booked follow-up: ' + p.follow],
          [(d.referral || 'None') === (p.referral || 'None'), (p.referral && p.referral !== 'None') ? 'Sent the referral: ' + p.referral : 'Sent no referral, since none was ordered'],
          [!!d.avs, 'Gave the after-visit summary']];
        handOn(c || p.dx ? score(items) : null, 'done');
      });
    }
  };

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
      [!asked('chg'), live ? 'Ask for their phone number and home address.' : 'Ask if their address, phone number or insurance has changed since the last visit.'],
      [blank('phone') || blank('addr'), 'Make sure the phone and address in the chart are current.'],
      [!asked('card'), 'Ask for a photo ID and the insurance card.'],
      [blank('plan') || (d.plan !== 'Self-pay' && blank('member')), 'Enter the insurance plan and member ID from the card.'],
      [blank('copay'), 'Collect the copay. The amount is printed on the insurance card.'],
      [!d.scan, 'Scan the ID and both sides of the card, then check that box.'],
      [!d.consent, 'Have the patient sign the privacy notice and the consent to treat, then check that box.']];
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
    return next ? next[1] : 'Everything looks filled in. Check your work, then use the red button to send the chart on.';
  }

  // ---------- scores ----------
  function viewScores() {
    var vs = Object.values(st.visits).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); }), rows = [];
    vs.forEach(function (v) { ['checkin', 'rooming', 'orderwork', 'checkout'].forEach(function (k) { var s = v[k]; if (s && s.score && (st.teacher || s.by === uid)) rows.push({ num: s.num, v: v, k: k, s: s.score, h: s.hints || 0 }); }); });
    var lab = { checkin: 'Check-in', rooming: 'Rooming', orderwork: 'Orders', checkout: 'Checkout' };
    var h = '<div class="top"><h1>' + (st.teacher ? 'Class scores' : 'My scores') + '</h1><div class="row">' + (st.teacher ? '<button type="button" class="quiet" id="csv">Download CSV</button><button type="button" class="quiet" id="rmNames">Remove student names</button>' : '') + '<button type="button" id="toBoard">Back to the board</button></div></div><p id="msg" class="msg" role="status"></p>';
    if (st.teacher && st.clinic && st.clinic.namesRemovedAt) h += '<p class="small">Student names and emails were removed from this clinic on ' + esc(new Date(st.clinic.namesRemovedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + '.</p>';
    if (st.teacher) {
      var by = {}; rows.forEach(function (r) { var b = by[r.num] = by[r.num] || { got: 0, of: 0, n: 0 }; b.got += r.s.got; b.of += r.s.of; b.n++; });
      h += '<table class="tbl"><thead><tr><th>Student</th><th>Stages done</th><th>Points</th><th>Percent</th></tr></thead><tbody>' + Object.keys(by).sort().map(function (n) { var b = by[n]; return '<tr><td>' + esc(n) + '</td><td>' + b.n + '</td><td>' + b.got + ' of ' + b.of + '</td><td>' + Math.round(100 * b.got / b.of) + '%</td></tr>'; }).join('') + '</tbody></table>';
    }
    h += rows.length ? rows.map(function (r) { return '<details class="card"><summary><b>' + esc(nameOf(r.v)) + '</b> · ' + lab[r.k] + (st.teacher ? ' · ' + esc(r.num) : '') + ' · ' + r.s.got + ' of ' + r.s.of + (r.h ? ' · ' + r.h + ' hint' + (r.h > 1 ? 's' : '') : '') + '</summary><ul class="items">' + r.s.items.map(function (i) { return '<li class="' + (i.ok ? 'ok' : 'no') + '">' + (i.ok ? 'Done: ' : 'Missed: ') + esc(i.t) + '</li>'; }).join('') + '</ul></details>'; }).join('') : '<p>No finished stages yet.</p>';
    app.innerHTML = h;
    if (st.msg) setMsg(st.msg.text, st.msg.bad);
    $('toBoard').addEventListener('click', function () { st.msg = ''; st.view = 'board'; render(); });
    if ($('csv')) $('csv').addEventListener('click', function () {
      var lines = [['clinic', 'student', 'patient', 'stage', 'got', 'of', 'hints', 'missed']].concat(rows.map(function (r) { return [st.code, r.num, nameOf(r.v), lab[r.k], r.s.got, r.s.of, r.h, r.s.items.filter(function (i) { return !i.ok; }).map(function (i) { return i.t; }).join('; ')]; }));
      var csv = lines.map(function (l) { return l.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'live-clinic-' + st.code + '.csv'; a.click();
    });
    if ($('rmNames')) $('rmNames').addEventListener('click', function () {
      var btn = this; if ($('rmAsk')) return;
      btn.disabled = true;
      btn.parentElement.parentElement.insertAdjacentHTML('afterend', '<div class="card" id="rmAsk" role="alertdialog" aria-labelledby="rmAskT"><p id="rmAskT"><b>Remove student names from clinic ' + esc(st.code) + '?</b></p>' +
        '<p class="small">This deletes every student\'s name and school email for this clinic from the server. Charts and scores stay, with each name changed to Student 1, Student 2 and so on. The clinic also closes to new students. This cannot be undone, so download the CSV first if you need names for grades.</p>' +
        '<div class="row"><button type="button" class="quiet" id="rmCsv">Download CSV first</button><button type="button" id="rmYes">Yes, remove names</button><button type="button" class="quiet" id="rmNo">Cancel</button></div></div>');
      var close = function () { var el = $('rmAsk'); if (el) el.remove(); btn.disabled = false; };
      $('rmCsv').addEventListener('click', function () { $('csv').click(); });
      $('rmNo').addEventListener('click', close);
      $('rmYes').addEventListener('click', function () {
        $('rmAsk').innerHTML = '<p>Removing names...</p>';
        removeNames().then(function (n) { st.msg = { text: n ? 'Removed ' + n + ' student name' + (n === 1 ? '' : 's') + ' and email' + (n === 1 ? '' : 's') + ' from clinic ' + st.code + '. The clinic is now closed to new students.' : 'No student names were left to remove in clinic ' + st.code + '.' }; render(); setMsg(st.msg.text); },
          function (e) { close(); setMsg('Could not remove names: ' + errText(e), 1); });
      });
    });
  }
  // Removes students' names and school emails from this clinic on the server.
  // Charts and scores stay; each name becomes Student 1, Student 2 and so on, in the order students first worked.
  // Returns how many different students were renamed or removed.
  function removeNames() {
    var ref = clinicRef(), ANON = /^Student \d+$/, SECS = ['checkin', 'rooming', 'provider', 'orderwork', 'checkout'];
    return Promise.all([ref.collection('visits').get(), ref.collection('members').get(), ref.collection('personas').get()]).then(function (r) {
      var visits = r[0].docs.slice().sort(function (a, b) { return (a.data().createdAt || 0) - (b.data().createdAt || 0); }), members = r[1].docs, personas = r[2].docs;
      var seen = [], labels = {}, next = 1, people = {};
      visits.forEach(function (d) { var v = d.data(); SECS.forEach(function (k) { if (v[k]) seen.push(v[k].num); }); seen.push(v.actorNum, v.heldNum); });
      personas.forEach(function (d) { seen.push(d.data().claimedNum); });
      members.forEach(function (d) { seen.push(d.data().num); people[d.id] = 1; });
      seen.forEach(function (n) { if (typeof n === 'string' && ANON.test(n)) next = Math.max(next, +n.split(' ')[1] + 1); });
      var label = function (n) {
        if (typeof n !== 'string' || !n || n === 'teacher' || ANON.test(n)) return n;
        if (!labels[n]) labels[n] = 'Student ' + (next++);
        return labels[n];
      };
      seen.forEach(label);
      var ops = [];
      visits.forEach(function (d) {
        var v = d.data(), up = {};
        SECS.forEach(function (k) { if (v[k] && label(v[k].num) !== v[k].num) up[k + '.num'] = label(v[k].num); });
        ['actorNum', 'heldNum'].forEach(function (k) { if (v[k] && label(v[k]) !== v[k]) up[k] = label(v[k]); });
        if (Object.keys(up).length) ops.push(function (b) { b.update(d.ref, up); });
      });
      personas.forEach(function (d) { var n = d.data().claimedNum; if (n && label(n) !== n) ops.push(function (b) { b.update(d.ref, { claimedNum: label(n) }); }); });
      members.forEach(function (d) { ops.push(function (b) { b.delete(d.ref); }); });
      var chunks = [];
      for (var i = 0; i < ops.length; i += 400) chunks.push(ops.slice(i, i + 400));
      return chunks.reduce(function (p, ch) { return p.then(function () { var b = db.batch(); ch.forEach(function (f) { f(b); }); return b.commit(); }); }, Promise.resolve())
        .then(function () { return ref.update({ open: false, namesRemovedAt: Date.now() }); })
        .then(function () { return Math.max(Object.keys(labels).length, Object.keys(people).length); });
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
  function fromCase(cs) { return { chart: cs.chart, now: { addr: cs.now.addr, phone: cs.now.phone, plan: cs.now.plan, member: cs.now.member, changeSay: cs.now.changeSay }, isNew: cs.isNew, cc: cs.cc, hpi: cs.hpi, meds: cs.meds, allergy: cs.allergy, vit: cs.vit, plan: cs.plan, results: cs.results }; }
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
  function characterCard(c) {
    var v = c.vit, n = c.now;
    return '<div class="card"><h2>Your character: ' + esc(c.chart.first + ' ' + c.chart.last) + '</h2><dl class="sum">' +
      '<dt>Date of birth</dt><dd>' + esc(c.chart.dob) + '</dd>' +
      '<dt>Phone and address today</dt><dd>' + esc(n.phone) + ' · ' + esc(n.addr) + '</dd>' +
      '<dt>Insurance card</dt><dd>' + esc(n.plan) + (n.member ? ' · Member ID ' + esc(n.member) : '') + ' · copay $' + ((L.PLANS[n.plan] || {}).copay || 0) + '</dd>' +
      '<dt>If asked whether anything changed</dt><dd>“' + esc(n.changeSay) + '”</dd>' +
      '<dt>Why you came in</dt><dd>“' + esc(c.cc) + '” ' + esc(c.hpi || '') + '</dd>' +
      '<dt>Allergies</dt><dd>“' + esc(c.allergy) + '”</dd><dt>Medicines</dt><dd>“' + esc(c.meds) + '”</dd>' +
      '<dt>Pain, 0 to 10</dt><dd>' + esc(v.pain) + '</dd>' +
      '<dt>How to act</dt><dd>Stay in character. Only answer what you are asked. If a student forgets to ask something, do not tell them.</dd></dl></div>';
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
      el.innerHTML = '<div class="card"><h2>Where you are: ' + esc(stageLabel(stage)) + '</h2>' + feed + '</div>' + characterCard(c);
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
      '<h3>Or</h3><button type="button" id="own">Make up my own patient</button></div>';
    el.querySelectorAll('[data-take]').forEach(function (b) { b.addEventListener('click', function () { clinicRef().collection('personas').doc(b.dataset.take).update({ claimedBy: uid, claimedNum: st.me.num }).catch(function () { setMsg('Someone else picked that patient. Pick another.', 1); }); }); });
    el.querySelectorAll('[data-case]').forEach(function (b) { b.addEventListener('click', function () { savePersona(fromCase(L.CASES.find(function (c) { return c.id === b.dataset.case; }))); }); });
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
      '<form id="ef" class="card"><label for="e_tpl">Start from a built-in patient (optional)</label><select id="e_tpl"><option value="">Blank</option>' + L.CASES.map(function (c) { return '<option value="' + c.id + '"' + (st.editFrom && st.editFrom.id === c.id ? ' selected' : '') + '>' + esc(c.chart.first + ' ' + c.chart.last + ': ' + c.cc) + '</option>'; }).join('') + '</select>' +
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
    $('e_tpl').addEventListener('change', function () { st.editFrom = L.CASES.find(function (c) { return c.id === $('e_tpl').value; }) || null; viewEditor(); });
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
  connect().then(function () { st.view = 'start'; render(); }, function (e) {
    app.innerHTML = '<h1>Live clinic</h1><p class="msg bad">Could not connect to the live clinic server. ' + esc(e && e.message === 'blocked' ? 'The school network may be blocking it.' : (e && e.message) || '') + '</p><p>The rest of the simulator still works. <a href="../">Back to the Clinic Day Simulator</a> · <a href="../firebase/test.html">Run the connection test</a></p>';
  });
})();
