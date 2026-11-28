import { describe, expect, it } from "vitest";
import { emitNodeEnter } from "./runHooks";
import { createRunState } from "./state";

const node = { id: "n1", type: "battle", row: 3 } as const;

describe("the run hook on entering a node, through the game's own context", () => {
  it("counts a run counter on every node entered", () => {
    const state = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"], modules: ["gunCamera"] });
    emitNodeEnter(state, node, 2);
    emitNodeEnter(state, node, 2);
    expect(state.counters.gunCamFrames).toBe(2);
  });

  it("heals, pays and counts as the loadout says", () => {
    const state = createRunState({
      hull: 20,
      hullMax: 30,
      deck: ["red-d6"],
      modules: ["ballastModule", "blackLedger"],
    });
    emitNodeEnter(state, node, 2);
    expect(state.hull).toBe(21);
    expect(state.scrap).toBe(3);
    expect(state.counters.ledgerLines).toBe(1);
  });

  it("reads the run's hull before it charges a hull price", () => {
    const healthy = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"], perks: ["blackTithe"] });
    emitNodeEnter(healthy, node, 2);
    expect([healthy.hull, healthy.scrap]).toEqual([29, 5]);
    const broken = createRunState({ hull: 5, hullMax: 30, deck: ["red-d6"], perks: ["blackTithe"] });
    emitNodeEnter(broken, node, 2);
    expect([broken.hull, broken.scrap]).toEqual([5, 0]);
  });
});
