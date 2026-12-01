import { scriptLines } from "@/lib/domain/design/call-scripts";
import { SALES_KEYS } from "@/lib/domain/install-call";
import { moreSalesAgents, scriptBookOf } from "@/lib/server/design-caller-repo";
import { answer, requireMember } from "@/lib/server/design-context";

const PRIVATE = { "cache-control": "private, no-store" };

/**
 * GET: each sales agent's roles (domain/design/call-scripts.ts), for picking one as a call is handed over
 * (1 Dec 2026, Martin: "Add picker first"). Only agents with more than one role are listed: with one there is
 * nothing to pick. A role is its id ("open" for the one open beside the agent's chat), name, description and the
 * kinds of call it is used for; never its script.
 */
export async function GET() {
  return answer(async () => {
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    const id = who.member.businessId;
    const more = await moreSalesAgents(id);
    const keys = SALES_KEYS.filter((k) => k === "sales" || more.some((m) => m.role === k));
    const roles: Record<string, { id: string; name: string; description: string; uses: string[] }[]> = {};
    await Promise.all(
      keys.map(async (key) => {
        const book = await scriptBookOf(id, key);
        const lines = scriptLines(book.live, book.saved);
        if (lines.length > 1)
          roles[key] = lines.map((l) => ({ id: l.id ?? "open", name: l.name, description: l.description, uses: l.uses }));
      }),
    );
    return Response.json({ ok: true, roles }, { headers: PRIVATE });
  });
}
