import { describe, expect, it } from "vitest";
import { blockInner, cleanBlock, DEFAULT_BRAND, newBlock, PICTURE_PX, renderEdm, sizePatch, type EdmBlock, type EdmContent } from "./edm";

const sender = { name: "Sunrise Solar", abn: "", email: "hello@example.com", phone: "", address: "1 Sample Street" };
const links = { click: (_i: number, url: string) => url, open: "", unsubscribe: "https://example.com/u", image: (id: string) => id };
const html = (blocks: EdmBlock[]) =>
  renderEdm(
    { subject: "s", preview: "p", blocks } as EdmContent,
    DEFAULT_BRAND,
    sender as never,
    { firstName: "Sam", company: null },
    links as never,
  ).html;
const id = `mimg_${"a".repeat(24)}`;

describe("a picture dragged to a size (30 Nov 2026, Martin)", () => {
  it("is kept on pictures only, as a whole number between the limits", () => {
    expect(cleanBlock({ kind: "image", px: 300.4 })?.px).toBe(300);
    expect(cleanBlock({ kind: "tiles", px: 5 })?.px).toBe(PICTURE_PX.min);
    expect(cleanBlock({ kind: "video", px: 9000 })?.px).toBe(PICTURE_PX.max);
    expect(cleanBlock({ kind: "image", px: "300" })).not.toHaveProperty("px");
    expect(cleanBlock({ kind: "image" })).not.toHaveProperty("px");
    expect(cleanBlock({ kind: "heading", text: "Hi", px: 300 })).not.toHaveProperty("px");
    expect(cleanBlock({ kind: "bar", text: "Hi", url: "https://x.au", px: 300 })).not.toHaveProperty("px");
  });

  it("clicks to a set width near one, else keeps its own", () => {
    expect(sizePatch("image", 300)).toEqual({ width: undefined, px: 300 });
    expect(sizePatch("image", 610)).toEqual({ width: undefined, px: undefined });
    expect(sizePatch("image", 5000)).toEqual({ width: "full", px: undefined });
    expect(sizePatch("image", 485)).toEqual({ width: "narrow", px: undefined });
    expect(blockInner({ kind: "image", width: "narrow", px: 300 })).toBe(300);
  });

  it("is drawn at that width in the middle, and a picture not dragged as it always was", () => {
    const out = html([{ ...newBlock("image"), imageId: id, px: 300 }]);
    expect(out).toContain('<td align="center" style="padding:12px 16px">');
    expect(out).toContain('width="300" style="display:block;width:100%;max-width:300px');
    const before = html([{ ...newBlock("image"), imageId: id }]);
    expect(before).toContain(
      '<tr><td style="padding:12px 32px"><img src="' +
        id +
        '" alt="" width="616" style="display:block;width:100%;max-width:616px;height:auto;border:0;border-radius:8px">',
    );
    const tiles = html([{ ...newBlock("tiles"), tiles: [{ imageId: id, text: "", url: null }], columns: 1, px: 300 }]);
    expect(tiles).toContain('align="center" width="300"');
  });
});
