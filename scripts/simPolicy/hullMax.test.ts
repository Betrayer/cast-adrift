import { describe, expect, it } from "vitest";
import { ALL_MODULES } from "@/data/modules";
import { ALL_PERKS } from "@/data/perks";
import { computePerkMods } from "@/game/run/perkMods";
import { computeModuleMods } from "@/game/run/runMods";
import {
  applyEffectsToState,
  createRunState,
  moduleValue,
  takeModule,
  takePerk,
} from "./state";

const moduleHullDelta = (moduleId: string): number =>
  computeModuleMods([moduleId]).hullMaxDelta;

describe("the run's hull maximum, kept as the game keeps it", () => {
  it("heals an event's hull maximum gain by the same amount and caps a loss", () => {
    const state = createRunState({ hull: 20, hullMax: 30, deck: ["red-d6"] });
    applyEffectsToState(state, [{ k: "hullMax", n: 4 }], 3);
    expect(state.hullMax).toBe(34);
    expect(state.hull).toBe(24);
    applyEffectsToState(state, [{ k: "hullMax", n: -12 }], 3);
    expect(state.hullMax).toBe(22);
    expect(state.hull).toBe(22);
  });

  it("applies a perk's hull maximum whatever its sign", () => {
    const gain = ALL_PERKS.find((perk) => computePerkMods([perk.id]).hullMaxDelta > 0);
    const loss = ALL_PERKS.find((perk) => computePerkMods([perk.id]).hullMaxDelta < 0);
    expect(gain).toBeDefined();
    expect(loss).toBeDefined();
    if (gain === undefined || loss === undefined) return;
    const up = computePerkMods([gain.id]).hullMaxDelta;
    const down = computePerkMods([loss.id]).hullMaxDelta;

    const state = createRunState({ hull: 25, hullMax: 30, deck: ["red-d6"] });
    takePerk(state, gain.id);
    expect(state.hullMax).toBe(30 + up);
    expect(state.hull).toBe(25 + up);

    const full = createRunState({ hull: 30, hullMax: 30, deck: ["red-d6"] });
    takePerk(full, loss.id);
    expect(full.hullMax).toBe(30 + down);
    expect(full.hull).toBe(30 + down);
  });

  it("applies a module's hull maximum when it is taken and removes it on a swap", () => {
    const hullModules = ALL_MODULES.filter((def) => moduleHullDelta(def.id) !== 0);
    const byValue = [...ALL_MODULES].sort((a, b) => moduleValue(b.id) - moduleValue(a.id));
    const incumbent = [...hullModules].sort((a, b) => moduleValue(a.id) - moduleValue(b.id))[0];
    const keeper = byValue[0];
    const offer = byValue.find(
      (def) => def.id !== keeper?.id && moduleHullDelta(def.id) === 0,
    );
    expect(incumbent).toBeDefined();
    expect(keeper).toBeDefined();
    expect(offer).toBeDefined();
    if (incumbent === undefined || keeper === undefined || offer === undefined) return;
    expect(moduleHullDelta(keeper.id)).toBe(0);

    const fresh = createRunState({ hull: 20, hullMax: 30, deck: ["red-d6"] });
    expect(takeModule(fresh, incumbent.id)).toBe(true);
    expect(fresh.hullMax).toBe(30 + moduleHullDelta(incumbent.id));

    const state = createRunState({
      hull: 30,
      hullMax: 30,
      deck: ["red-d6"],
      modules: [incumbent.id, keeper.id],
    });
    expect(takeModule(state, offer.id)).toBe(true);
    expect(state.modules).not.toContain(incumbent.id);
    expect(state.hullMax).toBe(30 - moduleHullDelta(incumbent.id));
  });
});
