import type { CefrLevel } from "@/lib/profile/types";

// Curated, text-only placement items. Single, unambiguous correct answer each,
// spread across CEFR levels so the test estimates a starting level without any
// audio, AI, or session state (rendered on one page, scored on submit). Mirrors
// the hand-authored shape of the reading_part5 fallback pool.

export interface PlacementItem {
  id: string;
  level: CefrLevel;
  skill: "use-of-english" | "reading";
  prompt: string;
  options: string[];
  answer: string;
}

export const PLACEMENT_ITEMS: PlacementItem[] = [
  // ── A1 Use-of-English ─────────────────────────────────────────────────────
  {
    id: "a1-uoe-1",
    level: "A1",
    skill: "use-of-english",
    prompt: "______ name is Maria and she is from Spain.",
    options: ["Her", "His", "Their", "Our"],
    answer: "Her",
  },
  {
    id: "a1-uoe-2",
    level: "A1",
    skill: "use-of-english",
    prompt: "There ______ two cats in the garden.",
    options: ["am", "is", "are", "be"],
    answer: "are",
  },
  {
    id: "a1-uoe-3",
    level: "A1",
    skill: "use-of-english",
    prompt: "______  you like coffee or tea?",
    options: ["Do", "Does", "Are", "Is"],
    answer: "Do",
  },
  {
    id: "a1-uoe-4",
    level: "A1",
    skill: "use-of-english",
    prompt: "I ______ television every evening.",
    options: ["watch", "watches", "watched", "watching"],
    answer: "watch",
  },
  {
    id: "a1-uoe-5",
    level: "A1",
    skill: "use-of-english",
    prompt: "The shop is ______ the bank and the post office.",
    options: ["between", "among", "inside", "below"],
    answer: "between",
  },

  // ── A1 Reading ────────────────────────────────────────────────────────────
  {
    id: "a1-read-1",
    level: "A1",
    skill: "reading",
    prompt:
      "The notice says 'Open Monday to Friday, 9 am – 5 pm'. What does this mean?",
    options: [
      "The place is closed at weekends.",
      "The place is open seven days a week.",
      "The place closes at nine o'clock.",
      "The place opens on Saturday morning.",
    ],
    answer: "The place is closed at weekends.",
  },
  {
    id: "a1-read-2",
    level: "A1",
    skill: "reading",
    prompt: "I'm really ______. Can I have something to eat?",
    options: ["hungry", "thirsty", "tired", "angry"],
    answer: "hungry",
  },
  {
    id: "a1-read-3",
    level: "A1",
    skill: "reading",
    prompt:
      "The sign says 'No dogs allowed'. This means you ______ bring a dog here.",
    options: ["must not", "should", "can", "need to"],
    answer: "must not",
  },
  {
    id: "a1-read-4",
    level: "A1",
    skill: "reading",
    prompt:
      "A message says 'Meet me at the café at three o'clock'. What time is the meeting?",
    options: [
      "In the afternoon",
      "In the morning",
      "In the evening",
      "At midnight",
    ],
    answer: "In the afternoon",
  },
  {
    id: "a1-read-5",
    level: "A1",
    skill: "reading",
    prompt:
      "The label on a bottle says 'Keep in a cool, dry place'. Where should you put this bottle?",
    options: [
      "In a cupboard away from heat",
      "In a warm, sunny window",
      "In the refrigerator",
      "Near the cooker",
    ],
    answer: "In a cupboard away from heat",
  },

  // ── A2 Use-of-English ─────────────────────────────────────────────────────
  {
    id: "a2-uoe-1",
    level: "A2",
    skill: "use-of-english",
    prompt: "She ______ to school every morning.",
    options: ["go", "goes", "going", "gone"],
    answer: "goes",
  },
  {
    id: "a2-uoe-2",
    level: "A2",
    skill: "use-of-english",
    prompt: "We went to Paris ______ summer.",
    options: ["last", "ago", "before", "since"],
    answer: "last",
  },
  {
    id: "a2-uoe-3",
    level: "A2",
    skill: "use-of-english",
    prompt: "He is taller ______ his brother.",
    options: ["than", "that", "then", "as"],
    answer: "than",
  },
  {
    id: "a2-uoe-4",
    level: "A2",
    skill: "use-of-english",
    prompt: "______ did you go on holiday last year?",
    options: ["Where", "When", "Who", "What"],
    answer: "Where",
  },
  {
    id: "a2-uoe-5",
    level: "A2",
    skill: "use-of-english",
    prompt: "I ______ my keys. Have you seen them?",
    options: ["have lost", "lose", "am losing", "lost"],
    answer: "have lost",
  },

  // ── A2 Reading ────────────────────────────────────────────────────────────
  {
    id: "a2-read-1",
    level: "A2",
    skill: "reading",
    prompt:
      "The email says 'Sorry, I can't come to your party because I'm feeling unwell.' Why can't the person come?",
    options: ["They are ill.", "They forgot the date.", "They are busy.", "They don't like parties."],
    answer: "They are ill.",
  },
  {
    id: "a2-read-2",
    level: "A2",
    skill: "reading",
    prompt:
      "The advert says 'Buy two, get one free'. If you buy two items at £5 each, how much do you pay?",
    options: ["£10", "£15", "£5", "£20"],
    answer: "£10",
  },
  {
    id: "a2-read-3",
    level: "A2",
    skill: "reading",
    prompt:
      "The timetable shows the train leaves at 08:45. A passenger arrives at 09:00. What has happened?",
    options: [
      "The passenger has missed the train.",
      "The passenger will catch the train.",
      "The train is delayed.",
      "The passenger is early.",
    ],
    answer: "The passenger has missed the train.",
  },
  {
    id: "a2-read-4",
    level: "A2",
    skill: "reading",
    prompt:
      "A text says 'I usually walk to work, but today I took the bus because it was raining.' Today, how did the person travel?",
    options: ["By bus", "On foot", "By car", "By train"],
    answer: "By bus",
  },
  {
    id: "a2-read-5",
    level: "A2",
    skill: "reading",
    prompt:
      "A menu says 'vegetarian options available on request'. What must a vegetarian do to get a suitable meal?",
    options: [
      "Ask the staff",
      "Choose from the main menu",
      "Bring their own food",
      "Order online in advance",
    ],
    answer: "Ask the staff",
  },

  // ── B1 Use-of-English ─────────────────────────────────────────────────────
  {
    id: "b1-uoe-1",
    level: "B1",
    skill: "use-of-english",
    prompt: "If it rains tomorrow, we ______ at home.",
    options: ["stay", "will stay", "stayed", "have stayed"],
    answer: "will stay",
  },
  {
    id: "b1-uoe-2",
    level: "B1",
    skill: "use-of-english",
    prompt: "He has been living in this town ______ 2015.",
    options: ["since", "for", "from", "during"],
    answer: "since",
  },
  {
    id: "b1-uoe-3",
    level: "B1",
    skill: "use-of-english",
    prompt: "The new bridge will be ______ next year.",
    options: ["complete", "completed", "completing", "completes"],
    answer: "completed",
  },
  {
    id: "b1-uoe-4",
    level: "B1",
    skill: "use-of-english",
    prompt: "She said she ______ me the following day.",
    options: ["will call", "would call", "calls", "called"],
    answer: "would call",
  },
  {
    id: "b1-uoe-5",
    level: "B1",
    skill: "use-of-english",
    prompt: "I'm looking forward ______ you at the weekend.",
    options: ["see", "to see", "to seeing", "seeing"],
    answer: "to seeing",
  },

  // ── B1 Reading ────────────────────────────────────────────────────────────
  {
    id: "b1-read-1",
    level: "B1",
    skill: "reading",
    prompt:
      "The article states: 'Despite the heavy rain, the match went ahead as planned.' What does 'went ahead' mean here?",
    options: [
      "It took place",
      "It was postponed",
      "It was cancelled",
      "It moved to a new venue",
    ],
    answer: "It took place",
  },
  {
    id: "b1-read-2",
    level: "B1",
    skill: "reading",
    prompt:
      "The review says the hotel was 'nothing out of the ordinary'. What does the reviewer think about the hotel?",
    options: ["It was average.", "It was excellent.", "It was very bad.", "It was unusual."],
    answer: "It was average.",
  },
  {
    id: "b1-read-3",
    level: "B1",
    skill: "reading",
    prompt:
      "The leaflet says: 'Membership is open to anyone over the age of 16, provided they have a valid form of ID.' Who can join?",
    options: [
      "People aged 16 or over who can prove their identity",
      "People of any age with ID",
      "Only adults with a passport",
      "People aged 16 who live locally",
    ],
    answer: "People aged 16 or over who can prove their identity",
  },
  {
    id: "b1-read-4",
    level: "B1",
    skill: "reading",
    prompt:
      "The text says a scientist 'shed new light on the issue'. What did the scientist do?",
    options: [
      "Provided new information about it",
      "Made it harder to understand",
      "Ignored the problem",
      "Created a new lighting system",
    ],
    answer: "Provided new information about it",
  },
  {
    id: "b1-read-5",
    level: "B1",
    skill: "reading",
    prompt:
      "An advert says: 'Prices start from £20 per person per night, based on two people sharing.' For one person alone, the price is ______.",
    options: [
      "likely to be higher",
      "definitely £20",
      "the same as for two people",
      "always cheaper",
    ],
    answer: "likely to be higher",
  },

  // ── B2 Use-of-English ─────────────────────────────────────────────────────
  {
    id: "b2-uoe-1",
    level: "B2",
    skill: "use-of-english",
    prompt: "I'd rather you ______ smoke in here.",
    options: ["don't", "didn't", "not", "weren't"],
    answer: "didn't",
  },
  {
    id: "b2-uoe-2",
    level: "B2",
    skill: "use-of-english",
    prompt: "By the time we arrived, the film ______.",
    options: [
      "already started",
      "had already started",
      "has already started",
      "is already starting",
    ],
    answer: "had already started",
  },
  {
    id: "b2-uoe-3",
    level: "B2",
    skill: "use-of-english",
    prompt:
      "The manager insisted that every report ______ submitted before noon.",
    options: ["would be", "be", "is", "was"],
    answer: "be",
  },
  {
    id: "b2-uoe-4",
    level: "B2",
    skill: "use-of-english",
    prompt: "It was not until she reached the office ______ she realised she had forgotten her laptop.",
    options: ["when", "that", "where", "which"],
    answer: "that",
  },
  {
    id: "b2-uoe-5",
    level: "B2",
    skill: "use-of-english",
    prompt: "The new regulation came ______ force on the first of January.",
    options: ["into", "in", "onto", "to"],
    answer: "into",
  },

  // ── B2 Reading ────────────────────────────────────────────────────────────
  {
    id: "b2-read-1",
    level: "B2",
    skill: "reading",
    prompt:
      "The report claims the scheme was 'not without its critics'. What does this imply?",
    options: [
      "Some people opposed it.",
      "Everyone supported it.",
      "The critics praised it.",
      "There was no opposition at all.",
    ],
    answer: "Some people opposed it.",
  },
  {
    id: "b2-read-2",
    level: "B2",
    skill: "reading",
    prompt:
      "The author writes that the company 'turned a blind eye to safety concerns'. What does this idiom mean?",
    options: [
      "The company deliberately ignored the concerns.",
      "The company investigated and resolved the concerns.",
      "The company was unaware of the concerns.",
      "The company publicly acknowledged the concerns.",
    ],
    answer: "The company deliberately ignored the concerns.",
  },
  {
    id: "b2-read-3",
    level: "B2",
    skill: "reading",
    prompt:
      "A review says: 'The novel is not without flaws, yet it remains a compelling read.' What is the reviewer's overall opinion?",
    options: [
      "It is worth reading despite its imperfections.",
      "It is too flawed to recommend.",
      "It is a perfect novel.",
      "It is interesting only in parts.",
    ],
    answer: "It is worth reading despite its imperfections.",
  },
  {
    id: "b2-read-4",
    level: "B2",
    skill: "reading",
    prompt:
      "The journalist notes that the politician's position had 'shifted considerably' over the past year. This suggests the politician ______.",
    options: [
      "changed their views significantly",
      "remained consistent throughout",
      "refused to comment",
      "retired from public life",
    ],
    answer: "changed their views significantly",
  },
  {
    id: "b2-read-5",
    level: "B2",
    skill: "reading",
    prompt:
      "A science article states: 'The findings corroborate earlier research.' What does 'corroborate' mean?",
    options: ["Confirm", "Contradict", "Replace", "Ignore"],
    answer: "Confirm",
  },

  // ── C1 Use-of-English ─────────────────────────────────────────────────────
  {
    id: "c1-uoe-1",
    level: "C1",
    skill: "use-of-english",
    prompt: "No sooner ______ the door than the phone rang.",
    options: ["I had closed", "had I closed", "I closed", "did I close"],
    answer: "had I closed",
  },
  {
    id: "c1-uoe-2",
    level: "C1",
    skill: "use-of-english",
    prompt:
      "Rarely ______ such a clear explanation of a complex topic.",
    options: [
      "we have encountered",
      "have we encountered",
      "did we encounter",
      "we encountered",
    ],
    answer: "have we encountered",
  },
  {
    id: "c1-uoe-3",
    level: "C1",
    skill: "use-of-english",
    prompt:
      "She had ______ reservations about accepting the offer that she almost declined it.",
    options: ["such", "so", "too", "very"],
    answer: "such",
  },
  {
    id: "c1-uoe-4",
    level: "C1",
    skill: "use-of-english",
    prompt:
      "The legislation ______ have been passed without the support of the opposition.",
    options: ["can't", "couldn't", "shouldn't", "needn't"],
    answer: "couldn't",
  },
  {
    id: "c1-uoe-5",
    level: "C1",
    skill: "use-of-english",
    prompt:
      "The committee put forward a proposal ______ all cars be banned from the city centre.",
    options: ["which", "so that", "that", "in order that"],
    answer: "that",
  },

  // ── C1 Reading ────────────────────────────────────────────────────────────
  {
    id: "c1-read-1",
    level: "C1",
    skill: "reading",
    prompt:
      "Her argument was ______ flawed, which undermined the whole report.",
    options: ["fundamentally", "hardly", "barely", "scarcely"],
    answer: "fundamentally",
  },
  {
    id: "c1-read-2",
    level: "C1",
    skill: "reading",
    prompt:
      "The essay argues that globalisation is a 'double-edged sword'. This metaphor implies globalisation ______.",
    options: [
      "has both advantages and disadvantages",
      "is primarily beneficial",
      "is mainly harmful",
      "is a recent development",
    ],
    answer: "has both advantages and disadvantages",
  },
  {
    id: "c1-read-3",
    level: "C1",
    skill: "reading",
    prompt:
      "The author concedes that the evidence is 'far from conclusive'. What is the author acknowledging?",
    options: [
      "The evidence does not strongly prove the claim.",
      "The evidence is completely absent.",
      "The evidence is beyond doubt.",
      "The evidence strongly supports the claim.",
    ],
    answer: "The evidence does not strongly prove the claim.",
  },
  {
    id: "c1-read-4",
    level: "C1",
    skill: "reading",
    prompt:
      "The critic describes the painting as 'audacious in its disregard for convention'. The word 'audacious' here conveys ______.",
    options: [
      "bold and daring",
      "careless and sloppy",
      "modest and restrained",
      "traditional and expected",
    ],
    answer: "bold and daring",
  },
  {
    id: "c1-read-5",
    level: "C1",
    skill: "reading",
    prompt:
      "The passage states that the theory 'gained little traction among mainstream academics'. This means the theory ______.",
    options: [
      "was not widely accepted by scholars",
      "was unanimously rejected as false",
      "became the dominant academic view",
      "was ignored only by junior researchers",
    ],
    answer: "was not widely accepted by scholars",
  },

  // ── C2 Use-of-English ─────────────────────────────────────────────────────
  {
    id: "c2-uoe-1",
    level: "C2",
    skill: "use-of-english",
    prompt: "The minister's remarks were ______ as to be almost counterproductive.",
    options: ["so candid", "such candid", "too candid", "very candid"],
    answer: "so candid",
  },
  {
    id: "c2-uoe-2",
    level: "C2",
    skill: "use-of-english",
    prompt:
      "______ the unprecedented scale of the disaster, relief agencies struggled to respond effectively.",
    options: ["Given", "Despite", "Although", "Whereas"],
    answer: "Given",
  },
  {
    id: "c2-uoe-3",
    level: "C2",
    skill: "use-of-english",
    prompt:
      "The scholar's ______ grasp of the primary sources lent her argument considerable authority.",
    options: ["exhaustive", "exhausted", "exhausting", "inexhaustible"],
    answer: "exhaustive",
  },
  {
    id: "c2-uoe-4",
    level: "C2",
    skill: "use-of-english",
    prompt:
      "A ______ analysis of the data reveals patterns that a cursory reading would miss.",
    options: ["rigorous", "reckless", "rudimentary", "random"],
    answer: "rigorous",
  },
  {
    id: "c2-uoe-5",
    level: "C2",
    skill: "use-of-english",
    prompt:
      "The senator spoke ______ but at great length, saying little of substance.",
    options: ["prolifically", "volubly", "tersely", "cogently"],
    answer: "volubly",
  },

  // ── C2 Reading ────────────────────────────────────────────────────────────
  {
    id: "c2-read-1",
    level: "C2",
    skill: "reading",
    prompt:
      "The philosopher argues that moral relativism 'dissolves the very ground on which ethical judgements stand'. This suggests moral relativism ______.",
    options: [
      "makes it impossible to make objective moral judgements",
      "strengthens the basis for ethical reasoning",
      "provides a universal standard for morality",
      "is the most defensible moral theory",
    ],
    answer: "makes it impossible to make objective moral judgements",
  },
  {
    id: "c2-read-2",
    level: "C2",
    skill: "reading",
    prompt:
      "The author describes a policy as 'well-intentioned but ultimately quixotic'. The word 'quixotic' implies the policy is ______.",
    options: [
      "idealistic and unrealistic",
      "practical and achievable",
      "deliberately deceptive",
      "excessively cautious",
    ],
    answer: "idealistic and unrealistic",
  },
  {
    id: "c2-read-3",
    level: "C2",
    skill: "reading",
    prompt:
      "The text states that the reforms were met with 'studied indifference' by the press. 'Studied indifference' implies the press's lack of interest was ______.",
    options: [
      "deliberate and calculated",
      "genuine and spontaneous",
      "temporary and short-lived",
      "widespread but unintentional",
    ],
    answer: "deliberate and calculated",
  },
  {
    id: "c2-read-4",
    level: "C2",
    skill: "reading",
    prompt:
      "The biographer notes that the subject 'rarely missed an opportunity to vent his spleen'. This idiom means the subject ______.",
    options: [
      "frequently expressed anger or bitterness",
      "often spoke very quietly",
      "regularly avoided confrontation",
      "repeatedly sought medical advice",
    ],
    answer: "frequently expressed anger or bitterness",
  },
  {
    id: "c2-read-5",
    level: "C2",
    skill: "reading",
    prompt:
      "The academic writes: 'The data are suggestive rather than probative.' This means the data ______.",
    options: [
      "hint at a conclusion but do not prove it",
      "conclusively establish the argument",
      "are entirely irrelevant to the discussion",
      "contradict the main hypothesis",
    ],
    answer: "hint at a conclusion but do not prove it",
  },
];
