// A frequency floor for English harvest (Learn feature, vocab pipeline tier-1).
// These are the ~250 highest-frequency English words — almost always already
// known by any learner who can read a leveled A2+ article. Auto-knowing them at
// harvest time means review slots and the Vocabulary tab are never spent on
// "said", "people", "world" — only on words that actually teach something.
// Deliberately narrower + denser than the closed-class STOPWORDS filter in
// words.ts (which only strips function words like "the"/"of"/"and"); this list
// also covers common CONTENT words. Pure + import-free (node-probe checkable).
// English-only for v1 — the app's Spanish/French content-language mode is a
// separate, smaller surface; extend with an es/fr list if that pipeline needs it.

export const AUTO_KNOWN_WORDS = new Set([
  "said", "says", "say", "saying", "people", "world", "time", "year", "years",
  "day", "days", "way", "ways", "thing", "things", "man", "men", "woman",
  "women", "life", "child", "children", "government", "school", "state",
  "family", "student", "students", "group", "country", "problem", "hand",
  "part", "place", "case", "week", "weeks", "company", "system", "program",
  "question", "work", "works", "working", "worked", "number", "night",
  "point", "home", "water", "room", "mother", "father", "area", "money",
  "story", "fact", "month", "months", "lot", "study", "book", "eye", "eyes",
  "job", "word", "words", "business", "issue", "side", "kind", "head",
  "house", "service", "friend", "friends", "power", "hour", "hours", "game",
  "line", "end", "member", "law", "car", "city", "community", "name",
  "president", "team", "minute", "minutes", "idea", "body", "information",
  "back", "parent", "parents", "face", "others", "level", "office", "door",
  "health", "person", "art", "war", "history", "party", "result", "change",
  "morning", "reason", "research", "girl", "guy", "moment", "air", "teacher",
  "force", "education", "foot", "boy", "age", "policy", "process", "music",
  "market", "sense", "nation", "plan", "college", "interest", "death",
  "experience", "effect", "use", "class", "control", "care", "field",
  "development", "role", "effort", "rate", "heart", "drug", "show", "leader",
  "light", "voice", "wife", "police", "mind", "price", "report", "decision",
  "son", "view", "relationship", "town", "road", "value", "model", "series",
  "action", "society", "activity", "arm", "chance", "century", "practice",
  "term", "west", "sport", "movement", "figure", "structure", "military",
  "success", "industry", "space", "condition", "material", "size", "food",
  "keep", "keeps", "keeping", "kept", "make", "makes", "making", "made",
  "get", "gets", "getting", "got", "know", "knows", "knowing", "known",
  "think", "thinks", "thinking", "thought", "take", "takes", "taking",
  "took", "taken", "see", "sees", "seeing", "saw", "seen", "come", "comes",
  "coming", "came", "want", "wants", "wanting", "wanted", "use", "uses",
  "using", "used", "find", "finds", "finding", "found", "give", "gives",
  "giving", "gave", "given", "tell", "tells", "telling", "told", "ask",
  "asks", "asking", "asked", "feel", "feels", "feeling", "felt", "try",
  "tries", "trying", "tried", "leave", "leaves", "leaving", "left", "call",
  "calls", "calling", "called", "need", "needs", "needing", "needed",
  "become", "becomes", "becoming", "became", "put", "puts", "putting",
  "mean", "means", "meaning", "meant", "let", "lets", "letting", "begin",
  "begins", "beginning", "began", "begun", "seem", "seems", "seeming",
  "seemed", "help", "helps", "helping", "helped", "talk", "talks",
  "talking", "talked", "turn", "turns", "turning", "turned", "start",
  "starts", "starting", "started", "show", "shows", "showing", "showed",
  "shown", "hear", "hears", "hearing", "heard", "play", "plays", "playing",
  "played", "run", "runs", "running", "ran", "move", "moves", "moving",
  "moved", "live", "lives", "living", "lived", "believe", "believes",
  "believing", "believed", "bring", "brings", "bringing", "brought",
  "happen", "happens", "happening", "happened", "write", "writes",
  "writing", "wrote", "written", "provide", "provides", "providing",
  "provided", "sit", "sits", "sitting", "sat", "stand", "stands",
  "standing", "stood", "lose", "loses", "losing", "lost", "pay", "pays",
  "paying", "paid", "meet", "meets", "meeting", "met", "include",
  "includes", "including", "included", "continue", "continues",
  "continuing", "continued", "set", "sets", "setting", "learn", "learns",
  "learning", "learned", "change", "changes", "changing", "changed", "lead",
  "leads", "leading", "led", "understand", "understands", "understanding",
  "understood", "watch", "watches", "watching", "watched", "follow",
  "follows", "following", "followed", "stop", "stops", "stopping",
  "stopped", "create", "creates", "creating", "created", "speak", "speaks",
  "speaking", "spoke", "spoken", "read", "reads", "reading", "allow",
  "allows", "allowing", "allowed", "add", "adds", "adding", "added",
  "spend", "spends", "spending", "spent", "grow", "grows", "growing",
  "grew", "grown", "open", "opens", "opening", "opened", "walk", "walks",
  "walking", "walked", "win", "wins", "winning", "won", "offer", "offers",
  "offering", "offered", "remember", "remembers", "remembering",
  "remembered", "love", "loves", "loving", "loved", "consider",
  "considers", "considering", "considered", "appear", "appears",
  "appearing", "appeared", "buy", "buys", "buying", "bought", "wait",
  "waits", "waiting", "waited", "serve", "serves", "serving", "served",
  "die", "dies", "dying", "died", "expect", "expects", "expecting",
  "expected", "build", "builds", "building", "built", "stay", "stays",
  "staying", "stayed", "fall", "falls", "falling", "fell", "fallen", "cut",
  "cuts", "cutting", "reach", "reaches", "reaching", "reached", "kill",
  "kills", "killing", "killed", "remain", "remains", "remaining",
  "remained", "good", "new", "first", "last", "long", "great", "little",
  "own", "other", "old", "right", "big", "high", "different", "small",
  "large", "next", "early", "young", "important", "few", "public", "bad",
  "same", "able",
]);

/** Whether a (normalized) lemma is common enough to auto-know — never harvested
 *  as `new`, so review slots go to words that actually teach the learner
 *  something. */
export function isAutoKnownWord(lemma: string): boolean {
  return AUTO_KNOWN_WORDS.has(lemma);
}
