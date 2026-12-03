import { describe, expect, it } from "vitest";
import { emailsFrom } from "./contacts";

describe("emailsFrom", () => {
  it("reads addresses typed or pasted any way", () => {
    const r = emailsFrom('a@x.com, B@X.com;\nJo Lee <jo@lee.com.au> "c@y.org" mailto:d@z.net a@x.com', 10);
    expect(r.emails).toEqual(["a@x.com", "b@x.com", "jo@lee.com.au", "c@y.org", "d@z.net"]);
    expect(r.bad).toEqual([]);
    expect(r.tooMany).toBe(false);
  });
  it("says what it couldn't read, and when there are too many", () => {
    const r = emailsFrom("good@x.com bad@ another@", 10);
    expect(r.emails).toEqual(["good@x.com"]);
    expect(r.bad).toEqual(["bad@", "another@"]);
    expect(emailsFrom("a@x.com b@x.com c@x.com", 2)).toMatchObject({ emails: ["a@x.com", "b@x.com"], tooMany: true });
  });
  it("answers nothing for nothing", () => {
    expect(emailsFrom(undefined, 5)).toEqual({ emails: [], bad: [], tooMany: false });
  });
});
