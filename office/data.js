// Office skills: the tasks. Each topic builds a fresh round, so names and numbers change. Page numbers are from Medical Assisting: The Basics.
// Step: s name in the results, q question, doc what is on the desk (HTML), why the explanation, pg book page, and one kind of answer:
//   o three choices as [text, reason], the best one first
//   order the items in the right order (the page shuffles them)
//   num boxes to fill in as [label, answer]
//   tick items as [text, true if it should be chosen]
window.OFFICE = (function () {
'use strict';
var ri = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }, pick = function (a) { return a[ri(0, a.length - 1)]; };
var mix = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = ri(0, i), x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
var money = function (n) { return '$' + n.toFixed(2); }, two = function (n) { return String(n).padStart(2, '0'); };
var table = function (head, rows) { return '<div class="scroll"><table><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; };

// ---- filing ----
var NAMES = [['Prentice, Alice C.', 'Prescott, Dana M.', 'Prescott, Solomon B.', 'Prescott, Solomon J.', 'Preston, Bea A.'], ['Mack, Theo R.', 'Mackay, Ana L.', 'Mackenzie, Ana B.', 'Mackenzie, Ana T.', 'Macklin, Jo D.'], ['Dean, Walter S.', 'Deane, Carla F.', 'Deangelo, Rose K.', 'Deangelo, Tina A.', 'Dearborn, Al P.'], ['Rios, Elena G.', 'Rios, Elias B.', 'Rios, Elias M.', 'Rioux, Marc D.', 'Ripley, June H.']];
function filing() {
  var straight = []; while (straight.length < 5) { var n = ri(1040, 1099) + ri(0, 3) * 100; if (straight.indexOf(n) < 0) straight.push(n); } straight.sort(function (a, b) { return a - b; });
  var e = ri(11, 40), mid = ri(20, 60), hi = ri(60, 90), T = [[hi, mid, e], [hi - 45, mid + 7, e], [ri(20, 90), ri(10, 30), e + 6], [ri(10, 50), ri(50, 95), e + 13], [ri(5, 20), ri(10, 90), e + 25]].map(function (x) { return x.map(two).join('-'); });
  return [
    { s: 'Filed charts by name', pg: '107', q: 'Put these charts in alphabetical order.', order: pick(NAMES), why: 'Compare last names letter by letter. If they match, use the first name, then the middle initial.' },
    { s: 'Filed charts by number', pg: '107', q: 'This office files in straight number order. Put the charts in order.', order: straight.map(String), why: 'Straight numeric filing goes from the lowest number to the highest.' },
    { s: 'Filed charts by terminal digit', pg: '107', q: 'This office uses terminal digit filing. Put the charts in order.', order: T, why: 'Start with the last group of digits. If two charts share it, use the middle group, then the first.' },
    { s: 'Marked a chart that was taken out', pg: '107', q: 'Dr. Patel needs a paper chart for the afternoon. What do you leave in its place?', o: [['A placeholder that shows who has the chart', 'Anyone who looks for the chart can find it.'], ['Nothing, because the chart comes back today', 'The next person will think that the chart is lost.'], ['A copy of the whole chart, so that nothing is missing', 'Extra copies of health records are a privacy risk.']] },
    { s: 'Filed a service contract', pg: '107', q: 'Where does the copier service contract go?', o: [['In the business files, by subject', 'Vendor papers are filed by subject or topic, apart from patients.'], ['With the patient charts, under C for copier', 'Business papers never go in with patient records.'], ['In the chart of the patient who was here when it broke', 'It has nothing to do with that patient’s care.']] },
    { s: 'Filed new results in a chart', pg: '107', q: 'You add today’s lab report to a paper chart kept in reverse date order. Where does it go in its section?', o: [['In front, on top of the older reports', 'The newest page goes first, so the provider sees it right away.'], ['At the back, behind the oldest report', 'That is regular date order, with the oldest first.'], ['Anywhere, if the date is easy to read', 'A chart with no order wastes time and hides results.']] }
  ];
}

// ---- checks and deposits ----
function check(o) { return '<div class="chk"><p><b>' + o.from + '</b><span>Check ' + o.no + '</span></p><p><span>Date: ' + o.date + '</span></p><p>Pay to: <b>' + o.to + '</b><span class="amt">' + money(o.n) + '</span></p><p>' + o.words + '</p><p><span>Memo: office visit</span><span>Signed: <i>' + (o.sign || '__________') + '</i></span></p></div>'; }
function deposit() {
  var P = 'Patel Family Medicine', good = { from: 'Ray Lindo', no: 128, date: 'January 4, 2027', to: P, n: 40, words: 'Forty and 00/100 dollars', sign: 'Ray Lindo' }, copy = function (x) { return Object.assign({}, good, x); };
  var bad = pick([[copy({ sign: '' }), 'It is not signed'], [copy({ words: 'Fourteen and 00/100 dollars' }), 'The two amounts do not match'], [copy({ date: 'March 2, 2026' }), 'It is more than six months old']]);
  var other = ['It is not signed', 'The two amounts do not match', 'It is more than six months old'].filter(function (x) { return x !== bad[1]; });
  var c = [ri(2, 6) * 20, ri(3, 9) * 5, ri(4, 14)], ck = [ri(20, 60), ri(61, 140) + 0.5, ri(150, 320) + 0.25], cash = c[0] + c[1] + c[2], chk = ck[0] + ck[1] + ck[2], bal = ri(2000, 5000) + 0.4, paid = ri(200, 900) + 0.15;
  return [
    { s: 'Found the problem with a check', pg: '139–140', q: 'It is January 4, 2027. A patient hands you this check for a $40 copay. Why can’t you take it?', doc: check(bad[0]), o: [[bad[1], 'A good check has a current date, matching amounts, the right payee and a signature.'], [other[0], 'Look again. That part of the check is fine.'], [other[1], 'Look again. That part of the check is fine.']] },
    { s: 'Chose the right endorsement', pg: '140', q: 'How do you endorse a good check for the practice?', o: [['Stamp the back “For deposit only” with the practice’s name and account', 'This restrictive endorsement means the money can only go into the practice’s account.'], ['Sign your own name on the back and leave the rest blank', 'A blank endorsement lets anyone cash it, and you are not the payee.'], ['Write “Paid” and today’s date on the front of the check', 'That is not an endorsement. It goes on the back.']] },
    { s: 'Added up the deposit', pg: '139–141', q: 'Fill in the deposit slip.', doc: table(['Payments today', 'Amount'], [['$20 bills', c[0] / 20 + ' bills'], ['$5 bills', c[1] / 5 + ' bills'], ['$1 bills', c[2] + ' bills'], ['Check 128', money(ck[0])], ['Check 5561', money(ck[1])], ['Check 902', money(ck[2])], ['Card payment, sent to the bank by the card machine', '$35.00']]), num: [['Cash', cash], ['Checks', chk], ['Total deposit', cash + chk]], why: 'Count the cash, then add the checks. The card payment is not part of the paper deposit.' },
    { s: 'Matched the deposit to the day’s records', pg: '139–141', q: 'The payment log says $20 more in cash than you counted. What do you do first?', o: [['Count again and check the log, then tell the manager if it is still off', 'Most differences are counting or entry mistakes. If not, the manager has to know.'], ['Add $20 of your own so that the totals match and the bank can close', 'That hides the problem.'], ['Change the log so that it agrees with the cash in the drawer', 'Never change a record to hide a difference.']] },
    { s: 'Kept the check register', pg: '141', q: 'Update the check register.', doc: table(['Entry', 'Amount'], [['Starting balance', money(bal)], ['Deposit', '+ ' + money(cash + chk)], ['Paid to Bristol Medical Supply', '− ' + money(paid)]]), num: [['New balance', bal + cash + chk - paid]], why: 'Add money coming in. Subtract money going out.' },
    { s: 'Kept money duties separate', pg: '139', q: 'You wrote the checks for this month’s bills. Who signs them?', o: [['The provider or manager who is allowed to sign', 'Splitting the work between people protects the practice from theft.'], ['You do, because you know what each check is for', 'MAs prepare checks but do not usually have authority to sign them.'], ['Whoever is at the front desk when the mail goes out', 'Only authorized people may sign.']] }
  ];
}

// ---- petty cash and supplies ----
function supplies() {
  var start = 100, b = [ri(8, 19) + 0.25, ri(5, 12) + 0.5, ri(3, 9) + 0.75], left = start - b[0] - b[1] - b[2];
  var it = mix(['Exam gloves, medium', 'Gauze pads', 'Table paper', 'Lancets', 'Tourniquets', 'Alcohol pads']).slice(0, 5), ord = it.map(function () { return ri(4, 12); }), short = mix([0, 1, 2, 3, 4]).slice(0, 2);
  var week = ri(3, 6), have = week * 2 + ri(1, 2), want = week * 6, y = 2027, exp = [[2, y], [5, y], [11, y], [3, y + 1]].map(function (x) { return 'Expires ' + two(x[0]) + '/' + x[1]; });
  return [
    { s: 'Balanced petty cash', pg: '142', q: 'The petty cash box started with $100.00. How much should be in it now?', doc: table(['Receipt', 'Amount'], [['Postage stamps', money(b[0])], ['Envelopes', money(b[1])], ['Coffee for the waiting room', money(b[2])]]), num: [['Cash in the box', left]], why: 'Start with $100.00 and subtract each receipt. Cash plus receipts must always equal the starting amount.' },
    { s: 'Recorded a petty cash purchase', pg: '142', q: 'You used petty cash to buy stamps. What do you do with the receipt?', o: [['Put it in the box and write the purchase in the ledger', 'The receipt proves where the money went, and the ledger shows what is left.'], ['Throw it away, since stamps cost very little', 'Every purchase needs a receipt, even a small one.'], ['Take it home with you in case someone asks about it later', 'It stays with the petty cash.']] },
    { s: 'Refilled petty cash', pg: '142', q: 'The box is low. How do you add money to it?', o: [['Prepare a check to “Petty Cash” for an authorized person to sign', 'An authorized person signs it. Then you cash it and record it.'], ['Take cash from today’s copays before the deposit is made', 'Patient payments go to the bank. Mixing them ruins both records.'], ['Ask each coworker to put in a few dollars until payday', 'Practice expenses are paid by the practice.']] },
    { s: 'Checked a delivery', pg: '142', q: 'A delivery came. Which items are not right? Choose all of them.', doc: table(['Item', 'You ordered', 'In the box'], it.map(function (x, i) { return [x, ord[i], short.indexOf(i) >= 0 ? ord[i] - ri(1, 3) : ord[i]]; })), tick: it.map(function (x, i) { return [x, short.indexOf(i) >= 0]; }), why: 'Compare the order, the packing slip and what is really in the box. Call the vendor about anything missing.' },
    { s: 'Worked out how much to order', pg: '148', q: 'The office uses ' + week + ' boxes of gloves a week and keeps a 6-week supply. You count ' + have + ' boxes on the shelf. How many do you order?', num: [['Boxes to order', want - have]], why: 'Six weeks is ' + want + ' boxes. Subtract the ' + have + ' you have.' },
    { s: 'Rotated the stock', pg: '148', q: 'Put these boxes on the shelf, front to back.', order: exp, why: 'The box that expires first goes in front, so it is used first. Take away anything already expired.' }
  ];
}

// ---- letters and reports ----
function writing() {
  var parts = ['Date', 'Patient’s address', 'Greeting', 'Closing phrase', 'Signature line'], miss = mix(parts).slice(0, 2), L = function (k, t) { return miss.indexOf(k) >= 0 ? '' : '<p>' + t + '</p>'; };
  var letter = '<div class="paper"><p><b>Patel Family Medicine</b><br>12 Main Street, Bristol, CT</p>' + L('Date', 'January 4, 2027') + L('Patient’s address', 'Rosa Diaz<br>48 Park Street<br>Bristol, CT 06010') + L('Greeting', 'Dear Rosa Diaz:') + '<p>Your yearly physical is due in February. Please call us to choose a day.</p>' + L('Closing phrase', 'Sincerely,') + L('Signature line', '__________________<br>A. Patel, MD') + '</div>';
  return [
    { s: 'Found what a letter was missing', pg: '103', q: 'Which two parts are missing from this letter?', doc: letter, tick: parts.map(function (x) { return [x, miss.indexOf(x) >= 0]; }), why: 'A business letter needs the date, both addresses, a greeting, the body, a closing and a signature line. Letterhead counts as the sender’s address.' },
    { s: 'Had a letter approved', pg: '103', q: 'You wrote a letter to a patient in Dr. Patel’s name. What happens before you mail it?', o: [['Dr. Patel reads and signs it, and a copy goes in the chart', 'The letter is a legal document and part of the patient’s record.'], ['You sign Dr. Patel’s name for them, since you wrote the letter', 'Signing for someone else is forgery.'], ['It goes straight out, and you tell Dr. Patel at the next meeting', 'The provider approves it first.']] },
    { s: 'Sent a letter ending care', pg: '103–104', q: 'Dr. Patel is ending care with a patient who often misses visits. How do you send the letter?', o: [['Certified mail, with a return receipt that goes in the chart', 'The receipt proves that the patient got the letter.'], ['Regular mail, with a note in the chart that it was sent', 'That does not prove that it arrived.'], ['A text message, so that the patient sees it the same day', 'Ending care must be done formally, in writing.']] },
    { s: 'Knew what the letter must offer', pg: '104', q: 'What should that letter tell the patient about care for now?', o: [['Dr. Patel will keep seeing them for about 30 days while they find a new provider', 'Stopping at once could be patient abandonment.'], ['Care ends on the day that they open the letter, so they should go to the hospital', 'That could be patient abandonment.'], ['Care goes on only if they pay a fee for the visits that they missed', 'The letter gives fair notice. It does not set a price for care.']] },
    { s: 'Kept an incident report to the facts', pg: '20–21', q: 'A patient slipped in the hallway. Which lines belong in the incident report? Choose all of them.', tick: [['10:15 a.m., hallway by exam room 2', true], ['Patient said, “My left knee hurts”', true], ['Patient was alert and sitting on the floor', true], ['Told Dr. Patel at 10:16 and stayed with the patient', true], ['The cleaning crew was careless again', false], ['The patient is probably clumsy', false]], why: 'Write what you saw, heard and did, with times. Leave out blame, guesses and opinions.' },
    { s: 'Kept the incident report out of the chart', pg: '21', q: 'Where does the incident report go?', o: [['To the supervisor or safety officer. The chart does not mention the report', 'The chart records the fall and the care. Naming the report there makes it part of the legal record.'], ['In the patient’s chart, with a note that a report was filed', 'The report is for inside use. Do not refer to it in the chart.'], ['Home with the patient, so that they have their own copy', 'It is a confidential, internal report.']] }
  ];
}

// ---- safety and equipment ----
var PIC = {
  flame: ['Flammable: it can catch fire', '<path d="M60 88c-18 0-24-12-24-22 0-14 12-18 12-34 12 6 14 14 13 21 5-3 6-8 6-12 10 8 17 16 17 26 0 12-8 21-24 21z" fill="#17171a"/>'],
  corrosion: ['Corrosive: it can burn skin and eyes', '<path d="M34 36l26-8 3 7-26 8zM88 36L62 28" fill="#17171a" stroke="#17171a" stroke-width="5"/><path d="M42 48v6M50 46v10M76 44v6M70 44v10" stroke="#17171a" stroke-width="4"/><path d="M30 66h12l4 6 5-6h8v12H30zM64 70c6-6 20-6 28-4v12H64z" fill="#17171a"/>'],
  health: ['Serious health hazard, such as cancer or lung damage', '<circle cx="60" cy="34" r="10" fill="#17171a"/><path d="M36 86c0-26 8-38 24-38s24 12 24 38z" fill="#17171a"/><path d="M60 52l4 10 10-3-6 9 8 7-11 0-2 10-6-9-9 4 4-10-8-6 11-1z" fill="#fff"/>'],
  mark: ['Irritant: it can bother skin, eyes or lungs', '<path d="M53 28h14l-3 36h-8z" fill="#17171a"/><circle cx="60" cy="78" r="7" fill="#17171a"/>']
};
function safety() {
  var k = mix(Object.keys(PIC)), p = k[0], sign = '<svg viewBox="0 0 120 120" class="pic" role="img" aria-label="Warning label: a symbol in a red diamond"><path d="M60 4l56 56-56 56L4 60z" fill="#fff" stroke="#c8141e" stroke-width="6"/>' + PIC[p][1] + '</svg>';
  return [
    { s: 'Read a chemical warning label', pg: '87', q: 'A new cleaner has this symbol on it. What does it warn you about?', doc: sign, o: [[PIC[p][0], 'The picture on the label shows the kind of danger.'], [PIC[k[1]][0], 'That danger has a different picture.'], [PIC[k[2]][0], 'That danger has a different picture.']] },
    { s: 'Found chemical safety information', pg: '87', q: 'The cleaner splashes on a coworker’s arm. Where do you look up how long to rinse?', o: [['The Safety Data Sheet for that cleaner', 'It lists the dangers, first aid, storage and cleanup. Everyone must be able to reach it. Start rinsing while someone looks it up.'], ['The patient’s chart, under allergies', 'The chart has nothing about the cleaner.'], ['The office’s supply order form', 'That shows the price, not the danger.']] },
    { s: 'Fixed a copier the right way', pg: '147', q: 'The copier will not work. Put your steps in order.', order: ['Check that it is plugged in and turned on', 'Restart it the way the manual says', 'Follow the troubleshooting chart in the manual', 'Call for service'], why: 'Start with the simplest cause. Call for service only when the steps in the manual do not fix it.' },
    { s: 'Closed the office', pg: '146', q: 'Everyone has gone home. Put these closing jobs in order.', order: ['Log off and shut down the computers', 'Lock the file cabinets and the medicine storage', 'Send the calls to the answering service', 'Turn on the alarm', 'Lock the front door'], why: 'Finish the work inside and secure records and medicines first. The alarm and the front door come last.' },
    pick([
      { s: 'Responded to an earthquake', pg: '94', q: 'The building starts to shake. What do you do?', o: [['Drop, get under a sturdy table and hold on', 'Stay there until the shaking stops.'], ['Run outside before anything falls on you', 'Do not leave during the shaking. Falling objects hurt people at the doors.'], ['Take the elevator down to the ground floor', 'Elevators can stop or fall.']] },
      { s: 'Responded to an active shooter', pg: '94', q: 'You hear shots in the building and cannot get out safely. What do you do?', o: [['Lock and block the door, turn off the lights, silence phones and stay hidden', 'Call 911 when it is safe, and say exactly where you are.'], ['Go to the hallway to see where the sound is coming from', 'Stay out of sight.'], ['Run toward the police as soon as you see their cars outside', 'Stay until officers release you. Keep your hands up and follow their directions.']] },
      { s: 'Responded to a power failure', pg: '94', q: 'The power goes out while a patient is on an oxygen machine. What comes first?', o: [['Stay calm, get a light and switch to the backup power or tank', 'Medical equipment comes first. Backup power lasts only a limited time.'], ['Restart the office computers so that the schedule is not lost', 'The patient’s oxygen comes first.'], ['Wait 30 minutes to see whether the power comes back', 'The patient needs oxygen now.']] }
    ]),
    { s: 'Spotted hazards in a room', pg: '85–91', q: 'Look at this list from a safety walk. Which ones need fixing? Choose all of them.', tick: mix([['A cord runs across the walkway', true], ['A coffee cup is next to the lab specimens', true], ['A cleaner is stored in an unlabeled water bottle', true], ['The sharps container is within reach of the draw chair', false], ['The eyewash station is clear and marked', false], ['The floor mat lies flat, with a nonslip back', false]]), why: 'Keep walkways clear, food away from specimens, and every chemical in its labeled container.' }
  ];
}

return {
  filing: { n: 'Filing', d: 'File charts by name, by number and by terminal digit.', a: '4.02', ch: 'Ch. 8', make: filing },
  deposit: { n: 'Checks and deposits', d: 'Inspect checks, fill in a deposit slip and keep the register.', a: '4.04', ch: 'Ch. 10', make: deposit },
  supplies: { n: 'Supplies and petty cash', d: 'Check a delivery, work out an order, rotate stock and balance the cash box.', a: '4.05', ch: 'Ch. 10 and 11', make: supplies },
  writing: { n: 'Letters and reports', d: 'Fix a business letter, end care the legal way and write an incident report.', a: '4.05', ch: 'Ch. 2 and 7', make: writing },
  safety: { n: 'Safety and equipment', d: 'Read warning labels, handle a disaster, fix the copier and close the office.', a: '4.05', ch: 'Ch. 6 and 11', make: safety }
};
})();
