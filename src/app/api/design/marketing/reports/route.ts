import { answer } from "@/lib/server/design-context";
import { marketingOverview } from "@/lib/server/marketing-analytics";
import { marketingMember } from "@/lib/server/marketing-guard";

const RANGES = [7, 30, 90, 365];

/** GET ?days=7|30|90|365: the business's sending over that time, every campaign and every sequence with each email. */
export async function GET(request: Request) {
  return answer(async () => {
    const gate = await marketingMember("design");
    if ("refuse" in gate) return gate.refuse;
    const asked = Number(new URL(request.url).searchParams.get("days"));
    const days = RANGES.includes(asked) ? asked : 30;
    return Response.json({ ok: true, report: await marketingOverview(gate.member.businessId, days) });
  });
}
