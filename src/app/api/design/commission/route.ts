import { COMMISSION_PERIODS, type CommissionPeriod } from "@/lib/domain/design/pricing";
import { periodOf } from "@/lib/domain/design/commission-statement";
import { todayInMarket } from "@/lib/domain/market";
import { commissionSales } from "@/lib/server/design-commission";
import { answer, requireMember } from "@/lib/server/design-context";

/**
 * GET ?period=month&back=0: the deals won in that period (`back` periods ago), each with its owner and the commission
 * its signed proposal carries, for Settings → Sales commission's statement (domain/design/commission-statement.ts).
 * Commission is a cost, so only a member who sees costs.
 */
export async function GET(req: Request) {
  return answer(async () => {
    const who = await requireMember("costs");
    if ("refuse" in who) return who.refuse;
    const params = new URL(req.url).searchParams;
    const asked = params.get("period") as CommissionPeriod;
    const kind = COMMISSION_PERIODS.includes(asked) ? asked : "month";
    const back = Math.min(60, Math.max(0, Math.round(Number(params.get("back")) || 0)));
    const period = periodOf(todayInMarket(), kind, back);
    return Response.json({ ok: true, period, sales: await commissionSales(who.member.businessId, period.from, period.to) });
  });
}
