// Sends the invite email when a teacher or co-teacher is added. This is a Google Apps Script, not part of the website:
// copy it into script.google.com and deploy it as a web app (mail/README.md has the steps). Mail goes from the
// account that deploys it.
//
// The web app address is public, so nothing the caller sends is trusted:
//   * The caller must send their sign-in token. Every check reads the database with that token, so Google verifies
//     it and the database rules apply to the caller.
//   * A teacher invite is sent only when the admin asks, and only to an address on the teacher list.
//   * A co-teacher invite is sent only when the class's own teacher (or the admin) asks, and only to an address
//     that is a co-teacher of that class.
//   * The wording is fixed here. The caller cannot add text or links.
//   * One email per person per hour, and DAILY_LIMIT a day in all.
var PROJECT = 'clincal-day-simulator';
var APP = 'https://btecmistere.github.io/clinic-day-simulator/';
// SHA-256 of the admin's email, the same as in account.js and firebase/firestore.rules.
var ADMIN = 'afffde5acb98dd589090e82a800226693b51e19c0d03565e315b5d9abb776bc6';
var DAILY_LIMIT = 40;
var EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]+$/;
var DB = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/';

// Run this once from the editor, so Google asks for permission before the web app is used.
function authorize() { MailApp.getRemainingDailyQuota(); UrlFetchApp.fetch(APP, { muteHttpExceptions: true }); }

function doPost(e) {
  var out;
  try { out = handle(JSON.parse(e.postData.contents)); } catch (err) { console.error(err); out = { ok: false, error: 'failed' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// Who the token says is calling. Only believed after the database has accepted the same token.
function claims(token) {
  try {
    var c = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(token.split('.')[1])).getDataAsString());
    var ok = c.iss === 'https://securetoken.google.com/' + PROJECT && c.aud === PROJECT && c.exp * 1000 > Date.now() &&
      c.email_verified === true && typeof c.email === 'string' && c.sub;
    return ok ? { uid: c.sub, email: c.email.toLowerCase() } : null;
  } catch (err) { return null; }
}
function read(path, token) {
  var r = UrlFetchApp.fetch(DB + path, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null;
}
function sha256(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
// The teacher list. The database only lets teachers read it, so getting it proves the caller is one.
function teachers(token) {
  var all = [], page = '';
  do {
    var r = read('teacherEmails?pageSize=300' + (page ? '&pageToken=' + encodeURIComponent(page) : ''), token);
    if (!r) return null;
    (r.documents || []).forEach(function (d) { all.push(d.name.split('/').pop()); });
    page = r.nextPageToken || '';
  } while (page);
  return all;
}

function handle(q) {
  var no = { ok: false, error: 'not allowed' };
  var token = String(q.token || ''), to = String(q.to || '').toLowerCase(), code = String(q.code || '');
  var who = claims(token);
  if (!who || to.length > 100 || !EMAIL.test(to) || (code && !/^[A-Z0-9]{6}$/.test(code))) return no;
  var list = teachers(token);
  if (!list) return no;
  var admin = sha256(who.email) === ADMIN;
  if (code) {
    var room = read('classrooms/' + code, token), f = room && room.fields;
    if (!f || !(admin || f.teacherUid.stringValue === who.uid)) return no;
    var co = ((f.coTeachers && f.coTeachers.arrayValue.values) || []).map(function (v) { return v.stringValue; });
    if (co.indexOf(to) < 0) return no;
  } else if (!admin || list.indexOf(to) < 0) return no;
  return send(who.email, to, code);
}

function send(from, to, code) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var cache = CacheService.getScriptCache(), key = 'sent:' + to + ':' + code;
    if (cache.get(key)) return { ok: false, error: 'already sent' };
    var store = PropertiesService.getScriptProperties(), day = new Date().toISOString().slice(0, 10);
    var n = store.getProperty('day') === day ? Number(store.getProperty('count')) : 0;
    if (n >= DAILY_LIMIT) return { ok: false, error: 'daily limit' };
    var body = code
      ? from + ' added you as a co-teacher of a class on Clinic Day Simulator.\n\n' +
        'Sign in with Google using this address (' + to + '):\n' + APP + 'assignments.html\n\n' +
        'Class code (students type this to join): ' + code + '\n\n'
      : from + ' added you as a teacher on Clinic Day Simulator.\n\n' +
        'Sign in with Google using this address (' + to + '):\n' + APP + '\n\n';
    MailApp.sendEmail(to, code ? 'You are a co-teacher on Clinic Day Simulator' : 'You are a teacher on Clinic Day Simulator',
      body + 'Teacher tutorial: ' + APP + 'teachers.html\n', { name: 'Clinic Day Simulator', replyTo: from });
    store.setProperties({ day: day, count: String(n + 1) });
    cache.put(key, '1', 3600);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
