# Fast C1/C2 News generation

Date: 2026-07-17  
Current generation version: `article-v5-nitro`

## Decision

An 11-minute article could not reliably meet a 5–10 second cold target. The measured C1/C2 core required 81–95 seconds. The current version preserves C1/C2 language difficulty but reduces reading length to roughly 4–6 minutes.

## Final live measurements

| Level | Previous core | Nitro core | Improvement | Words | Reading time | Full enrichment complete |
|---|---:|---:|---:|---:|---:|---:|
| C1 | 4,061 ms | 2,509 ms | 38% faster | 865 | 5 min | 9,100 ms |
| C2 | 6,646 ms | 2,541 ms | 62% faster | 1,094 | 6 min | 8,827 ms |

The configured 820-word C1 and 950-word C2 targets did not change. The new samples are longer than the earlier 720/921-word samples, so the latency gain does not come from shortening. The validated core is ready for the Workflow publication step at the measured time. The database write and deployed Workflow overhead still need a production measurement after the migration is applied.

Live correlations:

- C1: `8330cd3e-d9fd-45c5-8e14-92aae0ed38da`
- C2: `d1e05ba8-a26e-457a-8ec9-424f078c1ead`

## Changes

1. Removed the model-generated outline. A deterministic translated shared plan takes less than one millisecond.
2. Reduced C1 to three sections and C2 to four sections, with two substantive paragraphs per section.
3. Runs all section Workflow steps concurrently with `Promise.all`; total latency is the slowest section, not the sum.
4. Caps each section request at eight seconds and AI queue waiting at two seconds.
5. Caps publisher-context retrieval at one second for C1/C2. The stored feed headline and description remain the factual floor.
6. Runs deterministic language, structure, length, repetition, conclusion, and CEFR-complexity validation before atomic publication.
7. Moved the model quality audit, key points, tags, and questions into one optional post-publication call.
8. Routes only long-article sections to `google/gemini-3.1-flash-lite:nitro`; optional quality work remains on the stronger existing model.
9. Converts Workflow's one-based attempt count to the zero-based model-router index, so the first production attempt really uses the fast model and retries can use the strict fallback.
10. Changed the cache/job generation version to `article-v5-nitro`, preventing previous model outputs from colliding with the new path.
11. Advanced job attempts receive a 20-second database deadline. Provider failure becomes a visible retry instead of waiting for the old long-job limit.

## Quality retained

The original C1/C2 vocabulary, grammar, idiom, inference, topic-depth, and question blueprints remain. Only word count, paragraph count, and section count were reduced. The background audit still checks language, CEFR alignment, coherence, factuality, and repetition, but audit failure cannot hide an already valid core article.

## Level and language switching

Live production baseline, measured in an authenticated Chrome session before this release:

| Cold switch | Baseline | Final target |
|---|---:|---:|
| German C2 to German B2 | 5,350 ms | Measure after promotion |
| German B2 to English B2 | 2,387 ms | Measure after promotion |

The personalized bundle previously read the same profile four times: feed context, interest topic, saved articles, and native language. The new path reads it once, starts that request concurrently with word history, reuses it for interest/saved/native-language data, and resolves the three personalized topics in one bounded parallel wave. Opening a selector prefetches adjacent levels or remembered language cells; exact selections reuse the in-flight request. Successful results are cached even if the learner switches away, failed requests clear for safe retry, and stale responses cannot replace the currently selected cell.

The final production number is deliberately not estimated. It will be recorded from the same authenticated browser flow after the schema and exact application commit are promoted together.

## Verification

- Live C1 and C2 provider test passed with core assertions of at most 10,000 ms.
- C1: three parallel calls completed in 1,955–2,506 ms; deterministic validation took 2 ms.
- C2: four parallel calls completed in 2,019–2,538 ms; deterministic validation took 2 ms.
- Optional audit and learning support succeeded with five C1 and six C2 questions, without delaying core publication.
- Source retrieval completed in 125 ms in this run and is hard-capped at 1,000 ms for advanced articles.
- Full suite: 153 tests passed, 1 expected failure, and 3 skipped.
- Standalone TypeScript check, translation parity check, production build, Workflow compilation, and font-preload checks passed.

Production remains gated: the application and Supabase migration have not been deployed or applied from this workspace.
