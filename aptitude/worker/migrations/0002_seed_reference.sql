-- =============================================================================
-- 0002  reference data: categories and achievements
-- =============================================================================
-- Generated from the Postgres schema this replaces, so the content is
-- byte-identical to the version covered by the original test suite.
-- =============================================================================


INSERT INTO challenge_categories (id, slug, name, description, icon, sort_order) VALUES
  ('37bc3a51-5c00-4a0f-a478-bb454b9adb94', 'mathematics', 'Mathematics', 'Number sequences, missing values, probability and real-world arithmetic reasoning.', 'calculator', 1),
  ('90edeea4-eaba-43c3-a0b7-acdde696d65f', 'logic', 'Logical Reasoning', 'Deductions, seating arrangements, directions, statements and conclusions.', 'git-branch', 2),
  ('bc9c6ef0-144c-4b3d-aa39-f7c63ce5453b', 'interactive', 'Interactive Games', 'Water sorting, matchsticks, block movement and path-finding you play rather than answer.', 'gamepad-2', 3),
  ('814d31f9-c445-47a3-b483-04798fd2b18e', 'numbers', 'Number Games', 'Sudoku, magic squares, number grids and placement puzzles.', 'grid-3x3', 4),
  ('831040bd-a842-48d0-9226-3728fa915c09', 'visual', 'Visual Intelligence', 'Shapes, mirror images, spatial reasoning and mental rotation.', 'eye', 5),
  ('ea448d1a-bf8a-4137-ab6c-49775c76edb2', 'creative', 'Creative Thinking', 'Lateral thinking and problems that need a different angle entirely.', 'lightbulb', 6),
  ('66909998-be09-4783-8c48-0160f7c7f56b', 'memory', 'Memory & Observation', 'Sequence recall, spotting changes and short-term memory exercises.', 'brain', 7);


INSERT INTO achievements (id, slug, name, description, icon, milestone_type, milestone_value, category_slug, difficulty, points_reward, sort_order) VALUES
  ('51ff0309-6f4e-417b-9f1d-8c9aa131696c', 'first-challenge', 'First Challenge', 'You solved your very first daily challenge.', 'sparkles', 'challenges_completed', 1, NULL, NULL, 25, 1),
  ('129f5e75-d9cf-466f-be82-1e98e2f8b9b4', 'three-day-spark', 'Three-Day Spark', 'Three days in a row. The habit is forming.', 'flame', 'streak_days', 3, NULL, NULL, 30, 2),
  ('f285004d-b4e3-48fa-a6df-45aad7ae0c2e', 'seven-day-thinker', '7-Day Thinker', 'A full week without breaking the chain.', 'flame', 'streak_days', 7, NULL, NULL, 75, 3),
  ('59ecb077-17de-4d9f-b926-e4c0c907b12e', 'fortnight-focus', 'Fortnight Focus', 'Fourteen consecutive days of thinking.', 'flame', 'streak_days', 14, NULL, NULL, 150, 4),
  ('0d02eb9b-e8c1-4994-8b50-46adfa8fa9e0', 'thirty-day-brain-builder', '30-Day Brain Builder', 'Thirty days straight. This is who you are now.', 'trophy', 'streak_days', 30, NULL, NULL, 400, 5),
  ('30b86a79-b39d-47ce-aba5-e4e6156e06af', 'sixty-day-strategist', '60-Day Strategist', 'Two months of daily practice.', 'trophy', 'streak_days', 60, NULL, NULL, 800, 6),
  ('eba160d0-dd30-4d41-80d1-dceee5b7794d', 'hundred-day-mind', '100-Day Mind', 'One hundred consecutive days. Remarkable.', 'crown', 'streak_days', 100, NULL, NULL, 1500, 7),
  ('8698b7c2-46ea-4005-9d82-ec898058baa1', 'mathematics-master', 'Mathematics Master', 'Ten mathematical challenges solved correctly.', 'calculator', 'category_completed', 10, 'mathematics', NULL, 120, 8),
  ('f9ea499e-f27f-4277-8cd9-aaf389195be0', 'logic-explorer', 'Logic Explorer', 'Five logical reasoning challenges solved correctly.', 'git-branch', 'category_completed', 5, 'logic', NULL, 80, 9),
  ('b6323e1a-b8d7-4c89-81c2-b8c3e226e484', 'sudoku-starter', 'Sudoku Starter', 'Your first number-grid puzzle completed.', 'grid-3x3', 'category_completed', 1, 'numbers', NULL, 40, 10),
  ('594e83a8-fbab-4f24-be24-f1181bb3184c', 'visual-virtuoso', 'Visual Virtuoso', 'Five visual intelligence challenges solved correctly.', 'eye', 'category_completed', 5, 'visual', NULL, 80, 11),
  ('237526d8-a93f-4493-b078-6677c6710991', 'lateral-leap', 'Lateral Leap', 'Three creative thinking puzzles cracked.', 'lightbulb', 'category_completed', 3, 'creative', NULL, 70, 12),
  ('3ea8441b-3aea-46d4-a8c5-a47feec2cb04', 'puzzle-champion', 'Puzzle Champion', 'Fifty daily challenges completed.', 'medal', 'challenges_completed', 50, NULL, NULL, 600, 13),
  ('c6e8ddff-f8ef-4cfe-9eba-75b7db58d424', 'unaided-ten', 'Unaided Ten', 'Ten challenges solved without touching a hint.', 'target', 'no_hint_solves', 10, NULL, NULL, 200, 14),
  ('88594555-7c82-4fb7-bc9b-4701357833bf', 'expert-ascent', 'Expert Ascent', 'Five Expert-level challenges solved correctly.', 'mountain', 'difficulty_completed', 5, NULL, 5, 300, 15),
  ('4415ed36-a4e7-472c-b74a-5dc28867615a', 'thousand-points', 'Thousand Points', 'A thousand brain points banked.', 'zap', 'points_total', 1000, NULL, NULL, 100, 16);
