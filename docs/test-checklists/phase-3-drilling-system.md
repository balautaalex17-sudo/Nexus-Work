# Phase 3 — Drilling system: manual test checklist

Preview: https://nexus-work-git-feat-roadmap-alex-2027s-projects.vercel.app
Login: `test@nexuswork.app` / `NexusDemo2026!`
Nav: Home · Focus · Progress · Practice · Mistakes

## Setup (do first)
- [ ] Do one non-writing paper (e.g. Use of English Part 2) and deliberately get 2-3 wrong — seeds mistakes for the queue + classifier

## 1. Focus (daily triage) — `/dashboard/today` ("Focus" tab)
- [ ] Header: title + subline + stat strip (Readiness % + band, Level, To exam)
- [ ] Three checklist items: Review due mistakes, Practise your weakest part, Complete a paper today
- [ ] Review item shows the correct due count (matches mistakes just made)
- [ ] "Complete a paper today" shows done (green check + strikethrough) after the setup paper
- [ ] Pending items link correctly; "View full plan" → `/dashboard/plan`
- [ ] New account (no history): placement/first-paper empty state, no crash

## 2. Review queue — the critical drain fix (`/dashboard/review`)
- [ ] Lists unresolved mistakes ("N to review")
- [ ] Start review, answer one correctly
- [ ] Reload `/dashboard/review` → that mistake is GONE from today's queue (the fix; before it would stay forever)
- [ ] Drill the rest → queue empties → "You're all caught up" state with CTAs
- [ ] `/dashboard/review` (scheduled queue) vs `/dashboard/mistakes` (full browse hub) feel distinct

## 3. Patterns + summary + drills — Progress "Your patterns" panel
- [ ] Progress page → Your patterns → "Find my patterns"
- [ ] Returns named categories (e.g. "Preposition choice") with counts + examples
- [ ] Summary paragraph is specific (names a pattern + example + one step), not generic
- [ ] "Drill this →" on a pattern → fresh paper for that part
- [ ] "Re-analyse" → already-tagged mistakes not re-charged (tags persist; only new ones classify)
- [ ] No mistakes / no clear pattern → friendly "no pattern yet" message, no crash

## 4. Study planner — `/dashboard/plan`
- [ ] No exam date → "Set your exam date" → Settings CTA
- [ ] Set an exam date in Settings (a few weeks out), reload → week-by-week blocks, weak skills front-loaded, final week "Full timed mixed review", header shows days-to-exam + readiness
- [ ] Exam date in the past → "Your exam date has passed" state

## 5. Consistency / IA
- [ ] Home "Do this next" card top item and Focus's top item agree (both from getStudyFocus)
- [ ] Nav: Home / Focus / Progress / Practice / Mistakes; Settings gear on the left

## 6. Quick regression
- [ ] Home is the clean launchpad (greeting + next action + 3 tiles, no metrics)
- [ ] Progress shows readiness, score report, skill breakdown, stat cards, completed-papers table, chart
- [ ] "Another like this", listening player, answer explanations still work

Most important single check: #2 — a drilled mistake actually leaves the queue.
