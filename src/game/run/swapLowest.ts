import { LOOT_DICE } from "@/data/dice";
import type { HandDie } from "@/game/dice/tier";
import { ptsForInstance } from "@/game/economy/prices";
import type { RngStream } from "@/services/rng";

export interface SwapLowestPlan {
  index: number;
  replacement: string;
}

export const swapLowestPlan = (
  deck: readonly HandDie[],
  stream: RngStream,
): SwapLowestPlan | null => {
  if (deck.length === 0) return null;
  let index = 0;
  let lowest = Number.POSITIVE_INFINITY;
  deck.forEach((die, at) => {
    const pts = ptsForInstance(die);
    if (pts < lowest) {
      lowest = pts;
      index = at;
    }
  });
  const samePts = LOOT_DICE.filter((die) => die.pts === lowest);
  const pool = samePts.length > 0 ? samePts : LOOT_DICE;
  return { index, replacement: stream.pick(pool).id };
};
