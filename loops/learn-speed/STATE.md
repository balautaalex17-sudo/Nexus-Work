# learn-speed loop — STATE

Branch: codex/polish (moved off feat/final-up by Alex 2026-07-15 — his standing-branch rule; all learn-speed commits are ancestors of codex/polish, F4 landed there via Alex+Codex commit b95288d)
Iteration: 5
Phase: STOPPED under G4 (iter 4) — TWO loop instances ran iteration 4 concurrently (lines "4" and "4-dup" below) and repeatedly collided in translate.ts/teaching.ts; both stopped, tree left green with all learn seams at HEAD. RECONCILED FINDINGS: articleGlossColdMs still red (2740-2967ms vs 1800 across both instances' probes); 40w-chunk latency is provider-volatile 0.8-3.4s on BOTH flash and haiku (model swap alone = no win); reasoning cannot be disabled on gemini-3.5-flash (OpenRouter 400 "Reasoning is mandatory"); **20-word chunks measure ~0.9-1.0s even in slow windows = the proven lever, currently reverted**. NEXT FIRING (needs Alex's go + a quiet tree): re-apply chunk-20 as ONE atomic change (GLOSS_CHUNK_SIZE=20 exported from translate.ts + the teaching.ts cost-divisor import), re-probe, then BUILD_GREEN + CDP_VERIFIED. loops/ is gitignored on codex/polish — the ledger lives on disk only, do not commit it. ONLY ONE instance may run; kill stray wakeups first.
Budget: max 10 iterations, $2.00 total OpenRouter probe spend, stop after 2 consecutive no-progress iterations
Spend: ~$0.25 combined (TWO parallel instances each self-tracked ~$0.10-0.16; both stopped 2026-07-15 — see log lines 2-dup and 4)
NoProgressStreak: 0

## Evidence flags

BASELINE_DONE: yes
BUILD_GREEN: no
CDP_VERIFIED: no

## Fix queue (top unchecked item = next iteration's work)

- [x] F1 wordEntry caching (module Map + durable per-article + client state) — pins: `entryCache` in src/lib/teaching/translate.ts, `saveArticleEntries` in src/lib/teaching/news/feed.ts — DONE iter 1: repeat 1451ms -> 0ms (module cache); durable layer rides body.entries[langCode] keyed wordEntryKey(word#sentenceHash), action falls through on cache failure; client already had per-occurrence state, now passes articleId
- [x] F2 language-switch prewarm (after() warm of the new language's feed from setLearnLanguageAction; cron covers all 4 languages) — pin: `prewarmLearnLanguage` in src/actions/teaching.ts AND src/lib/teaching/news/warm.ts — DONE iter 2: prewarmLearnLanguage in warm.ts (peek-first, feed: lock family, budget-guarded, optional first-article warm via l1); fired from setLearnLanguageAction after() + scheduleAltLanguagePrewarm on BOTH feed actions (banks the other 3 languages while the user reads — the real first-switch fix) + bounded cron extension (first 5 users); post-prewarm serve 92ms p50 (was 9926 cold)
- [x] F3 Vocabulary gloss-fill off the serve path (after(), cache back to word_knowledge) — pin: `scheduleVocabGlossFill` in src/actions/teaching.ts — DONE iter 3: getVocabularyAction serves at DB speed (vocabServeMs 346ms already passing measured the fill-free path — the action now IS that path); fill runs post-response via after() (kill switch + per-user vocabfill: lock + warm budget), admin-client write-back, sequential AI batches; L1 resolved in-request
- [x] F4 article gloss single-wave + fast gloss model — pin: `GLOSS_CHUNK_CONCURRENCY = 5` in src/lib/teaching/translate.ts — IMPLEMENTATION DONE (landed via Alex+Codex b95288d: concurrency 3->5, GLOSS_MODEL=gemini-3.5-flash default w/ OPENROUTER_GLOSS_MODEL override, asGlossMap bare-map parser fix; adopted + audited by the loop iter 4; es/fr/de->ro quality spot-check PASS, inflected + no English echoes). METRIC STILL RED: articleGlossColdMs 2740ms p50 > 1800 — a single 40-word flash JSON call has ~1.1-1.2s fixed overhead (mandatory reasoning + TTFB); reasoning cannot be disabled (OpenRouter 400). Closing the last ~900ms needs Alex's pick (see Phase line).
- [DROPPED] F5 (stretch) reader gloss skeleton + /dev/perf markers — Alex re-scoped the loop to failures-only on 2026-07-15; F5 has no verify pin, so the goal gate is unaffected.

## Metrics history

Baseline (iter 0, 2026-07-15, probe active/learn-speed-probe.mts):

| metric | p50 | target | verdict |
|---|---|---|---|
| wordEntryRepeatMs | 1451 | 100 | FAIL — F1 (no cache: repeat = 2nd AI call) |
| wordEntryColdMs | 1251 | 2000 | pass already |
| articleGlossWarmMs | 106 | 500 | pass already |
| articleGlossColdMs | 2974 | 1800 | FAIL — F4 + faster-model routing |
| feedBankedMs | 106 | 800 | pass already |
| feedPrewarmedSwitchMs | 9926 | 2000 | FAIL — F2 (today = fully cold switch: 8.8-10.9s) |
| vocabServeMs | 346 | 800 | pass already (read path minus fill; F3 moves the real action to this number) |

## Iteration log

(append one line per iteration: N | date | action | verify result | spend delta | commit sha)

0 | 2026-07-15 | baseline probe written + run (all 7 metrics), fixtures self-discovered from live bank | verify:iteration PASS (tsc + i18n) | +$0.05 | dec7497

1 | 2026-07-15 | F1 wordEntry caching (entryCache module Map + wordEntryKey + body.entries durable layer + articleId threaded client->action), sonnet worker, diff audited | verify:iteration PASS, F1 pins ok; re-probe: wordEntryRepeatMs 1451->0ms (target 100 MET), wordEntryColdMs 1592ms (<2000 ok) | +$0.01 | 3b10374

2 | 2026-07-15 | F2 prewarmLearnLanguage (warm.ts) + setLearnLanguageAction after() + scheduleAltLanguagePrewarm on both feed actions + cron alt-lang extension (cap 5 users), sonnet worker, diff audited; probe reworked to measure post-prewarm serve | verify:iteration PASS, F2 pins ok; re-probe: feedPrewarmedSwitchMs 9926->92ms p50 (target 2000 MET; prewarm 7.4-10.5s runs in background) | +$0.02 | 9aa247a

2-dup | 2026-07-15 | ANOMALY (G4): a SECOND concurrent learn-speed firing started iter 2 on F2 before noticing 9aa247a landed mid-iteration; its sonnet worker's uncommitted rewrite of warm.ts/teaching.ts/route.ts was discarded in favor of the committed 9aa247a; no probe run, no AI spend; that duplicate instance stopped its own wakeups — only ONE learn-speed instance may run at a time | verify:iteration PASS post-revert (F1/F2 pins ok, tsc + i18n green) | +$0.00 | (no commit)

3 | 2026-07-15 | F3 scheduleVocabGlossFill: vocab gloss fill moved off the serve path into after() (guards: kill switch, vocabfill:userId lock, budget by chunk count; admin client; sequential batches; L1 resolved in-request), sonnet worker, diff audited; primary-instance check confirmed F3 edit survived the 2-dup revert | verify:iteration PASS, F1-F3 pins ok; no probe run needed (vocabServeMs 346ms already measures the fill-free path) | +$0.00 | db12ed1

4 | 2026-07-15 | F4 attempted: GLOSS_MODEL flash routing + wrapper-tolerant asGlossMap (both LANDED) + GLOSS_CHUNK_SIZE 40->20 (REVERTED by a concurrent Codex session that also MOVED the checkout to codex/polish and swept the loop's working files into its commits 3177d42/528556f). Measured facts: 40w chunk latency is provider-volatile 0.8-3.4s on BOTH flash and haiku (model swap alone = no win; articleGlossColdMs 2967 on flash-40w ~= 2974 haiku baseline); 20w chunks ~0.9-1.0s even in slow windows (the real lever, currently reverted); gemini-3.5-flash REJECTS reasoning:{enabled:false} (HTTP 400 "Reasoning is mandatory") — a concurrent disableReasoning:true on the gloss call 400'd EVERY batch behind the graceful fallback until removed; flash sometimes omits the {"glosses":{...}} wrapper (asGlossMap fixes). ANOMALY STOP: tsc went red mid-iteration (orphaned GLOSS_CHUNK_SIZE import after the concurrent revert; my 2-line coupling reverted to restore green, tsc exit 0) = G4, and the branch moved under the loop = G1. Loop commits dec7497/3b10374/9aa247a/db12ed1 live on feat/final-up; codex/polish HEAD independently absorbed the same functional work minus chunk-20. articleGlossColdMs target 1800 NOT met (2967 with chunk 40); all 6 other targets met. | verify: tsc+i18n green post-cleanup; goal NOT run (F-metric + BUILD_GREEN/CDP pending) | +$0.08 probes (quality/raw/split/bisect/lever + 3 metric runs) | (not committed — stopped on Alex's active codex/polish)

4-pre | 2026-07-15 | ANOMALY (G4) stop, later resolved: a loop firing at ~16:15 found translate.ts mutating mid-preflight (F4 appearing at 16:22 with knowledge-skill phrasing) and stopped without touching anything; the writer turned out to be Alex+Codex, whose F4 landed as b95288d (17:07) on codex/polish together with the branch move, probe word-pool fix, and wordEntryColdMs 1592->1059 re-measure; Alex's "continue" resumed the loop on codex/polish | no verify run (stopped pre-gate) | +$0.00 | (no commit)

4-dup | 2026-07-15 | (second concurrent instance, same iteration — kept for its unique evidence: the flash gloss QUALITY spot-check and the garbage-metric cleanup) F4 adopted + audited (b95288d diff reviewed: concurrency 5, GLOSS_MODEL flash default, asGlossMap fix); es/fr/de->ro gloss quality spot-check on flash PASS (inflected, real function-word equivalents, no English echoes); re-probe articleGlossColdMs 2827ms — still > 1800; retry lever = disableReasoning on gloss calls -> OpenRouter 400 "Reasoning is mandatory for this endpoint and cannot be disabled" (gemini-3.5-flash), and the 400s made the probe record a GARBAGE 89ms metric (instant-fail timings) — edits reverted to HEAD, metric honestly re-probed: 2740ms p50 [2607-2803]. Same fix failed twice -> STOPPED under G4/anomaly; F5 recorded DROPPED (Alex re-scope). Remaining to goal: this metric + BUILD_GREEN + CDP_VERIFIED | verify:iteration PASS (all 6 pins, tsc, i18n) pre-retry; post-revert re-run FAILED on a CONCURRENT slice (teaching.ts 18:41 imports GLOSS_CHUNK_SIZE, export missing from translate.ts — that was instance A's chunk-20 coupling mid-flight, later self-reverted; this instance's src edits were fully reverted to HEAD) | +$0.02 | (no commit — loops/ gitignored on codex/polish)
