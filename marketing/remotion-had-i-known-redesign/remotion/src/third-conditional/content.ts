export const thirdConditionalContent = {
  hookTop: "ONE OF THESE",
  hookBottomLead: "SOUNDS",
  hookBottomShift: "TRANSLATED.",
  conditionLead: "If I",
  incorrectCondition: "would have known",
  correctCondition: "had known",
  resultSubject: "I",
  resultAuxiliary: "would have",
  resultParticiple: "called",
  conditionFormulaLead: "IF +",
  conditionFormulaCore: "HAD",
  conditionFormulaTail: "+ PAST PARTICIPLE",
  resultFormulaLead: "WOULD HAVE +",
  resultFormulaTail: "PAST PARTICIPLE",
} as const;

export const fullResult = `${thirdConditionalContent.resultSubject} ${thirdConditionalContent.resultAuxiliary} ${thirdConditionalContent.resultParticiple}.`;

export const upperConditionResult = {
  incorrect: thirdConditionalContent.incorrectCondition.toUpperCase(),
  correct: thirdConditionalContent.correctCondition.toUpperCase(),
  result:
    `${thirdConditionalContent.resultAuxiliary} ${thirdConditionalContent.resultParticiple}`.toUpperCase(),
} as const;
