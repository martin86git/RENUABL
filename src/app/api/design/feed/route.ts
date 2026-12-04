import { after } from "next/server";
import { answer, requireMember, viewerOf } from "@/lib/server/design-context";
import { fireDue } from "@/lib/server/design-sol-agents";
import { lineUpHellos } from "@/lib/server/design-hello";
import { solAsksForDesigns, solAsksOnDeals } from "@/lib/server/design-deal-team-repo";
import { dayDone, dealFeed, exampleCount, feedExtras, markDeal, unmarkDeal } from "@/lib/server/design-feed";
import { cleanLeadRule, type LaterChoice, type MarkKind } from "@/lib/domain/design/deal-feed";
import { bookedJobs, loadPrefs, savePrefs } from "@/lib/server/design-after-sale-repo";
import { installDayChoices } from "@/lib/domain/design/install-days";
import { todayInMarket } from "@/lib/domain/market";
import { addDaysISO } from "@/lib/domain/scheduling";
import { can, seesAllDeals } from "@/lib/domain/design/account";

/**
 * GET → { deals, callsOn, team }: the deal feed on Today (deal-feed.ts), every deal this member may see that is being
 * sold or heading to install, whether Sol may ring customers, and the others in the business to bring in.
 */
export async function GET(request: Request) {
  return answer(async () => {
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    // ?job=<id> → { deal }: that one deal's card, for Sol's line at the top of its page (sol-on-deal.ts); null when it
    // isn't one the member may see, or isn't being sold or heading to install.
    const only = new URL(request.url).searchParams.get("job");
    if (only) {
      const [deal] = await dealFeed(who.member, viewerOf(who.member), only);
      return Response.json({ ok: true, deal: deal ?? null });
    }
    // Sol looks over the deals not yet designed whose customers have said what they want, and asks for a design in
    // the deal's team chat (at most every few minutes a business; by rule, no credit).
    await solAsksForDesigns(who.member.businessId).catch((e) => console.error("sol's design requests", e instanceof Error ? e.message : e));
    // And asks for a reply where a customer is waiting, and for an install day where a sale is ready to book.
    await solAsksOnDeals(who.member.businessId).catch((e) =>
      console.error("sol's reply and booking requests", e instanceof Error ? e.message : e),
    );
    const day = todayInMarket();
    const [deals, extras, examples, today, prefs, booked] = await Promise.all([
      dealFeed(who.member, viewerOf(who.member)),
      feedExtras(who.member.businessId, who.member.email),
      exampleCount(who.member.businessId).catch(() => null),
      dayDone(who.member.businessId, who.member.email).catch(() => null),
      loadPrefs(who.member.businessId).catch(() => null),
      bookedJobs(who.member.businessId, day, addDaysISO(day, 80)).catch(() => []),
    ]);
    // The days Sol offers for a signed deal's install (install-days.ts): free days in weeks not yet full, the whole team's.
    const installDays = installDayChoices({ booked: booked.map((b) => b.date), perWeek: prefs?.weeklyCapacity ?? 5, today: day });
    const signOff = { sender: who.member.firstName ?? "", business: who.member.businessName };
    // What has come due in Sol's outbox goes after the answer, as when the board is read (not while viewing as someone).
    if (!who.member.viewedBy) {
      const business = { id: who.member.businessId, name: who.member.businessName };
      // A new lead's hello is lined up first (first-contact.ts), then whatever has come due goes.
      after(async () => {
        await lineUpHellos(business).catch((e) => console.error("Sol couldn't line up a hello", e instanceof Error ? e.message : e));
        await fireDue(business).catch((e) => console.error("Sol's outbox couldn't send", e instanceof Error ? e.message : e));
      });
    }
    // Who is reading, so Today follows the team (10 Nov 2026): the owner opens on everyone's deals, others on their own.
    return Response.json({
      ok: true,
      deals,
      ...extras,
      examples,
      today,
      role: who.member.role,
      // An admin (every deal, and settings) picks the pipeline Today shows (15 Nov 2026, Martin).
      admin: can(who.member.role, "prices", who.member.permissions) && seesAllDeals(who.member.role, who.member.permissions),
      leadRule: prefs?.leadRule ?? "adder",
      installDays,
      signOff,
    });
  });
}

const KINDS: readonly MarkKind[] = ["done", "later"];
const LATER: readonly LaterChoice[] = ["tomorrow", "week", "reply"];

/**
 * POST { jobId, do: "done" | "later" | "undo", later?, need? } → { mark }: Done or Later on a deal's card, or taken off
 * again (docs/plans/needs-you-sign-offs.md). Only a deal this member may see; written on its record.
 */
export async function POST(request: Request) {
  return answer(async () => {
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    // { leadRule }: who the owner's new leads go to (the owner only).
    if (body && "leadRule" in body) {
      if (who.member.role !== "owner") return Response.json({ ok: false, message: "Only the owner sets this." }, { status: 403 });
      const prefs = await loadPrefs(who.member.businessId);
      const saved = await savePrefs(who.member.businessId, { ...prefs, leadRule: cleanLeadRule(body.leadRule) }, who.member.email);
      return Response.json({ ok: true, leadRule: saved.leadRule });
    }
    const jobId = typeof body?.jobId === "string" ? body.jobId : "";
    const act = body?.do;
    if (!jobId) return Response.json({ ok: false, message: "Which deal?" }, { status: 400 });
    if (act === "undo") {
      const ok = await unmarkDeal(who.member, viewerOf(who.member), jobId);
      return ok ? Response.json({ ok: true, mark: null }) : Response.json({ ok: false, message: "That deal isn't here." }, { status: 404 });
    }
    if (!KINDS.includes(act as MarkKind)) return Response.json({ ok: false, message: "Done or Later?" }, { status: 400 });
    const later = LATER.includes(body?.later as LaterChoice) ? (body?.later as LaterChoice) : "tomorrow";
    const need = typeof body?.need === "string" ? body.need : "";
    const mark = await markDeal(who.member, viewerOf(who.member), jobId, { kind: act as MarkKind, later, need });
    if (mark === "missing") return Response.json({ ok: false, message: "That deal isn't here." }, { status: 404 });
    return Response.json({ ok: true, mark });
  });
}
