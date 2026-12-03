import { describe, expect, it } from "vitest";
import { cleanPlanChoice, firstChargeAt, freeTrial, planMonthCents, trialBannerWords, trialEndsAt } from "./free-trial";

describe("the free month", () => {
  it("ends a calendar month after the business was made", () => {
    expect(trialEndsAt("2026-12-03T04:00:00.000Z").toISOString()).toBe("2027-01-03T04:00:00.000Z");
    expect(trialEndsAt("2027-01-31T00:00:00.000Z").toISOString()).toBe("2027-02-28T00:00:00.000Z");
  });
  it("reminds only in its last five days", () => {
    const made = "2026-12-01T00:00:00.000Z";
    expect(freeTrial(made, new Date("2026-12-20T00:00:00Z")).remind).toBe(false);
    const late = freeTrial(made, new Date("2026-12-28T12:00:00Z"));
    expect(late.remind).toBe(true);
    expect(late.daysLeft).toBe(4);
    expect(trialBannerWords(late)).toBe("Your free month ends in 4 days.");
    const over = freeTrial(made, new Date("2027-01-02T00:00:00Z"));
    expect(over.running).toBe(false);
    expect(over.remind).toBe(false);
  });
  it("prices the card's choices", () => {
    expect(planMonthCents({ seats: 1, year: false, voice: false, marketing: false })).toBe(4900);
    expect(planMonthCents({ seats: 2, year: true, voice: true, marketing: true })).toBe(3900 * 2 + 4900 + 4900);
  });
  it("takes only true switches", () => {
    expect(cleanPlanChoice({ year: "yes", voice: true })).toEqual({ year: false, voice: true, marketing: false });
  });
  it("charges at the month's end only when Stripe allows it", () => {
    const now = new Date("2026-12-28T00:00:00Z");
    expect(firstChargeAt({ endsAt: "2027-01-01T00:00:00.000Z", running: true }, now)).toBe(Date.parse("2027-01-01T00:00:00Z") / 1000);
    expect(firstChargeAt({ endsAt: "2026-12-29T00:00:00.000Z", running: true }, now)).toBeNull();
    expect(firstChargeAt(null, now)).toBeNull();
  });
});
