/**
 * Runs against a real Postgres when TEST_DATABASE_URL is set (skipped otherwise; `npm run test:db` sets it): the lead
 * webhook (domain/design/lead-hook.ts). That an address takes leads only while on, that a lead becomes a customer and a
 * deal with its source and owner, that a lead sent twice by its reference makes one deal, that someone with an open deal
 * gets a note instead, that a new address stops the old one, and that one business never reaches another's.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BUSINESS_TERMS_VERSION } from "@/lib/domain/design/account";

const url = process.env.TEST_DATABASE_URL;
const A = "owner@alpha-leadhook.test";
const B = "owner@beta-leadhook.test";

describe.skipIf(!url)("the lead webhook (database)", () => {
  let db: typeof import("./db");
  let hook: typeof import("./design-lead-hook");
  let a: string;
  let b: string;
  const place = async () => null;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    db = await import("./db");
    await db.resetDbForTests();
    const repo = await import("./design-repo");
    hook = await import("./design-lead-hook");
    await db.query(`delete from businesses where created_by in ($1,$2)`, [A, B]);
    a = (await repo.createBusiness(A, "Alpha Solar", BUSINESS_TERMS_VERSION)).businessId;
    b = (await repo.createBusiness(B, "Beta Solar", BUSINESS_TERMS_VERSION)).businessId;
  });
  afterAll(async () => {
    await db.query(`delete from businesses where created_by in ($1,$2)`, [A, B]);
  });

  it("takes a lead only while switched on, as a deal with its source and owner", async () => {
    const { token } = await hook.leadHookOf(a, A);
    expect(token).toMatch(/^[a-f0-9]{48}$/);
    const off = await hook.takeHookPost(token, { email: "jo@example.com" }, { place });
    expect(off.status).toBe(409);
    expect((await hook.saveLeadHook(a, { on: true, source: "Website", giveTo: B }, A)).ok).toBe(false);
    expect((await hook.saveLeadHook(a, { on: true, source: "Website", giveTo: A }, A)).ok).toBe(true);

    const res = await hook.takeHookPost(
      token,
      { first_name: "Jo", last_name: "Citizen", email: "jo@example.com", interest: "Solar and a battery", lead_id: "L-1" },
      { place },
    );
    expect(res).toMatchObject({ status: 201, body: { ok: true } });
    const rows = await db.query<{ source: string; title: string; stage: string; owner: string | null }>(
      `select c.source, j.title, j.stage, j.owner_email as owner from design_jobs j join design_customers c on c.business_id = j.business_id and c.id = j.customer_id
        where j.business_id = $1 and lower(c.email) = 'jo@example.com'`,
      [a],
    );
    expect(rows).toEqual([{ source: "Website", title: "Solar and a battery", stage: "lead", owner: A }]);

    // Sent again with the same reference (Zapier retrying): one deal still.
    const again = await hook.takeHookPost(token, { first_name: "Jo", email: "jo@example.com", lead_id: "L-1" }, { place });
    expect(again.body.message).toMatch(/came in before/);
    // Without a reference, someone with an open deal gets a note on it, not a second deal.
    const noted = await hook.takeHookPost(token, { first_name: "Jo", email: "jo@example.com", message: "Any update?" }, { place });
    expect(noted.body.message).toMatch(/noted on it/);
    const deals = await db.query(
      `select 1 from design_jobs j join design_customers c on c.business_id = j.business_id and c.id = j.customer_id where j.business_id = $1 and lower(c.email) = 'jo@example.com'`,
      [a],
    );
    expect(deals.length).toBe(1);

    // A lead with no way to reach them is refused and listed as such.
    expect((await hook.takeHookPost(token, { name: "No Contact" }, { place })).status).toBe(422);
    const recent = await hook.recentHookPosts(a);
    expect(recent.map((r) => r.outcome)).toEqual(["refused", "noted", "already", "taken"]);
    expect(await hook.recentHookPosts(b)).toEqual([]);
  });

  it("stops the old address when a new one is made, and knows no made-up one", async () => {
    const { token: old } = await hook.leadHookOf(a, A);
    await hook.renewLeadHook(a, A);
    const { token: fresh } = await hook.leadHookOf(a, A);
    expect(fresh).not.toBe(old);
    expect((await hook.takeHookPost(old, { email: "x@example.com" }, { place })).status).toBe(404);
    expect((await hook.takeHookPost("f".repeat(48), { email: "x@example.com" }, { place })).status).toBe(404);
    expect((await hook.takeHookPost("nope", { email: "x@example.com" }, { place })).status).toBe(404);
    expect((await hook.takeHookPost(fresh, { email: "new@example.com", phone: "0491 570 157" }, { place })).status).toBe(201);
  });
});
