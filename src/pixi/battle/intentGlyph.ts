import type { IntentFigures } from "@/game/battle/intentFigures";
import type { Intent } from "@/types/content";

const INTENT_GLYPH: Record<Intent["t"], string> = {
  idle: "…",
  attack: "⚔",
  multi: "⚔",
  mirrorHalf: "⚔",
  mirrorSchool: "⚔",
  enrage: "⚔",
  echoTotal: "⚔",
  bargain: "◈",
  stealScrap: "◈",
  shield: "⛨",
  shieldAll: "⛨",
  shieldGate: "▣",
  siphonShield: "⇣",
  healAllies: "✚",
  charge: "⚡",
  drainCharge: "⚡",
  jamSlot: "⊘",
  lockDie: "⛓",
  summon: "✦",
  capShrink: "▽",
  twistDie: "↯",
  swapValues: "⇄",
  storm: "↯",
  curseDie: "☠",
  hijack: "↱",
  foldOrder: "∞",
  devourDie: "◉",
};

const authoredAmount = (intent: Intent): string => {
  if (intent.t === "multi") return `${String(intent.n)}×${String(intent.k)}`;
  if ("n" in intent) return String(intent.n);
  if (intent.t === "echoTotal") return String(intent.cap);
  return "";
};

const glyphAmount = (intent: Intent, figures: IntentFigures | null): string => {
  if (figures === null) return authoredAmount(intent);
  switch (intent.t) {
    case "multi":
      return `${String(figures.perHit)}×${String(figures.hits)}`;
    case "attack":
    case "echoTotal":
      return String(figures.perHit);
    default:
      return authoredAmount(intent);
  }
};

export const intentGlyphText = (
  intent: Intent,
  figures: IntentFigures | null,
): string => {
  const amount = glyphAmount(intent, figures);
  return amount === "" ? INTENT_GLYPH[intent.t] : `${INTENT_GLYPH[intent.t]}${amount}`;
};
