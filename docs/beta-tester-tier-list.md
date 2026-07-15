# Nexas Work — Beta Tester Guide & Scorecard


## Contents

1. What this app actually does
2. How to use this guide
3. Grading criteria
4. Test accounts
5. 🔴 Must Work — getting in, generating a question, getting graded
6. 🟠 Core Feature — Exam Practice, broken down part by part
   - Reading & Grammar, every exam's every part
   - Listening, every exam's every part (deep dive)
   - Writing, every exam's task types
   - Speaking, every exam's every part (deep dive)
   - Mistakes, Dashboard, Study Plan, Mock Exams, Account & Settings
7. 🟡 Important Extra — Learn: practicality and translation accuracy
8. 🟢 Nice-to-Have — Classroom
9. ⚪ Everything Else — phones, other languages, look & feel
10. Exam × skill coverage tracker (tick off as you go)
11. 🎁 Extra Practice Features (easy to miss)
12. Things that are supposed to work this way
13. How to report a problem

---

## What this app actually does

Nexas Work is really three apps in one, sharing a single login:

1. **Exam Practice** — Generate practice questions for real language exams (Cambridge
   English: KET, PET, FCE, CAE, CPE; IELTS Academic and General Training; six levels of
   the Spanish DELE exam; six levels of the French DELF/DALF exam; and the American TOEFL
   exam), answer them, and get graded — including AI-graded writing and speaking.
2. **Learn** — A separate, more casual way to pick up English, Spanish, or French: read
   real news stories written at your level, tap any word to see what it means, save words
   to remember, and have short spoken conversations about what you read.
3. **Classroom** — For teachers: create a class, invite students with a join code, assign
   homework, and see everyone's grades in one place.

Please test all three, not just Exam Practice — most testers never get to Learn or
Classroom, and that's exactly where bugs hide.

## How to use this guide

Go through each section below, actually doing the thing described (don't just look at the
screen — click, type, record your voice, wait for things to load). For each item:

- Tick the box if it worked the way you'd expect.
- If something felt off, broke, or confused you — don't just tick it — write it down
  using the bug report format near the bottom of this guide.

There are a LOT of exam/part combinations in this app. Nobody tests them all in one
sitting — use the coverage tracker near the end to spread the work across sessions
without missing anything.

## Grading criteria

Use these three simple scales.

### 1. How important is this?

The sections below are already sorted by this.

| Priority | In plain terms | How often to test it |
|---|---|---|
| 🔴 **Must Work** | If this breaks, the app is basically unusable, unsafe, or lying to you (wrong score, lost work). | Every single time you open the app. |
| 🟠 **Core Feature** | This is the main reason someone would use the app. | Every session. |
| 🟡 **Important Extra** | A real feature people will use and enjoy, but the app still "works" without it. | Most sessions. |
| 🟢 **Nice-to-Have** | Secondary flows, extra features. Annoying if broken, not dangerous. | When you have time. |
| ⚪ **Everything Else** | Look-and-feel, other languages, phone screens, small details. | Sweep through occasionally. |

### 2. How well did it actually work?

Give each section one overall grade using this scale:

| Grade | Meaning |
|---|---|
| **A — Excellent** | Worked perfectly. Fast, clear, no complaints. |
| **B — Good** | Worked, with one small annoyance (a bit slow, slightly confusing wording). |
| **C — Okay** | Worked eventually, but you had to retry, wait a long time, or figure out something that shouldn't need figuring out. |
| **D — Poor** | Mostly broken. You could technically finish, but it fought you the whole way. |
| **F — Failed** | Did not work at all — crashed, froze, gave an obviously wrong result, or you got stuck with no way forward. |
| **— Not tested** | You didn't get to try it this round. |

### 3. How serious is a specific problem?

Use this when you write up an individual bug (see "How to report a problem" below).

| Severity | Plain description |
|---|---|
| 🔴 **Blocker** | Stops you from using the app, or gives you a wrong result you might actually believe (wrong score, wrong grade, lost answers, a bad translation you'd trust). |
| 🟠 **Major** | An important feature doesn't do what it's supposed to. |
| 🟡 **Minor** | Confusing, ugly, or annoying — but you can work around it. |
| ⚪ **Nitpick** | A tiny wording or visual detail that isn't really a problem. |

---

## Test accounts

- **General testing (Exam Practice & Learn):** `test@nexuswork.app`, password
  `NexusDemo2026!`
- **Classroom — teacher:** `teacher@nexuswork.app`, password `NexusDemo2026!`
- **Classroom — student:** `student@nexuswork.app`, password `NexusDemo2026!`
- The teacher/student pair above is **already set up for you**: the teacher already has a
  class, the student has already joined it, and there's already some homework assigned
  plus one graded submission — so you can jump straight into testing the gradebook and
  homework flow without setting any of it up yourself. Separately, also try creating a
  brand-new class from scratch (you can switch `test@nexuswork.app` into teacher mode to
  do this) to test that setup flow too.
- You'll be sent to a login screen if you try to open most pages while logged out —
  that's expected, not a bug.

---

## 🔴 Must Work — Getting in, generating a question, getting graded

### Signing in
- [ ] Creating a new account with an email and password works and logs you straight in.
- [ ] Logging in with the right password works; the wrong password shows a clear message
      (not a blank screen or a crash).
- [ ] Logging out really logs you out — going back or refreshing the page shouldn't log
      you back in.
- [ ] "Forgot password": you can request a reset email, follow the link, set a new
      password, and log in with it.
- [ ] Closing the browser tab and reopening the site keeps you logged in.

### Getting a practice question generated
- [ ] Picking any Reading or Grammar exercise and generating one works without an error.
- [ ] Picking a Listening exercise generates one, **and the audio actually plays** (it
      shouldn't get stuck saying "Preparing audio…" forever).
- [ ] Picking a Writing exercise gives you a real prompt with a word count / instructions.
- [ ] Picking a Speaking exercise asks for microphone permission, plays a voice asking you
      questions, and records your spoken answers.
- [ ] If generating a question ever fails, you get a clear message and a way to try again
      — never a blank page or scary technical error text.
- [ ] Generating feels reasonably quick (a few seconds for most types). Listening and the
      longer combined tasks can take up to about a minute — that's normal, not a bug, as
      long as it does finish.

### Submitting an answer and getting graded
- [ ] After you submit, the score you get actually matches what you got right and wrong.
- [ ] Each individual question shows correct/incorrect accurately.
- [ ] Answers that are worded differently but mean the same thing aren't unfairly marked
      wrong.
- [ ] Your completed attempt is saved — if you check your history afterward, it's there
      with the same score.
- [ ] Writing you submit gets real, specific feedback with scores — you should never see
      a permanent message saying the AI couldn't grade it.
- [ ] Speaking you submit gets graded on everything it promises (including pronunciation)
      — it shouldn't hang forever "grading."

### Getting around the app
- [ ] Every menu item takes you to the page it's named after — on both a computer and a
      phone screen.
- [ ] There's always a way back from any screen — you never get stuck.
- [ ] You never land on a broken "page not found" screen during normal use.
- [ ] Anything you finish or save (an attempt, a saved word, joining a class, a settings
      change) is still there if you refresh the page.

### On a phone
- [ ] Everything above still works properly on a phone-sized screen — nothing
      overlapping, cut off, or impossible to tap.

**Overall grade for this section:** ___
**Problems found:** ___

---

## 🟠 Core Feature — Exam Practice, part by part

This is the biggest section on purpose — this app covers a huge number of real exams, and
every one of them is made of several distinct question types ("parts"). A bug hiding in
one specific part of one specific exam is easy to miss if you only ever test the first
thing you see. Work through each block below at least once, and use the coverage tracker
near the end of this guide to spread testing across all the exams over time.

### First, the general behavior (applies to every part of every exam)
- [ ] The practice picker correctly lists every exam (Cambridge KET/PET/FCE/CAE/CPE,
      IELTS Academic and General Training, six DELE levels, six DELF/DALF levels, TOEFL)
      and only shows the question types that exam actually has.
- [ ] Once generated, a question clearly tells you which exam and which part it belongs
      to, with sensible instructions before you start answering.
- [ ] After submitting, you get a clear explanation for each answer — and if you've set
      your native language in Settings, that explanation is written in your own language.
- [ ] Clicking "practice another like this" gives you a genuinely new question, every
      time, not a repeat.
- [ ] You can paste in your own text and get a practice exercise generated from it, and
      separately, build a practice drill from your own list of words — both generate and
      get scored properly.
- [ ] The placement test grades you and visibly updates your level afterward.

---

### 📖 Reading & Grammar — every exam, every part

**Cambridge (KET / PET / FCE / CAE / CPE) — 7 parts, same structure at every level,
difficulty scales up from KET (easiest) to CPE (hardest):**
- [ ] **Part 1 — Multiple-choice cloze.** A short text with gaps; you choose the best word
      (A/B/C/D) for each gap from very similar-looking options. Check: the "wrong" options
      genuinely feel wrong once you read the sentence, not equally valid.
- [ ] **Part 2 — Open cloze.** Same idea, but you type in the missing word yourself with no
      options given. Check: the intended answer is a normal, obvious word — not something
      only the app's own answer key would guess.
- [ ] **Part 3 — Word formation.** You're given a root word in capitals and must change its
      form (e.g. turn "happy" into "happiness" or "unhappily") to fit the gap.
- [ ] **Part 4 — Key word transformation.** Rewrite a sentence using a given word, keeping
      the exact same meaning, within a strict word count. Check: the intended answer
      actually fits the word-count rule and doesn't change the given word's form.
- [ ] **Part 5 — Reading multiple choice.** A longer passage (often a story); answer
      comprehension questions about it.
- [ ] **Part 6 — Gapped text.** Whole paragraphs have been removed from an article; put
      them back in the right place (one extra paragraph is a decoy and shouldn't be used).
- [ ] **Part 7 — Multiple matching.** Several short sections; match statements/questions to
      the section they belong to (the same section can be a correct answer more than once).

**IELTS (Academic & General Training) — 3 reading styles, same for both variants:**
- [ ] **True / False / Not Given.** Decide whether each statement agrees with the passage,
      contradicts it, or simply isn't mentioned. Check: "Not Given" answers are genuinely
      absent from the text, not just implied.
- [ ] **Matching Headings.** Pick the best heading for each paragraph from a longer list of
      headings (so some headings are never used).
- [ ] **Completion.** Fill in notes/a summary using words taken directly from the passage,
      without going over the stated word limit per gap.

**Spanish DELE (all six levels, A1 through C2) — 3 reading styles, same structure at every
level, only the difficulty of the Spanish changes:**
- [ ] **Relacionar (matching).** Match short statements to the text they describe.
- [ ] **Completar el texto (gapped text).** Put six removed paragraphs back into a text
      (one extra paragraph is a decoy).
- [ ] **Rellenar huecos (multiple-choice cloze).** Fill each gap with the best of four
      Spanish options.
- [ ] The Spanish itself reads naturally for a native Spanish speaker, not like translated
      English — and gets noticeably more advanced from A1 up to C2.

**French DELF (A1–B2) / DALF (C1–C2) — 2 reading styles, same structure at every level:**
- [ ] **QCM (multiple choice).** Read a passage, answer multiple-choice questions.
- [ ] **Associer (matching).** Match statements to the text/section they describe.
- [ ] The French itself reads naturally for a native French speaker, not like translated
      English — and gets noticeably more advanced from A1 up to C2.

**TOEFL — 1 reading style:**
- [ ] **Multiple choice**, based on an academic-style passage, American English spelling
      and register.

---

### 🎧 Listening — every exam, every part (test this thoroughly, it's high-risk)

Listening has the most ways to go subtly wrong, since it depends on real generated audio.
For **every** listening exercise you try, in addition to the specific checks below, always
also check these general things:
- [ ] The audio actually starts playing when you press play, without a long unexplained
      delay, and finishes properly (doesn't cut off mid-sentence).
- [ ] You have real playback controls: play/pause, dragging to any point in the audio,
      changing the playback speed, adjusting the volume, and seeing how much time is left.
- [ ] If two or more people are speaking, **each speaker has a clearly different-sounding
      voice** — two different speakers should never accidentally sound identical. A voice
      described as a woman's should sound like a woman, and a man's like a man.
- [ ] The voice(s) sound natural and clear at a normal pace for the exam level — not
      robotic, garbled, or uncomfortably fast/slow.
- [ ] You'll see a note that this is AI-generated practice audio and not real exam audio —
      that's expected, not a bug.
- [ ] If audio ever fails to generate, you still get the full written transcript so you're
      not stuck — but the transcript should **not** be shown while the audio is working
      normally (that would make the listening test pointless).
- [ ] What you hear actually matches what the question is asking about — no mismatched or
      unrelated audio.

**Cambridge (KET / PET / FCE / CAE / CPE) — 4 parts:**
- [ ] **Part 1 — Eight short recordings**, each with its own 3-option multiple-choice
      question. Check each of the 8 plays and is answerable on its own.
- [ ] **Part 2 — One person speaking at length**; fill in 10 sentences with a word or short
      phrase you actually hear (not something you have to guess or infer).
- [ ] **Part 3 — Five different speakers** on a related topic; match each speaker to what
      they said, from 8 options (3 of which are decoys). Check all 5 speakers are clearly
      distinguishable from each other.
- [ ] **Part 4 — An interview**; answer 7 three-option multiple-choice questions about it.

**IELTS (Academic & General Training) — 2 listening styles:**
- [ ] **Completion.** Fill in 10 gaps in notes using words you hear, without exceeding the
      stated word limit per answer.
- [ ] **Multiple choice.** Answer 6 questions about a recording.

**Spanish DELE — 2 listening styles, same at every level:**
- [ ] **Opción múltiple (multiple choice).** Answer 6 questions about a Spanish recording.
- [ ] **Relacionar (matching).** Match 5 different Spanish speakers to what each one says,
      from 8 options. Check the 5 Spanish speakers sound distinct from each other.

**French DELF/DALF — 2 listening styles, same at every level:**
- [ ] **QCM (multiple choice).** Answer 6 questions about a French recording.
- [ ] **Associer (matching).** Match 5 different French speakers to what each one says.
      Check the 5 French speakers sound distinct from each other.

**TOEFL — 1 listening style, American accent:**
- [ ] **Multiple choice** based on an academic lecture or a conversation. You're allowed to
      take notes while listening — check that note-taking doesn't interrupt playback.
- [ ] For TOEFL's combined ("integrated") writing and speaking tasks specifically: you get
      **both** a passage to read **and** a separate lecture to listen to before you have to
      respond — check both are actually present and the lecture genuinely relates to (and
      sometimes challenges) the points in the passage, not a random unrelated recording.

---

### ✍️ Writing — every exam's task types

- [ ] **Cambridge (KET–CPE): Part 1 and Part 2.** Feedback covers four areas — Content,
      Communicative Achievement, Organisation, and Language — with a specific example or
      quote from what you wrote for at least one of them.
- [ ] **IELTS: Task 1 and Task 2.** For IELTS **Academic**, Task 1 gives you a chart, graph,
      or table to describe — check a real chart actually renders (bars/lines/pie/table
      with real numbers), not a broken image or placeholder. For IELTS **General
      Training**, Task 1 is a letter instead. Task 2 is always an essay.
- [ ] **Spanish DELE / French DELF/DALF writing tasks.** The prompt and your feedback make
      sense for a letter/essay-style Spanish or French writing task, and any example
      rewrites the AI gives you are genuinely in Spanish/French, not English.
- [ ] **TOEFL writing.** One task is an "integrated" task (you read a passage, listen to a
      lecture, then write a summary connecting the two) and the other is a shorter
      "academic discussion" response. Check the integrated task really gives you both
      a passage and playable audio before you write, and that your feedback reflects
      whether you actually covered the lecture's points accurately.
- [ ] Across every exam: the word-count / time guidance shown before you start matches
      what you're actually expected to write, and your final score looks like a sensible
      combination of the individual criteria shown (not a random-feeling number).

---

### 🎙️ Speaking — every exam, every part (the most complex feature — test this carefully)

Speaking exercises use your live microphone, an AI "examiner" voice, and (for a couple of
parts) an AI "other candidate" voice too. For **every** speaking exercise, check these
general things first, then go through the specific parts below:

- [ ] The app clearly asks for microphone permission before it needs it, and only then.
- [ ] The examiner's voice is clear, natural-sounding, and easy to understand.
- [ ] The app waits for you to actually finish talking before responding — it should not
      cut you off mid-sentence.
- [ ] After you stop talking, the app moves on within a few seconds — it should not hang
      indefinitely waiting for more.
- [ ] There's always a way to say "I'm done" and move on if the app seems to be waiting
      on you unnecessarily.
- [ ] The conversation clearly ends and moves to grading — it doesn't just stop with no
      explanation.
- [ ] **Your final feedback:**
  - [ ] Shows several separate scored categories (not just one single number).
  - [ ] Includes specific comments that quote or clearly reference something **you
        actually said** — not generic, could-apply-to-anyone feedback.
  - [ ] Includes a comment on each individual turn you spoke, not just one overall
        paragraph.
  - [ ] Includes a pronunciation result based on your actual recorded voice — check for a
        detailed word-by-word view showing which specific words were pronounced well or
        poorly.
  - [ ] Includes a rough sense of your pace and fluency (e.g. how fast you spoke, how much
        you paused, how many filler words like "um") that roughly matches how you
        actually sounded (if you spoke quickly with few pauses, it shouldn't tell you that
        you spoke slowly with long pauses).
  - [ ] If the pronunciation check ever can't run (rare), you should get a clear note that
        it wasn't available for this attempt, with the rest of your score still shown
        fairly — never a silent zero as if you failed it.
  - [ ] The final overall score looks like a believable combination of the individual
        category scores, not a random number.

**Cambridge (KET–CPE) — 4 parts:**
- [ ] **Part 1 — Interview.** The examiner asks you personal questions (about yourself,
      your routine, your opinions); answer each one aloud.
- [ ] **Part 2 — Individual long turn.** You're shown two photos, asked to compare them and
      answer a question, and speak alone for about a minute, then answer one short
      follow-up.
- [ ] **Part 3 — Collaborative task.** You discuss a set of ideas together with a simulated
      **AI "other candidate"** and try to reach a joint decision. Check the AI candidate's
      voice sounds clearly different from the examiner's voice, and that it responds to
      what you actually say rather than ignoring you.
- [ ] **Part 4 — Discussion.** The examiner asks broader follow-up questions related to
      Part 3's topic; give your opinions and reasons aloud.

**IELTS (Academic & General Training) — 3 parts:**
- [ ] **Part 1 — Introduction and interview.** Familiar-topic questions (home, work/study,
      interests).
- [ ] **Part 2 — Individual long turn from a cue card.** You're shown a topic card with
      bullet points and speak on your own for up to about two minutes, then answer one
      short follow-up. Check the timing feels close to two minutes, not cut off early or
      dragging on far too long.
- [ ] **Part 3 — Two-way discussion.** More abstract questions linked back to the Part 2
      topic; you're expected to develop and justify your opinions, not just give short
      answers.

**Spanish DELE — 2 parts, same structure at every level:**
- [ ] **Monólogo.** You speak uninterrupted for a couple of minutes on a given topic card,
      developing the points it asks for, then answer one question from the examiner.
- [ ] **Descripción de fotografía.** You're shown one photo, describe it and imagine the
      situation, speaking alone for about a minute, then answer one question. Check this
      is genuinely a **single** photo (not two, unlike the Cambridge photo-comparison
      task) and that your feedback and the examiner's questions are genuinely in Spanish.

**French DELF/DALF — 2 parts, same structure at every level:**
- [ ] **Monologue suivi.** Present the topic from a card for a couple of minutes without
      interruption, developing the given points, then answer one question.
- [ ] **Exercice en interaction.** A back-and-forth discussion with the examiner about the
      topic; give and justify your opinion aloud. Check the examiner's questions and your
      feedback are genuinely in French.

**TOEFL — 2 parts, American accent examiner:**
- [ ] **Independent task.** Read a short prompt, get about 15 seconds to prepare, then
      speak for about 45 seconds on your own opinion — check the prep and speaking time
      feel roughly right, not cut off early.
- [ ] **Integrated task.** Read a passage and listen to a related lecture, get about 30
      seconds to prepare, then speak for about 60 seconds connecting the two. Check you
      really are shown both the passage and a playable lecture before you have to speak,
      and that your feedback reflects whether you accurately covered how the lecture
      relates to the reading (not just generic fluency comments).

---

### Your mistakes and weak spots
- [ ] Getting something wrong adds it to your list of mistakes, tagged correctly.
- [ ] You can re-practice a mistake in its original form, or with a similar new question.
- [ ] You can group mistakes into a drill set and practice them together, or dismiss
      individual mistakes you don't want to see again.
- [ ] The written summary of your weak areas actually reflects your real mistakes, not
      generic text.
- [ ] Once you fix a mistake by getting it right again, it doesn't keep reappearing.

### Your dashboard
- [ ] Your home dashboard (greeting, readiness meter, "what to do next," and reminders to
      review) reflects your real activity, not placeholder numbers.
- [ ] Switching which exam you're viewing actually changes every number on the page — and
      an exam you haven't practiced yet shows an honest "no data" message, not someone
      else's numbers or a fake result.
- [ ] All the charts and stats load and make sense compared to what you actually did.
- [ ] A brand-new account with no history shows sensible "get started" messages
      everywhere on this page, not broken or garbled charts.

### Your study plan
- [ ] You can set your target exam, exam date, and how much time you have, and commit to
      a plan.
- [ ] You can tick off daily tasks, and completing the real activity (like a full
      practice paper) checks it off automatically without double-counting.
- [ ] Your streak and progress numbers move correctly as you keep up (or fall behind).
- [ ] If your actual weak area changes, the plan nudges you to update it.

### Timed mock exams and custom tests
- [ ] You can start a timed mock exam (one paper, or a full multi-part sitting); the
      timer counts down correctly and **doesn't reset if you refresh the page**.
- [ ] Finishing (or running out of time) gives you a results page with a breakdown.
- [ ] You can build a custom test by picking specific question types and take it as one
      sitting. (Speaking is not available in custom tests — that's expected.)
- [ ] You can print a practice test, and separately print a completed attempt with the
      answer key — both come out clean and readable, with no leftover app menus/buttons
      on the page.

### Your account and settings
- [ ] You can update your name, native language, target exam, exam date, and level, and
      it's still saved after you refresh.
- [ ] Changing the app's display language actually changes the menus and buttons
      everywhere, not just on the settings page.
- [ ] Changing your password works, and "sign out everywhere" really signs you out of
      other devices/sessions.
- [ ] You can download a copy of your own data.
- [ ] Deleting your account (after typing your email to confirm) really removes it — you
      can't log back in with the old password afterward.

**Overall grade for this section:** ___
**Problems found:** ___

---

## 🟡 Important Extra — Learn (news, vocabulary, and conversation practice)

This is a genuinely separate part of the app from exam practice, built around one big
promise: **read something real and interesting, and actually learn from it.** That promise
has two halves worth testing hard — is it actually a good, useful way to learn (not just
technically functional), and are the translations it gives you actually correct? Please
spend real time in here, not just a glance.

### Getting started and the news feed
- [ ] The first time you open Learn, you're asked to pick a topic you like and your level
      (if you already use exam practice, you should skip straight past this — that's
      correct).
- [ ] The "get started" checklist only ticks off things you've actually done, and goes
      away once you've done them all — never fake progress.
- [ ] You can switch between the different feed tabs (Discover, For You, Vocabulary,
      Theory) instantly, and each one shows genuinely different content.
- [ ] Searching for any topic you're curious about (not just the suggested ones) brings
      back real, relevant, recent-feeling articles, most with a photo.
- [ ] You can choose to read news in English, Spanish, or French — independently of what
      language your menus are in — and the articles are genuinely written in that
      language throughout (not a mix, not switching languages mid-article).
- [ ] The "For You" section actually reflects topics you've read or saved before, not a
      generic list that never changes based on what you do.

### Is it actually good to learn from? (practicality — not just "does it load")
- [ ] The **reading level genuinely matches your set level.** An easier level should read
      like short, simple, everyday language; a harder level should read like real,
      sophisticated adult writing — not the same difficulty regardless of what you picked.
- [ ] Articles still feel like **real news** — a specific event, a real place or number, a
      genuine hook — not vague, generic filler that could be about anything.
- [ ] Nothing in a simplified article reads as **factually inflated or overstated**
      compared to what a normal news headline would say (e.g. it shouldn't turn a modest
      finding into something far more dramatic-sounding). If something reads suspiciously
      sensational or oddly certain about something, flag it — it's worth catching.
- [ ] Each article shows where it came from (a source name) and a way to see/reach the
      original — this app deliberately gives you an original retelling plus attribution,
      not a copy-paste of the real article.
- [ ] After finishing an article, you can genuinely picture what you'd tell someone else
      the story was about — if you finish an article and still don't really know what
      happened, that's worth reporting as a real usability problem, not just a technical one.

### Reading an article, and translation accuracy (test this very carefully)
- [ ] Every word in an article can be tapped to see a translation.
- [ ] **The translation shown genuinely matches how the word is used in that exact
      sentence** — not just its most common dictionary meaning if that meaning doesn't fit
      here. Try tapping a word you know has more than one possible meaning and check the
      app picked the one that actually fits the sentence.
- [ ] **Verbs are translated in the same tense/form they appear in**, not collapsed down to
      a generic base form. For example, a past-tense or a particular-person verb form in
      the article should come back as that same form in your language, not always
      "to [verb]."
- [ ] **Small connector words** ("the," "of," "to," "which," etc.) get a real, sensible
      translation for that sentence — not just a label like "preposition" standing in for
      an actual translation.
- [ ] If your native language needs gender/articles that English doesn't have (e.g.
      Spanish/French/Romanian), a tapped noun's translation includes the correct
      gender/article, not a bare, ungendered word.
- [ ] Tapping the **same word a second time** gives you a deeper, more specific explanation
      tied to that sentence — not just the exact same short answer repeated.
- [ ] Saving a word (one tap) works, and shows up later under your saved vocabulary with
      the same accurate translation.
- [ ] A word you've merely read (but never tapped or saved) doesn't wrongly look like
      you've already saved it — there should be a clear visual difference between "just
      seen," "saved and learning," and "known."
- [ ] The short summary, tags, related-articles list, and "next article" navigation all
      work.
- [ ] The loading screen while an article prepares smoothly turns into the real article —
      no jarring jump.
- [ ] **If your native language is something other than English** (Romanian, Spanish, or
      French), specifically judge whether the translations read like something a real
      native speaker of that language would naturally say — not stiff, robotic, or
      "obviously translated" phrasing. This is one of the most important things to grade
      honestly in this whole guide.

### Vocabulary and reviewing words — is it actually helping you remember?
- [ ] Your vocabulary list correctly separates words you know, are learning, or just saw
      — and it's specific to the language you're actually reading in (Spanish words don't
      show up mixed into your English list).
- [ ] "Unknown words from this article" chips are real words that actually appeared in
      that article, and translating them individually still gives accurate, in-context
      translations.
- [ ] The review/flashcard exercises show you words that are actually due for review
      (not brand-new words you just saved a minute ago, and not the same handful over and
      over while others never come up).
- [ ] Marking a word as known/not-known during review changes when you'll see it again in
      a sensible way — words you keep getting right should show up less often over time;
      words you keep missing should come back sooner.
- [ ] After using the app for a while, a word genuinely does move from "new" to "learning"
      to "known" as you actually practice it — check this isn't purely random or stuck.

### Talking about what you read, and grammar notes
- [ ] "Talk about this" starts a live spoken conversation about the **specific article you
      just read** — the questions should clearly relate to that story, not feel like
      generic small talk that could follow any article.
- [ ] The voice doesn't cut you off while you're mid-sentence, and doesn't leave you
      waiting forever after you finish talking.
- [ ] Finishing the conversation gives you one specific correction on something you
      actually said, plus a small reward screen — it should never just hang or error out.
- [ ] That correction should be about a **real mistake you made**, phrased in a way you
      can understand and learn from — not a vague or unrelated note.
- [ ] Sometimes that correction links to a matching grammar note — check that the note it
      links to actually explains the exact mistake made, not an unrelated grammar topic.
- [ ] The grammar notebook lets you browse by level and topic, search, and every entry
      displays cleanly (no stray formatting symbols like leftover asterisks).
- [ ] Read at least a couple of grammar notes end to end and judge them as a real
      learner would: is the explanation actually clear enough that it would help you fix
      the mistake next time? Confusing or overly technical grammar jargon is worth
      reporting even if the page "works."

### Streaks and reminders
- [ ] Your streak reflects your real activity — it shouldn't reset itself incorrectly,
      and it should genuinely break if you skip a day.
- [ ] The daily goal and any reward moments reflect real numbers, not made-up ones.
- [ ] You can turn on reminder notifications, and later actually receive one — and
      turning them off actually stops them.

**Overall grade for this section:** ___
**Problems found:** ___

---

## 🟢 Nice-to-Have — Classroom (teachers and students)

- [ ] You can switch your account into "teacher" mode, create a class, and get a join
      code to share.
- [ ] A student can join using that code; entering a wrong or already-used code gives a
      clear, unhelpful-to-guessers error (it shouldn't hint whether a code exists or not).
- [ ] A teacher can assign homework with a real deadline, and a student genuinely cannot
      submit it late — the deadline isn't just decorative.
- [ ] A student can only submit a given assignment once; trying again is clearly blocked.
- [ ] The gradebook shows real scores per student per assignment, and clicking into one
      opens the actual paper that student submitted, with real feedback (not a generic
      placeholder) for writing and speaking assignments.
- [ ] A teacher can open a student's profile and see all of that student's completed
      work, not only assigned homework.
- [ ] Class-wide stats/insights make sense for the whole class.
- [ ] If a student leaves a class, their past grades stay visible to the teacher (that's
      intended, not a bug).
- [ ] **Privacy check — treat this as serious if it ever fails:** try to view another
      class, another teacher's students, or another student's submission by changing the
      web address slightly. You should always be blocked. If you ever manage to see
      something that isn't yours, report it immediately as a top-priority problem.

**Overall grade for this section:** ___
**Problems found:** ___

---

## ⚪ Everything Else — Phones, other languages, look & feel, small stuff

Sweep through this list every so often rather than every session.

### Phones and tablets
- [ ] The bottom menu on mobile takes you to the right place and shows which section
      you're in.
- [ ] Buttons and icons are easy to tap without missing.
- [ ] Nothing requires scrolling sideways, and pinch-zooming out never reveals extra
      empty space on the side of the screen.
- [ ] Turning your phone sideways doesn't break the layout or lose your progress.
- [ ] If you increase your phone's text size in its settings, the app text gets bigger
      without overlapping or cutting off.

### Installing it like an app
- [ ] You're offered the option to add the site to your home screen, and it installs
      with the right name and icon.
- [ ] Once installed, it opens like its own app (no browser bar) and still works after
      you close and reopen it.
- [ ] If you lose your internet connection, you see a friendly "you're offline" message
      instead of a browser error page.

### Other languages
- [ ] Every button, menu, and message — including error messages — is properly
      translated in Romanian, Spanish, and French, not just the main screens.
- [ ] You never see raw placeholder text (like an odd code instead of a real word) on
      screen.
- [ ] Switching your display language updates the app right away, without needing a full
      page refresh.

### Look, feel, and animation
- [ ] Loading animations play smoothly and never get visibly stuck.
- [ ] Little animated details on the dashboard/landing page don't repeat oddly as you
      scroll up and down.
- [ ] If you turn on "reduce motion" in your device's accessibility settings, the app's
      decorative animations calm down while everything still works.
- [ ] Tapping something animated on a touchscreen never leaves it stuck in a "hovering"
      state (as if your finger were still there after you've let go).
- [ ] Decorative pictures or badges never overlap important text or buttons.

### The public landing page (before logging in)
- [ ] The interactive demo on the homepage actually responds when you try it.
- [ ] It never shows made-up personal statistics — those only ever appear once you're
      actually logged in with real activity.

### When something goes wrong
- [ ] Any failure (bad internet, generation error, wrong form entry) shows a clear
      plain-English message with next steps — never a technical error dump or a silent
      freeze.
- [ ] A brand-new account with nothing in it yet shows friendly "nothing here yet"
      messages everywhere, never a broken-looking blank chart.

### Accessibility
- [ ] You can navigate the main forms (like Settings) using only the keyboard (Tab key),
      and always see where focus currently is.
- [ ] Text is comfortably readable against its background everywhere.

### Speed
- [ ] Most things load in a few seconds; only the longer combined listening/writing
      tasks should ever take up to about a minute, and they should say so.

### Privacy basics
- [ ] Logging out truly ends your session everywhere you check.
- [ ] Deleting your account really deletes your data — signing up again with the same
      email doesn't bring old data back.
- [ ] The app only asks for microphone access right when you're about to actually use
      voice features, never out of nowhere.

**Overall grade for this section:** ___
**Problems found:** ___

---

## Exam × skill coverage tracker

Tick each box once you've genuinely tested that skill for that exam (not just glanced at
it). There are a lot of boxes on purpose — that's the actual size of the app.

| Exam | Reading/Grammar | Listening | Writing | Speaking |
|---|---|---|---|---|
| Cambridge KET (A2) | ☐ | ☐ | ☐ | ☐ |
| Cambridge PET (B1) | ☐ | ☐ | ☐ | ☐ |
| Cambridge FCE (B2) | ☐ | ☐ | ☐ | ☐ |
| Cambridge CAE (C1) | ☐ | ☐ | ☐ | ☐ |
| Cambridge CPE (C2) | ☐ | ☐ | ☐ | ☐ |
| IELTS Academic | ☐ | ☐ | ☐ | ☐ |
| IELTS General Training | ☐ | ☐ | ☐ | ☐ |
| DELE A1 | ☐ | ☐ | ☐ | ☐ |
| DELE A2 | ☐ | ☐ | ☐ | ☐ |
| DELE B1 | ☐ | ☐ | ☐ | ☐ |
| DELE B2 | ☐ | ☐ | ☐ | ☐ |
| DELE C1 | ☐ | ☐ | ☐ | ☐ |
| DELE C2 | ☐ | ☐ | ☐ | ☐ |
| DELF A1 | ☐ | ☐ | ☐ | ☐ |
| DELF A2 | ☐ | ☐ | ☐ | ☐ |
| DELF B1 | ☐ | ☐ | ☐ | ☐ |
| DELF B2 | ☐ | ☐ | ☐ | ☐ |
| DALF C1 | ☐ | ☐ | ☐ | ☐ |
| DALF C2 | ☐ | ☐ | ☐ | ☐ |
| TOEFL | ☐ | ☐ | ☐ | ☐ |

And for Learn, tick off each content language you've actually read and saved words in:

| Learn content language | Read an article | Saved a word | Had a conversation |
|---|---|---|---|
| English | ☐ | ☐ | ☐ |
| Spanish | ☐ | ☐ | ☐ |
| French | ☐ | ☐ | ☐ |

---

## 🎁 Extra Practice Features (easy to miss — check every one of these too)

These all live inside Exam Practice, but sit outside the main "pick a part → generate →
answer" loop, so it's easy to forget they exist. Please test each one at least once.

- [ ] **Custom Test Builder** — pick several specific question types yourself (not just
      one at a time) and generate them all as a single test you take in one sitting.
- [ ] **Paste your own text** — paste in any text of your own choosing and get a real,
      properly scored practice exercise generated from it.
- [ ] **Custom word-list drill** — give the app your own list of words and it builds a
      practice exercise specifically testing those words in context.
- [ ] **Placement test** — a one-time test that estimates your level and updates your
      profile automatically once you finish it.
- [ ] **Speaking Lab — full interview simulator** — a complete, multi-part mock speaking
      interview end to end, not just one isolated part.
- [ ] **Speaking Lab — shadowing practice** — listen to a model answer and repeat it back;
      check your attempt is actually compared against the model in a useful way.
- [ ] **Speaking Lab — word-stress drill** — practice the correct stress on individual
      words and get feedback on whether you got it right.
- [ ] **Printable test** — generate a blank, paper-style version of a test you can print.
- [ ] **Printable attempt + answer key** — print a completed attempt together with the
      correct answers, cleanly laid out with no app menus/buttons in the printout.
- [ ] **"Practice another like this"** — always generates a brand-new question of the
      same type, never a repeat of the last one.
- [ ] **Answer explanations** — appear after every submission, and appear in your own
      language if you've set one in Settings.
- [ ] **"Practice this exact mistake again" vs. "practice something similar"** — both
      options exist per mistake, and genuinely behave differently: exact repeats the same
      question, similar generates a new but related one.
- [ ] **Drill sets** — you can group several mistakes together into one set, practice the
      whole set in one go, and clear the set once you're done with it.
- [ ] **Dismissing a mistake** — removes a specific mistake from your active list for good,
      without affecting your other mistakes.

**Overall grade for this section:** ___
**Problems found:** ___

---

## Things that are supposed to work this way (please don't report these as bugs)

- The Spanish and French exams (DELE, DELF/DALF) are not available as timed mock exams
  or full multi-skill sittings — only regular practice.
- Speaking practice can't be added to a custom test you build yourself (it needs a live
  microphone conversation, which doesn't fit that format).
- Some Listening question sets are written to match the right difficulty and style of an
  exam rather than being an exact copy of a real past paper — the content will feel "in
  the style of" that exam.
- Listening and combined (TOEFL) questions can legitimately take up to about a minute to
  generate — as long as it finishes and isn't stuck forever, that's expected.
- Once in a great while, an AI-generated answer key might have a second answer that also
  seems reasonable alongside the intended one. Still worth reporting (with the exact
  question), but it's a known soft edge, not a crash.
- A word you've simply read (without tapping or saving it) is quietly tracked in the
  background for review purposes — it won't visibly look "saved" until you actually tap
  and save it yourself.
- Grammar notebook entries and DELE/DELF exam content are deliberately written in
  Spanish/French even if your menus are set to another language — only the app's own
  buttons and menus follow your display-language choice.

---

## How to report a problem

For each problem you find, please write it up like this:

- **Which part of the app:** Exam Practice / Learn / Classroom / general
- **Exact exam, part, and language** (if relevant) — e.g. "DELE B1, Descripción de
  fotografía" or "IELTS Academic, Listening Completion"
- **What you were doing:** step by step, in your own words
- **What you expected to happen**
- **What actually happened**
- **How bad is it:** 🔴 Blocker / 🟠 Major / 🟡 Minor / ⚪ Nitpick (see the scale above)
- **How often:** every time / sometimes / just once
- **Device & browser:** e.g. "iPhone, Safari" or "Windows laptop, Chrome"
- **A screenshot or screen recording**, if you can — for audio/speaking problems, note
  roughly what you heard or said, since we can't see or hear what happened otherwise.
