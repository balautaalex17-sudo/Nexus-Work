# Audio quality review — 22 July 2026

## Scope and method

The audit covered vocabulary words, conjugated verbs, example sentences, dialogue, short and long articles, speaking prompts, dates, times, currencies, acronyms, punctuation, and accented text in `en-GB`, `en-US`, `es-ES`, `fr-FR`, and `de-DE`. It combined objective waveform checks with blind audio review. Blind identities were disclosed only after scoring pronunciation, regional accent, naturalness, pacing, artifacts, loudness, and completeness.

Generated comparison files and machine-readable results are in the gitignored `active/audio-benchmark/` workspace. The preview-only `/dev/audio` lab reproduces the supported-language and content-profile suites without exposing it in production.

## Problems found

- The configured Azure Speech credential returned HTTP 401 in both local and preview environments. Uncached pronunciation and narration could therefore fail completely, although previously cached Azure clips still played.
- The original path assumed British Azure voices for content in every language. Stored multilingual exercises could be remapped by gender without an explicit locale-aware synthesis profile.
- Words, examples, articles, listening dialogue, and prompts shared one delivery style. Abbreviations, initialisms, symbols, Unicode normalization, and clean terminal punctuation were not handled centrally.
- Locale-formatted money was provider-ambiguous: the Spanish stress sample read `1.250,50 euros` as roughly one million rather than one thousand two hundred fifty.
- Long content had no article narration surface. The Learn listening card showed a simulated timer instead of rendered audio.
- Cache identity omitted content profile, locale, delivery rate, and pipeline version, allowing stale audio to survive meaningful routing changes.
- Multi-block playback did not progressively expose article audio, prebuffer only the next block, or offer a direct retry for a media-load failure.

## Model and voice comparison

Initial matrix: 34/34 clips synthesized successfully across Deepgram Aura-2, Kokoro 82M, xAI Grok Voice, and Microsoft MAI-Voice-2. A second matched-prose round also tested Gemini 3.1 Flash TTS, MiniMax Speech 2.8 HD, Mistral Voxtral Mini TTS, Zyphra Zonos, and Canopy Labs Orpheus.

| Route | Result | Decision |
|---|---|---|
| Azure Neural, existing cache | Mean 8.17/10 on six matched clips | Preserve on cache hit |
| Final practical routes | Mean 8.67/10; won 4/6 blind matches | Use for new synthesis |
| Gemini 3.1 Flash TTS | Often 9–10/10; 5.7–17.3 s and large PCM/WAV | Reject for interactive first audio |
| Mistral Voxtral | Fast, but clipped/missed endings in matched clips | Reject |
| Zonos | 6–7 s with mouth/whisper artifacts | Reject |
| MiniMax 2.8 HD | Variable; named English voices often non-British | Reject as a locale-critical default |
| Orpheus | Natural English, but tested voices were mostly American and 3–6.5 s | Reject for `en-GB` |

Selected listening pairs: Kokoro `bf_emma` / `bm_daniel` for British English, Grok `eve` / `rex` for US English and Spanish, MAI `Soleil` / `Marc` for French, and MAI `Mia` / `Klaus` for German. Content narrators use the clearest locale-specific winner rather than random dialogue voices.

## Processing, delivery, and playback changes

- A central speech plan now owns locale, content type, voice, model, rate, normalization, and a versioned cache identity.
- Delivery rates are vocabulary 0.88, examples 0.98, articles 0.97, listening 1.00, calm prompts 0.94, and shadowing 0.92. Kokoro duration testing confirmed that 0.88 produces a slower word without client-side double-slowing.
- Text is NFC-normalized; whitespace and punctuation are cleaned; common titles, `%`, locale currency, and letter-by-letter initialisms are expanded while known acronyms remain words.
- Clearly marked money is rewritten into locale-specific spoken form. A blind retest rated the corrected Spanish amount 10/10 versus 6/10 raw and confirmed the exact euros/céntimos reading.
- Long narration uses sentence-aware blocks: first block at most 450 characters, later blocks at most 800. Coverage tests prove no loss or duplication across accented text and realistic long monologues.
- Articles synthesize the first block first and warm remaining blocks concurrently. The player keeps positional gaps, buffers only when reached, preloads one next clip after playback starts, preserves speed across clips, and exposes retry/fallback states.
- A stalled provider candidate is capped at 10 seconds. Fallbacks are spread across different models before another voice on the same model is attempted, so one provider outage cannot consume two consecutive 30-second waits.
- Current caches deduplicate simultaneous misses. The new key includes model, voice, locale, content type, rate, format, normalized text, and pipeline version. Existing Azure-keyed clips are checked before replacement synthesis.

## Objective audio results

Accepted matched clips are mono 24 kHz MP3 at 54–160 kbps. True peaks range from −7.1 to −1.3 dBFS, so none clip. Terminal silence is 0.14–0.48 s, preventing cut endings without adding dramatic gaps. Within each final dialogue pair, measured loudness differs by about 0–2.1 LU.

A second device/speed review rendered 30 production-normalized clips: five locales × `0.75×`/`1×`/`1.25×` × full-band/small-speaker proxy. All 30 were complete. Mean blind score was 9.0/10 at `1×`, 8.0/10 at `0.75×`, and 7.5/10 at `1.25×`; the fastest Spanish small-speaker case was the weakest at 5/10 but remained complete. Full-band averaged 8.4/10 and the deliberately band-limited mono proxy 7.93/10.

## Latency

| Condition | Before | Revised |
|---|---:|---:|
| Uncached configured provider | 0.16–0.73 s to HTTP 401, no playable audio | 0.38–2.02 s, mean 1.06 s, playable audio |
| Five-locale normalized stress run | No playable uncached audio | 1.53–5.93 s, mean 3.41 s; one Spanish retest tail reached 6.74 s |
| Three concurrent British recovery probes | 60.9–76.3 s during a stalled same-model fallback sequence | 7.6–8.5 s with the 10 s cap and cross-provider-first order |
| Deployed 30-clip content suite | 147.1 s total; British clips individually reached 60.9–76.3 s | 30.8 s total; every clip completed in 1.03–2.90 s |
| Warm deployed cache | 0.13–0.47 s per clip | 0.12–0.47 s per clip |
| Deployed cached C2 article, Play to audible | No article narration | 1.10 s; media reached `readyState = 4` in 0.64 s |
| Deployed C2 article, throttled 64 KB/s + 400 ms RTT | No article narration | Player in 4.04 s; audible in 11.19 s without error |
| Existing cache | Playable CDN clip | Same clip reused; no resynthesis |
| Long content | No article narration | First block is independent; optional tail cannot block it |

Latency values are request-completion measurements from the six final matched samples, excluding browser/CDN transfer. Cache-hit and deployed time-to-first-play measurements are recorded in the final verification section below.

## Verification

The final local gate passed 201 tests (plus one intentional expected failure and four skips), standalone TypeScript checking, lint, and the 44-page production build. Provider rejection recovery, legacy-cache lookup, segmentation coverage, exact cache identity, locale routing, money normalization, and all 30 device/speed renders have regression evidence. The deployed browser suite produced 30/30 playable clips with no reported synthesis errors; all audio elements reached `readyState = 4`, with durations from 0.85 to 35.57 seconds. A published 1,064-word C2 article exposed a progressive 9:03 narration, changed the real media rate at `0.75×`, `1×`, and `1.25×`, rewound 4.64 seconds on the five-second replay control, and survived rapid pause/resume. Under a forced CDN failure it retained readable text, exposed “Retry this audio clip,” and recovered in 0.78 seconds after unblocking. At 390 px, the player had no horizontal overflow and its three buttons measured 44–46 px; the loading spinner is static under reduced motion.

## Remaining pronunciation limits

- Provider output is nondeterministic; a strong voice can still produce an occasional weaker take, so legacy winners remain valuable.
- Acronym intent is ambiguous without a domain dictionary. The normalizer preserves a small spoken-as-word allowlist and spells other all-cap tokens letter by letter.
- Names and rare loanwords can still need explicit pronunciation overrides. The current OpenRouter speech contract does not expose one portable pronunciation dictionary across every selected provider.
- Unmarked standalone numbers can remain semantically ambiguous; the normalizer rewrites money only when a currency symbol or word makes the intended value certain.
- An unbroken token longer than the block cap cannot be split without corrupting it; the existing test records this rare URL/hash-like limitation.
