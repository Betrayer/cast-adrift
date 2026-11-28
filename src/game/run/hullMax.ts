export interface HullPair {
  hull: number;
  hullMax: number;
}

export const withHullMaxDelta = (s: HullPair, delta: number): HullPair => {
  if (delta === 0) return { hull: s.hull, hullMax: s.hullMax };
  const hullMax = Math.max(1, s.hullMax + delta);
  return {
    hullMax,
    hull: Math.min(hullMax, delta > 0 ? s.hull + delta : s.hull),
  };
};
