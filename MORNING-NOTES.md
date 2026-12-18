# Morning notes: Clinic Day Simulator (Dec 18)

## Fixed and live
- **Blood pressure practice arms** can now earn full marks. Before, every arm showed "Missed" on "Made no unsafe choices". (Tested: a perfect run on all 5 arms scores everything.)
- **Tour steps 6-8** now show the supplies, steps and instruments screens, so the highlight sits on the right thing. If a highlight target is ever missing, the tour card shows without a broken spotlight.
- **Chart notes are stricter and fairer.** Eye needs "eye" or OD/OS as a whole word; ear needs "ear" or AD/AS as a whole word, capital letters; cane needs "ft" or "feet" as a word (no more "left"); suture/staple notes need a real count, not the minutes in "10:05". All tested with good and bad notes.
- **Send report** no longer counts as "left the page" and no longer stops a running BP/pulse count. The progress code format is unchanged.
- **Broken saved data** no longer gives a blank page. The app clears it and shows the sign-in screen. No change to existing saved shifts.

## Needs your decision (I did NOT change these)
1. **No sign-out / switch student.** On a shared Chromebook the next student lands in the previous student's shift. Suggest a "Sign out / new student" button, and asking the student to confirm their number on resume. Want it? yes / no
2. **Sign-in wording** says it "does not send your answers anywhere," but Send report opens a Google Form. Suggest: "Nothing is sent unless you press Send report." Change it? yes / no
3. **Your personal email** is sitting unused in the page code. Suggest removing it. OK? yes / no
4. **Progress codes can be faked** (anyone can read the source and make a valid code), and a debug handle (window.__d) exposes answers. Suggest removing the handle; for real security you would need a server. Remove the handle? yes / no
5. **Content items for you to judge:**
   - Gown "open in the back" is required for all three cases; for the cough case many texts say open in the front. Per-case? yes / no
   - 911 call says "Hang up now and call 911"; some offices teach staying on the line. Reword? yes / no
   - BP steps lack "patient seated 5 minutes, feet flat, legs uncrossed." Add? yes / no
   - "Ending care" objective is never scored. Map the missed-visit item to it? yes / no
   - Smaller notes: tympanic step (children under 3), "1/4 to 1/2 inch" vs "no more than 1/2 inch", eye irrigation missing "warm solution" and head position, BP 120/80 flagged as abnormal (AHA says "elevated").
6. **Newer-Chrome CSS.** Colors use light-dark(), which needs Chrome/ChromeOS 123 or newer. Are the school Chromebooks current? yes / no. If not, I can add a fallback.
7. **Retakes repeat the same case.** Same student number gets the same patients every time. Mix in something random? yes / no

## Other ideas from the review (brief)
- Report dialog: add Escape to close, reset button labels, keep it out of the way during the tour.
- Tabs are not true accessibility tabs; the chat log re-reads everything on each message.
- Touch: hide the drag grip icon on touch (arrows work); schedule rows are small on phones.
- Room pain must be a bare number ("7/10" fails); notes need a time like 10:05 ("10 AM" fails). Say so in the hint, or accept both?
- Timer undercounts if the tab is in the background (rough "time worked").
- Weight-miss hint "add the two weights" shows for the standing scale too.
- Add a "Finish? You cannot come back" confirm, remove a dead duplicate code branch, save on a counter, remove the search meta tag.
- Cast note: "care" also matches "careful" (low impact).

## Not fixed / couldn't verify
- Nothing skipped among the six approved fixes. I tested in headless Edge, not on a real Chromebook or touch screen. Fixes 1 and 2 were committed together.

Status: FIXES DEPLOYED 932dee4
