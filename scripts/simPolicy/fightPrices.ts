export type ActTable = Readonly<Record<number, number>>;

export const ACT_FIGHTS: ActTable = { 1: 11.3, 2: 10.2, 3: 8.8, 4: 8.9, 5: 7.7, 6: 7.7 };

export const DRONE_HULL: ActTable = { 1: 2.5, 2: 1.3, 3: 0.8, 4: 1.6, 5: 3.9, 6: 3.9 };

export const CHARGE_HULL: ActTable = { 1: 0.01, 2: 0.06, 3: 0.07, 4: 0.08, 5: 0.11, 6: 0.11 };

export const EVENT_FIGHT_HULL: ActTable = { 1: 1.3, 2: 0.1, 3: 0.4, 4: 0.3, 5: 0.1, 6: 0.1 };

export const EVENT_FIGHT_SCRAP: ActTable = { 1: 9.0, 2: 11.4, 3: 12.5, 4: 11.7, 5: 13.1, 6: 13.1 };

export const CAMPAIGN_HORIZON = 5;

export const actValue = (table: ActTable, sector: number): number => table[sector] ?? 0;

export const fightsLeft = (sector: number, horizon: number): number => {
  let total = actValue(ACT_FIGHTS, sector) / 2;
  for (let later = sector + 1; later <= horizon; later += 1) {
    total += actValue(ACT_FIGHTS, later);
  }
  return total;
};
