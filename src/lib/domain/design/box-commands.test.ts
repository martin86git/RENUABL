import { describe, expect, it } from "vitest";
import { readCommand, slashList } from "./box-commands";

describe("slashList", () => {
  it("lists every command for a bare slash", () => {
    expect(slashList("/")).toEqual(["customer", "deal"]);
  });
  it("narrows as the word is typed", () => {
    expect(slashList("/cu")).toEqual(["customer"]);
    expect(slashList("/D")).toEqual(["deal"]);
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
