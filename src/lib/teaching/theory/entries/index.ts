import type { TheoryEntry } from "../types";

// Curated grammar entries (K6 core). Each entry is original reference content with
// its OWN examples (never copied from a single source). Light markdown only — no
// raw HTML (isSafeEntry / scripts/check-theory.mjs enforce this). B2a expands this
// list into the full proofread CORE across the highest-frequency topics.

export const THEORY_ENTRIES: TheoryEntry[] = [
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
    related: ["quantifiers-some-any"],
  },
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
    related: ["second-conditional"],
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
    related: ["first-conditional"],
  },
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
];
