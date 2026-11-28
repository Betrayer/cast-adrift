import { describe, expect, it } from "vitest";
import { PERK_BY_ID } from "@/data/perks";
import type { NodeType } from "@/game/map/types";
import { MINIBOSS_DRAFT_FLOOR } from "@/game/run/perkDraft";
import { createStream } from "@/services/rng";
import { createRunState, runDraft } from "./state";

const SEEDS = 240;

const takenRarities = (nodeType: NodeType): string[] =>
  Array.from({ length: SEEDS }, (_, index) => {
    const state = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6", "blue-d6", "grey-d4"] });
    runDraft(state, 2, createStream(index + 1), nodeType);
    return state.perks.flatMap((id) => {
      const rarity = PERK_BY_ID.get(id)?.rarity;
      return rarity === undefined ? [] : [rarity];
    });
  }).flat();

describe("the simulator's node draft keeps the game's rarity floor", () => {
  it("takes nothing below the floor after a mini-boss, as the game's mini-boss package offers", () => {
    const rarities = takenRarities("miniboss");
    expect(MINIBOSS_DRAFT_FLOOR).toBe("uncommon");
    expect(rarities.length).toBeGreaterThan(SEEDS / 2);
    expect(rarities).not.toContain("common");
  });

  it("still offers commons after an elite, so the floor belongs to the mini-boss alone", () => {
    const rarities = takenRarities("elite");
    expect(rarities.length).toBeGreaterThan(SEEDS / 2);
    expect(rarities).toContain("common");
  });
});
