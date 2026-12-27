// Every rooming patient from the main simulator, ready for a senior to play in the live clinic.
// Reads the cases in ../rooming.js and the first ones in ../index.html, and gives each one a fictional name,
// date of birth, address, insurance card and readings. The same case always gets the same person.
// Only fictional patients. Nothing here is printed: the actor sees it all on their own screen.
(function (L) {
  'use strict';
  if (!L) return;
  var R = window.ROOMING;
  var FEM = 'Maria,Grace,Tanya,Priya,Keisha,Hana,Rosa,Amara,Nina,Leah,Mei,Joan,Elena,Carmen,Dana,Ivy'.split(','),
    MALE = 'Devon,Omar,Luis,Walter,Ben,Cole,Isaac,Andre,Carl,Victor,Reggie,Marcus,Theo,Sam,Raj,Felix'.split(','),
    LAST = 'Santos,Whitaker,Lindqvist,Haddad,Kowalczyk,Ortega,Nair,Jensen,Monroe,Adler,Nakamura,Barrett,Okafor,Petrov,Steinberg,Cohen,Pryce,Moreau,Fischer,Quinlan,Abara,Tran,Russo,Gallagher'.split(','),
    STREET = 'Maple Ave,Oak St,Pine St,Center St,West St,Hill St,Riverside Dr,Birch Ln,Main St,Park Pl,School St,Elm St'.split(','),
    TOWN = 'Bristol,Bristol,Bristol,Plainville,Southington,Terryville,Burlington,Wolcott'.split(','),
    PLANS = ['Harbor Health PPO', 'Harbor Health PPO', 'Evergreen HMO', 'Evergreen HMO', 'Sunrise Medicare Advantage', 'Connecticut Medicaid', 'Self-pay'],
    PREFIX = { 'Harbor Health PPO': 'HHP', 'Evergreen HMO': 'EVG', 'Sunrise Medicare Advantage': 'SMA', 'Connecticut Medicaid': 'CTM' };
  var TODAY = 2027;
  // Small seeded random numbers, so a case gives the same person every time.
  function rng(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function src(re) { return re && re.source ? re : (re ? new RegExp(re, 'i') : /./); }
  var SYS = { eye: 'Eyes', ear: 'Ears', nose: 'Nose and sinuses', throat: 'Throat', lung: 'Lungs and breathing', heart: 'Heart and blood vessels', gi: 'Stomach and bowels', uro: 'Bladder and kidneys', gyn: 'Women\'s health', msk: 'Bones, joints and muscles', neuro: 'Brain and nerves', skin: 'Skin', endo: 'Hormones and diabetes', mental: 'Mental health', sleep: 'Sleep', blood: 'Blood', leg: 'Legs', gen: 'General', admin: 'Checkups and forms' };
  var ORDER_BY_G = { throat: ['strep'], uro: ['ua'], heart: ['ekg'], endo: ['glucose'] },
    ORDER_BY_DX = { 'R00.2': ['ekg'], 'E11.9': ['glucose'], 'J45.909': ['neb'], 'R30.0': ['ua'], 'R07.0': ['strep'] },
    EXTRA_DX = [['R10.30', 'Lower abdominal pain, unspecified'], ['M25.539', 'Pain in unspecified wrist']];

  // Add the simulator's diagnosis codes to the live clinic's code list, so names and the code book cover every case.
  EXTRA_DX.forEach(function (d) { if (!L.DX.some(function (x) { return x[0] === d[0]; })) L.DX.push(d); });
  if (R && R.DX) Object.keys(R.DX).forEach(function (code) { if (!L.DX.some(function (d) { return d[0] === code; })) L.DX.push([code, R.DX[code][1]]); });

  function person(id, c, hist) {
    var r = rng('live-' + id), pick = function (a) { return a[Math.floor(r() * a.length)]; }, ri = function (a, b) { return a + Math.floor(r() * (b - a + 1)); };
    var fem = c.fem ? true : c.male ? false : r() < 0.5;
    var age = c.age ? ri(c.age[0], c.age[1]) : ri(22, 70);
    var plan = age >= 65 && r() < 0.7 ? 'Sunrise Medicare Advantage' : pick(PLANS);
    var addr = ri(2, 480) + ' ' + pick(STREET) + ', ' + pick(TOWN) + ', CT';
    var chart = { first: pick(fem ? FEM : MALE), last: pick(LAST), dob: pad(ri(1, 12)) + '/' + pad(ri(1, 28)) + '/' + (TODAY - age), phone: '860-555-0' + ri(100, 999), addr: addr, plan: plan, member: PREFIX[plan] ? PREFIX[plan] + ri(100000, 999999) : '' };
    // Readings: normal for an adult, then whatever this case calls for.
    var vt = c.vt || {}, mid = function (k, d) { return vt[k] ? Math.round(((vt[k][0] + vt[k][1]) / 2) * (k === 'temp' ? 10 : 1)) / (k === 'temp' ? 10 : 1) : d; };
    var inches = fem ? ri(60, 67) : ri(65, 72);
    var vit = { temp: mid('temp', Math.round((97.9 + r() * 1.0) * 10) / 10), pulse: mid('pulse', ri(64, 88)), resp: mid('resp', ri(14, 18)), sys: mid('sys', ri(108, 120)), dia: mid('dia', ri(66, 78)), spo2: mid('spo2', ri(96, 99)), ht: Math.floor(inches / 12) + ' ft ' + (inches % 12) + ' in', wt: mid('wt', fem ? ri(125, 185) : ri(150, 215)), pain: c.pain || 0 };
    var orders = (ORDER_BY_DX[c.dx] || ORDER_BY_G[c.g] || []).slice();
    var more = { sex: fem ? 'Female' : 'Male', age: age, system: SYS[c.g] || 'General', worse: c.pq || '', feels: c.ql || '', where: c.rg || '', when: c.tm || '' };
    if (hist) { more.pmh = hist.pmh; more.psh = hist.psh; more.fam = hist.fam; more.soc = hist.soc ? ['Tobacco: ' + hist.soc.tob, 'Alcohol: ' + hist.soc.alc].join(' · ') : ''; }
    return {
      id: id, more: more, chart: chart, isNew: false,
      now: { addr: chart.addr, phone: chart.phone, plan: chart.plan, member: chart.member, changeSay: 'No, nothing has changed.' },
      cc: c.cc, ccKey: src(c.k), hpi: c.hpi || '', meds: c.meds || 'None.', medKey: (c.mk || []).map(src), allergy: c.al || 'No known allergies.', allergyKey: src(c.ak || /no|nka|none/),
      vit: vit, results: {},
      plan: { dx: c.dx || '', em: '99213', orders: orders, referral: 'None', follow: '2 weeks', note: 'Seen for: ' + c.cc + ' Exam and plan by Dr. Patel.' }
    };
  }

  L.MORE = [];
  if (R && R.CASES) R.CASES.forEach(function (c, i) { L.MORE.push(person('rm_' + c.id, c, R.BASE && R.BASE[i])); });
  // The first rooming cases live inside the main simulator page. Read them from it when it can be fetched.
  L.moreReady = (window.fetch ? fetch('../index.html').then(function (r) { return r.ok ? r.text() : ''; }) : Promise.resolve('')).then(function (t) {
    var a = t.indexOf('const CASES=['), b = t.indexOf('].concat(ROOMING.CASES)', a);
    if (a < 0 || b < 0) return;
    var list = new Function('return ' + t.slice(a + 'const CASES='.length, b + 1))();
    // Their diagnosis codes are in a separate list, in the same order.
    var d = t.indexOf('const DXC='), codes = d >= 0 ? new Function('return ' + t.slice(d + 'const DXC='.length, t.indexOf(']', d) + 1))() : [];
    list.forEach(function (c, i) { L.MORE.splice(i, 0, person('rb_' + (i + 1), Object.assign({ dx: codes[i] || '' }, c), null)); });
  }).catch(function () {});
})(window.LIVE);
