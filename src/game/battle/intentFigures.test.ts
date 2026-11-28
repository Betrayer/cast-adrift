import { describe, expect, it } from "vitest";
import { harnessEnemy, harnessSnap } from "@/game/battle/battleHarness";
import { boardIntentSteps, enemyIntentSteps, stepFigures } from "@/game/battle/intentFigures";
import { resolveEnemyPhase } from "@/game/battle/resolver";
import { enemyForecast, mitigationOf } from "@/game/battle/view/forecast";
import { createStream } from "@/services/rng";
import type { BattleSnapshot, EnemyState, SubsystemState } from "@/types/battle";
import type { Intent } from "@/types/content";

const board = (
  defId: string,
  intent: Intent,
  over: Partial<BattleSnapshot> = {},
  enemyOver: Partial<EnemyState> = {},
): { snapshot: BattleSnapshot; enemy: EnemyState } => {
  const snapshot = harnessSnap([], {
    enemies: [harnessEnemy({ defId, nextIntent: intent, ...enemyOver })],
    ...over,
  });
  const enemy = snapshot.enemies[0];
  if (enemy === undefined) throw new Error("missing enemy");
  return { snapshot, enemy };
};

const bodyFigures = (snapshot: BattleSnapshot, enemy: EnemyState) =>
  stepFigures(enemyIntentSteps(snapshot, enemy), null);

const part = (id: string, nextIntent: Intent, over: Partial<SubsystemState> = {}): SubsystemState => ({
  id,
  key: "turret",
  hp: 9,
  hpMax: 9,
  nextIntent,
  ...over,
});

const cantorBoard = (turn: number): { snapshot: BattleSnapshot; brute: EnemyState } => {
  const brute = harnessEnemy({ id: "brute", defId: "riftBrute", nextIntent: { t: "attack", n: 8 } });
  const cantor = harnessEnemy({
    id: "cantor",
    defId: "choirCantor",
    nextIntent: { t: "healAllies", n: 6 },
    subsystems: [{ id: "hymn", key: "hymn", hp: 9, hpMax: 9, aura: "chargeAllies" }],
  });
  const snapshot = harnessSnap([], {
    enemies: [brute, cantor],
    targetId: "brute",
    turn,
    sectorDmgPct: 100,
  });
  const first = snapshot.enemies[0];
  if (first === undefined) throw new Error("missing enemy");
  return { snapshot, brute: first };
};

const volleyBoard = (): BattleSnapshot =>
  board("raiderAlpha", { t: "attack", n: 8 }, {}, {
    statuses: { charge: 1, jam: 1 },
    subsystems: [part("turret-a", { t: "attack", n: 4 }), part("turret-b", { t: "multi", n: 2, k: 2 })],
  }).snapshot;

const hiddenSparkBoard = (): BattleSnapshot =>
  harnessSnap([], {
    ascension: 13,
    turn: 3,
    sectorDmgPct: 170,
    enemies: [
      harnessEnemy({
        id: "enemy-0",
        defId: "choirCantor",
        nextIntent: { t: "healAllies", n: 6 },
        subsystems: [{ id: "hymn", key: "hymn", hp: 9, hpMax: 9, aura: "chargeAllies" }],
      }),
      harnessEnemy({ id: "enemy-1", defId: "sparkMote", nextIntent: { t: "attack", n: 2 }, statuses: { jam: 1 } }),
    ],
  });

describe("an intent's figures are the hits the enemy phase will land", () => {
  it("scales a regular's attack by the act's multiplier", () => {
    const { snapshot, enemy } = board("riftBrute", { t: "attack", n: 8 }, { sectorDmgPct: 100 });
    expect(bodyFigures(snapshot, enemy)).toEqual({ perHit: 16, hits: 1, total: 16 });
  });

  it("scales every hit of a volley and sums them", () => {
    const { snapshot, enemy } = board("foldVeil", { t: "multi", n: 5, k: 3 }, { sectorDmgPct: 100 });
    expect(bodyFigures(snapshot, enemy)).toEqual({ perHit: 10, hits: 3, total: 30 });
  });

  it("counts the tide inside the multiplier, as the hit does", () => {
    const { snapshot, enemy } = board("riftBrute", { t: "attack", n: 8 }, { sectorDmgPct: 100, tide: 2 });
    expect(bodyFigures(snapshot, enemy)?.perHit).toBe(20);
  });

  it("leaves an authored enemy's hit at its own number", () => {
    const { snapshot, enemy } = board("riftMaw", { t: "attack", n: 8 }, { sectorDmgPct: 100 });
    expect(bodyFigures(snapshot, enemy)?.perHit).toBe(8);
  });

  it("has no figures for an intent that lands no hit", () => {
    const { snapshot, enemy } = board("riftBrute", { t: "shield", n: 5 }, { sectorDmgPct: 100 });
    expect(bodyFigures(snapshot, enemy)).toBeNull();
  });

  it("counts the charge an ally's aura lends on every third turn", () => {
    const charged = cantorBoard(3);
    expect(bodyFigures(charged.snapshot, charged.brute)?.perHit).toBe(32);
    const plain = cantorBoard(2);
    expect(bodyFigures(plain.snapshot, plain.brute)?.perHit).toBe(16);
  });

  it("gives a part the charge only when the body's own hit has not spent it", () => {
    const parts = [part("lance", { t: "attack", n: 4 })];
    const struck = board("raiderAlpha", { t: "attack", n: 8 }, {}, { statuses: { charge: 1 }, subsystems: parts });
    const struckSteps = enemyIntentSteps(struck.snapshot, struck.enemy);
    expect(stepFigures(struckSteps, null)?.perHit).toBe(16);
    expect(stepFigures(struckSteps, "lance")?.perHit).toBe(4);
    const shielded = board("raiderAlpha", { t: "shield", n: 5 }, {}, { statuses: { charge: 1 }, subsystems: parts });
    expect(stepFigures(enemyIntentSteps(shielded.snapshot, shielded.enemy), "lance")?.perHit).toBe(8);
  });

  it("puts the jam on the first hit that lands, the body's before a part's", () => {
    const parts = [part("lance", { t: "attack", n: 4 })];
    const { snapshot, enemy } = board("raiderAlpha", { t: "attack", n: 8 }, {}, { statuses: { jam: 1 }, subsystems: parts });
    const steps = enemyIntentSteps(snapshot, enemy);
    expect(stepFigures(steps, null)?.perHit).toBe(6);
    expect(stepFigures(steps, "lance")?.perHit).toBe(4);
  });

  it("skips a broken part", () => {
    const parts = [part("lance", { t: "attack", n: 4 }, { hp: 0 })];
    const { snapshot, enemy } = board("raiderAlpha", { t: "attack", n: 8 }, {}, { subsystems: parts });
    expect(enemyIntentSteps(snapshot, enemy).map((step) => step.partId)).toEqual([null]);
  });

  it("states the most a mirror or an echo can land, at the act's multiplier", () => {
    const mirror = board("riftBrute", { t: "mirrorHalf" }, { sectorDmgPct: 100 });
    expect(bodyFigures(mirror.snapshot, mirror.enemy)?.perHit).toBe(24);
    const census = board("riftBrute", { t: "mirrorSchool" }, { sectorDmgPct: 100 });
    expect(bodyFigures(census.snapshot, census.enemy)?.perHit).toBe(20);
    const echo = board("riftBrute", { t: "echoTotal", cap: 14 }, { tide: 2 });
    expect(bodyFigures(echo.snapshot, echo.enemy)?.perHit).toBe(16);
  });

  it("states the hit a bargain lands when the scrap runs dry, whether or not it can be paid", () => {
    const dry = board("riftBrute", { t: "bargain", n: 5, heal: 4 }, { sectorDmgPct: 80, scrap: 0, runScrap: 0 });
    expect(bodyFigures(dry.snapshot, dry.enemy)?.perHit).toBe(9);
    const paid = board("riftBrute", { t: "bargain", n: 5, heal: 4 }, { sectorDmgPct: 80, scrap: 50 });
    expect(bodyFigures(paid.snapshot, paid.enemy)?.perHit).toBe(9);
  });

  it("puts the first-hit cut on the first authored hit in board order, once a battle", () => {
    const pair = harnessSnap([], {
      perks: ["shipPlates"],
      enemies: [
        harnessEnemy({ id: "enemy-0", defId: "raiderAlpha", nextIntent: { t: "attack", n: 10 } }),
        harnessEnemy({ id: "enemy-1", defId: "raiderAlpha", nextIntent: { t: "attack", n: 10 } }),
      ],
    });
    const steps = boardIntentSteps(pair);
    expect(stepFigures(steps.get("enemy-0") ?? [], null)?.perHit).toBe(7);
    expect(stepFigures(steps.get("enemy-1") ?? [], null)?.perHit).toBe(10);
    const second = pair.enemies[1];
    if (second === undefined) throw new Error("missing enemy");
    expect(stepFigures(enemyIntentSteps(pair, second), null)?.perHit).toBe(10);
    const spent = harnessSnap([], { ...pair, firstHitSpent: true });
    expect(stepFigures(boardIntentSteps(spent).get("enemy-0") ?? [], null)?.perHit).toBe(10);
  });

  it("reads the enemy it is handed, in its seat on the board or after the others", () => {
    const { snapshot, enemy } = board("riftBrute", { t: "attack", n: 8 });
    const charged: EnemyState = { ...enemy, statuses: { charge: 1 } };
    expect(stepFigures(enemyIntentSteps(snapshot, charged), null)?.perHit).toBe(16);
    const pair = harnessSnap([], {
      perks: ["shipPlates"],
      enemies: [harnessEnemy({ id: "enemy-0", defId: "raiderAlpha", nextIntent: { t: "attack", n: 10 } })],
    });
    const newcomer = harnessEnemy({ id: "enemy-9", defId: "raiderAlpha", nextIntent: { t: "attack", n: 10 } });
    expect(stepFigures(enemyIntentSteps(pair, newcomer), null)?.perHit).toBe(10);
  });

  it("lets neither a regular's hit nor a fallen enemy take the cut from the authored hit behind them", () => {
    const board3 = harnessSnap([], {
      perks: ["shipPlates"],
      enemies: [
        harnessEnemy({ id: "enemy-0", defId: "raiderAlpha", hp: 0, nextIntent: { t: "attack", n: 10 } }),
        harnessEnemy({ id: "enemy-1", defId: "raider", nextIntent: { t: "attack", n: 5 } }),
        harnessEnemy({ id: "enemy-2", defId: "raiderAlpha", nextIntent: { t: "attack", n: 10 } }),
      ],
    });
    const steps = boardIntentSteps(board3);
    expect(steps.has("enemy-0")).toBe(false);
    expect(stepFigures(steps.get("enemy-1") ?? [], null)?.perHit).toBe(5);
    expect(stepFigures(steps.get("enemy-2") ?? [], null)?.perHit).toBe(7);
    expect(enemyForecast(board3).raw).toBe(12);
  });

  it("leaves a part uncut once the body's own hit has taken the cut", () => {
    const { snapshot, enemy } = board(
      "raiderAlpha",
      { t: "attack", n: 10 },
      { perks: ["shipPlates"] },
      { subsystems: [part("lance", { t: "attack", n: 10 })] },
    );
    const steps = enemyIntentSteps(snapshot, enemy);
    expect(stepFigures(steps, null)?.perHit).toBe(7);
    expect(stepFigures(steps, "lance")?.perHit).toBe(10);
  });

  it("ranks a hidden body's presumed intent on the board it walks, the aura's charge included", () => {
    const snapshot = hiddenSparkBoard();
    const spark = snapshot.enemies[1];
    if (spark === undefined) throw new Error("missing enemy");
    expect(boardIntentSteps(snapshot).get("enemy-1")?.[0]?.hits).toEqual([5]);
    expect(mitigationOf(snapshot, spark).raw).toBe(5);
    expect(enemyForecast(snapshot).raw).toBe(5);
  });

  it("adds up, over the board, to the hull the enemy phase takes when nothing evades or shields", () => {
    const boards: BattleSnapshot[] = [
      { ...cantorBoard(3).snapshot, hull: 300, hullMax: 300 },
      { ...cantorBoard(2).snapshot, hull: 300, hullMax: 300 },
      { ...volleyBoard(), hull: 300, hullMax: 300 },
      { ...hiddenSparkBoard(), hull: 300, hullMax: 300 },
      harnessSnap([], {
        hull: 300,
        hullMax: 300,
        perks: ["shipPlates"],
        enemies: [
          harnessEnemy({ id: "enemy-0", defId: "raiderAlpha", hp: 0, nextIntent: { t: "attack", n: 10 } }),
          harnessEnemy({ id: "enemy-1", defId: "raider", nextIntent: { t: "attack", n: 5 } }),
          harnessEnemy({ id: "enemy-2", defId: "raiderAlpha", nextIntent: { t: "attack", n: 10 } }),
        ],
      }),
    ];
    for (const snapshot of boards) {
      const total = [...boardIntentSteps(snapshot).values()]
        .flat()
        .flatMap((step) => step.hits)
        .reduce((sum, hit) => sum + hit, 0);
      const after = resolveEnemyPhase(snapshot, createStream(1)).next;
      expect(snapshot.hull - after.hull).toBe(total);
    }
  });

  it("adds up, over the board, to the raw damage of the turn forecast", () => {
    const boards: BattleSnapshot[] = [
      cantorBoard(3).snapshot,
      cantorBoard(2).snapshot,
      board("foldVeil", { t: "multi", n: 5, k: 3 }, { sectorDmgPct: 100, tide: 1 }).snapshot,
      volleyBoard(),
      hiddenSparkBoard(),
      harnessSnap([], {
        perks: ["shipPlates"],
        enemies: [
          harnessEnemy({ id: "enemy-0", defId: "raiderAlpha", nextIntent: { t: "attack", n: 10 } }),
          harnessEnemy({ id: "enemy-1", defId: "convoyAlpha", nextIntent: { t: "multi", n: 4, k: 2 } }),
        ],
      }),
    ];
    for (const snapshot of boards) {
      const total = [...boardIntentSteps(snapshot).values()]
        .flat()
        .flatMap((step) => step.hits)
        .reduce((sum, hit) => sum + hit, 0);
      expect(total).toBe(enemyForecast(snapshot).raw);
    }
  });
});
