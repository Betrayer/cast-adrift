import { describe, expect, it } from "vitest";
import { ALL_EVENTS } from "@/data/events";
import type { Outcome } from "@/types/events";
import {
  ACT_FIGHTS,
  actValue,
  CHARGE_HULL,
  DRONE_HULL,
  EVENT_FIGHT_HULL,
  EVENT_FIGHT_SCRAP,
  fightsLeft,
} from "./fightPrices";
import { createRunState, effectValue, followValue, outcomesValue } from "./state";

const FULL_HULL_VALUE = 6;

const fullHull = (horizonSector?: number) =>
  createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"], horizonSector });

const allOutcomes: Outcome[] = ALL_EVENTS.flatMap((event) =>
  event.options.flatMap((option) => [
    ...(option.outcomes ?? []),
    ...(option.onPass ?? []),
    ...(option.onFail ?? []),
  ]),
);

describe("what the bot pays for what events hand the next fights", () => {
  it("prices a drone as the act's extra hull per fight, at the hull's own value", () => {
    const state = fullHull();
    const drone = { k: "battleMod", mod: "enemyPlus", n: 1, battles: 2 } as const;
    expect(effectValue(state, drone, 3)).toBeCloseTo(-2 * actValue(DRONE_HULL, 3) * FULL_HULL_VALUE);
    expect(effectValue(state, drone, 5)).toBeLessThan(effectValue(state, drone, 3));
    const hurt = createRunState({ hull: 15, hullMax: 30, deck: ["red-d6"] });
    expect(effectValue(hurt, drone, 3)).toBeCloseTo(2 * effectValue(state, drone, 3));
  });

  it("prices a start charge per charge and per fight", () => {
    const charge = { k: "battleMod", mod: "startCharge", n: 4, battles: 2 } as const;
    expect(effectValue(fullHull(), charge, 4)).toBeCloseTo(
      4 * 2 * actValue(CHARGE_HULL, 4) * FULL_HULL_VALUE,
    );
    expect(effectValue(fullHull(), charge, 4)).toBeGreaterThan(0);
  });

  it("prices the run's battle-end heal by the fights left before the run's horizon", () => {
    const heal = { k: "nodeMod", mod: "endHeal", n: 2 } as const;
    expect(fightsLeft(3, 5)).toBeCloseTo(
      actValue(ACT_FIGHTS, 3) / 2 + actValue(ACT_FIGHTS, 4) + actValue(ACT_FIGHTS, 5),
    );
    expect(effectValue(fullHull(), heal, 3)).toBeCloseTo(2 * fightsLeft(3, 5) * FULL_HULL_VALUE);
    expect(effectValue(fullHull(3), heal, 3)).toBeCloseTo(2 * fightsLeft(3, 3) * FULL_HULL_VALUE);
    expect(effectValue(fullHull(3), heal, 3)).toBeLessThan(effectValue(fullHull(), heal, 3));
  });

  it("prices a follow fight at its scrap and the act's hull and in-fight scrap", () => {
    const follow = { enemyIds: ["raider"], scrap: 20 };
    expect(followValue(fullHull(), follow, 4)).toBeCloseTo(
      20 + actValue(EVENT_FIGHT_SCRAP, 4) - actValue(EVENT_FIGHT_HULL, 4) * FULL_HULL_VALUE,
    );
    expect(followValue(fullHull(), undefined, 4)).toBe(0);
  });

  it("adds the follow fight to the outcome that leads to it", () => {
    const led = allOutcomes.find((outcome) => outcome.follow !== undefined);
    expect(led).toBeDefined();
    if (led === undefined) return;
    const state = fullHull();
    const effects = led.effects.reduce((sum, effect) => sum + effectValue(state, effect, 4), 0);
    expect(followValue(state, led.follow, 4)).not.toBe(0);
    expect(outcomesValue(state, [led], 4)).toBeCloseTo(effects + followValue(state, led.follow, 4));
  });
});
