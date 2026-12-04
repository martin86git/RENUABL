import { isMoveId } from "@/lib/domain/design/sol-moves";
import { answer, readBody, requireMember, viewerOf } from "@/lib/server/design-context";
import { applyMove, dropMove, moveFor, undoMove } from "@/lib/server/design-sol-moves";
import { allow } from "@/lib/server/rate-limit";

const gone = () => Response.json({ ok: false, message: "That card isn't here." }, { status: 404 });

/**
 * Deals Sol put up to move to another stage (sol-moves.ts). GET → the card. POST { do: "move" } moves them,
 * { do: "undo" } puts them back, { do: "drop" } leaves them. Only the person who asked Sol; never while viewing as
 * someone else.
 */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  return answer(async () => {
    const { id } = await ctx.params;
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    if (!isMoveId(id)) return gone();
    const move = await moveFor(who.member.businessId, id);
    return move ? Response.json({ ok: true, move, mine: move.forEmail === who.member.email.toLowerCase() }) : gone();
  });
}

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return answer(async () => {
    const { id } = await ctx.params;
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    if (!isMoveId(id)) return gone();
    const m = who.member;
    if (m.viewedBy) return Response.json({ ok: false, message: "Not while viewing as someone else." }, { status: 403 });
    if (!allow(request, "design-sol-moves", 30))
      return Response.json({ ok: false, message: "That's a lot of moves for one hour. Try again later." }, { status: 429 });
    const read = await readBody(request, 500);
    if ("refuse" in read) return read.refuse;
    const me = { businessId: m.businessId, email: m.email };
    const what = read.body?.do;
    const got =
      what === "move"
        ? await applyMove(me, id, viewerOf(m))
        : what === "undo"
          ? await undoMove(me, id)
          : what === "drop"
            ? await dropMove(me, id)
            : ({ ok: false, message: "Say what to do.", status: 400 } as const);
    return got.ok
      ? Response.json({ ok: true, move: got.view, mine: true })
      : Response.json({ ok: false, message: got.message }, { status: got.status });
  });
}
