import { computeMutatorMods } from "../../src/data/mutators";
import type { MapNode, NodeType } from "../../src/game/map/types";
import { dieForRarity } from "../../src/game/economy/rewards";
import { consumeBattleModList, reinforcementsFor } from "../../src/game/run/battleMods";
import { buildEncounterIds, sectorDmgPct, sectorHpPct } from "../../src/game/run/encounter";
import { computeRunMods } from "../../src/game/run/runMods";
import type { RngStream } from "../../src/services/rng";
import type { BattleSnapshot } from "../../src/types/battle";
import type { FlagValue, ForcedBattle } from "../../src/types/events";
import { followPaysDie, takeDie, type RunState } from "./state";

export interface NodeFightContext {
  sector: number;
  node: Pick<MapNode, "pocket" | "inverted" | "storm">;
  mutators: readonly string[];
  enemyHpBonusPct: number;
  eliteShield: number;
  ascension: number;
}

export interface NodeFightTerms {
  mutators: readonly string[];
  sectorHpPct: number;
  sectorDmgPct: number;
  enemyHpBonusPct: number;
  eliteShield: number;
  ascension: number;
  inverted: boolean;
  nodeStorm: boolean;
}

export const nodeFightTerms = (ctx: NodeFightContext): NodeFightTerms => {
  const mut = computeMutatorMods(ctx.mutators);
  return {
    mutators: ctx.mutators,
    sectorHpPct: sectorHpPct({ sector: ctx.sector, pocket: ctx.node.pocket === true }),
    sectorDmgPct: sectorDmgPct({ sector: ctx.sector }),
    enemyHpBonusPct: ctx.enemyHpBonusPct + mut.enemyHpPct + mut.copyHpPct,
    eliteShield: ctx.eliteShield,
    ascension: ctx.ascension,
    inverted: ctx.node.inverted === true,
    nodeStorm: ctx.node.storm === true,
  };
};

export const nodeEncounter = (
  state: Pick<RunState, "flags" | "usedMinibosses">,
  type: NodeType,
  rng: RngStream,
  sector: number,
  seed: number,
): string[] => {
  const enemyIds = buildEncounterIds(type, rng, {
    sector,
    flags: state.flags,
    usedMinibosses: state.usedMinibosses,
    seed,
  });
  if (enemyIds.includes("bountyHuntress")) state.flags.hunterEngaged = true;
  const gate = enemyIds[0];
  if (type === "miniboss" && gate !== undefined && !state.usedMinibosses.includes(gate)) {
    state.usedMinibosses.push(gate);
  }
  return enemyIds;
};

export interface LaunchMods {
  reinforcements: string[];
  startCharge: number;
}

export const consumeLaunchMods = (
  state: Pick<RunState, "battleMods" | "mutators">,
  enemyIds: readonly string[],
): LaunchMods => {
  const { consumed, left } = consumeBattleModList(state.battleMods);
  state.battleMods = left;
  return {
    reinforcements: reinforcementsFor(consumed.enemyPlus, state.mutators, enemyIds),
    startCharge: consumed.startCharge,
  };
};

export const openingCharge = (
  snapshot: Pick<BattleSnapshot, "charge" | "chargeCap">,
  startCharge: number,
): number => Math.max(0, Math.min(snapshot.chargeCap, snapshot.charge + startCharge));

export const settleFollowWin = (
  state: RunState,
  follow: ForcedBattle,
  loot: RngStream,
  rarityStep: number,
): void => {
  if (followPaysDie(follow)) {
    takeDie(
      state,
      follow.loot?.die ?? dieForRarity(loot, follow.loot?.rarity ?? "uncommon", rarityStep),
    );
  }
  for (const [key, value] of follow.setFlags ?? []) state.flags[key] = value;
  const cleared = new Set(follow.clearFlags ?? []);
  if (cleared.size === 0) return;
  const kept: Record<string, FlagValue> = {};
  for (const [key, value] of Object.entries(state.flags)) {
    if (!cleared.has(key)) kept[key] = value;
  }
  state.flags = kept;
};

export const healAfterWin = (
  state: Pick<RunState, "hull" | "hullMax" | "perks" | "chartPicks" | "modules" | "officers" | "battleEndHealRun">,
): void => {
  const mods = computeRunMods(state.perks, state.chartPicks, state.modules, state.officers);
  state.hull = Math.min(state.hullMax, state.hull + mods.battleEndHeal + state.battleEndHealRun);
};
