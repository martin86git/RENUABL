import { describe, expect, it } from "vitest";
import {
  DEFAULT_WORKSPACE,
  cleanSettings,
  commissionLabel,
  commissionOf,
  marginBeforeSplit,
  withCommissionMode,
  type CommissionRule,
} from "./pricing";
import { MARGIN_KEY, quoteTotals, type Costing } from "./quote";

const rule = (r: Partial<CommissionRule>): CommissionRule => ({ ...DEFAULT_WORKSPACE.settings.commission, ...r });

describe("sales commission", () => {
  it("pays by size, as before, with a cap", () => {
    const r = rule({ perPvKw: 100, perBatteryKwh: 20 });
    expect(commissionOf(r, 6.6, 13.5, 2000)).toBe(930);
    expect(commissionOf({ ...r, cap: 800 }, 6.6, 13.5, 2000)).toBe(800);
  });

  it("pays a set amount, only on a margin at or above the hurdle", () => {
    const r = rule({ mode: "fixed", fixed: 500, hurdle: 1500 });
    expect(commissionOf(r, 10, 0, 1500)).toBe(500);
    expect(commissionOf(r, 10, 0, 1499)).toBe(0);
  });

  it("splits the margin above the hurdle, up to the cap", () => {
    const r = rule({ mode: "margin", share: 0.6 });
    expect(commissionOf(r, 6.6, 0, 3000)).toBe(1800);
    expect(commissionOf({ ...r, hurdle: 1000 }, 6.6, 0, 3000)).toBe(1200);
    expect(commissionOf({ ...r, hurdle: 1000, cap: 1000 }, 6.6, 0, 3000)).toBe(1000);
    expect(commissionOf({ ...r, hurdle: 4000 }, 6.6, 0, 3000)).toBe(0);
  });

  it("finds the margin before the split from the business's own", () => {
    const r = rule({ mode: "margin", share: 0.6, hurdle: 1000 });
    expect(marginBeforeSplit(r, 1800)).toBe(3000);
    expect(marginBeforeSplit({ ...r, cap: 1000 }, 2000)).toBe(3000);
    expect(marginBeforeSplit(r, 800)).toBe(800);
    expect(marginBeforeSplit(rule({ perPvKw: 50 }), 1234)).toBe(1234);
  });

  it("keeps the mode when saved, and older settings read as by size", () => {
    expect(cleanSettings({ commission: { perPvKw: 40 } }).commission).toMatchObject({ mode: "size", perPvKw: 40, share: 0 });
    const s = withCommissionMode(DEFAULT_WORKSPACE.settings, "margin");
    expect(cleanSettings(s).commission.mode).toBe("margin");
    expect(cleanSettings({ commission: { mode: "bogus", share: 2 } }).commission).toMatchObject({ mode: "size", share: 0.95 });
  });

  it("names the line by the rule", () => {
    expect(commissionLabel(rule({ mode: "margin", share: 0.6, hurdle: 1000, cap: 2000 }))).toBe(
      "Commission (60% of the margin above $1,000, capped at $2,000)",
    );
    expect(commissionLabel(rule({ mode: "fixed", fixed: 500, hurdle: 1500 }))).toBe(
      "Commission ($500 a sale, on a margin of $1,500 or more)",
    );
  });
});

describe("a margin split in a quote", () => {
  const r = rule({ mode: "margin", share: 0.6 });
  const label = commissionLabel(r);
  // Hardware 5,000; margin to split 3,000: commission 1,800, the business keeps 1,200; price 8,000 ex GST.
  const costing: Costing = {
    panels: 14,
    pvKw: 6.65,
    batteryKwh: 0,
    lines: [
      { group: "Panels", label: "14 × Panel", amount: 5000, qty: 14 },
      { group: "Commission", label, amount: 1800 },
    ],
    hardware: 5000,
    install: 0,
    commission: 1800,
    commissionRule: { rule: r, pvKw: 6.65, batteryKwh: 0 },
    cost: 6800,
    margin: 1200,
    priceExGst: 8000,
    priceIncGst: 8800,
    missing: 0,
  };

  it("leaves the price where it would be without commission", () => {
    const t = quoteTotals(costing, { "Panels|# × Panel": { amount: 5000 } });
    expect(t.margin).toBe(1200);
    expect(t.priceExGst).toBe(8000);
  });

  it("works the split out again from a margin typed over", () => {
    const t = quoteTotals(costing, { [MARGIN_KEY]: { amount: 2000 } });
    expect(t.margin).toBe(2000);
    expect(t.lines.find((l) => l.group === "Commission")!.amount).toBe(3000);
    expect(t.priceExGst).toBe(10000);
  });

  it("keeps the whole margin when the commission is taken out", () => {
    const t = quoteTotals(costing, { "Commission|Commission (#% of the margin)": { removed: true } });
    expect(t.margin).toBe(3000);
    expect(t.priceExGst).toBe(8000);
  });
});
