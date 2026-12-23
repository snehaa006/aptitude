#!/usr/bin/env python3
"""
Generate the interactive game challenges, and emit them as a D1 migration.

Nothing here is hand-authored board data. Every puzzle is either built from a
solved state by legal moves, or verified by a solver before it is emitted, so
a puzzle that cannot be solved never reaches the database:

  * Sudoku       — a complete grid is generated, then cells are removed only
                   while the solution stays unique.
  * Water sort   — a random distribution is kept only if a depth-first search
                   finds a solution.
  * Sliding      — scrambled from the goal with legal moves; the minimum move
                   count is then measured with a breadth-first search.
  * Matchstick   — a *true* equation is perturbed by exactly N legal stick
                   moves into a false one. The puzzle is the false equation, so
                   reversing the perturbation is a guaranteed solution.

Run:  python3 -I worker/testing/generate_games.py
"""

import json
import random
import re
import sys
from collections import deque

RNG = random.Random(20261110)

# ===========================================================================
# Sudoku
# ===========================================================================

BOX = {4: (2, 2), 6: (2, 3), 9: (3, 3)}


def sudoku_candidates(grid, n, r, c):
    bh, bw = BOX[n]
    used = set(grid[r])
    used |= {grid[i][c] for i in range(n)}
    br, bc = (r // bh) * bh, (c // bw) * bw
    for i in range(br, br + bh):
        for j in range(bc, bc + bw):
            used.add(grid[i][j])
    return [v for v in range(1, n + 1) if v not in used]


def sudoku_fill(grid, n, pos=0):
    if pos == n * n:
        return True
    r, c = divmod(pos, n)
    if grid[r][c]:
        return sudoku_fill(grid, n, pos + 1)
    options = sudoku_candidates(grid, n, r, c)
    RNG.shuffle(options)
    for v in options:
        grid[r][c] = v
        if sudoku_fill(grid, n, pos + 1):
            return True
        grid[r][c] = 0
    return False


def sudoku_count_solutions(grid, n, limit=2):
    """Count solutions, stopping at `limit` — enough to prove uniqueness."""
    best = None
    fewest = None
    for r in range(n):
        for c in range(n):
            if grid[r][c] == 0:
                options = sudoku_candidates(grid, n, r, c)
                if fewest is None or len(options) < fewest:
                    fewest, best = len(options), (r, c, options)
                if fewest == 0:
                    return 0
    if best is None:
        return 1

    r, c, options = best
    total = 0
    for v in options:
        grid[r][c] = v
        total += sudoku_count_solutions(grid, n, limit - total)
        grid[r][c] = 0
        if total >= limit:
            break
    return total


def make_sudoku(n, blanks):
    solution = [[0] * n for _ in range(n)]
    sudoku_fill(solution, n)

    puzzle = [row[:] for row in solution]
    cells = [(r, c) for r in range(n) for c in range(n)]
    RNG.shuffle(cells)

    removed = 0
    for r, c in cells:
        if removed >= blanks:
            break
        keep = puzzle[r][c]
        puzzle[r][c] = 0
        if sudoku_count_solutions([row[:] for row in puzzle], n) != 1:
            puzzle[r][c] = keep  # removing it would allow a second solution
        else:
            removed += 1

    assert sudoku_count_solutions([row[:] for row in puzzle], n) == 1
    return puzzle, solution, removed


# ===========================================================================
# Water sort
# ===========================================================================

def water_moves(state, capacity):
    out = []
    for i, src in enumerate(state):
        if not src:
            continue
        top = src[-1]
        run = 0
        for unit in reversed(src):
            if unit == top:
                run += 1
            else:
                break
        if run == len(src) and len(src) == capacity:
            continue  # already a finished tube
        for j, dst in enumerate(state):
            if i == j or len(dst) >= capacity:
                continue
            if dst and dst[-1] != top:
                continue
            if not dst and run == len(src):
                continue  # pointless shuffle into an empty tube
            out.append((i, j, min(run, capacity - len(dst))))
    return out


def water_solved(state):
    seen = set()
    for tube in state:
        if not tube:
            continue
        if len(set(tube)) != 1 or tube[0] in seen:
            return False
        seen.add(tube[0])
    return True


def water_solvable(state, capacity, budget=200000):
    start = tuple(tuple(t) for t in state)
    seen = {start}
    stack = [start]
    steps = 0
    while stack:
        steps += 1
        if steps > budget:
            return False
        cur = stack.pop()
        if water_solved(cur):
            return True
        for i, j, k in water_moves([list(t) for t in cur], capacity):
            nxt = [list(t) for t in cur]
            moved = nxt[i][-k:]
            del nxt[i][-k:]
            nxt[j].extend(moved)
            key = tuple(tuple(t) for t in nxt)
            if key not in seen:
                seen.add(key)
                stack.append(key)
    return False


def make_water_sort(colours, capacity=4, empties=2):
    units = []
    for colour in colours:
        units.extend([colour] * capacity)

    for _ in range(500):
        RNG.shuffle(units)
        tubes = [units[i * capacity:(i + 1) * capacity] for i in range(len(colours))]
        tubes += [[] for _ in range(empties)]
        if water_solved(tubes):
            continue  # starting solved is not a puzzle
        if water_solvable(tubes, capacity):
            return tubes
    raise RuntimeError('could not generate a solvable water sort puzzle')


# ===========================================================================
# Sliding puzzle
# ===========================================================================

def sliding_neighbours(grid, n):
    flat = [v for row in grid for v in row]
    blank = flat.index(0)
    br, bc = divmod(blank, n)
    for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        r, c = br + dr, bc + dc
        if 0 <= r < n and 0 <= c < n:
            nxt = [row[:] for row in grid]
            nxt[br][bc], nxt[r][c] = nxt[r][c], nxt[br][bc]
            yield nxt


def sliding_min_moves(start, goal, n, cap=200000):
    s = tuple(v for row in start for v in row)
    g = tuple(v for row in goal for v in row)
    if s == g:
        return 0
    seen = {s: 0}
    q = deque([start])
    while q:
        if len(seen) > cap:
            return None
        cur = q.popleft()
        d = seen[tuple(v for row in cur for v in row)]
        for nxt in sliding_neighbours(cur, n):
            key = tuple(v for row in nxt for v in row)
            if key in seen:
                continue
            seen[key] = d + 1
            if key == g:
                return d + 1
            q.append(nxt)
    return None


def make_sliding(n, scramble):
    goal = [[(r * n + c + 1) % (n * n) for c in range(n)] for r in range(n)]
    grid = [row[:] for row in goal]
    previous = None
    for _ in range(scramble):
        options = [g for g in sliding_neighbours(grid, n)]
        options = [g for g in options if g != previous] or options
        previous = grid
        grid = RNG.choice(options)
    moves = sliding_min_moves(grid, goal, n)
    return grid, goal, moves


# ===========================================================================
# Matchstick
# ===========================================================================

DIGITS = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
    '5': 'afgcd', '6': 'afgecd', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
}
OPS = {'-': 'h', '+': 'hv', '=': 'hh2'}
DIGIT_KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
OP_KEYS = ['h', 'v', 'h2']

DIGIT_BY_SEGS = {frozenset(v): k for k, v in DIGITS.items()}
OP_BY_SEGS = {frozenset([v[:2]] if v == 'hh2' else list(v)): k for k, v in OPS.items()}
# built explicitly: 'hh2' must split into ['h','h2'], not characters
OP_BY_SEGS = {
    frozenset(['h']): '-',
    frozenset(['h', 'v']): '+',
    frozenset(['h', 'h2']): '=',
}
OP_SEG_LIST = {'-': ['h'], '+': ['h', 'v'], '=': ['h', 'h2']}


def cells_from_equation(eq):
    cells = []
    for ch in eq:
        if ch in DIGITS:
            cells.append({'type': 'digit', 'segments': list(DIGITS[ch])})
        elif ch in OPS:
            cells.append({'type': 'op', 'segments': list(OP_SEG_LIST[ch])})
        else:
            raise ValueError(f'bad char {ch}')
    return cells


def decode(cells):
    out = []
    for cell in cells:
        segs = frozenset(cell['segments'])
        table = DIGIT_BY_SEGS if cell['type'] == 'digit' else OP_BY_SEGS
        if segs not in table:
            return None
        out.append(table[segs])
    return ''.join(out)


def equation_holds(expr):
    if '=' not in expr:
        return False
    sides = expr.split('=')
    if len(sides) != 2:
        return False
    try:
        values = []
        for side in sides:
            if not side or not side[0].isdigit():
                return False
            total, sign, num = 0, 1, ''
            for ch in side:
                if ch.isdigit():
                    num += ch
                elif ch in '+-':
                    if not num:
                        return False
                    total += sign * int(num)
                    sign, num = (1 if ch == '+' else -1), ''
                else:
                    return False
            if not num:
                return False
            total += sign * int(num)
            values.append(total)
        return values[0] == values[1]
    except ValueError:
        return False


def all_single_moves(cells):
    """Every layout reachable by moving exactly one stick."""
    out = []
    for i, cell in enumerate(cells):
        for seg in list(cell['segments']):
            for j, target in enumerate(cells):
                keys = DIGIT_KEYS if target['type'] == 'digit' else OP_KEYS
                for dest in keys:
                    if i == j and dest == seg:
                        continue
                    if dest in target['segments'] and not (i == j and dest == seg):
                        continue
                    nxt = [{'type': c['type'], 'segments': list(c['segments'])} for c in cells]
                    nxt[i]['segments'].remove(seg)
                    if dest in nxt[j]['segments']:
                        continue
                    nxt[j]['segments'].append(dest)
                    out.append(nxt)
    return out


def make_matchstick(true_equation, moves=1):
    """Perturb a true equation into a false one, N legal moves away."""
    start = cells_from_equation(true_equation)
    frontier = [start]
    for _ in range(moves):
        nxt = []
        for layout in frontier:
            nxt.extend(all_single_moves(layout))
        frontier = nxt

    candidates = []
    for layout in frontier:
        text = decode(layout)
        if text is None or equation_holds(text):
            continue
        # The puzzle must still read as an equation — one '=' and a sane
        # arrangement — or "make this true" is not a meaningful instruction.
        if not re.fullmatch(r'\d+([+-]\d+)*=\d+([+-]\d+)*', text):
            continue
        # Must not be solvable in fewer moves than advertised.
        if moves > 1 and any(
            equation_holds(decode(m) or '') for m in all_single_moves(layout)
        ):
            continue
        candidates.append((text, layout))

    if not candidates:
        raise RuntimeError(f'no puzzle found from {true_equation}')

    candidates.sort(key=lambda pair: pair[0])
    text, layout = RNG.choice(candidates)
    return text, layout


print('generator helpers loaded', file=sys.stderr)


# ===========================================================================
# Challenge assembly
# ===========================================================================

PALETTE = {
    'red': '#ef4444', 'blue': '#3b82f6', 'green': '#22c55e',
    'amber': '#f59e0b', 'violet': '#a855f7', 'cyan': '#06b6d4',
}
COLOUR_ORDER = ['red', 'blue', 'green', 'amber', 'violet', 'cyan']


def uid():
    return '%08x-%04x-4%03x-%04x-%012x' % (
        RNG.getrandbits(32), RNG.getrandbits(16), RNG.getrandbits(12),
        (RNG.getrandbits(16) & 0x3fff) | 0x8000, RNG.getrandbits(48),
    )


def grid_text(grid):
    return ' / '.join(' '.join(str(v) for v in row) for row in grid)


# --------------------------------------------------------------------------
def sudoku_challenge(level, size, blanks, offset, title, description):
    puzzle, solution, removed = make_sudoku(size, blanks)
    bh, bw = BOX[size]
    return {
        'id': uid(), 'title': title, 'description': description,
        'category': 'numbers', 'difficulty': level, 'type': 'sudoku',
        'instructions': (
            f'Tap a cell, then pick a number. Every row, every column and every '
            f'{bh}x{bw} box must contain each number from 1 to {size} exactly once.'
        ),
        'question': {'size': size, 'grid': puzzle},
        'answer': {'grid': solution},
        'validator': 'sudoku_solution',
        'hints': [
            {'text': 'Find the row, column or box that is most nearly full. The gaps there have the fewest possibilities.'},
            {'text': f'Pick one empty cell and list the numbers from 1 to {size} that are not already in its row, its column or its box. If exactly one survives, it is forced.'},
            {'text': 'If a number can go in only one cell within a box, it belongs there — even if that cell looks like it has several candidates of its own.'},
        ],
        'explanation': {
            'summary': f'The completed grid is {grid_text(solution)}.',
            'approach': (
                'Sudoku is solved by elimination, never by guessing. Two techniques '
                'are enough for a puzzle this size. A "naked single" is a cell with '
                'only one possible number left. A "hidden single" is a number that '
                'has only one place left to go within a row, column or box.'
            ),
            'steps': [
                'Scan for the most constrained region — the row, column or box with the fewest blanks.',
                'For each empty cell there, cross off every number already present in its row, column or box.',
                'A cell left with one candidate is forced: fill it in.',
                'Filling a cell constrains its neighbours, so re-scan the regions it touches.',
                'Repeat. A well-formed puzzle never requires a guess.',
            ],
            'common_mistake': (
                'Guessing when progress stalls. A wrong guess can stay consistent for '
                'many moves before it contradicts, and by then the error is hard to '
                'find. If nothing is forced, look again for hidden singles instead.'
            ),
            'tip': (
                'Pencil the candidates into each empty cell. The work of writing them '
                'down is what makes the singles visible, and it is much faster than '
                'recomputing them from scratch every pass.'
            ),
            'takeaway': 'Constraint puzzles are solved by order of attack. Always work where the fewest possibilities remain.',
        },
        'points': 50 + level * 20, 'seconds': 120 + removed * 12, 'offset': offset,
    }


# --------------------------------------------------------------------------
def water_challenge(level, n_colours, offset, title, description, empties=2):
    colours = COLOUR_ORDER[:n_colours]
    tubes = make_water_sort(colours, 4, empties)
    return {
        'id': uid(), 'title': title, 'description': description,
        'category': 'interactive', 'difficulty': level, 'type': 'water_sort',
        'instructions': (
            'Tap a tube to pick it up, then tap another to pour. You can only pour '
            'onto the same colour or into an empty tube, and only the top run of one '
            'colour moves at a time. Finish with every colour in a tube of its own.'
        ),
        'question': {
            'tubes': tubes, 'capacity': 4,
            'colors': {c: PALETTE[c] for c in colours},
        },
        'answer': {'value': 'Every colour gathered into a tube of its own'},
        'validator': 'water_sort_solved',
        'hints': [
            {'text': 'Look for a tube that is already mostly one colour. Completing it frees the most useful space.'},
            {'text': 'Only the top run of a single colour pours, and only onto the same colour or into an empty tube. Count the run before you commit.'},
            {'text': 'Try to keep one tube empty. An empty tube is the only place an awkward colour can go, and running out of them is how these puzzles deadlock.'},
        ],
        'explanation': {
            'summary': 'Every colour ends up gathered into a tube of its own.',
            'approach': (
                'Water sorting is a space-management problem, not a colour-matching '
                'one. Each pour is only legal if the destination is empty or already '
                'shows the same colour, so the real currency is free space — and the '
                'empty tubes are where that space lives.'
            ),
            'steps': [
                'Scan for any tube that already holds a single colour with room to spare. That is a target.',
                'Find the same colour sitting on top of another tube and pour it across.',
                'Prefer pours that empty a tube completely over pours that merely tidy one.',
                'Never fill your last empty tube with a colour you cannot move again.',
                'Repeat until each colour occupies exactly one tube.',
            ],
            'common_mistake': (
                'Pouring a colour into the last empty tube just because the move is '
                'legal. Empty tubes are the only way to unstack a buried colour, and '
                'spending the last one usually ends the puzzle on the spot.'
            ),
            'tip': (
                'Before pouring, ask what the move unlocks rather than what it tidies. '
                'Use undo freely — the puzzle is about planning, and the reset costs you nothing.'
            ),
            'takeaway': 'When every move needs somewhere to go, free space is the resource to protect.',
        },
        'points': 60 + level * 20, 'seconds': 180 + n_colours * 30, 'offset': offset,
    }


# --------------------------------------------------------------------------
def sliding_challenge(level, scramble, offset, title, description, size=3):
    grid, goal, moves = make_sliding(size, scramble)
    return {
        'id': uid(), 'title': title, 'description': description,
        'category': 'interactive', 'difficulty': level, 'type': 'sliding_puzzle',
        'instructions': (
            'Tap a tile next to the empty square to slide it across. Put the numbers '
            'back in order, left to right and top to bottom, with the empty square last.'
        ),
        'question': {'size': size, 'grid': grid, 'target': goal, 'min_moves': moves},
        'answer': {'grid': goal},
        'validator': 'sliding_solved',
        'hints': [
            {'text': 'Only a tile touching the empty square can move, so think of it as moving the empty square around instead.'},
            {'text': 'Finish the top row first and then leave it alone. Work down the board, locking one row at a time.'},
            {'text': f'This board can be solved in {moves} moves. If you are well past that, undo back and try routing the empty square the other way.'},
        ],
        'explanation': {
            'summary': f'The board returns to order in {moves} moves.',
            'approach': (
                'Solve a sliding puzzle in layers, not all at once. Place the top row, '
                'then the left column, and never disturb what is already finished. '
                'Within each layer, move the blank around the tile you want rather '
                'than pushing the tile directly.'
            ),
            'steps': [
                'Identify where each tile needs to end up.',
                'Bring the blank next to the tile you want to move, on the side you want it to travel towards.',
                'Slide, then reposition the blank for the next push.',
                'Finish the top row, then the second, and treat completed rows as walls.',
                'The final two rows resolve together with a short rotation.',
            ],
            'common_mistake': (
                'Chasing whichever tile looks most out of place. That undoes finished '
                'work as often as it helps. Fixing one region at a time is slower per '
                'move and much faster overall.'
            ),
            'tip': (
                'Think in terms of moving the empty square along a route, not of '
                'dragging tiles. Every tile move is really the blank taking one step.'
            ),
            'takeaway': 'Lock in partial progress. Puzzles that can undo themselves are solved region by region.',
        },
        'points': 50 + level * 20, 'seconds': 120 + moves * 20, 'offset': offset,
    }


# --------------------------------------------------------------------------
def matchstick_challenge(level, true_eq, moves, offset, title, description):
    shown, cells = make_matchstick(true_eq, moves)
    word = 'one matchstick' if moves == 1 else f'{moves} matchsticks'
    return {
        'id': uid(), 'title': title, 'description': description,
        'category': 'interactive', 'difficulty': level, 'type': 'matchstick',
        'instructions': (
            f'Tap a matchstick to lift it, then tap an empty slot to place it. '
            f'Move exactly {word} so the equation becomes true. You cannot add or '
            f'remove sticks, only move them.'
        ),
        'question': {'cells': cells, 'moves': moves, 'display': shown},
        'answer': {'value': true_eq},
        'validator': 'matchstick_equation',
        'hints': [
            {'text': 'Count the matchsticks first. The total never changes — every stick you lift has to land somewhere.'},
            {'text': 'A stick can move between a digit and an operator. A plus sign losing its upright becomes a minus, which frees a stick.'},
            {'text': 'Work out what each digit becomes if it gains or loses one stick: 6 and 9 become 5 and 3, 0 becomes 6 or 9, and 1 can become 7.'},
        ],
        'explanation': {
            'summary': f'Moving {word} turns it into {true_eq}, which is true.',
            'approach': (
                'Treat the sticks as a fixed budget. Rather than staring at the whole '
                'equation, ask two narrower questions: which digits are one stick away '
                'from another digit, and which operators are one stick away from '
                'another operator. The answer is almost always a pairing of one such '
                'change with another.'
            ),
            'steps': [
                'Count the sticks so you know the budget is fixed.',
                'List the one-stick neighbours of each digit on the board.',
                'Remember the operators: + loses its upright to become -, and = gains one to become nothing useful, so operators usually donate rather than receive.',
                'Pair a donor with a receiver so the arithmetic comes out right.',
                f'Here that gives {true_eq}.',
            ],
            'common_mistake': (
                'Trying to fix the equation by changing only the result. The sticks '
                'have to come from somewhere, so a change on one side almost always '
                'forces a matching change on the other.'
            ),
            'tip': (
                'Write out the seven-segment shapes of 0 to 9 once. Seeing which '
                'digits differ by a single segment turns these puzzles from guesswork into a lookup.'
            ),
            'takeaway': 'A fixed budget with paired changes — take from one place, give to another, and let the arithmetic pick the pairing.',
        },
        'points': 70 + level * 20, 'seconds': 180 + moves * 60, 'offset': offset,
    }


# ===========================================================================
# Emit the migration
# ===========================================================================

def lit(value):
    if value is None:
        return 'NULL'
    if isinstance(value, bool):
        return '1' if value else '0'
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    return "'" + str(value).replace("'", "''") + "'"


def build_all():
    return [
        # ---------------------------------------------------------- day -6
        sliding_challenge(1, 3, -6, 'Back in Order',
                          'Nine tiles, one gap. Slide them home.'),
        sudoku_challenge(2, 4, 8, -6, 'Mini Sudoku',
                         'A four-by-four warm-up with the same rules as the real thing.'),
        water_challenge(3, 4, -6, 'Sort the Colours',
                        'Four colours, six tubes, and only legal pours.'),
        sudoku_challenge(4, 6, 18, -6, 'Six by Six',
                         'Wider boxes, more candidates, same elimination.'),
        matchstick_challenge(5, '5+7=12', 1, -6, 'Move One Matchstick',
                             'The equation is false. One stick fixes it.'),

        # ---------------------------------------------------------- day -5
        sudoku_challenge(1, 4, 6, -5, 'Your First Sudoku',
                         'Six blanks, and every one of them forced.'),
        sliding_challenge(2, 6, -5, 'Slide to Order',
                          'A few more moves from home than it looks.'),
        sudoku_challenge(3, 6, 16, -5, 'Sudoku, Stepped Up',
                         'Two-by-three boxes change which cells constrain each other.'),
        water_challenge(4, 5, -5, 'Five Colours, One Tube Each',
                        'An extra colour, and far less room to manoeuvre.'),
        sudoku_challenge(5, 9, 45, -5, 'The Full Nine',
                         'A proper nine-by-nine. Elimination all the way down.'),

        # ---------------------------------------------------------- day +3
        sliding_challenge(1, 4, 3, 'Four Moves Out',
                          'Not far from solved, if you pick the right route.'),
        sudoku_challenge(2, 4, 9, 3, 'Mini Sudoku, Emptier',
                         'More blanks, so the scanning matters more.'),
        matchstick_challenge(3, '6+4=10', 1, 3, 'One Stick, One Fix',
                             'Count the sticks before you move anything.'),
        sliding_challenge(4, 12, 3, 'The Long Way Home',
                          'Far enough out that guessing will not get you there.'),
        water_challenge(5, 6, 3, 'Six Colours', 'Six colours and very little slack.', empties=2),

        # ---------------------------------------------------------- day +4
        sudoku_challenge(1, 4, 7, 4, 'Four by Four',
                         'Find the cell with only one number left.'),
        water_challenge(2, 3, 4, 'Three Colours',
                        'A gentle introduction to pouring rules.'),
        sliding_challenge(3, 9, 4, 'Nine Tiles, Nine Moves',
                          'Work the top row first and leave it alone.'),
        sudoku_challenge(4, 6, 20, 4, 'Six by Six, Harder',
                         'Twenty blanks. Hidden singles will be needed.'),
        matchstick_challenge(5, '7+4=11', 2, 4, 'Move Two Matchsticks',
                             'Two moves, and neither one alone will do it.'),
    ]


def emit(challenges, path):
    out = ["""-- =============================================================================
-- 0006  interactive game challenges
-- =============================================================================
-- Generated by worker/testing/generate_games.py. Every board here was produced
-- from a solved state by legal moves, or checked by a solver before it was
-- written out, so none of these puzzles can be unsolvable.
--
-- Re-generate with:  python3 -I worker/testing/generate_games.py
-- =============================================================================
"""]

    for c in challenges:
        off = c['offset']
        sched = "date('now')" if off == 0 else f"date('now', '{off:+d} day')"
        out.append(f"""
-- {c['title']}  (level {c['difficulty']}, {c['type']}, day {off:+d})
INSERT INTO challenges (
  id, title, description, category_id, difficulty, challenge_type, instructions,
  question_data, hints, explanation, points, estimated_seconds, scheduled_date, status
) VALUES (
  {lit(c['id'])}, {lit(c['title'])}, {lit(c['description'])},
  (SELECT id FROM challenge_categories WHERE slug = {lit(c['category'])}),
  {c['difficulty']}, {lit(c['type'])}, {lit(c['instructions'])},
  {lit(c['question'])},
  {lit(c['hints'])},
  {lit(c['explanation'])},
  {c['points']}, {c['seconds']}, {sched}, 'published'
);
INSERT INTO challenge_answers (challenge_id, answer_data, validator) VALUES
  ({lit(c['id'])}, {lit(c['answer'])}, {lit(c['validator'])});""")

    with open(path, 'w') as fh:
        fh.write('\n'.join(out) + '\n')


if __name__ == '__main__':
    built = build_all()
    emit(built, 'worker/migrations/0006_seed_games.sql')
    by_type = {}
    for c in built:
        by_type[c['type']] = by_type.get(c['type'], 0) + 1
    print(f'wrote {len(built)} game challenges')
    for t, n in sorted(by_type.items()):
        print(f'  {t:<16} {n}')
    print('  days:', sorted({c['offset'] for c in built}))
