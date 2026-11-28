import { beforeEach, describe, expect, it } from "vitest";
import { abandonRun, startContractRun, startRun } from "@/game/run/flow";
import { useAppStore } from "@/stores/appStore";
import { useMetaStore } from "@/stores/metaStore";
import { useRunStore } from "@/stores/runStore";

describe("Bare Hull leaves the yard bare, as its copy says", () => {
  beforeEach(() => {
    abandonRun();
    useAppStore.setState({ screen: "menu" });
    useMetaStore.setState({
      chartPicks: ["blue-key1"],
      shipMastery: { wanderer: { xp: 9999 } },
      selectedShip: "wanderer",
    });
  });

  it("starts with no chart picks, no mastery and no perks", () => {
    startContractRun("bareHull");
    const run = useRunStore.getState();
    expect(run.shipId).toBe("wanderer");
    expect(run.chartPicks).toEqual([]);
    expect(run.masteryRank).toBe(0);
    expect(run.perks).toEqual([]);
  });

  it("is the contract that takes them away, not the profile", () => {
    startRun(7);
    const run = useRunStore.getState();
    expect(run.chartPicks).toEqual(["blue-key1"]);
    expect(run.masteryRank).toBeGreaterThan(0);
    expect(run.perks.length).toBeGreaterThan(0);
  });
});
