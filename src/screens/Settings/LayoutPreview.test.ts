import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BATTLE_LAYOUTS } from "@/data/battleLayouts";
import { PREVIEW_SLOTS } from "./layoutFixture";
import { LayoutPreview } from "./LayoutPreview";

describe("layout previews inside a picker button", () => {
  it.each(BATTLE_LAYOUTS.map((def) => def.id))("the %s preview draws every slot and no control of its own", (id) => {
    const html = renderToString(createElement(LayoutPreview, { id }));
    expect(html.match(/data-school=/g)).toHaveLength(PREVIEW_SLOTS.length);
    expect(html).not.toContain("<button");
  });
});
