import {
  chargeAuraActive,
  incomingHits,
  intentHits,
  isAuthoredEnemy,
  MIRROR_CAP,
  MIRROR_SCHOOL_CAP,
} from "@/game/battle/enemyPhase";
import { hiddenIntentIds, shownIntent } from "@/game/battle/intentVisibility";
import { applyStatus } from "@/game/battle/statuses";
import type { BattleSnapshot, EnemyState } from "@/types/battle";
import type { Intent } from "@/types/content";

export interface IntentFigures {
  perHit: number;
  hits: number;
  total: number;
}

export interface IntentStep {
  partId: string | null;
  hits: number[];
  figures: IntentFigures | null;
}

const hitCeiling = (intent: Intent): number | null => {
  switch (intent.t) {
    case "mirrorHalf":
      return MIRROR_CAP;
    case "mirrorSchool":
      return MIRROR_SCHOOL_CAP;
    case "echoTotal":
      return intent.cap;
    case "bargain":
      return intent.n;
    default:
      return null;
  }
};

const figuresOf = (
  snapshot: BattleSnapshot,
  actor: EnemyState,
  intent: Intent,
  hits: readonly number[],
): IntentFigures | null => {
  if (intent.t === "attack" || intent.t === "multi") {
    const perHit = hits[hits.length - 1];
    if (perHit === undefined) return null;
    return {
      perHit,
      hits: hits.length,
      total: hits.reduce((sum, hit) => sum + hit, 0),
    };
  }
  const ceiling = hitCeiling(intent);
  if (ceiling === null) return null;
  const [top] = incomingHits(snapshot, actor, ceiling, 1);
  return top === undefined ? null : { perHit: top, hits: 1, total: top };
};

const intentQueue = (
  snapshot: BattleSnapshot,
  enemy: EnemyState,
  hidden: ReadonlySet<string>,
): { intent: Intent; partId: string | null }[] => [
  { intent: shownIntent(snapshot, enemy, hidden), partId: null },
  ...enemy.subsystems.flatMap((part) =>
    part.hp > 0 && part.nextIntent !== undefined
      ? [{ intent: part.nextIntent, partId: part.id }]
      : [],
  ),
];

export const boardIntentSteps = (
  snapshot: BattleSnapshot,
): ReadonlyMap<string, IntentStep[]> => {
  const hidden = hiddenIntentIds(snapshot);
  const auraCharge = chargeAuraActive(snapshot);
  let view = snapshot;
  const board = new Map<string, IntentStep[]>();
  for (const enemy of snapshot.enemies) {
    if (enemy.hp <= 0) continue;
    const actor: EnemyState = { ...enemy, statuses: { ...enemy.statuses } };
    if (auraCharge) applyStatus(actor.statuses, "charge");
    const authored = isAuthoredEnemy(enemy.defId);
    const steps: IntentStep[] = [];
    for (const { intent, partId } of intentQueue(view, actor, hidden)) {
      const hits = intentHits(view, actor, intent);
      steps.push({ partId, hits, figures: figuresOf(view, actor, intent, hits) });
      if (hits.length > 0) {
        delete actor.statuses.charge;
        delete actor.statuses.jam;
      }
      if (authored && view.firstHitSpent !== true && hits.some((hit) => hit > 0)) {
        view = { ...view, firstHitSpent: true };
      }
    }
    board.set(enemy.id, steps);
  }
  return board;
};

export const enemyIntentSteps = (
  snapshot: BattleSnapshot,
  enemy: EnemyState,
): IntentStep[] => {
  const seated = snapshot.enemies.some((other) => other.id === enemy.id);
  const enemies = seated
    ? snapshot.enemies.map((other) => (other.id === enemy.id ? enemy : other))
    : [...snapshot.enemies, enemy];
  return boardIntentSteps({ ...snapshot, enemies }).get(enemy.id) ?? [];
};

export const stepFigures = (
  steps: readonly IntentStep[],
  partId: string | null,
): IntentFigures | null =>
  steps.find((step) => step.partId === partId)?.figures ?? null;
