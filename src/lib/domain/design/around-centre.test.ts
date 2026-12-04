import { describe, expect, it } from "vitest";
import { ROOF_IMAGE, aroundCentre, metresPerPixel } from "./roof-design";

describe("aroundCentre", () => {
  it("puts the next picture east a whole picture's width away", () => {
    const c = aroundCentre(-38.07, 145.48, 1, 0);
    const east = (c.lng - 145.48) * 111_320 * Math.cos((38.07 * Math.PI) / 180);
    expect(Math.abs(east - metresPerPixel(-38.07) * ROOF_IMAGE.width)).toBeLessThan(0.5);
    expect(Math.abs(c.lat + 38.07)).toBeLessThan(1e-9);
  });
  it("puts the picture south further south, and comes back to where it started", () => {
    expect(aroundCentre(-38.07, 145.48, 0, 1).lat).toBeLessThan(-38.07);
    const there = aroundCentre(-38.07, 145.48, 1, 1);
    const back = aroundCentre(there.lat, there.lng, -1, -1);
    expect(Math.abs(back.lat + 38.07)).toBeLessThan(1e-9);
    expect(Math.abs(back.lng - 145.48)).toBeLessThan(1e-9);
  });
});
