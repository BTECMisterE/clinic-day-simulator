// Patients who react. In rooming, each patient is anxious, hard of hearing or vague, and how the student words a
// question changes what the patient shares. index.html passes in what this file needs (see "Patients who react" there).
// Sources: AMCA CMAC Study Guide 1.05 (empathy), 1.07 (listening), 1.08 (questions); Hartman pp. 29-30 (hearing impairment).
// The first choice in every list is the best one. Choices are shuffled on screen.
window.PEOPLE = function (E) {
'use strict';
var esc = E.esc;
// Topics: k: [label, better wording ('' uses the usual question), [[poorer wording, what the patient says, why it is poorer]]]
var TOPICS = {
  cc: ['the reason for the visit', '', [['You’re here for the same thing as last time, right?', 'Um. I guess so.', 'This puts words in the patient’s mouth. An open question lets them tell you the real reason.'], ['Chief complaint?', 'I’m not here to complain.', 'That is chart language. Use plain words with patients.']]],
  hpi: ['how it started', 'When did it start, and what was going on at the time?', [['It just started, didn’t it?', 'Sort of, I guess.', 'A leading question tells the patient which answer you want.']]],
  prov: ['what changes the pain', 'What makes the pain better? What makes it worse?', [['Does moving make it worse?', 'Sometimes.', 'A yes or no question gets a short answer. Ask what makes it better or worse.']]],
  qual: ['what the pain feels like', '', [['Is it a sharp pain?', 'I don’t know. Kind of?', 'This hands the patient one word to agree with. Let them describe it.']]],
  rad: ['where the pain is', '', [['Does it radiate to another quadrant?', 'Does it do what?', 'Medical words can confuse patients. Ask where it hurts and whether it spreads.']]],
  pain: ['how bad the pain is', '', [['You don’t look like you’re in much pain. A two?', 'Sure. Two, I guess.', 'Pain is what the patient says it is. Ask for their number.']]],
  time: ['the pattern of the pain', '', [['Is it intermittent?', 'Inter-what?', 'Use plain words, such as “Does it come and go?”']]],
  med: ['medicines', '', [['Any meds?', 'No. Well, nothing that counts.', 'Patients often leave out vitamins and store medicines unless you name them.'], ['You still take everything in your chart, right?', 'Probably.', 'The chart may be old. Ask the patient to name each one.']]],
  al: ['allergies', 'What are you allergic to, and what happens when you have it?', [['No allergies, right?', 'Right. Well, not that I can think of.', 'This invites a “no.” A missed allergy can cause serious harm.']]],
  safe: ['safety at home', '', [['Nobody’s hurting you at home, are they?', 'No. Of course not. (They look away.)', 'This tells the patient which answer you want. Ask it plainly and wait.']]]
};
// Kinds of patient. see: what you notice. ways: how to respond. shy: what they say until you respond well.
var KINDS = {
  anx: { n: 'an anxious patient', mood: 2, see: '(Their hands are shaking, and they keep looking at the door.) “I’m fine. I just hate these places.”',
    ways: [['“It’s okay to be nervous. I’ll tell you each step before I do it, and you can ask me anything.”', 'Okay. Thank you. I was scared you’d find something bad. (Their shoulders drop.)', 'They said “I’m fine,” but the shaking hands said something else. Naming the feeling helps them be honest with you.'],
      ['“Calm down. There’s nothing to worry about.”', 'Easy for you to say. (They cross their arms.)', 'This brushes off the fear, and you cannot promise that nothing is wrong.'],
      ['(Say nothing about it and start your questions)', '(They keep watching the door.)', 'Body language matters as much as words. Notice it and say something kind.']],
    hint: 'The patient is too nervous to tell you much. Respond to how they feel, then ask again.',
    shy: { cc: 'It’s nothing. Can we just get this over with?', hpi: 'I don’t know. A while.', prov: 'Not really.', qual: 'It’s fine.', rad: 'It’s not a big deal.', pain: 'I’m fine.', time: 'Now and then, I guess.', med: 'Nothing you need to worry about.', al: 'I don’t think so.', safe: 'Why are you asking me that?' } },
  hoh: { n: 'a patient who is hard of hearing', mood: 1, see: '(A fan hums in the corner. The patient watches your lips and turns one ear toward you.) “I’m sorry, what did you say?”',
    ways: [['(Turn off the fan, face the patient in good light, and speak clearly in a low, normal voice)', 'Oh, that’s much better. Now I can hear you.', 'Cut the background noise, face the patient so they can see your lips, and keep the pitch of your voice low.'],
      ['(Shout each question close to their ear)', '(They pull back.) Please don’t yell. It only makes the words harder to understand.', 'Shouting distorts the words. Speak clearly in a normal voice, face to face.'],
      ['(Ask the person who drove them to answer for them)', 'I can speak for myself, thank you.', 'Speak to the patient. Bringing in someone else without permission also breaks their privacy.']],
    hint: 'The patient did not hear you well. Fix that first, then ask again.',
    shy: { who: 'My name? What was the other part?', cc: 'The bus. It was running late.', hpi: 'Sorry, when did what start?', prov: 'I missed that. Better than what?', qual: 'I didn’t catch the last word.', rad: 'Where is what?', pain: 'Ten? Ten what?', time: 'The time? I left my watch at home.', med: 'Magazines? There were some out front.', al: 'I’m sorry, am I what?', safe: 'Say that again, please?' } },
  vague: { n: 'a patient who gives vague answers', mood: 1, see: '“I just don’t feel right. You know how it is.”',
    ways: [['“Tell me more about that. Take your time, I’m listening.”', 'Well, okay. It’s hard to explain, but I’ll try.', 'A gentle statement invites the patient to talk without feeling questioned.'],
      ['“I need you to be more specific. We’re on a schedule.”', 'Sorry. Never mind, then.', 'Rushing makes patients hold back. Give your full attention.'],
      ['“It’s probably just stress. Lots of people feel that way.”', 'Oh. Maybe I shouldn’t have come.', 'Guessing at a cause is a diagnosis. That is outside your scope.']],
    hint: 'The patient is not sure you want to hear more. Invite them to talk, then ask again.',
    shy: { cc: 'I’m just off.', hpi: 'A while.', prov: 'Hard to say.', qual: 'Just not right.', rad: 'All over, kind of.', pain: 'It’s hard to say.', time: 'It depends.', med: 'The usual.', al: 'Nothing much.', safe: 'I suppose.' },
    // Even a good first question gets a vague answer here. [vague answer, [[follow-up, reply ('' gives the full answer), why]]]
    more: {
      cc: ['I’m just not myself lately.', [['“What is bothering you the most today?”', '', 'It narrows things down and still lets the patient choose the words.'], ['(Write “not feeling well” and move on)', '(The patient looks at the floor.) I guess that’s all that matters.', 'The provider needs the real reason, in the patient’s own words.'], ['“So, the flu?”', 'Maybe? If you think so.', 'That is a guess at a diagnosis, and the patient may just agree with you.']]],
      hpi: ['Oh, a while now.', [['“Was it days, weeks or months ago? What did you notice first?”', '', 'Offering a range helps a patient who is unsure, without choosing the answer.'], ['(Write “a while” and move on)', 'Don’t you want to know when?', '“A while” could be two days or two years. Ask once more.'], ['“Since last week, then?”', 'Sure, let’s say that.', 'Now the chart would hold your guess, not the patient’s history.']]],
      pain: ['Some days are worse than others.', [['“Think about right now. 0 is no pain at all, and 10 is the worst you can imagine. Which number fits?”', '', 'It keeps the scale simple and asks about this moment.'], ['(Write down the number that looks right to you)', 'I never gave you a number.', 'Only the patient can rate their pain.'], ['“So, medium?”', 'I suppose.', 'The chart needs the patient’s own number.']]],
      med: ['Just my regular pills.', [['“What are they called? And do you take anything from the store, like vitamins?”', '', 'You get the names, and the store medicines patients forget to mention.'], ['(Write “regular pills” and move on)', 'You’re not going to ask which ones?', 'The provider needs the name of every medicine.'], ['“The same as last visit, right?”', 'Probably.', 'Medicines change between visits. Ask for the names.']]]
    } }
};
var usual = function (k) { return TOPICS[k][1] || E.ask(k)[0]; };
// The same order every time a task is opened again, but different from topic to topic.
function mix(a, t, k) { var h = (t.pid || 1) * 7 + k.length * 3 + k.charCodeAt(0); return a.map(function (x, i) { return [x, (h * (i + 3) * 31) % 17 + i / 10]; }).sort(function (x, y) { return x[1] - y[1]; }).map(function (x) { return x[0]; }); }
var btn = function (v, x) { return '<button type="button" class="quiet" data-w="' + v + '">' + esc(x) + '</button>'; };

function log(t) { return (t.talk || []).map(function (x) { return '<p class="me">' + esc(x[0]) + '</p><p>' + esc(x[1]) + '</p>'; }).join(''); }
// The choices for this moment: respond to the patient, a follow-up, the wording for one topic, or the list of topics.
function html(t) {
  var K = KINDS[t.per], h = t.fb ? E.fbox.apply(null, t.fb) : '';
  if (t.fu) return h + '<h3>That answer is not clear yet. What do you do?</h3>' + mix(K.more[t.fu][1].map(function (_, i) { return i; }), t, t.fu).map(function (i) { return btn('f' + i, K.more[t.fu][1][i][0]); }).join('');
  if (t.tp) return h + '<h3>How do you ask about ' + esc(TOPICS[t.tp][0]) + '?</h3>' + mix([-1].concat(TOPICS[t.tp][2].map(function (_, i) { return i; })), t, t.tp).map(function (i) { return btn('w' + (i + 1), i < 0 ? usual(t.tp) : TOPICS[t.tp][2][i][0]); }).join('') + '<button type="button" class="quiet" data-w="back"><b>Ask about something else</b></button>';
  var left = Object.keys(TOPICS).filter(function (k) { return t.said.indexOf(k) < 0; });
  if (!t.app) h += '<h3>Respond to the patient</h3>' + mix([0, 1, 2], t, t.per).filter(function (i) { return (t.tried || []).indexOf(i) < 0; }).map(function (i) { return btn('a' + i, K.ways[i][0]); }).join('');
  return h + (left.length ? '<h3>Ask about</h3><div class="ppl">' + left.map(function (k) { return btn('t' + k, TOPICS[k][0].charAt(0).toUpperCase() + TOPICS[k][0].slice(1)); }).join('') + '</div>' : '');
}
function add(t, me, them) { (t.talk = t.talk || []).push([me, them]); }
// Each choice: what was said, the reply, and why it was a good or poor way to say it.
function act(v, t, p) {
  var K = KINDS[t.per], c = v[0], x, k; t.fb = null;
  if (v === 'back') { t.tp = ''; return; }
  if (c === 't') { t.tp = v.slice(1); return; }
  if (c === 'a') { x = K.ways[+v[1]]; add(t, x[0], x[1]); t.fb = [v === 'a0', '', '', x[2]]; if (v === 'a0') { t.app = 1; t.mood = 0; } else { t.off = 1; (t.tried = t.tried || []).push(+v[1]); } return; }
  if (c === 'f') { k = t.fu; x = K.more[k][1][+v[1]]; if (v === 'f0') { add(t, x[0], E.ask(k)[1](t, p)); t.said.push(k); t.fu = ''; } else { add(t, x[0], x[1]); t.poor = (t.poor || 0) + 1; } t.fb = [v === 'f0', '', '', x[2], v === 'f0' ? '' : 'Try another way to follow up.']; return; }
  k = t.tp; x = TOPICS[k][2][+v[1] - 1]; // w0 is the better wording
  if (x) { add(t, x[0], x[1]); t.poor = (t.poor || 0) + 1; t.fb = [false, '', '', x[2], 'Ask it another way.']; return; }
  plain(k, usual(k), t, p); t.tp = '';
}
// A question asked in a good way. What comes back still depends on how the patient is feeling.
function plain(k, q, t, p) {
  var K = KINDS[t.per]; t.fb = null;
  if (!t.app && K.shy[k]) { add(t, q, K.shy[k]); t.fb = [null, 'That was a fair question. ' + K.hint]; return false; }
  if (K.more && K.more[k]) { add(t, q, K.more[k][0]); t.fu = k; return false; }
  add(t, q, E.ask(k)[1](t, p)); t.said.push(k); return true;
}
var css = document.createElement('style');
css.textContent = '.ppl{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:7px}.fbq{background:var(--pick);border-color:#b98900}';
document.head.appendChild(css);
return { KINDS: KINDS, TOPICS: TOPICS, log: log, html: html, act: act, plain: plain,
  open: function (t, n) { return '(You bring ' + n + ' to exam room 2 and close the door.) ' + KINDS[t.per].see; },
  checks: function (t) { return [['Noticed ' + KINDS[t.per].n + ' and responded well the first time', 'Best response: ' + KINDS[t.per].ways[0][0] + ' ' + KINDS[t.per].ways[0][2], !!t.app && !t.off], ['Worded the questions so the patient could answer fully', 'Use open questions and plain words, and follow up on vague answers. Leading questions and medical words get you less.', (t.poor || 0) <= 1 && Object.keys(TOPICS).every(function (k) { return t.said.indexOf(k) >= 0; })]]; }
};
};
