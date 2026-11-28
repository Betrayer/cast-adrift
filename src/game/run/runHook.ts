import type { ShipId } from "@/data/ships";
import type { EngravingMap } from "@/data/engravings";
import { buildRunSources, emit, RunCtx } from "@/game/effects";
import type { Hook, HookPayload } from "@/game/effects";
import { deckResonance } from "@/game/effects/census";

export interface RunHookSource {
  shipId: ShipId;
  masteryRank: number;
  hull: number;
  hullMax: number;
  tide: number;
  interference: number;
  flags: Readonly<Record<string, unknown>>;
  counters: Readonly<Record<string, number>>;
  deck: readonly { defId: string }[];
  perks: readonly string[];
  chartPicks: readonly string[];
  modules: readonly string[];
  engravings?: EngravingMap;
}

export const runHookCtx = (
  source: RunHookSource,
  hook: Hook,
  payload: HookPayload,
): RunCtx => {
  const loadout = {
    perks: source.perks,
    chartPicks: source.chartPicks,
    modules: source.modules,
    deckDefIds: source.deck.map((d) => d.defId),
    engravings: source.engravings,
  };
  const ctx = new RunCtx({
    hull: source.hull,
    hullMax: source.hullMax,
    tide: source.tide,
    interference: source.interference,
    flagKeys: Object.keys(source.flags),
    counters: source.counters,
    resonance: deckResonance(source.deck, source),
    loadout,
  });
  ctx.payload = payload;
  emit(buildRunSources(loadout), hook, ctx);
  return ctx;
};
