import { describe, expect, it } from "vitest";
import { ENEMY_BY_ID } from "@/data/enemies";
import { drawIntent, NEUTRAL_STEP_CONTEXT } from "@/game/battle/spawn";
import { createStream } from "@/services/rng";
import type { EnemyDef, PatternStep, StepCond } from "@/types/content";

const BOARD_CONDITIONS: ReadonlySet<StepCond["c"]> = new Set([
  "alliesAtLeast",
  "playerHullPctLt",
  "playerShielded",
  "playerChargeAtLeast",
]);

const LEFT_FOR_THE_CURVE: readonly string[] = [
  "convoyShell",
  "hookTug",
  "hymnCantor",
  "minelayer",
  "scrapKite",
  "shieldWarden",
];

const openingSteps = (def: EnemyDef): PatternStep[] =>
  [
    def.pattern[0],
    def.phases?.[0]?.pattern[0],
    def.phases?.[1]?.pattern[0],
    ...(def.subsystems ?? []).map((part) => part.intents?.[0]),
  ].filter((step): step is PatternStep => step !== undefined);

const opensOnBoardCondition = (def: EnemyDef): boolean =>
  openingSteps(def).some((step) => "when" in step && BOARD_CONDITIONS.has(step.when.c));

const def = (id: string): EnemyDef => {
  const found = ENEMY_BY_ID.get(id);
  if (found === undefined) throw new Error(`no enemy ${id}`);
  return found;
};

describe("an opening intent that cannot see the board", () => {
  it("is never a board condition, outside the six openings left for the curve", () => {
    const openers = [...ENEMY_BY_ID.values()]
      .filter((enemy) => opensOnBoardCondition(enemy))
      .map((enemy) => enemy.id)
      .sort();
    expect(openers).toEqual(LEFT_FOR_THE_CURVE);
  });

  it("lets the rift widow strike on a full board and summon into a free seat", () => {
    const widow = def("riftWidow");
    const step = widow.pattern.findIndex((entry) => "when" in entry);
    expect(step).toBeGreaterThan(0);
    const full = drawIntent(widow, step, createStream(1), 0, 0, { ...NEUTRAL_STEP_CONTEXT, allies: 3 });
    const open = drawIntent(widow, step, createStream(1), 0, 0, { ...NEUTRAL_STEP_CONTEXT, allies: 2 });
    expect(full.t).toBe("attack");
    expect(open).toEqual({ t: "summon", id: "riftWasp" });
  });

  it("keeps the rift widow's summon off its opening, where a full board swallowed it", () => {
    const opening = drawIntent(def("riftWidow"), 0, createStream(1), 0, 0, NEUTRAL_STEP_CONTEXT);
    expect(opening.t).not.toBe("summon");
  });

  it("opens the rift widow, the null echo and the storm chanter on a plain intent", () => {
    for (const id of ["riftWidow", "nullEcho", "stormChanter"]) {
      const first = def(id).pattern[0];
      expect(first !== undefined && !("when" in first) && !("pick" in first)).toBe(true);
    }
  });
});
