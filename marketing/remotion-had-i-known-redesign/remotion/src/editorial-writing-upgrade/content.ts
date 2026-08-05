import { z } from "zod";

export const editorialWritingUpgradeSchema = z.object({
  filler: z.string(),
  subject: z.string(),
  weakVerb: z.string(),
  article: z.string(),
  vagueModifier: z.string(),
  noun: z.string(),
  preciseVerb: z.string(),
  preciseModifier: z.string(),
  showSafeArea: z.boolean(),
});

export type EditorialWritingUpgradeProps = z.infer<
  typeof editorialWritingUpgradeSchema
>;

export const originalSentence = ({
  filler,
  subject,
  weakVerb,
  article,
  vagueModifier,
  noun,
}: EditorialWritingUpgradeProps) =>
  `${filler} ${subject} ${weakVerb} ${article} ${vagueModifier} ${noun}.`;

export const withoutFillerSentence = ({
  subject,
  weakVerb,
  article,
  vagueModifier,
  noun,
}: EditorialWritingUpgradeProps) =>
  `${subject} ${weakVerb} ${article} ${vagueModifier} ${noun}.`;

export const improvedSentence = ({
  subject,
  preciseVerb,
  article,
  preciseModifier,
  noun,
}: EditorialWritingUpgradeProps) =>
  `${subject} ${preciseVerb} ${article} ${preciseModifier} ${noun}.`;
