import { expandEncounterIds } from "@/data/enemies";
import { computeMutatorMods } from "@/data/mutators";
import type { BattleModKind } from "@/types/events";

export interface RunBattleMod {
  kind: BattleModKind;
  value: number;
  battlesLeft: number;
}

export interface ConsumedBattleMods {
  startCharge: number;
  enemyPlus: number;
}

export const battleModOf = (
  kind: BattleModKind,
  n: number | undefined,
  battles: number | undefined,
): RunBattleMod => ({
  kind,
  value: n ?? (kind === "startCharge" ? 2 : 1),
  battlesLeft: battles ?? 1,
});

export const consumeBattleModList = (
  mods: readonly RunBattleMod[],
): { consumed: ConsumedBattleMods; left: RunBattleMod[] } => {
  const consumed: ConsumedBattleMods = { startCharge: 0, enemyPlus: 0 };
  const left: RunBattleMod[] = [];
  for (const mod of mods) {
    if (mod.battlesLeft <= 0) continue;
    if (mod.kind === "startCharge") consumed.startCharge += mod.value;
    else consumed.enemyPlus += mod.value;
    const remaining = mod.battlesLeft - 1;
    if (remaining > 0) left.push({ ...mod, battlesLeft: remaining });
  }
  return { consumed, left };
};

export const reinforcementsFor = (
  enemyPlus: number,
  mutators: readonly string[],
  enemyIds: readonly string[],
): string[] => {
  const copies = computeMutatorMods(mutators).enemyCopies;
  const first = expandEncounterIds(enemyIds)[0];
  return [
    ...Array.from({ length: enemyPlus }, () => "scavDrone"),
    ...(copies <= 0 || first === undefined
      ? []
      : Array.from({ length: copies }, () => first)),
  ];
};
