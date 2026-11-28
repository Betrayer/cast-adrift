import type { MapNode } from "../../src/game/map/types";
import { runHookCtx } from "../../src/game/run/runHook";
import { gain, lethalHull, spend, type RunState } from "./state";

export const emitNodeEnter = (
  state: RunState,
  node: Pick<MapNode, "id" | "type" | "row" | "pocket">,
  sector: number,
): void => {
  const ctx = runHookCtx(
    {
      shipId: state.shipId,
      masteryRank: state.masteryRank,
      hull: state.hull,
      hullMax: state.hullMax,
      tide: state.tide,
      interference: state.interference,
      flags: state.flags,
      counters: state.counters,
      deck: state.deck,
      perks: state.perks,
      chartPicks: state.chartPicks,
      modules: state.modules,
    },
    "nodeEnter",
    {
      node: {
        nodeId: node.id,
        nodeType: node.type,
        sector,
        row: node.row,
        pocket: node.pocket === true,
      },
    },
  );
  const { scrap, hull, flags, counters } = ctx.deltas;
  for (const [key, delta] of Object.entries(counters)) {
    if (delta !== 0) state.counters[key] = (state.counters[key] ?? 0) + delta;
  }
  if (scrap > 0) gain(state, scrap);
  else if (scrap < 0) spend(state, Math.min(-scrap, state.scrap), "runHooks");
  if (hull !== 0) state.hull = lethalHull(state, state.hull + hull);
  for (const key of flags) state.flags[key] = true;
};
