// Facts for the EKG lab: electrodes, tracing problems, rhythms, patients and problems. Edit text here to match what you teach.
// Page numbers are book pages in Hartman, Medical Assisting: The Basics, Ch. 25.
(function () {
'use strict';
// Electrodes. c = wire color (US standard), t = text color on it, spot = right place on the board.
var EL = {
  V1: { c: '#c8262c', t: '#fff', color: 'red', where: '4th intercostal space, right edge of the sternum' },
  V2: { c: '#f2c230', t: '#17171a', color: 'yellow', where: '4th intercostal space, left edge of the sternum' },
  V3: { c: '#2f8f55', t: '#fff', color: 'green', where: 'Midway between V2 and V4' },
  V4: { c: '#2463b8', t: '#fff', color: 'blue', where: '5th intercostal space, left midclavicular line' },
  V5: { c: '#e07a1c', t: '#17171a', color: 'orange', where: 'Left anterior axillary line, level with V4' },
  V6: { c: '#7a4bab', t: '#fff', color: 'purple', where: 'Left midaxillary line, level with V4' },
  RA: { c: '#ffffff', t: '#17171a', color: 'white', where: 'Right arm or right upper torso', limb: true },
  LA: { c: '#17171a', t: '#fff', color: 'black', where: 'Left arm or left upper torso', limb: true },
  RL: { c: '#2f8f55', t: '#fff', color: 'green', where: 'Right leg or right lower torso. This is the ground', limb: true },
  LL: { c: '#c8262c', t: '#fff', color: 'red', where: 'Left leg or left lower torso', limb: true }
};
// Spots on the board: [x, y, spoken label, what is wrong with it]. The patient faces you, so their right is on your left.
var SPOTS = {
  V1: [274, 322, '4th space, right edge of the sternum', 'That is the right edge of the sternum in the 4th space.'],
  V2: [326, 322, '4th space, left edge of the sternum', 'That is the left edge of the sternum in the 4th space.'],
  V3: [359, 345, 'halfway between the 4th space at the sternum and the 5th space below mid-collarbone', 'That is halfway between the V2 and V4 spots.'],
  V4: [394, 367, '5th space, left midclavicular line', 'That is the 5th space on the left midclavicular line.'],
  V5: [436, 367, 'left anterior axillary line, level with the 5th space', 'That is the front edge of the left armpit line.'],
  V6: [470, 367, 'left midaxillary line, level with the 5th space', 'That is the middle of the left armpit line.'],
  r2: [274, 244, '2nd space, right edge of the sternum', 'That is the 2nd space, which is too high. Start at the bump on the sternum. Rib 2 meets it there. Then count down.'],
  l2: [326, 244, '2nd space, left edge of the sternum', 'That is the 2nd space, which is too high. Start at the bump on the sternum. Rib 2 meets it there. Then count down.'],
  m4: [394, 330, '4th space, left midclavicular line', 'That is the 4th space, one space too high at the midclavicular line.'],
  m6: [394, 405, '6th space, left midclavicular line', 'That is the 6th space, one space too low.'],
  a6: [436, 405, 'left anterior axillary line, level with the 6th space', 'That is too low. V5 and V6 stay level with V4.'],
  V4R: [206, 367, '5th space, right midclavicular line', 'That is the right side of the chest.'],
  RA: [92, 520, 'right wrist', 'That is the patient\'s right arm.'],
  LA: [508, 520, 'left wrist', 'That is the patient\'s left arm.'],
  RL: [232, 672, 'right lower leg', 'That is the patient\'s right leg.'],
  LL: [368, 672, 'left lower leg', 'That is the patient\'s left leg.']
};
// Waves and boxes. Facts: [question, [right answer first, then wrong ones], why]
var FACTS = [
  ['The signal starts in the SA node. Where does it go next?', ['AV node', 'Purkinje fibers', 'Bundle of His', 'Bundle branches'], 'SA node, AV node, bundle of His, bundle branches, Purkinje fibers. (p. 424)'],
  ['The signal slows down for a moment in one spot. Where?', ['AV node', 'SA node', 'Purkinje fibers', 'Left bundle branch'], 'The short delay lets the atria empty before the ventricles contract. (p. 424)'],
  ['What is the main pacemaker of the heart?', ['SA node', 'AV node', 'Bundle of His', 'Left ventricle'], 'The SA node is in the upper right atrium and sets the pace. (p. 424)'],
  ['What does the P wave show?', ['The atria depolarize, then contract', 'The ventricles depolarize, then contract', 'The ventricles relax', 'The heart valves close'], 'P is for the atria. QRS is for the ventricles. (p. 426)'],
  ['What does the QRS complex show?', ['The ventricles depolarize, then contract', 'The atria depolarize, then contract', 'The ventricles repolarize', 'The SA node resting'], 'The ventricles are big, so the QRS is tall. (p. 426)'],
  ['What does the T wave show?', ['The ventricles repolarize and relax', 'The atria contract', 'The ventricles contract', 'A pacemaker spike'], 'Repolarize means the charge resets, and the muscle relaxes. (p. 426)'],
  ['How many electrodes go on for a 12-lead EKG?', ['10', '12', '6', '5'], 'Ten electrodes make twelve views. A lead is a view of the heart. An electrode is the pad. (p. 429)'],
  ['What is the standard paper speed?', ['25 mm per second', '10 mm per second', '50 mm per second', '100 mm per second'], 'Use 25 unless the provider asks for 50, which spreads out a fast rhythm. (p. 433)'],
  ['At standard speed, how much time is one small box?', ['0.04 second', '0.20 second', '0.10 second', '1 second'], 'One small box is 0.04 second. One large box is 5 small ones, or 0.20 second.'],
  ['At standard gain, how tall is the calibration mark?', ['10 mm, or 2 large boxes', '5 mm, or 1 large box', '20 mm, or 4 large boxes', '1 mm, or 1 small box'], 'Standard gain is 10 mm per millivolt. Check the mark on every tracing. (p. 434)'],
  ['Leads II, III and aVF look at which part of the heart?', ['The inferior (bottom) wall', 'The left lateral wall', 'The anteroseptal (front) wall', 'The right atrium only'], 'II, III and aVF view the inferior wall. (p. 428)'],
  ['Leads V1 to V4 look at which part of the heart?', ['The anteroseptal (front) wall', 'The inferior (bottom) wall', 'The left lateral wall', 'The back of the heart'], 'V1 to V4 view the front and the wall between the ventricles. (p. 428)'],
  ['Leads I, aVL, V5 and V6 look at which part of the heart?', ['The left lateral wall', 'The inferior (bottom) wall', 'The anteroseptal (front) wall', 'The right ventricle'], 'I, aVL, V5 and V6 view the left side. (p. 428)'],
  ['Which three are the limb leads?', ['I, II and III', 'V1, V2 and V3', 'aVR, aVL and aVF', 'RA, LA and LL'], 'I, II and III are bipolar limb leads. aVR, aVL and aVF are the augmented limb leads. (p. 428)']
];
// Parts of the beat, for the lettered picture.
var PARTS = { P: ['P wave', 'It is the first small bump, before the QRS.'], PR: ['PR interval', 'It runs from the start of the P wave to the start of the QRS.'], QRS: ['QRS complex', 'It is the tall, narrow spike.'], ST: ['ST segment', 'It is the flat part between the end of the QRS and the start of the T wave.'], T: ['T wave', 'It is the wide bump after the QRS.'] };
// Tracing problems. sig = picture to draw. scenes: [what you see in the room, right fix, wrong fixes, why]
var TRACE = {
  tremor: { n: 'Somatic tremor', look: 'Fine, choppy, uneven marks all along the line.', scenes: [
    ['The patient is shivering. The room is cold.', 'Offer a blanket and warm the room', ['Turn off the ceiling lights', 'Turn the gain up', 'Tell them to hold their breath'], 'Shivering is muscle movement. Warm the patient and trace again. (p. 440)'],
    ['The patient has Parkinson\'s disease and their hands shake.', 'Have them place their hands, palms up, under their buttocks', ['Hold their arms down', 'Change the outlet', 'Print it anyway'], 'This steadies the hands. Moving limb electrodes to the torso can also help. (p. 440)'],
    ['The patient grips the table. "Is this going to shock me?"', 'Tell them it is painless and encourage slow, normal breaths', ['Tell them to toughen up', 'Replace the lead wires', 'Speed up the paper'], 'Nervous muscles make tremor. A calm patient makes a clean tracing. (p. 440)']] },
  wander: { n: 'Wandering baseline', look: 'The whole line drifts up and down.', scenes: [
    ['The patient put on body lotion this morning.', 'Wash off the lotion with soap and water, dry the skin and use new electrodes', ['Unplug the lamp', 'Offer a blanket', 'Turn the gain down'], 'Lotion and oil keep the electrode from making good contact. (p. 441)'],
    ['One electrode feels dry, and the package was left open.', 'Throw out the dry electrodes and use fresh ones', ['Add tap water to the gel', 'Turn off the lights', 'Have the patient sit on their hands'], 'Gel that dries out loses the signal. Store electrodes in an airtight container. (p. 441)'],
    ['The machine is across the room and the wires are pulled tight.', 'Move the machine close and let the wires hang loose', ['Tape the patient\'s arms down', 'Raise the paper speed', 'Take off V6'], 'Tight wires tug on the electrodes. (p. 442)']] },
  ac: { n: 'Electrical (AC) interference', look: 'Small, even spikes that make the line look thick.', scenes: [
    ['A fan and a phone charger are running next to the table.', 'Turn off or move the other electrical equipment', ['Offer a blanket', 'Clip the chest hair', 'Ask for slower breaths'], 'Nearby power adds a steady buzz to the tracing. (p. 441)'],
    ['The machine is plugged into an extension cord.', 'Plug it straight into a grounded, three-prong outlet', ['Use a longer extension cord', 'Rub the skin with gauze', 'Turn the gain up'], 'Never run the machine from an extension cord. (p. 441)']] },
  broken: { n: 'Broken recording', look: 'The line jumps, breaks and searches for a signal.', scenes: [
    ['You see a crack in one of the lead wires.', 'Stop and replace the damaged wire', ['Wrap it in tape and keep going', 'Ask the patient to lie still', 'Turn off the lights'], 'Frayed or broken wires are the usual cause. Check the wires before each use. (p. 442)']] },
  flip: { n: 'Arm electrodes switched', look: 'Lead I is upside down. P, QRS and T all point down.', scenes: [
    ['The white wire is on the left arm and the black wire is on the right arm.', 'Move RA to the right arm and LA to the left arm, then trace again', ['Turn the paper over', 'Turn the gain down', 'Write "upside down" and file it'], 'White goes on the right. A switched pair can look like heart disease. (p. 429)']] },
  gain: { n: 'Gain set to half', look: 'The calibration mark is only 5 mm tall, and so are the waves.', scenes: [
    ['The last patient had very tall waves, so someone changed a setting.', 'Set the gain back to 10 mm/mV and trace again', ['Press the electrodes harder', 'Offer a blanket', 'Change the paper speed to 50'], 'Use standard gain unless the provider asks for something else. (p. 434)']] },
  clean: { n: 'Nothing. It is a clean tracing', look: 'Flat baseline, clear waves and a full-size calibration mark.', scenes: [
    ['The patient is lying still and the waves are clear.', 'Print it, label it and give it to the provider', ['Rub the skin with gauze and repeat', 'Change all the wires', 'Tell the patient their heart is healthy'], 'A clean tracing is ready to go. Reading it is the provider\'s job. (p. 425)']] }
};
// What to do about a strip.
var ACT = {
  usual: 'Give it to the provider to read in the usual way',
  now: 'Get the provider right away and stay with the patient',
  code: 'Call for help, start CPR and get the AED',
  wire: 'Check the electrodes and wires, and get the provider to check the patient'
};
// Rhythms. not = names never offered as a wrong answer, because they could also be argued right. scenes: [what you see, action]
var RHY = {
  nsr: { n: 'Normal sinus rhythm', tip: 'Regular, 60 to 100 a minute, with one upright P wave before every narrow QRS. (p. 443)', not: [], scenes: [['A routine physical. The patient feels fine.', 'usual']] },
  brady: { n: 'Sinus bradycardia', tip: 'It looks normal but it is slow, under 60 a minute. (p. 443)', not: ['third'], scenes: [['The patient says they feel weak today.', 'now']] },
  tachy: { n: 'Sinus tachycardia', tip: 'It looks normal but it is fast, over 100 a minute. (p. 443)', not: ['vt'], scenes: [['The patient is resting but says their heart is racing.', 'now']] },
  afib: { n: 'Atrial fibrillation', tip: 'The spacing is uneven and there is no clear P wave, only a wavy baseline.', not: [], scenes: [['Nothing about this is in the chart. It is new.', 'now']] },
  third: { n: 'Third-degree heart block', tip: 'P waves and QRS complexes each keep their own time. They do not match up. (p. 446)', not: ['brady', 'nsr'], scenes: [['The patient is pale and lightheaded.', 'now']] },
  vt: { n: 'Ventricular tachycardia', tip: 'Fast, wide, odd-looking QRS complexes with no P waves. It can be deadly. (p. 446)', not: ['tachy'], scenes: [['The patient is awake but dizzy.', 'now']] },
  vf: { n: 'Ventricular fibrillation', tip: 'Chaos, with no waves you can name. The heart is not pumping. (p. 446)', not: [], scenes: [['The patient does not respond and is not breathing.', 'code']] },
  asys: { n: 'Asystole (flat line)', tip: 'No electrical activity. Always check the patient first, because a loose wire looks the same. (p. 445, 447)', not: [], scenes: [['The patient does not respond and has no pulse.', 'code'], ['The patient is awake and telling you about their weekend.', 'wire']] },
  ste: { n: 'ST segment elevation', tip: 'The line after the QRS stays high above the baseline. It is a sign of a heart attack. (p. 444)', not: ['nsr'], scenes: [['The patient is sweating and rubs their left arm.', 'now']] },
  std: { n: 'ST segment depression', tip: 'The line after the QRS sits below the baseline. The heart may not be getting enough oxygen. (p. 444)', not: ['nsr'], scenes: [['The patient has pressure in their chest.', 'now']] },
  pace: { n: 'Paced rhythm (pacemaker)', tip: 'A thin, straight spike comes before each P wave. (p. 443, 444)', not: ['nsr'], scenes: [['The chart lists a pacemaker. The patient feels fine.', 'usual']] }
};
// Full EKG patients. All made up. pos/skin/limb: [question, [right, wrong, wrong], why]. art = tracing problem. v4 = other place for V4.
var FLAT = ['Lying flat on their back', 'Flat on their back is standard for a resting EKG. (p. 435)'], NOTE = 'Date, time, "12-lead EKG" and your initials. Nothing else';
var PATIENTS = [
  { name: 'Tasha Greene', dob: '05/09/1998', chart: '7 months pregnant',
    pos: [['Lying down, tilted a little to the left', FLAT[0], 'Lying face down'], 'Past six months, lying flat can press on a large vein, and the patient may faint. Tilt to the left with a pillow. (p. 433)'],
    skin: ['Their skin has lotion on it.', ['Wash it off with soap and water, then dry', 'Stick the electrodes on over it', 'Wipe on more lotion'], 'Lotion keeps electrodes from sticking. (p. 441)'],
    limb: [['Fleshy part of each lower arm and lower leg', 'On the ankle and wrist bones', 'Both arm electrodes on the right arm'], 'Use soft, fleshy places. Bone gives a poor signal. (p. 435)'], art: 'ac', scene: 1, doc: 'positioned with a left tilt' },
  { name: 'Victor Almeida', dob: '02/17/1961', chart: 'Left leg amputated below the knee. Diabetes',
    pos: [[FLAT[0], 'Sitting on the edge of the table', 'Lying face down'], FLAT[1]],
    skin: ['Thick chest hair covers the V3 and V4 sites.', ['Explain why, get their OK and use medical clippers', 'Shave it with a regular razor', 'Press the electrodes down hard over the hair'], 'A regular razor makes tiny cuts that can get infected. (p. 441)'],
    limb: [['LL on the left thigh and RL in the matching place on the right thigh', 'LL on the scar at the end of the leg', 'Leave LL off'], 'Move closer to the torso, stay off scar tissue and mirror the other side. (p. 431)'], art: 'wander', scene: 2, doc: 'leg electrodes placed on the thighs' },
  { name: 'Marguerite Shaw', dob: '10/03/1949', chart: 'Heart failure. Cannot breathe well lying flat',
    pos: [['Semi-Fowler\'s, with the head up about 45 degrees', FLAT[0], 'Standing'], 'Trouble breathing while flat is orthopnea. Raise the head of the table. (p. 433)'],
    skin: ['Their skin is damp with sweat.', ['Dry the sites with gauze or a towel', 'Put the electrodes on while it is damp', 'Fan them until it dries'], 'Moisture keeps electrodes from sticking. (p. 441)'],
    limb: [['Fleshy part of each lower arm and lower leg', 'On the ankle and wrist bones', 'Both leg electrodes on the left leg'], 'Use soft, fleshy places. Bone gives a poor signal. (p. 435)'], art: 'tremor', scene: 0, doc: 'done in semi-Fowler\'s position' },
  { name: 'Harold Finch', dob: '08/25/1953', chart: 'Parkinson\'s disease. Pacemaker under the left collarbone',
    pos: [[FLAT[0], 'Sitting on the edge of the table', 'Lying on the right side'], FLAT[1]],
    skin: ['You can see a small raised scar where the pacemaker sits.', ['Keep electrodes to the side of it, not on top', 'Put an electrode right on top of it', 'Cancel the EKG'], 'Never place an electrode over an implant or scar tissue. Go as close to standard as you can. (p. 431)'],
    limb: [['On the torso, away from the pacemaker, to cut down on tremor', 'On the shaking hands', 'Leave the arm electrodes off'], 'Torso placement can reduce tremor from the limbs. (p. 440)'], art: 'tremor', scene: 1, strip: 'pace', doc: 'limb electrodes on the torso, pacemaker noted' },
  { name: 'Anika Rao', dob: '06/12/2018', chart: '8 years old. Here with a parent',
    pos: [[FLAT[0], 'Standing next to the parent', 'Lying face down'], 'Flat on the back works for a calm child. A small child may do better in a parent\'s arms. (p. 432)'],
    skin: ['Anika asks what the sticky things are.', ['"They\'re stickers. They don\'t hurt. Do you want to hold one?"', '"Electrodes that conduct depolarization."', '"Hold still or we have to start over."'], 'Use words a child knows, and let them touch one. (p. 434)'],
    limb: [['Fleshy part of each lower arm and lower leg', 'All four on the tummy in a row', 'On the ankle and wrist bones'], 'Use soft, fleshy places, with smaller electrodes if you have them. (p. 432)'], art: 'tremor', scene: 2, v4: 'V4R', doc: 'V4 placed on the right side (V4R)' },
  { name: 'Colin Mercer', dob: '12/01/1966', chart: 'Chest pressure since this morning',
    pos: [[FLAT[0], 'Standing', 'Lying face down'], FLAT[1]],
    skin: ['Their skin is clean and dry.', ['Go ahead and place the electrodes', 'Rub every site until it is red', 'Put lotion on first'], 'Clean, dry skin is ready. Move quickly, because this patient has symptoms.'],
    limb: [['Fleshy part of each lower arm and lower leg', 'On the ankle and wrist bones', 'Both arm electrodes on the left arm'], 'Use soft, fleshy places. Bone gives a poor signal. (p. 435)'], art: 'flip', scene: 0, strip: 'ste', doc: 'provider told right away about the tracing and the chest pressure' }
];
// What now? [scene, question, [right answer first, then wrong ones], why]
var TROUBLE = [
  ['The patient sees the paper come out and asks, "Is my heart okay?"', 'What do you say?', ['"The provider will read it and go over it with you."', '"Looks normal to me!"', '"I see a problem, but don\'t worry."', '"I\'m not allowed to talk to you."'], 'Reading an EKG is outside an MA\'s scope of practice. Get a good tracing and let the provider explain it. (p. 425)'],
  ['Halfway through, the patient says their chest feels tight and they start to sweat.', 'What do you do first?', ['Call the provider right away and stay with the patient', 'Finish the tracing, then file it', 'Ask them to relax and breathe slowly', 'Send them to the waiting room'], 'Get help right away, even if the tracing looks normal. (p. 445)'],
  ['The screen shows a flat line. The patient is chatting with you.', 'What is most likely?', ['A loose wire or electrode', 'Asystole. Start CPR', 'A pacemaker', 'The patient is too relaxed'], 'Look at the patient, not only the screen. Check the connections, and call the provider to check the patient. (p. 445)'],
  ['You turn on the machine. It still shows the last patient\'s name.', 'What do you do?', ['Clear it and enter this patient\'s information before you trace', 'Trace now and cross out the name later', 'Trace now. The time will sort it out', 'Leave the name blank'], 'A tracing under the wrong name can lead to the wrong treatment. (p. 435)'],
  ['The patient has large breasts, and tissue covers the V4 and V5 sites.', 'What do you do?', ['Explain, get consent, and have them lift the breast or use the back of your hand', 'Put the electrodes on top of the breast', 'Skip V4 and V5', 'Move V4 and V5 to the right side'], 'Electrodes go on the chest wall, as close to standard as you can. (p. 432)'],
  ['The chart says dextrocardia. The heart points to the right.', 'Where do the chest electrodes go?', ['In a mirror image, on the right side of the chest', 'In the standard places', 'On the back', 'All on the sternum'], 'Write the change on the tracing so the provider knows. (p. 430, 431)'],
  ['The provider asks for a posterior EKG.', 'Which wires move to the back?', ['V4, V5 and V6 become V7, V8 and V9', 'V1, V2 and V3', 'RA and LA', 'All ten'], 'Cross out V4 to V6 on the tracing, write V7 to V9 and mark it POSTERIOR. (p. 432)'],
  ['A patient is going home with a Holter monitor and asks about showering.', 'What do you tell them?', ['Keep it dry. No showers or swimming until it comes off', 'A quick shower is fine', 'Take the electrodes off, then put them back', 'Only baths'], 'Most Holter monitors stay on 24 to 48 hours and must stay dry. (p. 439)'],
  ['You are teaching a patient about the Holter monitor diary.', 'What should they write down?', ['Their activities and any symptoms, with the time', 'Only what they eat', 'Their pulse every hour', 'Nothing. The monitor does it all'], 'The provider matches the diary to the recording. They keep doing their normal activities. (p. 439)'],
  ['You are putting on a Holter monitor.', 'Why do you make a small loop in each wire and tape it?', ['So movement does not tug on the electrodes', 'To make it look neat', 'To make the signal louder', 'So the patient can unplug it'], 'This is a stress loop. It keeps the tracing clean while they move. (p. 439)'],
  ['A 60-year-old is having an exercise stress test.', 'What is the target heart rate?', ['136 beats per minute', '160 beats per minute', '120 beats per minute', '187 beats per minute'], '220 minus 60 is 160. Then 160 times 0.85 is 136. (p. 437)'],
  ['During a stress test the patient says they feel dizzy.', 'What happens now?', ['The test stops right away and the provider is told', 'Slow down and finish the last two minutes', 'Give them water and keep going', 'Wait to see if it passes'], 'Dizziness, chest pain, shortness of breath and big blood pressure changes all stop the test. (p. 437)'],
  ['A patient has a stress test tomorrow. They ask about coffee.', 'What do you tell them?', ['No caffeine for 24 hours before, even decaf', 'One cup is fine', 'Only decaf', 'Coffee helps the test'], 'Caffeine changes the heart rate, and decaf still has a little. (p. 436)'],
  ['The patient had a mastectomy, and there is scar tissue at the V4 site.', 'What do you do?', ['Place it as close as you can without touching the scar, and note it', 'Place it on the scar', 'Leave V4 off', 'Refuse to do the EKG'], 'Scar tissue is fragile. Document any changed placement. (p. 431)']
];
window.EKG = { EL: EL, SPOTS: SPOTS, FACTS: FACTS, PARTS: PARTS, TRACE: TRACE, ACT: ACT, RHY: RHY, PATIENTS: PATIENTS, NOTE: NOTE, TROUBLE: TROUBLE };
})();
