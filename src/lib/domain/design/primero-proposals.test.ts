import { describe, expect, it } from "vitest";
import { countsWords, keptName, looksLikePdf, outcomeOf, primeroExport } from "./primero-proposals";

const SECRET = "s".repeat(40);

describe("copying Primero's proposals", () => {
  it("is on only with Primero's https address and a long secret", () => {
    expect(primeroExport({})).toBeNull();
    expect(primeroExport({ PRIMERO_SITE_URL: "https://primero.example.com/", RENUABL_EXPORT_SECRET: "short" })).toBeNull();
    expect(primeroExport({ PRIMERO_SITE_URL: "ftp://x", RENUABL_EXPORT_SECRET: SECRET })).toBeNull();
    expect(primeroExport({ PRIMERO_SITE_URL: "https://primero.example.com/", RENUABL_EXPORT_SECRET: SECRET })).toEqual({
      url: "https://primero.example.com/api/export/proposal",
      secret: SECRET,
    });
  });

  it("reads Primero's answer", () => {
    expect(outcomeOf(200, true)).toBe("kept");
    expect(outcomeOf(200, false)).toBe("failed");
    expect(outcomeOf(404, false)).toBe("none");
    expect(outcomeOf(409, false)).toBe("mismatch");
    expect(outcomeOf(502, false)).toBe("failed");
  });

  it("knows a PDF by its bytes", () => {
    expect(looksLikePdf(new TextEncoder().encode("%PDF-1.7 ..."))).toBe(true);
    expect(looksLikePdf(new TextEncoder().encode("<html>"))).toBe(false);
  });

  it("keeps Primero's file name, made safe", () => {
    expect(keptName(`attachment; filename="Primero-proposal-26-Bonnie-View-Rd-signed.pdf"`, "1")).toBe(
      "Primero-proposal-26-Bonnie-View-Rd-signed.pdf",
    );
    expect(keptName(`attachment; filename="../../x.exe"`, "123")).toBe("Primero-proposal-123.pdf");
    expect(keptName(null, "123")).toBe("Primero-proposal-123.pdf");
  });

  it("says how it stands", () => {
    expect(countsWords({ total: 10, kept: 3, none: 2, mismatch: 1, failed: 0, full: 0, left: 4 })).toBe(
      "3 proposals copied, 2 with no proposal in Primero, 1 passed over (the email in Primero is another customer's). 4 of 10 deals still to look at.",
    );
  });
});
