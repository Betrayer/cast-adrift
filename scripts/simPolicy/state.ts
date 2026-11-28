import { handDie, type DeckEntry, type HandDie } from "@/game/dice/tier";
import {
  canBeSignature,
  forgeCost,
  forgedDie,
  growthRefund,
  isForgeable,
} from "@/game/dice/forge";
import {
  CARGO_BY_ID,
  cargoHullPerNode,
  cargoPayout,
  cargoSlotTierDelta,
  type CargoDef,
} from "../../src/data/cargo";
import { DIE_BY_ID } from "../../src/data/dice";
import { echoVetoHull, type EchoNodeId } from "../../src/data/echo";
import { CABIN_CAP } from "../../src/data/officers";
import { MODULE_BY_ID } from "../../src/data/modules";
import { moduleTags } from "../../src/data/modules/types";
import { MODULE_FIRE_MODE } from "../../src/data/fireModes";
import {
  loadoutCensus,
  type TagCensus,
} from "../../src/game/effects/census";
import { bayPurchasable, moduleSlots } from "../../src/game/run/bays";
import { PERK_BY_ID } from "../../src/data/perks";
import { isShipPerk, ordinaryPerks, SHIP_PERK_MK } from "../../src/data/perks/ship";
import { shipRankOf } from "../../src/data/shipRanks";
import {
  firstMkDiscount,
  rollShipDraft,
  shipDraftRerollAllowed,
  shipDraftSize,
  shipPerkAvailable,
  type ShipDraftContext,
} from "../../src/game/run/shipRules";
import {
  drawSalvageOffer,
  SALVAGE_BY_ID,
  type SalvageFace,
} from "../../src/data/salvage";
import { sectorDef } from "../../src/data/sectors";
import {
  bayPrice,
  HAND_CAP,
  instanceSellValue,
  mkTopFor,
  mkUpgradeCost,
  moduleSellValue,
  ptsForDie,
  ptsForInstance,
  sellValue,
  TABLE_SIZE,
} from "../../src/game/economy/prices";
import { generateShopModules, generateShopStock } from "../../src/game/economy/shop";
import { shopPricePct } from "../../src/game/run/shopPrice";
import { interferenceStacksForStreak } from "../../src/game/run/interference";
import { battleModOf, type RunBattleMod } from "../../src/game/run/battleMods";
import {
  actValue,
  CAMPAIGN_HORIZON,
  CHARGE_HULL,
  DRONE_HULL,
  EVENT_FIGHT_HULL,
  EVENT_FIGHT_SCRAP,
  fightsLeft,
} from "./fightPrices";
import { withHullMaxDelta } from "../../src/game/run/hullMax";
import { swapLowestPlan } from "../../src/game/run/swapLowest";
import { computePerkMods } from "../../src/game/run/perkMods";
import { computeModuleMods, computeRunMods } from "../../src/game/run/runMods";
import type { PerkMods } from "../../src/data/perks/types";
import {
  MINIBOSS_DRAFT_FLOOR,
  rollPerkChoices,
  skipScrapFor,
  type DraftContext,
} from "../../src/game/run/perkDraft";
import { puzzleForNode } from "../../src/game/puzzles/selection";
import type { MapGraph, MapNode, NodeType } from "../../src/game/map/types";
import { edgeMarkFor } from "../../src/game/map/types";
import type { ShipId } from "../../src/data/ships";
import type { MkLevels } from "../../src/stores/runStore";
import type { SlotId } from "../../src/types/battle";
import type {
  EventDef,
  EventEffect,
  EventKind,
  EventOption,
  FlagValue,
  ForcedBattle,
  Outcome,
} from "../../src/types/events";
import { ALL_EVENTS } from "../../src/data/events";
import { SHIP_BY_ID } from "../../src/data/ships";
import {
  optionMet,
  optionOutcomes,
  pickEvent,
  selectOutcome,
} from "../../src/game/events/engine";
import {
  checkRollOutcome,
  deckCheckOdds,
  deckRefFor,
  rollCheckDice,
  topDiceForCheck,
  type DeckRef,
} from "../../src/game/events/checks";
import { AXIS_MAX, AXIS_MIN } from "../../src/game/run/axis";
import { dieForRarity, DROP_WEIGHTS, rollDrop } from "../../src/game/economy/rewards";
import { createStream, deriveSeed, type RngStream } from "../../src/services/rng";
import { decideDraft, type DraftLoadout } from "./draft";
import { resolvePuzzle, INTERFERENCE_SCRAP_VALUE } from "./puzzle";
import { motifsOf } from "./map";

export interface PuzzleTally {
  entered: number;
  solved: number;
  attempts: number;
  paid: number;
}

export interface SimCargo {
  defId: string;
  nodeId: string;
}

export interface RunState {
  shipId: ShipId;
  hull: number;
  hullMax: number;
  battleEndHealRun: number;
  battleMods: RunBattleMod[];
  horizonSector: number;
  usedMinibosses: string[];
  counters: Record<string, number>;
  scrap: number;
  scrapEarned: number;
  scrapSpent: number;
  deck: HandDie[];
  forges: number;
  mkLevels: MkLevels;
  perks: string[];
  masteryRank: number;
  shipRanksOn: boolean;
  shipPerkOnly: readonly string[];
  blackBoxSpent: boolean;
  shipRankXp: number;
  rankSeed: number;
  rankAscension: number;
  firstMkDiscount: number;
  modules: string[];
  banished: string[];
  chartPicks: string[];
  mutators: string[];
  tide: number;
  jumpsSinceTide: number;
  kills: number;
  nodes: number;
  fights: number;
  pockets: number;
  draftsSinceRare: number;
  anomalyStreak: number;
  interference: number;
  vouchers: number;
  axis: number;
  flags: Record<string, FlagValue>;
  seenEvents: string[];
  eventsResolved: number;
  eventScrap: number;
  eventHull: number;
  salvageScrap: number;
  salvagePicks: Record<string, number>;
  salvageDeclines: number;
  moduleSales: number;
  baysPurchased: number;
  solvedPuzzles: string[];
  banishUsed: boolean;
  rerollUsed: boolean;
  draftSkips: number;
  draftRerolls: number;
  puzzleByTier: Record<number, PuzzleTally>;
  sinks: Record<string, number>;
  takenBySector: Record<number, number>;
  fightsBySector: Record<number, number>;
  officers: string[];
  officerLock: boolean;
  echo: EchoNodeId | null;
  echoUsed: boolean;
  cargo: SimCargo[];
  pendingCargo: string | null;
  cargoScrap: number;
  cargoTaken: number;
  cargoDelivered: number;
  cargoLapsed: number;
  activeFired: Record<string, number>;
  activeReady: Record<string, number>;
  nodeScrap: Record<string, number>;
}

export const emptyPuzzleTally = (): Record<number, PuzzleTally> => ({
  1: { entered: 0, solved: 0, attempts: 0, paid: 0 },
  2: { entered: 0, solved: 0, attempts: 0, paid: 0 },
  3: { entered: 0, solved: 0, attempts: 0, paid: 0 },
  4: { entered: 0, solved: 0, attempts: 0, paid: 0 },
  5: { entered: 0, solved: 0, attempts: 0, paid: 0 },
});

export const emptySinks = (): Record<string, number> => ({
  dice: 0,
  modules: 0,
  bays: 0,
  repair: 0,
  mk: 0,
  puzzleStakes: 0,
  draftReroll: 0,
  events: 0,
  forge: 0,
});

export interface RunStateInit {
  shipId?: ShipId;
  hull: number;
  hullMax: number;
  deck: readonly DeckEntry[];
  mkLevels?: MkLevels;
  perks?: readonly string[];
  masteryRank?: number;
  shipRanksOn?: boolean;
  shipPerkOnly?: readonly string[];
  rankSeed?: number;
  rankAscension?: number;
  modules?: readonly string[];
  chartPicks?: readonly string[];
  mutators?: readonly string[];
  officers?: readonly string[];
  officerLock?: boolean;
  echo?: EchoNodeId | null;
  horizonSector?: number;
}

export const createRunState = (init: RunStateInit): RunState => ({
  shipId: init.shipId ?? "wanderer",
  hull: init.hull,
  hullMax: init.hullMax,
  battleEndHealRun: 0,
  battleMods: [],
  horizonSector: init.horizonSector ?? CAMPAIGN_HORIZON,
  usedMinibosses: [],
  counters: {},
  scrap: 0,
  scrapEarned: 0,
  scrapSpent: 0,
  deck: init.deck.map((entry) => ({ ...handDie(entry) })),
  forges: 0,
  mkLevels: { ...(init.mkLevels ?? {}) },
  perks: [...(init.perks ?? [])],
  masteryRank: init.masteryRank ?? 0,
  shipRanksOn: init.shipRanksOn ?? false,
  shipPerkOnly: init.shipPerkOnly ?? [],
  blackBoxSpent: false,
  shipRankXp: 0,
  rankSeed: init.rankSeed ?? 0,
  rankAscension: init.rankAscension ?? 0,
  firstMkDiscount: firstMkDiscount(init.shipId ?? "wanderer", init.masteryRank ?? 0),
  modules: [...(init.modules ?? [])],
  banished: [],
  chartPicks: [...(init.chartPicks ?? [])],
  mutators: [...(init.mutators ?? [])],
  tide: 0,
  jumpsSinceTide: 0,
  vouchers: 0,
  axis: 0,
  flags: {},
  seenEvents: [],
  eventsResolved: 0,
  eventScrap: 0,
  salvageScrap: 0,
  salvagePicks: {},
  salvageDeclines: 0,
  eventHull: 0,
  moduleSales: 0,
  baysPurchased: 0,
  kills: 0,
  nodes: 0,
  fights: 0,
  pockets: 0,
  draftsSinceRare: 0,
  anomalyStreak: 0,
  interference: 0,
  solvedPuzzles: [],
  banishUsed: false,
  rerollUsed: false,
  draftSkips: 0,
  draftRerolls: 0,
  puzzleByTier: emptyPuzzleTally(),
  sinks: emptySinks(),
  takenBySector: {},
  fightsBySector: {},
  officers: [...(init.officers ?? [])],
  officerLock: init.officerLock ?? false,
  echo: init.echo ?? null,
  echoUsed: false,
  cargo: [],
  pendingCargo: null,
  cargoScrap: 0,
  cargoTaken: 0,
  cargoDelivered: 0,
  cargoLapsed: 0,
  activeFired: {},
  activeReady: {},
  nodeScrap: {},
});

export const spend = (state: RunState, cost: number, sink: string): boolean => {
  if (cost < 0 || state.scrap < cost) return false;
  state.scrap -= cost;
  state.scrapSpent += cost;
  state.sinks[sink] = (state.sinks[sink] ?? 0) + cost;
  return true;
};

export const gain = (state: RunState, amount: number): void => {
  if (amount <= 0) return;
  state.scrap += amount;
  state.scrapEarned += amount;
};

const gainModuleSale = (state: RunState, amount: number): void => {
  if (amount <= 0) return;
  gain(state, amount);
  state.moduleSales += amount;
};

export const schoolOf = (defId: string): string | undefined =>
  DIE_BY_ID.get(defId)?.school;

export const REAL_SCHOOLS = [
  "red",
  "blue",
  "green",
  "yellow",
  "black",
  "grey",
] as const;

export const deckTargetSchool = (deck: readonly string[]): string => {
  const census = new Map<string, number>();
  let prismatic = 0;
  for (const defId of deck) {
    const school = schoolOf(defId);
    if (school === undefined) continue;
    if (school === "prismatic") prismatic += 1;
    else census.set(school, (census.get(school) ?? 0) + 1);
  }
  let best = "red";
  let bestN = -1;
  for (const s of REAL_SCHOOLS) {
    const n = (census.get(s) ?? 0) + (s === best ? prismatic : 0);
    if (n > bestN) {
      best = s;
      bestN = n;
    }
  }
  return best;
};

export const maxRealSchoolCount = (deck: readonly string[]): number => {
  const census = new Map<string, number>();
  let prismatic = 0;
  for (const defId of deck) {
    const school = schoolOf(defId);
    if (school === undefined) continue;
    if (school === "prismatic") prismatic += 1;
    else census.set(school, (census.get(school) ?? 0) + 1);
  }
  let best = 0;
  for (const s of REAL_SCHOOLS) best = Math.max(best, census.get(s) ?? 0);
  return best + prismatic;
};

export const maxMk = (mkLevels: MkLevels): number =>
  Math.max(1, ...Object.values(mkLevels).map((mk) => mk ?? 1));

export const handIds = (deck: readonly HandDie[]): string[] =>
  deck.map((die) => die.defId);

const ON_SCHOOL_WORTH = 4;

export const dieWorth = (die: HandDie, target: string): number => {
  const school = schoolOf(die.defId);
  return (
    ptsForInstance(die) +
    (school === target || school === "prismatic" ? ON_SCHOOL_WORTH : 0)
  );
};

const worstDieIndex = (deck: readonly HandDie[], target: string): number => {
  let index = -1;
  let worst = Number.POSITIVE_INFINITY;
  for (let i = 0; i < deck.length; i += 1) {
    const die = deck[i];
    if (die === undefined) continue;
    const score = dieWorth(die, target);
    if (score < worst) {
      worst = score;
      index = i;
    }
  }
  return index;
};

const meanWorth = (deck: readonly HandDie[], target: string): number =>
  deck.length === 0
    ? 0
    : deck.reduce((sum, die) => sum + dieWorth(die, target), 0) / deck.length;

export type DieVerdict = { kind: "add" } | { kind: "swap"; index: number } | { kind: "decline" };

export const dieVerdict = (state: RunState, defId: string): DieVerdict => {
  const target = deckTargetSchool(handIds(state.deck));
  const worth = dieWorth({ defId }, target);
  if (state.deck.length < TABLE_SIZE) return { kind: "add" };
  if (state.deck.length < HAND_CAP) {
    return worth >= meanWorth(state.deck, target) ? { kind: "add" } : { kind: "decline" };
  }
  const index = worstDieIndex(state.deck, target);
  const incumbent = index < 0 ? undefined : state.deck[index];
  return incumbent !== undefined && worth > dieWorth(incumbent, target)
    ? { kind: "swap", index }
    : { kind: "decline" };
};

export const takeDie = (state: RunState, defId: string): void => {
  const verdict = dieVerdict(state, defId);
  if (verdict.kind === "add") {
    state.deck.push({ defId });
    return;
  }
  if (verdict.kind === "swap") {
    const incumbent = state.deck[verdict.index];
    if (incumbent !== undefined) {
      state.deck[verdict.index] = { defId };
      gain(state, instanceSellValue(incumbent));
      return;
    }
  }
  gain(state, sellValue(ptsForDie(defId)));
};

export const FORGES_PER_VISIT = 2;

const forgeCandidate = (
  state: RunState,
): { signature: number; consumed: number; cost: number } | null => {
  const target = deckTargetSchool(handIds(state.deck));
  let best: { signature: number; consumed: number; cost: number; weight: number } | null = null;
  const bySchool = new Map<string, { die: HandDie; index: number }[]>();
  state.deck.forEach((die, index) => {
    if (!isForgeable(die)) return;
    const school = schoolOf(die.defId);
    if (school === undefined) return;
    bySchool.set(school, [...(bySchool.get(school) ?? []), { die, index }]);
  });
  for (const entries of bySchool.values()) {
    if (entries.length < 2) continue;
    const [low, high] = [...entries].sort((a, b) => dieWorth(a.die, target) - dieWorth(b.die, target));
    if (low === undefined || high === undefined) continue;
    const pair = canBeSignature(high.die)
      ? { signature: high, consumed: low }
      : canBeSignature(low.die)
        ? { signature: low, consumed: high }
        : null;
    if (pair === null) continue;
    const weight = dieWorth(low.die, target) + dieWorth(high.die, target);
    if (best === null || weight < best.weight) {
      best = {
        signature: pair.signature.index,
        consumed: pair.consumed.index,
        cost: forgeCost(pair.signature.die),
        weight,
      };
    }
  }
  return best === null
    ? null
    : { signature: best.signature, consumed: best.consumed, cost: best.cost };
};

export const forgeOnce = (state: RunState): boolean => {
  if (state.deck.length <= TABLE_SIZE) return false;
  const pick = forgeCandidate(state);
  if (pick === null || !spend(state, pick.cost, "forge")) return false;
  const signature = state.deck[pick.signature];
  const consumed = state.deck[pick.consumed];
  if (signature === undefined || consumed === undefined) return false;
  state.deck[pick.signature] = forgedDie({ uid: "", ...signature }, consumed);
  state.deck.splice(pick.consumed, 1);
  gain(state, growthRefund(consumed));
  state.forges += 1;
  return true;
};

export const forgeWeakest = (state: RunState): number => {
  let made = 0;
  while (made < FORGES_PER_VISIT && forgeOnce(state)) made += 1;
  return made;
};

const MODULE_RARITY_VALUE: Record<string, number> = {
  common: 1,
  uncommon: 2,
  rare: 3.5,
  legendary: 5,
};

const MODULE_MOD_WEIGHTS: Partial<Record<keyof PerkMods, number>> = {
  hullMaxDelta: 0.18,
  hullMaxPct: 0.09,
  battleEndHeal: 0.5,
  scrapMultPct: 0.06,
  chargeCapDelta: 0.15,
  extraRerolls: 0.7,
  reserveDelta: 0.6,
  blueReserveDelta: 0.3,
  markBonusDelta: 0.5,
  jamPowerDelta: 0.3,
  evasionDelta: 0.05,
  growthCapDelta: 0.25,
  scrapPerKill: 0.25,
  setCompleteCharge: 0.2,
  battleStartScrap: 0.1,
  tideEffectDelta: -0.9,
  nudgeCostDelta: -0.7,
  moduleSlotDelta: 1.5,
  shopDiscountPct: 0.05,
  freeShopRerolls: 0.2,
  rerollSizeDelta: 0.4,
};

const MODULE_TAG_VALUE = 0.9;

const MODULE_TRADE_MARGIN = 1.25;

const MODULE_TAG_CAP = 4;

const MODULE_FIRE_MODE_VALUE = 1.2;

export const buildCensus = (state: RunState): TagCensus =>
  loadoutCensus({
    deckDefIds: handIds(state.deck),
    perks: state.perks,
    modules: [],
  });

export const moduleValue = (moduleId: string, census: TagCensus = {}): number => {
  const def = MODULE_BY_ID.get(moduleId);
  if (def === undefined) return 0;
  const mods = computeModuleMods([moduleId]);
  let score = MODULE_RARITY_VALUE[def.rarity] ?? 1;
  for (const [key, weight] of Object.entries(MODULE_MOD_WEIGHTS)) {
    score += mods[key as keyof PerkMods] * (weight ?? 0);
  }
  score += (def.effects?.length ?? 0) * 0.6;
  score += (def.traits?.length ?? 0) * 1.2;
  if (MODULE_FIRE_MODE[moduleId] !== undefined) score += MODULE_FIRE_MODE_VALUE;
  for (const tag of moduleTags(def)) {
    score += MODULE_TAG_VALUE * Math.min(census[tag] ?? 0, MODULE_TAG_CAP);
  }
  return score;
};

const worstModuleIndex = (
  modules: readonly string[],
  census: TagCensus,
): number => {
  let index = -1;
  let worst = Number.POSITIVE_INFINITY;
  for (let i = 0; i < modules.length; i += 1) {
    const moduleId = modules[i];
    if (moduleId === undefined) continue;
    const score = moduleValue(moduleId, census);
    if (score < worst) {
      worst = score;
      index = i;
    }
  }
  return index;
};

export const runBays = (state: RunState): number =>
  moduleSlots(
    state.shipId,
    computeRunMods(state.perks, state.chartPicks).moduleSlotDelta,
    state.baysPurchased,
  );

const OWNED = -2;

const tradeTarget = (state: RunState, moduleId: string): number => {
  if (state.modules.includes(moduleId)) return OWNED;
  if (state.modules.length < runBays(state)) return state.modules.length;
  const census = buildCensus(state);
  const index = worstModuleIndex(state.modules, census);
  const incumbent = index < 0 ? undefined : state.modules[index];
  if (
    index < 0 ||
    incumbent === undefined ||
    moduleValue(moduleId, census) <
      moduleValue(incumbent, census) * MODULE_TRADE_MARGIN
  ) {
    return -1;
  }
  return index;
};

export const wouldTakeModule = (state: RunState, moduleId: string): boolean =>
  tradeTarget(state, moduleId) >= 0;

const shiftHullMax = (state: RunState, delta: number): void => {
  const next = withHullMaxDelta(state, delta);
  state.hull = next.hull;
  state.hullMax = next.hullMax;
};

export const takeModule = (state: RunState, moduleId: string): boolean => {
  const index = tradeTarget(state, moduleId);
  if (index === OWNED) return false;
  if (index < 0) {
    gainModuleSale(
      state,
      moduleSellValue(MODULE_BY_ID.get(moduleId)?.price ?? 0),
    );
    return false;
  }
  const incumbent = state.modules[index];
  state.modules[index] = moduleId;
  if (incumbent !== undefined) {
    shiftHullMax(state, -computeModuleMods([incumbent]).hullMaxDelta);
    gainModuleSale(
      state,
      moduleSellValue(MODULE_BY_ID.get(incumbent)?.price ?? 0),
    );
  }
  shiftHullMax(state, computeModuleMods([moduleId]).hullMaxDelta);
  return true;
};

export const greedyShop = (
  state: RunState,
  seed: number,
  node: MapNode,
  ascension: number,
): void => {
  const discount = shopPricePct({
    perks: state.perks,
    chartPicks: state.chartPicks,
    modules: state.modules,
    flags: state.flags,
    ascension,
    contractId: null,
  });
  for (const item of generateShopModules(seed, node.id, 0, discount)) {
    if (state.scrap < item.price) continue;
    if (!wouldTakeModule(state, item.moduleId)) continue;
    if (!spend(state, item.price, "modules")) continue;
    takeModule(state, item.moduleId);
  }
  const items = generateShopStock(seed, node.id, 0, discount);
  const target = deckTargetSchool(handIds(state.deck));
  const rank = (defId: string): number => {
    const school = schoolOf(defId);
    if (school === target || school === "prismatic") return 0;
    if (school === "red" || school === "blue") return 1;
    return 2;
  };
  const sorted = [...items].sort((a, b) => {
    const r = rank(a.defId) - rank(b.defId);
    return r !== 0 ? r : ptsForDie(b.defId) - ptsForDie(a.defId);
  });
  for (const item of sorted) {
    if (state.scrap < item.price) continue;
    if (dieVerdict(state, item.defId).kind === "decline") continue;
    if (!spend(state, item.price, "dice")) continue;
    takeDie(state, item.defId);
  }
};

const UPGRADE_PRIORITY: readonly SlotId[] = [
  "weaponA",
  "weaponB",
  "spinal",
  "shields",
  "shieldsB",
  "reactor",
  "engines",
  "enginesB",
  "sensors",
  "repairBay",
];

export const upgradeSlotsFor = (shipId: ShipId): SlotId[] => {
  const slots = SHIP_BY_ID.get(shipId)?.slots ?? {};
  return UPGRADE_PRIORITY.filter((slotId) => slots[slotId] !== undefined);
};

export const repairToFull = (state: RunState): void => {
  const missing = state.hullMax - state.hull;
  const repairable = Math.min(missing, Math.floor(state.scrap / 2));
  if (repairable > 0 && spend(state, repairable * 2, "repair")) {
    state.hull = Math.min(state.hullMax, state.hull + repairable);
  }
};

export const buyUpgrades = (state: RunState, ascension = 0): void => {
  const slots = upgradeSlotsFor(state.shipId);
  for (const slotId of slots) {
    while (state.vouchers > 0) {
      const mk = state.mkLevels[slotId] ?? 1;
      if (mk >= mkTopFor(slotId, ascension)) break;
      state.vouchers -= 1;
      state.mkLevels = { ...state.mkLevels, [slotId]: (mk + 1) as 2 | 3 };
    }
  }
  for (const slotId of slots) {
    let mk = state.mkLevels[slotId] ?? 1;
    while (mk < mkTopFor(slotId, ascension)) {
      const target = (mk + 1) as 2 | 3;
      const cost = Math.max(1, mkUpgradeCost(target) - state.firstMkDiscount);
      if (state.scrap < cost || !spend(state, cost, "mk")) break;
      state.firstMkDiscount = 0;
      mk = target;
      state.mkLevels = { ...state.mkLevels, [slotId]: mk };
    }
  }
};

export const buyBay = (state: RunState, sector: number): void => {
  if (
    !bayPurchasable(
      state.shipId,
      computeRunMods(state.perks, state.chartPicks).moduleSlotDelta,
      state.baysPurchased,
    )
  ) {
    return;
  }
  if (state.modules.length < runBays(state)) return;
  const cost = bayPrice(sector);
  if (state.scrap < cost || !spend(state, cost, "bays")) return;
  state.baysPurchased += 1;
};

export const greedyShipyard = (
  state: RunState,
  repairFirst: boolean,
  sector: number,
  ascension = 0,
): void => {
  if (repairFirst) {
    repairToFull(state);
    buyUpgrades(state, ascension);
  } else {
    buyUpgrades(state, ascension);
    repairToFull(state);
  }
  repairToFull(state);
  forgeWeakest(state);
  buyBay(state, sector);
};

export const grantSimOfficer = (state: RunState, officerId: string): boolean => {
  if (state.officerLock) return false;
  if (state.officers.includes(officerId)) return false;
  if (state.officers.length >= CABIN_CAP) return false;
  state.officers.push(officerId);
  return true;
};

export const lethalHull = (state: RunState, target: number): number => {
  const veto = echoVetoHull(state.echo);
  const vetoes = veto > 0 && !state.echoUsed && state.hull > 0 && target <= 0;
  if (vetoes) state.echoUsed = true;
  return Math.max(0, Math.min(state.hullMax, vetoes ? veto : target));
};

export const applyEffectsToState = (
  state: RunState,
  effects: readonly EventEffect[],
  tideCap: number,
  loot?: RngStream,
  lethal = false,
): void => {
  for (const effect of effects) {
    if (effect.k === "scrap") {
      if (effect.n >= 0) gain(state, effect.n);
      else spend(state, Math.min(state.scrap, -effect.n), "events");
    } else if (effect.k === "hull") {
      state.hull = lethal
        ? lethalHull(state, state.hull + effect.n)
        : Math.max(1, Math.min(state.hullMax, state.hull + effect.n));
    } else if (effect.k === "hullMax") {
      shiftHullMax(state, effect.n);
    } else if (effect.k === "tide") {
      state.tide = Math.max(0, Math.min(tideCap, state.tide + effect.n));
    } else if (effect.k === "axis") {
      state.axis = Math.max(AXIS_MIN, Math.min(AXIS_MAX, state.axis + effect.n));
    } else if (effect.k === "flag") {
      state.flags[effect.key] = effect.value ?? true;
    } else if (effect.k === "loot" && loot !== undefined) {
      const defId =
        effect.die ??
        (effect.rarity === undefined
          ? rollDrop(loot, DROP_WEIGHTS.battle)
          : dieForRarity(loot, effect.rarity));
      takeDie(state, defId);
    } else if (effect.k === "swapLowestDie" && loot !== undefined) {
      const plan = swapLowestPlan(state.deck, loot);
      if (plan !== null) {
        state.deck.splice(plan.index, 1);
        state.deck.push({ defId: plan.replacement });
      }
    } else if (effect.k === "officer") {
      grantSimOfficer(state, effect.id);
    } else if (effect.k === "cargo") {
      state.pendingCargo = effect.id;
    } else if (effect.k === "shipRank") {
      gainSimShipRank(state, effect.n);
    } else if (effect.k === "battleMod") {
      state.battleMods.push(battleModOf(effect.mod, effect.n, effect.battles));
    } else if (effect.k === "nodeMod" && effect.mod === "endHeal") {
      state.battleEndHealRun += effect.n ?? 1;
    }
  }
};

export const SALVAGE_REVEAL_VALUE = 0;
export const SALVAGE_DISCOUNT_VALUE = 0;

const salvageValue = (state: RunState, face: SalvageFace): number =>
  face.effects.reduce((sum, effect) => {
    if (effect.k === "scrap") return sum + effect.n;
    if (effect.k === "hull") {
      return (
        sum +
        Math.min(effect.n, state.hullMax - state.hull) * EVENT_HULL_VALUE
      );
    }
    if (effect.k === "nodeMod") {
      return (
        sum +
        (effect.mod === "sectorReveal"
          ? SALVAGE_REVEAL_VALUE
          : SALVAGE_DISCOUNT_VALUE)
      );
    }
    return sum;
  }, 0);

export const runSalvage = (
  state: RunState,
  stream: RngStream,
  tideCap: number,
  forced = "",
): void => {
  const offer = drawSalvageOffer(stream);
  if (forced !== "") {
    const face = SALVAGE_BY_ID.get(forced);
    if (face === undefined) return;
    const before = state.scrap;
    applyEffectsToState(state, face.effects, tideCap);
    state.salvageScrap += state.scrap - before;
    state.salvagePicks[face.id] = (state.salvagePicks[face.id] ?? 0) + 1;
    return;
  }
  let best: SalvageFace | null = null;
  let bestValue = 0;
  for (const id of offer) {
    const face = SALVAGE_BY_ID.get(id);
    if (face === undefined) continue;
    const value = salvageValue(state, face);
    if (best === null || value > bestValue) {
      best = face;
      bestValue = value;
    }
  }
  if (best === null || bestValue <= 0) {
    state.salvageDeclines += 1;
    return;
  }
  const before = state.scrap;
  applyEffectsToState(state, best.effects, tideCap);
  state.salvageScrap += state.scrap - before;
  state.salvagePicks[best.id] = (state.salvagePicks[best.id] ?? 0) + 1;
};

export const applyNodeMotifs = (
  state: RunState,
  sector: number,
  node: MapNode,
  tideCap: number,
): void => {
  for (const motif of motifsOf(sector)) {
    if (motif.m === "cache" && node.cache === true) {
      applyEffectsToState(state, motif.gain, tideCap);
    }
    if (motif.m === "procession" && node.blessing !== undefined) {
      applyEffectsToState(
        state,
        node.blessing === "blessed" ? motif.blessed : motif.cursed,
        tideCap,
      );
    }
  }
};

export const applyEdgeMotifs = (
  state: RunState,
  sector: number,
  map: MapGraph,
  from: string,
  to: string,
  tideCap: number,
): void => {
  if (edgeMarkFor(map, from, to) !== "mine") return;
  for (const motif of motifsOf(sector)) {
    if (motif.m === "mineEdges") applyEffectsToState(state, motif.toll, tideCap);
  }
};

export const draftContext = (
  state: RunState,
  sector: number,
  nodeType?: NodeType,
): DraftContext => ({
  owned: ordinaryPerks(state.perks),
  banished: state.banished,
  sector,
  deckDefIds: handIds(state.deck),
  modules: state.modules,
  shipId: "wanderer",
  draftsSinceRare: state.draftsSinceRare,
  ...(nodeType === "miniboss" ? { floor: MINIBOSS_DRAFT_FLOOR } : {}),
});

const loadoutOf = (state: RunState): DraftLoadout => ({
  deckDefIds: handIds(state.deck),
  perks: state.perks,
  modules: state.modules,
});

const SHIP_PERK_PRIORITY: readonly string[] = [
  "shipBay",
  "shipHardpoint",
  "shipCapacitor",
  "shipDrones",
  "shipPrism",
  "shipBallast",
  "shipTurret",
  "shipPlates",
  "shipBlackBox",
  "shipLattice",
  "shipMagnet",
  "shipCoil",
  "shipCargoWeb",
  "shipOverdrive",
  "shipTargeting",
  "shipAfterburner",
];

const SIM_REDRAW_FROM = 6;

const bestShipPerk = (cards: readonly string[]): string | undefined =>
  [...cards].sort(
    (a, b) => SHIP_PERK_PRIORITY.indexOf(a) - SHIP_PERK_PRIORITY.indexOf(b),
  )[0];

const simDraftContext = (state: RunState): ShipDraftContext => ({
  shipId: state.shipId,
  mkLevels: state.mkLevels,
  ascension: state.rankAscension,
  disabledSlots: [],
});

const simShipDraft = (state: RunState, rank: number): string[] => {
  const ctx = simDraftContext(state);
  if (state.shipPerkOnly.length > 0) {
    return state.shipPerkOnly.filter(
      (id) => isShipPerk(id) && !state.perks.includes(id) && shipPerkAvailable(ctx, id),
    );
  }
  const size = shipDraftSize(state.masteryRank);
  const cards = rollShipDraft(ctx, state.perks, size, deriveSeed(state.rankSeed, `shipDraft:${String(rank)}:0`));
  const best = bestShipPerk(cards);
  const weak = best === undefined || SHIP_PERK_PRIORITY.indexOf(best) >= SIM_REDRAW_FROM;
  if (!weak || !shipDraftRerollAllowed(state.masteryRank)) return cards;
  const redrawn = rollShipDraft(
    ctx,
    [...state.perks, ...cards],
    size,
    deriveSeed(state.rankSeed, `shipDraft:${String(rank)}:1`),
  );
  return redrawn.length > 0 ? redrawn : cards;
};

export const gainSimShipRank = (state: RunState, n: number): void => {
  if (!state.shipRanksOn || n <= 0) return;
  const before = shipRankOf(state.shipRankXp);
  state.shipRankXp += n;
  const after = shipRankOf(state.shipRankXp);
  for (let rank = before + 1; rank <= after; rank += 1) {
    const pick = bestShipPerk(simShipDraft(state, rank));
    if (pick === undefined) continue;
    takePerk(state, pick);
    const slot = SHIP_PERK_MK[pick];
    if (slot !== undefined) {
      const mk = state.mkLevels[slot] ?? 1;
      if (mk < mkTopFor(slot, state.rankAscension)) {
        state.mkLevels = { ...state.mkLevels, [slot]: (mk + 1) as 2 | 3 };
      }
    }
  }
};

export const takePerk = (state: RunState, perkId: string): void => {
  state.perks.push(perkId);
  shiftHullMax(state, computePerkMods([perkId]).hullMaxDelta);
};

const noteDraftRarity = (state: RunState, choices: readonly string[]): void => {
  if (choices.length === 0) return;
  state.draftsSinceRare = choices.some(
    (id) => PERK_BY_ID.get(id)?.rarity === "rare",
  )
    ? 0
    : state.draftsSinceRare + 1;
};

export const runDraft = (
  state: RunState,
  sector: number,
  stream: RngStream,
  nodeType?: NodeType,
): void => {
  const offer = (): string[] => rollPerkChoices(stream, draftContext(state, sector, nodeType));
  let choices = offer();
  noteDraftRarity(state, choices);
  if (choices.length === 0) return;

  let verdict = decideDraft(
    choices,
    loadoutOf(state),
    {
      scrap: state.scrap,
      sector,
      banishLeft: state.banishUsed ? 0 : 1,
      rerollLeft: state.rerollUsed ? 0 : 1,
    },
    schoolOf,
  );

  if (verdict.reroll) {
    spend(state, verdict.spent, "draftReroll");
    state.rerollUsed = true;
    state.draftRerolls += 1;
    choices = offer();
    noteDraftRarity(state, choices);
    verdict = decideDraft(
      choices,
      loadoutOf(state),
      {
        scrap: state.scrap,
        sector,
        banishLeft: state.banishUsed ? 0 : 1,
        rerollLeft: 0,
      },
      schoolOf,
    );
  }

  if (verdict.banish !== undefined) {
    state.banished.push(verdict.banish);
    state.banishUsed = true;
  }
  if (verdict.skip) {
    state.draftSkips += 1;
    gain(state, verdict.gained);
    return;
  }
  if (verdict.pick !== undefined) takePerk(state, verdict.pick);
};

const EVENT_HULL_VALUE = 6;

const LOOT_VALUE = 30;

const deckRefs = (state: RunState): DeckRef[] =>
  state.deck.flatMap((die) =>
    DIE_BY_ID.has(die.defId) ? [deckRefFor(die)] : [],
  );

const hullValue = (state: RunState): number =>
  EVENT_HULL_VALUE * (state.hullMax / Math.max(1, state.hull));

export const CARGO_HULL_HORIZON = 5;

export const CARGO_TIER_COST = 12;

export const cargoValue = (
  state: RunState,
  def: CargoDef,
  scrapMult: number,
): number =>
  cargoPayout(def, scrapMult) -
  cargoHullPerNode(def) * CARGO_HULL_HORIZON * hullValue(state) -
  Object.keys(cargoSlotTierDelta(def)).length * CARGO_TIER_COST;

export const officerOfferValue = (
  state: RunState,
  officerId: string,
  sector: number,
): number =>
  state.officerLock ||
  state.officers.includes(officerId) ||
  state.officers.length >= CABIN_CAP
    ? 0
    : skipScrapFor(sector);

const cargoEventValue = (
  state: RunState,
  cargoId: string,
  sector: number,
): number => {
  const def = CARGO_BY_ID.get(cargoId);
  if (def === undefined) return 0;
  return Math.max(0, cargoValue(state, def, sectorDef(sector).scrapMult));
};

export const effectValue = (
  state: RunState,
  effect: EventEffect,
  sector: number,
): number => {
  if (effect.k === "scrap") return effect.n;
  if (effect.k === "hull") {
    return effect.n < 0
      ? effect.n * hullValue(state)
      : Math.min(effect.n, state.hullMax - state.hull) * EVENT_HULL_VALUE;
  }
  if (effect.k === "hullMax") return effect.n * EVENT_HULL_VALUE * 2;
  if (effect.k === "tide") return -effect.n * hullValue(state);
  if (effect.k === "loot") return LOOT_VALUE;
  if (effect.k === "officer") return officerOfferValue(state, effect.id, sector);
  if (effect.k === "cargo") return cargoEventValue(state, effect.id, sector);
  if (effect.k === "battleMod") {
    const mod = battleModOf(effect.mod, effect.n, effect.battles);
    const perFight =
      mod.kind === "enemyPlus"
        ? -actValue(DRONE_HULL, sector)
        : actValue(CHARGE_HULL, sector);
    return mod.value * mod.battlesLeft * perFight * hullValue(state);
  }
  if (effect.k === "nodeMod" && effect.mod === "endHeal") {
    return (effect.n ?? 1) * fightsLeft(sector, state.horizonSector) * EVENT_HULL_VALUE;
  }
  return 0;
};

export const followPaysDie = (follow: ForcedBattle): boolean =>
  follow.loot?.die !== undefined || follow.loot?.rarity !== undefined;

export const followValue = (
  state: RunState,
  follow: ForcedBattle | undefined,
  sector: number,
): number =>
  follow === undefined
    ? 0
    : (follow.scrap ?? 0) +
      (followPaysDie(follow) ? LOOT_VALUE : 0) +
      actValue(EVENT_FIGHT_SCRAP, sector) -
      actValue(EVENT_FIGHT_HULL, sector) * hullValue(state);

export const outcomesValue = (
  state: RunState,
  outcomes: readonly Outcome[],
  sector: number,
): number => {
  if (outcomes.length === 0) return 0;
  let weight = 0;
  let total = 0;
  for (const outcome of outcomes) {
    const w = outcome.weight ?? 1;
    weight += w;
    total +=
      w *
      (outcome.effects.reduce((sum, e) => sum + effectValue(state, e, sector), 0) +
        followValue(state, outcome.follow, sector));
  }
  return weight === 0 ? 0 : total / weight;
};

const optionValue = (
  state: RunState,
  option: EventOption,
  odds: number,
  sector: number,
): number =>
  option.check === undefined
    ? outcomesValue(state, option.outcomes ?? [], sector)
    : odds * outcomesValue(state, option.onPass ?? [], sector) +
      (1 - odds) * outcomesValue(state, option.onFail ?? [], sector);

const checkOddsFor = (state: RunState, option: EventOption): number =>
  option.check === undefined ? 1 : deckCheckOdds(deckRefs(state), option.check);

export const runEvent = (
  state: RunState,
  sector: number,
  kind: EventKind,
  seed: number,
  tideCap: number,
  offerableCargo: readonly string[] = [],
): ForcedBattle | null => {
  const stream = createStream(seed);
  const def: EventDef | null = pickEvent(
    ALL_EVENTS,
    {
      sector,
      axis: state.axis,
      flags: state.flags,
      seenEvents: state.seenEvents,
    },
    kind,
    stream,
  );
  if (def === null) return null;
  state.seenEvents.push(def.id);

  const ctx = {
    scrap: state.scrap,
    hull: state.hull,
    axis: state.axis,
    deck: deckRefs(state).map((d) => ({ school: d.school ?? "grey", tier: d.tier })),
    mkLevels: state.mkLevels,
    flags: state.flags,
    offerableCargo,
  };
  const legal = def.options.filter((option) => optionMet(option.requires, ctx));
  if (legal.length === 0) return null;

  let best = legal[0];
  let bestValue = Number.NEGATIVE_INFINITY;
  let bestOdds = 1;
  for (const option of legal) {
    const odds = checkOddsFor(state, option);
    const value = optionValue(state, option, odds, sector);
    if (value > bestValue) {
      bestValue = value;
      best = option;
      bestOdds = odds;
    }
  }
  if (best === undefined) return null;
  void bestOdds;

  let passed: boolean | null = null;
  if (best.check !== undefined) {
    const dice = topDiceForCheck(deckRefs(state), best.check.dice, best.check);
    const values = rollCheckDice(dice, createStream(deriveSeed(seed, "check")));
    passed = checkRollOutcome(values, best.check).success;
  }
  const outcome = selectOutcome(
    optionOutcomes(best, passed),
    createStream(deriveSeed(seed, "outcome")),
  );
  if (outcome === null) return null;

  const scrapBefore = state.scrap;
  const hullBefore = state.hull;
  applyEffectsToState(
    state,
    outcome.effects,
    tideCap,
    createStream(deriveSeed(seed, "loot")),
    true,
  );
  state.eventsResolved += 1;
  state.eventScrap += state.scrap - scrapBefore;
  state.eventHull += state.hull - hullBefore;
  return outcome.follow ?? null;
};

export const runAnomaly = (
  state: RunState,
  sector: number,
  node: MapNode,
  seed: number,
): void => {
  const puzzle = puzzleForNode(seed, node, state.solvedPuzzles, []);
  if (puzzle === null) {
    state.anomalyStreak += 1;
    state.interference = interferenceStacksForStreak(state.anomalyStreak);
    return;
  }
  const streakPressure =
    interferenceStacksForStreak(state.anomalyStreak + 1) *
    INTERFERENCE_SCRAP_VALUE;
  const outcome = resolvePuzzle(
    puzzle,
    state.scrap,
    streakPressure,
    createStream(deriveSeed(seed, `solve:${node.id}`)),
    createStream(deriveSeed(seed, `reward:${node.id}`)),
  );
  const tally = state.puzzleByTier[puzzle.tier];
  if (tally !== undefined && outcome.entered) {
    tally.entered += 1;
    tally.attempts += outcome.attempts;
    tally.paid += outcome.paid;
    if (outcome.solved) tally.solved += 1;
  }
  if (outcome.paid > 0) spend(state, outcome.paid, "puzzleStakes");
  if (outcome.solved) {
    state.solvedPuzzles.push(puzzle.id);
    state.anomalyStreak = 0;
    state.interference = 0;
    gain(state, outcome.scrap);
    if (outcome.dieDrop !== null) takeDie(state, outcome.dieDrop);
    return;
  }
  state.anomalyStreak += 1;
  state.interference = interferenceStacksForStreak(state.anomalyStreak);
  void sector;
};

export const tideCapFor = (sector: number, ascensionDelta = 0): number =>
  sectorDef(sector).tideCap + ascensionDelta;
