-- =============================================================================
-- 0008  upcoming challenges (tomorrow and the day after, every level)
-- =============================================================================
-- These rows are 'published' but carry future scheduled_dates, so the RLS
-- policy on public.challenges hides them until the date arrives in the user's
-- own timezone. Seeding them is also how the "no peeking at tomorrow" rule
-- gets tested.
-- =============================================================================

-- ----------------------------------- DAY +1 ---------------------------------

select private.seed_challenge(
  'Count the Squares',
  'More squares are hiding in the grid than you first see.',
  'visual', 1, 'numeric',
  'Count every square of every size you can find in the 2×2 grid, including the big one.',
  jsonb_build_object(
    'mode', 'count_squares',
    'prompt', 'How many squares of any size can you find in a 2×2 grid of squares?',
    'grid_size', 2,
    'unit', 'squares',
    'placeholder', 'How many squares'
  ),
  jsonb_build_object('value', 5, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Count the small squares first.'),
    jsonb_build_object('text', 'There are 4 small ones. Now look for a bigger square.'),
    jsonb_build_object('text', 'The whole outline is itself a square.')
  ),
  jsonb_build_object(
    'summary', 'There are 5 squares: the four small ones plus the large outer square.',
    'approach', 'Count by size rather than by position. Work out how many squares exist at each size, then add the groups. That way nothing is missed and nothing is counted twice.',
    'steps', jsonb_build_array(
      'Squares of side 1: there are 4.',
      'Squares of side 2: just 1, the outer boundary.',
      'Total: 4 + 1 = 5'
    ),
    'common_mistake', 'Answering 4 by counting only the obvious cells and forgetting that the outline is a square too.',
    'tip', 'For an n×n grid the total is 1² + 2² + … + n². For n = 2 that is 1 + 4 = 5, and for n = 3 it is 14.',
    'takeaway', 'Counting puzzles are reliable only when you count in organised groups.'
  ),
  45, 90, 1
);

select private.seed_challenge(
  'Two Pipes, One Tank',
  'Each pipe alone takes a known time. Together they are faster than either.',
  'mathematics', 2, 'numeric',
  'Think in terms of how much of the tank each pipe fills in one hour, not how long each takes.',
  jsonb_build_object(
    'prompt', 'A tank fills in 6 hours through pipe A alone, and in 12 hours through pipe B alone. If both pipes are opened together, how many hours does the tank take to fill?',
    'unit', 'hours',
    'placeholder', 'Hours to fill'
  ),
  jsonb_build_object('value', 4, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Work out what fraction of the tank each pipe fills in a single hour.'),
    jsonb_build_object('text', 'Pipe A fills 1/6 of the tank per hour and pipe B fills 1/12 per hour.'),
    jsonb_build_object('text', 'Add the two rates, then take the reciprocal to get the time.')
  ),
  jsonb_build_object(
    'summary', 'Together the pipes fill 1/4 of the tank every hour, so the tank is full in 4 hours.',
    'approach', 'Never add or average the times — add the rates. Convert each duration into "tank per hour", sum them because the pipes work at the same moment, then invert the total rate to get a duration again.',
    'steps', jsonb_build_array(
      'Pipe A rate: 1 tank in 6 hours = 1/6 tank per hour',
      'Pipe B rate: 1 tank in 12 hours = 1/12 tank per hour',
      'Combined rate: 1/6 + 1/12 = 2/12 + 1/12 = 3/12 = 1/4 tank per hour',
      'Time to fill one tank: 1 ÷ (1/4) = 4 hours',
      'Check: in 4 hours A fills 4/6 = 2/3 and B fills 4/12 = 1/3, and 2/3 + 1/3 = 1 full tank ✓'
    ),
    'common_mistake', 'Averaging the two times to get 9 hours. That is slower than pipe A on its own, which is impossible — adding a second pipe can never slow the filling down.',
    'tip', 'Sanity-check the direction: the combined time must always be shorter than the faster pipe acting alone. Anything longer than 6 hours here is wrong before you check the arithmetic.',
    'takeaway', 'Work-rate problems add rates, not durations. Convert to "per hour", add, then invert.'
  ),
  70, 180, 1
);


select private.seed_challenge(
  'Four Cards, One Rule',
  'A famous test of logic that most people get wrong on the first try.',
  'logic', 3, 'mcq',
  'You must test the rule, not confirm it. Choose only the cards that could prove the rule false.',
  jsonb_build_object(
    'prompt', 'Four cards lie on a table showing A, D, 4 and 7. Every card has a letter on one side and a number on the other. The rule claims: "If a card has a vowel on one side, then it has an even number on the other." Which cards must you turn over to test the rule?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'A and 4'),
      jsonb_build_object('id', 'b', 'text', 'A and 7'),
      jsonb_build_object('id', 'c', 'text', 'A, 4 and 7'),
      jsonb_build_object('id', 'd', 'text', 'All four cards')
    )
  ),
  jsonb_build_object('value', 'b'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'The rule is only broken by a vowel paired with an odd number. Ask which cards could reveal that pairing.'),
    jsonb_build_object('text', 'Turning the 4 cannot break the rule: whatever letter is behind it, the rule is not violated.'),
    jsonb_build_object('text', 'Turning the 7 could break it — if a vowel is on the other side.')
  ),
  jsonb_build_object(
    'summary', 'Turn over A and 7. Those are the only two cards that could expose a vowel paired with an odd number.',
    'approach', 'A conditional "if P then Q" is disproved only by P true and Q false. So test the P cards and the not-Q cards, and ignore everything else. Here P is "vowel" and Q is "even number".',
    'steps', jsonb_build_array(
      'A is a vowel (P true). If the back is odd, the rule fails — so it must be checked.',
      'D is a consonant, so the rule says nothing about it. No need to check.',
      '4 is even (Q true). Any letter behind it leaves the rule intact, so checking it proves nothing.',
      '7 is odd (Q false). If a vowel is behind it, the rule fails — so it must be checked.',
      'The cards to turn are A and 7.'
    ),
    'common_mistake', 'Choosing A and 4, which is the most common answer. Turning the 4 seeks confirmation, and confirmation can never establish a rule — only a failed attempt at refutation can.',
    'tip', 'Write the rule as "vowel ⇒ even", then write its only counterexample: "vowel AND odd". Pick exactly the cards that could complete that counterexample.',
    'takeaway', 'Test a rule by hunting for what would break it. This is the Wason selection task, and the instinct to seek confirmation is why most people miss it.'
  ),
  95, 240, 1
);

select private.seed_challenge(
  'The Bat and the Ball',
  'The obvious answer arrives in a second, and it is wrong.',
  'mathematics', 4, 'numeric',
  'Set up the relationship properly before you answer. Give the ball''s cost in rupees.',
  jsonb_build_object(
    'prompt', 'A bat and a ball cost ₹1,100 in total. The bat costs ₹1,000 more than the ball. How much does the ball cost, in rupees?',
    'unit', '₹',
    'placeholder', 'Cost of the ball'
  ),
  jsonb_build_object('value', 50, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Call the ball''s price b. Then write the bat''s price in terms of b.'),
    jsonb_build_object('text', 'The bat is b + 1000, and the two together make 1100.'),
    jsonb_build_object('text', 'So b + (b + 1000) = 1100. Solve for b.')
  ),
  jsonb_build_object(
    'summary', 'The ball costs ₹50 and the bat ₹1,050. They differ by exactly ₹1,000 and total ₹1,100.',
    'approach', 'Name the smaller quantity, express the larger in terms of it, and let the total give you one equation in one unknown. The intuitive shortcut fails because the ₹1,000 gap is a difference, not the bat''s price.',
    'steps', jsonb_build_array(
      'Let the ball cost b.',
      'The bat costs b + 1000.',
      'Total: b + b + 1000 = 1100',
      '2b = 100, so b = 50',
      'Check: ball ₹50, bat ₹1,050. Difference ₹1,000 ✓ Total ₹1,100 ✓'
    ),
    'common_mistake', 'Answering ₹100. That gives a bat of ₹1,000 and a total of ₹1,100, but the difference is then only ₹900 — the "₹1,000 more" condition fails.',
    'tip', 'Always substitute your answer back into *both* conditions. The wrong answer here satisfies the total but not the difference, and the check catches it instantly.',
    'takeaway', 'When an answer appears instantly, verify it against every condition. Fast intuition is good at totals and poor at differences.'
  ),
  105, 180, 1
);

select private.seed_challenge(
  'The Hundred-Light Corridor',
  'A hundred lights, a hundred passes, and a pattern you can prove.',
  'mathematics', 5, 'numeric',
  'Think about how many times a single light gets toggled before you think about all hundred.',
  jsonb_build_object(
    'prompt', 'A corridor has 100 lights, all off. On pass 1 you toggle every light. On pass 2 you toggle every 2nd light. On pass 3 every 3rd light, and so on through pass 100. After all 100 passes, how many lights are on?',
    'unit', 'lights',
    'placeholder', 'Lights left on'
  ),
  jsonb_build_object('value', 10, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Light number 12 is toggled on pass 1, 2, 3, 4, 6 and 12. What are those numbers to 12?'),
    jsonb_build_object('text', 'A light is toggled once for each of its divisors, and it ends up on only if that count is odd.'),
    jsonb_build_object('text', 'Divisors come in pairs, so the count is odd only for one special kind of number.')
  ),
  jsonb_build_object(
    'summary', 'Ten lights are on: the perfect squares 1, 4, 9, 16, 25, 36, 49, 64, 81 and 100.',
    'approach', 'Reduce the problem from 100 lights to one light. Light n is toggled exactly once per divisor of n, so it ends on precisely when n has an odd number of divisors — and only perfect squares do.',
    'steps', jsonb_build_array(
      'Light n is toggled on pass d for every d that divides n.',
      'Divisors pair up: if d divides n then so does n/d, which normally gives an even count.',
      'The pairing fails only when d = n/d, that is when n is a perfect square and the square root is its own partner.',
      'So the odd-divisor numbers from 1 to 100 are exactly the perfect squares.',
      'Those are 1, 4, 9, 16, 25, 36, 49, 64, 81, 100 — ten of them.'
    ),
    'common_mistake', 'Trying to simulate all 100 passes by hand. It is slow and error-prone, and it hides the structure that makes the answer provable.',
    'tip', 'Whenever an answer depends on a parity — on and off, odd and even — count the operations on a single item rather than tracking the whole system.',
    'takeaway', 'Perfect squares are the only numbers with an odd divisor count, because their square root pairs with itself.'
  ),
  160, 300, 1
);

-- ----------------------------------- DAY +2 ---------------------------------

select private.seed_challenge(
  'Which One Does Not Belong?',
  'Four everyday words, three of which share something.',
  'logic', 1, 'mcq',
  'Look for a property that three of the four share.',
  jsonb_build_object(
    'prompt', 'Which word is the odd one out?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'Rose'),
      jsonb_build_object('id', 'b', 'text', 'Jasmine'),
      jsonb_build_object('id', 'c', 'text', 'Mango'),
      jsonb_build_object('id', 'd', 'text', 'Lotus')
    )
  ),
  jsonb_build_object('value', 'c'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Sort them into the kind of thing each one is.'),
    jsonb_build_object('text', 'Three of them are flowers.'),
    jsonb_build_object('text', 'One of them is a fruit.')
  ),
  jsonb_build_object(
    'summary', 'Mango is the odd one out: rose, jasmine and lotus are flowers, while a mango is a fruit.',
    'approach', 'Classify each item before comparing them. Odd-one-out questions are about category membership, so the first job is to name the category each item belongs to.',
    'steps', jsonb_build_array(
      'Rose — flower', 'Jasmine — flower', 'Lotus — flower', 'Mango — fruit',
      'Three flowers and one fruit, so the fruit is the odd one.'
    ),
    'common_mistake', 'Picking Lotus because it grows in water. That is a real difference, but it splits the group one against three only on habitat, while all four are still plants — the category difference is the stronger answer.',
    'tip', 'When two answers both look defensible, prefer the one that differs by kind rather than by detail.',
    'takeaway', 'Name the category first. The odd one is the item that fails the category, not the one that merely looks unusual.'
  ),
  40, 75, 2
);

select private.seed_challenge(
  'Sharing the Bill',
  'One person leaves early, and the rest absorb the difference.',
  'mathematics', 2, 'numeric',
  'Work out each share before and after, then compare. Answer in rupees.',
  jsonb_build_object(
    'prompt', 'Six friends agree to split a ₹1,800 bill equally. Two of them leave without paying, so the remaining four split the whole bill instead. How many extra rupees does each remaining friend pay?',
    'unit', '₹',
    'placeholder', 'Extra per person'
  ),
  jsonb_build_object('value', 150, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Work out what each of the six would have paid.'),
    jsonb_build_object('text', 'Six ways gives ₹300 each. Now work out the share when only four pay.'),
    jsonb_build_object('text', 'Four ways gives ₹450 each. Compare the two shares.')
  ),
  jsonb_build_object(
    'summary', 'The share rises from ₹300 to ₹450, so each remaining friend pays ₹150 extra.',
    'approach', 'Compute both scenarios in full and subtract at the end. Trying to reason directly about the "extra" invites errors, because the extra depends on both the old and the new group size.',
    'steps', jsonb_build_array(
      'Original share: 1800 ÷ 6 = ₹300',
      'New share: 1800 ÷ 4 = ₹450',
      'Extra each: 450 − 300 = ₹150',
      'Check: 4 × 450 = ₹1,800 ✓'
    ),
    'common_mistake', 'Splitting the two absent shares between four people as 600 ÷ 4 = ₹150 — which happens to be right here, but only because the missing amount is exactly two original shares. Computing both totals is the method that always works.',
    'tip', 'Finish by multiplying your new share back up. If 4 × 450 did not return ₹1,800, something went wrong.',
    'takeaway', 'For "how much more" questions, calculate both states completely and subtract once.'
  ),
  60, 150, 2
);

select private.seed_challenge(
  'Facing the Right Way',
  'A short walk with four turns. Where do you end up pointing?',
  'logic', 3, 'mcq',
  'Track your facing direction after each turn. The distances do not affect which way you face.',
  jsonb_build_object(
    'prompt', 'You start facing north. You turn right, walk 3 km, turn right again, walk 4 km, turn left, walk 2 km, then turn left once more. Which direction are you now facing?',
    'options', jsonb_build_array(
      jsonb_build_object('id', 'a', 'text', 'North'),
      jsonb_build_object('id', 'b', 'text', 'East'),
      jsonb_build_object('id', 'c', 'text', 'South'),
      jsonb_build_object('id', 'd', 'text', 'West')
    )
  ),
  jsonb_build_object('value', 'a'), 'exact',
  jsonb_build_array(
    jsonb_build_object('text', 'Only the turns change your facing. Ignore every distance for this question.'),
    jsonb_build_object('text', 'There are four turns in all: right, right, left, left.'),
    jsonb_build_object('text', 'Two rights move you two steps clockwise; two lefts move you two steps back.')
  ),
  jsonb_build_object(
    'summary', 'The two right turns are undone by the two left turns, so you finish facing north — the direction you started in.',
    'approach', 'Separate facing from position. If the question asks only which way you face, discard the distances entirely and apply the turns in order around the compass.',
    'steps', jsonb_build_array(
      'Start: facing north.',
      'Turn right: facing east.',
      'Turn right: facing south.',
      'Turn left: facing east.',
      'Turn left: facing north.',
      'Four turns applied, and you are back to north.'
    ),
    'common_mistake', 'Letting the distances pull your attention away, or losing count of the turns and stopping after three. The walk takes you somewhere new, but your facing returns to where it began.',
    'tip', 'Treat the compass as a cycle N → E → S → W → N. A right turn is +1 step, a left turn is −1. Here the net is +1 +1 −1 −1 = 0, so the facing is unchanged.',
    'takeaway', 'Turning is arithmetic on a four-step cycle. Only the net number of steps matters.'
  ),
  80, 180, 2
);


select private.seed_challenge(
  'Squares Minus One',
  'Each term sits just below something very familiar.',
  'mathematics', 4, 'sequence',
  'Compare each term with the nearby square numbers, then continue.',
  jsonb_build_object(
    'prompt', 'What number comes next?',
    'sequence', jsonb_build_array(3, 8, 15, 24, 35, null),
    'input', 'numeric'
  ),
  jsonb_build_object('value', 48, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Add 1 to each term and see what you get.'),
    jsonb_build_object('text', '4, 9, 16, 25, 36 — these are the squares of 2, 3, 4, 5, 6.'),
    jsonb_build_object('text', 'The next square is 7² = 49, so subtract 1.')
  ),
  jsonb_build_object(
    'summary', 'Each term is one less than a perfect square, so the next is 7² − 1 = 48.',
    'approach', 'When a sequence looks almost familiar, nudge every term by a small constant and check again. Adding 1 here turns the list into the squares, which is a rule you can extend indefinitely.',
    'steps', jsonb_build_array(
      'Add 1 to each term: 4, 9, 16, 25, 36',
      'These are 2², 3², 4², 5², 6²',
      'So the nth term is (n + 1)² − 1',
      'The next square is 7² = 49',
      '49 − 1 = 48'
    ),
    'common_mistake', 'Stopping at the differences (5, 7, 9, 11) and adding 13 to reach 48. That works here, but the squares rule is what lets you jump straight to the 20th term without listing everything between.',
    'tip', 'Keep a short list of recognisable sequences — squares, cubes, primes, triangular numbers, powers of 2 — and test each term against it with a small offset.',
    'takeaway', 'Shift a sequence by a constant to reveal a known family. The offset is part of the rule, not an obstacle.'
  ),
  100, 200, 2
);

select private.seed_challenge(
  'The Poisoned Wine Cellar',
  'A thousand bottles, one poisoned, and only ten testers.',
  'logic', 5, 'numeric',
  'Think about what each tester''s outcome tells you, and how the outcomes combine.',
  jsonb_build_object(
    'prompt', 'A cellar holds 1,000 numbered bottles, exactly one of which is poisoned. You have testers who each drink from any mixture of bottles you choose, and a day later each tester either falls ill or does not. Using one round of testing, what is the smallest number of testers that guarantees you identify the poisoned bottle?',
    'unit', 'testers',
    'placeholder', 'Number of testers'
  ),
  jsonb_build_object('value', 10, 'tolerance', 0), 'numeric',
  jsonb_build_array(
    jsonb_build_object('text', 'Each tester gives you one bit of information: ill or well.'),
    jsonb_build_object('text', 'With n testers there are 2ⁿ possible patterns of outcomes, and you need at least 1,000 of them.'),
    jsonb_build_object('text', 'Find the smallest n with 2ⁿ ≥ 1000.')
  ),
  jsonb_build_object(
    'summary', 'Ten testers suffice, because 2¹⁰ = 1,024 distinct outcome patterns can label 1,000 bottles uniquely.',
    'approach', 'Count information, not bottles. Each tester contributes one binary digit, so n testers distinguish 2ⁿ cases. Assign each bottle a distinct binary number and have tester i drink from every bottle whose ith bit is 1.',
    'steps', jsonb_build_array(
      'Each tester''s result is one bit: ill (1) or well (0).',
      'n testers therefore produce one of 2ⁿ outcome patterns.',
      'To separate 1,000 possibilities you need 2ⁿ ≥ 1000.',
      '2⁹ = 512, which is too few. 2¹⁰ = 1024, which is enough.',
      'Number the bottles 0 to 999 in binary and let tester i drink from every bottle with a 1 in position i. The pattern of illnesses reads off the poisoned bottle''s number directly.'
    ),
    'common_mistake', 'Splitting the bottles into ten groups of a hundred. That identifies the group but not the bottle, because it throws away the ability to combine testers.',
    'tip', 'Whenever a puzzle offers parallel yes/no tests, reach for binary encoding. The answer is almost always ⌈log₂(possibilities)⌉.',
    'takeaway', 'Overlapping tests carry far more information than disjoint ones. Ten bits identify one case in a thousand.'
  ),
  170, 300, 2
);
