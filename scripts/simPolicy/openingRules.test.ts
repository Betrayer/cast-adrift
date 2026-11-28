import { describe, expect, it } from "vitest";
import { completedSetCount } from "@/game/battle/resonance";
import { rerollAllowance } from "@/game/battle/turn";
import type { ResonanceCensus } from "@/types/battle";

const census = (counts: Partial<ResonanceCensus["counts"]>): ResonanceCensus => ({
  counts: {
    red: 0,
    blue: 0,
    green: 0,
    grey: 0,
    yellow: 0,
    black: 0,
    prismatic: 0,
    ...counts,
  },
});

describe("what a fight opens with, as the game sets it", () => {
  it("counts a school as a completed set from four", () => {
    expect(completedSetCount(census({ red: 4, blue: 3 }))).toBe(1);
    expect(completedSetCount(census({ red: 5, blue: 4, green: 4 }))).toBe(3);
    expect(completedSetCount(census({ prismatic: 6 }))).toBe(0);
  });

  it("allows one reroll a turn plus the loadout's extra and the granted uses, none under single cast", () => {
    expect(rerollAllowance(0, 0, false)).toBe(1);
    expect(rerollAllowance(2, 1, false)).toBe(4);
    expect(rerollAllowance(-1, 0, false)).toBe(1);
    expect(rerollAllowance(2, 1, true)).toBe(0);
  });
});
