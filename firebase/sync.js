// Optional saving to Firebase. Does nothing unless firebase/config.js has a config.
// Only anonymous sign-in is used. Store no names, emails, dates of birth or real IDs.
(function () {
  var cfg = window.FIREBASE_CONFIG;
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var ready = null, db = null, auth = null;
  function load(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = SDK + src; s.onload = ok; s.onerror = bad;
      document.head.appendChild(s);
    });
  }
  function init() {
    if (!cfg) return Promise.resolve(false);
    return load('firebase-app-compat.js')
      .then(function () { return load('firebase-auth-compat.js'); })
      .then(function () { return load('firebase-firestore-compat.js'); })
      .then(function () {
        firebase.initializeApp(cfg);
        auth = firebase.auth();
        db = firebase.firestore();
        return auth.signInAnonymously();
      })
      .then(function () { return true; });
  }
  // If the SDK can't load (offline, blocked), stay local instead of failing.
  ready = init().catch(function () { return false; });
  window.SimSync = {
    enabled: !!cfg,
    ready: ready,
    // Saves the student's sim state under their anonymous user id.
    save: function (data) {
      if (!cfg || !auth || !auth.currentUser) return Promise.resolve(false);
      return db.collection('students').doc(auth.currentUser.uid)
        .collection('records').doc('sim')
        .set({ data: JSON.stringify(data), updated: firebase.firestore.FieldValue.serverTimestamp() })
        .then(function () { return true; });
    },
    // Deletes everything saved for this anonymous user, then signs them out.
    deleteMyData: function () {
      if (!cfg || !auth || !auth.currentUser) return Promise.resolve(false);
      var uid = auth.currentUser.uid;
      return db.collection('students').doc(uid).collection('records').doc('sim').delete()
        .then(function () { return auth.currentUser.delete(); })
        .then(function () { return true; });
    }
  };
})();
