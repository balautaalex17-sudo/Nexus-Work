# Instant Item Bank — the short version

Full plan: [docs/plans/2026-07-08-001-feat-instant-item-bank-plan.md](plans/2026-07-08-001-feat-instant-item-bank-plan.md)

## The idea in one line

Stop generating papers while the user waits. Generate them in the background, keep only the ones an AI examiner scores ≥85, store them in a shared bank, and serve every practice start from the bank in under a second.

## How a paper reaches a user

1. **Background**: generate 3 candidates for a cell (exam × part) through the normal pipeline.
2. **Judge**: an AI examiner scores each 0–100 on authenticity + level fit. Keep the best; only ≥85 with no ambiguous answers enters the bank. If the best is close (80–84), one revision call fixes the judge's named defect.
3. **Tag**: each banked paper is stamped with grammar points, vocab, topic, difficulty. Listening audio and speaking photos are pre-baked at this step, so they're instant too.
4. **Serve**: on practice start, the existing ranker picks the banked paper that best matches THIS user's weak points (already-seen papers excluded). One DB read, <1s.
5. **Refill**: when a cell's stock runs low, or a user has nearly seen everything in it, a background job generates 1–2 new papers through the same gate. New papers lean toward mistake patterns users actually make, while staying 100% standard exam material — never niche.

If the bank misses (rare by design), the user gets today's live generation with the loader. Paste-your-own-text stays live by nature.

## Why this is better

- **Quality**: keep-the-best-of-3 beats accept-the-first-attempt. Admitted average ~90+ vs ~83 live.
- **Speed**: <1s practice starts everywhere, including listening and speaking photo tasks.
- **Cost**: ~$0.21 to admit a paper once, then fractions of a cent per serve. Live gen pays $0.05–0.10 every single time.
- **Tailoring**: personalization is retrieval over a tagged shared bank — free and deterministic, and it gets better as the bank grows, not as spend grows.
- **Flywheel**: every attempt feeds difficulty stats back to its bank row; papers everyone fails or aces get flagged automatically, no AI cost.

## Phases at a glance

| Phase | What ships | Cost |
|---|---|---|
| A | Seed bank from the ratchet's ~300 validated papers; verify <1s serve on preview | ~$0 |
| B | Real per-user rate limit (blocker), then self-refill with locks + the admission gate | pay-as-you-refill |
| C | Pre-baked listening audio + speaking images; revise-on-notes for near-misses | small |
| D | Mistake-targeted refill (tag coverage gaps) + serve-data calibration | small |

## Ground rules (don't break these)

- Nothing enters the bank without the judge gate. No exceptions for refill.
- The bank is shared; personalization lives in the ranker. No per-user generated rows.
- "1s" is a target (≥99% of starts), never a promise that removes the live fallback.
- Judging runs on the OpenRouter API only, never `claude -p`.
- No user-triggered generation ships while the rate limiter is a stub.
