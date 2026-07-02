import type { TheoryEntry } from "../types";

// The full A1–C2 ENGLISH grammar syllabus (Learn · Theory). Each entry is original
// reference content with its OWN examples — light markdown only (paragraphs,
// **bold**, *italic*, `code`, and "- " lists), NEVER raw HTML (isSafeEntry /
// scripts/check-theory.mjs enforce this). Organised A1 → C2.
//
// The FRENCH set lives in ./fr.ts (FR_THEORY_ENTRIES); the registry (../index.ts)
// concatenates both and filters by each entry's `language` (absent ⇒ "en"). Kept
// import-free (only `import type`, erased at runtime) so scripts/check-theory.mjs
// can load it via Node type-stripping in a bare worktree.
//
// NOTE: the A1/A2 basics + the C1/C2 advanced entries were authored to cover the
// standard CEFR grammar syllabus and are flagged for a human proofread pass
// (BrE conventions) before the jury.

export const THEORY_ENTRIES: TheoryEntry[] = [
  {
    "id": "past-simple-regular",
    "topic": "tenses",
    "level": "A1",
    "title": "Past simple — regular verbs",
    "summary": "We use the past simple to talk about finished actions in the past. Regular verbs add -ed (or -d) to form the past simple.",
    "body": "To make the **past simple** of a regular verb, add **`-ed`** to the base form: *walk → walked*, *talk → talked*. If the verb already ends in `-e`, just add **`-d`**: *arrive → arrived*, *dance → danced*.\n\nWatch out for spelling:\n\n- Verbs ending in **consonant + y** change to `-ied`: *carry → carried*, *study → studied*.\n- Short verbs ending in one vowel + one consonant **double the consonant**: *stop → stopped*, *plan → planned*.\n\nFor **negatives** and **questions** in the past simple, use `did` / `didn't` + the **base verb** (NOT the `-ed` form). The `-ed` only goes on the main verb in affirmative sentences:\n\n- *They didn't arrive on time.*\n- *Did you enjoy the film? — Yes, I did.*",
    "examples": [
      "She walked to the market and bought some vegetables.",
      "We didn't watch television last night.",
      "Did you finish your homework before dinner?",
      "He stopped the car and asked for directions."
    ],
    "related": [
      "past-simple-irregular",
      "past-simple-present-perfect",
      "past-continuous"
    ]
  },
  {
    "id": "present-simple",
    "topic": "tenses",
    "level": "A1",
    "title": "Present simple",
    "summary": "We use the present simple to talk about habits, daily routines, and things that are always true. For he, she, and it, add -s to the verb.",
    "body": "Use the **present simple** for actions that happen regularly or facts that do not change: *She walks to school every day.* *Water boils at 100 degrees.*\n\nWith `he`, `she`, or `it`, add **`-s`** to the base verb: *work → works*, *play → plays*. Verbs ending in `-s`, `-sh`, `-ch`, `-x`, or `-o` add `-es`: *watch → watches*, *go → goes*. Verbs ending in **consonant + y** change to `-ies`: *study → studies*.\n\nFor **negatives**, use `don't` (= do not) or `doesn't` (= does not) before the base verb. For **questions**, put `do` or `does` before the subject:\n\n- *I don't eat meat.*\n- *She doesn't drink coffee.*\n- *Do you like jazz? — Yes, I do.*\n- *Does he play tennis? — No, he doesn't.*",
    "examples": [
      "My father gets up at six o'clock every morning.",
      "Birds don't have teeth.",
      "Does your sister study at university?",
      "The library closes at eight on weekdays."
    ],
    "related": [
      "verb-to-be",
      "negation-do-does",
      "frequency-adverbs"
    ]
  },
  {
    "id": "verb-to-be",
    "topic": "tenses",
    "level": "A1",
    "title": "The verb to be (present)",
    "summary": "The present forms of to be are am, is, and are. We use them to say who someone is, what something is like, or where something is.",
    "body": "**To be** changes its form depending on the subject. Use `am` with `I`, use `is` with `he`, `she`, or `it`, and use `are` with `you`, `we`, or `they`.\n\nTo make a **negative**, add `not` after the verb. We often use short forms: `am not`, `isn't` (= is not), `aren't` (= are not).\n\nTo make a **question**, put `am`, `is`, or `are` before the subject:\n\n- *Is she at home?* → Yes, she is. / No, she isn't.\n- *Are you ready?* → Yes, I am. / No, I'm not.\n\nNote: `I am not` has no common short form in statements. Do not say `I amn't`.",
    "examples": [
      "I am a student at this school.",
      "The café isn't open on Sundays.",
      "Are your parents at home right now?",
      "We are very happy with the result."
    ],
    "related": [
      "subject-pronouns",
      "yes-no-questions",
      "present-simple"
    ]
  },
  {
    "id": "possessive-adjectives",
    "topic": "pronouns",
    "level": "A1",
    "title": "Possessive adjectives",
    "summary": "Possessive adjectives like my, your, his, and her go before a noun to show who something belongs to. They always agree with the owner, not the thing owned.",
    "body": "A **possessive adjective** tells us who owns something. It comes **before a noun** and never changes form to match the noun — it changes to match the **owner**.\n\nHere is the full list:\n\n- `my` — belongs to I\n- `your` — belongs to you\n- `his` — belongs to he\n- `her` — belongs to she\n- `its` — belongs to it (used for animals and things)\n- `our` — belongs to we\n- `their` — belongs to they\n\nBe careful: `its` (possessive) has no apostrophe. *It's* (with an apostrophe) is short for *it is* — a completely different word.",
    "examples": [
      "Can I borrow your pen? I've lost mine.",
      "The cat is sleeping in its favourite chair.",
      "We invited all our friends to the party.",
      "The children left their bags in the classroom."
    ],
    "related": [
      "subject-pronouns",
      "possessive-pronouns",
      "articles-a-an-the"
    ]
  },
  {
    "id": "subject-pronouns",
    "topic": "pronouns",
    "level": "A1",
    "title": "Subject pronouns",
    "summary": "Subject pronouns are words like I, you, he, she, it, we, and they. We use them instead of repeating a noun as the subject of a sentence.",
    "body": "A **subject pronoun** is the word that does the action in a sentence. Instead of saying *Maria is kind. Maria helps everyone.* we say *She is kind. She helps everyone.*\n\nHere are the English subject pronouns:\n\n- `I` — the person speaking\n- `you` — the person you are talking to (one person or more than one)\n- `he` — a man or boy\n- `she` — a woman or girl\n- `it` — a thing, animal, or idea\n- `we` — the speaker and at least one other person\n- `they` — other people or things\n\nAlways put the subject pronoun **before the verb**. In English you must use it; you cannot drop it the way some languages do. Say *It is cold.* not just *Is cold.*",
    "examples": [
      "I live in a small flat near the city centre.",
      "He is my brother and she is my sister.",
      "We have class on Monday and they have class on Tuesday.",
      "The phone is old but it still works well."
    ],
    "related": [
      "verb-to-be",
      "possessive-adjectives",
      "object-pronouns"
    ]
  },
  {
    "id": "countable-uncountable",
    "topic": "nouns",
    "level": "A1",
    "title": "Countable and uncountable nouns",
    "summary": "Countable nouns are things you can count one by one, like apples and chairs. Uncountable nouns are things you cannot count, like water and music.",
    "body": "**Countable nouns** can be singular or plural. You can use `a` or `an` before them in the singular: *a cup*, *an apple*. In the plural you can use numbers or `some`: *two cups*, *some apples*.\n\n**Uncountable nouns** have no plural form. Do not use `a` or `an` with them. Use `some` or `any` instead:\n\n- *some water*, *some bread*, *some information*\n- *I need some help.* (NOT *a help*)\n\nUse **`many`** with countable nouns and **`much`** with uncountable nouns (mainly in negatives and questions):\n\n- *How many chairs are there?*\n- *How much sugar do you need?*\n- *There isn't much time left.*\n\nCommon uncountable nouns: *water, milk, tea, bread, rice, music, money, advice, information, weather, furniture*.",
    "examples": [
      "There are three chairs in the kitchen but very little furniture in the bedroom.",
      "Can I have some water, please? I don't have any left.",
      "How many eggs do we need for this recipe?",
      "She gave me some very useful advice."
    ],
    "related": [
      "singular-plural-nouns",
      "articles-a-an-the",
      "quantifiers-some-any"
    ]
  },
  {
    "id": "singular-plural-nouns",
    "topic": "nouns",
    "level": "A1",
    "title": "Singular and plural nouns",
    "summary": "A singular noun names one thing; a plural noun names more than one. Most plurals are formed by adding -s, but some nouns change in a different way.",
    "body": "To make most nouns **plural**, simply add `-s`: *book → books*, *car → cars*, *dog → dogs*.\n\nSome nouns need a small spelling change first:\n\n- Nouns ending in `-s`, `-sh`, `-ch`, or `-x` add `-es`: *bus → buses*, *dish → dishes*.\n- Nouns ending in a **consonant + y** drop the `y` and add `-ies`: *city → cities*, *baby → babies*.\n- Nouns ending in a **vowel + y** just add `-s`: *day → days*, *key → keys*.\n\nSome very common nouns are **irregular** — they change in a different way entirely:\n\n- *man → men*, *woman → women*\n- *child → children*, *person → people*\n- *tooth → teeth*, *foot → feet*\n- *mouse → mice*",
    "examples": [
      "There are three buses and two taxis outside the station.",
      "The children are playing in the garden.",
      "I bought two loaves of bread and some fresh tomatoes.",
      "Both men work at the same hospital."
    ],
    "related": [
      "articles-a-an-the",
      "countable-uncountable",
      "there-is-are"
    ]
  },
  {
    "id": "articles-a-an-the",
    "topic": "articles",
    "level": "A1",
    "title": "Articles: a, an, the",
    "summary": "Use a/an for one non-specific thing, the for a specific thing, and no article for general plural or uncountable nouns.",
    "body": "Use **`a`/`an`** with a singular countable noun when it is not specific, or mentioned for the first time. Use `a` before a consonant sound and `an` before a vowel sound (`a university`, `an hour` — it's the sound, not the letter).\n\nUse **`the`** when both the speaker and listener know exactly which thing you mean — because it is unique, already mentioned, or clear from context.\n\nUse **no article** (zero article) for plural or uncountable nouns when you mean things in general.\n\n- First mention vs second mention: *I bought a book. The book is about space.*",
    "examples": [
      "She is a doctor.",
      "I saw an elephant at the zoo. The elephant was huge.",
      "Water is essential for life. (general — no article)",
      "The sun rises in the east. (unique)"
    ],
    "related": [
      "articles-the-zero",
      "quantifiers-some-any"
    ]
  },
  {
    "id": "demonstratives",
    "topic": "determiners",
    "level": "A1",
    "title": "Demonstratives: this, that, these, those",
    "summary": "This, that, these, and those point to people or things. This and these are for things that are close; that and those are for things that are further away.",
    "body": "Use **`this`** (singular) and **`these`** (plural) for people or things that are **near** you:\n- *This book is on my desk right now.*\n- *These shoes are very comfortable.*\n\nUse **`that`** (singular) and **`those`** (plural) for people or things that are **further away**:\n- *That building over there is the town hall.*\n- *Those children in the park are very loud.*\n\nYou can also use demonstratives **alone** (without a noun following) to refer to something already mentioned or something you are pointing at:\n- *Is that your phone on the table?*\n- *I like these — can I try them on?*\n\nOn the phone, British English often uses *This is ...* to introduce yourself: *Hello, this is Anna.*",
    "examples": [
      "This coffee is too hot to drink right now.",
      "Are those your keys on the floor by the door?",
      "I'd like to try these trousers in a smaller size, please.",
      "That was a wonderful meal — thank you very much."
    ],
    "related": [
      "articles-a-an-the",
      "singular-plural-nouns",
      "there-is-are"
    ]
  },
  {
    "id": "prepositions-time-in-on-at",
    "topic": "prepositions",
    "level": "A1",
    "title": "Prepositions of time: in, on, at",
    "summary": "Use in for longer periods, on for days and dates, and at for clock times and points in the day.",
    "body": "These three prepositions of time follow a useful pattern, from biggest to smallest:\n\n- **`in`** — months, seasons, years, and parts of the day: `in July`, `in winter`, `in 2025`, `in the morning`.\n\n- **`on`** — days and dates: `on Monday`, `on 5 March`, `on my birthday`.\n\n- **`at`** — clock times and specific points: `at 7 o'clock`, `at night`, `at the weekend` (British English).\n\nWatch the common exceptions: `at night` (not *in*), and `at the weekend` in British English vs `on the weekend` in American English.",
    "examples": [
      "The meeting is at 3 p.m. on Friday.",
      "She was born in 1998.",
      "We usually travel in the summer.",
      "I'll see you at the weekend."
    ],
    "related": []
  },
  {
    "id": "negation-do-does",
    "topic": "questions",
    "level": "A1",
    "title": "Negatives with don't and doesn't",
    "summary": "In the present simple, we use don't or doesn't before the main verb to make a negative sentence. Use doesn't only with he, she, and it.",
    "body": "To make a **negative** in the present simple, put **`don't`** or **`doesn't`** before the base form of the verb.\n\nUse **`don't`** (= do not) with `I`, `you`, `we`, and `they`:\n- *I don't understand this word.*\n- *They don't live near here.*\n\nUse **`doesn't`** (= does not) with `he`, `she`, and `it`:\n- *She doesn't like cold weather.*\n- *The café doesn't open on Mondays.*\n\nImportant: after `don't` or `doesn't`, always use the **base verb** — never add `-s` or `-es`. Say *She doesn't eat meat.* NOT *She doesn't eats meat.*",
    "examples": [
      "I don't drink coffee in the evening.",
      "My brother doesn't enjoy cooking.",
      "We don't have class on Saturday.",
      "The dog doesn't bark at strangers."
    ],
    "related": [
      "present-simple",
      "yes-no-questions",
      "verb-to-be"
    ]
  },
  {
    "id": "yes-no-questions",
    "topic": "questions",
    "level": "A1",
    "title": "Yes/No questions",
    "summary": "Yes/No questions expect a yes or no answer. We form them by moving am, is, or are to the front, or by starting with do or does.",
    "body": "For questions with **to be**, put `am`, `is`, or `are` **before the subject**:\n\n- *Is your brother at home?*\n- *Are you a student?*\n\nFor questions with other verbs in the **present simple**, use `do` or `does` before the subject, then the base verb:\n\n- *Do you speak French?*\n- *Does she work in a bank?*\n\nFor **short answers**, do not just say *Yes* or *No* — add the auxiliary verb too:\n\n- *Is he tired? — Yes, he is. / No, he isn't.*\n- *Do they live here? — Yes, they do. / No, they don't.*\n- *Does she know? — Yes, she does. / No, she doesn't.*",
    "examples": [
      "Are your parents from London? — Yes, they are.",
      "Is this seat free? — No, it isn't, I'm afraid.",
      "Do you have a dictionary? — Yes, I do.",
      "Does the bus stop near the station? — No, it doesn't."
    ],
    "related": [
      "verb-to-be",
      "negation-do-does",
      "question-words"
    ]
  },
  {
    "id": "can-ability",
    "topic": "modals",
    "level": "A1",
    "title": "Can and can't for ability",
    "summary": "We use can to say someone is able to do something, and can't (cannot) to say they are not able to. Can is also used for simple requests and permission.",
    "body": "Use **`can`** + the **base verb** to talk about ability — something a person knows how to do or is able to do:\n- *She can swim very well.*\n- *I can speak a little Spanish.*\n\n**`Can't`** (= cannot) is the negative:\n- *He can't drive yet.*\n- *We can't hear you — please speak louder.*\n\nTo make a **question**, put `can` before the subject:\n- *Can you ride a bike? — Yes, I can. / No, I can't.*\n\n`Can` is also used for **requests** (*Can you help me, please?*) and asking for **permission** (*Can I open the window?*). The form never changes — you never add `-s` for he/she/it. Always use the base verb after `can`; never add `to`:\n- *She can sing.* (NOT *She can to sing.*)",
    "examples": [
      "My little sister can already read short books on her own.",
      "I'm sorry, but I can't come to the party on Friday.",
      "Can you pass me the salt, please?",
      "He can play the guitar but he can't read music."
    ],
    "related": [
      "modals-basic",
      "verb-to-be",
      "yes-no-questions"
    ]
  },
  {
    "id": "future-forms",
    "topic": "tenses",
    "level": "A2",
    "title": "Future forms: will, going to, present continuous",
    "summary": "English uses several forms to talk about the future: will for predictions and decisions, going to for plans and intentions, and the present continuous for fixed arrangements.",
    "body": "**`will` + base verb** is used for:\n\n- Spontaneous decisions made at the moment of speaking: *I'll get the door.*\n\n- Predictions based on opinion or belief: *I think it will rain tomorrow.*\n\n- Promises and offers: *I'll help you with that.*\n\n**`be going to` + base verb** is used for:\n\n- Plans and intentions decided before the moment of speaking: *I'm going to study medicine.*\n\n- Predictions based on evidence you can see right now: *Look at those clouds — it's going to rain.*\n\n**Present continuous** is used for fixed, arranged future events — particularly when a time or place has been organised: *We're meeting them at seven.*\n\nA useful rule of thumb: if a friend asks 'What are you doing tonight?' and you have a diary appointment, use the present continuous. If you make a quick offer on the spot, use `will`.",
    "examples": [
      "I'll have the pasta, please. (spontaneous decision)",
      "She's going to visit her grandmother next weekend. (prior plan)",
      "We're flying to Rome on Thursday. (fixed arrangement)",
      "The forecast says it will snow overnight. (prediction by opinion)",
      "Watch out — that vase is going to fall! (prediction by evidence)"
    ],
    "related": [
      "first-conditional",
      "present-simple-continuous"
    ]
  },
  {
    "id": "past-simple-irregular",
    "topic": "tenses",
    "level": "A2",
    "title": "Past simple: irregular verbs",
    "summary": "Some verbs do not add -ed in the past simple. They change their form completely, so you need to learn them. In questions and negatives, use did/didn't and the base form of the verb.",
    "body": "**Irregular verbs** have a special past simple form. You cannot guess it from the present form, so learning the most common ones is important.\n\nSome very common irregular verbs:\n- `go` → `went`\n- `have` → `had`\n- `see` → `saw`\n- `come` → `came`\n- `get` → `got`\n- `do` → `did`\n- `say` → `said`\n- `take` → `took`\n\nFor **questions**, use `Did` + subject + **base verb** (not the irregular form): *Did you see the film?*\n\nFor **negatives**, use `didn't` + **base verb**: *She didn't go to school yesterday.*\n\nRemember: once you use `did` or `didn't`, the main verb goes back to the base form. Never say *Did you went* or *I didn't saw*.",
    "examples": [
      "We went to the market on Saturday morning.",
      "She had a headache, so she stayed at home.",
      "Did you see the match last night?",
      "He didn't take his umbrella and he got very wet."
    ],
    "related": [
      "past-simple-regular",
      "past-continuous",
      "past-simple-present-perfect"
    ]
  },
  {
    "id": "present-simple-continuous",
    "topic": "tenses",
    "level": "A2",
    "title": "Present simple vs present continuous",
    "summary": "Use the present simple for habits and facts, and the present continuous for things happening right now or around now.",
    "body": "The **present simple** describes routines, habits, and things that are generally true. We often use it with adverbs of frequency like `always`, `usually`, `often`, `sometimes`, and `never`.\n\nThe **present continuous** (`be` + verb-`ing`) describes an action in progress now, or a temporary situation around the present.\n\nCommon time words:\n\n- Present simple: `every day`, `on Mondays`, `usually`, `never`\n\n- Present continuous: `now`, `right now`, `at the moment`, `today`\n\nSome verbs (called stative verbs) describe states, not actions — `know`, `like`, `want`, `believe` — and are normally used in the simple form, not the continuous.",
    "examples": [
      "She works in a hospital. (a fact / her job)",
      "She is working late tonight. (in progress / temporary)",
      "I usually drink tea, but right now I'm drinking coffee.",
      "I know the answer. (not: I am knowing the answer.)"
    ],
    "related": [
      "present-perfect",
      "past-simple-present-perfect"
    ]
  },
  {
    "id": "object-pronouns",
    "topic": "pronouns",
    "level": "A2",
    "title": "Object pronouns",
    "summary": "Object pronouns are me, you, him, her, it, us, and them. Use them after a verb or after a preposition instead of repeating a noun.",
    "body": "**Object pronouns** replace a noun when it is the object of a verb or comes after a preposition.\n\nHere are the subject pronouns and their matching object pronouns:\n- `I` → `me`\n- `you` → `you`\n- `he` → `him`\n- `she` → `her`\n- `it` → `it`\n- `we` → `us`\n- `they` → `them`\n\nUse an object pronoun **after a verb**: *Can you help me?* Use it **after a preposition** such as `to`, `for`, `with`, `at`: *This gift is for her.*\n\nDo not use a subject pronoun in these positions. It is wrong to say *Can you help I?* or *This gift is for she.*",
    "examples": [
      "My teacher explained the exercise and then helped me with it.",
      "I saw them at the bus stop this morning.",
      "She passed the salt to him without saying a word.",
      "We invited her to our party, but she couldn't come."
    ],
    "related": [
      "subject-pronouns",
      "possessive-adjectives",
      "reflexive-pronouns"
    ]
  },
  {
    "id": "possessive-pronouns",
    "topic": "pronouns",
    "level": "A2",
    "title": "Possessive pronouns",
    "summary": "Possessive pronouns are mine, yours, his, hers, ours, and theirs. They replace a possessive adjective and a noun together, so no noun follows them.",
    "body": "**Possessive pronouns** show that something belongs to someone. Unlike possessive adjectives (`my`, `your`, `his`, etc.), they stand **alone** — no noun comes after them.\n\nHere are the possessive pronouns:\n- `my bag` → **`mine`**\n- `your bag` → **`yours`**\n- `his bag` → **`his`**\n- `her bag` → **`hers`**\n- `our bag` → **`ours`**\n- `their bag` → **`theirs`**\n\nNote: there is no `its` as a possessive pronoun. Also, `his` is the same for both the adjective and the pronoun.\n\nUse a possessive pronoun when you do not want to repeat the noun: *My phone is old. Yours is new.* Here `yours` means *your phone*.",
    "examples": [
      "That red coat is mine — you left yours on the chair.",
      "Our garden is small, but theirs is enormous.",
      "He lent me his pen because I had forgotten hers.",
      "Is this seat free, or is it hers?"
    ],
    "related": [
      "possessive-adjectives",
      "object-pronouns",
      "reflexive-pronouns"
    ]
  },
  {
    "id": "reflexive-pronouns",
    "topic": "pronouns",
    "level": "A2",
    "title": "Reflexive pronouns",
    "summary": "Use reflexive pronouns when the subject and the object are the same person or thing. They are myself, yourself, himself, herself, itself, ourselves, yourselves, and themselves.",
    "body": "**Reflexive pronouns** show that the action goes back to the person who does it.\n\nHere are all the reflexive pronouns:\n- `I` → `myself`\n- `you` (one person) → `yourself`\n- `he` → `himself`\n- `she` → `herself`\n- `it` → `itself`\n- `we` → `ourselves`\n- `you` (more than one person) → `yourselves`\n- `they` → `themselves`\n\nUse a reflexive pronoun when the **subject and object are the same**: *She cut herself* (she cut her own finger). Compare: *She cut her* — this means she cut another person.\n\nYou can also use a reflexive pronoun for **emphasis**, meaning *without help*: *I made this cake myself.* This is not wrong, but it is not always necessary.",
    "examples": [
      "Be careful with that knife — don't hurt yourself.",
      "He was so proud because he fixed the bike himself.",
      "The cat washed itself quietly in the corner.",
      "We enjoyed ourselves at the school concert last week."
    ],
    "related": [
      "object-pronouns",
      "subject-pronouns",
      "possessive-pronouns"
    ]
  },
  {
    "id": "there-is-are",
    "topic": "quantifiers",
    "level": "A2",
    "title": "There is / There are",
    "summary": "Use there is and there are to say that something exists or to describe what is in a place. The verb agrees with the noun that follows it.",
    "body": "Use **`there is`** before a **singular** or uncountable noun: *There is a park near my house.* Use **`there are`** before a **plural** noun: *There are three windows in this room.*\n\nFor **negatives**, use `there isn't` or `there aren't`: *There isn't a supermarket on this street. There aren't any seats left.*\n\nFor **questions**, put the verb before `there`: *Is there a bank nearby? Are there any messages for me?*\n\nA common mistake is to use `it is` instead of `there is`. Say *There is a problem*, not *It is a problem* when you are introducing something for the first time.\n\n- Singular: *There is a cat on the roof.*\n- Plural: *There are many students in the library.*\n- Negative: *There isn't any milk in the fridge.*\n- Question: *Are there any good restaurants here?*",
    "examples": [
      "There is a small café at the end of the road.",
      "There are twelve months in a year.",
      "There isn't a bus stop near my flat, so I walk to the station.",
      "Are there any seats free at the back of the hall?"
    ],
    "related": [
      "countable-uncountable",
      "articles-a-an-the",
      "quantifiers-some-any"
    ]
  },
  {
    "id": "comparatives-superlatives",
    "topic": "comparatives",
    "level": "A2",
    "title": "Comparatives and superlatives",
    "summary": "Use comparatives to compare two things (-er or more + adjective), and superlatives to say something is the most or least of a group (-est or most + adjective).",
    "body": "**Comparatives** compare two people, things, or groups. Form:\n\n- One-syllable adjectives and some two-syllable ones: add **`-er`**: `tall` → `taller`, `fast` → `faster`.\n\n- Two-syllable adjectives ending in `-y` change to `-ier`: `happy` → `happier`.\n\n- Adjectives of two or more syllables (most of them): use **`more`**: `more interesting`, `more expensive`.\n\nUse **`than`** after a comparative: *This bag is heavier than that one.*\n\n**Superlatives** say something is at the top or bottom of a group. Form:\n\n- Short adjectives: add **`-est`**: `the tallest`, `the fastest`.\n\n- Longer adjectives: **`the most`**: *the most interesting film I've seen.*\n\nAlways use **`the`** before a superlative.\n\nIrregular forms: `good` → `better` / `the best`; `bad` → `worse` / `the worst`; `far` → `farther` or `further` / `the farthest` or `the furthest`.\n\nUse **`as ... as`** to say two things are equal: *She is as tall as her brother.* Use **`not as ... as`** for inequality: *This café is not as busy as usual.*",
    "examples": [
      "This exercise is harder than the previous one.",
      "She's more confident now than she was six months ago.",
      "That was the most exciting match of the tournament.",
      "My phone is not as new as yours.",
      "The journey was far worse than we had expected."
    ],
    "related": [
      "articles-a-an-the"
    ]
  },
  {
    "id": "frequency-adverbs",
    "topic": "adverbs",
    "level": "A2",
    "title": "Adverbs of frequency",
    "summary": "Adverbs of frequency tell you how often something happens. Common ones are always, usually, often, sometimes, rarely, and never. Their position in the sentence follows simple rules.",
    "body": "**Adverbs of frequency** say how often something happens. From most to least frequent:\n- `always` (100%)\n- `usually` / `normally`\n- `often`\n- `sometimes`\n- `rarely` / `seldom`\n- `never` (0%)\n\nWith most verbs, put the adverb **before the main verb**: *She always drinks coffee in the morning. I rarely watch television.*\n\nWith the verb **`to be`**, put the adverb **after** the verb: *He is always late. They are never rude.*\n\nWith **auxiliary verbs** (like `can`, `have`, `will`), put the adverb **between** the auxiliary and the main verb: *I have never seen that film. She can usually find a seat.*\n\n`Sometimes` can also go at the start or end of a sentence for emphasis: *Sometimes I take the train.*",
    "examples": [
      "My grandfather always reads the newspaper after breakfast.",
      "We are often tired after a long school day.",
      "She rarely forgets to do her homework.",
      "I sometimes walk home if the weather is nice."
    ],
    "related": [
      "present-simple",
      "present-simple-continuous",
      "question-words"
    ]
  },
  {
    "id": "basic-conjunctions",
    "topic": "conjunctions",
    "level": "A2",
    "title": "Basic conjunctions",
    "summary": "Conjunctions are words that join ideas together. The most common ones at this level are and, but, or, because, and so.",
    "body": "**Conjunctions** connect words, phrases, or sentences. Here are the most important ones at this level:\n\n- **`and`** — adds one idea to another: *I like football and tennis.*\n- **`but`** — shows a contrast or surprise: *The film was long but very exciting.*\n- **`or`** — gives a choice: *Would you like tea or coffee?*\n- **`because`** — gives a reason: *She was tired because she worked late.*\n- **`so`** — shows a result: *It was raining, so we stayed inside.*\n\nUse a **comma** before `but`, `so`, and `or` when they join two complete sentences: *I wanted to phone you, but I lost your number.*\n\nIn formal writing it is best not to begin a sentence with `because` on its own — it normally connects two ideas within one sentence.",
    "examples": [
      "He picked up his bag and left the room without a word.",
      "The hotel was cheap but comfortable.",
      "You can pay by card or cash — it doesn't matter.",
      "She missed the train, so she took a taxi to the airport."
    ],
    "related": [
      "complex-sentences",
      "zero-conditional",
      "discourse-markers"
    ]
  },
  {
    "id": "question-words",
    "topic": "questions",
    "level": "A2",
    "title": "Wh- question words",
    "summary": "Wh- question words like what, where, when, who, and how ask for specific information. In a wh- question, the question word comes first, followed by an auxiliary verb and then the subject.",
    "body": "**Wh- question words** ask for information, not just yes or no. Here are the most common ones:\n\n- **`what`** — asks about a thing or action: *What is your name?*\n- **`where`** — asks about a place: *Where do you live?*\n- **`when`** — asks about a time: *When did she arrive?*\n- **`who`** — asks about a person: *Who called you?*\n- **`why`** — asks for a reason: *Why are you late?*\n- **`which`** — asks for a choice: *Which bag is yours?*\n- **`whose`** — asks about possession: *Whose keys are on the table?*\n- **`how`** — asks about the way or manner: *How do you spell that?*\n\nWord order: **Wh- word + auxiliary + subject + main verb**: *Where did you go last night?*\n\nWhen **`who`** or **`what`** is the subject of the question, there is no auxiliary: *Who told you that?* (Not: *Who did tell you that?*)\n\n`How` can combine with adjectives and adverbs: `how much`, `how many`, `how long`, `how far`, `how often`.",
    "examples": [
      "What time does the lesson start?",
      "Where did you buy that jacket?",
      "Why didn't he come to the meeting yesterday?",
      "How long have you been waiting here?"
    ],
    "related": [
      "yes-no-questions",
      "indirect-questions",
      "reported-speech-questions"
    ]
  },
  {
    "id": "modals-basic",
    "topic": "modals",
    "level": "A2",
    "title": "Basic modal verbs: can, must, should",
    "summary": "Modal verbs like can, must, and should add a meaning to the main verb. They express ability, obligation, and advice. The main verb always stays in the base form.",
    "body": "**Modal verbs** come before the base form of the main verb. They do not add `-s` in the third person, and they do not use `do` or `does` in questions and negatives.\n\n- **`can`** — expresses **ability** or **permission**: *She can speak three languages. Can I open the window?*\n- **`must`** — expresses **strong obligation** or **necessity**: *You must wear a seatbelt. I must remember to post this letter.*\n- **`should`** — expresses **advice** or what is a good idea: *You should drink more water. She should see a doctor.*\n\nForm: **subject + modal + base verb** (no `to`, no `-s`):\n- *He can swim.* (correct)\n- not *He cans swim* or *He can to swim*\n\nFor negatives, add `not` after the modal: `cannot` (or `can't`), `must not` (`mustn't`), `should not` (`shouldn't`).\n\nFor questions, put the modal before the subject: *Can you help me? Should we leave now?*",
    "examples": [
      "She can run very fast — she wins every race.",
      "You must hand in your homework before Friday.",
      "He should apologise to his friend for what he said.",
      "Can they come to the party, or are they busy that evening?"
    ],
    "related": [
      "can-ability",
      "modals-obligation",
      "modals-deduction"
    ]
  },
  {
    "id": "past-continuous",
    "topic": "tenses",
    "level": "B1",
    "title": "Past continuous",
    "summary": "Use the past continuous (was/were + verb-ing) for an action that was in progress at a specific moment in the past, often interrupted by another event.",
    "body": "The **past continuous** is formed with `was`/`were` + the `-ing` form of the verb. It describes an action that was ongoing at a particular past moment.\n\nA very common pattern is to combine the past continuous with the past simple: the past continuous sets the background scene, and the past simple describes a shorter action that interrupts it.\n\n- *I was cooking dinner when the phone rang.*\n\nThe past continuous is also used for two simultaneous ongoing actions in the past.\n\n- *While she was reading, he was listening to music.*\n\nDo not use it with stative verbs — use the past simple instead: *I knew the answer* (not *I was knowing*).",
    "examples": [
      "When I arrived, they were having lunch.",
      "It was raining heavily when we left the office.",
      "She was studying all evening. (ongoing past activity)",
      "While the children were sleeping, the adults were talking."
    ],
    "related": [
      "present-simple-continuous",
      "past-simple-present-perfect"
    ]
  },
  {
    "id": "past-simple-present-perfect",
    "topic": "tenses",
    "level": "B1",
    "title": "Past simple vs present perfect",
    "summary": "The past simple is for finished actions at a known time; the present perfect links a past action to the present.",
    "body": "Use the **past simple** for a finished action when you say (or both people know) WHEN it happened: *I saw her yesterday.*\n\nUse the **present perfect** when the time is not stated or the period is unfinished, or the result matters now: *I have seen her* (at some point — the time isn't important).\n\nA common pattern: introduce news with the present perfect, then give the details in the past simple.\n\n- *I've been to Japan.* (experience) → *I went there in 2018 and stayed for a month.* (details)",
    "examples": [
      "I have broken my phone. I dropped it this morning.",
      "Did you finish the report yesterday? (specific past time)",
      "Have you finished the report? (not saying when — is it done now?)"
    ],
    "related": [
      "present-perfect",
      "present-simple-continuous"
    ]
  },
  {
    "id": "present-perfect",
    "topic": "tenses",
    "level": "B1",
    "title": "Present perfect",
    "summary": "Use the present perfect (have/has + past participle) to link the past to now: experiences, recent events, and unfinished time.",
    "body": "The **present perfect** connects a past action to the present. We form it with `have`/`has` + the past participle (e.g. `have seen`, `has gone`).\n\nWe use it for:\n\n- **Life experience**, without saying exactly when: *I have visited Rome.*\n\n- **Recent actions** with a present result: *I have lost my keys* (so I can't get in now).\n\n- **Unfinished time periods** with `today`, `this week`, `this year`.\n\nUseful words: `ever`, `never`, `just`, `already`, `yet`, `for`, and `since`. We use `for` with a length of time (`for three years`) and `since` with a starting point (`since 2020`).\n\nDo not use the present perfect with a finished time word like `yesterday` or `last year` — use the past simple there.",
    "examples": [
      "Have you ever eaten sushi?",
      "She has just finished her homework.",
      "We have lived here since 2019.",
      "I haven't seen that film yet."
    ],
    "related": [
      "past-simple-present-perfect",
      "present-simple-continuous"
    ]
  },
  {
    "id": "used-to",
    "topic": "tenses",
    "level": "B1",
    "title": "Used to and would for past habits",
    "summary": "Use used to + infinitive for past habits or states that are no longer true, and would for repeated past actions (not states).",
    "body": "**`used to` + infinitive** describes a past habit or a past state that has now changed. It can refer to both actions and states.\n\n- *I used to play the piano.* (I no longer do.)\n\n- *She used to live in Paris.* (a past state)\n\n**`would` + infinitive** also describes repeated past actions, but it cannot be used for past states.\n\n- *Every summer, we would drive to the coast.* (repeated action — correct)\n\n- *I would live in Paris.* (past state — this sounds wrong; use `used to` instead)\n\nNote: `be/get used to` + `-ing` is a different structure meaning 'be accustomed to', not a past habit: *I am used to working nights* (= I am accustomed to it).",
    "examples": [
      "He used to smoke, but he gave up three years ago.",
      "We would spend every Sunday at my grandmother's house.",
      "I didn't use to like coffee, but now I love it.",
      "She used to be very shy. (state — would is not possible here)"
    ],
    "related": [
      "past-continuous",
      "past-simple-present-perfect"
    ]
  },
  {
    "id": "quantifiers-some-any",
    "topic": "quantifiers",
    "level": "B1",
    "title": "Some, any, much, many",
    "summary": "Use some in positive sentences, any in negatives and questions, much with uncountable nouns, and many with countable nouns.",
    "body": "**`Some`** and **`any`** talk about an indefinite amount. Use `some` in positive statements; use `any` in negatives and most questions.\n\nUse `some` in a question when you are offering or requesting something: *Would you like some coffee?*\n\n**`Much`** goes with uncountable nouns (`much time`, `much money`); **`many`** goes with countable plural nouns (`many people`, `many books`). In positive sentences, `a lot of` works with both.",
    "examples": [
      "There are some apples on the table.",
      "Is there any milk left?",
      "We don't have much time.",
      "How many languages do you speak?"
    ],
    "related": [
      "articles-a-an-the"
    ]
  },
  {
    "id": "adjective-order",
    "topic": "adjectives",
    "level": "B1",
    "title": "Order of adjectives",
    "summary": "When several adjectives come before a noun, they follow a conventional order: opinion, size, age, shape, colour, origin, material, purpose. Breaking this order sounds unnatural to native speakers.",
    "body": "In English, adjectives before a noun are placed in a fixed conventional sequence. The widely used order is:\n\n- **Opinion** (*lovely, awful, strange*)\n- **Size** (*large, tiny, enormous*)\n- **Age** (*old, young, ancient*)\n- **Shape** (*round, square, flat*)\n- **Colour** (*red, dark blue, golden*)\n- **Origin** (*French, Japanese, northern*)\n- **Material** (*wooden, silk, concrete*)\n- **Purpose / qualifier** (*sleeping* bag, *running* shoes)\n\nIn practice, you rarely use more than two or three adjectives together. The sentence *a lovely little old round brown French wooden table* is a grammar textbook classic, but nobody would say it naturally. Two or three adjectives is the normal maximum.\n\nCommas are used between adjectives of the **same category** (*a warm, sunny afternoon*), but are not used between adjectives of different categories (*a small black leather bag*).",
    "examples": [
      "She was wearing a beautiful long red silk dress.",
      "He bought an ugly old brown wooden clock at the market.",
      "They moved into a lovely spacious Victorian house near the park.",
      "She handed me a small square silver box. (size, shape, material — no commas needed)"
    ],
    "related": [
      "comparatives-superlatives",
      "relative-clauses-defining",
      "collocations-common"
    ]
  },
  {
    "id": "indirect-questions",
    "topic": "questions",
    "level": "B1",
    "title": "Indirect questions",
    "summary": "Indirect questions are polite or formal ways of asking something. They use statement word order after a question phrase, with no inversion and no auxiliary like 'do' or 'does'.",
    "body": "An **indirect question** is introduced by a polite question phrase such as *Could you tell me…*, *Do you know…*, *I was wondering…*, or *Would you mind telling me…*. After this phrase, the word order is the same as a statement — the subject comes before the verb, and you do NOT use auxiliary `do`/`does`/`did` or invert the subject and verb.\n\nFor **wh- questions** (who, what, where, when, why, how), keep the question word and use statement order: *Can you tell me **where the museum is**?* (NOT *where is the museum*).\n\nFor **yes/no questions**, use `if` or `whether` after the question phrase: *Do you know **if/whether** the shop is open?* There is no inversion and no auxiliary verb.\n\n- Direct: *Where does the bus stop?* → Indirect: *Could you tell me where the bus stops?*\n- Direct: *Is there a cash machine nearby?* → Indirect: *Do you know if there is a cash machine nearby?*",
    "examples": [
      "Could you tell me where the nearest pharmacy is?",
      "Do you know if this train stops at Oxford?",
      "I was wondering whether you could help me with this form.",
      "Can you remember what time the meeting starts? (statement word order after 'what time')"
    ],
    "related": [
      "yes-no-questions",
      "question-words",
      "reported-speech-questions"
    ]
  },
  {
    "id": "first-conditional",
    "topic": "conditionals",
    "level": "B1",
    "title": "First conditional",
    "summary": "Use the first conditional for a real or likely future situation and its result: If + present simple, will + verb.",
    "body": "The **first conditional** talks about a real possibility in the future. Form: **`If` + present simple, `will` + base verb**.\n\nThe `if`-clause uses the present simple (NOT `will`), even though it refers to the future. The result clause uses `will` (or another modal like `can`, `might`, `should`).\n\nYou can swap the order of the clauses; use a comma only when the `if`-clause comes first.\n\n- *If it rains, we will stay home.* / *We will stay home if it rains.*\n\nUse `unless` to mean *if not*: *Unless you hurry, you'll miss the bus.*",
    "examples": [
      "If you study hard, you will pass the exam.",
      "If I have time, I might call you.",
      "We won't go to the beach if the weather is bad."
    ],
    "related": [
      "second-conditional",
      "third-conditional"
    ]
  },
  {
    "id": "zero-conditional",
    "topic": "conditionals",
    "level": "B1",
    "title": "Zero conditional",
    "summary": "Use the zero conditional for facts, scientific truths, and things that are always true. Both clauses use the present simple.",
    "body": "The **zero conditional** expresses general truths, facts, and situations where one thing always causes another. Form: **`If`/`When` + present simple, present simple**.\n\nBoth the `if`-clause and the result clause are in the present simple. The result is certain every time the condition is met — it is not about a future possibility, but about what is always the case. You can use `when` instead of `if` when the condition is a routine event.\n\nContrast with the **first conditional**, which is about a specific future possibility (*If it rains tomorrow, I will take an umbrella.*). The zero conditional is timeless (*If it rains, the ground gets wet.* — always true).\n\n- *If you heat water to 100°C, it boils.*\n- *When the sun sets, the temperature drops.*\n- *If you mix red and blue, you get purple.*",
    "examples": [
      "If you leave butter in the sun, it melts.",
      "When the tide goes out, the rocks are covered in seaweed.",
      "Plants die if they do not get enough water.",
      "If I drink coffee in the evening, I can't sleep. (personal general truth)"
    ],
    "related": [
      "first-conditional",
      "second-conditional",
      "present-simple"
    ]
  },
  {
    "id": "modals-obligation",
    "topic": "modals",
    "level": "B1",
    "title": "Obligation: must, have to, should",
    "summary": "Use must / have to for strong obligation, should for advice, and mustn't vs don't have to for two very different negatives.",
    "body": "**`Must`** and **`have to`** both express strong obligation. `Must` often feels personal (the speaker's authority or strong feeling); `have to` often comes from an outside rule or circumstance.\n\n**`Should`** (and `ought to`) give advice or say what is a good idea — weaker than obligation.\n\nBe careful with the negatives — they mean opposite things:\n\n- **`mustn't`** = it is forbidden (do NOT do it).\n\n- **`don't have to`** = it is not necessary (you can if you want).",
    "examples": [
      "You must wear a seatbelt. (a rule)",
      "I have to work on Saturday. (circumstance)",
      "You should see a doctor. (advice)",
      "You mustn't smoke here. vs You don't have to come if you're tired."
    ],
    "related": []
  },
  {
    "id": "reported-speech-statements",
    "topic": "reported-speech",
    "level": "B1",
    "title": "Reported speech: statements",
    "summary": "When reporting what someone said, move the verb one tense back and change pronouns and time expressions to match the new context.",
    "body": "**Reported speech** (also called indirect speech) tells us what someone said without quoting their exact words. The reporting verb is usually `said` or `told` (use `told` with an object: *She told me that...*; use `said` without: *She said that...*).\n\nThe main verb in the reported clause typically shifts one tense back (called **backshift**):\n\n- present simple → past simple: *'I live here.'* → *He said he lived there.*\n\n- present continuous → past continuous: *'I'm working.'* → *She said she was working.*\n\n- present perfect → past perfect: *'I have finished.'* → *He said he had finished.*\n\n- past simple → past perfect: *'I left early.'* → *She said she had left early.*\n\n- `will` → `would`: *'I will call.'* → *He said he would call.*\n\nAlso change pronouns and time/place expressions to match the new situation:\n\n- `I` → `he/she`, `you` → `I/they`, `here` → `there`, `now` → `then`, `today` → `that day`, `yesterday` → `the day before`.\n\nBackshift is not always required when the situation is still true: *She said she loves Paris.* (still true now).",
    "examples": [
      "'I work in London.' → She said she worked in London.",
      "'We have already eaten.' → They told us they had already eaten.",
      "'It will be ready tomorrow.' → He said it would be ready the next day.",
      "'I'm leaving now.' → She said she was leaving then."
    ],
    "related": [
      "reported-speech-questions"
    ]
  },
  {
    "id": "relative-clauses-defining",
    "topic": "relative-clauses",
    "level": "B1",
    "title": "Defining relative clauses",
    "summary": "A defining relative clause identifies exactly which person or thing you mean. It is essential to the meaning and uses no commas.",
    "body": "A **defining relative clause** tells us which specific person or thing we are talking about. Without it, the sentence loses its essential meaning.\n\nRelative pronouns used:\n\n- **`who`** (or `that`) for people: *the woman who called yesterday*\n\n- **`which`** (or `that`) for things: *the book which I borrowed*\n\n- **`where`** for places: *the city where I grew up*\n\n- **`whose`** for possession: *the student whose essay won the prize*\n\nIn defining clauses, you can omit the relative pronoun when it is the **object** of the clause (not the subject): *the film (that) I watched last night* — `that`/`which`/`who` can be dropped here.\n\nNo commas are used in defining relative clauses.",
    "examples": [
      "The man who lives next door is a teacher.",
      "This is the house that I grew up in.",
      "She's the colleague whose opinion I respect most.",
      "The restaurant where we ate has closed down.",
      "The report (that) you sent me was very clear. (pronoun dropped — it is the object)"
    ],
    "related": [
      "relative-clauses-non-defining"
    ]
  },
  {
    "id": "gerunds-infinitives-basics",
    "topic": "gerunds-infinitives",
    "level": "B1",
    "title": "Gerunds and infinitives after verbs",
    "summary": "Some verbs are followed by a gerund (-ing), some by an infinitive (to + verb), and some by either — sometimes with a difference in meaning.",
    "body": "A **gerund** is the `-ing` form of a verb used as a noun. An **infinitive** is `to` + the base form of the verb. Many verbs in English require a specific form after them.\n\nVerbs followed by a **gerund** include: `enjoy`, `mind`, `finish`, `avoid`, `admit`, `deny`, `suggest`, `keep`, `miss`, `consider`, `practise`.\n\n- *She enjoys reading.*\n\nVerbs followed by an **infinitive** include: `want`, `hope`, `expect`, `decide`, `plan`, `manage`, `promise`, `agree`, `refuse`, `seem`, `offer`.\n\n- *He decided to leave early.*\n\nSome verbs can be followed by both, but with a **change in meaning**:\n\n- `remember`/`forget` + gerund = looking back at a past event: *I remember meeting her.* (I recall the event.)\n\n- `remember`/`forget` + infinitive = a future or habitual task: *Remember to lock the door.* (Don't forget the action.)\n\n- `try` + gerund = experiment with something: *Try adding more salt.*\n\n- `try` + infinitive = make an effort: *Try to be on time.*\n\n- `stop` + gerund = give up an activity: *She stopped smoking.*\n\n- `stop` + infinitive = pause for a purpose: *He stopped to buy a coffee.*",
    "examples": [
      "I finished writing the report an hour ago.",
      "They agreed to meet at nine.",
      "Did you remember to turn off the oven?",
      "I'll never forget seeing the Northern Lights for the first time.",
      "She stopped talking when the teacher entered.",
      "He stopped to check the map."
    ],
    "related": []
  },
  {
    "id": "past-perfect",
    "topic": "tenses",
    "level": "B2",
    "title": "Past perfect",
    "summary": "Use the past perfect (had + past participle) to show that one action was completed before another past event or past point in time. It is the 'past of the past'.",
    "body": "The **past perfect** is formed with **`had` + past participle** for all persons. It establishes a clear sequence: the past perfect action happened *first*, and the simple past action happened *after* it.\n\nIt frequently appears with the conjunctions **`before`**, **`after`**, **`by the time`**, **`as soon as`**, **`when`**, **`once`**, and the adverb **`already`**.\n\n- *By the time the ambulance arrived, the patient had already regained consciousness.*\n- *After she had read the report, she called an emergency meeting.*\n\nWhen the sequence of events is made clear by `before` or `after`, native speakers sometimes use the past simple for both verbs: *She called a meeting after she read the report.* However, the past perfect is always correct and is often preferred in formal writing.\n\nIn **reported speech**, a past simple verb often shifts back to past perfect: *'I finished the project'* → *He said he had finished the project.*\n\nCommon pitfalls:\n- Do not overuse the past perfect; use it only when the time relationship genuinely needs clarifying.\n- Do not confuse **`had`** (past perfect auxiliary) with **`would have`** (third conditional).",
    "examples": [
      "By the time the guests arrived, the host had prepared all three courses.",
      "She realised she had left her phone on the train only when she reached the office.",
      "The director had already announced the results before the votes were officially counted.",
      "He felt exhausted because he hadn't slept properly for several days before the exam."
    ],
    "related": [
      "past-continuous",
      "past-simple-present-perfect",
      "third-conditional"
    ]
  },
  {
    "id": "present-perfect-continuous",
    "topic": "tenses",
    "level": "B2",
    "title": "Present perfect continuous",
    "summary": "Use the present perfect continuous (have/has been + -ing) for an activity that started in the past and is still going on, or has just stopped and left a visible result. Contrast it carefully with the present perfect simple.",
    "body": "The **present perfect continuous** is formed with **`have/has been` + `-ing`**. It emphasises the *duration* or *ongoing nature* of an activity, and often explains a present situation by pointing to recent action.\n\nContrast it with the **present perfect simple**, which emphasises a *completed result* or *how many times* something happened.\n\n- *She has been running* → focuses on the activity itself (she may still be running, or stopped recently; she looks tired).\n- *She has run five kilometres* → focuses on the completed achievement.\n\nWith certain **stative verbs** (`know`, `believe`, `belong`, `contain`), only the simple form is used, even when duration is implied: *I have known her for years* (not *have been knowing*).\n\nTime expressions such as **`for`**, **`since`**, and **`all day/morning`** are common with this tense and signal how long the activity has been going on.",
    "examples": [
      "They have been renovating the old library for nearly eight months and it still isn't finished.",
      "Your eyes are red — have you been crying?",
      "He has been working at the same firm since he graduated, so he knows all its procedures.",
      "I've been waiting for the bus for half an hour. (contrast: I've waited for it twice today — two completed waits)"
    ],
    "related": [
      "past-perfect",
      "past-simple-present-perfect",
      "present-perfect"
    ]
  },
  {
    "id": "articles-the-zero",
    "topic": "articles",
    "level": "B2",
    "title": "The vs zero article: advanced cases",
    "summary": "At higher levels, the key challenge is knowing when the is needed before nouns that look general, and when to use no article at all.",
    "body": "Use **`the`** before:\n\n- Geographical features that are plural or have a common noun as part of their name: `the Alps`, `the Amazon`, `the Pacific Ocean`, `the United Kingdom`.\n\n- Institutions when you refer to the building or physical place: *She's in the hospital* (as a patient) vs *She works in hospital administration* (general role, no article).\n\n- Superlatives and ordinals: `the tallest building`, `the first time`.\n\nUse **no article (zero article)** before:\n\n- Singular proper nouns for most countries, cities, languages, and continents: `France`, `London`, `Spanish`, `Asia`.\n\n- Meals, games, sports, and academic subjects used in a general sense: `breakfast`, `chess`, `football`, `history`.\n\n- Abstract nouns used in a general sense: `love`, `justice`, `freedom`.\n\nThe difference between *go to school* (as a pupil, general function) and *go to the school* (to the specific building for another reason) is a classic test of this contrast.",
    "examples": [
      "The Nile is the longest river in Africa.",
      "She is studying medicine. (no article — general academic subject)",
      "He went to prison for five years. (as a prisoner — general institution)",
      "The judge went to the prison to interview a witness. (the building)",
      "I love music. (abstract, general — no article)"
    ],
    "related": [
      "articles-a-an-the"
    ]
  },
  {
    "id": "second-conditional",
    "topic": "conditionals",
    "level": "B2",
    "title": "Second conditional",
    "summary": "Use the second conditional for unreal or unlikely present/future situations: If + past simple, would + verb.",
    "body": "The **second conditional** describes an imaginary, unlikely, or impossible situation now or in the future. Form: **`If` + past simple, `would` + base verb**.\n\nThe past simple here does not mean past time — it signals that the situation is hypothetical.\n\nWith the verb `be`, formal English uses `were` for all persons (`If I were you...`), though `was` is common in speech.\n\nUse `would`, or `could`/`might` in the result clause for ability or possibility.",
    "examples": [
      "If I had more money, I would travel the world.",
      "If I were you, I would apologise.",
      "She could get the job if she spoke French."
    ],
    "related": [
      "first-conditional",
      "third-conditional"
    ]
  },
  {
    "id": "modals-deduction",
    "topic": "modals",
    "level": "B2",
    "title": "Modal verbs for deduction and probability",
    "summary": "Use must, might, may, could, and can't to express how certain you are that something is true in the present. The choice of modal signals your degree of confidence.",
    "body": "When making **deductions** about the present, English uses modal verbs to signal degrees of certainty. The main ones at B2 are:\n\n- **`must`** — you are logically certain it is true: *She must be exhausted after that flight.*\n- **`might` / `may` / `could`** — you think it is possible but are not sure: *He might be in a meeting; try again later.*\n- **`can't`** — you are logically certain it is NOT true: *That can't be her brother — he lives in Canada.*\n\nFor **negative deduction** (it is not possible), use **`can't`** or **`couldn't`**, not *mustn't*. `Mustn't` expresses prohibition, not logical impossibility.\n\nFor deduction about a **past** situation, add `have + past participle` after the modal: *She must have missed the train. He can't have read the instructions properly. They might have left already.*\n\nNote that **`must`** for deduction is always **positive** in standard British English; the negative equivalent is `can't`, not *must not*.",
    "examples": [
      "The lights are off and there's no car in the drive — they must be out for the evening.",
      "I'm not sure where my keys are; they might be in my coat pocket.",
      "That can't be the right address — this is a car park.",
      "She could be stuck in traffic, which would explain why she hasn't arrived yet."
    ],
    "related": [
      "advanced-modals",
      "nuanced-modals",
      "modals-basic"
    ]
  },
  {
    "id": "causative",
    "topic": "passive",
    "level": "B2",
    "title": "Causative have/get something done",
    "summary": "Use the causative structure (have/get + object + past participle) to show that the subject arranges for someone else to perform an action on their behalf, rather than doing it themselves.",
    "body": "The **causative** is formed with **`have` + object + past participle** (or **`get` + object + past participle** in more informal contexts). The key idea is that the subject does not carry out the action personally — they commission or arrange for it.\n\n- *I had my car serviced.* (A mechanic serviced it for me.)\n- *She's getting her hair cut this afternoon.* (A hairdresser will cut it.)\n\n`Get` is generally more informal and more common in spoken British English. `Have` is preferred in formal written contexts.\n\nThe tense is shown on **`have/get`**, not on the past participle, which stays unchanged:\n\n- Present: *I have my post redirected.*\n- Past: *She had the documents translated.*\n- Future: *We're going to have the boiler replaced.*\n- Perfect: *He's had his passport renewed.*\n\nA common pitfall is to confuse the causative with the simple passive. The causative implies the subject *arranges* the action; the passive simply describes what happens to someone or something without stressing who arranged it.\n\nThe causative can also express an **unwanted event** (something done to the subject without their wish): *They had their luggage stolen at the airport.*",
    "examples": [
      "We're planning to have the entire roof retiled before winter arrives.",
      "She got her essay proofread by a native speaker before submitting it.",
      "He had his blood pressure checked at the pharmacy on his way home.",
      "They had their car broken into while it was parked outside the theatre. (unwanted event)"
    ],
    "related": [
      "passive-voice-basics",
      "passive-voice-advanced",
      "modals-obligation"
    ]
  },
  {
    "id": "passive-voice-basics",
    "topic": "passive",
    "level": "B2",
    "title": "Passive voice: basics",
    "summary": "Use the passive when the action is more important than who does it. Form: the correct tense of 'be' + past participle.",
    "body": "The **passive voice** focuses on what happens to the subject, not on who does the action. It is formed with the appropriate tense of `be` + the **past participle**.\n\nCommon passive tenses:\n\n- Present simple: *The results are published every year.*\n\n- Past simple: *The contract was signed yesterday.*\n\n- Present perfect: *The email has been sent.*\n\n- Future: *The new bridge will be built next year.*\n\nIf the agent (the person or thing doing the action) is mentioned, use **`by`**: *The window was broken by the storm.*\n\nWe use the passive when:\n\n- The agent is unknown, obvious, or unimportant.\n\n- We want to keep the focus on the thing affected.\n\n- We want to sound formal or impersonal (common in scientific and news writing).",
    "examples": [
      "The letter was delivered this morning. (who delivered it is not important)",
      "English is spoken in more than 50 countries.",
      "The painting has been stolen.",
      "The new hospital will be opened by the mayor next month."
    ],
    "related": [
      "passive-voice-advanced"
    ]
  },
  {
    "id": "reported-speech-questions",
    "topic": "reported-speech",
    "level": "B2",
    "title": "Reported questions",
    "summary": "Reported questions use statement word order (no inversion, no auxiliary do), and the verb backshifts in the same way as reported statements.",
    "body": "When we report a question, we do NOT use question word order. The reported question follows the word order of a statement (subject before verb), and does not use a question mark.\n\nFor **yes/no questions**, introduce the reported clause with `if` or `whether`.\n\nFor **wh-questions**, use the same question word (`what`, `where`, `when`, `why`, `how`, etc.) but follow it with statement word order.\n\nThe verb backshifts in the same way as in reported statements.\n\n- *'Are you ready?'* → *She asked if I was ready.* (not: *she asked was I ready*)\n\n- *'Where do you live?'* → *He asked where I lived.* (not: *where did I live*)\n\nThe reporting verb `asked` is standard; `wondered` and `wanted to know` are also natural alternatives.",
    "examples": [
      "'Do you speak Spanish?' → She asked whether I spoke Spanish.",
      "'What time does the train leave?' → He asked what time the train left.",
      "'Why are you late?' → She asked why I was late.",
      "'Have you ever been to Greece?' → He asked if I had ever been to Greece."
    ],
    "related": [
      "reported-speech-statements"
    ]
  },
  {
    "id": "relative-clauses-non-defining",
    "topic": "relative-clauses",
    "level": "B2",
    "title": "Non-defining relative clauses",
    "summary": "A non-defining relative clause adds extra information about a noun, but does not identify it. It is always separated by commas and cannot use 'that'.",
    "body": "A **non-defining relative clause** gives additional, non-essential information. Remove it and the sentence still makes complete sense — you know exactly which person or thing is meant without it.\n\nThese clauses are always set off by commas (or dashes in informal writing). The information is like a parenthetical aside.\n\nRules for non-defining clauses:\n\n- Use **`who`** for people: *My sister, who lives in Madrid, is visiting next week.*\n\n- Use **`which`** for things — **never `that`** in non-defining clauses.\n\n- **`which`** can refer to the whole preceding clause: *She passed the exam, which surprised everyone.*\n\nThe relative pronoun can never be omitted in a non-defining clause (unlike in defining clauses).",
    "examples": [
      "My father, who worked as an engineer, retired last year.",
      "The film, which came out in 2019, won three awards.",
      "We visited the old library, which had been built in the nineteenth century.",
      "She turned down the offer, which I found surprising."
    ],
    "related": [
      "relative-clauses-defining"
    ]
  },
  {
    "id": "complex-sentences",
    "topic": "clauses",
    "level": "B2",
    "title": "Building complex sentences with subordinate clauses",
    "summary": "A complex sentence contains a main clause and one or more subordinate clauses joined by subordinating conjunctions. Different conjunctions express different logical relationships such as time, reason, contrast, purpose, and condition.",
    "body": "A **complex sentence** has at least one **main clause** and at least one **subordinate clause**. The subordinate clause is introduced by a **subordinating conjunction** and cannot stand alone as a complete sentence.\n\nKey relationships and their conjunctions:\n\n- **Time**: `when`, `while`, `as`, `before`, `after`, `until`, `as soon as`, `by the time`\n- **Reason/cause**: `because`, `since`, `as`\n- **Contrast/concession**: `although`, `even though`, `whereas`, `while`\n- **Purpose**: `so that`, `in order that`, `in case`\n- **Condition**: `if`, `unless`, `provided that`, `as long as`\n- **Result**: `so ... that`, `such ... that`\n\nThe subordinate clause can come **before or after** the main clause. When it comes first, use a **comma** to separate the two clauses: *Although the report was lengthy, its conclusions were clear.* When it follows the main clause, the comma is usually omitted: *Its conclusions were clear although the report was lengthy.*\n\nA common B2 pitfall is using a **coordinating conjunction** (`but`, `so`) when the meaning requires a subordinating one (`although`, `so that`). Coordinators join two equal clauses; subordinators create a dependency between them, which adds precision and allows for much more varied sentence structure.",
    "examples": [
      "Although the weather forecast was poor, they decided to set off on the hike early in the morning.",
      "She revised her notes every evening so that she would feel fully prepared for the examination.",
      "Whereas her sister prefers living in the city, she has always found the countryside more appealing.",
      "He had left the building by the time the fire alarm sounded, which was fortunate."
    ],
    "related": [
      "relative-clauses-defining",
      "relative-clauses-non-defining",
      "discourse-markers"
    ]
  },
  {
    "id": "inversion-basic",
    "topic": "inversion",
    "level": "B2",
    "title": "Inversion after negative and limiting adverbials",
    "summary": "When a negative or limiting adverbial is moved to the front of a sentence for emphasis, the auxiliary verb comes before the subject, mirroring question word order. This structure is formal and emphatic.",
    "body": "In standard declarative sentences, English follows the order **subject → verb**. **Inversion** reverses this so that **auxiliary → subject** when a negative or limiting adverbial is placed at the front for emphasis.\n\nCommon triggers for this inversion include:\n\n- **`Never`**, **`rarely`**, **`seldom`**, **`hardly`**, **`scarcely`**: *Never have I seen such dedication.*\n- **`Only then`**, **`only after`**, **`only when`**, **`only by`**: *Only then did she understand the consequences.*\n- **`Not until`**: *Not until the last vote was counted did the tension ease.*\n- **`No sooner ... than`**: *No sooner had we sat down than the alarm went off.*\n- **`Little`** (meaning 'not at all'): *Little did he know what lay ahead.*\n\nNote that this inversion is **formal and literary** in register. In everyday speech, the fronted adverbial often appears without inversion: *I have never seen such dedication.*\n\nFor sentences with no auxiliary (present/past simple), insert **`do/does/did`** exactly as you would in a question: *Rarely does she leave the office before seven o'clock.*",
    "examples": [
      "Never have I encountered a more determined group of students.",
      "Only after the meeting ended did the manager reveal the true figures.",
      "Not until she arrived home did she notice that her keys were missing.",
      "Hardly had the ceremony begun when a thunderstorm broke overhead."
    ],
    "related": [
      "inversion-emphasis",
      "emphatic-cleft",
      "discourse-markers"
    ]
  },
  {
    "id": "word-formation-affixes",
    "topic": "word-formation",
    "level": "B2",
    "title": "Word formation: prefixes and suffixes",
    "summary": "Many English words are built from a root word plus a prefix (added at the front) or a suffix (added at the end) that changes the word's meaning or part of speech.",
    "body": "**Prefixes** are added to the beginning of a word and change its meaning without changing its part of speech. Common prefixes:\n\n- **`un-`, `in-`, `im-`, `il-`, `ir-`, `dis-`** = not / opposite: `unhappy`, `incorrect`, `impossible`, `illegal`, `irregular`, `disagree`\n\n- **`re-`** = again: `rewrite`, `reconsider`\n\n- **`over-`, `under-`** = too much / too little: `overestimate`, `underperform`\n\n- **`pre-`, `post-`** = before / after: `preview`, `post-war`\n\n**Suffixes** are added to the end and often change the word's part of speech. Common suffixes:\n\n- **`-tion`, `-sion`, `-ment`, `-ness`, `-ity`** create nouns: `celebration`, `improvement`, `happiness`, `ability`\n\n- **`-ful`, `-less`, `-ous`, `-al`, `-ive`, `-able`** create adjectives: `careful`, `useless`, `dangerous`, `national`, `creative`, `comfortable`\n\n- **`-ly`** typically creates adverbs from adjectives: `quickly`, `carefully`\n\n- **`-ise`/`-ize`, `-en`** create verbs: `organise`, `widen`, `strengthen`\n\nSpelling often changes when a suffix is added: `happy` → `happiness`; `manage` → `manageable`.",
    "examples": [
      "The new policy led to considerable improvement in air quality. (improve → improvement)",
      "It was impossible to reach them by phone. (possible → impossible)",
      "She responded to the criticism in a remarkably calm and professional way. (profession → professional; remark → remarkably)",
      "The organisation decided to reconsider its strategy. (consider → reconsider)"
    ],
    "related": []
  },
  {
    "id": "collocations-common",
    "topic": "collocations",
    "level": "B2",
    "title": "Common collocations",
    "summary": "A collocation is a pair or group of words that naturally go together. Learning them as chunks — rather than individually — helps your English sound natural.",
    "body": "A **collocation** is a conventional pairing of words. Native speakers use them automatically; choosing an unusual combination (even if grammatically possible) sounds unnatural.\n\n**Verb + noun collocations** are among the most common:\n\n- `make` a mistake / a decision / a suggestion / an effort / progress\n\n- `do` research / homework / damage / business / your best\n\n- `take` a break / responsibility / an exam / place / advantage of\n\n- `have` a conversation / a rest / difficulty / a look / an impact\n\nNote: you `make` a mistake (not *do*) and you `do` research (not *make*).\n\n**Adjective + noun collocations** are also high-frequency:\n\n- `strong` argument, `heavy` rain, `light` traffic, `deep` sleep, `high` demand\n\nNote that `strong` collocates with words like `argument`, `evidence`, `coffee`, but `powerful` is preferred for `powerful speech` or `powerful engine`.\n\nThe best way to build collocational knowledge is to notice and record word partnerships in context rather than trying to memorise isolated rules.",
    "examples": [
      "She made considerable progress in the first term.",
      "Heavy rain caused widespread flooding across the region.",
      "The committee took responsibility for the error.",
      "I had a long conversation with my manager about the project.",
      "Can you do me a favour? (not: make me a favour)"
    ],
    "related": [
      "phrasal-verbs-common"
    ]
  },
  {
    "id": "phrasal-verbs-common",
    "topic": "phrasal-verbs",
    "level": "B2",
    "title": "Common phrasal verbs",
    "summary": "A phrasal verb is a verb combined with one or two particles (prepositions or adverbs) to create a new meaning that is often idiomatic.",
    "body": "A **phrasal verb** = a verb + a particle (an adverb or preposition, or both). The combined meaning is often completely different from the literal meanings of the individual words.\n\n- `give up` = stop trying or quit (not give something in an upward direction)\n\n- `find out` = discover information\n\n- `carry out` = perform or execute (a plan, a task, research)\n\nPhrasal verbs are either **separable** or **inseparable**:\n\n- **Separable**: the object can go between the verb and the particle, and MUST go between them when the object is a pronoun: *Turn the TV off.* / *Turn off the TV.* / *Turn it off.* (not *Turn off it.*)\n\n- **Inseparable**: the object always comes after the particle: *She looked after her sister.* (not *She looked her sister after.*)\n\nCommon high-frequency phrasal verbs worth learning:\n\n- `look forward to` (anticipate eagerly), `look into` (investigate), `look after` (take care of)\n\n- `set up` (establish), `break down` (stop functioning), `come across` (encounter by chance)\n\n- `put off` (postpone), `bring up` (raise a topic or a child), `take off` (an aircraft departs; also to remove clothing)",
    "examples": [
      "She finally gave up trying to contact them.",
      "Can you find out what time the match starts?",
      "I came across an old photograph while clearing out the attic.",
      "The meeting was put off until next week.",
      "Please turn it off before you leave. (not: turn off it)",
      "Who looks after the children while you are at work?"
    ],
    "related": [
      "collocations-common"
    ]
  },
  {
    "id": "mixed-conditionals",
    "topic": "conditionals",
    "level": "C1",
    "title": "Mixed conditionals",
    "summary": "Mixed conditionals combine time frames across the two clauses. They are used when a past condition has a present consequence, or when a present condition would have produced a different past outcome.",
    "body": "A **mixed conditional** links clauses from different time frames, unlike pure conditionals where both clauses refer to the same time.\n\nThe most common type imagines a **past condition with a present result**: *`If` + past perfect, `would` + bare infinitive*. The condition did not happen in the past, so the present situation is different as a result.\n\nThe second type imagines a **present condition with a past result**: *`If` + past simple, `would have` + past participle*. Here, a current state or truth is projected back into the past to suggest an alternative outcome.\n\n- Past → Present: *If she had chosen a different career, she wouldn't be struggling now.*\n- Present → Past: *If he were more punctual, he wouldn't have been turned away at the door.*\n\nNote that the present condition type often uses the **were** form for all subjects in formal English, though *was* is common in informal speech.",
    "examples": [
      "If I had studied medicine, I would be a doctor now. (but I didn't study it, so I'm not)",
      "If she were more organised, she wouldn't have missed the submission deadline. (she isn't organised, so she did miss it)",
      "They would have offered him the position if he spoke another language. (he doesn't, so they didn't)",
      "If I hadn't moved abroad, I would probably still be working at the same firm."
    ],
    "related": [
      "third-conditional",
      "second-conditional",
      "advanced-modals"
    ]
  },
  {
    "id": "third-conditional",
    "topic": "conditionals",
    "level": "C1",
    "title": "Third conditional",
    "summary": "Use the third conditional to talk about an unreal past situation and its imagined result: If + past perfect, would have + past participle.",
    "body": "The **third conditional** refers to the past. It imagines a different past and its hypothetical result — a situation that did NOT happen.\n\nForm: **`If` + past perfect (`had` + past participle), `would have` + past participle**.\n\nBoth clauses refer to unreal past events: the condition did not happen, so the result did not happen either.\n\nYou can use `could have` or `might have` in the result clause instead of `would have` to express possibility rather than certainty.\n\nMixed conditionals: it is possible to mix third and second conditional structures when the condition is in the past but the result applies to the present.\n\n- *If I had studied medicine, I would be a doctor now.* (past condition, present result)",
    "examples": [
      "If she had left earlier, she wouldn't have missed the train.",
      "He would have got the job if he had prepared better.",
      "If they had listened to the warnings, the accident might not have happened."
    ],
    "related": [
      "second-conditional",
      "first-conditional"
    ]
  },
  {
    "id": "advanced-modals",
    "topic": "modals",
    "level": "C1",
    "title": "Modal verbs with have + past participle",
    "summary": "Modals combined with have + past participle are used to talk about the past — expressing deduction, regret, criticism, or relief about something that did or did not happen.",
    "body": "When a **modal verb** is followed by `have` + past participle, it refers to the past and adds a layer of meaning: certainty, possibility, regret, or criticism.\n\n- `must have done` — logical deduction that something certainly happened: *She must have left already; the lights are off.*\n- `can't / couldn't have done` — deduction that something certainly did NOT happen: *He can't have read the report; he got every fact wrong.*\n- `might / could have done` — past possibility (it was possible but uncertain): *She might have misunderstood the instructions.*\n- `should have done` — criticism or regret that something was the right action but was not taken: *You should have told me sooner.*\n- `shouldn't have done` — criticism that an action was wrong: *They shouldn't have released the statement without checking.*\n- `needn't have done` — an action was carried out unnecessarily: *You needn't have brought anything; we had plenty of food.*\n- `would have done` — the imagined past result in conditional contexts.\n\nNote the distinction between `needn't have done` (the action happened, but was unnecessary) and `didn't need to do` (the action was not necessary, so it may or may not have happened).",
    "examples": [
      "She must have been exhausted; she fell asleep before the film ended.",
      "You shouldn't have signed the contract without reading it thoroughly.",
      "I needn't have prepared so many slides — the presentation was cancelled.",
      "He might have misread the timetable, which would explain why he arrived so early."
    ],
    "related": [
      "mixed-conditionals",
      "nuanced-modals",
      "modals-deduction"
    ]
  },
  {
    "id": "passive-voice-advanced",
    "topic": "passive",
    "level": "C1",
    "title": "Passive with modals and reporting verbs",
    "summary": "Modals combine with the passive to give nuance (can be done, must be submitted); reporting verbs form impersonal passive structures common in formal writing.",
    "body": "**Modal passives** combine a modal verb with `be` + past participle:\n\n- *The report **must be submitted** by Friday.*\n\n- *Mistakes **can be made** under pressure.*\n\n- *The issue **should have been** reported earlier.* (modal + have + past participle for the past)\n\n**Reporting verb passives** are common in news and academic writing. Two key patterns:\n\n- `It is said that ...` / `It is believed that ...` / `It is thought that ...`\n\n- Subject + `is said to` + infinitive: *He is said to be the richest man in the city.*\n\nThe second pattern (subject-fronted) is more elegant and is preferred in formal English.\n\nThe passive is also used after `get` in informal English: *She got promoted last month.* The `get`-passive often implies something unexpected or dramatic.",
    "examples": [
      "The problem could have been avoided if they had acted sooner.",
      "It is reported that hundreds of people attended the rally.",
      "The suspect is believed to be hiding in the north of the country.",
      "He got sacked after the audit revealed the errors."
    ],
    "related": [
      "passive-voice-basics"
    ]
  },
  {
    "id": "ellipsis-substitution",
    "topic": "clauses",
    "level": "C1",
    "title": "Ellipsis and substitution",
    "summary": "Ellipsis means leaving out words that are recoverable from context to avoid repetition. Substitution replaces words or clauses with shorter pro-forms such as one, ones, do, so, and not.",
    "body": "**Ellipsis** is the deliberate omission of words that the listener or reader can reconstruct from context. It is central to natural spoken and written English and signals fluency.\n\nCommon ellipsis patterns include:\n- After auxiliaries: *She can drive and her brother can too.* (omits *drive*)\n- After conjunctions: *He packed his bag and [he] left without a word.*\n- In questions and responses: *'Coming?' 'Might be.'*\n- At clause level: *[If you are] Ready? Then let's begin.*\n\n**Substitution** replaces a word or clause with a pro-form:\n- `one / ones` replaces a countable noun: *I need a new laptop — the one I have is ancient.*\n- `do so / do it / do that` replaces a verb phrase: *She asked him to call back, and he did so immediately.*\n- `so` replaces a that-clause after verbs like *think, believe, hope, expect*: *'Will she accept?' 'I think so.'*\n- `not` substitutes a negative that-clause: *'Is it safe?' 'I hope not.'*\n\nBoth devices are markers of **cohesion** — they reduce redundancy and signal shared understanding between speaker and listener. Misusing them (substituting too early before the referent is clear) causes ambiguity.",
    "examples": [
      "She wanted to apply for the scholarship, and so did her flatmate. (ellipsis of 'apply for the scholarship')",
      "I'd recommend the new edition rather than the old one — the one with updated case studies.",
      "'Do you think the plan will work?' 'I certainly hope so.'",
      "He promised to submit the report on time, and to his credit, he did so."
    ],
    "related": [
      "discourse-cohesion",
      "discourse-markers",
      "complex-sentences"
    ]
  },
  {
    "id": "participle-clauses",
    "topic": "clauses",
    "level": "C1",
    "title": "Participle clauses",
    "summary": "Participle clauses use an -ing (present) or -ed (past) form to replace a full clause, making sentences more concise. The -ing participle suggests an active or simultaneous action; the -ed participle suggests a passive or prior one.",
    "body": "A **participle clause** functions as an adverbial or relative clause but without a conjunction or full finite verb, creating a more compressed, formal style.\n\n**Present participle (-ing) clauses** typically indicate:\n- A simultaneous action: *She sat at her desk, reviewing the draft.* (= while she reviewed)\n- A reason or cause: *Knowing the risks, he proceeded with caution.* (= because he knew)\n- A sequential completed action (especially with *having*): *Having submitted the application, she allowed herself to relax.*\n\n**Past participle (-ed) clauses** typically indicate:\n- A passive relationship: *Built in the eighteenth century, the hall is now a museum.* (= which was built)\n- A prior action with passive meaning: *Exhausted by the long journey, the delegates struggled to concentrate.*\n- A concessive or conditional meaning: *Seen from this angle, the problem looks rather different.*\n\nA critical rule: **the implied subject of the participle clause must be the same as the subject of the main clause**. Violating this creates a **dangling participle**, an error in careful writing: *Walking through the park, the rain started.* is wrong (the rain was not walking).\n\nParticiple clauses are especially common in formal written English — journalism, academic prose, and literary writing — and significantly less common in speech.",
    "examples": [
      "Having reviewed all the evidence, the committee reached a unanimous decision.",
      "Rejected by several publishers, the manuscript was eventually picked up by a small independent press.",
      "Not knowing what to expect, she entered the boardroom with a degree of apprehension.",
      "The report, compiled over eighteen months, drew on data from forty separate studies."
    ],
    "related": [
      "relative-clauses-non-defining",
      "passive-voice-advanced",
      "ellipsis-substitution"
    ]
  },
  {
    "id": "emphatic-cleft",
    "topic": "inversion",
    "level": "C1",
    "title": "Cleft and emphatic sentences",
    "summary": "Cleft sentences and emphatic do/did are used to throw focus onto one particular element of a sentence. Common structures include It-clefts, Wh-clefts, and the use of do/did for contrast or insistence.",
    "body": "**Cleft sentences** split a single clause into two parts so that one element receives extra prominence.\n\nThe **It-cleft** (*It is/was + focus + relative clause*) highlights the focused element by placing it between *It is/was* and a relative clause: *It was the deputy who authorised the payment, not the director.*\n\nThe **Wh-cleft** (also called a pseudo-cleft) places a nominal relative clause first, then states the focused element: *What the project needs is more time.* / *What surprised everyone was his calm response.* An **all-cleft** adds even stronger emphasis: *All I want is a straight answer.*\n\nReason and manner can also be clefted: *The reason she resigned was that she felt undervalued.* / *The way he handled it was impressive.*\n\n**Emphatic `do/did`** stresses that an action genuinely occurred, often in contrast to an expectation or denial:\n- *I do believe she made a serious error of judgement.*\n- *He did try to apologise, but she refused to listen.*\n\nRegister: It-clefts and Wh-clefts appear in both spoken and written English; all-clefts lean slightly more colloquial. Emphatic *do* is common in speech for insistence and contrast.",
    "examples": [
      "It was the prime minister's adviser who leaked the document, not a junior official.",
      "What the research demonstrates is that early intervention makes a measurable difference.",
      "She did warn us about the risks, but nobody took her seriously at the time.",
      "All the panel asked for was a coherent explanation of the methodology."
    ],
    "related": [
      "inversion-emphasis",
      "discourse-markers",
      "parallel-structures"
    ]
  },
  {
    "id": "inversion-emphasis",
    "topic": "inversion",
    "level": "C1",
    "title": "Inversion for emphasis",
    "summary": "Inversion — placing the auxiliary verb before the subject — is used after fronted negative or limiting adverbials to add emphasis and a formal register. It is common in formal writing, speeches, and literary prose.",
    "body": "**Inversion** occurs when the normal subject–verb order is reversed. After certain **fronted negative or limiting adverbials**, the auxiliary verb must come before the subject, mirroring the structure of a question.\n\nCommon triggers include:\n- `Not only` — *Not only did she win the award, but she also broke the record.*\n- `Hardly / Scarcely … when` — *Hardly had I sat down when the fire alarm went off.*\n- `No sooner … than` — *No sooner had he left than the arguments started.*\n- `Rarely / Seldom / Never` — *Rarely have I witnessed such dedication in a student.*\n- `Little` (meaning 'not at all') — *Little did she know that her life was about to change.*\n- `Under no circumstances` — *Under no circumstances are guests permitted to film inside the hall.*\n\nThe pattern is: **fronted adverbial + auxiliary + subject + main verb**. If there is no auxiliary in the original sentence, use `do/does/did` as a dummy auxiliary, exactly as in question formation.\n\nThis construction is **formal and emphatic**; overusing it in casual speech or writing sounds unnatural. Reserve it for contexts where dramatic or formal effect is intended.",
    "examples": [
      "Not only did the company miss its targets, but it also failed to report the shortfall to shareholders.",
      "Hardly had the ceremony begun when it started to pour with rain.",
      "Seldom has the committee been required to make such a difficult decision.",
      "Little did the researchers realise that their findings would reshape the entire field."
    ],
    "related": [
      "emphatic-cleft",
      "discourse-markers",
      "inversion-basic"
    ]
  },
  {
    "id": "nominalisation",
    "topic": "word-formation",
    "level": "C1",
    "title": "Nominalisation",
    "summary": "Nominalisation is the process of converting verbs, adjectives, or other word classes into nouns. It is a key feature of formal, academic, and professional writing, creating a more abstract and impersonal tone.",
    "body": "**Nominalisation** replaces dynamic verbs or descriptive adjectives with abstract nouns, shifting the style from conversational to formal and analytical.\n\nCommon suffixes used in nominalisation include:\n- `-tion / -sion`: *decide → decision*, *expand → expansion*, *provide → provision*\n- `-ment`: *achieve → achievement*, *develop → development*\n- `-ance / -ence`: *perform → performance*, *differ → difference*\n- `-al`: *refuse → refusal*, *arrive → arrival*\n- `-ity / -ty`: *complex → complexity*, *safe → safety*\n- `-ness`: *aware → awareness*, *dark → darkness*\n- `-ure`: *fail → failure*, *press → pressure*\n\nNominalisation affects both meaning and grammar. The action or quality becomes a *thing*, which can then take articles, adjectives, and prepositions: *a dramatic improvement in efficiency* (vs *things improved dramatically in efficiency*).\n\nWhile nominalisation adds formality and precision, excessive use can make writing dense and harder to read. Academic and legal writing favours it; good style balances nominalised forms with active verbs for clarity.",
    "examples": [
      "The government's refusal to negotiate led to the collapse of the talks. (refused → refusal; collapsed → collapse)",
      "An awareness of cultural differences is essential for successful collaboration.",
      "The committee's approval of the proposal was subject to further review.",
      "Rapid globalisation has contributed to growing inequality across regions."
    ],
    "related": [
      "word-formation-affixes",
      "complex-nominalisation",
      "register-style"
    ]
  },
  {
    "id": "advanced-phrasal-verbs",
    "topic": "phrasal-verbs",
    "level": "C1",
    "title": "Advanced and three-part phrasal verbs",
    "summary": "At C1 level, many phrasal verbs are highly idiomatic with meanings that cannot be guessed from the individual words. Three-part phrasal verbs (verb + adverb + preposition) are always inseparable and take an object after all three particles.",
    "body": "**Advanced phrasal verbs** are those whose meaning is largely or entirely idiomatic — the combination creates a meaning distinct from its parts. Understanding them requires exposure and context, not literal decoding.\n\nSome common idiomatic two-part examples:\n- `come across as` — to give a certain impression: *She came across as very confident in the interview.*\n- `look down on` — to regard with condescension: *He looks down on anyone without a university degree.*\n- `bring about` — to cause: *The reforms were intended to bring about lasting change.*\n- `let on` — to reveal a secret: *She never let on that she already knew the result.*\n\n**Three-part phrasal verbs** consist of a verb, an adverb particle, and a preposition. They are always **inseparable** — the object always follows all three parts:\n- `put up with` (tolerate): *I can no longer put up with these delays.*\n- `get away with` (escape without punishment): *He got away with cutting corners for years.*\n- `look up to` (admire): *She has always looked up to her older sister.*\n- `catch up with` (reach the same level): *It took him months to catch up with the rest of the group.*\n- `face up to` (confront honestly): *She finally had to face up to the consequences.*\n\nNote that **separability rules do not apply** to three-part verbs: you cannot insert the object between any of the three parts.",
    "examples": [
      "The new regulations were brought about by a series of high-profile scandals.",
      "I simply cannot put up with the constant interruptions during meetings.",
      "He always looked up to his mentor and tried to follow her example.",
      "She thought she could get away with submitting the same essay twice, but she was caught."
    ],
    "related": [
      "phrasal-verbs-common",
      "idioms-figurative",
      "collocations-common"
    ]
  },
  {
    "id": "discourse-markers",
    "topic": "discourse",
    "level": "C1",
    "title": "Discourse markers",
    "summary": "Discourse markers are words and phrases that signal the relationship between ideas across sentences and paragraphs. They guide the reader through the logic of a text and are essential for coherent formal writing.",
    "body": "**Discourse markers** (also called linking adverbials or connectives) signal logical relationships such as contrast, addition, result, or concession. Unlike conjunctions, they typically link independent clauses or sentences and are often set off by commas.\n\nKey categories and examples:\n- **Addition**: *moreover, furthermore, in addition, what is more*\n- **Contrast**: *however, nevertheless, nonetheless, on the other hand, by contrast, that said*\n- **Result/consequence**: *therefore, consequently, as a result, hence, thus*\n- **Concession**: *admittedly, granted, even so, all the same*\n- **Exemplification**: *for instance, namely, in particular, to illustrate*\n- **Clarification/reformulation**: *in other words, that is to say, to put it differently*\n- **Summary/conclusion**: *in conclusion, to sum up, overall, in short*\n\n**Position and punctuation**: Most discourse markers can appear at the start of a sentence (*However, the data suggest otherwise.*) or mid-sentence after a comma (*The data, however, suggest otherwise.*). `Therefore` and `thus` frequently appear mid-clause. When used between two independent clauses in one sentence, a **semicolon + marker + comma** is standard in formal writing: *The sample was small; nevertheless, the findings were significant.*\n\nAvoid confusing **conjunctions** (`although`, `because`, `but`) — which join clauses within a sentence — with discourse markers — which can stand between sentences.",
    "examples": [
      "The initial trials produced promising results; however, subsequent testing revealed a number of significant flaws.",
      "The policy was widely opposed. Nevertheless, the government pushed ahead with its implementation.",
      "The technique reduces processing time considerably. Moreover, it requires far less computational power than existing methods.",
      "The evidence is, admittedly, limited; that said, it points consistently in one direction."
    ],
    "related": [
      "hedging-softening",
      "discourse-cohesion",
      "complex-sentences"
    ]
  },
  {
    "id": "hedging-softening",
    "topic": "discourse",
    "level": "C1",
    "title": "Hedging and softening language",
    "summary": "Hedging makes claims less absolute, leaving room for doubt, alternative interpretations, or exceptions. It is a key feature of academic writing, polite professional communication, and any context where overstating certainty would be inappropriate.",
    "body": "**Hedging** signals that a claim is not absolute — that it is based on limited evidence, represents one possible interpretation, or may have exceptions. Far from being evasive, effective hedging is a mark of intellectual precision.\n\nCommon hedging devices:\n- **Modal verbs**: `may, might, could, would` — *This could indicate a structural weakness in the model.*\n- **Adverbs**: `arguably, apparently, seemingly, possibly, perhaps, to some extent, relatively, somewhat` — *The results are arguably more significant than they first appear.*\n- **Verb phrases**: *tend to, appear to, seem to, would seem, it would appear that* — *Participants tended to underestimate the time required.*\n- **Impersonal structures**: *It is possible that…, It would seem that…, It is generally accepted that…*\n- **Limiting phrases**: *in many cases, under certain conditions, for the most part, in general*\n\n**Softening** in polite or professional communication uses a similar toolkit to reduce directness and face-threat:\n- *I was wondering if you might be able to help.* (vs *Help me.*)\n- *It might be worth reconsidering that approach.* (vs *That approach is wrong.*)\n- *There seems to be a slight discrepancy in the figures.* (vs *The figures are wrong.*)\n\nOverusing hedges makes writing seem evasive or weak; underusing them makes claims seem overconfident. The skill lies in calibrating certainty to the evidence.",
    "examples": [
      "The findings would seem to suggest that earlier intervention leads to better long-term outcomes.",
      "This approach is arguably more cost-effective than the alternatives currently available.",
      "There may be a number of factors contributing to the observed decline in participation.",
      "It might be worth considering whether the timeline is realistic given the available resources."
    ],
    "related": [
      "discourse-markers",
      "nuanced-modals",
      "register-style"
    ]
  },
  {
    "id": "nuanced-modals",
    "topic": "modals",
    "level": "C2",
    "title": "Nuanced modal use for certainty, politeness and diplomatic distance",
    "summary": "At C2 level, modals convey fine-grained distinctions of epistemic certainty, deontic obligation, social distance and diplomatic softening. The choice between 'might', 'may well', 'could conceivably' and 'would' signals far more than basic probability.",
    "body": "English modals operate along two main dimensions: **epistemic** (expressing the speaker's certainty about facts) and **deontic** (expressing obligation, permission or volition). At C2, the interest lies in the subtle gradations within each.\n\nFor **epistemic distance**, consider the scale from most to least certain: *will* (near-certain prediction), *should/ought to* (reasonable expectation), *may well/might well* (plausible inference with a positive lean), *may/might* (genuine uncertainty), *could* (more remote possibility), *could conceivably* (low probability, often with mild scepticism). Choosing *might well* rather than *might* signals that the speaker leans towards the proposition; choosing *could conceivably* often implies the speaker does not expect it to happen.\n\n**Diplomatic and social uses** of modals create distance and soften imposition. `Would` is systematically more polite and tentative than `will` (*Would you be able to look at this?* vs *Can you look at this?*). In academic and professional writing, `would appear` and `would seem` hedge a claim more delicately than `appears`. The **distancing past** — using `might` instead of `may` — adds further tentativeness: *I thought you might like to see this* is less presumptuous than *I think you may like to see this*.\n\n- `Ought to` implies that the situation falls slightly short of what it should be, making it subtly critical: *The results **ought to** have been more consistent.* `Should` is more neutral.\n- `Need not` (deontic: absence of obligation) differs from `must not` (prohibition): *You **need not** attend* is not the same as *You **must not** attend*.\n- `Shall` in the first person signals strong intention or formal commitment; in questions, it invites the other's preference: *Shall I close the window?*\n- `Dare` and `need` function as semi-modals and carry a formal, sometimes literary register: *She **dare not** voice her doubts.*",
    "examples": [
      "The situation may well improve once the new guidelines take effect, though it could conceivably deteriorate further in the short term.",
      "You might want to reconsider that phrasing before the document is circulated — a polite way of saying the current version is problematic.",
      "The data would appear to support the hypothesis, though the sample size ought to give us pause before drawing firm conclusions.",
      "I wondered whether you might be willing to review the draft at your earliest convenience — note how 'wondered' and 'might' stack to create maximum diplomatic softness."
    ],
    "related": [
      "advanced-modals",
      "hedging-softening",
      "subjunctive-mood"
    ]
  },
  {
    "id": "subjunctive-mood",
    "topic": "modals",
    "level": "C2",
    "title": "The subjunctive mood: mandative and were-subjunctive",
    "summary": "The English subjunctive is a distinct mood used in formal constructions expressing demands, wishes, proposals and hypothetical conditions. It differs visibly from the indicative only in the third person singular and in the verb 'to be'.",
    "body": "The **mandative subjunctive** (also called the *that*-subjunctive) follows verbs, nouns and adjectives expressing demand, recommendation, suggestion or necessity: *insist, demand, propose, recommend, require, suggest, urge; essential, vital, important, necessary, imperative*. The verb in the *that*-clause takes the **base form** for all persons — no `-s`, no auxiliary:\n\n- *The judge insisted that the witness **be** recalled.*\n- *It is essential that every delegate **submit** a declaration of interest.*\n- *The committee proposed that the motion **not be put** to a vote.*\n\nNote the negative: `not` comes directly before the base form, without `do`. In British English, `should + infinitive` is an acceptable alternative (*It is vital that he **should leave** immediately*), but the bare subjunctive is increasingly used in formal writing across all varieties.\n\nThe **were-subjunctive** expresses hypothetical or counterfactual conditions. It uses `were` for all persons (including first and third person singular) rather than `was`:\n\n- *If I **were** in your position, I would reconsider.*\n- *I wish she **were** more forthcoming about her intentions.*\n- *Were it not for their intervention, the talks would have collapsed.*\n\nIn informal speech, `was` is common instead of `were`, but in written and formal contexts `were` is the standard. Note that `were` + inversion (*Were I to resign…*) is a formal alternative to *If I were to resign…*\n\n- The subjunctive is **timeless**: the base form covers present and future reference.\n- `lest` also takes the subjunctive: *She kept the documents locked away **lest** they **be** discovered.*",
    "examples": [
      "The board requires that each department head present a quarterly review of expenditure.",
      "It is imperative that the safety protocols not be relaxed under any circumstances.",
      "Were the situation different, we might have reached a compromise more readily.",
      "She speaks of the proposal as though it were already approved, which unsettles her colleagues."
    ],
    "related": [
      "advanced-modals",
      "third-conditional",
      "inversion-emphasis"
    ]
  },
  {
    "id": "elliptical-constructions",
    "topic": "clauses",
    "level": "C2",
    "title": "Advanced ellipsis: gapping, comparative ellipsis and reduced clauses",
    "summary": "Ellipsis removes grammatically recoverable material to create economy and rhythm. At C2 level, the forms include gapping in coordinated structures, ellipsis after auxiliaries, comparative ellipsis and reduced adverbial clauses.",
    "body": "**Basic auxiliary ellipsis** avoids repeating a full verb phrase when the auxiliary is recoverable: *She can play the piano, and he can too.* **Gapping** is a more complex form: in a coordinate structure, the verb of the second clause is omitted when it is identical to the verb in the first, even though the subjects and objects differ: *Maria ordered the risotto and Tom the sea bass.* Gapping is especially common in formal prose and gives writing a measured, parallel feel.\n\n**Comparative ellipsis** leaves out material after *than* or *as* when it mirrors the main clause: *She handled the situation far more deftly than he did.* The ellipsis is obligatory when the omitted material simply repeats the main clause.\n\n**Reduced adverbial clauses** (participial and infinitival) are a sophisticated form of ellipsis. When the subject of the adverbial clause is the same as the main clause subject, the subject and auxiliary can be omitted: *When reviewing the evidence, the analyst noticed a discrepancy.* These are related to **participle clauses** and are common in formal written English. Note that a **dangling participle** occurs when the omitted subject of the reduced clause does not match the main clause subject — a serious error in formal writing.\n\n- **Stripping** is the simplest form: *She disagrees, and so does her supervisor.* The verb must match in tense and form.\n- Ellipsis after `not` produces emphatic contrasts: *Some colleagues understood; others did not.*\n- In speech, **pro-forms** (`do so`, `do it`, `the same`) substitute rather than simply delete: both are grammatically elliptical in a broad sense.",
    "examples": [
      "The prosecution presented its closing arguments on Monday and the defence on Tuesday, with both sides having had equal time to prepare.",
      "She found the second proposal far less convincing than the first, and said so in terms that left no room for ambiguity.",
      "Having considered all the evidence, the tribunal concluded that no disciplinary action was warranted. (Subject of 'having considered' = the tribunal.)",
      "He could have warned them earlier but chose not to — the ellipsis of 'warn them' sharpens the implied criticism."
    ],
    "related": [
      "discourse-cohesion",
      "ellipsis-substitution",
      "participle-clauses"
    ]
  },
  {
    "id": "embedded-clauses",
    "topic": "clauses",
    "level": "C2",
    "title": "Embedded clauses: noun clauses and nested relative structures",
    "summary": "Embedded clauses are clauses functioning inside another clause — as subject, object or complement (noun clauses) or as modifiers inside noun phrases (relative clauses). Deep embedding creates syntactic complexity that demands care to remain grammatical and readable.",
    "body": "A **noun clause** functions as a noun phrase in the matrix clause. It can be the subject (*That the inquiry was inadequate **became clear***), the object (*She confirmed **that no decision had been reached***), or the complement (*The issue is **whether the evidence is admissible***). Noun clauses can themselves contain embedded relative clauses, creating multiple layers of embedding.\n\n**Nested relative clauses** modify noun phrases that are already inside another clause: *The analyst **who reviewed the report that the committee had commissioned** raised several concerns.* Each embedded clause is grammatically well-formed, but the reader must hold the structure open while processing the embedded material. Deep nesting — three or more levels — strains working memory and is best avoided in writing intended for broad audiences.\n\nA useful editing test is the **bracket-and-label** technique: identify the main clause, then bracket each embedded clause and label its function. This reveals whether each clause is grammatically attached, and whether the overall sentence has become unwieldy. Often a single deeply embedded sentence can be cut into two or three clearer sentences without losing any information.\n\n- A noun clause subject can trigger an **anticipatory *it*** to avoid a heavy subject: *That so many cases had gone unreported was troubling* becomes *It was troubling that so many cases had gone unreported.*\n- **Free indirect speech** is a sophisticated form of embedding where the narrator's and character's voices merge without an explicit reporting clause: *What on earth had she been thinking?*\n- Watch for **agreement errors** when a noun-clause subject contains a plural noun: *The fact that costs are rising **is** the main concern* (singular, because the subject is *the fact*).",
    "examples": [
      "What struck the investigators most was that the records they had been promised appeared never to have existed.",
      "The committee accepted that the contractor who had submitted the lowest bid lacked the experience required by the specification.",
      "It remains unclear whether the clause that was inserted at the last moment will survive a legal challenge.",
      "The assumption that the data collected during the trial period were representative of normal operating conditions later proved unfounded."
    ],
    "related": [
      "relative-clauses-non-defining",
      "discourse-cohesion",
      "complex-nominalisation"
    ]
  },
  {
    "id": "complex-nominalisation",
    "topic": "word-formation",
    "level": "C2",
    "title": "Complex nominalisation in academic and bureaucratic prose",
    "summary": "Nominalisation converts verbs and adjectives into noun phrases, creating the dense, impersonal style typical of academic and official writing. Heavy nominalisation can, however, obscure meaning and should be used deliberately.",
    "body": "**Nominalisation** turns a verb or adjective into a noun: *implement → implementation*, *reduce → reduction*, *efficient → efficiency*. Stringing several nominalisations together produces structures like *the implementation of the reduction in public expenditure on healthcare infrastructure* — a single noun phrase that would require several clauses if expressed verbally.\n\nThis style is prized in academic, legal and bureaucratic registers because it is **impersonal**, **concise** (once the terminology is shared), and allows the writer to treat complex processes as things that can be quantified, compared and discussed. Notice how *The government's decision to privatise the railways led to the deterioration of service quality* packs two events and a causal relationship into one sentence without a subordinate clause.\n\nThe **trade-off is clarity**. Dense nominalisation hides agents (who decided? who privatised?), buries the action deep inside the noun phrase, and makes prose harder to process. Skilled writers at C2 level choose nominalisation when it genuinely compresses information for an informed audience, and revert to active verb phrases when they need precision or want to assign responsibility.\n\n- **Typical nominalisations**: *realisation, assessment, enforcement, deterioration, facilitation, prioritisation*.\n- The pattern *the X of the Y* (e.g. *the amendment of the legislation*) can often be compressed: *amending the legislation*.\n- When editing, ask whether the nominalisation *adds* density for expert readers or merely *creates* opacity.",
    "examples": [
      "The commission's recommendation for the gradual phasing-out of fossil-fuel subsidies attracted considerable opposition from the energy sector.",
      "A significant deterioration in the reliability of data collection rendered the subsequent analysis inconclusive.",
      "Their failure to secure adequate funding prior to the commencement of construction proved to be a critical oversight.",
      "Instead of 'the implementation of measures for the reduction of carbon emissions', consider writing 'implementing measures to reduce carbon emissions' for a general audience."
    ],
    "related": [
      "nominalisation",
      "register-style",
      "word-formation-affixes"
    ]
  },
  {
    "id": "discourse-cohesion",
    "topic": "discourse",
    "level": "C2",
    "title": "Advanced cohesion: binding a text into a coherent whole",
    "summary": "Cohesion refers to the grammatical and lexical ties that connect sentences and paragraphs. Mastery of cohesive devices — reference, substitution, ellipsis, conjunction and lexical chains — is what distinguishes fluent, professional writing from a sequence of disconnected sentences.",
    "body": "Linguists identify five main types of cohesive device. **Reference** uses pronouns, demonstratives and the definite article to point back (anaphora) or forward (cataphora) to other parts of the text: *The tribunal issued its ruling. **This** came as a surprise to both parties.* **Substitution** replaces a word or clause with a pro-form to avoid repetition: *Some delegates supported the motion; **others** did not.* **Ellipsis** omits recoverable material entirely: *She could revise the clause, and he could too.*\n\n**Conjunction** signals logical relations between ideas — additive (*furthermore, in addition*), adversative (*nevertheless, by contrast*), causal (*consequently, as a result*), and temporal (*subsequently, meanwhile*). Overusing simple connectors like *also* or *but* marks lower-register prose; a C2 writer selects the connector that most precisely encodes the relationship.\n\n**Lexical cohesion** is arguably the most sophisticated device. It operates through **reiteration** (synonyms, hyponyms, general words: *car → vehicle → mode of transport*) and **collocation** (words that habitually co-occur: *conduct research, draw conclusions, mount an argument*). A sustained lexical chain on a single theme — say, economic terms across a paragraph — creates a texture of unity without mechanical repetition.\n\n- Choose **reference** carefully: vague `this` without a noun can leave the reader uncertain what is being referred to.\n- **Lexical variety** is not the same as cohesion — vary vocabulary while keeping the semantic field consistent.\n- **Paragraph-level cohesion**: a topic sentence that echoes a term from the previous paragraph creates a seamless transition.",
    "examples": [
      "The court rejected the first appeal. A second was lodged within the week, but this too was dismissed on procedural grounds.",
      "Some researchers favour a qualitative approach; others argue that quantitative methods yield more replicable results.",
      "The scheme was ambitious, costly and ultimately unworkable — three qualities that should have disqualified it from the outset.",
      "She had hoped to present the findings at the conference, but was unable to do so owing to a prior commitment."
    ],
    "related": [
      "ellipsis-substitution",
      "discourse-markers",
      "relative-clauses-non-defining"
    ]
  },
  {
    "id": "idioms-figurative",
    "topic": "idioms",
    "level": "C2",
    "title": "Idiomatic and figurative language: natural use and register",
    "summary": "Idioms and figurative language enrich expression, but their effect depends on choosing the right idiom for the right context. Misusing them — wrong register, mixed metaphors, clichés — can undermine credibility.",
    "body": "**Idioms** are fixed expressions whose meaning cannot be inferred from the individual words: *to bite the bullet*, *to burn bridges*, *to sit on the fence*. Because their meaning is opaque, learners must acquire them as whole units, paying close attention to collocational constraints (we say *make headway*, not *do headway*).\n\n**Figurative language** includes **metaphor** (treating one thing as another: *The negotiation was a minefield*), **simile** (comparing using *like* or *as*: *The silence spread like fog*), and **personification** (attributing human qualities to abstractions: *The economy stuttered and gasped*). At C2 level, the craft lies in choosing imagery that is precise and fresh rather than **stale clichés** (*at the end of the day*, *moving forward*), which signal lazy thinking.\n\nRegister is critical. Idioms such as *to be in the same boat* or *to push the boat out* are acceptable in informal spoken and written English, but sound jarring in formal academic or legal contexts. **Mixed metaphors** — combining incompatible images (*We need to nip this in the bud before the whole ship sinks*) — should be avoided, as they create unintentional comedy. When in doubt in formal writing, prefer a precise literal phrase over a dubious idiom.\n\n- Use idioms **confidently and accurately** or not at all — a half-remembered idiom often misfires.\n- Avoid **clichés** in formal or creative writing; reserve them for ironic or conversational effect.\n- **Extend a metaphor** deliberately for rhetorical power, but close it before it collapses into incoherence.\n- Similes with `like` tend to feel fresher than bare metaphors because they make the comparison explicit.",
    "examples": [
      "After years of sitting on the fence, the committee finally nailed its colours to the mast and voted for reform.",
      "The minister's speech was a tightrope walk between reassuring investors and acknowledging the scale of the crisis.",
      "Her argument collapsed like a house of cards the moment the contradictory evidence was introduced.",
      "In a formal report you would write 'the project encountered unforeseen obstacles'; save 'hit a brick wall' for the team briefing."
    ],
    "related": [
      "register-style",
      "rhetorical-devices",
      "discourse-markers"
    ]
  },
  {
    "id": "ambiguity-implication",
    "topic": "style",
    "level": "C2",
    "title": "Ambiguity, implicature and inference in sophisticated communication",
    "summary": "Meaning is rarely fully explicit. Skilled communicators exploit implicature — what is implied but not stated — and are alert to both deliberate and unintentional ambiguity in lexical and structural form.",
    "body": "The philosopher Grice identified **conversational implicature**: speakers routinely communicate more than the literal meaning of their words, and listeners infer the intended meaning from context and cooperative principles. When someone says *'It's getting rather late'* at a gathering, they may be implying that guests should leave — without ever stating it. Politicians and diplomats are masters of this: *'The minister has full confidence in her deputy'* may imply precisely the opposite to an alert listener.\n\n**Lexical ambiguity** arises when a single word carries more than one meaning (*The bank was steep* — financial institution or riverbank?). **Structural (syntactic) ambiguity** arises from the way a sentence is parsed: *Visiting relatives can be tiresome* — is it tiresome to visit them, or are visiting relatives the tiresome party? Writers should resolve unintended ambiguity by restructuring; deliberate ambiguity, on the other hand, can be a powerful literary or rhetorical device.\n\n**Presupposition** is another form of implicit meaning: *'Have you stopped making those mistakes?'* presupposes that the mistakes were made. **Hedging** often works through implicature — *'You might want to consider...'* implies a stronger recommendation than it states.\n\n- Identify **where the ambiguity lies**: is it in a word, a phrase attachment, or a clause boundary?\n- In formal writing, resolve structural ambiguity with punctuation, rephrasing or explicit subordination.\n- Read for **presuppositions** in political and legal texts — they often do more argumentative work than the overt claim.\n- Implicature can be **cancelled** explicitly (*'It's late — though of course there is no need to rush'*), which shows it was inference, not entailment.",
    "examples": [
      "The report stated that the company's performance was 'not without merit' — a phrase that implied significant reservations without committing to them.",
      "She was told she could leave early, which she took as encouragement to do so, even though no explicit invitation was made.",
      "The headline 'Council discusses dog biting' left readers uncertain whether it was the dog or the council member doing the biting.",
      "When he said he 'couldn't rule out' further redundancies, employees understood this as a near-certainty of further cuts."
    ],
    "related": [
      "hedging-softening",
      "register-style",
      "rhetorical-devices"
    ]
  },
  {
    "id": "parallel-structures",
    "topic": "style",
    "level": "C2",
    "title": "Parallel structure: grammatical balance in lists, comparisons and correlatives",
    "summary": "Parallel structure requires that grammatically coordinated elements share the same syntactic form. Violations create awkward, unprofessional prose; deliberate parallelism lends clarity, rhythm and persuasive force.",
    "body": "The core principle is simple: items joined by coordinating conjunctions (*and, or, but*) or listed together should be in the **same grammatical form**. If the first item is a noun phrase, all items should be noun phrases; if the first is a gerund, all should be gerunds. Mixing forms — *She enjoys swimming, to read, and long walks* — is a parallelism failure.\n\n**Correlative conjunctions** demand particularly strict parallelism because they explicitly bracket two elements: *not only… but also, either… or, neither… nor, both… and, whether… or*. The element following the first conjunction must mirror the element following the second: *She was praised **not only for** her clarity of thought **but also for** her economy of expression* — both phrases begin with *for* + noun phrase. A common error is to let the first conjunction straddle the verb: *She **not only** was praised for her clarity **but also** for her economy* — here the two halves are no longer balanced.\n\n**Comparative constructions** require that the things being compared are grammatically equivalent: *Her approach is more disciplined **than that of** her colleagues* (comparing approaches, not a person with approaches).\n\nBeyond grammar, **rhythmic parallelism** is a rhetorical choice. Varying the length of parallel elements deliberately — short, medium, emphatically longer — builds to a climax. Keeping all elements identical in length and structure creates a cool, controlled, analytical tone.\n\n- Check **lists in formal writing**: bullet points should all begin with the same part of speech (all nouns, all imperative verbs, all gerunds).\n- **Faulty comparison** is a parallelism error: *The city's infrastructure is worse than London* should be *worse than London's*.\n- After `rather than` and `instead of`, maintain the same verb form as in the main clause: *She chose to revise the clause **rather than delete** it* (both base forms).",
    "examples": [
      "The report was praised not only for its rigour but also for its accessibility — a rare combination in technical writing.",
      "To succeed in this environment, you must be adaptable, resilient and willing to question your own assumptions.",
      "Her grasp of the subject was considerably more sophisticated than that of any other candidate we interviewed.",
      "The policy aims to reduce inequality, to expand opportunity and to restore confidence in public institutions — three goals that require both funding and political will."
    ],
    "related": [
      "rhetorical-devices",
      "elliptical-constructions",
      "discourse-cohesion"
    ]
  },
  {
    "id": "register-style",
    "topic": "style",
    "level": "C2",
    "title": "Register and style: matching language to audience and purpose",
    "summary": "Register is the variety of language appropriate to a particular social situation. At C2 level, the skill is not merely knowing formal versus informal vocabulary, but moving deliberately and precisely between registers according to audience, purpose and medium.",
    "body": "**Register** is determined by three situational variables: **field** (what is being talked about), **tenor** (the relationship between participants) and **mode** (spoken, written, digital). A C2 speaker or writer can adjust all three simultaneously. The same information — say, a medical diagnosis — will be communicated in dense clinical terminology with a colleague, in plain but precise language with a patient, and in simplified, reassuring terms with a worried family member.\n\nKey markers of **formal register** include: latinate vocabulary (*commence, endeavour, terminate*) over Germanic equivalents (*start, try, end*); full verb forms rather than contractions; complex nominalisations; impersonal constructions (*It has been noted that…*); and avoidance of first-person hedges. **Informal register** favours short words, contractions, colloquialisms, phrasal verbs (*put off* rather than *postpone*), and direct address.\n\nThe subtlest register decisions are **tonal**: the difference between *'You are reminded that payment is due'* (distant, bureaucratic) and *'Just a reminder — payment falls due on Friday'* (friendly, direct) is not primarily vocabulary but attitude and implied relationship. **Irony**, **understatement** and **dry humour** are register-specific too: they signal in-group membership and fall flat or cause offence when misread.\n\n- Avoid **register clashes**: mixing formal syntax with slang (*The committee, like, couldn't agree on anything*) reads as careless, not creative.\n- **Hedging language** (*it could be argued, it would appear*) is a formal register feature, not evasion.\n- Digital communication (emails, reports) has its own **genre conventions** that mix formal and informal features in predictable ways — learn the genre before breaking its norms.\n- Deliberate **register shift** can be powerful: a single colloquialism in a formal speech can humanise the speaker; a sudden formal phrase in casual speech can signal seriousness.",
    "examples": [
      "She addressed the board in measured, impersonal language, then turned to her junior colleague and said, 'Look, between us, I think we've made a real mess of this.'",
      "The report concluded that 'further optimisation of resource allocation protocols is warranted' — a phrase that, translated, means they need to spend less money.",
      "His email began 'Dear Professor Hartley' and ended 'Many thanks, Tom', a tonal inconsistency that slightly undermined his request.",
      "In formal academic prose you would write 'the findings suggest'; in a seminar you might say 'so it looks like'."
    ],
    "related": [
      "hedging-softening",
      "idioms-figurative",
      "discourse-markers"
    ]
  },
  {
    "id": "rhetorical-devices",
    "topic": "style",
    "level": "C2",
    "title": "Rhetorical devices for persuasion and stylistic effect",
    "summary": "Rhetorical devices are structured techniques for making language more persuasive, memorable or emotionally resonant. The most effective are those that operate below the reader's conscious awareness, lending force to an argument without appearing artificial.",
    "body": "**Anaphora** — the repetition of a word or phrase at the start of successive clauses — creates insistence and rhythm: *We will not be silenced. We will not be sidelined. We will not be stopped.* Its mirror image, **epistrophe**, repeats at the end: *This is not the government we were promised, not the future we were shown, not the country we were building.* Both create a drumbeat that carries the listener forward.\n\n**The rule of three** (tricolon) exploits the human preference for patterns of three. Three items feel complete; two feel sparse; four or more feel excessive. *Education, opportunity, fairness* is more satisfying than *education and fairness* or *education, opportunity, fairness and equality*. The third element often carries the greatest weight and is sometimes longer or more emphatic than the first two.\n\n**Antithesis** sets two contrasting ideas in parallel structures to sharpen the contrast: *We ask not for charity, but for justice; not for sympathy, but for action.* **Rhetorical questions** engage the audience by posing questions the speaker does not expect answered — they function as emphatic assertions: *Can we afford to wait any longer?* implies *We cannot.*\n\n**Parallelism** underpins most of these devices. Reversing the terms of a phrase — **antimetabole**: *We shape our buildings, and thereafter our buildings shape us* — creates memorable compression.\n\n- Rhetorical devices work best when **felt, not noticed**: overuse makes the writing seem manipulative.\n- **Understatement** and **litotes** (*not entirely without merit*) are distinctly British rhetorical preferences and carry ironic force.\n- In academic writing, **concession followed by rebuttal** (*While X has some merit, it fails to account for…*) is a standard rhetorical move.",
    "examples": [
      "We came not to condemn the policy, but to examine it; not to score points, but to find solutions.",
      "Is it reasonable to expect a workforce to remain loyal to an organisation that has shown no loyalty to them?",
      "The strength of an argument lies not in how loudly it is stated, but in how firmly it is grounded.",
      "She offered what could generously be described as a partial explanation — a masterpiece of British understatement that left the committee in no doubt of her scepticism."
    ],
    "related": [
      "parallel-structures",
      "register-style",
      "ambiguity-implication"
    ]
  }
];
