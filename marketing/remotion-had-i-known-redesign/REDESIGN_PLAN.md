# Had I Known: Nexas Product TikTok

## Creative thesis

This is not a grammar slideshow and not an AI study-film ad. It is a 15-second product story:

`Student answer -> Nexas detection -> exact weakness -> targeted practice -> improvement`

The real Nexas interface is visible from frame one. The challenge, diagnosis, explanation, and next practice all happen inside one persistent product viewport, so the viewer remembers the app that understood the mistake.

## Final storyboard

| Time | Visuals | Motion and interaction | Sound design | Remotion implementation | Higgsfield asset |
| --- | --- | --- | --- | --- | --- |
| 0.00-0.87 | Nexas branding, a real exercise screen, and the hook `I knew this C1 rule. Still lost the point.` are already visible. | The product viewport settles by 1.4 seconds. The hook holds without a typewriter effect. | Restrained two-note product signal. No voice competing with the hook. | `HookText` over `ProductFrame`; actual `nexas-exercise.png` capture underneath. | None. |
| 0.87-2.00 | The C1 key-word transformation enters inside Nexas. Options appear in rapid succession. | One coherent card rises 28 px. A, B, and C enter six frames apart. | Three quiet UI ticks. | `GrammarCard`; all choices remain real Remotion text. | None. |
| 2.00-4.93 | The viewer gets time to answer `Had I known the exam was today, I ___ last night.` | A deterministic cursor moves to A. The choice highlights at 4.07 seconds. The decision bar drains toward the reveal. | Natural question narration, one selection click. | Frame-based cursor, option state, progress rail, and captions. | None. |
| 4.93-6.53 | A turns red, B turns green, and `0 / 1` lands with `Your mistake: Conditional inversion`. | The diagnosis drawer rises directly from the answer. A red scan line crosses it once. | Low error hit, then a cleaner Nexas detection signal. Reveal narration. | `MistakeReveal` overlaps the original answer instead of cutting to a new slide. | None. |
| 6.53-11.47 | `Nexas found why.` The app reveals weak skill, mistake pattern, rule, and next practice one at a time. | The product camera has lifted 92 px. Analysis rows enter at 6.60, 7.73, 8.93, and 10.07 seconds. | One light UI confirmation for each new row. Rule narration at 7.57 seconds. | `NexasInsight`; four data rows share one analysis panel and one progress rail. | None. |
| 11.47-15.00 | `Practise the weakness, not the whole chapter.` Three generated transformations appear, followed by `Mistake -> Practice -> Improvement`. | Practice items enter 0.4 seconds apart. The progress connection advances through all three stages by 14.53 seconds. | Three quiet generation ticks and a restrained completion interval. | `ProgressLoop`; final state holds long enough for a screenshot or save. | None. |

## Higgsfield asset decision

### Required assets

None in the final master.

This is deliberate. The earlier generated desk, hand, paper, and transition footage made Nexas feel like an advertisement layered over stock imagery. The real product captures now provide the only environmental context. Remotion owns every important pixel, so text, UI, timing, and brand fidelity remain deterministic.

### Optional supporting texture, not used in the master

If a future export needs slightly more tactile grain, generate only this single static overlay and keep it below 4% opacity:

**Higgsfield prompt**

> Macro photograph of warm off-white uncoated exam paper, perfectly flat and front-facing, extremely subtle natural fibres and tiny tonal variation, even soft daylight, seamless edge-to-edge material study, premium editorial print texture, neutral colour, no depth, no shadows, no objects, no writing, no graphics, no folds, 9:16 vertical, 4K, photorealistic material scan.

**Negative prompt**

> text, letters, numbers, logo, watermark, handwriting, stationery, desk, student, hands, pen, notebook, cinematic lighting, dramatic shadow, lens flare, bokeh, colour cast, torn edges, wrinkles, stains, generated UI.

No video prompt is needed. Physical motion would compete with the product interaction.

## Remotion architecture

### Reusable components

- `ProductFrame`: persistent Nexas shell, real screenshot layers, brand lockup, active phase indicator, and product camera movement.
- `HookText`: loss-aversion hook with a fixed first-frame hierarchy.
- `GrammarCard`: question, answer states, countdown rail, and deterministic pointer interaction.
- `MistakeReveal`: wrong-answer state and immediate Nexas diagnosis.
- `NexasInsight`: progressive weak-skill, pattern, rule, and recommendation analysis.
- `ProgressLoop`: generated practice queue and Mistake -> Practice -> Improvement model.
- `CaptionTrack`: timed caption objects rendered above the TikTok control-safe area.
- `AudioDesign`: UI sound bed and untampered narration placement.

### Reusable template props

The composition accepts `level`, `hookLead`, `hookPayoff`, `question`, three `options`, `studentPick`, `correctPick`, `mistake`, `weakSkill`, `pattern`, `explanation`, and `recommendation`. A new grammar short therefore changes content data, not motion code.

### Motion rules

- 1080 x 1920, 30 fps, exactly 450 frames.
- Every animation is derived from `useCurrentFrame()` and `interpolate()`.
- No CSS animation, random movement, typewriter text, simulated camera shake, paper wipe, or generative transition.
- No full-screen scene cut. The persistent Nexas viewport changes state while the product camera lifts once after the hook.
- State changes use 10-17 frame easing windows. Information holds long enough to read at phone scale.
- Red is reserved for the lost point. Green is reserved for correct, understood, or generated next-step states.
- Actual Nexas screenshots are muted behind the focused UI overlay, preserving authenticity without making small screenshot text compete with the story.

## Retention analysis

### 0-2 seconds: curiosity plus immediate context

The complete emotional contradiction is visible in frame one: the student knew the rule but still lost the point. Nexas is also visible immediately, so brand memory begins before the lesson. The product card starts entering before the hook leaves, avoiding a setup-only opening.

### 2-5 seconds: viewer agency

The viewer is given a real, answerable C1 problem and just over two seconds to choose. A visible cursor selects the plausible wrong answer, matching the viewer's likely mistake without pretending to show a cinematic student. The decreasing decision rail creates a deadline.

### 5-7 seconds: emotional reset

The simultaneous red A, green B, and `0 / 1` state creates the strongest visual contrast in the video. `NEXAS DETECTED` immediately reframes the failure as useful information, which opens the next curiosity gap: what exactly did Nexas notice?

### 7-11.5 seconds: progressive explanation

The app does not dump a rule card. It reveals four increasingly valuable layers: weak skill, equivalence pattern, reusable rule, and next exercise. Each row answers the previous question and introduces the next one, creating a reason to stay for the recommendation.

### 11.5-15 seconds: product payoff

The final state proves that analysis changes what happens next. Three concrete inversion patterns appear, then the full Mistake -> Practice -> Improvement model completes. The stable final frame is useful to save or share without adding a sales CTA.

## Three applied critique loops

### Loop 1: TikTok growth

**Risk found:** the first analysis state briefly contained only a heading, creating a possible drop around 6.7 seconds.

**Applied improvement:** the weak-skill row now arrives with the panel, the old mistake drawer exits earlier, and every later second adds a new diagnostic fact.

### Loop 2: premium motion design

**Risk found:** once the hook left, the product sat too low and left an accidental dark gap. The previous generated desk, paper, hand, and transition assets also looked like AI stock.

**Applied improvement:** the viewport now performs one restrained 92 px camera lift, while all generated footage and decorative paper motion were removed. Composition now relies on real captures, editorial typography, state change, and consistent spatial logic.

### Loop 3: Nexas product clarity

**Risk found:** phrases such as `personal learning signal` sounded like generic SaaS advertising.

**Applied improvement:** the persistent brand line is now `MISTAKE -> NEXT PRACTICE`, and the analysis states exactly what the app did: `It separates the rule you knew from the tense you missed.` The final frame repeats the unique promise: `Every mistake tells Nexas what you need next.`

## Acceptance criteria

- Nexas and the core conflict are identifiable in frame one.
- The viewer can answer before the reveal.
- The wrong choice, correct choice, diagnosis, rule, and generated practice are readable on a phone.
- Product identity remains persistent rather than arriving as an ending logo.
- No generated text, logo, UI, fake screenshot, student footage, desk shot, hand shot, or paper transition is present.
- The final H.264 export is 15 seconds, 1080 x 1920, 30 fps, and includes AAC audio normalized for social playback.
