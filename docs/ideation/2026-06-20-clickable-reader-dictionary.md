# Ideation — Clickable-translation reader + personal dictionary

Date: 2026-06-20 · Mode: repo-grounded (Teaching Mode feature) · Run: inline (effort-reduced; no agent fan-out)
Seed idea (Alex): "news on a topic you like, every word clickable → see the translation in your language, a dictionary you can add to, and you can add an expression / multiple words."

## Grounding

This sits inside **Teaching Mode** ([docs/teaching-mode-roadmap.md](../teaching-mode-roadmap.md)). It is the concrete shape of three things already in that plan: the **i+1 input reader** (Slice 2, gloss-on-hover), the **Personal Notebook + L1 contrastive layer** (Slice 4), and the **Language Graph** (Slice 3, the known-word model). The seed idea is the well-proven LingQ / comprehensible-input loop: read real leveled content → tap a word → instant translation → save it → it returns for review. This artifact finds the strongest *adjacent* ideas and prunes the rest. It does not replace the roadmap; it sharpens the reader + dictionary surface.

## Axes (what the surface is made of)

1. **Input source** — where the text comes from (news feed, generated, bring-your-own).
2. **Word interaction** — what happens when you tap a word (translation, definition, audio).
3. **Saving** — adding single words AND multi-word expressions to a personal dictionary.
4. **From saved → learned** — turning looked-up items into actual acquisition (SRS, production).
5. **L1 / translation depth** — how much native-language help, and weaning off it.

---

## Survivors (the ideas worth keeping)

### 1. Clickable word with instant L1 translation + tap-to-expand  *(axis: word interaction)*
Tap any word → a small popover shows the translation in your language immediately; tap again to expand (full definition, an example sentence from real usage, and audio). The fast path is one tap = one translation; depth is opt-in.
**Basis:** direct (the seed idea) + external (LingQ, Kindle Word Wise prove the one-tap lookup loop). **Why it matters:** removes the dictionary-switching friction that kills reading flow — the single biggest reason learners abandon real texts.

### 2. Word-status model wired to the Language Graph  *(axis: from saved → learned)* ⭐
Every word has a state: **new / learning / known / ignored**. Tapping a word marks it "learning"; reading it later without tapping nudges it toward "known." Words render subtly by status (new = highlighted, learning = faint underline, known = normal), so **the text itself shows your progress** and your "known words" count IS your eRVS.
**Basis:** external (LingQ's word-status system is its #1 retention driver) + direct (this is the Language Graph made visible). **Why it matters:** the dictionary stops being a dead word-list and becomes the live progress model — the highest-leverage idea here, because it powers coverage gating, the reader's difficulty, and the headline metric at once.

### 3. Save single words AND multi-word expressions (select a span)  *(axis: saving)*
Tap a word to save it; **drag/select across several words to save a phrase or expression** ("make up your mind", "as far as I'm concerned"), with the sentence it appeared in stored as context. This is exactly the seed's "expression or multiple words."
**Basis:** direct (seed) + external (the lexical approach: chunks/collocations matter more than isolated words). **Why it matters:** fluency comes from chunks, not single words — saving expressions is what separates this from a flashcard app.

### 4. Personalized daily reading feed on your topics, leveled to i+1  *(axis: input source)*
Pick topics you care about (football, tech, travel). Each day you get a few short pieces, real news rewritten to your level (95-97% known-word coverage), waiting like a playlist. No hunting for material.
**Basis:** direct (seed: "news on a topic you like") + external (content-based learning; Spotify-style feed). **Why it matters:** topic interest is the strongest engagement lever, and "always something waiting at my level" removes the daily decision cost that causes churn.

### 5. Saved items flow into review and into speaking  *(axis: from saved → learned)*
Looked-up words and saved expressions automatically enter spaced review, and saved chunks become **speaking targets**: the conversation block asks you to actually use this week's saved expressions. Lookup → review → production, one pipe.
**Basis:** reasoned (a saved word you never use again is forgotten; SLA says production under retrieval is where it sticks) + direct (reuses `mistake_log`/graph + the speaking stack). **Why it matters:** closes the loop from passive lookup to active mastery — the difference between "I recognize it" and "I can say it."

### 6. Bring-your-own-content  *(axis: input source)*
Paste any article, URL, or song lyrics and get the same clickable-translate + save experience, not just the curated feed.
**Basis:** direct (seed implies real content) + external (LingQ import). **Why it matters:** turns the entire internet into leveled, mineable input — and learners read more when it's content they chose themselves.

### 7. Translation-depth toggle (wean off L1)  *(axis: L1 / translation depth)*
Lower levels: tap shows the native-language translation. As you level up, the default shifts to an **in-language i+1 definition + example** (no L1), then to no help. The crutch fades on purpose.
**Basis:** reasoned (permanent translation keeps you translating in your head instead of thinking in the language) + direct (pairs with the L1 layer in Slice 4). **Why it matters:** keeps the feature from capping the learner at intermediate, which is exactly where translation-dependent learners stall.

---

## Rejected (with reasons)

- **Gate the dictionary on repeated clicks** (only "promote" a word after you tap it 3x) — over-engineered; saving should be explicit and effortless. Auto-collecting looked-up words is enough (folded into #2/#5). The repeat-click gate adds friction and logic for little gain.
- **Audio-first as a separate feature** — not distinct; it's the existing listening block with the same clickable transcript. Keep it as an *extension* of #1, not its own idea.
- **"Remove the dictionary app entirely"** — that's an architecture note (the reader builds the dictionary), not an idea; folded into #5.
- **Auto-translate the whole article into L1 on demand** — undercuts acquisition (learners read the translation, not the target language); the per-word + tap-to-reveal-sentence path preserves the desirable difficulty. Out.

---

## Read of the field

The core seed (#1, #3, #4) is solid and low-risk — it's a proven loop and already half-specified in the roadmap. The **leverage** is in #2 (word-status = the Language Graph made visible): build the reader so that *every tap and every read updates the known-word model*, and the same feature delivers the dictionary, the progress metric (eRVS), and the coverage gating for the next article. #5 (saved → spoken) and #7 (wean off L1) are what make it a *teacher* and not just a reader.

## Handoff

Strongest single direction to define next: **#2 — the word-status reader wired to the Language Graph** (it subsumes the dictionary and powers everything downstream). Route it through `ce-brainstorm` to pin the word-status rules, the save-expression UX, and how status updates feed coverage/eRVS — then `ce-plan`. It slots into Slice 2 (reader) + Slice 3 (graph) + Slice 4 (notebook) of the teaching-mode roadmap rather than being a new track.
