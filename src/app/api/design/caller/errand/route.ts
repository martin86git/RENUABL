import { answer, requireMember } from "@/lib/server/design-context";
import { allow } from "@/lib/server/rate-limit";
import { OUT_OF_CALL_CREDIT } from "@/lib/domain/call-credit";
import { cleanCallerKey } from "@/lib/domain/install-call";
import { ERRAND_WORDS, cleanErrandContext, errandHoursOk, errandNumber, errandNumberWords } from "@/lib/domain/design/errand-call";
import { LAUNCH_MARKET } from "@/lib/domain/market";
import { startErrandCall } from "@/lib/server/design-practice-call";

const OFF = {
  "add-on":
    "Calls & Texts isn't on your plan yet. Your business's owner adds it in Your agents (the plus on the bar at the right) or Settings → Billing.",
  number: "Your business's own number is still being set up, and a call to someone else rings from it. It's on its way.",
  other: "Calls aren't switched on for your business yet.",
} as const;

/**
 * POST { to, context, role } → { ok, message, to }: the agent calls a number for the member (domain/design/errand-call.ts).
 * Only who may publish; an Australian number only; only between ERRAND_HOURS in the market; 10 an hour.
 */
export async function POST(request: Request) {
  return answer(async () => {
    const who = await requireMember("publish");
    if ("refuse" in who) return who.refuse;
    const body = (await request.json().catch(() => null)) as { to?: unknown; context?: unknown; role?: unknown } | null;
    const role = cleanCallerKey(body?.role);
    const to = errandNumber(body?.to);
    if (!to) return Response.json({ ok: false, message: ERRAND_WORDS.badNumber }, { status: 400 });
    const context = cleanErrandContext(body?.context);
    if (!context) return Response.json({ ok: false, message: "Say what the call is for first." }, { status: 400 });
    const hour = Number(
      new Intl.DateTimeFormat("en-AU", { timeZone: LAUNCH_MARKET.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date()),
    );
    if (!errandHoursOk(hour)) return Response.json({ ok: false, message: ERRAND_WORDS.hours }, { status: 409 });
    if (!allow(request, "design-caller-errand", 10))
      return Response.json({ ok: false, message: "That's a lot of calls in an hour: try again in a little while." }, { status: 429 });
    const out = await startErrandCall(who.member, { role, to, context });
    const number = errandNumberWords(to);
    if (out.result === "placed") return Response.json({ ok: true, message: ERRAND_WORDS.placed(out.assistant, number), to: number });
    if (out.result === "failed")
      return Response.json(
        { ok: false, message: out.credit ? OUT_OF_CALL_CREDIT : "The call couldn't be placed just now. Try again in a moment." },
        { status: 502 },
      );
    const message = out.why === "add-on" ? OFF["add-on"] : out.why === "number" ? OFF.number : OFF.other;
    return Response.json({ ok: false, message }, { status: 409 });
  });
}
