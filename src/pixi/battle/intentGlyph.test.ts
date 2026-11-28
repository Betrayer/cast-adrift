import { describe, expect, it } from "vitest";
import { harnessEnemy, harnessSnap } from "@/game/battle/battleHarness";
import { enemyIntentSteps, stepFigures } from "@/game/battle/intentFigures";
import { intentGlyphText } from "@/pixi/battle/intentGlyph";
import type { BattleSnapshot } from "@/types/battle";
import type { Intent } from "@/types/content";

const glyph = (intent: Intent, over: Partial<BattleSnapshot> = {}): string => {
  const snapshot = harnessSnap([], {
    enemies: [harnessEnemy({ defId: "foldVeil", nextIntent: intent })],
    ...over,
  });
  const enemy = snapshot.enemies[0];
  if (enemy === undefined) throw new Error("missing enemy");
  return intentGlyphText(intent, stepFigures(enemyIntentSteps(snapshot, enemy), null));
};

describe("the intent glyph prints what the hit will deal", () => {
  it("prints an attack and a volley at the act's multiplier", () => {
    expect(glyph({ t: "attack", n: 8 }, { sectorDmgPct: 100 })).toBe("⚔16");
    expect(glyph({ t: "multi", n: 5, k: 3 }, { sectorDmgPct: 100 })).toBe("⚔10×3");
  });

  it("prints the authored number where nothing scales it", () => {
    expect(glyph({ t: "attack", n: 8 })).toBe("⚔8");
    expect(glyph({ t: "multi", n: 5, k: 3 })).toBe("⚔5×3");
  });

  it("keeps the authored number of an intent that is not a hit", () => {
    expect(glyph({ t: "shield", n: 5 }, { sectorDmgPct: 100 })).toBe("⛨5");
    expect(glyph({ t: "lockDie", target: "highest" }, { sectorDmgPct: 100 })).toBe("⛓");
  });

  it("prints an echo's ceiling as it would land, and leaves a bargain's bill and a mirror bare", () => {
    expect(glyph({ t: "echoTotal", cap: 14 }, { tide: 2 })).toBe("⚔16");
    expect(glyph({ t: "bargain", n: 5, heal: 4 }, { sectorDmgPct: 80 })).toBe("◈5");
    expect(glyph({ t: "mirrorHalf" }, { sectorDmgPct: 100 })).toBe("⚔");
  });

  it("prints the authored figures when it is handed none", () => {
    expect(intentGlyphText({ t: "attack", n: 8 }, null)).toBe("⚔8");
    expect(intentGlyphText({ t: "echoTotal", cap: 14 }, null)).toBe("⚔14");
  });
});
