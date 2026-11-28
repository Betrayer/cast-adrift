import type { Hook, HookPayload, RunCtx } from "@/game/effects";
import { runHookCtx } from "@/game/run/runHook";
import { useMetaStore } from "@/stores/metaStore";
import { useRunStore } from "@/stores/runStore";

const commitDeltas = (ctx: RunCtx): void => {
  const { scrap, hull, flags, counters } = ctx.deltas;
  const run = useRunStore.getState();
  for (const [key, delta] of Object.entries(counters)) {
    if (delta !== 0) run.bumpCounter(key, delta);
  }
  if (scrap > 0) run.addScrap(scrap);
  else if (scrap < 0) run.spendScrap(Math.min(-scrap, run.scrap));
  if (hull !== 0) run.setHull(run.hull + hull);
  for (const key of flags) run.setFlag(key);
};

export const emitRunHook = (hook: Hook, payload: HookPayload = {}): RunCtx => {
  const s = useRunStore.getState();
  const ctx = runHookCtx(
    {
      shipId: s.shipId,
      masteryRank: s.masteryRank,
      hull: s.hull,
      hullMax: s.hullMax,
      tide: s.tide,
      interference: s.interferenceStacks,
      flags: s.flags,
      counters: s.counters,
      deck: s.deck,
      perks: s.perks,
      chartPicks: s.chartPicks,
      modules: s.modules,
      engravings: useMetaStore.getState().engravings,
    },
    hook,
    payload,
  );
  commitDeltas(ctx);
  return ctx;
};
