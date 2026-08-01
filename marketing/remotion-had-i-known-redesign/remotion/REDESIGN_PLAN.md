# Nexas Work: “Had I Known” Viral TikTok Production Brief

## Final creative decision

The video is a 14.7-second, 1080 × 1920, 30 fps study-desk discovery. One physical desk remains on screen throughout. Higgsfield supplies only the desk, hand, paper, acetate, and contact shadows; Remotion owns every word, answer, annotation, product state, transition, caption, and logo.

The story is not “watch a grammar lesson.” It is “I chose the answer that sounded right, lost the mark, discovered the hidden rule, and Nexas turned that exact error into my next practice.”

## 1. Full storyboard

| Time        | Visuals                                                                                                                                                                                                                                                                  | Animation                                                                                                                                                                                              | Sound design                                                                                                                        | Remotion implementation                                                                                    | Higgsfield asset                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 0.00–1.80   | A real evening desk, Nexas “Mistake File 07,” and the complete exam sentence are visible immediately. A torn charcoal strip says **I LOST THIS C1 MARK.** A handwritten note points to the tempting answer.                                                              | The canvas begins fully readable. A very small camera settle adds life without delaying comprehension. The question stays underneath the hook so the viewer can start solving on frame one.            | Dry paper hit, low impact, then: “No ‘if’. Which answer?”                                                                           | `Hook`, `GrammarQuestion`, persistent `StudyDesk`, frame-driven camera scale.                              | `study-desk.webp`                                 |
| 1.80–4.80   | Three answer slips appear: A “would study,” B “would have studied,” C “studied.” A real student hand hesitates with a pen over the page.                                                                                                                                 | Options stagger in by six frames. A thin decision bar drains. The hand makes restrained indecisive movements. A rough circle commits to A at the end of the hold.                                      | Voice finishes the question. Small option clicks, then deliberate silence and two low decision pulses.                              | `AnswerOption`, `Countdown`, `@remotion/rough-notation`, trimmed and crossfaded `choice-hand.mp4`.         | `choice-hand.mp4`                                 |
| 4.80–6.60   | A rust-red proofreading strip crosses the answer. A **0 / 1** stamp lands. “I picked A. Wrong tense.” B moves out of its answer row and physically completes the original sentence.                                                                                      | The physical strip enters just before the stamp. The correct phrase follows one continuous spring path into the blank; it is never recreated on a separate slide.                                      | Stamp impact, paper drag, reveal voice: “B. Would have studied.”                                                                    | `AnswerReveal`, shared phrase ownership between option B and the sentence, spring motion, rough underline. | `proof-acetate.mp4`                               |
| 6.60–10.80  | The same page becomes a rule map: **Had I known** rearranges into **If I had known**. A pale moss slip reveals **would have + V3** and “Past condition → past result.”                                                                                                   | Only one set of word tokens moves. “If” enters, “Had” becomes “had,” and the words settle into the expanded clause. The result formula underlines itself, then a handwritten “save this pair” appears. | Rule voice: “Had I known means if I had known.” Three paper ticks, soft two-note memory cue, paper-lift cue into the product scene. | `RuleTransformation`, `interpolate`, `spring`, rough highlight and underline.                              | Reuses `study-desk.webp`; no new generated scene. |
| 10.80–14.00 | A Nexas analysis sheet lifts onto the desk: **Mistake → Analysis → Weak skill → Next practice → Progress**. Values are specific: “would study,” “Result tense mismatch,” “Third conditional inversion,” “3 similar transformations ready,” and “Tracked as you improve.” | The sheet enters once. A red-to-green rail grows through five numbered rows; each row arrives on its matching click. The final line reads: **Nexas remembers what you miss.**                          | Paper lift, five restrained analysis clicks, warm completion chime. No sales voiceover.                                             | `CTA` with sequential `AnalysisRow` components and a frame-driven causal rail.                             | Reuses the locked desk plate.                     |
| 13.87–14.70 | The green progress rule travels upward and becomes the red hook accent. The product sheet dissolves back into the original exam page.                                                                                                                                    | Camera, hook, question, background, and overlays reconstruct the exact opening pixel state. Frame 440 and frame 0 have matching SHA-256 image hashes.                                                  | Final paper touch; the audio bed fades to zero before the join.                                                                     | `LoopTransition`; exact first/final visual state, not a wipe to a merely similar frame.                    | Reuses the locked desk plate.                     |

## 2. Exact Higgsfield prompts

Higgsfield contains no text, logo, UI, answer, or important information. All generated clips are silent.

### Asset A: locked study-desk plate

**File:** `public/visuals/study-desk.webp` (production-optimized from the selected Higgsfield PNG)

**Model/settings:** Recraft V4.1, 9:16, 2K, standard, four candidates. Palette: `#FDFCF8`, `#2C2C24`, `#5D7052`, `#8F5E35`, `#A85448`, `#E6DCCD`.

```text
Photorealistic overhead 90-degree view of an evening study desk belonging to an 18-year-old preparing for a Cambridge C1 English exam. A large completely unprinted warm-white A4 sheet dominates the center in portrait orientation, almost square to camera with less than two degrees rotation, its top edge near 16 percent of the frame and bottom edge near 85 percent. Keep the entire middle of the sheet clear for later motion graphics. Around only the outer edges: a dark moss-green fabric pencil case at upper left, sharpened graphite pencil, black fineliner, a small stack of blank off-white revision cards, one narrow translucent rust-red acetate strip resting at far left, subtle eraser crumbs, and a ceramic mug cropped at upper right. Natural window light from upper left, soft realistic shadows, visible paper fibres, restrained moss green, clay, cream and charcoal palette, premium 35mm editorial documentary photography, slightly imperfect but intentional real student desk. No people, no hands, no writing, no printed lines, no letters, no numbers, no logos, no brands, no interface, no legible text, no watermark, no fantasy objects, no excessive bokeh, no glossy advertising look.
```

### Asset B: hesitant answer-choice hand

**File:** `public/visuals/choice-hand.mp4`

**Model/settings:** Seedance 2.0, image-to-video, 9:16, 4 seconds, 1080p, standard mode, high bitrate, generated audio off. The selected desk is both start and end reference.

```text
Use the supplied desk image as an exact locked environment. Fixed 90-degree overhead camera. A real 18-year-old student's right hand in a simple charcoal-grey knit sleeve enters from the lower right holding the existing black fineliner. The hand moves with small natural hesitation above the lower-middle of the blank paper, makes two restrained indecisive motions, taps the paper once near the center-right, draws no mark, then exits before the final frame. Keep the paper perfectly blank and preserve every desk object, paper edge, shadow direction, color and composition from the reference. No writing, letters, numbers, symbols, logos, interface, extra fingers, object morphing, camera cut, zoom, lighting change or new prop. Realistic human timing, premium documentary footage, silent.
```

Production note: the model introduced a tiny pen mark near the end despite the negative instruction. Remotion trims before that frame and crossfades back to the clean locked plate.

### Asset C: proofreading acetate reveal

**File:** `public/visuals/proof-acetate.mp4`

**Model/settings:** Seedance 2.0, image-to-video, 9:16, 4 seconds, 1080p, standard mode, high bitrate, generated audio off. The selected desk is both start and end reference.

```text
Use the supplied desk image as an exact locked environment. Fixed 90-degree overhead camera. From frame left, a real student's hand in a charcoal-grey knit sleeve slides the existing narrow translucent rust-red proofreading acetate strip quickly across the center of the blank A4 page, pauses decisively for half a second, then pulls it down and out so the final frame returns to the untouched desk plate. Preserve realistic refraction, paper pressure and soft contact shadows. Keep the page completely blank and preserve every desk object, paper edge, light direction, color and composition. No text, writing, marks, letters, numbers, logos, interface, extra fingers, object morphing, camera cut, zoom, lighting change or new prop. Premium documentary footage, silent.
```

## 3. Remotion animation plan

### Composition

- Composition ID: `HadIKnownTikTokViral`
- 1080 × 1920, 30 fps, 441 frames, 14.7 seconds
- `GrammarShortProps` is validated by Zod. A Zod schema is a runtime contract that rejects malformed template data before rendering.
- All motion is calculated from the current frame with `interpolate` or `spring`; there are no CSS keyframes or browser-time animations.

### Component structure

```text
HadIKnownVideo
├── StudyDesk
│   ├── locked plate
│   ├── hesitant hand clip
│   └── proofreading acetate clip
├── Hook
├── GrammarQuestion
├── AnswerOption × 3
├── Countdown
├── AnswerReveal
├── RuleTransformation
├── CTA
│   └── AnalysisRow × 5
├── LoopTransition
├── CaptionTrack
└── AudioDesign
```

### Reusable template fields

The next grammar short only needs new data for `level`, `hook`, sentence lead/tail, three options, wrong and correct indices, inverted clause, expanded clause, result formula, analysis label, weak skill, and next-practice count. The desk, safe zones, captions, answer travel, token transformation, Nexas analysis rail, sound map, and loop remain reusable.

### Transition and effects rules

- One coordinate system: no slideshow cuts and no replacement rule card.
- Semantic movement: option B becomes the sentence answer; the inverted clause becomes the expanded clause.
- Physical/generated motion sits below deterministic information, so generated artifacts can never alter the lesson.
- Rough annotations are selective: one circle, one cross-out, one underline, two handwritten notes.
- Primary copy stays left of the TikTok action rail and above the lower caption/description region.
- The final loop is an exact state reconstruction, not a flash or recap screen.

## 4. Retention analysis

| Scene          | Retention job                                    | Why it should hold attention                                                                                                                                                                                                  |
| -------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hook           | Create a curiosity debt in frame one.            | “I lost this C1 mark” combines loss aversion, exam specificity, and a visible unanswered sentence. Nexas is already part of the discovery, not an end card.                                                                   |
| Challenge      | Turn passive viewing into a prediction.          | Three concrete answers and a draining bar invite a choice. The real hesitant hand supplies continuous human motion while the viewer thinks.                                                                                   |
| Mistake reveal | Deliver an emotional reset.                      | The 0/1 stamp and “I picked A” preserve the viewer’s agency: the video reveals a relatable student error instead of pretending the viewer tapped incorrectly. The correct phrase then resolves the original blank.            |
| Explanation    | Convert surprise into save value.                | The words physically expose the hidden `if`, then the compact formula creates a screenshot-worthy rule. Motion slows here on purpose so the rule can be encoded.                                                              |
| Nexas          | Pay off the brand promise with product behavior. | Nexas does not claim to be smart; it visibly classifies this exact mistake, names the weak skill, queues similar practice, and tracks improvement. That makes “Nexas knows what I don’t know” understandable without ad copy. |
| Loop           | Remove the psychological ending.                 | The progress rail becomes the original red hook and returns to a pixel-identical first frame, encouraging an unnoticed replay and a second attempt at the question.                                                           |

The structure follows TikTok’s official emphasis on vertical safe framing, early hooks, movement, text overlays, sound, and a clear hook/body/close progression: [TikTok Creative Codes](https://ads.tiktok.com/business/en/creative-codes?redirected=1) and [TikTok Creative Tips](https://ads.tiktok.com/business/library/7TopCreativeTips.pdf).

## Critique loops completed

### Loop 1: TikTok growth

- Removed the empty first frame; the full hook and task now exist at `00:00`.
- Kept a genuine 2.5-second decision window, but filled it with restrained hand motion and timer pressure.
- Moved the wrong-answer payoff to 4.8 seconds and added an attention reset at every major beat.
- Removed recap, download CTA, feature claims, and any second explanation of the same rule.

### Loop 2: premium motion design

- Rejected scene-to-scene generated backgrounds in favor of one locked editorial desk.
- Trimmed the generated pen-mark artifact and crossfaded both live-action plates cleanly.
- Replaced duplicated mid-transition tokens with one continuous rearrangement.
- Kept texture and imperfection physical while all information remains crisp, deterministic Remotion type.
- Avoided glossy gradients, floating 3D icons, generic badges, morphing UI, and generated handwriting.

### Loop 3: Nexas product design

- Integrated Nexas in the opening “Mistake File,” not only in the last three seconds.
- Made the final product state causal and specific: wrong answer, analysis, weak skill, next practice, progress.
- Added a connected red-to-green analysis rail to show one system action rather than five unrelated feature rows.
- Ended on “Nexas remembers what you miss,” with no sales CTA, price, or app-store language.

## Final production checks

- First and last rendered frames are pixel-identical.
- Generated assets contain no required text, UI, or branding.
- The only generated artifact was excluded before compositing.
- Voice clips play at their natural duration; none are speed-compressed.
- Final output measures `-16.57 LUFS` and `-1.49 dBTP` against a `-16 LUFS` / `-1.5 dBTP` target, with H.264/AAC encoding and fast-start enabled.
