import { describe, expect, it } from "vitest";
import { CHART_NODE_BY_ID, CHART_NODES } from "@/data/chart";
import { chartNodeName, sourceName, type SheetT } from "./slotSheetText";

const t = ((key: string, vars?: Record<string, unknown>): string =>
  vars === undefined ? key : `${key}${JSON.stringify(vars)}`) as unknown as SheetT;

describe("the sheet names a chart node the way the chart does", () => {
  it("names a small node by its constellation, never by its id", () => {
    const node = CHART_NODE_BY_ID.get("red-s1");
    expect(node?.name).toBeUndefined();
    expect(node?.constellation).toBe("red");
    const smallName = 'meta:chart.smallTitle{"school":"meta:constellation.red"}';
    expect(chartNodeName(t, "red-s1")).toBe(smallName);
    expect(sourceName(t, { kind: "chart", id: "red-s1", name: null })).toBe(smallName);
  });

  it("keeps a named node's own name and every other source's", () => {
    const named = CHART_NODES.find((node) => node.name !== undefined);
    expect(named).toBeDefined();
    if (named?.name === undefined) return;
    expect(chartNodeName(t, named.id)).toBe(named.name);
    expect(sourceName(t, { kind: "chart", id: named.id, name: named.name })).toBe(named.name);
    expect(
      sourceName(t, { kind: "module", id: "autoloader", name: "content:modules.autoloader.name" }),
    ).toBe("content:modules.autoloader.name");
    expect(sourceName(t, { kind: "officer", id: "welder", name: null })).toBe("welder");
  });
});
