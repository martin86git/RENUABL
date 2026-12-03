import { describe, expect, it } from "vitest";
import {
  DEFAULT_HOOK_SOURCE,
  TEST_LEAD,
  cleanLeadHookInput,
  hookNote,
  hookSource,
  hookTitle,
  hookUrl,
  isHookToken,
  readHookLead,
} from "./lead-hook";

const read = (body: unknown) => {
  const r = readHookLead(body);
  if (!r.ok) throw new Error(r.message);
  return r.lead;
};

describe("reading a posted lead", () => {
  it("reads Zapier's plain field names", () => {
    const l = read(TEST_LEAD);
    expect(l).toMatchObject({
      firstName: "Test",
      lastName: "Lead",
      email: "test.lead@example.com",
      phone: "0491 570 006",
      address: "1 Example Street, Glen Waverley VIC 3150",
      wants: "Solar and a battery",
    });
    expect(l.extra).toEqual([]);
  });

  it("reads other names a form or provider uses, a whole name split, and an address in parts", () => {
    const l = read({
      "Full Name": "Liam Gibson",
      "Email Address": "LIAM@example.com",
      Mobile: "0491 570 156",
      Street: "12 Sample Road",
      City: "Pakenham",
      State: "VIC",
      Zip: "3810",
      "Lead Ref": "1174658",
      "Requested items": "Solar with microinverters, a battery",
      "Timeframe for purchase": "In the next 3 months",
    });
    expect(l).toMatchObject({ firstName: "Liam", lastName: "Gibson", email: "liam@example.com", phone: "0491 570 156" });
    expect(l.address).toBe("12 Sample Road, Pakenham, VIC 3810");
    expect(l.ref).toBe("1174658");
    expect(l.wants).toBe("Solar with microinverters, a battery");
    // Anything not one of ours is kept word for word.
    expect(l.extra).toEqual(["Timeframe for purchase: In the next 3 months"]);
  });

  it("reads a nested object, as Zapier can send it", () => {
    expect(read({ contact: { first_name: "Jo", email: "jo@example.com" } })).toMatchObject({ firstName: "Jo", email: "jo@example.com" });
  });

  it("needs an email or a phone, and keeps markup out", () => {
    expect(readHookLead({ name: "No Way" })).toEqual({ ok: false, message: "A lead needs an email or a phone number." });
    expect(readHookLead("nope").ok).toBe(false);
    expect(read({ email: "x@example.com", message: "<b>Hi</b> <script>bad()</script> there" }).message).toBe("Hi bad() there");
    expect(read({ email: "not an email", phone: "0491 570 157" }).email).toBe("");
  });

  it("names the deal and its source", () => {
    const l = read({ email: "a@example.com" });
    expect(hookTitle(l)).toBe("Solar");
    expect(hookSource(l, { source: "" })).toBe(DEFAULT_HOOK_SOURCE);
    expect(hookSource(l, { source: "Website" })).toBe("Website");
    expect(hookSource(read({ email: "a@example.com", source: "Facebook" }), { source: "Website" })).toBe("Facebook");
    expect(hookNote(read(TEST_LEAD), "Website")).toContain("New lead from Website (Zapier).");
  });
});

describe("the webhook's settings and address", () => {
  it("cleans what the page sends", () => {
    expect(cleanLeadHookInput({ on: true, source: " Web<site> ", giveTo: " Sam@X.example " })).toEqual({
      on: true,
      source: "Website",
      giveTo: "sam@x.example",
    });
    expect(cleanLeadHookInput({ giveTo: "nope" })).toEqual({ on: false, source: "", giveTo: null });
  });
  it("makes the address and knows its token", () => {
    const t = "a".repeat(48);
    expect(hookUrl("https://www.renuabl.com.au/", t)).toBe(`https://www.renuabl.com.au/api/leads/${t}`);
    expect(isHookToken(t)).toBe(true);
    expect(isHookToken("abc")).toBe(false);
  });
});
