import { describe, expect, it } from "vitest";
import { leadDealTitle } from "./renuabl-leads";

describe("a RENUABL Business lead's deal", () => {
  it("is named for the company and what they asked for", () => {
    expect(leadDealTitle("demo-request", "Brightside Solar")).toBe("Brightside Solar · Demo request");
    expect(leadDealTitle("enterprise", "  ")).toBe("RENUABL Business · Enterprise enquiry");
    expect(leadDealTitle("something-new", null)).toBe("RENUABL Business · Enquiry");
    expect(leadDealTitle("demo", "x".repeat(100)).length).toBeLessThanOrEqual(60);
  });
});
