// Who can make the invite script send mail. Google's services are stood in for. Run: node mail/invite.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
let fails = 0; const check = (n, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (!ok) fails++; };
const PROJECT = 'clincal-day-simulator', sha = s => crypto.createHash('sha256').update(s).digest('hex');
const token = (email, more) => 'h.' + Buffer.from(JSON.stringify(Object.assign({ iss: 'https://securetoken.google.com/' + PROJECT, aud: PROJECT, exp: Date.now() / 1000 + 600, email, email_verified: true, sub: 'uid-' + email }, more))).toString('base64url') + '.s';
const LIST = ['boss@school.org', 'teach@school.org', 'other@school.org', 'new@school.org'];
const ROOM = { fields: { teacherUid: { stringValue: 'uid-teach@school.org' }, coTeachers: { arrayValue: { values: [{ stringValue: 'helper@school.org' }] } } } };

function load() {
  const sent = [], props = {}, cache = {}, genuine = new Set();
  const ctx = vm.createContext({ console: { error() {} }, Date, JSON,
    Utilities: { DigestAlgorithm: {}, Charset: {}, base64DecodeWebSafe: s => Buffer.from(s, 'base64url'), newBlob: b => ({ getDataAsString: () => b.toString() }), computeDigest: (a, s) => [...crypto.createHash('sha256').update(s).digest()].map(b => b > 127 ? b - 256 : b) },
    // Like the database rules: a forged token reads nothing, and only teachers list teachers.
    UrlFetchApp: { fetch: (url, o) => { const t = o.headers.Authorization.slice(7), email = JSON.parse(Buffer.from(t.split('.')[1], 'base64url')).email;
      const body = !genuine.has(t) ? null : /teacherEmails/.test(url) ? (LIST.includes(email) ? { documents: LIST.map(e => ({ name: 'x/teacherEmails/' + e })) } : null) : /classrooms\/ABC234$/.test(url) ? ROOM : null;
      return { getResponseCode: () => body ? 200 : 403, getContentText: () => JSON.stringify(body) }; } },
    MailApp: { sendEmail: (to, subject, body, o) => sent.push({ to, subject, body, o }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k], put: (k, v) => { cache[k] = v; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k], setProperties: o => Object.assign(props, o) }) },
    ContentService: { MimeType: {}, createTextOutput: s => ({ setMimeType: () => JSON.parse(s) }) } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'invite.gs'), 'utf8').replace(/var ADMIN = '[0-9a-f]+'/, "var ADMIN = '" + sha('boss@school.org') + "'"), ctx);
  const post = q => ctx.doPost({ postData: { contents: JSON.stringify(q) } });
  const as = (email, to, code, more) => { const t = token(email, more); genuine.add(t); return post({ token: t, to, code }); };
  return { sent, post, as, ctx, props };
}

let s = load();
check('the admin invites a listed teacher', s.as('boss@school.org', 'new@school.org').ok && s.sent.length === 1 && s.sent[0].to === 'new@school.org');
check('with the app link and tutorial', /clinic-day-simulator\/\n/.test(s.sent[0].body) && /teachers\.html/.test(s.sent[0].body));
check('not twice in an hour', s.as('boss@school.org', 'new@school.org').error === 'already sent');
check('a class teacher invites their co-teacher, with the code', s.as('teach@school.org', 'helper@school.org', 'ABC234').ok && /ABC234/.test(s.sent[1].body) && /assignments\.html/.test(s.sent[1].body));
s = load();
check('the admin can invite a co-teacher of any class', s.as('boss@school.org', 'helper@school.org', 'ABC234').ok);
s = load();
check('a teacher cannot send teacher invites', !s.as('teach@school.org', 'new@school.org').ok);
check('the admin cannot email an address that is not a teacher', !s.as('boss@school.org', 'stranger@x.com').ok);
check('another teacher cannot use a class that is not theirs', !s.as('other@school.org', 'helper@school.org', 'ABC234').ok);
check('a class teacher cannot email someone who is not a co-teacher', !s.as('teach@school.org', 'stranger@x.com', 'ABC234').ok);
check('a student cannot send anything', !s.as('kid@school.org', 'helper@school.org', 'ABC234').ok && !s.as('kid@school.org', 'new@school.org').ok);
check('a forged token is refused by the database', !s.post({ token: token('boss@school.org'), to: 'new@school.org' }).ok);
check('expired, other-project and unverified tokens are refused', ![{ exp: 1 }, { aud: 'x' }, { email_verified: false }].some(m => s.as('boss@school.org', 'new@school.org', '', m).ok));
check('several addresses at once are refused', !s.as('boss@school.org', 'new@school.org,a@b.co').ok);
check('junk is refused', !s.post({}).ok && !s.ctx.doPost({ postData: { contents: 'x' } }).ok);
check('none of that sent mail', s.sent.length === 0);
s.props.day = new Date().toISOString().slice(0, 10); s.props.count = '40';
check('there is a daily limit', s.as('boss@school.org', 'new@school.org').error === 'daily limit' && !s.sent.length);
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exitCode = fails ? 1 : 0;
