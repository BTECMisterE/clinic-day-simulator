// Facts for the specimen testing lab: the five test stations and the two quizzes. Edit text here to match your lab's kits.
// Checked against the AMCA CMAC Study Guide (section 3.03). Where a kit insert gives its own times, the insert wins.
// A step is one graded choice. In every list of choices the FIRST one is right; the page mixes them up.
(function () {
'use strict';
var c = function (s, q, o, why, x) { var r = { t: 'c', s: s, q: q, o: o, why: why }; for (var k in x) r[k] = x[k]; return r; };
var pick = function (a) { return a[Math.random() * a.length | 0]; };

// ---- steps every station shares ----
function ident(name) {
  return c('Two identifiers', 'You call ' + name + ' back. How do you check who this is?', ['Ask for their full name and date of birth, and match them to the order', 'Ask, "Are you ' + name + '?"', 'Go by the name on the schedule'],
    'Use two identifiers, and let the patient say them. A yes or no question is easy to answer wrong.');
}
function expiry(thing) {
  var d = new Date(), f = function (m) { var t = new Date(d.getFullYear(), d.getMonth() + m, 1); return ('0' + (t.getMonth() + 1)).slice(-2) + '/' + t.getFullYear(); };
  return c('Kit not expired', 'Three ' + thing + ' are on the shelf. Which one do you use?', ['Lot C, expires ' + f(9), 'Lot A, expired ' + f(-2), 'Lot B, no date can be read'],
    'Check the expiration date every time. Never use expired supplies or supplies you cannot date.');
}
function qc() {
  if (Math.random() < 0.65) return c('Quality control', "Today's log shows both controls for this kit passed. What does that tell you?", ['The kit and reader are working, so patient testing can start', 'This patient will test negative', 'You can skip the checks built into each test'],
    'Quality control shows the test system is working before you trust a patient result.');
  return c('Quality control', "Today's control for this kit FAILED. The patient is waiting. What do you do?", ['Do not test the patient. Record the failure, find the cause and rerun the control until it passes', 'Test the patient and note that the control failed', 'Run the patient twice and keep the matching result'],
    'No patient testing until quality control passes. A result from a failed system cannot be trusted.', { note: 'You opened a new control, reran it and it passed. It is logged.' });
}
function report(word) {
  return c('Report, do not diagnose', 'The result is ' + word + '. The patient asks, "So what do I have?"', ['"The provider will go over your result with you." Then you chart it and tell the provider', '"This means you are fine, you can go home"', '"I will tell you what medicine you need"'],
    'Medical assistants run waived tests and report them. They do not interpret results, diagnose or suggest treatment.');
}
function chart(test, result) {
  return c('Chart the result', 'Which chart entry is complete?', ['Date and time, ' + test + ', result ' + result + ', kit lot and expiration, control passed, provider told, your initials', test + ' done, patient did well. Initials', 'Result ' + result + '. Will add the time and lot later from memory'],
    'Chart right away: what was done, when, the result, the kit and control details, who was told and who did it.');
}
var glovesQ = function () { return c('Gloves first', 'Before you handle the specimen, what do you put on?', ['Gloves, after washing your hands, plus eye protection if it could splash', 'Nothing, as long as you wash afterward', 'Gloves only if you can see blood'], 'Treat every specimen as infectious.', { a: '3.01' }); };

// ---- stations ----
var NAMES = ['Rosa Delgado', 'Marcus Hill', 'Priya Shah', 'Dan Okafor', 'Lena Novak', 'Theo Brooks', 'Mei Lin', 'Carlos Vega'];

// Urine dipstick pads in the order they sit on the strip: name, seconds to read, then [word, color] with the normal first.
var PADS = [
  ['Glucose', 30, ['Negative', '#7fc7c4'], ['500', '#8a5a2b']],
  ['Bilirubin', 30, ['Negative', '#f3e2b8'], ['Moderate', '#c58a72']],
  ['Ketones', 40, ['Negative', '#e7c3a8'], ['Moderate', '#7d2248']],
  ['Specific gravity', 45, ['1.015', '#8f9a3a'], ['1.030', '#d9a521']],
  ['Blood', 60, ['Negative', '#f0c030'], ['Large', '#1f5b47']],
  ['pH', 60, ['6.0', '#e8a23a'], ['8.5', '#2b6f8f']],
  ['Protein', 60, ['Negative', '#dbe36a'], ['2+', '#4f9a76']],
  ['Urobilinogen', 60, ['0.2 (normal)', '#f7c6a3'], ['4', '#e06868']],
  ['Nitrite', 60, ['Negative', '#fbf6e6'], ['Positive', '#e8709a']],
  ['Leukocytes', 120, ['Negative', '#f1e9cf'], ['Large', '#7a4a86']]
];
// Each urine case: the story, and which pads are not normal.
var URINE = [
  ['burning when they urinate', [8, 9, 4]], ['being very thirsty and urinating often', [0, 2]], ['a routine physical', []], ['pain in the back and side', [4, 6]], ['vomiting for two days', [2, 3]]
];

var STATIONS = {
  urine: { n: 'Urine dipstick', d: 'Check the sample, dip the strip, read it on time and match it to the color chart.', make: function () {
    var name = pick(NAMES), u = pick(URINE), bad = u[1];
    return { name: name, order: 'Urine dip (chemical urinalysis), for ' + u[0], steps: [
      ident(name),
      c('Sample can be used', 'The cup on the counter has no time on it. ' + name + ' says they filled it "a few hours ago, at home." What now?', ['Ask for a fresh sample, and label it as soon as you get it', 'Test it, urine does not change', 'Put it in the refrigerator for an hour, then test it'],
        'Urine that waits more than an hour unrefrigerated grows bacteria and changes. You need to know when it was collected.', { note: name + ' gives a fresh sample. You label it with name, date of birth, date, time and your initials.' }),
      glovesQ(), expiry('bottles of reagent strips'), qc(),
      c('Dip correctly', 'How do you wet the strip?', ['Dip all pads briefly, pull it out, draw the edge along the rim and hold it level', 'Leave it standing in the cup for 2 minutes', 'Drip urine on the top pad and let it run down'], 'A long soak washes chemicals out of the pads, and runoff mixes the colors.'),
      { t: 'time', s: 'Glucose read on time', q: 'The strip is wet. Read the glucose pad at 30 seconds.', from: 30, to: 40, speed: 4, o: ['30 seconds', 'Right away', '5 minutes'], why: 'Each pad has its own read time on the bottle. Glucose is 30 seconds, and leukocytes are last at 2 minutes.' },
      { t: 'strip', s: 'Strip read correctly', bad: bad, why: 'Hold the strip level beside the bottle chart and match each pad to the row with its own name, at its own read time.' },
      report(bad.length ? 'abnormal on ' + bad.length + ' pad' + (bad.length > 1 ? 's' : '') : 'normal on every pad'),
      chart('urine dip', bad.length ? 'with each abnormal pad and its value' : 'all pads normal')
    ] };
  } },
  strep: { n: 'Rapid strep test', d: 'Swab the right spots, run the cassette and read the lines.', make: function () {
    var name = pick(NAMES), res = pick(['pos', 'neg', 'neg', 'pos', 'bad']);
    return cassette(name, 'Rapid Group A strep, for sore throat and fever', 'strep', res, 5, 'throat swabs',
      { t: 'tap', s: 'Throat swabbed in the right places', pic: 'throat', q: 'Depress the tongue. Tap every place the swab should touch.', why: 'Swab both tonsil areas and the back of the throat. Touching the tongue, cheeks, teeth or roof of the mouth picks up the wrong germs.' });
  } },
  flu: { n: 'Rapid flu test', d: 'Collect a nasal swab, run the cassette and tell flu A from flu B.', make: function () {
    var name = pick(NAMES), res = pick(['a', 'b', 'neg', 'a', 'bad']);
    return cassette(name, 'Rapid influenza A and B, for fever, cough and body aches', 'flu', res, 10, 'flu test kits',
      c('Nasal swab collected', 'The order is for a nasal swab. How do you collect it?', ['Tip the head back a little, insert the swab deep into the nasal cavity and rotate it against the wall', 'Wipe the outside of the nose', 'Have the patient blow into a tissue and swab the tissue'], 'The virus is inside the nasal passage. A shallow or outside swab can miss it.'));
  } },
  glucose: { n: 'Finger-stick glucose', d: 'Check fasting, choose the finger and spot, stick and read the meter.', make: function () {
    var name = pick(NAMES), v = pick([88, 92, 186, 54, 436]);
    var flag = v > 400 ? ['A critical value. Tell the provider now, in person or by phone, and stay with the patient', 'Far above 400 is a critical value that needs attention right away.'] :
      v < 70 ? ['Low. Tell the provider now and stay with the patient', 'A low sugar can make a patient faint or worse within minutes.'] :
      v > 99 ? ['Above the fasting range. Flag it and tell the provider', 'Fasting normal is 77 to 99 mg/dL.'] : ['Within the fasting range. Chart it for the provider to review', 'Fasting normal is 77 to 99 mg/dL.'];
    return { name: name, order: 'Fasting blood glucose by finger stick', steps: [
      ident(name),
      c('Fasting checked', 'You ask about fasting. ' + name + ' says, "I just had a muffin and juice on the way." What do you do?', ['Do not run it as a fasting test. Tell the provider and follow their direction', 'Run it and chart it as fasting', 'Wait 15 minutes, then run it as fasting'],
        'A fasting glucose needs 8 to 12 hours with no food. A result taken after eating would mislead the provider.', { note: 'The provider reschedules. ' + name + ' returns the next morning and has had only water since 9 p.m.' }),
      expiry('vials of test strips'), qc(), glovesQ(),
      { t: 'tap', s: 'Right finger and spot', pic: 'hand', q: 'This is the non-dominant hand, palm up. Tap one good place to stick.', one: true, why: 'Use the side of the middle or ring fingertip. The center of the pad hurts more, and the thumb, index and little finger are poor choices.' },
      c('Site prepared', 'Your patient has cold hands. How do you prepare the finger?', ['Warm the hand, clean with 70% isopropyl alcohol and let it air dry', 'Squeeze the finger hard until it turns red', 'Clean with alcohol and stick while it is still wet'], 'Warmth brings blood to the finger. Wet alcohol stings and damages the sample.'),
      c('First drop wiped', 'You stick the finger and a drop forms. What next?', ['Wipe the first drop away with gauze, then test the next drop', 'Test the first drop', 'Milk the finger hard to get a bigger drop'], 'The first drop has tissue fluid and alcohol in it. Hard squeezing damages red cells. Gentle massage above the site is enough.'),
      c('Lancet thrown away safely', 'Where does the used lancet go?', ['Straight into the sharps container', 'The regular trash', 'Capped and set on the tray for later'], 'Anything that can puncture skin goes in the sharps container right away.', { a: '3.01' }),
      c('Result flagged correctly', 'The meter reads ' + v + ' mg/dL. What does that call for?', [flag[0], v >= 77 && v <= 99 ? 'Critical. Call 911' : 'Within range. Chart it and send the patient home', 'Tell the patient how much insulin to take'], flag[1], { meter: v }),
      report(v + ' mg/dL'),
      chart('fasting finger-stick glucose', v + ' mg/dL')
    ] };
  } },
  stool: { n: 'Stool occult blood', d: 'Check diet and medicines, smear the card, develop it and read the color.', make: function () {
    var name = pick(NAMES), pos = Math.random() < 0.5, broke = pick(['took ibuprofen every day this week', 'had steak last night', 'has been taking large doses of vitamin C']);
    return { name: name, order: 'Fecal occult blood (guaiac card), screening', steps: [
      ident(name),
      c('Diet and medicines checked', 'Before testing, you ask about the instructions. ' + name + ' says they ' + broke + '. What do you do?', ['Tell the provider before testing, because it can change the result', 'Test it anyway and say nothing', 'Tell the patient to stop all their medicines'],
        'Red meat and drugs like ibuprofen can cause a false positive. Large amounts of vitamin C can hide blood. Only the provider changes medicines.', { note: 'The provider has ' + name + ' collect again after following the instructions. They bring a new sample in a clean, dry container.' }),
      glovesQ(), expiry('boxes of cards and developer'),
      c('Card smeared correctly', 'How do you fill the two windows?', ['A thin smear in each box, taken from two different parts of the stool', 'One thick lump covering both boxes', 'Both boxes from the same spot'], 'Blood is not spread evenly through stool, and a thick smear is hard to read.'),
      { t: 'time', s: 'Smear allowed to dry', q: 'The front flap is closed. Wait 3 to 5 minutes before adding developer.', from: 180, to: 300, speed: 45, o: ['3 to 5 minutes', 'No wait at all', 'Until the next day, at least'], why: 'This lab waits 3 to 5 minutes so the sample soaks into the paper.' },
      c('Developer applied', 'Where does the developer go?', ['Open the back and put 2 drops over each smear', 'On the front, directly on the stool', 'One drop on the outside of the card'], 'Developer goes on the back of the paper, behind each smear.'),
      { t: 'time', s: 'Color read on time', q: 'Developer is on. Read the color between 30 and 60 seconds.', from: 30, to: 60, speed: 8, o: ['Within 60 seconds', 'After 10 minutes', 'The next morning'], why: 'The blue color fades, so a late reading can miss a positive.' },
      c('Card read correctly', 'What does this card show?', pos ? ['Positive: there is blue around a smear', 'Negative: no blue', 'Invalid: the card is ruined'] : ['Negative: no blue around either smear, and the control strip worked', 'Positive for blood', 'Invalid: it should always turn blue somewhere'], 'Any blue on or at the edge of a smear is positive. The built-in control strip must react as the insert says.', { card: pos ? 'pos' : 'neg' }),
      report(pos ? 'positive' : 'negative'),
      chart('stool occult blood', pos ? 'positive' : 'negative')
    ] };
  } }
};

var READ = { pos: 'positive', neg: 'negative', a: 'positive for flu A', b: 'positive for flu B', bad: 'invalid' };
function lines(kind, res) {
  var o = kind === 'flu' ? ['Negative for A and B', 'Positive for flu A', 'Positive for flu B', 'Invalid'] : ['Negative', 'Positive', 'Invalid'];
  var i = kind === 'flu' ? { neg: 0, a: 1, b: 2, bad: 3 }[res] : { neg: 0, pos: 1, bad: 2 }[res];
  return [o[i]].concat(o.filter(function (_, j) { return j !== i; }));
}
var LINEWHY = { neg: 'The control line C is there and there is no test line.', pos: 'A test line with a control line is positive, even if it is faint.', a: 'Lines at C and A mean flu A.', b: 'Lines at C and B mean flu B.', bad: 'No control line means the test is invalid, whatever else shows.' };
function cassette(name, order, kind, res, mins, shelf, collect) {
  var bad = res === 'bad', again = bad ? pick(kind === 'flu' ? ['a', 'neg'] : ['pos', 'neg']) : res;
  var steps = [ident(name), expiry(shelf), qc(), glovesQ(), collect,
    { t: 'time', s: 'Cassette read on time', q: "The sample is in the well. This kit's insert says read at " + mins + ' minutes.', from: mins * 60, to: (mins + 3) * 60, speed: mins * 12, o: [mins + ' minutes, as the insert says', 'As soon as any line shows', 'Whenever you have time, even an hour later'], why: 'Too early can miss a line, and too late can show a false one.' },
    c('Result read correctly', 'What does this cassette show?', lines(kind, res), LINEWHY[res], { cass: [kind, res] })];
  if (bad) steps.push(c('Invalid test repeated', 'What do you do with an invalid test?', ['Repeat it with a new cassette and a new swab', 'Report it as negative', 'Add more liquid to the same cassette'], 'An invalid test gives no answer at all. Start over with new supplies.', { note: 'You collect a new swab and run a new cassette. It reads ' + READ[again] + ', with a clear control line.' }));
  steps.push(report(READ[again]), chart(kind === 'flu' ? 'rapid flu A and B' : 'rapid strep A', READ[again]));
  return { name: name, order: order, steps: steps };
}

// ---- quiz 1: read the result. Every round draws new pictures. ----
function readQ() {
  var k = pick(['cass', 'cass', 'cass', 'meter', 'card', 'pad']);
  if (k === 'cass') {
    var kind = pick(['strep', 'flu', 'hcg']), res = pick(kind === 'flu' ? ['neg', 'a', 'b', 'bad'] : ['neg', 'pos', 'bad']);
    return c({ strep: 'Strep cassette', flu: 'Flu cassette', hcg: 'Pregnancy (hCG) cassette' }[kind] + ': ' + READ[res], 'Read this ' + { strep: 'strep', flu: 'flu', hcg: 'urine pregnancy (hCG)' }[kind] + ' test.', lines(kind, res), LINEWHY[res], { cass: [kind, res] });
  }
  if (k === 'meter') {
    var m = pick([[84, 'Within the fasting range', 'Fasting normal is 77 to 99 mg/dL.'], [158, 'High. Flag it for the provider', 'Fasting normal is 77 to 99 mg/dL.'], [48, 'Low. Tell the provider now', 'A low sugar is urgent.'], [462, 'Critical. Get the provider now', 'Above 400 mg/dL is a critical value.']]);
    var all = ['Within the fasting range', 'High. Flag it for the provider', 'Low. Tell the provider now', 'Critical. Get the provider now'];
    return c('Fasting glucose ' + m[0], 'A fasting patient. What is this reading?', [m[1]].concat(all.filter(function (x) { return x !== m[1]; })), m[2], { meter: m[0] });
  }
  if (k === 'card') {
    var p = pick(['pos', 'neg']);
    return c('Stool card: ' + READ[p], 'The developer went on 45 seconds ago. Read the card.', p === 'pos' ? ['Positive', 'Negative', 'Too early to say anything'] : ['Negative', 'Positive', 'Too early to say anything'], 'Blue on or around a smear is positive. No blue is negative.', { card: p });
  }
  var i = pick([0, 2, 4, 6, 8, 9]), hi = Math.random() < 0.6, P = PADS[i];
  return c(P[0] + ' pad', 'What does the ' + P[0].toLowerCase() + ' pad show? Match it to the chart.', hi ? [P[3][0], P[2][0]] : [P[2][0], P[3][0]], 'Hold the strip level next to the bottle chart and match each pad at its read time.', { one: [i, hi ? 1 : 0] });
}

// ---- quiz 2: collect, label and keep specimens ----
var q = function (s, ask, o, why) { return c(s, ask, o, why); };
var COLLECT = [
  q('Clean-catch steps', 'A patient needs a clean-catch urine. Which instructions do you give?', ['Clean the area, start urinating into the toilet, then catch the middle of the stream in the sterile cup', 'Fill the cup with the very first urine', 'Use any clean jar from home'], 'Cleaning and catching midstream keeps skin bacteria out.'),
  q('Culture needs clean catch', 'The order says urine culture and sensitivity. Which sample do you collect?', ['A midstream clean catch in a sterile cup', 'A random sample in a clean cup', 'A sample from the toilet bowl'], 'A culture grows whatever is in the cup, so it must be kept free of outside germs.'),
  q('24-hour urine', 'How should a patient keep a 24-hour urine collection?', ['Every void in the given container, kept cold, with the start time written down', 'Only the morning voids, at room temperature', 'In separate jars on the counter'], 'All the urine counts, and cold slows bacterial growth.'),
  q('Testing delayed', 'A urine sample cannot be tested for 2 hours. What do you do?', ['Label it and refrigerate it', 'Leave it on the counter', 'Freeze it'], 'Refrigerate urine if testing will wait more than an hour.'),
  q('Pregnancy sample', 'Which urine is best for a pregnancy test?', ['The first one of the morning', 'One taken after drinking a lot of water', 'Any sample that has sat overnight'], 'First morning urine is the most concentrated, so hCG is easiest to find.'),
  q('Pediatric urine bag', 'A urine bag is on a toddler. What do you do while you wait?', ['Check the bag about every half hour', 'Leave it on until the next visit', 'Press on the child\'s belly'], 'Check often, then remove the bag gently once there is enough.'),
  q('Chain of custody: room', 'You set up the restroom for a pre-employment drug screen. What do you do?', ['Tape the faucets shut and add bluing to the water', 'Leave soap and hot water ready', 'Let the patient bring their bag in'], 'This stops anyone from watering down or swapping the sample.'),
  q('Chain of custody: temperature', 'The drug screen cup is handed to you. What comes first?', ['Record its temperature within 4 minutes', 'Set it aside until the courier comes', 'Rinse the outside under the tap'], 'A sample at the wrong temperature may not be real.'),
  q('Chain of custody: label', 'Who is there when a drug screen is labeled and sealed?', ['The patient, who watches and initials the label', 'No one but the courier', 'The receptionist'], 'Every hand that has the sample is recorded, starting with the patient.'),
  q('Complete label', 'Which label is complete?', ['Name, date of birth, date, military time, your initials', 'Name and room number', 'Initials and the test name'], 'Add the site or the provider too when the test or office asks for it.'),
  q('When to label', 'When do you label a specimen?', ['Right after collecting it, with the patient there', 'At the end of the day in one batch', 'Before the patient arrives'], 'Labeling later or ahead of time is how samples get mixed up.'),
  q('Unclear order', 'The requisition has no test clearly marked. What do you do?', ['Stop and ask the ordering provider before collecting', 'Pick the most common test', 'Ask the patient which test they want'], 'Never guess. Verify the requisition first.'),
  q('Sputum', 'What do you tell a patient about a sputum sample?', ['Early morning, before eating, cough it up from deep in the lungs, not spit', 'Spit into the cup several times', 'Rinse with mouthwash and then spit'], 'Saliva is not sputum.'),
  q('Stool container', 'Which container is right for a stool sample?', ['A clean, dry one with a tight lid', 'An open paper cup', 'A cup with some toilet water in it'], 'Water, urine and toilet paper spoil the sample.'),
  q('Occult blood card storage', 'A smeared occult blood card will be developed later. Where does it wait?', ['At room temperature, closed and protected from contamination', 'In the freezer', 'In the incubator'], 'These cards are stored at room temperature.'),
  q('Biopsy preservative', 'The provider takes a skin biopsy. What goes in the specimen bottle?', ['10% formalin', 'Tap water', 'Alcohol gel'], 'Formalin keeps the tissue from breaking down.'),
  q('Infant capillary site', 'Where is a capillary puncture done on an infant?', ['The inner or outer side of the underside of the heel', 'The middle of the heel', 'The earlobe'], 'The sides of the heel stay clear of the bone.'),
  q('Capillary limits', 'Which test can NOT be done from a capillary puncture?', ['Blood culture', 'Blood glucose', 'Hematocrit'], 'Cultures, ESR and coagulation studies need a venous sample.'),
  q('CLIA waived', 'What does "CLIA-waived" mean?', ['A simple test with low risk of a wrong result, which a trained MA may run', 'A test that needs no quality control', 'A test with no paperwork'], 'Waived tests still need the insert followed, quality control and documentation.'),
  q('Critical result call', 'A critical result comes back. How do you tell the provider?', ['Directly, in person or by phone, then chart who was told and when', 'Leave a sticky note', 'Tell the patient to mention it next visit'], 'Critical values cannot wait in an inbox.')
];

window.SPEC = { STATIONS: STATIONS, PADS: PADS, COLLECT: COLLECT, readQ: readQ };
})();
