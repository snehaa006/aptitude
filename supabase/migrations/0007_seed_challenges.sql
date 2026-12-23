-- =============================================================================
-- 0007  released challenges (four days of history plus today, every level)
-- =============================================================================
-- Dates are relative to the day the seed runs, so a fresh database always has
-- a challenge for "today" at all five levels and some history to revisit.
-- =============================================================================

create or replace function private.seed_challenge(
  p_title        text,
  p_description  text,
  p_category     text,
  p_difficulty   int,
  p_type         text,
  p_instructions text,
  p_question     jsonb,
  p_answer       jsonb,
  p_validator    text,
  p_hints        jsonb,
  p_explanation  jsonb,
  p_points       int,
  p_seconds      int,
  p_day_offset   int,
  p_status       public.challenge_status default 'published'
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_cat uuid;
  v_id  uuid;
begin
  select id into v_cat from public.challenge_categories where slug = p_category;
  if v_cat is null then
    raise exception 'Unknown category slug: %', p_category;
  end if;

  -- Idempotent on (scheduled_date, difficulty): re-running the seed replaces
  -- that day's challenge rather than tripping the one-per-day unique index.
  select id into v_id
  from public.challenges
  where scheduled_date = (current_date + p_day_offset) and difficulty = p_difficulty;

  if v_id is null then
    insert into public.challenges (
      title, description, category_id, difficulty, challenge_type, instructions,
      question_data, hints, explanation, points, estimated_seconds,
      scheduled_date, status
    ) values (
      p_title, p_description, v_cat, p_difficulty, p_type, p_instructions,
      p_question, p_hints, p_explanation, p_points, p_seconds,
      current_date + p_day_offset, p_status
    )
    returning id into v_id;
  else
    update public.challenges set
      title = p_title, description = p_description, category_id = v_cat,
      challenge_type = p_type, instructions = p_instructions,
      question_data = p_question, hints = p_hints, explanation = p_explanation,
      points = p_points, estimated_seconds = p_seconds, status = p_status
    where id = v_id;
  end if;

  insert into private.challenge_answers (challenge_id, answer_data, validator)
  values (v_id, p_answer, p_validator)
  on conflict (challenge_id) do update
    set answer_data = excluded.answer_data,
        validator   = excluded.validator,
        updated_at  = now();

  return v_id;
end;
$$;

-- =============================================================================
-- DAY -4
-- =============================================================================

select private.seed_challenge(
  'Counting by Threes',
  'A gentle warm-up: find the rule hiding in a short run of numbers.',
  'mathematics', 1, 'sequence',
  'Work out the rule that turns each number into the next one, then type the number that belongs in the empty slot.',
  jsonb_build_object(
    'prompt', 'What number completes the sequence?',
    'sequence', jsonb_build_array(3, 6, 9, 12, null),
    'input', 'numeric'
  ),
  jsonb_build_object('value', 15, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Compare each number with the one just before it.'),
    jsonb_build_object('text', 'The gap between neighbours never changes.'),
    jsonb_build_object('text', 'The gap is 3. Add it to 12.')
  ),
  jsonb_build_object(
    'summary', 'The sequence goes up by 3 every time, so after 12 comes 15.',
    'approach', 'With any run of numbers, first subtract each term from the next. If those differences are all the same, you have an arithmetic sequence and you can simply keep adding.',
    'steps', jsonb_build_array(
      '6 − 3 = 3', '9 − 6 = 3', '12 − 9 = 3',
      'Every difference is 3, so the rule is "add 3".',
      '12 + 3 = 15'
    ),
    'common_mistake', 'Jumping to multiplication because the numbers are all in the 3 times table. The rule here is repeated addition, not doubling or tripling.',
    'tip', 'Always write the differences underneath the numbers. A constant difference means add; a constant ratio means multiply.',
    'takeaway', 'Checking differences first is the fastest way into almost any number sequence.'
  ),
  40, 60, -4
);

select private.seed_challenge(
  'The Shopkeeper''s Change',
  'Two operations, one answer. Keep track of the order.',
  'mathematics', 2, 'numeric',
  'Read the problem, work it through, and type the amount of change in rupees. Digits only.',
  jsonb_build_object(
    'prompt', 'A notebook costs ₹45. You buy 3 notebooks and hand over a ₹200 note. How much change should you get back?',
    'unit', '₹',
    'placeholder', 'Amount in rupees'
  ),
  jsonb_build_object('value', 65, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Work out the total cost before you think about the change.'),
    jsonb_build_object('text', 'Three notebooks at ₹45 each — multiply first.'),
    jsonb_build_object('text', 'The total is ₹135. Now subtract that from ₹200.')
  ),
  jsonb_build_object(
    'summary', 'Three notebooks cost ₹135, so the change from ₹200 is ₹65.',
    'approach', 'Multi-step money problems are safest when you name each quantity as you find it, rather than trying to hold the whole calculation in your head at once.',
    'steps', jsonb_build_array(
      'Cost of one notebook: ₹45',
      'Cost of three: 45 × 3 = ₹135',
      'Change: 200 − 135 = ₹65'
    ),
    'common_mistake', 'Subtracting before multiplying — working out 200 − 45 = 155 and then dividing. The order of operations follows the story: you pay for all three, then get change.',
    'tip', 'Sanity-check the size of your answer. ₹135 is a bit under ₹150, so the change should be a bit over ₹50. ₹65 fits.',
    'takeaway', 'Name each intermediate value. It turns a multi-step problem into a short list of single steps.'
  ),
  50, 90, -4
);

select private.seed_challenge(
  'Four Friends, One Queue',
  'Four people, four positions, and just enough clues to pin them all down.',
  'logic', 3, 'mcq',
  'Use every clue. Each clue removes possibilities until only one arrangement survives.',
  jsonb_build_object(
    'prompt', 'Four friends stand in a queue. Asha is directly ahead of Bhavna. Chetan is behind Bhavna but is not last. Deep is last. Who is first in the queue?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'Asha'),
      jsonb_build_object('id', 'b', 'text', 'Bhavna'),
      jsonb_build_object('id', 'c', 'text', 'Chetan'),
      jsonb_build_object('id', 'd', 'text', 'Deep')
    )
  ),
  jsonb_build_object('value', 'a'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Start with the clue that fixes somebody absolutely. One of them has a definite position.'),
    jsonb_build_object('text', 'Deep is 4th. Chetan is behind Bhavna but not last, so which single seat is left for Chetan?'),
    jsonb_build_object('text', 'Chetan must be 3rd. That leaves seats 1 and 2 for Asha and Bhavna, and Asha is directly ahead.')
  ),
  jsonb_build_object(
    'summary', 'The queue is Asha, Bhavna, Chetan, Deep — so Asha is first.',
    'approach', 'Arrangement puzzles crack open at the most restrictive clue. Place the certainties first, then let the relative clues fill the gaps.',
    'steps', jsonb_build_array(
      'Deep is last, so Deep takes position 4.',
      'Chetan is behind Bhavna but not last. Position 4 is taken, so Chetan is 3rd.',
      'Bhavna must therefore be ahead of position 3, and Asha is directly ahead of Bhavna.',
      'The only fit is Asha 1st, Bhavna 2nd.',
      'Final order: Asha, Bhavna, Chetan, Deep.'
    ),
    'common_mistake', 'Reading "Chetan is behind Bhavna" as "directly behind". It only means further back, which is why the "not last" clue is needed to pin Chetan down.',
    'tip', 'Sketch four empty boxes and pencil names in. Seeing the gaps is far easier than imagining them.',
    'takeaway', 'Absolute clues before relative ones. "Deep is last" is worth more than "Chetan is behind Bhavna".'
  ),
  70, 150, -4
);

select private.seed_challenge(
  'The Discounted Discount',
  'Two shops, two offers, and a percentage trap most people walk straight into.',
  'mathematics', 4, 'numeric',
  'Work out both final prices, then type the difference in rupees.',
  jsonb_build_object(
    'prompt', 'A jacket is listed at ₹4,000. One shop takes 25% off, then a further 20% off the reduced price. A rival shop offers a flat 45% off the ₹4,000. How many rupees cheaper is the better deal?',
    'unit', '₹',
    'placeholder', 'Difference in rupees'
  ),
  jsonb_build_object('value', 200, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Successive discounts do not add up. Apply them one after the other.'),
    jsonb_build_object('text', 'After 25% off, the price is ₹3,000. Now take 20% off that figure, not off ₹4,000.'),
    jsonb_build_object('text', 'The first shop lands at ₹2,400 and the rival at ₹2,200. Subtract.')
  ),
  jsonb_build_object(
    'summary', 'The first shop charges ₹2,400 and the rival ₹2,200, so the rival is ₹200 cheaper.',
    'approach', 'Treat each percentage as a multiplier. Taking 25% off means keeping 75%, so multiply by 0.75. Chained discounts multiply; they never add.',
    'steps', jsonb_build_array(
      'First shop, step one: 4000 × 0.75 = ₹3,000',
      'First shop, step two: 3000 × 0.80 = ₹2,400',
      'Rival shop: 4000 × 0.55 = ₹2,200',
      'Difference: 2400 − 2200 = ₹200'
    ),
    'common_mistake', 'Adding 25% and 20% to get 45% and concluding the two offers are identical. Chaining 25% and 20% is equivalent to 40% off, not 45% — the second discount applies to an already smaller amount.',
    'tip', 'Convert every percentage to the fraction you keep: 25% off → ×0.75, 20% off → ×0.80. Then it is pure multiplication, and 0.75 × 0.80 = 0.60 tells you the combined effect at a glance.',
    'takeaway', 'Successive percentages multiply. This is the same reason a 50% loss needs a 100% gain to recover.'
  ),
  90, 210, -4
);

select private.seed_challenge(
  'The Lift That Stops Early',
  'Everything in the description is true. The explanation is simply not where you are looking.',
  'creative', 5, 'mcq',
  'There is no trick wording here. Think about what would physically change the man''s behaviour on a rainy day.',
  jsonb_build_object(
    'prompt', 'A man lives on the 10th floor. Every morning he takes the lift down to the ground floor and goes to work. Every evening he returns, takes the lift to the 7th floor, and walks up the last three flights. On rainy days, though, he takes the lift all the way to the 10th. Why?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'The lift is out of service above the 7th floor on dry days'),
      jsonb_build_object('id', 'b', 'text', 'He is short and can only reach the button for the 7th floor — unless he has an umbrella to press the 10th with'),
      jsonb_build_object('id', 'c', 'text', 'He walks the last flights for exercise, but skips it when the stairwell is wet'),
      jsonb_build_object('id', 'd', 'text', 'He visits a friend on the 7th floor every evening')
    )
  ),
  jsonb_build_object('value', 'b'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Ask what a rainy day gives him that a dry day does not.'),
    jsonb_build_object('text', 'It is an object he carries, not a change in the building or his mood.'),
    jsonb_build_object('text', 'The object extends his reach.')
  ),
  jsonb_build_object(
    'summary', 'He is too short to reach the 10th-floor button. On rainy days his umbrella gives him the extra reach.',
    'approach', 'Lateral thinking puzzles work by inviting an assumption. Here the assumption is that an adult can reach every button. List what the rain actually changes — wet ground, an umbrella, a coat — and the umbrella is the only thing that alters what he can touch.',
    'steps', jsonb_build_array(
      'The behaviour changes only when it rains, so the cause travels with him.',
      'Rain means he carries an umbrella.',
      'An umbrella is long and rigid — it can press a button out of arm''s reach.',
      'So on dry days he presses the highest button he can reach: the 7th.'
    ),
    'common_mistake', 'Looking for a fault in the lift or a reason he chooses to walk. Both explain the walking but neither explains why rain specifically removes it.',
    'tip', 'When one detail is oddly specific — here, the rain — treat it as the key rather than as scenery.',
    'takeaway', 'Name the assumption you did not realise you were making. That is usually where the answer is hiding.'
  ),
  110, 180, -4
);

-- =============================================================================
-- DAY -3
-- =============================================================================

select private.seed_challenge(
  'The Shape Without Corners',
  'Four shapes, one of which does not belong with the others.',
  'visual', 1, 'visual_mcq',
  'Look at all four shapes before deciding. Find the property three of them share.',
  jsonb_build_object(
    'mode', 'shapes',
    'prompt', 'Which shape is the odd one out?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'shape', 'triangle', 'label', 'A'),
      jsonb_build_object('id', 'b', 'shape', 'square',   'label', 'B'),
      jsonb_build_object('id', 'c', 'shape', 'pentagon', 'label', 'C'),
      jsonb_build_object('id', 'd', 'shape', 'circle',   'label', 'D')
    )
  ),
  jsonb_build_object('value', 'd'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Try counting something on each shape.'),
    jsonb_build_object('text', 'Three shapes have straight edges and corners.'),
    jsonb_build_object('text', 'One shape has no corners at all.')
  ),
  jsonb_build_object(
    'summary', 'The circle is the odd one out: it is the only shape with no corners and no straight edges.',
    'approach', 'For odd-one-out puzzles, test one property at a time across every shape — number of sides, number of corners, curved or straight, symmetry — and stop at the first property that splits them three against one.',
    'steps', jsonb_build_array(
      'Triangle: 3 straight sides, 3 corners.',
      'Square: 4 straight sides, 4 corners.',
      'Pentagon: 5 straight sides, 5 corners.',
      'Circle: no sides, no corners.',
      'Three shapes are made of straight lines; the circle is not.'
    ),
    'common_mistake', 'Choosing the pentagon because it has the most sides. "Most" is not the same as "different in kind" — the pentagon still belongs to the straight-sided family.',
    'tip', 'A good odd-one-out answer differs by category, not by degree.',
    'takeaway', 'Test properties systematically instead of trusting the shape that merely looks unusual.'
  ),
  40, 60, -3
);

select private.seed_challenge(
  'Double It, Then Add One',
  'The gaps keep growing. That rules out simple addition.',
  'mathematics', 2, 'sequence',
  'The rule combines two operations applied in the same order each time. Type the next number.',
  jsonb_build_object(
    'prompt', 'What number comes next?',
    'sequence', jsonb_build_array(2, 5, 11, 23, null),
    'input', 'numeric'
  ),
  jsonb_build_object('value', 47, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'The differences are 3, 6, 12 — they double. So addition alone is not the rule.'),
    jsonb_build_object('text', 'Try doubling each term and comparing with the next one.'),
    jsonb_build_object('text', '2 × 2 = 4, and the next term is 5. The rule is "double, then add 1".')
  ),
  jsonb_build_object(
    'summary', 'Each term is double the previous one plus 1, so after 23 comes 23 × 2 + 1 = 47.',
    'approach', 'When differences are not constant, check whether they follow a pattern of their own. Differences that double point to a rule containing multiplication.',
    'steps', jsonb_build_array(
      'Differences: 5 − 2 = 3, 11 − 5 = 6, 23 − 11 = 12. These double each time.',
      'Test a multiply-then-add rule: 2 × 2 + 1 = 5 ✓',
      '5 × 2 + 1 = 11 ✓   and   11 × 2 + 1 = 23 ✓',
      'Apply it once more: 23 × 2 + 1 = 47'
    ),
    'common_mistake', 'Adding the next doubled difference (24) to get 47 by luck, then being unable to continue. Both routes agree here, but only the rule tells you the term after that is 95.',
    'tip', 'Two-step rules of the form "multiply by a, then add b" cover a large share of exam sequences. Test them early.',
    'takeaway', 'If the differences themselves form a pattern, the rule is probably multiplicative.'
  ),
  55, 100, -3
);

select private.seed_challenge(
  'There and Back Again',
  'Same distance each way, two different speeds. The average is not what it looks like.',
  'mathematics', 3, 'numeric',
  'Work out the total distance and the total time separately, then divide. Type the answer in km/h.',
  jsonb_build_object(
    'prompt', 'You drive 60 km at 30 km/h, then drive the same 60 km back at 60 km/h. What is your average speed for the whole journey, in km/h?',
    'unit', 'km/h',
    'placeholder', 'Average speed'
  ),
  jsonb_build_object('value', 40, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Average speed is always total distance ÷ total time. Never the average of the two speeds.'),
    jsonb_build_object('text', 'How long does each leg take? 60 km at 30 km/h, then 60 km at 60 km/h.'),
    jsonb_build_object('text', 'The legs take 2 hours and 1 hour. That is 120 km in 3 hours.')
  ),
  jsonb_build_object(
    'summary', 'The trip is 120 km in 3 hours, so the average speed is 40 km/h — not the 45 km/h you get by averaging 30 and 60.',
    'approach', 'Average speed is defined as total distance divided by total time. Averaging the speeds themselves only works when equal *time* is spent at each speed, and here equal *distance* is covered instead.',
    'steps', jsonb_build_array(
      'Outbound time: 60 ÷ 30 = 2 hours',
      'Return time: 60 ÷ 60 = 1 hour',
      'Total distance: 60 + 60 = 120 km',
      'Total time: 2 + 1 = 3 hours',
      'Average speed: 120 ÷ 3 = 40 km/h'
    ),
    'common_mistake', 'Averaging the speeds to get 45 km/h. The slow leg takes twice as long, so it weighs twice as heavily and drags the average below the midpoint.',
    'tip', 'For equal distances at speeds a and b, the average is the harmonic mean 2ab ÷ (a + b). Here 2 × 30 × 60 ÷ 90 = 40.',
    'takeaway', 'The slower half of a journey always dominates the average, because you spend more time in it.'
  ),
  80, 180, -3
);

select private.seed_challenge(
  'Knights and Knaves',
  'One statement, two speakers, and only one consistent reading.',
  'logic', 4, 'mcq',
  'Test each possibility for consistency. If assuming someone is truthful leads to a contradiction, they are not.',
  jsonb_build_object(
    'prompt', 'On an island, knights always tell the truth and knaves always lie. You meet two islanders, A and B. A says: "We are both knaves." What are A and B?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'A is a knight and B is a knave'),
      jsonb_build_object('id', 'b', 'text', 'A is a knave and B is a knight'),
      jsonb_build_object('id', 'c', 'text', 'Both are knaves'),
      jsonb_build_object('id', 'd', 'text', 'Both are knights')
    )
  ),
  jsonb_build_object('value', 'b'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Start by supposing A is a knight, and see whether the statement can hold.'),
    jsonb_build_object('text', 'A knight saying "we are both knaves" would be calling himself a knave — impossible. So A is a knave.'),
    jsonb_build_object('text', 'A is a knave, so the statement is false. "Both knaves" being false means at least one is a knight — and it is not A.')
  ),
  jsonb_build_object(
    'summary', 'A is a knave and B is a knight.',
    'approach', 'Assume one case, follow it to a contradiction, and the remaining case must hold. This is proof by elimination, and it is the whole method for knight-and-knave problems.',
    'steps', jsonb_build_array(
      'Suppose A is a knight. Then his statement is true, so both are knaves — including A. A knight cannot be a knave, so this is a contradiction.',
      'Therefore A is a knave.',
      'A knave''s statement is false, so "we are both knaves" is false.',
      'For that to be false, at least one of them must be a knight. A is a knave, so B is the knight.'
    ),
    'common_mistake', 'Answering "both are knaves" because A is indeed a knave. But if that were the full truth, A''s statement would be true — and knaves cannot make true statements.',
    'tip', 'Nobody on the island can ever truthfully say "I am a knave". Spotting self-referential impossibilities resolves most of these instantly.',
    'takeaway', 'Assume, derive, contradict, eliminate. A contradiction is information, not a dead end.'
  ),
  95, 200, -3
);

select private.seed_challenge(
  'The Handshake Count',
  'Work backwards from a total to the number of people in the room.',
  'mathematics', 5, 'numeric',
  'Find the formula connecting people to handshakes, then solve it for the number of people.',
  jsonb_build_object(
    'prompt', 'At a meeting, every person shakes hands exactly once with every other person. There were 66 handshakes in total. How many people were at the meeting?',
    'unit', 'people',
    'placeholder', 'Number of people'
  ),
  jsonb_build_object('value', 12, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Each of n people shakes hands with n − 1 others — but that counts every handshake twice.'),
    jsonb_build_object('text', 'So the number of handshakes is n(n − 1) ÷ 2. Set that equal to 66.'),
    jsonb_build_object('text', 'n(n − 1) = 132. Look for two consecutive whole numbers whose product is 132.')
  ),
  jsonb_build_object(
    'summary', 'n(n − 1) ÷ 2 = 66 gives n(n − 1) = 132, and 12 × 11 = 132, so there were 12 people.',
    'approach', 'Count the pairs, not the people. Choosing 2 people from n gives n(n − 1) ÷ 2 pairings, and each pairing is exactly one handshake.',
    'steps', jsonb_build_array(
      'Each person shakes n − 1 hands, giving n(n − 1) handshake-ends.',
      'Every handshake has two ends, so divide by 2: handshakes = n(n − 1) ÷ 2.',
      'Set n(n − 1) ÷ 2 = 66, so n(n − 1) = 132.',
      'Since 132 is close to 12², try n = 12: 12 × 11 = 132 ✓',
      'There were 12 people.'
    ),
    'common_mistake', 'Using n² or n(n − 1) without halving. Forgetting that a handshake is shared doubles every count.',
    'tip', 'To solve n(n − 1) = k quickly, take √k and test the whole numbers either side. √132 ≈ 11.5, so check 11 and 12.',
    'takeaway', 'Anything that pairs people up — handshakes, matches, chords, committees of two — is counted by n(n − 1) ÷ 2.'
  ),
  120, 210, -3
);

-- =============================================================================
-- DAY -2
-- =============================================================================

select private.seed_challenge(
  'Legs on the Farm',
  'Two kinds of animal, two different leg counts.',
  'mathematics', 1, 'numeric',
  'Count the legs for each kind of animal separately, then add the two totals together.',
  jsonb_build_object(
    'prompt', 'A small farm has 4 chickens and 3 cows. How many legs are there altogether?',
    'unit', 'legs',
    'placeholder', 'Total legs'
  ),
  jsonb_build_object('value', 20, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'A chicken has 2 legs. A cow has 4.'),
    jsonb_build_object('text', 'Work out the chickens'' legs and the cows'' legs as two separate numbers.'),
    jsonb_build_object('text', '4 chickens give 8 legs and 3 cows give 12 legs.')
  ),
  jsonb_build_object(
    'summary', '4 chickens have 8 legs and 3 cows have 12 legs, making 20 legs in total.',
    'approach', 'When a total mixes different kinds of thing, handle each kind on its own and only combine at the very end. Here that means chickens first, cows second, then one addition.',
    'steps', jsonb_build_array(
      'Chickens: 4 × 2 = 8 legs',
      'Cows: 3 × 4 = 12 legs',
      'Total: 8 + 12 = 20 legs'
    ),
    'common_mistake', 'Adding the animals first — 4 + 3 = 7 — and then multiplying by one leg count. That treats every animal as the same, which they are not.',
    'tip', 'Write the units next to each number as you go: "8 legs", "12 legs". It makes a wrong combination obvious.',
    'takeaway', 'Group by kind, multiply within each group, add across groups. This pattern scales to any mixed-total problem.'
  ),
  40, 75, -2
);

select private.seed_challenge(
  'Who Sits at the Far End?',
  'Five seats in a row, and four clues that between them fix everybody.',
  'logic', 2, 'mcq',
  'Number the seats 1 to 5 from the left and place each child as the clues allow.',
  jsonb_build_object(
    'prompt', 'Five children sit in a row of five seats. Priya sits at the left end. Sameer sits exactly in the middle. Rohan sits directly to Sameer''s right. Tara sits directly to Priya''s right. Who sits at the right end?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'Rohan'),
      jsonb_build_object('id', 'b', 'text', 'Sameer'),
      jsonb_build_object('id', 'c', 'text', 'Tara'),
      jsonb_build_object('id', 'd', 'text', 'Uma')
    )
  ),
  jsonb_build_object('value', 'd'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Two clues give exact seats: the left end and the middle. Fill those in first.'),
    jsonb_build_object('text', 'Priya is seat 1 and Sameer is seat 3. Now place Tara and Rohan from their clues.'),
    jsonb_build_object('text', 'Seats 1 to 4 are Priya, Tara, Sameer, Rohan. Only one child is left over.')
  ),
  jsonb_build_object(
    'summary', 'The row is Priya, Tara, Sameer, Rohan, Uma — so Uma sits at the right end.',
    'approach', 'Absolute clues ("left end", "exactly in the middle") pin seats outright. Place those, then use the relative clues, and whoever has no clue at all takes the seat nobody else can.',
    'steps', jsonb_build_array(
      'Priya is at the left end: seat 1.',
      'Sameer is exactly in the middle of five seats: seat 3.',
      'Rohan is directly to Sameer''s right: seat 4.',
      'Tara is directly to Priya''s right: seat 2.',
      'Uma is the only child unplaced, so she takes the remaining seat 5.'
    ),
    'common_mistake', 'Overlooking Uma because she is never mentioned in a clue. The child with no constraints is often the answer — their position is whatever is left.',
    'tip', 'Before you start, list everyone who must be placed. A name that appears in no clue is a strong hint about where the question is going.',
    'takeaway', 'In seating puzzles, the unconstrained person is placed by elimination, not by a clue.'
  ),
  60, 150, -2
);

select private.seed_challenge(
  'Order the Five Runners',
  'Four clues, five finishers. Drag them into the right finishing order.',
  'logic', 3, 'ordering',
  'Drag the runners into order from first place at the top to last place at the bottom. Use every clue.',
  jsonb_build_object(
    'prompt', 'Five runners finished a race. Put them in order from first to last.',
    'clues', jsonb_build_array(
      'Vikram finished ahead of Neha but behind Omar.',
      'Neha finished ahead of Priya.',
      'Priya was not last.',
      'Riya finished last.'
    ),
    'items', jsonb_build_array(
      jsonb_build_object('id', 'neha',   'text', 'Neha'),
      jsonb_build_object('id', 'priya',  'text', 'Priya'),
      jsonb_build_object('id', 'omar',   'text', 'Omar'),
      jsonb_build_object('id', 'riya',   'text', 'Riya'),
      jsonb_build_object('id', 'vikram', 'text', 'Vikram')
    ),
    'top_label', 'First place',
    'bottom_label', 'Last place'
  ),
  jsonb_build_object('order', jsonb_build_array('omar', 'vikram', 'neha', 'priya', 'riya')), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'One clue gives an exact position. Start there and work inwards.'),
    jsonb_build_object('text', 'Riya is 5th. The first clue chains three runners together: Omar, then Vikram, then Neha.'),
    jsonb_build_object('text', 'Omar → Vikram → Neha → Priya is a chain of four, and Riya is last.')
  ),
  jsonb_build_object(
    'summary', 'The finishing order is Omar, Vikram, Neha, Priya, Riya.',
    'approach', 'Turn each clue into a small chain of "ahead of" relationships, then join the chains where they share a name. A single chain containing everybody is a complete ordering.',
    'steps', jsonb_build_array(
      'Riya finished last, so Riya is 5th.',
      'Clue 1 gives Omar → Vikram → Neha.',
      'Clue 2 extends it: Omar → Vikram → Neha → Priya.',
      'That chain holds four runners, so they fill places 1 to 4 in that order.',
      'Priya is 4th, which satisfies "Priya was not last", and Riya takes 5th.'
    ),
    'common_mistake', 'Reading "Vikram finished ahead of Neha but behind Omar" as two unrelated facts. It is one chain of three, and chains are what make these puzzles solvable.',
    'tip', 'Write relationships with arrows rather than sentences. Arrows merge; sentences do not.',
    'takeaway', 'Merge every clue into a single chain. If the chain covers everyone, the order is forced.'
  ),
  85, 210, -2
);

select private.seed_challenge(
  'Triangular Steps',
  'The gaps grow by exactly one each time. These numbers have a shape.',
  'mathematics', 4, 'sequence',
  'Look at how much the sequence grows at each step, then continue the pattern.',
  jsonb_build_object(
    'prompt', 'What number comes next?',
    'sequence', jsonb_build_array(1, 3, 6, 10, 15, null),
    'input', 'numeric'
  ),
  jsonb_build_object('value', 21, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Write the differences between neighbouring terms underneath.'),
    jsonb_build_object('text', 'The differences are 2, 3, 4, 5 — they climb by one each time.'),
    jsonb_build_object('text', 'The next difference is 6, so add it to 15.')
  ),
  jsonb_build_object(
    'summary', 'These are the triangular numbers. The next difference is 6, so after 15 comes 21.',
    'approach', 'When the differences are not constant, take the differences of the differences. If that second layer is constant, the sequence is quadratic and you can extend it by rebuilding the layers.',
    'steps', jsonb_build_array(
      'Differences: 3 − 1 = 2, 6 − 3 = 3, 10 − 6 = 4, 15 − 10 = 5',
      'Second differences: all 1, so the growth is steady and quadratic.',
      'The next first difference is 5 + 1 = 6.',
      '15 + 6 = 21'
    ),
    'common_mistake', 'Hunting for a multiplicative rule. The ratios here (3, 2, 1.67, 1.5) are shrinking, which rules out a constant multiplier and points back to differences.',
    'tip', 'The nth triangular number is n(n + 1) ÷ 2. The 6th is 6 × 7 ÷ 2 = 21, which confirms the answer without extending the list.',
    'takeaway', 'Constant second differences mean a quadratic rule. Two layers of subtraction reveal it.'
  ),
  85, 150, -2
);

select private.seed_challenge(
  'The Three Mislabelled Boxes',
  'Every label is wrong, and you get exactly one look inside.',
  'logic', 5, 'mcq',
  'The guarantee that every label is wrong is the most powerful fact you have. Use it.',
  jsonb_build_object(
    'prompt', 'Three closed boxes are labelled APPLES, ORANGES and MIXED. You are told that every single label is wrong. You may draw one fruit from one box without looking inside. Which box should you draw from to work out the correct contents of all three?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'The box labelled APPLES'),
      jsonb_build_object('id', 'b', 'text', 'The box labelled ORANGES'),
      jsonb_build_object('id', 'c', 'text', 'The box labelled MIXED'),
      jsonb_build_object('id', 'd', 'text', 'Any box will do — one fruit is always enough')
    )
  ),
  jsonb_build_object('value', 'c'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Think about which box''s true contents you can be most certain of before drawing anything.'),
    jsonb_build_object('text', 'The box labelled MIXED cannot be mixed, so it is pure apples or pure oranges — one fruit settles which.'),
    jsonb_build_object('text', 'Once that box is known, the "every label is wrong" rule forces the other two.')
  ),
  jsonb_build_object(
    'summary', 'Draw from the box labelled MIXED. Since it cannot actually be mixed, one fruit tells you its true contents, and the remaining two follow by elimination.',
    'approach', 'Choose the draw that is most informative, not the one that seems most neutral. The MIXED box is special because its label eliminates an entire possibility in advance, so a single fruit resolves it completely.',
    'steps', jsonb_build_array(
      'The box labelled MIXED is not mixed, so it is all apples or all oranges.',
      'Draw one fruit from it. Suppose it is an apple — that box is the apples box.',
      'The box labelled APPLES is wrong and the apples box is taken, so it is not apples and not apples-only; it must be the oranges box or mixed. It cannot be apples, and oranges is still unassigned.',
      'The box labelled ORANGES is wrong, so it is not oranges — and apples is taken — so it is mixed.',
      'That leaves the box labelled APPLES as the oranges box. All three are determined.'
    ),
    'common_mistake', 'Drawing from the box labelled APPLES. If you pull an orange, the box could be the oranges box or the mixed box, and you have no draw left to separate them.',
    'tip', 'Measure a move by how much uncertainty it removes. Here one box starts with two possibilities and the others start with three.',
    'takeaway', 'Pick the test whose every outcome is decisive. An experiment that can leave you guessing is the wrong experiment.'
  ),
  130, 240, -2
);

-- =============================================================================
-- DAY -1
-- =============================================================================

select private.seed_challenge(
  'Tallest to Shortest',
  'Three comparisons, four people, one question.',
  'logic', 1, 'mcq',
  'Line the people up from tallest to shortest in your head, one comparison at a time.',
  jsonb_build_object(
    'prompt', 'Ravi is taller than Meera. Meera is taller than Sana. Sana is taller than Kabir. Who is the shortest?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'Ravi'),
      jsonb_build_object('id', 'b', 'text', 'Meera'),
      jsonb_build_object('id', 'c', 'text', 'Sana'),
      jsonb_build_object('id', 'd', 'text', 'Kabir')
    )
  ),
  jsonb_build_object('value', 'd'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Take the comparisons in the order they are given and build one line.'),
    jsonb_build_object('text', 'Ravi is above Meera, Meera is above Sana, Sana is above Kabir.'),
    jsonb_build_object('text', 'Whoever has nobody below them is the shortest.')
  ),
  jsonb_build_object(
    'summary', 'The order from tallest to shortest is Ravi, Meera, Sana, Kabir — so Kabir is the shortest.',
    'approach', 'Each statement links two people. Because the links share names, they join into a single chain, and the person at the bottom of the chain is the shortest.',
    'steps', jsonb_build_array(
      'Ravi > Meera',
      'Meera > Sana, so Ravi > Meera > Sana',
      'Sana > Kabir, so Ravi > Meera > Sana > Kabir',
      'Kabir sits at the bottom of the chain.'
    ),
    'common_mistake', 'Answering Sana because she appears in two comparisons and feels central. Being mentioned often says nothing about position.',
    'tip', 'Write the chain with a single symbol facing one way. Mixing "taller than" and "shorter than" in the same list is how mistakes creep in.',
    'takeaway', 'Comparisons that share a name form a chain, and a chain gives you a full ranking.'
  ),
  40, 90, -1
);

select private.seed_challenge(
  'Turn It a Quarter Turn',
  'One pattern, rotated. Three of the four options are the wrong transformation.',
  'visual', 2, 'visual_mcq',
  'Picture the pattern turning a quarter turn clockwise, as if you rotated the page to the right. Then pick the match.',
  jsonb_build_object(
    'mode', 'grid',
    'prompt', 'Which option shows the pattern rotated 90° clockwise?',
    'grid', jsonb_build_array(
      jsonb_build_array(1, 1, 1),
      jsonb_build_array(1, 0, 0),
      jsonb_build_array(1, 0, 0)
    ),
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'label', 'A', 'grid', jsonb_build_array(
        jsonb_build_array(0, 0, 1), jsonb_build_array(0, 0, 1), jsonb_build_array(1, 1, 1))),
      jsonb_build_object('id', 'b', 'label', 'B', 'grid', jsonb_build_array(
        jsonb_build_array(1, 1, 1), jsonb_build_array(0, 0, 1), jsonb_build_array(0, 0, 1))),
      jsonb_build_object('id', 'c', 'label', 'C', 'grid', jsonb_build_array(
        jsonb_build_array(1, 1, 1), jsonb_build_array(1, 0, 0), jsonb_build_array(1, 0, 0))),
      jsonb_build_object('id', 'd', 'label', 'D', 'grid', jsonb_build_array(
        jsonb_build_array(1, 0, 0), jsonb_build_array(1, 0, 0), jsonb_build_array(1, 1, 1)))
    )
  ),
  jsonb_build_object('value', 'b'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Track just one feature — the long bar of three squares — and ask where it ends up.'),
    jsonb_build_object('text', 'Under a clockwise quarter turn, the left-hand column becomes the top row.'),
    jsonb_build_object('text', 'The shape is an L. After a clockwise turn its corner points to the top-right.')
  ),
  jsonb_build_object(
    'summary', 'Option B is the pattern turned 90° clockwise.',
    'approach', 'Rather than rotating all nine cells at once, follow a single landmark. A clockwise quarter turn always sends the left column to the top row, the top row to the right column, and so on.',
    'steps', jsonb_build_array(
      'The original is an L: a full left column and a full top row, with the corner at the top-left.',
      'Rotating clockwise moves the left column up into the top row.',
      'The top row swings right into the right-hand column.',
      'The result is a full top row and a full right column, corner at the top-right — option B.',
      'Option D is the anticlockwise turn, option A is a half turn, and option C is the original unchanged.'
    ),
    'common_mistake', 'Rotating anticlockwise by mistake — option D. Fix the direction before you start: clockwise means the top edge travels towards the right.',
    'tip', 'If you can, physically turn your head or the device a quarter turn. Spatial tasks are much easier with real motion than imagined motion.',
    'takeaway', 'Rotate one landmark, not the whole picture, and check the direction before you commit.'
  ),
  65, 120, -1
);

select private.seed_challenge(
  'Hold the Sequence',
  'Six digits, shown once. Then they are gone.',
  'memory', 3, 'memory',
  'Press Show to reveal the digits. Study them, and when the timer runs out type them back in the same order.',
  jsonb_build_object(
    'prompt', 'Memorise the six digits in order, then reproduce them.',
    'sequence', jsonb_build_array('7', '2', '9', '4', '1', '8'),
    'display_seconds', 7,
    'input_label', 'The digits, in order'
  ),
  jsonb_build_object('order', jsonb_build_array('7', '2', '9', '4', '1', '8')), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Do not read the digits one by one. Group them into pairs or triples.'),
    jsonb_build_object('text', 'Try reading them as two three-digit numbers rather than six separate digits.'),
    jsonb_build_object('text', 'Say the groups out loud as you look. Hearing them lays down a second trace alongside the visual one.')
  ),
  jsonb_build_object(
    'summary', 'The sequence was 7 2 9 4 1 8.',
    'approach', 'Short-term memory holds roughly four to seven separate items, but a group counts as one item. Turning six digits into two chunks — 729 and 418 — drops the load from six items to two.',
    'steps', jsonb_build_array(
      'Split the run into 729 and 418.',
      'Rehearse the two chunks aloud in a rhythm, which keeps them in the phonological loop.',
      'Recall chunk one, write it, then chunk two. Never try to retrieve all six at once.'
    ),
    'common_mistake', 'Staring at the digits without rehearsing them. Passive looking fades within a couple of seconds; active repetition is what holds a sequence.',
    'tip', 'Attach meaning where you can. If a chunk resembles a year, a price or a familiar number, it becomes far stickier.',
    'takeaway', 'Chunking beats raw effort. Grouping is the single most effective memory technique for sequences.'
  ),
  75, 120, -1
);

select private.seed_challenge(
  'The Missing Rupee',
  'The arithmetic in the story is real. The bookkeeping is not.',
  'creative', 4, 'mcq',
  'Follow the money rather than the sentences. Work out where every rupee actually ended up.',
  jsonb_build_object(
    'prompt', 'Three friends pay ₹10 each for a room costing ₹30. The manager realises the room is only ₹25 and sends ₹5 back with a bellboy, who keeps ₹2 and returns ₹1 to each friend. So each friend paid ₹9, totalling ₹27, and the bellboy has ₹2 — which makes ₹29. Where is the missing rupee?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'The bellboy actually kept ₹3, not ₹2'),
      jsonb_build_object('id', 'b', 'text', 'There is no missing rupee — the ₹2 should be subtracted from ₹27, not added, because it is already inside that ₹27'),
      jsonb_build_object('id', 'c', 'text', 'The manager undercharged by ₹1'),
      jsonb_build_object('id', 'd', 'text', 'Each friend really paid ₹9.33, and the rounding loses a rupee')
    )
  ),
  jsonb_build_object('value', 'b'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Add up where the money is now: the hotel, the bellboy and the friends'' pockets.'),
    jsonb_build_object('text', 'The ₹27 the friends paid is made of the hotel''s ₹25 and the bellboy''s ₹2.'),
    jsonb_build_object('text', 'Adding the ₹2 to the ₹27 counts the bellboy''s money twice.')
  ),
  jsonb_build_object(
    'summary', 'Nothing is missing. The ₹27 already contains the bellboy''s ₹2, so adding them together double-counts it. The honest sum is 25 + 2 + 3 = ₹30.',
    'approach', 'Account for a fixed amount of money by location, never by adding together numbers from different sides of a transaction. Every rupee is in exactly one place at any moment.',
    'steps', jsonb_build_array(
      'Start: the friends hand over ₹30.',
      'The hotel keeps ₹25.',
      'The bellboy keeps ₹2.',
      'The friends get ₹3 back, ₹1 each.',
      '25 + 2 + 3 = ₹30. Fully accounted for.',
      'The friends'' net outlay is ₹27, which is the hotel''s ₹25 plus the bellboy''s ₹2 — so "27 + 2" counts the ₹2 twice.'
    ),
    'common_mistake', 'Accepting the question''s framing. "₹27 plus ₹2" is a meaningless quantity: one number is money paid out, the other is part of that same money.',
    'tip', 'Lay out a two-column tally — money out on one side, money received on the other. The two sides must match, and a double count shows up immediately.',
    'takeaway', 'When a puzzle asks where money went, audit by location. Mixing payments with holdings is how the illusion is built.'
  ),
  110, 210, -1
);

select private.seed_challenge(
  'Two Dice, One Condition',
  'New information shrinks the sample space. Count what is left.',
  'mathematics', 5, 'numeric',
  'List the outcomes that survive the condition, then count how many of those meet the target.',
  jsonb_build_object(
    'prompt', 'Two fair six-sided dice are rolled, and you are told that at least one of them shows a 4. Among the equally likely outcomes that remain, how many give a total of 7?',
    'unit', 'outcomes',
    'placeholder', 'How many outcomes'
  ),
  jsonb_build_object('value', 2, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Treat the two dice as distinguishable, so (4,3) and (3,4) are separate outcomes.'),
    jsonb_build_object('text', 'First count every outcome containing at least one 4. There are 11, not 12 — (4,4) would otherwise be counted twice.'),
    jsonb_build_object('text', 'Now go through those 11 and keep only the ones summing to 7.')
  ),
  jsonb_build_object(
    'summary', 'Two outcomes remain: (4,3) and (3,4).',
    'approach', 'Conditional probability is just restriction. Throw away every outcome the condition forbids, then count inside what is left. The original 36 outcomes drop to 11, and the question is asked only of those.',
    'steps', jsonb_build_array(
      'Outcomes with a 4 on the first die: (4,1) (4,2) (4,3) (4,4) (4,5) (4,6) — six of them.',
      'Outcomes with a 4 on the second die: (1,4) (2,4) (3,4) (4,4) (5,4) (6,4) — six more.',
      '(4,4) appears in both lists, so the total is 6 + 6 − 1 = 11 outcomes.',
      'Of those 11, the ones totalling 7 are (4,3) and (3,4).',
      'So 2 outcomes qualify, and the conditional probability is 2/11.'
    ),
    'common_mistake', 'Counting 12 outcomes by forgetting that (4,4) is one outcome, not two. This is the inclusion–exclusion correction, and it is the usual slip here.',
    'tip', 'For two dice, sketch the 6 × 6 grid of outcomes. Shade the row and column for 4, and the overlap cell makes the double count impossible to miss.',
    'takeaway', 'Conditioning means re-counting inside a smaller sample space — and watch the overlap when you combine two sets.'
  ),
  140, 240, -1
);

-- =============================================================================
-- DAY 0 — today, one challenge at every level
-- =============================================================================

select private.seed_challenge(
  'Apples in Baskets',
  'Share them out, then take one from each. Two steps, no tricks.',
  'mathematics', 1, 'numeric',
  'Work out how many apples are in each basket first. Only then deal with the eating.',
  jsonb_build_object(
    'prompt', 'You have 12 apples and share them equally into 4 baskets. You then eat 1 apple from each basket. How many apples are left altogether?',
    'unit', 'apples',
    'placeholder', 'Apples remaining'
  ),
  jsonb_build_object('value', 8, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Start by dividing the apples between the baskets.'),
    jsonb_build_object('text', '12 apples into 4 baskets gives 3 apples in each.'),
    jsonb_build_object('text', 'You eat 1 from each of the 4 baskets — so how many did you eat in total?')
  ),
  jsonb_build_object(
    'summary', 'Each basket holds 3 apples. Eating 1 from each removes 4 apples in total, leaving 8.',
    'approach', 'Two-step word problems are easiest when you finish step one completely and write the result down before reading step two. Here step one is sharing, step two is subtracting.',
    'steps', jsonb_build_array(
      'Share the apples: 12 ÷ 4 = 3 apples per basket',
      'You eat 1 from each of 4 baskets: 1 × 4 = 4 apples eaten',
      'Apples left: 12 − 4 = 8',
      'Check: each basket now holds 2, and 2 × 4 = 8 ✓'
    ),
    'common_mistake', 'Subtracting just 1 apple instead of 4. "One from each basket" means one per basket, and there are four baskets.',
    'tip', 'Finish with a check from the other direction. Counting what remains per basket, 2 × 4 = 8, confirms the subtraction.',
    'takeaway', 'Read "one from each" carefully — it always means one multiplied by the number of groups.'
  ),
  45, 90, 0
);

select private.seed_challenge(
  'The Magic Square',
  'Every row, every column and both diagonals must add to the same total.',
  'numbers', 2, 'grid_fill',
  'Tap an empty cell and type a digit. Every row, column and diagonal must add up to 15, and each number from 1 to 9 is used exactly once.',
  jsonb_build_object(
    'prompt', 'Fill the three empty cells so that every row, column and diagonal adds up to 15.',
    'size', 3,
    'grid', jsonb_build_array(
      jsonb_build_array(2, 0, 6),
      jsonb_build_array(9, 5, 0),
      jsonb_build_array(0, 3, 8)
    ),
    'target', 15,
    'min', 1,
    'max', 9,
    'note', 'A 0 marks a cell you need to fill.'
  ),
  jsonb_build_object('grid', jsonb_build_array(
    jsonb_build_array(2, 7, 6),
    jsonb_build_array(9, 5, 1),
    jsonb_build_array(4, 3, 8)
  )), 'grid_equal',
  jsonb_build_array(
    jsonb_build_object('text', 'Find a row or column that has only one cell missing. That cell is forced.'),
    jsonb_build_object('text', 'The top row is 2, ?, 6. Since 2 + 6 = 8, the gap must be 7.'),
    jsonb_build_object('text', 'Now the middle row 9, 5, ? and the bottom row ?, 3, 8 are each one short too.')
  ),
  jsonb_build_object(
    'summary', 'The completed square is 2 7 6 / 9 5 1 / 4 3 8. Every line adds to 15.',
    'approach', 'Never guess in a magic square. Look for the line with exactly one empty cell — its value is fully determined by subtraction. Filling it usually leaves another such line, and the grid unzips.',
    'steps', jsonb_build_array(
      'Top row: 2 + ? + 6 = 15, so ? = 15 − 8 = 7',
      'Middle row: 9 + 5 + ? = 15, so ? = 15 − 14 = 1',
      'Bottom row: ? + 3 + 8 = 15, so ? = 15 − 11 = 4',
      'Check the columns: 2 + 9 + 4 = 15, 7 + 5 + 3 = 15, 6 + 1 + 8 = 15 ✓',
      'Check the diagonals: 2 + 5 + 8 = 15 and 6 + 5 + 4 = 15 ✓'
    ),
    'common_mistake', 'Starting with a line that has two gaps. With two unknowns a single sum has many solutions, so you end up guessing and backtracking.',
    'tip', 'In any 3×3 magic square using 1–9, the centre is always 5 and the total is always 15. Knowing that gives you a free anchor.',
    'takeaway', 'Work where only one unknown remains. Constraint puzzles are solved by order of attack, not by cleverness.'
  ),
  70, 180, 0
);

select private.seed_challenge(
  'Two Patterns in One',
  'The numbers lurch up and down. That is because you are looking at two sequences interleaved.',
  'mathematics', 3, 'sequence',
  'The sequence alternates between two separate rules. Work out both, then supply the next term.',
  jsonb_build_object(
    'prompt', 'What number comes next?',
    'sequence', jsonb_build_array(1, 4, 2, 8, 3, null),
    'input', 'numeric'
  ),
  jsonb_build_object('value', 16, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'The numbers do not grow steadily, so a single rule is unlikely. Try splitting the list.'),
    jsonb_build_object('text', 'Read only the 1st, 3rd and 5th terms: 1, 2, 3. Now read only the 2nd and 4th: 4, 8.'),
    jsonb_build_object('text', 'You need the 6th term, which belongs to the second group — the one that doubles.')
  ),
  jsonb_build_object(
    'summary', 'Two sequences are interleaved: 1, 2, 3 in the odd positions and 4, 8, 16 in the even ones. The next term sits in an even position, so it is 16.',
    'approach', 'When a sequence oscillates instead of trending, suspect interleaving. Split it into odd-position and even-position terms and examine each as a sequence in its own right.',
    'steps', jsonb_build_array(
      'Odd positions (1st, 3rd, 5th): 1, 2, 3 — counting up by 1.',
      'Even positions (2nd, 4th): 4, 8 — doubling.',
      'The missing term is the 6th, an even position, so it continues the doubling sequence.',
      '8 × 2 = 16'
    ),
    'common_mistake', 'Averaging the neighbours or looking for one rule covering all five terms. The alternating rise and fall is the signal that there are two rules, not one.',
    'tip', 'Count positions explicitly before answering. Mistaking which group the gap belongs to turns a correct analysis into a wrong answer — here it would give 4 instead of 16.',
    'takeaway', 'Up-and-down sequences are usually two simple sequences shuffled together. Separate them before analysing.'
  ),
  80, 180, 0
);

select private.seed_challenge(
  'The Train Timetable',
  'Five departures and four clues. Drag them into the order they leave.',
  'logic', 4, 'ordering',
  'Drag the trains into departure order, earliest at the top. Every clue must hold when you are done.',
  jsonb_build_object(
    'prompt', 'Five trains leave a station at different times. Put them in order from earliest to latest departure.',
    'clues', jsonb_build_array(
      'The Deccan leaves after the Konkan but before the Vindhya.',
      'The Satpura leaves first.',
      'The Nilgiri leaves last.',
      'The Konkan leaves after the Satpura.'
    ),
    'items', jsonb_build_array(
      jsonb_build_object('id', 'deccan',  'text', 'Deccan Express'),
      jsonb_build_object('id', 'konkan',  'text', 'Konkan Express'),
      jsonb_build_object('id', 'nilgiri', 'text', 'Nilgiri Express'),
      jsonb_build_object('id', 'satpura', 'text', 'Satpura Express'),
      jsonb_build_object('id', 'vindhya', 'text', 'Vindhya Express')
    ),
    'top_label', 'Earliest departure',
    'bottom_label', 'Latest departure'
  ),
  jsonb_build_object('order', jsonb_build_array('satpura', 'konkan', 'deccan', 'vindhya', 'nilgiri')), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Two clues give exact positions. Lock those in before touching the others.'),
    jsonb_build_object('text', 'Satpura is 1st and Nilgiri is 5th, so the remaining three fill positions 2, 3 and 4.'),
    jsonb_build_object('text', 'The first clue chains them: Konkan, then Deccan, then Vindhya.')
  ),
  jsonb_build_object(
    'summary', 'The departure order is Satpura, Konkan, Deccan, Vindhya, Nilgiri.',
    'approach', 'Fix the absolute positions, which reduces the problem to ordering whatever is left. Then merge the relative clues into a chain and drop that chain into the open slots.',
    'steps', jsonb_build_array(
      'Satpura leaves first: position 1.',
      'Nilgiri leaves last: position 5.',
      'That leaves positions 2, 3 and 4 for Konkan, Deccan and Vindhya.',
      'Clue 1 gives Konkan → Deccan → Vindhya, a chain of exactly three.',
      'Dropping the chain into 2, 3, 4 gives Konkan 2nd, Deccan 3rd, Vindhya 4th.',
      'Clue 4 is already satisfied, since Konkan (2nd) is after Satpura (1st).'
    ),
    'common_mistake', 'Treating the last clue as new information. "Konkan leaves after Satpura" is already guaranteed once Satpura is first — a redundant clue, which is worth recognising so you do not waste effort on it.',
    'tip', 'Count the length of your chain against the number of free slots. A chain of three and exactly three gaps means there is only one way to place it.',
    'takeaway', 'Absolutes first, then chains. Check each remaining clue at the end rather than juggling all of them at once.'
  ),
  100, 240, 0
);

select private.seed_challenge(
  'One Question, Two Guards',
  'One guard lies, one tells the truth, and you do not know which. You get one question.',
  'logic', 5, 'mcq',
  'Look for a question whose answer means the same thing no matter which guard you ask.',
  jsonb_build_object(
    'prompt', 'Two doors stand before you: one leads to freedom, the other to a trap. Two guards watch them. One always lies, the other always tells the truth, and you cannot tell them apart. You may ask one guard a single yes-or-no question. Which question guarantees you identify the safe door?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', '"Is this door safe?" — and trust the answer'),
      jsonb_build_object('id', 'b', 'text', '"Are you the truthful guard?" — and watch which door they glance at'),
      jsonb_build_object('id', 'c', 'text', '"Would the other guard say that this door leads to freedom?" — then take the opposite of the answer'),
      jsonb_build_object('id', 'd', 'text', '"Which door would you walk through?" — and take that door')
    )
  ),
  jsonb_build_object('value', 'c'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'A question about the guard''s own knowledge is useless, because you do not know whether to believe the reply.'),
    jsonb_build_object('text', 'Try a question that routes through the other guard, so a lie gets applied an even or odd number of times predictably.'),
    jsonb_build_object('text', 'Work through all four cases for option C: truthful guard with a safe door, truthful with a trap, liar with a safe door, liar with a trap.')
  ),
  jsonb_build_object(
    'summary', 'Ask either guard what the *other* guard would say. A "no" means the door is safe and a "yes" means it is a trap, whichever guard you happened to ask.',
    'approach', 'Build a question containing two layers of reporting. The truthful guard reports a lie accurately; the liar misreports the truth. Either way exactly one falsehood enters the chain, so the answer is reliably inverted — and that consistency is what you need.',
    'steps', jsonb_build_array(
      'Ask the truthful guard about a safe door: the liar would say "no", and the truthful guard reports that honestly — "no".',
      'Ask the truthful guard about a trap: the liar would say "yes", reported honestly — "yes".',
      'Ask the liar about a safe door: the truthful guard would say "yes", and the liar misreports it — "no".',
      'Ask the liar about a trap: the truthful guard would say "no", misreported — "yes".',
      'In all four cases "no" means safe and "yes" means trap. Take the opposite of the answer.'
    ),
    'common_mistake', 'Choosing "Are you the truthful guard?" Both guards answer "yes" — the truthful one honestly, the liar falsely — so the reply carries no information at all.',
    'tip', 'Judge a question by its worst case, not its best. Test it against every combination of guard and door; if any pair leaves you uncertain, the question has failed.',
    'takeaway', 'Nest the question so that exactly one lie always enters the chain. A predictable inversion is as useful as the truth.'
  ),
  150, 300, 0
);
