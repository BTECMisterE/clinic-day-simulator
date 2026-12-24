# Optional Firebase saving

The simulator works fully offline by default. Saving to Firebase is off until you set a config.

## What is stored
- Anonymous sign-in only. Firebase gives each browser an anonymous user ID.
- The sim's state as one document per anonymous user: `students/{uid}/records/sim`.
- Do not store names, emails, dates of birth, or real IDs. Use fictional personas only.

## Setup (done by the project owner)
1. Create a Firebase project. Turn on Firestore and Anonymous sign-in.
2. Copy the public web config into `firebase/config.js`. These values are not secret, but never commit admin keys or service-account files.
3. Deploy `firebase/firestore.rules`.
4. Set a `teacher` custom claim on your teacher account with a script you run outside this repo. Do not commit that script.

## Rules
- Each anonymous user reads and writes only their own records.
- Class summaries are readable only by the teacher claim. Clients cannot write them.

## Delete my data
`SimSync.deleteMyData()` removes the saved record and the anonymous account.

## Live clinic (live/)
The live clinic lets the whole class run one clinic together. The teacher opens it and gets a code, students join with the code and their student number, and each patient chart moves front desk > rooming > Dr. Patel (teacher only) > in-office orders > checkout, live on every device.

### One-time setup (project owner, about 10 minutes)
1. Firebase console > Authentication > Sign-in method: turn on **Google** (students and teachers) and **Anonymous** (used by the main simulator).
2. Authentication > Settings > Authorized domains: add `btecmistere.github.io`.
3. Firestore Database > Rules: paste all of `firebase/firestore.rules` and press **Publish**.
4. Set the school email domain: Firestore Database > Data > Start collection `schoolDomains`, document ID = the domain (for Bristol Tech: `cttech.org`), one field `at` (number) = 1. Add another document for each extra domain. Only Google accounts from these domains can join a clinic as students.
5. Add yourself as a teacher: Firestore Database > Data > Start collection `teacherEmails`, document ID = your Google email in lower case, one field `at` (number) = 1. After that, any teacher can add other teachers from the live clinic start page (Add another teacher).
6. Optional cleanup: Firestore > TTL policies: add `expiresAt` for collection group `clinics` and for collection group `visits`. Clinics then delete themselves about 7 days after they start. Skip this if teachers want to come back to old clinics.
7. On a school Chromebook, open `firebase/test.html` on the live site. It should say Connected.

### What is stored
- `clinics/{code}`: the teacher's account ID, open or closed, and when it expires.
- `clinics/{code}/members/{uid}`: the student's name and school email from Google, and current job.
- `clinics/{code}/visits/{id}`: one fictional patient visit with a section per stage, and each student's score for their stage.
- `teacherEmails/{email}`: the Google accounts that can act as teachers, and who added them. A signed-in teacher sees their own clinics listed and can reopen any of them.

### Removing student names
On a clinic's Class scores page, the teacher can click **Remove student names**. It deletes every `members` document (names and school emails), changes each student name on charts, holds and patient characters to Student 1, Student 2 and so on, and closes the clinic. Charts and scores stay. Download the CSV first if you need names for grades.

Firebase Authentication still lists each Google account that has signed in. To remove those too, open Firebase console > Authentication > Users and delete the student accounts. They can sign in again later if needed.

### Rules in short
- Only members of a clinic (and its teacher) can read it.
- A student can take a free chart only at a stage that matches their job, write only that stage's section while holding it, and move it forward one stage only.
- The Dr. Patel stage, creating patients, and moving charts back are teacher only.

### Tests
`firebase/tests/rules.test.mjs` runs against the Firestore emulator (`npm i firebase-tools @firebase/rules-unit-testing firebase`, then `npx firebase emulators:exec --only firestore "node --test firebase/tests/rules.test.mjs"`). `firebase/tests/live-flow.js` is a Playwright run of one full visit with a teacher and four students against the emulators. `firebase/tests/live-guided.js` tests the guided chart with an in-memory stand-in for Firebase, so it needs no emulator: `npm i jsdom`, then `node firebase/tests/live-guided.js`.
