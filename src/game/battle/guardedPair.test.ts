import { describe, expect, it } from "vitest";
import { isBodyImmune } from "@/game/battle/damage";
import { buildBattleSnapshot, createEnemyStream } from "@/game/battle/setup";
import { createStreams } from "@/services/rng";
import type { BattleSnapshot } from "@/types/battle";

const board = (enemyIds: readonly string[]): BattleSnapshot => {
  const streams = createStreams(21);
  return buildBattleSnapshot(
    "wanderer",
    ["red-d6", "red-d6", "blue-d6"],
    enemyIds,
    streams,
    createEnemyStream(streams),
  );
};

const immunity = (snapshot: BattleSnapshot): boolean[] =>
  snapshot.enemies.map((enemy) => isBodyImmune(snapshot, enemy));

describe("a guarded body hides only behind an unguarded one", () => {
  it("shelters every guard while an unguarded body still flies", () => {
    const snapshot = board(["coreFragment", "convoyShell", "nullDrone"]);
    expect(immunity(snapshot)).toEqual([true, true, false]);
  });

  it("opens two guards to fire once nothing unguarded stands beside them", () => {
    const snapshot = board(["coreFragment", "convoyShell", "nullDrone"]);
    const escort = snapshot.enemies[2];
    expect(escort).toBeDefined();
    if (escort === undefined) return;
    escort.hp = 0;
    expect(immunity(snapshot).slice(0, 2)).toEqual([false, false]);
  });

  it("opens a lone guard to fire", () => {
    const snapshot = board(["coreFragment", "nullDrone"]);
    expect(immunity(snapshot)).toEqual([true, false]);
    const escort = snapshot.enemies[1];
    if (escort === undefined) return;
    escort.hp = 0;
    expect(immunity(snapshot)[0]).toBe(false);
  });
});
