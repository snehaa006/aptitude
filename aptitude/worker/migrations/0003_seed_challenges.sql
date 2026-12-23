-- =============================================================================
-- 0003  seeded challenges
-- =============================================================================
-- Dates are relative to the day the migration runs, so a fresh database always
-- has a challenge for "today" at every level plus history to revisit.
-- Generated from the Postgres seed, so every answer key is the one the
-- original engine test suite verified.
-- =============================================================================


-- Counting by Threes  (level 1, sequence, day -4)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '92bb47da-e579-4d7d-98f0-9f9ee540109b', 'Counting by Threes', 'A gentle warm-up: find the rule hiding in a short run of numbers.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  1, 'sequence', 'Work out the rule that turns each number into the next one, then type the number that belongs in the empty slot.',
  '{"input":"numeric","prompt":"What number completes the sequence?","sequence":[3,6,9,12,null]}',
  '[{"text":"Compare each number with the one just before it."},{"text":"The gap between neighbours never changes."},{"text":"The gap is 3. Add it to 12."}]',
  '{"tip":"Always write the differences underneath the numbers. A constant difference means add; a constant ratio means multiply.","steps":["6 − 3 = 3","9 − 6 = 3","12 − 9 = 3","Every difference is 3, so the rule is \"add 3\".","12 + 3 = 15"],"summary":"The sequence goes up by 3 every time, so after 12 comes 15.","approach":"With any run of numbers, first subtract each term from the next. If those differences are all the same, you have an arithmetic sequence and you can simply keep adding.","takeaway":"Checking differences first is the fastest way into almost any number sequence.","common_mistake":"Jumping to multiplication because the numbers are all in the 3 times table. The rule here is repeated addition, not doubling or tripling."}',
  40, 60, date('now', '-4 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('92bb47da-e579-4d7d-98f0-9f9ee540109b', '{"value":15,"tolerance":0}', 'numeric');

-- The Shopkeeper's Change  (level 2, numeric, day -4)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '11f9ac33-c4d2-4272-be7b-3fbe2a291ad5', 'The Shopkeeper''s Change', 'Two operations, one answer. Keep track of the order.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  2, 'numeric', 'Read the problem, work it through, and type the amount of change in rupees. Digits only.',
  '{"unit":"₹","prompt":"A notebook costs ₹45. You buy 3 notebooks and hand over a ₹200 note. How much change should you get back?","placeholder":"Amount in rupees"}',
  '[{"text":"Work out the total cost before you think about the change."},{"text":"Three notebooks at ₹45 each — multiply first."},{"text":"The total is ₹135. Now subtract that from ₹200."}]',
  '{"tip":"Sanity-check the size of your answer. ₹135 is a bit under ₹150, so the change should be a bit over ₹50. ₹65 fits.","steps":["Cost of one notebook: ₹45","Cost of three: 45 × 3 = ₹135","Change: 200 − 135 = ₹65"],"summary":"Three notebooks cost ₹135, so the change from ₹200 is ₹65.","approach":"Multi-step money problems are safest when you name each quantity as you find it, rather than trying to hold the whole calculation in your head at once.","takeaway":"Name each intermediate value. It turns a multi-step problem into a short list of single steps.","common_mistake":"Subtracting before multiplying — working out 200 − 45 = 155 and then dividing. The order of operations follows the story: you pay for all three, then get change."}',
  50, 90, date('now', '-4 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('11f9ac33-c4d2-4272-be7b-3fbe2a291ad5', '{"value":65,"tolerance":0}', 'numeric');

-- Four Friends, One Queue  (level 3, mcq, day -4)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '014b9e3a-5b1e-410d-9bbc-eeb73f37dfaa', 'Four Friends, One Queue', 'Four people, four positions, and just enough clues to pin them all down.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  3, 'mcq', 'Use every clue. Each clue removes possibilities until only one arrangement survives.',
  '{"prompt":"Four friends stand in a queue. Asha is directly ahead of Bhavna. Chetan is behind Bhavna but is not last. Deep is last. Who is first in the queue?","options":[{"id":"a","text":"Asha"},{"id":"b","text":"Bhavna"},{"id":"c","text":"Chetan"},{"id":"d","text":"Deep"}]}',
  '[{"text":"Start with the clue that fixes somebody absolutely. One of them has a definite position."},{"text":"Deep is 4th. Chetan is behind Bhavna but not last, so which single seat is left for Chetan?"},{"text":"Chetan must be 3rd. That leaves seats 1 and 2 for Asha and Bhavna, and Asha is directly ahead."}]',
  '{"tip":"Sketch four empty boxes and pencil names in. Seeing the gaps is far easier than imagining them.","steps":["Deep is last, so Deep takes position 4.","Chetan is behind Bhavna but not last. Position 4 is taken, so Chetan is 3rd.","Bhavna must therefore be ahead of position 3, and Asha is directly ahead of Bhavna.","The only fit is Asha 1st, Bhavna 2nd.","Final order: Asha, Bhavna, Chetan, Deep."],"summary":"The queue is Asha, Bhavna, Chetan, Deep — so Asha is first.","approach":"Arrangement puzzles crack open at the most restrictive clue. Place the certainties first, then let the relative clues fill the gaps.","takeaway":"Absolute clues before relative ones. \"Deep is last\" is worth more than \"Chetan is behind Bhavna\".","common_mistake":"Reading \"Chetan is behind Bhavna\" as \"directly behind\". It only means further back, which is why the \"not last\" clue is needed to pin Chetan down."}',
  70, 150, date('now', '-4 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('014b9e3a-5b1e-410d-9bbc-eeb73f37dfaa', '{"value":"a"}', 'exact');

-- The Discounted Discount  (level 4, numeric, day -4)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '7c328ff9-a24f-416d-b174-d869a76a25c4', 'The Discounted Discount', 'Two shops, two offers, and a percentage trap most people walk straight into.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  4, 'numeric', 'Work out both final prices, then type the difference in rupees.',
  '{"unit":"₹","prompt":"A jacket is listed at ₹4,000. One shop takes 25% off, then a further 20% off the reduced price. A rival shop offers a flat 45% off the ₹4,000. How many rupees cheaper is the better deal?","placeholder":"Difference in rupees"}',
  '[{"text":"Successive discounts do not add up. Apply them one after the other."},{"text":"After 25% off, the price is ₹3,000. Now take 20% off that figure, not off ₹4,000."},{"text":"The first shop lands at ₹2,400 and the rival at ₹2,200. Subtract."}]',
  '{"tip":"Convert every percentage to the fraction you keep: 25% off → ×0.75, 20% off → ×0.80. Then it is pure multiplication, and 0.75 × 0.80 = 0.60 tells you the combined effect at a glance.","steps":["First shop, step one: 4000 × 0.75 = ₹3,000","First shop, step two: 3000 × 0.80 = ₹2,400","Rival shop: 4000 × 0.55 = ₹2,200","Difference: 2400 − 2200 = ₹200"],"summary":"The first shop charges ₹2,400 and the rival ₹2,200, so the rival is ₹200 cheaper.","approach":"Treat each percentage as a multiplier. Taking 25% off means keeping 75%, so multiply by 0.75. Chained discounts multiply; they never add.","takeaway":"Successive percentages multiply. This is the same reason a 50% loss needs a 100% gain to recover.","common_mistake":"Adding 25% and 20% to get 45% and concluding the two offers are identical. Chaining 25% and 20% is equivalent to 40% off, not 45% — the second discount applies to an already smaller amount."}',
  90, 210, date('now', '-4 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('7c328ff9-a24f-416d-b174-d869a76a25c4', '{"value":200,"tolerance":0}', 'numeric');

-- The Lift That Stops Early  (level 5, mcq, day -4)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'aae15351-6895-4407-a6da-c990fa066a8e', 'The Lift That Stops Early', 'Everything in the description is true. The explanation is simply not where you are looking.', 'ea448d1a-bf8a-4137-ab6c-49775c76edb2',
  5, 'mcq', 'There is no trick wording here. Think about what would physically change the man''s behaviour on a rainy day.',
  '{"prompt":"A man lives on the 10th floor. Every morning he takes the lift down to the ground floor and goes to work. Every evening he returns, takes the lift to the 7th floor, and walks up the last three flights. On rainy days, though, he takes the lift all the way to the 10th. Why?","options":[{"id":"a","text":"The lift is out of service above the 7th floor on dry days"},{"id":"b","text":"He is short and can only reach the button for the 7th floor — unless he has an umbrella to press the 10th with"},{"id":"c","text":"He walks the last flights for exercise, but skips it when the stairwell is wet"},{"id":"d","text":"He visits a friend on the 7th floor every evening"}]}',
  '[{"text":"Ask what a rainy day gives him that a dry day does not."},{"text":"It is an object he carries, not a change in the building or his mood."},{"text":"The object extends his reach."}]',
  '{"tip":"When one detail is oddly specific — here, the rain — treat it as the key rather than as scenery.","steps":["The behaviour changes only when it rains, so the cause travels with him.","Rain means he carries an umbrella.","An umbrella is long and rigid — it can press a button out of arm''s reach.","So on dry days he presses the highest button he can reach: the 7th."],"summary":"He is too short to reach the 10th-floor button. On rainy days his umbrella gives him the extra reach.","approach":"Lateral thinking puzzles work by inviting an assumption. Here the assumption is that an adult can reach every button. List what the rain actually changes — wet ground, an umbrella, a coat — and the umbrella is the only thing that alters what he can touch.","takeaway":"Name the assumption you did not realise you were making. That is usually where the answer is hiding.","common_mistake":"Looking for a fault in the lift or a reason he chooses to walk. Both explain the walking but neither explains why rain specifically removes it."}',
  110, 180, date('now', '-4 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('aae15351-6895-4407-a6da-c990fa066a8e', '{"value":"b"}', 'exact');

-- The Shape Without Corners  (level 1, visual_mcq, day -3)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '0b494a51-1439-4a79-959e-121b8af4ed8c', 'The Shape Without Corners', 'Four shapes, one of which does not belong with the others.', '831040bd-a842-48d0-9226-3728fa915c09',
  1, 'visual_mcq', 'Look at all four shapes before deciding. Find the property three of them share.',
  '{"mode":"shapes","prompt":"Which shape is the odd one out?","options":[{"id":"a","label":"A","shape":"triangle"},{"id":"b","label":"B","shape":"square"},{"id":"c","label":"C","shape":"pentagon"},{"id":"d","label":"D","shape":"circle"}]}',
  '[{"text":"Try counting something on each shape."},{"text":"Three shapes have straight edges and corners."},{"text":"One shape has no corners at all."}]',
  '{"tip":"A good odd-one-out answer differs by category, not by degree.","steps":["Triangle: 3 straight sides, 3 corners.","Square: 4 straight sides, 4 corners.","Pentagon: 5 straight sides, 5 corners.","Circle: no sides, no corners.","Three shapes are made of straight lines; the circle is not."],"summary":"The circle is the odd one out: it is the only shape with no corners and no straight edges.","approach":"For odd-one-out puzzles, test one property at a time across every shape — number of sides, number of corners, curved or straight, symmetry — and stop at the first property that splits them three against one.","takeaway":"Test properties systematically instead of trusting the shape that merely looks unusual.","common_mistake":"Choosing the pentagon because it has the most sides. \"Most\" is not the same as \"different in kind\" — the pentagon still belongs to the straight-sided family."}',
  40, 60, date('now', '-3 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('0b494a51-1439-4a79-959e-121b8af4ed8c', '{"value":"d"}', 'exact');

-- Double It, Then Add One  (level 2, sequence, day -3)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '93ffe282-a382-4ce3-a1b6-8a113c43e89b', 'Double It, Then Add One', 'The gaps keep growing. That rules out simple addition.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  2, 'sequence', 'The rule combines two operations applied in the same order each time. Type the next number.',
  '{"input":"numeric","prompt":"What number comes next?","sequence":[2,5,11,23,null]}',
  '[{"text":"The differences are 3, 6, 12 — they double. So addition alone is not the rule."},{"text":"Try doubling each term and comparing with the next one."},{"text":"2 × 2 = 4, and the next term is 5. The rule is \"double, then add 1\"."}]',
  '{"tip":"Two-step rules of the form \"multiply by a, then add b\" cover a large share of exam sequences. Test them early.","steps":["Differences: 5 − 2 = 3, 11 − 5 = 6, 23 − 11 = 12. These double each time.","Test a multiply-then-add rule: 2 × 2 + 1 = 5 ✓","5 × 2 + 1 = 11 ✓   and   11 × 2 + 1 = 23 ✓","Apply it once more: 23 × 2 + 1 = 47"],"summary":"Each term is double the previous one plus 1, so after 23 comes 23 × 2 + 1 = 47.","approach":"When differences are not constant, check whether they follow a pattern of their own. Differences that double point to a rule containing multiplication.","takeaway":"If the differences themselves form a pattern, the rule is probably multiplicative.","common_mistake":"Adding the next doubled difference (24) to get 47 by luck, then being unable to continue. Both routes agree here, but only the rule tells you the term after that is 95."}',
  55, 100, date('now', '-3 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('93ffe282-a382-4ce3-a1b6-8a113c43e89b', '{"value":47,"tolerance":0}', 'numeric');

-- There and Back Again  (level 3, numeric, day -3)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '7af19a9c-cc4f-4c47-a844-49ade4f80814', 'There and Back Again', 'Same distance each way, two different speeds. The average is not what it looks like.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  3, 'numeric', 'Work out the total distance and the total time separately, then divide. Type the answer in km/h.',
  '{"unit":"km/h","prompt":"You drive 60 km at 30 km/h, then drive the same 60 km back at 60 km/h. What is your average speed for the whole journey, in km/h?","placeholder":"Average speed"}',
  '[{"text":"Average speed is always total distance ÷ total time. Never the average of the two speeds."},{"text":"How long does each leg take? 60 km at 30 km/h, then 60 km at 60 km/h."},{"text":"The legs take 2 hours and 1 hour. That is 120 km in 3 hours."}]',
  '{"tip":"For equal distances at speeds a and b, the average is the harmonic mean 2ab ÷ (a + b). Here 2 × 30 × 60 ÷ 90 = 40.","steps":["Outbound time: 60 ÷ 30 = 2 hours","Return time: 60 ÷ 60 = 1 hour","Total distance: 60 + 60 = 120 km","Total time: 2 + 1 = 3 hours","Average speed: 120 ÷ 3 = 40 km/h"],"summary":"The trip is 120 km in 3 hours, so the average speed is 40 km/h — not the 45 km/h you get by averaging 30 and 60.","approach":"Average speed is defined as total distance divided by total time. Averaging the speeds themselves only works when equal *time* is spent at each speed, and here equal *distance* is covered instead.","takeaway":"The slower half of a journey always dominates the average, because you spend more time in it.","common_mistake":"Averaging the speeds to get 45 km/h. The slow leg takes twice as long, so it weighs twice as heavily and drags the average below the midpoint."}',
  80, 180, date('now', '-3 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('7af19a9c-cc4f-4c47-a844-49ade4f80814', '{"value":40,"tolerance":0}', 'numeric');

-- Knights and Knaves  (level 4, mcq, day -3)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '55c46e0b-b98c-4de0-a3a6-e34aa61ca19e', 'Knights and Knaves', 'One statement, two speakers, and only one consistent reading.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  4, 'mcq', 'Test each possibility for consistency. If assuming someone is truthful leads to a contradiction, they are not.',
  '{"prompt":"On an island, knights always tell the truth and knaves always lie. You meet two islanders, A and B. A says: \"We are both knaves.\" What are A and B?","options":[{"id":"a","text":"A is a knight and B is a knave"},{"id":"b","text":"A is a knave and B is a knight"},{"id":"c","text":"Both are knaves"},{"id":"d","text":"Both are knights"}]}',
  '[{"text":"Start by supposing A is a knight, and see whether the statement can hold."},{"text":"A knight saying \"we are both knaves\" would be calling himself a knave — impossible. So A is a knave."},{"text":"A is a knave, so the statement is false. \"Both knaves\" being false means at least one is a knight — and it is not A."}]',
  '{"tip":"Nobody on the island can ever truthfully say \"I am a knave\". Spotting self-referential impossibilities resolves most of these instantly.","steps":["Suppose A is a knight. Then his statement is true, so both are knaves — including A. A knight cannot be a knave, so this is a contradiction.","Therefore A is a knave.","A knave''s statement is false, so \"we are both knaves\" is false.","For that to be false, at least one of them must be a knight. A is a knave, so B is the knight."],"summary":"A is a knave and B is a knight.","approach":"Assume one case, follow it to a contradiction, and the remaining case must hold. This is proof by elimination, and it is the whole method for knight-and-knave problems.","takeaway":"Assume, derive, contradict, eliminate. A contradiction is information, not a dead end.","common_mistake":"Answering \"both are knaves\" because A is indeed a knave. But if that were the full truth, A''s statement would be true — and knaves cannot make true statements."}',
  95, 200, date('now', '-3 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('55c46e0b-b98c-4de0-a3a6-e34aa61ca19e', '{"value":"b"}', 'exact');

-- The Handshake Count  (level 5, numeric, day -3)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '54809f05-c3e1-46ad-a008-769da67c7dd2', 'The Handshake Count', 'Work backwards from a total to the number of people in the room.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  5, 'numeric', 'Find the formula connecting people to handshakes, then solve it for the number of people.',
  '{"unit":"people","prompt":"At a meeting, every person shakes hands exactly once with every other person. There were 66 handshakes in total. How many people were at the meeting?","placeholder":"Number of people"}',
  '[{"text":"Each of n people shakes hands with n − 1 others — but that counts every handshake twice."},{"text":"So the number of handshakes is n(n − 1) ÷ 2. Set that equal to 66."},{"text":"n(n − 1) = 132. Look for two consecutive whole numbers whose product is 132."}]',
  '{"tip":"To solve n(n − 1) = k quickly, take √k and test the whole numbers either side. √132 ≈ 11.5, so check 11 and 12.","steps":["Each person shakes n − 1 hands, giving n(n − 1) handshake-ends.","Every handshake has two ends, so divide by 2: handshakes = n(n − 1) ÷ 2.","Set n(n − 1) ÷ 2 = 66, so n(n − 1) = 132.","Since 132 is close to 12², try n = 12: 12 × 11 = 132 ✓","There were 12 people."],"summary":"n(n − 1) ÷ 2 = 66 gives n(n − 1) = 132, and 12 × 11 = 132, so there were 12 people.","approach":"Count the pairs, not the people. Choosing 2 people from n gives n(n − 1) ÷ 2 pairings, and each pairing is exactly one handshake.","takeaway":"Anything that pairs people up — handshakes, matches, chords, committees of two — is counted by n(n − 1) ÷ 2.","common_mistake":"Using n² or n(n − 1) without halving. Forgetting that a handshake is shared doubles every count."}',
  120, 210, date('now', '-3 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('54809f05-c3e1-46ad-a008-769da67c7dd2', '{"value":12,"tolerance":0}', 'numeric');

-- Legs on the Farm  (level 1, numeric, day -2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '962fad2a-e8c3-47f6-81a6-e7814c28584f', 'Legs on the Farm', 'Two kinds of animal, two different leg counts.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  1, 'numeric', 'Count the legs for each kind of animal separately, then add the two totals together.',
  '{"unit":"legs","prompt":"A small farm has 4 chickens and 3 cows. How many legs are there altogether?","placeholder":"Total legs"}',
  '[{"text":"A chicken has 2 legs. A cow has 4."},{"text":"Work out the chickens'' legs and the cows'' legs as two separate numbers."},{"text":"4 chickens give 8 legs and 3 cows give 12 legs."}]',
  '{"tip":"Write the units next to each number as you go: \"8 legs\", \"12 legs\". It makes a wrong combination obvious.","steps":["Chickens: 4 × 2 = 8 legs","Cows: 3 × 4 = 12 legs","Total: 8 + 12 = 20 legs"],"summary":"4 chickens have 8 legs and 3 cows have 12 legs, making 20 legs in total.","approach":"When a total mixes different kinds of thing, handle each kind on its own and only combine at the very end. Here that means chickens first, cows second, then one addition.","takeaway":"Group by kind, multiply within each group, add across groups. This pattern scales to any mixed-total problem.","common_mistake":"Adding the animals first — 4 + 3 = 7 — and then multiplying by one leg count. That treats every animal as the same, which they are not."}',
  40, 75, date('now', '-2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('962fad2a-e8c3-47f6-81a6-e7814c28584f', '{"value":20,"tolerance":0}', 'numeric');

-- Who Sits at the Far End?  (level 2, mcq, day -2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'f153466e-e907-40c3-ae72-158c9c16deed', 'Who Sits at the Far End?', 'Five seats in a row, and four clues that between them fix everybody.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  2, 'mcq', 'Number the seats 1 to 5 from the left and place each child as the clues allow.',
  '{"prompt":"Five children sit in a row of five seats. Priya sits at the left end. Sameer sits exactly in the middle. Rohan sits directly to Sameer''s right. Tara sits directly to Priya''s right. Who sits at the right end?","options":[{"id":"a","text":"Rohan"},{"id":"b","text":"Sameer"},{"id":"c","text":"Tara"},{"id":"d","text":"Uma"}]}',
  '[{"text":"Two clues give exact seats: the left end and the middle. Fill those in first."},{"text":"Priya is seat 1 and Sameer is seat 3. Now place Tara and Rohan from their clues."},{"text":"Seats 1 to 4 are Priya, Tara, Sameer, Rohan. Only one child is left over."}]',
  '{"tip":"Before you start, list everyone who must be placed. A name that appears in no clue is a strong hint about where the question is going.","steps":["Priya is at the left end: seat 1.","Sameer is exactly in the middle of five seats: seat 3.","Rohan is directly to Sameer''s right: seat 4.","Tara is directly to Priya''s right: seat 2.","Uma is the only child unplaced, so she takes the remaining seat 5."],"summary":"The row is Priya, Tara, Sameer, Rohan, Uma — so Uma sits at the right end.","approach":"Absolute clues (\"left end\", \"exactly in the middle\") pin seats outright. Place those, then use the relative clues, and whoever has no clue at all takes the seat nobody else can.","takeaway":"In seating puzzles, the unconstrained person is placed by elimination, not by a clue.","common_mistake":"Overlooking Uma because she is never mentioned in a clue. The child with no constraints is often the answer — their position is whatever is left."}',
  60, 150, date('now', '-2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('f153466e-e907-40c3-ae72-158c9c16deed', '{"value":"d"}', 'exact');

-- Order the Five Runners  (level 3, ordering, day -2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'cd8c0bd2-adea-4891-8185-884777156509', 'Order the Five Runners', 'Four clues, five finishers. Drag them into the right finishing order.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  3, 'ordering', 'Drag the runners into order from first place at the top to last place at the bottom. Use every clue.',
  '{"clues":["Vikram finished ahead of Neha but behind Omar.","Neha finished ahead of Priya.","Priya was not last.","Riya finished last."],"items":[{"id":"neha","text":"Neha"},{"id":"priya","text":"Priya"},{"id":"omar","text":"Omar"},{"id":"riya","text":"Riya"},{"id":"vikram","text":"Vikram"}],"prompt":"Five runners finished a race. Put them in order from first to last.","top_label":"First place","bottom_label":"Last place"}',
  '[{"text":"One clue gives an exact position. Start there and work inwards."},{"text":"Riya is 5th. The first clue chains three runners together: Omar, then Vikram, then Neha."},{"text":"Omar → Vikram → Neha → Priya is a chain of four, and Riya is last."}]',
  '{"tip":"Write relationships with arrows rather than sentences. Arrows merge; sentences do not.","steps":["Riya finished last, so Riya is 5th.","Clue 1 gives Omar → Vikram → Neha.","Clue 2 extends it: Omar → Vikram → Neha → Priya.","That chain holds four runners, so they fill places 1 to 4 in that order.","Priya is 4th, which satisfies \"Priya was not last\", and Riya takes 5th."],"summary":"The finishing order is Omar, Vikram, Neha, Priya, Riya.","approach":"Turn each clue into a small chain of \"ahead of\" relationships, then join the chains where they share a name. A single chain containing everybody is a complete ordering.","takeaway":"Merge every clue into a single chain. If the chain covers everyone, the order is forced.","common_mistake":"Reading \"Vikram finished ahead of Neha but behind Omar\" as two unrelated facts. It is one chain of three, and chains are what make these puzzles solvable."}',
  85, 210, date('now', '-2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('cd8c0bd2-adea-4891-8185-884777156509', '{"order":["omar","vikram","neha","priya","riya"]}', 'exact');

-- Triangular Steps  (level 4, sequence, day -2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'ab4f905a-9f07-494d-8d2a-e7b14fd0f0f9', 'Triangular Steps', 'The gaps grow by exactly one each time. These numbers have a shape.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  4, 'sequence', 'Look at how much the sequence grows at each step, then continue the pattern.',
  '{"input":"numeric","prompt":"What number comes next?","sequence":[1,3,6,10,15,null]}',
  '[{"text":"Write the differences between neighbouring terms underneath."},{"text":"The differences are 2, 3, 4, 5 — they climb by one each time."},{"text":"The next difference is 6, so add it to 15."}]',
  '{"tip":"The nth triangular number is n(n + 1) ÷ 2. The 6th is 6 × 7 ÷ 2 = 21, which confirms the answer without extending the list.","steps":["Differences: 3 − 1 = 2, 6 − 3 = 3, 10 − 6 = 4, 15 − 10 = 5","Second differences: all 1, so the growth is steady and quadratic.","The next first difference is 5 + 1 = 6.","15 + 6 = 21"],"summary":"These are the triangular numbers. The next difference is 6, so after 15 comes 21.","approach":"When the differences are not constant, take the differences of the differences. If that second layer is constant, the sequence is quadratic and you can extend it by rebuilding the layers.","takeaway":"Constant second differences mean a quadratic rule. Two layers of subtraction reveal it.","common_mistake":"Hunting for a multiplicative rule. The ratios here (3, 2, 1.67, 1.5) are shrinking, which rules out a constant multiplier and points back to differences."}',
  85, 150, date('now', '-2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('ab4f905a-9f07-494d-8d2a-e7b14fd0f0f9', '{"value":21,"tolerance":0}', 'numeric');

-- The Three Mislabelled Boxes  (level 5, mcq, day -2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'b14dab73-e9eb-4ece-8340-416d9011482d', 'The Three Mislabelled Boxes', 'Every label is wrong, and you get exactly one look inside.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  5, 'mcq', 'The guarantee that every label is wrong is the most powerful fact you have. Use it.',
  '{"prompt":"Three closed boxes are labelled APPLES, ORANGES and MIXED. You are told that every single label is wrong. You may draw one fruit from one box without looking inside. Which box should you draw from to work out the correct contents of all three?","options":[{"id":"a","text":"The box labelled APPLES"},{"id":"b","text":"The box labelled ORANGES"},{"id":"c","text":"The box labelled MIXED"},{"id":"d","text":"Any box will do — one fruit is always enough"}]}',
  '[{"text":"Think about which box''s true contents you can be most certain of before drawing anything."},{"text":"The box labelled MIXED cannot be mixed, so it is pure apples or pure oranges — one fruit settles which."},{"text":"Once that box is known, the \"every label is wrong\" rule forces the other two."}]',
  '{"tip":"Measure a move by how much uncertainty it removes. Here one box starts with two possibilities and the others start with three.","steps":["The box labelled MIXED is not mixed, so it is all apples or all oranges.","Draw one fruit from it. Suppose it is an apple — that box is the apples box.","The box labelled APPLES is wrong and the apples box is taken, so it is not apples and not apples-only; it must be the oranges box or mixed. It cannot be apples, and oranges is still unassigned.","The box labelled ORANGES is wrong, so it is not oranges — and apples is taken — so it is mixed.","That leaves the box labelled APPLES as the oranges box. All three are determined."],"summary":"Draw from the box labelled MIXED. Since it cannot actually be mixed, one fruit tells you its true contents, and the remaining two follow by elimination.","approach":"Choose the draw that is most informative, not the one that seems most neutral. The MIXED box is special because its label eliminates an entire possibility in advance, so a single fruit resolves it completely.","takeaway":"Pick the test whose every outcome is decisive. An experiment that can leave you guessing is the wrong experiment.","common_mistake":"Drawing from the box labelled APPLES. If you pull an orange, the box could be the oranges box or the mixed box, and you have no draw left to separate them."}',
  130, 240, date('now', '-2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('b14dab73-e9eb-4ece-8340-416d9011482d', '{"value":"c"}', 'exact');

-- Tallest to Shortest  (level 1, mcq, day -1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '38e582b5-b946-4434-8d25-f4193679c171', 'Tallest to Shortest', 'Three comparisons, four people, one question.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  1, 'mcq', 'Line the people up from tallest to shortest in your head, one comparison at a time.',
  '{"prompt":"Ravi is taller than Meera. Meera is taller than Sana. Sana is taller than Kabir. Who is the shortest?","options":[{"id":"a","text":"Ravi"},{"id":"b","text":"Meera"},{"id":"c","text":"Sana"},{"id":"d","text":"Kabir"}]}',
  '[{"text":"Take the comparisons in the order they are given and build one line."},{"text":"Ravi is above Meera, Meera is above Sana, Sana is above Kabir."},{"text":"Whoever has nobody below them is the shortest."}]',
  '{"tip":"Write the chain with a single symbol facing one way. Mixing \"taller than\" and \"shorter than\" in the same list is how mistakes creep in.","steps":["Ravi > Meera","Meera > Sana, so Ravi > Meera > Sana","Sana > Kabir, so Ravi > Meera > Sana > Kabir","Kabir sits at the bottom of the chain."],"summary":"The order from tallest to shortest is Ravi, Meera, Sana, Kabir — so Kabir is the shortest.","approach":"Each statement links two people. Because the links share names, they join into a single chain, and the person at the bottom of the chain is the shortest.","takeaway":"Comparisons that share a name form a chain, and a chain gives you a full ranking.","common_mistake":"Answering Sana because she appears in two comparisons and feels central. Being mentioned often says nothing about position."}',
  40, 90, date('now', '-1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('38e582b5-b946-4434-8d25-f4193679c171', '{"value":"d"}', 'exact');

-- Turn It a Quarter Turn  (level 2, visual_mcq, day -1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '3e6379f6-edb0-48a8-9fb8-6c08ca658d00', 'Turn It a Quarter Turn', 'One pattern, rotated. Three of the four options are the wrong transformation.', '831040bd-a842-48d0-9226-3728fa915c09',
  2, 'visual_mcq', 'Picture the pattern turning a quarter turn clockwise, as if you rotated the page to the right. Then pick the match.',
  '{"grid":[[1,1,1],[1,0,0],[1,0,0]],"mode":"grid","prompt":"Which option shows the pattern rotated 90° clockwise?","options":[{"id":"a","grid":[[0,0,1],[0,0,1],[1,1,1]],"label":"A"},{"id":"b","grid":[[1,1,1],[0,0,1],[0,0,1]],"label":"B"},{"id":"c","grid":[[1,1,1],[1,0,0],[1,0,0]],"label":"C"},{"id":"d","grid":[[1,0,0],[1,0,0],[1,1,1]],"label":"D"}]}',
  '[{"text":"Track just one feature — the long bar of three squares — and ask where it ends up."},{"text":"Under a clockwise quarter turn, the left-hand column becomes the top row."},{"text":"The shape is an L. After a clockwise turn its corner points to the top-right."}]',
  '{"tip":"If you can, physically turn your head or the device a quarter turn. Spatial tasks are much easier with real motion than imagined motion.","steps":["The original is an L: a full left column and a full top row, with the corner at the top-left.","Rotating clockwise moves the left column up into the top row.","The top row swings right into the right-hand column.","The result is a full top row and a full right column, corner at the top-right — option B.","Option D is the anticlockwise turn, option A is a half turn, and option C is the original unchanged."],"summary":"Option B is the pattern turned 90° clockwise.","approach":"Rather than rotating all nine cells at once, follow a single landmark. A clockwise quarter turn always sends the left column to the top row, the top row to the right column, and so on.","takeaway":"Rotate one landmark, not the whole picture, and check the direction before you commit.","common_mistake":"Rotating anticlockwise by mistake — option D. Fix the direction before you start: clockwise means the top edge travels towards the right."}',
  65, 120, date('now', '-1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('3e6379f6-edb0-48a8-9fb8-6c08ca658d00', '{"value":"b"}', 'exact');

-- Hold the Sequence  (level 3, memory, day -1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'b9839237-03fe-4a49-88fe-2afd55e5d422', 'Hold the Sequence', 'Six digits, shown once. Then they are gone.', '66909998-be09-4783-8c48-0160f7c7f56b',
  3, 'memory', 'Press Show to reveal the digits. Study them, and when the timer runs out type them back in the same order.',
  '{"prompt":"Memorise the six digits in order, then reproduce them.","sequence":["7","2","9","4","1","8"],"input_label":"The digits, in order","display_seconds":7}',
  '[{"text":"Do not read the digits one by one. Group them into pairs or triples."},{"text":"Try reading them as two three-digit numbers rather than six separate digits."},{"text":"Say the groups out loud as you look. Hearing them lays down a second trace alongside the visual one."}]',
  '{"tip":"Attach meaning where you can. If a chunk resembles a year, a price or a familiar number, it becomes far stickier.","steps":["Split the run into 729 and 418.","Rehearse the two chunks aloud in a rhythm, which keeps them in the phonological loop.","Recall chunk one, write it, then chunk two. Never try to retrieve all six at once."],"summary":"The sequence was 7 2 9 4 1 8.","approach":"Short-term memory holds roughly four to seven separate items, but a group counts as one item. Turning six digits into two chunks — 729 and 418 — drops the load from six items to two.","takeaway":"Chunking beats raw effort. Grouping is the single most effective memory technique for sequences.","common_mistake":"Staring at the digits without rehearsing them. Passive looking fades within a couple of seconds; active repetition is what holds a sequence."}',
  75, 120, date('now', '-1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('b9839237-03fe-4a49-88fe-2afd55e5d422', '{"order":["7","2","9","4","1","8"]}', 'exact');

-- The Missing Rupee  (level 4, mcq, day -1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '05601937-0ca4-488d-b1a8-84cf5feeb4f4', 'The Missing Rupee', 'The arithmetic in the story is real. The bookkeeping is not.', 'ea448d1a-bf8a-4137-ab6c-49775c76edb2',
  4, 'mcq', 'Follow the money rather than the sentences. Work out where every rupee actually ended up.',
  '{"prompt":"Three friends pay ₹10 each for a room costing ₹30. The manager realises the room is only ₹25 and sends ₹5 back with a bellboy, who keeps ₹2 and returns ₹1 to each friend. So each friend paid ₹9, totalling ₹27, and the bellboy has ₹2 — which makes ₹29. Where is the missing rupee?","options":[{"id":"a","text":"The bellboy actually kept ₹3, not ₹2"},{"id":"b","text":"There is no missing rupee — the ₹2 should be subtracted from ₹27, not added, because it is already inside that ₹27"},{"id":"c","text":"The manager undercharged by ₹1"},{"id":"d","text":"Each friend really paid ₹9.33, and the rounding loses a rupee"}]}',
  '[{"text":"Add up where the money is now: the hotel, the bellboy and the friends'' pockets."},{"text":"The ₹27 the friends paid is made of the hotel''s ₹25 and the bellboy''s ₹2."},{"text":"Adding the ₹2 to the ₹27 counts the bellboy''s money twice."}]',
  '{"tip":"Lay out a two-column tally — money out on one side, money received on the other. The two sides must match, and a double count shows up immediately.","steps":["Start: the friends hand over ₹30.","The hotel keeps ₹25.","The bellboy keeps ₹2.","The friends get ₹3 back, ₹1 each.","25 + 2 + 3 = ₹30. Fully accounted for.","The friends'' net outlay is ₹27, which is the hotel''s ₹25 plus the bellboy''s ₹2 — so \"27 + 2\" counts the ₹2 twice."],"summary":"Nothing is missing. The ₹27 already contains the bellboy''s ₹2, so adding them together double-counts it. The honest sum is 25 + 2 + 3 = ₹30.","approach":"Account for a fixed amount of money by location, never by adding together numbers from different sides of a transaction. Every rupee is in exactly one place at any moment.","takeaway":"When a puzzle asks where money went, audit by location. Mixing payments with holdings is how the illusion is built.","common_mistake":"Accepting the question''s framing. \"₹27 plus ₹2\" is a meaningless quantity: one number is money paid out, the other is part of that same money."}',
  110, 210, date('now', '-1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('05601937-0ca4-488d-b1a8-84cf5feeb4f4', '{"value":"b"}', 'exact');

-- Two Dice, One Condition  (level 5, numeric, day -1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '1f283781-e4a5-4a28-8a12-5ee9e97095d4', 'Two Dice, One Condition', 'New information shrinks the sample space. Count what is left.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  5, 'numeric', 'List the outcomes that survive the condition, then count how many of those meet the target.',
  '{"unit":"outcomes","prompt":"Two fair six-sided dice are rolled, and you are told that at least one of them shows a 4. Among the equally likely outcomes that remain, how many give a total of 7?","placeholder":"How many outcomes"}',
  '[{"text":"Treat the two dice as distinguishable, so (4,3) and (3,4) are separate outcomes."},{"text":"First count every outcome containing at least one 4. There are 11, not 12 — (4,4) would otherwise be counted twice."},{"text":"Now go through those 11 and keep only the ones summing to 7."}]',
  '{"tip":"For two dice, sketch the 6 × 6 grid of outcomes. Shade the row and column for 4, and the overlap cell makes the double count impossible to miss.","steps":["Outcomes with a 4 on the first die: (4,1) (4,2) (4,3) (4,4) (4,5) (4,6) — six of them.","Outcomes with a 4 on the second die: (1,4) (2,4) (3,4) (4,4) (5,4) (6,4) — six more.","(4,4) appears in both lists, so the total is 6 + 6 − 1 = 11 outcomes.","Of those 11, the ones totalling 7 are (4,3) and (3,4).","So 2 outcomes qualify, and the conditional probability is 2/11."],"summary":"Two outcomes remain: (4,3) and (3,4).","approach":"Conditional probability is just restriction. Throw away every outcome the condition forbids, then count inside what is left. The original 36 outcomes drop to 11, and the question is asked only of those.","takeaway":"Conditioning means re-counting inside a smaller sample space — and watch the overlap when you combine two sets.","common_mistake":"Counting 12 outcomes by forgetting that (4,4) is one outcome, not two. This is the inclusion–exclusion correction, and it is the usual slip here."}',
  140, 240, date('now', '-1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('1f283781-e4a5-4a28-8a12-5ee9e97095d4', '{"value":2,"tolerance":0}', 'numeric');

-- Apples in Baskets  (level 1, numeric, day +0)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '26ab43e7-14e9-4a1c-a471-5aa285292235', 'Apples in Baskets', 'Share them out, then take one from each. Two steps, no tricks.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  1, 'numeric', 'Work out how many apples are in each basket first. Only then deal with the eating.',
  '{"unit":"apples","prompt":"You have 12 apples and share them equally into 4 baskets. You then eat 1 apple from each basket. How many apples are left altogether?","placeholder":"Apples remaining"}',
  '[{"text":"Start by dividing the apples between the baskets."},{"text":"12 apples into 4 baskets gives 3 apples in each."},{"text":"You eat 1 from each of the 4 baskets — so how many did you eat in total?"}]',
  '{"tip":"Finish with a check from the other direction. Counting what remains per basket, 2 × 4 = 8, confirms the subtraction.","steps":["Share the apples: 12 ÷ 4 = 3 apples per basket","You eat 1 from each of 4 baskets: 1 × 4 = 4 apples eaten","Apples left: 12 − 4 = 8","Check: each basket now holds 2, and 2 × 4 = 8 ✓"],"summary":"Each basket holds 3 apples. Eating 1 from each removes 4 apples in total, leaving 8.","approach":"Two-step word problems are easiest when you finish step one completely and write the result down before reading step two. Here step one is sharing, step two is subtracting.","takeaway":"Read \"one from each\" carefully — it always means one multiplied by the number of groups.","common_mistake":"Subtracting just 1 apple instead of 4. \"One from each basket\" means one per basket, and there are four baskets."}',
  45, 90, date('now'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('26ab43e7-14e9-4a1c-a471-5aa285292235', '{"value":8,"tolerance":0}', 'numeric');

-- The Magic Square  (level 2, grid_fill, day +0)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'bacc78b6-43e2-4b68-badc-65e826957389', 'The Magic Square', 'Every row, every column and both diagonals must add to the same total.', '814d31f9-c445-47a3-b483-04798fd2b18e',
  2, 'grid_fill', 'Tap an empty cell and type a digit. Every row, column and diagonal must add up to 15, and each number from 1 to 9 is used exactly once.',
  '{"max":9,"min":1,"grid":[[2,0,6],[9,5,0],[0,3,8]],"note":"A 0 marks a cell you need to fill.","size":3,"prompt":"Fill the three empty cells so that every row, column and diagonal adds up to 15.","target":15}',
  '[{"text":"Find a row or column that has only one cell missing. That cell is forced."},{"text":"The top row is 2, ?, 6. Since 2 + 6 = 8, the gap must be 7."},{"text":"Now the middle row 9, 5, ? and the bottom row ?, 3, 8 are each one short too."}]',
  '{"tip":"In any 3×3 magic square using 1–9, the centre is always 5 and the total is always 15. Knowing that gives you a free anchor.","steps":["Top row: 2 + ? + 6 = 15, so ? = 15 − 8 = 7","Middle row: 9 + 5 + ? = 15, so ? = 15 − 14 = 1","Bottom row: ? + 3 + 8 = 15, so ? = 15 − 11 = 4","Check the columns: 2 + 9 + 4 = 15, 7 + 5 + 3 = 15, 6 + 1 + 8 = 15 ✓","Check the diagonals: 2 + 5 + 8 = 15 and 6 + 5 + 4 = 15 ✓"],"summary":"The completed square is 2 7 6 / 9 5 1 / 4 3 8. Every line adds to 15.","approach":"Never guess in a magic square. Look for the line with exactly one empty cell — its value is fully determined by subtraction. Filling it usually leaves another such line, and the grid unzips.","takeaway":"Work where only one unknown remains. Constraint puzzles are solved by order of attack, not by cleverness.","common_mistake":"Starting with a line that has two gaps. With two unknowns a single sum has many solutions, so you end up guessing and backtracking."}',
  70, 180, date('now'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('bacc78b6-43e2-4b68-badc-65e826957389', '{"grid":[[2,7,6],[9,5,1],[4,3,8]]}', 'grid_equal');

-- Two Patterns in One  (level 3, sequence, day +0)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '3d4787fd-7c86-4842-bba5-508137a1f057', 'Two Patterns in One', 'The numbers lurch up and down. That is because you are looking at two sequences interleaved.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  3, 'sequence', 'The sequence alternates between two separate rules. Work out both, then supply the next term.',
  '{"input":"numeric","prompt":"What number comes next?","sequence":[1,4,2,8,3,null]}',
  '[{"text":"The numbers do not grow steadily, so a single rule is unlikely. Try splitting the list."},{"text":"Read only the 1st, 3rd and 5th terms: 1, 2, 3. Now read only the 2nd and 4th: 4, 8."},{"text":"You need the 6th term, which belongs to the second group — the one that doubles."}]',
  '{"tip":"Count positions explicitly before answering. Mistaking which group the gap belongs to turns a correct analysis into a wrong answer — here it would give 4 instead of 16.","steps":["Odd positions (1st, 3rd, 5th): 1, 2, 3 — counting up by 1.","Even positions (2nd, 4th): 4, 8 — doubling.","The missing term is the 6th, an even position, so it continues the doubling sequence.","8 × 2 = 16"],"summary":"Two sequences are interleaved: 1, 2, 3 in the odd positions and 4, 8, 16 in the even ones. The next term sits in an even position, so it is 16.","approach":"When a sequence oscillates instead of trending, suspect interleaving. Split it into odd-position and even-position terms and examine each as a sequence in its own right.","takeaway":"Up-and-down sequences are usually two simple sequences shuffled together. Separate them before analysing.","common_mistake":"Averaging the neighbours or looking for one rule covering all five terms. The alternating rise and fall is the signal that there are two rules, not one."}',
  80, 180, date('now'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('3d4787fd-7c86-4842-bba5-508137a1f057', '{"value":16,"tolerance":0}', 'numeric');

-- The Train Timetable  (level 4, ordering, day +0)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '048017c1-55c0-4610-811d-10d688b37294', 'The Train Timetable', 'Five departures and four clues. Drag them into the order they leave.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  4, 'ordering', 'Drag the trains into departure order, earliest at the top. Every clue must hold when you are done.',
  '{"clues":["The Deccan leaves after the Konkan but before the Vindhya.","The Satpura leaves first.","The Nilgiri leaves last.","The Konkan leaves after the Satpura."],"items":[{"id":"deccan","text":"Deccan Express"},{"id":"konkan","text":"Konkan Express"},{"id":"nilgiri","text":"Nilgiri Express"},{"id":"satpura","text":"Satpura Express"},{"id":"vindhya","text":"Vindhya Express"}],"prompt":"Five trains leave a station at different times. Put them in order from earliest to latest departure.","top_label":"Earliest departure","bottom_label":"Latest departure"}',
  '[{"text":"Two clues give exact positions. Lock those in before touching the others."},{"text":"Satpura is 1st and Nilgiri is 5th, so the remaining three fill positions 2, 3 and 4."},{"text":"The first clue chains them: Konkan, then Deccan, then Vindhya."}]',
  '{"tip":"Count the length of your chain against the number of free slots. A chain of three and exactly three gaps means there is only one way to place it.","steps":["Satpura leaves first: position 1.","Nilgiri leaves last: position 5.","That leaves positions 2, 3 and 4 for Konkan, Deccan and Vindhya.","Clue 1 gives Konkan → Deccan → Vindhya, a chain of exactly three.","Dropping the chain into 2, 3, 4 gives Konkan 2nd, Deccan 3rd, Vindhya 4th.","Clue 4 is already satisfied, since Konkan (2nd) is after Satpura (1st)."],"summary":"The departure order is Satpura, Konkan, Deccan, Vindhya, Nilgiri.","approach":"Fix the absolute positions, which reduces the problem to ordering whatever is left. Then merge the relative clues into a chain and drop that chain into the open slots.","takeaway":"Absolutes first, then chains. Check each remaining clue at the end rather than juggling all of them at once.","common_mistake":"Treating the last clue as new information. \"Konkan leaves after Satpura\" is already guaranteed once Satpura is first — a redundant clue, which is worth recognising so you do not waste effort on it."}',
  100, 240, date('now'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('048017c1-55c0-4610-811d-10d688b37294', '{"order":["satpura","konkan","deccan","vindhya","nilgiri"]}', 'exact');

-- One Question, Two Guards  (level 5, mcq, day +0)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'da552193-f0a9-4479-9b13-943ac80b4082', 'One Question, Two Guards', 'One guard lies, one tells the truth, and you do not know which. You get one question.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  5, 'mcq', 'Look for a question whose answer means the same thing no matter which guard you ask.',
  '{"prompt":"Two doors stand before you: one leads to freedom, the other to a trap. Two guards watch them. One always lies, the other always tells the truth, and you cannot tell them apart. You may ask one guard a single yes-or-no question. Which question guarantees you identify the safe door?","options":[{"id":"a","text":"\"Is this door safe?\" — and trust the answer"},{"id":"b","text":"\"Are you the truthful guard?\" — and watch which door they glance at"},{"id":"c","text":"\"Would the other guard say that this door leads to freedom?\" — then take the opposite of the answer"},{"id":"d","text":"\"Which door would you walk through?\" — and take that door"}]}',
  '[{"text":"A question about the guard''s own knowledge is useless, because you do not know whether to believe the reply."},{"text":"Try a question that routes through the other guard, so a lie gets applied an even or odd number of times predictably."},{"text":"Work through all four cases for option C: truthful guard with a safe door, truthful with a trap, liar with a safe door, liar with a trap."}]',
  '{"tip":"Judge a question by its worst case, not its best. Test it against every combination of guard and door; if any pair leaves you uncertain, the question has failed.","steps":["Ask the truthful guard about a safe door: the liar would say \"no\", and the truthful guard reports that honestly — \"no\".","Ask the truthful guard about a trap: the liar would say \"yes\", reported honestly — \"yes\".","Ask the liar about a safe door: the truthful guard would say \"yes\", and the liar misreports it — \"no\".","Ask the liar about a trap: the truthful guard would say \"no\", misreported — \"yes\".","In all four cases \"no\" means safe and \"yes\" means trap. Take the opposite of the answer."],"summary":"Ask either guard what the *other* guard would say. A \"no\" means the door is safe and a \"yes\" means it is a trap, whichever guard you happened to ask.","approach":"Build a question containing two layers of reporting. The truthful guard reports a lie accurately; the liar misreports the truth. Either way exactly one falsehood enters the chain, so the answer is reliably inverted — and that consistency is what you need.","takeaway":"Nest the question so that exactly one lie always enters the chain. A predictable inversion is as useful as the truth.","common_mistake":"Choosing \"Are you the truthful guard?\" Both guards answer \"yes\" — the truthful one honestly, the liar falsely — so the reply carries no information at all."}',
  150, 300, date('now'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('da552193-f0a9-4479-9b13-943ac80b4082', '{"value":"c"}', 'exact');

-- Count the Squares  (level 1, numeric, day +1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'ddd3cb1e-e4d4-4dc4-9fa1-8fef5861cc5b', 'Count the Squares', 'More squares are hiding in the grid than you first see.', '831040bd-a842-48d0-9226-3728fa915c09',
  1, 'numeric', 'Count every square of every size you can find in the 2×2 grid, including the big one.',
  '{"mode":"count_squares","unit":"squares","prompt":"How many squares of any size can you find in a 2×2 grid of squares?","grid_size":2,"placeholder":"How many squares"}',
  '[{"text":"Count the small squares first."},{"text":"There are 4 small ones. Now look for a bigger square."},{"text":"The whole outline is itself a square."}]',
  '{"tip":"For an n×n grid the total is 1² + 2² + … + n². For n = 2 that is 1 + 4 = 5, and for n = 3 it is 14.","steps":["Squares of side 1: there are 4.","Squares of side 2: just 1, the outer boundary.","Total: 4 + 1 = 5"],"summary":"There are 5 squares: the four small ones plus the large outer square.","approach":"Count by size rather than by position. Work out how many squares exist at each size, then add the groups. That way nothing is missed and nothing is counted twice.","takeaway":"Counting puzzles are reliable only when you count in organised groups.","common_mistake":"Answering 4 by counting only the obvious cells and forgetting that the outline is a square too."}',
  45, 90, date('now', '+1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('ddd3cb1e-e4d4-4dc4-9fa1-8fef5861cc5b', '{"value":5,"tolerance":0}', 'numeric');

-- Two Pipes, One Tank  (level 2, numeric, day +1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'da7c5da0-b2d6-4b45-afc3-4a5ee130ba9a', 'Two Pipes, One Tank', 'Each pipe alone takes a known time. Together they are faster than either.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  2, 'numeric', 'Think in terms of how much of the tank each pipe fills in one hour, not how long each takes.',
  '{"unit":"hours","prompt":"A tank fills in 6 hours through pipe A alone, and in 12 hours through pipe B alone. If both pipes are opened together, how many hours does the tank take to fill?","placeholder":"Hours to fill"}',
  '[{"text":"Work out what fraction of the tank each pipe fills in a single hour."},{"text":"Pipe A fills 1/6 of the tank per hour and pipe B fills 1/12 per hour."},{"text":"Add the two rates, then take the reciprocal to get the time."}]',
  '{"tip":"Sanity-check the direction: the combined time must always be shorter than the faster pipe acting alone. Anything longer than 6 hours here is wrong before you check the arithmetic.","steps":["Pipe A rate: 1 tank in 6 hours = 1/6 tank per hour","Pipe B rate: 1 tank in 12 hours = 1/12 tank per hour","Combined rate: 1/6 + 1/12 = 2/12 + 1/12 = 3/12 = 1/4 tank per hour","Time to fill one tank: 1 ÷ (1/4) = 4 hours","Check: in 4 hours A fills 4/6 = 2/3 and B fills 4/12 = 1/3, and 2/3 + 1/3 = 1 full tank ✓"],"summary":"Together the pipes fill 1/4 of the tank every hour, so the tank is full in 4 hours.","approach":"Never add or average the times — add the rates. Convert each duration into \"tank per hour\", sum them because the pipes work at the same moment, then invert the total rate to get a duration again.","takeaway":"Work-rate problems add rates, not durations. Convert to \"per hour\", add, then invert.","common_mistake":"Averaging the two times to get 9 hours. That is slower than pipe A on its own, which is impossible — adding a second pipe can never slow the filling down."}',
  70, 180, date('now', '+1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('da7c5da0-b2d6-4b45-afc3-4a5ee130ba9a', '{"value":4,"tolerance":0}', 'numeric');

-- Four Cards, One Rule  (level 3, mcq, day +1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'ca221595-f01e-4ae1-9077-21d868144958', 'Four Cards, One Rule', 'A famous test of logic that most people get wrong on the first try.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  3, 'mcq', 'You must test the rule, not confirm it. Choose only the cards that could prove the rule false.',
  '{"prompt":"Four cards lie on a table showing A, D, 4 and 7. Every card has a letter on one side and a number on the other. The rule claims: \"If a card has a vowel on one side, then it has an even number on the other.\" Which cards must you turn over to test the rule?","options":[{"id":"a","text":"A and 4"},{"id":"b","text":"A and 7"},{"id":"c","text":"A, 4 and 7"},{"id":"d","text":"All four cards"}]}',
  '[{"text":"The rule is only broken by a vowel paired with an odd number. Ask which cards could reveal that pairing."},{"text":"Turning the 4 cannot break the rule: whatever letter is behind it, the rule is not violated."},{"text":"Turning the 7 could break it — if a vowel is on the other side."}]',
  '{"tip":"Write the rule as \"vowel ⇒ even\", then write its only counterexample: \"vowel AND odd\". Pick exactly the cards that could complete that counterexample.","steps":["A is a vowel (P true). If the back is odd, the rule fails — so it must be checked.","D is a consonant, so the rule says nothing about it. No need to check.","4 is even (Q true). Any letter behind it leaves the rule intact, so checking it proves nothing.","7 is odd (Q false). If a vowel is behind it, the rule fails — so it must be checked.","The cards to turn are A and 7."],"summary":"Turn over A and 7. Those are the only two cards that could expose a vowel paired with an odd number.","approach":"A conditional \"if P then Q\" is disproved only by P true and Q false. So test the P cards and the not-Q cards, and ignore everything else. Here P is \"vowel\" and Q is \"even number\".","takeaway":"Test a rule by hunting for what would break it. This is the Wason selection task, and the instinct to seek confirmation is why most people miss it.","common_mistake":"Choosing A and 4, which is the most common answer. Turning the 4 seeks confirmation, and confirmation can never establish a rule — only a failed attempt at refutation can."}',
  95, 240, date('now', '+1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('ca221595-f01e-4ae1-9077-21d868144958', '{"value":"b"}', 'exact');

-- The Bat and the Ball  (level 4, numeric, day +1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '68bcdc8f-4519-4bbc-bb47-05bf561aefdf', 'The Bat and the Ball', 'The obvious answer arrives in a second, and it is wrong.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  4, 'numeric', 'Set up the relationship properly before you answer. Give the ball''s cost in rupees.',
  '{"unit":"₹","prompt":"A bat and a ball cost ₹1,100 in total. The bat costs ₹1,000 more than the ball. How much does the ball cost, in rupees?","placeholder":"Cost of the ball"}',
  '[{"text":"Call the ball''s price b. Then write the bat''s price in terms of b."},{"text":"The bat is b + 1000, and the two together make 1100."},{"text":"So b + (b + 1000) = 1100. Solve for b."}]',
  '{"tip":"Always substitute your answer back into *both* conditions. The wrong answer here satisfies the total but not the difference, and the check catches it instantly.","steps":["Let the ball cost b.","The bat costs b + 1000.","Total: b + b + 1000 = 1100","2b = 100, so b = 50","Check: ball ₹50, bat ₹1,050. Difference ₹1,000 ✓ Total ₹1,100 ✓"],"summary":"The ball costs ₹50 and the bat ₹1,050. They differ by exactly ₹1,000 and total ₹1,100.","approach":"Name the smaller quantity, express the larger in terms of it, and let the total give you one equation in one unknown. The intuitive shortcut fails because the ₹1,000 gap is a difference, not the bat''s price.","takeaway":"When an answer appears instantly, verify it against every condition. Fast intuition is good at totals and poor at differences.","common_mistake":"Answering ₹100. That gives a bat of ₹1,000 and a total of ₹1,100, but the difference is then only ₹900 — the \"₹1,000 more\" condition fails."}',
  105, 180, date('now', '+1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('68bcdc8f-4519-4bbc-bb47-05bf561aefdf', '{"value":50,"tolerance":0}', 'numeric');

-- The Hundred-Light Corridor  (level 5, numeric, day +1)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '04e0e43e-c8fa-4546-9be4-8437794d275b', 'The Hundred-Light Corridor', 'A hundred lights, a hundred passes, and a pattern you can prove.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  5, 'numeric', 'Think about how many times a single light gets toggled before you think about all hundred.',
  '{"unit":"lights","prompt":"A corridor has 100 lights, all off. On pass 1 you toggle every light. On pass 2 you toggle every 2nd light. On pass 3 every 3rd light, and so on through pass 100. After all 100 passes, how many lights are on?","placeholder":"Lights left on"}',
  '[{"text":"Light number 12 is toggled on pass 1, 2, 3, 4, 6 and 12. What are those numbers to 12?"},{"text":"A light is toggled once for each of its divisors, and it ends up on only if that count is odd."},{"text":"Divisors come in pairs, so the count is odd only for one special kind of number."}]',
  '{"tip":"Whenever an answer depends on a parity — on and off, odd and even — count the operations on a single item rather than tracking the whole system.","steps":["Light n is toggled on pass d for every d that divides n.","Divisors pair up: if d divides n then so does n/d, which normally gives an even count.","The pairing fails only when d = n/d, that is when n is a perfect square and the square root is its own partner.","So the odd-divisor numbers from 1 to 100 are exactly the perfect squares.","Those are 1, 4, 9, 16, 25, 36, 49, 64, 81, 100 — ten of them."],"summary":"Ten lights are on: the perfect squares 1, 4, 9, 16, 25, 36, 49, 64, 81 and 100.","approach":"Reduce the problem from 100 lights to one light. Light n is toggled exactly once per divisor of n, so it ends on precisely when n has an odd number of divisors — and only perfect squares do.","takeaway":"Perfect squares are the only numbers with an odd divisor count, because their square root pairs with itself.","common_mistake":"Trying to simulate all 100 passes by hand. It is slow and error-prone, and it hides the structure that makes the answer provable."}',
  160, 300, date('now', '+1 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('04e0e43e-c8fa-4546-9be4-8437794d275b', '{"value":10,"tolerance":0}', 'numeric');

-- Which One Does Not Belong?  (level 1, mcq, day +2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '612620c4-8f5a-4467-aba5-37821e91f422', 'Which One Does Not Belong?', 'Four everyday words, three of which share something.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  1, 'mcq', 'Look for a property that three of the four share.',
  '{"prompt":"Which word is the odd one out?","options":[{"id":"a","text":"Rose"},{"id":"b","text":"Jasmine"},{"id":"c","text":"Mango"},{"id":"d","text":"Lotus"}]}',
  '[{"text":"Sort them into the kind of thing each one is."},{"text":"Three of them are flowers."},{"text":"One of them is a fruit."}]',
  '{"tip":"When two answers both look defensible, prefer the one that differs by kind rather than by detail.","steps":["Rose — flower","Jasmine — flower","Lotus — flower","Mango — fruit","Three flowers and one fruit, so the fruit is the odd one."],"summary":"Mango is the odd one out: rose, jasmine and lotus are flowers, while a mango is a fruit.","approach":"Classify each item before comparing them. Odd-one-out questions are about category membership, so the first job is to name the category each item belongs to.","takeaway":"Name the category first. The odd one is the item that fails the category, not the one that merely looks unusual.","common_mistake":"Picking Lotus because it grows in water. That is a real difference, but it splits the group one against three only on habitat, while all four are still plants — the category difference is the stronger answer."}',
  40, 75, date('now', '+2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('612620c4-8f5a-4467-aba5-37821e91f422', '{"value":"c"}', 'exact');

-- Sharing the Bill  (level 2, numeric, day +2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'c2ebd349-199a-47dd-81ef-b29fab5fe446', 'Sharing the Bill', 'One person leaves early, and the rest absorb the difference.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  2, 'numeric', 'Work out each share before and after, then compare. Answer in rupees.',
  '{"unit":"₹","prompt":"Six friends agree to split a ₹1,800 bill equally. Two of them leave without paying, so the remaining four split the whole bill instead. How many extra rupees does each remaining friend pay?","placeholder":"Extra per person"}',
  '[{"text":"Work out what each of the six would have paid."},{"text":"Six ways gives ₹300 each. Now work out the share when only four pay."},{"text":"Four ways gives ₹450 each. Compare the two shares."}]',
  '{"tip":"Finish by multiplying your new share back up. If 4 × 450 did not return ₹1,800, something went wrong.","steps":["Original share: 1800 ÷ 6 = ₹300","New share: 1800 ÷ 4 = ₹450","Extra each: 450 − 300 = ₹150","Check: 4 × 450 = ₹1,800 ✓"],"summary":"The share rises from ₹300 to ₹450, so each remaining friend pays ₹150 extra.","approach":"Compute both scenarios in full and subtract at the end. Trying to reason directly about the \"extra\" invites errors, because the extra depends on both the old and the new group size.","takeaway":"For \"how much more\" questions, calculate both states completely and subtract once.","common_mistake":"Splitting the two absent shares between four people as 600 ÷ 4 = ₹150 — which happens to be right here, but only because the missing amount is exactly two original shares. Computing both totals is the method that always works."}',
  60, 150, date('now', '+2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('c2ebd349-199a-47dd-81ef-b29fab5fe446', '{"value":150,"tolerance":0}', 'numeric');

-- Facing the Right Way  (level 3, mcq, day +2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '2f151ec8-d210-46b4-8aca-b5976daecd72', 'Facing the Right Way', 'A short walk with four turns. Where do you end up pointing?', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  3, 'mcq', 'Track your facing direction after each turn. The distances do not affect which way you face.',
  '{"prompt":"You start facing north. You turn right, walk 3 km, turn right again, walk 4 km, turn left, walk 2 km, then turn left once more. Which direction are you now facing?","options":[{"id":"a","text":"North"},{"id":"b","text":"East"},{"id":"c","text":"South"},{"id":"d","text":"West"}]}',
  '[{"text":"Only the turns change your facing. Ignore every distance for this question."},{"text":"There are four turns in all: right, right, left, left."},{"text":"Two rights move you two steps clockwise; two lefts move you two steps back."}]',
  '{"tip":"Treat the compass as a cycle N → E → S → W → N. A right turn is +1 step, a left turn is −1. Here the net is +1 +1 −1 −1 = 0, so the facing is unchanged.","steps":["Start: facing north.","Turn right: facing east.","Turn right: facing south.","Turn left: facing east.","Turn left: facing north.","Four turns applied, and you are back to north."],"summary":"The two right turns are undone by the two left turns, so you finish facing north — the direction you started in.","approach":"Separate facing from position. If the question asks only which way you face, discard the distances entirely and apply the turns in order around the compass.","takeaway":"Turning is arithmetic on a four-step cycle. Only the net number of steps matters.","common_mistake":"Letting the distances pull your attention away, or losing count of the turns and stopping after three. The walk takes you somewhere new, but your facing returns to where it began."}',
  80, 180, date('now', '+2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('2f151ec8-d210-46b4-8aca-b5976daecd72', '{"value":"a"}', 'exact');

-- Squares Minus One  (level 4, sequence, day +2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  '7ec5fef4-0d04-42b6-8cc8-e82b54952444', 'Squares Minus One', 'Each term sits just below something very familiar.', '37bc3a51-5c00-4a0f-a478-bb454b9adb94',
  4, 'sequence', 'Compare each term with the nearby square numbers, then continue.',
  '{"input":"numeric","prompt":"What number comes next?","sequence":[3,8,15,24,35,null]}',
  '[{"text":"Add 1 to each term and see what you get."},{"text":"4, 9, 16, 25, 36 — these are the squares of 2, 3, 4, 5, 6."},{"text":"The next square is 7² = 49, so subtract 1."}]',
  '{"tip":"Keep a short list of recognisable sequences — squares, cubes, primes, triangular numbers, powers of 2 — and test each term against it with a small offset.","steps":["Add 1 to each term: 4, 9, 16, 25, 36","These are 2², 3², 4², 5², 6²","So the nth term is (n + 1)² − 1","The next square is 7² = 49","49 − 1 = 48"],"summary":"Each term is one less than a perfect square, so the next is 7² − 1 = 48.","approach":"When a sequence looks almost familiar, nudge every term by a small constant and check again. Adding 1 here turns the list into the squares, which is a rule you can extend indefinitely.","takeaway":"Shift a sequence by a constant to reveal a known family. The offset is part of the rule, not an obstacle.","common_mistake":"Stopping at the differences (5, 7, 9, 11) and adding 13 to reach 48. That works here, but the squares rule is what lets you jump straight to the 20th term without listing everything between."}',
  100, 200, date('now', '+2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('7ec5fef4-0d04-42b6-8cc8-e82b54952444', '{"value":48,"tolerance":0}', 'numeric');

-- The Poisoned Wine Cellar  (level 5, numeric, day +2)
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  'c39a08a5-bfc2-45cc-95a0-5c401bc90569', 'The Poisoned Wine Cellar', 'A thousand bottles, one poisoned, and only ten testers.', '90edeea4-eaba-43c3-a0b7-acdde696d65f',
  5, 'numeric', 'Think about what each tester''s outcome tells you, and how the outcomes combine.',
  '{"unit":"testers","prompt":"A cellar holds 1,000 numbered bottles, exactly one of which is poisoned. You have testers who each drink from any mixture of bottles you choose, and a day later each tester either falls ill or does not. Using one round of testing, what is the smallest number of testers that guarantees you identify the poisoned bottle?","placeholder":"Number of testers"}',
  '[{"text":"Each tester gives you one bit of information: ill or well."},{"text":"With n testers there are 2ⁿ possible patterns of outcomes, and you need at least 1,000 of them."},{"text":"Find the smallest n with 2ⁿ ≥ 1000."}]',
  '{"tip":"Whenever a puzzle offers parallel yes/no tests, reach for binary encoding. The answer is almost always ⌈log₂(possibilities)⌉.","steps":["Each tester''s result is one bit: ill (1) or well (0).","n testers therefore produce one of 2ⁿ outcome patterns.","To separate 1,000 possibilities you need 2ⁿ ≥ 1000.","2⁹ = 512, which is too few. 2¹⁰ = 1024, which is enough.","Number the bottles 0 to 999 in binary and let tester i drink from every bottle with a 1 in position i. The pattern of illnesses reads off the poisoned bottle''s number directly."],"summary":"Ten testers suffice, because 2¹⁰ = 1,024 distinct outcome patterns can label 1,000 bottles uniquely.","approach":"Count information, not bottles. Each tester contributes one binary digit, so n testers distinguish 2ⁿ cases. Assign each bottle a distinct binary number and have tester i drink from every bottle whose ith bit is 1.","takeaway":"Overlapping tests carry far more information than disjoint ones. Ten bits identify one case in a thousand.","common_mistake":"Splitting the bottles into ten groups of a hundred. That identifies the group but not the bottle, because it throws away the ability to combine testers."}',
  170, 300, date('now', '+2 day'), 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ('c39a08a5-bfc2-45cc-95a0-5c401bc90569', '{"value":10,"tolerance":0}', 'numeric');
