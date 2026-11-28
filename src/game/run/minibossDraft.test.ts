import { beforeEach, describe, expect, it } from "vitest";
import type { MapNode, NodeType } from "@/game/map/types";
import { abandonRun, resolveRunBattle, startContractRun, startRun } from "@/game/run/flow";
import { useAppStore } from "@/stores/appStore";
import { useBattleStore } from "@/stores/battleStore";
import { useRunStore } from "@/stores/runStore";

const winAt = (type: NodeType): MapNode => {
  const map = useRunStore.getState().map;
  if (map === null) throw new Error("map missing");
  const node = map.nodes.find((entry) => entry.type === type);
  if (node === undefined) throw new Error(`no ${type} node on the map`);
  useRunStore.setState({ position: node.id, depthRow: node.row });
  useBattleStore.setState({ outcome: "victory", enemies: [], turn: 1 });
  resolveRunBattle();
  return node;
};

describe("a mini-boss's package offers its perk draft only where perks exist", () => {
  beforeEach(() => {
    abandonRun();
    useAppStore.setState({ screen: "menu" });
  });

  it("offers the draft beside the package after a campaign mini-boss", () => {
    startRun(7);
    winAt("miniboss");
    const pending = useRunStore.getState().pendingRewards;
    expect(pending?.perkChoices).toHaveLength(3);
    expect(pending?.dieChoices).toHaveLength(1);
    expect(pending?.moduleChoices).toHaveLength(1);
  });

  it("keeps the package and drops the draft under a contract that disables perks", () => {
    startContractRun("bareHull");
    winAt("miniboss");
    const pending = useRunStore.getState().pendingRewards;
    expect(pending?.perkChoices).toEqual([]);
    expect(pending?.dieChoices).toHaveLength(1);
    expect(pending?.moduleChoices).toHaveLength(1);
    expect(pending?.voucher).toBe(true);
    expect(useAppStore.getState().screen).toBe("rewards");
  });
});
