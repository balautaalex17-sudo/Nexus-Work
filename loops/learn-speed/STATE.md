# learn-speed loop — STATE

Branch: feat/final-up
Iteration: 2
Phase: fixes
Budget: max 10 iterations, $2.00 total OpenRouter probe spend, stop after 2 consecutive no-progress iterations
Spend: $0.06
NoProgressStreak: 0

## Evidence flags

BASELINE_DONE: yes
BUILD_GREEN: no
CDP_VERIFIED: no

## Fix queue (top unchecked item = next iteration's work)

- [x] F1 wordEntry caching (module Map + durable per-article + client state) — pins: `entryCache` in src/lib/teaching/translate.ts, `saveArticleEntries` in src/lib/teaching/news/feed.ts — DONE iter 1: repeat 1451ms -> 0ms (module cache); durable layer rides body.entries[langCode] keyed wordEntryKey(word#sentenceHash), action falls through on cache failure; client already had per-occurrence state, now passes articleId
- [ ] F2 language-switch prewarm (after() warm of the new language's feed from setLearnLanguageAction; cron covers all 4 languages) — pin: `prewarmLearnLanguage` in src/actions/teaching.ts AND src/lib/teaching/news/warm.ts
- [ ] F3 Vocabulary gloss-fill off the serve path (after(), cache back to word_knowledge) — pin: `scheduleVocabGlossFill` in src/actions/teaching.ts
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

1 | 2026-07-15 | F1 wordEntry caching (entryCache module Map + wordEntryKey + body.entries durable layer + articleId threaded client->action), sonnet worker, diff audited | verify:iteration PASS, F1 pins ok; re-probe: wordEntryRepeatMs 1451->0ms (target 100 MET), wordEntryColdMs 1592ms (<2000 ok) | +$0.01 | (next commit)
