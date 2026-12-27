// What is already in an established patient's chart: medical and social history, past test results, visit notes from
// Dr. Patel, phone calls, and referrals. A new patient has none of this. Every patient here is fictional.
// index.html asks for a patient's record with get(). Nothing in this file is graded.
// To add a record, add one block to BASE. Dates must be weekdays before January 4, 2027. Run: node records.test.js
// In the text, {fam} is the first person on the patient's HIPAA list.
window.RECORDS = (function () {
'use strict';
var DR = 'Dr. Patel';
// BASE: one record per kind of patient. The first 12 belong to the rooming cases in index.html (CASES), in the same order.
//  age: [youngest, oldest] when a record is picked for a patient with no task. fem: 1 for records that only fit a female patient.
//  In the rooming records the allergy leaves out the reaction, and medicines leave out store-bought ones: the student has to ask.
//  v: visits, oldest first: [date, type, reason, vitals, what the patient said, exam, assessment, plan]
//  r: results, oldest first: [date, test, result, normal range or goal, flag]
//  c: calls: [date, who, relationship, reason, what was done, note]. who '@fam' is written to fit the patient's HIPAA list.
//  f: referrals: [date, to, reason, status, what came back]
var BASE = [
{ id: 'headache', age: [30, 75], pmh: 'Hypertension, migraines', psh: 'Tonsillectomy (childhood)', all: 'Penicillin (reaction not recorded)', fam: 'Mother with migraines, father with hypertension', meds: 'Lisinopril 10 mg daily', soc: { tob: 'never', alc: 'social' },
  v: [['10/14/2025', 'Physical', 'Yearly physical', 'BP 144/90, pulse 78, temp 98.4', 'Feels well. Gets a migraine every month or two.', 'Heart regular. Lungs clear. No swelling.', 'Hypertension, new. Migraines.', 'Start lisinopril 10 mg daily. Low-salt diet. Basic metabolic panel in 4 weeks.'],
    ['04/15/2026', 'Follow-up', 'Blood pressure and headaches', 'BP 128/80, pulse 74, temp 98.2', 'Taking lisinopril every day. Two migraines since the last visit.', 'Heart regular. Neurologic exam normal.', 'Hypertension, at goal. Migraines, stable.', 'Continue lisinopril. Keep a headache diary.'],
    ['10/13/2026', 'Physical', 'Yearly physical', 'BP 136/86, pulse 76, temp 98.4', 'Headaches a little more often. Long hours at a computer.', 'Heart regular. Lungs clear. Neurologic exam normal.', 'Hypertension. Migraines.', 'Continue lisinopril. Labs drawn. Eye exam advised.']],
  r: [['11/12/2025', 'Potassium', '4.3 mEq/L', '3.5 to 5.0', ''], ['11/12/2025', 'Creatinine', '0.9 mg/dL', '0.6 to 1.3', ''], ['10/13/2026', 'LDL cholesterol', '118 mg/dL', 'Under 100', 'High'], ['10/13/2026', 'Potassium', '4.4 mEq/L', '3.5 to 5.0', '']],
  c: [['06/09/2026', 'Patient', 'Self', 'Refill of lisinopril', 'Sent to Dr. Patel', 'Five tablets left. Dr. Patel approved the refill the same day. Pharmacy confirmed.']],
  f: [['04/15/2026', 'Dr. Brandt, neurology', 'Migraines', 'Completed 05/20/2026', 'Letter from Dr. Brandt: migraine without aura, normal exam. No imaging needed. Return if the pattern changes.']] },

{ id: 'cough', age: [40, 78], pmh: 'Type 2 diabetes, seasonal bronchitis', psh: 'Appendectomy (2009)', all: 'Sulfa drugs (reaction not recorded)', fam: 'Mother with type 2 diabetes', meds: 'Metformin 500 mg twice daily', soc: { tob: 'former', alc: 'none' },
  v: [['02/10/2026', 'Sick visit', 'Cough for five days', 'BP 126/78, pulse 82, temp 99.6, oxygen 97%', 'Dry cough and runny nose. No shortness of breath.', 'Lungs clear. Throat mildly red.', 'Viral upper respiratory infection.', 'Rest and fluids. Return if fever or trouble breathing. No antibiotic needed.'],
    ['06/16/2026', 'Follow-up', 'Diabetes check', 'BP 128/80, pulse 76, temp 98.2', 'Checks blood sugar most mornings, usually 120 to 140. Quit smoking in 2018.', 'Foot exam normal. Feels the monofilament at all sites.', 'Type 2 diabetes, close to goal.', 'Continue metformin. Repeat A1c in 4 months.'],
    ['10/20/2026', 'Follow-up', 'Diabetes check', 'BP 134/84, pulse 78, temp 98.4', 'Walking three times a week. No low blood sugars.', 'Heart regular. Lungs clear.', 'Type 2 diabetes, at goal.', 'Continue metformin. Flu vaccine given today.']],
  r: [['02/10/2026', 'Rapid flu A and B', 'Negative', 'Negative', ''], ['06/16/2026', 'A1c', '7.2%', 'Goal under 7%', 'High'], ['10/20/2026', 'A1c', '6.8%', 'Goal under 7%', ''], ['10/20/2026', 'Urine albumin/creatinine', '14 mg/g', 'Under 30', '']],
  c: [['02/13/2026', 'Patient', 'Self', 'Still coughing', 'Sent to the nurse', 'No fever, no trouble breathing. The nurse called back at 2:15 and told the patient when to come in.']],
  f: [['06/16/2026', 'Bristol Eye Care', 'Yearly diabetic eye exam', 'Completed 08/11/2026', 'Report received: no diabetic eye disease. Repeat in one year.']] },

{ id: 'back', age: [23, 70], pmh: 'Low back strain (2025)', psh: 'Knee arthroscopy (2018)', all: 'Latex (reaction not recorded)', fam: 'Father with arthritis', meds: 'None prescribed', soc: { tob: 'never', alc: 'social' },
  v: [['03/11/2025', 'Sick visit', 'Low back pain after lifting', 'BP 124/78, pulse 80, temp 98.4', 'Pain for three days after moving boxes. No numbness or weakness. No bladder or bowel changes.', 'Tender on the right low back. Leg strength and reflexes normal.', 'Low back strain.', 'Heat, gentle walking and physical therapy. No imaging needed. Use non-latex gloves.'],
    ['04/22/2025', 'Follow-up', 'Back pain recheck', 'BP 122/76, pulse 72, temp 98.2', 'Much better after therapy. Pain 1 of 10.', 'Full range of motion. No tenderness.', 'Low back strain, resolved.', 'Keep up the home exercises. Reviewed safe lifting.'],
    ['09/15/2026', 'Physical', 'Yearly physical', 'BP 134/84, pulse 74, temp 98.4', 'Feels well. No back pain.', 'Normal exam.', 'Healthy adult.', 'Vitamin D is low. Take a vitamin D supplement from the store. Labs in one year.']],
  r: [['09/15/2026', 'Vitamin D, 25-hydroxy', '18 ng/mL', '20 to 50', 'Low'], ['09/15/2026', 'LDL cholesterol', '96 mg/dL', 'Under 100', ''], ['09/15/2026', 'Fasting glucose', '92 mg/dL', '70 to 99', '']],
  c: [['03/13/2025', 'Patient', 'Self', 'Note for work', 'Took a message', 'Asked for a light-duty note. Dr. Patel signed it. Picked up 03/14/2025 with photo ID.']],
  f: [['03/11/2025', 'Bristol Physical Therapy', 'Low back strain', 'Completed 04/18/2025', 'Discharge summary: six visits, goals met, home exercise plan given.']] },

{ id: 'thyroid', age: [28, 78], pmh: 'Hypothyroidism', psh: 'Wisdom teeth removed (2012)', all: 'Codeine (reaction not recorded)', fam: 'Mother with thyroid disease', meds: 'Levothyroxine 75 mcg every morning', soc: { tob: 'never', alc: 'social' },
  v: [['11/18/2025', 'Sick visit', 'Tired and gaining weight', 'BP 118/76, pulse 60, temp 97.6', 'Tired for three months. Always cold. Dry skin.', 'Thyroid slightly enlarged, no lumps. Slow reflexes.', 'Fatigue, likely low thyroid.', 'Check TSH and CBC.'],
    ['11/25/2025', 'Follow-up', 'Go over lab results', 'BP 116/74, pulse 62, temp 97.8', 'No change since last week.', 'No new findings.', 'Hypothyroidism.', 'Start levothyroxine 50 mcg on an empty stomach. TSH in 8 weeks.'],
    ['02/03/2026', 'Follow-up', 'Thyroid check', 'BP 120/76, pulse 68, temp 98.0', 'More energy, but still tired by evening.', 'Thyroid unchanged.', 'Hypothyroidism, not yet at goal.', 'Raise levothyroxine to 75 mcg. TSH in 8 weeks.'],
    ['09/22/2026', 'Physical', 'Yearly physical', 'BP 132/84, pulse 72, temp 98.2', 'Feels well. Two cups of coffee a day.', 'Heart regular. Thyroid unchanged.', 'Hypothyroidism, at goal.', 'Continue levothyroxine 75 mcg. TSH in one year.']],
  r: [['11/18/2025', 'TSH', '9.8 mIU/L', '0.4 to 4.0', 'High'], ['11/18/2025', 'Hemoglobin', '13.6 g/dL', '12 to 17', ''], ['01/27/2026', 'TSH', '5.6 mIU/L', '0.4 to 4.0', 'High'], ['04/07/2026', 'TSH', '2.4 mIU/L', '0.4 to 4.0', ''], ['09/22/2026', 'TSH', '2.1 mIU/L', '0.4 to 4.0', '']],
  c: [['04/09/2026', 'Patient', 'Self', 'Lab results', 'Sent to Dr. Patel', 'Confirmed name and date of birth. Dr. Patel went over the result and kept the same dose.']], f: [] },

{ id: 'chol', age: [38, 78], pmh: 'High cholesterol, eczema', psh: 'Gallbladder removed (2016)', all: 'Bee stings (reaction not recorded)', fam: 'Father with heart disease', meds: 'Atorvastatin 20 mg nightly', soc: { tob: 'former', alc: 'social' },
  v: [['08/19/2025', 'Physical', 'Yearly physical', 'BP 126/80, pulse 74, temp 98.4', 'Feels well. Father had a heart attack at 52.', 'Heart regular. Lungs clear.', 'High cholesterol.', 'Start atorvastatin 20 mg at night. Lipid panel and liver test in 3 months.'],
    ['03/17/2026', 'Sick visit', 'Itchy patches on both elbows', 'BP 124/78, pulse 72, temp 98.2', 'Itching for two weeks. Winter air makes it worse.', 'Dry red patches inside both elbows. No infection.', 'Eczema.', 'Fragrance-free soap and thick moisturizer twice a day.'],
    ['08/25/2026', 'Physical', 'Yearly physical', 'BP 136/84, pulse 76, temp 98.4', 'No muscle aches on atorvastatin. Skin is clear.', 'Normal exam.', 'High cholesterol, improved.', 'Continue atorvastatin. Offered an allergist visit for the bee sting allergy.']],
  r: [['08/19/2025', 'LDL cholesterol', '172 mg/dL', 'Under 100', 'High'], ['11/20/2025', 'LDL cholesterol', '101 mg/dL', 'Under 100', 'High'], ['11/20/2025', 'ALT (liver)', '24 U/L', '7 to 56', ''], ['08/25/2026', 'LDL cholesterol', '94 mg/dL', 'Under 100', '']],
  c: [['@fam', '11/24/2025', 'Lab results']],
  f: [['08/25/2026', 'Allergy and Asthma Center', 'Bee sting allergy', 'Not scheduled yet', 'Office called the patient 09/08/2026. The patient will call back to choose a date.']] },

{ id: 'pap', fem: 1, age: [23, 50], pmh: 'Iron-deficiency anemia, heavy periods', psh: 'Cesarean section (2015)', all: 'Adhesive tape (reaction not recorded)', fam: 'Breast cancer (maternal aunt)', meds: 'Birth control pill daily', soc: { tob: 'never', alc: 'social' },
  v: [['01/09/2024', 'Physical', 'Yearly exam and Pap test', 'BP 116/72, pulse 78, temp 98.4', 'Periods are regular but heavy.', 'Pelvic exam normal. Pap test collected.', 'Healthy adult.', 'Next Pap test in 3 years if the result is normal.'],
    ['05/12/2026', 'Sick visit', 'Tired for a month', 'BP 114/70, pulse 88, temp 98.2', 'Tired and short of breath on stairs. Heavy periods.', 'Pale inner eyelids. Heart and lungs normal.', 'Iron-deficiency anemia.', 'Iron supplement once a day from the store. Start birth control pill to lighten periods. Recheck in 3 months.'],
    ['08/18/2026', 'Follow-up', 'Anemia recheck', 'BP 132/82, pulse 76, temp 98.4', 'More energy. Periods are lighter.', 'Color is normal.', 'Iron-deficiency anemia, improving.', 'Continue iron and the birth control pill. Watch blood pressure. Pap test due January 2027.']],
  r: [['01/09/2024', 'Pap test', 'Negative for intraepithelial lesion', 'Negative', ''], ['05/12/2026', 'Hemoglobin', '10.4 g/dL', '12 to 16', 'Low'], ['05/12/2026', 'Ferritin', '7 ng/mL', '15 to 150', 'Low'], ['08/18/2026', 'Hemoglobin', '12.6 g/dL', '12 to 16', '']],
  c: [['05/27/2026', 'Patient', 'Self', 'Upset stomach from the iron pill', 'Sent to Dr. Patel', 'Dr. Patel said to take it with food. Patient repeated the instructions back.']], f: [] },

{ id: 'dm', age: [40, 78], pmh: 'Type 2 diabetes, high cholesterol', psh: 'None', all: 'Sulfa drugs (reaction not recorded)', fam: 'Both parents with type 2 diabetes', meds: 'Metformin 1,000 mg twice daily', soc: { tob: 'never', alc: 'none' },
  v: [['01/13/2026', 'Follow-up', 'Diabetes check', 'BP 130/82, pulse 78, temp 98.2', 'Forgets the evening metformin about twice a week.', 'Foot exam normal.', 'Type 2 diabetes, above goal.', 'Take metformin with dinner. Refer to diabetes education. A1c in 3 months.'],
    ['04/21/2026', 'Follow-up', 'Diabetes check', 'BP 128/80, pulse 76, temp 98.4', 'Finished diabetes classes. Cut out soda.', 'Heart regular. Feet normal.', 'Type 2 diabetes, improving.', 'Continue metformin. A1c in 6 months.'],
    ['10/27/2026', 'Follow-up', 'Diabetes check', 'BP 138/84, pulse 80, temp 98.2', 'Busy at home and stopped checking blood sugar.', 'Heart regular. Lungs clear. Foot exam put off to the next visit.', 'Type 2 diabetes, above goal again.', 'Check blood sugar every morning and bring the log. Foot exam is due at the next visit.']],
  r: [['01/13/2026', 'A1c', '8.1%', 'Goal under 7%', 'High'], ['04/21/2026', 'A1c', '7.3%', 'Goal under 7%', 'High'], ['10/27/2026', 'A1c', '8.4%', 'Goal under 7%', 'High'], ['10/27/2026', 'Creatinine', '1.0 mg/dL', '0.6 to 1.3', '']],
  c: [['11/10/2026', 'Bristol Pharmacy', 'Pharmacy', 'Test strip refill', 'Sent to Dr. Patel', 'Dr. Patel approved the strips. Pharmacy confirmed the same afternoon.']],
  f: [['01/13/2026', 'Diabetes education program', 'New goals and meal planning', 'Completed 03/24/2026', 'Summary received: attended four classes. Met the meal planning goal.']] },

{ id: 'asthma', age: [23, 65], pmh: 'Asthma, seasonal allergies', psh: 'Tonsillectomy (childhood)', all: 'Aspirin (reaction not recorded)', fam: 'Brother with asthma', meds: 'Albuterol inhaler as needed, fluticasone inhaler twice daily', soc: { tob: 'never', alc: 'social' },
  v: [['10/07/2025', 'Sick visit', 'Wheezing for two days', 'BP 122/76, pulse 92, temp 98.6, oxygen 95%', 'Started after a cold. Using albuterol four times a day.', 'Wheezes in both lungs. Clearer after a nebulizer treatment.', 'Asthma flare.', 'Prednisone for 5 days. Return in one week.'],
    ['10/14/2025', 'Follow-up', 'Asthma recheck', 'BP 118/74, pulse 76, temp 98.2, oxygen 98%', 'No wheezing for three days.', 'Lungs clear.', 'Asthma, back to baseline.', 'Start fluticasone inhaler twice a day. Rinse the mouth after each use. Asthma action plan given.'],
    ['05/19/2026', 'Follow-up', 'Asthma check', 'BP 132/82, pulse 74, temp 98.4, oxygen 98%', 'Uses albuterol about once a week. No night symptoms.', 'Lungs clear.', 'Asthma, well controlled.', 'Continue both inhalers. Avoid aspirin. Flu vaccine in the fall.']],
  r: [['10/07/2025', 'Chest X-ray', 'No acute findings', 'No acute findings', ''], ['10/14/2025', 'Peak flow', '430 L/min', 'Personal best 450', ''], ['05/19/2026', 'Spirometry, FEV1', '88% of predicted', '80% or more', '']],
  c: [['10/09/2025', 'Patient', 'Self', 'Checking in after the flare', 'Sent to the nurse', 'Breathing is easier. The nurse went over the prednisone schedule.']],
  f: [['10/14/2025', 'Allergy and Asthma Center', 'Asthma triggers', 'Completed 11/19/2025', 'Letter received: allergic to dust mites and ragweed. Suggests mattress covers and the same inhalers.']] },

{ id: 'uti', age: [23, 78], pmh: 'Urinary tract infection (2025), tension headaches', psh: 'None', all: 'No known allergies', fam: 'Hypertension (both parents)', meds: 'None prescribed', soc: { tob: 'never', alc: 'social' },
  v: [['07/22/2025', 'Sick visit', 'Burning with urination', 'BP 120/76, pulse 80, temp 98.8', 'Two days of burning. No back pain, no fever.', 'Mild tenderness low in the belly. No pain over the kidneys.', 'Urinary tract infection.', 'Nitrofurantoin for 5 days. Urine culture sent. Drink more water.'],
    ['07/14/2026', 'Physical', 'Yearly physical', 'BP 134/84, pulse 72, temp 98.4', 'No urinary symptoms this year. Headaches once or twice a month.', 'Normal exam.', 'Healthy adult. Tension headaches.', 'Labs drawn. Return in one year.']],
  r: [['07/22/2025', 'Urine dipstick, leukocytes', 'Positive', 'Negative', 'Abnormal'], ['07/22/2025', 'Urine dipstick, nitrite', 'Positive', 'Negative', 'Abnormal'], ['07/24/2025', 'Urine culture', 'E. coli, sensitive to nitrofurantoin', 'No growth', 'Abnormal'], ['07/14/2026', 'Fasting glucose', '94 mg/dL', '70 to 99', '']],
  c: [['07/24/2025', 'Patient', 'Self', 'Culture result', 'Sent to Dr. Patel', 'Dr. Patel said the medicine is the right one. Patient will finish all of it.']], f: [] },

{ id: 'wrist', age: [23, 78], pmh: 'Ankle sprain (2024), otherwise healthy', psh: 'None', all: 'Shellfish (reaction not recorded)', fam: 'Mother with osteoporosis', meds: 'None prescribed', soc: { tob: 'never', alc: 'social' },
  v: [['06/11/2024', 'Sick visit', 'Twisted left ankle', 'BP 122/78, pulse 82, temp 98.4', 'Stepped off a curb wrong yesterday. Can walk, with pain.', 'Swelling on the outside of the left ankle. No bone tenderness.', 'Left ankle sprain.', 'Rest, ice, elastic bandage and elevation. Return in 2 weeks if not better.'],
    ['08/11/2026', 'Physical', 'Yearly physical', 'BP 132/84, pulse 70, temp 98.2', 'Feels well. The ankle healed fully.', 'Normal exam.', 'Healthy adult.', 'Tetanus booster given. Labs drawn. Eat calcium-rich foods.']],
  r: [['06/11/2024', 'X-ray, left ankle', 'No fracture', 'No fracture', ''], ['08/11/2026', 'LDL cholesterol', '92 mg/dL', 'Under 100', ''], ['08/11/2026', 'Hemoglobin', '14.4 g/dL', '12 to 17', '']],
  c: [['06/13/2024', 'Patient', 'Self', 'X-ray result', 'Sent to Dr. Patel', 'Dr. Patel called back at 3:40. No fracture. Keep the same plan.']], f: [] },

{ id: 'throat', age: [25, 55], pmh: 'Strep throat (2025)', psh: 'None', all: 'Amoxicillin (reaction not recorded)', fam: 'None reported', meds: 'None prescribed', soc: { tob: 'never', alc: 'social', live: 'family' },
  v: [['02/18/2025', 'Sick visit', 'Sore throat and fever', 'BP 120/76, pulse 94, temp 101.2', 'One day of throat pain. Child at home has strep.', 'Tonsils red and swollen, with white patches. Tender neck glands.', 'Strep throat.', 'Azithromycin for 5 days because of the amoxicillin allergy. Stay home until 24 hours after starting it.'],
    ['06/23/2026', 'Physical', 'Yearly physical', 'BP 132/82, pulse 72, temp 98.4', 'Feels well. No throat infections since last year.', 'Normal exam.', 'Healthy adult.', 'Labs drawn. Return in one year.']],
  r: [['02/18/2025', 'Rapid strep test', 'Positive', 'Negative', 'Abnormal'], ['06/23/2026', 'LDL cholesterol', '98 mg/dL', 'Under 100', ''], ['06/23/2026', 'Fasting glucose', '88 mg/dL', '70 to 99', '']],
  c: [['02/20/2025', 'Patient', 'Self', 'Note for work', 'Took a message', 'Fever is gone. Dr. Patel signed a return-to-work note for 02/21/2025.']], f: [] },

{ id: 'htn', age: [40, 78], pmh: 'Hypertension', psh: 'Hernia repair (2014)', all: 'ACE inhibitors (reaction not recorded)', fam: 'Hypertension (both parents)', meds: 'Amlodipine 5 mg daily', soc: { tob: 'former', alc: 'social' },
  v: [['12/09/2025', 'Physical', 'Yearly physical', 'BP 152/94, pulse 80, temp 98.4', 'Feels well. Eats out most days.', 'Heart regular. No swelling.', 'Hypertension, new.', 'Start lisinopril 10 mg daily. Low-salt diet. Return in 6 weeks.'],
    ['01/20/2026', 'Follow-up', 'Blood pressure check', 'BP 134/84, pulse 76, temp 98.2', 'Side effect from lisinopril. Wants to change.', 'Lungs clear. Heart regular.', 'Hypertension. Cannot take ACE inhibitors.', 'Stop lisinopril and add ACE inhibitors to the allergy list. Start amlodipine 5 mg daily.'],
    ['07/21/2026', 'Follow-up', 'Blood pressure check', 'BP 136/86, pulse 74, temp 98.4', 'Taking amlodipine every day. Reads food labels for salt.', 'Heart regular. No ankle swelling.', 'Hypertension, close to goal.', 'Continue amlodipine. Keep a home blood pressure log.']],
  r: [['12/09/2025', 'Creatinine', '0.9 mg/dL', '0.6 to 1.3', ''], ['12/09/2025', 'LDL cholesterol', '122 mg/dL', 'Under 100', 'High'], ['12/09/2025', 'EKG', 'Normal sinus rhythm', 'Normal sinus rhythm', ''], ['07/21/2026', 'Potassium', '4.1 mEq/L', '3.5 to 5.0', '']],
  c: [['01/14/2026', 'Patient', 'Self', 'Side effect from a new medicine', 'Sent to Dr. Patel', 'Dr. Patel moved the visit up to 01/20/2026. Patient told to come in sooner if there is any swelling or trouble breathing.'], ['@fam', '07/27/2026', 'Blood pressure results']], f: [] },

// The rest are for patients seen for other reasons. The histories for the later rooming cases are in rooming.js and join this list below.
{ id: 'cad', age: [55, 78], pmh: 'Coronary artery disease, hypertension, high cholesterol', psh: 'Coronary stent (2023)', all: 'No known drug allergies', fam: 'Father with heart disease', meds: 'Metoprolol 25 mg twice daily, atorvastatin 40 mg nightly, aspirin 81 mg daily, nitroglycerin 0.4 mg as needed', soc: { tob: 'former', alc: 'none', ad: 'Yes', poa: 'named' },
  v: [['11/06/2025', 'Follow-up', 'Heart medicines', 'BP 126/76, pulse 62, temp 98.2', 'No chest pain since the stent. Walks a mile a day.', 'Heart regular. No swelling.', 'Coronary artery disease, stable.', 'Continue all medicines. Health care agent is {fam}, named in the forms on file.'],
    ['05/14/2026', 'Physical', 'Yearly physical', 'BP 124/74, pulse 60, temp 98.4', 'Some tightness when shoveling in February. None since.', 'Heart regular. Lungs clear.', 'Coronary artery disease.', 'Refer to cardiology. Call 911 for chest pain that does not stop.']],
  r: [['11/06/2025', 'LDL cholesterol', '66 mg/dL', 'Goal under 70', ''], ['05/14/2026', 'EKG', 'Sinus rhythm, no new changes', 'Normal sinus rhythm', ''], ['05/14/2026', 'Creatinine', '1.1 mg/dL', '0.6 to 1.3', '']],
  c: [['@fam', '05/18/2026', 'EKG results']],
  f: [['05/14/2026', 'Dr. Lin, cardiology', 'Chest tightness with activity', 'Completed 06/17/2026', 'Letter from Dr. Lin: stent working well. Same medicines. See again in one year.']] },

{ id: 'copd', age: [52, 78], pmh: 'COPD, former smoker', psh: 'None', all: 'Penicillin (rash)', fam: 'Mother with emphysema', meds: 'Tiotropium inhaler daily, albuterol inhaler as needed', soc: { tob: 'former', alc: 'none' },
  v: [['01/22/2026', 'Sick visit', 'More cough and mucus than usual', 'BP 132/80, pulse 90, temp 98.8, oxygen 92%', 'Yellow mucus for four days. Quit smoking in 2021 after 30 years.', 'Scattered wheezes. No fever.', 'COPD flare.', 'Prednisone and doxycycline for 5 days. Return in one week.'],
    ['01/29/2026', 'Follow-up', 'COPD recheck', 'BP 128/78, pulse 78, temp 98.2, oxygen 95%', 'Back to usual. Sleeping through the night.', 'Lungs clearer. No wheezes.', 'COPD, flare resolved.', 'Daily inhaler refilled. Refer to pulmonary rehab.'],
    ['09/17/2026', 'Follow-up', 'COPD check', 'BP 130/78, pulse 76, temp 98.4, oxygen 95%', 'Walks to the corner store without stopping.', 'Quiet breath sounds. No wheezes.', 'COPD, stable.', 'Flu and pneumonia vaccines given. Return in 6 months.']],
  r: [['01/22/2026', 'Chest X-ray', 'Overinflated lungs, no pneumonia', 'No acute findings', 'Abnormal'], ['09/17/2026', 'Spirometry, FEV1', '62% of predicted', '80% or more', 'Low']],
  c: [['01/26/2026', 'Patient', 'Self', 'Question about prednisone', 'Sent to the nurse', 'The nurse went over the schedule. Patient repeated it back.']],
  f: [['01/29/2026', 'Pulmonary rehab program', 'COPD', 'Completed 04/30/2026', 'Summary received: finished 12 weeks. Walking distance improved.']] },

{ id: 'oa', age: [55, 78], pmh: 'Osteoarthritis of the right knee, hypertension', psh: 'Cataract surgery, both eyes (2022)', all: 'Sulfa drugs (hives)', fam: 'Mother with arthritis', meds: 'Hydrochlorothiazide 25 mg daily', soc: { tob: 'never', alc: 'none' },
  v: [['04/28/2026', 'Sick visit', 'Right knee pain', 'BP 132/80, pulse 72, temp 98.2', 'Stiff every morning. Stairs are hard.', 'Mild swelling and grinding in the right knee. No redness.', 'Osteoarthritis, right knee.', 'X-ray ordered. Acetaminophen as needed. Refer to orthopedics.'],
    ['10/06/2026', 'Follow-up', 'Knee and blood pressure', 'BP 128/78, pulse 70, temp 98.4', 'Therapy helped. Walks 20 minutes a day.', 'Less swelling. Bends to 115 degrees.', 'Osteoarthritis, improving. Hypertension, at goal.', 'Continue home exercises and hydrochlorothiazide.']],
  r: [['04/30/2026', 'X-ray, right knee', 'Narrowed joint space, moderate arthritis', 'Normal', 'Abnormal'], ['10/06/2026', 'Potassium', '3.9 mEq/L', '3.5 to 5.0', '']],
  c: [['05/04/2026', 'Nutmeg Imaging', 'Imaging center', 'X-ray report', 'Took a message', 'Report faxed and placed in the chart. Dr. Patel reviewed it 05/05/2026.']],
  f: [['04/28/2026', 'Dr. Okafor, orthopedics', 'Right knee arthritis', 'Completed 06/02/2026', 'Letter from Dr. Okafor: no surgery needed now. Physical therapy for 8 visits.']] },

{ id: 'anx', age: [23, 60], pmh: 'Generalized anxiety, trouble sleeping', psh: 'None', all: 'No known drug allergies', fam: 'Mother with depression', meds: 'Sertraline 50 mg daily', soc: { tob: 'never', alc: 'social', drug: 'yes' },
  v: [['03/10/2026', 'Sick visit', 'Worry and poor sleep', 'BP 124/78, pulse 88, temp 98.4', 'Worried most days for six months. Uses cannabis on some weekends to relax. Feels safe at home. No thoughts of self-harm.', 'Tense. Heart regular. Thyroid normal.', 'Generalized anxiety.', 'Start sertraline 50 mg daily. Refer to counseling. Return in 6 weeks.'],
    ['04/21/2026', 'Follow-up', 'Anxiety check', 'BP 118/74, pulse 74, temp 98.2', 'Sleeping six to seven hours. Likes the counselor.', 'Relaxed. Good eye contact.', 'Generalized anxiety, improving.', 'Continue sertraline and counseling. Return in 6 months.'],
    ['10/22/2026', 'Follow-up', 'Anxiety check', 'BP 116/72, pulse 72, temp 98.4', 'Doing well at work. No side effects.', 'Normal exam.', 'Generalized anxiety, controlled.', 'Continue sertraline.']],
  r: [['03/10/2026', 'GAD-7 anxiety score', '14 of 21', 'Under 5', 'High'], ['03/10/2026', 'TSH', '1.8 mIU/L', '0.4 to 4.0', ''], ['10/22/2026', 'GAD-7 anxiety score', '4 of 21', 'Under 5', '']],
  c: [['@fam', '04/02/2026', 'What the visits are for']],
  f: [['03/10/2026', 'Bristol Counseling Center', 'Anxiety', 'Active', 'Intake done 03/31/2026. Visits every two weeks. Therapy notes are kept separately and are not in this chart.']] },

{ id: 'well', age: [23, 60], pmh: 'None significant', psh: 'Wisdom teeth removed (2012)', all: 'No known drug allergies', fam: 'Grandparent with high blood pressure', meds: 'None', soc: { tob: 'never', alc: 'none' },
  v: [['06/17/2025', 'Physical', 'Yearly physical', 'BP 116/72, pulse 68, temp 98.4', 'Feels well. Runs twice a week.', 'Normal exam.', 'Healthy adult.', 'Return in one year.'],
    ['06/24/2026', 'Physical', 'Yearly physical', 'BP 118/74, pulse 66, temp 98.2', 'No concerns.', 'Normal exam.', 'Healthy adult.', 'Routine labs. Flu vaccine in the fall.']],
  r: [['06/24/2026', 'Fasting glucose', '86 mg/dL', '70 to 99', ''], ['06/24/2026', 'LDL cholesterol', '90 mg/dL', 'Under 100', '']], c: [], f: [] },

{ id: 'moved', age: [23, 78], pmh: 'Asthma as a child, per patient. Waiting for old records', psh: 'None, per patient', all: 'No known drug allergies', fam: 'None reported', meds: 'None', soc: { tob: 'never', alc: 'social', code: 'unknown', ad: 'Unknown' },
  v: [['11/17/2026', 'New patient', 'First visit, moved from out of state', 'BP 122/78, pulse 72, temp 98.4', 'Moved to Bristol in October. No concerns today.', 'Normal exam.', 'Healthy adult, new to the practice.', 'Signed a release for old records. Yearly physical when they arrive.']],
  r: [], c: [['12/08/2026', 'Former doctor’s office', 'Records department', 'Records request', 'Took a message', 'They have the signed release. Records should arrive in about 30 days. Check again in January.']], f: [], none: 'No results on file. Old records were requested 11/17/2026 and have not arrived.' }
];
// The history for rooming case number n: the first 12 are at the top of BASE, the rest are in rooming.js.
var ROOMS = BASE.slice(0, 12).concat(window.ROOMING.BASE), roomRec = function (n) { return ROOMS[n]; };
BASE = BASE.concat(window.ROOMING.BASE);
// WHY: the visit behind an order dated December 18, 2026, so the chart explains the procedure. First match on the skill's name.
//  [skill, reason, added history, what the patient said, exam, assessment, extra result]
var WHY = [
  [/^(Suture|Staple) removal/, 'Wound check', 'Cut on the knee (December 2026)', 'Cut the knee on broken glass. Closed at urgent care that week. No fever.', 'Edges closed. No redness, swelling or drainage. The skin over the joint is still healing.', 'Healing cut over the knee.'],
  [/cast/i, 'Arm injury', 'Left forearm fracture (December 2026)', 'Fell on ice. In a splint since the emergency room visit.', 'Splint in place. Fingers warm, pink and moving.', 'Left forearm fracture, not displaced. Cast once the swelling is down.', ['12/18/2026', 'X-ray, left forearm', 'Small fracture, not displaced', 'No fracture', 'Abnormal']],
  [/lumbar/i, 'Headaches with blurry vision', 'Headaches, being checked', 'Daily headaches for six weeks. Worse lying down.', 'No fever, neck not stiff. Eye doctor saw swelling of the optic nerves.', 'Headache, cause not known yet.', ['12/17/2026', 'MRI, brain', 'No mass or bleeding', 'Normal', '']],
  [/EKG|Holter|stress test/i, 'Heart skipping beats', 'Palpitations, being checked', 'A flutter in the chest a few times a week. No fainting.', 'Heart regular today. No swelling.', 'Palpitations.'],
  [/Sublingual|patch/i, 'Chest tightness with activity', 'Angina', 'Tightness on hills. It goes away with rest.', 'Heart regular. Lungs clear.', 'Angina, stable.'],
  [/^(Orthostatic|Palpated)/, 'Dizzy when standing', 'Dizziness, being checked', 'Lightheaded on getting out of bed for two weeks. No falls.', 'Heart sounds quiet and regular. Mouth a little dry.', 'Dizziness.'],
  [/blood draw|capillary|venipuncture/i, 'Tired for a month', 'Fatigue, being checked', 'Tired by noon. Sleeps eight hours. No bleeding.', 'Slightly pale. Heart regular.', 'Fatigue. Labs will help find the cause.'],
  [/dressing/i, 'Leg wound', 'Slow-healing wound, right lower leg', 'Scraped the leg on a car door three weeks ago.', 'Shallow wound on the right lower leg. Clean, no drainage or smell.', 'Wound healing slowly.', ['12/18/2026', 'Wound culture', 'No growth', 'No growth', '']],
  [/^Skin prep/, 'Mole on the left forearm', 'Changing mole, left forearm', 'The mole has grown over the last year.', 'Dark mole on the left forearm with an uneven edge.', 'Mole that needs to be removed and tested.'],
  [/biopsy/i, 'Skin spot on the left shoulder', 'Skin spot, left shoulder', 'The spot bleeds when a strap rubs it.', 'Scaly spot on the left shoulder.', 'Skin spot, cause not known yet. Biopsy needed.'],
  [/aspiration/i, 'Swollen right knee', 'Right knee swelling', 'Swollen for ten days. Hard to bend.', 'Fluid in the right knee. Not hot or red.', 'Right knee effusion.'],
  [/EMG/, 'Numb right hand', 'Numbness, right hand', 'Numb thumb and first two fingers, worse at night.', 'Tapping the right wrist causes tingling.', 'Possible carpal tunnel syndrome.'],
  [/walker/i, 'Unsteady walking', 'Unsteady gait', 'Holds on to furniture at home. No falls.', 'Slow, uneven steps. Strength is a little low in both legs.', 'Unsteady gait. A walker will help.'],
  [/crutches/i, 'Left foot injury', 'Left foot fracture (December 2026)', 'Dropped a box on the left foot.', 'Swollen left foot. Toes warm and pink.', 'Left foot fracture. No weight on it for now.', ['12/18/2026', 'X-ray, left foot', 'Fracture of the 3rd metatarsal', 'No fracture', 'Abnormal']],
  [/Wheelchair transfer|wheelchair/i, 'Follow-up after a stroke', 'Stroke with left-side weakness (2025)', 'Uses a wheelchair outside the home. Therapy is going well.', 'Left arm and leg weak. Speech clear.', 'Weak left side after a stroke, improving.'],
  [/range of motion/i, 'Stiff right shoulder', 'Right frozen shoulder', 'Cannot reach a high shelf.', 'Right shoulder moves about halfway. No swelling.', 'Right frozen shoulder.'],
  [/cold or heat/i, 'Sprained left ankle', 'Left ankle sprain (December 2026)', 'Keeps rolling the left ankle on stairs.', 'Swelling on the outside of the left ankle. No bone tenderness.', 'Left ankle sprain.', ['12/18/2026', 'X-ray, left ankle', 'No fracture', 'No fracture', '']],
  [/Elastic bandage/i, 'Sprained right ankle', 'Right ankle sprain (December 2026)', 'Twisted the right ankle at the gym.', 'Mild swelling of the right ankle. No bone tenderness.', 'Right ankle sprain.', ['12/18/2026', 'X-ray, right ankle', 'No fracture', 'No fracture', '']],
  [/drug test|Intradermal|Subcutaneous/, 'Forms for a new job', '', 'Starts a job at a nursing home in January. Brought the employer’s form.', 'Normal exam.', 'Healthy to work once the form is complete.'],
  [/24-hour/, 'Protein in the urine', 'Protein in urine, being checked', 'No swelling and no trouble urinating.', 'No ankle swelling.', 'Protein in urine. Needs a full-day measurement.', ['12/18/2026', 'Urine dipstick, protein', '2+', 'Negative', 'Abnormal']],
  [/Clean-catch/, 'Going to the bathroom often', '', 'Up twice a night. No burning or fever.', 'No tenderness.', 'Frequent urination.'],
  [/Throat culture/, 'Sore throats that keep coming back', 'Repeat sore throats', 'Three sore throats since September.', 'Throat mildly red. No patches.', 'Repeat sore throats.'],
  [/Sputum/, 'Cough with mucus', 'Long-lasting cough', 'Coughing up yellow mucus for a month. No blood.', 'A few crackles on the right that clear with a cough.', 'Long-lasting cough.', ['12/18/2026', 'Chest X-ray', 'No pneumonia', 'No acute findings', '']],
  [/scratch test|Nasal spray/i, 'Stuffy nose and sneezing', 'Allergic rhinitis', 'Sneezes most mornings. Eyes itch around cats.', 'Pale, swollen lining in the nose. Lungs clear.', 'Allergic rhinitis.'],
  [/Eye (irrigation|drops)/, 'Dry, gritty right eye', 'Dry eye, right', 'Feels like sand in the right eye by evening.', 'Right eye mildly red. No discharge.', 'Dry eye, right.'],
  [/Eye ointment/, 'Sore left eyelid', 'Eyelid inflammation, left', 'Crusts on the left lower lid in the morning.', 'Left lower lid red and flaky. Eye itself is clear.', 'Blepharitis, left lower lid.'],
  [/Ear (irrigation|drops)/, 'Plugged left ear', 'Earwax buildup, left', 'Muffled hearing on the left for a week.', 'Hard wax fills the left ear canal. Right ear clear.', 'Earwax, left ear.'],
  [/Hearing/, 'Trouble hearing', 'Trouble hearing, being checked', 'Turns up the television. Misses words in noisy rooms.', 'Both ear canals clear. Eardrums normal.', 'Possible hearing loss.'],
  [/Topical/, 'Itchy right forearm', 'Contact dermatitis, right forearm', 'Itching since wearing a new watch band.', 'Red, dry patch on the right forearm. No blisters.', 'Contact dermatitis.'],
  [/suppository/i, 'Fever and vomiting last month', '', 'Better now. Could not keep pills down when sick.', 'Normal exam.', 'Stomach virus, resolved. Rectal acetaminophen is an option if it returns.'],
  [/Vaginal/, 'Itching', 'Yeast infection (December 2026)', 'Itching for four days after an antibiotic.', 'Findings match a yeast infection.', 'Vaginal yeast infection.', ['12/18/2026', 'Wet mount', 'Yeast seen', 'No yeast', 'Abnormal']],
  [/Intramuscular/, 'Vitamin B12 is low', 'Vitamin B12 deficiency', 'Tingling in both feet. Eats no meat or dairy.', 'Slightly less feeling in the toes.', 'Vitamin B12 deficiency.', ['12/18/2026', 'Vitamin B12', '142 pg/mL', '200 to 900', 'Low']],
  [/^(Weight|Height|Body mass)/, 'Weight check', '', 'Trying to eat better. Asked about a healthy weight.', 'Normal exam.', 'Weight check. No concerns today.'],
  [/^(Vision|Color)/, 'Trouble seeing signs', '', 'Hard to read street signs at night.', 'Eyes clear. Pupils equal.', 'Vision change. Test before sending to eye care.'],
  [/./, 'Follow-up', '', 'No new concerns.', 'Normal exam.', 'Stable.']
];
// Skills that fit some records better than others. The rest take any record.
var FIT = [[/Sublingual|patch|stress test/i, ['cad']], [/Sputum/, ['copd']], [/Throat culture/, ['throat']], [/aspiration|walker/i, ['oa']], [/Pap/, ['pap']], [/drug test|Intradermal|Subcutaneous/, ['well']], [/Vaginal/, ['uti', 'well']]];
var FAM = [['Jordan Adler', 'spouse', 'Jordan Adler (spouse), Maria Okafor (daughter), added 03/2026'], ['Jordan Adler', 'spouse', 'Jordan Adler (spouse), added 03/2026'], ['Lee Brooks', 'son', 'Lee Brooks (son), added 06/2026'], null];
var JOBS = ['Retail manager', 'Teacher', 'Warehouse worker', 'Nurse aide', 'Bus driver', 'Cook'];
var FEM = 'Maria,Grace,Tanya,Priya,Keisha,Hana,Rosa,Amara,Nina,Leah,Mei,Joan,Elena'.split(',');

var by = function (id) { return BASE.filter(function (b) { return b.id === id; })[0]; };
var born = function (p) { var d = String(p.dob || '').split('/').map(Number); return d.length === 3 && d[2] ? d : [1, 1, 1980]; };
var ageOf = function (p) { var d = born(p); return 2026 - d[2]; };
function hash(p) { var s = p.id + '|' + p.first + p.last + p.dob, h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003; return h; }

// Two charts with one name never tell the same story.
// Give every established patient a record once, when the shift starts, so nothing changes if the chart is edited later.
// k: record, w: the skill ordered December 18, n: when to come back, h: a number for small choices, s: sex, a: age, o: the parent.
function assign(ps, tasks, skill) {
  var out = {}, put = function (p, k, o) { out[p.id] = Object.assign({ k: k, h: hash(p), s: FEM.indexOf(p.first) >= 0 ? 'F' : 'M', a: ageOf(p) }, o || {}); };
  var auto = function (p, not) { var a = ageOf(p), f = FEM.indexOf(p.first) >= 0; if (a < 2) return 'baby'; not = not.concat(ps.filter(function (q) { return out[q.id] && q.first === p.first && q.last === p.last; }).map(function (q) { return out[q.id].k; })); var L = BASE.filter(function (b) { return a >= b.age[0] && a <= b.age[1] && (!b.fem || f) && (!b.male || !f) && !b.only && not.indexOf(b.id) < 0; }); return L[hash(p) % L.length].id; };
  var P = function (id) { return ps.filter(function (p) { return p.id === id && !p.nw; })[0]; };
  tasks.forEach(function (t) {
    var p = P(t.pid), o = {}, k = ''; if (!p) return; var had = out[p.id];
    if (t.k === 'room') { k = roomRec(t.cs).id; if (roomRec(t.cs).fem) o.s = 'F'; }
    if (t.k === 'sk') {
      var n = skill(t.sk); if (ageOf(p) < 2) k = 'baby'; else {
        if (t.ord) o.w = n; if (/Pap|Vaginal/.test(n)) o.s = 'F';
        if (!had) { var fit = FIT.filter(function (x) { return x[0].test(n); })[0]; k = fit ? fit[1][hash(p) % fit[1].length] : auto(p, ['moved']); } }
    }
    if (!had) { if (t.k === 'in' || t.k === 'out') k = 'htn'; if (t.k === 'er') k = ageOf(p) >= 50 ? 'cad' : 'chol'; if (t.k === 'ns') k = 'dm'; }
    if (t.k === 'in') o.n = 'January 4 for a blood pressure check';
    if (had && t.k !== 'room') k = had.k;
    put(p, k || auto(p, []), Object.assign({}, had && { w: had.w, n: had.n, s: had.s }, o));
  });
  tasks.forEach(function (t) { var w = t.tw && P(t.tw); if (w && !out[w.id]) put(w, auto(w, ['moved']), t.k === 'in' || t.k === 'room' ? { n: 'January 12 for a medicine check' } : {}); });
  ps.forEach(function (p) { if (!p.nw && !out[p.id]) put(p, auto(p, []), {}); if (out[p.id] && out[p.id].k === 'baby') out[p.id].o = p.sub; });
  return out;
}

// Well-baby visits are counted from the date of birth.
function baby(p, x) {
  var d = born(p), end = new Date(2026, 11, 23), fmt = function (t) { return ('0' + (t.getMonth() + 1)).slice(-2) + '/' + ('0' + t.getDate()).slice(-2) + '/' + t.getFullYear(); };
  var on = function (n) { var t = new Date(d[2], d[0] - 1, d[1] + n); while (t.getDay() % 6 === 0 || CLOSED.indexOf(fmt(t)) >= 0) t.setDate(t.getDate() + 1); return t > end ? '' : fmt(t); };
  var V = [[4, 'Newborn visit', 'First visit after the hospital', 'Temp 98.4, pulse 142, breaths 44', 'Parent says the baby feeds every 2 to 3 hours. Six wet diapers a day.', 'Soft spot flat. Lungs clear. Cord dry.', 'Healthy newborn.', 'Reviewed safe sleep on the back. Return at one month.'], [31, 'Well-baby visit', 'One-month checkup', 'Temp 98.6, pulse 138, breaths 40', 'Parent has no concerns. Baby looks at faces.', 'Growing along the curve. Hips normal.', 'Healthy infant.', 'Second hepatitis B vaccine given. Return at two months.']];
  var first = on(4), born2 = first && ['Hospital record', 'Newborn hearing screen', 'Passed, both ears', 'Pass', ''];
  return { pmh: 'Born at term, no problems at birth', psh: 'None', all: 'No known drug allergies', fam: 'None reported', meds: 'None', soc: { tob: 'never', alc: 'none', drug: 'none', live: 'family', guard: 'yes', ad: 'No', job: 'None (infant)' },
    v: V.map(function (v) { var t = on(v[0]); return t && [t].concat(v.slice(1)); }).filter(Boolean), r: first ? [born2, ['Hospital record', 'Newborn blood spot screen', 'Normal', 'Normal', '']] : [],
    c: first ? [[on(6), x.o, 'Parent', 'Question about feeding', 'Sent to the nurse', 'The nurse called back within the hour. Parent will count wet diapers and bring the list.']] : [], f: [], none: first ? '' : 'No results on file yet.' };
}
var CLOSED = ['01/01/2026', '01/19/2026', '05/25/2026', '06/19/2026', '07/03/2026', '09/07/2026', '11/26/2026', '12/24/2026', '12/25/2026', '01/01/2027'];

// The whole record for one patient. p: the chart. x: what assign() kept for this patient.
function get(p, x) {
  if (!x) return null;
  var B = x.k === 'baby' ? baby(p, x) : by(x.k), fam = x.k === 'baby' ? [x.o, 'parent', x.o + ' (parent), added at the first visit'] : FAM[x.k === 'cad' ? x.h % 3 : x.h % 4], h = {}, S = B.soc, age = x.a;
  var fill = function (s) { return s.replace('{fam}', fam ? fam[0] + ' (' + fam[1] + ')' : 'not named yet'); };
  var v = B.v.map(function (a) { return a.map(fill); }), r = B.r.slice(), pmh = B.pmh, w = x.w && x.k !== 'baby' && WHY.filter(function (y) { return y[0].test(x.w); })[0];
  if (x.n && v.length) { var L = v[v.length - 1]; L[7] += ' Return ' + x.n + '.'; }
  if (w) {
    var o = (p.orders || [])[0], vit = p.lastwt ? 'Weight ' + p.lastwt + ' pounds' : 'Vital signs in normal range';
    v.push(['12/18/2026', 'Follow-up', w[1], vit, w[3], w[4], w[5], 'Order written: ' + (o ? o.text : x.w) + '. Return January 4.']);
    if (w[2]) pmh = (pmh === 'None significant' ? '' : pmh + '; ') + w[2]; if (w[6]) r.push(w[6]);
  }
  var c = B.c.map(function (a) {
    if (a[0] !== '@fam') return a;
    return fam ? [a[1], fam[0], fam[1], a[2], 'Sent to Dr. Patel', 'Checked the HIPAA list first. ' + fam[0] + ' is on it. Dr. Patel returned the call.', 1]
      : [a[1], 'Sam Patel', 'brother', a[2], 'Declined and explained why', 'Not on the HIPAA list, so nothing was shared. The patient was told about the call.', 0];
  });
  h = { sex: x.s, tob: S.tob, alc: S.alc, drug: S.drug || 'none', guard: S.guard || 'none', code: S.code || 'full', ad: S.ad || (age > 64 ? 'Yes' : 'No'), poa: S.poa || 'none', pmh: pmh, psh: B.psh, all: B.all, fam: B.fam, meds: B.meds,
    auth: fam ? fam[2] : 'None added yet', roi: fam ? 'family' : 'none', job: S.job || (age > 66 ? 'Retired' : JOBS[x.h % JOBS.length]) };
  if (S.live) h.live = S.live; if (x.k === 'baby') h.ecn = x.o;
  if (v.length) { var z = v[v.length - 1], e = v.filter(function (a) { return /^(Physical|New patient|Newborn|Well)/.test(a[1]); }).pop() || z; h.lastex = e[0]; h.exnote = e[6]; } else { h.lastex = ''; h.exnote = ''; }
  return { h: h, v: v.reverse(), r: r.reverse(), c: c.slice().reverse(), f: B.f, none: B.none || '' };
}

// ---------- What the chart shows. esc is index.html's own. ----------
var sec = function (t, b) { return '<div class="sec"><h3>' + t + '</h3>' + b + '</div>'; }, EMPTY = '<p class="small">Nothing on file. This is a new patient. Ask which offices have their records.</p>';
function results(R, esc) {
  if (!R || !R.r.length) return sec('Past test results', R ? '<p class="small">' + esc(R.none || 'No results on file.') + '</p>' : EMPTY);
  return sec('Past test results', '<p class="small">On file from earlier visits. Newest first. Read only.</p><div class="scroll"><table class="prt"><tr><th>Date</th><th>Test</th><th>Result</th><th>Normal or goal</th></tr>' + R.r.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td><td>' + (x[4] ? '<b>' + esc(x[2]) + ' (' + esc(x[4]) + ')</b>' : esc(x[2])) + '</td><td>' + esc(x[3]) + '</td></tr>'; }).join('') + '</table></div><p class="small">Results were reviewed by ' + DR + '. If a patient asks what a result means, send the question to the provider.</p>');
}
function visits(R, esc) {
  if (!R || !R.v.length) return sec('Past visits', R ? '<p class="small">No visits on file yet.</p>' : EMPTY);
  return sec('Past visits', '<p class="small">Newest first. Open a visit to read the note. Read only.</p>' + R.v.map(function (x, i) {
    return '<details class="pv"' + (i ? '' : ' open') + '><summary><b>' + esc(x[0]) + '</b> ' + esc(x[1]) + ': ' + esc(x[2]) + '</summary><p><b>Medical assistant:</b> ' + esc(x[3]) + '. Medicines and allergies reviewed.</p><p><b>Patient reports:</b> ' + esc(x[4]) + '</p><p><b>Exam:</b> ' + esc(x[5]) + '</p><p><b>Assessment:</b> ' + esc(x[6]) + '</p><p><b>Plan:</b> ' + esc(x[7]) + '</p><p class="small">Signed by ' + DR + ', ' + esc(x[0]) + '</p></details>'; }).join(''));
}
function referrals(R, esc) {
  if (!R || !R.f.length) return sec('Past referrals', '<p class="small">No earlier referrals on file.</p>');
  return sec('Past referrals', R.f.map(function (x) { return '<div class="note"><b>' + esc(x[0]) + ': ' + esc(x[1]) + '</b><br>Reason: ' + esc(x[2]) + '<br>Status: ' + esc(x[3]) + '<br>' + esc(x[4]) + '</div>'; }).join(''));
}
function calls(R, esc) {
  if (!R || !R.c.length) return '';
  return '<h3 style="margin-top:14px">Earlier calls</h3>' + R.c.map(function (x) { return '<div class="note"><b>' + esc(x[0]) + ': ' + esc(x[1]) + ' (' + esc(x[2]) + ')</b><br>Asked about: ' + esc(x[3]) + '<br>' + (x.length > 6 ? 'Authorized: ' + (x[6] ? 'Yes' : 'No') + '. ' : '') + 'Done: ' + esc(x[4]) + '.<br>' + esc(x[5]) + '</div>'; }).join('');
}
if (window.document && document.head) { var css = document.createElement('style'); css.textContent = '.pv{background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin:8px 0}.pv summary{cursor:pointer;min-height:28px}.pv p{margin-top:6px}.prt{width:100%;border-collapse:collapse;margin:8px 0}.prt td,.prt th{vertical-align:top;text-align:left;padding:7px 12px 7px 0;border-bottom:1px solid var(--line);overflow-wrap:normal}'; document.head.appendChild(css); }
return { BASE: BASE, room: roomRec, FEM: FEM, WHY: WHY, CLOSED: CLOSED, assign: assign, get: get, results: results, visits: visits, referrals: referrals, calls: calls };
})();
