import type { TFunction } from 'i18next';
import type { IntentFigures } from '@/game/battle/intentFigures';
import type { Intent } from '@/types/content';
import { intentVars } from './intentVars';

export const intentLabel = (
  t: TFunction<['battle', 'content']>,
  intent: Intent,
  figures: IntentFigures | null = null,
): string => t(`battle:intent.${intent.t}`, intentVars(intent, figures));
