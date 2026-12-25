// Facts for the respiratory lab: five stations and two quizzes. Edit text here to match your lab's equipment.
// Checked against the AMCA CMAC Study Guide (3.03 respiratory tests, 3.04 pulse oximetry). Peak flow, CPAP and spacers
// are not described there, so they follow Hartman Ch. 18 and 26. Where the two differ, AMCA is used.
// In every list of choices the FIRST one is right; the page mixes them up. a: the AMCA category a step counts toward.
(function () {
'use strict';
var c = function (s, q, o, why, x) { var r = { t: 'c', s: s, q: q, o: o, why: why }; for (var k in x) r[k] = x[k]; return r; };
var pick = function (a) { return a[Math.random() * a.length | 0]; };
var ri = function (a, b) { return a + (Math.random() * (b - a + 1) | 0); };
var r10 = function (x) { return Math.round(x / 10) * 10; };
var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
var NAMES = ['Rosa Delgado', 'Marcus Hill', 'Priya Shah', 'Dan Okafor', 'Lena Novak', 'Theo Brooks', 'Mei Lin', 'Carlos Vega'];

// ---- steps the stations share ----
function ident(name, a) {
  return c('Two identifiers', 'You call ' + name + ' back. How do you check who this is?', ['Ask for their full name and date of birth, and match them to the order', 'Ask, "Are you ' + name + '?"', 'Go by the name on the schedule'],
    'Use two identifiers, and let the patient say them. A yes or no question is easy to answer wrong.', { a: a });
}
function mouthpiece() {
  return c('Clean start', 'What do you do before the patient touches the device?', ['Wash your hands, put on gloves and attach a new disposable mouthpiece', 'Wipe the last mouthpiece with a dry tissue', 'Have the patient rinse the used mouthpiece in the sink'],
    'Each patient gets a new or properly disinfected mouthpiece, because breath and saliva carry germs.', { a: '3.01' });
}
function cleanup(what) {
  return c('Cleaned up safely', 'The test is over. What do you do with the equipment?', ['Discard the used mouthpiece, disinfect ' + what + ', remove gloves and wash your hands', 'Put it back in the drawer for the next patient', 'Rinse the mouthpiece and use it again today'],
    'Throw away what is disposable and disinfect what is reused, every time.', { a: '3.01' });
}
function noDiagnosis(ask) {
  return c('Report, do not interpret', 'The patient asks, "' + ask + '"', ['"The provider will go over your results with you." Then you make sure the provider has them', '"Yes, it looks that way to me"', '"No, you are fine, do not worry"'],
    'Medical assistants run the test and report it. The provider interprets results and makes the diagnosis.');
}
function chart(good, bad1, bad2, a) { return c('Charted completely', 'Which chart entry is complete?', [good, bad1, bad2], 'Chart right away: what was done, when, the result, how the patient did, who was told and who did it.', { a: a }); }

// Peak flow zones, as a percent of the patient's personal best.
var ZONES = {
  green: ['Green zone', '80 to 100% of personal best', 'Chart it for the provider to review', 'Green means the asthma is under control.'],
  yellow: ['Yellow zone', '50 to 80% of personal best', 'Report it to the provider before the patient leaves', 'Yellow means the asthma is getting worse, so the provider needs to know.'],
  red: ['Red zone', 'below 50% of personal best', 'Get the provider right now and stay with the patient', 'Red is the danger zone. The patient needs medical care immediately.']
};
var zoneOf = function (p) { return p >= 80 ? 'green' : p >= 50 ? 'yellow' : 'red'; };
var others = function (z) { return ['green', 'yellow', 'red'].filter(function (k) { return k !== z; }); };

// How long to hold each kind of bronchodilator before spirometry, in hours (AMCA).
var HOLD = [
  ['short-acting beta agonist', 6, 'albuterol inhaler', 2], ['short-acting anticholinergic', 12, 'ipratropium inhaler', 5],
  ['long-acting beta agonist', 24, 'salmeterol inhaler', 10], ['ultra-long-acting bronchodilator', 36, 'indacaterol inhaler', 20]
];
// What can go wrong with a spirometry blow: [name, why it does not count].
var BLOWS = {
  good: ['Good blow', 'It rises fast, then levels off with no bumps.'],
  cough: ['Cough', 'The bumps in the first second are a cough.'],
  early: ['Stopped too soon', 'The line ends while it is still climbing. The patient quit early.'],
  slow: ['Slow start', 'The line creeps up at first. The patient did not blast the air out.'],
  leak: ['Air leak', 'The line drops after its peak. Air is escaping around the mouthpiece.']
};

var STATIONS = {
  peak: { n: 'Peak flow', d: 'Set the marker, coach three blows, read the meter and find the asthma zone.', make: function () {
    var name = pick(NAMES), pb = pick([400, 450, 500, 550, 600]), top = r10(pb * pick([0.92, 0.88, 0.66, 0.6, 0.42, 0.38])), pct = Math.round(top / pb * 100), z = zoneOf(pct), Z = ZONES[z];
    var lows = [top - pick([20, 30]), top - pick([40, 50])], blows = shuffle([top].concat(lows)), avg = Math.round(blows.reduce(function (a, b) { return a + b; }) / 3);
    var slip = pick([['coughed halfway through', 'A cough breaks up the blow'], ['let air leak around the mouthpiece', 'Leaked air never reaches the meter'], ['blew out slowly, like blowing on soup', 'A slow blow does not show peak speed']]);
    return { name: name, order: 'Peak flow, for asthma follow-up. Personal best: ' + pb + ' L/min', steps: [
      ident(name), mouthpiece(),
      c('Patient positioned', 'How should the patient be for this test?', ['Standing or sitting straight up', 'Lying flat on the table', 'Bent forward with elbows on the knees'], 'The lungs fill best when the body is upright.'),
      { t: 'slide', s: 'Marker reset', q: 'The marker is still where the last blow left it. Move it to where it must be before each blow.', from: r10(ri(240, 520)), why: 'The marker only moves up. If it does not start at the lowest setting, it can show an old reading.' },
      c('Coached the blow', 'What do you tell the patient?', ['"Take a deep breath, seal your lips around the mouthpiece and blow out as hard and fast as you can"', '"Breathe out gently for as long as you can"', '"Suck in through the mouthpiece as hard as you can"'], 'Peak flow is the fastest speed of air out, so it needs one hard, fast blast.'),
      c('Bad blow repeated', 'On the first try, the patient ' + slip[0] + '. What do you do?', ['Do not count it. Reset the marker, coach again and repeat the blow', 'Write it down as blow 1', 'Add 50 to make up for it'], slip[1] + ', so the number is not a true reading.', { note: 'The patient tries again and gives three good blows.' }),
      { t: 'num', s: 'Meter read correctly', q: 'Read each blow. Type the number at the marker.', meters: blows, n: blows, tol: 10, unit: 'L/min', why: 'Read the marker against the scale. Each small line is 20 L/min.' },
      c('Highest reading used', 'Which number is this patient\'s peak flow today?', [top + ' L/min, the highest of the three', avg + ' L/min, the average of the three', Math.min.apply(null, blows) + ' L/min, the lowest of the three'], 'The highest of three good blows is the peak flow. Do not average them.'),
      { t: 'num', s: 'Percent of personal best', q: 'Today is ' + top + '. Personal best is ' + pb + '. What percent of personal best is that?', n: [pct], tol: 1, unit: '%', why: top + ' divided by ' + pb + ', times 100, is ' + pct + '%.' },
      c('Zone and next step', 'The reading is ' + pct + '% of personal best. What zone is it, and what do you do?', [Z[0] + '. ' + Z[2]].concat(others(z).map(function (k) { return ZONES[k][0] + '. ' + ZONES[k][2]; })), Z[3] + ' ' + Z[0] + ' is ' + Z[1] + '.'),
      cleanup('the meter'),
      chart('Date and time, peak flow ' + blows.join(', ') + ' L/min, best ' + top + ', ' + pct + '% of personal best, good effort, provider told, your initials', 'Peak flow ' + top + '. Initials', 'Peak flow done, patient has poor asthma control. Initials')
    ] };
  } },
  spiro: { n: 'Spirometry', d: 'Check medicines, coach the blow, keep the good curves and report the numbers.', make: function () {
    var name = pick(NAMES), h = pick(HOLD), low = Math.random() < 0.6, fvc = pick([3.2, 3.6, 4, 4.4, 4.8]), ratio = low ? ri(52, 63) : ri(72, 78), fev = Math.round(fvc * ratio) / 100, pct = Math.round(fev / fvc * 100);
    var kinds = shuffle(['good', 'good', 'good'].concat(shuffle(['cough', 'early', 'slow', 'leak']).slice(0, 2)));
    return { name: name, order: 'Spirometry, for ' + pick(['shortness of breath', 'a cough that will not go away', 'a pre-employment exam']), steps: [
      ident(name),
      c('Medicine hold checked', name + ' says, "I used my ' + h[2] + ' ' + h[3] + ' hours ago." It is a ' + h[0] + '. What do you do?', ['Tell the provider before testing. It should be held ' + h[1] + ' hours', 'Test now. ' + h[3] + ' hours is long enough', 'Tell the patient to stop taking it from now on'],
        'A bronchodilator opens the airways and hides the problem. Hold times: short-acting beta agonist 6 hours, short-acting anticholinergic 12, long-acting 24, ultra-long-acting 36. Only the provider changes a medicine.', { a: '3.06', note: 'The provider reschedules the test. ' + name + ' comes back on another day, with the medicine held as the provider directed.' }),
      c('Preparation checked', 'What else do you ask about before the test?', ['Smoking, caffeine and a heavy meal in the last several hours', 'Whether they fasted for 12 hours', 'Whether they drank a quart of water'], 'Smoking, caffeine and a full stomach can all change the results.'),
      c('Machine ready', 'What does the spirometer need before the first blow?', ['Calibration by the maker\'s directions, and this patient\'s height, weight, name and birth date', 'Only the patient\'s phone number', 'Nothing. The settings from the last patient are fine'], 'Calibration keeps the readings true. The machine uses body size to work out what is expected for this patient.'),
      mouthpiece(),
      { t: 'order', s: 'Blow coached in order', q: 'Coach the test. Tap the steps in order.', items: ['Sit up straight, feet flat, nose clip on', 'Breathe in as deep as you can', 'Seal your lips tightly around the mouthpiece', 'Blast the air out, hard and fast', 'Keep blowing, keep going until I say stop'], why: 'Upright and clipped, a full breath in, a tight seal, a hard blast, then keep blowing as long as possible.' },
      c('Dizzy patient kept safe', 'After the second blow, the patient says, "I feel dizzy." What do you do?', ['Stop, keep them seated and let them rest while you watch them. Tell the provider if it does not pass', 'Have them stand up and walk it off', 'Hurry through the last blow to get it over with'], 'Hard blowing can cause dizziness. Never leave the patient alone, and never rush.', { note: 'The dizziness passes in a minute and the patient wants to go on.' }),
      { t: 'multi', s: 'Good curves chosen', q: 'You have five blows. Tap the three that count.', kinds: kinds, fvc: fvc, why: 'You need at least three acceptable blows that look alike: a fast start, no cough, and a smooth rise to a flat top.' },
      { t: 'num', s: 'FEV1/FVC ratio', q: 'The report shows FEV1 ' + fev.toFixed(2) + ' L and FVC ' + fvc.toFixed(2) + ' L. What is the FEV1/FVC ratio?', n: [pct], tol: 1, unit: '%', why: fev.toFixed(2) + ' divided by ' + fvc.toFixed(2) + ', times 100, is ' + pct + '%.' },
      c('Ratio checked against normal', 'The ratio is ' + pct + '%. What do you do with that?', low ? ['It is below the usual 70 to 80%. Point it out to the provider', 'It is in the usual range. File it with no note', 'Tell the patient they have COPD'] : ['It is in the usual 70 to 80% range. Send the report to the provider', 'It is dangerously low. Call 911', 'Tell the patient their lungs are healthy'], 'The usual range is about 70 to 80%. A low ratio may mean an obstructive disorder, and the provider decides what it means.'),
      noDiagnosis('So, do I have asthma?'), cleanup('the spirometer'),
      chart('Date and time, spirometry, 3 acceptable blows, FVC ' + fvc.toFixed(2) + ' L, FEV1 ' + fev.toFixed(2) + ' L, ratio ' + pct + '%, brief dizziness that passed, report to provider, your initials', 'Spirometry done, looks ' + (low ? 'like COPD' : 'normal') + '. Initials', 'FEV1 ' + fev.toFixed(2) + '. Will add the rest later from memory')
    ] };
  } },
  ox: { n: 'Pulse oximetry', d: 'Pick the site, wait for a steady signal, read it and know when to get help.', make: function () {
    var name = pick(NAMES), v = pick([99, 98, 97, 93, 91, 88]), pulse = v < 95 ? ri(98, 112) : ri(66, 88), good = pick(['index', 'middle', 'ring']), low = v < 95, alt = Math.random() < 0.35;
    var spots = {}, flaws = shuffle(['dark polish', 'a bandage', 'dark polish']); ['index', 'middle', 'ring', 'little'].forEach(function (f) { if (f !== good) spots[f] = flaws.pop(); });
    return { name: name, order: 'Pulse oximetry on room air, for ' + (low ? 'shortness of breath' : 'a check-up'), steps: [
      ident(name, '3.04'),
      c('Clean hands and gloves', 'What do you do before you touch the patient?', ['Wash your hands and put on exam gloves', 'Put the sensor on first, then wash', 'Nothing, the sensor is painless'], 'Start every procedure with clean hands.', { a: '3.01' }),
      alt ? c('Another site used', 'Both hands and both feet are wrapped in bandages. Where can the sensor go?', ['An ear lobe or the bridge of the nose, and chart which site you used', 'Over the bandage on a finger', 'Nowhere. Write 98% and move on'], 'A finger or toe is the usual site. If neither works, use the ear lobe or the bridge of the nose, with a sensor made for that site.', { a: '3.04' })
        : { t: 'tap', s: 'Good finger chosen', flaws: spots, good: good, q: 'Tap the best finger for the sensor.', why: 'Light has to pass through the nail. Dark polish and bandages block it, so use a bare finger.', a: '3.04' },
      c('Site prepared', 'How do you get the site ready?', ['Clean it with an alcohol wipe and let it air dry', 'Rub it with lotion', 'Wipe it with alcohol and clip the sensor on while it is wet'], 'Oil, dirt and wet skin can all get in the way of the light.', { a: '3.04' }),
      c('Weak signal fixed', 'The number jumps between 84 and 97, and the patient is texting with that hand. Their fingers feel cold. What do you do?', ['Have them rest the hand still, warm the fingers and wait for a steady signal', 'Chart 97, the best number you saw', 'Chart the average of the numbers'], 'Movement, cold hands and poor circulation all give false readings.', { a: '3.04' }),
      { t: 'time', screen: 'ox', v: v, pulse: pulse, s: 'Waited for a steady reading', q: 'The sensor is on. Press the button when the reading can be trusted.', from: ri(6, 10), span: 14, speed: 1, o: ['When the pulse signal is strong and the number holds steady', 'As soon as any number shows', 'After 10 minutes, whatever the screen shows'], why: 'The first numbers are guesses. Wait for the beep or blink and a number that holds still.', a: '3.04' },
      c('Reading handled correctly', 'The screen reads ' + v + '%. What do you do?', low ? ['Tell the provider right away and stay with the patient', 'Chart it. It is within normal', 'Ask the patient to come back next week'] : ['Chart it. It is within normal, 95 to 100%', 'Tell the provider it is an emergency', 'Start oxygen'], 'Normal is 95 to 100%. Below 95%, notify the provider right away. An MA does not start oxygen without an order.', { ox: [v, pulse], a: '3.04' }),
      c('Knows the warning signs', 'Which signs go along with low oxygen?', ['Fast breathing, shortness of breath, a fast pulse, and bluish or pale skin', 'A slow pulse and a big appetite', 'Red, dry skin and a stiff neck'], 'Look at the patient as well as the screen. A sick-looking patient with a normal number still needs the provider.', { a: '3.04' }),
      chart('Date and time, SpO2 ' + v + '% on room air, ' + (alt ? 'right ear lobe' : 'right ' + good + ' finger') + ', pulse ' + pulse + (low ? ', provider told right away' : '') + ', your initials', 'O2 ' + (low ? 'a little low' : 'good') + '. Initials', 'SpO2 ' + v + '%. No time, site or initials', '3.04')
    ] };
  } },
  neb: { n: 'Nebulizer treatment', d: 'Match the order, set up the cup, run the mist and watch the patient.', make: function () {
    var name = pick(NAMES), mask = Math.random() < 0.4, dev = mask ? 'mask' : 'mouthpiece', p0 = ri(82, 92), s0 = pick([92, 93]), fast = Math.random() < 0.5, p1 = fast ? ri(128, 138) : ri(98, 104), better = Math.random() < 0.65, s1 = better ? pick([96, 97]) : s0 - 1, mins = ri(8, 11);
    var d = new Date(), f = function (m) { var t = new Date(d.getFullYear(), d.getMonth() + m, 1); return ('0' + (t.getMonth() + 1)).slice(-2) + '/' + t.getFullYear(); };
    return { name: name, order: 'Albuterol 2.5 mg by nebulizer with a ' + dev + ', one treatment now, for wheezing', steps: [
      c('Order, patient and allergies', 'You have the written order. What do you check with ' + name + ' first?', ['Full name, date of birth and any drug allergies, against the order and chart', 'Only that they have used a nebulizer before', 'Only the room number'], 'A breathing treatment is a medicine. It gets the same checks as any other medicine.', { a: '3.06' }),
      c('Right medicine and dose', 'The order is albuterol 2.5 mg. Which vial do you take?', ['Albuterol, 2.5 mg in 3 mL, expires ' + f(14), 'Levalbuterol, 1.25 mg in 3 mL, expires ' + f(16), 'Albuterol, 2.5 mg in 3 mL, expired ' + f(-2), 'Ipratropium, 0.5 mg in 2.5 mL, expires ' + f(11)], 'Match the name, the dose and the date, letter by letter. Levalbuterol is a look-alike name and a different medicine.', { a: '3.06' }),
      c('Starting point measured', 'What do you write down before the mist starts?', ['Pulse, breathing rate and oxygen level', 'Height and shoe size', 'Nothing. You only measure afterward'], 'You cannot tell if a treatment helped unless you know where the patient started.', { a: '3.04', note: 'Before treatment: pulse ' + p0 + ', respirations 24, SpO2 ' + s0 + '%.' }),
      c('Patient positioned', 'How do you position the patient?', ['Sitting straight up, at 90 degrees', 'Flat on the back', 'On the left side'], 'Sitting upright lets the lungs open and the mist go deep.'),
      { t: 'order', s: 'Set up in order', q: 'Set up the treatment. Tap the steps in order.', items: ['Wash hands, and put on gloves if required', 'Open the vial and empty it into the medicine cup', 'Put the lid back on the cup', 'Attach the tubing and the ' + dev, mask ? 'Fit the mask over the nose and mouth' : 'Have the patient close their lips around the mouthpiece', 'Turn the machine on and look for mist'], why: 'Clean hands, medicine in, lid on, everything connected, device on the patient, then power.' },
      c('Breathing coached', 'How should the patient breathe?', ['Slow, deep breaths through the mouth', 'Fast, shallow breaths', 'Holding their breath the whole time'], 'Slow and deep carries the medicine down into the lungs.'),
      fast ? c('Bad reaction handled', 'Four minutes in, the patient is shaking and says their heart is pounding. Their pulse went from ' + p0 + ' to ' + p1 + '. What do you do?', ['Stop the treatment, stay with the patient and get the provider right away', 'Turn up the machine to finish faster', 'Tell them it is normal and step out'], 'A big jump in pulse with symptoms is a bad reaction until the provider says otherwise.', { a: '3.06', note: 'The provider examines the patient, the pulse settles, and the provider tells you to finish the treatment.' })
        : c('Side effect watched', 'Four minutes in, the patient says, "I feel a little jittery." Their pulse went from ' + p0 + ' to ' + p1 + '. What do you do?', ['Stay with them, keep checking the pulse, and let the provider know', 'Leave the room until it is done', 'Give a second vial to balance it out'], 'Feeling jittery is a known side effect of albuterol. Watch for it getting worse, report it and chart it.', { a: '3.06', note: 'The provider says to finish the treatment while you watch.' }),
      { t: 'time', screen: 'neb', s: 'Ran the full dose', q: 'Mist is flowing. Press the button when the treatment is finished.', from: mins * 60, span: 300, speed: 60, o: ['When no medicine is left in the cup and the mist has stopped', 'When the patient first feels a little better', 'After 2 minutes, always'], why: 'Run it until the medicine is gone, or for the time the provider ordered. Stopping early gives less than the full dose.' },
      c('Patient checked again', 'After the treatment: pulse ' + (p0 + 8) + ', respirations ' + (better ? 18 : 26) + ', SpO2 ' + s1 + '%. It was ' + s0 + '% before. What do you do?', better ? ['Compare with the numbers from before, chart both and tell the provider', 'Send the patient home without telling anyone', 'Give one more vial to get to 100%'] : ['The patient is not better. Tell the provider right away and stay with them', 'Give a second treatment on your own', 'Chart that it helped, since the dose was given'], 'Always recheck and compare. Another dose needs another order.', { ox: [s1, p0 + 8] }),
      c('Equipment cleaned', 'What do you do with the equipment?', ['Discard the disposable parts, and clean and disinfect the reusable ones', 'Leave the last drops in the cup for the next patient', 'Wipe the outside only'], 'Germs grow in a wet medicine cup and would be breathed straight into the lungs.', { a: '3.01' }),
      chart('Date and time, albuterol 2.5 mg by nebulizer with ' + dev + ', ' + mins + ' minutes, pulse and SpO2 before and after, ' + (fast ? 'shaking and fast pulse' : 'felt jittery') + ', provider told, your initials', 'Breathing treatment given, tolerated well. Initials', 'Albuterol given. Initials', '3.06')
    ] };
  } },
  mdi: { n: 'Metered dose inhaler', d: 'Coach a patient through a puff, with or without a spacer, and time the breath hold.', make: function () {
    var name = pick(NAMES), sp = Math.random() < 0.5, ster = Math.random() < 0.5, drug = ster ? 'fluticasone inhaler (a corticosteroid)' : 'albuterol inhaler (a bronchodilator)', short = ster ? 'fluticasone' : 'albuterol';
    var steps = [
      c('Order, patient and allergies', 'You have the order and the inhaler. What do you check with ' + name + ' first?', ['Full name, date of birth and any drug allergies, against the order and chart', 'Only that they have used an inhaler before', 'Only the color of the inhaler'], 'An inhaler is a medicine, so check the rights and allergies first.', { a: '3.06' }),
      c('Patient positioned', 'How do you position the patient?', ['Sitting straight up, at 90 degrees', 'Flat on the back', 'Bent over the knees'], 'Upright, the lungs can fill and more medicine gets in.', { a: '3.06' }),
      { t: 'order', s: 'Puff coached in order', q: 'Coach one puff' + (sp ? ' with the spacer' : '') + '. Tap the steps in order.', items: ['Shake the inhaler', 'Take off the cap and check the mouthpiece for dust'].concat(sp ? ['Fit the inhaler into the spacer', 'Seal the lips around the spacer mouthpiece', 'Press the canister down once', 'Breathe in slowly from the spacer'] : ['Breathe out normally', 'Seal the lips around the mouthpiece', 'Press the canister while breathing in slowly']), why: sp ? 'With a spacer, the puff goes into the chamber first, then the patient breathes it in slowly.' : 'Without a spacer, pressing and breathing in must happen together, or the medicine stays in the mouth.', a: '3.06' }];
    if (sp) steps.push(c('Spacer whistle understood', 'The spacer whistles as the patient breathes in. What does that mean?', ['They are breathing in too fast. Coach them to slow down', 'The spacer is working perfectly', 'The inhaler is empty'], 'Some spacers whistle as a warning. Slow breathing carries the medicine deeper.', { a: '3.06' }));
    steps.push({ t: 'time', screen: 'hold', s: 'Breath held long enough', q: 'The patient is holding their breath. Tell them when to breathe out.', from: 10, span: 4, speed: 1, o: ['After 10 seconds', 'Right away', 'After a full minute'], why: 'Holding for 10 seconds lets the medicine settle in the lungs. Some books say 5 seconds, or as directed. The CMAC guide says 10.', a: '3.06' },
      c('Second puff timed', 'The order is for 2 puffs. What do you do before the second one?', ['Wait about 1 minute, then shake the inhaler again', 'Press twice in the same breath next time', 'Wait until tomorrow'], 'A short wait lets the first puff work, and shaking mixes the medicine again.', { a: '3.06' }),
      ster ? c('Mouth rinsed', 'This medicine is a corticosteroid. What does the patient do now?', ['Rinse the mouth with water and spit it out', 'Rinse and swallow', 'Eat right away'], 'Medicine left in the mouth can cause thrush, a yeast infection.', { a: '3.06' }) : c('Watched for a reaction', 'The puffs are done. What do you do now?', ['Stay with the patient, watch for changes and report any to the provider', 'Leave to room the next patient', 'Give two more puffs to be sure'], 'Stay and watch for shaking, a fast pulse or worse breathing.', { a: '3.06' }),
      chart('Date and time, ' + short + ' by inhaler' + (sp ? ' with spacer' : '') + ', dose per puff as ordered, 2 puffs, how the patient did, teaching done, your initials', 'Inhaler used. Initials', '2 puffs given. Will add the drug name later', '3.06'));
    return { name: name, order: '2 puffs of ' + drug + (sp ? ', with a spacer' : '') + ', given in the office with teaching', steps: steps };
  } }
};

// ---- quiz 1: read the result. Every round draws new pictures. ----
function readQ() {
  var k = pick(['curve', 'curve', 'meter', 'meter', 'zone', 'zone', 'ox', 'ox', 'ratio']);
  if (k === 'curve') { var b = pick(Object.keys(BLOWS)), names = shuffle(Object.keys(BLOWS).filter(function (x) { return x !== b; })).slice(0, 3); return c('Curve: ' + BLOWS[b][0].toLowerCase(), 'What does this spirometry curve show?', [BLOWS[b][0]].concat(names.map(function (x) { return BLOWS[x][0]; })), BLOWS[b][1], { curve: b }); }
  if (k === 'meter') { var v = r10(ri(200, 640)); return c('Meter at ' + v, 'What does this peak flow meter read?', [v + ' L/min', (v + 100) + ' L/min', (v - 100) + ' L/min', (v + 50) + ' L/min'], 'Read the marker against the scale. Each small line is 20 L/min.', { meter: v }); }
  if (k === 'zone') { var pb = pick([300, 400, 500, 600]), p = pick([90, 95, 60, 70, 30, 40]), z = zoneOf(p); return c('Zone for ' + pb * p / 100 + ' of ' + pb, 'Personal best is ' + pb + ' L/min. Today is ' + pb * p / 100 + '. Which zone?', [ZONES[z][0]].concat(others(z).map(function (x) { return ZONES[x][0]; })), 'That is ' + p + '% of personal best. ' + ZONES[z][0] + ' is ' + ZONES[z][1] + '.'); }
  if (k === 'ox') { var o = pick([99, 97, 95, 94, 92, 89]); return c('Oximeter at ' + o + '%', 'An adult on room air. What do you do with this reading?', o < 95 ? ['Notify the provider right away', 'Chart it as normal'] : ['Chart it as normal', 'Notify the provider right away'], 'Normal is 95 to 100%. Below 95%, notify the provider right away.', { ox: [o, ri(70, 96)], a: '3.04' }); }
  var F = pick([[4, 2.2], [5, 3.75], [3, 1.5], [4, 3], [3.5, 2.1]]), r = Math.round(F[1] / F[0] * 100), low = r < 70;
  return c('Ratio of ' + r + '%', 'FVC is ' + F[0].toFixed(2) + ' L and FEV1 is ' + F[1].toFixed(2) + ' L. How does the ratio compare with the usual range?', low ? ['Below it, at ' + r + '%', 'Within it, at ' + (100 - r + 30) + '%'] : ['Within it, at ' + r + '%', 'Below it, at ' + (100 - r) + '%'], 'Divide FEV1 by FVC. The usual range is about 70 to 80%.');
}

// ---- quiz 2: what to know for the exam ----
var KNOW = [
  c('What spirometry measures', 'What does spirometry measure?', ['How much air a person can breathe out, and how fast', 'How much oxygen is in the blood', 'How fast the heart beats'], 'It helps tell obstructive lung disease from restrictive.'),
  c('FVC', 'What is forced vital capacity (FVC)?', ['All the air blown out, hard and fast, after a full breath in', 'The air blown out in the first second', 'The air left in the lungs after breathing out'], 'The air left behind is residual volume.'),
  c('FEV1', 'What is FEV1?', ['The air blown out in the first second', 'The oxygen level after one minute', 'The first of three blows'], 'FEV1 divided by FVC gives the key ratio.'),
  c('Obstructive disease', 'Which of these is an obstructive lung disease?', ['Asthma', 'Pulmonary fibrosis', 'A broken rib'], 'Asthma and COPD are obstructive: air has trouble getting out. Fibrosis is restrictive: the lungs cannot fill.'),
  c('Number of blows', 'How many acceptable blows does spirometry need?', ['At least three that are close to each other', 'One good one', 'Ten'], 'Repeating shows the result is real and not a fluke.'),
  c('Test time', 'About how long is spirometry when it is done before and after a bronchodilator?', ['Up to 30 minutes', 'About 2 minutes', 'Half a day'], 'A single test takes about 15 minutes.'),
  c('Albuterol hold', 'How long is a short-acting beta agonist such as albuterol held before spirometry?', ['6 hours', '36 hours', '1 week'], 'The longer a bronchodilator lasts, the longer it is held.', { a: '3.06' }),
  c('Long-acting hold', 'How long is a long-acting beta agonist held before spirometry?', ['24 hours', '6 hours', '1 hour'], 'Short-acting 6, short-acting anticholinergic 12, long-acting 24, ultra-long-acting 36.', { a: '3.06' }),
  c('Jet nebulizer', 'How does a jet nebulizer make mist?', ['With compressed air', 'With high-frequency vibrations', 'By boiling the medicine'], 'Ultrasonic types vibrate. Mesh types push the medicine through a fine mesh.'),
  c('Mesh nebulizer', 'Which nebulizer pushes medicine through a fine screen?', ['Mesh', 'Jet', 'Ultrasonic'], 'Jet uses compressed air, and ultrasonic uses vibration.'),
  c('Why a nebulizer', 'Why give a medicine by nebulizer?', ['It goes straight into the lungs as a mist', 'It lasts for a month', 'It needs no order'], 'It is used for asthma, bronchitis and breathing distress, always on a provider\'s order.'),
  c('Personal best', 'How does a patient find their personal best peak flow?', ['The highest reading over 14 days', 'The average of one morning', 'A number from a friend with asthma'], 'Every patient has their own personal best, so zones are personal too.'),
  c('Yellow zone', 'A patient at home gets a peak flow of 65% of personal best. What were they taught to do?', ['Report it to the provider', 'Ignore it until the next visit', 'Throw the meter away'], '50 to 80% is yellow: the asthma is getting worse.', { a: '4.03' }),
  c('Tubing at home', 'How often are home nebulizer masks and tubing usually replaced?', ['Every 3 to 6 months', 'Every 5 years', 'After each breath'], 'Rinse the cup with water and let it air dry after each use, too.', { a: '4.03' }),
  c('CPAP cleaning', 'How does a patient usually clean a CPAP mask and tubing?', ['Soak at least 5 minutes in warm water and detergent, rinse well and air dry', 'Run them through a hot dryer', 'Wipe them with a dry towel once a year'], 'Clean them after each use, as the maker directs, and replace them when the maker says, usually once a year.', { a: '4.03' }),
  c('CPAP use', 'When should a patient with sleep apnea wear the CPAP?', ['Every time they sleep, naps too', 'Only on nights they feel tired', 'Only while awake'], 'It only works while it is on.', { a: '4.03' }),
  c('Spacer', 'What does a spacer do for an inhaler?', ['Makes it easier to breathe the medicine in', 'Measures oxygen', 'Keeps the inhaler cold'], 'Most children who use a metered dose inhaler use a spacer.', { a: '3.06' }),
  c('Inhaler breath', 'The patient has breathed in the inhaler dose. What next?', ['Hold the breath for 10 seconds, then breathe out normally', 'Blow it out right away', 'Cough hard twice'], 'Holding the breath lets the medicine settle in the lungs.', { a: '3.06' }),
  c('Oxygen order', 'Can a medical assistant start oxygen because a patient asks for it?', ['No. Oxygen is a medicine and needs a provider\'s order and dose', 'Yes, oxygen is only air', 'Yes, if the tank is full'], 'Get the provider right away if a patient seems short of breath.', { a: '3.06' }),
  c('Low SpO2 rule', 'At what SpO2 do you notify the provider right away?', ['Below 95%', 'Below 100%', 'Only below 70%'], 'Normal is 95 to 100%.', { a: '3.04' }),
  c('Cough etiquette', 'A coughing patient arrives for a breathing test. What do you do first?', ['Offer a mask and tissues, and seat them away from others', 'Seat them in the busiest part of the waiting room', 'Send them home without telling anyone'], 'Respiratory hygiene starts at the front door.', { a: '3.01' })
];

window.RESP = { STATIONS: STATIONS, KNOW: KNOW, readQ: readQ, ZONES: ZONES, HOLD: HOLD, BLOWS: BLOWS };
})();
