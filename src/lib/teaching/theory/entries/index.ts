import type { TheoryEntry } from "../types";

// Curated grammar entries (K6 core). Each entry is original reference content with
// its OWN examples (never copied from a single source). Light markdown only — no
// raw HTML (isSafeEntry / scripts/check-theory.mjs enforce this). B2a expands this
// list into the full proofread CORE across the highest-frequency topics.

export const THEORY_ENTRIES: TheoryEntry[] = [
  // ── TENSES ───────────────────────────────────────────────────────────────────
  {
    id: "present-simple-continuous",
    topic: "tenses",
    level: "A2",
    title: "Present simple vs present continuous",
    summary:
      "Use the present simple for habits and facts, and the present continuous for things happening right now or around now.",
    body: [
      "The **present simple** describes routines, habits, and things that are generally true. We often use it with adverbs of frequency like `always`, `usually`, `often`, `sometimes`, and `never`.",
      "The **present continuous** (`be` + verb-`ing`) describes an action in progress now, or a temporary situation around the present.",
      "Common time words:",
      "- Present simple: `every day`, `on Mondays`, `usually`, `never`",
      "- Present continuous: `now`, `right now`, `at the moment`, `today`",
      "Some verbs (called stative verbs) describe states, not actions — `know`, `like`, `want`, `believe` — and are normally used in the simple form, not the continuous.",
    ].join("\n\n"),
    examples: [
      "She works in a hospital. (a fact / her job)",
      "She is working late tonight. (in progress / temporary)",
      "I usually drink tea, but right now I'm drinking coffee.",
      "I know the answer. (not: I am knowing the answer.)",
    ],
    related: ["present-perfect", "past-simple-present-perfect"],
  },
  {
    id: "present-perfect",
    topic: "tenses",
    level: "B1",
    title: "Present perfect",
    summary:
      "Use the present perfect (have/has + past participle) to link the past to now: experiences, recent events, and unfinished time.",
    body: [
      "The **present perfect** connects a past action to the present. We form it with `have`/`has` + the past participle (e.g. `have seen`, `has gone`).",
      "We use it for:",
      "- **Life experience**, without saying exactly when: *I have visited Rome.*",
      "- **Recent actions** with a present result: *I have lost my keys* (so I can't get in now).",
      "- **Unfinished time periods** with `today`, `this week`, `this year`.",
      "Useful words: `ever`, `never`, `just`, `already`, `yet`, `for`, and `since`. We use `for` with a length of time (`for three years`) and `since` with a starting point (`since 2020`).",
      "Do not use the present perfect with a finished time word like `yesterday` or `last year` — use the past simple there.",
    ].join("\n\n"),
    examples: [
      "Have you ever eaten sushi?",
      "She has just finished her homework.",
      "We have lived here since 2019.",
      "I haven't seen that film yet.",
    ],
    related: ["past-simple-present-perfect", "present-simple-continuous"],
  },
  {
    id: "past-simple-present-perfect",
    topic: "tenses",
    level: "B1",
    title: "Past simple vs present perfect",
    summary:
      "The past simple is for finished actions at a known time; the present perfect links a past action to the present.",
    body: [
      "Use the **past simple** for a finished action when you say (or both people know) WHEN it happened: *I saw her yesterday.*",
      "Use the **present perfect** when the time is not stated or the period is unfinished, or the result matters now: *I have seen her* (at some point — the time isn't important).",
      "A common pattern: introduce news with the present perfect, then give the details in the past simple.",
      "- *I've been to Japan.* (experience) → *I went there in 2018 and stayed for a month.* (details)",
    ].join("\n\n"),
    examples: [
      "I have broken my phone. I dropped it this morning.",
      "Did you finish the report yesterday? (specific past time)",
      "Have you finished the report? (not saying when — is it done now?)",
    ],
    related: ["present-perfect", "present-simple-continuous"],
  },
  {
    id: "past-continuous",
    topic: "tenses",
    level: "A2",
    title: "Past continuous",
    summary:
      "Use the past continuous (was/were + verb-ing) for an action that was in progress at a specific moment in the past, often interrupted by another event.",
    body: [
      "The **past continuous** is formed with `was`/`were` + the `-ing` form of the verb. It describes an action that was ongoing at a particular past moment.",
      "A very common pattern is to combine the past continuous with the past simple: the past continuous sets the background scene, and the past simple describes a shorter action that interrupts it.",
      "- *I was cooking dinner when the phone rang.*",
      "The past continuous is also used for two simultaneous ongoing actions in the past.",
      "- *While she was reading, he was listening to music.*",
      "Do not use it with stative verbs — use the past simple instead: *I knew the answer* (not *I was knowing*).",
    ].join("\n\n"),
    examples: [
      "When I arrived, they were having lunch.",
      "It was raining heavily when we left the office.",
      "She was studying all evening. (ongoing past activity)",
      "While the children were sleeping, the adults were talking.",
    ],
    related: ["present-simple-continuous", "past-simple-present-perfect"],
  },
  {
    id: "future-forms",
    topic: "tenses",
    level: "B1",
    title: "Future forms: will, going to, present continuous",
    summary:
      "English uses several forms to talk about the future: will for predictions and decisions, going to for plans and intentions, and the present continuous for fixed arrangements.",
    body: [
      "**`will` + base verb** is used for:",
      "- Spontaneous decisions made at the moment of speaking: *I'll get the door.*",
      "- Predictions based on opinion or belief: *I think it will rain tomorrow.*",
      "- Promises and offers: *I'll help you with that.*",
      "**`be going to` + base verb** is used for:",
      "- Plans and intentions decided before the moment of speaking: *I'm going to study medicine.*",
      "- Predictions based on evidence you can see right now: *Look at those clouds — it's going to rain.*",
      "**Present continuous** is used for fixed, arranged future events — particularly when a time or place has been organised: *We're meeting them at seven.*",
      "A useful rule of thumb: if a friend asks 'What are you doing tonight?' and you have a diary appointment, use the present continuous. If you make a quick offer on the spot, use `will`.",
    ].join("\n\n"),
    examples: [
      "I'll have the pasta, please. (spontaneous decision)",
      "She's going to visit her grandmother next weekend. (prior plan)",
      "We're flying to Rome on Thursday. (fixed arrangement)",
      "The forecast says it will snow overnight. (prediction by opinion)",
      "Watch out — that vase is going to fall! (prediction by evidence)",
    ],
    related: ["first-conditional", "present-simple-continuous"],
  },
  {
    id: "used-to",
    topic: "tenses",
    level: "B1",
    title: "Used to and would for past habits",
    summary:
      "Use used to + infinitive for past habits or states that are no longer true, and would for repeated past actions (not states).",
    body: [
      "**`used to` + infinitive** describes a past habit or a past state that has now changed. It can refer to both actions and states.",
      "- *I used to play the piano.* (I no longer do.)",
      "- *She used to live in Paris.* (a past state)",
      "**`would` + infinitive** also describes repeated past actions, but it cannot be used for past states.",
      "- *Every summer, we would drive to the coast.* (repeated action — correct)",
      "- *I would live in Paris.* (past state — this sounds wrong; use `used to` instead)",
      "Note: `be/get used to` + `-ing` is a different structure meaning 'be accustomed to', not a past habit: *I am used to working nights* (= I am accustomed to it).",
    ].join("\n\n"),
    examples: [
      "He used to smoke, but he gave up three years ago.",
      "We would spend every Sunday at my grandmother's house.",
      "I didn't use to like coffee, but now I love it.",
      "She used to be very shy. (state — would is not possible here)",
    ],
    related: ["past-continuous", "past-simple-present-perfect"],
  },

  // ── ARTICLES ─────────────────────────────────────────────────────────────────
  {
    id: "articles-a-an-the",
    topic: "articles",
    level: "A2",
    title: "Articles: a, an, the",
    summary:
      "Use a/an for one non-specific thing, the for a specific thing, and no article for general plural or uncountable nouns.",
    body: [
      "Use **`a`/`an`** with a singular countable noun when it is not specific, or mentioned for the first time. Use `a` before a consonant sound and `an` before a vowel sound (`a university`, `an hour` — it's the sound, not the letter).",
      "Use **`the`** when both the speaker and listener know exactly which thing you mean — because it is unique, already mentioned, or clear from context.",
      "Use **no article** (zero article) for plural or uncountable nouns when you mean things in general.",
      "- First mention vs second mention: *I bought a book. The book is about space.*",
    ].join("\n\n"),
    examples: [
      "She is a doctor.",
      "I saw an elephant at the zoo. The elephant was huge.",
      "Water is essential for life. (general — no article)",
      "The sun rises in the east. (unique)",
    ],
    related: ["articles-the-zero", "quantifiers-some-any"],
  },
  {
    id: "articles-the-zero",
    topic: "articles",
    level: "B2",
    title: "The vs zero article: advanced cases",
    summary:
      "At higher levels, the key challenge is knowing when the is needed before nouns that look general, and when to use no article at all.",
    body: [
      "Use **`the`** before:",
      "- Geographical features that are plural or have a common noun as part of their name: `the Alps`, `the Amazon`, `the Pacific Ocean`, `the United Kingdom`.",
      "- Institutions when you refer to the building or physical place: *She's in the hospital* (as a patient) vs *She works in hospital administration* (general role, no article).",
      "- Superlatives and ordinals: `the tallest building`, `the first time`.",
      "Use **no article (zero article)** before:",
      "- Singular proper nouns for most countries, cities, languages, and continents: `France`, `London`, `Spanish`, `Asia`.",
      "- Meals, games, sports, and academic subjects used in a general sense: `breakfast`, `chess`, `football`, `history`.",
      "- Abstract nouns used in a general sense: `love`, `justice`, `freedom`.",
      "The difference between *go to school* (as a pupil, general function) and *go to the school* (to the specific building for another reason) is a classic test of this contrast.",
    ].join("\n\n"),
    examples: [
      "The Nile is the longest river in Africa.",
      "She is studying medicine. (no article — general academic subject)",
      "He went to prison for five years. (as a prisoner — general institution)",
      "The judge went to the prison to interview a witness. (the building)",
      "I love music. (abstract, general — no article)",
    ],
    related: ["articles-a-an-the"],
  },

  // ── CONDITIONALS ─────────────────────────────────────────────────────────────
  {
    id: "first-conditional",
    topic: "conditionals",
    level: "B1",
    title: "First conditional",
    summary:
      "Use the first conditional for a real or likely future situation and its result: If + present simple, will + verb.",
    body: [
      "The **first conditional** talks about a real possibility in the future. Form: **`If` + present simple, `will` + base verb**.",
      "The `if`-clause uses the present simple (NOT `will`), even though it refers to the future. The result clause uses `will` (or another modal like `can`, `might`, `should`).",
      "You can swap the order of the clauses; use a comma only when the `if`-clause comes first.",
      "- *If it rains, we will stay home.* / *We will stay home if it rains.*",
      "Use `unless` to mean *if not*: *Unless you hurry, you'll miss the bus.*",
    ].join("\n\n"),
    examples: [
      "If you study hard, you will pass the exam.",
      "If I have time, I might call you.",
      "We won't go to the beach if the weather is bad.",
    ],
    related: ["second-conditional", "third-conditional"],
  },
  {
    id: "second-conditional",
    topic: "conditionals",
    level: "B2",
    title: "Second conditional",
    summary:
      "Use the second conditional for unreal or unlikely present/future situations: If + past simple, would + verb.",
    body: [
      "The **second conditional** describes an imaginary, unlikely, or impossible situation now or in the future. Form: **`If` + past simple, `would` + base verb**.",
      "The past simple here does not mean past time — it signals that the situation is hypothetical.",
      "With the verb `be`, formal English uses `were` for all persons (`If I were you...`), though `was` is common in speech.",
      "Use `would`, or `could`/`might` in the result clause for ability or possibility.",
    ].join("\n\n"),
    examples: [
      "If I had more money, I would travel the world.",
      "If I were you, I would apologise.",
      "She could get the job if she spoke French.",
    ],
    related: ["first-conditional", "third-conditional"],
  },
  {
    id: "third-conditional",
    topic: "conditionals",
    level: "B2",
    title: "Third conditional",
    summary:
      "Use the third conditional to talk about an unreal past situation and its imagined result: If + past perfect, would have + past participle.",
    body: [
      "The **third conditional** refers to the past. It imagines a different past and its hypothetical result — a situation that did NOT happen.",
      "Form: **`If` + past perfect (`had` + past participle), `would have` + past participle**.",
      "Both clauses refer to unreal past events: the condition did not happen, so the result did not happen either.",
      "You can use `could have` or `might have` in the result clause instead of `would have` to express possibility rather than certainty.",
      "Mixed conditionals: it is possible to mix third and second conditional structures when the condition is in the past but the result applies to the present.",
      "- *If I had studied medicine, I would be a doctor now.* (past condition, present result)",
    ].join("\n\n"),
    examples: [
      "If she had left earlier, she wouldn't have missed the train.",
      "He would have got the job if he had prepared better.",
      "If they had listened to the warnings, the accident might not have happened.",
    ],
    related: ["second-conditional", "first-conditional"],
  },

  // ── MODALS ───────────────────────────────────────────────────────────────────
  {
    id: "modals-obligation",
    topic: "modals",
    level: "B1",
    title: "Obligation: must, have to, should",
    summary:
      "Use must / have to for strong obligation, should for advice, and mustn't vs don't have to for two very different negatives.",
    body: [
      "**`Must`** and **`have to`** both express strong obligation. `Must` often feels personal (the speaker's authority or strong feeling); `have to` often comes from an outside rule or circumstance.",
      "**`Should`** (and `ought to`) give advice or say what is a good idea — weaker than obligation.",
      "Be careful with the negatives — they mean opposite things:",
      "- **`mustn't`** = it is forbidden (do NOT do it).",
      "- **`don't have to`** = it is not necessary (you can if you want).",
    ].join("\n\n"),
    examples: [
      "You must wear a seatbelt. (a rule)",
      "I have to work on Saturday. (circumstance)",
      "You should see a doctor. (advice)",
      "You mustn't smoke here. vs You don't have to come if you're tired.",
    ],
    related: [],
  },

  // ── PREPOSITIONS ─────────────────────────────────────────────────────────────
  {
    id: "prepositions-time-in-on-at",
    topic: "prepositions",
    level: "A2",
    title: "Prepositions of time: in, on, at",
    summary: "Use in for longer periods, on for days and dates, and at for clock times and points in the day.",
    body: [
      "These three prepositions of time follow a useful pattern, from biggest to smallest:",
      "- **`in`** — months, seasons, years, and parts of the day: `in July`, `in winter`, `in 2025`, `in the morning`.",
      "- **`on`** — days and dates: `on Monday`, `on 5 March`, `on my birthday`.",
      "- **`at`** — clock times and specific points: `at 7 o'clock`, `at night`, `at the weekend` (British English).",
      "Watch the common exceptions: `at night` (not *in*), and `at the weekend` in British English vs `on the weekend` in American English.",
    ].join("\n\n"),
    examples: [
      "The meeting is at 3 p.m. on Friday.",
      "She was born in 1998.",
      "We usually travel in the summer.",
      "I'll see you at the weekend.",
    ],
    related: [],
  },

  // ── QUANTIFIERS ──────────────────────────────────────────────────────────────
  {
    id: "quantifiers-some-any",
    topic: "quantifiers",
    level: "A2",
    title: "Some, any, much, many",
    summary:
      "Use some in positive sentences, any in negatives and questions, much with uncountable nouns, and many with countable nouns.",
    body: [
      "**`Some`** and **`any`** talk about an indefinite amount. Use `some` in positive statements; use `any` in negatives and most questions.",
      "Use `some` in a question when you are offering or requesting something: *Would you like some coffee?*",
      "**`Much`** goes with uncountable nouns (`much time`, `much money`); **`many`** goes with countable plural nouns (`many people`, `many books`). In positive sentences, `a lot of` works with both.",
    ].join("\n\n"),
    examples: [
      "There are some apples on the table.",
      "Is there any milk left?",
      "We don't have much time.",
      "How many languages do you speak?",
    ],
    related: ["articles-a-an-the"],
  },

  // ── RELATIVE CLAUSES ─────────────────────────────────────────────────────────
  {
    id: "relative-clauses-defining",
    topic: "relative-clauses",
    level: "B1",
    title: "Defining relative clauses",
    summary:
      "A defining relative clause identifies exactly which person or thing you mean. It is essential to the meaning and uses no commas.",
    body: [
      "A **defining relative clause** tells us which specific person or thing we are talking about. Without it, the sentence loses its essential meaning.",
      "Relative pronouns used:",
      "- **`who`** (or `that`) for people: *the woman who called yesterday*",
      "- **`which`** (or `that`) for things: *the book which I borrowed*",
      "- **`where`** for places: *the city where I grew up*",
      "- **`whose`** for possession: *the student whose essay won the prize*",
      "In defining clauses, you can omit the relative pronoun when it is the **object** of the clause (not the subject): *the film (that) I watched last night* — `that`/`which`/`who` can be dropped here.",
      "No commas are used in defining relative clauses.",
    ].join("\n\n"),
    examples: [
      "The man who lives next door is a teacher.",
      "This is the house that I grew up in.",
      "She's the colleague whose opinion I respect most.",
      "The restaurant where we ate has closed down.",
      "The report (that) you sent me was very clear. (pronoun dropped — it is the object)",
    ],
    related: ["relative-clauses-non-defining"],
  },
  {
    id: "relative-clauses-non-defining",
    topic: "relative-clauses",
    level: "B2",
    title: "Non-defining relative clauses",
    summary:
      "A non-defining relative clause adds extra information about a noun, but does not identify it. It is always separated by commas and cannot use 'that'.",
    body: [
      "A **non-defining relative clause** gives additional, non-essential information. Remove it and the sentence still makes complete sense — you know exactly which person or thing is meant without it.",
      "These clauses are always set off by commas (or dashes in informal writing). The information is like a parenthetical aside.",
      "Rules for non-defining clauses:",
      "- Use **`who`** for people: *My sister, who lives in Madrid, is visiting next week.*",
      "- Use **`which`** for things — **never `that`** in non-defining clauses.",
      "- **`which`** can refer to the whole preceding clause: *She passed the exam, which surprised everyone.*",
      "The relative pronoun can never be omitted in a non-defining clause (unlike in defining clauses).",
    ].join("\n\n"),
    examples: [
      "My father, who worked as an engineer, retired last year.",
      "The film, which came out in 2019, won three awards.",
      "We visited the old library, which had been built in the nineteenth century.",
      "She turned down the offer, which I found surprising.",
    ],
    related: ["relative-clauses-defining"],
  },

  // ── REPORTED SPEECH ──────────────────────────────────────────────────────────
  {
    id: "reported-speech-statements",
    topic: "reported-speech",
    level: "B1",
    title: "Reported speech: statements",
    summary:
      "When reporting what someone said, move the verb one tense back and change pronouns and time expressions to match the new context.",
    body: [
      "**Reported speech** (also called indirect speech) tells us what someone said without quoting their exact words. The reporting verb is usually `said` or `told` (use `told` with an object: *She told me that...*; use `said` without: *She said that...*).",
      "The main verb in the reported clause typically shifts one tense back (called **backshift**):",
      "- present simple → past simple: *'I live here.'* → *He said he lived there.*",
      "- present continuous → past continuous: *'I'm working.'* → *She said she was working.*",
      "- present perfect → past perfect: *'I have finished.'* → *He said he had finished.*",
      "- past simple → past perfect: *'I left early.'* → *She said she had left early.*",
      "- `will` → `would`: *'I will call.'* → *He said he would call.*",
      "Also change pronouns and time/place expressions to match the new situation:",
      "- `I` → `he/she`, `you` → `I/they`, `here` → `there`, `now` → `then`, `today` → `that day`, `yesterday` → `the day before`.",
      "Backshift is not always required when the situation is still true: *She said she loves Paris.* (still true now).",
    ].join("\n\n"),
    examples: [
      "'I work in London.' → She said she worked in London.",
      "'We have already eaten.' → They told us they had already eaten.",
      "'It will be ready tomorrow.' → He said it would be ready the next day.",
      "'I'm leaving now.' → She said she was leaving then.",
    ],
    related: ["reported-speech-questions"],
  },
  {
    id: "reported-speech-questions",
    topic: "reported-speech",
    level: "B2",
    title: "Reported questions",
    summary:
      "Reported questions use statement word order (no inversion, no auxiliary do), and the verb backshifts in the same way as reported statements.",
    body: [
      "When we report a question, we do NOT use question word order. The reported question follows the word order of a statement (subject before verb), and does not use a question mark.",
      "For **yes/no questions**, introduce the reported clause with `if` or `whether`.",
      "For **wh-questions**, use the same question word (`what`, `where`, `when`, `why`, `how`, etc.) but follow it with statement word order.",
      "The verb backshifts in the same way as in reported statements.",
      "- *'Are you ready?'* → *She asked if I was ready.* (not: *she asked was I ready*)",
      "- *'Where do you live?'* → *He asked where I lived.* (not: *where did I live*)",
      "The reporting verb `asked` is standard; `wondered` and `wanted to know` are also natural alternatives.",
    ].join("\n\n"),
    examples: [
      "'Do you speak Spanish?' → She asked whether I spoke Spanish.",
      "'What time does the train leave?' → He asked what time the train left.",
      "'Why are you late?' → She asked why I was late.",
      "'Have you ever been to Greece?' → He asked if I had ever been to Greece.",
    ],
    related: ["reported-speech-statements"],
  },

  // ── PASSIVE ──────────────────────────────────────────────────────────────────
  {
    id: "passive-voice-basics",
    topic: "passive",
    level: "B1",
    title: "Passive voice: basics",
    summary:
      "Use the passive when the action is more important than who does it. Form: the correct tense of 'be' + past participle.",
    body: [
      "The **passive voice** focuses on what happens to the subject, not on who does the action. It is formed with the appropriate tense of `be` + the **past participle**.",
      "Common passive tenses:",
      "- Present simple: *The results are published every year.*",
      "- Past simple: *The contract was signed yesterday.*",
      "- Present perfect: *The email has been sent.*",
      "- Future: *The new bridge will be built next year.*",
      "If the agent (the person or thing doing the action) is mentioned, use **`by`**: *The window was broken by the storm.*",
      "We use the passive when:",
      "- The agent is unknown, obvious, or unimportant.",
      "- We want to keep the focus on the thing affected.",
      "- We want to sound formal or impersonal (common in scientific and news writing).",
    ].join("\n\n"),
    examples: [
      "The letter was delivered this morning. (who delivered it is not important)",
      "English is spoken in more than 50 countries.",
      "The painting has been stolen.",
      "The new hospital will be opened by the mayor next month.",
    ],
    related: ["passive-voice-advanced"],
  },
  {
    id: "passive-voice-advanced",
    topic: "passive",
    level: "B2",
    title: "Passive with modals and reporting verbs",
    summary:
      "Modals combine with the passive to give nuance (can be done, must be submitted); reporting verbs form impersonal passive structures common in formal writing.",
    body: [
      "**Modal passives** combine a modal verb with `be` + past participle:",
      "- *The report **must be submitted** by Friday.*",
      "- *Mistakes **can be made** under pressure.*",
      "- *The issue **should have been** reported earlier.* (modal + have + past participle for the past)",
      "**Reporting verb passives** are common in news and academic writing. Two key patterns:",
      "- `It is said that ...` / `It is believed that ...` / `It is thought that ...`",
      "- Subject + `is said to` + infinitive: *He is said to be the richest man in the city.*",
      "The second pattern (subject-fronted) is more elegant and is preferred in formal English.",
      "The passive is also used after `get` in informal English: *She got promoted last month.* The `get`-passive often implies something unexpected or dramatic.",
    ].join("\n\n"),
    examples: [
      "The problem could have been avoided if they had acted sooner.",
      "It is reported that hundreds of people attended the rally.",
      "The suspect is believed to be hiding in the north of the country.",
      "He got sacked after the audit revealed the errors.",
    ],
    related: ["passive-voice-basics"],
  },

  // ── GERUNDS & INFINITIVES ────────────────────────────────────────────────────
  {
    id: "gerunds-infinitives-basics",
    topic: "gerunds-infinitives",
    level: "B1",
    title: "Gerunds and infinitives after verbs",
    summary:
      "Some verbs are followed by a gerund (-ing), some by an infinitive (to + verb), and some by either — sometimes with a difference in meaning.",
    body: [
      "A **gerund** is the `-ing` form of a verb used as a noun. An **infinitive** is `to` + the base form of the verb. Many verbs in English require a specific form after them.",
      "Verbs followed by a **gerund** include: `enjoy`, `mind`, `finish`, `avoid`, `admit`, `deny`, `suggest`, `keep`, `miss`, `consider`, `practise`.",
      "- *She enjoys reading.*",
      "Verbs followed by an **infinitive** include: `want`, `hope`, `expect`, `decide`, `plan`, `manage`, `promise`, `agree`, `refuse`, `seem`, `offer`.",
      "- *He decided to leave early.*",
      "Some verbs can be followed by both, but with a **change in meaning**:",
      "- `remember`/`forget` + gerund = looking back at a past event: *I remember meeting her.* (I recall the event.)",
      "- `remember`/`forget` + infinitive = a future or habitual task: *Remember to lock the door.* (Don't forget the action.)",
      "- `try` + gerund = experiment with something: *Try adding more salt.*",
      "- `try` + infinitive = make an effort: *Try to be on time.*",
      "- `stop` + gerund = give up an activity: *She stopped smoking.*",
      "- `stop` + infinitive = pause for a purpose: *He stopped to buy a coffee.*",
    ].join("\n\n"),
    examples: [
      "I finished writing the report an hour ago.",
      "They agreed to meet at nine.",
      "Did you remember to turn off the oven?",
      "I'll never forget seeing the Northern Lights for the first time.",
      "She stopped talking when the teacher entered.",
      "He stopped to check the map.",
    ],
    related: [],
  },

  // ── WORD FORMATION ───────────────────────────────────────────────────────────
  {
    id: "word-formation-affixes",
    topic: "word-formation",
    level: "B2",
    title: "Word formation: prefixes and suffixes",
    summary:
      "Many English words are built from a root word plus a prefix (added at the front) or a suffix (added at the end) that changes the word's meaning or part of speech.",
    body: [
      "**Prefixes** are added to the beginning of a word and change its meaning without changing its part of speech. Common prefixes:",
      "- **`un-`, `in-`, `im-`, `il-`, `ir-`, `dis-`** = not / opposite: `unhappy`, `incorrect`, `impossible`, `illegal`, `irregular`, `disagree`",
      "- **`re-`** = again: `rewrite`, `reconsider`",
      "- **`over-`, `under-`** = too much / too little: `overestimate`, `underperform`",
      "- **`pre-`, `post-`** = before / after: `preview`, `post-war`",
      "**Suffixes** are added to the end and often change the word's part of speech. Common suffixes:",
      "- **`-tion`, `-sion`, `-ment`, `-ness`, `-ity`** create nouns: `celebration`, `improvement`, `happiness`, `ability`",
      "- **`-ful`, `-less`, `-ous`, `-al`, `-ive`, `-able`** create adjectives: `careful`, `useless`, `dangerous`, `national`, `creative`, `comfortable`",
      "- **`-ly`** typically creates adverbs from adjectives: `quickly`, `carefully`",
      "- **`-ise`/`-ize`, `-en`** create verbs: `organise`, `widen`, `strengthen`",
      "Spelling often changes when a suffix is added: `happy` → `happiness`; `manage` → `manageable`.",
    ].join("\n\n"),
    examples: [
      "The new policy led to considerable improvement in air quality. (improve → improvement)",
      "It was impossible to reach them by phone. (possible → impossible)",
      "She responded to the criticism in a remarkably calm and professional way. (profession → professional; remark → remarkably)",
      "The organisation decided to reconsider its strategy. (consider → reconsider)",
    ],
    related: [],
  },

  // ── COLLOCATIONS ─────────────────────────────────────────────────────────────
  {
    id: "collocations-common",
    topic: "collocations",
    level: "B2",
    title: "Common collocations",
    summary:
      "A collocation is a pair or group of words that naturally go together. Learning them as chunks — rather than individually — helps your English sound natural.",
    body: [
      "A **collocation** is a conventional pairing of words. Native speakers use them automatically; choosing an unusual combination (even if grammatically possible) sounds unnatural.",
      "**Verb + noun collocations** are among the most common:",
      "- `make` a mistake / a decision / a suggestion / an effort / progress",
      "- `do` research / homework / damage / business / your best",
      "- `take` a break / responsibility / an exam / place / advantage of",
      "- `have` a conversation / a rest / difficulty / a look / an impact",
      "Note: you `make` a mistake (not *do*) and you `do` research (not *make*).",
      "**Adjective + noun collocations** are also high-frequency:",
      "- `strong` argument, `heavy` rain, `light` traffic, `deep` sleep, `high` demand",
      "Note that `strong` collocates with words like `argument`, `evidence`, `coffee`, but `powerful` is preferred for `powerful speech` or `powerful engine`.",
      "The best way to build collocational knowledge is to notice and record word partnerships in context rather than trying to memorise isolated rules.",
    ].join("\n\n"),
    examples: [
      "She made considerable progress in the first term.",
      "Heavy rain caused widespread flooding across the region.",
      "The committee took responsibility for the error.",
      "I had a long conversation with my manager about the project.",
      "Can you do me a favour? (not: make me a favour)",
    ],
    related: ["phrasal-verbs-common"],
  },

  // ── PHRASAL VERBS ────────────────────────────────────────────────────────────
  {
    id: "phrasal-verbs-common",
    topic: "phrasal-verbs",
    level: "B1",
    title: "Common phrasal verbs",
    summary:
      "A phrasal verb is a verb combined with one or two particles (prepositions or adverbs) to create a new meaning that is often idiomatic.",
    body: [
      "A **phrasal verb** = a verb + a particle (an adverb or preposition, or both). The combined meaning is often completely different from the literal meanings of the individual words.",
      "- `give up` = stop trying or quit (not give something in an upward direction)",
      "- `find out` = discover information",
      "- `carry out` = perform or execute (a plan, a task, research)",
      "Phrasal verbs are either **separable** or **inseparable**:",
      "- **Separable**: the object can go between the verb and the particle, and MUST go between them when the object is a pronoun: *Turn the TV off.* / *Turn off the TV.* / *Turn it off.* (not *Turn off it.*)",
      "- **Inseparable**: the object always comes after the particle: *She looked after her sister.* (not *She looked her sister after.*)",
      "Common high-frequency phrasal verbs worth learning:",
      "- `look forward to` (anticipate eagerly), `look into` (investigate), `look after` (take care of)",
      "- `set up` (establish), `break down` (stop functioning), `come across` (encounter by chance)",
      "- `put off` (postpone), `bring up` (raise a topic or a child), `take off` (an aircraft departs; also to remove clothing)",
    ].join("\n\n"),
    examples: [
      "She finally gave up trying to contact them.",
      "Can you find out what time the match starts?",
      "I came across an old photograph while clearing out the attic.",
      "The meeting was put off until next week.",
      "Please turn it off before you leave. (not: turn off it)",
      "Who looks after the children while you are at work?",
    ],
    related: ["collocations-common"],
  },

  // ── COMPARATIVES & SUPERLATIVES ───────────────────────────────────────────────
  {
    id: "comparatives-superlatives",
    topic: "comparatives",
    level: "A2",
    title: "Comparatives and superlatives",
    summary:
      "Use comparatives to compare two things (-er or more + adjective), and superlatives to say something is the most or least of a group (-est or most + adjective).",
    body: [
      "**Comparatives** compare two people, things, or groups. Form:",
      "- One-syllable adjectives and some two-syllable ones: add **`-er`**: `tall` → `taller`, `fast` → `faster`.",
      "- Two-syllable adjectives ending in `-y` change to `-ier`: `happy` → `happier`.",
      "- Adjectives of two or more syllables (most of them): use **`more`**: `more interesting`, `more expensive`.",
      "Use **`than`** after a comparative: *This bag is heavier than that one.*",
      "**Superlatives** say something is at the top or bottom of a group. Form:",
      "- Short adjectives: add **`-est`**: `the tallest`, `the fastest`.",
      "- Longer adjectives: **`the most`**: *the most interesting film I've seen.*",
      "Always use **`the`** before a superlative.",
      "Irregular forms: `good` → `better` / `the best`; `bad` → `worse` / `the worst`; `far` → `farther` or `further` / `the farthest` or `the furthest`.",
      "Use **`as ... as`** to say two things are equal: *She is as tall as her brother.* Use **`not as ... as`** for inequality: *This café is not as busy as usual.*",
    ].join("\n\n"),
    examples: [
      "This exercise is harder than the previous one.",
      "She's more confident now than she was six months ago.",
      "That was the most exciting match of the tournament.",
      "My phone is not as new as yours.",
      "The journey was far worse than we had expected.",
    ],
    related: ["articles-a-an-the"],
  },
];
