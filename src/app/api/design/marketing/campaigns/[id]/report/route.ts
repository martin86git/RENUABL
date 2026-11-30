import { recipientsCsv } from "@/lib/domain/marketing/analytics";
import { answer } from "@/lib/server/design-context";
import { campaignAnalytics } from "@/lib/server/marketing-analytics";
import { marketingMember, refuse } from "@/lib/server/marketing-guard";

const ID = /^mca_[0-9a-f]+$/;

/** GET: one campaign's report (rates, opens and clicks over time, each link, everyone it went to); ?csv=1 the recipients as a spreadsheet. */
export async function GET(request: Request, ctx: RouteContext<"/api/design/marketing/campaigns/[id]/report">) {
  return answer(async () => {
    const gate = await marketingMember("design");
    if ("refuse" in gate) return gate.refuse;
    const { id } = await ctx.params;
    const report = ID.test(id) ? await campaignAnalytics(gate.member.businessId, id) : null;
    if (!report) return refuse("Not found", 404);
    if (new URL(request.url).searchParams.get("csv") === "1")
      return new Response(recipientsCsv(report.recipients), {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="campaign-${id}-recipients.csv"`,
          "cache-control": "no-store",
        },
      });
    return Response.json({ ok: true, report });
  });
}
