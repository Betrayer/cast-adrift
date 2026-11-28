import { describe, expect, it } from "vitest";
import { LOOT_DICE } from "@/data/dice";
import { ECHO_NODE_IDS, echoVetoHull } from "@/data/echo";
import { ptsForInstance } from "@/game/economy/prices";
import { createStream } from "@/services/rng";
import { settleFollowWin } from "./nodeFight";
import { applyEffectsToState, createRunState, followValue } from "./state";

describe("what an event does to the run, as the game resolves it", () => {
  it("lets an event's own hull loss end the run, where a survivable source keeps its floor", () => {
    const event = createRunState({ hull: 5, hullMax: 30, deck: ["red-d6"] });
    applyEffectsToState(event, [{ k: "hull", n: -8 }], 3, undefined, true);
    expect(event.hull).toBe(0);

    const toll = createRunState({ hull: 5, hullMax: 30, deck: ["red-d6"] });
    applyEffectsToState(toll, [{ k: "hull", n: -8 }], 3);
    expect(toll.hull).toBe(1);
  });

  it("lets Echo's veto catch the killing loss once", () => {
    const veto = ECHO_NODE_IDS.find((id) => echoVetoHull(id) > 0);
    expect(veto).toBeDefined();
    if (veto === undefined) return;
    const state = createRunState({ hull: 5, hullMax: 30, deck: ["red-d6"], echo: veto });
    applyEffectsToState(state, [{ k: "hull", n: -8 }], 3, undefined, true);
    expect(state.hull).toBe(echoVetoHull(veto));
    expect(state.echoUsed).toBe(true);
    applyEffectsToState(state, [{ k: "hull", n: -40 }], 3, undefined, true);
    expect(state.hull).toBe(0);
  });

  it("swaps the lowest die for a loot die worth the same, as the game does", () => {
    const state = createRunState({
      hull: 30,
      hullMax: 30,
      deck: ["red-d6", "grey-d4", "blue-d6"],
    });
    const lowest = ptsForInstance({ defId: "grey-d4" });
    applyEffectsToState(state, [{ k: "swapLowestDie" }], 3, createStream(7), true);
    expect(state.deck).toHaveLength(3);
    expect(state.deck.map((die) => die.defId).slice(0, 2)).toEqual(["red-d6", "blue-d6"]);
    const replacement = state.deck[2];
    expect(replacement).toBeDefined();
    if (replacement === undefined) return;
    expect(LOOT_DICE.some((die) => die.id === replacement.defId)).toBe(true);
    expect(ptsForInstance(replacement)).toBe(lowest);
  });

  it("pays a won follow fight's die and sets and clears its flags", () => {
    const state = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"] });
    state.flags = { stale: true, kept: 2 };
    settleFollowWin(
      state,
      {
        enemyIds: ["raider"],
        loot: { die: "blue-d6" },
        setFlags: [["fresh", true]],
        clearFlags: ["stale"],
      },
      createStream(3),
      0,
    );
    expect(state.deck.map((die) => die.defId)).toEqual(["red-d6", "blue-d6"]);
    expect(state.flags).toEqual({ kept: 2, fresh: true });
  });

  it("rolls a follow fight's die by its rarity when it names none", () => {
    const state = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"] });
    settleFollowWin(state, { enemyIds: ["raider"], loot: { rarity: "rare" } }, createStream(5), 0);
    expect(state.deck).toHaveLength(2);
  });

  it("prices a follow fight's die once the run is paid it", () => {
    const state = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"] });
    const bare = followValue(state, { enemyIds: ["raider"] }, 4);
    const paid = followValue(state, { enemyIds: ["raider"], loot: { rarity: "rare" } }, 4);
    expect(paid - bare).toBeCloseTo(30, 9);
  });
});
