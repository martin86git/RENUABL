import { describe, expect, it } from "vitest";
import { dealYears, inYear, yearOfDeal } from "./deal-years";

describe("deals by the year they were made", () => {
  it("reads the year in the market's time, not UTC", () => {
    // 31 Dec 2025, 2 pm UTC is already New Year's morning in Melbourne.
    expect(yearOfDeal("2025-12-31T14:00:00Z")).toBe(2026);
    expect(yearOfDeal("2021-06-15T03:00:00Z")).toBe(2021);
    // Still the old year late on 31 Dec in Melbourne, and the new one at midnight UTC on 1 Jan.
    expect(yearOfDeal("2025-12-31T12:00:00Z")).toBe(2025);
    expect(yearOfDeal("2026-01-01T00:00:00Z")).toBe(2026);
    expect(yearOfDeal("2025-12-30T23:00:00Z")).toBe(2025);
    expect(yearOfDeal("not a date")).toBeNull();
    expect(yearOfDeal(null)).toBeNull();
  });
  it("lists the years newest first with how many, and filters by one", () => {
    const deals = [{ createdAt: "2021-03-01T00:00:00Z" }, { createdAt: "2026-05-01T00:00:00Z" }, { createdAt: "2021-09-01T00:00:00Z" }];
    expect(dealYears(deals)).toEqual([
      { year: 2026, count: 1 },
      { year: 2021, count: 2 },
    ]);
    expect(deals.filter((d) => inYear(d.createdAt, 2021))).toHaveLength(2);
    expect(deals.filter((d) => inYear(d.createdAt, null))).toHaveLength(3);
  });
});
