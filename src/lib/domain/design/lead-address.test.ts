import { describe, expect, it } from "vitest";
import { placeMatchesWritten, writtenNumber, writtenPostcode } from "./lead-address";

describe("a lead's address against what Google found", () => {
  it("refuses another town of a similar street name", () => {
    expect(
      placeMatchesWritten("9 Mikkell Ct Pakenham VIC 3810 Australia", { line: "9 Michelle Court", suburb: "Traralgon", postcode: "3844" }),
    ).toBe(false);
  });
  it("takes the same home written another way", () => {
    expect(placeMatchesWritten("9 Mikkell Ct, Pakenham VIC 3810", { line: "9 Mikkell Court", suburb: "Pakenham", postcode: "3810" })).toBe(
      true,
    );
  });
  it("refuses another house number", () => {
    expect(placeMatchesWritten("9 Mikkell Ct Pakenham 3810", { line: "19 Mikkell Court", suburb: "Pakenham", postcode: "3810" })).toBe(
      false,
    );
  });
  it("needs the suburb when no postcode was written", () => {
    expect(placeMatchesWritten("28 Shearer Drive, Rowville", { line: "28 Shearer Drive", suburb: "Rowville", postcode: "3178" })).toBe(
      true,
    );
    expect(placeMatchesWritten("28 Shearer Drive, Rowville", { line: "28 Shearer Drive", suburb: "Ringwood", postcode: "3134" })).toBe(
      false,
    );
  });
  it("reads numbers and postcodes", () => {
    expect(writtenPostcode("1234 Long Road, Wantirna")).toBe(null);
    expect(writtenPostcode("1234 Long Road, Wantirna VIC 3152")).toBe("3152");
    expect(writtenNumber("3/14 Smith St")).toBe("14");
    expect(writtenNumber("Unit 2, 14 Smith St")).toBe("14");
    expect(writtenNumber("12A Smith St")).toBe("12a");
  });
});

describe("an address whose lines were joined", () => {
  it("still reads the postcode and suburb", () => {
    const typed = "9 Mikkell CtPakenham VIC 3810Australia";
    expect(writtenPostcode(typed)).toBe("3810");
    expect(placeMatchesWritten(typed, { line: "9 Mikkell Court", suburb: "Pakenham", postcode: "3810" })).toBe(true);
    expect(placeMatchesWritten(typed, { line: "9 Michelle Court", suburb: "Traralgon", postcode: "3844" })).toBe(false);
  });
});
