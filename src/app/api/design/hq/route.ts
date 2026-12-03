import { cleanRemoveIds, type OwnCustomer } from "@/lib/domain/design/hq";
import { cleanTicketWords } from "@/lib/domain/design/support";
import { steerSiteCall } from "@/lib/server/site-call";
import { listDesignBusinesses } from "@/lib/server/design-admin-repo";
import { answer, readBody } from "@/lib/server/design-context";
import { deleteCustomer, listCustomers } from "@/lib/server/design-crm-repo";
import { hqLeads, hqRecentBookings, hqSiteCalls } from "@/lib/server/design-hq";
import { memberByEmail } from "@/lib/server/design-repo";
import { bringLeadsIntoCrm } from "@/lib/server/renuabl-leads";
import { staffBehind } from "@/lib/server/design-staff-view";
import { staffReply, staffSetResolved, staffTickets } from "@/lib/server/design-support";

// Hidden from everyone but RENUABL's staff: anyone else is answered as if there were nothing here.
const nothing = () => new Response(null, { status: 404 });

/** The customers in the staff member's own account (never a sample's): what the Test deals tab lists. */
async function ownCustomers(staff: string): Promise<OwnCustomer[]> {
  const me = await memberByEmail(staff);
  if (!me) return [];
  const rows = await listCustomers(me.businessId);
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    source: c.source,
    jobs: c.jobs,
    stage: c.stage ?? null,
    createdAt: c.createdAt,
  }));
}

/**
 * GET (staff) → { leads, tickets, businesses, own }: what RENUABL admin shows (domain/design/hq.ts). Anyone who asked
 * for a demo or to talk to sales and isn't in RENUABL's own sales pipeline yet is brought into it first
 * (renuabl-leads.ts), so earlier requests show there too.
 */
export async function GET(request: Request) {
  return answer(async () => {
    const staff = await staffBehind();
    if (!staff) return nothing();
    // ?calls=1: only the homepage's test calls, asked every few seconds while the page is open, so a call shows at once.
    if (new URL(request.url).searchParams.get("calls") === "1")
      return Response.json({
        ok: true,
        calls: await hqSiteCalls().catch(() => []),
        // And demos booked, for the same box (3 Dec 2026, Martin: "show the call box for demo bookings too").
        bookings: await hqRecentBookings().catch(() => []),
      });
    await bringLeadsIntoCrm().catch(() => 0);
    const [leads, tickets, businesses, own, calls] = await Promise.all([
      hqLeads(),
      staffTickets(),
      listDesignBusinesses(),
      ownCustomers(staff).catch(() => []),
      hqSiteCalls().catch(() => []),
    ]);
    return Response.json({ ok: true, leads, tickets, businesses, own, calls });
  });
}

/**
 * POST (staff) { id, do: "reply", text, resolve? } | { id, do: "resolve" | "reopen" }: RENUABL answers a business's
 * support ticket, as /api/admin/support does. A reply emails the person who raised it.
 * { do: "remove-customers", ids }: removes those customers, with their deals and records, from the staff member's own
 * account for good (test deals; the page asks twice first). Only ever their own account.
 */
export async function POST(request: Request) {
  return answer(async () => {
    const staff = await staffBehind();
    if (!staff) return nothing();
    const read = await readBody(request, 12000);
    if ("refuse" in read) return read.refuse;
    const { body } = read;
    if (body.do === "remove-customers") {
      const me = await memberByEmail(staff);
      const ids = cleanRemoveIds(body.ids);
      if (!me || ids.length === 0) return Response.json({ ok: false, message: "Tick who to remove first." }, { status: 422 });
      let removed = 0;
      for (const cid of ids) if (await deleteCustomer(me.businessId, cid)) removed += 1;
      return Response.json({ ok: true, removed });
    }
    // Telling the agent something on a homepage test call that's on (3 Dec 2026, Martin).
    if (body.do === "steer") {
      const call = typeof body.call === "string" && /^sc_[0-9a-f]{24}$/.test(body.call) ? body.call : null;
      if (!call) return Response.json({ ok: false, message: "Which call?" }, { status: 400 });
      const done = await steerSiteCall(call, { text: body.text, say: body.say === true });
      if (done === "sent") return Response.json({ ok: true });
      const message =
        done === "empty"
          ? "Write what to tell it first."
          : done === "not-on"
            ? "The call isn't on any more."
            : "It didn't reach the call. Try again.";
      return Response.json({ ok: false, message }, { status: done === "failed" ? 502 : 409 });
    }
    const id = typeof body.id === "string" && /^st_[0-9a-f]{20}$/.test(body.id) ? body.id : null;
    if (!id) return Response.json({ ok: false, message: "Which ticket?" }, { status: 400 });
    const gone = () => Response.json({ ok: false, message: "No such ticket." }, { status: 404 });
    if (body.do === "reply") {
      const text = cleanTicketWords(body.text);
      if (!text) return Response.json({ ok: false, message: "Write the reply first." }, { status: 422 });
      const done = await staffReply(id, staff, text, body.resolve === true);
      return done ? Response.json({ ok: true, emailed: done === "emailed" }) : gone();
    }
    if (body.do === "resolve" || body.do === "reopen")
      return (await staffSetResolved(id, body.do === "resolve")) ? Response.json({ ok: true }) : gone();
    return Response.json({ ok: false, message: "That isn't something a ticket does." }, { status: 400 });
  });
}
