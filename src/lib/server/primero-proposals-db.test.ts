/**
 * Runs against a real Postgres when TEST_DATABASE_URL is set (skipped otherwise; `npm run test:db` sets it): Primero's
 * proposals copied onto the deals brought in from HubSpot (primero-proposals.ts), with Primero's export stood in for by a
 * fake fetch. That a PDF lands in the deal's Attachments, that a deal with none or another customer's email gets
 * nothing, that each deal is asked for once, and that another business never copies at all.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { BUSINESS_TERMS_VERSION } from "@/lib/domain/design/account";
import { cleanCustomerInput, cleanJobInput } from "@/lib/domain/design/crm";

const url = process.env.TEST_DATABASE_URL;
const A = "owner@primero-copy.test";
const B = "owner@other-copy.test";
const SECRET = "x".repeat(40);

describe.skipIf(!url)("copying Primero's proposals onto HubSpot deals (database)", () => {
  let db: typeof import("./db");
  let copy: typeof import("./primero-proposals");
  let a: string;
  let b: string;
  const jobs: Record<string, string> = {};

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.PRIMERO_SITE_URL = "https://primero.example.com";
    process.env.RENUABL_EXPORT_SECRET = SECRET;
    db = await import("./db");
    await db.resetDbForTests();
    const repo = await import("./design-repo");
    const crm = await import("./design-crm-repo");
    copy = await import("./primero-proposals");
    await db.query(`delete from businesses where created_by = any($1)`, [[A, B]]);
    a = (await repo.createBusiness(A, "Primero Electric & Solar", BUSINESS_TERMS_VERSION)).businessId;
    b = (await repo.createBusiness(B, "Other Solar", BUSINESS_TERMS_VERSION)).businessId;
    await db.query(`create table if not exists design_imports (
       business_id text not null references businesses(id) on delete cascade, source text not null, ref text not null,
       job_id text, reference text, by_email text not null, at timestamptz not null default now(),
       primary key (business_id, source, ref))`);
    for (const [ref, email] of [
      ["101", "jo@example.com"],
      ["102", "sam@example.com"],
      ["103", "kim@example.com"],
    ]) {
      const c = cleanCustomerInput({ name: `Customer ${ref}`, email });
      const j = cleanJobInput({ title: "Solar" });
      if (!c.ok || !j.ok) throw new Error("unexpected");
      const made = await crm.createCustomer(a, c.value, j.value, A);
      if (made === "full" || !made.job) throw new Error("unexpected");
      jobs[ref] = made.job.id;
      await db.query(`insert into design_imports (business_id, source, ref, job_id, by_email) values ($1, 'hubspot', $2, $3, $4)`, [
        a,
        ref,
        made.job.id,
        A,
      ]);
    }
  });
  afterEach(() => vi.unstubAllGlobals());
  afterAll(async () => {
    await db.query(`delete from businesses where created_by = any($1)`, [[A, B]]);
  });

  it("is Primero's own business only", async () => {
    expect(await copy.isPrimero(a)).toBe(true);
    expect(await copy.isPrimero(b)).toBe(false);
  });

  it("keeps a PDF on its deal, passes over none and another customer's, and asks for each deal once", async () => {
    const fake = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const u = new URL(String(input));
      expect(u.origin + u.pathname).toBe("https://primero.example.com/api/export/proposal");
      expect((init?.headers as Record<string, string>).authorization).toBe(`Bearer ${SECRET}`);
      const deal = u.searchParams.get("deal");
      if (deal === "101") {
        expect(u.searchParams.get("email")).toBe("jo@example.com");
        return new Response(new TextEncoder().encode("%PDF-1.7 signed"), {
          headers: {
            "content-type": "application/pdf",
            "content-disposition": `attachment; filename="Primero-proposal-1-Sample-St-signed.pdf"`,
          },
        });
      }
      if (deal === "102") return Response.json({ none: true }, { status: 404 });
      return Response.json({ mismatch: true }, { status: 409 });
    });
    vi.stubGlobal("fetch", fake);
    const run = await copy.copyNext(a, A);
    expect(Object.fromEntries(run.done.map((d) => [d.ref, d.outcome]))).toEqual({ "101": "kept", "102": "none", "103": "mismatch" });
    expect(run.counts).toMatchObject({ total: 3, kept: 1, none: 1, mismatch: 1, left: 0 });
    const files = await db.query<{ name: string; type: string }>(
      `select name, type from design_deal_files where business_id = $1 and job_id = $2`,
      [a, jobs["101"]],
    );
    expect(files).toEqual([{ name: "Primero-proposal-1-Sample-St-signed.pdf", type: "application/pdf" }]);

    const again = await copy.copyNext(a, A);
    expect(again.done).toEqual([]);
    expect(fake).toHaveBeenCalledTimes(3);
  });

  it("asks again for the ones that failed only when told to", async () => {
    await db.query(`update design_primero_copies set outcome = 'failed' where business_id = $1 and ref = '102'`, [a]);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ none: true }, { status: 404 })),
    );
    expect((await copy.copyNext(a, A)).done).toEqual([]);
    await copy.retryFailed(a);
    expect((await copy.copyNext(a, A)).done).toEqual([{ ref: "102", outcome: "none" }]);
  });
});
