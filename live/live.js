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
  var ROLES = [['frontdesk', 'Front desk (check-in)'], ['rooming', 'Rooming MA (vitals)'], ['orders', 'Clinical MA (in-office orders)'], ['checkout', 'Checkout'], ['any', 'Float: any student stage']];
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
  function caseOf(v) { return L.CASES.find(function (c) { return c.id === v.caseId; }) || null; }
  function nameOf(v) { return ((v.chart && (v.chart.first + ' ' + v.chart.last)) || 'Patient').trim(); }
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
        var stop = auth.onAuthStateChanged(function (u) { if (u) { stop(); ok(u); } });
        auth.signInAnonymously().catch(bad);
      });
    }).then(function (u) { uid = u.uid; });
  }

  // ---------- start screen ----------
  function viewStart() {
    var saved = {}; try { saved = JSON.parse(localStorage.getItem('liveclinic') || '{}'); } catch (e) {}
    var teach = Q.has('teacher');
    app.innerHTML =
      '<h1>Live clinic</h1><p class="lead">The whole class runs one clinic together. Each patient\'s chart moves from the front desk to rooming, to Dr. Patel, to in-office orders, to checkout, and shows up on everyone\'s screen as it moves.</p>' +
      '<p id="msg" class="msg" role="status"></p>' +
      '<div class="two">' +
      (teach ? '' :
      '<form id="joinF" class="card"><h2>Join as a student</h2>' +
      '<label for="jc">Clinic code from your teacher</label><input id="jc" autocomplete="off" maxlength="8" style="text-transform:uppercase" value="' + esc(saved.code || '') + '" required>' +
      '<label for="jn">Your student number</label><input id="jn" inputmode="numeric" maxlength="12" value="' + esc(saved.num || '') + '" required>' +
      '<label for="jr">Your job right now</label><select id="jr">' + ROLES.map(function (r) { return '<option value="' + r[0] + '"' + (saved.role === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>' +
      '<button>Join the clinic</button><p class="small">Use your student number only. Never type a real patient\'s name or information.</p></form>') +
      '<form id="teachF" class="card"><h2>Teacher</h2><p class="small">Start a clinic and get a code for the class. You play Dr. Patel.</p>' +
      '<div id="pinRow" hidden><label for="tp">Teacher PIN</label><input id="tp" type="password" autocomplete="off"></div>' +
      (saved.tcode ? '<button type="button" class="quiet" id="tback">Return to clinic ' + esc(saved.tcode) + '</button>' : '') +
      '<button>Start a new clinic</button>' +
      (teach ? '' : '') + '</form></div>' +
      '<p class="small"><a href="../">Back to the Clinic Day Simulator</a> · <a href="../firebase/test.html">Test the connection</a></p>';
    if ($('joinF')) $('joinF').addEventListener('submit', function (e) { e.preventDefault(); join($('jc').value.trim().toUpperCase(), $('jn').value.trim(), $('jr').value); });
    $('teachF').addEventListener('submit', function (e) { e.preventDefault(); teacherStart(null); });
    if ($('tback')) $('tback').addEventListener('click', function () { teacherStart(saved.tcode); });
    if (st.msg) setMsg(st.msg.text, st.msg.bad);
  }
  function remember(o) { var s = {}; try { s = JSON.parse(localStorage.getItem('liveclinic') || '{}'); } catch (e) {} Object.assign(s, o); try { localStorage.setItem('liveclinic', JSON.stringify(s)); } catch (e) {} }

  function join(code, num, role) {
    if (!/^[A-Z0-9]{4,8}$/.test(code)) return setMsg('Check the clinic code.', 1);
    if (!/^\d{1,12}$/.test(num)) return setMsg('Use your student number, digits only.', 1);
    setMsg('Joining...');
    clinicRef(code).collection('members').doc(uid).set({ num: num, role: role, at: Date.now() }).then(function () {
      st.code = code; st.me = { num: num, role: role }; st.teacher = false; remember({ code: code, num: num, role: role });
      listen();
    }).catch(function (e) { setMsg(e && e.code === 'permission-denied' ? 'No open clinic has that code. Check it with your teacher.' : 'Could not join: ' + errText(e), 1); });
  }

  function ensureTeacher() {
    var ref = db.collection('teachers').doc(uid);
    return ref.get().then(function (d) {
      if (d.exists) return true;
      var pin = $('tp') ? $('tp').value.trim() : '';
      if (!pin) { $('pinRow').hidden = false; $('tp').focus(); setMsg('Type your teacher PIN once on this browser.'); return false; }
      return ref.set({ pin: pin, at: Date.now() }).then(function () { return true; }, function () { setMsg('That PIN is not right.', 1); return false; });
    });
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
      return clinicRef(c).set({ teacherUid: uid, open: true, createdAt: now, expiresAt: firebase.firestore.Timestamp.fromMillis(now + 7 * 864e5), next: 0, title: 'Patel Family Medicine' }).then(function () {
        st.code = c; remember({ tcode: c }); listen();
      });
    });
  }

  // ---------- live data ----------
  function listen() {
    st.unsub.forEach(function (f) { f(); }); st.unsub = [];
    st.view = 'board'; st.msg = ''; render();
    st.unsub.push(clinicRef().onSnapshot(function (d) { st.clinic = d.data() || null; if (st.view === 'board') render(); }, function (e) { setMsg('Lost the clinic: ' + errText(e), 1); }));
    st.unsub.push(clinicRef().collection('visits').onSnapshot(function (qs) {
      qs.docChanges().forEach(function (ch) { if (ch.type === 'removed') delete st.visits[ch.doc.id]; else st.visits[ch.doc.id] = Object.assign({ id: ch.doc.id }, ch.doc.data()); });
      onVisits();
    }, function (e) { setMsg('Lost the live connection: ' + errText(e), 1); }));
    if (st.teacher) st.unsub.push(clinicRef().collection('members').onSnapshot(function (qs) { st.members = qs.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); }); if (st.view === 'board') renderBoard(); }));
  }
  function onVisits() {
    if (st.view === 'work' && st.open) {
      var v = st.visits[st.open];
      var stillMine = v && (st.teacher ? v.stage === st.openStage : (v.heldBy === uid && v.stage === st.openStage));
      if (!stillMine) { st.view = 'board'; st.open = null; render(); setMsg('That chart moved on or was taken back by the teacher.', 1); return; }
      renderPanel(); return;
    }
    if (st.view === 'board') renderBoard();
    if (st.view === 'scores') render();
  }

  // ---------- board ----------
  function render() {
    clearTimeout(saveTimer);
    if (st.view === 'start') return viewStart();
    if (st.view === 'work') return viewWork();
    if (st.view === 'scores') return viewScores();
    app.innerHTML = '<div class="top"><div><h1>Clinic ' + esc(st.code) + '</h1><p class="small">' + (st.teacher ? 'You are Dr. Patel. Students join with code <b>' + esc(st.code) + '</b>.' : 'Student ' + esc(st.me.num) + ' · <label class="inl" for="rr">Job</label> <select id="rr" class="inl">' + ROLES.map(function (r) { return '<option value="' + r[0] + '"' + (st.me.role === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>') + '</p></div>' +
      '<div class="row"><button type="button" class="quiet" id="toScores">' + (st.teacher ? 'Class scores' : 'My scores') + '</button><button type="button" class="quiet" id="leave">Leave</button></div></div>' +
      (st.teacher ? teacherBar() : '') + '<p id="msg" class="msg" role="status"></p><div id="board" class="board"></div>';
    if ($('rr')) $('rr').addEventListener('change', function () { var r = this.value; clinicRef().collection('members').doc(uid).set({ num: st.me.num, role: r, at: Date.now() }).then(function () { st.me.role = r; remember({ role: r }); renderBoard(); }, function (e) { setMsg('Could not change job: ' + errText(e), 1); }); });
    $('toScores').addEventListener('click', function () { st.view = 'scores'; render(); });
    $('leave').addEventListener('click', function () { st.unsub.forEach(function (f) { f(); }); st.unsub = []; clearInterval(autoTimer); autoTimer = null; st.visits = {}; st.view = 'start'; st.msg = ''; render(); });
    if (st.teacher) wireTeacherBar();
    if (st.msg) setMsg(st.msg.text, st.msg.bad);
    renderBoard();
  }
  function renderBoard() {
    var el = $('board'); if (!el) return;
    var vs = Object.values(st.visits).sort(function (a, b) { return (a.n || 0) - (b.n || 0); });
    el.innerHTML = STAGES.map(function (s) {
      var list = vs.filter(function (v) { return v.stage === s[0]; });
      return '<section class="col"><h2>' + esc(s[1]) + ' <span class="count">' + list.length + '</span></h2>' + (list.map(cardHtml).join('') || '<p class="small empty">No one here.</p>') + '</section>';
    }).join('');
    el.querySelectorAll('[data-act]').forEach(function (b) { b.addEventListener('click', function () { act(b.dataset.act, b.dataset.id); }); });
    if (st.teacher && $('mem')) $('mem').textContent = (st.members || []).length + ' student' + ((st.members || []).length === 1 ? '' : 's') + ' joined';
  }
  function cardHtml(v) {
    var m = mins(v.stageAt), slow = v.stage !== 'done' && m >= SLOW_MIN, held = v.heldBy, mine = held === uid, btn = '';
    if (st.teacher) {
      if (v.stage === 'roomed') btn = '<button type="button" data-act="provider" data-id="' + v.id + '">See patient as Dr. Patel</button>';
      btn += '<button type="button" class="quiet" data-act="view" data-id="' + v.id + '">View chart</button>';
      if (v.stage !== 'scheduled') btn += '<button type="button" class="quiet" data-act="back" data-id="' + v.id + '">Move back a stage</button>';
      if (held) btn += '<button type="button" class="quiet" data-act="release" data-id="' + v.id + '">Free this chart</button>';
    } else if (mine) btn = '<button type="button" data-act="work" data-id="' + v.id + '">Keep working</button>';
    else if (!held && roleOk(v.stage)) btn = '<button type="button" data-act="take" data-id="' + v.id + '">Take this patient</button>';
    return '<article class="pc' + (slow ? ' slow' : '') + (mine ? ' mine' : '') + '"><b>' + esc(nameOf(v)) + '</b><span class="small">Born ' + esc(v.chart && v.chart.dob || '-') + (v.caseId === 'blank' ? ' · role play' : '') + '</span>' +
      '<span class="small">' + (v.stage === 'done' ? 'Visit closed' : m + ' min here') + (held ? ' · with student ' + esc(v.heldNum) : '') + '</span>' + (btn ? '<div class="row">' + btn + '</div>' : '') + '</article>';
  }
  function act(a, id) {
    var v = st.visits[id]; if (!v) return;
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
      '<button type="button" class="quiet" id="blank">Blank visit (role play)</button>' +
      '<button type="button" class="quiet" id="openT">' + (c.open === false ? 'Let students join again' : 'Stop new students joining') + '</button>' +
      '<span class="small" id="mem"></span></div>';
  }
  function wireTeacherBar() {
    $('next').addEventListener('click', function () { sendPatient(); });
    $('auto').value = String(st.autoMin || 0);
    $('auto').addEventListener('change', function () { st.autoMin = +this.value; clearInterval(autoTimer); autoTimer = null; if (st.autoMin) { autoTimer = setInterval(sendPatient, st.autoMin * 60000); setMsg('A new patient will arrive every ' + st.autoMin + ' minutes while this page stays open.'); } else setMsg('Auto arrival is off.'); });
    $('blank').addEventListener('click', function () {
      var nmv = prompt('Fictional patient name for the role play (first and last):', ''); if (!nmv) return;
      var parts = nmv.trim().split(/\s+/); sendPatient({ first: parts[0], last: parts.slice(1).join(' '), dob: '', phone: '', addr: '', plan: 'Self-pay', member: '' });
    });
    $('openT').addEventListener('click', function () { clinicRef().update({ open: !((st.clinic || {}).open !== false) }); });
  }
  function sendPatient(blankChart) {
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
      '<p id="msg" class="msg" role="status"></p><div class="work"><aside id="panel" class="card"></aside><div id="form"></div></div>';
    $('toBoard').addEventListener('click', function () { flushSave().then(function () { st.view = 'board'; st.open = null; render(); }); });
    if ($('giveBack')) $('giveBack').addEventListener('click', function () { flushSave().then(function () { return visitRef(v.id).update({ heldBy: null, heldNum: null }); }).then(function () { st.view = 'board'; st.open = null; render(); }); });
    renderPanel();
    if (st.readOnly) $('form').innerHTML = summaryHtml(v, true);
    else { $('form').innerHTML = FORMS[stage].html(v); FORMS[stage].wire(v); }
  }
  function renderPanel() {
    var v = st.visits[st.open], el = $('panel'); if (!v || !el) return;
    var c = caseOf(v), stage = st.openStage, d = st.draft || {};
    var h = '<h2>Patient</h2>';
    if (!c) { h += '<p class="small">Role-play patient. Ask your classmate or teacher, who is playing the patient, for the answers.</p>'; }
    else if (!st.readOnly) {
      var asks = (PANEL[stage] || function () { return []; })(c, v);
      h += asks.map(function (a) { var on = (d.asked || []).indexOf(a[0]) >= 0; return '<div class="ask"><button type="button" class="quiet" data-ask="' + a[0] + '">' + esc(a[1]) + '</button>' + (on ? '<p class="say">' + a[2] + '</p>' : '') + '</div>'; }).join('');
    }
    h += '<h3>Chart so far</h3>' + summaryHtml(v, false);
    el.innerHTML = h;
    el.querySelectorAll('[data-ask]').forEach(function (b) { b.addEventListener('click', function () { st.draft.asked = st.draft.asked || []; if (st.draft.asked.indexOf(b.dataset.ask) < 0) st.draft.asked.push(b.dataset.ask); queueSave(); renderPanel(); }); });
  }

  // What the patient (or the test kit) says at each stage.
  var PANEL = {
    scheduled: function (c) {
      var card = c.now.plan === 'Self-pay' ? 'No insurance card. Paying today.' : '<b>Insurance card</b><br>' + esc(c.now.plan) + '<br>Member ID ' + esc(c.now.member) + '<br>Office visit copay $' + L.PLANS[c.now.plan].copay;
      return [['id', 'Ask for name and date of birth', esc(c.chart.first + ' ' + c.chart.last) + ', born ' + esc(c.chart.dob) + '.'],
        ['chg', 'Ask if their address, phone or insurance changed', '“' + esc(c.now.changeSay) + '”'],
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
    out += '<dl class="sum"><dt>On file</dt><dd>' + esc([ch.phone, ch.addr, ch.plan + (ch.member ? ' ' + ch.member : '')].filter(Boolean).join(' · ')) + '</dd>';
    if (ci) out += '<dt>Check-in' + by(ci) + '</dt><dd>' + esc([ci.phone, ci.addr, ci.plan + ' ' + (ci.member || ''), ci.copay !== undefined && ci.copay !== '' ? 'Paid $' + ci.copay : ''].filter(Boolean).join(' · ')) + '</dd>';
    if (ro) out += '<dt>Rooming' + by(ro) + '</dt><dd>' + esc(ro.cc || '') + '<br>Allergies: ' + esc(ro.allergy || '-') + ' · Meds: ' + esc(ro.meds || '-') + '<br>T ' + esc(ro.temp || '-') + ' · P ' + esc(ro.pulse || '-') + ' · R ' + esc(ro.resp || '-') + ' · BP ' + esc((ro.sys || '-') + '/' + (ro.dia || '-')) + ' · SpO2 ' + esc(ro.spo2 || '-') + ' · Wt ' + esc(ro.wt || '-') + ' · Pain ' + esc(ro.pain || '-') + (ro.flags && ro.flags.length ? '<br><b class="flag">Flagged for Dr. Patel: ' + esc(ro.flags.join(', ')) + '</b>' : '') + '</dd>';
    if (pr) out += '<dt>Dr. Patel</dt><dd>' + esc(dxName(pr.dx)) + (full || st.teacher ? ' (' + esc(pr.dx || '') + ')' : '') + '<br>' + esc(pr.note || '') + '<br>Orders: ' + esc(((pr.orders || []).map(function (k) { return L.ORDERS[k].name; }).join(', ')) || 'none in office') + '<br>Referral: ' + esc(pr.referral || 'None') + ' · Follow-up: ' + esc(pr.follow || '-') + '</dd>';
    if (ow) out += '<dt>Orders done' + by(ow) + '</dt><dd>' + esc(Object.keys(ow.res || {}).map(function (k) { return L.ORDERS[k].name + ': ' + ow.res[k]; }).join(' · ')) + '</dd>';
    if (co) out += '<dt>Checkout' + by(co) + '</dt><dd>' + esc([co.icd, (co.cpt || []).join(', '), 'Follow-up ' + (co.follow || '-'), co.referral && co.referral !== 'None' ? 'Referral sent: ' + co.referral : ''].filter(Boolean).join(' · ')) + '</dd>';
    out += '</dl>';
    if (full) out += scoreList(v);
    return out;
  }
  function by(sec) { return sec && sec.num ? ' <span class="small">(student ' + esc(sec.num) + (sec.score ? ', ' + sec.score.got + '/' + sec.score.of : '') + ')</span>' : ''; }
  function dxName(code) { var d = L.DX.find(function (x) { return x[0] === code; }); return d ? d[1] : (code || ''); }
  function scoreList(v) {
    return ['checkin', 'rooming', 'orderwork', 'checkout'].filter(function (k) { return v[k] && v[k].score; }).map(function (k) {
      var s = v[k].score; return '<h3>' + { checkin: 'Check-in', rooming: 'Rooming', orderwork: 'Orders', checkout: 'Checkout' }[k] + ': ' + s.got + ' of ' + s.of + ' (student ' + esc(v[k].num) + ')</h3><ul class="items">' + s.items.map(function (i) { return '<li class="' + (i.ok ? 'ok' : 'no') + '">' + (i.ok ? 'Done: ' : 'Missed: ') + esc(i.t) + '</li>'; }).join('') + '</ul>';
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
  function asked(k) { return (st.draft.asked || []).indexOf(k) >= 0; }
  function near(a, b, tol) { var x = parseFloat(a); return !isNaN(x) && Math.abs(x - b) <= tol + 1e-9; }
  function score(items) { return { got: items.filter(function (i) { return i[0]; }).length, of: items.length, items: items.map(function (i) { return { ok: !!i[0], t: i[1] }; }) }; }

  // ---------- stage forms ----------
  var FORMS = {};
  FORMS.scheduled = {
    html: function (v) {
      if (!st.draft.phone && !st.draft.addr && !st.draft.plan) { var c = v.chart || {}; st.draft.phone = c.phone; st.draft.addr = c.addr; st.draft.plan = c.plan; st.draft.member = c.member; }
      return '<form class="card" id="wf"><h2>Check in</h2><p class="small">The chart shows what the office has on file. Ask the patient, then fix anything that changed.</p>' +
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
            [asked('chg'), 'Asked if the address, phone or insurance had changed'],
            [dig(d.phone) === dig(n.phone), 'Phone is current: ' + n.phone],
            [low(d.addr).indexOf(low(n.addr.split(',')[0])) === 0, 'Address is current: ' + n.addr],
            [d.plan === n.plan && low(d.member) === low(n.member), 'Insurance matches the card: ' + n.plan + (n.member ? ' ' + n.member : '')],
            [d.copay !== undefined && d.copay !== '' && Number(d.copay) === cop, 'Collected the right copay: $' + cop],
            [!!d.scan && asked('card'), 'Asked for and scanned the ID and insurance card'],
            [!!d.consent, 'Privacy notice and consent signed']];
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
        select('dx', 'Diagnosis (ICD-10-CM)', L.DX) + select('em', 'Visit level (for your answer key)', L.EM) +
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
    html: function () {
      return '<form class="card" id="wf"><h2>Checkout</h2><p class="small">Use Dr. Patel\'s note in the chart to code the visit and book the follow-up.</p>' +
        '<details class="book"><summary>ICD-10-CM code book</summary><input id="cbq" placeholder="Search a word, like throat"><ul id="cbl"></ul></details>' +
        field('icd', 'Diagnosis code (ICD-10-CM)', 'autocomplete="off"') +
        checks('cpt', 'Procedure and supply codes to bill (CPT and HCPCS)', CPTS()) +
        select('follow', 'Follow-up booked', L.FOLLOWUPS) + select('referral', 'Referral or send-out sent', L.REFERRALS) +
        box('avs', 'Gave the after-visit summary and reviewed it with the patient') +
        '<button type="button" id="hand">Close the visit</button></form>';
    },
    wire: function (v) {
      bind($('wf'));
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

  // ---------- scores ----------
  function viewScores() {
    var vs = Object.values(st.visits).sort(function (a, b) { return (a.n || 0) - (b.n || 0); }), rows = [];
    vs.forEach(function (v) { ['checkin', 'rooming', 'orderwork', 'checkout'].forEach(function (k) { var s = v[k]; if (s && s.score && (st.teacher || s.by === uid)) rows.push({ num: s.num, v: v, k: k, s: s.score }); }); });
    var lab = { checkin: 'Check-in', rooming: 'Rooming', orderwork: 'Orders', checkout: 'Checkout' };
    var h = '<div class="top"><h1>' + (st.teacher ? 'Class scores' : 'My scores') + '</h1><div class="row">' + (st.teacher ? '<button type="button" class="quiet" id="csv">Download CSV</button>' : '') + '<button type="button" id="toBoard">Back to the board</button></div></div>';
    if (st.teacher) {
      var by = {}; rows.forEach(function (r) { var b = by[r.num] = by[r.num] || { got: 0, of: 0, n: 0 }; b.got += r.s.got; b.of += r.s.of; b.n++; });
      h += '<table class="tbl"><thead><tr><th>Student</th><th>Stages done</th><th>Points</th><th>Percent</th></tr></thead><tbody>' + Object.keys(by).sort().map(function (n) { var b = by[n]; return '<tr><td>' + esc(n) + '</td><td>' + b.n + '</td><td>' + b.got + ' of ' + b.of + '</td><td>' + Math.round(100 * b.got / b.of) + '%</td></tr>'; }).join('') + '</tbody></table>';
    }
    h += rows.length ? rows.map(function (r) { return '<details class="card"><summary><b>' + esc(nameOf(r.v)) + '</b> · ' + lab[r.k] + (st.teacher ? ' · student ' + esc(r.num) : '') + ' · ' + r.s.got + ' of ' + r.s.of + '</summary><ul class="items">' + r.s.items.map(function (i) { return '<li class="' + (i.ok ? 'ok' : 'no') + '">' + (i.ok ? 'Done: ' : 'Missed: ') + esc(i.t) + '</li>'; }).join('') + '</ul></details>'; }).join('') : '<p>No finished stages yet.</p>';
    app.innerHTML = h;
    $('toBoard').addEventListener('click', function () { st.view = 'board'; render(); });
    if ($('csv')) $('csv').addEventListener('click', function () {
      var lines = [['clinic', 'student', 'patient', 'stage', 'got', 'of', 'missed']].concat(rows.map(function (r) { return [st.code, r.num, nameOf(r.v), lab[r.k], r.s.got, r.s.of, r.s.items.filter(function (i) { return !i.ok; }).map(function (i) { return i.t; }).join('; ')]; }));
      var csv = lines.map(function (l) { return l.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'live-clinic-' + st.code + '.csv'; a.click();
    });
  }

  // ---------- go ----------
  setInterval(function () { if (st.view === 'board') renderBoard(); }, 30000);
  app.innerHTML = '<p class="msg">Connecting...</p>';
  connect().then(function () { st.view = 'start'; render(); }, function (e) {
    app.innerHTML = '<h1>Live clinic</h1><p class="msg bad">Could not connect to the live clinic server. ' + esc(e && e.message === 'blocked' ? 'The school network may be blocking it.' : (e && e.message) || '') + '</p><p>The rest of the simulator still works. <a href="../">Back to the Clinic Day Simulator</a> · <a href="../firebase/test.html">Run the connection test</a></p>';
  });
})();
