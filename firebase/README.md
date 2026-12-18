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
