// The practice menu: the start page and the Main Menu drop-down on every page (nav.js) both show it.
// Each group is a section that opens when it is tapped. text: what is inside. To add a module, add one line to the group it fits.
//   set:  a shift type built into index.html (a value of the hidden Work list). Opens the sign-in form.
//   href: a module with its own page, such as 'phlebotomy/'. Opens that page.
//   name, text: what students see. ch: the textbook chapter, or leave it out. icon: a key in ICONS.
//   amca: the AMCA category id (or ids) it practices, from progress.js. The daily study plan (plan.js) uses it.
// List a module here only once its page is ready, so students never tap a dead link.
window.MENU = [
  { group: 'Clinical skills', text: 'Vital signs, blood draws, EKG, lab tests, medicines and more', icon: 'heart', items: [
    { set: 'vital', amca: '3.04', name: 'Vital signs', text: 'Take and chart 5 vital signs.', ch: 'Ch. 13', icon: 'heart' },
    { set: 'bp', amca: '3.04', name: 'Blood pressure', text: 'Pump, listen and read 5 arms.', ch: 'Ch. 13', icon: 'gauge' },
    { set: 'room', amca: '3.04', name: 'Rooming practice', text: 'Room 4 patients in a row: interview, vital signs, charting and codes. 72 cases.', ch: 'Ch. 13', icon: 'person' },
    { href: 'phlebotomy/', amca: '3.03', name: 'Phlebotomy lab', text: 'Tube colors, order of draw and a full blood draw.', ch: 'Ch. 24', icon: 'tube' },
    { href: 'ekg/', amca: '3.02', name: 'EKG lab', text: 'Lead placement, tracing problems, rhythm strips and a full 12-lead.', ch: 'Ch. 25', icon: 'ekg' },
    { href: 'specimens/', name: 'Specimen testing lab', text: 'Urine dipstick, strep and flu swabs, finger-stick glucose and stool cards.', ch: 'Ch. 24', icon: 'cup', did: 'Specimens: ', amca: '3.03' },
    { href: 'medication/', name: 'Medication lab', text: 'Read the order, check the seven rights, do the dose math, pick the syringe and site, and chart it.', ch: 'Ch. 26', icon: 'pill', did: 'Medications: ', amca: '3.06' },
    { href: 'respiratory/', name: 'Respiratory lab', text: 'Peak flow, spirometry, pulse oximetry, nebulizers and inhalers.', ch: 'Ch. 18', icon: 'lungs', did: 'Respiratory: ', amca: ['3.03', '3.04'] },
    { set: 'pick', amca: ['3.01', '3.05', '4.05'], name: 'Skills lab', text: 'Choose 1 to 8 of 97 hands-on skills, from vital signs to wound care, medicines and emergencies.', icon: 'list' },
    { href: 'education/', name: 'Patient education', text: 'Teach home care, diets, referrals and self-exams, and check understanding.', icon: 'talk', did: 'Patient education: ', amca: '4.03' }
  ] },
  { group: 'Front desk and charting', text: 'Phones, check-in, charts, insurance and office work', icon: 'phone', items: [
    { set: 'all', amca: ['4.01', '4.02'], name: 'Front desk shift', text: '6 tasks: phones, check-in, scheduling and checkout.', icon: 'phone' },
    { set: 'free', name: 'Free charting', text: 'Open any made-up chart and practice. No tasks.', icon: 'chart' },
    { href: 'insurance/', amca: '4.04', name: 'Insurance and billing', text: 'Code visits, get prior approval, fix claims and work out who pays what.', ch: 'Ch. 9 and 10', icon: 'card' },
    { href: 'office/', amca: ['4.02', '4.05'], name: 'Office skills', text: 'File charts, prepare a deposit, balance petty cash, order supplies, write reports and handle office safety.', ch: 'Ch. 2, 6 to 8, 10 and 11', icon: 'folder', did: 'Office skills: ' }
  ] },
  { group: 'Whole visits', text: 'Follow a patient from check-in to checkout, or work a full day', icon: 'person', items: [
    { href: 'scenarios/', name: 'Patient visits and supply room', text: '18 visits from the front desk to checkout. Take the supplies you need from 12 cabinets.', icon: 'cabinet', did: 'Scenarios: ', amca: ['3.05', '4.05', '3.04'] },
    { set: 'visit', name: 'One patient visit', text: 'Check-in, rooming, a skill, checkout and a few chapter questions.', icon: 'person' },
    { set: 'oops', name: 'When things go wrong', text: 'Three tasks with surprises: a phone call, a walk-in emergency and a blood draw that goes wrong.', icon: 'alert' },
    { set: 'day', name: 'Full clinic day', text: 'Front desk, exam room and chapter questions.', icon: 'clock' }
  ] },
  { group: 'Study', text: 'Chapter questions, flashcards and practice exams', icon: 'cap', items: [
    { set: 'chap', name: 'Chapter questions', text: 'Questions from every chapter you have been taught.', icon: 'book' },
    { href: 'study/', name: 'CMAC study', text: '582 questions by exam topic or book chapter, flashcards and timed practice exams.', icon: 'cap' }
  ] }
];
// Line icons on a 24 by 24 grid. The menu also has card ready for new modules.
window.MENU_ICONS = {
  folder: 'M3 6h6l2 2h10v11H3z',
  alert: 'M12 3l10 18H2zM12 10v5M12 18v.5',
  heart: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  gauge: 'M4 17a8 8 0 1 1 16 0M12 17l4-6M4 20h16',
  tube: 'M8 3h8M9 3v14a3 3 0 0 0 6 0V3M9 11h6',
  list: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  phone: 'M6 3h3l2 5-2 2a12 12 0 0 0 5 5l2-2 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z',
  chart: 'M6 4h12v17H6zM9 2h6v4H9zM9 11h6M9 15h6',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 3',
  book: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14',
  cap: 'M2 9l10-5 10 5-10 5zM6 11v5c2 2 4 3 6 3s4-1 6-3v-5M22 9v6',
  cup: 'M6 4h12M7 4l2 16h6l2-16M8 12h8',
  ekg: 'M2 13h5l2-3 3 9 3-15 2 9h5',
  card: 'M3 6h18v12H3zM3 10h18M6 15h5',
  talk: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5',
  cabinet: 'M4 3h16v18H4zM12 3v18M4 12h16M10 7v2M14 7v2M10 16v2M14 16v2',
  lungs: 'M12 3v8M12 9l-3 3M12 9l3 3M9 7c-4 1-6 7-6 12 3 1 5 0 6-2zM15 7c4 1 6 7 6 12-3 1-5 0-6-2z',
  pill: 'M8 8h8a4 4 0 0 1 0 8H8a4 4 0 0 1 0-8zM12 8v8'
};
