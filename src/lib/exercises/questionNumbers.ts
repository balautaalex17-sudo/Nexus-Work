import type { PartId } from "@/lib/exercises/types";

export const PART_QUESTION_RANGE: Record<PartId, { start: number; end: number; marks: string }> = {
  part1: { start: 1, end: 8, marks: "1 mark each" },
  part2: { start: 9, end: 16, marks: "1 mark each" },
  part3: { start: 17, end: 24, marks: "1 mark each" },
  part4: { start: 25, end: 30, marks: "2 marks each" },
  part5: { start: 31, end: 36, marks: "2 marks each" },
  part6: { start: 37, end: 43, marks: "2 marks each" },
  part7: { start: 44, end: 53, marks: "1 mark each" },
  ielts_reading_tfng: { start: 1, end: 7, marks: "1 mark each" },
  ielts_reading_headings: { start: 1, end: 6, marks: "1 mark each" },
  ielts_reading_completion: { start: 1, end: 8, marks: "1 mark each" },
  writing_part1: { start: 54, end: 54, marks: "AI feedback" },
  writing_part2: { start: 55, end: 55, marks: "AI feedback" },
  ielts_listening_completion: { start: 1, end: 10, marks: "1 mark each" },
  ielts_listening_mcq: { start: 1, end: 6, marks: "1 mark each" },
  listening_part1: { start: 56, end: 63, marks: "1 mark each" },
  listening_part2: { start: 64, end: 73, marks: "1 mark each" },
  listening_part3: { start: 74, end: 78, marks: "1 mark each" },
  listening_part4: { start: 79, end: 85, marks: "1 mark each" },
  speaking_part1: { start: 86, end: 86, marks: "AI feedback" },
  speaking_part2: { start: 87, end: 87, marks: "AI feedback" },
  speaking_part3: { start: 88, end: 88, marks: "AI feedback" },
  speaking_part4: { start: 89, end: 89, marks: "AI feedback" },
  ielts_speaking_part1: { start: 1, end: 1, marks: "AI feedback" },
  ielts_speaking_part2: { start: 1, end: 1, marks: "AI feedback" },
  ielts_speaking_part3: { start: 1, end: 1, marks: "AI feedback" },
  dele_reading_matching: { start: 1, end: 6, marks: "1 mark each" },
  dele_reading_gapped: { start: 1, end: 6, marks: "1 mark each" },
  dele_reading_cloze: { start: 1, end: 8, marks: "1 mark each" },
  dele_listening_mcq: { start: 1, end: 6, marks: "1 mark each" },
  dele_listening_matching: { start: 1, end: 5, marks: "1 mark each" },
  dele_speaking_monologo: { start: 1, end: 1, marks: "AI feedback" },
  dele_speaking_photo: { start: 1, end: 1, marks: "AI feedback" },
  delf_reading_mcq: { start: 1, end: 6, marks: "1 mark each" },
  delf_reading_matching: { start: 1, end: 6, marks: "1 mark each" },
  delf_listening_mcq: { start: 1, end: 6, marks: "1 mark each" },
  delf_listening_matching: { start: 1, end: 5, marks: "1 mark each" },
  delf_speaking_monologue: { start: 1, end: 1, marks: "AI feedback" },
  delf_speaking_interaction: { start: 1, end: 1, marks: "AI feedback" },
  goethe_reading_mcq: { start: 1, end: 6, marks: "1 mark each" },
  goethe_reading_matching: { start: 1, end: 6, marks: "1 mark each" },
  goethe_listening_mcq: { start: 1, end: 6, marks: "1 mark each" },
  goethe_listening_matching: { start: 1, end: 5, marks: "1 mark each" },
  goethe_speaking_monolog: { start: 1, end: 1, marks: "AI feedback" },
  goethe_speaking_interaction: { start: 1, end: 1, marks: "AI feedback" },
  toefl_reading_mcq: { start: 1, end: 10, marks: "1 point each" },
  toefl_listening_mcq: { start: 1, end: 6, marks: "1 point each" },
  toefl_speaking_independent: { start: 1, end: 1, marks: "AI feedback" },
  toefl_speaking_integrated: { start: 1, end: 1, marks: "AI feedback" },
};

export const PART_INSTRUCTIONS: Record<PartId, { heading: string; instruction: string }> = {
  part1: {
    heading: "PART 1 · MULTIPLE-CHOICE CLOZE",
    instruction:
      "For questions 1-8, read the text below and decide which answer (A, B, C or D) best fits each gap. There is an example at the beginning (0).",
  },
  part2: {
    heading: "PART 2 · OPEN CLOZE",
    instruction:
      "For questions 9-16, read the text below and think of the word which best fits each gap. Use only ONE word in each gap. There is an example at the beginning (0).",
  },
  part3: {
    heading: "PART 3 · WORD FORMATION",
    instruction:
      "For questions 17-24, read the text below. Use the word given in capitals at the end of some of the lines to form a word that fits in the gap in the same line. There is an example at the beginning (0).",
  },
  part4: {
    heading: "PART 4 · KEY WORD TRANSFORMATIONS",
    instruction:
      "For questions 25-30, complete the second sentence so that it has a similar meaning to the first sentence, using the word given. Do not change the word given. You must use between three and eight words, including the word given.",
  },
  part5: {
    heading: "PART 5 · MULTIPLE CHOICE",
    instruction:
      "You are going to read an extract from a novel. For questions 31-36, choose the answer (A, B, C or D) which you think fits best according to the text.",
  },
  part6: {
    heading: "PART 6 · GAPPED TEXT",
    instruction:
      "You are going to read an article. Six paragraphs have been removed from the article. Choose from the paragraphs A-G the one which fits each gap (37-43). There is one extra paragraph which you do not need to use.",
  },
  part7: {
    heading: "PART 7 · MULTIPLE MATCHING",
    instruction:
      "You are going to read an article about researchers. For questions 44-53, choose from the sections (A-D). The sections may be chosen more than once.",
  },
  ielts_reading_tfng: {
    heading: "READING · TRUE / FALSE / NOT GIVEN",
    instruction:
      "Do the following statements agree with the information in the passage? For questions 1-7, choose TRUE if the statement agrees with the information, FALSE if it contradicts the information, or NOT GIVEN if there is no information on this.",
  },
  ielts_reading_headings: {
    heading: "READING · MATCHING HEADINGS",
    instruction:
      "The passage has six paragraphs. Choose the correct heading for each paragraph from the list of headings. For questions 1-6, there are more headings than paragraphs, so you will not use them all.",
  },
  ielts_reading_completion: {
    heading: "READING · COMPLETION",
    instruction:
      "Complete the notes below using words from the passage. For questions 1-8, write the words you choose for each gap. Use the number of words shown for each answer.",
  },
  writing_part1: {
    heading: "WRITING · PART 1",
    instruction:
      "Write a response to the task below. Stay inside the word range. You will receive AI feedback on Content, Communicative Achievement, Organisation, and Language.",
  },
  writing_part2: {
    heading: "WRITING · PART 2",
    instruction:
      "Choose the genre you prepared for, then respond to the task below. Stay inside the word range. You will receive AI feedback on Content, Communicative Achievement, Organisation, and Language.",
  },
  ielts_listening_completion: {
    heading: "LISTENING · COMPLETION",
    instruction:
      "Listen and complete the notes below. For questions 1-10, write the word(s) you hear for each gap. Write no more than the number of words shown for each answer. AI-generated practice audio; not real exam audio.",
  },
  ielts_listening_mcq: {
    heading: "LISTENING · MULTIPLE CHOICE",
    instruction:
      "Listen to the recording. For questions 1-6, choose the correct answer. AI-generated practice audio; not real exam audio.",
  },
  listening_part1: {
    heading: "LISTENING · PART 1",
    instruction:
      "You will hear eight short recordings. For questions 56-63, choose the answer (A, B or C) which fits best according to what you hear. AI-generated practice audio; not real exam audio.",
  },
  listening_part2: {
    heading: "LISTENING · PART 2",
    instruction:
      "You will hear a person talking. For questions 64-73, complete each sentence with a word or short phrase you hear in the recording. AI-generated practice audio; not real exam audio.",
  },
  listening_part3: {
    heading: "LISTENING · PART 3",
    instruction:
      "You will hear five different speakers on a related theme. For questions 74-78, choose from the list (A-H) what each speaker says. There are three extra options you do not need. AI-generated practice audio; not real exam audio.",
  },
  listening_part4: {
    heading: "LISTENING · PART 4",
    instruction:
      "You will hear an interview. For questions 79-85, choose the answer (A, B or C) which fits best according to what you hear. AI-generated practice audio; not real exam audio.",
  },
  speaking_part1: {
    heading: "SPEAKING · PART 1",
    instruction:
      "Interview. The examiner will ask you questions about yourself. Speak naturally; answer each question aloud. AI examiner with synthesized voice; not a real examiner.",
  },
  speaking_part2: {
    heading: "SPEAKING · PART 2",
    instruction:
      "Long turn. Compare the two photographs and answer the question, speaking on your own for about one minute. Then answer one short follow-up. AI examiner with synthesized voice; not a real examiner.",
  },
  speaking_part3: {
    heading: "SPEAKING · PART 3",
    instruction:
      "Collaborative task. Discuss the five ideas with the other candidate, then agree on a decision together. AI examiner and AI partner with synthesized voices; not real people.",
  },
  speaking_part4: {
    heading: "SPEAKING · PART 4",
    instruction:
      "Discussion. The examiner will ask broader questions related to the previous topic. Give your opinion and explain your reasons aloud. AI examiner with synthesized voice; not a real examiner.",
  },
  ielts_speaking_part1: {
    heading: "IELTS SPEAKING · PART 1",
    instruction:
      "Introduction and interview. The examiner will ask questions about familiar topics like your home, work or studies, and interests. Answer each question aloud. AI examiner with synthesized voice; not a real examiner.",
  },
  ielts_speaking_part2: {
    heading: "IELTS SPEAKING · PART 2",
    instruction:
      "Individual long turn. Read the cue card, then speak about the topic on your own for up to two minutes. The examiner will ask one short follow-up afterwards. AI examiner with synthesized voice; not a real examiner.",
  },
  ielts_speaking_part3: {
    heading: "IELTS SPEAKING · PART 3",
    instruction:
      "Two-way discussion. The examiner will ask broader, more abstract questions linked to the Part 2 topic. Develop and justify your opinions aloud. AI examiner with synthesized voice; not a real examiner.",
  },
  // DELE rubrics are Spanish (the exam content language) — they feed the
  // generation prompt's surface conventions and are the authentic DELE wording.
  dele_reading_matching: {
    heading: "COMPRENSIÓN DE LECTURA · RELACIONAR",
    instruction:
      "Lea los enunciados (1-6) y los textos. Relacione cada enunciado con el texto correspondiente. Un mismo texto puede corresponder a más de un enunciado.",
  },
  dele_reading_gapped: {
    heading: "COMPRENSIÓN DE LECTURA · COMPLETAR EL TEXTO",
    instruction:
      "Lea el texto del que se han extraído seis fragmentos. Después, coloque cada fragmento (A-G) en el hueco correspondiente (1-6). Hay un fragmento que no debe elegir.",
  },
  dele_reading_cloze: {
    heading: "COMPRENSIÓN DE LECTURA · RELLENAR HUECOS",
    instruction:
      "Lea el texto y rellene cada hueco (1-8) con la opción correcta (A, B, C o D).",
  },
  dele_listening_mcq: {
    heading: "COMPRENSIÓN AUDITIVA · OPCIÓN MÚLTIPLE",
    instruction:
      "Va a escuchar una grabación. Para las preguntas 1-6, elija la opción correcta (A, B, C o D). Audio de práctica generado por IA; no es audio real del examen.",
  },
  dele_listening_matching: {
    heading: "COMPRENSIÓN AUDITIVA · RELACIONAR",
    instruction:
      "Va a escuchar a cinco personas sobre un tema común. Para las preguntas 1-5, elija de la lista (A-H) lo que dice cada persona. Hay tres opciones que no debe elegir. Audio de práctica generado por IA; no es audio real del examen.",
  },
  dele_speaking_monologo: {
    heading: "EXPRESIÓN ORAL · MONÓLOGO",
    instruction:
      "Exponga el tema de la tarjeta durante un par de minutos, sin interrupciones, y desarrolle los puntos indicados. Después, responda a una pregunta del examinador. Examinador con voz sintetizada (IA); no es un examinador real.",
  },
  dele_speaking_photo: {
    heading: "EXPRESIÓN ORAL · DESCRIPCIÓN DE FOTOGRAFÍA",
    instruction:
      "Describa la fotografía e imagine la situación; hable usted solo durante aproximadamente un minuto. Después, responda a una pregunta del examinador. Examinador con voz sintetizada (IA); no es un examinador real.",
  },
  delf_reading_mcq: {
    heading: "COMPRÉHENSION DES ÉCRITS · QCM",
    instruction:
      "Lisez le texte ci-dessous. Pour les questions 1-6, choisissez la bonne réponse (A, B, C ou D) d'après le texte.",
  },
  toefl_reading_mcq: {
    heading: "READING · MULTIPLE CHOICE",
    instruction:
      "Read the passage. For questions 1-10, choose the best answer (A, B, C, or D) based on what is stated or implied in the passage.",
  },
  toefl_listening_mcq: {
    heading: "LISTENING · MULTIPLE CHOICE",
    instruction:
      "Listen to the lecture or conversation (AI audio). For questions 1-6, choose the best answer based on what is stated or implied. You may take notes.",
  },
  toefl_speaking_independent: {
    heading: "SPEAKING · INDEPENDENT TASK",
    instruction:
      "Read the prompt, prepare for 15 seconds, then speak for about 45 seconds. AI examiner with a synthesized voice; not a real examiner.",
  },
  toefl_speaking_integrated: {
    heading: "SPEAKING · INTEGRATED TASK",
    instruction:
      "Read the passage and listen to the lecture (AI audio), then prepare for 30 seconds and speak for about 60 seconds. AI examiner with a synthesized voice; not a real examiner.",
  },
  delf_reading_matching: {
    heading: "COMPRÉHENSION DES ÉCRITS · ASSOCIER",
    instruction:
      "Lisez les énoncés (1-6) et les textes. Associez chaque énoncé au texte correspondant. Un même texte peut correspondre à plusieurs énoncés.",
  },
  delf_listening_mcq: {
    heading: "COMPRÉHENSION DE L'ORAL · QCM",
    instruction:
      "Vous allez entendre un enregistrement. Pour les questions 1-6, choisissez la bonne réponse (A, B, C ou D). Audio d'entraînement généré par IA ; ce n'est pas l'audio réel de l'examen.",
  },
  delf_listening_matching: {
    heading: "COMPRÉHENSION DE L'ORAL · ASSOCIER",
    instruction:
      "Vous allez entendre cinq personnes sur un thème commun. Pour les questions 1-5, choisissez dans la liste (A-H) ce que dit chaque personne. Trois options ne doivent pas être choisies. Audio d'entraînement généré par IA ; ce n'est pas l'audio réel de l'examen.",
  },
  delf_speaking_monologue: {
    heading: "PRODUCTION ORALE · MONOLOGUE SUIVI",
    instruction:
      "Présentez le sujet de la fiche pendant quelques minutes, sans interruption, en développant les points indiqués. Répondez ensuite à une question de l'examinateur. Examinateur à voix synthétisée (IA) ; ce n'est pas un examinateur réel.",
  },
  delf_speaking_interaction: {
    heading: "PRODUCTION ORALE · EXERCICE EN INTERACTION",
    instruction:
      "Discutez avec l'examinateur, qui vous posera des questions sur le thème. Donnez votre opinion et justifiez-la à l'oral. Examinateur à voix synthétisée (IA) ; ce n'est pas un examinateur réel.",
  },
  goethe_reading_mcq: {
    heading: "LESEN · MULTIPLE CHOICE",
    instruction:
      "Lesen Sie den Text. Wählen Sie bei den Aufgaben 1-6 die richtige Lösung (A, B, C oder D) auf Grundlage des Textes.",
  },
  goethe_reading_matching: {
    heading: "LESEN · ZUORDNEN",
    instruction:
      "Lesen Sie die Aussagen (1-6) und die Texte. Ordnen Sie jeder Aussage den passenden Text zu. Ein Text kann zu mehreren Aussagen passen.",
  },
  goethe_listening_mcq: {
    heading: "HÖREN · MULTIPLE CHOICE",
    instruction:
      "Sie hören eine Aufnahme. Wählen Sie bei den Aufgaben 1-6 die richtige Lösung (A, B, C oder D). KI-generiertes Übungsaudio; nicht das Originalaudio der Prüfung.",
  },
  goethe_listening_matching: {
    heading: "HÖREN · ZUORDNEN",
    instruction:
      "Sie hören fünf Personen zu einem gemeinsamen Thema. Wählen Sie bei den Aufgaben 1-5 aus der Liste (A-H), was jede Person sagt. Drei Optionen bleiben übrig. KI-generiertes Übungsaudio; nicht das Originalaudio der Prüfung.",
  },
  goethe_speaking_monolog: {
    heading: "SPRECHEN · MONOLOG",
    instruction:
      "Präsentieren Sie das Thema der Karte einige Minuten lang ohne Unterbrechung und gehen Sie dabei auf die angegebenen Punkte ein. Beantworten Sie anschließend eine Frage des Prüfers. Prüfer mit synthetischer Stimme (KI); kein echter Prüfer.",
  },
  goethe_speaking_interaction: {
    heading: "SPRECHEN · GESPRÄCH",
    instruction:
      "Sprechen Sie mit dem Prüfer, der Ihnen Fragen zum Thema stellt. Äußern Sie Ihre Meinung und begründen Sie sie mündlich. Prüfer mit synthetischer Stimme (KI); kein echter Prüfer.",
  },
};
