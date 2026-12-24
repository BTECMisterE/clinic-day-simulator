// A small in-memory stand-in for the Firebase compat SDK, for testing the live clinic without the real server.
// Every page in one test run shares window.__SHARED, so several "devices" see the same clinic.
(function () {
  var S = window.__SHARED;
  S.docs = S.docs || {}; S.listeners = S.listeners || []; S.users = S.users || {};
  function clone(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  function rid() { return Math.random().toString(36).slice(2, 12); }
  function later(f) { setTimeout(f, 0); }
  function parent(p) { return p.split('/').slice(0, -1).join('/'); }
  function notify() { later(function () { S.listeners.slice().forEach(function (l) { l.fire(); }); }); }
  var auth = { currentUser: null, cbs: [] };
  function setUser(u) { auth.currentUser = u; auth.cbs.forEach(function (cb) { cb(u); }); return { user: u }; }
  auth.onAuthStateChanged = function (cb) { auth.cbs.push(cb); later(function () { cb(auth.currentUser); }); return function () { auth.cbs = auth.cbs.filter(function (x) { return x !== cb; }); }; };
  auth.signInAnonymously = function () { return Promise.resolve(setUser({ uid: 'anon-' + rid(), isAnonymous: true })); };
  auth.signInWithCredential = function (c) { var t = JSON.parse(c.token); return Promise.resolve(setUser({ uid: t.sub, email: t.email, displayName: t.name, isAnonymous: false })); };
  auth.signOut = function () { setUser(null); return Promise.resolve(); };
  auth.useEmulator = function () {};
  function me() { return auth.currentUser && auth.currentUser.uid; }
  // Rough copy of the Firestore rules for students writing a visit.
  var SEC = { scheduled: 'checkin', arrived: 'rooming', orders: 'orderwork', checkout: 'checkout' };
  function allowed(path, before, upd) {
    if (!/\/visits\//.test(path) || !before) return true;
    var clinic = S.docs[parent(parent(path))]; if (clinic && clinic.teacherUid === me()) return true;
    var keys = Object.keys(upd), sec = SEC[before.stage];
    var ok = keys.every(function (k) { return [sec, 'updatedAt', 'stage', 'stageAt', 'heldBy', 'heldNum', 'heard'].indexOf(k) >= 0; });
    if (ok && upd[sec] && upd[sec].by !== me()) ok = false;
    if (ok && upd.stage && upd.stage !== { scheduled: 'arrived', arrived: 'roomed', orders: 'checkout', checkout: 'done' }[before.stage]) ok = false;
    if (!ok) S.denied = (S.denied || []).concat([path + ' ' + keys.join(',')]);
    return ok;
  }
  function deny() { var e = new Error('Missing or insufficient permissions.'); e.code = 'permission-denied'; return Promise.reject(e); }
  function snap(path) { var d = S.docs[path]; return { id: path.split('/').pop(), exists: d !== undefined, ref: new Doc(path), data: function () { return clone(d); } }; }
  function Doc(path) { this.path = path; this.id = path.split('/').pop(); }
  Doc.prototype.collection = function (n) { return new Col(this.path + '/' + n); };
  Doc.prototype.get = function () { return Promise.resolve(snap(this.path)); };
  Doc.prototype.set = function (d) { S.docs[this.path] = clone(d); notify(); return Promise.resolve(); };
  Doc.prototype.update = function (u) {
    var cur = S.docs[this.path]; if (cur === undefined) { var e = new Error('No document to update'); e.code = 'not-found'; return Promise.reject(e); }
    if (!allowed(this.path, cur, u)) return deny();
    Object.keys(u).forEach(function (k) { cur[k] = clone(u[k]); }); notify(); return Promise.resolve();
  };
  Doc.prototype.delete = function () { delete S.docs[this.path]; notify(); return Promise.resolve(); };
  Doc.prototype.onSnapshot = function (cb) {
    var self = this, l = { fire: function () { cb(snap(self.path)); } }; S.listeners.push(l); later(l.fire);
    return function () { S.listeners = S.listeners.filter(function (x) { return x !== l; }); };
  };
  function Col(path, filters) { this.path = path; this.filters = filters || []; }
  Col.prototype.doc = function (id) { return new Doc(this.path + '/' + (id || rid())); };
  Col.prototype.add = function (d) { var r = this.doc(); return r.set(d).then(function () { return r; }); };
  Col.prototype.where = function (f, op, val) { return new Col(this.path, this.filters.concat([[f, val]])); };
  Col.prototype.list = function () {
    var p = this.path, fs = this.filters;
    return Object.keys(S.docs).filter(function (k) { return parent(k) === p && fs.every(function (f) { return S.docs[k][f[0]] === f[1]; }); }).sort();
  };
  Col.prototype.get = function () { var ids = this.list(); return Promise.resolve({ docs: ids.map(snap), size: ids.length }); };
  Col.prototype.onSnapshot = function (cb) {
    var self = this, seen = {};
    var l = { fire: function () {
      var ids = self.list(), now = {}, ch = [];
      ids.forEach(function (k) { var j = JSON.stringify(S.docs[k]); now[k] = j; if (!(k in seen)) ch.push({ type: 'added', doc: snap(k) }); else if (seen[k] !== j) ch.push({ type: 'modified', doc: snap(k) }); });
      Object.keys(seen).forEach(function (k) { if (!(k in now)) ch.push({ type: 'removed', doc: { id: k.split('/').pop(), data: function () { return {}; } } }); });
      var first = l.first; l.first = false; seen = now;
      if (ch.length || first) cb({ docs: ids.map(snap), docChanges: function () { return ch; } });
    }, first: true };
    S.listeners.push(l); later(l.fire);
    return function () { S.listeners = S.listeners.filter(function (x) { return x !== l; }); };
  };
  var db = { collection: function (n) { return new Col(n); }, settings: function () {}, useEmulator: function () {} };
  window.firebase = {
    initializeApp: function () {},
    auth: Object.assign(function () { return auth; }, { GoogleAuthProvider: Object.assign(function () { this.setCustomParameters = function () {}; }, { credential: function (t) { return { token: t }; } }) }),
    firestore: Object.assign(function () { return db; }, { Timestamp: { fromMillis: function (ms) { return { ms: ms }; } } })
  };
})();
