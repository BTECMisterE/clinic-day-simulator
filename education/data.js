// Patient teaching cases. Every person is made up, and every instruction comes from a made-up provider order.
// AMCA CMAC 4.03 (care coordination and education). Where the AMCA study guide and the textbook differ, the guide wins.
// A step: s = what is scored, say = what the patient says (optional), q = the question,
// o = choices as [choice, why]. The first choice is always the best one. The page shuffles them.
(function () {
'use strict';
var DOC = 'Document the teaching';
window.TEACH = {
  home: { n: 'Home care', d: 'Teach wound, cast, sprain and ostomy care, and how to get ready for a colonoscopy.', cases: [
    { id: 'stitches', who: 'Luis Ortega, 34', order: ['Stitches in the left forearm', 'Keep dry for 24 hours, then wash gently with soap and water once a day', 'Clean bandage after washing', 'Return in 10 days to have stitches removed'], steps: [
      { s: 'Started by checking what the patient knows', q: 'How do you start?', o: [
        ['“Have you taken care of stitches before? What did the doctor tell you today?”', 'You learn what he already knows and what is wrong or missing before you teach.'],
        ['“Here is our stitches handout. It covers everything, so read it tonight and call us if anything is confusing.”', 'A handout alone does not show that he can read it or understands it.'],
        ['“I’ll read you everything, so please hold your questions until the end.”', 'He needs to be able to stop you. Teaching works both ways.']] },
      { s: 'Explained wound care in plain words', q: 'How do you explain the care?', o: [
        ['“Keep it dry until this time tomorrow. After that, wash it gently once a day and put on a clean bandage.”', 'Short sentences, everyday words and the same steps as the order.'],
        ['“Maintain a dry, occlusive dressing for 24 hours, then perform daily hygiene of the laceration site and reapply a sterile bandage.”', 'Medical words make instructions easy to get wrong.'],
        ['“Wash it with peroxide a few times a day so it heals faster.”', 'That is not the order. An MA teaches only what the provider ordered.']] },
      { s: 'Sent a medicine question to the provider', say: '“I’ve got some antibiotic pills left from last year. Should I take those, just in case?”', q: 'What do you do?', o: [
        ['Tell him not to take them until the provider answers, and ask the provider now', 'Which medicine to take is the provider’s decision, and leftover antibiotics should not be self-prescribed.'],
        ['“Sure, finishing them can’t hurt.”', 'This is prescribing, and leftover antibiotics can cause harm.'],
        ['“That’s up to you.” Then move on', 'He could take the wrong medicine. A medication question has to reach the provider.']] },
      { s: 'Gave the warning signs and when to call', q: 'Which warning do you give?', o: [
        ['“Call us right away for redness that spreads, warmth, swelling, drainage or a fever.”', 'These are signs of infection, named clearly, with what to do about them.'],
        ['“Keep an eye on it, and if anything about it starts to look or feel weird to you, give us a call sometime.”', 'Too vague. He may not know what counts.'],
        ['“Some pus is normal, so wait until the visit in 10 days.”', 'Drainage can mean infection. Waiting could let it spread.']] },
      { s: 'Used teach-back to check understanding', q: 'How do you make sure he understood?', o: [
        ['“I want to be sure I explained it well. Tell me how you’ll care for it tonight and tomorrow.”', 'Teach-back: he says it in his own words, and the check is on your teaching, not on him.'],
        ['“Do you understand everything?”', 'Most people say yes even when they are unsure.'],
        ['“Please read the instruction sheet and sign at the bottom to show you understood everything we went over.”', 'A signature does not show what he understood.']] },
      { s: 'Corrected a teach-back mistake', say: '“So I can take a shower tonight and let the water run on it, right?”', q: 'What do you say?', o: [
        ['“Not tonight. Keep it dry until this time tomorrow. When could you shower so that works?”', 'Fix the one wrong point right away, kindly, and check it again.'],
        ['“Close enough. A quick shower is probably fine as long as you pat it dry afterward and put on a bandage.”', 'This is exactly the mistake teach-back is meant to catch.'],
        ['Start the whole explanation over, faster', 'Repeating everything buries the one point he missed.']] },
      { s: DOC, q: 'What do you chart?', o: [
        ['What you taught, the handout given, that he said it back correctly, and the antibiotic question you passed on', 'The record shows what was taught, how you know it was understood and what was followed up.'],
        ['“Patient educated.”', 'It does not say what was taught or whether he understood.'],
        ['Nothing, because teaching is not a procedure', 'Teaching is part of care. If it is not charted, there is no record that it happened.']] }
    ] },
    { id: 'cast', who: 'Ruby Nguyen, 12, with her father', order: ['New cast on the right wrist', 'Keep the cast clean and dry', 'Raise the arm on pillows to limit swelling', 'Follow up in 1 week'], steps: [
      { s: 'Included both the child and the parent', q: 'Who do you teach?', o: [
        ['Ruby and her father together, using words Ruby can follow', 'Ruby lives in the cast and her father is responsible for her care.'],
        ['Only her father, after Ruby steps out, since he is the adult who will be responsible for following the order', 'Ruby needs to know what not to do with her own cast.'],
        ['Only Ruby, since it is her arm', 'A parent or guardian has to know the instructions for a child.']] },
      { s: 'Explained how to keep the cast dry', say: 'Father: “She has a swim lesson on Saturday.”', q: 'What do you say?', o: [
        ['“No swimming with this cast. It has to stay dry. Cover it well for bathing and keep it out of the water.”', 'The order says clean and dry. A wet cast can soften and irritate the skin.'],
        ['“She can do the lesson if you wrap it in a plastic bag, and dry it with a hair dryer afterward if it gets damp.”', 'The padding stays wet inside, and this goes against the order.'],
        ['“Do whatever she usually does.”', 'Normal activity would get the cast wet.']] },
      { s: 'Warned against putting things inside the cast', say: 'Ruby: “What if it itches? I’ll use a pencil.”', q: 'What do you say?', o: [
        ['“Nothing goes inside the cast. It can scratch your skin and cause an infection. If the itching is bad, have your dad call us.”', 'A clear rule, the reason for it and what to do instead.'],
        ['“Only use something soft and blunt, like a cotton swab, and go gently so you don’t scratch the skin underneath.”', 'Anything inside the cast can injure the skin or get stuck.'],
        ['“Itching means it’s healing, so just ignore it.”', 'It does not tell her what not to do, and bad itching should be checked.']] },
      { s: 'Gave the warning signs for a cast', q: 'Which signs mean they should call right away?', o: [
        ['Numbness, tingling, color change, more pain or swelling, a tight feeling, odor or drainage', 'These can mean poor circulation, pressure or infection.'],
        ['A crack, a soft spot or a loose fit in the cast. Changes in her fingers are expected for the first week', 'A crack matters, but changes in the hand matter even more.'],
        ['Only a fever over 104', 'Waiting for a high fever misses circulation problems.']] },
      { s: 'Used teach-back with the family', q: 'How do you check understanding?', o: [
        ['“Ruby, tell your dad two things you won’t do with your cast. Dad, what would make you call us?”', 'Each of them shows in their own words what they learned.'],
        ['“Any questions? No? Great.”', 'No questions does not mean they understood.'],
        ['Ask her father to repeat the instructions back to you word for word, in the same order you gave them', 'Repeating words is not the same as understanding them.']] },
      { s: 'Got help fast for a warning sign', say: 'As they get up to leave, Ruby says, “My fingers feel kind of numb.”', q: 'What do you do?', o: [
        ['Keep them there and get the nurse or provider right away', 'Numbness after casting can mean the cast is too tight. This cannot wait.'],
        ['“Some numbness is common with a new cast. Raise it on pillows tonight and call us in the morning if it’s still there.”', 'You would be judging a symptom, and waiting can cause lasting harm.'],
        ['Add it to the note for next week’s visit', 'A note is not enough. Someone who can assess her has to see her now.']] }
    ] },
    { id: 'sprain', who: 'Dana Brooks, 27', order: ['Right ankle sprain', 'Rest, ice 20 minutes at a time, compression wrap, raise above the heart', 'Crutches, no weight on the right foot until rechecked', 'Recheck in 1 week'], steps: [
      { s: 'Asked what would get in the way at home', q: 'Before you teach, what do you ask?', o: [
        ['“What does a normal day look like for you? Any stairs, or a job where you stand?”', 'Home and work decide which instructions will be hard to follow.'],
        ['“You’ve probably iced a sprain before, so you already know how this works and what to do at home, right?”', 'A leading question invites a yes.'],
        ['“Why weren’t you more careful?”', 'Blame shuts the conversation down and teaches nothing.']] },
      { s: 'Explained icing safely', q: 'How do you explain ice?', o: [
        ['“Wrap the ice in a towel, leave it on 20 minutes, then take it off and let the skin warm up.”', 'It gives the time from the order and protects the skin.'],
        ['“Ice it as long as you can stand it, even overnight.”', 'Long or bare ice can injure the skin and tissue.'],
        ['“Put the ice right against the skin so the cold gets in faster, and move it around every few minutes so it won’t burn.”', 'Ice on bare skin can burn it.']] },
      { s: 'Showed correct crutch use', q: 'How do you teach the crutches?', o: [
        ['Show it, then watch Dana do it: weight on the hands, not the armpits, and the right foot off the floor', 'Showing and then watching a return demonstration proves Dana can do it.'],
        ['“Lean your armpits on the pads and swing through.”', 'Weight on the armpits can injure the nerves there.'],
        ['Hand Dana the crutches with a printed diagram and explain the three-point gait while walking to the front door', 'A skill has to be practiced and watched.']] },
      { s: 'Kept a work question within scope', say: '“I work as a server. Can I go back tomorrow if I take it easy?”', q: 'What do you say?', o: [
        ['“The order says no weight on that foot. I’ll ask the provider about work and a note before you go.”', 'You repeat the order and pass the decision to the person who can make it.'],
        ['“Sure, just wear sneakers.”', 'This overrides the order.'],
        ['“No. With a sprain like this you should plan on staying off work for at least two full weeks, maybe more.”', 'Work limits are the provider’s decision. Do not make one up.']] },
      { s: 'Used teach-back and a demonstration', q: 'How do you check?', o: [
        ['“Show me how you’ll walk to the car, and tell me how you’ll ice it tonight.”', 'One skill shown and one instruction said back.'],
        ['“Make sense?”', 'A yes or no question does not check anything.'],
        ['Read the instructions aloud one more time, then check the box in the chart that says they were given', 'Giving instructions is not the same as understanding them.']] },
      { s: DOC, q: 'What goes in the chart?', o: [
        ['Instructions taught, crutch use shown back, handout given, work question sent to the provider', 'Facts about what was taught and how you checked it.'],
        ['Instructions given, plus a note that Dana seems too busy at work and will probably not rest the ankle', 'That is a guess and an opinion, not a fact.'],
        ['Only the recheck date', 'It leaves out the teaching.']] }
    ] },
    { id: 'colonprep', who: 'Maureen Kelly, 52', order: ['Colonoscopy next Friday', 'Low-fiber diet for 3 days, then clear liquids the day before', 'Laxative drink the evening before, as written on the sheet', 'Stop blood thinner on the date written by Dr. Patel', 'Bring a driver'], steps: [
      { s: 'Explained why the prep matters', q: 'How do you start?', o: [
        ['“The doctor can only see well if your bowel is empty. That is what these steps do.”', 'People follow a hard prep better when they know the reason.'],
        ['“This is a pretty unpleasant few days, but everybody gets through it, so just follow the sheet and try not to think about it.”', 'That worries the patient and gives no reason to follow the steps.'],
        ['“Bowel evacuation optimizes mucosal visualization during the procedure.”', 'Medical words make instructions easy to get wrong.']] },
      { s: 'Taught the low-fiber days', say: '“I usually have a big salad and a bran muffin for lunch.”', q: 'What do you say about the low-fiber days?', o: [
        ['“Skip those for now. White bread, eggs and chicken are fine. No nuts, seeds or raw vegetables.”', 'Fiber, seeds and raw vegetables stay in the bowel and hide what the doctor needs to see.'],
        ['“That sounds healthy, so keep eating that way right up until the day before, and then switch over to the clear liquids.”', 'Those foods are high in fiber, which is what the order limits.'],
        ['“Just stop eating completely for three days.”', 'That is not the order, and it could be dangerous.']] },
      { s: 'Taught clear liquids', say: '“Can I have cherry gelatin the day before?”', q: 'What do you say?', o: [
        ['“Gelatin is fine, but not red. Apple juice, clear broth and black coffee are fine too.”', 'Red dye can look like blood in the bowel.'],
        ['“Yes, any flavor of gelatin counts as a clear liquid, and so does tomato soup or coffee with a little cream in it.”', 'Red dye, milk and thick soups are not allowed.'],
        ['“No, the only thing you can have is water.”', 'The order allows other clear liquids, which help the patient stay hydrated.']] },
      { s: 'Sent a medicine question to the provider', say: '“I take a blood pressure pill every morning. Do I take it that day?”', q: 'What do you do?', o: [
        ['Ask Dr. Patel now, and write the answer on the sheet', 'Which medicines to take, and when, is the provider’s decision.'],
        ['Tell the patient to skip all of their medicines that morning, because the stomach has to be completely empty', 'Skipping some medicines can be harmful. The provider decides.'],
        ['Tell the patient to take it with a full breakfast', 'The patient may not eat, and the timing is not yours to decide.']] },
      { s: 'Checked the ride home', say: '“I’ll just drive myself. It’s only ten minutes.”', q: 'What do you say?', o: [
        ['“You’ll have medicine that makes you sleepy. Who can drive you home?”', 'Patients are sedated and must not drive. Settle the ride before the day comes.'],
        ['“Ten minutes should be all right, as long as you sit in the waiting room for a while first and feel awake.”', 'It is not safe to drive after sedation, even for a short trip.'],
        ['“You can work that out with them on the day.”', 'Without a driver, the test may be canceled after all that prep.']] },
      { s: DOC, q: 'What do you chart?', o: [
        ['What you taught, the written sheet given, the teach-back, and the medicine question with Dr. Patel’s answer', 'The record shows what was taught and what was followed up.'],
        ['“Prep explained. Patient seemed a little nervous about the whole thing but will probably do fine on the day.”', 'That is a guess, and it does not say what was taught.'],
        ['Nothing until the colonoscopy is done', 'Chart teaching when it happens.']] }
    ] },
    { id: 'ostomy', who: 'Walter Reed, 66, with a new colostomy', order: ['New colostomy, healing well', 'Teach pouch care', 'Change the pouch every 3 to 4 days', 'Call for skin or stoma changes'], steps: [
      { s: 'Listened first', say: '“I can’t even look at it. This is disgusting.”', q: 'What do you say?', o: [
        ['“This is a big change, and many people feel that way. Shall we take it one step at a time?”', 'Respect and support come first. The patient learns better when they feel heard.'],
        ['“Don’t say that. Lots of people have it much worse than you do, and you should be glad that the surgery worked.”', 'That brushes the feeling aside.'],
        ['“You’ll get used to it.” Then start the lesson', 'The patient needs to be heard before they can learn.']] },
      { s: 'Taught when to empty the pouch', q: 'When should the patient empty the pouch?', o: [
        ['“When it is about one-third full, and as often as you need to.”', 'A heavy pouch can pull off the skin and leak.'],
        ['“Wait until it is completely full, so that you do not waste supplies or have to deal with it more than once a day.”', 'A full pouch is heavy and can leak.'],
        ['“Every 3 to 4 days.”', 'That is how often to change the pouch. It is emptied much more often.']] },
      { s: 'Taught skin care', q: 'How should the patient clean around the stoma?', o: [
        ['Peel the barrier off slowly, wash with warm water, pat dry and let it air-dry', 'Gentle care and dry skin prevent sores and help the new barrier stick.'],
        ['Pull the barrier off quickly, scrub the skin with alcohol, and rub on lotion so that the skin stays soft', 'Alcohol and rubbing hurt the skin, and lotion keeps the barrier from sticking.'],
        ['Leave the old barrier on and put a new one over it', 'Waste gets trapped against the skin.']] },
      { s: 'Taught how to size the opening', q: 'The patient is cutting the opening in the new barrier. What do you teach?', o: [
        ['Cut it to fit close around the stoma, with no bare skin showing', 'Skin that shows is burned by waste.'],
        ['Cut it large, so there is plenty of room and nothing presses on the stoma while the patient moves around', 'A large opening leaves skin open to waste.'],
        ['Cut it smaller than the stoma for a tight seal', 'Pressure can injure the stoma.']] },
      { s: 'Used teach-back with a demonstration', q: 'How do you check that the patient can do it?', o: [
        ['Ask the patient to change a pouch while you watch', 'Showing it is the best check for a hands-on skill.'],
        ['Ask whether it all makes sense, and offer to go through the handout again if the patient has any questions', 'Most people say yes even when they are unsure.'],
        ['Do it for the patient one more time', 'Watching you does not show what the patient can do.']] },
      { s: 'Knew what to report', say: '“The skin around it is raw, and I’ve stopped going out.”', q: 'What do you do?', o: [
        ['Tell Dr. Patel about the sore skin and how the patient is feeling', 'Physical and emotional problems both need the provider.'],
        ['Suggest a cream from the drugstore, and tell the patient that the sadness should pass within a few weeks', 'Choosing a treatment is outside your role, and the feelings need attention.'],
        ['Write it down for the next visit', 'Sore skin can get worse quickly. Report it today.']] }
    ] }
  ] },
  diet: { n: 'Diet teaching', d: 'Teach the eating plan the provider ordered and fit it to real life.', cases: [
    { id: 'sodium', who: 'George Palmer, 61', order: ['High blood pressure', 'Low-sodium diet', 'Continue current medicines', 'Recheck in 1 month'], steps: [
      { s: 'Asked what the patient eats now', q: 'How do you begin?', o: [
        ['“Tell me what you usually eat in a day, and who does the cooking.”', 'Open questions show where the salt is and who else needs to know.'],
        ['“You don’t eat a lot of salt, do you?”', 'A yes or no question that pushes toward no.'],
        ['“You have high blood pressure now, so let me go over the list of foods you are not allowed to have anymore.”', 'It is not true, and he will stop listening.']] },
      { s: 'Named common high-salt foods', q: 'Which foods do you point out first?', o: [
        ['Canned soups, frozen dinners and deli meats', 'Processed foods often hold large amounts of salt.'],
        ['Fresh apples, carrots and plain oats', 'These are naturally low in sodium.'],
        ['The salt shaker and table salt, since that is where nearly all the sodium in a diet comes from', 'Much of the salt people eat is already in packaged food.']] },
      { s: 'Taught how to read a food label', say: '“This soup can says 800 mg of sodium. So the can is 800?”', q: 'The label also says 2 servings per can. What do you say?', o: [
        ['“That number is for one serving. The whole can has 1,600 mg.”', 'Sodium on the label is listed per serving, so check the servings first.'],
        ['“Yes, the whole can is 800 mg.”', 'He would eat twice the sodium he thinks.'],
        ['“Don’t worry about the numbers. If the front of the can says healthy or natural, it’s fine for your diet.”', 'The front of a package is advertising. The nutrition label has the numbers.']] },
      { s: 'Sent a medicine question to the provider', say: '“If I cut out salt, can I stop my blood pressure pill?”', q: 'What do you do?', o: [
        ['Tell him to keep taking it as ordered, and have the provider answer the question', 'The order says continue medicines. Only the provider changes them.'],
        ['“Cutting salt can lower your pressure a lot, so you can probably stop once your readings at home look good.”', 'He may stop on his own. That is not yours to say.'],
        ['“Try skipping it and see how you feel.”', 'This is dangerous and far outside an MA’s scope.']] },
      { s: 'Fit the plan to the patient’s life', say: '“I live alone and frozen dinners are about all I make.”', q: 'What do you say?', o: [
        ['“Let’s compare labels and pick lower-sodium dinners, and add one easy fresh or frozen vegetable.”', 'A change he can do is better than a perfect one he will not. A referral to a dietitian can also be raised with the provider.'],
        ['“Then this is a good time to learn to cook. You’ll need to make your meals from scratch with no added salt.”', 'Too big a change, so it is likely to fail.'],
        ['“Then the diet won’t work for you.”', 'It gives up on the order.']] },
      { s: 'Used teach-back for the diet', q: 'How do you check?', o: [
        ['Hand him two labels and ask which he would buy and why', 'He has to use what he learned, which is the real test.'],
        ['“You’ve got it, right?”', 'This does not show what he understood.'],
        ['Have him read the low-sodium handout out loud from start to finish while you follow along with him', 'Reading a title shows nothing about the diet.']] }
    ] },
    { id: 'diabetes', who: 'Marisol Reyes, 48', order: ['Type 2 diabetes', 'Meal plan: regular meals, watch carbohydrates, water in place of sugary drinks', 'Referral to a dietitian', 'Medicine unchanged'], steps: [
      { s: 'Asked about culture and habits first', q: 'What do you ask first?', o: [
        ['“What foods matter at your family’s table, and when do you usually eat?”', 'Culture, time, cost and habits shape what she can follow.'],
        ['“Most family recipes are high in carbohydrates. Are you ready to give those up and cook something separate?”', 'It assumes her food is the problem.'],
        ['“Do you eat right?”', 'Vague and judging. It gets a short answer.']] },
      { s: 'Explained the plan in plain words', say: '“Rice is at every meal at our house.”', q: 'What do you say?', o: [
        ['“Rice can stay. The dietitian will help with how much. Today, try filling more of the plate with vegetables.”', 'It keeps her food, follows the order and leaves the meal-plan details to the dietitian.'],
        ['“No more rice, ever.”', 'The order says watch carbohydrates, not ban a food.'],
        ['“Switch to brown rice. It is a whole grain with fiber, so you can have as much of it as you like at meals.”', 'Brown rice is still a carbohydrate.']] },
      { s: 'Explained the dietitian referral', q: 'How do you explain the referral?', o: [
        ['“A dietitian is a food expert on your care team who will build a meal plan with you.”', 'She learns who the person is and why it helps her.'],
        ['“It’s a routine step we have to put in the chart. You can go if you find the time, but don’t worry about it.”', 'She may skip the visit.'],
        ['“It means your diabetes is very bad.”', 'It is frightening and not true. Referrals are a normal part of care.']] },
      { s: 'Recognized an urgent symptom', say: '“Sorry, I skipped lunch. I feel shaky and sweaty right now.”', q: 'What do you do?', o: [
        ['Stay with her and get the nurse or provider now', 'These can be signs of low blood sugar, which needs treatment right away.'],
        ['Finish the last few teaching points quickly, since she may not come back, then offer her a snack on the way out', 'Teaching waits. Her safety does not.'],
        ['Tell her to eat when she gets home', 'She could pass out on the way.']] },
      { s: 'Sent an insulin question to the provider', say: 'Later, feeling better: “My cousin takes insulin. Should I ask you for some?”', q: 'What do you say?', o: [
        ['“That’s a question for your provider. I’ll let them know you asked.”', 'Choosing medicine is the provider’s job.'],
        ['“Insulin would fix this fast.”', 'This is medical advice.'],
        ['“No, people with your kind of diabetes don’t need insulin as long as they stick to the meal plan.”', 'You cannot decide that either.']] },
      { s: 'Used teach-back for the plan', q: 'How do you check?', o: [
        ['“What is one change you’ll try this week, and what will you drink with dinner?”', 'She states the plan herself, which also makes it more likely to happen.'],
        ['“So we’re good?”', 'It does not check understanding.'],
        ['Give her a short written quiz on carbohydrates and go over any answers that she gets wrong', 'Teach-back is a talk, not a test she can fail.']] }
    ] },
    { id: 'fiber', who: 'Helen Carter, 72', order: ['Constipation', 'High-fiber foods, add them slowly', 'Drink water through the day', 'Call if no bowel movement in 3 days'], steps: [
      { s: 'Checked hearing, vision and reading needs', q: 'Helen squints at the handout. What do you do?', o: [
        ['Ask if she wants larger print or her glasses, and read through it with her', 'Teaching has to fit how the patient can take it in.'],
        ['Keep going, but speak more loudly and slowly so she does not need to depend on the handout at all', 'Volume does not help her see the page.'],
        ['Give the handout to whoever drove her', 'Helen is the patient and should be taught directly.']] },
      { s: 'Named high-fiber foods', q: 'Which list do you give?', o: [
        ['Beans, whole-grain bread, pears and vegetables', 'These are good sources of fiber.'],
        ['White bread, white rice, cheese, eggs and lean chicken', 'These have little or no fiber.'],
        ['Chicken broth, gelatin and apple juice', 'These are clear liquids with no fiber.']] },
      { s: 'Taught the instructions as ordered', q: 'How do you say it?', o: [
        ['“Add one high-fiber food every few days, and sip water all day.”', 'It matches the order: add slowly and keep drinking.'],
        ['“Start tonight with bran cereal at every meal. The more fiber you get right away, the faster it works.”', 'Too much fiber at once can cause gas and cramping.'],
        ['“Eat fiber but cut back on water.”', 'Fiber needs fluid, and the order says to drink water.']] },
      { s: 'Sent a laxative question to the provider', say: '“Should I take a laxative every night too?”', q: 'What do you say?', o: [
        ['“Let me check with your provider before you start one.”', 'A laxative is a medicine, even without a prescription.'],
        ['“A gentle one from the drugstore each night is fine while your body gets used to the extra fiber.”', 'You would be recommending a medicine.'],
        ['“Take whatever brand is on sale.”', 'Still advice about medicine, and it could be unsafe for her.']] },
      { s: 'Gave a clear time to call', q: 'When should she call?', o: [
        ['“If you go 3 days without a bowel movement.” Write it on her handout', 'The exact instruction from the order, said and written.'],
        ['“Whenever you feel like it.”', 'She has no way to know when it matters.'],
        ['“Constipation is common at your age, so give the diet a few weeks and call only if it really isn’t helping.”', 'This changes the order and delays care.']] },
      { s: 'Used teach-back with an older adult', q: 'How do you check?', o: [
        ['“What will you add to breakfast tomorrow, and when would you call us?”', 'Two clear points, in her own words.'],
        ['“Did you hear all that?”', 'Hearing is not understanding.'],
        ['Skip teach-back with older patients so she doesn’t feel tested, and mail her a second copy of the handout', 'Said the right way, teach-back checks your teaching, not her.']] }
    ] },
    { id: 'label', who: 'Tina Alvarez, 29', order: ['Healthy adult visit', 'Teach how to read a food label', 'Teach brushing and flossing'], steps: [
      { s: 'Read the serving size', say: '“This bag says 150 calories, so that’s what I ate.” The label says 3 servings per bag', q: 'What do you say?', o: [
        ['“The label counts one serving. The whole bag is three, so that is 450 calories.”', 'Start with the serving size. Everything else on the label depends on it.'],
        ['“Right, 150 calories is a good number for a snack, so that bag is a pretty healthy choice if you have it once a day.”', 'That is one serving. The whole bag is three times as much.'],
        ['“Don’t look at calories. Only sugar matters.”', 'Calories, sodium, fat and sugar can all matter.']] },
      { s: 'Compared two labels', q: 'Two soups are the same size. One has 890 mg of sodium and the other has 140 mg. The patient wants less salt. Which one fits?', o: [
        ['The one with 140 mg', 'Sodium is the salt number on the label. Lower is less salt.'],
        ['The one with 890 mg, because a higher number on the label means that it has more nutrition in it', 'More sodium means more salt.'],
        ['Either one, since soup is mostly water', 'The label shows a large difference.']] },
      { s: 'Chose the better daily habit', q: 'Which advice about drinks fits a healthy diet?', o: [
        ['“Choose water in place of sugary drinks most of the time.”', 'It cuts sugar and calories.'],
        ['“Fruit punch and sports drinks are good for you, because they have added vitamins and they keep you hydrated all day.”', 'They often have a lot of added sugar.'],
        ['“Drink less of everything.”', 'The body needs plenty of water.']] },
      { s: 'Taught brushing and flossing', q: 'How often do you teach the patient to brush and floss?', o: [
        ['Brush twice a day and floss at least once a day', 'This clears food and germs that cause tooth and gum disease.'],
        ['Brush once a day, and floss only when something is stuck between the teeth or the gums feel sore', 'Twice a day for brushing and once for flossing is the advice.'],
        ['Use mouthwash in place of brushing', 'Mouthwash is an extra. It does not remove what brushing and flossing do.']] },
      { s: 'Used teach-back with a real label', q: 'How do you check?', o: [
        ['Hand over a different label and ask the patient to find the serving size and sodium', 'Using a new label shows that the patient can do it alone.'],
        ['Ask whether the patient has seen labels like this before, and whether they think that they could read one at the store', 'That tells you what the patient thinks, not what they can do.'],
        ['Read the label out loud again', 'Hearing it again does not show understanding.']] },
      { s: DOC, q: 'What do you chart?', o: [
        ['Food labels and tooth care taught, handout given, and the patient read a label correctly', 'It says what was taught and how you know that it was understood.'],
        ['That the patient eats too many snacks and should really know better at this age', 'That is an opinion.'],
        ['“Diet discussed.”', 'It leaves out what was taught and whether it was understood.']] }
    ] }
  ] },
  refer: { n: 'Referrals', d: 'Get a patient to the next provider with the approval, records and directions.', cases: [
    { id: 'cardio', who: 'Jenny Walsh, 39', order: ['Irregular heartbeat during exercise', 'Refer to cardiology, routine', 'Send today’s note and EKG', 'Plan requires approval for specialists'], steps: [
      { s: 'Checked insurance approval before booking', q: 'What do you do first?', o: [
        ['Check the plan’s rule and get the approval the referral needs', 'Without approval the plan may not cover the visit.'],
        ['Give Jenny the referral order and ask her to find a cardiologist and check with her plan herself', 'Coordinating the referral is part of the office’s job.'],
        ['Book it and let the bill sort itself out', 'She could be left paying for the visit.']] },
      { s: 'Sent only the records needed', q: 'What do you send to cardiology?', o: [
        ['The referral, today’s note, the EKG and related history, by a secure method', 'The specialist gets what is needed, and her information stays protected.'],
        ['Her whole chart, including unrelated past visits, so the specialist cannot miss anything, by ordinary email', 'More than needed, and not secure.'],
        ['Nothing. Jenny can explain it', 'The specialist would be missing the EKG and the reason.']] },
      { s: 'Explained why she is going', say: '“Why do I need a heart doctor? Is something really wrong?”', q: 'What do you say?', o: [
        ['“A cardiologist is a heart specialist. Your provider wants them to look further. I can have your provider talk through what it means.”', 'You explain the referral and leave the diagnosis to the provider.'],
        ['“It’s probably nothing at all.”', 'You do not know that, and she may skip the visit.'],
        ['“An irregular beat during exercise can be a sign of a rhythm problem or heart failure, so they need to rule those out.”', 'Interpreting findings is not an MA’s job.']] },
      { s: 'Gave complete referral instructions', q: 'What does she leave with?', o: [
        ['The specialist’s name, address, phone, date and time, what to bring and the approval number, in writing', 'Everything needed to get there, in one place.'],
        ['A note that says the cardiology office will call her to set things up, so there is nothing she needs to do', 'She cannot follow up on a call she is not expecting.'],
        ['Only the specialist’s last name', 'Not enough to find or reach the office.']] },
      { s: 'Told the patient what to do in an emergency', say: '“What if my heart races badly before then?”', q: 'What do you say?', o: [
        ['“Chest pain, fainting or trouble breathing is an emergency: call 911. Tell me now if you have any of that today, and I’ll have the nurse go over the rest.”', 'Emergencies never wait for a referral, and the clinical instructions come from the nurse or provider.'],
        ['“Just mention it at the cardiology visit.”', 'A serious symptom cannot wait weeks.'],
        ['“Stop exercising, lie down and take slow breaths. If it has not passed in an hour or two, call our office.”', 'This is medical advice that could delay care.']] },
      { s: 'Planned the follow-up', q: 'After she leaves, what do you do?', o: [
        ['Log the referral and check later that she was seen and the report came back', 'Coordination closes the loop. Lost referrals are a safety risk.'],
        ['Nothing. It’s the cardiologist’s job now', 'The ordering office still needs the result.'],
        ['Mark the task done once the referral is faxed, since the specialist will call if there is a problem', 'Nobody would notice if she never went.']] }
    ] },
    { id: 'derm', who: 'Mr. Hoang Tran, 55, speaks Vietnamese, here with his 10-year-old grandson', order: ['Changing mole on the back', 'Refer to dermatology within 2 weeks'], steps: [
      { s: 'Used a qualified interpreter', q: 'How do you explain the referral?', o: [
        ['Get a qualified interpreter, in person, by phone or by video', 'He has a right to information in a language he understands.'],
        ['Have his grandson translate, since the boy knows him well and is already here in the room', 'Children and family members are not interpreters.'],
        ['Speak English slowly and loudly', 'He still would not understand.']] },
      { s: 'Spoke to the patient, not the interpreter', q: 'The interpreter is on. How do you talk?', o: [
        ['Look at Mr. Tran and speak to him in short sentences: “The provider wants a skin doctor to check this mole.”', 'He is the patient. Short sentences are easy to interpret.'],
        ['Face the screen and tell the interpreter, “Please explain to him that he needs to see dermatology about this.”', 'It talks about him instead of to him.'],
        ['Say it all in one long speech, then pause', 'The interpreter may drop details.']] },
      { s: 'Kept the diagnosis with the provider', say: 'Through the interpreter: “Is it cancer?”', q: 'What do you do?', o: [
        ['Say the specialist needs to examine it, and bring the provider in to answer', 'Only a provider can discuss what it might be.'],
        ['“Most moles are nothing to worry about, so try not to think about it until you see the specialist.”', 'You cannot know that.'],
        ['“It might be, that’s why it’s urgent.”', 'This gives a medical opinion and frightens him.']] },
      { s: 'Dealt with a barrier to the visit', say: '“I don’t drive. My daughter works during the day.”', q: 'What do you do?', o: [
        ['Ask what times work and look for transportation help, then book to fit', 'A referral only works if the patient can get there.'],
        ['Book the first opening and hope', 'A missed visit delays care.'],
        ['Suggest he wait until his daughter is off work this summer, so that she can drive him there', 'The order says within 2 weeks.']] },
      { s: 'Gave written directions he can read', q: 'What do you hand him?', o: [
        ['The appointment details in Vietnamese where the office has it, reviewed through the interpreter', 'He and his family can check it at home.'],
        ['Our standard English dermatology brochure, which has the address and phone number printed on the back', 'He may not be able to use it.'],
        ['Nothing, since you already told him', 'Spoken details are easy to forget.']] },
      { s: 'Used teach-back through the interpreter', q: 'How do you check?', o: [
        ['Ask him to say where he is going, when, and why', 'Teach-back works through an interpreter too.'],
        ['Ask the grandson if Grandpa got it', 'A child cannot confirm an adult’s understanding.'],
        ['Watch for him to nod and smile while the interpreter talks, and take that as understanding', 'People often nod to be polite.']] }
    ] }
  ] },
  self: { n: 'Self-exams', d: 'Teach breast and testicular self-exams with privacy and plain words.', cases: [
    { id: 'testis', who: 'Andre Lewis, 19', order: ['Sports physical, normal', 'Teach testicular self-exam and give the handout'], steps: [
      { s: 'Protected privacy and comfort', q: 'Where and how do you teach?', o: [
        ['In a private room, matter-of-fact, using a model or diagram', 'Privacy and a calm tone make questions possible.'],
        ['Quickly at the front desk while he checks out, keeping your voice low so he is not embarrassed', 'Others could hear. This breaks privacy.'],
        ['Skip it because it’s awkward', 'It was ordered, and awkward is not a reason.']] },
      { s: 'Taught how often and when', q: 'When should he check?', o: [
        ['Once a month, during or after a warm shower', 'Monthly makes changes easier to notice, and warmth relaxes the skin.'],
        ['Once a year, at the physical', 'A year is too long to notice a change.'],
        ['Several times a day', 'Too often to notice change, and it causes worry.']] },
      { s: 'Taught the technique', q: 'How should he check?', o: [
        ['Gently roll each testicle between the thumb and fingers, feeling for lumps or changes', 'It covers the whole surface, one side at a time.'],
        ['Press and squeeze each testicle firmly so that anything deep inside can be felt', 'It hurts and is not needed.'],
        ['Just look in the mirror', 'Many lumps are felt, not seen.']] },
      { s: 'Told the patient what to report', say: '“One hangs a little lower. Is that bad?”', q: 'What do you say?', o: [
        ['“A small difference is common. Call for a new lump, swelling, heaviness or a change. Sudden bad pain is an emergency.”', 'He learns what is usual for him and what needs a call.'],
        ['“That means something is wrong.”', 'It is not true and would frighten him.'],
        ['“Uneven is normal. You only need to call if something starts to hurt, since harmless lumps don’t cause pain.”', 'Many serious lumps do not hurt.']] },
      { s: 'Used teach-back for the self-exam', q: 'How do you check?', o: [
        ['“Using the model, show me how you’d do it, and tell me what you’d call about.”', 'A demonstration and his own words.'],
        ['“You get it, yeah?”', 'He will likely say yes to end the talk.'],
        ['Give him the handout and ask him to promise that he will read it and do the check every month', 'A promise does not show he knows how.']] }
    ] },
    { id: 'breast', who: 'Priya Shah, 31', order: ['Annual exam', 'Teach breast self-exam and give the handout'], steps: [
      { s: 'Asked what the patient already does', q: 'How do you start?', o: [
        ['“Do you check your breasts now? What have you heard about it?”', 'It finds habits and myths before you teach.'],
        ['“You’re 31, so I’m sure you have done these before and just need a quick reminder, right?”', 'It makes it hard to admit not knowing.'],
        ['“Does cancer run in your family? If not, we can skip it.”', 'Family history is for the provider, and the teaching was ordered for this patient.']] },
      { s: 'Taught how often and when', say: '“Is there a best time?”', q: 'What do you say?', o: [
        ['“Once a month, a few days after your period ends, when breasts are less tender.”', 'The same time each month makes real changes easier to notice.'],
        ['“The week right before your period, because any lumps are easiest to feel then.”', 'Breasts are often lumpy and tender then.'],
        ['“Once every few years.”', 'Too far apart to notice change.']] },
      { s: 'Taught the technique', q: 'What do you show?', o: [
        ['Look in the mirror, then use the pads of the fingers to cover the whole breast and armpit, standing and lying down', 'Looking and feeling, over the whole area.'],
        ['Press around the nipple and lower half with the fingertips, where most problems are', 'It misses most of the tissue.'],
        ['Check one spot that is different each month', 'The whole breast and armpit need to be covered every time.']] },
      { s: 'Explained that screening is still needed', say: '“So if I do this, I never need a mammogram?”', q: 'What do you say?', o: [
        ['“Self-exams don’t replace screening. Your provider will tell you when to start mammograms.”', 'Screening can find changes too small to feel.'],
        ['“If you check every month and feel nothing new, you can hold off on mammograms for good.”', 'This could keep her from screening.'],
        ['“You need one every month starting now.”', 'That is not true, and timing is the provider’s decision.']] },
      { s: 'Had the patient report a finding', say: '“Actually, I felt a small lump last week.”', q: 'What do you do?', o: [
        ['Tell the provider before she leaves, and chart what she said in her words', 'A new lump needs a provider’s exam now.'],
        ['“Check it again next month.”', 'This delays care.'],
        ['Feel the lump yourself, and if it is soft and moves, reassure her that it is likely a cyst', 'Examining and diagnosing are outside an MA’s scope.']] }
    ] }
  ] },
  paper: { n: 'Fix the handout', d: 'Pick the wording a patient can actually read and follow.', cases: [
    { id: 'handout', who: 'Office handout review', order: ['The office manager asked you to update patient handouts', 'Write for about a 6th grade reading level', 'Keep the provider’s instructions the same'], steps: [
      { s: 'Used everyday words for how often to take medicine', q: 'Which line goes in the handout?', o: [
        ['“Take 1 pill in the morning and 1 pill at night.”', 'It says exactly what to do and when.'],
        ['“Take one (1) tab p.o. b.i.d. (twice daily) as directed by your prescriber.”', 'Abbreviations are for the chart, not for patients.'],
        ['“Administer orally on a twice-daily basis.”', 'Long words hide a simple step.']] },
      { s: 'Used plain words for fasting', q: 'Which line is best?', o: [
        ['“Do not eat or drink anything except water after midnight.”', 'Clear about what and when.'],
        ['“Patient is to remain NPO from 0000 hours prior to the scheduled procedure.”', 'Most patients do not know these terms.'],
        ['“Watch what you eat before the test.”', 'Too vague to follow.']] },
      { s: 'Made warning signs easy to find', q: 'How do you lay out warning signs?', o: [
        ['A short bulleted list under “Call us right away if:” with the phone number', 'It can be found fast when it matters.'],
        ['One long paragraph in small type', 'Important signs get lost.'],
        ['In a full paragraph on the back page, after the office history and billing rules', 'Nobody will look there in a hurry.']] },
      { s: 'Chose readable design', q: 'Which design is best for older patients?', o: [
        ['Large dark print on a light page, with space between steps', 'Contrast, size and space help people read.'],
        ['Light gray script on a colored background', 'Hard to read for almost anyone.'],
        ['All capital letters in a small font, so that every instruction fits on one side', 'Crowded capitals slow reading.']] },
      { s: 'Used a picture that teaches', q: 'Where does a picture help most?', o: [
        ['A labeled drawing of the step, such as where the hands go on crutches', 'It shows the action the words describe.'],
        ['A stock photo of a smiling doctor', 'It decorates but teaches nothing.'],
        ['Leave pictures out, because they take up room that could hold more detail', 'Good pictures help people who read slowly.']] },
      { s: 'Kept handouts current and approved', say: 'You find a diet handout from years ago in a drawer.', q: 'What do you do?', o: [
        ['Have the provider or office manager check it before anyone gets it', 'Patient materials have to match current instructions and office approval.'],
        ['Keep handing it out until the stack is gone, then print the newer version', 'Old advice can be wrong.'],
        ['Rewrite the medical advice yourself and print it', 'You may prepare materials, but the clinical content needs approval.']] },
      { s: 'Offered other languages the right way', q: 'Many patients read Spanish. What do you do?', o: [
        ['Ask for an approved translated version', 'An approved translation is accurate.'],
        ['Run the English handout through a free translation app and print the result', 'Unchecked translation can change the instructions.'],
        ['Tell patients to have a child translate it', 'Children should not carry medical information.']] }
    ] }
  ] }
};
window.TEACH_GUIDE = [
  ['Check the order', 'Teach what the provider ordered, nothing added or changed.'],
  ['Set it up', 'Private space. Check language, hearing, vision and reading. Use a qualified interpreter, not family.'],
  ['Ask first', 'What do they already know, and what does daily life look like? Use open questions.'],
  ['Teach in plain words', 'A few points at a time. Show it, and use pictures or a model.'],
  ['Teach-back', 'Have them say it or show it in their own way. Fix what was missed and check again.'],
  ['Stay in scope', 'Questions about diagnosis, medicines or symptoms go to the nurse or provider. Urgent symptoms go right away.'],
  ['Write it down', 'Give written instructions at an easy reading level, with when and who to call.'],
  ['Chart it', 'What you taught, how they showed understanding, what you gave and what you passed on.']
];
})();
