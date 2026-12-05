import { cleanWorkspaceSettings, can } from "@/lib/domain/design/account";
import { commissionStatements, periodOf, ruleWords } from "@/lib/domain/design/commission-statement";
import { commissionSet } from "@/lib/domain/design/pricing";
import { todayInMarket } from "@/lib/domain/market";
import { loadSettings } from "@/lib/server/design-repo";
import { commissionOut, commissionSales } from "@/lib/server/design-commission";
import { answer, requireMember } from "@/lib/server/design-context";

/**
 * GET ?back=0: the commission tracker (5 Dec 2026, Martin: "Build a commission tracker so sales people can see it").
 * Every member sees their own: how the business pays, their statement for the period (`back` periods ago) and the
 * commission on their proposals still out. Worked out on the server from the business's real settings, since a member
 * who can't see costs is given placeholder ones; only the commission is sent, never a margin or a cost. A member who
 * sees costs also gets everyone's statements (`team`).
 */
export async function GET(req: Request) {
  return answer(async () => {
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    const { businessId, email, role, permissions } = who.member;
    const rule = cleanWorkspaceSettings(await loadSettings(businessId)).settings.commission;
    const back = Math.min(60, Math.max(0, Math.round(Number(new URL(req.url).searchParams.get("back")) || 0)));
    const today = todayInMarket();
    const period = periodOf(today, rule.period, back);
    const sales = await commissionSales(businessId, period.from, period.to);
    const all = commissionStatements(rule, sales);
    const me = email.toLowerCase();
    const mine = commissionStatements(
      rule,
      sales.filter((s) => s.owner?.toLowerCase() === me),
      [me],
    )[0];
    const team = can(role, "costs", permissions) ? all : null;
    return Response.json({
      ok: true,
      set: commissionSet(rule),
      rule: ruleWords(rule),
      period,
      periodKind: rule.period,
      mine,
      out: back === 0 ? await commissionOut(businessId, me, today) : [],
      team,
    });
  });
}
