// Facts for the medication lab. Edit text here to match what you teach.
// Main source: AMCA CMAC study guide, section 3.06. Other details: Hartman, Medical Assisting: The Basics, Ch. 26 (book pages).
// Where the two differ, the lab follows AMCA. Every patient, order and label is made up, for training only.
(function () {
'use strict';
var RIGHTS = ['Right patient', 'Right medication', 'Right dose', 'Right route', 'Right time', 'Right reason', 'Right documentation'];

// ---- read the order: [question, order or note, [right, wrong, wrong, wrong], why] ----
var ORDERS = [
  ['What does this order mean?', 'Amoxicillin 250 mg PO TID x 10 days', ['250 mg by mouth 3 times a day for 10 days', '250 mg by mouth 2 times a day for 10 days', '250 mg into a muscle 3 times a day for 10 days', '250 mg by mouth every 3 hours for 10 days'], 'PO is by mouth. TID is 3 times a day.'],
  ['What does this order mean?', 'Metformin 500 mg PO BID with meals', ['500 mg by mouth 2 times a day with food', '500 mg by mouth 2 times a day before bed', '500 mg by mouth 4 times a day with food', '500 mg under the tongue 2 times a day'], 'BID is 2 times a day.'],
  ['What does this order mean?', 'Ibuprofen 400 mg PO q6h PRN pain', ['400 mg by mouth every 6 hours if needed for pain', '400 mg by mouth 6 times a day, even with no pain', '400 mg by mouth once, right now', '400 mg on the skin every 6 hours if needed'], 'q6h is every 6 hours. PRN is as needed.'],
  ['What does this order mean?', 'Ceftriaxone 500 mg IM STAT', ['Give 500 mg into a muscle right away', 'Give 500 mg into a vein right away', 'Give 500 mg into a muscle at bedtime', 'Give 500 mg under the skin if needed'], 'IM is intramuscular. STAT is now.'],
  ['What route does this order use?', 'Nitroglycerin 0.4 mg SL PRN chest pain', ['Under the tongue', 'Under the skin', 'Into the skin of the forearm', 'On the skin as a patch'], 'SL is sublingual. It dissolves under the tongue and is not swallowed. (p. 457)'],
  ['What route does this order use?', 'Tuberculin PPD 0.1 mL ID', ['Intradermal, just into the skin', 'Intramuscular, into a muscle', 'Subcutaneous, into the fat', 'Intranasal, into the nose'], 'ID is intradermal. It makes a small wheal. (p. 457)'],
  ['What does "subcut" mean?', 'Regular insulin 6 units subcut ac', ['Into the fat layer under the skin', 'Into the top layer of the skin', 'Into a muscle', 'Under the tongue'], 'Subcut is subcutaneous. "ac" means before meals.'],
  ['When is this medicine taken?', 'Omeprazole 20 mg PO daily ac', ['Once a day, before a meal', 'Once a day, after a meal', 'Every other day, at bedtime', 'Twice a day, before meals'], '"ac" is before meals and "pc" is after meals.'],
  ['How often is this taken?', 'Penicillin V 500 mg PO QID', ['4 times a day', 'Once a day', 'Every 4 days', '2 times a day'], 'QID is 4 times a day.'],
  ['What does NKDA on a chart mean?', 'Allergies: NKDA', ['No known drug allergies', 'No known diet advice', 'Not kept: drug allergies', 'New kidney disease alert'], 'Still ask the patient before every medication.'],
  ['Which part is missing from this order?', 'Lisinopril PO once daily for blood pressure', ['The dose', 'The route', 'How often', 'The drug name'], 'Never guess a dose. Ask the provider. A full order has the drug, strength, dose, route and how often.'],
  ['Which part is missing from this order?', 'Acetaminophen 650 mg now for headache', ['The route', 'The dose', 'The drug name', 'When to give it'], 'The route (such as PO) must be on the order. Ask the provider.'],
  ['The provider says an order out loud. What do you do?', 'A spoken order during a busy visit', ['Take it straight from the provider, read it back, and write it down at once', 'Give it now and write it down at the end of the day', 'Ask another MA what they think the provider said', 'Wait and let the next MA handle it'], 'A verbal order comes directly from a licensed provider and is documented right away. Follow your office policy on which ones you may take.'],
  ['The order is hard to read. What do you do?', 'The dose could be 1 mg or 7 mg', ['Ask the provider who wrote it before doing anything', 'Give the smaller dose to be safe', 'Give what this patient usually gets', 'Ask the patient which it should be'], 'Unclear orders always go back to the prescriber.'],
  ['Who may prescribe a medication?', 'Prescriptions and refills', ['A licensed provider, such as a physician or nurse practitioner', 'Any medical assistant with a certificate', 'The office manager', 'The medical assistant, for refills only'], 'MAs may help prepare a prescription for the provider to sign. They never prescribe or approve refills on their own.'],
  ['A patient calls for a refill. What do you do?', 'Refill request by phone', ['Record the request and send it to the provider to approve', 'Approve it, since they have taken it before', 'Tell the pharmacy to fill it under your name', 'Tell the patient to double up what is left'], 'Only the provider approves a refill. Record the request and the answer.']
];

// ---- seven rights: card = what is in front of you. a = the broken right, 'allergy' or 'none' ----
var CHECKS = [
  { order: 'Lisinopril 10 mg PO once daily', label: 'Lisinopril 10 mg tablets', you: 'The patient gives the name and date of birth that match the order.', chart: 'High blood pressure. No known drug allergies.', now: 'First dose today.', a: 'none', why: 'Every right checks out: patient, medication, dose, route, time and reason. Document after you give it.' },
  { order: 'Ibuprofen 400 mg PO now', label: 'Ibuprofen 200 mg tablets. You have 2 tablets in the cup.', you: 'Name and date of birth match.', chart: 'Knee pain. No known drug allergies.', now: 'No pain medicine today.', a: 'none', why: '2 tablets of 200 mg is 400 mg. Everything matches.' },
  { order: 'Cyanocobalamin (B12) 1,000 mcg IM today', label: 'Cyanocobalamin 1,000 mcg/mL. You drew up 1 mL.', you: 'Name and date of birth match.', chart: 'Low B12. No known drug allergies.', now: 'Monthly shot is due.', a: 'none', why: '1 mL of 1,000 mcg/mL is 1,000 mcg. Everything matches.' },
  { order: 'Acetaminophen 650 mg PO now for Maria Lopez, born 3/4/1985', label: 'Acetaminophen 325 mg. 2 tablets ready.', you: 'The person in the room says they are Maria Lopez, born 8/19/1990.', chart: 'Headache. No known drug allergies.', now: 'Order written 10 minutes ago.', a: 'Right patient', why: 'Same name, different birth date. Two identifiers must both match the order.' },
  { order: 'Hydroxyzine 25 mg PO now for itching', label: 'Hydralazine 25 mg tablets', you: 'Name and date of birth match.', chart: 'Hives. No known drug allergies.', now: 'Order written today.', a: 'Right medication', why: 'Hydroxyzine and hydralazine look and sound alike. Hydralazine lowers blood pressure.' },
  { order: 'Metoprolol 25 mg PO now', label: 'Metoprolol 100 mg tablets. 1 whole tablet in the cup.', you: 'Name and date of birth match.', chart: 'High blood pressure. No known drug allergies.', now: 'No dose yet today.', a: 'Right dose', why: 'That is 100 mg, 4 times the order. Check the strength on the label.' },
  { order: 'Ketorolac 30 mg IM now', label: 'Ketorolac 30 mg/mL. You drew up 2 mL.', you: 'Name and date of birth match.', chart: 'Back pain. No known drug allergies.', now: 'No pain medicine today.', a: 'Right dose', why: '2 mL is 60 mg. The order is 30 mg, which is 1 mL.' },
  { order: 'Promethazine 25 mg PO now', label: 'Promethazine 25 mg/mL vial for injection, drawn up in a syringe', you: 'Name and date of birth match.', chart: 'Nausea. No known drug allergies.', now: 'Order written today.', a: 'Right route', why: 'The order is by mouth. An injection vial is the wrong route.' },
  { order: 'Ondansetron 4 mg SL now', label: 'Ondansetron 4 mg tablet, made to dissolve in the mouth', you: 'Name and date of birth match. You hand them a cup of water and say "swallow it."', chart: 'Nausea. No known drug allergies.', now: 'Order written today.', a: 'Right route', why: 'SL means it dissolves under the tongue. Swallowing it with water changes the route.' },
  { order: 'Ibuprofen 600 mg PO q8h', label: 'Ibuprofen 600 mg tablet', you: 'Name and date of birth match. "I took the one from you 2 hours ago."', chart: 'Sprain. No known drug allergies.', now: 'The record shows a dose 2 hours ago.', a: 'Right time', why: 'q8h means 8 hours between doses. Only 2 have passed.' },
  { order: 'Cyanocobalamin (B12) 1,000 mcg IM once a month', label: 'Cyanocobalamin 1,000 mcg/mL', you: 'Name and date of birth match.', chart: 'Low B12.', now: 'The record shows this month\'s shot was given 3 days ago.', a: 'Right time', why: 'The next dose is not due for about a month. Tell the provider.' },
  { order: 'Metformin 500 mg PO now', label: 'Metformin 500 mg tablet', you: 'Name and date of birth match. "I do not have diabetes. I came in for an ear ache."', chart: 'Ear pain. No diabetes listed.', now: 'Order written today.', a: 'Right reason', why: 'Nothing in the chart calls for a diabetes medicine. Stop and check with the provider.' },
  { order: 'Levothyroxine 50 mcg PO once daily', label: 'Levothyroxine 50 mcg tablet', you: 'Name and date of birth match. "Why would I take that? My thyroid is fine."', chart: 'Visit for a rash. No thyroid problem listed.', now: 'Order written today.', a: 'Right reason', why: 'The drug does not fit the diagnosis. The order may be on the wrong chart.' },
  { order: 'Tdap 0.5 mL IM today', label: 'Tdap vaccine, 0.5 mL', you: 'Name and date of birth match. You have not given it yet.', chart: 'Well visit. No known drug allergies.', now: 'A coworker says, "Chart it as given now so you do not forget."', a: 'Right documentation', why: 'Chart only after it is given. A record of a dose that never happened is as dangerous as a missing one.' },
  { order: 'Ceftriaxone 500 mg IM now', label: 'Ceftriaxone for injection', you: 'Name and date of birth match. "Penicillin and cephalosporins closed my throat once."', chart: 'Infection. Allergy: cephalosporins.', now: 'Order written today.', a: 'allergy', why: 'Ceftriaxone is a cephalosporin. Do not give it. Tell the provider right away. (p. 452)' },
  { order: 'Amoxicillin 500 mg PO now', label: 'Amoxicillin 500 mg capsule', you: 'Name and date of birth match. "I get hives from penicillin."', chart: 'Sinus infection. Allergy list is blank.', now: 'Order written today.', a: 'allergy', why: 'Amoxicillin is a penicillin. A blank list does not clear it. Stop, tell the provider and update the chart.' }
];

// ---- sites and needles ----
// angle in degrees. Needle sizes are the Hartman ranges, inside the AMCA overall range of 18 to 25 gauge and 1/2 to 1 1/2 inches.
var ROUTES = {
  ID: { n: 'Intradermal (ID)', angle: 10, say: '5 to 15 degrees, almost flat', gauge: '25 to 27 gauge', len: '1/4 to 5/8 inch', sites: 'Inner forearm (also upper back or upper arm)', vol: 'about 0.1 mL' },
  SC: { n: 'Subcutaneous (subcut)', angle: 45, say: '45 degrees (90 with a lot of fatty tissue)', gauge: '23 to 25 gauge', len: '1/2 to 5/8 inch', sites: 'Back or side of the upper arm, abdomen, front of the thigh', vol: '0.5 to 1 mL' },
  IM: { n: 'Intramuscular (IM)', angle: 90, say: '90 degrees', gauge: '22 to 25 gauge', len: '5/8 to 1 1/2 inches', sites: 'Deltoid, ventrogluteal (side of the hip), vastus lateralis (thigh)', vol: '1 to 2 mL is common for adults' }
};
// Spots on the figure: letter, name, x, y.
var SITES = [
  ['A', 'Deltoid', 100, 112], ['B', 'Back or side of the upper arm (triceps area)', 236, 140], ['C', 'Inner forearm', 76, 204],
  ['D', 'Abdomen', 150, 196], ['E', 'Ventrogluteal', 204, 236], ['F', 'Vastus lateralis', 115, 316]
];
// [question, [right, wrong...], why]
var EQUIP = [
  ['Which needle number is the thinnest?', ['27 gauge', '18 gauge', '22 gauge', '23 gauge'], 'The bigger the gauge number, the smaller the needle opening.'],
  ['Which site is best for a shot in a 6-month-old?', ['Vastus lateralis', 'Deltoid', 'Inner forearm', 'Back of the upper arm'], 'The thigh muscle is used for children under 3. The deltoid is for age 3 and up.'],
  ['Where is the deltoid injection given?', ['In the center of the muscle, 2 to 3 finger widths below the shoulder bone', 'At the bend of the elbow', 'On top of the shoulder bone', 'Just above the elbow on the inside'], 'Find the bone at the top of the arm first. (p. 477)'],
  ['Why is the ventrogluteal site preferred at the hip?', ['It is away from major nerves and blood vessels', 'It needs no alcohol', 'It can be given through clothing', 'It takes only the shortest needle'], 'That makes it the safer choice near the buttocks. (p. 478)'],
  ['Which syringe is used for insulin?', ['An insulin syringe, marked in units', 'A 3 mL syringe, marked in mL', 'A 10 mL syringe', 'An oral syringe'], 'Insulin is measured in units. It is high-alert, so a second qualified person checks it.'],
  ['What do you use to give a small child a liquid by mouth?', ['An oral syringe marked in mL', 'A kitchen teaspoon', 'An injection syringe with the needle on', 'An insulin syringe'], 'Kitchen spoons are not accurate. An oral syringe has no needle.'],
  ['On the CMAC, you have just inserted an IM needle. What comes before injecting?', ['Pull back on the plunger to check for blood', 'Rub the skin around the needle', 'Turn the needle halfway round', 'Let go of the syringe'], 'The study guide has you check for blood, and start over at a new site if you see it. CDC says not to do this with vaccines, so follow office policy at work.'],
  ['What is the Z-track method for?', ['Keeping the medicine in the muscle so it does not leak into the tissue above', 'Making a wheal in the skin', 'Giving a shot without a needle', 'Giving two medicines at once'], 'Pull the skin to the side and hold it, inject, then let go. (p. 479)'],
  ['You finish an ID injection and see a small wheal. What do you do?', ['Leave it alone and do not rub it', 'Massage it until it flattens', 'Inject again nearby', 'Cover it with a tight bandage'], 'The wheal shows it went into the skin. Rubbing spreads the medicine. (p. 476)'],
  ['How do you handle a used needle?', ['Turn on the safety device and put it straight into the sharps container', 'Recap it with two hands', 'Bend it, then throw it in the trash', 'Set it on the tray until the visit ends'], 'Never recap, bend or break a used needle.'],
  ['When is a sharps container replaced?', ['When it is about three quarters full', 'Only when nothing more fits', 'Once a year, no matter what', 'When a needle sticks out'], 'Seal it, label it and have it removed as medical waste.'],
  ['You stick yourself with a used needle. What do you do first?', ['Wash the area and report it right away under office policy', 'Finish your shift and report it tomorrow', 'Say nothing if it did not bleed much', 'Put a bandage on and keep working'], 'Needlestick follow-up works best when it starts fast.']
];

// ---- common medications (AMCA study guide list): [generic, class, used for] ----
var DRUGS = [
  ['Atorvastatin', 'Antihyperlipidemic (statin)', 'High cholesterol'],
  ['Levothyroxine', 'Thyroid hormone', 'Low thyroid'],
  ['Lisinopril', 'ACE inhibitor', 'High blood pressure and heart failure'],
  ['Metformin', 'Biguanide', 'Diabetes'],
  ['Metoprolol', 'Beta blocker', 'High blood pressure, angina and heart failure'],
  ['Amlodipine', 'Calcium channel blocker', 'High blood pressure and angina'],
  ['Albuterol', 'Beta agonist (bronchodilator)', 'Asthma'],
  ['Omeprazole', 'Proton pump inhibitor', 'Acid reflux and ulcers'],
  ['Losartan', 'Angiotensin receptor blocker', 'High blood pressure and kidney damage from diabetes'],
  ['Gabapentin', 'Anticonvulsant', 'Nerve pain and seizures'],
  ['Hydrochlorothiazide', 'Diuretic', 'High blood pressure and swelling'],
  ['Sertraline', 'Serotonin reuptake inhibitor', 'Depression and panic disorder'],
  ['Montelukast', 'Leukotriene receptor antagonist', 'Asthma'],
  ['Acetaminophen', 'Analgesic', 'Pain and fever'],
  ['Hydrocodone', 'Opioid', 'Pain'],
  ['Furosemide', 'Diuretic', 'Swelling from heart, liver or kidney disease, and high blood pressure']
];
// [question, [right, wrong...], why]
var SAFETY_DRUGS = [
  ['What is the most acetaminophen an adult should have in one day?', ['4,000 mg', '10,000 mg', '6,500 mg', '8,000 mg'], 'Too much damages the liver. Check other medicines that also contain it.'],
  ['A patient takes hydrocodone. Which side effect is most dangerous?', ['Slow or weak breathing', 'Dry skin', 'Hair growth', 'Sneezing'], 'Opioids can slow breathing and can be addictive.'],
  ['A patient on lisinopril has a swollen tongue and lips. What do you do?', ['Get the provider right away', 'Schedule a visit next week', 'Tell them to drink water', 'Tell them this is expected'], 'This can be angioedema, which can close the airway.'],
  ['What should a patient do after using an inhaled steroid?', ['Rinse the mouth', 'Lie flat for an hour', 'Eat a large meal', 'Use it again'], 'Rinsing helps prevent thrush, a mouth infection. (p. 452)']
];
// ---- storage, law, records, vaccines and errors: [question, [right, wrong...], why] ----
var SAFE = [
  ['How must controlled medications be stored?', ['Double locked, with a count kept', 'In the exam room drawer', 'With the samples at the front desk', 'In the staff refrigerator'], 'Two locks, a count and records of every dose. (p. 460)'],
  ['Which agency oversees controlled substances?', ['DEA', 'OSHA', 'CDC', 'CMS'], 'The Drug Enforcement Administration enforces the Controlled Substances Act.'],
  ['Which agency approves drugs and runs MedWatch?', ['FDA', 'DEA', 'OSHA', 'The state medical board'], 'Serious reactions to drugs can be reported to FDA MedWatch.'],
  ['Where is a bad reaction to a vaccine reported?', ['VAERS', 'MedWatch only', 'The DEA', 'The patient\'s insurer'], 'VAERS is the Vaccine Adverse Event Reporting System.'],
  ['What temperature does a refrigerated vaccine need?', ['2 to 8 degrees Celsius', '-10 to 0 degrees Celsius', '10 to 15 degrees Celsius', 'Room temperature'], 'This is the cold chain. Check and log the temperature.'],
  ['What must a patient get before each vaccine?', ['A Vaccine Information Statement (VIS)', 'A copy of the whole chart', 'A prescription bottle', 'A bill'], 'Chart the VIS edition date and the date you gave it.'],
  ['After a vaccine, how long is the patient usually watched?', ['15 minutes', '2 minutes', '2 hours', 'No watching is needed'], 'Severe allergic reactions often start quickly.'],
  ['After a shot, a patient wheezes, has hives and feels faint. What is it?', ['Anaphylaxis: call for the provider and follow the emergency plan, with epinephrine ready', 'A normal side effect: send them home', 'Nervousness: ask them to wait in the car', 'A sore arm: offer ice'], 'This is an emergency. The guide gives 0.3 mg epinephrine IM, given on a provider\'s order or protocol.'],
  ['You realize you gave the wrong dose. What do you do first?', ['Check on the patient and tell the provider right away', 'Change the chart to match what you gave', 'Wait to see if anything happens', 'Tell only a coworker'], 'Then document what happened and complete an incident report.'],
  ['A patient refuses a medication. What do you do?', ['Tell the provider and chart the refusal', 'Hide it in a drink', 'Chart it as given', 'Say nothing'], 'Patients may refuse. The provider needs to know.'],
  ['What do you do with an expired medication?', ['Remove it and dispose of it by office policy', 'Use it first before it gets older', 'Give it to a patient as a free sample', 'Leave it with the current stock'], 'Disposal is documented. Controlled drugs need a witness. (p. 460)'],
  ['A prepared controlled drug is refused. How is it discarded?', ['With a second staff member as witness, and recorded', 'By you alone, with no record', 'Put back in the bottle', 'Taken home to a drop box'], 'Every dose of a controlled drug must be accounted for. (p. 460)'],
  ['How are oral and topical medicines stored?', ['Separately from each other', 'Mixed together by color', 'In the same open bin', 'In unmarked cups'], 'Keeping internal and external drugs apart prevents mix-ups.'],
  ['Which is high-alert and often needs a second person to check it?', ['Insulin', 'A throat lozenge', 'Hand lotion', 'Saline nose spray'], 'Insulin and blood thinners can do serious harm if wrong.']
];
// ---- patient teaching and records are part of charting ----
var CHARTQ = [
  ['You forgot to chart a dose this morning. What do you do?', ['Add a late entry now, marked as late, with the real time it was given', 'Back-date it so it looks on time', 'Leave it out', 'Ask the patient to remember it'], 'A dose that is not charted counts as not given, and could be given twice.'],
  ['You wrote the wrong site in a paper chart. How do you fix it?', ['One line through it, write the correction, then date and initial', 'Cover it with correction fluid', 'Scribble it out completely', 'Tear out the page'], 'The first entry must stay readable.'],
  ['Which is written correctly?', ['0.5 mg', '.5 mg', '0.50 mg', '.50 mg'], 'Put a zero before the decimal point and none after it, so a dose is not read 10 times too big.'],
  ['When do you chart a medication?', ['Right after you give it', 'Before you give it', 'At the end of the week', 'Only if there is a reaction'], 'Chart right away, and only what you gave yourself.']
];

// ---- dose math ----
// Tablets: drug, strength, unit of strength, ordered amount, ordered unit, scored (may be split)
var TABS = [
  ['Acetaminophen', 325, 'mg', 650, 'mg'], ['Ibuprofen', 200, 'mg', 600, 'mg'], ['Ibuprofen', 200, 'mg', 400, 'mg'], ['Lisinopril', 10, 'mg', 20, 'mg'],
  ['Atorvastatin', 20, 'mg', 40, 'mg'], ['Metformin', 500, 'mg', 1, 'g'], ['Amoxicillin', 250, 'mg', 0.5, 'g'], ['Levothyroxine', 50, 'mcg', 0.1, 'mg'],
  ['Levothyroxine', 25, 'mcg', 0.075, 'mg'], ['Furosemide', 40, 'mg', 20, 'mg', 1], ['Hydrochlorothiazide', 25, 'mg', 12.5, 'mg', 1], ['Metoprolol', 50, 'mg', 25, 'mg', 1],
  ['Sertraline', 50, 'mg', 75, 'mg', 1], ['Prednisone', 10, 'mg', 30, 'mg'], ['Gabapentin', 300, 'mg', 600, 'mg']
];
// Liquids by mouth: drug, mg, per mL, ordered mg
var LIQUIDS = [
  ['Amoxicillin', 125, 5, 250], ['Amoxicillin', 250, 5, 500], ['Amoxicillin', 400, 5, 600], ['Acetaminophen', 160, 5, 320], ['Acetaminophen', 160, 5, 240],
  ['Ibuprofen', 100, 5, 150], ['Ibuprofen', 100, 5, 200], ['Diphenhydramine', 12.5, 5, 25], ['Cephalexin', 250, 5, 375], ['Ondansetron', 4, 5, 2]
];
// Injections: drug, amount, unit, per mL, ordered, route
var SHOTS = [
  ['Cyanocobalamin (B12)', 1000, 'mcg', 1, 500, 'IM'], ['Ketorolac', 30, 'mg', 1, 15, 'IM'], ['Dexamethasone', 4, 'mg', 1, 8, 'IM'], ['Dexamethasone', 10, 'mg', 1, 5, 'IM'],
  ['Diphenhydramine', 50, 'mg', 1, 25, 'IM'], ['Methylprednisolone acetate', 40, 'mg', 1, 60, 'IM'], ['Epinephrine', 1, 'mg', 1, 0.3, 'IM'], ['Medroxyprogesterone', 150, 'mg', 1, 150, 'IM'],
  ['Heparin', 10000, 'units', 1, 5000, 'subcut']
];
// Weight-based: drug, mg per kg, doses per day (0 = a single dose), mg, per mL, weights in kg
var WEIGHT = [
  ['Acetaminophen', 15, 0, 160, 5, [8, 16, 24]], ['Ibuprofen', 10, 0, 100, 5, [10, 15, 20, 25, 30]],
  ['Amoxicillin', 40, 2, 400, 5, [10, 16, 20, 24, 30]], ['Cephalexin', 30, 3, 250, 5, [15, 20, 25, 30]]
];
// Unit changes: from amount, from unit, to unit, answer
var UNITS = [
  [0.25, 'g', 'mg', 250], [1.5, 'g', 'mg', 1500], [500, 'mg', 'g', 0.5], [0.05, 'mg', 'mcg', 50], [250, 'mcg', 'mg', 0.25], [2, 'mg', 'mcg', 2000],
  [2, 'tsp', 'mL', 10], [1, 'tbsp', 'mL', 15], [1, 'fl oz', 'mL', 30], [0.5, 'L', 'mL', 500], [44, 'lb', 'kg', 20], [55, 'lb', 'kg', 25], [154, 'lb', 'kg', 70], [30, 'kg', 'lb', 66]
];

// ---- full cases ----
// labels: the first is the one to use. Each other label is [name, strength, expires, why it is wrong].
// draw: syringe to fill and how much. equip: right first.
var CASES = [
  { id: 'ibu', name: 'Dana Whitfield', dob: '04/12/1979', age: '47 years', dx: 'Knee sprain', allergy: 'No known drug allergies', drug: 'Ibuprofen', order: 'Ibuprofen 600 mg PO now', mean: '600 mg by mouth, one dose now',
    labels: [['Ibuprofen', '200 mg tablets', '08/2029'], ['Ibuprofen', '800 mg tablets', '08/2029', 'wrong strength for this count'], ['Ibuprofen', '200 mg tablets', '03/2025', 'expired'], ['Ibandronate', '150 mg tablets', '08/2029', 'a different drug with a look-alike name']],
    calc: { q: 'How many tablets do you give?', a: 3, unit: 'tablets', work: '600 mg ÷ 200 mg = 3 tablets.' }, route: 'PO', say: 'Stayed with them and watched them swallow all 3', reason: 'knee pain' },
  { id: 'apap', name: 'Theo Banks', dob: '02/03/2022', age: '4 years', dx: 'Fever', allergy: 'No known drug allergies', weight: '35.2 lb', drug: 'Acetaminophen', order: 'Acetaminophen 15 mg/kg PO now', mean: '15 mg for each kg of body weight, by mouth, one dose now',
    labels: [['Acetaminophen', '160 mg/5 mL oral liquid', '05/2029'], ['Acetaminophen', '500 mg tablets', '05/2029', 'a solid tablet, wrong form for this child'], ['Acetaminophen', '160 mg/5 mL oral liquid', '01/2025', 'expired'], ['Acetazolamide', '250 mg tablets', '05/2029', 'a different drug with a look-alike name']],
    calc: { q: 'How many mL do you draw up?', a: 7.5, unit: 'mL', work: '35.2 lb ÷ 2.2 = 16 kg. 16 kg × 15 mg = 240 mg. 240 mg ÷ 160 mg × 5 mL = 7.5 mL.' }, draw: ['oral', 7.5], route: 'PO', say: 'Child swallowed it all', reason: 'fever' },
  { id: 'tdap', name: 'Priya Raman', dob: '09/27/1998', age: '28 years', dx: 'Cut on the hand, last tetanus shot 11 years ago', allergy: 'No known drug allergies', drug: 'Tdap vaccine', order: 'Tdap 0.5 mL IM today', mean: '0.5 mL into a muscle, one dose today',
    labels: [['Tdap vaccine', '0.5 mL single dose', '06/2029'], ['DTaP vaccine', '0.5 mL single dose', '06/2029', 'the young child vaccine, a look-alike name'], ['Tdap vaccine', '0.5 mL single dose', '02/2025', 'expired'], ['Td vaccine', '0.5 mL single dose', '06/2029', 'not what was ordered']],
    calc: { q: 'How many mL do you give?', a: 0.5, unit: 'mL', work: 'The order is 0.5 mL, and one dose is 0.5 mL.' }, draw: ['three', 0.5], route: 'IM', site: 'Deltoid', equip: ['3 mL syringe, 23 gauge, 1 inch needle', '1 mL syringe, 27 gauge, 3/8 inch needle', '10 mL syringe, 18 gauge, 1 1/2 inch needle', 'Oral syringe, no needle'], vaccine: true, say: 'No reaction after 15 minutes', reason: 'tetanus protection after a cut' },
  { id: 'infant', name: 'Mila Ortiz', dob: '10/15/2026', age: '2 months', dx: 'Well baby visit', allergy: 'No known drug allergies', drug: 'DTaP vaccine', order: 'DTaP 0.5 mL IM today', mean: '0.5 mL into a muscle, one dose today',
    labels: [['DTaP vaccine', '0.5 mL single dose', '07/2029'], ['Tdap vaccine', '0.5 mL single dose', '07/2029', 'for older children and adults, a look-alike name'], ['DTaP vaccine', '0.5 mL single dose', '04/2025', 'expired'], ['DT vaccine', '0.5 mL single dose', '07/2029', 'not what was ordered']],
    calc: { q: 'How many mL do you give?', a: 0.5, unit: 'mL', work: 'The order is 0.5 mL, and one dose is 0.5 mL.' }, draw: ['one', 0.5], route: 'IM', site: 'Vastus lateralis', equip: ['1 mL syringe, 25 gauge, 1 inch needle', '3 mL syringe, 18 gauge, 1 1/2 inch needle', '1 mL syringe, 27 gauge, 1/4 inch needle', 'Insulin syringe'], vaccine: true, say: 'No reaction after 15 minutes', reason: 'routine vaccine' },
  { id: 'dex', name: 'Marcus Hill', dob: '01/08/1981', age: '45 years', dx: 'Severe poison ivy rash', allergy: 'Sulfa (hives)', drug: 'Dexamethasone', order: 'Dexamethasone 8 mg IM now', mean: '8 mg into a muscle, one dose now',
    labels: [['Dexamethasone', '4 mg/mL for injection', '09/2029'], ['Dexamethasone', '4 mg tablets', '09/2029', 'tablets, and the order is for an injection'], ['Dexamethasone', '4 mg/mL for injection', '05/2025', 'expired'], ['Dexmedetomidine', '100 mcg/mL for injection', '09/2029', 'a different drug with a look-alike name']],
    calc: { q: 'How many mL do you draw up?', a: 2, unit: 'mL', work: '8 mg ÷ 4 mg per mL = 2 mL.' }, draw: ['three', 2], route: 'IM', site: 'Ventrogluteal', equip: ['3 mL syringe, 22 gauge, 1 1/2 inch needle', '1 mL syringe, 27 gauge, 3/8 inch needle', '3 mL syringe, 25 gauge, 1/4 inch needle', 'Insulin syringe'], say: 'Tolerated well, no reaction', reason: 'rash and swelling' },
  { id: 'mmr', name: 'Jordan Ellis', dob: '06/30/2007', age: '19 years', dx: 'College health form, needs MMR', allergy: 'No known drug allergies', drug: 'MMR vaccine', order: 'MMR 0.5 mL subcut today', mean: '0.5 mL into the fat under the skin, one dose today',
    labels: [['MMR vaccine', '0.5 mL after mixing', '11/2029'], ['MMRV vaccine', '0.5 mL after mixing', '11/2029', 'it also has chickenpox vaccine, which was not ordered'], ['MMR vaccine', '0.5 mL after mixing', '06/2025', 'expired'], ['MenACWY vaccine', '0.5 mL single dose', '11/2029', 'a different vaccine']],
    calc: { q: 'How many mL do you give?', a: 0.5, unit: 'mL', work: 'The order is 0.5 mL, and one dose is 0.5 mL.' }, draw: ['three', 0.5], route: 'SC', site: 'Back or side of the upper arm (triceps area)', equip: ['3 mL syringe, 25 gauge, 5/8 inch needle', '3 mL syringe, 18 gauge, 1 1/2 inch needle', '10 mL syringe, 22 gauge, 1 1/2 inch needle', 'Oral syringe, no needle'], vaccine: true, say: 'No reaction after 15 minutes', reason: 'school requirement' },
  { id: 'ins', name: 'Elena Novak', dob: '11/19/1958', age: '68 years', dx: 'Type 2 diabetes, blood sugar 268 before lunch', allergy: 'Latex (itching)', drug: 'Regular insulin', order: 'Regular insulin 6 units subcut now, before lunch', mean: '6 units into the fat under the skin, now, before the meal',
    labels: [['Regular insulin', 'U-100 (100 units/mL)', '10/2029'], ['NPH insulin', 'U-100 (100 units/mL)', '10/2029', 'a different, slower insulin'], ['Regular insulin', 'U-100 (100 units/mL)', '07/2025', 'expired'], ['Regular insulin', 'U-500 (500 units/mL)', '10/2029', '5 times as strong']],
    calc: { q: 'How many units do you draw up?', a: 6, unit: 'units', work: 'Draw 6 units on a U-100 insulin syringe. A second qualified person checks it.' }, draw: ['insulin', 6], route: 'SC', site: 'Abdomen', equip: ['U-100 insulin syringe', '3 mL syringe, 22 gauge, 1 1/2 inch needle', '1 mL tuberculin syringe, 27 gauge, 3/8 inch needle', '10 mL syringe'], second: true, say: 'Tolerated well, lunch given after', reason: 'high blood sugar' },
  { id: 'ppd', name: 'Sam Okoye', dob: '03/22/2001', age: '25 years', dx: 'New job health screening', allergy: 'No known drug allergies', drug: 'Tuberculin PPD', order: 'Tuberculin PPD 0.1 mL ID today', mean: '0.1 mL into the skin, one test today',
    labels: [['Tuberculin PPD', '5 TU per 0.1 mL', '12/2028'], ['Td vaccine', '0.5 mL single dose', '12/2028', 'a tetanus vaccine, not a TB test'], ['Tuberculin PPD', '5 TU per 0.1 mL', '08/2025', 'expired'], ['Tdap vaccine', '0.5 mL single dose', '12/2028', 'a vaccine, not a TB test']],
    calc: { q: 'How many mL do you draw up?', a: 0.1, unit: 'mL', work: 'The order is 0.1 mL.' }, draw: ['one', 0.1], route: 'ID', site: 'Inner forearm', equip: ['1 mL tuberculin syringe, 27 gauge, 3/8 inch needle', '3 mL syringe, 22 gauge, 1 1/2 inch needle', '10 mL syringe, 18 gauge, 1 inch needle', 'Oral syringe, no needle'], say: 'Wheal formed. Told to return in 48 to 72 hours to have it read', reason: 'job screening' }
];
// Syringes to fill. max and step in the unit shown, label = how often a number is printed.
var SYRINGES = {
  one: { n: '1 mL syringe', max: 1, step: 0.01, label: 0.1, mid: 0.05, unit: 'mL' },
  three: { n: '3 mL syringe', max: 3, step: 0.1, label: 0.5, mid: 0.5, unit: 'mL' },
  insulin: { n: 'U-100 insulin syringe (50 units)', max: 50, step: 1, label: 5, mid: 5, unit: 'units' },
  oral: { n: '10 mL oral syringe', max: 10, step: 0.25, label: 1, mid: 0.5, unit: 'mL' }
};

window.MED = { RIGHTS: RIGHTS, ORDERS: ORDERS, CHECKS: CHECKS, ROUTES: ROUTES, SITES: SITES, EQUIP: EQUIP, DRUGS: DRUGS, SAFETY_DRUGS: SAFETY_DRUGS, SAFE: SAFE, CHARTQ: CHARTQ,
  TABS: TABS, LIQUIDS: LIQUIDS, SHOTS: SHOTS, WEIGHT: WEIGHT, UNITS: UNITS, CASES: CASES, SYRINGES: SYRINGES };
})();
