import type { IntentFigures } from '@/game/battle/intentFigures';
import { MIRROR_CAP, MIRROR_SCHOOL_CAP } from '@/game/battle/resolver';
import type { Intent } from '@/types/content';

export const intentVars = (
  intent: Intent,
  figures: IntentFigures | null = null,
): Record<string, number> => {
  switch (intent.t) {
    case 'attack':
      return { n: figures?.perHit ?? intent.n };
    case 'multi':
      return figures === null
        ? { n: intent.n, k: intent.k, total: intent.n * intent.k }
        : { n: figures.perHit, k: figures.hits, total: figures.total };
    case 'bargain':
      return {
        n: intent.n,
        heal: intent.heal,
        hit: figures?.perHit ?? intent.n,
      };
    case 'echoTotal':
      return { n: figures?.perHit ?? intent.cap };
    case 'jamSlot':
      return { n: intent.k ?? 1 };
    case 'mirrorHalf':
      return { cap: figures?.perHit ?? MIRROR_CAP };
    case 'mirrorSchool':
      return { cap: figures?.perHit ?? MIRROR_SCHOOL_CAP };
    default:
      return 'n' in intent ? { n: intent.n } : {};
  }
};
