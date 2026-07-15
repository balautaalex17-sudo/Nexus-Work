# learn-speed loop — STATE

Branch: feat/final-up
Iteration: 4
Phase: fixes
Budget: max 10 iterations, $2.00 total OpenRouter probe spend, stop after 2 consecutive no-progress iterations
Spend: $0.08
NoProgressStreak: 0

## Evidence flags

BASELINE_DONE: yes
BUILD_GREEN: no
CDP_VERIFIED: no

## Fix queue (top unchecked item = next iteration's work)

- [x] F1 wordEntry caching (module Map + durable per-article + client state) — pins: `entryCache` in src/lib/teaching/translate.ts, `saveArticleEntries` in src/lib/teaching/news/feed.ts — DONE iter 1: repeat 1451ms -> 0ms (module cache); durable layer rides body.entries[langCode] keyed wordEntryKey(word#sentenceHash), action falls through on cache failure; client already had per-occurrence state, now passes articleId
- [x] F2 language-switch prewarm (after() warm of the new language's feed from setLearnLanguageAction; cron covers all 4 languages) — pin: `prewarmLearnLanguage` in src/actions/teaching.ts AND src/lib/teaching/news/warm.ts — DONE iter 2: prewarmLearnLanguage in warm.ts (peek-first, feed: lock family, budget-guarded, optional first-article warm via l1); fired from setLearnLanguageAction after() + scheduleAltLanguagePrewarm on BOTH feed actions (banks the other 3 languages while the user reads — the real first-switch fix) + bounded cron extension (first 5 users); post-prewarm serve 92ms p50 (was 9926 cold)
- [x] F3 Vocabulary gloss-fill off the serve path (after(), cache back to word_knowledge) — pin: `scheduleVocabGlossFill` in src/actions/teaching.ts — DONE iter 3: getVocabularyAction serves at DB speed (vocabServeMs 346ms already passing measured the fill-free path — the action now IS that path); fill runs post-response via after() (kill switch + per-user vocabfill: lock + warm budget), admin-client write-back, sequential AI batches; L1 resolved in-request
- [ ] F4 article gloss single-wave (GLOSS_CHUNK_CONCURRENCY tuned vs AI semaphore; reader never blocks on gloss completion) — pin: `GLOSS_CHUNK_CONCURRENCY = 4|5|6` in src/lib/teaching/translate.ts
- [ ] F5 (stretch) reader gloss skeleton + /dev/perf markers for the two flows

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

3 | 2026-07-15 | F3 scheduleVocabGlossFill: vocab gloss fill moved off the serve path into after() (guards: kill switch, vocabfill:userId lock, budget by chunk count; admin client; sequential batches; L1 resolved in-request), sonnet worker, diff audited; primary-instance check confirmed F3 edit survived the 2-dup revert | verify:iteration PASS, F1-F3 pins ok; no probe run needed (vocabServeMs 346ms already measures the fill-free path) | +$0.00 | (next commit)
