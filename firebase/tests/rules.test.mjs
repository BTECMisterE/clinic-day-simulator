import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, setDoc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import test, { before, after, beforeEach } from 'node:test';

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-clinic', firestore: { host: '127.0.0.1', port: 8085, rules: readFileSync(process.env.RULES || new URL('../firestore.rules', import.meta.url), 'utf8') } });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const d = c.firestore();
    await setDoc(doc(d, 'config/teacher'), { pin: '4321' });
  });
});
const db = uid => env.authenticatedContext(uid).firestore();
const V = 'clinics/K7QM/visits/v1';
async function setup(stage = 'scheduled', extra = {}) {
  const t = db('teach');
  await setDoc(doc(t, 'teachers/teach'), { pin: '4321', at: 1 });
  await setDoc(doc(t, 'clinics/K7QM'), { teacherUid: 'teach', open: true });
  await setDoc(doc(t, V), { stage, heldBy: null, heldNum: null, caseId: 'c1', ...extra });
  return t;
}
async function join(uid, role, num = '101') { await setDoc(doc(db(uid), `clinics/K7QM/members/${uid}`), { num, role, at: 1 }); }

test('config is unreadable', async () => {
  await assertFails(getDoc(doc(db('a'), 'config/teacher')));
});
test('wrong PIN cannot become teacher', async () => {
  await assertFails(setDoc(doc(db('a'), 'teachers/a'), { pin: '0000', at: 1 }));
  await assertSucceeds(setDoc(doc(db('a'), 'teachers/a'), { pin: '4321', at: 1 }));
});
test('student cannot create a clinic', async () => {
  await assertFails(setDoc(doc(db('s'), 'clinics/ABCD'), { teacherUid: 's', open: true }));
});
test('non-member cannot read visits; member can', async () => {
  await setup();
  await assertFails(getDoc(doc(db('s'), V)));
  await join('s', 'frontdesk');
  await assertSucceeds(getDoc(doc(db('s'), V)));
});
test('cannot join a closed clinic or with a bad role', async () => {
  const t = await setup();
  await assertFails(setDoc(doc(db('s'), 'clinics/K7QM/members/s'), { num: '1', role: 'provider', at: 1 }));
  await updateDoc(doc(t, 'clinics/K7QM'), { open: false });
  await assertFails(setDoc(doc(db('s'), 'clinics/K7QM/members/s'), { num: '1', role: 'any', at: 1 }));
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
  await assertFails(setDoc(doc(db('s'), 'clinics/K7QM/visits/v2'), { stage: 'scheduled', heldBy: null }));
  await assertFails(deleteDoc(doc(db('s'), V)));
});
test('other teacher cannot change this clinic', async () => {
  await setup();
  await setDoc(doc(db('t2'), 'teachers/t2'), { pin: '4321', at: 1 });
  await assertFails(updateDoc(doc(db('t2'), V), { stage: 'done' }));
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
