# Firebase: student progress and the live clinic

Students can practice without signing in, but nothing is saved for the teacher then. Setup steps are under "One-time setup" below and are the same for both parts.

## Student progress (account.js, board.html)
Anyone with a Google account can sign in on the start page. Live clinics also need the clinic's code. After each finished task, shift or module round, `account.js` saves it to their account, so progress follows them to any computer. An unfinished shift itself stays on the computer it was started on.

### What is stored
- `progress/{uid}`: the person's name and email from Google, XP, badges and streak.
- `progress/{uid}/work/{id}`: one shift or module round: what it was, date, time worked, times they left the page, score by topic, and the steps they missed. No chart notes or typed answers.

### Who can see it
- A student reads and writes only their own record. Any Google account with a verified email can save. `board.html` groups students by class.
- An account listed in `teacherEmails` can read and delete the progress of students who joined one of that teacher's own classes, and nobody else's. `teacherStudents/{teacher}/students/{student}` (written by `teachers.js`) names the class that links the two, and the rules check the student is still in it.
- Only the admin adds and removes teachers, in the "Teachers" box on `board.html` or `assignments.html`. The admin is one Google account, named by the SHA-256 of its email in `firestore.rules` and `account.js` (`printf %s name@example.org | sha256sum` to change it). There are three levels: the admin manages everything (every class, every student's progress, every clinic, and the teacher list); a teacher makes classes and reaches only the students in them; a co-teacher reaches one class.
- A class's owner can name any Google account as a co-teacher of that class (`coTeachers` on the class). A co-teacher sees that class, its students' progress and its assignments, but cannot make classes, delete the class, change co-teachers or delete a student's record. The access ends if the owner is removed as a teacher. After signing in, these accounts also see a "Student progress (teachers)" button in the side bar of the start page.
- XP and scores are worked out in the student's browser, so a determined student could fake them. Treat them as practice records, not test grades.

### Strengths by AMCA category (progress.js, my.html, board.html)
- Each graded step counts toward one category of the 2021 CMAC exam blueprint. The ids and names are in `progress.js`. Chapter questions carry their id as the last item of the question. Skills and tasks get theirs from `amca()` in `index.html`.
- Id `0` is body systems and medical terms, which the blueprint does not list as a category.
- `my.html` shows a student their own strengths. `board.html` shows teachers each student and the class.
- `tracker.js` draws the bar for each category on the start page, with the same scores. It reads a copy on the device (`ACCT.recent()`), which is refreshed from Firestore after 12 hours or when `my.html` opens, to keep database reads low.
- The Most missed view on `board.html` (`missed.js`) lists the CMAC study questions a group still gets wrong, from each student's right and wrong counts, and the steps missed in every other activity, from `missed` in their saved work. In a shift, each topic in `groups` has `m`, the places in `missed` that belong to it.
- The Show list on `board.html` picks school accounts, other accounts, everyone, or one of the teacher's own classes (see Class assignments). It applies to every view on the page.
- The score covers about the latest 30 answers done without hints. Strong is 80% or better, needs work is under 60%, and fewer than 5 answers gives no level.

### Adding a module
Load `game/game.js`, `firebase/config.js` and `account.js` in that order. The page needs a `.bar` at the top: a signed-in person's initials icon goes there, with their name and Sign out in a pop-up. Load `menu.js` and `nav.js` right after `account.js`: they turn the bar's Main Menu link into the drop-down menu, and `NAV.fold()` draws the sections that hide a page's activities until they are tapped. Put `<div data-acct></div>` where the sign-in box should go (call `ACCT.paint()` after drawing it). Use `ACCT.id()` as the player for `CDG` calls, and call `ACCT.round('Module: game', R)` when a round ends. Give each item in R an AMCA category id in `a`, or list the module in `MODULE` in `progress.js` if all of it belongs to one category. `phlebotomy/drill.js` is an example. Add `amca` (the category id or ids) to the module's line in `menu.js` so the daily study plan (`plan.js`) can suggest it.

## Class assignments (assign.js, assignments.html)
A teacher makes a class on `assignments.html` (linked from the start page and the Student progress page), gives students its 6-character code, and assigns a practice activity, a book chapter or one or more patient visits with a due date. Students type the code once on the start page under "Which class are you in?", then see their class and assignments there. They can switch class, add a second one or leave. Only members of a class see its assignments, and only the teacher who made it sees the class. A student has finished when their saved work shows that activity completed after it was assigned, so nothing extra is stored when they work. For a module page, one finished game counts; for a chapter, one CMAC study quiz on it.

- `classrooms/{code}`: the teacher's account ID and name, the class name, and whether new students can join.
- `classrooms/{code}/members/{uid}`: the student's name and email from Google.
- `classrooms/{code}/assignments/{id}`: what was assigned and when it is due.
- `myClasses/{uid}/classrooms/{code}`: the classes a student has joined.

To make a new module assignable, add `did` to its line in `menu.js`: the start of the name it passes to `ACCT.round`. The first four modules are listed in `assign.js`.

These need the newest `firebase/firestore.rules`. Until they are published, students see no assignment box and everything else works as before. `firebase/tests/assign-flow.js` tests the whole flow against the emulators (run it like `progress-flow.js`). It uses a made-up admin, `boss@school.org`, so run the emulator from a copy of the rules with the admin hash replaced by that address's SHA-256.

## Live clinic (live/)
The live clinic lets the whole class run one clinic together. The teacher opens it and gets a 6-character code, students sign in with Google and type the code to join, and each patient chart moves front desk > rooming > Dr. Patel (teacher only) > in-office orders > checkout, live on every device.

### One-time setup (project owner, about 10 minutes)
1. Firebase console > Authentication > Sign-in method: turn on **Google** (students and teachers) and **Anonymous** (used by the live clinic page before sign-in).
2. Authentication > Settings > Authorized domains: add `btecmistere.github.io`.
3. Firestore Database > Rules: paste all of `firebase/firestore.rules` and press **Publish**.
4. Set the school email domain: Firestore Database > Data > Start collection `schoolDomains`, document ID = the domain (for Bristol Tech: `cttech.org`), one field `at` (number) = 1. Add another document for each extra domain. The Student progress page uses this list to tell school accounts from everyone else. It does not limit who can sign in.
5. Add yourself as a teacher: Firestore Database > Data > Start collection `teacherEmails`, document ID = your Google email in lower case, one field `at` (number) = 1. After that, only the admin adds teachers, from the app.
6. Optional cleanup: Firestore > TTL policies: add `expiresAt` for collection group `clinics` and for collection group `visits`. Clinics then delete themselves about 7 days after they start. Skip this if teachers want to come back to old clinics.
7. On a school Chromebook, open `firebase/test.html` on the live site. It should say Connected.

### What is stored
- `clinics/{code}`: the teacher's account ID, open or closed, and when it expires.
- `clinics/{code}/members/{uid}`: the student's name and email from Google, and current job.
- `joined/{uid}/clinics/{code}`: the clinics a person has joined, so they can rejoin from any computer without the code. The page hides deleted clinics and ones more than 7 days old.
- `clinics/{code}/visits/{id}`: one fictional patient visit with a section per stage, and each student's score for their stage.
- `teacherEmails/{email}`: the Google accounts that can act as teachers, and who added them. Only the admin changes this. A signed-in teacher sees their own clinics listed and can reopen any of them.

### Rules in short
- Only members of a clinic (and its teacher) can read it. Nobody can list clinics except a teacher listing their own.
- Anyone with a verified Google account can join an open clinic if they know its code. Closing a clinic stops new people, but members can still come back.
- A student can take a free chart only at a stage that matches their job, write only that stage's section while holding it, and move it forward one stage only.
- The Dr. Patel stage, creating patients, and moving charts back are teacher only.

### Tests
`firebase/tests/rules.test.mjs` runs against the Firestore emulator (`npm i firebase-tools @firebase/rules-unit-testing firebase`, then `npx firebase emulators:exec --only firestore "node --test firebase/tests/rules.test.mjs"`). `firebase/tests/live-flow.js` is a Playwright run of one full visit with a teacher and four students against the emulators. `firebase/tests/live-guided.js` tests the guided chart with an in-memory stand-in for Firebase, so it needs no emulator: `npm i jsdom`, then `node firebase/tests/live-guided.js`.
