// Things that break into a task: a phone call, a patient who faints, a walk-in with chest pain, and a charting mistake
// that comes back.
// index.html plans them (t.plan) and passes in what this file needs (see "Interruptions and emergencies" there).
// An event is a short run of decisions. The first answer to each one counts, and the student sees why right away.
// Sources: AMCA CMAC Study Guide 1.12 (telephone), 3.03.5 (fainting: needle out, call for help, follow the facility's
// guidelines) and 4.01.2; Hartman pp. 20-21 (incident reports), 78 (chest pain) and 80-81 (fainting). Mistakes: AMCA guide section 1
// (admit mistakes); Hartman p. 162 (correct an electronic record by adding a new entry).
window.EVENTS = function (E) {
'use strict';
var esc = E.esc, $ = E.$;
// step: [what happens, [[choice, why], ...], graded step, AMCA category]. The first choice is the best one.
// {p} is the patient the student was already helping.
var LIST = {
  phone: { t: 'The phone rings', g: 'E2', steps: [
    ['You are in the middle of helping {p}. The phone at your station rings a second time.', [
      ['Tell {p} “Excuse me for one moment,” then answer and say who you are', 'Answer by the third ring, and give your patient the courtesy of a word first.'],
      ['Let it ring until you are done with {p}', 'Calls should be answered by the third ring. It could be an emergency.'],
      ['Pick up, say “Please hold,” and set the phone down', 'Never put a caller on hold before you hear why they are calling and ask permission.']], 'Excused yourself and answered the phone by the third ring', '4.01'],
    ['“Hi, it’s Reggie. I need to move my visit on Thursday.” {p} is waiting for you.', [
      ['Ask Reggie if you may transfer the call to the receptionist, who can move the visit', 'You are busy with a patient, and the receptionist handles the schedule. Always ask before you transfer or hold.'],
      ['Open the schedule and find Reggie a new time now', 'This leaves your patient waiting for a call the receptionist can take.'],
      ['Ask Reggie to read you their date of birth and symptoms while you put the call on speaker', 'Your patient can hear another patient’s private information.']], 'Handed the scheduling call to the receptionist, with the caller’s permission', '4.01'],
    ['The call is transferred. You turn back to {p}.', [
      ['Thank {p} for waiting, clean your hands, and pick up at the step where you stopped', 'Phones carry germs. Checking where you stopped keeps you from skipping a step.'],
      ['Go straight back to work, since you only touched a phone', 'Phones carry germs. Clean your hands before you touch the patient again.'],
      ['Fill in the rest from memory to catch up', 'Interruptions are when steps get skipped. Chart only what you did and saw.']], 'Cleaned your hands and picked up where you stopped', '3.01']],
    end: 'You are back with {p}.' },
  faint: { t: 'The patient looks faint', g: 'E0', clock: 1, steps: [
    ['{p} has gone pale and is sweating. “I feel hot. Everything is going gray.” The needle is still in the arm.', [
      ['Release the tourniquet, take the needle out, turn on its safety device and press gauze on the site', 'Get the needle out first. A patient who faints with a needle in the arm can be badly hurt.'],
      ['Fill the last tube quickly, then help', 'Stop the draw. A blood sample can wait.'],
      ['Tell them to look away and take deep breaths while you finish', 'They are already close to fainting. Stop the draw.']], 'Stopped the draw and removed the needle first', '3.03'],
    ['The needle is out. {p} starts to slide down in the chair.', [
      ['Call out for help and stay, holding them so they do not fall', 'Never leave a patient who may faint. Call for help from where you are.'],
      ['Run to find Dr. Patel', 'They could fall while you are gone. Call out, or use the call button or phone.'],
      ['Help them stand and walk to the exam table', 'Standing makes fainting more likely, and you could both fall.']], 'Called for help without leaving the patient', '3.03'],
    ['Sam hurries in. {p} has passed out.', [
      ['Lower them onto their back, loosen tight clothing, raise the legs and check that they are breathing', 'Lying flat with the legs raised 8 to 12 inches brings blood back to the brain. If they could be injured, leave them flat.'],
      ['Sit them up and give them sips of water', 'A person who is not fully awake can choke.'],
      ['Shake them and hold something with a strong smell under the nose', 'This can cause harm and wastes time. Position them and check breathing.']], 'Laid the patient flat, raised the legs and checked breathing', '4.05'],
    ['After a few seconds {p} wakes up. “What happened? I’m fine. I should go.”', [
      ['Keep them lying down for several minutes, have Dr. Patel see them, and help them up slowly', 'They can faint again if they get up too fast. Fainting can also be a sign of something serious.'],
      ['Let them go, since they say they are fine', 'They could faint again on the stairs or at the wheel.'],
      ['Finish the draw in the other arm while they are lying down', 'The provider decides whether to try again.']], 'Kept the patient lying down until the provider saw them', '4.05'],
    ['{p} is resting, and Dr. Patel has checked them. What do you write down?', [
      ['Chart the time, what happened, what you did and who you told. Fill out an incident report too', 'Both are needed. Stick to facts, and finish them while you still remember the details.'],
      ['Nothing, because nobody was hurt', 'A faint is an incident even when the patient feels fine.'],
      ['Write in the patient’s chart that you filed an incident report', 'Chart the event itself. An incident report is an internal form and is not mentioned in the chart.']], 'Charted the facts and filled out an incident report', '4.02']],
    end: '{p} is safe and resting. Later, Dr. Patel asks you to try the draw again with {p} lying down. Go on with your steps.' },
  chest: { t: 'A walk-in needs help', g: 'E0', clock: 1, steps: [
    ['You are helping {p}. A man without an appointment comes in, holding his chest. “It feels like someone is sitting on me. I can’t catch my breath.”', [
      ['Call out for Dr. Patel right away and go to him', 'Chest pain with trouble breathing is an emergency. The provider has to know now.'],
      ['Ask him to sign in and take a seat until you finish', 'Minutes matter. An emergency goes ahead of everyone in line.'],
      ['Ask him to rate the pain so you can decide if he can wait', 'Deciding how serious it is belongs to the provider. Get help first.']], 'Got the provider right away for a walk-in with chest pain', '4.01'],
    ['Dr. Patel calls back, “I’m coming. Get 911!” Sam looks up from the next desk.', [
      ['Ask Sam by name to call 911 and bring the AED while you stay with the man', 'Give one person a clear job. He should never be left alone.'],
      ['Go to the back office to call 911 yourself', 'That leaves him alone. Someone else can make the call.'],
      ['Tell him the hospital is close and he can drive there', 'He could collapse at the wheel. The ambulance crew can start care on the way.']], 'Sent a coworker to call 911 and stayed with the patient', '4.05'],
    ['Sam is on the phone with 911. The man is gray and sweating. “Am I going to be okay?”', [
      ['Help him into a comfortable position, loosen his collar and tell him you will not leave him', 'Rest lowers the work of the heart. Calm words help, but do not promise that he will be fine.'],
      ['Bring him water and an aspirin', 'Give nothing by mouth. An MA gives medicine only on the provider’s order.'],
      ['Walk him to exam room 3 for an EKG', 'Walking makes the heart work harder. Let the provider decide what comes next.']], 'Made him comfortable, gave nothing by mouth and reassured him', '4.05'],
    ['Dr. Patel kneels beside him. The ambulance is four minutes away.', [
      ['Keep watching his breathing and pulse, note the times, and be ready to start CPR if he stops breathing', 'His condition can change in seconds. The times go in the record.'],
      ['Go back to the desk, since the doctor is here now', 'Stay until the provider tells you that you are not needed.'],
      ['Tell him he is having a heart attack so he will hold still', 'That is a diagnosis, and it will frighten him.']], 'Kept watching his breathing and pulse and noted the times', '4.05'],
    ['The ambulance crew takes over. {p} is still at your window. “What was wrong with that man?”', [
      ['“I can’t share that, but he is being cared for. Thank you for waiting. Let’s pick up where we were.”', 'It is kind and it protects his privacy. Then you go back to the step where you stopped.'],
      ['“It looked like a heart attack. Scary, right?”', 'This shares another patient’s health information, and it is a guess.'],
      ['“That’s none of your business.”', 'The rule is right, but the words are not. You can protect privacy and still be kind.']], 'Protected the walk-in patient’s privacy', '2']],
    end: 'You are back with {p}.' }
};
// The mistake comes back. In 'wrong' a coworker finds it. In 'caught' the student noticed it first.
var FIX = [
  ['Dr. Patel says, “Thank you for telling me. {dr}” Now the records need to be fixed.', [
    ['Add a dated entry in each chart: mark the wrong one as an error, and enter the work in the right one', 'In an electronic record you correct a mistake by adding a new entry. Nothing is erased.'],
    ['Delete the entry from the wrong chart so it looks clean', 'A chart is a legal record. Erasing hides what happened.'],
    ['Fix the right chart now and leave the other one for later', 'The other patient could be treated from an entry that is not theirs.']], 'Corrected both charts without erasing anything', '4.02'],
  ['Both charts are corrected. Dr. Patel asks for an incident report.', [
    ['Write what happened, when, and what you did about it, using only facts', 'A mistake in care is an incident. The report is not a punishment. It helps the office prevent the next one.'],
    ['Write that Sam should have caught it sooner', 'A report does not blame anyone. State the facts.'],
    ['Skip it, since everything is fixed', 'Even a mistake that harmed nobody shows the office where the next one could happen.']], 'Filled out an incident report with only facts', '4.05'],
  ['How do you keep this from happening again?', [
    ['Ask every patient for their full name and date of birth, and match both to the chart before entering anything', 'Two identifiers, every time. A name alone is not enough.'],
    ['Open the first chart with the right name', 'That is how this happened. Two patients can share a name.'],
    ['Skip the questions only for patients you recognize', 'You can recognize a face and still open the wrong chart.']], 'Named the check that prevents it: name and date of birth', '4.02']];
LIST.wrong = { t: 'Sam found a problem', g: 'E1', end: 'The right chart now has the work, and the wrong chart shows a correction.', steps: [
  ['Sam stops you. “The chart for {p}, born {w}, shows {what} from today. That patient has not been here. And {p}, born {d}, is missing it.” You made that entry.', [
    ['Say “That was my mistake,” and tell Dr. Patel right away', 'Admitting a mistake quickly keeps both patients safe. The provider may already be using the wrong numbers.'],
    ['Quietly move it to the right chart before anyone else notices', 'Dr. Patel may already have used it. Hiding a mistake is worse than making one.'],
    ['Say the computer must have mixed them up', 'Take responsibility. Blaming the system delays the fix and is not honest.']], 'Admitted the mistake and told the provider right away', '1']].concat(FIX) };
LIST.caught = { t: 'You caught a mistake', g: 'E1', end: LIST.wrong.end, steps: [
  ['You see that this chart belongs to {p}, born {w}. The patient you are helping was born {d}. You already entered {what} here.', [
    ['Tell Dr. Patel right away, before anyone uses it', 'Catching it yourself and speaking up is exactly right. The provider has to know which chart was wrong.'],
    ['Move it to the right chart and say nothing, since you caught it in time', 'Someone may have already opened this chart. The provider has to know.'],
    ['Leave it and mention it at the end of the day', 'A wrong result can be used within minutes.']], 'Reported the mistake as soon as you saw it', '1']].concat(FIX) };
var box = document.createElement('div'); box.id = 'evt'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'evh'); document.body.appendChild(box);
var MIX = [[0, 1, 2], [1, 0, 2], [1, 2, 0], [0, 2, 1], [2, 0, 1], [2, 1, 0]];
var fill = function (x, e) { return x.replace(/\{(\w+)\}/g, function (_, k) { return (e.x || {})[k] || ''; }); };
function open(t) { return t && (t.evs || []).filter(function (e) { return !e.done; })[0]; }
function start(t, id, x) { (t.evs = t.evs || []).push({ id: id, x: x, a: [], at: Date.now(), s: Math.floor(Math.random() * 97) }); E.save(); paint(); }
// Shows the open event of the task on screen, or hides the box when there is none.
function paint(focus) {
  var t = E.T(), e = E.on() ? open(t) : null, w = $('vWork'), rv = $('vRev'); if (!e) { if (!box.hidden) { box.hidden = true; w.inert = rv.inert = false; } return; }
  var L = LIST[e.id], n = e.a.length, seen = e.ack || 0, i = Math.min(seen, L.steps.length - 1), over = seen >= L.steps.length, s = L.steps[i], ans = e.a[i], h = '<div class="evb"><p class="evk">' + (over ? 'Over' : 'Decision ' + (i + 1) + ' of ' + L.steps.length) + (L.clock ? '<span id="evc"></span>' : '') + '</p><h2 id="evh" tabindex="-1">' + esc(fill(L.t, e)) + '</h2>';
  if (over) { var k = e.a.filter(function (x) { return x === 0; }).length; h += '<p>' + esc(fill(L.end, e)) + '</p><p><b>' + k + ' of ' + L.steps.length + ' decisions right.</b> They count toward this task.</p><button type="button" data-ev="end">Back to work</button>'; }
  else {
    h += '<p class="evs">' + esc(fill(s[0], e)) + '</p>';
    if (n > i) h += '<p>You chose: ' + esc(fill(s[1][ans][0], e)) + '</p>' + E.fbox(ans === 0, '', ans === 0 ? '' : fill(s[1][0][0], e), fill(s[1][ans][1], e) + (ans === 0 ? '' : ' ' + fill(s[1][0][1], e))) + '<button type="button" data-ev="next">Next</button>';
    else h += '<h3>What do you do?</h3><div class="evo">' + MIX[(e.s + i * 5) % 6].map(function (j) { return '<button type="button" class="quiet" data-ev="' + j + '">' + esc(fill(s[1][j][0], e)) + '</button>'; }).join('') + '</div>';
  }
  box.innerHTML = h + '<button type="button" class="evx" data-ev="out">Save and exit</button></div>'; box.hidden = false; w.inert = rv.inert = true; tick(); if (focus !== false) (n > i && !over ? box.querySelector('.fb') : $('evh')).focus({ preventScroll: true }); box.scrollTop = 0;
}
box.addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-ev]'), e = open(E.T()); if (!b || !e) return; var v = b.dataset.ev, L = LIST[e.id];
  if (v === 'out') { E.out(); return; }
  if (v === 'end') { e.done = 1; E.save(); paint(); E.back(e); return; }
  if (v === 'next') { e.ack = (e.ack || 0) + 1; if (e.ack >= L.steps.length) e.took = Math.round((Date.now() - e.at) / 1000); }
  else if (e.a.length === (e.ack || 0)) e.a.push(+v);
  E.save(); paint();
});
// The clock adds pressure, but the time is not graded.
function tick() { var c = $('evc'), e = c && open(E.T()); if (!e) return; var s = e.took || Math.round((Date.now() - e.at) / 1000); c.textContent = 'Time since it started: ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
setInterval(tick, 500);
var css = document.createElement('style');
css.textContent = '#evt{position:fixed;inset:0;z-index:55;display:grid;place-items:center;padding:16px;overflow-y:auto;background:rgba(0,0,0,.6)}.evb{width:min(620px,100%);display:grid;gap:12px;padding:20px 22px;border-radius:14px;border-top:10px solid var(--red);background:var(--bg);color:var(--ink)}.evb>button{justify-self:start}.evb>.evx{justify-self:end;min-height:0;padding:4px 12px;font-size:14px;background:transparent;color:var(--ink);border-color:var(--line)}.evs{font-size:18px}.evk{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;font-size:14px;font-weight:600}.evo{display:grid;gap:8px}.evo button{text-align:left;font-weight:400}.evb .fb{margin:0}';
document.head.appendChild(css);
return { LIST: LIST, start: start, paint: paint, open: open,
  // Starts the planned event once the student is far enough into the task: n is how many things they have said or done.
  due: function (t, n, x) { if (t.plan && n >= (t.plan === 'phone' ? 5 : 3)) { var id = t.plan; t.plan = ''; setTimeout(function () { if (E.on() && E.T() === t) start(t, id, x); else t.plan = id; }, 900); } },
  checks: function (t) { var out = []; (t.evs || []).forEach(function (e) { var L = LIST[e.id]; L.steps.forEach(function (s, i) { out.push([L.g, s[2], fill(s[1][0][1], e), function () { return e.a[i] === 0; }, 0, undefined, s[3]]); }); }); return out; } };
};
