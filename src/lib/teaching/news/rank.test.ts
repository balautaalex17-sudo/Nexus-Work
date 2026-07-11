import { describe, expect, it } from "vitest";
import { rankAndSelect, type RankItem } from "./rank";

function item(overrides: Partial<RankItem> = {}): RankItem {
  return { hasPhoto: true, hasSummary: true, source: "example.com", interest: 0.5, ...overrides };
}

describe("rankAndSelect", () => {
  it("is count-preserving: result.length === min(max, items.length)", () => {
    const items = Array.from({ length: 5 }, () => item());
    expect(rankAndSelect(items, { max: 9 })).toHaveLength(5);
    expect(rankAndSelect(items, { max: 3 })).toHaveLength(3);
    expect(rankAndSelect([], { max: 9 })).toHaveLength(0);
  });

  it("orders by interest, with a bounded photo penalty (interest stays primary)", () => {
    const items = [
      item({ source: "a.com", interest: 0.9, hasPhoto: false }),
      item({ source: "b.com", interest: 0.3, hasPhoto: true }),
    ];
    // a.com's interest edge (0.6) dwarfs the default photo penalty (0.15), so it
    // should still win despite lacking a photo.
    const order = rankAndSelect(items, { max: 2 });
    expect(order).toEqual([0, 1]);
  });

  it("a per-host cap relaxes count-preservingly instead of thinning the feed", () => {
    // 5 items, all from the same host — a naive hard cap of 2 would drop 3 items,
    // but rankAndSelect must still return all 5 for max=5.
    const items = Array.from({ length: 5 }, (_, i) => item({ source: "dominant.com", interest: 0.5 + i * 0.01 }));
    expect(rankAndSelect(items, { max: 5 })).toHaveLength(5);
  });

  it("unresolved-host ('News') items only ever backfill at the end", () => {
    const items = [
      item({ source: "News", interest: 0.99, hasPhoto: true }),
      item({ source: "real.com", interest: 0.1, hasPhoto: false }),
    ];
    const order = rankAndSelect(items, { max: 2 });
    // The resolved-host item (index 1) ranks first despite lower interest, since
    // an unresolved host carries no trustworthy signal.
    expect(order[0]).toBe(1);
    expect(order[1]).toBe(0);
  });
});
