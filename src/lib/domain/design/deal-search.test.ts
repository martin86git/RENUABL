import { describe, expect, it } from "vitest";
import { dealMatches, searchWords } from "./deal-search";

const daniel = { customerName: "Daniel Kim", title: "Solar and battery", address: "34 Cummins Street, Mitcham VIC 3132" };

describe("dealMatches", () => {
  it("matches every deal when nothing is typed", () => {
    expect(dealMatches(daniel, "   ")).toBe(true);
  });
  it("finds a deal by the customer, the deal or the address, in any case and order", () => {
    expect(dealMatches(daniel, "daniel")).toBe(true);
    expect(dealMatches(daniel, "cummins KIM")).toBe(true);
    expect(dealMatches(daniel, "battery")).toBe(true);
    expect(dealMatches(daniel, "Mitcham, 3132")).toBe(true);
  });
  it("needs every word", () => {
    expect(dealMatches(daniel, "daniel seager")).toBe(false);
  });
  it("reads a deal with no address", () => {
    expect(dealMatches({ ...daniel, address: null }, "mitcham")).toBe(false);
  });
});

describe("searchWords", () => {
  it("drops commas and spare spaces", () => {
    expect(searchWords(" Kim,  Mitcham ")).toEqual(["kim", "mitcham"]);
  });
});
