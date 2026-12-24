// Fictional patients for the live clinic. No real people.
// chart = what the office has on file before the visit (may be out of date).
// now   = what is true today (what the patient says and what the card shows at the desk).
// vit   = the readings the rooming MA gets when they measure.
// plan  = Dr. Patel's suggested plan; the teacher can use it or change it.
window.LIVE = window.LIVE || {};

// In-office orders the clinical MA carries out.
// steps: [text, true if it belongs in the procedure]
LIVE.ORDERS = {
  strep: { name: 'Rapid strep test', code: '87880', kind: 'pick', options: ['Positive', 'Negative'],
    steps: [['Check the order and confirm name and date of birth', 1], ['Wash hands and put on gloves', 1], ['Swab the back of the throat and both tonsils', 1], ['Run the test and wait the full time in the kit directions', 1], ['Record the result, the time, and your initials', 1],
      ['Touch the tongue with the swab so it gets enough sample', 0], ['Read the result as soon as one line shows', 0], ['Tell the patient the diagnosis', 0]] },
  ua: { name: 'Urine dipstick', code: '81002', kind: 'pick', options: ['Negative', 'Positive for nitrite and leukocytes', 'Positive for glucose'],
    steps: [['Check the order and confirm name and date of birth', 1], ['Give clean-catch midstream directions and a labeled cup', 1], ['Put on gloves and dip the strip fully, then remove it', 1], ['Read each pad at the time on the bottle chart', 1], ['Record the results and your initials', 1],
      ['Let the sample sit for 3 hours before testing', 0], ['Read all pads at once after 10 minutes', 0], ['Pour the sample back into the toilet before testing', 0]] },
  glucose: { name: 'Fingerstick blood glucose', code: '82962', kind: 'number', unit: 'mg/dL',
    steps: [['Check the order and confirm name and date of birth', 1], ['Wash hands, put on gloves, and clean the side of the fingertip with alcohol', 1], ['Let the alcohol dry, then puncture with a lancet', 1], ['Wipe away the first drop and use the next drop on the strip', 1], ['Put the lancet in the sharps container and record the reading', 1],
      ['Puncture the center pad of the finger', 0], ['Squeeze the finger hard to get more blood', 0], ['Recap the lancet before throwing it away', 0]] },
  ekg: { name: '12-lead EKG', code: '93000', kind: 'pick', options: ['Normal sinus rhythm', 'Sinus tachycardia', 'Tracing has artifact, repeat needed'],
    steps: [['Check the order and confirm name and date of birth', 1], ['Explain the test and give a gown open in the front', 1], ['Place the 10 electrodes, with V1 at the 4th intercostal space right of the sternum', 1], ['Ask the patient to lie still and breathe normally', 1], ['Run the tracing, check it for artifact, and give it to Dr. Patel', 1],
      ['Put V1 on the left arm', 0], ['Have the patient talk during the tracing to stay relaxed', 0], ['Read the EKG to the patient', 0]] },
  neb: { name: 'Nebulizer treatment (albuterol)', code: '94640', supply: 'J7613', kind: 'number', unit: 'SpO2 % after',
    steps: [['Check the order and do the rights of medication administration', 1], ['Check the medicine name, dose and expiration date three times', 1], ['Have the patient sit up and seal lips around the mouthpiece', 1], ['Run until the mist stops, then recheck pulse and SpO2', 1], ['Chart the medicine, dose, time, response and your initials', 1],
      ['Have the patient lie flat during the treatment', 0], ['Use a medicine that is past its date if it looks clear', 0], ['Skip the pulse check after the treatment', 0]] },
  vision: { name: 'Vision screening (Snellen)', code: '99173', kind: 'text', unit: 'OD / OS, e.g. 20/30 / 20/40',
    steps: [['Check the order and confirm name and date of birth', 1], ['Have the patient stand 20 feet from the chart', 1], ['Test one eye at a time with the other eye covered', 1], ['Start at the top and go down until they miss more than half a line', 1], ['Record each eye as a fraction, with glasses or without', 1],
      ['Let the patient squint to read smaller letters', 0], ['Test both eyes open first and skip single eyes', 0], ['Stand the patient 10 feet away', 0]] },
  hcg: { name: 'Urine pregnancy test', code: '81025', kind: 'pick', options: ['Positive', 'Negative'],
    steps: [['Check the order and confirm name and date of birth', 1], ['Give a labeled cup for a urine sample', 1], ['Put on gloves and add the drops the kit asks for', 1], ['Wait the full time in the kit directions', 1], ['Record the result and tell Dr. Patel, not the patient', 1],
      ['Read it right away', 0], ['Tell the patient the result before Dr. Patel sees it', 0], ['Use a cup without a label', 0]] }
};

LIVE.REFERRALS = ['None', 'Physical therapy', 'Ophthalmology (eye doctor)', 'Cardiology', 'Dermatology', 'Neurology', 'Outside lab: urine culture'];
LIVE.FOLLOWUPS = ['As needed', '1 week', '2 weeks', '4 weeks', '3 months', '1 year'];

// Diagnoses Dr. Patel can pick. ICD-10-CM.
LIVE.DX = [
  ['J02.0', 'Strep pharyngitis'],
  ['J45.909', 'Asthma, unspecified, uncomplicated'],
  ['N39.0', 'Urinary tract infection, site not specified'],
  ['E11.9', 'Type 2 diabetes without complications'],
  ['R00.2', 'Palpitations'],
  ['M54.50', 'Low back pain, unspecified'],
  ['R51.9', 'Headache, unspecified'],
  ['L25.9', 'Contact dermatitis, unspecified cause'],
  ['I10', 'Essential (primary) hypertension'],
  ['R05.9', 'Cough, unspecified'],
  ['R10.2', 'Pelvic and perineal pain'],
  ['Z32.02', 'Pregnancy test negative']
];

// Office visit codes the checkout student picks from.
LIVE.EM = [['99202', 'New patient, straightforward'], ['99203', 'New patient, low complexity'], ['99204', 'New patient, moderate complexity'], ['99212', 'Established patient, straightforward'], ['99213', 'Established patient, low complexity'], ['99214', 'Established patient, moderate complexity']];

LIVE.PLANS = {
  'Harbor Health PPO': { copay: 25 }, 'Evergreen HMO': { copay: 15 }, 'Connecticut Medicaid': { copay: 0 }, 'Sunrise Medicare Advantage': { copay: 10 }, 'Self-pay': { copay: 75 }
};

// Normal adult ranges used to grade "flag for Dr. Patel", from the AMCA CMAC Study Guide, section 3.04.6.
LIVE.NORMAL = { temp: [97.8, 99.1], pulse: [60, 100], resp: [12, 20], sys: [90, 120], dia: [60, 80], spo2: [95, 100], pain: [0, 3] };

LIVE.CASES = [
  { id: 'c1', isNew: false,
    chart: { first: 'Maya', last: 'Ortiz', dob: '04/12/2001', phone: '860-555-0142', addr: '18 Pine St, Bristol, CT', plan: 'Harbor Health PPO', member: 'HHP448210' },
    now: { addr: '72 Maple Ave, Bristol, CT', phone: '860-555-0142', plan: 'Harbor Health PPO', member: 'HHP448210', changeSay: 'I moved last month. I live at 72 Maple Ave in Bristol now.' },
    cc: 'My throat is really sore and it hurts to swallow.', ccKey: /throat|swallow/i,
    hpi: 'It started two days ago. I had a fever last night.', meds: 'Just a daily vitamin.', medKey: [/vitamin/i], allergy: 'No known allergies.', allergyKey: /no|nka|none/i,
    vit: { temp: 101.4, pulse: 96, resp: 18, sys: 118, dia: 76, spo2: 98, ht: '5 ft 4 in', wt: 138, pain: 6 },
    plan: { dx: 'J02.0', em: '99213', orders: ['strep'], referral: 'None', follow: 'As needed', rx: { drug: 'Amoxicillin 500 mg capsule', sig: 'Take 1 capsule by mouth twice a day for 10 days. Finish all of it.', qty: '20 (twenty) capsules', refills: '0' }, note: 'Sore throat and fever 2 days. Tonsils red and swollen. Rapid strep ordered.' },
    results: { strep: 'Positive' } },
  { id: 'c2', isNew: false,
    chart: { first: 'Daniel', last: 'Kim', dob: '09/30/1994', phone: '860-555-0177', addr: '5 Oak Ridge Rd, Plainville, CT', plan: 'Evergreen HMO', member: 'EVG301772' },
    now: { addr: '5 Oak Ridge Rd, Plainville, CT', phone: '860-555-0177', plan: 'Harbor Health PPO', member: 'HHP590031', changeSay: 'I changed jobs, so I have new insurance. Here is the new card.' },
    cc: 'I have been wheezing and I get out of breath on stairs.', ccKey: /wheez|breath/i,
    hpi: 'For three days, since I got a cold. My inhaler at home is empty.', meds: 'Albuterol inhaler, but it ran out.', medKey: [/albuterol|inhaler/i], allergy: 'Cats make me sneeze. No drug allergies.', allergyKey: /cat/i,
    vit: { temp: 98.9, pulse: 104, resp: 24, sys: 122, dia: 78, spo2: 93, ht: '5 ft 10 in', wt: 172, pain: 2 },
    plan: { dx: 'J45.909', em: '99213', orders: ['neb'], referral: 'None', follow: '1 week', rx: { drug: 'Albuterol HFA inhaler, 90 mcg per puff', sig: 'Inhale 2 puffs by mouth every 4 to 6 hours as needed for wheezing or shortness of breath.', qty: '1 inhaler', refills: '1' }, note: 'Wheezing both lungs. Nebulizer given in office. Refill sent for albuterol.' },
    results: { neb: '97' } },
  { id: 'c3', isNew: false,
    chart: { first: 'Rosa', last: 'Delgado', dob: '01/22/1968', phone: '860-555-0119', addr: '240 West St, Bristol, CT', plan: 'Sunrise Medicare Advantage', member: 'SMA77120' },
    now: { addr: '240 West St, Bristol, CT', phone: '860-555-0388', plan: 'Sunrise Medicare Advantage', member: 'SMA77120', changeSay: 'My phone number is new: 860-555-0388.' },
    cc: 'It burns when I pee, and I have to go all the time.', ccKey: /burn|pee|urin/i,
    hpi: 'Since Sunday. No fever. A little pain low in my belly.', meds: 'Metformin twice a day and a baby aspirin.', medKey: [/metformin/i, /aspirin/i], allergy: 'Sulfa drugs. They give me hives.', allergyKey: /sulfa/i,
    vit: { temp: 98.6, pulse: 84, resp: 16, sys: 134, dia: 82, spo2: 97, ht: '5 ft 2 in', wt: 161, pain: 4 },
    plan: { dx: 'N39.0', em: '99213', orders: ['ua'], referral: 'Outside lab: urine culture', follow: 'As needed', rx: { drug: 'Nitrofurantoin monohydrate/macrocrystals 100 mg capsule', sig: 'Take 1 capsule by mouth twice a day with food for 5 days.', qty: '10 (ten) capsules', refills: '0' }, note: 'Burning with urination 3 days. Dipstick in office, culture sent out. Antibiotic, not sulfa.' },
    results: { ua: 'Positive for nitrite and leukocytes' } },
  { id: 'c4', isNew: false,
    chart: { first: 'James', last: 'Whitaker', dob: '06/03/1959', phone: '860-555-0163', addr: '9 Birch Ln, Southington, CT', plan: 'Connecticut Medicaid', member: 'CTM5520981' },
    now: { addr: '9 Birch Ln, Southington, CT', phone: '860-555-0163', plan: 'Connecticut Medicaid', member: 'CTM5520981', changeSay: 'No, nothing has changed.' },
    cc: 'I am here for my diabetes check.', ccKey: /diabet|sugar|check/i,
    hpi: 'My sugars at home have been around 170 to 190. I have not had an eye exam in two years.', meds: 'Metformin twice a day.', medKey: [/metformin/i], allergy: 'No known allergies.', allergyKey: /no|nka|none/i,
    vit: { temp: 98.2, pulse: 78, resp: 16, sys: 138, dia: 86, spo2: 97, ht: '5 ft 11 in', wt: 226, pain: 0 },
    plan: { dx: 'E11.9', em: '99214', orders: ['glucose'], referral: 'Ophthalmology (eye doctor)', follow: '3 months', rx: { drug: 'Metformin 500 mg tablet', sig: 'Take 1 tablet by mouth twice a day with meals.', qty: '180 (one hundred eighty) tablets', refills: '1' }, note: 'Type 2 diabetes follow-up. Fingerstick glucose today. Referred for diabetic eye exam.' },
    results: { glucose: '184' } },
  { id: 'c5', isNew: false,
    chart: { first: 'Priya', last: 'Shah', dob: '11/15/1987', phone: '860-555-0101', addr: '33 Riverside Dr, Bristol, CT', plan: 'Harbor Health PPO', member: 'HHP120998' },
    now: { addr: '33 Riverside Dr, Bristol, CT', phone: '860-555-0101', plan: 'Harbor Health PPO', member: 'HHP120998', changeSay: 'No, everything is the same.' },
    cc: 'My heart keeps racing and skipping beats.', ccKey: /heart|racing|skip/i,
    hpi: 'For two weeks. I have been drinking four or five coffees a day for work.', meds: 'None.', medKey: [/none|no/i], allergy: 'Latex. It makes my skin itch.', allergyKey: /latex/i,
    vit: { temp: 98.4, pulse: 108, resp: 18, sys: 148, dia: 92, spo2: 99, ht: '5 ft 5 in', wt: 132, pain: 0 },
    plan: { dx: 'R00.2', em: '99213', orders: ['ekg'], referral: 'None', follow: '2 weeks', note: 'Palpitations 2 weeks with high caffeine. EKG in office. Cut back caffeine. Recheck BP in 2 weeks.' },
    results: { ekg: 'Sinus tachycardia' } },
  { id: 'c6', isNew: false,
    chart: { first: 'Leo', last: 'Martin', dob: '02/08/1979', phone: '860-555-0155', addr: '410 Main St, Terryville, CT', plan: 'Evergreen HMO', member: 'EVG118540' },
    now: { addr: '410 Main St, Terryville, CT', phone: '860-555-0155', plan: 'Evergreen HMO', member: 'EVG118540', changeSay: 'No, nothing new.' },
    cc: 'My lower back is killing me.', ccKey: /back/i,
    hpi: 'Since Saturday, when I moved a couch. Bending makes it worse. No numbness in my legs.', meds: 'Ibuprofen when I need it.', medKey: [/ibuprofen/i], allergy: 'Codeine. It makes me throw up.', allergyKey: /codeine/i,
    vit: { temp: 98.1, pulse: 82, resp: 16, sys: 126, dia: 80, spo2: 98, ht: '6 ft 0 in', wt: 198, pain: 8 },
    plan: { dx: 'M54.50', em: '99213', orders: [], referral: 'Physical therapy', follow: '4 weeks', note: 'Low back strain after lifting. No red flags. Heat, stretching, physical therapy.' },
    results: {} },
  { id: 'c7', isNew: true,
    chart: { first: 'Grace', last: 'Okoro', dob: '07/19/1972', phone: '860-555-0190', addr: '12 Hill St, Bristol, CT', plan: 'Self-pay', member: '' },
    now: { addr: '12 Hill St, Bristol, CT', phone: '860-555-0190', plan: 'Evergreen HMO', member: 'EVG664203', changeSay: 'When I booked I had no insurance, but now I do. Here is my Evergreen card.' },
    cc: 'I keep getting headaches, and my eyes feel tired.', ccKey: /head|eye/i,
    hpi: 'Most afternoons for a month. Reading makes it worse. I have not had my eyes checked in years.', meds: 'Acetaminophen for the headaches.', medKey: [/acetaminophen|tylenol/i], allergy: 'No known allergies.', allergyKey: /no|nka|none/i,
    vit: { temp: 98.5, pulse: 76, resp: 16, sys: 152, dia: 96, spo2: 98, ht: '5 ft 6 in', wt: 170, pain: 5 },
    plan: { dx: 'R51.9', em: '99203', orders: ['vision'], referral: 'Ophthalmology (eye doctor)', follow: '2 weeks', note: 'New patient. Afternoon headaches with eye strain. Vision screen in office. BP high today, recheck in 2 weeks.' },
    results: { vision: '20/40 / 20/50' } },
  { id: 'c8', isNew: false,
    chart: { first: 'Tom', last: 'Becker', dob: '03/27/1990', phone: '860-555-0128', addr: '61 Center St, Bristol, CT', plan: 'Harbor Health PPO', member: 'HHP303318' },
    now: { addr: '61 Center St, Bristol, CT', phone: '860-555-0128', plan: 'Harbor Health PPO', member: 'HHP303318', changeSay: 'Nope, same as before.' },
    cc: 'I have an itchy rash all over my back.', ccKey: /rash|itch/i,
    hpi: 'Four days ago, after I switched laundry soap. Hot showers make it worse.', meds: 'None.', medKey: [/none|no/i], allergy: 'Penicillin. It gives me a rash.', allergyKey: /penicillin/i,
    vit: { temp: 98.3, pulse: 72, resp: 14, sys: 116, dia: 74, spo2: 99, ht: '5 ft 9 in', wt: 165, pain: 3 },
    plan: { dx: 'L25.9', em: '99212', orders: [], referral: 'None', follow: 'As needed', rx: { drug: 'Triamcinolone acetonide 0.1% cream', sig: 'Apply a thin layer to the rash twice a day for up to 14 days. Do not use on the face.', qty: '15 g tube', refills: '0' }, note: 'Contact rash after new laundry soap. Switch back, cool compresses, steroid cream sent to pharmacy.' },
    results: {} }
];
