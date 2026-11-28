import { beforeEach, describe, expect, it } from "vitest";
import { PERK_BY_ID } from "@/data/perks";
import type { MapNode, NodeType } from "@/game/map/types";
import {
  abandonRun,
  completeNode,
  resolveEventBattle,
  startContractRun,
  startRun,
} from "@/game/run/flow";
import { captureRunSnapshot, restoreRunSnapshot } from "@/game/run/snapshot";
import { useAppStore } from "@/stores/appStore";
import { useBattleStore } from "@/stores/battleStore";
import { useRunStore } from "@/stores/runStore";
import { useSettingsStore } from "@/stores/settingsStore";

const standOn = (type: NodeType): MapNode => {
  const map = useRunStore.getState().map;
  if (map === null) throw new Error("map missing");
  const node = map.nodes.find((entry) => entry.type === type);
  if (node === undefined) throw new Error(`no ${type} node on the map`);
  useRunStore.setState({ position: node.id });
  return node;
};

const offered = (): string[] => useRunStore.getState().pendingRewards?.perkChoices ?? [];

describe("a beacon ends in a run-perk draft, as DESIGN 9.4 promises", () => {
  beforeEach(() => {
    abandonRun();
    useAppStore.setState({ screen: "menu" });
    useSettingsStore.setState({ skipTally: false });
  });

  it("offers three perks after a beacon and opens the rewards screen", () => {
    startRun(7);
    const beacon = standOn("beacon");
    completeNode({ outcome: "cleared" });
    const pending = useRunStore.getState().pendingRewards;
    expect(pending?.perkChoices).toHaveLength(3);
    expect(pending?.draftNodeId).toBe(beacon.id);
    expect(pending?.dieDrop).toBeNull();
    expect(useAppStore.getState().screen).toBe("rewards");
  });

  it("draws the same three for the same run and beacon", () => {
    startRun(7);
    standOn("beacon");
    completeNode({ outcome: "cleared" });
    const first = offered();
    expect(first).toHaveLength(3);
    abandonRun();
    startRun(7);
    standOn("beacon");
    completeNode({ outcome: "cleared" });
    expect(offered()).toEqual(first);
  });

  it("keeps the three it offered through a save and a reload", () => {
    startRun(7);
    const beacon = standOn("beacon");
    completeNode({ outcome: "cleared" });
    const first = offered();
    expect(first).toHaveLength(3);
    const saved: unknown = JSON.parse(JSON.stringify(captureRunSnapshot()));
    abandonRun();
    useAppStore.setState({ screen: "menu" });
    expect(restoreRunSnapshot(saved)).toBe(true);
    expect(offered()).toEqual(first);
    expect(useRunStore.getState().pendingRewards?.draftNodeId).toBe(beacon.id);
    expect(useAppStore.getState().screen).toBe("rewards");
  });

  it("counts the offer toward the rare pity like any draft", () => {
    startRun(7);
    standOn("beacon");
    useRunStore.setState({ draftsSinceRare: 2 });
    completeNode({ outcome: "cleared" });
    const hadRare = offered().some((id) => PERK_BY_ID.get(id)?.rarity === "rare");
    expect(offered()).toHaveLength(3);
    expect(useRunStore.getState().draftsSinceRare).toBe(hadRare ? 0 : 3);
  });

  it("offers the draft after a beacon's follow fight too", () => {
    useSettingsStore.setState({ skipTally: true });
    startRun(7);
    const beacon = standOn("beacon");
    useRunStore.getState().setPendingBattle({
      enemyIds: ["raider"],
      originNodeId: beacon.id,
      scrap: 0,
      lootDie: null,
      lootRarity: null,
      setFlags: [],
      clearFlags: [],
    });
    useBattleStore.setState({ outcome: "victory", enemies: [], turn: 1, hull: 20 });
    resolveEventBattle();
    const pending = useRunStore.getState().pendingRewards;
    expect(pending?.perkChoices).toHaveLength(3);
    expect(pending?.draftNodeId).toBe(beacon.id);
    expect(useAppStore.getState().screen).toBe("rewards");
  });

  it("offers nothing under a contract that disables perks", () => {
    startContractRun("bareHull");
    standOn("beacon");
    completeNode({ outcome: "cleared" });
    expect(useRunStore.getState().pendingRewards).toBeNull();
    expect(useAppStore.getState().screen).toBe("map");
  });

  it("still returns to the map after an ordinary event", () => {
    startRun(7);
    standOn("event");
    completeNode({ outcome: "cleared" });
    expect(useRunStore.getState().pendingRewards).toBeNull();
    expect(useAppStore.getState().screen).toBe("map");
  });
});
