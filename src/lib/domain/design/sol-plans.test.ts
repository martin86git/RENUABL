import { describe, expect, it } from "vitest";
import { SOL_PLANS, cleanSolPlan, solPlanRequestNote } from "./sol-plans";

describe("Sol's plans", () => {
  it("rise in price and credits", () => {
    for (let i = 1; i < SOL_PLANS.length; i++) {
      expect(SOL_PLANS[i].cents).toBeGreaterThan(SOL_PLANS[i - 1].cents);
      expect(SOL_PLANS[i].credits).toBeGreaterThan(SOL_PLANS[i - 1].credits);
    }
  });
  it("takes only a plan we offer", () => {
    expect(cleanSolPlan("pro")).toBe("pro");
    expect(cleanSolPlan("gold")).toBeNull();
    expect(cleanSolPlan(undefined)).toBeNull();
  });
  it("tells staff nothing was charged", () => {
    expect(solPlanRequestNote({ plan: "lite", business: "Sunrise Solar", by: "sam@x.com" })).toMatch(/Nothing has been charged/);
  });
});
