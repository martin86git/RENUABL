import { describe, expect, it } from "vitest";
import { readCommand, roofHref, slashList } from "./box-commands";

describe("slashList", () => {
  it("lists every command for a bare slash", () => {
    expect(slashList("/")).toEqual(["customer", "deal", "address"]);
  });
  it("narrows as the word is typed", () => {
    expect(slashList("/cu")).toEqual(["customer"]);
    expect(slashList("/D")).toEqual(["deal", "address"]);
    expect(slashList("/ad")).toEqual(["address"]);
    expect(slashList("/r")).toEqual(["address"]);
    expect(slashList("/j")).toEqual(["deal"]);
  });
  it("says nothing mid-sentence, after a space or for no match", () => {
    expect(slashList("half 1/2")).toBeNull();
    expect(slashList("/customer ")).toBeNull();
    expect(slashList("/zz")).toBeNull();
    expect(slashList("")).toBeNull();
  });
});

describe("readCommand", () => {
  it("reads a slash command and what follows", () => {
    expect(readCommand("/customer jo")).toEqual({ command: "customer", rest: "jo" });
    expect(readCommand("/deal ")).toEqual({ command: "deal", rest: "" });
  });
  it("reads the word alone when a search follows", () => {
    expect(readCommand("customer Michae")).toEqual({ command: "customer", rest: "Michae" });
    expect(readCommand("Deal Glen Waverley")).toEqual({ command: "deal", rest: "Glen Waverley" });
  });
  it("leaves questions for Sol", () => {
    expect(readCommand("deals that have gone quiet")).toBeNull();
    expect(readCommand("customer who rang yesterday?")).toBeNull();
    expect(readCommand("deals at proposal sent the longest")).toBeNull();
    expect(readCommand("customer ")).toBeNull();
    expect(readCommand("Which deals need me")).toBeNull();
  });
});

describe("the address command", () => {
  it("reads design and address with a street after them", () => {
    expect(readCommand("design 12 Smith Street")).toEqual({ command: "address", rest: "12 Smith Street" });
    expect(readCommand("/address 8 Example Ct")).toEqual({ command: "address", rest: "8 Example Ct" });
  });
  it("leaves design questions to Sol", () => {
    expect(readCommand("design it for me with a battery?")).toBeNull();
    expect(readCommand("design the next install")).toBeNull();
  });
  it("opens the designer on the roof", () => {
    expect(roofHref({ line: "8 Example Court", suburb: "Glen Waverley", state: "VIC", postcode: "3150", lat: -37.88, lng: 145.16 })).toBe(
      "/design/roof?at=-37.880000,145.160000&address=8%20Example%20Court%2C%20Glen%20Waverley%2C%20VIC%2C%203150",
    );
  });
});
