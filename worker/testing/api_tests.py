#!/usr/bin/env python3
"""
End-to-end API tests against a running `wrangler dev`.

These exercise the Worker over real HTTP with real cookies, so they cover the
session handling and the security boundary, not just the engine arithmetic.

    npx wrangler dev --port 8787 &
    python3 -I worker/testing/api_tests.py

Point it at a deployed Worker instead by passing a base URL, or setting
SYNAPSE_BASE. Every account it creates is `<name>+<timestamp>@example.com`,
so a run against a real deployment is identifiable and removable afterwards.

    python3 -I worker/testing/api_tests.py https://synapse.example.workers.dev
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections import deque
from http.cookiejar import CookieJar

BASE = (
    sys.argv[1] if len(sys.argv) > 1 else os.environ.get("SYNAPSE_BASE", "http://localhost:8787")
).rstrip("/")

passed = 0
failed = 0


def ok(cond, label):
    global passed, failed
    if cond:
        passed += 1
        print(f"PASS  {label}")
    else:
        failed += 1
        print(f"FAIL  {label}")


class Client:
    """One browser-like session, with its own cookie jar."""

    def __init__(self):
        self.jar = CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.jar)
        )

    def call(self, method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(
            BASE + path, data=data, method=method,
            headers={
                "Content-Type": "application/json",
                # Against a deployed Worker, Cloudflare's edge rejects
                # urllib's default User-Agent with a 1010 before the request
                # reaches our code, so the harness names itself honestly.
                "User-Agent": "synapse-api-tests/1.0",
            },
        )
        try:
            with self.opener.open(req, timeout=30) as r:
                return r.status, json.loads(r.read() or b"null")
        except urllib.error.HTTPError as e:
            raw = e.read()
            try:
                return e.code, json.loads(raw or b"null")
            except json.JSONDecodeError:
                return e.code, {"error": raw.decode(errors="replace")[:200]}

    def has_session_cookie(self):
        return any(c.name == "synapse_session" for c in self.jar)


stamp = int(time.time())
asha = Client()
rahul = Client()

# ---------------------------------------------------------------- sign up
status, body = asha.call("POST", "/api/auth/signup", {
    "name": "Asha Verma",
    "email": f"asha+{stamp}@example.com",
    "password": "a-good-password-1",
    "age_group": "18–24",
    "occupation": "College student",
    "timezone": "Asia/Kolkata",
})
ok(status == 201, f"sign-up succeeds (got {status})")
ok(asha.has_session_cookie(), "sign-up sets a session cookie")
ok(body.get("user", {}).get("name") == "Asha Verma", "sign-up returns the profile")
ok(body.get("user", {}).get("timezone") == "Asia/Kolkata", "sign-up stores the timezone")
ok(body.get("user", {}).get("is_admin") is False, "a new user is not an admin")
ok("password" not in json.dumps(body).lower(), "no password material is echoed back")

status, body = asha.call("POST", "/api/auth/signup", {
    "name": "Asha Again", "email": f"ASHA+{stamp}@example.com",
    "password": "another-password-1", "timezone": "Asia/Kolkata",
})
ok(status == 409, "a duplicate email is rejected, case-insensitively")

status, _ = asha.call("POST", "/api/auth/signup", {
    "name": "Shorty", "email": f"short+{stamp}@example.com", "password": "short",
})
ok(status == 400, "a password under 8 characters is rejected")

# ------------------------------------------------------------------- me
status, body = asha.call("GET", "/api/auth/me")
ok(status == 200 and body["user"]["email"].startswith("asha+"), "the session identifies the user")

anon = Client()
status, _ = anon.call("GET", "/api/auth/me")
ok(status == 401, "an unauthenticated caller is refused")
status, _ = anon.call("GET", "/api/challenges/daily")
ok(status == 401, "the daily challenge requires a session")
status, _ = anon.call("GET", "/api/progress")
ok(status == 401, "progress requires a session")

# -------------------------------------------------------- level and profile
status, body = asha.call("PATCH", "/api/profile", {"selected_level": 3, "onboarded": True})
ok(status == 200 and body["user"]["selected_level"] == 3, "a user can choose their own level")
ok(body["user"]["onboarded_at"] is not None, "onboarding is recorded")

status, body = asha.call("PATCH", "/api/profile", {"is_admin": True, "name": "Asha V"})
ok(status == 200 and body["user"]["is_admin"] is False,
   "a user cannot promote themselves to admin")
ok(body["user"]["name"] == "Asha V", "the rest of the patch still applied")

# ------------------------------------------------------------ daily challenge
status, daily = asha.call("GET", "/api/challenges/daily")
ok(status == 200 and daily.get("available") is True, "a challenge exists for today")
ch = daily["challenge"]
ok(ch["difficulty"] == 3, "the served challenge matches the chosen level")
ok(daily["completed"] is False, "the challenge starts uncompleted")

payload = json.dumps(daily)
ok("answer_data" not in payload, "the payload carries no answer_data")
ok("hints" not in ch, "hint text is withheld from the challenge payload")
ok(ch["hint_count"] == 3, "a hint count is exposed instead")
ok("explanation" not in payload, "the explanation is withheld until submission")

# A known seeded answer: "Two Patterns in One" -> 16
cid = ch["id"]

# --------------------------------------------------------------------- hints
status, hint = asha.call("GET", f"/api/challenges/{cid}/hint?index=0")
ok(status == 200 and isinstance(hint["hint"]["text"], str), "hint 0 can be fetched")
ok(hint["total"] == 3, "the hint total is reported")
status, _ = asha.call("GET", f"/api/challenges/{cid}/hint?index=9")
ok(status == 404, "an out-of-range hint is refused")

# ------------------------------------------------------- answers stay hidden
status, _ = asha.call("GET", f"/api/challenges/{cid}/review")
ok(status == 404, "the answer is hidden before any attempt")

# -------------------------------------------------------- no peeking ahead
status, hist = asha.call("GET", "/api/history?limit=100")
ok(status == 200, "history loads")
today = daily["date"]
ok(all(h["scheduled_date"] <= today for h in hist),
   f"history never includes a future challenge ({len(hist)} rows)")
# Structural invariant rather than a fixed count, so adding content to the
# seed does not break the suite: every released day carries one challenge per
# level, and nothing scheduled ahead is visible.
by_day = {}
for h in hist:
    by_day.setdefault(h["scheduled_date"], set()).add(h["difficulty"])
ok(all(levels == {1, 2, 3, 4, 5} for levels in by_day.values()),
   f"every released day has one challenge per level ({len(by_day)} days, {len(hist)} challenges)")
ok(len(hist) == len(by_day) * 5, "no day has a duplicate or missing level")

# --------------------------------------------------------- wrong submission
status, res = asha.call("POST", f"/api/challenges/{cid}/submit", {
    "answer": {"value": 99}, "hints_used": 0, "time_spent_seconds": 42,
})
ok(status == 200 and res["is_correct"] is False, "a wrong answer is judged incorrect")
ok(res["points_earned"] == 10, "an incorrect credited attempt earns effort points only")
ok(res["streak"]["current"] == 1, "completing the day starts the streak at 1")
ok(res["was_practice"] is False, "the first submission of the day takes the credit")
ok(res["correct_answer"] is not None, "the correct answer is returned after submitting")
ok(bool(res["explanation"].get("summary")), "the explanation is returned after submitting")
slugs = [a["slug"] for a in res["new_achievements"]]
ok("first-challenge" in slugs, "First Challenge unlocks on a completed challenge")

# Whatever today's challenge happens to be, the server has now disclosed its
# answer. Replaying that is date-independent, unlike hard-coding one puzzle.
todays_answer = res["correct_answer"]

# ------------------------------------------------- one credit per day only
status, res2 = asha.call("POST", f"/api/challenges/{cid}/submit", {
    "answer": todays_answer, "hints_used": 0, "time_spent_seconds": 10,
})
ok(res2["is_correct"] is True, "the correct answer is judged correct")
ok(res2["was_practice"] is True, "a second submission the same day is practice")
ok(res2["points_earned"] == 0, "practice attempts earn no points")
ok(res2["streak"]["current"] == 1, "practice attempts do not move the streak")

status, prog = asha.call("GET", "/api/progress")
ok(prog["total_completed"] == 1, "exactly one completed challenge is counted")
ok(prog["completed_today"] is True, "today is marked complete")
ok(prog["accuracy"] == 0, "accuracy reflects the credited attempt, which was wrong")
ok(prog["total_points"] >= 10, "points were awarded")

# ------------------------------------------------------- review after attempt
status, review = asha.call("GET", f"/api/challenges/{cid}/review")
ok(status == 200 and review["correct_answer"] == todays_answer,
   "the answer is available once an attempt exists")
ok(bool(review["explanation"].get("steps")), "the worked steps come back with the review")
ok(len(review["hints"]) == 3, "the full hint list is available on review")

# ----------------------------------------------------------------- calendar
status, cal = asha.call("GET", "/api/progress/calendar?days=35")
ok(status == 200 and len(cal) == 35, "the calendar returns the requested span")
ok(cal[-1]["is_today"] is True, "the calendar ends on today")
ok(cal[-1]["completed"] is True, "today shows as completed")
ok(sum(1 for d in cal if d["completed"]) == 1, "exactly one day is marked complete")

# --------------------------------------------------------- cross-user privacy
status, _ = rahul.call("POST", "/api/auth/signup", {
    "name": "Rahul Iyer", "email": f"rahul+{stamp}@example.com",
    "password": "another-good-pass-1", "timezone": "Asia/Kolkata",
})
status, rprog = rahul.call("GET", "/api/progress")
ok(rprog["total_completed"] == 0, "a new user sees none of another user's progress")
ok(rprog["total_points"] == 0, "a new user starts with no points")
ok(rprog["current_streak"] == 0, "a new user starts with no streak")

status, _ = rahul.call("GET", f"/api/challenges/{cid}/review")
ok(status == 404, "one user cannot read an answer via another user's attempt")

# -------------------------------------------------------------- sign out
status, _ = asha.call("POST", "/api/auth/signout")
ok(status == 200, "sign-out succeeds")
status, _ = asha.call("GET", "/api/auth/me")
ok(status == 401, "the session is revoked server-side, not just in the browser")

# ------------------------------------------------------------- bad sign-in
status, _ = asha.call("POST", "/api/auth/signin", {
    "email": f"asha+{stamp}@example.com", "password": "wrong-password-here",
})
ok(status == 401, "a wrong password is refused")

status, body = asha.call("POST", "/api/auth/signin", {
    "email": f"nobody+{stamp}@example.com", "password": "wrong-password-here",
})
ok(status == 401, "an unknown email is refused")

status, good = asha.call("POST", "/api/auth/signin", {
    "email": f"asha+{stamp}@example.com", "password": "a-good-password-1",
})
ok(status == 200, "the correct password signs in")
status, me = asha.call("GET", "/api/auth/me")
ok(status == 200 and me["user"]["selected_level"] == 3,
   "signing back in restores the saved level")

# --------------------------------------------------------------- throttling
victim = Client()
codes = []
for _ in range(12):
    st, _ = victim.call("POST", "/api/auth/signin", {
        "email": f"throttle+{stamp}@example.com", "password": "definitely-wrong-1",
    })
    codes.append(st)
ok(429 in codes, f"repeated failures are throttled (saw {sorted(set(codes))})")



# ===========================================================================
# Interactive games
# ===========================================================================
# These actually play each game — solving the board and replaying the moves —
# rather than asserting on a payload. A puzzle that cannot be solved, or a
# replay the server rejects, fails the suite.

import importlib.util
import os

_spec = importlib.util.spec_from_file_location(
    'gen', os.path.join(os.path.dirname(__file__), 'generate_games.py')
)
gen = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gen)


def challenges_of_type(client, kind):
    _, rows = client.call('GET', '/api/history?limit=100')
    return [r for r in rows if r['challenge_type'] == kind]


def load(client, challenge_id):
    status, body = client.call('GET', f'/api/challenges/{challenge_id}')
    assert status == 200, body
    return body


def submit(client, challenge_id, answer):
    return client.call('POST', f'/api/challenges/{challenge_id}/submit', {
        'answer': answer, 'hints_used': 0, 'time_spent_seconds': 30,
    })


player = Client()
player.call('POST', '/api/auth/signup', {
    'name': 'Game Player', 'email': f'games+{stamp}@example.com',
    'password': 'a-good-password-1', 'timezone': 'Asia/Kolkata',
})
player.call('PATCH', '/api/profile', {'selected_level': 1, 'onboarded': True})

ok(len(challenges_of_type(player, 'sudoku')) > 0, 'sudoku challenges are released')
ok(len(challenges_of_type(player, 'water_sort')) > 0, 'water sort challenges are released')
ok(len(challenges_of_type(player, 'sliding_puzzle')) > 0, 'sliding puzzles are released')
ok(len(challenges_of_type(player, 'matchstick')) > 0, 'matchstick challenges are released')

# --------------------------------------------------------------- sudoku
row = challenges_of_type(player, 'sudoku')[0]
ch = load(player, row['id'])
q = ch['question_data']
ok('solution' not in json.dumps(ch), 'a sudoku payload carries no solution')

grid = [r[:] for r in q['grid']]
solved = [r[:] for r in grid]
assert gen.sudoku_fill(solved, q['size']), 'generated sudoku must be completable'
ok(gen.sudoku_count_solutions([r[:] for r in grid], q['size']) == 1,
   'the served sudoku has exactly one solution')

status, res = submit(player, row['id'], {'grid': solved})
ok(res['is_correct'] is True, 'a correct sudoku solution is accepted')

wrong = [r[:] for r in solved]
wrong[0][0], wrong[0][1] = wrong[0][1], wrong[0][0]
status, res = submit(player, row['id'], {'grid': wrong})
ok(res['is_correct'] is False, 'a sudoku grid breaking the rules is rejected')

# Overwriting a given cell must fail even if the rest is a valid grid.
given_at = next(((r, c) for r in range(q['size']) for c in range(q['size']) if grid[r][c]), None)
if given_at:
    r, c = given_at
    tampered = [row2[:] for row2 in solved]
    tampered[r][c] = (tampered[r][c] % q['size']) + 1
    status, res = submit(player, row['id'], {'grid': tampered})
    ok(res['is_correct'] is False, 'a sudoku solution that overwrites a given cell is rejected')

# ----------------------------------------------------------- water sort
row = challenges_of_type(player, 'water_sort')[0]
ch = load(player, row['id'])
q = ch['question_data']


def solve_water(tubes, capacity):
    """Depth-first search returning the list of pours that sorts the tubes."""
    start = tuple(tuple(t) for t in tubes)
    seen = {start}
    stack = [(start, [])]
    while stack:
        state, path = stack.pop()
        if gen.water_solved(state):
            return path
        for i, j, k in gen.water_moves([list(t) for t in state], capacity):
            nxt = [list(t) for t in state]
            moved = nxt[i][-k:]
            del nxt[i][-k:]
            nxt[j].extend(moved)
            key = tuple(tuple(t) for t in nxt)
            if key not in seen:
                seen.add(key)
                stack.append((key, path + [[i, j]]))
    return None


moves = solve_water(q['tubes'], q['capacity'])
ok(moves is not None, f'the served water sort puzzle is solvable ({len(moves or [])} pours)')

status, res = submit(player, row['id'], {'moves': moves})
ok(res['is_correct'] is True, 'a valid sequence of pours is accepted')

status, res = submit(player, row['id'], {'moves': moves[:-1]})
ok(res['is_correct'] is False, 'stopping one pour short is rejected')

# The crux: the finished board is public, so claiming it must not be enough.
finished = {}
for tube in q['tubes']:
    for unit in tube:
        finished.setdefault(unit, []).append(unit)
status, res = submit(player, row['id'], {'tubes': list(finished.values())})
ok(res['is_correct'] is False, 'a sorted board with no moves is rejected')

status, res = submit(player, row['id'], {'moves': [[0, 0]]})
ok(res['is_correct'] is False, 'an illegal pour is rejected')

# -------------------------------------------------------- sliding puzzle
row = challenges_of_type(player, 'sliding_puzzle')[0]
ch = load(player, row['id'])
q = ch['question_data']


def solve_sliding(start, goal, n):
    """Breadth-first search returning the tiles to tap, in order."""
    s = tuple(v for r in start for v in r)
    g = tuple(v for r in goal for v in r)
    if s == g:
        return []
    seen = {s: None}
    q2 = deque([start])
    while q2:
        cur = q2.popleft()
        ck = tuple(v for r in cur for v in r)
        for nxt in gen.sliding_neighbours(cur, n):
            nk = tuple(v for r in nxt for v in r)
            if nk in seen:
                continue
            seen[nk] = (ck, cur, nxt)
            if nk == g:
                path, node = [], nk
                # rebuild by walking back through the predecessor map
                while seen[node] is not None:
                    prev_key, prev_grid, this_grid = seen[node]
                    moved = next(
                        (r, c) for r in range(n) for c in range(n)
                        if prev_grid[r][c] != 0 and this_grid[r][c] == 0
                    )
                    path.append([moved[0], moved[1]])
                    node = prev_key
                return list(reversed(path))
            q2.append(nxt)
    return None


path = solve_sliding(q['grid'], q['target'], q['size'])
ok(path is not None and len(path) == q['min_moves'],
   f'the sliding puzzle solves in its stated {q["min_moves"]} moves')

status, res = submit(player, row['id'], {'moves': path})
ok(res['is_correct'] is True, 'a valid sequence of slides is accepted')

status, res = submit(player, row['id'], {'grid': q['target']})
ok(res['is_correct'] is False, 'the finished board with no moves is rejected')

status, res = submit(player, row['id'], {'moves': path + path[-1:]})
ok(res['is_correct'] is False, 'sliding past the target is rejected')

# ------------------------------------------------------------ matchstick
row = challenges_of_type(player, 'matchstick')[0]
ch = load(player, row['id'])
q = ch['question_data']

frontier = [q['cells']]
for _ in range(q['moves']):
    nxt = []
    for layout in frontier:
        nxt.extend(gen.all_single_moves(layout))
    frontier = nxt

solutions = [L for L in frontier if gen.equation_holds(gen.decode(L) or '')]
ok(len(solutions) > 0,
   f'the matchstick puzzle "{q["display"]}" is solvable in {q["moves"]} move(s)')

status, res = submit(player, row['id'], {'cells': [{'segments': c['segments']} for c in solutions[0]]})
ok(res['is_correct'] is True, 'a valid matchstick solution is accepted')

status, res = submit(player, row['id'], {'cells': [{'segments': c['segments']} for c in q['cells']]})
ok(res['is_correct'] is False, 'leaving the matchsticks untouched is rejected')

cheat = [{'segments': list(c['segments'])} for c in q['cells']]
cheat[0]['segments'] = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
status, res = submit(player, row['id'], {'cells': cheat})
ok(res['is_correct'] is False, 'conjuring extra matchsticks is rejected')

# ------------------------------------------------------------- tutorials
status, me = player.call('GET', '/api/auth/me')
ok(me['user']['seen_tutorials'] == [], 'a new user has seen no tutorials')

status, body = player.call('POST', '/api/tutorials/sudoku/seen')
ok(status == 200 and body['seen_tutorials'] == ['sudoku'], 'a tutorial can be marked as seen')

status, body = player.call('POST', '/api/tutorials/sudoku/seen')
ok(body['seen_tutorials'] == ['sudoku'], 'marking it twice does not duplicate it')

status, _ = player.call('POST', '/api/tutorials/not-a-game/seen')
ok(status == 400, 'an unknown tutorial slug is refused')

status, me = player.call('GET', '/api/auth/me')
ok(me['user']['seen_tutorials'] == ['sudoku'], 'the tutorial list survives a reload')

print()
print(f'{passed} passed, {failed} failed')
sys.exit(1 if failed else 0)
