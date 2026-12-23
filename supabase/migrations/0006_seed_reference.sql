-- =============================================================================
-- 0006  reference data: categories and achievements
-- =============================================================================

insert into public.challenge_categories (slug, name, description, icon, sort_order) values
  ('mathematics', 'Mathematics',
   'Number sequences, missing values, probability and real-world arithmetic reasoning.', 'calculator', 1),
  ('logic', 'Logical Reasoning',
   'Deductions, seating arrangements, directions, statements and conclusions.', 'git-branch', 2),
  ('interactive', 'Interactive Games',
   'Water sorting, matchsticks, block movement and path-finding you play rather than answer.', 'gamepad-2', 3),
  ('numbers', 'Number Games',
   'Sudoku, magic squares, number grids and placement puzzles.', 'grid-3x3', 4),
  ('visual', 'Visual Intelligence',
   'Shapes, mirror images, spatial reasoning and mental rotation.', 'eye', 5),
  ('creative', 'Creative Thinking',
   'Lateral thinking and problems that need a different angle entirely.', 'lightbulb', 6),
  ('memory', 'Memory & Observation',
   'Sequence recall, spotting changes and short-term memory exercises.', 'brain', 7)
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      icon = excluded.icon,
      sort_order = excluded.sort_order;

insert into public.achievements
  (slug, name, description, icon, milestone_type, milestone_value, category_slug, difficulty, points_reward, sort_order)
values
  ('first-challenge', 'First Challenge',
   'You solved your very first daily challenge.', 'sparkles', 'challenges_completed', 1, null, null, 25, 1),
  ('three-day-spark', 'Three-Day Spark',
   'Three days in a row. The habit is forming.', 'flame', 'streak_days', 3, null, null, 30, 2),
  ('seven-day-thinker', '7-Day Thinker',
   'A full week without breaking the chain.', 'flame', 'streak_days', 7, null, null, 75, 3),
  ('fortnight-focus', 'Fortnight Focus',
   'Fourteen consecutive days of thinking.', 'flame', 'streak_days', 14, null, null, 150, 4),
  ('thirty-day-brain-builder', '30-Day Brain Builder',
   'Thirty days straight. This is who you are now.', 'trophy', 'streak_days', 30, null, null, 400, 5),
  ('sixty-day-strategist', '60-Day Strategist',
   'Two months of daily practice.', 'trophy', 'streak_days', 60, null, null, 800, 6),
  ('hundred-day-mind', '100-Day Mind',
   'One hundred consecutive days. Remarkable.', 'crown', 'streak_days', 100, null, null, 1500, 7),

  ('mathematics-master', 'Mathematics Master',
   'Ten mathematical challenges solved correctly.', 'calculator', 'category_completed', 10, 'mathematics', null, 120, 8),
  ('logic-explorer', 'Logic Explorer',
   'Five logical reasoning challenges solved correctly.', 'git-branch', 'category_completed', 5, 'logic', null, 80, 9),
  ('sudoku-starter', 'Sudoku Starter',
   'Your first number-grid puzzle completed.', 'grid-3x3', 'category_completed', 1, 'numbers', null, 40, 10),
  ('visual-virtuoso', 'Visual Virtuoso',
   'Five visual intelligence challenges solved correctly.', 'eye', 'category_completed', 5, 'visual', null, 80, 11),
  ('lateral-leap', 'Lateral Leap',
   'Three creative thinking puzzles cracked.', 'lightbulb', 'category_completed', 3, 'creative', null, 70, 12),
  ('puzzle-champion', 'Puzzle Champion',
   'Fifty daily challenges completed.', 'medal', 'challenges_completed', 50, null, null, 600, 13),

  ('unaided-ten', 'Unaided Ten',
   'Ten challenges solved without touching a hint.', 'target', 'no_hint_solves', 10, null, null, 200, 14),
  ('expert-ascent', 'Expert Ascent',
   'Five Expert-level challenges solved correctly.', 'mountain', 'difficulty_completed', 5, null, 5, 300, 15),
  ('thousand-points', 'Thousand Points',
   'A thousand brain points banked.', 'zap', 'points_total', 1000, null, null, 100, 16)
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      icon = excluded.icon,
      milestone_type = excluded.milestone_type,
      milestone_value = excluded.milestone_value,
      category_slug = excluded.category_slug,
      difficulty = excluded.difficulty,
      points_reward = excluded.points_reward,
      sort_order = excluded.sort_order;
