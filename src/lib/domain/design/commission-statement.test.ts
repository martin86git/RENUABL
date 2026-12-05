import { describe, expect, it } from "vitest";
import { commissionStatements, periodOf, type CommissionSale } from "./commission-statement";
import { DEFAULT_WORKSPACE, cleanSettings, commissionOf, type CommissionRule } from "./pricing";

const rule = (r: Partial<CommissionRule>): CommissionRule => ({ ...DEFAULT_WORKSPACE.settings.commission, ...r });
const sale = (n: number, o: Partial<CommissionSale> = {}): CommissionSale => ({
  jobId: `j${n}`,
  owner: "sam@example.com",
  customer: `Customer ${n}`,
  title: "Solar",
  wonOn: `2026-12-0${n}` as CommissionSale["wonOn"],
  value: 20000,
  commission: 1000,
  ...o,
});

describe("periods", () => {
  it("finds the week, month, quarter and financial year", () => {
    expect(periodOf("2026-12-05", "week")).toMatchObject({ from: "2026-11-30", to: "2026-12-06" });
    expect(periodOf("2026-12-05", "month")).toMatchObject({ from: "2026-12-01", to: "2026-12-31", label: "December 2026" });
    expect(periodOf("2026-12-05", "month", 12)).toMatchObject({ from: "2025-12-01", to: "2025-12-31" });
    expect(periodOf("2026-12-05", "quarter")).toMatchObject({ from: "2026-10-01", to: "2026-12-31" });
    expect(periodOf("2026-12-05", "year")).toMatchObject({ from: "2026-07-01", to: "2027-06-30" });
    expect(periodOf("2027-03-01", "year", 1)).toMatchObject({ from: "2025-07-01", to: "2026-06-30" });
  });
});

describe("hurdles and caps over a period", () => {
  it("leaves a quote's commission alone for hurdles and caps counted over a period", () => {
    const r = rule({ mode: "fixed", fixed: 500, hurdle: 5, hurdleBy: "count", cap: 100, capBy: "commission" });
    expect(commissionOf(r, 6.6, 0, 100)).toBe(500);
  });

  it("holds commission until enough sales are made, then pays every sale", () => {
    const r = rule({ hurdleBy: "count", hurdle: 3 });
    const two = commissionStatements(r, [sale(1), sale(2)])[0];
    expect(two).toMatchObject({ unlocked: false, total: 0, waiting: 2000, hurdleWords: "2 of 3 sales" });
    const three = commissionStatements(r, [sale(1), sale(2), sale(3)])[0];
    expect(three).toMatchObject({ unlocked: true, total: 3000 });
  });

  it("can pay only from the sale that reaches the hurdle", () => {
    const r = rule({ hurdleBy: "count", hurdle: 2, unlockPays: "after" });
    const s = commissionStatements(r, [sale(1), sale(2), sale(3)])[0];
    expect(s.rows.map((x) => x.pays)).toEqual([0, 1000, 1000]);
    expect(s.rows[0].note).toBe("Before the hurdle");
    const short = commissionStatements(r, [sale(1)])[0];
    expect(short).toMatchObject({ waiting: 0, toUnlock: "1 more sale to unlock commission", hurdleShare: 0.5 });
  });

  it("unlocks on dollars of sales", () => {
    const r = rule({ hurdleBy: "sales", hurdle: 50000 });
    expect(commissionStatements(r, [sale(1), sale(2)])[0].unlocked).toBe(false);
    expect(commissionStatements(r, [sale(1), sale(2), sale(3)])[0]).toMatchObject({
      unlocked: true,
      hurdleWords: "$60,000 of $50,000 sold: unlocked",
    });
  });

  it("caps commission in the period, and the number of sales paid", () => {
    const byDollars = commissionStatements(rule({ capBy: "commission", cap: 2500 }), [sale(1), sale(2), sale(3)])[0];
    expect(byDollars.rows.map((r) => r.pays)).toEqual([1000, 1000, 500]);
    expect(byDollars.total).toBe(2500);
    const byCount = commissionStatements(rule({ capBy: "count", cap: 2 }), [sale(3), sale(1), sale(2)])[0];
    expect(byCount.rows.map((r) => [r.sale.jobId, r.pays])).toEqual([
      ["j1", 1000],
      ["j2", 1000],
      ["j3", 0],
    ]);
  });

  it("counts a sale with no signed proposal towards the hurdle but pays nothing on it", () => {
    const s = commissionStatements(rule({ hurdleBy: "count", hurdle: 2 }), [sale(1), sale(2, { commission: null })])[0];
    expect(s).toMatchObject({ unlocked: true, total: 1000 });
    expect(s.rows[1].pays).toBeNull();
  });

  it("works out a deal with no signed proposal from a set amount or its size, never a share of a margin it doesn't know", () => {
    const none = sale(1, { commission: null, kw: 6.6, batteryKwh: 13.5 });
    expect(commissionStatements(rule({ mode: "fixed", fixed: 400 }), [none])[0].rows[0].pays).toBe(400);
    expect(commissionStatements(rule({ perPvKw: 100, perBatteryKwh: 20 }), [none])[0].rows[0].pays).toBe(930);
    expect(commissionStatements(rule({ mode: "margin", share: 0.5 }), [none])[0].rows[0].pays).toBeNull();
  });

  it("keeps each salesperson apart, nobody's last", () => {
    const list = commissionStatements(rule({}), [sale(1, { owner: null }), sale(2, { owner: "jo@example.com", value: 5000 }), sale(3)]);
    expect(list.map((s) => s.owner)).toEqual(["sam@example.com", "jo@example.com", null]);
  });

  it("keeps the kinds when saved, and a count as whole sales", () => {
    const c = cleanSettings({ commission: { hurdleBy: "count", hurdle: 4.6, capBy: "nonsense", period: "quarter" } }).commission;
    expect(c).toMatchObject({ hurdleBy: "count", hurdle: 5, capBy: "deal", period: "quarter" });
  });
});
