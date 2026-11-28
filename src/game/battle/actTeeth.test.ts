import { describe, expect, it } from "vitest";
import { ENEMY_BY_ID } from "@/data/enemies";
import { isBodyImmune } from "@/game/battle/damage";
import { buildBattleSnapshot, createEnemyStream } from "@/game/battle/setup";
import { drawIntent, NEUTRAL_STEP_CONTEXT, type StepContext } from "@/game/battle/spawn";
import { createStream, createStreams } from "@/services/rng";
import type { EnemyDef, Intent } from "@/types/content";

const def = (id: string): EnemyDef => {
  const found = ENEMY_BY_ID.get(id);
  if (found === undefined) throw new Error(`no enemy ${id}`);
  return found;
};

const branch = (id: string, ctx: Partial<StepContext>): Intent => {
  const enemy = def(id);
  const step = enemy.pattern.findIndex((entry) => "when" in entry);
  if (step < 1) throw new Error(`${id} has no conditional beat after its opening`);
  return drawIntent(enemy, step, createStream(1), 0, 0, { ...NEUTRAL_STEP_CONTEXT, ...ctx });
};

describe("act 3's new pair attacks the dice its allies unlock", () => {
  it("lets the rift brute curse a die while an ally flies and swing for 6 alone", () => {
    expect(branch("riftBrute", { allies: 2 })).toEqual({ t: "curseDie", n: 3 });
    expect(branch("riftBrute", { allies: 1 })).toEqual({ t: "attack", n: 6 });
  });

  it("lets the fold veil lock your best die from behind its escort and shoot for 8 alone", () => {
    expect(branch("foldVeil", { allies: 2 })).toEqual({ t: "lockDie", target: "highest" });
    expect(branch("foldVeil", { allies: 1 })).toEqual({ t: "attack", n: 8 });
  });

  it("keeps the fold veil out of reach while its escort flies", () => {
    const streams = createStreams(5);
    const snapshot = buildBattleSnapshot(
      "wanderer",
      ["red-d6", "red-d6", "blue-d6"],
      ["riftBrute", "foldVeil"],
      streams,
      createEnemyStream(streams),
    );
    const [brute, veil] = snapshot.enemies;
    expect(brute).toBeDefined();
    expect(veil).toBeDefined();
    if (brute === undefined || veil === undefined) return;
    expect(isBodyImmune(snapshot, veil)).toBe(true);
    brute.hp = 0;
    expect(isBodyImmune(snapshot, veil)).toBe(false);
  });
});

describe("the guarded supports of acts 3 and 5 open on their volleys", () => {
  it("draws the veil's 5 × 3 and the last word's 4 × 3 on the opening, whatever the board", () => {
    const opening = (id: string): Intent => drawIntent(def(id), 0, createStream(1), 0, 0, NEUTRAL_STEP_CONTEXT);
    expect(opening("foldVeil")).toEqual({ t: "multi", n: 5, k: 3 });
    expect(opening("lastWord")).toEqual({ t: "multi", n: 4, k: 3 });
  });
});

describe("act 5's new pair reads the player's state after its opening", () => {
  it("lets the last word shut two slots behind a standing shield and volley into none", () => {
    expect(branch("lastWord", { playerShield: 4 })).toEqual({ t: "jamSlot", k: 2 });
    expect(branch("lastWord", { playerShield: 0 })).toEqual({ t: "multi", n: 4, k: 3 });
  });

  it("lets the fixed point swing for 12 only into a hull under half", () => {
    expect(branch("fixedPoint", { playerHullPct: 49 })).toEqual({ t: "attack", n: 12 });
    expect(branch("fixedPoint", { playerHullPct: 50 })).toEqual({ t: "shield", n: 8 });
  });
});
