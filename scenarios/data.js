// Facts for the supply room and the patient visits. Edit text here to match your clinic.
// Main source: AMCA CMAC study guide 2022. Other details: Hartman, Medical Assisting: The Basics.
// Where the two differ, this follows AMCA. Every patient is made up.
(function () {
'use strict';

// ---- the supply room: cabinets and what is on each shelf ----
// Item line: id | name | picture | color | what it is for (used by Find it and the supply guide)
var CABS = [
  ['ppe', 'A', 'Gloves, masks and cleaning', '#1d5fa8', [
    'gloves|Exam gloves|box|#6fa8dc|Clean hand protection for exams, blood and body fluids',
    'mask|Surgical mask|box|#9fc5e8|Covers the nose and mouth against droplets, such as flu',
    'n95|N95 respirator|cup|#dfe5ea|Filters tiny germs that float in the air, such as tuberculosis',
    'gown|Isolation gown|cloth|#f2d25a|Covers your clothes when a patient is on precautions',
    'eye|Goggles or face shield|tool|#8fd0d8|Protects your eyes from splashes',
    'sani|Hand sanitizer|bottle|#c9e8d0|Cleans hands that are not visibly dirty',
    'wipes|Disinfectant wipes|bottle|#7aa95c|Cleans surfaces and equipment between patients',
    'bio|Biohazard bags|bag|#d9433f|Holds specimens for transport, or waste soaked with blood',
    'spill|Spill absorbent and scoop|kit|#e69138|Soaks up and lifts a blood spill without touching it'
  ]],
  ['vit', 'B', 'Vital signs and measuring', '#a3161d', [
    'bp|Blood pressure cuff, adult|kit|#3d4a63|Measures blood pressure on an average adult arm',
    'bpl|Blood pressure cuff, large adult|kit|#1f2a44|Measures blood pressure on a large arm',
    'bpc|Blood pressure cuff, child|kit|#7a8fb5|Measures blood pressure on a small arm',
    'steth|Stethoscope|tool|#5b4a8a|Lets you hear the heart, lungs and blood pressure sounds',
    'ox|Pulse oximeter|machine|#dfe5ea|Clips on a finger to read oxygen saturation',
    'therm|Digital thermometer|machine|#9fc5e8|Reads body temperature',
    'probe|Probe covers|box|#dfe5ea|Keeps the thermometer clean between patients',
    'watch|Watch with a second hand|tool|#c9a227|Times pulse and respirations for one full minute',
    'tape|Non-stretch measuring tape|roll|#f2d25a|Measures around a baby’s head and chest',
    'infscale|Infant scale|machine|#c9e8d0|Weighs a baby lying down',
    'board|Infant length board|stand|#d9b98a|Measures a baby’s length lying flat',
    'chart|Snellen eye chart|stand|#ffffff|Tests distance vision',
    'occ|Eye cover (occluder)|tool|#17171a|Covers one eye during a vision test'
  ]],
  ['lab', 'C', 'Blood draw', '#7b2d8b', [
    'tour|Tourniquet|roll|#6fa8dc|Tied 3 to 4 inches above the site so a vein fills',
    'hub|Needle and tube holder|syringe|#7aa95c|Draws blood from a vein into vacuum tubes',
    'fly|Winged needle set|syringe|#9fc5e8|Draws blood from small or fragile veins',
    'alc|Alcohol wipes|packet|#9fc5e8|Cleans skin before a needle or lancet',
    'gold|Gold top tube (serum separator)|tube|#d9a521|Blood tube for most chemistry tests',
    'lav|Lavender top tube|tube|#a074c4|Blood tube with EDTA for a CBC',
    'blue|Light blue top tube|tube|#7fc4e8|Blood tube with sodium citrate for clotting tests',
    'gray|Gray top tube|tube|#8b9098|Blood tube with sodium fluoride for glucose tests',
    'green|Green top tube|tube|#4f9a56|Blood tube with heparin for some chemistry tests',
    'label|Specimen labels|roll|#ffffff|Puts two identifiers, the date and time on a specimen',
    'sharps|Portable sharps container|bottle|#d9433f|Holds used needles and lancets right after use'
  ]],
  ['spec', 'D', 'Specimen collection', '#8a6d1d', [
    'cup|Sterile specimen cup|cup|#f2d25a|Collects a clean-catch urine sample',
    'towel|Cleansing towelettes|packet|#c9e8d0|Lets the patient clean the area before a clean-catch sample',
    'jug|24-hour urine jug|bottle|#e69138|Collects every drop of urine for a full day',
    'swab|Culture swab and transport tube|tube|#e06868|Carries germs from a wound or throat to the lab',
    'formalin|Specimen jar with 10% formalin|bottle|#9fc5e8|Preserves tissue from a biopsy',
    'pap|Liquid Pap vial|bottle|#a074c4|Holds cervical cells for the lab',
    'brush|Cervical brush and spatula|tool|#dfe5ea|Collects cells from the cervix',
    'stool|Stool test cards|packet|#d9b98a|Checks for hidden blood in stool',
    'sputum|Sputum container|cup|#dfe5ea|Collects mucus coughed up from the lungs'
  ]],
  ['test', 'E', 'Rapid tests', '#2b6f8f', [
    'strep|Rapid strep kit|kit|#e06868|Checks a throat swab for group A strep in minutes',
    'flu|Rapid flu kit|kit|#6fa8dc|Checks a nasal swab for flu A and B in minutes',
    'hcg|Urine pregnancy test|packet|#f4b6c2|Finds the hormone hCG in urine',
    'dip|Urine test strips|bottle|#f2d25a|Checks urine for glucose, protein, blood, nitrite and more',
    'meter|Glucose meter|machine|#3d4a63|Reads blood sugar from one drop',
    'gstrip|Glucose test strips|bottle|#9fc5e8|Goes in the meter to hold the drop of blood',
    'lancet|Lancets|packet|#4f9a56|Makes a small puncture in a fingertip'
  ]],
  ['wound', 'F', 'Wound care', '#b0561f', [
    'gauze|Gauze pads|packet|#ffffff|Holds pressure on a site or covers a wound',
    'band|Adhesive bandages|box|#d9b98a|Covers a small puncture after a shot or blood draw',
    'roll|Gauze roll|roll|#ffffff|Wraps around a limb to hold a dressing on',
    'mtape|Medical tape|roll|#dfe5ea|Holds a dressing in place',
    'saline|Sterile saline|bottle|#9fc5e8|Rinses a wound without harming healing tissue',
    'antis|Antiseptic wipes|packet|#b0561f|Cleans the skin around stitches or staples',
    'strips|Skin closure strips|packet|#ffffff|Holds the edges of a healing cut together after stitches come out',
    'non|Non-stick dressing|packet|#c9e8d0|Covers a burn or raw wound without sticking'
  ]],
  ['ster', 'G', 'Sterile and surgical', '#22682a', [
    'sglove|Sterile gloves|packet|#4f9a56|Lets you touch items on a sterile field',
    'drape|Sterile drape|cloth|#4f9a56|Makes a germ-free area around a procedure site',
    'suture|Suture tray|kit|#8b9098|Has the tools to close a cut with stitches',
    'srem|Suture removal kit|kit|#c9a227|Has small scissors and forceps to take out stitches',
    'strem|Staple removal kit|kit|#6b6b72|Bends skin staples so they lift out',
    'biop|Skin biopsy tray|kit|#5b4a8a|Has the tools to remove a mole or skin sample',
    'dtray|Sterile dressing tray|kit|#9fc5e8|Has the sterile items to change a surgical dressing',
    'povi|Povidone iodine swabs|packet|#7a3b1d|Prepares skin before a minor surgery',
    'scrub|Surgical scrub brush|tool|#f2d25a|Cleans hands and arms before sterile work',
    'ind|Autoclave indicators|roll|#d9b98a|Changes color when a pack reached sterilizing conditions'
  ]],
  ['exam', 'H', 'Exam room', '#55555c', [
    'egown|Patient gown|cloth|#9fc5e8|What the patient wears for an exam',
    'sheet|Drape sheet|cloth|#ffffff|Covers the patient for privacy during an exam',
    'paper|Exam table paper|roll|#ffffff|Fresh cover for the table for each patient',
    'lube|Lubricant|bottle|#c9e8d0|Makes a pelvic or rectal exam more comfortable',
    'specu|Vaginal speculum|tool|#8fd0d8|Lets the provider see the cervix',
    'tongue|Tongue depressors|box|#d9b98a|Holds the tongue down to see the throat',
    'oto|Otoscope and covers|tool|#3d4a63|Lets the provider see the ear canal and eardrum',
    'pen|Penlight|tool|#17171a|Checks pupils and lights up the throat',
    'hammer|Reflex hammer|tool|#d9433f|Checks knee and elbow reflexes',
    'fila|Monofilament|tool|#a074c4|Checks feeling in the feet of a patient with diabetes',
    'ears|Ear syringe and basin|kit|#6fa8dc|Flushes earwax and catches the water',
    'pad|Towels and waterproof pads|cloth|#c9e8d0|Keeps the patient’s clothes dry during an irrigation',
    'ekg|EKG machine|machine|#dfe5ea|Records the electrical activity of the heart',
    'elec|EKG electrodes|packet|#f4b6c2|Sticks to the chest, arms and legs to carry the heart signal'
  ]],
  ['med', 'I', 'Needles and medicines (locked)', '#5b4a8a', [
    's3|3 mL syringe|syringe|#dfe5ea|Measures most injections into a muscle',
    's1|1 mL tuberculin syringe|syringe|#f2d25a|Measures very small doses, such as 0.1 mL',
    'ins|Insulin syringe|syringe|#e69138|Measures insulin in units',
    'n1|25 gauge, 1 inch needle|packet|#6fa8dc|Reaches a muscle for an injection',
    'n58|25 gauge, 5/8 inch needle|packet|#9fc5e8|Reaches the fat layer under the skin',
    'n27|27 gauge, 3/8 inch needle|packet|#8b9098|Goes just into the skin for a TB skin test',
    'b12|Vitamin B12 vial, 1,000 mcg/mL|vial|#e06868|An injection for low vitamin B12',
    'lido|Lidocaine vial|vial|#7aa95c|Numbs the skin before stitches or a biopsy',
    'albut|Albuterol nebulizer solution|vial|#7fc4e8|Medicine that opens tight airways',
    'mcup|Medicine cup|cup|#ffffff|Measures a dose by mouth',
    'vis|Vaccine Information Statements|packet|#ffffff|The sheet a patient must get before each vaccine'
  ]],
  ['cold', 'J', 'Refrigerator (2 to 8 °C)', '#2f7f86', [
    'tdap|Tdap vaccine|vial|#4f9a56|Protects teens and adults from tetanus, diphtheria and whooping cough',
    'dtap|DTaP vaccine, infant|vial|#f2d25a|Protects babies from diphtheria, tetanus and whooping cough',
    'fluv|Flu vaccine|vial|#6fa8dc|Protects against seasonal flu',
    'ppd|Tuberculin (PPD) vial|vial|#a074c4|Injected into the skin to test for tuberculosis',
    'insul|Insulin vial|vial|#e69138|Lowers blood sugar',
    'ctrl|Test control solutions|vial|#8b9098|Proves a test kit works before a patient is tested'
  ]],
  ['mob', 'K', 'Casts, wraps and walking aids', '#6b7a1f', [
    'ace|Elastic bandage and clips|roll|#d9b98a|Wraps a sprain to support it and limit swelling',
    'crut|Crutches|stand|#d9b98a|Keeps weight off an injured leg',
    'walk|Walker|stand|#8b9098|Gives steady support on both sides',
    'belt|Gait (transfer) belt|roll|#6fa8dc|Goes around the waist so you can steady a patient',
    'chair|Wheelchair|stand|#3d4a63|Moves a patient who cannot walk safely',
    'ice|Cold pack|packet|#7fc4e8|Eases pain and swelling from a new injury',
    'wrapc|Clean cloth cover|cloth|#ffffff|Goes between a cold pack and the skin',
    'pillow|Pillow|cloth|#c9e8d0|Raises an injured limb above the heart',
    'stock|Stockinette|roll|#ffffff|The first soft layer under a cast',
    'cpad|Cast padding|roll|#dfe5ea|Cushions the skin and bones under a cast',
    'fiber|Fiberglass casting rolls|roll|#6fa8dc|Hardens into the outside of a cast',
    'water|Basin of room temperature water|cup|#9fc5e8|Wets the casting rolls',
    'sciss|Bandage scissors|tool|#8b9098|Cuts wraps without poking the skin'
  ]],
  ['em', 'L', 'Breathing and emergency', '#d9433f', [
    'neb|Nebulizer machine|machine|#9fc5e8|Turns liquid medicine into a mist to breathe',
    'nkit|Nebulizer mask and tubing|kit|#c9e8d0|Carries medicine mist from the machine to the patient',
    'peak|Peak flow meter|tool|#e06868|Shows how fast a patient can blow air out',
    'mouth|Disposable mouthpieces|packet|#ffffff|Keeps a breathing test clean for each patient',
    'space|Spacer|tool|#8fd0d8|Attaches to an inhaler so more medicine reaches the lungs',
    'o2|Oxygen tank and mask|bottle|#4f9a56|Gives extra oxygen when the provider orders it',
    'aed|AED|machine|#d9433f|Checks the heart rhythm and can give a shock',
    'pocket|CPR pocket mask|cup|#dfe5ea|A barrier for giving rescue breaths',
    'epi|Epinephrine auto-injector|syringe|#e69138|The first medicine for a severe allergic reaction',
    'sugar|Juice or glucose tablets|bottle|#e69138|Raises low blood sugar fast in an awake patient',
    'blank|Blanket|cloth|#a3161d|Keeps a patient in shock warm'
  ]]
];
var ITEMS = {}, CAB = {};
CABS = CABS.map(function (c) { return CAB[c[0]] = { id: c[0], l: c[1], n: c[2], c: c[3], items: c[4].map(function (s) { var p = s.split('|'); ITEMS[p[0]] = { id: p[0], n: p[1], pic: p[2], c: p[3], use: p[4], cab: c[0] }; return p[0]; }) }; });

// Never marked as extra: any task allows hand cleaning, gloves, cleaning wipes and fresh table paper.
var FINE = ['sani', 'gloves', 'wipes', 'paper'];
// Items with a date or a sterile seal. On each tray, one of these asks the student to choose a good package.
var DATED = ['alc', 'gold', 'lav', 'blue', 'cup', 'swab', 'pap', 'strep', 'flu', 'hcg', 'dip', 'gstrip', 'gauze', 'saline', 'antis', 'sglove', 'drape', 'suture', 'srem', 'strem', 'biop', 'dtray', 'povi', 'elec', 'b12', 'lido', 'albut', 'tdap', 'dtap', 'fluv', 'ppd', 'epi', 'formalin', 'hub'];

// ---- trays: the supplies each order calls for ----
// need: a list inside the list means any one of those is right. ok: fine to bring, not required.
// no: why a tempting extra is wrong. a: AMCA category.
var TRAYS = {
  vitals: { n: 'Adult vital signs', order: 'Full set of vital signs: temperature, pulse, respirations, blood pressure and oxygen', a: '3.04', need: ['bp', 'steth', 'ox', 'therm', 'probe', 'watch'], ok: ['alc'], no: { bpl: 'A cuff that is too big reads too low. This patient has an average arm.', bpc: 'A child cuff on an adult arm reads too high.' }, tip: 'Alcohol wipes for the stethoscope are a good extra.' },
  bplarge: { n: 'Blood pressure, large arm', order: 'Manual blood pressure. The adult cuff does not close around this patient’s upper arm', a: '3.04', need: ['bpl', 'steth'], ok: ['alc', 'watch'], no: { bp: 'A cuff that is too small reads too high.' }, tip: 'The cuff must fit the arm.' },
  ortho: { n: 'Orthostatic blood pressure', order: 'Blood pressure and pulse lying down, then standing', a: '3.04', need: ['bp', 'steth', 'watch'], ok: ['alc', 'belt', 'chair', 'ox'], tip: 'A gait belt is a smart extra for a dizzy patient.' },
  infant: { n: 'Infant measurements', order: 'Weight, length, head and chest circumference for a 4-month-old', a: '3.04', need: ['infscale', 'board', 'tape'], ok: ['therm', 'probe', 'watch', 'steth'], no: { bp: 'Blood pressure is rarely measured on infants.', bpc: 'Blood pressure is rarely measured on infants.' }, tip: 'Clean the scale and board before and after.' },
  vision: { n: 'Vision screening', order: 'Distance vision, each eye and both eyes', a: '3.05', need: ['chart', 'occ'], ok: ['alc', 'tape'], no: { oto: 'An otoscope is for ears.' }, tip: 'Clean the eye cover between patients.' },
  physical: { n: 'Physical exam setup', order: 'Set up exam room 2 for a full physical', a: '3.05', need: ['egown', 'sheet', 'oto', 'pen', 'tongue', 'hammer'], ok: ['steth', 'bp', 'therm', 'probe', 'lube', 'ox', 'watch', 'alc'], no: { specu: 'A speculum is for a pelvic exam, which is not on this order.' }, tip: 'Put fresh paper on the table too.' },
  blood: { n: 'Blood draw: CBC and chemistry', order: 'Venipuncture for a CBC and a lipid panel', a: '3.03', need: ['gloves', 'tour', 'alc', ['hub', 'fly'], 'gold', 'lav', 'gauze', 'band', 'label', 'sharps'], ok: ['bio', 'mtape', 'hub', 'fly'], no: { blue: 'Light blue is for clotting tests, which are not on this order.', gray: 'Gray is for glucose tests, which are not on this order.', green: 'Heparin is not needed for these tests.', lancet: 'A lancet is for a fingertip, not a vein.' }, tip: 'Gold is for the lipid panel and lavender is for the CBC.' },
  coag: { n: 'Blood draw: clotting test', order: 'Venipuncture for a PT (clotting test). The patient takes a blood thinner', a: '3.03', need: ['gloves', 'tour', 'alc', ['hub', 'fly'], 'blue', 'gauze', 'band', 'label', 'sharps'], ok: ['bio', 'mtape', 'hub', 'fly'], no: { lav: 'EDTA is for a CBC. It would spoil a clotting test.', gold: 'A serum tube lets blood clot, so it cannot be used for a PT.' }, tip: 'Hold pressure longer when a patient takes a blood thinner.' },
  finger: { n: 'Finger-stick glucose', order: 'Finger-stick blood glucose now', a: '3.03', need: ['gloves', 'alc', 'lancet', 'meter', 'gstrip', 'gauze', 'band', 'sharps'], ok: ['ctrl', 'bio'], no: { tour: 'A finger stick does not need a tourniquet.', gray: 'A gray tube is for a vein draw.', insul: 'You only test. Insulin needs its own order.' }, tip: 'Lancets go in the sharps container.' },
  clean: { n: 'Clean-catch urine', order: 'Clean-catch midstream urine for a culture', a: '3.03', need: ['gloves', 'cup', 'towel', 'label', 'bio'], ok: ['dip'], no: { jug: 'The jug is for a 24-hour collection.' }, tip: 'Label the cup with two identifiers.' },
  dip: { n: 'Urine dipstick', order: 'Dipstick the urine sample in the lab', a: '3.03', need: ['gloves', 'dip', 'watch'], ok: ['ctrl', 'eye', 'gauze', 'bio', 'label'], no: { gstrip: 'Glucose meter strips are for blood.' }, tip: 'You need a watch because each pad has its own read time.' },
  hcg: { n: 'Urine pregnancy test', order: 'Urine pregnancy test', a: '3.03', need: ['gloves', 'cup', 'label', 'hcg'], ok: ['watch', 'ctrl', 'bio', 'towel'], no: { dip: 'Dipstick pads do not find hCG.' }, tip: 'A first morning sample is preferred.' },
  day24: { n: '24-hour urine teaching', order: 'Send the patient home with supplies for a 24-hour urine', a: '3.03', need: ['jug', 'label'], ok: ['bio'], no: { cup: 'One cup cannot hold a full day of urine.' }, tip: 'Keep the jug cold for the whole 24 hours.' },
  stool: { n: 'Stool cards to go home', order: 'Stool test cards for hidden blood, collected at home', a: '3.03', need: ['stool', 'label'], ok: ['bio'], tip: 'Go over the diet and medicine rules with the patient.' },
  strep: { n: 'Rapid strep test', order: 'Rapid strep test', a: '3.03', need: ['gloves', 'mask', 'strep', 'tongue'], ok: ['eye', 'ctrl', 'watch', 'pen', 'label', 'swab', 'bio'], no: { flu: 'The flu kit uses a nasal swab and finds a different germ.' }, tip: 'The kit has its own swab. A mask protects you when the patient gags or coughs.' },
  flu: { n: 'Rapid flu test', order: 'Rapid flu test', a: '3.03', need: ['gloves', 'mask', 'flu'], ok: ['eye', 'ctrl', 'watch', 'label', 'bio', 'gown'], no: { strep: 'The strep kit uses a throat swab and finds a different germ.', n95: 'Flu spreads by droplets, so a surgical mask is used.' }, tip: 'Give the patient a mask too.' },
  wcult: { n: 'Wound culture', order: 'Culture the draining wound', a: '3.03', need: ['gloves', 'swab', 'label', 'bio'], ok: ['saline', 'gauze', 'non', 'mtape', 'eye'], no: { formalin: 'Formalin would kill the germs the lab needs to grow.', antis: 'Antiseptic before the swab can kill the germs you need to find.' }, tip: 'Swab inside the wound, not the skin around it.' },
  bleed: { n: 'Stop bleeding', order: 'Direct pressure on a bleeding hand', a: '3.05', need: ['gloves', 'gauze', 'roll'], ok: ['eye', 'mtape', 'gown', 'bio', 'pillow', 'mask', 'blank'], no: { tour: 'Press on the wound first. This tourniquet is for blood draws.', band: 'An adhesive bandage is too small for this.' }, tip: 'Gloves go on first.' },
  lac: { n: 'Stitches for a cut', order: 'Set up for the provider to clean and stitch a cut', a: '3.05', need: ['gloves', 'suture', 'sglove', 'drape', 'saline', 'povi', 'lido', 's3', ['n1', 'n58', 'n27'], 'gauze', 'sharps'], ok: ['roll', 'mtape', 'non', 'eye', 'mask', 'bio', 'alc', 'n1', 'n58', 'n27', 'scrub', 'antis', 'gown'], no: { srem: 'That kit takes stitches out.', formalin: 'No tissue is going to the lab.' }, tip: 'The provider gives the lidocaine.' },
  srem: { n: 'Suture removal', order: 'Remove 6 stitches from the forearm', a: '3.05', need: ['gloves', 'srem', 'antis', 'gauze'], ok: ['strips', 'mtape', 'non', 'bio', 'sharps', 'roll'], no: { suture: 'A suture tray puts stitches in.', strem: 'That kit is for staples.' }, tip: 'Count the stitches on the gauze.' },
  staple: { n: 'Staple removal', order: 'Remove 8 staples from the knee', a: '3.05', need: ['gloves', 'strem', 'antis', 'gauze'], ok: ['strips', 'mtape', 'non', 'bio', 'sharps', 'roll'], no: { srem: 'That kit is for stitches.' }, tip: 'Count the staples on the gauze.' },
  dress: { n: 'Surgical dressing change', order: 'Change the dressing on a clean surgical wound using sterile technique', a: '3.05', need: ['gloves', 'dtray', 'sglove', 'scrub', 'mtape'], ok: ['gauze', 'antis', 'saline', 'bio', 'mask'], no: { non: 'Use the dressing that was ordered.' }, tip: 'Exam gloves take the old dressing off. Sterile gloves put the new one on.' },
  burn: { n: 'Minor burn', order: 'Cover a small first-degree burn after it has been cooled with water', a: '3.05', need: ['gloves', ['non', 'gauze'], ['roll', 'mtape']], ok: ['non', 'gauze', 'roll', 'mtape', 'saline', 'sciss'], no: { ice: 'Ice can damage burned skin.', lube: 'Never put ointment or grease on a burn.' }, tip: 'Cool, clean water first. No ice and no ointment.' },
  biop: { n: 'Skin biopsy', order: 'Set up for the provider to remove a mole and send it to the lab', a: '3.05', need: ['gloves', 'biop', 'sglove', 'drape', 'povi', 'lido', 's3', ['n1', 'n58', 'n27'], 'gauze', 'formalin', 'label', 'sharps', 'bio'], ok: ['mtape', 'band', 'non', 'eye', 'mask', 'scrub', 'alc', 'suture', 'n1', 'n58', 'n27', 'gown'], no: { swab: 'A swab is for germs. This is tissue.', saline: 'Tissue goes in formalin, not saline.' }, tip: 'Label the jar, not the lid.' },
  ear: { n: 'Ear irrigation', order: 'Irrigate the left ear with warm sterile saline to remove wax', a: '3.05', need: ['gloves', 'ears', 'saline', 'pad', 'oto'], ok: ['gauze', 'therm', 'eye'], no: { swab: 'Swabs push wax deeper.' }, tip: 'Warm the saline to body temperature.' },
  ekg: { n: '12-lead EKG', order: '12-lead EKG', a: '3.02', need: ['ekg', 'elec', 'alc', 'egown'], ok: ['sheet', 'gauze', 'blank'], no: { lube: 'Gel or lotion on the skin stops electrodes from sticking.', aed: 'An AED is for a patient with no pulse.' }, tip: 'Clean, dry skin gives a clear tracing.' },
  pap: { n: 'Pelvic exam and Pap test', order: 'Set up for a pelvic exam and Pap test', a: '3.05', need: ['gloves', 'egown', 'sheet', 'specu', 'lube', 'pap', 'brush', 'label'], ok: ['bio', 'pen', 'pad', 'gauze'], no: { formalin: 'Pap cells go in the liquid Pap vial.' }, tip: 'Label the vial before it leaves the room.' },
  foot: { n: 'Diabetic foot check', order: 'Set up for a diabetic foot exam', a: '3.05', need: ['fila'], ok: ['pad', 'pen', 'hammer', 'gauze', 'sheet', 'pillow'], no: { lancet: 'The foot check does not break the skin.' }, tip: 'Have the patient take off both shoes and socks.' },
  flushot: { n: 'Flu vaccine, adult', order: 'Flu vaccine 0.5 mL IM, deltoid', a: '3.06', need: ['gloves', 'fluv', 's3', 'n1', 'alc', 'gauze', 'band', 'sharps', 'vis'], ok: ['s1'], no: { n58: 'A 5/8 inch needle may not reach an adult’s muscle.', ins: 'Insulin syringes are marked in units.' }, tip: 'Give the Vaccine Information Statement before the shot.' },
  tdap: { n: 'Tdap vaccine', order: 'Tdap 0.5 mL IM, deltoid', a: '3.06', need: ['gloves', 'tdap', 's3', 'n1', 'alc', 'gauze', 'band', 'sharps', 'vis'], ok: ['s1'], no: { dtap: 'DTaP is for young children. Tdap is for teens and adults.', n58: 'A 5/8 inch needle may not reach an adult’s muscle.' }, tip: 'Tdap and DTaP look alike. Read the label three times.' },
  dtap: { n: 'DTaP vaccine, infant', order: 'DTaP 0.5 mL IM, vastus lateralis (thigh)', a: '3.06', need: ['gloves', 'dtap', ['s3', 's1'], 'n1', 'alc', 'gauze', 'band', 'sharps', 'vis'], ok: ['s3', 's1'], no: { tdap: 'Tdap is for teens and adults. Babies get DTaP.' }, tip: 'The thigh is the site for children under 3.' },
  b12: { n: 'Vitamin B12 injection', order: 'Vitamin B12 1,000 mcg IM, deltoid', a: '3.06', need: ['gloves', 'b12', 's3', 'n1', 'alc', 'gauze', 'band', 'sharps'], ok: ['epi', 's1'], no: { ins: 'Insulin syringes are marked in units.', vis: 'That sheet is for vaccines. B12 is a vitamin.', n58: 'A 5/8 inch needle may not reach an adult’s muscle.' }, tip: '1 mL of 1,000 mcg/mL is the full dose.' },
  ppd: { n: 'TB skin test', order: 'Tuberculin (PPD) 0.1 mL intradermal, inner forearm', a: '3.06', need: ['gloves', 'ppd', 's1', 'n27', 'alc', 'gauze', 'sharps'], ok: [], no: { band: 'Do not press or cover the wheal with a bandage.', s3: 'A 3 mL syringe cannot measure 0.1 mL well.', n1: 'A 1 inch needle is for a muscle.' }, tip: 'Do not rub the wheal.' },
  neb: { n: 'Nebulizer treatment', order: 'Albuterol nebulizer treatment now', a: '3.06', need: ['neb', 'nkit', 'albut', 'ox', 'gloves'], ok: ['steth', 'watch', 'mask', 'eye', 'mcup', 'peak', 'mouth'], no: { space: 'A spacer goes on an inhaler, not a nebulizer.' }, tip: 'Check pulse and oxygen before and after.' },
  peak: { n: 'Peak flow', order: 'Peak flow, best of three', a: '3.03', need: ['peak', 'mouth', 'gloves'], ok: ['ox', 'watch', 'steth'], tip: 'New mouthpiece for every patient.' },
  wrap: { n: 'Sprained ankle wrap', order: 'Ice, elastic bandage and raise the ankle', a: '3.05', need: ['ace', 'ice', 'wrapc', 'pillow'], ok: ['sciss', 'mtape', 'chair', 'crut'], no: { fiber: 'No cast is ordered.' }, tip: 'Never put a cold pack right on the skin.' },
  crut: { n: 'Crutch fitting', order: 'Fit and teach crutches', a: '3.05', need: ['crut', 'belt'], ok: ['chair', 'watch'], no: { walk: 'The order says crutches.' }, tip: 'Check that every rubber tip is tight.' },
  walk: { n: 'Walking with a walker', order: 'Help the patient walk with a walker', a: '3.05', need: ['walk', 'belt'], ok: ['chair'], no: { crut: 'The order says a walker.' }, tip: 'Check the rubber tips and handles first.' },
  cast: { n: 'Arm cast', order: 'Set up for the provider to put on a short arm cast', a: '3.05', need: ['gloves', 'stock', 'cpad', 'fiber', 'water', 'sciss'], ok: ['pad', 'gauze', 'antis', 'pillow', 'eye'], no: { ace: 'An elastic bandage is for a sprain or splint.' }, tip: 'In order: stockinette, padding, casting rolls.' },
  air: { n: 'PPE for airborne precautions', order: 'Dress to enter the room of a patient who may have tuberculosis', a: '3.01', need: ['n95', 'gown', 'eye', 'gloves'], ok: ['bio'], no: { mask: 'A surgical mask does not filter germs that float in the air. The patient wears it. You need an N95.' }, tip: 'Your N95 must be fit tested.' },
  spill: { n: 'Blood spill', order: 'Clean up blood from a broken tube on the lab floor', a: '3.01', need: ['gloves', 'spill', 'wipes', 'bio', 'sharps'], ok: ['gown', 'eye', 'mask', 'gauze'], tip: 'Pick up broken glass with the scoop, never your hands, and put it in the sharps container.' },
  stock: { n: 'Restock an exam room', order: 'Restock exam room 1 for the morning: exam gloves, table paper, gowns, alcohol wipes, tongue depressors and lubricant', a: '4.05', need: ['gloves', 'paper', 'egown', 'alc', 'tongue', 'lube'], ok: ['sheet', 'gauze'], tip: 'Put new stock behind the old stock so the oldest is used first.' },
  chest: { n: 'Chest pain emergency', order: 'Bring what the team needs for a patient with chest pain', a: '4.05', need: ['aed', 'o2', 'bp', 'steth', 'ox', 'ekg', 'elec'], ok: ['pocket', 'blank', 'watch', 'alc', 'egown', 'sheet', 'epi', 'chair', 'bpl'], no: { sugar: 'Nothing to eat or drink.' }, tip: 'Bring the AED before you need it.' },
  allergy: { n: 'Severe allergic reaction', order: 'Bring what the team needs for anaphylaxis', a: '4.05', need: ['epi', 'o2', 'bp', 'steth', 'ox'], ok: ['aed', 'pocket', 'blank', 'watch', 'alc', 'sharps', 's3', 's1', 'n1', 'gauze', 'band', 'neb', 'nkit', 'albut'], no: { sugar: 'Nothing to eat or drink.' }, tip: 'Epinephrine comes first.' },
  low: { n: 'Low blood sugar', order: 'The patient is awake and shaky with a glucose of 54. Follow the office protocol for low blood sugar', a: '4.05', need: ['sugar', 'meter', 'gstrip', 'lancet', 'alc', 'gloves', 'gauze', 'sharps'], ok: ['band', 'bp', 'steth', 'ox', 'mcup', 'watch', 'bio'], no: { insul: 'Insulin would push the sugar even lower. It could be fatal.', ins: 'Insulin would push the sugar even lower.' }, tip: 'You need test supplies again to recheck.' }
};
window.ROOM = { CABS: CABS, CAB: CAB, ITEMS: ITEMS, FINE: FINE, DATED: DATED, TRAYS: TRAYS };
})();
