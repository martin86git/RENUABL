import { answer, designAccess, readBody } from "@/lib/server/design-context";
import { cleanBeat } from "@/lib/domain/design/proposal-insights";
import { keepBeat } from "@/lib/server/design-proposal-insights";
import { allow } from "@/lib/server/rate-limit";

/**
 * POST a beat from the customer's proposal, configurator or order page (30 Nov 2026): what they read, pressed and
 * tapped since the last one. Sent by `navigator.sendBeacon` too, so it answers 204 and never anything the page waits on.
 * Not kept for someone signed in to the business that sent the proposal.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/proposal/[token]/insights">) {
  return answer(async () => {
    const { token } = await ctx.params;
    if (!allow(request, "proposal-insights", 600)) return new Response(null, { status: 204 });
    const read = await readBody(request, 8_000);
    if ("refuse" in read) return read.refuse;
    const beat = cleanBeat(read.body);
    if (!beat) return new Response(null, { status: 204 });
    const access = await designAccess().catch(() => null);
    await keepBeat(token, beat, access?.state === "ready" ? access.member.businessId : undefined);
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  });
}
