// Facts for the phlebotomy lab: tubes, tests, patients and problems. Edit text here to match your lab's chart.
(function () {
'use strict';
// rank = place in the order of draw. inv = [fewest, most] gentle inversions counted as right in the games.
// tests: common tests for the tube, used in Tube match and Order of draw.
var TUBES = {
  cult: { rank: 1, name: 'Culture bottles', cap: '#d8b43c', bottle: true, add: 'Culture broth', inv: [8, 10], invText: '8 to 10',
    tests: ['Blood cultures'], why: 'Cultures go first so germs from other tube tops never reach the sterile bottles.' },
  blue: { rank: 2, name: 'Light blue', cap: '#8ccbf0', add: 'Sodium citrate', inv: [3, 4], invText: '3 to 4',
    tests: ['PT/INR', 'aPTT', 'D-dimer', 'Fibrinogen'], why: 'Citrate holds calcium so the lab can time clotting. Fill it to the line, because the blood-to-citrate ratio changes the result.' },
  red: { rank: 3, name: 'Red', cap: '#c8262c', add: 'Clot activator, no gel (plastic tube)', inv: [5, 5], invText: '5',
    tests: ['Drug level that cannot touch gel'], why: 'Blood clots in this tube and the lab tests the serum. A plastic red top has clot activator. A glass one has no additive.' },
  gold: { rank: 3, name: 'Gold', cap: '#e0a21b', add: 'Clot activator and serum gel', inv: [5, 5], invText: '5',
    tests: ['Lipid panel', 'Complete metabolic panel', 'TSH', 'Vitamin D'], why: 'The clot activator speeds clotting, and the gel keeps serum apart from cells after the spin. Also called an SST or tiger top.' },
  green: { rank: 4, name: 'Green', cap: '#2f8f55', add: 'Heparin', inv: [8, 10], invText: '8 to 10',
    tests: ['Ammonia, on ice', 'STAT chemistry on plasma'], why: 'Heparin stops clotting, so the lab can test plasma right away without waiting for a clot.' },
  lav: { rank: 5, name: 'Lavender', cap: '#a77bcb', add: 'EDTA', inv: [8, 10], invText: '8 to 10',
    tests: ['CBC', 'Hemoglobin A1c', 'Sed rate (ESR)', 'Reticulocyte count'], why: 'EDTA stops clotting and keeps blood cells whole, so they can be counted.' },
  gray: { rank: 6, name: 'Gray', cap: '#8b9098', add: 'Sodium fluoride and potassium oxalate', inv: [8, 10], invText: '8 to 10',
    tests: ['Glucose tolerance test', 'Lactic acid', 'Blood alcohol level'], why: 'Fluoride stops cells from using up the sugar while the tube waits.' }
};
// What goes wrong when the first tube's additive carries into the second.
function carry(first, second) {
  if (second === 'cult') return 'Cultures must come first. Germs from another tube top can get into the bottles and look like an infection.';
  if (first === 'gray') return 'Gray goes last. Its potassium oxalate and fluoride can raise potassium and damage cells in the next tube.';
  if (first === 'lav') return 'EDTA from the lavender tube can falsely raise potassium and lower calcium in the ' + TUBES[second].name.toLowerCase() + ' tube.';
  if (first === 'green') return second === 'blue' ? 'Heparin from the green tube can make clotting times look too long in the light blue tube.' : 'Heparin from the green tube can stop the serum tube from clotting.';
  return 'Clot activator from the ' + TUBES[first].name.toLowerCase() + ' tube can change the clotting tests in the light blue tube.';
}
// Full draw patients. bad = the arm to avoid. All made up.
var PATIENTS = [
  { name: 'Rosa Delgado', dob: '03/14/1980', bad: 'left', alert: 'Mastectomy on the left side', why: 'Avoid the side of a mastectomy unless the provider approves it. Fluid may not drain well there.', tests: [['PT/INR', 'blue'], ['CBC', 'lav']] },
  { name: 'Walter Kim', dob: '09/02/1955', bad: 'right', alert: 'Takes a blood thinner. Large bruise inside the right elbow', why: 'Never draw through a bruise. It hurts, and the pooled blood can change results.', tests: [['PT/INR', 'blue'], ['Complete metabolic panel', 'gold'], ['CBC', 'lav']] },
  { name: 'Luis Ferreira', dob: '11/21/1968', bad: 'left', alert: 'Dialysis fistula in the left arm', why: 'Never draw from an arm with a dialysis fistula. Damage there can cost the patient their dialysis access.', tests: [['Complete metabolic panel', 'gold'], ['Hemoglobin A1c', 'lav']] },
  { name: 'Dana Brooks', dob: '06/30/1997', bad: 'left', alert: 'IV fluids running in the left arm', why: 'IV fluid mixes into the sample and changes the results. Use the other arm.', tests: [['STAT chemistry on plasma', 'green'], ['CBC', 'lav'], ['Lactic acid', 'gray']] },
  { name: 'Priya Nair', dob: '01/08/1992', bad: 'right', alert: 'Healing burn on the right arm', why: 'Burned or scarred skin is easily infected and the veins are hard to feel. Use the other arm.', tests: [['TSH', 'gold'], ['CBC', 'lav'], ['Glucose tolerance test, fasting tube', 'gray']] },
  { name: 'Owen Clarke', dob: '04/17/1963', bad: 'right', alert: 'Right arm is swollen (edema)', why: 'Swelling hides the veins, and tissue fluid can water down the sample. Use the other arm.', tests: [['D-dimer', 'blue'], ['Lipid panel', 'gold'], ['Hemoglobin A1c', 'lav']] }
];
// Sites on the arm. feel = what the fingertip finds.
var VEINS = [
  { id: 'mc', name: 'Median cubital vein', feel: 'Bouncy and full. It sits near the middle and does not roll.', ok: true, why: 'Median cubital is the first choice. It is large, close to the skin and well anchored.' },
  { id: 'ce', name: 'Cephalic vein', feel: 'Soft and bouncy, on the thumb side. A little harder to find.', ok: false, why: 'The cephalic vein is the second choice. The median cubital felt good on this arm, so use that first.' },
  { id: 'ba', name: 'Basilic vein', feel: 'Bouncy, on the little finger side. It rolls under your finger.', ok: false, why: 'The basilic vein is the last choice. It rolls, and it lies close to an artery and a nerve.' },
  { id: 'ar', name: 'Brachial artery', feel: 'It beats against your fingertip.', ok: false, unsafe: true, why: 'A beat means an artery. Medical assistants never puncture an artery. Move to a vein.' }
];
// What now? [scene, question, [right answer first, then wrong ones], why]
var TROUBLE = [
  ['Two tubes in, the patient turns pale and sweaty and says the room is spinning.', 'What do you do first?', ['Release the tourniquet, take the needle out, press on the site and keep them from falling', 'Fill the last tube quickly', 'Leave to get a glass of water', 'Stand them up for fresh air'], 'Needle out and patient safe come first. Lower their head or lay them down, stay with them and call for help.'],
  ['As the needle goes in, the patient feels a sharp electric pain shooting to the fingers.', 'What now?', ['Stop and take the needle out right away', 'Move the needle a little to the side', 'Ask them to hold still until you finish', 'Tighten the tourniquet'], 'Shooting pain or tingling can mean a nerve was touched. Stop, press on the site, and report and document it.'],
  ['The skin around the needle swells up while a tube is filling.', 'What is happening, and what do you do?', ['A hematoma is forming. Release the tourniquet, take the needle out and press firmly', 'The vein is filling well. Keep going', 'It is an allergy. Change gloves and keep going', 'Push the needle deeper'], 'Blood is leaking into the tissue. Stop the draw and hold firm pressure.'],
  ['The needle is in, the tube is on, and no blood comes.', 'What can you try?', ['Move the needle slightly forward or back, or try a new tube', 'Probe from side to side until you hit the vein', 'Leave it in and wait two minutes', 'Slap the arm hard'], 'A small move forward or back, or a tube with fresh vacuum, often fixes it. Never probe side to side. It can hurt a nerve or artery.'],
  ['You have tried twice on this patient and have no blood.', 'What now?', ['Stop and ask another trained person to take over', 'Try a third and fourth time', 'Try the artery instead', 'Write that the patient refused'], 'Two tries is the usual limit. Get help, and follow your office policy.'],
  ['The light blue tube stopped filling halfway.', 'What do you do with it?', ['Draw a new light blue tube and fill it to the line', 'Send it. Half is enough', 'Top it up from the lavender tube', 'Add saline to the line'], 'A short light blue tube has too much citrate for the blood in it, so clotting times come out wrong.'],
  ['You are using a winged (butterfly) set and the light blue tube is first.', 'What do you do before it?', ['Draw a discard tube first', 'Draw the lavender tube first', 'Shake the light blue tube', 'Nothing. Go ahead'], 'Air in the winged set tubing takes up vacuum, so the first tube fills short. A discard tube (no additive, or another light blue) clears the air.'],
  ['The lavender tube has small clots in it.', 'What most likely went wrong?', ['It was not inverted enough right after it filled', 'It was inverted gently 8 times', 'It was drawn after the gold tube', 'It was labeled at the chair'], 'EDTA only works when it mixes with the blood. Invert gently 8 to 10 times as soon as the tube is off the holder.'],
  ['The lab calls. The sample is hemolyzed.', 'Which of these can cause that?', ['Shaking the tube hard', 'Letting the alcohol dry', 'Inverting gently', 'Releasing the tourniquet early'], 'Shaking breaks red cells open, and potassium spills out. Wet alcohol and very small needles can do it too.'],
  ['The patient takes a blood thinner. The site still oozes after you press.', 'What do you do?', ['Keep firm pressure on longer, check again before you bandage, and tell the nurse if it does not stop', 'Bandage it now and send them home', 'Bend the elbow and let them go', 'Wipe it every few seconds'], 'Blood thinners make bleeding last longer. Do not bandage or let them leave until it has stopped.'],
  ['You ask for a name and date of birth. The date does not match the lab order.', 'What now?', ['Stop and sort out the mismatch before you draw', 'Draw now and fix it later', 'Change the date on the order yourself', 'Use the name only'], 'Two identifiers must match. A sample from the wrong patient is worse than no sample.'],
  ['The patient says, "I changed my mind. I don\'t want this done."', 'What do you do?', ['Stop, stay kind, tell the provider and document it', 'Hold the arm and finish', 'Tell them they have no choice', 'Wait until they look away'], 'Patients may refuse at any time. Drawing without consent can be battery.'],
  ['The tourniquet has been on for two minutes while you looked for a vein.', 'What do you do?', ['Take it off, wait about two minutes and put it back on', 'Leave it on and hurry', 'Make it tighter', 'Ask them to pump their fist hard'], 'Past one minute, blood pools and thickens in the arm, and results change. Hard fist pumping can raise potassium.'],
  ['The patient tells you they get a rash from latex.', 'What do you do?', ['Use latex-free gloves, tourniquet and bandage', 'Use latex gloves but work fast', 'Skip gloves', 'Put lotion on the arm first'], 'Ask about latex and adhesive allergies before you touch the patient, and switch every item that has it.']
];
window.PHLEB = { TUBES: TUBES, carry: carry, PATIENTS: PATIENTS, VEINS: VEINS, TROUBLE: TROUBLE };
})();
