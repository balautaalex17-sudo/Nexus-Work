# Architecture Overview & ADR Index

A single-page map for anyone (a jury, a new contributor, future-you) who needs the
system shape without reading the full CLAUDE.md lessons-learned history. Detailed
rationale for each decision below lives in [.claude/CLAUDE.md](../.claude/CLAUDE.md)
lessons-learned (searchable by keyword) or a dated plan under
[docs/plans/](plans/) — this doc is the index, not a duplicate.

## System diagram

```
                              ┌─────────────────────────┐
                              │        Browser           │
                              │  Next.js client + PWA SW │
                              └────────────┬─────────────┘
                                           │ HTTPS
                              ┌────────────▼─────────────┐
                              │   Vercel (Next.js 15,     │
                              │   App Router, Fluid       │
                              │   Compute)                │
                              │  ┌──────────────────────┐ │
                              │  │ Server Actions         │ │
                              │  │ (src/actions/*)        │ │
                              │  └───────┬───────┬───────┘ │
                              │          │       │         │
                              │  ┌───────▼──┐ ┌──▼───────┐ │
                              │  │ middleware│ │ 2 cron   │ │
                              │  │ (auth gate│ │ routes   │ │
                              │  │  + i18n)  │ │(push,warm│ │
                              │  └───────────┘ └──────────┘ │
                              └──────┬────────────┬─────────┘
                                     │            │
              ┌──────────────────────┤            ├──────────────────┐
              │                      │            │                  │
     ┌────────▼────────┐   ┌─────────▼────────┐  ┌▼────────────┐  ┌──▼──────────┐
     │ Supabase          │   │ OpenRouter        │  │ Azure AI    │  │ Web Push    │
     │ Postgres+RLS,      │   │ (all AI: gen,     │  │ Speech      │  │ (VAPID,     │
     │ Auth, Storage      │   │ grade, translate, │  │ TTS/STT/    │  │ subscriber  │
     │ (25 tables, all    │   │ level, key-check) │  │ pronunciation│  │ endpoints)  │
     │ RLS-enabled)        │   │                   │  │             │  │             │
     └────────────────────┘   └───────────────────┘  └─────────────┘  └─────────────┘
```

Every external dependency (OpenRouter / Azure / Web Push) is optional at the
feature level — the app degrades rather than crashes when any one is down (see
[disaster-recovery.md](security/disaster-recovery.md)).

## Core architectural decisions (ADR-style index)

Each entry: the decision, the alternative considered, and where the full reasoning
lives.

### ADR-01: Server actions, not API routes
All mutations are `"use server"` actions in `src/actions/`, called directly from
server/client components — no `app/api/` routes except the 2 cron endpoints and
`/print/*`. **Alternative rejected:** a conventional REST/API-route layer. **Why:**
tighter to Next.js App Router, avoids duplicating auth/validation at two layers.
Documented in [.claude/CLAUDE.md](../.claude/CLAUDE.md) "Architecture" section.

### ADR-02: Single `history` table as source of truth
One `public.history` table stores every attempt across all exam types and skills
(reading/listening/speaking/writing/teaching), with the exercise definition as
inline JSONB re-validated against a Zod discriminated union on read.
**Alternative rejected:** a table per exercise type. **Why:** the exercise type set
grew from 5 exam families to 8 (Cambridge, IELTS, DELE, DELF, TOEFL) plus Teaching
Mode; a single table with a `mode` column (`exam`/`teaching`) and generic
score/max_score columns let every new exam/skill slot in without a schema fork. See
CLAUDE.md "Adding a new exercise type" checklist.

### ADR-03: Exam/language generalization via a registry, not per-exam code forks
`src/lib/exams/registry.ts` holds a `LANGUAGE_PROFILES` + per-exam
`{scale, targetDescriptor, supportedParts, ...}` descriptor that every
generation/grading/scoring seam reads from, instead of hardcoded `=== "FCE"`
branches. **Why:** the app grew from 5 Cambridge exams to 20 exam codes across 3
scoring scales (CEFR/IELTS-9-band/TOEFL-30) and 4 content languages without
touching most call sites per addition. See CLAUDE.md "Phase 6" entries.

### ADR-04: Item bank (`exercise_pool`) as a cache in front of live generation
Pre-generated, judge-vetted exercise papers are served instantly from a shared pool
with a background refill (`after()`), falling back to live OpenRouter generation on
a pool miss. **Alternative rejected:** always-live generation (2-15s wait per
paper) or a pure static bank (no personalization/no growth). **Why:** collapses
perceived generation latency to ~2s while preserving live-gen as the safety net.
See [the full plan](plans/2026-07-08-001-feat-instant-item-bank-plan.md) and CLAUDE.md
"Instant Item Bank" entries.

### ADR-05: Content-hash caching for all generated media (audio, images, leveled
articles)
Audio (TTS), speaking-exam photos, and leveled news article bodies are all cached
by `sha256(model|voice/locale|content)` in Supabase Storage / a `leveled_articles`
table, synthesized once and served to every user thereafter. **Why:** avoids
re-paying AI/TTS cost per learner for identical content; also makes a provider swap
(ElevenLabs → Azure, 2026-06-20) a cache-invalidation-for-free operation since the
key naturally misses old entries.

### ADR-06: RLS as the sole authorization boundary, not app-layer checks
Every table has Postgres RLS; cross-tenant reads (teacher↔student, classroom) are
separate permissive policies backed by `SECURITY DEFINER` helper functions with
locked `search_path`, never an app-layer "is this allowed" check alone. **Why:**
the classroom feature (2026-06-24) was the app's first multi-tenant surface — RLS
enforcement means a bug in a server action can't leak another user's data even if
the authorization check in the action itself is wrong. Verified via SQL probes
before any UI was built (documented pattern: probe-first for cross-user RLS).

### ADR-07: One `"use server"` seam per skill, shared pure-TS modules for logic
Business logic (scoring, ranking, retention/SRS, diagnostics) lives in plain
(non-`"use server"`) TypeScript modules under `src/lib/`, importable by both server
actions and Node test probes — a `"use server"` file can only export async
actions, so anything reusable/testable must live outside it. **Why:** enables the
"node-probe" verification pattern used throughout development (see
[production-launch-roadmap.md](production-launch-roadmap.md) Phase 6.5 tests gap —
this pattern is *ad hoc* verification, not a real test suite; formalizing it into
`npm test` is open backlog).

### ADR-08: Teaching Mode is a fully isolated acquisition track
Teaching Mode (`/learn`) reuses the exam-prep engine's infrastructure (speaking
turns, Azure TTS/STT, history storage) but is walled off via `history.mode`
(`'exam'` vs `'teaching'`) — every exam-prep aggregate read filters
`mode = 'exam'`. **Why:** keeps diagnostics/readiness/mock-exam numbers honest
(a casual reading-practice session shouldn't move your exam-readiness score). See
[docs/teaching-mode-roadmap.md](teaching-mode-roadmap.md).

## Known architecture debt (tracked, not urgent)

- `src/lib/exercises/generate.ts` is large (~1000+ lines) with per-slug generator
  duplication across listening/speaking; a generator-factory refactor is
  identified but deferred (noted in CLAUDE.md DELE lessons).
- No formal test suite — verification today is `tsc`/`build`/lint/i18n-parity/
  theory-check + ad hoc Node probes (see ADR-07). This is the single largest
  engineering-maturity gap tracked in the production roadmap Phase 6.5.
