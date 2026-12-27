import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, query, where } from 'firebase/firestore';
import test, { before, after, beforeEach } from 'node:test';

let env;
// The real admin is named in the rules by a hash of their email. The tests put a made-up admin in its place.
function testRules() {
  const r = readFileSync(process.env.RULES || new URL('../firestore.rules', import.meta.url), 'utf8');
  const out = r.replace(/'[0-9a-f]{64}'/, "'" + createHash('sha256').update('boss@school.org').digest('hex') + "'");
  if (out === r) throw new Error('no admin hash found in the rules');
  return out;
}
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-clinic', firestore: { host: '127.0.0.1', port: 8085, rules: testRules() } });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const d = c.firestore();
    await setDoc(doc(d, 'teacherEmails/teach@school.org'), { at: 1 });
    await setDoc(doc(d, 'teacherEmails/t2@school.org'), { at: 1 });
    await setDoc(doc(d, 'schoolDomains/students.school.org'), { at: 1 });
    await setDoc(doc(d, 'schoolDomains/school.org'), { at: 1 });
  });
});
// A student signed in with a school Google account.
const db = uid => env.authenticatedContext(uid, { email: uid + '@students.school.org', email_verified: true }).firestore();
const anon = uid => env.authenticatedContext(uid).firestore();
// A teacher signed in with Google: verified email on the token.
const tdb = (uid, email = uid + '@school.org', verified = true) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore();
const V = 'clinics/K7QM22/visits/v1';
async function setup(stage = 'scheduled', extra = {}) {
  const t = tdb('teach');
  await setDoc(doc(t, 'clinics/K7QM22'), { teacherUid: 'teach', open: true });
  await setDoc(doc(t, V), { stage, heldBy: null, heldNum: null, caseId: 'c1', ...extra });
  return t;
}
async function join(uid, role, num = '101') { await setDoc(doc(db(uid), `clinics/K7QM22/members/${uid}`), { num, role, at: 1, email: uid + '@students.school.org' }); }

test('config is unreadable', async () => {
  await assertFails(getDoc(doc(db('a'), 'config/teacher')));
});
test('only listed, verified Google emails are teachers', async () => {
  await assertSucceeds(setDoc(doc(tdb('teach'), 'clinics/AAAA22'), { teacherUid: 'teach', open: true }));
  await assertFails(setDoc(doc(tdb('x', 'kid@school.org'), 'clinics/BBBB22'), { teacherUid: 'x', open: true }));
  await assertFails(setDoc(doc(tdb('y', 'teach@school.org', false), 'clinics/CCCC22'), { teacherUid: 'y', open: true }));
  await assertFails(setDoc(doc(db('z'), 'clinics/DDDD22'), { teacherUid: 'z', open: true }));
});
test('teacher list: only the admin adds and removes teachers', async () => {
  const boss = tdb('boss'), t = tdb('teach'), kid = tdb('x', 'kid@school.org');
  await assertSucceeds(getDoc(doc(t, 'teacherEmails/teach@school.org')));
  await assertFails(getDoc(doc(kid, 'teacherEmails/teach@school.org')));
  await assertFails(setDoc(doc(kid, 'teacherEmails/kid@school.org'), { at: 1 }));
  await assertFails(setDoc(doc(t, 'teacherEmails/new@school.org'), { addedBy: 'teach@school.org', at: 1 }));
  await assertFails(deleteDoc(doc(t, 'teacherEmails/t2@school.org')));
  // The admin can do it before being on the list, then adds themselves.
  await assertSucceeds(setDoc(doc(boss, 'teacherEmails/boss@school.org'), { addedBy: 'boss@school.org', at: 1 }));
  await assertSucceeds(setDoc(doc(boss, 'teacherEmails/new@school.org'), { addedBy: 'boss@school.org', at: 1 }));
  await assertSucceeds(getDocs(collection(boss, 'teacherEmails')));
  await assertSucceeds(deleteDoc(doc(boss, 'teacherEmails/t2@school.org')));
  await assertFails(deleteDoc(doc(boss, 'teacherEmails/boss@school.org')));
  await assertFails(setDoc(doc(tdb('b2', 'boss@school.org', false), 'teacherEmails/z@school.org'), { at: 1 }));
});
test('the admin manages every class, record and clinic', async () => {
  await saved(); await inMyClass('teach', 'AB12CD', false); await setup();
  const boss = tdb('boss');
  await assertSucceeds(getDocs(collection(boss, 'progress')));
  await assertSucceeds(getDocs(collection(boss, 'progress/a/work')));
  await assertSucceeds(getDocs(collection(boss, 'classrooms')));
  await assertSucceeds(getDocs(collection(boss, 'classrooms/AB12CD/members')));
  await assertSucceeds(setDoc(doc(boss, 'classrooms/AB12CD/assignments/x'), task));
  await assertSucceeds(updateDoc(doc(boss, 'classrooms/AB12CD'), { open: false }));
  await assertSucceeds(updateDoc(doc(boss, 'classrooms/AB12CD'), { coTeachers: ['helper@school.org'], teacherEmail: 'boss@school.org' }));
  await assertFails(updateDoc(doc(boss, 'classrooms/AB12CD'), { teacherUid: 'boss' }));
  await assertSucceeds(getDocs(collection(boss, 'clinics')));
  await assertSucceeds(getDoc(doc(boss, V)));
  await assertFails(getDocs(collection(tdb('teach'), 'progress')));
  await assertFails(getDocs(collection(tdb('teach'), 'classrooms')));
  await assertFails(setDoc(doc(boss, 'progress/a'), P('a', { xp: 999 })));
  await assertSucceeds(deleteDoc(doc(boss, 'classrooms/AB12CD/members/a')));
  await assertSucceeds(deleteDoc(doc(boss, 'progress/a/work/w1')));
  await assertSucceeds(deleteDoc(doc(boss, 'progress/a')));
  await assertSucceeds(deleteDoc(doc(boss, 'classrooms/AB12CD')));
  await assertSucceeds(deleteDoc(doc(boss, 'clinics/K7QM22')));
});
// 'helper' is not on the teacher list.
const helper = () => tdb('helper');
const addCo = (l = ['helper@school.org']) => updateDoc(doc(tdb('teach'), 'classrooms/AB12CD'), { coTeachers: l, teacherEmail: 'teach@school.org' });
test('a co-teacher gets that one class, and no more', async () => {
  await saved(); await inMyClass('teach', 'AB12CD', false);
  await setDoc(doc(tdb('teach'), 'classrooms/EF34GH'), room('teach'));
  const h = helper();
  await assertFails(getDocs(collection(h, 'classrooms/AB12CD/members')));
  await assertSucceeds(addCo());
  await assertSucceeds(getDocs(query(collection(h, 'classrooms'), where('coTeachers', 'array-contains', 'helper@school.org'))));
  await assertSucceeds(getDocs(collection(h, 'classrooms/AB12CD/members')));
  await assertSucceeds(setDoc(doc(h, 'classrooms/AB12CD/assignments/x'), task));
  await assertSucceeds(getDocs(collection(h, 'classrooms/AB12CD/assignments')));
  await assertSucceeds(setDoc(doc(h, 'teacherStudents/helper/students/a'), { code: 'AB12CD' }));
  await assertSucceeds(getDoc(doc(h, 'progress/a')));
  await assertSucceeds(getDocs(query(collection(h, 'progress/a/work'), where('at', '>=', 0))));
  await assertSucceeds(updateDoc(doc(h, 'classrooms/AB12CD'), { open: false }));
  // Not theirs: the other class, the class itself, its co-teachers, deleting a record, making classes, teachers.
  await assertFails(getDocs(collection(h, 'classrooms/EF34GH/members')));
  await assertFails(updateDoc(doc(h, 'classrooms/AB12CD'), { name: 'Mine now' }));
  await assertFails(updateDoc(doc(h, 'classrooms/AB12CD'), { coTeachers: ['helper@school.org', 'pal@x.org'] }));
  await assertFails(deleteDoc(doc(h, 'classrooms/AB12CD')));
  await assertFails(deleteDoc(doc(h, 'progress/a/work/w1')));
  await assertFails(deleteDoc(doc(h, 'progress/a')));
  await assertFails(setDoc(doc(h, 'classrooms/ZZ99ZZ'), room('helper')));
  await assertFails(setDoc(doc(h, 'teacherEmails/pal@school.org'), { at: 1 }));
  await assertSucceeds(updateDoc(doc(tdb('teach'), 'classrooms/AB12CD'), { coTeachers: [] }));
  await assertFails(getDoc(doc(h, 'progress/a')));
  await assertFails(getDocs(collection(h, 'classrooms/AB12CD/members')));
});
test('only the owner names co-teachers, and removing the owner ends their access', async () => {
  await inMyClass();
  await assertFails(updateDoc(doc(tdb('t2'), 'classrooms/AB12CD'), { coTeachers: ['t2@school.org'] }));
  await assertFails(updateDoc(doc(tdb('teach'), 'classrooms/AB12CD'), { coTeachers: ['helper@school.org'], teacherEmail: 't2@school.org' }));
  await addCo();
  await assertSucceeds(getDocs(collection(helper(), 'classrooms/AB12CD/members')));
  await assertSucceeds(deleteDoc(doc(tdb('boss'), 'teacherEmails/teach@school.org')));
  await assertFails(getDocs(collection(helper(), 'classrooms/AB12CD/members')));
  await assertFails(getDocs(collection(tdb('teach'), 'classrooms/AB12CD/members')));
});
test('a teacher lists only their own clinics', async () => {
  await setDoc(doc(tdb('teach'), 'clinics/AAAA22'), { teacherUid: 'teach', open: true });
  await assertSucceeds(getDocs(query(collection(tdb('teach'), 'clinics'), where('teacherUid', '==', 'teach'))));
  await assertFails(getDocs(query(collection(tdb('t2'), 'clinics'), where('teacherUid', '==', 'teach'))));
  await assertFails(getDocs(collection(tdb('teach'), 'clinics')));
});
test('student cannot create a clinic', async () => {
  await assertFails(setDoc(doc(db('s'), 'clinics/ABCD22'), { teacherUid: 's', open: true }));
});
test('non-member cannot read visits; member can', async () => {
  await setup();
  await assertFails(getDoc(doc(db('s'), V)));
  await join('s', 'frontdesk');
  await assertSucceeds(getDoc(doc(db('s'), V)));
});
test('cannot join a closed clinic or with a bad role', async () => {
  const t = await setup();
  await assertFails(setDoc(doc(db('s'), 'clinics/K7QM22/members/s'), { num: '1', role: 'provider', at: 1, email: 's@students.school.org' }));
  await updateDoc(doc(t, 'clinics/K7QM22'), { open: false });
  await assertFails(setDoc(doc(db('s'), 'clinics/K7QM22/members/s'), { num: '1', role: 'any', at: 1, email: 's@students.school.org' }));
});
test('any verified Google account with the code can join, with its own email', async () => {
  await setup();
  const m = { num: 'Ana Ruiz', role: 'frontdesk', at: 1 };
  await assertFails(setDoc(doc(anon('a'), 'clinics/K7QM22/members/a'), { ...m, email: 'a@students.school.org' }));
  await assertSucceeds(setDoc(doc(env.authenticatedContext('g', { email: 'g@gmail.com', email_verified: true }).firestore(), 'clinics/K7QM22/members/g'), { ...m, email: 'g@gmail.com' }));
  await assertFails(setDoc(doc(env.authenticatedContext('u', { email: 'u@students.school.org', email_verified: false }).firestore(), 'clinics/K7QM22/members/u'), { ...m, email: 'u@students.school.org' }));
  await assertFails(setDoc(doc(db('s'), 'clinics/K7QM22/members/s'), { ...m, email: 'other@students.school.org' }));
  await assertSucceeds(setDoc(doc(db('s'), 'clinics/K7QM22/members/s'), { ...m, email: 's@students.school.org' }));
});
test('nobody can list open clinics or test codes, except a teacher checking a new code', async () => {
  const t = await setup();
  await setDoc(doc(t, 'clinics/SHUT22'), { teacherUid: 'teach', open: false });
  await assertFails(getDocs(query(collection(db('s'), 'clinics'), where('open', '==', true))));
  await assertFails(getDocs(query(collection(tdb('t2'), 'clinics'), where('open', '==', true))));
  await assertFails(getDoc(doc(db('s'), 'clinics/K7QM22'))); await assertFails(getDoc(doc(db('s'), 'clinics/NONE22'))); await assertSucceeds(getDoc(doc(t, 'clinics/NONE22')));
  await assertFails(setDoc(doc(db('s'), 'clinics/NONE22/members/s'), { num: '1', role: 'any', at: 1, email: 's@students.school.org' }));
  await assertFails(setDoc(doc(t, 'clinics/ABCD'), { teacherUid: 'teach', open: true }));
  await assertFails(getDocs(collection(db('s'), 'clinics')));
  await assertFails(getDocs(query(collection(anon('a'), 'clinics'), where('open', '==', true))));
});
test('a student can come back to a joined clinic, also after it closes to new students', async () => {
  const t = await setup(); const s = db('s'), J = 'joined/s/clinics/K7QM22', m = { num: '101', at: 2, email: 's@students.school.org' };
  await assertFails(setDoc(doc(s, J), { at: 1 }));
  await join('s', 'rooming');
  await assertSucceeds(setDoc(doc(s, J), { at: 1 })); await assertFails(setDoc(doc(s, J), { at: 1, x: 1 }));
  await assertSucceeds(getDocs(collection(s, 'joined/s/clinics')));
  await assertFails(getDocs(collection(db('b'), 'joined/s/clinics'))); await assertFails(setDoc(doc(db('b'), J), { at: 1 }));
  await updateDoc(doc(t, 'clinics/K7QM22'), { open: false });
  await assertSucceeds(getDoc(doc(s, 'clinics/K7QM22'))); await assertSucceeds(setDoc(doc(s, 'clinics/K7QM22/members/s'), { ...m, role: 'checkout' }));
  await assertFails(setDoc(doc(db('b'), 'clinics/K7QM22/members/b'), { ...m, role: 'any', email: 'b@students.school.org' }));
  await deleteDoc(doc(t, 'clinics/K7QM22/members/s')); await deleteDoc(doc(t, 'clinics/K7QM22'));
  await assertFails(getDoc(doc(s, 'clinics/K7QM22'))); await assertSucceeds(deleteDoc(doc(s, J)));
});
test('full student flow with role checks', async () => {
  const t = await setup();
  await join('fd', 'frontdesk', '101'); await join('rm', 'rooming', '102'); await join('ma', 'orders', '103'); await join('co', 'checkout', '104');
  const fd = db('fd'), rm = db('rm');
  // wrong role cannot claim
  await assertFails(updateDoc(doc(rm, V), { heldBy: 'rm', heldNum: '102' }));
  // cannot claim with someone else's number
  await assertFails(updateDoc(doc(fd, V), { heldBy: 'fd', heldNum: '999' }));
  await assertSucceeds(updateDoc(doc(fd, V), { heldBy: 'fd', heldNum: '101' }));
  // second student cannot steal
  await join('fd2', 'frontdesk', '105');
  await assertFails(updateDoc(doc(db('fd2'), V), { heldBy: 'fd2', heldNum: '105' }));
  // save own section
  await assertSucceeds(updateDoc(doc(fd, V), { checkin: { by: 'fd', copay: 25 }, updatedAt: 1 }));
  // cannot write another section
  await assertFails(updateDoc(doc(fd, V), { rooming: { by: 'fd' } }));
  // cannot skip ahead two stages
  await assertFails(updateDoc(doc(fd, V), { stage: 'roomed', heldBy: null, heldNum: null }));
  await assertSucceeds(updateDoc(doc(fd, V), { stage: 'arrived', stageAt: 2, heldBy: null, heldNum: null, checkin: { by: 'fd', copay: 25, done: true } }));
  // front desk cannot edit check-in after handing on
  await assertFails(updateDoc(doc(fd, V), { checkin: { by: 'fd', copay: 0 } }));
  // rooming
  await assertSucceeds(updateDoc(doc(rm, V), { heldBy: 'rm', heldNum: '102' }));
  await assertSucceeds(updateDoc(doc(rm, V), { stage: 'roomed', heldBy: null, heldNum: null, rooming: { by: 'rm', pulse: 72 } }));
  // provider stage: students cannot take it or write provider
  await join('any', 'any', '106');
  await assertFails(updateDoc(doc(db('any'), V), { heldBy: 'any', heldNum: '106' }));
  await assertFails(updateDoc(doc(rm, V), { provider: { by: 'rm' } }));
  // teacher writes provider and sends to orders
  await assertSucceeds(updateDoc(doc(t, V), { stage: 'orders', provider: { by: 'teach', orders: ['Rapid strep'] } }));
  // orders MA
  const ma = db('ma');
  await assertSucceeds(updateDoc(doc(ma, V), { heldBy: 'ma', heldNum: '103' }));
  await assertFails(updateDoc(doc(ma, V), { provider: { by: 'ma', orders: [] } }));
  await assertSucceeds(updateDoc(doc(ma, V), { stage: 'checkout', heldBy: null, heldNum: null, orderwork: { by: 'ma' } }));
  // checkout
  const co = db('co');
  await assertSucceeds(updateDoc(doc(co, V), { heldBy: 'co', heldNum: '104' }));
  await assertSucceeds(updateDoc(doc(co, V), { heldBy: null, heldNum: null }));
  await assertSucceeds(updateDoc(doc(db('any'), V), { heldBy: 'any', heldNum: '106' }));
  await assertSucceeds(updateDoc(doc(db('any'), V), { stage: 'done', heldBy: null, heldNum: null, checkout: { by: 'any' } }));
  // done: nobody can claim
  await assertFails(updateDoc(doc(db('any'), V), { heldBy: 'any', heldNum: '106' }));
  // teacher can move back
  await assertSucceeds(updateDoc(doc(t, V), { stage: 'checkout' }));
});
test('students cannot create or delete visits', async () => {
  await setup(); await join('s', 'any');
  await assertFails(setDoc(doc(db('s'), 'clinics/K7QM22/visits/v2'), { stage: 'scheduled', heldBy: null }));
  await assertFails(deleteDoc(doc(db('s'), V)));
});
test('other teacher cannot change this clinic', async () => {
  await setup();
  await assertFails(updateDoc(doc(tdb('t2'), V), { stage: 'done' }));
});
test('section by must be the writer', async () => {
  await setup(); await join('s', 'any', '1');
  await updateDoc(doc(db('s'), V), { heldBy: 's', heldNum: '1' });
  await assertFails(updateDoc(doc(db('s'), V), { checkin: { by: 'someoneelse' } }));
});
test('own student records still work', async () => {
  await assertSucceeds(setDoc(doc(db('a'), 'students/a/records/sim'), { data: 'x' }));
  await assertFails(getDoc(doc(db('b'), 'students/a/records/sim')));
});

// ---------- patient actors ----------
const PZ = 'clinics/K7QM22/personas/p1';
async function persona(extra = {}) {
  const t = tdb('teach');
  await setDoc(doc(t, PZ), { owner: 'teach', persona: { cc: 'x' }, claimedBy: null, claimedNum: null, ready: false, sent: false, ...extra });
  return t;
}
test('only seniors can see and take free characters', async () => {
  await setup(); await persona();
  await join('jr', 'frontdesk', '101'); await join('sr', 'patient', '201'); await join('sr2', 'patient', '202');
  await assertFails(getDoc(doc(db('jr'), PZ)));
  await assertSucceeds(getDoc(doc(db('sr'), PZ)));
  await assertFails(updateDoc(doc(db('sr'), PZ), { claimedBy: 'sr', claimedNum: '999' }));
  await assertSucceeds(updateDoc(doc(db('sr'), PZ), { claimedBy: 'sr', claimedNum: '201' }));
  // now hidden from the other senior and cannot be stolen
  await assertFails(getDoc(doc(db('sr2'), PZ)));
  await assertFails(updateDoc(doc(db('sr2'), PZ), { claimedBy: 'sr2', claimedNum: '202' }));
  // ready, then give back
  await assertSucceeds(updateDoc(doc(db('sr'), PZ), { ready: true }));
  await assertFails(updateDoc(doc(db('sr'), PZ), { persona: { cc: 'changed' } }));
  await assertFails(updateDoc(doc(db('sr'), PZ), { sent: true }));
  await assertSucceeds(updateDoc(doc(db('sr'), PZ), { claimedBy: null, claimedNum: null, ready: false }));
});
test('a senior can create their own character, a junior cannot', async () => {
  await setup(); await join('jr', 'any', '101'); await join('sr', 'patient', '201');
  const mk = (u, n) => setDoc(doc(db(u), 'clinics/K7QM22/personas/' + u), { owner: u, persona: {}, claimedBy: u, claimedNum: n, ready: false, sent: false });
  await assertFails(mk('jr', '101'));
  await assertSucceeds(mk('sr', '201'));
  await assertFails(setDoc(doc(db('sr'), 'clinics/K7QM22/personas/x'), { owner: 'sr', persona: {}, claimedBy: 'sr', claimedNum: '201', ready: false, sent: true }));
  await assertSucceeds(deleteDoc(doc(db('sr'), 'clinics/K7QM22/personas/sr')));
});
test('seniors cannot work charts', async () => {
  await setup(); await join('sr', 'patient', '201');
  await assertFails(updateDoc(doc(db('sr'), V), { heldBy: 'sr', heldNum: '201' }));
  await assertFails(setDoc(doc(db('sr'), 'clinics/K7QM22/visits/v9'), { stage: 'scheduled', heldBy: null }));
});
test('the senior playing a patient can only mark what they heard', async () => {
  const t = await setup(); await updateDoc(doc(t, V), { actorUid: 'sr' });
  await join('sr', 'patient', '201'); await join('sr2', 'patient', '202');
  await assertSucceeds(updateDoc(doc(db('sr'), V), { heard: { scheduled: ['id'] } }));
  await assertFails(updateDoc(doc(db('sr'), V), { stage: 'arrived' }));
  await assertFails(updateDoc(doc(db('sr2'), V), { heard: { scheduled: ['id', 'chg'] } }));
});

const P = (uid, extra = {}) => ({ name: 'Ana', email: uid + '@students.school.org', xp: 10, game: '{}', updatedAt: 1, ...extra });
const W = (extra = {}) => ({ at: 1, what: 'Vital signs', mode: 'shift', done: true, secs: 60, away: 0, groups: [{ l: 'Pulse', ok: 5, n: 5, p: true }], missed: [], ...extra });
test('progress: students save and read only their own', async () => {
  await assertSucceeds(getDoc(doc(db('a'), 'progress/a')));
  await assertSucceeds(setDoc(doc(db('a'), 'progress/a'), P('a')));
  await assertSucceeds(setDoc(doc(db('a'), 'progress/a/work/w1'), W()));
  await assertSucceeds(setDoc(doc(db('a'), 'progress/a/work/w1'), W({ secs: 90 })));
  await assertFails(getDoc(doc(db('b'), 'progress/a')));
  await assertFails(getDocs(collection(db('b'), 'progress')));
  await assertFails(getDocs(collection(db('b'), 'progress/a/work')));
  await assertFails(setDoc(doc(db('b'), 'progress/a'), P('a')));
  await assertFails(setDoc(doc(db('b'), 'progress/a/work/w2'), W()));
  await assertFails(deleteDoc(doc(db('a'), 'progress/a/work/w1')));
});
test('progress: any verified Google account, with its own email and known fields', async () => {
  await assertFails(setDoc(doc(anon('x'), 'progress/x'), P('x')));
  const g = tdb('g', 'kid@gmail.com');
  await assertSucceeds(setDoc(doc(g, 'progress/g'), P('g', { email: 'kid@gmail.com' })));
  await assertSucceeds(setDoc(doc(g, 'progress/g/work/w1'), W())); await assertSucceeds(getDocs(collection(g, 'progress/g/work')));
  await setDoc(doc(db('a'), 'progress/a'), P('a'));
  await assertFails(getDoc(doc(g, 'progress/a'))); await assertFails(getDocs(collection(g, 'progress'))); await assertFails(setDoc(doc(g, 'progress/a'), P('a', { email: 'kid@gmail.com' })));
  await assertFails(getDocs(query(collection(g, 'clinics'), where('open', '==', true))));
  await assertFails(getDocs(collection(g, 'schoolDomains'))); await assertFails(getDocs(collection(db('a'), 'schoolDomains'))); await assertSucceeds(getDocs(collection(tdb('teach'), 'schoolDomains')));
  await assertFails(setDoc(doc(tdb('teach'), 'schoolDomains/gmail.com'), { at: 1 }));
  await assertFails(setDoc(doc(tdb('u', 'u@school.org', false), 'progress/u'), P('u', { email: 'u@school.org' })));
  await assertFails(setDoc(doc(db('a'), 'progress/a'), P('a', { email: 'other@students.school.org' })));
  await assertFails(setDoc(doc(db('a'), 'progress/a'), P('a', { dob: '1/1/2009' })));
  await assertFails(setDoc(doc(db('a'), 'progress/a/work/w1'), W({ mode: 'graded' })));
});
// A class of the teacher 'uid' with student 'a' in it, and the entry that links the two.
async function inMyClass(uid = 'teach', code = 'AB12CD', link = true) {
  await setDoc(doc(tdb(uid), 'classrooms/' + code), room(uid));
  await setDoc(doc(db('a'), `classrooms/${code}/members/a`), me('a'));
  if (link) await setDoc(doc(tdb(uid), `teacherStudents/${uid}/students/a`), { code });
}
const saved = async () => { await setDoc(doc(db('a'), 'progress/a'), P('a')); await setDoc(doc(db('a'), 'progress/a/work/w1'), W()); };
test('progress: a teacher reads and deletes only students in their own class, and does not edit', async () => {
  await saved(); await inMyClass();
  await assertSucceeds(getDoc(doc(tdb('teach'), 'progress/a')));
  await assertSucceeds(getDocs(collection(tdb('teach'), 'progress/a/work')));
  await assertSucceeds(getDocs(query(collection(tdb('teach'), 'progress/a/work'), where('at', '>=', 0))));
  await assertFails(getDocs(collection(tdb('teach'), 'progress')));
  await assertFails(setDoc(doc(tdb('teach'), 'progress/a'), P('a', { xp: 999 })));
  await assertSucceeds(deleteDoc(doc(tdb('teach'), 'progress/a/work/w1')));
  await assertSucceeds(deleteDoc(doc(tdb('teach'), 'progress/a')));
});
test('progress: a teacher cannot see a student who did not join their class', async () => {
  await saved();
  const t = tdb('teach'), t2 = tdb('t2');
  await assertFails(getDoc(doc(t, 'progress/a')));
  await assertFails(getDocs(collection(t, 'progress')));
  await assertFails(getDocs(collection(t, 'progress/a/work')));
  await assertFails(deleteDoc(doc(t, 'progress/a')));
  await inMyClass();
  // Another teacher, even with a made-up link entry, gets nothing.
  await assertFails(getDoc(doc(t2, 'progress/a')));
  await assertFails(getDocs(collection(t2, 'progress/a/work')));
  await assertFails(deleteDoc(doc(t2, 'progress/a/work/w1')));
  await assertFails(setDoc(doc(t2, 'teacherStudents/t2/students/a'), { code: 'AB12CD' }));
  await assertFails(setDoc(doc(t2, 'teacherStudents/teach/students/a'), { code: 'AB12CD' }));
  await setDoc(doc(t2, 'classrooms/ZZ99ZZ'), room('t2'));
  await assertFails(setDoc(doc(t2, 'teacherStudents/t2/students/a'), { code: 'ZZ99ZZ' }));
  await assertFails(getDoc(doc(t2, 'progress/a')));
});
test('progress: access ends when the student leaves, and students cannot make links', async () => {
  await saved(); await inMyClass();
  await assertFails(setDoc(doc(db('a'), 'teacherStudents/teach/students/a'), { code: 'AB12CD' }));
  await assertFails(setDoc(doc(db('b'), 'teacherStudents/b/students/a'), { code: 'AB12CD' }));
  await deleteDoc(doc(db('a'), 'classrooms/AB12CD/members/a'));
  await assertFails(getDoc(doc(tdb('teach'), 'progress/a')));
  await assertFails(getDocs(collection(tdb('teach'), 'progress/a/work')));
  // Still in a second class of the same teacher: the teacher points the entry at it.
  await inMyClass('teach', 'EF34GH');
  await assertSucceeds(getDoc(doc(tdb('teach'), 'progress/a')));
});

// ---------- Class assignments ----------
const R = 'classrooms/AB12CD';
const room = (uid, extra = {}) => ({ teacherUid: uid, teacherName: 'T', name: 'Period 2', open: true, at: 1, ...extra });
const task = { title: 'Vital signs', match: 'Vital signs', exact: true, go: '#go=vital', due: '2027-01-15', at: 1 };
const me = uid => ({ name: uid, email: uid + '@students.school.org', at: 1 });
async function klass() { const t = tdb('teach'); await setDoc(doc(t, R), room('teach')); await setDoc(doc(t, R + '/assignments/a1'), task); return t; }

test('only a teacher makes a class, and only as themselves', async () => {
  await assertSucceeds(setDoc(doc(tdb('teach'), R), room('teach')));
  await assertFails(setDoc(doc(db('s'), 'classrooms/ZZ99ZZ'), room('s')));
  await assertFails(setDoc(doc(tdb('teach'), 'classrooms/ZZ99ZZ'), room('t2')));
  await assertFails(setDoc(doc(tdb('teach'), 'classrooms/short'), room('teach')));
});
test('a class belongs to its teacher', async () => {
  await klass();
  await assertSucceeds(getDocs(query(collection(tdb('teach'), 'classrooms'), where('teacherUid', '==', 'teach'))));
  await assertFails(getDocs(query(collection(tdb('t2'), 'classrooms'), where('teacherUid', '==', 'teach'))));
  await assertFails(getDocs(collection(db('s'), 'classrooms')));
  await assertFails(updateDoc(doc(tdb('t2'), R), { open: false }));
  await assertFails(deleteDoc(doc(tdb('t2'), R)));
  await assertFails(setDoc(doc(tdb('t2'), R + '/assignments/x'), task));
  await assertFails(getDocs(collection(tdb('t2'), R + '/assignments')));
  await assertFails(getDocs(collection(tdb('t2'), R + '/members')));
});
test('students see assignments only after joining, and only their own entry', async () => {
  await klass();
  await assertSucceeds(getDoc(doc(db('s'), R)));
  await assertSucceeds(getDoc(doc(db('s'), R + '/members/s')));
  await assertFails(getDocs(collection(db('s'), R + '/assignments')));
  await assertFails(setDoc(doc(db('s'), 'myClasses/s/classrooms/AB12CD'), { at: 1 }));
  await assertFails(setDoc(doc(db('s'), R + '/members/other'), me('other')));
  await assertFails(setDoc(doc(db('s'), R + '/members/s'), { ...me('s'), email: 'x@y.z' }));
  await assertFails(setDoc(doc(anon('q'), R + '/members/q'), me('q')));
  await assertSucceeds(setDoc(doc(db('s'), R + '/members/s'), me('s')));
  await assertSucceeds(setDoc(doc(db('s'), 'myClasses/s/classrooms/AB12CD'), { at: 1 }));
  await assertSucceeds(getDocs(collection(db('s'), R + '/assignments')));
  await assertSucceeds(getDocs(collection(db('s'), 'myClasses/s/classrooms')));
  await assertFails(getDocs(collection(db('t'), 'myClasses/s/classrooms')));
  await assertFails(getDocs(collection(db('s'), R + '/members')));
  await assertFails(setDoc(doc(db('s'), R + '/assignments/a2'), task));
  await assertFails(deleteDoc(doc(db('s'), R + '/assignments/a1')));
});
test('closing a class stops new students; removed students lose access', async () => {
  const t = await klass();
  await assertSucceeds(setDoc(doc(db('s'), R + '/members/s'), me('s')));
  await assertSucceeds(updateDoc(doc(t, R), { open: false }));
  await assertFails(setDoc(doc(db('n'), R + '/members/n'), me('n')));
  await assertSucceeds(getDocs(collection(t, R + '/members')));
  await assertSucceeds(deleteDoc(doc(t, R + '/members/s')));
  await assertFails(getDocs(collection(db('s'), R + '/assignments')));
  await assertFails(setDoc(doc(db('s'), R + '/members/s'), me('s')));
});
test('assignment fields are checked, and a teacher can delete the whole class', async () => {
  const t = await klass();
  await assertFails(setDoc(doc(t, R + '/assignments/a2'), { ...task, due: 'Friday' }));
  await assertFails(setDoc(doc(t, R + '/assignments/a2'), { ...task, extra: 1 }));
  await assertSucceeds(deleteDoc(doc(t, R + '/assignments/a1')));
  await assertSucceeds(deleteDoc(doc(t, R)));
});
