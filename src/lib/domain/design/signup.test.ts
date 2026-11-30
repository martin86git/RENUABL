import { describe, expect, it } from "vitest";
import { cleanSignup } from "./signup";

const good = {
  firstName: " Martin ",
  lastName: "Smith",
  company: "Sunrise Solar",
  email: "Martin@Example.com",
  password: "a-long-password",
  terms: true,
};

describe("the Get started form", () => {
  it("takes a whole sign-up, cleaned", () => {
    const r = cleanSignup(good);
    expect(r.ok && r.signup).toEqual({
      firstName: "Martin",
      lastName: "Smith",
      company: "Sunrise Solar",
      email: "martin@example.com",
      password: "a-long-password",
      kind: "retailer",
    });
  });
  it("asks for what is missing", () => {
    expect(cleanSignup({ ...good, lastName: "" }).ok).toBe(false);
    expect(cleanSignup({ ...good, company: "" }).ok).toBe(false);
    expect(cleanSignup({ ...good, email: "not an email" }).ok).toBe(false);
    expect(cleanSignup({ ...good, password: "short" }).ok).toBe(false);
    expect(cleanSignup({ ...good, terms: false }).ok).toBe(false);
  });
  it("keeps an installer an installer", () => {
    const r = cleanSignup({ ...good, kind: "installer" });
    expect(r.ok && r.signup.kind).toBe("installer");
  });
});
