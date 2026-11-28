import type { DeckEntry } from "@/game/dice/tier";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { STARTER_DECK } from "../src/data/decks";
import { ALL_DICE } from "../src/data/dice";
import { PUZZLES, type PuzzleTier } from "../src/data/puzzles";
import { difficultyOf, TIER_BANDS } from "../src/game/puzzles/difficulty";
import { maxAttempts, TIER_STAKES } from "../src/game/puzzles/stakes";
import {
  ARCHETYPE_LEVEL,
  buildChartPicks,
  CHART_SCHOOLS,
  dualChart,
  halfBranchChart,
  hubHeavyChart,
  MID_COLLECTION_LEVEL,
  monoChart,
  nexusIds,
  nexusReachable,
  spreadChart,
} from "./simPolicy/chart";
import { CHART_NODE_BY_ID } from "../src/data/chart";
import { pointsSpent, pointsTotal } from "../src/game/chart/engine";
import type { School } from "../src/types/content";
import {
  deliveryReachOf,
  EXPECTED_DMG_PER_FIGHT,
  FIGHT_TYPES,
  fightsUntilRest,
  greedyNext,
  ridesWormhole,
  type RouteState,
} from "./simPolicy/map";
import {
  bypassTargetFor,
  isGentleRide,
  rollThrow,
  softLandThrow,
} from "../src/game/map/wormhole";
import {
  bypassLethal,
  bypassPctFor,
  disintegrationPctFor,
  holeTollFor,
  ridesStayGentle,
} from "../src/game/run/motifs";
import {
  applyEdgeMotifs,
  applyEffectsToState,
  applyNodeMotifs,
  createRunState,
  gainSimShipRank,
  emptyPuzzleTally,
  emptySinks,
  gain,
  greedyShipyard,
  greedyShop,
  maxMk,
  takeModule,
  wouldTakeModule,
  handIds,
  maxRealSchoolCount,
  runAnomaly,
  runDraft,
  runEvent,
  runSalvage,
  takeDie,
  type PuzzleTally,
  type RunState,
  type RunStateInit,
  type SimCargo,
} from "./simPolicy/state";
import { ENGRAVINGS } from "../src/data/engravings";
import {
  CARGO_BY_ID,
  CARGO_IDS,
  CARGO_PREFER_ROWS,
  cargoAxisShift,
  cargoChargeCapDelta,
  cargoHullPerNode,
  cargoPayout,
  cargoSlotTierDelta,
  type CargoDef,
} from "../src/data/cargo";
import { OFFICER_IDS, officerDef } from "../src/data/officers";
import {
  ECHO_NODE_IDS,
  echoIsBattleActive,
  echoNodeDef,
  echoSoftLands,
  echoStartCharge,
  echoToken,
  type EchoNodeId,
} from "../src/data/echo";
import { forwardReach, forwardStations } from "../src/game/map/reach";
import {
  actRampSteps,
  chartLikeWithLike,
  economyFailureLines,
  halfParityPp,
  ladderOutOfBand,
  type LadderReading,
} from "./simPolicy/verdict";
import { shipCargoHold } from "../src/game/run/hold";
import {
  DIRECT,
  FIRE_MODE_IDS,
  FIRE_MODE_SLOTS,
  fireModeAllowed,
  MODULE_FIRE_MODE,
  type FireModeId,
} from "../src/data/fireModes";
import {
  ENCOUNTER_DISCOUNT_PCT,
  FIRST_FIND_SHARDS,
  META_DIE_PRICE,
} from "../src/data/metaShop";
import { PLAYABLE_SHIPS, SHIP_BY_ID, type ShipId } from "../src/data/ships";
import { THEMES } from "../src/data/themes";
import { RESPEC_SHARD_COST } from "../src/game/chart/engine";
import { nudgeChargeCost } from "../src/game/battle/resolver";
import { computeMutatorMods } from "../src/data/mutators";
import {
  withoutWeather,
  withWeatherFor,
} from "../src/game/run/weather";
import { jumpsPerTideFor } from "../src/game/run/tide";
import { runHasTrait } from "../src/game/run/runMods";
import {
  bossFirstKillShards,
  levelFromTotalXp,
  MAX_LEVEL,
  runXp,
  shardBreakdown,
  totalXpForLevel,
} from "../src/game/xp";
import {
  ALL_ENEMIES,
  ENEMY_BY_ID,
  expandEncounterIds,
  isEncounterGroup,
} from "../src/data/enemies";
import {
  HAND_CAP,
  MINIBOSS_PACKAGE_SCRAP,
} from "../src/game/economy/prices";
import {
  computeNodeReward,
  dieForRarity,
  isDraftNode,
} from "../src/game/economy/rewards";
import { isSalvageNode } from "../src/game/run/salvage";
import { SALVAGE_FACES } from "../src/data/salvage";
import { SECTORS } from "../src/data/sectors";
import {
  bossNodeIdFor,
  generateSectorMap,
  START_NODE_ID,
} from "../src/game/map/generator";
import { nodeById, type MapGraph, type MapNode } from "../src/game/map/types";
import {
  depthFor,
  DRIFT_LOOP_HP_PCT,
  DRIFT_TIDE_CAP,
  SCORE_PER_DEPTH,
  SCORE_PER_KILL,
  sectorDepth,
} from "../src/game/run/modes";
import {
  applyEchoActive,
  applyOfficerActive,
  decidePlacements,
  forcedTargetId,
  decideReroll,
  echoLookUids,
  readyEcho,
  readyOfficers,
  rerollValue,
} from "../src/game/battle/policy";
import {
  advanceTurn,
  resolveEnemyPhase,
  resolvePlayerPhase,
} from "../src/game/battle/resolver";
import { masteryPerkIds } from "../src/data/perks/ship";
import { CLEAN_SECTOR_HULL_PCT, SHIP_RANK_GAIN } from "../src/data/shipRanks";
import { passiveTierFor, shipProfile, type PassiveTier } from "../src/game/battle/passives";
import {
  buildBattleSnapshot,
  canPlaceDie,
  createEnemyStream,
  MAX_ENEMIES,
} from "../src/game/battle/setup";
import { completedSetCount } from "../src/game/battle/resonance";
import { rerollAllowance } from "../src/game/battle/turn";
import { sectorDmgPct, sectorHpPct } from "../src/game/run/encounter";
import { computePerkMods } from "../src/game/run/perkMods";
import { computeRunMods, runChargeCap } from "../src/game/run/runMods";
import { slotTierDeltaFrom } from "../src/game/run/slotTier";
import {
  ascensionMods,
  ascensionScrapBonusPct,
  MAX_ASCENSION,
} from "../src/data/ascension";
import { ALL_PERKS } from "../src/data/perks";
import type { PerkPool } from "../src/data/perks/types";
import { PERK_DRAFT_SIZE } from "../src/game/run/perkDraft";
import { decideDraft } from "./simPolicy/draft";
import {
  consumeLaunchMods,
  healAfterWin,
  nodeEncounter,
  nodeFightTerms,
  openingCharge,
  settleFollowWin,
} from "./simPolicy/nodeFight";
import { emitNodeEnter } from "./simPolicy/runHooks";
import { schoolOf } from "./simPolicy/state";
import { rollModule } from "../src/game/economy/rewards";
import { shipHullMax } from "../src/game/battle/setup";
import type { MkLevels } from "../src/stores/runStore";
import {
  createStream,
  createStreams,
  deriveSeed,
  type RngStream,
} from "../src/services/rng";
import type { BattleSnapshot, SlotId } from "../src/types/battle";
import type { EventDef, EventOption, ForcedBattle } from "../src/types/events";
import { ALL_EVENTS } from "../src/data/events";
import { allOutcomes, pickEvent, type EventContext } from "../src/game/events/engine";
import {
  driftAllowed,
  sectorDriftDelta,
  DRIFT_RUN_CAP,
} from "../src/game/run/axis";

const TURN_CAP = 30;

interface BattleInit {
  shipId?: ShipId;
  hull?: number;
  hullMax?: number;
  runScrap?: number;
  tide?: number;
  interference?: number;
  mkLevels?: MkLevels;
  perks?: readonly string[];
  chartPicks?: readonly string[];
  modules?: readonly string[];
  mutators?: readonly string[];
  sectorHpPct?: number;
  sectorDmgPct?: number;
  enemyHpBonusPct?: number;
  eliteShield?: number;
  ascension?: number;
  inverted?: boolean;
  nodeStorm?: boolean;
  officers?: readonly string[];
  cargo?: readonly string[];
  echo?: EchoNodeId;
  killOrder?: readonly string[];
  passiveTier?: PassiveTier;
  blackBoxSpent?: boolean;
  reinforcements?: readonly string[];
  startCharge?: number;
  runCounters?: Readonly<Record<string, number>>;
}

type ModeTally = Partial<Record<FireModeId, number>>;

type ActiveTally = Record<string, number>;

interface BattleResult {
  win: boolean;
  timeout: boolean;
  turns: number;
  hullLeft: number;
  kills: number;
  dealt: number;
  taken: number;
  turnsPlayed: number;
  sensorTurns: number;
  engineTurns: number;
  modeArmed: ModeTally;
  modeOffered: ModeTally;
  activeFired: ActiveTally;
  activeReady: ActiveTally;
  scrap: number;
  stolen: number;
  blackBoxSpent: boolean;
  runCounters: Record<string, number>;
}

const bump = (tally: ModeTally, mode: FireModeId): void => {
  tally[mode] = (tally[mode] ?? 0) + 1;
};

const bumpActive = (tally: ActiveTally, id: string): void => {
  tally[id] = (tally[id] ?? 0) + 1;
};

const tallyFireModes = (
  snapshot: BattleSnapshot,
  armed: ModeTally,
  offered: ModeTally,
): void => {
  const alive = snapshot.enemies.filter((e) => e.hp > 0).length;
  for (const slotId of FIRE_MODE_SLOTS) {
    const slot = snapshot.slots[slotId];
    if (slot?.dieUid === undefined) continue;
    const legal = (slot.modes ?? []).filter((mode) =>
      fireModeAllowed(mode, alive),
    );
    if (legal.length < 2) continue;
    for (const mode of legal) bump(offered, mode);
    bump(armed, slot.mode ?? DIRECT.id);
  }
};

const getArg = (name: string, fallback: string): string => {
  const index = process.argv.indexOf(`--${name}`);
  const value = index >= 0 ? process.argv[index + 1] : undefined;
  return value ?? fallback;
};

const forcedId = <T extends string>(
  name: string,
  ids: readonly T[],
): T | undefined => ids.find((id) => id === getArg(name, ""));

const WEATHER_ENABLED = getArg("weather", "") === "on";

const SALVAGE_ENABLED = getArg("salvage", "") !== "off";

const CARGO_ENABLED = getArg("cargo", "") !== "off";

const MASTERY_ARG = Number(getArg("mastery", "0"));

const SHIP_RANKS_ARG = !process.argv.includes("--no-ranks");

const SHIP_PERK_ONLY_ARG: readonly string[] = getArg("ship-perks", "")
  .split(",")
  .filter((id) => id !== "");

const OFFICERS_ENABLED = getArg("officers", "") !== "off";

const OFFICER_FORCED: string | undefined = forcedId(
  "officer-force",
  OFFICER_IDS,
);

const ECHO_FORCED: EchoNodeId | undefined = forcedId(
  "echo-force",
  ECHO_NODE_IDS,
);

const runStateInit = (init: RunStateInit): RunStateInit => ({
  ...init,
  officers:
    init.officers ?? (OFFICER_FORCED === undefined ? [] : [OFFICER_FORCED]),
  officerLock:
    init.officerLock === true ||
    OFFICER_FORCED !== undefined ||
    !OFFICERS_ENABLED,
  echo: init.echo === undefined ? (ECHO_FORCED ?? null) : init.echo,
});

const KILL_ORDER: readonly string[] = getArg("kill-order", "")
  .split(",")
  .map((key) => key.trim())
  .filter((key) => key.length > 0);

const FIRE_FORCED: FireModeId | undefined = forcedId(
  "fire-force",
  FIRE_MODE_IDS,
);

const forceFireModes = (snapshot: BattleSnapshot): void => {
  if (FIRE_FORCED === undefined) return;
  const alive = snapshot.enemies.filter((e) => e.hp > 0).length;
  for (const slotId of FIRE_MODE_SLOTS) {
    const slot = snapshot.slots[slotId];
    if (slot?.dieUid === undefined) continue;
    const granted = slot.modes ?? [];
    slot.mode =
      granted.includes(FIRE_FORCED) && fireModeAllowed(FIRE_FORCED, alive)
        ? FIRE_FORCED
        : DIRECT.id;
  }
};

const simStamp = (startedAt: number): string =>
  new Date(startedAt).toISOString().replace(/[:.]/g, "-");

const writeSimCsvAs = (fileName: string, rows: readonly string[]): string => {
  const outDir = join(process.cwd(), "sim-out");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, fileName);
  writeFileSync(outPath, `${rows.join("\n")}\n`, "utf8");
  return outPath;
};

const writeSimCsv = (
  name: string,
  rows: readonly string[],
  startedAt: number,
): string => writeSimCsvAs(`${name}-${simStamp(startedAt)}.csv`, rows);

const applyPlacement = (
  snapshot: BattleSnapshot,
  uid: string,
  slotId: SlotId,
  mode?: FireModeId,
): void => {
  const die = snapshot.dice.find((d) => d.uid === uid);
  const slot = snapshot.slots[slotId];
  if (die === undefined || slot === undefined) return;
  die.state = "placed";
  die.slot = slotId;
  slot.dieUid = uid;
  if (mode !== undefined) slot.mode = mode;
};

const SURGE = 10;

const overflows = (snapshot: BattleSnapshot, uid: string): boolean => {
  const die = snapshot.dice.find((d) => d.uid === uid);
  if (die === undefined) return false;
  const mult = die.school === "black" || die.school === "prismatic" ? 1.5 : 1;
  return snapshot.charge + Math.floor(die.value * mult) > snapshot.chargeCap;
};

const spendCharge = (snapshot: BattleSnapshot, init: BattleInit): void => {
  const cost = nudgeChargeCost(
    computeRunMods(
      init.perks ?? [],
      init.chartPicks ?? [],
      init.modules ?? [],
      init.officers ?? [],
    ).nudgeCostDelta + computeMutatorMods(init.mutators ?? []).nudgeCostDelta,
    runHasTrait(
      init.perks ?? [],
      init.chartPicks ?? [],
      "coldLogic",
      init.modules ?? [],
    ),
  );
  if (snapshot.charge >= SURGE && snapshot.nextRollBonus === 0) {
    snapshot.charge -= SURGE;
    snapshot.nextRollBonus = 1;
  }
  const placed = snapshot.dice.filter(
    (d) => d.state === "placed" && d.slot !== undefined,
  );
  const weapons = placed.filter(
    (d) => d.slot === "weaponA" || d.slot === "weaponB" || d.slot === "spinal",
  );
  const targets = weapons.length > 0 ? weapons : placed;
  let guard = 0;
  while (snapshot.charge >= cost && targets.length > 0 && guard < 12) {
    const die = targets.reduce((best, d) => (d.value > best.value ? d : best));
    if (die.value >= die.tier) break;
    die.value += 1;
    snapshot.charge -= cost;
    guard += 1;
  }
};

const simulateBattle = (
  enemyIds: readonly string[],
  deck: readonly DeckEntry[],
  rootSeed: number,
  init: BattleInit = {},
): BattleResult => {
  const streams = createStreams(rootSeed);
  const enemyStream = createEnemyStream(streams);
  const mut = computeMutatorMods(init.mutators ?? []);
  const officers = init.officers ?? [];
  const holdDefs = (init.cargo ?? []).flatMap((id) => {
    const def = CARGO_BY_ID.get(id);
    return def === undefined ? [] : [def];
  });
  const tierDelta = slotTierDeltaFrom({
    chartPicks: init.chartPicks ?? [],
    perks: init.perks ?? [],
    mutators: init.mutators ?? [],
    cargoDefs: holdDefs,
  });
  const holdChargeCap = holdDefs.reduce(
    (sum, def) => sum + cargoChargeCapDelta(def),
    0,
  );
  let snapshot = buildBattleSnapshot(
    init.shipId ?? "wanderer",
    deck,
    enemyIds,
    streams,
    enemyStream,
    init.mkLevels ?? {},
    {
      tide: init.tide,
      interference: init.interference,
      passiveTier: init.passiveTier,
      blackBoxSpent: init.blackBoxSpent,
      perks: init.perks,
      chartPicks: init.chartPicks,
      mutators: init.mutators,
      modules: init.modules,
      hull: init.hull,
      hullMax: init.hullMax,
      runScrap: init.runScrap,
      ...(Object.keys(tierDelta).length === 0
        ? {}
        : { slotTierDelta: tierDelta }),
      chargeCap: Math.max(
        1,
        runChargeCap(
          init.perks ?? [],
          init.chartPicks ?? [],
          init.modules ?? [],
          officers,
        ) +
          mut.chargeCapDelta +
          holdChargeCap,
      ),
      sectorHpPct: init.sectorHpPct,
      sectorDmgPct: init.sectorDmgPct,
      enemyHpBonusPct: init.enemyHpBonusPct,
      eliteShield: init.eliteShield,
      ascension: init.ascension,
      inverted: init.inverted,
      nodeStorm: init.nodeStorm,
      reinforcements: init.reinforcements,
      runCounters: init.runCounters,
    },
  );
  const fightMods = computeRunMods(
    init.perks ?? [],
    init.chartPicks ?? [],
    init.modules ?? [],
    officers,
  );
  const singleCast = runHasTrait(
    init.perks ?? [],
    init.chartPicks ?? [],
    "singleCast",
    init.modules ?? [],
  );
  snapshot.charge = openingCharge(
    snapshot,
    (init.startCharge ?? 0) +
      fightMods.setCompleteCharge * completedSetCount(snapshot.resonance),
  );
  if (officers.length > 0) snapshot.officers = [...officers];
  snapshot.scrap +=
    fightMods.battleStartScrap +
    shipProfile(init.shipId ?? "wanderer", init.passiveTier).battleStartScrap;
  if (init.echo !== undefined) {
    snapshot.echo = init.echo;
    const opening = echoStartCharge(init.echo);
    if (opening > 0) {
      snapshot.charge = Math.max(
        0,
        Math.min(snapshot.chargeCap, snapshot.charge + opening),
      );
    }
  }
  let dealt = 0;
  let taken = 0;
  let turnsPlayed = 0;
  let sensorTurns = 0;
  let engineTurns = 0;
  const modeArmed: ModeTally = {};
  const modeOffered: ModeTally = {};
  const activeFired: ActiveTally = {};
  const activeReady: ActiveTally = {};
  const spent: string[] = [];

  for (let round = 0; round < TURN_CAP; round += 1) {
    const rerolls = rerollAllowance(
      fightMods.extraRerolls,
      snapshot.grants?.rerollUses ?? 0,
      singleCast,
    );
    for (let used = 0; used < rerolls; used += 1) {
      const rerollUids = decideReroll(snapshot);
      if (rerollUids.length === 0) break;
      snapshot.dice = snapshot.dice.map((d) =>
        rerollUids.includes(d.uid) && d.state === "tray"
          ? { ...d, value: rerollValue(d, snapshot, streams.dice) }
          : d,
      );
      for (const live of snapshot.enemies) {
        if (live.hp <= 0) continue;
        if (ENEMY_BY_ID.get(live.defId)?.feedsOnReroll !== true) continue;
        live.statuses = { ...live.statuses, charge: 1 };
      }
    }
    if (snapshot.echo !== undefined) {
      const ready = readyEcho(snapshot, spent);
      if (ready !== undefined) bumpActive(activeReady, echoToken(ready));
      const look = echoLookUids(snapshot, spent);
      if (look.length > 0 && ready !== undefined) {
        snapshot.dice = snapshot.dice.map((d) =>
          look.includes(d.uid) && d.state === "tray"
            ? {
                ...d,
                value: Math.max(d.value, rerollValue(d, snapshot, streams.dice)),
              }
            : d,
        );
        spent.push(echoToken(ready));
        bumpActive(activeFired, echoToken(ready));
      }
    }
    if (officers.length > 0) {
      for (const def of readyOfficers(snapshot, spent)) {
        bumpActive(activeReady, def.id);
      }
    }
    const order = init.killOrder ?? KILL_ORDER;
    const decision = decidePlacements(
      snapshot,
      spent,
      order.length === 0 ? undefined : forcedTargetId(snapshot, order),
    );
    if (decision.targetId !== null) snapshot.targetId = decision.targetId;
    for (const placement of decision.placements) {
      if (placement.slot === "reactor" && overflows(snapshot, placement.uid)) {
        continue;
      }
      if (canPlaceDie(snapshot, placement.uid, placement.slot)) {
        applyPlacement(
          snapshot,
          placement.uid,
          placement.slot,
          placement.mode,
        );
      }
    }
    if (decision.reserveUid !== undefined) {
      const die = snapshot.dice.find((d) => d.uid === decision.reserveUid);
      if (die?.state === "tray") die.state = "reserved";
    }
    if (decision.active !== undefined) {
      snapshot = applyOfficerActive(snapshot, decision.active);
      spent.push(decision.active);
      bumpActive(activeFired, decision.active);
    }
    if (decision.echo !== undefined) {
      snapshot = applyEchoActive(snapshot, decision.echo);
      spent.push(echoToken(decision.echo));
      bumpActive(activeFired, echoToken(decision.echo));
    }
    spendCharge(snapshot, init);

    turnsPlayed += 1;
    if (snapshot.slots.sensors?.dieUid !== undefined) sensorTurns += 1;
    if (snapshot.slots.engines?.dieUid !== undefined) engineTurns += 1;
    forceFireModes(snapshot);
    tallyFireModes(snapshot, modeArmed, modeOffered);

    const player = resolvePlayerPhase(snapshot, streams.dice);
    dealt += player.beats
      .filter((b) => b.kind === "damage")
      .reduce((sum, b) => sum + b.amount, 0);
    snapshot = player.next;
    if (snapshot.outcome !== undefined) break;

    const enemy = resolveEnemyPhase(snapshot, enemyStream, streams.defense);
    taken += enemy.beats.reduce(
      (sum, b) => sum + b.hullDamage + b.shieldDamage,
      0,
    );
    snapshot = enemy.next;
    if (snapshot.outcome !== undefined) break;

    snapshot = advanceTurn(snapshot, streams);
  }

  const timeout = snapshot.outcome === undefined;
  return {
    win: snapshot.outcome === "victory",
    blackBoxSpent: snapshot.blackBoxSpent === true,
    runCounters: { ...(snapshot.runCounters ?? {}) },
    timeout,
    turns: Math.min(snapshot.turn, TURN_CAP),
    hullLeft: snapshot.hull,
    kills: snapshot.enemies.filter((e) => e.hp <= 0).length,
    dealt,
    taken,
    turnsPlayed,
    sensorTurns,
    engineTurns,
    modeArmed,
    modeOffered,
    activeFired,
    activeReady,
    scrap: snapshot.scrap,
    stolen: snapshot.stolenScrap,
  };
};

const takeFightScrap = (state: RunState, res: BattleResult): void => {
  if (res.blackBoxSpent) state.blackBoxSpent = true;
  state.scrap = Math.max(0, state.scrap - res.stolen);
  state.nodeScrap.inFight = (state.nodeScrap.inFight ?? 0) + res.scrap;
  gain(state, res.scrap);
};

const decile = (sorted: readonly number[], q: number): number => {
  if (sorted.length === 0) return 0;
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(q * sorted.length) - 1),
  );
  return sorted[index] ?? 0;
};

const DECILES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

interface SectorResult {
  win: boolean;
  deathRow: number;
  nodes: number;
  fights: number;
  kills: number;
  scrapEarned: number;
  scrapSpent: number;
  scrapUnspent: number;
  hullMin: number;
  hullMedian: number;
  resonanceSet: boolean;
  mkReached: number;
  pockets: number;
}

const median = (values: readonly number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
    : (sorted[mid] ?? 0);
};

interface WalkOptions {
  sector: number;
  seed: number;
  ns: string;
  tideCap: number;
  scrapMult: number;
  ascension: number;
  enemyHpBonusPct: number;
  eliteShield: number;
  bossAsGate: boolean;
  stopRow: number;
  rollModules: boolean;
  guard: number;
  mutators?: readonly string[];
  noDraft?: boolean;
  wormholes?: WormholeTally;
  battleSalt?: number;
}

interface WalkResult {
  cleared: boolean;
  deathRow: number;
  rows: number;
  hullEntering: number[];
}

type HoleOutcome =
  | { kind: "moved"; node: MapNode }
  | { kind: "fatal" }
  | { kind: "stuck" };

const DISINTEGRATION_FACES = 100;

interface SoftLanding {
  node: MapNode;
  rows: number;
}

const softLandingFor = (
  map: MapGraph,
  byId: ReadonlyMap<string, MapNode>,
  from: string,
  hole: string,
  visited: readonly string[],
): SoftLanding | undefined => {
  const roll = softLandThrow(map, from, hole, visited);
  const node = roll.landing === null ? undefined : byId.get(roll.landing);
  return node === undefined ? undefined : { node, rows: roll.rows };
};

const resolveWormhole = (
  state: RunState,
  sector: number,
  map: MapGraph,
  byId: ReadonlyMap<string, MapNode>,
  from: string,
  hole: MapNode,
  visited: readonly string[],
  route: RouteState,
  stream: RngStream,
  tally: WormholeTally,
  tideCap: number,
  ascension: number,
): HoleOutcome => {
  const rides = tally.rides;
  const toll = holeTollFor(sector, state.hullMax, ascension);
  const lethal = bypassLethal(state.hull, toll);
  if (lethal || ridesWormhole(route, bypassPctFor(sector, ascension))) {
    if (echoSoftLands(state.echo) && !state.echoUsed) {
      const gentle = softLandingFor(map, byId, from, hole.id, visited);
      if (gentle !== undefined) {
        state.echoUsed = true;
        tally.rides += 1;
        tally.softLandings += 1;
        tally.rowsMoved += Math.abs(gentle.rows);
        return { kind: "moved", node: gentle.node };
      }
    }
    const roll = rollThrow(
      { map, from, hole: hole.id, visited, rides },
      stream,
    );
    const pct = disintegrationPctFor(sector, ascension);
    if (
      pct > 0 &&
      (!isGentleRide(rides) || !ridesStayGentle(ascension)) &&
      stream.int(1, DISINTEGRATION_FACES) <= pct
    ) {
      tally.disintegrations += 1;
      return { kind: "fatal" };
    }
    const landing = roll.landing === null ? undefined : byId.get(roll.landing);
    if (landing !== undefined) {
      tally.rides += 1;
      tally.rowsMoved += Math.abs(roll.rows);
      if (roll.fallback !== "none") tally.fallbacks += 1;
      return { kind: "moved", node: landing };
    }
  }
  const target = bypassTargetFor(map, from, hole.id, visited);
  const node = target === null ? undefined : byId.get(target);
  if (node === undefined) return { kind: "stuck" };
  if (lethal) return { kind: "stuck" };
  if (toll > 0) {
    applyEffectsToState(state, [{ k: "hull", n: -toll }], tideCap);
    tally.tollPaid += toll;
  }
  tally.bypasses += 1;
  return { kind: "moved", node };
};

const mergeActiveTally = (state: RunState, res: BattleResult): void => {
  for (const [id, n] of Object.entries(res.activeFired)) {
    state.activeFired[id] = (state.activeFired[id] ?? 0) + n;
  }
  for (const [id, n] of Object.entries(res.activeReady)) {
    state.activeReady[id] = (state.activeReady[id] ?? 0) + n;
  }
};

const fightPrefix = (prefix: string, salt: number | undefined): string =>
  salt === undefined || salt === 0 ? prefix : `${prefix}~${String(salt)}`;

const nsKey = (ns: string, prefix: string, id: string): string =>
  ns === "" ? `${prefix}:${id}` : `${prefix}:${ns}:${id}`;

export interface WormholeTally {
  rides: number;
  bypasses: number;
  fallbacks: number;
  rowsMoved: number;
  tollPaid: number;
  disintegrations: number;
  softLandings: number;
}

export const emptyWormholeTally = (): WormholeTally => ({
  rides: 0,
  bypasses: 0,
  fallbacks: 0,
  rowsMoved: 0,
  tollPaid: 0,
  disintegrations: 0,
  softLandings: 0,
});

const WEATHER_FORCED = getArg("weather-force", "");
const SALVAGE_FORCED = getArg("salvage-force", "");
const CARGO_FORCED = getArg("cargo-force", "");

interface CargoSite {
  map: MapGraph;
  position: string;
  visited: readonly string[];
  scrapMult: number;
  tideCap: number;
}

const cargoTargetIds = (state: RunState): string[] =>
  state.cargo.map((held) => held.nodeId);

const takenCargoIds = (state: RunState): string[] =>
  state.cargo.map((held) => held.defId);

const openStations = (site: CargoSite, taken: readonly string[]) =>
  forwardStations(site.map, site.position, site.visited).filter(
    (step) => !taken.includes(step.node.id),
  );

const pickCargoTarget = (
  site: CargoSite,
  taken: readonly string[],
): string | null => {
  const open = openStations(site, taken);
  const pool = open.length > 0 ? open : forwardStations(site.map, site.position, site.visited);
  const preferred = pool.find(
    (step) =>
      step.rows >= CARGO_PREFER_ROWS[0] && step.rows <= CARGO_PREFER_ROWS[1],
  );
  return (preferred ?? pool[0])?.node.id ?? null;
};

const simDrawbackLands = (def: CargoDef, shipId: ShipId): boolean => {
  const ship = SHIP_BY_ID.get(shipId);
  return Object.keys(cargoSlotTierDelta(def)).every(
    (slot) => ship?.slots[slot as SlotId] !== undefined,
  );
};

const takeSimCargo = (
  state: RunState,
  site: CargoSite,
  cargoId: string,
): void => {
  if (!CARGO_ENABLED) return;
  if (state.cargo.length >= shipCargoHold(state.shipId)) return;
  const def = CARGO_BY_ID.get(cargoId);
  if (def === undefined || takenCargoIds(state).includes(def.id)) return;
  if (!simDrawbackLands(def, state.shipId)) return;
  const target = pickCargoTarget(site, cargoTargetIds(state));
  if (target === null) return;
  state.cargo.push({ defId: def.id, nodeId: target });
  state.cargoTaken += 1;
  applyEffectsToState(
    state,
    [{ k: "axis", n: cargoAxisShift(def) }],
    site.tideCap,
  );
};

const reanchorSimCargo = (state: RunState, site: CargoSite): void => {
  if (state.cargo.length === 0) return;
  const reach = forwardReach(site.map, site.position, site.visited);
  const kept: SimCargo[] = [];
  for (const entry of state.cargo) {
    if (entry.nodeId === site.position || reach.has(entry.nodeId)) {
      kept.push(entry);
      continue;
    }
    const target = pickCargoTarget(
      site,
      kept.map((held) => held.nodeId),
    );
    if (target === null) {
      state.cargoLapsed += 1;
      continue;
    }
    kept.push({ ...entry, nodeId: target });
  }
  state.cargo = kept;
};

const deliverSimCargo = (state: RunState, site: CargoSite): void => {
  if (state.cargo.length === 0) return;
  const kept: SimCargo[] = [];
  for (const entry of state.cargo) {
    const def = CARGO_BY_ID.get(entry.defId);
    if (entry.nodeId !== site.position || def === undefined) {
      kept.push(entry);
      continue;
    }
    const paid = cargoPayout(def, site.scrapMult);
    gain(state, paid);
    state.cargoScrap += paid;
    state.cargoDelivered += 1;
  }
  state.cargo = kept;
};

const payCargoToll = (state: RunState, tideCap: number): void => {
  const cost = state.cargo.reduce((sum, held) => {
    const def = CARGO_BY_ID.get(held.defId);
    return sum + (def === undefined ? 0 : cargoHullPerNode(def));
  }, 0);
  if (cost <= 0) return;
  applyEffectsToState(state, [{ k: "hull", n: -cost }], tideCap);
};

const lapseSimCargo = (state: RunState): void => {
  state.cargoLapsed += state.cargo.length;
  state.cargo = [];
};

const sectorMutators = (state: RunState, opts: WalkOptions): string[] => {
  const carried = withoutWeather(opts.mutators ?? state.mutators);
  if (!WEATHER_ENABLED) return carried;
  if (WEATHER_FORCED !== "") {
    return opts.sector < 2 ? carried : [...carried, WEATHER_FORCED];
  }
  return withWeatherFor(carried, opts.seed, opts.sector, opts.sector);
};

const walkSector = (state: RunState, opts: WalkOptions): WalkResult => {
  const { seed, sector, ns } = opts;
  state.mutators = sectorMutators(state, opts);
  const mut = computeMutatorMods(state.mutators);
  const streams =
    ns === "" ? createStreams(seed) : createStreams(deriveSeed(seed, `map:${ns}`));
  const map: MapGraph = generateSectorMap(streams.map, sector, {
    bossAsGate: opts.bossAsGate,
    noShops: mut.noShops,
  });
  const bossId = bossNodeIdFor(sector);
  const byId = nodeById(map);
  const hullEntering: number[] = [];
  const visited: string[] = [START_NODE_ID];
  const chaosStream = createStream(deriveSeed(seed, `chaos:${ns}:${String(sector)}`));
  const tally = opts.wormholes ?? emptyWormholeTally();
  let position = START_NODE_ID;
  let posRow = 0;

  let deliveryReach: ReadonlySet<string> | undefined;
  const refreshDelivery = (): void => {
    const entry = state.cargo[0];
    deliveryReach =
      entry === undefined
        ? undefined
        : deliveryReachOf(map, entry.nodeId, visited);
  };

  const route = (): RouteState => ({
    hullPct: (state.hull / Math.max(1, state.hullMax)) * 100,
    anomalyStreak: state.anomalyStreak,
    scrap: state.scrap,
    wormholeRides: tally.rides,
    gentleSafe: ridesStayGentle(opts.ascension),
    ...(deliveryReach === undefined ? {} : { deliveryReach }),
  });

  const site = (): CargoSite => ({
    map,
    position,
    visited,
    scrapMult: opts.scrapMult,
    tideCap: opts.tideCap,
  });

  const offerableCargo = (): string[] => {
    if (!CARGO_ENABLED) return [];
    if (state.cargo.length >= shipCargoHold(state.shipId)) return [];
    if (forwardStations(map, position, visited).length === 0) return [];
    const held = takenCargoIds(state);
    return CARGO_IDS.filter((id) => {
      const def = CARGO_BY_ID.get(id);
      return (
        def !== undefined &&
        !held.includes(id) &&
        simDrawbackLands(def, state.shipId)
      );
    });
  };

  const stop = (cleared: boolean, deathRow: number): WalkResult => {
    lapseSimCargo(state);
    return { cleared, deathRow, rows: posRow, hullEntering };
  };

  const fightFollow = (follow: ForcedBattle, node: MapNode, prefix: string): boolean => {
    const res = simulateBattle(
      [...follow.enemyIds],
      state.deck,
      deriveSeed(seed, nsKey(ns, fightPrefix(prefix, opts.battleSalt), node.id)),
      {
        shipId: state.shipId,
        hull: state.hull,
        hullMax: state.hullMax,
        runScrap: state.scrap,
        tide: state.tide,
        interference: state.interference,
        mkLevels: state.mkLevels,
        perks: state.perks,
        passiveTier: passiveTierFor(state.masteryRank),
        blackBoxSpent: state.blackBoxSpent,
        chartPicks: state.chartPicks,
        modules: state.modules,
        officers: state.officers,
        cargo: takenCargoIds(state),
        ...(state.echo === null ? {} : { echo: state.echo }),
        ...nodeFightTerms({
          sector,
          node,
          mutators: state.mutators,
          enemyHpBonusPct: opts.enemyHpBonusPct,
          eliteShield: opts.eliteShield,
          ascension: opts.ascension,
        }),
        ...consumeLaunchMods(state, follow.enemyIds),
        runCounters: state.counters,
      },
    );
    state.counters = res.runCounters;
    state.hull = res.hullLeft;
    mergeActiveTally(state, res);
    state.takenBySector[sector] = (state.takenBySector[sector] ?? 0) + res.taken;
    state.fightsBySector[sector] = (state.fightsBySector[sector] ?? 0) + 1;
    state.kills += res.kills;
    if (!res.win) return false;
    takeFightScrap(state, res);
    state.fights += 1;
    if (follow.scrap !== undefined) gain(state, follow.scrap);
    healAfterWin(state);
    settleFollowWin(
      state,
      follow,
      createStream(deriveSeed(seed, nsKey(ns, `${prefix}Loot`, node.id))),
      mut.lootRarityStep,
    );
    return true;
  };

  for (let guard = 0; guard < opts.guard; guard += 1) {
    if (position === bossId) break;
    const step = greedyNext(map, byId, position, posRow, route());
    if (step === undefined) break;
    let next = step;
    if (step.hole === true) {
      const resolved = resolveWormhole(
        state,
        sector,
        map,
        byId,
        position,
        step,
        visited,
        route(),
        chaosStream,
        tally,
        opts.tideCap,
        opts.ascension,
      );
      if (resolved.kind === "fatal") return stop(false, step.row);
      if (resolved.kind === "stuck") break;
      next = resolved.node;
    } else {
      applyEdgeMotifs(state, sector, map, position, next.id, opts.tideCap);
    }
    position = next.id;
    posRow = next.row;
    visited.push(next.id);
    if (next.pocket === true) state.pockets += 1;
    if (CARGO_ENABLED && state.cargo.length > 0) {
      deliverSimCargo(state, site());
      reanchorSimCargo(state, site());
      payCargoToll(state, opts.tideCap);
      refreshDelivery();
    }
    applyNodeMotifs(state, sector, next, opts.tideCap);
    state.jumpsSinceTide += 1;
    if (state.jumpsSinceTide >= jumpsPerTideFor(state.mutators)) {
      state.tide = Math.min(opts.tideCap, state.tide + 1);
      state.jumpsSinceTide = 0;
    }
    emitNodeEnter(state, next, sector);

    const type = next.type;
    if (FIGHT_TYPES.has(type)) {
      hullEntering.push(state.hull);
      const encStream = createStream(deriveSeed(seed, nsKey(ns, "enc", next.id)));
      const enemyIds = nodeEncounter(state, type, encStream, sector, seed);
      const res = simulateBattle(
        enemyIds,
        state.deck,
        deriveSeed(seed, nsKey(ns, fightPrefix("node", opts.battleSalt), next.id)),
        {
          shipId: state.shipId,
          hull: state.hull,
          hullMax: state.hullMax,
          runScrap: state.scrap,
          tide: state.tide,
          interference: state.interference,
          mkLevels: state.mkLevels,
          perks: state.perks,
          passiveTier: passiveTierFor(state.masteryRank),
          blackBoxSpent: state.blackBoxSpent,
          chartPicks: state.chartPicks,
          modules: state.modules,
          officers: state.officers,
          cargo: takenCargoIds(state),
          ...(state.echo === null ? {} : { echo: state.echo }),
          ...nodeFightTerms({
            sector,
            node: next,
            mutators: state.mutators,
            enemyHpBonusPct: opts.enemyHpBonusPct,
            eliteShield: opts.eliteShield,
            ascension: opts.ascension,
          }),
          ...consumeLaunchMods(state, enemyIds),
          runCounters: state.counters,
        },
      );
      state.counters = res.runCounters;
      state.hull = res.hullLeft;
      mergeActiveTally(state, res);
      state.takenBySector[sector] = (state.takenBySector[sector] ?? 0) + res.taken;
      state.fightsBySector[sector] = (state.fightsBySector[sector] ?? 0) + 1;
      state.kills += res.kills;
      if (!res.win) return stop(false, next.row);
      takeFightScrap(state, res);
      state.nodes += 1;
      state.fights += 1;
      const loot = createStream(deriveSeed(seed, nsKey(ns, "loot", next.id)));
      const reward = computeNodeReward(
        type,
        loot,
        mut.lootRarityStep,
        next.pocket === true,
        opts.scrapMult,
      );
      const mods = computeRunMods(
        state.perks,
        state.chartPicks,
        state.modules,
        state.officers,
      );
      const nodeIncome = Math.round(
        reward.scrap *
          opts.scrapMult *
          (1 +
            (mods.scrapMultPct +
              mut.scrapMultPct +
              ascensionScrapBonusPct(opts.ascension)) /
              100),
      );
      gain(state, nodeIncome);
      state.nodeScrap[type] = (state.nodeScrap[type] ?? 0) + nodeIncome;
      healAfterWin(state);
      if (type === "miniboss") {
        const packageScrap = loot.int(
          MINIBOSS_PACKAGE_SCRAP[0],
          MINIBOSS_PACKAGE_SCRAP[1],
        );
        gain(state, packageScrap);
        state.nodeScrap.package = (state.nodeScrap.package ?? 0) + packageScrap;
        const dieChoice = dieForRarity(loot, "rare", mut.lootRarityStep);
        const moduleChoice = rollModule(loot, state.modules, "uncommon");
        if (opts.rollModules && wouldTakeModule(state, moduleChoice)) {
          takeModule(state, moduleChoice);
        } else {
          takeDie(state, dieChoice);
        }
        state.vouchers += 1;
      } else {
        if (reward.dieDrop !== null) takeDie(state, reward.dieDrop);
        if (opts.rollModules && type === "elite") {
          takeModule(state, rollModule(loot, state.modules, "common"));
        }
      }
      if (isSalvageNode(type) && SALVAGE_ENABLED) {
        runSalvage(
          state,
          createStream(deriveSeed(seed, nsKey(ns, "salvage", next.id))),
          opts.tideCap,
          SALVAGE_FORCED,
        );
      }
      if (isDraftNode(type) && opts.noDraft !== true) {
        runDraft(state, sector, loot, type);
      }
      const cleanBoss =
        type === "boss" && state.hull * 100 >= state.hullMax * CLEAN_SECTOR_HULL_PCT;
      if (type === "elite" || type === "miniboss" || type === "boss") {
        gainSimShipRank(state, SHIP_RANK_GAIN[type]);
      }
      if (type === "boss") {
        if (cleanBoss) gainSimShipRank(state, SHIP_RANK_GAIN.cleanSector);
        return stop(true, -1);
      }
      if (opts.stopRow > 0 && posRow >= opts.stopRow) {
        if (state.hull * 100 >= state.hullMax * CLEAN_SECTOR_HULL_PCT) {
          gainSimShipRank(state, SHIP_RANK_GAIN.cleanSector);
        }
        return stop(true, -1);
      }
    } else if (type === "anomaly") {
      runAnomaly(state, sector, next, deriveSeed(seed, `anomaly:${ns}`));
      state.nodes += 1;
    } else if (type === "beacon") {
      const beaconFollow = runEvent(
        state,
        sector,
        "beacon",
        deriveSeed(seed, nsKey(ns, "beaconEvent", next.id)),
        opts.tideCap,
        offerableCargo(),
      );
      if (state.hull <= 0) return stop(false, next.row);
      if (beaconFollow !== null && !fightFollow(beaconFollow, next, "beaconFight")) {
        return stop(false, next.row);
      }
      if (opts.noDraft !== true) {
        runDraft(
          state,
          sector,
          createStream(deriveSeed(seed, nsKey(ns, "beacon", next.id))),
        );
      }
      state.nodes += 1;
    } else if (type === "event") {
      const follow = runEvent(
        state,
        sector,
        "event",
        deriveSeed(seed, nsKey(ns, "event", next.id)),
        opts.tideCap,
        offerableCargo(),
      );
      if (state.hull <= 0) return stop(false, next.row);
      if (follow !== null && !fightFollow(follow, next, "eventFight")) {
        return stop(false, next.row);
      }
      state.nodes += 1;
    } else if (type === "shop") {
      greedyShop(
        state,
        ns === "" ? seed : deriveSeed(seed, `shop:${ns}`),
        next,
        opts.ascension,
      );
      state.nodes += 1;
    } else if (type === "shipyard") {
      const forecast =
        fightsUntilRest(map, byId, next.id, next.row, route()) *
        EXPECTED_DMG_PER_FIGHT;
      greedyShipyard(state, forecast > state.hull * 0.6, sector, opts.ascension);
      state.nodes += 1;
    } else {
      state.nodes += 1;
    }
    if (CARGO_ENABLED) {
      const pending = state.pendingCargo;
      state.pendingCargo = null;
      if (pending !== null) takeSimCargo(state, site(), pending);
      else if (CARGO_FORCED !== "") takeSimCargo(state, site(), CARGO_FORCED);
      refreshDelivery();
    }
  }
  return stop(position === bossId, -1);
};

const sectorResultOf = (
  state: RunState,
  walk: WalkResult,
): SectorResult => ({
  win: walk.cleared,
  deathRow: walk.deathRow,
  nodes: state.nodes,
  fights: state.fights,
  kills: state.kills,
  scrapEarned: state.scrapEarned,
  scrapSpent: state.scrapSpent,
  scrapUnspent: state.scrap,
  hullMin:
    walk.hullEntering.length > 0 ? Math.min(...walk.hullEntering) : state.hull,
  hullMedian: median(
    walk.hullEntering.length > 0 ? walk.hullEntering : [state.hull],
  ),
  resonanceSet: maxRealSchoolCount(handIds(state.deck)) >= 4,
  mkReached: maxMk(state.mkLevels),
  pockets: state.pockets,
});

const runSector = (seed: number): SectorResult => {
  const state = createRunState(
    runStateInit({
      hull: 30,
      hullMax: 30,
      deck: STARTER_DECK,
      shipRanksOn: SHIP_RANKS_ARG,
      rankSeed: seed,
      horizonSector: 1,
    }),
  );
  const walk = walkSector(state, {
    sector: 1,
    seed,
    ns: "",
    tideCap: 3,
    scrapMult: 1,
    ascension: 0,
    enemyHpBonusPct: 0,
    eliteShield: 0,
    bossAsGate: false,
    stopRow: 0,
    rollModules: false,
    guard: 64,
  });
  return sectorResultOf(state, walk);
};

interface DriftResult {
  depth: number;
  sectors: number;
  kills: number;
  scrapEarned: number;
  score: number;
  deathSector: number;
}

const driftSector = (
  state: RunState,
  seed: number,
  sectorIndex: number,
): { cleared: boolean; rows: number } => {
  const sector = Math.min(SECTORS.length, sectorIndex);
  const walk = walkSector(state, {
    sector,
    seed,
    ns: String(sectorIndex),
    tideCap: DRIFT_TIDE_CAP,
    scrapMult: SECTORS.find((s2) => s2.id === sector)?.scrapMult ?? 1,
    ascension: 0,
    enemyHpBonusPct:
      DRIFT_LOOP_HP_PCT * Math.max(0, sectorIndex - SECTORS.length),
    eliteShield: 0,
    bossAsGate: true,
    stopRow: sectorDepth(sectorIndex),
    rollModules: false,
    guard: 64,
  });
  return { cleared: walk.cleared, rows: walk.rows };
};

const DRIFT_MID_DECK: readonly string[] = [
  "red-d6",
  "red-d6",
  "ember",
  "slug",
  "cinder",
  "fused-emberforge",
  "blue-d6",
  "bulwark",
  "black-d6",
];

const DRIFT_MID_MK: MkLevels = {
  weaponA: 3,
  weaponB: 2,
  shields: 3,
  reactor: 2,
};

const runDrift = (seed: number, mid: boolean): DriftResult => {
  const state = createRunState(
    runStateInit({
      hull: 30,
      hullMax: 30,
      deck: mid ? DRIFT_MID_DECK : STARTER_DECK,
      mkLevels: mid ? { ...DRIFT_MID_MK } : {},
      shipRanksOn: SHIP_RANKS_ARG,
      rankSeed: seed,
    }),
  );

  let sectorIndex = 1;
  let depth = 0;
  for (; sectorIndex <= 40; sectorIndex += 1) {
    const { cleared, rows } = driftSector(state, seed, sectorIndex);
    depth = depthFor(sectorIndex, rows);
    if (!cleared) break;
    state.tide = Math.max(0, state.tide - 1);
    state.jumpsSinceTide = 0;
  }

  return {
    depth,
    sectors: Math.max(1, Math.min(sectorIndex, 40)),
    kills: state.kills,
    scrapEarned: state.scrapEarned,
    score: depth * SCORE_PER_DEPTH + state.kills * SCORE_PER_KILL + state.scrapEarned,
    deathSector: Math.min(sectorIndex, 40),
  };
};

const driftModeMain = (runs: number, seed: number, startedAt: number): void => {
  const deckName = getArg("deck", "starter");
  if (deckName !== "starter" && deckName !== "mid") {
    console.error(`sim: drift --deck must be "starter" or "mid"`);
    process.exit(1);
  }
  const mid = deckName === "mid";
  const results: DriftResult[] = [];
  for (let i = 0; i < runs; i += 1) {
    results.push(runDrift(deriveSeed(seed, `drift-${String(i)}`), mid));
  }
  const scores = results.map((r) => r.score).sort((a, b) => a - b);
  const depths = results.map((r) => r.depth).sort((a, b) => a - b);
  const avg = (f: (r: DriftResult) => number): number =>
    results.reduce((s, r) => s + f(r), 0) / Math.max(1, results.length);

  console.log(
    `sim drift (${deckName}): avgDepth ${avg((r) => r.depth).toFixed(1)} · avgScore ${avg((r) => r.score).toFixed(0)} · avgKills ${avg((r) => r.kills).toFixed(1)} · avgScrap ${avg((r) => r.scrapEarned).toFixed(0)} · avgSectors ${avg((r) => r.sectors).toFixed(2)}`,
  );
  console.log(
    `  score deciles: ${DECILES.map((q) => `P${String(Math.round(q * 100))}=${String(decile(scores, q))}`).join(" ")}`,
  );
  console.log(
    `  depth deciles: ${DECILES.map((q) => `P${String(Math.round(q * 100))}=${String(decile(depths, q))}`).join(" ")}`,
  );

  const sectorHist = new Map<number, number>();
  for (const r of results) {
    sectorHist.set(r.deathSector, (sectorHist.get(r.deathSector) ?? 0) + 1);
  }
  console.log(
    `  death sector histogram: ${[...sectorHist.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([s, n]) => `s${String(s)}:${String(n)}`)
      .join(" ")}`,
  );

  const rows = [
    "runs,seed,deck,avgDepth,avgScore,avgKills,avgScrapEarned,avgSectors," +
      DECILES.map((q) => `scoreP${String(Math.round(q * 100))}`).join(",") +
      "," +
      DECILES.map((q) => `depthP${String(Math.round(q * 100))}`).join(","),
    [
      String(results.length),
      String(seed),
      deckName,
      avg((r) => r.depth).toFixed(2),
      avg((r) => r.score).toFixed(1),
      avg((r) => r.kills).toFixed(2),
      avg((r) => r.scrapEarned).toFixed(1),
      avg((r) => r.sectors).toFixed(2),
      ...DECILES.map((q) => String(decile(scores, q))),
      ...DECILES.map((q) => String(decile(depths, q))),
    ].join(","),
    "",
    "death_sector,count",
    ...[...sectorHist.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([s, n]) => `${String(s)},${String(n)}`),
  ];

  const outPath = writeSimCsv(`drift-${deckName}`, rows, startedAt);
  console.log(
    `sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms (${String(runs)} drift runs, seed ${String(seed)})`,
  );
};

const runModeMain = (runs: number, seed: number, startedAt: number): void => {
  const results: SectorResult[] = [];
  for (let i = 0; i < runs; i += 1) {
    results.push(runSector(deriveSeed(seed, `run-${String(i)}`)));
  }
  const summarize = (rs: readonly SectorResult[]) => {
    const n = Math.max(1, rs.length);
    const wins = rs.filter((r) => r.win);
    const deaths = rs.filter((r) => !r.win);
    const avg = (f: (r: SectorResult) => number, set = rs): number =>
      set.length > 0 ? set.reduce((s, r) => s + f(r), 0) / set.length : 0;
    return {
      runs: rs.length,
      winrate: wins.length / n,
      avgDeathRow: avg((r) => r.deathRow, deaths),
      avgNodes: avg((r) => r.nodes),
      avgKills: avg((r) => r.kills),
      avgEarned: avg((r) => r.scrapEarned),
      avgSpent: avg((r) => r.scrapSpent),
      avgUnspentDeath: avg((r) => r.scrapUnspent, deaths),
      avgHullMin: avg((r) => r.hullMin),
      avgHullMedian: avg((r) => r.hullMedian),
      avgMk: avg((r) => r.mkReached),
    };
  };

  const all = summarize(results);
  const resTrue = results.filter((r) => r.resonanceSet);
  const resFalse = results.filter((r) => !r.resonanceSet);
  const sT = summarize(resTrue);
  const sF = summarize(resFalse);

  const deathHist = new Map<number, number>();
  for (const r of results) {
    if (!r.win) deathHist.set(r.deathRow, (deathHist.get(r.deathRow) ?? 0) + 1);
  }
  const histRows = Math.max(...SECTORS.map((sd) => sd.shape.bossRow)) + 1;
  const histLine = Array.from({ length: histRows }, (_, row) => row)
    .filter((row) => (deathHist.get(row) ?? 0) > 0)
    .map((row) => `r${String(row)}:${String(deathHist.get(row) ?? 0)}`)
    .join(" ");

  console.log(
    `sim run: winrate ${(all.winrate * 100).toFixed(1)}% · avgDeathRow ${all.avgDeathRow.toFixed(1)} · avgNodes ${all.avgNodes.toFixed(1)} · hull(min/med) ${all.avgHullMin.toFixed(1)}/${all.avgHullMedian.toFixed(1)} · mk ${all.avgMk.toFixed(2)} · scrap +${all.avgEarned.toFixed(0)}/-${all.avgSpent.toFixed(0)} (unspent@death ${all.avgUnspentDeath.toFixed(0)})`,
  );
  console.log(
    `  resonanceSet=true: ${(sT.winrate * 100).toFixed(1)}% (${String(sT.runs)}) · false: ${(sF.winrate * 100).toFixed(1)}% (${String(sF.runs)})`,
  );
  console.log(`  death_row histogram: ${histLine}`);

  const header = [
    "bucket",
    "runs",
    "seed",
    "winrate",
    "avgDeathRow",
    "avgNodes",
    "avgKills",
    "avgScrapEarned",
    "avgScrapSpent",
    "avgScrapUnspentAtDeath",
    "avgHullMin",
    "avgHullMedian",
    "avgMkReached",
  ].join(",");
  const toRow = (bucket: string, s: ReturnType<typeof summarize>): string =>
    [
      bucket,
      String(s.runs),
      String(seed),
      s.winrate.toFixed(3),
      s.avgDeathRow.toFixed(2),
      s.avgNodes.toFixed(2),
      s.avgKills.toFixed(2),
      s.avgEarned.toFixed(1),
      s.avgSpent.toFixed(1),
      s.avgUnspentDeath.toFixed(1),
      s.avgHullMin.toFixed(1),
      s.avgHullMedian.toFixed(1),
      s.avgMk.toFixed(2),
    ].join(",");

  const histCsv = ["", "death_row,count"]
    .concat(
      Array.from({ length: histRows }, (_, row) => row)
        .filter((row) => (deathHist.get(row) ?? 0) > 0)
        .map((row) => `${String(row)},${String(deathHist.get(row) ?? 0)}`),
    )
    .join("\n");

  const csv = [
    header,
    toRow("all", all),
    toRow("resonance_true", sT),
    toRow("resonance_false", sF),
  ].join("\n");

  const outPath = writeSimCsv("run", [csv, histCsv], startedAt);
  console.log(
    `sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms (${String(runs)} sector runs, seed ${String(seed)})`,
  );
};

const battleModeMain = (
  runs: number,
  seed: number,
  startedAt: number,
): void => {
  const enemyArg = getArg("enemy", "raider");
  const deckName = getArg("deck", "starter");
  if (deckName !== "starter") {
    console.error(`sim: unknown deck "${deckName}" (only "starter" exists)`);
    process.exit(1);
  }
  const deck = STARTER_DECK;

  const encounters = enemyArg
    .split(";")
    .map((entry) => entry.split(",").map((id) => id.trim()).filter(Boolean))
    .filter((ids) => ids.length > 0);
  for (const ids of encounters) {
    for (const id of ids) {
      if (!ENEMY_BY_ID.has(id) && !isEncounterGroup(id)) {
        console.error(`sim: unknown enemy or group "${id}"`);
        process.exit(1);
      }
    }
    const expanded = expandEncounterIds(ids);
    if (expanded.length > MAX_ENEMIES) {
      console.warn(
        `sim: encounter "${ids.join(",")}" expands to ${String(expanded.length)} enemies; only the first ${String(MAX_ENEMIES)} fight (rest ignored)`,
      );
    }
  }

  const header = [
    "enemies",
    "runs",
    "seed",
    "deck",
    "winrate",
    "timeouts",
    "avgTurns",
    "avgHullLeftWins",
    ...DECILES.map((q) => `dealtP${String(Math.round(q * 100))}`),
    ...DECILES.map((q) => `takenP${String(Math.round(q * 100))}`),
  ].join(",");
  const rows: string[] = [header];

  for (const enemyIds of encounters) {
    const key = enemyIds.join("+");
    const results: BattleResult[] = [];
    for (let i = 0; i < runs; i += 1) {
      results.push(
        simulateBattle(
          enemyIds,
          deck,
          deriveSeed(seed, `${key}:run-${String(i)}`),
        ),
      );
    }
    const wins = results.filter((r) => r.win);
    const winrate = wins.length / results.length;
    const timeouts = results.filter((r) => r.timeout).length;
    const avgTurns =
      results.reduce((sum, r) => sum + r.turns, 0) / results.length;
    const avgHullLeftWins =
      wins.length > 0
        ? wins.reduce((sum, r) => sum + r.hullLeft, 0) / wins.length
        : 0;
    const dealtSorted = results.map((r) => r.dealt).sort((a, b) => a - b);
    const takenSorted = results.map((r) => r.taken).sort((a, b) => a - b);
    rows.push(
      [
        key,
        String(results.length),
        String(seed),
        deckName,
        winrate.toFixed(3),
        String(timeouts),
        avgTurns.toFixed(2),
        avgHullLeftWins.toFixed(2),
        ...DECILES.map((q) => String(decile(dealtSorted, q))),
        ...DECILES.map((q) => String(decile(takenSorted, q))),
      ].join(","),
    );
    const turnsPlayed = results.reduce((sum, r) => sum + r.turnsPlayed, 0);
    const sensorShare =
      turnsPlayed === 0
        ? 0
        : results.reduce((sum, r) => sum + r.sensorTurns, 0) / turnsPlayed;
    const engineShare =
      turnsPlayed === 0
        ? 0
        : results.reduce((sum, r) => sum + r.engineTurns, 0) / turnsPlayed;
    console.log(
      `sim: ${key} — winrate ${(winrate * 100).toFixed(1)}% · avgTurns ${avgTurns.toFixed(1)} · avgHullLeft(wins) ${avgHullLeftWins.toFixed(1)} · timeouts ${String(timeouts)}`,
    );
    console.log(
      `sim: ${key} — slot use: sensors ${(sensorShare * 100).toFixed(0)}% · engines ${(engineShare * 100).toFixed(0)}% of played turns`,
    );
  }

  const outPath = writeSimCsvAs(`${simStamp(startedAt)}.csv`, rows);
  console.log(
    `sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms (${String(runs)} runs × ${String(encounters.length)} config(s), seed ${String(seed)})`,
  );
};

interface GateProfile {
  sector: number;
  deck: readonly string[];
  mkLevels: MkLevels;
  hull: number;
  tide: number;
  scrap: number;
}

const GATE_PROFILES: readonly GateProfile[] = [
  {
    sector: 1,
    deck: ["red-d6", "red-d6", "ember", "blue-d6", "grey-d4", "green-d4"],
    mkLevels: {},
    hull: 26,
    tide: 2,
    scrap: 45,
  },
  {
    sector: 2,
    deck: ["red-d6", "red-d6", "ember", "slug", "blue-d6", "bulwark", "grey-d4"],
    mkLevels: { weaponA: 2 },
    hull: 27,
    tide: 2,
    scrap: 45,
  },
  {
    sector: 3,
    deck: [
      "red-d6", "red-d6", "ember", "slug", "cinder",
      "blue-d6", "bulwark", "grey-d4",
    ],
    mkLevels: { weaponA: 2, shields: 2 },
    hull: 28,
    tide: 3,
    scrap: 45,
  },
  {
    sector: 4,
    deck: [
      "red-d6", "red-d6", "ember", "slug", "cinder", "fused-emberforge",
      "blue-d6", "bulwark", "black-d6",
    ],
    mkLevels: { weaponA: 3, shields: 2, reactor: 2 },
    hull: 29,
    tide: 3,
    scrap: 45,
  },
  {
    sector: 5,
    deck: [
      "red-d6", "red-d6", "ember", "slug", "cinder", "fused-emberforge",
      "blue-d6", "bulwark", "black-d6",
    ],
    mkLevels: { weaponA: 3, weaponB: 2, shields: 3, reactor: 2 },
    hull: 30,
    tide: 3,
    scrap: 45,
  },
];

const gateModeMain = (runs: number, seed: number, startedAt: number): void => {
  const kind = getArg("gate", "boss");
  const rows: string[] = [
    "sector,target,runs,seed,winrate,timeouts,avgTurns,avgHullLeftWins",
  ];
  for (const profile of GATE_PROFILES) {
    const def = SECTORS.find((s) => s.id === profile.sector);
    if (def === undefined) continue;
    const targets =
      kind === "miniboss" ? [...def.minibossPool] : [...def.bossPool];
    for (const target of targets) {
      const results: BattleResult[] = [];
      for (let i = 0; i < runs; i += 1) {
        results.push(
          simulateBattle(
            [target],
            profile.deck,
            deriveSeed(seed, `${target}:run-${String(i)}`),
            {
              hull: profile.hull,
              hullMax: profile.hull,
              runScrap: profile.scrap,
              tide: profile.tide,
              mkLevels: profile.mkLevels,
              sectorHpPct: sectorHpPct({ sector: profile.sector }),
              sectorDmgPct: sectorDmgPct({ sector: profile.sector }),
            },
          ),
        );
      }
      const wins = results.filter((r) => r.win);
      const winrate = wins.length / results.length;
      const timeouts = results.filter((r) => r.timeout).length;
      const avgTurns =
        results.reduce((sum, r) => sum + r.turns, 0) / results.length;
      const avgHull =
        wins.length > 0
          ? wins.reduce((sum, r) => sum + r.hullLeft, 0) / wins.length
          : 0;
      rows.push(
        [
          String(profile.sector),
          target,
          String(results.length),
          String(seed),
          winrate.toFixed(3),
          String(timeouts),
          avgTurns.toFixed(2),
          avgHull.toFixed(2),
        ].join(","),
      );
      console.log(
        `sim gate: S${String(profile.sector)} ${target} — winrate ${(winrate * 100).toFixed(1)}% · avgTurns ${avgTurns.toFixed(1)} · avgHullLeft(wins) ${avgHull.toFixed(1)} · timeouts ${String(timeouts)}`,
      );
    }
  }
  const outPath = writeSimCsv(`gate-${kind}`, rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
};

interface Archetype {
  name: string;
  deck: readonly string[];
  mkLevels: MkLevels;
  modules: readonly string[];
}

const ARCHETYPES: readonly Archetype[] = [
  {
    name: "red-burn",
    deck: [
      "red-d6", "red-d6", "ember", "cinder", "slug",
      "fused-emberforge", "magma", "flare", "blue-d6",
    ],
    mkLevels: { weaponA: 3, weaponB: 2, shields: 2, reactor: 2 },
    modules: ["siegeMount", "emberInjector"],
  },
  {
    name: "blue-wall",
    deck: [
      "blue-d6", "frostplate", "bulwark", "aegis",
      "red-d6", "red-d6", "ember", "slug", "fused-emberforge",
    ],
    mkLevels: { weaponA: 3, shields: 3, engines: 2, reactor: 2 },
    modules: ["ablativeWeave", "dampingCoil"],
  },
  {
    name: "black-edge",
    deck: [
      "black-d6", "ashen", "pitch", "eclipse", "voidmaw",
      "red-d6", "ember", "slug", "fused-emberforge",
    ],
    mkLevels: { weaponA: 3, weaponB: 2, shields: 2, reactor: 3 },
    modules: ["blackLedger", "heatsink"],
  },
];

const MID_COLLECTION_PICKS: readonly string[] = buildChartPicks(
  MID_COLLECTION_LEVEL,
);

interface SweepOptions {
  sector: number;
  ascension: number;
  archetype: Archetype;
  shipId?: ShipId;
  forcedPerk?: string;
  noDraft?: boolean;
  perks?: readonly string[];
  chartPicks?: readonly string[];
  deck?: readonly string[];
  deckExtra?: readonly string[];
  mkLevels?: MkLevels;
  officers?: readonly string[];
  officerLock?: boolean;
  echo?: EchoNodeId | null;
}

const startingHullMax = (
  shipId: ShipId,
  ascension: number,
  chartPicks: readonly string[],
  masteryRank = 0,
): number => {
  const chartMods = computeRunMods(masteryPerkIds(shipId, masteryRank), chartPicks);
  return Math.max(
    1,
    Math.round(
      shipHullMax(shipId) *
        (1 + (ascensionMods(ascension).hullPct + chartMods.hullMaxPct) / 100),
    ) + chartMods.hullMaxDelta,
  );
};

const sweepState = (opts: SweepOptions): RunState => {
  const shipId = opts.shipId ?? "wanderer";
  const carried =
    opts.forcedPerk !== undefined ? [opts.forcedPerk] : [...(opts.perks ?? [])];
  const hullMax =
    startingHullMax(shipId, opts.ascension, opts.chartPicks ?? []) +
    computePerkMods(carried).hullMaxDelta;
  return createRunState(
    runStateInit({
      shipId,
      hull: hullMax,
      hullMax,
      deck: [...(opts.deck ?? opts.archetype.deck), ...(opts.deckExtra ?? [])].slice(
        0,
        HAND_CAP,
      ),
      mkLevels: { ...opts.archetype.mkLevels, ...(opts.mkLevels ?? {}) },
      perks: carried,
      shipRanksOn: SHIP_RANKS_ARG,
      rankAscension: opts.ascension,
      modules: [...opts.archetype.modules],
      chartPicks: [...(opts.chartPicks ?? [])],
      ...(opts.officers === undefined ? {} : { officers: opts.officers }),
      officerLock: opts.officerLock === true,
      ...(opts.echo === undefined ? {} : { echo: opts.echo }),
      horizonSector: opts.sector,
    }),
  );
};

const sweepWalkOptions = (opts: SweepOptions): WalkOptions => {
  const aMods = ascensionMods(opts.ascension);
  return {
    sector: opts.sector,
    seed: 0,
    ns: "",
    tideCap:
      (SECTORS.find((sd) => sd.id === opts.sector)?.tideCap ?? 3) +
      aMods.tideCapDelta,
    scrapMult: SECTORS.find((sd) => sd.id === opts.sector)?.scrapMult ?? 1,
    ascension: opts.ascension,
    enemyHpBonusPct: aMods.enemyHpPct,
    eliteShield: aMods.eliteShield,
    bossAsGate: false,
    stopRow: 0,
    rollModules: true,
    guard: 64,
    noDraft: opts.noDraft === true,
  };
};

const runSweepSectorWithState = (
  seed: number,
  opts: SweepOptions,
): { result: SectorResult; state: RunState } => {
  const state = sweepState(opts);
  state.rankSeed = seed;
  const walk = walkSector(state, { ...sweepWalkOptions(opts), seed });
  return { result: sectorResultOf(state, walk), state };
};

const runSweepSector = (seed: number, opts: SweepOptions): SectorResult =>
  runSweepSectorWithState(seed, opts).result;

const SWEEP_ASCENSIONS: readonly number[] = [0, 3, 6];

const LADDER_GAP_PP = 18;

const LADDER_LAST_CHECKED_ACT = 5;

const LADDER_DECKS: readonly Archetype[] = ARCHETYPES.filter(
  (a) => a.name !== "black-edge",
);

const ladderWinrate = (
  sector: number,
  runs: number,
  seed: number,
  build: Pick<SweepOptions, "chartPicks">,
): number => {
  const results: SectorResult[] = [];
  for (const archetype of LADDER_DECKS) {
    for (let i = 0; i < runs; i += 1) {
      results.push(
        runSweepSector(
          deriveSeed(
            seed,
            `sweep:${String(sector)}:${archetype.name}:${String(i)}`,
          ),
          { sector, ascension: 0, archetype, ...build },
        ),
      );
    }
  }
  return results.filter((r) => r.win).length / Math.max(1, results.length);
};

const sweepModeMain = (runs: number, seed: number, startedAt: number): void => {
  const rows: string[] = [
    "sector,ascension,deck,runs,winrate,avgNodes,avgKills,avgScrapEarned,avgScrapSpent,avgHullMedian,avgMk,avgPockets",
  ];
  console.log(
    `sim sweep: ${String(SECTORS.length)} sectors x ${String(SWEEP_ASCENSIONS.length)} ascensions x ${String(ARCHETYPES.length)} decks x ${String(runs)} runs`,
  );
  const coldLadder = new Map<number, number[]>();
  for (const sector of SECTORS.map((def) => def.id)) {
    for (const ascension of SWEEP_ASCENSIONS) {
      for (const archetype of ARCHETYPES) {
        const results: SectorResult[] = [];
        for (let i = 0; i < runs; i += 1) {
          results.push(
            runSweepSector(
              deriveSeed(
                seed,
                `sweep:${String(sector)}:${archetype.name}:${String(i)}`,
              ),
              { sector, ascension, archetype },
            ),
          );
        }
        const n = Math.max(1, results.length);
        const avg = (f: (r: SectorResult) => number): number =>
          results.reduce((sum, r) => sum + f(r), 0) / n;
        const winrate = results.filter((r) => r.win).length / n;
        if (ascension === 0 && archetype.name !== "black-edge") {
          const cell = coldLadder.get(sector) ?? [];
          cell.push(winrate);
          coldLadder.set(sector, cell);
        }
        rows.push(
          [
            String(sector),
            `A${String(ascension)}`,
            archetype.name,
            String(results.length),
            winrate.toFixed(3),
            avg((r) => r.nodes).toFixed(2),
            avg((r) => r.kills).toFixed(2),
            avg((r) => r.scrapEarned).toFixed(1),
            avg((r) => r.scrapSpent).toFixed(1),
            avg((r) => r.hullMedian).toFixed(1),
            avg((r) => r.mkReached).toFixed(2),
            avg((r) => r.pockets).toFixed(2),
          ].join(","),
        );
        console.log(
          `  S${String(sector)} A${String(ascension)} ${archetype.name.padEnd(10)} winrate ${(winrate * 100).toFixed(1)}% · scrap +${avg((r) => r.scrapEarned).toFixed(0)}/-${avg((r) => r.scrapSpent).toFixed(0)} · hull ${avg((r) => r.hullMedian).toFixed(1)} · pockets ${avg((r) => r.pockets).toFixed(2)}`,
        );
      }
    }
  }
  console.log(
    "\nsim sweep: intrinsic difficulty ladder (A0, red+blue, mid-collection chart picks)",
  );
  console.log(
    `  the gaps over S1-S${String(LADDER_LAST_CHECKED_ACT)} are a diagnostic: the act ramp is asserted on the campaign's conditional clears (--mode campaign); the cold column is printed and never checked.`,
  );
  rows.push("");
  rows.push("sector,coldWinrate,midWinrate,gapToPreviousPp,verdict");
  let cliffs = 0;
  let rises = 0;
  let previous: number | null = null;
  for (const sector of SECTORS.map((def) => def.id)) {
    const cold = coldLadder.get(sector) ?? [];
    const coldMean =
      cold.reduce((sum, v) => sum + v, 0) / Math.max(1, cold.length);
    const mean = ladderWinrate(sector, runs, seed, {
      chartPicks: MID_COLLECTION_PICKS,
    });
    const checked = sector <= LADDER_LAST_CHECKED_ACT;
    const gap = previous === null ? 0 : (mean - previous) * 100;
    const cliff = checked && previous !== null && Math.abs(gap) > LADDER_GAP_PP;
    const rise = checked && previous !== null && gap > 0;
    if (cliff) cliffs += 1;
    if (rise) rises += 1;
    console.log(
      `  S${String(sector)} ${(mean * 100).toFixed(1).padStart(6)}% (cold ${(coldMean * 100).toFixed(1)}%)${previous === null ? "" : `  gap ${gap >= 0 ? "+" : ""}${gap.toFixed(1)}pp${cliff ? " CLIFF" : ""}${rise ? " EASIER THAN THE ACT BEFORE" : ""}${checked ? "" : " exempt"}`}`,
    );
    rows.push(
      `${String(sector)},${coldMean.toFixed(3)},${mean.toFixed(3)},${gap.toFixed(1)},${cliff ? "CLIFF" : rise ? "RISE" : checked ? "ok" : "exempt"}`,
    );
    if (checked) previous = mean;
  }
  console.log(
    `  ${String(cliffs)} gap(s) over ${String(LADDER_GAP_PP)}pp | ${String(rises)} act(s) easier than the one before (diagnostic, not asserted)`,
  );

  const outPath = writeSimCsv("sweep", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
};

interface LadderCell {
  label: string;
  winrate: number;
  avgNodes: number;
  avgFights: number;
  avgKills: number;
  hullMedian: number;
  resonancePct: number;
  deathRows: Map<number, number>;
  deathsAtGate: number;
  deathsAtBoss: number;
}

const ladderCell = (
  label: string,
  runs: number,
  seed: number,
  sector: number,
  build: Pick<SweepOptions, "perks" | "chartPicks" | "deck">,
): LadderCell => {
  const shape = SECTORS.find((def) => def.id === sector)?.shape;
  const results: SectorResult[] = [];
  for (const archetype of LADDER_DECKS) {
    for (let i = 0; i < runs; i += 1) {
      results.push(
        runSweepSector(
          deriveSeed(
            seed,
            `sweep:${String(sector)}:${archetype.name}:${String(i)}`,
          ),
          { sector, ascension: 0, archetype, ...build },
        ),
      );
    }
  }
  const n = Math.max(1, results.length);
  const avg = (f: (r: SectorResult) => number): number =>
    results.reduce((sum, r) => sum + f(r), 0) / n;
  const deathRows = new Map<number, number>();
  let deathsAtGate = 0;
  let deathsAtBoss = 0;
  for (const r of results) {
    if (r.win || r.deathRow < 0) continue;
    deathRows.set(r.deathRow, (deathRows.get(r.deathRow) ?? 0) + 1);
    if (r.deathRow === shape?.gateRow) deathsAtGate += 1;
    if (r.deathRow === shape?.bossRow) deathsAtBoss += 1;
  }
  return {
    label,
    winrate: results.filter((r) => r.win).length / n,
    avgNodes: avg((r) => r.nodes),
    avgFights: avg((r) => r.fights),
    avgKills: avg((r) => r.kills),
    hullMedian: avg((r) => r.hullMedian),
    resonancePct: (results.filter((r) => r.resonanceSet).length / n) * 100,
    deathRows,
    deathsAtGate,
    deathsAtBoss,
  };
};

const printLadderCell = (
  cell: LadderCell,
  target: number | null,
  diagnostic = false,
): void => {
  const hist = [...cell.deathRows.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([row, count]) => `r${String(row)}:${String(count)}`)
    .join(" ");
  const delta = target === null ? 0 : cell.winrate * 100 - target;
  const out = target !== null && Math.abs(delta) > LADDER_BAND_PP;
  const verdict = diagnostic ? " diagnostic" : out ? " OUT OF BAND" : " ok";
  console.log(
    `    ${cell.label.padEnd(22)} winrate ${(cell.winrate * 100).toFixed(1).padStart(5)}%${target === null ? " · unchecked" : ` · target ${target.toFixed(0).padStart(3)} (${delta >= 0 ? "+" : ""}${delta.toFixed(1)}pp)${verdict}`}`,
  );
  console.log(
    `      nodes ${cell.avgNodes.toFixed(1)} · fights ${cell.avgFights.toFixed(1)} · kills ${cell.avgKills.toFixed(1)} · hull(med) ${cell.hullMedian.toFixed(1)} · set ${cell.resonancePct.toFixed(0)}% · deaths gate ${String(cell.deathsAtGate)} · boss ${String(cell.deathsAtBoss)} · ${hist === "" ? "none" : hist}`,
  );
};

const LADDER_PERK_POOLS: readonly PerkPool[] = [
  "red",
  "blue",
  "green",
  "yellow",
  "black",
  "grey",
];

const LADDER_PERK_SAMPLE: readonly string[] = LADDER_PERK_POOLS.map(
  (pool) =>
    ALL_PERKS.find((perk) => perk.pool === pool && perk.rarity === "common")
      ?.id ?? "",
).filter((id) => id !== "");

interface LadderBand {
  sector: number;
  mid: number;
  perks: number;
}

const LADDER_BANDS: readonly LadderBand[] = [
  { sector: 1, mid: 99, perks: 99 },
  { sector: 2, mid: 74, perks: 79 },
  { sector: 3, mid: 35, perks: 40 },
  { sector: 4, mid: 9, perks: 11 },
  { sector: 5, mid: 1, perks: 1 },
  { sector: 6, mid: 89, perks: 90 },
];

const LADDER_BAND_PP = 5;

const LADDER_DIAGNOSTIC_ACTS: readonly number[] = [4, 5];

const MATTERS_GAP_PP: readonly [number, number] = [12, 20];

const COLD_GAP_MIN_PP = 25;

const MATTERS_FIRST_ACT = 3;

const NAKED_CHART_LEVEL = 50;

const NAKED_CHART_PICKS: readonly string[] = buildChartPicks(NAKED_CHART_LEVEL);

interface MattersRead {
  sector: number;
  cold: number;
  full: number;
  nakedChart: number;
  nakedDeck: number;
}

const printMatters = (reads: readonly MattersRead[], rows: string[]): void => {
  console.log(
    `  meta and deck matter (S${String(MATTERS_FIRST_ACT)}+): naked-chart and naked-deck ${String(MATTERS_GAP_PP[0])}-${String(MATTERS_GAP_PP[1])}pp under full-power, full-power at least ${String(COLD_GAP_MIN_PP)}pp over cold; every column here flies a fresh ship, so the gaps are a printed diagnostic (DESIGN 16, H13)`,
  );
  rows.push("");
  rows.push("sector,fullMinusNakedChartPp,fullMinusNakedDeckPp,fullMinusColdPp,verdict");
  for (const read of reads) {
    const chartGap = (read.full - read.nakedChart) * 100;
    const deckGap = (read.full - read.nakedDeck) * 100;
    const coldGap = (read.full - read.cold) * 100;
    const inGap = (gap: number): boolean =>
      gap >= MATTERS_GAP_PP[0] && gap <= MATTERS_GAP_PP[1];
    const laterAct = read.sector >= MATTERS_FIRST_ACT;
    const inBand = inGap(chartGap) && inGap(deckGap) && coldGap >= COLD_GAP_MIN_PP;
    const verdict = laterAct ? (inBand ? "in band" : "outside the band") : "unchecked";
    console.log(
      `    S${String(read.sector)} deck matters ${chartGap.toFixed(1)}pp · meta matters ${deckGap.toFixed(1)}pp · over cold ${coldGap.toFixed(1)}pp · ${verdict} (diagnostic)`,
    );
    rows.push(
      `${String(read.sector)},${chartGap.toFixed(1)},${deckGap.toFixed(1)},${coldGap.toFixed(1)},${laterAct ? (inBand ? "diagnostic-in" : "diagnostic-out") : "unchecked"}`,
    );
  }
};

const ladderModeMain = (runs: number, seed: number, startedAt: number): void => {
  const only = Number(getArg("sector", "0"));
  const matters = process.argv.includes("--matters");
  const mattersReads: MattersRead[] = [];
  console.log(
    `sim ladder: the difficulty contract — A0, red+blue, ${String(runs)} runs per deck per act`,
  );
  console.log(
    `  the two equipped columns carry the bands (±${String(LADDER_BAND_PP)}pp); the cold column is printed diagnostics, and so are the equipped cells of ${LADDER_DIAGNOSTIC_ACTS.map((act) => `S${String(act)}`).join(" and ")} (a fresh ship there is nearly blind to a harder act; the campaign reads them).`,
  );
  console.log(
    "  each act is measured three ways to separate act scaling from build strength.",
  );
  const rows: string[] = [
    "sector,build,winrate,target,deltaPp,checked,nodes,fights,kills,hullMedian",
  ];
  const readings: LadderReading[] = [];
  for (const sector of SECTORS.map((def) => def.id)) {
    if (only > 0 && sector !== only) continue;
    const band = LADDER_BANDS.find((b) => b.sector === sector);
    const diagnostic = LADDER_DIAGNOSTIC_ACTS.includes(sector);
    console.log(`  S${String(sector)}`);
    const builds: readonly {
      label: string;
      target: number | null;
      build: Pick<SweepOptions, "perks" | "chartPicks" | "deck">;
    }[] = [
      { label: "cold (diagnostics)", target: null, build: {} },
      {
        label: "mid-collection",
        target: band?.mid ?? null,
        build: { chartPicks: MID_COLLECTION_PICKS },
      },
      {
        label: "+ picks + 6 perks",
        target: band?.perks ?? null,
        build: {
          chartPicks: MID_COLLECTION_PICKS,
          perks: LADDER_PERK_SAMPLE,
        },
      },
      ...(matters
        ? [
            {
              label: "naked-deck",
              target: null,
              build: { perks: LADDER_PERK_SAMPLE },
            },
            {
              label: "naked-chart",
              target: null,
              build: {
                chartPicks: NAKED_CHART_PICKS,
                perks: LADDER_PERK_SAMPLE,
                deck: STARTER_DECK,
              },
            },
          ]
        : []),
    ];
    const winrates = new Map<string, number>();
    for (const entry of builds) {
      const cell = ladderCell(entry.label, runs, seed, sector, entry.build);
      winrates.set(entry.label, cell.winrate);
      printLadderCell(cell, entry.target, diagnostic);
      const delta =
        entry.target === null ? 0 : cell.winrate * 100 - entry.target;
      readings.push({
        sector,
        winratePct: cell.winrate * 100,
        target: entry.target,
      });
      rows.push(
        [
          String(sector),
          entry.label,
          cell.winrate.toFixed(3),
          entry.target === null ? "" : entry.target.toFixed(0),
          entry.target === null ? "" : delta.toFixed(1),
          entry.target === null ? "no" : diagnostic ? "diagnostic" : "yes",
          cell.avgNodes.toFixed(2),
          cell.avgFights.toFixed(2),
          cell.avgKills.toFixed(2),
          cell.hullMedian.toFixed(1),
        ].join(","),
      );
    }
    if (matters) {
      mattersReads.push({
        sector,
        cold: winrates.get("cold (diagnostics)") ?? 0,
        full: winrates.get("+ picks + 6 perks") ?? 0,
        nakedChart: winrates.get("naked-chart") ?? 0,
        nakedDeck: winrates.get("naked-deck") ?? 0,
      });
    }
  }
  const out = ladderOutOfBand(readings, LADDER_BAND_PP, LADDER_DIAGNOSTIC_ACTS);
  const checkedCells = readings.filter(
    (reading) =>
      reading.target !== null &&
      !LADDER_DIAGNOSTIC_ACTS.includes(reading.sector),
  ).length;
  console.log(
    `  ${String(out)} of ${String(checkedCells)} checked cell(s) outside ±${String(LADDER_BAND_PP)}pp`,
  );
  if (matters) printMatters(mattersReads, rows);
  const outPath = writeSimCsv("ladder", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (out > 0) process.exitCode = 1;
};

const DEAD_PERK_LINE = -8;
const DOMINANT_PICK_PCT = 60;
const PICK_TRIALS = 120;
const DOMINANT_EDGE_PP = 8;

const perkModeMain = (runs: number, seed: number, startedAt: number): void => {
  const archetype = ARCHETYPES[0];
  if (archetype === undefined) return;
  const sector = Number(getArg("sector", "2"));
  const baseline = (forcedPerk?: string): number => {
    let wins = 0;
    for (let i = 0; i < runs; i += 1) {
      const res = runSweepSector(
        deriveSeed(seed, `perk:${String(sector)}:${String(i)}`),
        { sector, ascension: 0, archetype, forcedPerk, noDraft: true },
      );
      if (res.win) wins += 1;
    }
    return wins / Math.max(1, runs);
  };

  const pickBudget = { scrap: 0, sector, banishLeft: 0, rerollLeft: 0 };
  const pickStream = createStream(deriveSeed(seed, "pickRate"));
  const pickRates = new Map<string, number>();
  for (const perk of ALL_PERKS) {
    const peers = ALL_PERKS.filter(
      (d) => d.id !== perk.id && d.rarity === perk.rarity,
    ).map((d) => d.id);
    let taken = 0;
    let trials = 0;
    for (const build of ARCHETYPES) {
      const pickLoadout = {
        deckDefIds: build.deck,
        perks: [] as string[],
        modules: build.modules,
      };
      for (let i = 0; i < PICK_TRIALS; i += 1) {
        const others = pickStream.shuffle(peers).slice(0, PERK_DRAFT_SIZE - 1);
        const offer = pickStream.shuffle([perk.id, ...others]);
        trials += 1;
        if (
          decideDraft(offer, pickLoadout, pickBudget, schoolOf).pick === perk.id
        ) {
          taken += 1;
        }
      }
    }
    pickRates.set(perk.id, taken / Math.max(1, trials));
  }
  const base = baseline();
  const rows: string[] = [
    "perk,pool,rarity,tags,synergy,winrate,baseline,delta_pct,pickRate",
  ];
  const deltas: { id: string; delta: number; winrate: number }[] = [];
  const byTag = new Map<string, { n: number; total: number }>();
  const bumpTag = (tag: string, delta: number): void => {
    const cell = byTag.get(tag) ?? { n: 0, total: 0 };
    cell.n += 1;
    cell.total += delta;
    byTag.set(tag, cell);
  };
  for (const perk of ALL_PERKS) {
    const wr = baseline(perk.id);
    const delta = (wr - base) * 100;
    deltas.push({ id: perk.id, delta, winrate: wr });
    for (const tag of perk.tags ?? []) bumpTag(tag, delta);
    for (const tag of perk.synergy ?? []) bumpTag(`synergy:${tag}`, delta);
    rows.push(
      [
        perk.id,
        perk.pool,
        perk.rarity,
        (perk.tags ?? []).join("|"),
        (perk.synergy ?? []).join("|"),
        wr.toFixed(3),
        base.toFixed(3),
        delta.toFixed(1),
        (pickRates.get(perk.id) ?? 0).toFixed(3),
      ].join(","),
    );
  }
  deltas.sort((a, b) => a.delta - b.delta);
  const dead = deltas.filter((d) => d.delta < DEAD_PERK_LINE);
  const dominant = deltas
    .map((d) => ({ ...d, pickRate: pickRates.get(d.id) ?? 0 }))
    .filter(
      (d) => d.pickRate * 100 > DOMINANT_PICK_PCT && d.delta > DOMINANT_EDGE_PP,
    );
  console.log(
    `sim perks: baseline ${(base * 100).toFixed(1)}% over ${String(runs)} runs on S${String(sector)}`,
  );
  console.log(
    `  worst five: ${deltas.slice(0, 5).map((d) => `${d.id} ${d.delta.toFixed(1)}%`).join(" · ")}`,
  );
  console.log(
    `  best five: ${deltas.slice(-5).reverse().map((d) => `${d.id} +${d.delta.toFixed(1)}%`).join(" · ")}`,
  );
  console.log(
    dead.length === 0
      ? `  no perk below the ${String(DEAD_PERK_LINE)}% dead-weight line`
      : `  BELOW ${String(DEAD_PERK_LINE)}%: ${dead.map((d) => `${d.id} ${d.delta.toFixed(1)}%`).join(" · ")}`,
  );
  console.log(
    dominant.length === 0
      ? `  no perk is picked from an equal offer more than ${String(DOMINANT_PICK_PCT)}% of the time`
      : `  DOMINANT (>${String(DOMINANT_PICK_PCT)}% pick rate at equal offer): ${dominant.map((d) => `${d.id} ${(d.pickRate * 100).toFixed(1)}%`).join(" · ")}`,
  );

  const tagRows = [...byTag.entries()]
    .map(([tag, cell]) => ({ tag, n: cell.n, mean: cell.total / cell.n }))
    .filter((row) => row.n >= 3)
    .sort((a, b) => a.mean - b.mean);
  console.log(`  tag roll-up (${String(tagRows.length)} tags with n>=3):`);
  for (const row of tagRows.slice(0, 6)) {
    console.log(
      `    ${row.tag.padEnd(20)} n=${String(row.n).padStart(3)}  ${row.mean.toFixed(2).padStart(6)}pp`,
    );
  }
  console.log("    …");
  for (const row of tagRows.slice(-6).reverse()) {
    console.log(
      `    ${row.tag.padEnd(20)} n=${String(row.n).padStart(3)}  ${row.mean.toFixed(2).padStart(6)}pp`,
    );
  }
  rows.push("");
  rows.push("tag,perks,mean_delta_pct");
  for (const row of tagRows) {
    rows.push(`${row.tag},${String(row.n)},${row.mean.toFixed(2)}`);
  }

  const outPath = writeSimCsv("perks", rows, startedAt);
  console.log(
    `sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms — ${String(dead.length)} dead, ${String(dominant.length)} dominant`,
  );
};

const CARGO_INCOME_SHARE_PCT = 8;

const ECONOMY_PER_NODE_MIN = 12;
const ECONOMY_PER_NODE_MAX = 60;
const ECONOMY_SECTOR_MIN = 130;
const ECONOMY_SECTOR_MAX = 130 * 6;
const ECONOMY_MIN_CLEARS = 12;

const ANTI_SIGNAL_DECK = "black-edge";

const economyModeMain = (runs: number, seed: number, startedAt: number): void => {
  const rows: string[] = [
    "sector,deck,runs,clears,medianEarnedPerFight,medianEarned,basis,medianSpent,spendShare,verdict",
  ];
  const cargoRows: {
    sector: number;
    deck: string;
    taken: number;
    delivered: number;
    lapsed: number;
    cargoScrap: number;
    baseIncome: number;
    sharePct: number;
    ok: boolean;
    enforced: boolean;
  }[] = [];
  const sectorSinks: {
    sector: number;
    deck: string;
    sinks: Record<string, number>;
    pockets: number;
    skips: number;
  }[] = [];
  const salvageRows: {
    sector: number;
    deck: string;
    perFight: number;
    scrap: number;
    declines: number;
    picks: Record<string, number>;
  }[] = [];
  let envelopeFailures = 0;
  let shareFailures = 0;
  for (const sector of [1, 3, 5, 6]) {
    const def = SECTORS.find((sd) => sd.id === sector);
    const mult = def?.scrapMult ?? 1;
    const depth = def?.shape.bossRow ?? 15;
    for (const archetype of ARCHETYPES) {
      const perNode: number[] = [];
      const clearedEarned: number[] = [];
      const spent: number[] = [];
      const sinks = emptySinks();
      let pockets = 0;
      let skipIncome = 0;
      let salvageScrap = 0;
      let salvageDeclines = 0;
      let fightCount = 0;
      let walkedFights = 0;
      let walkedNodes = 0;
      let cargoScrap = 0;
      let cargoTaken = 0;
      let cargoDelivered = 0;
      let cargoLapsed = 0;
      let totalEarned = 0;
      const salvagePicks: Record<string, number> = {};
      for (let i = 0; i < runs; i += 1) {
        const { result: r, state } = runSweepSectorWithState(
          deriveSeed(seed, `eco:${String(sector)}:${archetype.name}:${String(i)}`),
          { sector, ascension: 0, archetype, chartPicks: MID_COLLECTION_PICKS },
        );
        spent.push(r.scrapSpent);
        const loot = Math.max(
          0,
          r.scrapEarned -
            Math.max(0, state.eventScrap) -
            Math.max(0, state.moduleSales) -
            Math.max(0, state.salvageScrap) -
            Math.max(0, state.cargoScrap),
        );
        totalEarned += r.scrapEarned;
        cargoScrap += state.cargoScrap;
        cargoTaken += state.cargoTaken;
        cargoDelivered += state.cargoDelivered;
        cargoLapsed += state.cargoLapsed;
        if (r.win) clearedEarned.push(loot);
        if (r.fights > 0) perNode.push(loot / r.fights);
        walkedFights += r.fights;
        walkedNodes += Math.max(1, r.nodes);
        pockets += r.pockets;
        skipIncome += state.draftSkips;
        fightCount += r.fights;
        salvageScrap += state.salvageScrap;
        salvageDeclines += state.salvageDeclines;
        for (const [id, n] of Object.entries(state.salvagePicks)) {
          salvagePicks[id] = (salvagePicks[id] ?? 0) + n;
        }
        for (const key of Object.keys(sinks)) {
          sinks[key] = (sinks[key] ?? 0) + (state.sinks[key] ?? 0);
        }
      }
      sectorSinks.push({
        sector,
        deck: archetype.name,
        sinks,
        pockets: pockets / Math.max(1, runs),
        skips: skipIncome / Math.max(1, runs),
      });
      salvageRows.push({
        sector,
        deck: archetype.name,
        perFight: salvageScrap / Math.max(1, fightCount),
        scrap: salvageScrap / Math.max(1, runs),
        declines: salvageDeclines / Math.max(1, runs),
        picks: salvagePicks,
      });
      const enforced = archetype.name !== ANTI_SIGNAL_DECK;
      const baseIncome = Math.max(1, totalEarned - cargoScrap);
      const sharePct = (cargoScrap / baseIncome) * 100;
      const shareOk = sharePct <= CARGO_INCOME_SHARE_PCT;
      if (!shareOk && enforced) shareFailures += 1;
      cargoRows.push({
        sector,
        deck: archetype.name,
        taken: cargoTaken / Math.max(1, runs),
        delivered: cargoDelivered / Math.max(1, runs),
        lapsed: cargoLapsed / Math.max(1, runs),
        cargoScrap: cargoScrap / Math.max(1, runs),
        baseIncome: baseIncome / Math.max(1, runs),
        sharePct,
        ok: shareOk,
        enforced,
      });
      const mEarnedPerNode = median(perNode);
      const clears = clearedEarned.length;
      const projected = clears >= ECONOMY_MIN_CLEARS;
      const fightsPerAct = (walkedFights / Math.max(1, walkedNodes)) * depth;
      const mEarned = projected
        ? median(clearedEarned)
        : mEarnedPerNode * fightsPerAct;
      const basis = projected ? "cleared" : "projected";
      const mSpent = median(spent);
      const share = mEarned > 0 ? mSpent / mEarned : 0;
      const lo = ECONOMY_PER_NODE_MIN * mult;
      const hi = ECONOMY_PER_NODE_MAX * mult;
      const ok =
        mEarnedPerNode >= lo &&
        mEarnedPerNode <= hi &&
        mEarned >= ECONOMY_SECTOR_MIN &&
        mEarned <= ECONOMY_SECTOR_MAX;
      if (!ok && enforced) envelopeFailures += 1;
      const verdict = ok ? "ok" : enforced ? "OUT OF BAND" : "out of band, unchecked (the black-edge anti-signal, DESIGN §16)";
      rows.push(
        [
          String(sector),
          archetype.name,
          String(runs),
          String(clears),
          mEarnedPerNode.toFixed(2),
          mEarned.toFixed(1),
          basis,
          mSpent.toFixed(1),
          share.toFixed(3),
          ok ? "ok" : enforced ? "OUT_OF_BAND" : "UNCHECKED",
        ].join(","),
      );
      console.log(
        `sim economy: S${String(sector)} ${archetype.name.padEnd(10)} ${mEarnedPerNode.toFixed(1)}/fight (band ${lo.toFixed(0)}-${hi.toFixed(0)}) · ${basis} ${mEarned.toFixed(0)} (${String(clears)}/${String(runs)} clears) · spent ${mSpent.toFixed(0)} (${(share * 100).toFixed(0)}%) · ${verdict}`,
      );
    }
  }
  const sinkKeys = Object.keys(emptySinks());
  console.log("\nsim economy: sink table (mean scrap per run)");
  console.log(
    `  sector deck        ${sinkKeys.map((k) => k.padStart(13)).join("")}  pockets  skips`,
  );
  rows.push("");
  rows.push(`sector,deck,${sinkKeys.join(",")},pockets,draftSkips`);
  for (const row of sectorSinks) {
    const cells = sinkKeys.map((key) =>
      ((row.sinks[key] ?? 0) / Math.max(1, runs)).toFixed(1),
    );
    console.log(
      `  S${String(row.sector)}     ${row.deck.padEnd(11)} ${cells.map((c) => c.padStart(13)).join("")}  ${row.pockets.toFixed(2).padStart(7)}  ${row.skips.toFixed(2).padStart(5)}`,
    );
    rows.push(
      `${String(row.sector)},${row.deck},${cells.join(",")},${row.pockets.toFixed(2)},${row.skips.toFixed(2)}`,
    );
  }

  console.log(
    `\nsim economy: risk cargo (per run, carved out of the earned curve above) — bound ${String(CARGO_INCOME_SHARE_PCT)}% of the act income earned without it`,
  );
  rows.push("");
  rows.push(
    "sector,deck,cargoTaken,cargoDelivered,cargoLapsed,cargoScrap,incomeWithoutCargo,sharePct,verdict",
  );
  for (const row of cargoRows) {
    console.log(
      `  S${String(row.sector)}     ${row.deck.padEnd(11)} taken ${row.taken.toFixed(2)} · delivered ${row.delivered.toFixed(2)} · lapsed ${row.lapsed.toFixed(2)} · scrap ${row.cargoScrap.toFixed(1).padStart(5)} of ${row.baseIncome.toFixed(0).padStart(4)} · ${row.sharePct.toFixed(1).padStart(5)}% · ${row.ok ? "ok" : row.enforced ? "OVER SHARE" : "over share, unchecked (the black-edge anti-signal, DESIGN §16)"}`,
    );
    rows.push(
      `${String(row.sector)},${row.deck},${row.taken.toFixed(2)},${row.delivered.toFixed(2)},${row.lapsed.toFixed(2)},${row.cargoScrap.toFixed(2)},${row.baseIncome.toFixed(1)},${row.sharePct.toFixed(2)},${row.ok ? "ok" : row.enforced ? "OVER_SHARE" : "UNCHECKED"}`,
    );
  }

  console.log(
    "\nsim economy: salvage (per run, carved out of the earned curve above)",
  );
  rows.push("");
  rows.push(
    `sector,deck,salvageScrap,salvagePerFight,declines,${SALVAGE_FACES.map((f) => f.id).join(",")}`,
  );
  for (const row of salvageRows) {
    const picks = SALVAGE_FACES.map((face) =>
      ((row.picks[face.id] ?? 0) / Math.max(1, runs)).toFixed(2),
    );
    console.log(
      `  S${String(row.sector)}     ${row.deck.padEnd(11)} scrap ${row.scrap.toFixed(1).padStart(5)} (${row.perFight.toFixed(2)}/fight) · declines ${row.declines.toFixed(2)} · ${SALVAGE_FACES.map((f, i) => `${f.id} ${picks[i] ?? "0.00"}`).join(" · ")}`,
    );
    rows.push(
      `${String(row.sector)},${row.deck},${row.scrap.toFixed(2)},${row.perFight.toFixed(2)},${row.declines.toFixed(2)},${picks.join(",")}`,
    );
  }

  const outPath = writeSimCsv("economy", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  const verdict = economyFailureLines(
    { envelopeRows: envelopeFailures, cargoShareRows: shareFailures },
    CARGO_INCOME_SHARE_PCT,
  );
  for (const line of verdict) console.error(line);
  if (verdict.length > 0) process.exit(1);
};

const DEAD_DIE_LINE = -8;

const diceModeMain = (runs: number, seed: number, startedAt: number): void => {
  const archetype = ARCHETYPES[0];
  if (archetype === undefined) return;
  const sector = Number(getArg("sector", "2"));
  const winrateWith = (swapIn?: string): number => {
    let wins = 0;
    for (let i = 0; i < runs; i += 1) {
      const deck = [...archetype.deck];
      if (swapIn !== undefined) deck[deck.length - 1] = swapIn;
      const res = runSweepSector(
        deriveSeed(seed, `die:${String(sector)}:${String(i)}`),
        {
          sector,
          ascension: 0,
          archetype: { ...archetype, deck },
          noDraft: true,
        },
      );
      if (res.win) wins += 1;
    }
    return wins / Math.max(1, runs);
  };

  const base = winrateWith();
  const rows: string[] = [
    "die,school,rarity,tier,pts,winrate,baseline,delta_pct,verdict",
  ];
  const deltas: { id: string; delta: number }[] = [];
  for (const die of ALL_DICE) {
    const wr = winrateWith(die.id);
    const delta = (wr - base) * 100;
    deltas.push({ id: die.id, delta });
    rows.push(
      [
        die.id,
        die.school,
        die.rarity,
        String(die.tier),
        String(die.pts),
        wr.toFixed(3),
        base.toFixed(3),
        delta.toFixed(1),
        delta < DEAD_DIE_LINE ? "DEAD" : "ok",
      ].join(","),
    );
  }
  deltas.sort((a, b) => a.delta - b.delta);
  const dead = deltas.filter((d) => d.delta < DEAD_DIE_LINE);
  console.log(
    `sim dice: baseline ${(base * 100).toFixed(1)}% over ${String(runs)} runs on S${String(sector)}, one slot swapped`,
  );
  console.log(
    `  worst five: ${deltas.slice(0, 5).map((d) => `${d.id} ${d.delta.toFixed(1)}%`).join(" · ")}`,
  );
  console.log(
    `  best five: ${deltas.slice(-5).reverse().map((d) => `${d.id} +${d.delta.toFixed(1)}%`).join(" · ")}`,
  );
  console.log(
    dead.length === 0
      ? `  no die below the ${String(DEAD_DIE_LINE)}% dead-weight line`
      : `  BELOW ${String(DEAD_DIE_LINE)}%: ${dead.map((d) => `${d.id} ${d.delta.toFixed(1)}%`).join(" · ")}`,
  );
  const outPath = writeSimCsv("dice", rows, startedAt);
  console.log(
    `sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms — ${String(dead.length)} dead of ${String(ALL_DICE.length)}`,
  );
};

interface CampaignResult {
  cleared: boolean;
  sectorsCleared: number;
  deathSector: number;
  deathRow: number;
  nodes: number;
  kills: number;
  scrapEarned: number;
  scrapSpent: number;
  hullEnd: number;
  perks: number;
  mk: number;
  puzzleByTier: Record<number, PuzzleTally>;
  sinks: Record<string, number>;
  draftSkips: number;
  draftRerolls: number;
  forges: number;
  handEnd: number;
  eventsResolved: number;
  eventScrap: number;
  eventHull: number;
  vouchers: number;
  interference: number;
  wormholes: WormholeTally;
  takenBySector: Record<number, number>;
  fightsBySector: Record<number, number>;
  income: Record<string, number>;
}

const CAMPAIGN_SECTORS = 5;

interface CampaignOptions {
  startDraft?: boolean;
  shipId?: ShipId;
  chartPicks?: readonly string[];
  battleSalt?: number;
  masteryRank?: number;
  shipRanks?: boolean;
}

const incomeBySource = (state: RunState): Record<string, number> => {
  const named: Record<string, number> = {
    battle: state.nodeScrap.battle ?? 0,
    elite: state.nodeScrap.elite ?? 0,
    miniboss: (state.nodeScrap.miniboss ?? 0) + (state.nodeScrap.package ?? 0),
    boss: state.nodeScrap.boss ?? 0,
    events: Math.max(0, state.eventScrap),
    salvage: Math.max(0, state.salvageScrap),
    cargo: Math.max(0, state.cargoScrap),
    sales: Math.max(0, state.moduleSales),
    inFight: state.nodeScrap.inFight ?? 0,
  };
  const counted = Object.values(named).reduce((sum, v) => sum + v, 0);
  return { ...named, other: Math.max(0, state.scrapEarned - counted) };
};

const runCampaign = (
  seed: number,
  archetype: Archetype,
  ascension: number,
  options: CampaignOptions = {},
): CampaignResult => {
  const shipId = options.shipId ?? "wanderer";
  const aMods = ascensionMods(ascension);
  const masteryRank = options.masteryRank ?? MASTERY_ARG;
  const hullMax = startingHullMax(
    shipId,
    ascension,
    options.chartPicks ?? MID_COLLECTION_PICKS,
    masteryRank,
  );
  const state = createRunState(
    runStateInit({
      shipId,
      hull: hullMax,
      hullMax,
      deck: archetype.deck,
      chartPicks: options.chartPicks ?? MID_COLLECTION_PICKS,
      perks: masteryPerkIds(shipId, masteryRank),
      masteryRank,
      shipRanksOn: options.shipRanks ?? SHIP_RANKS_ARG,
      shipPerkOnly: SHIP_PERK_ONLY_ARG,
      rankSeed: seed,
      rankAscension: ascension,
      horizonSector: CAMPAIGN_SECTORS,
    }),
  );
  if (options.startDraft === true) {
    runDraft(state, 1, createStream(deriveSeed(seed, "voucherDraft")));
  }
  const wormholes = emptyWormholeTally();
  let cleared = 0;
  let deathSector = 0;
  let deathRow = -1;
  for (let sector = 1; sector <= CAMPAIGN_SECTORS; sector += 1) {
    state.tide = 0;
    state.jumpsSinceTide = 0;
    const walk = walkSector(state, {
      sector,
      seed,
      ns: String(sector),
      tideCap:
        (SECTORS.find((sd) => sd.id === sector)?.tideCap ?? 3) +
        aMods.tideCapDelta,
      scrapMult: SECTORS.find((sd) => sd.id === sector)?.scrapMult ?? 1,
      ascension,
      enemyHpBonusPct: aMods.enemyHpPct,
      eliteShield: aMods.eliteShield,
      bossAsGate: false,
      stopRow: 0,
      rollModules: true,
      guard: 64,
      wormholes,
      battleSalt: options.battleSalt ?? 0,
    });
    if (!walk.cleared) {
      deathSector = sector;
      deathRow = walk.deathRow;
      break;
    }
    cleared += 1;
  }
  return {
    cleared: cleared === CAMPAIGN_SECTORS,
    sectorsCleared: cleared,
    deathSector,
    deathRow,
    nodes: state.nodes,
    kills: state.kills,
    scrapEarned: state.scrapEarned,
    scrapSpent: state.scrapSpent,
    hullEnd: state.hull,
    perks: state.perks.length,
    mk: maxMk(state.mkLevels),
    puzzleByTier: state.puzzleByTier,
    sinks: state.sinks,
    draftSkips: state.draftSkips,
    draftRerolls: state.draftRerolls,
    forges: state.forges,
    handEnd: state.deck.length,
    eventsResolved: state.eventsResolved,
    eventScrap: state.eventScrap,
    eventHull: state.eventHull,
    vouchers: state.vouchers,
    interference: state.interference,
    wormholes,
    takenBySector: state.takenBySector,
    fightsBySector: state.fightsBySector,
    income: incomeBySource(state),
  };
};

const CAMPAIGN_BAND: readonly [number, number] = [0.28, 0.34];

const CAMPAIGN_ASCENSIONS: readonly number[] = getArg("asc", "0,3")
  .split(",")
  .map((part) => Number(part.trim()))
  .filter((n) => Number.isFinite(n) && n >= 0);
const MONOTONIC_GAP_PP = 18;

const ACT_RAMP_RISE_SE = 2;

const OWNER_EDGE_PP = 13;

const AXIS_MEAN_DROP_PP = 1.5;

const AXIS_TOP_BAND: readonly [number, number] = [0.05, 0.12];

const AXIS_RISE_SE = 2;

const pairedStep = (
  before: readonly boolean[],
  after: readonly boolean[],
): { mean: number; se: number } => {
  const n = Math.min(before.length, after.length);
  if (n === 0) return { mean: 0, se: 0 };
  const diffs = Array.from(
    { length: n },
    (_, i) => (after[i] === true ? 1 : 0) - (before[i] === true ? 1 : 0),
  );
  const mean = diffs.reduce((sum, d) => sum + d, 0) / n;
  const variance = diffs.reduce((sum, d) => sum + (d - mean) ** 2, 0) / Math.max(1, n - 1);
  return { mean, se: Math.sqrt(variance / n) };
};

const printAscensionAxis = (
  axis: ReadonlyMap<number, readonly boolean[]>,
  rows: string[],
): number => {
  const levels = [...axis.keys()].sort((a, b) => a - b);
  if (levels.length < 2) return 0;
  const means = levels.map((level) => {
    const cells = axis.get(level) ?? [];
    return cells.filter(Boolean).length / Math.max(1, cells.length);
  });
  const contract =
    levels.length === MAX_ASCENSION + 1 &&
    levels.every((level, index) => level === index);
  console.log(
    `  ascension axis (red+blue mean, paired worlds; a rise counts above ${String(AXIS_RISE_SE)} standard errors of the paired step)${contract ? "" : " · partial, printed unchecked"}:`,
  );
  rows.push("");
  rows.push("ascension,meanWinrate,stepPp,stepSePp,verdict");
  let rises = 0;
  let flatRises = 0;
  levels.forEach((level, index) => {
    const value = means[index] ?? 0;
    const previous = index === 0 ? undefined : levels[index - 1];
    const step =
      previous === undefined
        ? { mean: 0, se: 0 }
        : pairedStep(axis.get(previous) ?? [], axis.get(level) ?? []);
    const significant = step.mean > AXIS_RISE_SE * step.se;
    if (previous !== undefined && step.mean > 0) flatRises += 1;
    if (previous !== undefined && significant) rises += 1;
    console.log(
      `    A${String(level).padEnd(2)} ${(value * 100).toFixed(1).padStart(5)}%${previous === undefined ? "" : `  step ${step.mean >= 0 ? "+" : ""}${(step.mean * 100).toFixed(1)}pp ±${(step.se * 100).toFixed(1)}${significant ? " RISE" : step.mean > 0 ? " rise inside the noise" : ""}`}`,
    );
    rows.push(
      `${String(level)},${value.toFixed(3)},${(step.mean * 100).toFixed(1)},${(step.se * 100).toFixed(1)},${significant ? "RISE" : "ok"}`,
    );
  });
  console.log(`    ${String(flatRises)} raw rise(s), ${String(rises)} above the noise`);
  const first = means[0] ?? 0;
  const last = means[means.length - 1] ?? 0;
  const meanDrop = ((first - last) * 100) / Math.max(1, levels.length - 1);
  const top = last >= AXIS_TOP_BAND[0] && last <= AXIS_TOP_BAND[1];
  console.log(
    `    ${String(rises)} rise(s) · mean drop ${meanDrop.toFixed(2)}pp per level (floor ${String(AXIS_MEAN_DROP_PP)}) · A${String(levels[levels.length - 1] ?? 0)} ${(last * 100).toFixed(1)}%${contract ? ` (band ${(AXIS_TOP_BAND[0] * 100).toFixed(0)}-${(AXIS_TOP_BAND[1] * 100).toFixed(0)}%)` : ""}`,
  );
  if (!contract) return 0;
  return (rises > 0 ? 1 : 0) + (meanDrop < AXIS_MEAN_DROP_PP ? 1 : 0) + (top ? 0 : 1);
};

const INCOME_SOURCES: readonly string[] = [
  "battle",
  "elite",
  "miniboss",
  "boss",
  "events",
  "salvage",
  "cargo",
  "sales",
  "inFight",
  "other",
];

const printIncome = (runs: readonly CampaignResult[], rows: string[]): void => {
  const n = Math.max(1, runs.length);
  const nodes = runs.reduce((sum, r) => sum + r.nodes, 0) / n;
  const earned = runs.reduce((sum, r) => sum + r.scrapEarned, 0) / n;
  const parts = INCOME_SOURCES.map(
    (source) => runs.reduce((sum, r) => sum + (r.income[source] ?? 0), 0) / n,
  );
  console.log(
    `  income per run (A0, red+blue): ${earned.toFixed(0)} over ${nodes.toFixed(1)} nodes cleared · ${(earned / Math.max(1, nodes)).toFixed(1)} per node`,
  );
  console.log(
    `    ${INCOME_SOURCES.map((source, index) => `${source} ${(parts[index] ?? 0).toFixed(0)}`).join(" · ")}`,
  );
  rows.push("");
  rows.push(`earned,nodes,perNode,${INCOME_SOURCES.join(",")}`);
  rows.push(
    `${earned.toFixed(1)},${nodes.toFixed(2)},${(earned / Math.max(1, nodes)).toFixed(2)},${parts.map((p) => p.toFixed(1)).join(",")}`,
  );
};

const mergeTallies = (
  into: Record<number, PuzzleTally>,
  from: Record<number, PuzzleTally>,
): void => {
  for (const tier of [1, 2, 3, 4, 5]) {
    const target = into[tier];
    const source = from[tier];
    if (target === undefined || source === undefined) continue;
    target.entered += source.entered;
    target.solved += source.solved;
    target.attempts += source.attempts;
    target.paid += source.paid;
  }
};

const mergeSinks = (
  into: Record<string, number>,
  from: Record<string, number>,
): void => {
  for (const [key, value] of Object.entries(from)) {
    into[key] = (into[key] ?? 0) + value;
  }
};

interface CampaignRoll {
  archetype: string;
  ascension: number;
  runs: number;
  winrate: number;
  avgSectors: number;
  avgNodes: number;
  avgEarned: number;
  avgSpent: number;
  deathHist: Map<number, number>;
}

const campaignWorld = (seed: number, index: number): number =>
  deriveSeed(seed, `campaign:${String(index)}`);

const campaignRoll = (
  runs: number,
  seed: number,
  archetype: Archetype,
  ascension: number,
  options: CampaignOptions = {},
): { roll: CampaignRoll; results: CampaignResult[] } => {
  const results: CampaignResult[] = [];
  for (let i = 0; i < runs; i += 1) {
    results.push(
      runCampaign(campaignWorld(seed, i), archetype, ascension, options),
    );
  }
  const n = Math.max(1, results.length);
  const avg = (f: (r: CampaignResult) => number): number =>
    results.reduce((sum, r) => sum + f(r), 0) / n;
  const deathHist = new Map<number, number>();
  for (const r of results) {
    if (r.cleared) continue;
    deathHist.set(r.deathSector, (deathHist.get(r.deathSector) ?? 0) + 1);
  }
  return {
    roll: {
      archetype: archetype.name,
      ascension,
      runs: results.length,
      winrate: results.filter((r) => r.cleared).length / n,
      avgSectors: avg((r) => r.sectorsCleared),
      avgNodes: avg((r) => r.nodes),
      avgEarned: avg((r) => r.scrapEarned),
      avgSpent: avg((r) => r.scrapSpent),
      deathHist,
    },
    results,
  };
};

const chartFilePicks = (): readonly string[] | undefined => {
  const path = getArg("chart-file", "");
  if (path === "") return undefined;
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(parsed) || !parsed.every((id) => typeof id === "string"))
    throw new Error(`sim: --chart-file ${path} is not a list of node ids`);
  return parsed;
};

const campaignModeMain = (
  runs: number,
  seed: number,
  startedAt: number,
): void => {
  const startDraft = process.argv.includes("--start-draft");
  const chartPicks = chartFilePicks();
  const rows: string[] = [
    "deck,ascension,runs,winrate,avgSectorsCleared,avgNodes,avgScrapEarned,avgScrapSpent,verdict",
  ];
  console.log(
    `sim campaign: S1-S5 chained, ${String(ARCHETYPES.length)} decks x ${String(runs)} runs${startDraft ? " · voucher start draft" : ""}`,
  );
  const tallies = emptyPuzzleTally();
  const sinks = emptySinks();
  let skips = 0;
  let rerolls = 0;
  let forges = 0;
  let hands = 0;
  let forgeRuns = 0;
  let events = 0;
  let eventScrap = 0;
  let eventHull = 0;
  const a0: number[] = [];
  const a0Runs: CampaignResult[] = [];
  const axis = new Map<number, boolean[]>();
  for (const ascension of CAMPAIGN_ASCENSIONS) {
    for (const archetype of ARCHETYPES) {
      const { roll, results } = campaignRoll(
        runs,
        seed,
        archetype,
        ascension,
        { startDraft, ...(chartPicks === undefined ? {} : { chartPicks }) },
      );
      if (ascension === 0) {
        for (const r of results) {
          mergeTallies(tallies, r.puzzleByTier);
          mergeSinks(sinks, r.sinks);
          skips += r.draftSkips;
          rerolls += r.draftRerolls;
          forges += r.forges;
          hands += r.handEnd;
          forgeRuns += 1;
          events += r.eventsResolved;
          eventScrap += r.eventScrap;
          eventHull += r.eventHull;
        }
        if (archetype.name !== "black-edge") {
          a0.push(roll.winrate);
          a0Runs.push(...results);
        }
      }
      if (archetype.name !== "black-edge") {
        axis.set(ascension, [
          ...(axis.get(ascension) ?? []),
          ...results.map((r) => r.cleared),
        ]);
      }

      rows.push(
        [
          archetype.name,
          `A${String(ascension)}`,
          String(roll.runs),
          roll.winrate.toFixed(3),
          roll.avgSectors.toFixed(2),
          roll.avgNodes.toFixed(1),
          roll.avgEarned.toFixed(1),
          roll.avgSpent.toFixed(1),
          "",
        ].join(","),
      );
      const hist = [...roll.deathHist.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([sector, n]) => `s${String(sector)}:${String(n)}`)
        .join(" ");
      console.log(
        `  A${String(ascension)} ${archetype.name.padEnd(10)} winrate ${(roll.winrate * 100).toFixed(1)}% · sectors ${roll.avgSectors.toFixed(2)} · nodes ${roll.avgNodes.toFixed(1)} · scrap +${roll.avgEarned.toFixed(0)}/-${roll.avgSpent.toFixed(0)} · deaths ${hist === "" ? "none" : hist}`,
      );
    }
  }
  const mean = a0.reduce((sum, v) => sum + v, 0) / Math.max(1, a0.length);
  console.log(
    `  A0 hand and forge — forges/run ${(forges / Math.max(1, forgeRuns)).toFixed(2)} · hand at the end ${(hands / Math.max(1, forgeRuns)).toFixed(1)} dice`,
  );
  console.log(
    `  A0 mid-collection mean (red+blue) ${(mean * 100).toFixed(1)}% — band ${(CAMPAIGN_BAND[0] * 100).toFixed(0)}-${(CAMPAIGN_BAND[1] * 100).toFixed(0)}%${mean >= CAMPAIGN_BAND[0] && mean <= CAMPAIGN_BAND[1] ? " — ok" : " — OUT OF BAND"}`,
  );
  console.log(
    `  owner at A0 ≈ ${(mean * 100 + OWNER_EDGE_PP).toFixed(1)}% (bot + OWNER_EDGE_PP ${String(OWNER_EDGE_PP)})`,
  );
  const axisFailures = printAscensionAxis(axis, rows);
  printIncome(a0Runs, rows);

  console.log(
    `  per-sector conditional clear rate (A0, red+blue): the act ramp, adjacent acts at most ${String(MONOTONIC_GAP_PP)}pp apart, no rise above ${String(ACT_RAMP_RISE_SE)} se`,
  );
  rows.push("");
  rows.push("sector,entered,cleared,conditionalClearRate,gapToPrevious,sePp,verdict");
  const acts = Array.from({ length: CAMPAIGN_SECTORS }, (_, index) => ({
    entered: a0Runs.filter((r) => r.sectorsCleared >= index).length,
    cleared: a0Runs.filter((r) => r.sectorsCleared >= index + 1).length,
  }));
  const steps = actRampSteps(acts, MONOTONIC_GAP_PP, ACT_RAMP_RISE_SE);
  steps.forEach((step, index) => {
    const act = acts[index] ?? { entered: 0, cleared: 0 };
    const verdict = step.cliff && step.rise ? "CLIFF+RISE" : step.cliff ? "CLIFF" : step.rise ? "RISE" : "ok";
    console.log(
      `    S${String(index + 1)} ${String(act.cleared).padStart(4)}/${String(act.entered).padEnd(4)} ${(step.rate * 100).toFixed(1).padStart(6)}%${index === 0 ? "" : `  gap ${step.gapPp >= 0 ? "+" : ""}${step.gapPp.toFixed(1)}pp (se ${step.sePp.toFixed(1)})${step.cliff ? " CLIFF" : ""}${step.rise ? " EASIER THAN THE ACT BEFORE" : ""}`}`,
    );
    rows.push(
      `${String(index + 1)},${String(act.entered)},${String(act.cleared)},${step.rate.toFixed(3)},${step.gapPp.toFixed(1)},${step.sePp.toFixed(1)},${verdict}`,
    );
  });
  const cliffs = steps.filter((step) => step.cliff).length;
  console.log("  damage taken per act (A0, red+blue — hull+shield absorbed per fight):");
  rows.push("");
  rows.push("sector,fights,damageTaken,perFight");
  for (let sector = 1; sector <= CAMPAIGN_SECTORS; sector += 1) {
    const taken = a0Runs.reduce(
      (sum, r) => sum + (r.takenBySector[sector] ?? 0),
      0,
    );
    const fights = a0Runs.reduce(
      (sum, r) => sum + (r.fightsBySector[sector] ?? 0),
      0,
    );
    if (fights === 0) continue;
    console.log(
      `    S${String(sector)} ${String(fights).padStart(5)} fights · ${String(taken).padStart(6)} taken · ${(taken / fights).toFixed(2)} per fight`,
    );
    rows.push(
      `${String(sector)},${String(fights)},${String(taken)},${(taken / fights).toFixed(2)}`,
    );
  }
  console.log("  where a run dies inside its act (A0, red+blue):");
  for (let sector = 1; sector <= CAMPAIGN_SECTORS; sector += 1) {
    const shape = SECTORS.find((sd) => sd.id === sector)?.shape;
    const deaths = a0Runs.filter((r) => r.deathSector === sector);
    if (deaths.length === 0) continue;
    const hist = new Map<number, number>();
    for (const r of deaths) hist.set(r.deathRow, (hist.get(r.deathRow) ?? 0) + 1);
    const atGate = deaths.filter((r) => r.deathRow === shape?.gateRow).length;
    const atBoss = deaths.filter((r) => r.deathRow === shape?.bossRow).length;
    console.log(
      `    S${String(sector)} ${String(deaths.length)} deaths · gate row ${String(shape?.gateRow ?? 0)}: ${String(atGate)} · boss row ${String(shape?.bossRow ?? 0)}: ${String(atBoss)} · ${[...hist.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([row, n]) => `r${String(row)}:${String(n)}`)
        .join(" ")}`,
    );
  }

  const rises = steps.filter((step) => step.rise).length;
  console.log(
    `    ${String(cliffs)} cliff(s) over ${String(MONOTONIC_GAP_PP)}pp · ${String(rises)} act(s) easier than the one before beyond ${String(ACT_RAMP_RISE_SE)} se${a0Runs.length === 0 ? " · no A0 runs, the act ramp was not read" : cliffs + rises > 0 ? " · THE ACT RAMP IS BROKEN" : " · the act ramp holds"}`,
  );
  const holes = a0Runs.reduce(
    (into: WormholeTally, run: CampaignResult) => ({
      rides: into.rides + run.wormholes.rides,
      bypasses: into.bypasses + run.wormholes.bypasses,
      fallbacks: into.fallbacks + run.wormholes.fallbacks,
      rowsMoved: into.rowsMoved + run.wormholes.rowsMoved,
      tollPaid: into.tollPaid + run.wormholes.tollPaid,
      disintegrations:
        into.disintegrations + run.wormholes.disintegrations,
      softLandings: into.softLandings + run.wormholes.softLandings,
    }),
    emptyWormholeTally(),
  );
  const holeRuns = Math.max(1, a0Runs.length);
  const metRuns = a0Runs.filter(
    (run) => run.wormholes.rides + run.wormholes.bypasses > 0,
  ).length;
  console.log("  black holes (A0, red+blue):");
  console.log(
    `    met in ${((metRuns / holeRuns) * 100).toFixed(1)}% of runs · ${(
      (holes.rides + holes.bypasses) / holeRuns
    ).toFixed(2)} encounters/run`,
  );
  console.log(
    `    rides ${String(holes.rides)} (${
      holes.rides === 0
        ? "0"
        : ((holes.fallbacks / holes.rides) * 100).toFixed(0)
    }% fallback · ${
      holes.rides === 0 ? "0" : (holes.rowsMoved / holes.rides).toFixed(2)
    } rows avg) · bypasses ${String(holes.bypasses)} (${String(holes.tollPaid)} hull paid)`,
  );
  console.log(
    `    disintegrations ${String(holes.disintegrations)} — ${(
      (holes.disintegrations / holeRuns) * 100
    ).toFixed(1)}% of runs ended inside the spot`,
  );
  console.log("  campaign sinks (A0, all decks):");
  for (const sink of Object.keys(sinks)) {
    console.log(
      `    ${sink.padEnd(14)} ${String(Math.round(sinks[sink] ?? 0))}`,
    );
  }
  console.log(
    `  draft agency: ${String(skips)} skips · ${String(rerolls)} rerolls over ${String(runs * ARCHETYPES.length)} A0 runs`,
  );
  const a0Total = Math.max(1, runs * ARCHETYPES.length);
  console.log(
    `  events: ${(events / a0Total).toFixed(1)}/run · scrap ${eventScrap >= 0 ? "+" : ""}${(eventScrap / a0Total).toFixed(1)} · hull ${eventHull >= 0 ? "+" : ""}${(eventHull / a0Total).toFixed(1)} per run`,
  );
  console.log("  puzzles met in campaign:");
  for (const tier of [1, 2, 3, 4, 5]) {
    const tally = tallies[tier];
    if (tally === undefined || tally.entered === 0) continue;
    console.log(
      `    T${String(tier)} entered ${String(tally.entered)} · solved ${((tally.solved / tally.entered) * 100).toFixed(1)}% · ${(tally.attempts / tally.entered).toFixed(2)} attempts · ${(tally.paid / tally.entered).toFixed(1)} scrap staked`,
    );
  }
  const outPath = writeSimCsv("campaign", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (mean < CAMPAIGN_BAND[0] || mean > CAMPAIGN_BAND[1]) process.exitCode = 1;
  if (axisFailures > 0) process.exitCode = 1;
  if (cliffs + rises > 0) process.exitCode = 1;
};

const CHART_SPREAD_PP = 8;

const CHART_PARITY_PP = 3;

interface ChartRead {
  name: string;
  winrate: number;
  spent: number;
  keystones: number;
  nexus: number;
}

const chartModeMain = (runs: number, seed: number, startedAt: number): void => {
  const decks = ARCHETYPES.filter((a) => CONTRACT_DECKS.includes(a.name));
  console.log(
    `sim chart: campaign A0 per chart archetype at L${String(ARCHETYPE_LEVEL)} (${String(pointsTotal(ARCHETYPE_LEVEL))} points), red+blue x ${String(runs)} runs`,
  );
  const read = (name: string, picks: readonly string[]): ChartRead => {
    const rates = decks.map(
      (deck) =>
        campaignRoll(runs, seed, deck, 0, { chartPicks: picks }).roll.winrate,
    );
    const kinds = picks.map((id) => CHART_NODE_BY_ID.get(id)?.kind);
    const result: ChartRead = {
      name,
      winrate: rates.reduce((sum, v) => sum + v, 0) / Math.max(1, rates.length),
      spent: pointsSpent(picks),
      keystones: kinds.filter((k) => k === "keystone").length,
      nexus: kinds.filter((k) => k === "nexus").length,
    };
    console.log(
      `  ${name.padEnd(18)} ${(result.winrate * 100).toFixed(1).padStart(5)}% · ${String(result.spent).padStart(3)} pts · keystones ${String(result.keystones)} · nexus ${String(result.nexus)}`,
    );
    return result;
  };
  const baseline = read("no chart", []);
  const archetypes: ChartRead[] = [
    ...CHART_SCHOOLS.map((school) => read(`mono-${school}`, monoChart(school))),
    read("dual red+blue", dualChart("red", "blue")),
    read("spread red/blue+green", spreadChart(["red", "blue"], "green")),
    read("hub-heavy", hubHeavyChart()),
  ];
  const halves = CHART_SCHOOLS.map((school) =>
    read(`half-${school}`, halfBranchChart(school)),
  );
  const rates = archetypes.map((a) => a.winrate);
  const mean = rates.reduce((sum, v) => sum + v, 0) / Math.max(1, rates.length);
  const spread = (Math.max(...rates) - Math.min(...rates)) * 100;
  const below = archetypes.filter((a) => a.winrate < baseline.winrate);
  const green = archetypes.find((a) => a.name === "mono-green");
  const greenEdge = ((green?.winrate ?? 0) - mean) * 100;
  const unreachable = nexusIds().filter((id) => !nexusReachable(id));
  const groups = chartLikeWithLike(archetypes, CHART_DECK_SCHOOLS);
  const greenParity = halfParityPp(halves, "green", CHART_SCHOOLS);
  const blueParity = halfParityPp(
    halves,
    "blue",
    CHART_DECK_SCHOOLS.filter((school) => school !== "blue"),
  );
  const checks: readonly [string, boolean][] = [
    [`mono charts of the deck schools (${groups.monos.join(", ")}) spread ${groups.monoSpreadPp.toFixed(1)}pp (gate ${String(CHART_SPREAD_PP)})`, groups.monoSpreadPp <= CHART_SPREAD_PP],
    [`multi-constellation charts (${groups.multis.join(", ")}) spread ${groups.multiSpreadPp.toFixed(1)}pp (gate ${String(CHART_SPREAD_PP)})`, groups.multiSpreadPp <= CHART_SPREAD_PP],
    [`archetypes below the no-chart baseline: ${below.length === 0 ? "none" : below.map((a) => a.name).join(", ")}`, below.length === 0],
    [`mono-green over the archetype mean ${greenEdge >= 0 ? "+" : ""}${greenEdge.toFixed(1)}pp (gate +${String(CHART_PARITY_PP)})`, greenEdge <= CHART_PARITY_PP],
    [`nexus reachable at L${String(ARCHETYPE_LEVEL)}: ${unreachable.length === 0 ? "all" : `missing ${unreachable.join(", ")}`}`, unreachable.length === 0],
    [`half-green against the other halves ${greenParity >= 0 ? "+" : ""}${greenParity.toFixed(1)}pp (±${String(CHART_PARITY_PP)})`, Math.abs(greenParity) <= CHART_PARITY_PP],
    [`half-blue against the halves of the other deck schools ${blueParity >= 0 ? "+" : ""}${blueParity.toFixed(1)}pp (±${String(CHART_PARITY_PP)})`, Math.abs(blueParity) <= CHART_PARITY_PP],
  ];
  console.log(`  archetype mean ${(mean * 100).toFixed(1)}%`);
  console.log(`  price of specialising (multi-constellation mean minus mono mean) ${groups.specialisingGapPp.toFixed(1)}pp, printed`);
  console.log(`  spread over every archetype ${spread.toFixed(1)}pp, printed`);
  for (const [label, ok] of checks) {
    console.log(`  ${ok ? "ok " : "OUT"} ${label}`);
  }
  const rows: string[] = ["archetype,winrate,points,keystones,nexus"];
  for (const row of [baseline, ...archetypes, ...halves]) {
    rows.push(
      `${row.name},${row.winrate.toFixed(3)},${String(row.spent)},${String(row.keystones)},${String(row.nexus)}`,
    );
  }
  const outPath = writeSimCsv("chart", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
};

const PROGRESSION_LEVELS: readonly number[] = [1, 5, 10, 15, 20, 25, 30, 40, 50];

const levelsModeMain = (runs: number, seed: number, startedAt: number): void => {
  const decks = ARCHETYPES.filter((a) => CONTRACT_DECKS.includes(a.name));
  console.log(
    `sim levels: campaign A0 by captain level, the greedy chart at each level, red+blue x ${String(runs)} runs`,
  );
  const rows: string[] = ["level,points,winrate,ownerEstimate"];
  for (const level of PROGRESSION_LEVELS) {
    const picks = buildChartPicks(level);
    const rates = decks.map(
      (deck) =>
        campaignRoll(runs, seed, deck, 0, { chartPicks: picks }).roll.winrate,
    );
    const mean = rates.reduce((sum, v) => sum + v, 0) / Math.max(1, rates.length);
    console.log(
      `  L${String(level).padEnd(3)} ${String(pointsSpent(picks)).padStart(3)} pts · bot ${(mean * 100).toFixed(1).padStart(5)}% · owner ≈ ${Math.min(100, mean * 100 + OWNER_EDGE_PP).toFixed(1)}%`,
    );
    rows.push(
      `${String(level)},${String(pointsSpent(picks))},${mean.toFixed(3)},${Math.min(1, mean + OWNER_EDGE_PP / 100).toFixed(3)}`,
    );
  }
  const outPath = writeSimCsv("levels", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
};

const UNWINNABLE_BAND: readonly [number, number] = [0.08, 0.15];

const UNWINNABLE_CEILING = 0.2;

const UNWINNABLE_READS: readonly number[] = [1, 2, 4, 8];

const CONTRACT_DECKS: readonly string[] = ["red-burn", "blue-wall"];

const CHART_DECK_SCHOOLS: readonly School[] = ["red", "blue"];

interface WorldRead {
  world: number;
  firstContract: number;
  firstAny: number;
  deaths: string[];
}

const unwinnableModeMain = (
  runs: number,
  seed: number,
  startedAt: number,
): void => {
  const replays = Math.max(1, Number(getArg("replays", "8")));
  console.log(
    `sim unwinnable: ${String(runs)} worlds at A0 · columns = ${String(ARCHETYPES.length)} decks x up to ${String(replays)} fight-stream replays (map, events, shops and loot fixed per world)`,
  );
  const reads: WorldRead[] = [];
  for (let i = 0; i < runs; i += 1) {
    const world = campaignWorld(seed, i);
    let firstContract = Number.POSITIVE_INFINITY;
    let firstAny = Number.POSITIVE_INFINITY;
    const deaths: string[] = [];
    for (let r = 0; r < replays && firstContract === Number.POSITIVE_INFINITY; r += 1) {
      for (const archetype of ARCHETYPES) {
        const result = runCampaign(world, archetype, 0, { battleSalt: r });
        if (r === 0) {
          deaths.push(
            result.cleared
              ? `${archetype.name} won`
              : `${archetype.name} s${String(result.deathSector)}r${String(result.deathRow)}`,
          );
        }
        if (!result.cleared) continue;
        firstAny = Math.min(firstAny, r + 1);
        if (CONTRACT_DECKS.includes(archetype.name)) {
          firstContract = Math.min(firstContract, r + 1);
        }
      }
    }
    reads.push({ world: i, firstContract, firstAny, deaths });
  }
  const rows: string[] = ["replays,unwinnableAllDecks,unwinnableRedBlue"];
  for (const read of UNWINNABLE_READS.filter((n) => n <= replays)) {
    const all = reads.filter((w) => w.firstAny > read).length / Math.max(1, runs);
    const contract =
      reads.filter((w) => w.firstContract > read).length / Math.max(1, runs);
    console.log(
      `  R=${String(read)}: no column wins ${(all * 100).toFixed(1)}% of worlds · no red or blue column ${(contract * 100).toFixed(1)}%`,
    );
    rows.push(`${String(read)},${all.toFixed(3)},${contract.toFixed(3)}`);
  }
  const final =
    reads.filter((w) => w.firstAny > replays).length / Math.max(1, runs);
  const ok = final >= UNWINNABLE_BAND[0] && final <= UNWINNABLE_BAND[1];
  console.log(
    `  unwinnable at R=${String(replays)}: ${(final * 100).toFixed(1)}% · band ${(UNWINNABLE_BAND[0] * 100).toFixed(0)}-${(UNWINNABLE_BAND[1] * 100).toFixed(0)}%, ceiling ${(UNWINNABLE_CEILING * 100).toFixed(0)}%${ok ? " · ok" : final > UNWINNABLE_CEILING ? " · OVER THE CEILING" : " · OUT OF BAND"}`,
  );
  const lost = reads.filter((w) => w.firstAny > replays);
  console.log(`  unwinnable worlds (index: replay-0 outcome per deck):`);
  for (const read of lost.slice(0, 12)) {
    console.log(`    world ${String(read.world)}: ${read.deaths.join(" · ")}`);
  }
  rows.push("");
  rows.push("world,firstContract,firstAny,replay0");
  for (const read of reads) {
    rows.push(
      `${String(read.world)},${Number.isFinite(read.firstContract) ? String(read.firstContract) : "none"},${Number.isFinite(read.firstAny) ? String(read.firstAny) : "none"},${read.deaths.join(" | ")}`,
    );
  }
  const outPath = writeSimCsv("unwinnable", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (final > UNWINNABLE_CEILING || !ok) process.exitCode = 1;
};

const SHIP_BAND: readonly [number, number] = [0.2, 0.6];

const SHIP_BAND_ENFORCED: readonly ShipId[] = ["corsair", "foundry", "prism"];

const PRISM_SPECTRUM: Archetype = {
  name: "prism-spectrum",
  deck: [
    "glimmer", "prismChip", "facet", "spectra",
    "red-d6", "blue-d6", "green-d4", "ember", "slug",
  ],
  mkLevels: { weaponA: 3, weaponB: 2, shields: 2, reactor: 2 },
  modules: ["siegeMount", "ablativeWeave"],
};

const SHIP_ARCHETYPES: readonly Archetype[] = [...ARCHETYPES, PRISM_SPECTRUM];

const shipsModeMain = (runs: number, seed: number, startedAt: number): void => {
  const only = getArg("ship", "");
  const ships =
    only === "" ? PLAYABLE_SHIPS : PLAYABLE_SHIPS.filter((s) => s.id === only);
  const rows: string[] = ["ship,deck,runs,winrate,avgSectorsCleared,hullMax"];
  console.log(
    `sim ships: S1-S5 chained per ship, ${String(ships.length)} ships x ${String(SHIP_ARCHETYPES.length)} decks x ${String(runs)} runs`,
  );
  console.log(
    `  the band is ${(SHIP_BAND[0] * 100).toFixed(0)}-${(SHIP_BAND[1] * 100).toFixed(0)}% on the red+blue+prism mean; black-edge is printed, never enforced.`,
  );
  console.log(
    "  it is asserted on the hulls P11 authored; the three legacy hulls are reference readings.",
  );
  let outOfBand = 0;
  for (const ship of ships) {
    const banded: number[] = [];
    for (const archetype of SHIP_ARCHETYPES) {
      const { roll } = campaignRoll(runs, seed, archetype, 0, { shipId: ship.id });
      if (archetype.name !== "black-edge") banded.push(roll.winrate);
      rows.push(
        [
          ship.id,
          archetype.name,
          String(roll.runs),
          roll.winrate.toFixed(3),
          roll.avgSectors.toFixed(2),
          String(shipHullMax(ship.id)),
        ].join(","),
      );
      console.log(
        `  ${ship.id.padEnd(9)} ${archetype.name.padEnd(10)} winrate ${(roll.winrate * 100).toFixed(1).padStart(5)}% · sectors ${roll.avgSectors.toFixed(2)}`,
      );
    }
    const mean = banded.reduce((sum, v) => sum + v, 0) / Math.max(1, banded.length);
    const inBand = mean >= SHIP_BAND[0] && mean <= SHIP_BAND[1];
    const enforced = SHIP_BAND_ENFORCED.includes(ship.id);
    if (!inBand && enforced && MASTERY_ARG === 0) outOfBand += 1;
    console.log(
      `  ${ship.id.padEnd(9)} banded mean ${(mean * 100).toFixed(1)}%${inBand ? "" : enforced && MASTERY_ARG === 0 ? " OUT OF BAND" : enforced ? ` outside the band (diagnostic at mastery ${String(MASTERY_ARG)})` : " outside the band (reference)"}`,
    );
    rows.push(`${ship.id},banded mean,,${mean.toFixed(3)},,`);
  }
  const outPath = writeSimCsv("ships", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (outOfBand > 0) process.exitCode = 1;
};

const PUZZLE_BELL: readonly number[] = [8, 15, 20, 12, 5];

const puzzleModeMain = (runs: number, seed: number, startedAt: number): void => {
  const rows: string[] = [
    "tier,authored,target,medianAttemptWin,medianBudgeted,floor,freeAttempts,paidSteps,inRunEntered,inRunSolveRate,avgAttempts,avgStaked,verdict",
  ];
  const tallies = emptyPuzzleTally();
  for (const archetype of ARCHETYPES) {
    for (let i = 0; i < runs; i += 1) {
      const result = runCampaign(
        deriveSeed(seed, `puzzles:${archetype.name}:${String(i)}`),
        archetype,
        0,
      );
      mergeTallies(tallies, result.puzzleByTier);
    }
  }
  console.log(
    `sim puzzles: ${String(PUZZLES.length)} authored · in-run telemetry over ${String(runs * ARCHETYPES.length)} A0 campaigns`,
  );
  console.log(
    "  tier  n/target  attemptWin  budgeted  floor   entered  solved  attempts  staked",
  );
  let failures = 0;
  for (const tier of [1, 2, 3, 4, 5] as PuzzleTier[]) {
    const authored = PUZZLES.filter((p) => p.tier === tier);
    const target = PUZZLE_BELL[tier - 1] ?? 0;
    const attemptWins = authored
      .map((p) => difficultyOf(p).attemptWin)
      .sort((a, b) => a - b);
    const budgeted = authored
      .map((p) => difficultyOf(p).budgetedSolve)
      .sort((a, b) => a - b);
    const floor = TIER_BANDS.find((b) => b.tier === tier)?.solveFloor ?? 0;
    const stakes = TIER_STAKES[tier];
    const tally = tallies[tier] ?? {
      entered: 0,
      solved: 0,
      attempts: 0,
      paid: 0,
    };
    const solveRate = tally.entered === 0 ? 0 : tally.solved / tally.entered;
    const ok = authored.length === target;
    if (!ok) failures += 1;
    rows.push(
      [
        String(tier),
        String(authored.length),
        String(target),
        median(attemptWins).toFixed(3),
        median(budgeted).toFixed(3),
        floor.toFixed(2),
        String(stakes.freeAttempts),
        String(stakes.paidCosts.length),
        String(tally.entered),
        solveRate.toFixed(3),
        tally.entered === 0 ? "0" : (tally.attempts / tally.entered).toFixed(2),
        tally.entered === 0 ? "0" : (tally.paid / tally.entered).toFixed(1),
        ok ? "ok" : "COUNT_OFF_BELL",
      ].join(","),
    );
    console.log(
      `  T${String(tier)}    ${String(authored.length).padStart(2)}/${String(target).padStart(2)}      ${median(attemptWins).toFixed(3)}      ${median(budgeted).toFixed(3)}    ${floor.toFixed(2)}    ${String(tally.entered).padStart(6)}  ${(solveRate * 100).toFixed(1).padStart(5)}%  ${(tally.entered === 0 ? 0 : tally.attempts / tally.entered).toFixed(2).padStart(7)}  ${(tally.entered === 0 ? 0 : tally.paid / tally.entered).toFixed(1).padStart(6)}${ok ? "" : "  COUNT OFF BELL"}`,
    );
  }
  const maxed = PUZZLES.filter(
    (p) => difficultyOf(p).budgetedSolve >= 0.999 && maxAttempts(p) > 1,
  );
  console.log(
    maxed.length === 0
      ? "  no puzzle is a guaranteed solve inside its budget"
      : `  guaranteed inside budget: ${maxed.map((p) => p.id).join(" ")}`,
  );
  const outPath = writeSimCsv("puzzles", rows, startedAt);
  console.log(
    `sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms — ${String(failures)} tier(s) off the bell`,
  );
};

const S6_ENTRY_MK: MkLevels = {
  weaponA: 3,
  weaponB: 3,
  spinal: 3,
  shields: 3,
  shieldsB: 3,
  engines: 3,
  sensors: 3,
  reactor: 3,
  repairBay: 3,
};

const S6_ENTRY_PERKS: readonly string[] = [
  "targeter",
  "bulkhead",
  "stabilizer",
  "hardenedHull",
  "targetingSuite",
  "refitCrew",
  "piercingRounds",
  "fullRefit",
];

const S6_ENTRY_DICE: readonly string[] = ["aurora", "coreshard", "lodestar"];

const DEEP_BAND: readonly [number, number] = [0.35, 0.75];

const deepModeMain = (runs: number, seed: number, startedAt: number): void => {
  const rows: string[] = [
    "sector,ascension,deck,profile,runs,winrate,avgNodes,avgScrapEarned,avgHullMedian,verdict",
  ];
  console.log(
    `sim deep: sector 6 at entry quality, ${String(ARCHETYPES.length)} decks x ${String(runs)} runs`,
  );
  let outOfBand = 0;
  for (const ascension of [0, 3, 6]) {
    for (const archetype of ARCHETYPES) {
      for (const profile of ["entry", "sectorSweep"] as const) {
        const results: SectorResult[] = [];
        for (let i = 0; i < runs; i += 1) {
          results.push(
            runSweepSector(
              deriveSeed(seed, `deep:${archetype.name}:${profile}:${String(i)}`),
              {
                sector: 6,
                ascension,
                archetype,
                ...(profile === "entry"
                  ? {
                      perks: S6_ENTRY_PERKS,
                      deckExtra: S6_ENTRY_DICE,
                      mkLevels: S6_ENTRY_MK,
                    }
                  : {}),
              },
            ),
          );
        }
        const n = Math.max(1, results.length);
        const avg = (f: (r: SectorResult) => number): number =>
          results.reduce((sum, r) => sum + f(r), 0) / n;
        const winrate = results.filter((r) => r.win).length / n;
        const ok =
          profile !== "entry" ||
          ascension !== 0 ||
          archetype.name === "black-edge" ||
          (winrate >= DEEP_BAND[0] && winrate <= DEEP_BAND[1]);
        if (!ok) outOfBand += 1;
        rows.push(
          [
            "6",
            `A${String(ascension)}`,
            archetype.name,
            profile,
            String(n),
            winrate.toFixed(3),
            avg((r) => r.nodes).toFixed(2),
            avg((r) => r.scrapEarned).toFixed(1),
            avg((r) => r.hullMedian).toFixed(1),
            ok ? "ok" : "OUT_OF_BAND",
          ].join(","),
        );
        console.log(
          `sim deep: A${String(ascension)} ${archetype.name.padEnd(10)} ${profile.padEnd(11)} winrate ${(winrate * 100).toFixed(1)}% · nodes ${avg((r) => r.nodes).toFixed(1)} · scrap +${avg((r) => r.scrapEarned).toFixed(0)}${ok ? "" : " — OUT OF BAND"}`,
        );
      }
    }
  }
  const outPath = writeSimCsv("deep", rows, startedAt);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  console.log(
    outOfBand === 0
      ? `sim deep: every entry-quality row inside the ${String(DEEP_BAND[0] * 100)}-${String(DEEP_BAND[1] * 100)}% band`
      : `sim deep: ${String(outOfBand)} entry-quality row(s) outside the band`,
  );
};

const homeSectorOf = (id: string): number => {
  for (const def of SECTORS) {
    const pooled =
      def.enemyPool.some(([enemyId]) => enemyId === id) ||
      def.elitePool.includes(id) ||
      def.minibossPool.includes(id) ||
      def.bossPool.includes(id) ||
      def.pairPool.some((pair) => pair.includes(id));
    if (pooled) return def.id;
  }
  return 1;
};

interface RosterRow {
  id: string;
  tier: string;
  sector: number;
  archetype: string;
  wins: number;
  runs: number;
  turns: number;
  hullLeft: number;
}

const rosterTierOf = (id: string): string => {
  const def = ENEMY_BY_ID.get(id);
  if (def?.boss === true) return "boss";
  if (def?.miniboss === true) return "miniboss";
  if (def?.elite === true) return "elite";
  return "base";
};

interface RosterEntry {
  hullPct: number;
  tide: number;
  scrap: number;
}

const ROSTER_ENTRY: Readonly<Record<string, RosterEntry>> = {
  base: { hullPct: 100, tide: 0, scrap: 20 },
  elite: { hullPct: 75, tide: 1, scrap: 30 },
  miniboss: { hullPct: 65, tide: 2, scrap: 45 },
  boss: { hullPct: 55, tide: 3, scrap: 60 },
};

const ROSTER_BANDS: Readonly<Record<string, readonly [number, number]>> = {
  base: [0.8, 1],
  elite: [0.55, 1],
  miniboss: [0.45, 0.99],
  boss: [0.3, 0.98],
};

const rosterModeMain = (runs: number, seed: number, startedAt: number): void => {
  const rows: string[] = [
    "id,tier,sector,archetype,runs,wins,winrate,avgTurns,avgHullLeft",
  ];
  const results: RosterRow[] = [];
  let failures = 0;

  for (const def of ALL_ENEMIES) {
    if (def.env === true) continue;
    const sector = homeSectorOf(def.id);
    const tier = rosterTierOf(def.id);
    const entry = ROSTER_ENTRY[tier] ?? { hullPct: 100, tide: 0, scrap: 20 };
    const hullMax = shipHullMax("wanderer");
    const perTier: RosterRow[] = [];
    for (const archetype of ARCHETYPES) {
      let wins = 0;
      let turns = 0;
      let hullLeft = 0;
      for (let i = 0; i < runs; i += 1) {
        const result = simulateBattle(
          [def.id],
          archetype.deck,
          deriveSeed(seed, `roster:${def.id}:${archetype.name}:${String(i)}`),
          {
            mkLevels: archetype.mkLevels,
            modules: [...archetype.modules],
            sectorHpPct: sectorHpPct({ sector }),
            sectorDmgPct: sectorDmgPct({ sector }),
            hull: Math.round((hullMax * entry.hullPct) / 100),
            hullMax,
            runScrap: entry.scrap,
            tide: entry.tide,
          },
        );
        if (result.win) wins += 1;
        turns += result.turns;
        hullLeft += result.hullLeft;
      }
      const row: RosterRow = {
        id: def.id,
        tier,
        sector,
        archetype: archetype.name,
        wins,
        runs,
        turns: turns / runs,
        hullLeft: hullLeft / runs,
      };
      perTier.push(row);
      results.push(row);
      rows.push(
        [
          def.id,
          tier,
          String(sector),
          archetype.name,
          String(runs),
          String(wins),
          (wins / runs).toFixed(3),
          (turns / runs).toFixed(2),
          (hullLeft / runs).toFixed(1),
        ].join(","),
      );
    }
    const total = perTier.reduce((sum, r) => sum + r.wins, 0);
    const totalRuns = perTier.reduce((sum, r) => sum + r.runs, 0);
    const rate = total / Math.max(1, totalRuns);
    const band = ROSTER_BANDS[tier] ?? [0, 1];
    const ceiling = sector === 1 ? 1 : band[1];
    const ok = rate >= band[0] && rate <= ceiling;
    if (!ok) failures += 1;
    console.log(
      `sim roster: ${def.id.padEnd(18)} ${tier.padEnd(8)} S${String(sector)} ${(rate * 100).toFixed(1)}% (band ${(band[0] * 100).toFixed(0)}-${(band[1] * 100).toFixed(0)}) — ${ok ? "ok" : "OUT OF BAND"}`,
    );
  }

  console.log("\nsim roster: boss-pair fairness (±5pp inside a sector)");
  let unfair = 0;
  for (const def of SECTORS) {
    const rates = def.bossPool.map((id) => {
      const rowsFor = results.filter((r) => r.id === id);
      const wins = rowsFor.reduce((sum, r) => sum + r.wins, 0);
      const total = rowsFor.reduce((sum, r) => sum + r.runs, 0);
      return { id, rate: total === 0 ? 0 : wins / total };
    });
    const spread =
      Math.max(...rates.map((r) => r.rate)) - Math.min(...rates.map((r) => r.rate));
    const ok = spread <= 0.05;
    if (!ok) unfair += 1;
    console.log(
      `  S${String(def.id)} ${rates.map((r) => `${r.id} ${(r.rate * 100).toFixed(1)}%`).join(" vs ")} — spread ${(spread * 100).toFixed(1)}pp ${ok ? "ok" : "UNFAIR"}`,
    );
  }

  const outPath = writeSimCsv("roster", rows, startedAt);
  console.log(
    `sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms — ${String(failures)} out of band, ${String(unfair)} unfair pair(s)`,
  );
  if (failures > 0 || unfair > 0) process.exitCode = 1;
};

type AxisPolicy = "stability" | "resonance" | "greedy";

const optionAxisSum = (option: EventOption): number => {
  const lists = allOutcomes(option);
  if (lists.length === 0) return 0;
  const total = lists.reduce(
    (sum, outcome) =>
      sum +
      outcome.effects.reduce(
        (acc, effect) => (effect.k === "axis" ? acc + effect.n : acc),
        0,
      ),
    0,
  );
  return total / lists.length;
};

const pickByPolicy = (
  def: EventDef,
  policy: AxisPolicy,
  stream: ReturnType<typeof createStream>,
): number => {
  const deltas = def.options.map(optionAxisSum);
  if (policy === "greedy") return stream.pick(deltas);
  const best = policy === "stability" ? Math.max(...deltas) : Math.min(...deltas);
  return policy === "stability" ? Math.max(0, best) : Math.min(0, best);
};

interface AxisRow {
  policy: AxisPolicy;
  finals: number[];
  choiceTotal: number;
  driftTotal: number;
  events: number;
}

const eventNodesFor = (sector: number, seed: number): number => {
  const map = generateSectorMap(
    createStream(deriveSeed(seed, `map:${String(sector)}`)),
    sector,
    { bossAsGate: false, noShops: false },
  );
  return map.nodes.filter(
    (node) => node.type === "event" || node.type === "beacon",
  ).length;
};

const simulateAxisRun = (seed: number, policy: AxisPolicy, row: AxisRow): number => {
  let axis = 0;
  let driftSpent = 0;
  const seen: string[] = [];
  for (let sector = 1; sector <= SECTORS.length; sector += 1) {
    const nodes = eventNodesFor(sector, seed);
    row.events += nodes;
    for (let n = 0; n < nodes; n += 1) {
      const stream = createStream(deriveSeed(seed, `ev:${String(sector)}:${String(n)}`));
      const ctx: EventContext = { sector, axis, flags: {}, seenEvents: seen };
      const kind = n === 0 ? "beacon" : "event";
      const def =
        pickEvent(ALL_EVENTS, ctx, kind, stream) ??
        pickEvent(ALL_EVENTS, ctx, "event", stream);
      if (def === null) continue;
      seen.push(def.id);
      const delta = pickByPolicy(def, policy, stream);
      row.choiceTotal += delta;
      axis = Math.max(-10, Math.min(10, axis + delta));
    }
    const drift = driftAllowed(sectorDriftDelta(9, 0, 9, 0), driftSpent);
    driftSpent += Math.abs(drift);
    row.driftTotal += drift;
    axis = Math.max(-10, Math.min(10, axis + drift));
  }
  return axis;
};

const axisModeMain = (runs: number, seed: number, startedAt: number): void => {
  const rows: AxisRow[] = (["stability", "resonance", "greedy"] as const).map(
    (policy) => ({ policy, finals: [], choiceTotal: 0, driftTotal: 0, events: 0 }),
  );
  for (const row of rows) {
    for (let i = 0; i < runs; i += 1) {
      row.finals.push(simulateAxisRun(seed + i, row.policy, row));
    }
  }
  console.log(
    `sim: axis — ${String(runs)} runs/policy · drift cap ${String(DRIFT_RUN_CAP)} · mono-black deck throughout`,
  );
  console.log(
    "  policy      mean   min   max   |axis|>=3   choice/run   drift/run",
  );
  const csv = [
    "policy,mean,min,max,reachPct,choicePerRun,driftPerRun",
  ];
  for (const row of rows) {
    const mean = row.finals.reduce((a, b) => a + b, 0) / row.finals.length;
    const min = Math.min(...row.finals);
    const max = Math.max(...row.finals);
    const reach =
      (row.finals.filter((v) => Math.abs(v) >= 3).length / row.finals.length) *
      100;
    const perRun = row.choiceTotal / runs;
    const driftPerRun = row.driftTotal / runs;
    console.log(
      `  ${row.policy.padEnd(11)} ${mean.toFixed(2).padStart(5)} ${String(min).padStart(5)} ${String(max).padStart(5)} ${`${reach.toFixed(0)}%`.padStart(10)} ${perRun.toFixed(2).padStart(12)} ${driftPerRun.toFixed(2).padStart(11)}`,
    );
    csv.push(
      `${row.policy},${mean.toFixed(2)},${String(min)},${String(max)},${reach.toFixed(0)},${perRun.toFixed(2)},${driftPerRun.toFixed(2)}`,
    );
  }
  const outPath = writeSimCsvAs(`axis-${String(seed)}.csv`, csv);
  console.log(
    `sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`,
  );
};

interface CareerRun {
  sectorsCleared: number;
  nodes: number;
  elites: number;
  minibosses: number;
  bosses: number;
  hullPct: number;
  beacons: number;
  newDice: number;
  contractStars: number;
}

type CareerProfile = "learning" | "mixed" | "ace";

const careerRun = (profile: CareerProfile, index: number): CareerRun => {
  const deep = (
    sectorsCleared: number,
    nodes: number,
    elites: number,
    minibosses: number,
    bosses: number,
    hullPct: number,
    beacons: number,
    newDice: number,
  ): CareerRun => ({
    sectorsCleared,
    nodes,
    elites,
    minibosses,
    bosses,
    hullPct,
    beacons,
    newDice,
    contractStars: 0,
  });
  if (profile === "ace") return deep(5, 60, 12, 5, 5, 70, 5, index < 12 ? 4 : 1);
  if (profile === "learning") {
    if (index < 8) return deep(1, 14, 2, 1, 1, 0, 0, index < 6 ? 3 : 1);
    if (index < 20) return deep(2, 26, 4, 2, 2, 0, 1, index < 14 ? 2 : 1);
    if (index < 34) return deep(3, 38, 7, 3, 3, 0, 2, 1);
    return deep(4, 50, 10, 4, 4, 0, 3, 1);
  }
  if (index < 4) return deep(1, 14, 2, 1, 1, 0, 0, 3);
  if (index < 10) return deep(3, 30, 5, 2, 2, 0, 1, 2);
  if (index < 18) return deep(4, 44, 8, 4, 3, 0, 3, 1);
  return deep(5, 60, 12, 5, 5, 62, 5, index < 26 ? 1 : 0);
};

interface CareerTally {
  runs: number;
  xp: number;
  shards: number;
  bySource: Record<string, number>;
}

const RARITY_ORDER = ["common", "uncommon", "rare", "legendary"] as const;

const findShardsFor = (count: number, offset: number): number => {
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    const rarity = RARITY_ORDER[(offset + i) % RARITY_ORDER.length] ?? "common";
    total += FIRST_FIND_SHARDS[rarity] ?? 0;
  }
  return total;
};

const walkCareer = (profile: CareerProfile, maxRuns: number): CareerTally => {
  const tally: CareerTally = {
    runs: 0,
    xp: 0,
    shards: 0,
    bySource: {
      sectors: 0,
      beacons: 0,
      firstEnding: 0,
      hullClear: 0,
      streak: 0,
      ascension: 0,
      bossFirstKill: 0,
      finds: 0,
    },
  };
  let streak = 0;
  let endingsSeen = 0;
  const bossKills = new Set<number>();
  let findOffset = 0;
  for (let i = 0; i < maxRuns; i += 1) {
    const run = careerRun(profile, i);
    const win = run.sectorsCleared >= 5;
    streak = win ? streak + 1 : 0;
    const firstEnding = win && endingsSeen < 4;
    if (firstEnding) endingsSeen += 1;
    const breakdown = shardBreakdown({
      win,
      sectorsCleared: run.sectorsCleared,
      beacons: run.beacons,
      hullPct: run.hullPct,
      firstEnding,
      streak,
      ascension: 0,
      deepClear: false,
    });
    let bossBonus = 0;
    for (let sector = 1; sector <= run.bosses; sector += 1) {
      if (bossKills.has(sector)) continue;
      bossKills.add(sector);
      bossBonus += bossFirstKillShards(sector);
    }
    const finds = findShardsFor(run.newDice, findOffset);
    findOffset += run.newDice;
    tally.runs = i + 1;
    tally.xp += runXp({
      nodes: run.nodes,
      elites: run.elites,
      minibosses: run.minibosses,
      bosses: run.bosses,
      contractStars: run.contractStars,
    });
    tally.shards += breakdown.total + bossBonus + finds;
    tally.bySource.sectors = (tally.bySource.sectors ?? 0) + breakdown.sectors;
    tally.bySource.beacons = (tally.bySource.beacons ?? 0) + breakdown.beacons;
    tally.bySource.firstEnding =
      (tally.bySource.firstEnding ?? 0) + breakdown.firstEnding;
    tally.bySource.hullClear =
      (tally.bySource.hullClear ?? 0) + breakdown.hullClear;
    tally.bySource.streak = (tally.bySource.streak ?? 0) + breakdown.streak;
    tally.bySource.ascension =
      (tally.bySource.ascension ?? 0) + breakdown.ascension;
    tally.bySource.bossFirstKill =
      (tally.bySource.bossFirstKill ?? 0) + bossBonus;
    tally.bySource.finds = (tally.bySource.finds ?? 0) + finds;
    if (levelFromTotalXp(tally.xp) >= MAX_LEVEL) break;
  }
  return tally;
};

const L50_BAND: readonly [number, number] = [25, 35];
const L50_SLACK = 0.1;

const metaModeMain = (_runs: number, _seed: number, startedAt: number): void => {
  const profiles: readonly CareerProfile[] = ["ace", "mixed", "learning"];
  const CAP = 200;
  console.log(
    `sim: meta — L50 needs ${String(totalXpForLevel(MAX_LEVEL))} xp · band ${String(L50_BAND[0])}-${String(L50_BAND[1])} mixed runs ±${String(Math.round(L50_SLACK * 100))}%`,
  );
  console.log("  profile     runs to L50   xp/run   shards at L50   shards/run");
  const rows: { profile: CareerProfile; tally: CareerTally }[] = [];
  for (const profile of profiles) {
    const tally = walkCareer(profile, CAP);
    rows.push({ profile, tally });
    console.log(
      `  ${profile.padEnd(11)} ${String(tally.runs).padStart(11)} ${(tally.xp / tally.runs).toFixed(0).padStart(8)} ${String(tally.shards).padStart(15)} ${(tally.shards / tally.runs).toFixed(0).padStart(12)}`,
    );
  }

  const mixed = rows.find((row) => row.profile === "mixed");
  let outOfBand = false;
  if (mixed !== undefined) {
    const low = L50_BAND[0] * (1 - L50_SLACK);
    const high = L50_BAND[1] * (1 + L50_SLACK);
    outOfBand = mixed.tally.runs < low || mixed.tally.runs > high;
    console.log(
      `  mixed L50 pace ${String(mixed.tally.runs)} runs — ${outOfBand ? "OUT OF BAND" : "in band"} (${low.toFixed(1)}-${high.toFixed(1)})`,
    );
    console.log("  shard income by source (mixed career to L50):");
    const total = mixed.tally.shards;
    for (const [source, value] of Object.entries(mixed.tally.bySource)) {
      if (value === 0) continue;
      console.log(
        `    ${source.padEnd(14)} ${String(value).padStart(6)}  ${((value / total) * 100).toFixed(1).padStart(5)}%`,
      );
    }
  }

  const diceFull = ALL_DICE.reduce(
    (sum, die) => sum + META_DIE_PRICE[die.rarity],
    0,
  );
  const diceMet = ALL_DICE.reduce(
    (sum, die) =>
      sum +
      Math.round(
        (META_DIE_PRICE[die.rarity] * (100 - ENCOUNTER_DISCOUNT_PCT)) / 100,
      ),
    0,
  );
  const ships = PLAYABLE_SHIPS.reduce((sum, ship) => sum + ship.price, 0);
  const themes = THEMES.reduce((sum, theme) => sum + theme.price, 0);
  const engravings = ENGRAVINGS.reduce((sum, def) => sum + def.price, 0);
  const respecs = RESPEC_SHARD_COST * 10;
  console.log("  shard sinks:");
  const sinks: readonly [string, number][] = [
    [`all ${String(ALL_DICE.length)} dice (full price)`, diceFull],
    [`all ${String(ALL_DICE.length)} dice (all met, −30%)`, diceMet],
    ["ships", ships],
    ["themes", themes],
    ["one of every engraving", engravings],
    ["ten respecs before L50", respecs],
  ];
  for (const [label, value] of sinks) {
    console.log(`    ${label.padEnd(30)} ${String(value).padStart(7)}`);
  }

  if (mixed !== undefined) {
    const perRun = mixed.tally.shards / mixed.tally.runs;
    console.log(
      `  affordability horizon at ${perRun.toFixed(0)} shards/run: full ${String(Math.ceil(diceFull / perRun))} runs · all met ${String(Math.ceil(diceMet / perRun))} runs`,
    );
  }

  const csv = ["profile,runsToL50,xpPerRun,shardsAtL50,shardsPerRun"];
  for (const row of rows) {
    csv.push(
      `${row.profile},${String(row.tally.runs)},${(row.tally.xp / row.tally.runs).toFixed(0)},${String(row.tally.shards)},${(row.tally.shards / row.tally.runs).toFixed(0)}`,
    );
  }
  const outPath = writeSimCsvAs("meta-curve.csv", csv);
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (outOfBand) process.exitCode = 1;
};

const FIRE_MODE_CARRIERS: readonly string[] = Object.keys(MODULE_FIRE_MODE);

const FIRE_MODE_WEAPON_MK: MkLevels = { weaponA: 3, weaponB: 3 };

const FIRE_DOMINANT_PCT = DOMINANT_PICK_PCT;

interface FireCell {
  armed: ModeTally;
  offered: ModeTally;
}

const emptyFireCell = (): FireCell => ({ armed: {}, offered: {} });

const mergeTally = (into: ModeTally, from: ModeTally): void => {
  for (const id of FIRE_MODE_IDS) {
    const n = from[id];
    if (n !== undefined) into[id] = (into[id] ?? 0) + n;
  }
};

const shareOf = (cell: FireCell, mode: FireModeId): number => {
  const offers = cell.offered[mode] ?? 0;
  return offers === 0 ? 0 : (cell.armed[mode] ?? 0) / offers;
};

const fireModeMain = (runs: number, seed: number, startedAt: number): void => {
  const bySector = new Map<number, string[]>();
  for (const def of ALL_ENEMIES) {
    if (def.env === true) continue;
    const sector = homeSectorOf(def.id);
    bySector.set(sector, [...(bySector.get(sector) ?? []), def.id]);
  }
  const hullMax = shipHullMax("wanderer");
  const total = emptyFireCell();
  const sectorCells = new Map<number, FireCell>();
  let battles = 0;

  for (const [sector, ids] of [...bySector.entries()].sort(
    (a, b) => a[0] - b[0],
  )) {
    const cell = emptyFireCell();
    for (const [index, id] of ids.entries()) {
      const partner = ids[(index + 1) % ids.length];
      const encounters: string[][] = [[id]];
      if (partner !== undefined && partner !== id) encounters.push([id, partner]);
      const tier = rosterTierOf(id);
      const entry = ROSTER_ENTRY[tier] ?? { hullPct: 100, tide: 0, scrap: 20 };
      for (const enemyIds of encounters) {
        for (const archetype of ARCHETYPES) {
          for (let i = 0; i < runs; i += 1) {
            const result = simulateBattle(
              enemyIds,
              archetype.deck,
              deriveSeed(
                seed,
                `fire:${enemyIds.join("+")}:${archetype.name}:${String(i)}`,
              ),
              {
                mkLevels: FIRE_MODE_WEAPON_MK,
                modules: [...FIRE_MODE_CARRIERS],
                sectorHpPct: sectorHpPct({ sector }),
                sectorDmgPct: sectorDmgPct({ sector }),
                hull: Math.round((hullMax * entry.hullPct) / 100),
                hullMax,
                runScrap: entry.scrap,
                tide: entry.tide,
              },
            );
            battles += 1;
            mergeTally(cell.armed, result.modeArmed);
            mergeTally(cell.offered, result.modeOffered);
          }
        }
      }
    }
    sectorCells.set(sector, cell);
    mergeTally(total.armed, cell.armed);
    mergeTally(total.offered, cell.offered);
  }

  const acquired = FIRE_MODE_IDS.filter((id) => id !== DIRECT.id);
  const observations = total.offered[DIRECT.id] ?? 0;
  console.log(
    `sim fire: mode arming share over ${String(battles)} battles — every mode unlocked (weapons Mk3 + the ${String(FIRE_MODE_CARRIERS.length)} carriers)`,
  );
  console.log(
    `  the denominator is one weapon slot on one turn with two or more legal modes: ${String(observations)} such slot-turns`,
  );
  console.log(
    `  bound: no acquired mode armed on more than ${String(FIRE_DOMINANT_PCT)}% of the turns where it is available and legal (DESIGN 6.7, band 16)`,
  );
  for (const mode of FIRE_MODE_IDS) {
    const offers = total.offered[mode] ?? 0;
    const arms = total.armed[mode] ?? 0;
    const pct = shareOf(total, mode) * 100;
    const verdict =
      mode === DIRECT.id
        ? "baseline, unchecked"
        : offers === 0
          ? "never offered"
          : pct > FIRE_DOMINANT_PCT
            ? `DOMINANT (>${String(FIRE_DOMINANT_PCT)}%)`
            : "ok";
    console.log(
      `  ${mode.padEnd(11)} armed ${String(arms).padStart(6)} of ${String(offers).padStart(6)} offers · ${pct.toFixed(1).padStart(5)}% · ${verdict}`,
    );
  }

  console.log("  per act (acquired modes only)");
  for (const [sector, cell] of [...sectorCells.entries()].sort(
    (a, b) => a[0] - b[0],
  )) {
    console.log(
      `    S${String(sector)} ${acquired
        .map((mode) => `${mode} ${(shareOf(cell, mode) * 100).toFixed(0)}%`)
        .join(" · ")}`,
    );
  }

  const rows = ["mode,offered,armed,share"];
  for (const mode of FIRE_MODE_IDS) {
    rows.push(
      `${mode},${String(total.offered[mode] ?? 0)},${String(total.armed[mode] ?? 0)},${shareOf(total, mode).toFixed(3)}`,
    );
  }
  const outPath = writeSimCsv("fire", rows, startedAt);

  const dominant = acquired.filter(
    (mode) =>
      (total.offered[mode] ?? 0) > 0 &&
      shareOf(total, mode) * 100 > FIRE_DOMINANT_PCT,
  );
  const unreached = acquired.filter((mode) => (total.offered[mode] ?? 0) === 0);
  console.log(
    dominant.length === 0
      ? `  no acquired mode is armed on more than ${String(FIRE_DOMINANT_PCT)}% of the turns where it is legal`
      : `  DOMINANT: ${dominant.map((mode) => `${mode} ${(shareOf(total, mode) * 100).toFixed(1)}%`).join(" · ")}`,
  );
  if (unreached.length > 0) {
    console.log(`  NEVER OFFERED: ${unreached.join(" · ")}`);
  }
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (dominant.length > 0 || unreached.length > 0) process.exitCode = 1;
};

const CREW_BAND_PP = 8;

interface CrewArm {
  winrate: number;
  fired: number;
  ready: number;
}

const crewArm = (
  sector: number,
  runs: number,
  seed: number,
  officers: readonly string[],
): CrewArm => {
  let wins = 0;
  let total = 0;
  let fired = 0;
  let ready = 0;
  for (const archetype of LADDER_DECKS) {
    for (let i = 0; i < runs; i += 1) {
      const { result, state } = runSweepSectorWithState(
        deriveSeed(
          seed,
          `crew:${String(sector)}:${archetype.name}:${String(i)}`,
        ),
        {
          sector,
          ascension: 0,
          archetype,
          chartPicks: MID_COLLECTION_PICKS,
          officers,
          officerLock: true,
        },
      );
      total += 1;
      if (result.win) wins += 1;
      for (const id of officers) {
        fired += state.activeFired[id] ?? 0;
        ready += state.activeReady[id] ?? 0;
      }
    }
  }
  return {
    winrate: wins / Math.max(1, total),
    fired,
    ready,
  };
};

const crewModeMain = (runs: number, seed: number, startedAt: number): void => {
  const only = Number(getArg('sector', '0'));
  const roster =
    OFFICER_FORCED === undefined ? OFFICER_IDS : [OFFICER_FORCED];
  console.log(
    `sim crew: best officer against an empty cabin — mid collection, red+blue, ${String(runs)} runs per deck per arm per act`,
  );
  console.log(
    `  bound: no officer is worth more than +${String(CREW_BAND_PP)}pp of act winrate against an empty cabin (DESIGN 9.10, band 16)`,
  );
  const rows: string[] = [
    'sector,officer,active,winrate,baseline,deltaPp,firedPerRun,readyPerRun,verdict',
  ];
  let over = 0;
  for (const sector of SECTORS.map((def) => def.id)) {
    if (only > 0 && sector !== only) continue;
    const base = crewArm(sector, runs, seed, []);
    console.log(
      `  S${String(sector)} empty cabin ${(base.winrate * 100).toFixed(1).padStart(5)}%`,
    );
    for (const id of roster) {
      const arm = crewArm(sector, runs, seed, [id]);
      const delta = Number(((arm.winrate - base.winrate) * 100).toFixed(1));
      const runsInCell = runs * LADDER_DECKS.length;
      const firedPerRun = arm.fired / Math.max(1, runsInCell);
      const readyPerRun = arm.ready / Math.max(1, runsInCell);
      const bad = delta > CREW_BAND_PP;
      if (bad) over += 1;
      const active = officerDef(id)?.active.id ?? '?';
      console.log(
        `    ${id.padEnd(10)} ${active.padEnd(10)} ${(arm.winrate * 100).toFixed(1).padStart(5)}% · ${delta >= 0 ? '+' : ''}${delta.toFixed(1)}pp · fired ${firedPerRun.toFixed(2)}/run of ${readyPerRun.toFixed(2)} ready — ${bad ? `OVER +${String(CREW_BAND_PP)}pp` : 'ok'}`,
      );
      rows.push(
        [
          String(sector),
          id,
          active,
          arm.winrate.toFixed(3),
          base.winrate.toFixed(3),
          delta.toFixed(1),
          firedPerRun.toFixed(3),
          readyPerRun.toFixed(3),
          bad ? 'OVER_BAND' : 'ok',
        ].join(','),
      );
    }
  }
  const outPath = writeSimCsv("crew", rows, startedAt);
  console.log(
    over === 0
      ? `  no officer is worth more than +${String(CREW_BAND_PP)}pp of act winrate`
      : `  OVER BAND: ${String(over)} officer-act cell(s) above +${String(CREW_BAND_PP)}pp`,
  );
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (over > 0) process.exitCode = 1;
};

const ECHO_BAND_PP = 8;

const ECHO_PROBE_RUNS = 40;

const ECHO_UNPRICEABLE: ReadonlyMap<string, string> = new Map([
  ["readout", "information only — nothing in this harness reads an enemy card"],
  ["echolocation", "information only — the walk has no fog or reveal term"],
  ["pathGhost", "information only — the walk has no preview term"],
  ["veto", "no Fate roll in this harness; an event's own hull loss can kill here and the veto catches it once; too rare to price"],
]);

const ECHO_RARE_READERS: ReadonlySet<string> = new Set(["veto"]);

interface EchoArm {
  winrate: number;
  fired: number;
  ready: number;
  digest: number;
  passive: boolean;
}

const foldResult = (acc: number, result: SectorResult): number => {
  const value =
    (result.win ? 1 : 0) * 7 +
    result.deathRow * 13 +
    result.nodes * 17 +
    result.kills * 23 +
    Math.round(result.scrapEarned) * 29 +
    Math.round(result.hullMedian * 10) * 31;
  return (acc * 31 + value) % 2147483647;
};

const echoArm = (
  sector: number,
  runs: number,
  seed: number,
  echo: EchoNodeId | null,
): EchoArm => {
  let wins = 0;
  let total = 0;
  let fired = 0;
  let ready = 0;
  let digest = 0;
  const runScoped = echo !== null && echoSoftLands(echo);
  const passive =
    echo !== null && !runScoped && !echoIsBattleActive(echo);
  for (const archetype of LADDER_DECKS) {
    for (let i = 0; i < runs; i += 1) {
      const { result, state } = runSweepSectorWithState(
        deriveSeed(
          seed,
          `echo:${String(sector)}:${archetype.name}:${String(i)}`,
        ),
        {
          sector,
          ascension: 0,
          archetype,
          chartPicks: MID_COLLECTION_PICKS,
          echo,
          officers: [],
          officerLock: true,
        },
      );
      total += 1;
      if (result.win) wins += 1;
      digest = foldResult(digest, result);
      if (echo === null || passive) continue;
      if (runScoped) {
        ready += 1;
        if (state.echoUsed) fired += 1;
        continue;
      }
      fired += state.activeFired[echoToken(echo)] ?? 0;
      ready += state.activeReady[echoToken(echo)] ?? 0;
    }
  }
  return {
    winrate: wins / Math.max(1, total),
    fired,
    ready,
    digest,
    passive,
  };
};

const echoModeMain = (runs: number, seed: number, startedAt: number): void => {
  const only = Number(getArg("sector", "0"));
  const roster = ECHO_FORCED === undefined ? ECHO_NODE_IDS : [ECHO_FORCED];
  console.log(
    `sim echo: best equipped node against an empty slot — mid collection, red+blue, no officers, ${String(runs)} runs per deck per arm per act`,
  );
  console.log(
    `  bound: no equipped Echo node is worth more than +${String(ECHO_BAND_PP)}pp of act winrate against an empty slot (DESIGN 12.9, band 16)`,
  );
  console.log(
    `  ${String(ECHO_UNPRICEABLE.size)} node(s) are not priced in this harness: their cells are printed UNCHECKED, never as a pass, and all but the known rare readers (${[...ECHO_RARE_READERS].join(", ")}) are proven inert over ${String(ECHO_PROBE_RUNS)} runs per deck`,
  );
  const rows: string[] = [
    "sector,node,branch,winrate,baseline,deltaPp,firedPerRun,readyPerRun,verdict,note",
  ];
  let over = 0;
  let leaks = 0;
  let rareMoves = 0;
  for (const sector of SECTORS.map((def) => def.id)) {
    if (only > 0 && sector !== only) continue;
    const base = echoArm(sector, runs, seed, null);
    const probeBase = echoArm(sector, ECHO_PROBE_RUNS, seed, null);
    console.log(
      `  S${String(sector)} empty slot ${(base.winrate * 100).toFixed(1).padStart(5)}%`,
    );
    for (const id of roster) {
      const branch = echoNodeDef(id)?.branch ?? "?";
      const reason = ECHO_UNPRICEABLE.get(id);
      if (reason !== undefined) {
        const probe = echoArm(sector, ECHO_PROBE_RUNS, seed, id);
        const inert = probe.digest === probeBase.digest;
        const rare = ECHO_RARE_READERS.has(id);
        if (!inert && rare) rareMoves += 1;
        if (!inert && !rare) leaks += 1;
        const moved = rare ? "; it moved this act's probe walk, as a known rare reader may" : " - LEAK: this node now moves the walk and must be measured";
        console.log(
          `    ${id.padEnd(12)} ${branch.padEnd(10)}      - · UNCHECKED: ${reason}${inert ? "" : moved}`,
        );
        rows.push(
          [
            String(sector),
            id,
            branch,
            "",
            "",
            "",
            "",
            "",
            inert || rare ? "unchecked" : "LEAK",
            reason,
          ].join(","),
        );
        continue;
      }
      const arm = echoArm(sector, runs, seed, id);
      const delta = Number(((arm.winrate - base.winrate) * 100).toFixed(1));
      const runsInCell = runs * LADDER_DECKS.length;
      const firedPerRun = arm.fired / Math.max(1, runsInCell);
      const readyPerRun = arm.ready / Math.max(1, runsInCell);
      const bad = delta > ECHO_BAND_PP;
      if (bad) over += 1;
      const use = arm.passive
        ? "passive, always on"
        : `fired ${firedPerRun.toFixed(2)}/run of ${readyPerRun.toFixed(2)} ready`;
      console.log(
        `    ${id.padEnd(12)} ${branch.padEnd(10)} ${(arm.winrate * 100).toFixed(1).padStart(5)}% · ${delta >= 0 ? "+" : ""}${delta.toFixed(1)}pp · ${use} — ${bad ? `OVER +${String(ECHO_BAND_PP)}pp` : "ok"}`,
      );
      rows.push(
        [
          String(sector),
          id,
          branch,
          arm.winrate.toFixed(3),
          base.winrate.toFixed(3),
          delta.toFixed(1),
          arm.passive ? "" : firedPerRun.toFixed(3),
          arm.passive ? "" : readyPerRun.toFixed(3),
          bad ? "OVER_BAND" : "ok",
          "",
        ].join(","),
      );
    }
  }
  const outPath = writeSimCsv("echo", rows, startedAt);
  console.log(
    over === 0
      ? `  no measured node is worth more than +${String(ECHO_BAND_PP)}pp of act winrate`
      : `  OVER BAND: ${String(over)} node-act cell(s) above +${String(ECHO_BAND_PP)}pp`,
  );
  console.log(
    leaks > 0
      ? `  LEAK: ${String(leaks)} unchecked node-act cell(s) now move the walk`
      : rareMoves > 0
        ? `  every unchecked node is inert in this harness but the known rare readers, which moved ${String(rareMoves)} probe walk(s)`
        : "  every unchecked node is still provably inert in this harness",
  );
  console.log(`sim: wrote ${outPath} in ${String(Date.now() - startedAt)} ms`);
  if (over > 0 || leaks > 0) process.exitCode = 1;
};

interface SimMode {
  readonly runs: number;
  readonly main: (runs: number, seed: number, startedAt: number) => void;
}

const BATTLE_MODE: SimMode = { runs: 1000, main: battleModeMain };

const MODES: Readonly<Record<string, SimMode>> = {
  run: { runs: 300, main: runModeMain },
  drift: { runs: 1000, main: driftModeMain },
  gate: { runs: 1000, main: gateModeMain },
  sweep: { runs: 500, main: sweepModeMain },
  ladder: { runs: 200, main: ladderModeMain },
  perks: { runs: 60, main: perkModeMain },
  economy: { runs: 200, main: economyModeMain },
  roster: { runs: 40, main: rosterModeMain },
  deep: { runs: 300, main: deepModeMain },
  s6: { runs: 300, main: deepModeMain },
  campaign: { runs: 200, main: campaignModeMain },
  unwinnable: { runs: 300, main: unwinnableModeMain },
  chart: { runs: 300, main: chartModeMain },
  levels: { runs: 200, main: levelsModeMain },
  ships: { runs: 200, main: shipsModeMain },
  puzzles: { runs: 60, main: puzzleModeMain },
  dice: { runs: 200, main: diceModeMain },
  fire: { runs: 20, main: fireModeMain },
  crew: { runs: 200, main: crewModeMain },
  echo: { runs: 200, main: echoModeMain },
  axis: { runs: 200, main: axisModeMain },
  meta: { runs: 1000, main: metaModeMain },
  battle: BATTLE_MODE,
};

const main = (): void => {
  const startedAt = Date.now();
  const mode = getArg("mode", "battle");
  const entry = MODES[mode] ?? BATTLE_MODE;
  const runs = Number(getArg("runs", String(entry.runs)));
  const seed = Number(getArg("seed", "7"));
  if (!Number.isFinite(runs) || runs <= 0) {
    console.error(`sim: invalid --runs "${getArg("runs", "1000")}"`);
    process.exit(1);
  }
  entry.main(runs, seed, startedAt);
};

main();
