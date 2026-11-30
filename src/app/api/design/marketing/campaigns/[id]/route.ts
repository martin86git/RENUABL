import { after } from "next/server";
import { TYPED_LIMITS, emailsFrom } from "@/lib/domain/marketing/contacts";
import { cleanContent, contentProblem, senderProblem } from "@/lib/domain/marketing/edm";
import { SEND_CONFIRM_WORD, cleanSendAt } from "@/lib/domain/marketing/sequences";
import { answer } from "@/lib/server/design-context";
import { senderFor } from "@/lib/server/marketing-access";
import {
  campaignById,
  campaignRecipients,
  cancelCampaign,
  deleteCampaign,
  duplicateCampaign,
  saveCampaign,
  scheduleCampaign,
} from "@/lib/server/marketing-campaigns-repo";
import { marketingMember, readJson, refuse } from "@/lib/server/marketing-guard";
import { reachOf, runMarketingFor, sendTest } from "@/lib/server/marketing-send";
import { allow } from "@/lib/server/rate-limit";

export const maxDuration = 300;

const ID = /^mca_[0-9a-f]+$/;

/** GET: the campaign, how many its list reaches now, and (once sent) who opened and clicked. */
export async function GET(_request: Request, ctx: RouteContext<"/api/design/marketing/campaigns/[id]">) {
  return answer(async () => {
    const gate = await marketingMember("design");
    if ("refuse" in gate) return gate.refuse;
    const biz = gate.member.businessId;
    const { id } = await ctx.params;
    const c = ID.test(id) ? await campaignById(biz, id) : null;
    if (!c) return refuse("Not found", 404);
    const [reach, recipients] = await Promise.all([
      c.listId ? reachOf(biz, c.listId) : Promise.resolve(null),
      c.status === "draft" ? Promise.resolve([]) : campaignRecipients(biz, id),
    ]);
    return Response.json({ ok: true, campaign: c, reach, recipients });
  });
}

/** PUT {name, content, listId} (members who may publish): saves a draft. */
export async function PUT(request: Request, ctx: RouteContext<"/api/design/marketing/campaigns/[id]">) {
  return answer(async () => {
    const gate = await marketingMember("publish");
    if ("refuse" in gate) return gate.refuse;
    const { id } = await ctx.params;
    const b = await readJson(request);
    if (!b || !ID.test(id)) return refuse("Bad request", 400);
    const name = typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim().slice(0, 80) || "Untitled" : "Untitled";
    const listId = typeof b.listId === "string" && /^ml_[0-9a-f]+$/.test(b.listId) ? b.listId : null;
    const ok = await saveCampaign(gate.member.businessId, id, { name, content: cleanContent(b.content), listId });
    return ok ? Response.json({ ok: true }) : refuse("Only a draft can be changed. Cancel it first.", 409);
  });
}

/**
 * POST {do} (members who may publish):
 * - "test" {to?, content?}: one copy each to the member's own address, or up to 10 typed, marked [Test], no tracking.
 * - "send" {confirm: "SEND", at?}: the deliberate send, now or at a time; the cron queues it then. Refused unless the
 *   email is ready, the business names itself and how to reach it, a list is chosen and someone on it may be emailed.
 * - "cancel": back to a draft while scheduled, or stops a send under way.
 * - "duplicate".
 */
export async function POST(request: Request, ctx: RouteContext<"/api/design/marketing/campaigns/[id]">) {
  return answer(async () => {
    const gate = await marketingMember("publish");
    if ("refuse" in gate) return gate.refuse;
    const { businessId: biz, email } = gate.member;
    const { id } = await ctx.params;
    const b = await readJson(request);
    if (!b || !ID.test(id)) return refuse("Bad request", 400);
    const c = await campaignById(biz, id);
    if (!c) return refuse("Not found", 404);
    if (b.do === "test") {
      if (!allow(request, "marketing-test", 30)) return refuse("Too many tests in an hour. Try again later.", 429);
      const typed = typeof b.to === "string" && b.to.trim() ? emailsFrom(b.to, TYPED_LIMITS.test) : null;
      if (typed?.tooMany) return refuse(`A test goes to at most ${TYPED_LIMITS.test} addresses.`);
      if (typed?.bad.length) return refuse(`These aren't email addresses: ${typed.bad.join(", ")}`);
      const to = typed ? typed.emails : [email];
      if (!to.length) return refuse("Enter an email address for the test.");
      const content = cleanContent(b.content ?? c.content);
      const problem = contentProblem(content) ?? senderProblem(await senderFor(biz));
      if (problem) return refuse(problem);
      const sent: string[] = [];
      for (const address of to) {
        const r = await sendTest(biz, content, address).catch((e: unknown) => (e instanceof Error ? e.message : "failed"));
        if (r === "sent") sent.push(address);
        else
          return refuse(
            (sent.length ? `Sent to ${sent.join(", ")}, then stopped. ` : "") +
              (r === "skipped" ? "Email isn't set up on this site." : `Not sent to ${address}: ${r}`),
          );
      }
      return Response.json({ ok: true, to: sent.join(", ") });
    }
    if (b.do === "send") {
      if (b.confirm !== SEND_CONFIRM_WORD) return refuse(`Type ${SEND_CONFIRM_WORD} to send.`);
      if (c.status !== "draft") return refuse("This campaign isn't a draft.", 409);
      const problem = contentProblem(c.content) ?? senderProblem(await senderFor(biz));
      if (problem) return refuse(problem);
      if (!c.listId) return refuse("Choose a list to send to.");
      const reach = await reachOf(biz, c.listId);
      if (!reach.emailable) return refuse("Nobody on that list may be emailed yet (consent, unsubscribes or bounces).");
      const when = cleanSendAt(b.at ?? null);
      if ("problem" in when) return refuse(when.problem);
      if (!(await scheduleCampaign(biz, id, when.at, email))) return refuse("It couldn't be scheduled. Refresh and try again.", 409);
      // Sent now: queue it and send the first batch after answering (the cron carries on hourly, in the sending hours).
      if (when.at.getTime() <= Date.now() + 60_000) after(() => runMarketingFor(biz).catch((e) => console.error("marketing run", e)));
      return Response.json({ ok: true, at: when.at.toISOString(), reach });
    }
    if (b.do === "cancel") {
      const state = await cancelCampaign(biz, id);
      return state ? Response.json({ ok: true, state }) : refuse("Nothing to cancel.", 409);
    }
    if (b.do === "duplicate") return Response.json({ ok: true, id: await duplicateCampaign(biz, id, email) });
    return refuse("Bad request", 400);
  });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/design/marketing/campaigns/[id]">) {
  return answer(async () => {
    const gate = await marketingMember("publish");
    if ("refuse" in gate) return gate.refuse;
    const { id } = await ctx.params;
    return ID.test(id) && (await deleteCampaign(gate.member.businessId, id))
      ? Response.json({ ok: true })
      : refuse("Only a draft or a stopped campaign can be deleted.", 409);
  });
}
