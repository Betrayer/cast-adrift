import { describe, expect, it } from "vitest";
import { CHART_NODES } from "../../src/data/chart/nodes";
import { computeMutatorMods } from "../../src/data/mutators";
import { expandEncounterIds } from "../../src/data/enemies";
import { sectorHpPct } from "../../src/game/run/encounter";
import { sectorDef } from "../../src/data/sectors";
import { createStream } from "../../src/services/rng";
import { computeRunMods } from "../../src/game/run/runMods";
import {
  consumeLaunchMods,
  healAfterWin,
  nodeEncounter,
  nodeFightTerms,
  openingCharge,
} from "./nodeFight";
import { applyEffectsToState, createRunState } from "./state";

const context = {
  sector: 3,
  mutators: [] as readonly string[],
  enemyHpBonusPct: 0,
  eliteShield: 0,
  ascension: 0,
};

describe("nodeFightTerms", () => {
  it("carries the node's pocket into the enemies' health", () => {
    const pocket = nodeFightTerms({ ...context, node: { pocket: true } });
    const open = nodeFightTerms({ ...context, node: {} });
    expect(pocket.sectorHpPct).toBe(sectorHpPct({ sector: 3, pocket: true }));
    expect(pocket.sectorHpPct).toBeGreaterThan(open.sectorHpPct);
  });

  it("adds both mutator health terms to the run's own bonus", () => {
    const mutators = ["fatLoot", "doubles"];
    const mut = computeMutatorMods(mutators);
    expect(mut.enemyHpPct).not.toBe(0);
    expect(mut.copyHpPct).not.toBe(0);
    const terms = nodeFightTerms({ ...context, node: {}, mutators, enemyHpBonusPct: 5 });
    expect(terms.enemyHpBonusPct).toBe(5 + mut.enemyHpPct + mut.copyHpPct);
    expect(terms.mutators).toEqual(mutators);
  });

  it("passes the node's inversion and storm through", () => {
    const marked = nodeFightTerms({ ...context, node: { inverted: true, storm: true } });
    const plain = nodeFightTerms({ ...context, node: {} });
    expect([marked.inverted, marked.nodeStorm]).toEqual([true, true]);
    expect([plain.inverted, plain.nodeStorm]).toEqual([false, false]);
  });
});

describe("healAfterWin", () => {
  const healer = CHART_NODES.find(
    (node) => computeRunMods([], [node.id]).battleEndHeal > 0,
  );

  it("heals the loadout's battle-end heal plus the run's own", () => {
    expect(healer).toBeDefined();
    const chartPicks = healer === undefined ? [] : [healer.id];
    const own = computeRunMods([], chartPicks).battleEndHeal;
    const state = {
      hull: 10,
      hullMax: 40,
      perks: [],
      chartPicks,
      modules: [],
      officers: [],
      battleEndHealRun: 3,
    };
    healAfterWin(state);
    expect(state.hull).toBe(10 + own + 3);
  });

  it("never heals past the hull's maximum", () => {
    const state = {
      hull: 39,
      hullMax: 40,
      perks: [],
      chartPicks: [],
      modules: [],
      officers: [],
      battleEndHealRun: 5,
    };
    healAfterWin(state);
    expect(state.hull).toBe(40);
  });
});

describe("what events hand the next fights", () => {
  const fresh = (mutators: readonly string[] = []) =>
    createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"], mutators });

  it("spends an event's drones and start charge one fight at a time, as the game consumes them", () => {
    const state = fresh();
    applyEffectsToState(
      state,
      [
        { k: "battleMod", mod: "enemyPlus", n: 1, battles: 2 },
        { k: "battleMod", mod: "startCharge", n: 3, battles: 1 },
      ],
      3,
    );
    expect(consumeLaunchMods(state, ["raider"])).toEqual({
      reinforcements: ["scavDrone"],
      startCharge: 3,
    });
    expect(consumeLaunchMods(state, ["raider"])).toEqual({
      reinforcements: ["scavDrone"],
      startCharge: 0,
    });
    expect(consumeLaunchMods(state, ["raider"])).toEqual({ reinforcements: [], startCharge: 0 });
  });

  it("queues the doubles copy of the first enemy behind the drones", () => {
    const state = fresh(["doubles"]);
    applyEffectsToState(state, [{ k: "battleMod", mod: "enemyPlus", n: 1, battles: 1 }], 3);
    const first = expandEncounterIds(["raider"])[0];
    expect(first).toBeDefined();
    expect(consumeLaunchMods(state, ["raider"]).reinforcements).toEqual(["scavDrone", first]);
  });

  it("raises the run's own battle-end heal", () => {
    const state = fresh();
    applyEffectsToState(state, [{ k: "nodeMod", mod: "endHeal", n: 2 }], 3);
    expect(state.battleEndHealRun).toBe(2);
  });

  it("adds the start charge to the opening charge under the cap", () => {
    expect(openingCharge({ charge: 1, chargeCap: 5 }, 3)).toBe(4);
    expect(openingCharge({ charge: 1, chargeCap: 5 }, 9)).toBe(5);
  });
});

describe("the encounter's context, as the game builds it", () => {
  it("draws the bounty once the mark is set and engages it", () => {
    const state = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"] });
    state.flags = { hunterMark: true };
    expect(nodeEncounter(state, "elite", createStream(1), 2, 11)).toEqual(["bountyHuntress"]);
    expect(state.flags.hunterEngaged).toBe(true);
    expect(nodeEncounter(state, "elite", createStream(2), 2, 11)).not.toContain("bountyHuntress");
  });

  it("remembers each gate it drew and draws a fresh one while the pool has one", () => {
    const sector = 2;
    expect(sectorDef(sector).minibossPool.length).toBeGreaterThan(1);
    const state = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"] });
    const first = nodeEncounter(state, "miniboss", createStream(1), sector, 11)[0];
    expect(first).toBeDefined();
    expect(state.usedMinibosses).toEqual([first]);
    for (let seed = 2; seed <= 12; seed += 1) {
      const later = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"] });
      later.usedMinibosses = first === undefined ? [] : [first];
      expect(nodeEncounter(later, "miniboss", createStream(seed), sector, 11)[0]).not.toBe(first);
    }
  });
});
