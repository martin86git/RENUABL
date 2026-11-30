import { todayInMarket } from "@/lib/domain/market";
import { proposalInsights } from "@/lib/domain/design/proposal-insights";
import { jobById } from "@/lib/server/design-crm-repo";
import { answer, requireMember, viewerOf } from "@/lib/server/design-context";
import { proposalVersions, sentView } from "@/lib/server/design-proposal-repo";
import { visitsForJob } from "@/lib/server/design-proposal-insights";

/**
 * GET → { insights }: what the customer did on this deal's proposal, configurator and order page (30 Nov 2026), read
 * by rule: where their time went, the systems and steps they pressed, what they never reached, taps that did nothing,
 * and what it may mean. Members who may see the deal.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/design/jobs/[id]/insights">) {
  return answer(async () => {
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    const { id } = await ctx.params;
    const businessId = who.member.businessId;
    if (!(await jobById(businessId, id, viewerOf(who.member))))
      return Response.json({ ok: false, message: "There's no such deal." }, { status: 404 });
    const [visits, versions] = await Promise.all([visitsForJob(businessId, id), proposalVersions(businessId, id, todayInMarket())]);
    const view = versions[0] ? await sentView(businessId, id, versions[0].version) : null;
    const headings: Record<string, string> = {};
    for (const b of view?.blocks ?? []) if (b.heading) headings[b.id] = b.heading;
    const insights = proposalInsights(visits, {
      headings,
      options: (view?.options ?? []).map((o) => ({ key: o.goal, name: o.name })),
      firstName: view?.customer.name.split(/\s+/)[0],
    });
    return Response.json({ ok: true, insights }, { headers: { "cache-control": "private, no-store" } });
  });
}
