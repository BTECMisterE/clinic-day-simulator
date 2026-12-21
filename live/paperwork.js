// Printable paperwork for each patient. Fictional patients and a fictional office; for training only.
window.LIVE = window.LIVE || {};
(function (L) {
  'use strict';
  var OFFICE = { name: 'Patel Family Medicine', addr: '100 Main St, Suite 2, Bristol, CT', phone: '860-555-0100', doc: 'Dr. A. Patel, MD' };

  // Patient education by diagnosis (ICD-10-CM). Original plain-language text.
  L.EDU = {
    'J02.0': ['Strep throat', 'Strep throat is an infection of the throat caused by bacteria. It spreads through coughs, sneezes and shared cups.',
      ['Take the antibiotic exactly as prescribed and finish all of it, even when you feel better.', 'Rest, drink plenty of fluids, and try warm drinks, cold treats or salt-water gargles for the pain.', 'Stay home from school or work until you have taken the antibiotic for at least 12 hours and have no fever.', 'Replace your toothbrush after a few days on the antibiotic. Do not share cups or utensils.'],
      ['You have trouble breathing or swallowing, or you drool.', 'You cannot drink enough to stay hydrated.', 'You get a rash, or you are not better after 2 to 3 days on the antibiotic.']],
    'J45.909': ['Asthma', 'Asthma makes the airways swell and tighten, so it is hard to move air in and out. Colds, smoke, pets, pollen and exercise can set it off.',
      ['Keep your rescue inhaler with you at all times, and check how many puffs are left.', 'Use the inhaler the way you were shown: shake it, breathe out, seal your lips, press and breathe in slowly, then hold your breath for about 10 seconds.', 'Stay away from smoke and the things you know set off your asthma.', 'Write down when you need the inhaler. Needing it more often means the asthma is not under control.'],
      ['Your rescue inhaler does not help, or you need it more than every 4 hours.', 'Your lips or fingernails look blue or gray, or you are too short of breath to talk. Call 911.']],
    'N39.0': ['Urinary tract infection (UTI)', 'A UTI is an infection in the bladder or another part of the urinary tract. It can cause burning, urgency and needing to go often.',
      ['Take the antibiotic exactly as prescribed and finish all of it.', 'Drink plenty of water.', 'Do not hold your urine. Go when you feel the urge.', 'We sent a urine culture to the lab. We will call you if the antibiotic needs to change.'],
      ['You get a fever, chills, back or side pain, or vomiting.', 'You are not better after 2 days on the antibiotic.']],
    'E11.9': ['Type 2 diabetes', 'With type 2 diabetes the body does not use insulin well, so sugar builds up in the blood. Over time high sugar can harm the eyes, kidneys, nerves and heart.',
      ['Take your diabetes medicine every day as prescribed.', 'Check your blood sugar as you were taught and bring your log to each visit.', 'Fill half your plate with vegetables, choose water instead of sugary drinks, and try to be active most days.', 'See an eye doctor every year and check your feet every day for cuts or sores.'],
      ['Your blood sugar is under 70 or over 300, or you feel shaky, sweaty or confused.', 'You have a foot sore that is not healing.']],
    'R00.2': ['Palpitations', 'Palpitations are the feeling that your heart is racing, pounding or skipping. Caffeine, stress, lack of sleep and some medicines can cause them.',
      ['Cut back on coffee, energy drinks and other caffeine.', 'Get enough sleep and drink enough water.', 'Write down when they happen, how long they last and what you were doing.', 'Come back to have your blood pressure checked again.'],
      ['You have chest pain, fainting, or trouble breathing. Call 911.', 'The racing does not stop or keeps coming back.']],
    'M54.50': ['Low back pain', 'Most low back pain comes from a strained muscle and gets better in a few weeks.',
      ['Keep moving gently. Short walks help more than bed rest.', 'Use heat for 15 to 20 minutes at a time.', 'Lift with your legs and keep loads close to your body.', 'Go to physical therapy and do the exercises they give you.'],
      ['You have numbness or weakness in your legs, or numbness between your legs.', 'You cannot control your bladder or bowels. Go to the emergency room.', 'The pain gets worse instead of better, or you have a fever.']],
    'R51.9': ['Headache', 'Many headaches come from eye strain, stress, poor sleep or skipped meals. High blood pressure can also play a part.',
      ['Take breaks from screens and reading, and use good light.', 'Get your eyes checked by the eye doctor you were referred to.', 'Drink water, eat regular meals and keep a regular sleep schedule.', 'Come back to have your blood pressure checked again.'],
      ['You have the worst headache of your life, or it starts suddenly. Call 911.', 'You have weakness, trouble speaking, confusion, a stiff neck or fever with the headache.']],
    'L25.9': ['Contact dermatitis (skin rash)', 'Contact dermatitis is an itchy rash caused by something that touched your skin, like a new soap or detergent.',
      ['Stop using whatever caused the rash. Go back to your old laundry soap.', 'Use the cream as prescribed. Do not put it on your face.', 'Use cool cloths and take lukewarm, not hot, showers.', 'Try not to scratch. Keep your nails short.'],
      ['The rash spreads, blisters, oozes or looks infected.', 'You have swelling of the face or trouble breathing. Call 911.']],
    'I10': ['High blood pressure', 'High blood pressure means the force of blood on your artery walls stays too high. It often has no symptoms but raises the risk of heart attack and stroke.',
      ['Take your blood pressure medicine every day if one is prescribed.', 'Eat less salt and more fruits and vegetables.', 'Be active most days, limit alcohol and do not smoke.', 'Have your blood pressure checked as scheduled.'],
      ['You have chest pain, a severe headache, trouble speaking or weakness on one side. Call 911.']],
    'R05.9': ['Cough', 'Most coughs come from a cold or other virus and get better on their own in 1 to 3 weeks.',
      ['Rest and drink plenty of fluids.', 'Honey in warm tea can soothe the throat (not for children under 1 year).', 'Cover your cough and wash your hands often.'],
      ['You have trouble breathing, chest pain or a high fever.', 'You cough up blood, or the cough lasts more than 3 weeks.']],
    'R10.2': ['Pelvic pain', 'Pelvic pain is pain low in the belly. It has many causes, and more tests may be needed to find the reason.',
      ['Keep a record of when the pain happens and how bad it is.', 'Use heat and rest as needed.', 'Keep any follow-up visits and tests that were ordered.'],
      ['The pain becomes severe or sudden, or you have a fever, fainting or heavy bleeding. Go to the emergency room.']],
    'Z32.02': ['Pregnancy test negative', 'Your pregnancy test today was negative.',
      ['If your period does not start, or you still think you may be pregnant, a test can be repeated in about a week.', 'Ask us about your options for planning a pregnancy or preventing one.'],
      ['You have severe belly pain or heavy bleeding.']]
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function line(label, val) { return '<div class="ln"><span>' + label + '</span><b>' + (val ? esc(val) : '&nbsp;') + '</b></div>'; }
  function head(title) { return '<header class="ph"><div><b>' + OFFICE.name + '</b><br>' + OFFICE.addr + ' · ' + OFFICE.phone + '</div><h2>' + title + '</h2></header>'; }
  function foot() { return '<p class="train">Training form. Fictional patient and office. Not for real use.</p>'; }
  function who(c) { return line('Patient name', c.chart.first + ' ' + c.chart.last) + line('Date of birth', c.chart.dob); }
  function sign(who2) { return '<div class="sig">' + line(who2 || 'Patient or legal representative signature', '') + line('Date', '') + '</div>'; }
  function dxName(code) { var d = (L.DX || []).find(function (x) { return x[0] === code; }); return d ? d[1] : code; }

  var PAGES = {
    privacy: function (c) {
      return head('Notice of Privacy Practices: summary') +
        '<p>This summary explains how ' + OFFICE.name + ' may use and share your health information, and your rights under the federal privacy law (HIPAA). Ask the front desk for the full notice.</p>' +
        '<h3>How we use and share your information</h3><ul><li><b>Treatment:</b> to care for you and to work with other providers who treat you.</li><li><b>Payment:</b> to bill and get paid by your health plan or you.</li><li><b>Health care operations:</b> to run our office, train staff and check the quality of care.</li><li>When the law requires it, such as for public health reporting or a court order.</li></ul>' +
        '<p>We will not sell your information or use it for marketing without your written permission.</p>' +
        '<h3>Your rights</h3><ul><li>See and get a copy of your health record.</li><li>Ask us to correct your record if you think it is wrong.</li><li>Ask us to contact you in a certain way or at a certain place.</li><li>Ask us to limit what we use or share.</li><li>Get a list of the people we have shared your information with.</li><li>Get a paper copy of this notice.</li><li>File a complaint with us or with the U.S. Department of Health and Human Services. We will not hold it against you.</li></ul>' +
        '<h3>Acknowledgment of receipt</h3><p>I received a copy of the ' + OFFICE.name + ' Notice of Privacy Practices.</p>' + who(c) + sign() +
        '<p class="small">Office use: If the patient did not sign, write why: ______________________________ Staff initials: ______</p>' + foot();
    },
    consent: function (c) {
      return head('Consent to Treat and Financial Agreement') + who(c) +
        '<h3>Consent to treat</h3><p>I agree to routine care at ' + OFFICE.name + ', such as exams, vital signs, in-office tests, and treatments my provider orders. Staff will explain any procedure first, and I may ask questions or say no at any time.</p>' +
        '<h3>Insurance and payment</h3><ul><li>I allow this office to bill my health plan and to share the information needed to get paid.</li><li>I ask my health plan to pay this office directly.</li><li>I understand I must pay my copay at each visit, plus any deductible, coinsurance or services my plan does not cover.</li><li>I will tell the office when my address, phone or insurance changes.</li></ul>' +
        '<h3>People we may talk to about your care</h3>' + line('Name and relationship', '') + line('Phone', '') +
        '<h3>Emergency contact</h3>' + line('Name and relationship', '') + line('Phone', '') +
        '<h3>How may we reach you?</h3><p>☐ Cell phone, OK to leave a message &nbsp; ☐ Home phone &nbsp; ☐ Patient portal &nbsp; ☐ Mail only</p>' + sign() + foot();
    },
    lab: function (c) {
      var p = c.plan || {}, ords = p.orders || [], send = p.referral && /lab/i.test(p.referral);
      return head('Lab Order and Results Sheet') + who(c) + line('Ordering provider', OFFICE.doc) + line('Diagnosis code (ICD-10-CM)', '') + line('Date and time collected', '') +
        '<h3>In-office tests</h3><table class="tb"><thead><tr><th>Ordered</th><th>Test (CPT)</th><th>Result</th><th>Time</th><th>Initials</th></tr></thead><tbody>' +
        Object.keys(L.ORDERS).map(function (k) { var o = L.ORDERS[k]; return '<tr><td>' + (ords.indexOf(k) >= 0 ? '☒' : '☐') + '</td><td>' + esc(o.name) + ' (' + o.code + ')' + (o.unit ? '<br><span class="small">' + esc(o.unit) + '</span>' : '') + '</td><td></td><td></td><td></td></tr>'; }).join('') + '</tbody></table>' +
        '<h3>Sent to outside lab</h3><p>' + (send ? '☒ ' + esc(p.referral.replace(/^Outside lab:\s*/i, '')) : '☐ None') + '</p>' + line('Specimen labeled with two identifiers? (initials)', '') + line('Results given to provider (time and initials)', '') + foot();
    },
    rx: function (c) {
      var r = (c.plan || {}).rx;
      if (!r || !r.drug) return '';
      return head('Prescription') + '<div class="rx"><p class="wm">TRAINING ONLY. NOT A VALID PRESCRIPTION.</p>' + who(c) + line('Address', c.now && c.now.addr || c.chart.addr) + line('Allergies', c.allergy) + line('Date', '') +
        '<p class="rxsym">℞</p>' + line('Medicine', r.drug) + line('Directions (Sig)', r.sig) + line('Quantity', r.qty) + line('Refills', r.refills) +
        '<p>☐ Substitution permitted &nbsp; ☐ Dispense as written</p>' + line('Prescriber', OFFICE.doc) + line('Signature', '') + '</div>' + foot();
    },
    edu: function (c) {
      var e = L.EDU[(c.plan || {}).dx];
      if (!e) return head('Patient Education') + who(c) + '<p>Diagnosis: ' + esc(dxName((c.plan || {}).dx || '')) + '</p><p>Write the teaching points the provider wants the patient to know:</p>' + '<div class="blank"></div>' + foot();
      return head('Patient Education: ' + esc(e[0])) + who(c) + '<p>' + esc(e[1]) + '</p><h3>What to do at home</h3><ul>' + e[2].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<h3>Call us at ' + OFFICE.phone + ' if</h3><ul>' + e[3].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<p>Questions? Call ' + OFFICE.phone + '. After hours, call the same number for the on-call provider. In an emergency, call 911.</p>' + line('Reviewed with patient by (initials)', '') + foot();
    },
    appt: function (c) {
      var p = c.plan || {};
      var card = '<div class="card2"><b>' + OFFICE.name + '</b><br>' + OFFICE.addr + ' · ' + OFFICE.phone + '<h3>Your next appointment</h3>' + line('Patient', c.chart.first + ' ' + c.chart.last) + line('Return in', p.follow || '') + line('Day and date', '') + line('Time', '') + line('With', OFFICE.doc) +
        (p.referral && p.referral !== 'None' && !/lab/i.test(p.referral) ? line('Referral sent to', p.referral) : '') +
        '<p class="small">Please arrive 15 minutes early. Bring your insurance card, photo ID and all your medicines. If you cannot come, call at least 24 hours ahead.</p></div>';
      return head('Next Appointment Card') + '<p class="small">Cut on the dotted lines. Two copies: one for the patient, one for the chart.</p>' + card + card + foot();
    }
  };
  L.PAPER_ORDER = [['privacy', 'Notice of Privacy Practices (HIPAA) and acknowledgment'], ['consent', 'Consent to treat and financial agreement'], ['lab', 'Lab order and results sheet'], ['rx', 'Prescription'], ['edu', 'Patient education'], ['appt', 'Next appointment card']];
  L.packet = function (c, only) {
    return L.PAPER_ORDER.filter(function (p) { return !only || only.indexOf(p[0]) >= 0; }).map(function (p) { var h = PAGES[p[0]](c); return h ? '<section class="page">' + h + '</section>' : ''; }).join('');
  };
})(window.LIVE);
