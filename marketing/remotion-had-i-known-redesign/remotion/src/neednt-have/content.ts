import { z } from "zod";

export const needntHaveSchema = z.object({
  needntSentence: z.string().min(1),
  didntNeedSentence: z.string().min(1),
  contextLine: z.string().min(1),
  showSafeArea: z.boolean(),
});

export type NeedntHaveProps = z.infer<typeof needntHaveSchema>;

export const needntHaveDefaults: NeedntHaveProps = {
  needntSentence: "You needn’t have bought any food.",
  didntNeedSentence: "You didn’t need to buy any food.",
  contextLine: "Dinner was already covered.",
  showSafeArea: false,
};

export const needntHaveDurations = {
  hook: 36,
  setup: 33,
  needntHave: 60,
  reset: 15,
  didntNeedTo: 60,
  comparison: 42,
  quickCheck: 24,
  takeaway: 36,
} as const;

export const needntHaveTotalFrames = Object.values(needntHaveDurations).reduce(
  (total, duration) => total + duration,
  0,
);
