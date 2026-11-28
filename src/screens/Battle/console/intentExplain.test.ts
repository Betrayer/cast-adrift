import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import en from '@/i18n/en/battle.json';
import {
  INTENT_KINDS,
  PART_DEATH_KINDS,
  type Intent,
  type IntentKind,
  type PartDeathEffect,
} from '@/types/content';
import { intentExplain, partDeathExplain } from './intentExplain';
import { intentLabel } from './intentLabel';
import { MIRROR_CAP, MIRROR_SCHOOL_CAP } from '@/game/battle/resolver';

type Tree = { [key: string]: string | Tree };

const resolve = (path: string): string | undefined => {
  let node: string | Tree | undefined = en as unknown as Tree;
  for (const seg of path.split('.')) {
    if (typeof node !== 'object') return undefined;
    node = node[seg];
  }
  return typeof node === 'string' ? node : undefined;
};

const t = ((key: string, vars?: Record<string, unknown>): string => {
  const raw = resolve(key.replace(/^battle:/, ''));
  if (raw === undefined) return `MISSING:${key}`;
  return raw.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    String(vars?.[name] ?? `MISSING_VAR:${name}`),
  );
}) as unknown as TFunction<['battle', 'content']>;

const SAMPLE: Record<IntentKind, Intent> = {
  idle: { t: 'idle' },
  attack: { t: 'attack', n: 5 },
  shield: { t: 'shield', n: 4 },
  shieldAll: { t: 'shieldAll', n: 3 },
  multi: { t: 'multi', n: 3, k: 2 },
  charge: { t: 'charge' },
  jamSlot: { t: 'jamSlot' },
  lockDie: { t: 'lockDie' },
  summon: { t: 'summon', id: 'choirAcolyte' },
  healAllies: { t: 'healAllies', n: 4 },
  mirrorHalf: { t: 'mirrorHalf' },
  stealScrap: { t: 'stealScrap', n: 6 },
  capShrink: { t: 'capShrink' },
  twistDie: { t: 'twistDie' },
  swapValues: { t: 'swapValues' },
  storm: { t: 'storm' },
  curseDie: { t: 'curseDie', n: 2 },
  shieldGate: { t: 'shieldGate', n: 6 },
  mirrorSchool: { t: 'mirrorSchool' },
  drainCharge: { t: 'drainCharge', n: 3 },
  siphonShield: { t: 'siphonShield', n: 4 },
  bargain: { t: 'bargain', n: 10, heal: 6 },
  enrage: { t: 'enrage', n: 2 },
  hijack: { t: 'hijack' },
  echoTotal: { t: 'echoTotal', cap: 14 },
  foldOrder: { t: 'foldOrder' },
  devourDie: { t: 'devourDie' },
};

const VARIANTS: readonly Intent[] = [
  { t: 'attack', n: 6, self: 3 },
  { t: 'lockDie', target: 'highest' },
  { t: 'jamSlot', k: 2 },
];

describe('intent explainers', () => {
  it('covers every intent kind in the union', () => {
    expect(Object.keys(SAMPLE).sort()).toEqual([...INTENT_KINDS].sort());
  });

  it('renders a real sentence for every kind', () => {
    for (const kind of INTENT_KINDS) {
      const intent = SAMPLE[kind];
      const line = intentExplain(t, intent);
      expect(line, kind).not.toContain('MISSING');
      expect(line.length, kind).toBeGreaterThan(12);
      expect(line, kind).toMatch(/[.!]$/);
    }
  });

  it('renders a chip label for every kind', () => {
    for (const kind of INTENT_KINDS) {
      const line = intentLabel(t, SAMPLE[kind]);
      expect(line, kind).not.toContain('MISSING');
      expect(line.length, kind).toBeGreaterThan(0);
    }
  });

  it('states the number for the kinds that carry one', () => {
    expect(intentExplain(t, SAMPLE.attack)).toContain('5');
    expect(intentExplain(t, SAMPLE.multi)).toContain('6');
    expect(intentExplain(t, SAMPLE.bargain)).toContain('10');
    expect(intentExplain(t, SAMPLE.echoTotal)).toContain('14');
  });

  it('branches on the optional fields', () => {
    for (const intent of VARIANTS) {
      const line = intentExplain(t, intent);
      expect(line).not.toContain('MISSING');
    }
    expect(intentExplain(t, VARIANTS[0] as Intent)).toContain('3');
    expect(intentExplain(t, VARIANTS[2] as Intent)).toContain('2');
  });
});

const PLAIN_KINDS = [
  'shield',
  'shieldAll',
  'healAllies',
  'stealScrap',
  'curseDie',
  'shieldGate',
  'drainCharge',
  'siphonShield',
  'enrage',
] as const satisfies readonly IntentKind[];

const authoredN = (intent: Intent): number => ('n' in intent ? intent.n : Number.NaN);

describe('the card quotes the figures the intent carries', () => {
  it('passes the authored number of every plain kind to its label and its sentence', () => {
    for (const kind of PLAIN_KINDS) {
      const intent = SAMPLE[kind];
      const n = authoredN(intent);
      const label = intentLabel(t, intent);
      const line = intentExplain(t, intent);
      expect(label, kind).toBe(t(`battle:intent.${kind}`, { n }));
      expect(line, kind).toBe(t(`battle:intentWhy.${kind}`, { n }));
      expect(label, kind).toContain(String(n));
      expect(line, kind).toContain(String(n));
    }
  });

  it("bills a bargain's heal as authored, apart from its scrap", () => {
    const line = intentExplain(t, SAMPLE.bargain);
    expect(line).toBe(t('battle:intentWhy.bargain', { n: 10, heal: 6, hit: 10 }));
    expect(line).toContain('6');
  });

  it('jams one slot when the intent names no count', () => {
    const line = intentExplain(t, SAMPLE.jamSlot);
    expect(line).toBe(t('battle:intentWhy.jamSlot', { n: 1 }));
    expect(line).toContain('1');
  });

  it('names the highest die when the lock targets it', () => {
    const line = intentExplain(t, { t: 'lockDie', target: 'highest' });
    expect(line).toBe(t('battle:intentWhy.lockDieHighest'));
    expect(line).not.toBe(t('battle:intentWhy.lockDie'));
  });

  it("quotes a mirror's own ceiling when the card has no figures", () => {
    const half = intentExplain(t, { t: 'mirrorHalf' });
    const school = intentExplain(t, { t: 'mirrorSchool' });
    expect(half).toBe(t('battle:intentWhy.mirrorHalf', { cap: MIRROR_CAP }));
    expect(school).toBe(t('battle:intentWhy.mirrorSchool', { cap: MIRROR_SCHOOL_CAP }));
    expect(half).toContain(String(MIRROR_CAP));
    expect(school).toContain(String(MIRROR_SCHOOL_CAP));
  });

  it('reads an attack that tears nothing off itself as a plain attack', () => {
    expect(intentExplain(t, { t: 'attack', n: 6, self: 0 })).toBe(
      t('battle:intentWhy.attack', { n: 6 }),
    );
    expect(intentExplain(t, { t: 'attack', n: 6, self: 3 })).toBe(
      t('battle:intentWhy.attackSelf', { n: 6, self: 3 }),
    );
  });
});

const PART_DEATH_SAMPLE: Record<PartDeathEffect['t'], PartDeathEffect> = {
  explodePart: { t: 'explodePart', n: 7 },
  enrageCore: { t: 'enrageCore', n: 3 },
  openCore: { t: 'openCore', turns: 2 },
  shieldCore: { t: 'shieldCore', n: 9 },
  spawnAdds: { t: 'spawnAdds', id: 'choirAcolyte' },
};

describe('part death previews', () => {
  it('covers every effect kind in the union', () => {
    expect(Object.keys(PART_DEATH_SAMPLE).sort()).toEqual(
      [...PART_DEATH_KINDS].sort(),
    );
  });

  it('renders a real sentence for every kind', () => {
    for (const kind of PART_DEATH_KINDS) {
      const line = partDeathExplain(t, PART_DEATH_SAMPLE[kind]);
      expect(line, kind).not.toContain('MISSING');
      expect(line.length, kind).toBeGreaterThan(12);
      expect(line, kind).toMatch(/[.!]$/);
    }
  });

  it('interpolates the number the effect carries', () => {
    expect(partDeathExplain(t, PART_DEATH_SAMPLE.explodePart)).toContain('7');
    expect(partDeathExplain(t, PART_DEATH_SAMPLE.enrageCore)).toContain('3');
    expect(partDeathExplain(t, PART_DEATH_SAMPLE.openCore)).toContain('2');
    expect(partDeathExplain(t, PART_DEATH_SAMPLE.shieldCore)).toContain('9');
  });
});

describe('the enemy card states the hit the enemy phase will land', () => {
  it('prints the figures of an attack and a volley instead of the authored numbers', () => {
    const attack: Intent = { t: 'attack', n: 8 };
    const volley: Intent = { t: 'multi', n: 5, k: 3 };
    expect(intentLabel(t, attack, { perHit: 16, hits: 1, total: 16 })).toBe('Attack 16');
    expect(intentLabel(t, volley, { perHit: 10, hits: 3, total: 30 })).toBe('Attack 10×3');
    expect(intentExplain(t, attack, { perHit: 16, hits: 1, total: 16 })).toContain('16');
    expect(intentExplain(t, volley, { perHit: 10, hits: 3, total: 30 })).toContain('30');
  });

  it('keeps the authored numbers when it has no figures', () => {
    expect(intentLabel(t, { t: 'attack', n: 8 })).toBe('Attack 8');
    expect(intentLabel(t, { t: 'multi', n: 5, k: 3 })).toBe('Attack 5×3');
  });

  it("prints a mirror's and an echo's ceiling as they would land", () => {
    const ceiling = { perHit: 24, hits: 1, total: 24 };
    expect(intentExplain(t, { t: 'mirrorHalf' }, ceiling)).toContain('capped at 24');
    expect(intentExplain(t, { t: 'mirrorSchool' }, ceiling)).toContain('capped at 24');
    expect(intentExplain(t, { t: 'echoTotal', cap: 14 }, ceiling)).toContain('capped at 24');
    expect(intentLabel(t, { t: 'echoTotal', cap: 14 }, ceiling)).toBe('echoes your last turn (max 24)');
  });

  it("bills a bargain's authored scrap and states the hit it lands", () => {
    const line = intentExplain(t, { t: 'bargain', n: 5, heal: 4 }, { perHit: 9, hits: 1, total: 9 });
    expect(line).toContain('Bills 5 scrap');
    expect(line).toContain('hits you for 9');
    expect(intentExplain(t, { t: 'bargain', n: 5, heal: 4 })).toContain('hits you for 5');
  });
});
